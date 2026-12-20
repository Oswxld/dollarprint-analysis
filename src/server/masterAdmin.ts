import type { IncomingMessage, ServerResponse } from 'node:http';
import { validateSupabasePublicConfig } from '../lib/supabasePublicConfig.ts';
import { cookieValue, makeCookie, sameOrigin } from './providerAuth.ts';
import { isServiceKey } from './clientAuth.ts';

type Config = { url: string; anonKey: string; serviceKey: string };
type Input = { method?: string; origin?: string; host?: string; cookie?: string; secure: boolean; body: unknown };
type Result = { status: number; body: Record<string, unknown>; cookies?: string[] };
type Tokens = { access_token: string; refresh_token: string; expires_in?: number };
const accessName = 'dp_master_access';
const refreshName = 'dp_master_refresh';
const uuid = (v: unknown): v is string => typeof v === 'string' && /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(v);
export async function masterAdminAction(input: Input, config: Config, request: typeof fetch = fetch): Promise<Result> {
  if (input.method !== 'POST') return { status: 405, body: { error: 'Method not allowed.' } };
  if (!sameOrigin(input.origin, input.host, input.secure)) return { status: 403, body: { error: 'Invalid request origin.' } };
  const clear = () => [makeCookie(accessName, '', 0, input.secure), makeCookie(refreshName, '', 0, input.secure)];
  const data = input.body && typeof input.body === 'object' ? input.body as Record<string, unknown> : {};
  if (data.action === 'logout' && !cookieValue(input.cookie, accessName) && !cookieValue(input.cookie, refreshName))
    return { status: 200, body: { ok: true }, cookies: clear() };
  const checked = validateSupabasePublicConfig(config);
  if (!checked.ok || !isServiceKey(config.serviceKey)) return { status: 503, body: { error: 'Master Admin is not configured.' } };
  const { url, anonKey } = checked.config;
  const publicHeaders = (token?: string) => ({ apikey: anonKey, 'Content-Type': 'application/json', ...(token ? { Authorization: 'Bearer ' + token } : {}) });
  const serviceHeaders = { apikey: config.serviceKey, 'Content-Type': 'application/json',
    ...(config.serviceKey.startsWith('sb_secret_') ? {} : { Authorization: 'Bearer ' + config.serviceKey }) };
  const call = (path: string, init: RequestInit = {}) => request(url + path, { ...init, signal: AbortSignal.timeout(10000) });
  const tokenCookies = (t: Tokens) => [makeCookie(accessName, t.access_token, t.expires_in || 3600, input.secure),
    makeCookie(refreshName, t.refresh_token, 7 * 86400, input.secure)];
  async function grant(type: string, body: Record<string, string>): Promise<Tokens | null> {
    const r = await call('/auth/v1/token?grant_type=' + type, { method: 'POST', headers: publicHeaders(), body: JSON.stringify(body) });
    if (r.status === 429) throw new Error('Too many sign-in attempts. Please try again later.');
    if (!r.ok) return null;
    const t = await r.json() as Tokens;
    return t.access_token && t.refresh_token ? t : null;
  }
  async function logout(token: string) {
    if (token) { try { await call('/auth/v1/logout?scope=local', { method: 'POST', headers: publicHeaders(token) }); } catch { /* Clear local cookies. */ } }
  }
  async function adminId(token: string): Promise<string | null> {
    const r = await call('/auth/v1/user', { headers: publicHeaders(token) });
    if (!r.ok) return null;
    const user = await r.json() as { id?: string };
    if (!uuid(user.id)) return null;
    const query = new URLSearchParams({ select: 'user_id', user_id: 'eq.' + user.id, limit: '1' });
    const a = await call('/rest/v1/analysis_tool_admins?' + query, { headers: serviceHeaders });
    if (!a.ok) throw new Error('Admin access could not be verified.');
    const rows = await a.json() as { user_id: string }[];
    return rows[0]?.user_id === user.id ? user.id : null;
  }
  async function rows(table: string, params: Record<string, string>) {
    const all: Record<string, unknown>[] = [];
    for (let offset = 0; offset < 10000; offset += 500) {
      const q = new URLSearchParams({ ...params, limit: '500', offset: String(offset) });
      const r = await call('/rest/v1/' + table + '?' + q, { headers: serviceHeaders });
      if (!r.ok) throw new Error('Could not load admin records.');
      const page = await r.json() as Record<string, unknown>[];
      all.push(...page);
      if (page.length < 500) return all;
    }
    throw new Error('Too many records to display.');
  }
  let cookies: string[] = [];
  try {
    if (data.action === 'logout') {
      await logout(cookieValue(input.cookie, accessName));
      return { status: 200, body: { ok: true }, cookies: clear() };
    }
    if (data.action === 'login') {
      const email = typeof data.email === 'string' ? data.email.trim() : '';
      const password = typeof data.password === 'string' ? data.password : '';
      if (!email || email.length > 320 || !password || password.length > 1024) return { status: 400, body: { error: 'Enter your email and password.' } };
      const tokens = await grant('password', { email, password });
      if (!tokens) return { status: 401, body: { error: 'Invalid credentials or admin access unavailable.' } };
      let id: string | null;
      try { id = await adminId(tokens.access_token); } catch (e) { await logout(tokens.access_token); throw e; }
      if (!id) { await logout(tokens.access_token); return { status: 403, body: { error: 'This account has no Master Admin access.' }, cookies: clear() }; }
      return { status: 200, body: { ok: true }, cookies: tokenCookies(tokens) };
    }
    let access = cookieValue(input.cookie, accessName);
    let id = access ? await adminId(access) : null;
    if (!id) {
      const refresh = cookieValue(input.cookie, refreshName);
      const tokens = refresh ? await grant('refresh_token', { refresh_token: refresh }) : null;
      if (tokens) {
        access = tokens.access_token;
        id = await adminId(access);
        if (id) cookies = tokenCookies(tokens);
        else await logout(access);
      }
    }
    if (!id) return { status: 401, body: { error: 'Master Admin sign-in required.' }, cookies: clear() };
    if (data.action === 'session') return { status: 200, body: { ok: true }, cookies };
    if (data.action === 'snapshot') {
      const [providers, payments, commissions, receipts, subscriptions] = await Promise.all([
        rows('analysis_tool_providers', { select: 'id,name,slug,active,commission_bps,created_at', order: 'id' }),
        rows('analysis_tool_payments', { select: 'id,provider_id,subscription_id,amount,currency,status,created_at', order: 'id' }),
        rows('analysis_tool_commissions', { select: 'id,payment_id,rate,amount,currency,status,settled_at,receipt_id,created_at,analysis_tool_payments!inner(provider_id)', order: 'id' }),
        rows('analysis_tool_commission_receipts', { select: 'id,provider_id,currency,amount,reference,received_at', order: 'id' }),
        rows('analysis_tool_subscriptions', { select: 'id,provider_id,client_username,status,starts_at,expires_at', order: 'id' })
      ]);
      return { status: 200, body: { providers, payments, commissions, receipts, subscriptions }, cookies };
    }
    if (data.action === 'add_provider') {
      const email = typeof data.email === 'string' ? data.email.trim().toLowerCase() : '';
      const name = typeof data.name === 'string' ? data.name.trim() : '';
      const slug = typeof data.slug === 'string' ? data.slug.trim().toLowerCase() : '';
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || email.length > 320 || !name || name.length > 100 ||
          !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug) || slug.length > 80 ||
          !Number.isInteger(data.bps) || Number(data.bps) < 0 || Number(data.bps) > 10000)
        return { status: 400, body: { error: 'Check the provider details and rate.' }, cookies };
      const lookup = await call('/rest/v1/rpc/analysis_tool_find_auth_user', { method: 'POST', headers: serviceHeaders, body: JSON.stringify({ p_email: email }) });
      const owner = lookup.ok ? await lookup.json() as unknown : null;
      if (!uuid(owner)) return { status: 400, body: { error: 'Use an existing confirmed Dwellio account.' }, cookies };
      const created = await call('/rest/v1/analysis_tool_providers', { method: 'POST', headers: serviceHeaders,
        body: JSON.stringify({ owner_user_id: owner, name, slug, commission_bps: data.bps }) });
      if (!created.ok) return { status: 409, body: { error: 'Provider could not be created. Check for a duplicate account or slug.' }, cookies };
      return { status: 200, body: { ok: true }, cookies };
    }
    if (data.action === 'rate') {
      if (!uuid(data.providerId) || !Number.isInteger(data.bps) || Number(data.bps) < 0 || Number(data.bps) > 10000)
        return { status: 400, body: { error: 'Enter a valid commission rate from 0 to 100%.' }, cookies };
      const q = new URLSearchParams({ id: 'eq.' + data.providerId });
      const r = await call('/rest/v1/analysis_tool_providers?' + q, { method: 'PATCH',
        headers: { ...serviceHeaders, Prefer: 'return=representation' }, body: JSON.stringify({ commission_bps: data.bps }) });
      if (!r.ok || !(await r.json() as unknown[]).length) throw new Error('Provider rate could not be saved.');
      return { status: 200, body: { ok: true }, cookies };
    }
    if (data.action === 'receive') {
      const entries = data.entries;
      const reference = typeof data.reference === 'string' ? data.reference.trim() : '';
      if (!uuid(data.providerId) || typeof data.currency !== 'string' || !/^[A-Z]{3,10}$/.test(data.currency) ||
          !reference || reference.length > 120 || !Array.isArray(entries) || !entries.length || entries.length > 10000 ||
          !entries.every(uuid) || new Set(entries).size !== entries.length || data.confirmed !== true)
        return { status: 400, body: { error: 'Confirm the receipt details first.' }, cookies };
      const r = await call('/rest/v1/rpc/analysis_tool_receive_commission_entries', { method: 'POST', headers: serviceHeaders,
        body: JSON.stringify({ p_provider_id: data.providerId, p_currency: data.currency, p_reference: reference, p_entries: entries }) });
      if (!r.ok) return { status: 409, body: { error: 'Receipt could not be recorded. Refresh and check the reference and balance.' }, cookies };
      return { status: 200, body: { ok: true }, cookies };
    }
    return { status: 400, body: { error: 'Unknown action.' }, cookies };
  } catch (e) {
    return { status: 503, body: { error: e instanceof Error ? e.message : 'Master Admin is temporarily unavailable.' }, cookies };
  }
}
export async function masterAdminHandler(req: IncomingMessage & { body?: unknown }, res: ServerResponse) {
  res.setHeader('Cache-Control', 'no-store');
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  try {
    let body = req.body;
    if (body === undefined && req.method === 'POST') {
      let raw = '';
      for await (const chunk of req) {
        raw += chunk.toString();
        if (Buffer.byteLength(raw) > 1024 * 1024) { res.statusCode = 413; res.end(JSON.stringify({ error: 'Request too large.' })); return; }
      }
      try { body = JSON.parse(raw); } catch { body = null; }
    } else if (typeof body === 'string') { try { body = JSON.parse(body); } catch { body = null; } }
    const result = await masterAdminAction({ method: req.method, origin: req.headers.origin, host: req.headers.host,
      cookie: req.headers.cookie, secure: process.env.NODE_ENV === 'production' || process.env.VERCEL === '1', body
    }, { url: process.env.PUBLIC_SUPABASE_URL || '', anonKey: process.env.PUBLIC_SUPABASE_ANON_KEY || '',
      serviceKey: process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.SUPABASE_SECRET_KEY || '' });
    if (result.cookies?.length) res.setHeader('Set-Cookie', result.cookies);
    res.statusCode = result.status; res.end(JSON.stringify(result.body));
  } catch { res.statusCode = 500; res.end(JSON.stringify({ error: 'Master Admin request failed.' })); }
}
