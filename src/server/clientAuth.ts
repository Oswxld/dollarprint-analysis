import { createHash, randomBytes } from 'node:crypto';
import type { IncomingMessage, ServerResponse } from 'node:http';
import { providerAuthAction, sameOrigin, cookieValue, makeCookie } from './providerAuth.ts';
import { validateSupabasePublicConfig } from '../lib/supabasePublicConfig.ts';

type Config = { url: string; anonKey: string; serviceKey: string };
type Input = { method?: string; origin?: string; host?: string; cookie?: string; body: unknown; secure: boolean };
type Result = { status: number; body: Record<string, unknown>; cookies?: string[] };
type Subscription = { id: string; user_id: string; status: string; starts_at: string | null; expires_at: string | null };
const cookieName = 'dp_client_session';
const hash = (value: string) => createHash('sha256').update(value).digest('hex');

export function isServiceKey(key: string) {
  if (/^sb_secret_[A-Za-z0-9_-]+$/.test(key)) return true;
  try {
    return key.split('.').length === 3 && JSON.parse(Buffer.from(key.split('.')[1], 'base64url').toString()).role === 'service_role';
  } catch { return false; }
}
export async function clientAuthAction(input: Input, config: Config, request: typeof fetch = fetch): Promise<Result> {
  if (input.method !== 'POST') return { status: 405, body: { error: 'Method not allowed.' } };
  if (!sameOrigin(input.origin, input.host, input.secure)) return { status: 403, body: { error: 'Invalid request origin.' } };
  const data = input.body && typeof input.body === 'object' ? input.body as Record<string, unknown> : {};
  const token = cookieValue(input.cookie, cookieName);
  const clear = () => makeCookie(cookieName, '', 0, input.secure);
  if (data.action === 'logout' && !token) return { status: 200, body: { ok: true }, cookies: [clear()] };
  const checked = validateSupabasePublicConfig(config);
  if (!checked.ok || !isServiceKey(config.serviceKey)) return { status: 503, body: { error: 'Client sign-in is not configured.' } };
  const { url, anonKey } = checked.config;
  const cookies: string[] = [];
  const call = (path: string, init: RequestInit) => request(url + path, { ...init, signal: AbortSignal.timeout(10000) });
  const serviceHeaders = {
    apikey: config.serviceKey, 'Content-Type': 'application/json',
    ...(config.serviceKey.startsWith('sb_secret_') ? {} : { Authorization: 'Bearer ' + config.serviceKey })
  };
  async function rpc(name: string, args: Record<string, unknown>) {
    const response = await call('/rest/v1/rpc/' + name, { method: 'POST', headers: serviceHeaders, body: JSON.stringify(args) });
    if (!response.ok) throw new Error('Database request failed');
    return response.json() as Promise<unknown>;
  }
  try {
    if (data.action === 'logout') {
      if (token) {
        const query = new URLSearchParams({ session_token_hash: 'eq.' + hash(token), revoked_at: 'is.null' });
        const response = await call('/rest/v1/analysis_tool_sessions?' + query, {
          method: 'PATCH', headers: serviceHeaders, body: JSON.stringify({ revoked_at: new Date().toISOString() })
        });
        if (!response.ok) throw new Error('Session revocation failed');
      }
      return { status: 200, body: { ok: true }, cookies: [clear()] };
    }
    if (data.action !== 'login' && data.action !== 'check') return { status: 400, body: { error: 'Unknown action.' } };
    const providerSession = await providerAuthAction({ ...input, body: { action: 'session' } }, { url, anonKey }, request);
    if (providerSession.status !== 200) return { status: 401, body: { error: 'Sign in as your provider first.' }, cookies: [clear()] };
    if (providerSession.cookies) cookies.push(...providerSession.cookies);
    const provider = providerSession.body.provider as { id: string };
    if (data.action === 'check') {
      if (!token) return { status: 401, body: { error: 'Client sign-in required.' }, cookies: [...cookies, clear()] };
      const session = await rpc('analysis_tool_validate_session', { p_token_hash: hash(token), p_provider_id: provider.id });
      if (!session) return { status: 401, body: { error: 'Client session expired or was revoked.' }, cookies: [...cookies, clear()] };
      return { status: 200, body: { session }, cookies };
    }
    const username = typeof data.username === 'string' ? data.username.trim().toLowerCase() : '';
    const password = typeof data.password === 'string' ? data.password : '';
    const device = typeof data.deviceId === 'string' && data.deviceId.length <= 100 ? data.deviceId : '';
    const denied = () => ({ status: 401, body: { error: 'Invalid client credentials or inactive access.' }, cookies });
    if (!/^[a-z0-9][a-z0-9_.-]{2,39}$/.test(username) || !password || password.length > 1024) return denied();
    const query = new URLSearchParams({
      select: 'id,user_id,status,starts_at,expires_at', provider_id: 'eq.' + provider.id,
      client_username: 'eq.' + username, limit: '1'
    });
    const lookup = await call('/rest/v1/analysis_tool_subscriptions?' + query, { headers: serviceHeaders });
    if (!lookup.ok) throw new Error('Subscription lookup failed');
    const sub = (await lookup.json() as Subscription[])[0];
    const now = Date.now();
    if (!sub || sub.status !== 'active' || (sub.starts_at && Date.parse(sub.starts_at) > now) ||
        (sub.expires_at && Date.parse(sub.expires_at) <= now)) return denied();
    const userResponse = await call('/auth/v1/admin/users/' + encodeURIComponent(sub.user_id), { headers: serviceHeaders });
    if (!userResponse.ok) throw new Error('Auth user lookup failed');
    const user = await userResponse.json() as { id?: string; email?: string };
    if (!user.email || user.id !== sub.user_id) return denied();
    const authHeaders = { apikey: anonKey, 'Content-Type': 'application/json' };
    const login = await call('/auth/v1/token?grant_type=password', {
      method: 'POST', headers: authHeaders, body: JSON.stringify({ email: user.email, password })
    });
    if (login.status === 429) return { status: 429, body: { error: 'Too many attempts. Please try again later.' }, cookies };
    if (!login.ok) return denied();
    const auth = await login.json() as { access_token?: string; user?: { id?: string } };
    if (auth.access_token) {
      // This password check creates a separate Supabase session. Revoke only that session.
      try { await call('/auth/v1/logout?scope=local', { method: 'POST', headers: { ...authHeaders, Authorization: 'Bearer ' + auth.access_token } }); } catch { /* No token is returned to the browser. */ }
    }
    if (!auth.access_token || auth.user?.id !== sub.user_id) return denied();
    const newToken = randomBytes(32).toString('base64url');
    const claim = await rpc('analysis_tool_claim_session', {
      p_subscription_id: sub.id, p_user_id: sub.user_id, p_token_hash: hash(newToken),
      p_device_id_hash: device ? hash(device) : null
    });
    if (claim === 'busy') return { status: 409, body: { error: 'Account active on another device. Sign out there or contact your provider.' }, cookies };
    if (claim !== 'claimed') return denied();
    cookies.push(makeCookie(cookieName, newToken, 60 * 60 * 12, input.secure));
    return { status: 200, body: { ok: true }, cookies };
  } catch {
    return { status: 503, body: { error: 'Client sign-in service is temporarily unavailable.' }, cookies };
  }
}

