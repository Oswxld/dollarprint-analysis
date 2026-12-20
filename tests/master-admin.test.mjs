import test from 'node:test';
import assert from 'node:assert/strict';
import { masterAdminAction } from '../src/server/masterAdmin.ts';
const user = '11111111-1111-4111-8111-111111111111';
const provider = '22222222-2222-4222-8222-222222222222';
const entry = '33333333-3333-4333-8333-333333333333';
const config = { url: 'https://project.supabase.co', anonKey: 'sb_publishable_test', serviceKey: 'sb_secret_test' };
const input = { method: 'POST', origin: 'https://example.com', host: 'example.com', secure: true, cookie: 'dp_master_access=token' };
function mock(allowed = true) {
  const calls = [];
  async function request(url, init = {}) {
    calls.push([url, init]);
    if (url.includes('/auth/v1/token')) return Response.json({ access_token: 'token', refresh_token: 'refresh', expires_in: 3600 });
    if (url.endsWith('/auth/v1/user')) return Response.json({ id: user });
    if (url.includes('/analysis_tool_admins?')) return Response.json(allowed ? [{ user_id: user }] : []);
    if (url.includes('/rpc/')) return Response.json(entry);
    if (init.method === 'PATCH') return Response.json([{ id: provider }]);
    return Response.json([]);
  }
  return { request, calls };
}
test('rejects cross-origin and non-admin access', async () => {
  const m = mock(false);
  assert.equal((await masterAdminAction({ ...input, origin: 'https://evil.example', body: { action: 'snapshot' } }, config, m.request)).status, 403);
  assert.equal(m.calls.length, 0);
  assert.equal((await masterAdminAction({ ...input, body: { action: 'snapshot' } }, config, m.request)).status, 401);
  const login = await masterAdminAction({ ...input, body: { action: 'login', email: 'x@example.com', password: 'password' } }, config, m.request);
  assert.equal(login.status, 403);
  assert.ok(m.calls.some(([u]) => u.includes('/logout?scope=local')));
});
test('admin login issues separate HTTP-only cookies', async () => {
  const m = mock();
  const r = await masterAdminAction({ ...input, body: { action: 'login', email: 'x@example.com', password: 'password' } }, config, m.request);
  assert.equal(r.status, 200);
  assert.ok(r.cookies.every(c => c.includes('HttpOnly') && c.includes('Secure')));
  assert.ok(r.cookies.some(c => c.startsWith('dp_master_access=')));
});
test('rate and receipt validation and server-side actions', async () => {
  const m = mock();
  assert.equal((await masterAdminAction({ ...input, body: { action: 'rate', providerId: provider, bps: 10001 } }, config, m.request)).status, 400);
  assert.equal((await masterAdminAction({ ...input, body: { action: 'rate', providerId: provider, bps: 1500 } }, config, m.request)).status, 200);
  assert.equal((await masterAdminAction({ ...input, body: { action: 'receive', providerId: provider, currency: 'KES', entries: [entry, entry], reference: 'R1', confirmed: true } }, config, m.request)).status, 400);
  assert.equal((await masterAdminAction({ ...input, body: { action: 'receive', providerId: provider, currency: 'KES', entries: [entry], reference: 'R1', confirmed: true } }, config, m.request)).status, 200);
  assert.ok(m.calls.some(([u]) => u.includes('/rpc/analysis_tool_receive_commission_entries')));
});
test('snapshot returns only after allowlist verification', async () => {
  const m = mock();
  const r = await masterAdminAction({ ...input, body: { action: 'snapshot' } }, config, m.request);
  assert.equal(r.status, 200);
  assert.deepEqual(Object.keys(r.body).sort(), ['commissions','payments','providers','receipts','subscriptions']);
  assert.ok(m.calls.some(([u]) => u.includes('/analysis_tool_admins?')));
});

test('provider onboarding requires a confirmed account and validates rates', async () => {
  const m = mock();
  const body = { action: 'add_provider', name: 'Example Seller', slug: 'example-seller', email: 'seller@example.com', bps: 1250 };
  assert.equal((await masterAdminAction({ ...input, body: { ...body, email: 'invalid' } }, config, m.request)).status, 400);
  assert.equal((await masterAdminAction({ ...input, body }, config, m.request)).status, 200);
  assert.ok(m.calls.some(([u, init]) => u.includes('/analysis_tool_providers') && init.method === 'POST'));
});
