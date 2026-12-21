import test from 'node:test';
import assert from 'node:assert/strict';
import { providerAuthAction } from '../src/server/providerAuth.ts';

const config = { url: 'https://example.supabase.co', anonKey: 'sb_publishable_test' };
const base = { method: 'POST', origin: 'https://dollarprint.example', host: 'dollarprint.example', secure: true };
const userId = '12345678-1234-1234-1234-123456789abc';
const provider = { id: 'provider-id', name: 'Mash Traders', slug: 'mashtraders' };
function fakeFetch({ allowed = true } = {}) {
  const calls = [];
  const request = async (url, init) => {
    calls.push([String(url), init]);
    if (String(url).includes('/token?')) return Response.json({ access_token: 'access', refresh_token: 'refresh', expires_in: 3600 });
    if (String(url).includes('/auth/v1/user')) return Response.json({ id: userId });
    if (String(url).includes('/rest/v1/analysis_tool_providers')) return Response.json(allowed ? [provider] : []);
    if (String(url).includes('/logout?scope=local')) return new Response(null, { status: 204 });
    throw new Error('Unexpected request');
  };
  return { request, calls };
}
test('rejects cross-origin and insecure production requests before contacting Supabase', async () => {
  const { request, calls } = fakeFetch();
  const result = await providerAuthAction({ ...base, origin: 'https://evil.example', body: { action: 'login' } }, config, request);
  assert.equal(result.status, 403);
  assert.equal(calls.length, 0);
  assert.equal((await providerAuthAction({ ...base, origin: 'http://dollarprint.example', body: {} }, config, request)).status, 403);
});
test('provider login verifies identity and membership and sets protected cookies', async () => {
  const { request, calls } = fakeFetch();
  const result = await providerAuthAction({ ...base, body: { action: 'login', email: 'provider@example.com', password: 'test' } }, config, request);
  assert.equal(result.status, 200);
  assert.deepEqual(result.body, { provider });
  assert.equal(calls.length, 3);
  assert.ok(result.cookies.every(c => c.includes('HttpOnly') && c.includes('Secure') && c.includes('SameSite=Lax')));
  assert.equal(JSON.stringify(result.body).includes('refresh'), false);
});
test('non-provider accounts are denied and only their new local session is logged out', async () => {
  const { request, calls } = fakeFetch({ allowed: false });
  const result = await providerAuthAction({ ...base, body: { action: 'login', email: 'user@example.com', password: 'test' } }, config, request);
  assert.equal(result.status, 403);
  assert.equal(result.cookies, undefined);
  assert.ok(calls.some(([url]) => url.includes('logout?scope=local')));
});
test('refreshes an existing session and logout clears cookies', async () => {
  const { request } = fakeFetch();
  const session = await providerAuthAction({ ...base, cookie: 'dp_provider_refresh=refresh', body: { action: 'session' } }, config, request);
  assert.equal(session.status, 200);
  assert.equal(session.cookies.length, 2);
  const logout = await providerAuthAction({ ...base, cookie: 'dp_provider_access=access', body: { action: 'logout' } }, config, request);
  assert.equal(logout.status, 200);
  assert.ok(logout.cookies.every(c => c.includes('Max-Age=0')));
});
test('missing configuration fails closed', async () => {
  const { request, calls } = fakeFetch();
  assert.equal((await providerAuthAction({ ...base, body: { action: 'login' } }, { url: '', anonKey: '' }, request)).status, 503);
  assert.equal(calls.length, 0);
});

test('reports rate limiting and unconfirmed email without exposing upstream details', async () => {
  for (const [status, code, expected, message] of [
    [429, 'over_request_rate_limit', 429, /Too many/],
    [400, 'email_not_confirmed', 403, /Confirm your email/],
    [503, 'internal_error', 503, /temporarily unavailable/],
    [400, 'invalid_credentials', 401, /Invalid email or password/]
  ]) {
    const request = async () => Response.json({ code }, { status });
    const result = await providerAuthAction({ ...base, body: { action: 'login', email: 'provider@example.com', password: 'test' } }, config, request);
    assert.equal(result.status, expected);
    assert.match(result.body.error, message);
  }
});
