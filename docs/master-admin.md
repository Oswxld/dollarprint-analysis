# Master Admin

Open `/?master-admin=1` and sign in with an authorized Dwellio Auth account. Access requires a matching user ID in `analysis_tool_admins`. The allowlist is currently empty. Grant access only to a dedicated private account, using the Supabase dashboard or a trusted SQL connection. Never use the provider credentials shared with clients.

To provision an existing confirmed user, replace the example email in this SQL and review the matching user first.

```sql
insert into public.analysis_tool_admins (user_id)
select id from auth.users
where lower(email) = lower('YOUR_PRIVATE_EMAIL') and email_confirmed_at is not null
on conflict (user_id) do nothing;
```

The server requires `PUBLIC_SUPABASE_URL`, `PUBLIC_SUPABASE_ANON_KEY` and a server-only `SUPABASE_SERVICE_ROLE_KEY` or `SUPABASE_SECRET_KEY`.

## Commissions

Add providers using an existing confirmed Dwellio account. Set a percentage for each provider. The default is 0%. A rate applies to payments verified after the rate is set. Each commission retains its original rate and currency.

Record a receipt only after receiving the commission. This marks the selected outstanding entries as paid. No funds are transferred automatically. Provider payment instructions remain configured per deployment through the existing Vercel variables.
