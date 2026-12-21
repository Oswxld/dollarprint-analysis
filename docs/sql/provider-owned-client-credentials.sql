-- Provider-owned client credentials. Existing Auth-linked records remain intact for rollback compatibility.
alter table public.analysis_tool_subscriptions alter column user_id drop not null;
alter table public.analysis_tool_sessions alter column user_id drop not null;
alter table public.analysis_tool_sessions add constraint analysis_tool_sessions_subscription_fkey
  foreign key (subscription_id) references public.analysis_tool_subscriptions(id);
create unique index analysis_tool_one_active_subscription_session
  on public.analysis_tool_sessions(subscription_id) where revoked_at is null;

create table public.analysis_tool_client_credentials (
  subscription_id uuid primary key,
  provider_id uuid not null,
  password_hash text not null check (password_hash ~ '^scrypt\$[a-f0-9]{32}\$[a-f0-9]{128}$'),
  login_attempts integer not null default 0 check (login_attempts >= 0),
  login_window_started_at timestamptz,
  created_at timestamptz not null default now(),
  foreign key (subscription_id, provider_id) references public.analysis_tool_subscriptions(id, provider_id)
);
alter table public.analysis_tool_client_credentials enable row level security;
revoke all on table public.analysis_tool_client_credentials from public, anon, authenticated;
grant select, insert, update, delete on table public.analysis_tool_client_credentials to service_role;

create function public.analysis_tool_activate_subaccount(p_provider_id uuid, p_username text, p_password_hash text,
  p_start timestamptz, p_expiry timestamptz, p_method text, p_reference text, p_amount numeric, p_currency text)
returns uuid language plpgsql set search_path = '' as $$
declare sub_id uuid;
begin
  if not exists (select 1 from public.analysis_tool_providers where id = p_provider_id and active)
    or p_start is null or p_expiry is null or p_expiry <= p_start or p_expiry <= now()
    or p_username is null or lower(trim(p_username)) !~ '^[a-z0-9][a-z0-9_.-]{2,39}$'
    then raise exception 'Invalid subscription'; end if;
  insert into public.analysis_tool_subscriptions (provider_id,client_username,status,starts_at,expires_at)
    values (p_provider_id,lower(trim(p_username)),'active',p_start,p_expiry) returning id into sub_id;
  insert into public.analysis_tool_client_credentials (subscription_id,provider_id,password_hash)
    values (sub_id,p_provider_id,p_password_hash);
  perform public.analysis_tool_record_payment(p_provider_id,sub_id,p_method,p_reference,p_amount,p_currency,true);
  return sub_id;
end;
$$;

create function public.analysis_tool_begin_subaccount_login(p_provider_id uuid, p_username text)
returns jsonb language plpgsql set search_path = '' as $$
declare cred public.analysis_tool_client_credentials%rowtype;
begin
  select c.* into cred from public.analysis_tool_client_credentials c
    join public.analysis_tool_subscriptions s on s.id = c.subscription_id and s.provider_id = c.provider_id
    join public.analysis_tool_providers p on p.id = c.provider_id
    where c.provider_id = p_provider_id and s.client_username = p_username and s.status = 'active' and p.active
      and (s.starts_at is null or s.starts_at <= now()) and (s.expires_at is null or s.expires_at > now())
    for update of c;
  if not found then return null; end if;
  if cred.login_window_started_at is null or cred.login_window_started_at <= now() - interval '10 minutes' then
    update public.analysis_tool_client_credentials set login_attempts = 1, login_window_started_at = now()
      where subscription_id = cred.subscription_id;
  elsif cred.login_attempts >= 10 then
    return jsonb_build_object('rateLimited', true);
  else
    update public.analysis_tool_client_credentials set login_attempts = login_attempts + 1 where subscription_id = cred.subscription_id;
  end if;
  return jsonb_build_object('subscriptionId', cred.subscription_id, 'passwordHash', cred.password_hash);