export async function clientAuthHandler(req: IncomingMessage & { body?: unknown }, res: ServerResponse) {
  res.setHeader('Cache-Control', 'no-store');
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  try {
    let body = req.body;
    if (body === undefined && req.method === 'POST') {
      let raw = '';
      for await (const chunk of req) {
        raw += chunk.toString();
        if (Buffer.byteLength(raw) > 8192) { res.statusCode = 413; res.end(JSON.stringify({ error: 'Request too large.' })); return; }
      }
      try { body = JSON.parse(raw); } catch { body = null; }
    } else if (typeof body === 'string') {
      try { body = JSON.parse(body); } catch { body = null; }
    }
    const result = await clientAuthAction({
      method: req.method, origin: req.headers.origin, host: req.headers.host,
      cookie: req.headers.cookie, body, secure: process.env.NODE_ENV === 'production' || process.env.VERCEL === '1'
    }, {
      url: process.env.PUBLIC_SUPABASE_URL || '', anonKey: process.env.PUBLIC_SUPABASE_ANON_KEY || '',
      serviceKey: process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.SUPABASE_SECRET_KEY || ''
    });
    if (result.cookies?.length) res.setHeader('Set-Cookie', result.cookies);
    res.statusCode = result.status;
    res.end(JSON.stringify(result.body));
  } catch {
    res.statusCode = 500;
    res.end(JSON.stringify({ error: 'Request could not be completed.' }));
  }
}
