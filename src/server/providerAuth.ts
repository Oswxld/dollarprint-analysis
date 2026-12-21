import type { IncomingMessage, ServerResponse } from 'node:http';
import { validateSupabasePublicConfig } from '../lib/supabasePublicConfig.js';

type Config = { url: string; anonKey: string };
type Input = { method?: string; origin?: string; host?: string; cookie?: string; body: unknown; secure: boolean };
type Provider = { id: string; name: string; slug: string };
type Result = { status: number; body: Record<string, unknown>; cookies?: string[] };
type Tokens = { access_token: string; refresh_token: string; expires_in: number };
class ProviderLoginError extends Error {
  status: number;
  constructor(status: number, message: string) { super(message); this.status = status; }
}

const accessName = 'dp_provider_access';
const refreshName = 'dp_provider_refresh';
export function cookieValue(header: string | undefined, name: string) {
  const entry = (header || '').split(';').map(x => x.trim()).find(x => x.startsWith(name + '='));
  if (!entry) return '';
  try { return decodeURIComponent(entry.slice(name.length + 1)); } catch { return ''; }
}
export function makeCookie(name: string, value: string, age: number, secure: boolean) {
  return name + '=' + encodeURIComponent(value) + '; Path=/; HttpOnly; SameSite=Lax; Max-Age=' +
    Math.max(0, Math.floor(age)) + (secure ? '; Secure' : '');
}
function clearCookies(secure: boolean) {
  return [makeCookie(accessName, '', 0, secure), makeCookie(refreshName, '', 0, secure)];
}
function tokenCookies(tokens: Tokens, secure: boolean) {
  return [makeCookie(accessName, tokens.access_token, tokens.expires_in || 3600, secure),
    makeCookie(refreshName, tokens.refresh_token, 60 * 60 * 24 * 7, secure)];
}
export function sameOrigin(origin?: string, host?: string, secure = false) {
  if (!origin || !host) return false;
  try {
    const url = new URL(origin);
    return (secure ? url.protocol === 'https:' : (url.protocol === 'https:' || url.protocol === 'http:')) && url.host === host && url.origin === origin;
  } catch { return false; }
}
export async function providerAuthAction(input: Input, config: Config, request: typeof fetch = fetch): Promise<Result> {
  if (input.method !== 'POST') return { status: 405, body: { error: 'Method not allowed.' } };
  if (!sameOrigin(input.origin, input.host, input.secure)) return { status: 403, body: { error: 'Invalid request origin.' } };
  const checked = validateSupabasePublicConfig(config);
  if (!checked.ok) return { status: 503, body: { error: 'Provider sign-in is not configured.' } };
  const { url, anonKey } = checked.config;
  const data = input.body && typeof input.body === 'object' ? input.body as Record<string, unknown> : {};
  const headers = (token?: string) => ({
    apikey: anonKey, 'Content-Type': 'application/json',
    ...(token ? { Authorization: 'Bearer ' + token } : {})
  });
  const call = (path: string, init: RequestInit) => request(url + path, { ...init, signal: AbortSignal.timeout(10000) });
  async function tokenGrant(grant: string, body: Record<string, string>): Promise<Tokens | null> {
    const response = await call('/auth/v1/token?grant_type=' + grant, { method: 'POST', headers: headers(), body: JSON.stringify(body) });
    if (!response.ok) {
      if (grant === 'password') {
        if (response.status === 429) throw new ProviderLoginError(429, 'Too many sign-in attempts. Please try again later.');
        const detail = await response.json().catch(() => ({})) as { code?: string; error_code?: string };
        if (detail.code === 'email_not_confirmed' || detail.error_code === 'email_not_confirmed')
          throw new ProviderLoginError(403, 'Confirm your email in Dwellio before signing in.');
        if (response.status >= 500) throw new ProviderLoginError(503, 'Sign-in service is temporarily unavailable. Please try again.');
      }
      return null;
    }
    const tokens = await response.json() as Tokens;
    return typeof tokens.access_token === 'string' && typeof tokens.refresh_token === 'string' ? tokens : null;
  }
  async function identity(access: string): Promise<{ userId: string; provider: Provider } | null> {
    const userResponse = await call('/auth/v1/user', { headers: headers(access) });
    if (!userResponse.ok) return null;
    const user = await userResponse.json() as { id?: string };
    if (!user.id || !/^[0-9a-f-]{36}$/i.test(user.id)) return null;
    const query = new URLSearchParams({ select: 'id,name,slug', owner_user_id: 'eq.' + user.id, active: 'eq.true', limit: '1' });
    const providerResponse = await call('/rest/v1/analysis_tool_providers?' + query, { headers: headers(access) });
    if (!providerResponse.ok) throw new Error('Provider lookup failed');
    const providers = await providerResponse.json() as Provider[];
    return providers[0] ? { userId: user.id, provider: providers[0] } : null;
  }
  async function endSession(access: string) {
    if (access) {
      // Local scope preserves sessions belonging to other Dwellio applications.
      try { await call('/auth/v1/logout?scope=local', { method: 'POST', headers: headers(access) }); } catch { /* Clear local cookies regardless. */ }
    }
  }
  try {
    if (data.action === 'login') {
      const email = typeof data.email === 'string' ? data.email.trim() : '';
      const password = typeof data.password === 'string' ? data.password : '';
      if (!email || !password || email.length > 320 || password.length > 1024)
        return { status: 400, body: { error: 'Enter your email and password.' } };
      const tokens = await tokenGrant('password', { email, password });
      if (!tokens) return { status: 401, body: { error: 'Invalid email or password.' } };
      let user;
      try { user = await identity(tokens.access_token); } catch (error) { await endSession(tokens.access_token); throw error; }
      if (!user) {
        await endSession(tokens.access_token);
        return { status: 403, body: { error: 'This account has no active provider access.' } };
      }
      return { status: 200, body: { provider: user.provider }, cookies: tokenCookies(tokens, input.secure) };
    }
    if (data.action === 'session') {
      let access = cookieValue(input.cookie, accessName);
      const refresh = cookieValue(input.cookie, refreshName);
      let tokens: Tokens | null = null;
      let user = access ? await identity(access) : null;
      if (!user && refresh) {
        tokens = await tokenGrant('refresh_token', { refresh_token: refresh });
        if (tokens) { access = tokens.access_token; user = await identity(access); }
      }
      if (!user) {
        if (tokens) await endSession(tokens.access_token);
        return { status: 401, body: { error: 'Please sign in again.' }, cookies: clearCookies(input.secure) };
      }
      return { status: 200, body: { provider: user.provider }, ...(tokens ? { cookies: tokenCookies(tokens, input.secure) } : {}) };
    }
    if (data.action === 'logout') {
      let access = cookieValue(input.cookie, accessName);
      if (!access) {
        const refresh = cookieValue(input.cookie, refreshName);
        if (refresh) { const tokens = await tokenGrant('refresh_token', { refresh_token: refresh }); access = tokens?.access_token || ''; }
      }
      await endSession(access);
      return { status: 200, body: { ok: true }, cookies: [...clearCookies(input.secure), makeCookie('dp_provider_admin', '', 0, input.secure)] };
    }
    return { status: 400, body: { error: 'Unknown action.' } };
  } catch (error) {
    if (error instanceof ProviderLoginError) return { status: error.status, body: { error: error.message } };
    return { status: 503, body: { error: 'Sign-in service is temporarily unavailable. Please try again.' } };
  }
}

export async function providerAuthHandler(req: IncomingMessage & { body?: unknown }, res: ServerResponse) {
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
    const result = await providerAuthAction({
      method: req.method, origin: req.headers.origin, host: req.headers.host,
      cookie: req.headers.cookie, body,
      secure: process.env.NODE_ENV === 'production' || process.env.VERCEL === '1'
    }, { url: process.env.PUBLIC_SUPABASE_URL || '', anonKey: process.env.PUBLIC_SUPABASE_ANON_KEY || '' });
    if (result.cookies) res.setHeader('Set-Cookie', result.cookies);
    res.statusCode = result.status;
    res.end(JSON.stringify(result.body));
  } catch {
    res.statusCode = 500;
    res.end(JSON.stringify({ error: 'Request could not be completed.' }));
  }
}