end;
$$;

create function public.analysis_tool_claim_subaccount_session(p_provider_id uuid, p_subscription_id uuid,
  p_password_hash text, p_token_hash text, p_device_id_hash text)
returns text language plpgsql set search_path = '' as $$
declare sub_row public.analysis_tool_subscriptions%rowtype; deadline timestamptz;
begin
  if p_token_hash is null or p_token_hash !~ '^[0-9a-f]{64}$' then return 'denied'; end if;
  select s.* into sub_row from public.analysis_tool_subscriptions s
    join public.analysis_tool_providers p on p.id = s.provider_id
    where s.id = p_subscription_id and s.provider_id = p_provider_id and s.user_id is null
      and s.status = 'active' and p.active and (s.starts_at is null or s.starts_at <= now())
      and (s.expires_at is null or s.expires_at > now()) for update of s;
  if not found then return 'denied'; end if;
  perform 1 from public.analysis_tool_client_credentials where subscription_id = p_subscription_id
    and provider_id = p_provider_id and password_hash = p_password_hash for update;
  if not found then return 'denied'; end if;
  deadline := least(coalesce(sub_row.expires_at, now() + interval '12 hours'), now() + interval '12 hours');
  update public.analysis_tool_sessions set revoked_at = now()
    where subscription_id = p_subscription_id and revoked_at is null and expires_at <= now();
  update public.analysis_tool_client_credentials set login_attempts = 0, login_window_started_at = null
    where subscription_id = p_subscription_id;
  if exists (select 1 from public.analysis_tool_sessions where subscription_id = p_subscription_id and revoked_at is null)
    then return 'busy'; end if;
  insert into public.analysis_tool_sessions(subscription_id,session_token_hash,device_id_hash,expires_at)
    values (p_subscription_id,p_token_hash,p_device_id_hash,deadline);
  return 'claimed';
exception when unique_violation then return 'busy';
end;
$$;

create or replace function public.analysis_tool_validate_session(p_token_hash text, p_provider_id uuid)
returns jsonb language plpgsql set search_path = '' as $$
declare result jsonb;
begin
  update public.analysis_tool_sessions sess set last_seen_at = now()
  from public.analysis_tool_subscriptions s, public.analysis_tool_providers p
  where sess.session_token_hash = p_token_hash and sess.revoked_at is null
    and sess.expires_at > now() and s.id = sess.subscription_id
    and s.user_id is not distinct from sess.user_id and s.provider_id = p_provider_id
    and (s.user_id is not null or exists (select 1 from public.analysis_tool_client_credentials c
      where c.subscription_id = s.id and c.provider_id = s.provider_id))
    and s.status = 'active' and p.id = s.provider_id and p.active
    and (s.starts_at is null or s.starts_at <= now())
    and (s.expires_at is null or s.expires_at > now())
  returning jsonb_build_object('sessionId',sess.id,'subscriptionId',s.id,'userId',coalesce(s.user_id,s.id)) into result;
  return result;
end;
$$;

revoke all on function public.analysis_tool_activate_subaccount(uuid,text,text,timestamptz,timestamptz,text,text,numeric,text) from public, anon, authenticated;
revoke all on function public.analysis_tool_begin_subaccount_login(uuid,text) from public, anon, authenticated;
revoke all on function public.analysis_tool_claim_subaccount_session(uuid,uuid,text,text,text) from public, anon, authenticated;
revoke all on function public.analysis_tool_validate_session(text,uuid) from public, anon, authenticated;
grant execute on function public.analysis_tool_activate_subaccount(uuid,text,text,timestamptz,timestamptz,text,text,numeric,text) to service_role;
grant execute on function public.analysis_tool_begin_subaccount_login(uuid,text) to service_role;
grant execute on function public.analysis_tool_claim_subaccount_session(uuid,uuid,text,text,text) to service_role;
grant execute on function public.analysis_tool_validate_session(text,uuid) to service_role;
