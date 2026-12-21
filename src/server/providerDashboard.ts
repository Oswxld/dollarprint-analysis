import { createHmac, timingSafeEqual, randomBytes } from 'node:crypto';
import { cookieValue, makeCookie } from './providerAuth.js';
import type { IncomingMessage, ServerResponse } from 'node:http';
import { providerAuthAction, sameOrigin } from './providerAuth.js';
import { hashClientPassword, validClientPassword } from './clientPassword.js';
import { isServiceKey } from './clientAuth.js';
import { validateSupabasePublicConfig } from '../lib/supabasePublicConfig.js';

type Config = { url: string; anonKey: string; serviceKey: string; adminSecret?: string };
type Input = { method?: string; origin?: string; host?: string; cookie?: string; body: unknown; secure: boolean };
type Result = { status: number; body: Record<string, unknown>; cookies?: string[] };
const methods = ['mpesa', 'airtel_money', 'binance_usdt_trc20'];
const uuid = (s: unknown): s is string => typeof s === 'string' && /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(s);
export async function dashboardAction(input: Input, config: Config, request: typeof fetch = fetch): Promise<Result> {
  if (input.method !== 'POST') return { status: 405, body: { error: 'Method not allowed.' } };
  if (!sameOrigin(input.origin, input.host, input.secure)) return { status: 403, body: { error: 'Invalid request origin.' } };
  const checked = validateSupabasePublicConfig(config);
  if (!checked.ok || !isServiceKey(config.serviceKey)) return { status: 503, body: { error: 'Dashboard is not configured.' } };
  const providerSession = await providerAuthAction({ ...input, body: { action: 'session' } }, checked.config, request);
  if (providerSession.status !== 200) return { status: 401, body: { error: 'Provider sign-in required.' } };
  const provider = providerSession.body.provider as { id: string; name: string; slug: string };
  const cookies = providerSession.cookies;
  const data = input.body && typeof input.body === 'object' ? input.body as Record<string, unknown> : {};
  const adminCookie = 'dp_provider_admin';
  const secret = config.adminSecret || '';
  const safeEqual = (a: string, b: string) => {
    const x = Buffer.from(a); const y = Buffer.from(b);
    return x.length === y.length && timingSafeEqual(x, y);
  };
  const sign = (value: string) => createHmac('sha256', config.serviceKey).update(value).digest('base64url');
  if (data.action === 'lock') return { status: 200, body: { ok: true }, cookies: [...(cookies || []), makeCookie(adminCookie, '', 0, input.secure)] };
  if (secret.trim().length < 3) return { status: 503, body: { error: 'Provider admin access is not configured. Set an admin secret of at least 3 characters.' }, cookies };
  if (data.action === 'unlock') {
    if (typeof data.secret !== 'string' || !safeEqual(data.secret, secret)) return { status: 403, body: { error: 'Invalid admin access key.' }, cookies };
    const payload = provider.id + '.' + (Date.now() + 15 * 60 * 1000) + '.' + randomBytes(16).toString('hex');
    return { status: 200, body: { ok: true }, cookies: [...(cookies || []), makeCookie(adminCookie, payload + '.' + sign(payload), 900, input.secure)] };
  }
  const parts = cookieValue(input.cookie, adminCookie).split('.');
  const payload = parts.slice(0, 3).join('.');
  if (parts.length !== 4 || parts[0] !== provider.id || !Number.isFinite(Number(parts[1])) ||
      Number(parts[1]) <= Date.now() || !safeEqual(parts[3], sign(payload)))
    return { status: 403, body: { error: 'Provider admin unlock required.' }, cookies };
  const headers = { apikey: config.serviceKey, 'Content-Type': 'application/json',
    ...(config.serviceKey.startsWith('sb_secret_') ? {} : { Authorization: 'Bearer ' + config.serviceKey }) };
  const call = (path: string, init: RequestInit = {}) => request(checked.config.url + path, {
    ...init, headers: { ...headers, ...init.headers }, signal: AbortSignal.timeout(10000)
  });
  async function rpc(name: string, args: Record<string, unknown>) {
    const response = await call('/rest/v1/rpc/' + name, { method: 'POST', body: JSON.stringify(args) });
    if (!response.ok) {
      const error = await response.json().catch(() => ({})) as { code?: string };
      if (error.code === '23505') throw new Error('Username or payment reference already exists.');
      throw new Error('The change could not be saved. Check the details and try again.');
    }
    return response.json() as Promise<unknown>;
  }
  async function rows(table: string, params: Record<string, string>) {
    const all: Record<string, unknown>[] = [];
    for (let offset = 0; offset < 10000; offset += 500) {
      const query = new URLSearchParams({ ...params, limit: '500', offset: String(offset) });
      const response = await call('/rest/v1/' + table + '?' + query);
      if (!response.ok) {
        const error = await response.json().catch(() => ({})) as { code?: string };
        const section = table.replace(/^analysis_tool_/, '');
        console.warn('Provider dashboard query failed', { section, status: response.status, code: error.code });
        throw new Error('Could not load dashboard ' + section + '. Please try again.');
      }
      const page = await response.json() as Record<string, unknown>[];
      all.push(...page);
      if (page.length < 500) return all;
    }
    throw new Error('Too many records to display.');
  }
  const fail = (error: string) => ({ status: 400, body: { error }, cookies });
  try {
    if (data.action === 'snapshot') {
      const [clients, payments, sessions] = await Promise.all([
        rows('analysis_tool_subscriptions', { select: 'id,client_username,status,starts_at,expires_at,created_at', provider_id: 'eq.' + provider.id, order: 'id' }),
        rows('analysis_tool_payments', { select: 'id,subscription_id,method,reference,amount,currency,status,created_at', provider_id: 'eq.' + provider.id, order: 'id' }),
        rows('analysis_tool_sessions', {
          select: 'id,subscription_id,last_seen_at,expires_at,analysis_tool_subscriptions!analysis_tool_sessions_subscription_fkey!inner(provider_id)',
          'analysis_tool_subscriptions.provider_id': 'eq.' + provider.id,
          revoked_at: 'is.null', expires_at: 'gt.' + new Date().toISOString(), order: 'id'
        })
      ]);
      return { status: 200, body: { provider, clients, payments, sessions }, cookies };
    }
    if (data.action === 'manage') {
      if (!uuid(data.subscriptionId) || !['extend','suspend','reset','resume'].includes(String(data.operation))) return fail('Invalid client action.');
      const days = Number(data.days || 0);
      if (data.operation === 'extend' && (!Number.isInteger(days) || days < 1 || days > 365)) return fail('Choose 1–365 days.');
      const ok = await rpc('analysis_tool_manage_client', { p_provider_id: provider.id, p_subscription_id: data.subscriptionId,
        p_action: data.operation, p_days: days });
      if (!ok) return fail('This action is unavailable for the selected client.');
      return { status: 200, body: { ok: true }, cookies };
    }
    if (data.action === 'verify_payment') {
      if (!uuid(data.paymentId) || data.confirmed !== true) return fail('Confirm the payment first.');
      const ownerQuery = new URLSearchParams({ select: 'owner_user_id', id: 'eq.' + provider.id, active: 'eq.true' });
      const ownerResponse = await call('/rest/v1/analysis_tool_providers?' + ownerQuery);
      const owner = ownerResponse.ok ? (await ownerResponse.json() as { owner_user_id: string }[])[0] : null;
      if (!owner) return fail('Provider unavailable.');
      const query = new URLSearchParams({ id: 'eq.' + data.paymentId, provider_id: 'eq.' + provider.id, status: 'eq.pending' });
      const response = await call('/rest/v1/analysis_tool_payments?' + query, {
        method: 'PATCH', headers: { Prefer: 'return=representation' },
        body: JSON.stringify({ status: 'verified', verified_by: owner.owner_user_id, verified_at: new Date().toISOString() })
      });
      if (!response.ok || !(await response.json() as unknown[]).length) return fail('Pending payment not found.');
      return { status: 200, body: { ok: true }, cookies };
    }
    const method = String(data.method || '');
    const reference = typeof data.reference === 'string' ? data.reference.trim() : '';
    const currency = typeof data.currency === 'string' ? data.currency.trim().toUpperCase() : '';
    const amount = Number(data.amount);
    if (!methods.includes(method) || !reference || reference.length > 120 || !/^[A-Z]{3,10}$/.test(currency) ||
        !Number.isFinite(amount) || amount <= 0 || amount > 1e12) return fail('Enter valid payment details.');
    if (data.action === 'activate') {
      const username = typeof data.username === 'string' ? data.username.trim().toLowerCase() : '';
      const password = typeof data.password === 'string' ? data.password : '';
      const start = typeof data.start === 'string' ? Date.parse(data.start) : NaN;
      const expiry = typeof data.expiry === 'string' ? Date.parse(data.expiry) : NaN;
      if (!/^[a-z0-9][a-z0-9_.-]{2,39}$/.test(username)) return fail('Use a client username of 3–40 characters, without spaces.');
      if (!validClientPassword(password)) return fail('Enter a nonblank client password of up to 128 characters.');
      if (!Number.isFinite(start) || !Number.isFinite(expiry) || expiry <= start || expiry <= Date.now())
        return fail('Choose valid subscription dates with a future expiry.');
      if (data.verified !== true) return fail('Confirm the payment first.');
      const passwordHash = await hashClientPassword(password);
      await rpc('analysis_tool_activate_subaccount', {
        p_provider_id: provider.id, p_username: username, p_password_hash: passwordHash,
        p_start: new Date(start).toISOString(), p_expiry: new Date(expiry).toISOString(),
        p_method: method, p_reference: reference, p_amount: amount, p_currency: currency
      });
      return { status: 200, body: { ok: true }, cookies };
    }
    if (data.action === 'payment') {
      if (!uuid(data.subscriptionId) || typeof data.verified !== 'boolean') return fail('Select a client and verification status.');
      await rpc('analysis_tool_record_payment', { p_provider_id: provider.id, p_subscription_id: data.subscriptionId,
        p_method: method, p_reference: reference, p_amount: amount, p_currency: currency, p_verified: data.verified });
      return { status: 200, body: { ok: true }, cookies };
    }
    return fail('Unknown action.');
  } catch (error) {
    return { status: 400, body: { error: error instanceof Error ? error.message : 'Dashboard request failed.' }, cookies };
  }
}

export async function dashboardHandler(req: IncomingMessage & { body?: unknown }, res: ServerResponse) {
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
    const result = await dashboardAction({ method: req.method, origin: req.headers.origin, host: req.headers.host,
      cookie: req.headers.cookie, body, secure: process.env.NODE_ENV === 'production' || process.env.VERCEL === '1'
    }, { url: process.env.PUBLIC_SUPABASE_URL || '', anonKey: process.env.PUBLIC_SUPABASE_ANON_KEY || '',
      adminSecret: process.env.ANALYSIS_TOOL_PROVIDER_ADMIN_SECRET || '',
      serviceKey: process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.SUPABASE_SECRET_KEY || '' });
    if (result.cookies?.length) res.setHeader('Set-Cookie', result.cookies);
    res.statusCode = result.status;
    res.end(JSON.stringify(result.body));
  } catch {
    res.statusCode = 500; res.end(JSON.stringify({ error: 'Dashboard request failed.' }));
  }
}
