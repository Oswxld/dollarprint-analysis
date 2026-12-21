import test from 'node:test';
import assert from 'node:assert/strict';
import { dashboardAction } from '../src/server/providerDashboard.ts';
const id = '11111111-1111-4111-8111-111111111111';
const user = '22222222-2222-4222-8222-222222222222';
const input = { method: 'POST', origin: 'https://example.com', host: 'example.com', cookie: 'dp_provider_access=token', secure: true };
const config = { url: 'https://project.supabase.co', anonKey: 'sb_publishable_test', serviceKey: 'sb_secret_test', adminSecret: 'a'.repeat(48) };
function mock() {
  const calls = [];
  const request = async (url, init = {}) => {
    calls.push([url, init]);
    if (url.endsWith('/auth/v1/user')) return Response.json({ id: user });
    if (url.includes('/analysis_tool_providers?')) return Response.json([{ id, name: 'Mash Traders', slug: 'mashtraders', owner_user_id: user }]);
    if (url.includes('/analysis_tool_sessions?')) {
      const query = new URL(url).searchParams;
      if (!query.get('select')?.includes('analysis_tool_subscriptions!analysis_tool_sessions_subscription_fkey!inner(provider_id)'))
        return Response.json({ code: 'PGRST201' }, { status: 300 });
      if (query.get('analysis_tool_subscriptions.provider_id') !== 'eq.' + id) return Response.json({ code: 'scope' }, { status: 400 });
    }
    if (url.includes('/rpc/')) return Response.json(id);
    if (init.method === 'PATCH') return Response.json([{ id }]);
    return Response.json([]);
  };
  return { calls, request };
}
test('rejects cross-origin and unauthenticated requests', async () => {
  const m = mock();
  assert.equal((await dashboardAction({ ...input, origin: 'https://evil.example', body: { action: 'snapshot' } }, config, m.request)).status, 403);
  assert.equal(m.calls.length, 0);
  assert.equal((await dashboardAction({ ...input, cookie: '', body: { action: 'snapshot' } }, config, m.request)).status, 401);
});
async function unlocked(m) {
  const r = await dashboardAction({ ...input, body: { action: 'unlock', secret: config.adminSecret } }, config, m.request);
  assert.equal(r.status, 200);
  return { ...input, cookie: input.cookie + '; ' + r.cookies.find(c => c.startsWith('dp_provider_admin=')).split(';')[0] };
}
test('snapshot scopes every record query to the provider', async () => {
  const m = mock();
  const access = await unlocked(m);
  const result = await dashboardAction({ ...access, body: { action: 'snapshot' } }, config, m.request);
  assert.equal(result.status, 200);
  const calls = m.calls.filter(([u]) => /analysis_tool_(subscriptions|payments|sessions)\?/.test(u));
  assert.equal(calls.length, 3);
  for (const [url] of calls) assert.ok(decodeURIComponent(url).includes('eq.' + id));
});
test('activation requires verified payment and uses the authenticated provider', async () => {
  const m = mock();
  const access = await unlocked(m);
  const body = { action: 'activate', username: 'client123', password: '123', start: '2026-01-01', expiry: '2099-01-01', method: 'mpesa', reference: 'ABC123', amount: 2500, currency: 'KES', verified: true, providerId: user };
  assert.equal((await dashboardAction({ ...access, body: { ...body, verified: false } }, config, m.request)).status, 400);
  assert.equal((await dashboardAction({ ...access, body }, config, m.request)).status, 200);
  const call = m.calls.find(([u]) => u.includes('/rpc/analysis_tool_activate_subaccount'));
  const params = JSON.parse(call[1].body);
  assert.equal(params.p_provider_id, id);
  assert.match(params.p_password_hash, /^scrypt\$/);
  assert.equal(params.p_user_id, undefined);
  assert.equal(params.p_email, undefined);
  assert.equal(params.p_password, undefined);
  assert.notEqual(params.p_password_hash, '123');
  assert.equal(m.calls.some(([u]) => u.includes('analysis_tool_find_auth_user')), false);
});
test('management and payment validation', async () => {
  const m = mock();
  const access = await unlocked(m);
  assert.equal((await dashboardAction({ ...access, body: { action: 'manage', subscriptionId: id, operation: 'extend', days: 0 } }, config, m.request)).status, 400);
  assert.equal((await dashboardAction({ ...access, body: { action: 'manage', subscriptionId: id, operation: 'reset' } }, config, m.request)).status, 200);
  assert.equal((await dashboardAction({ ...access, body: { action: 'verify_payment', paymentId: id } }, config, m.request)).status, 400);
  assert.equal((await dashboardAction({ ...access, body: { action: 'verify_payment', paymentId: id, confirmed: true } }, config, m.request)).status, 200);
});

test('shared provider credentials cannot access admin data without the private key', async () => {
  const m = mock();
  assert.equal((await dashboardAction({ ...input, body: { action: 'snapshot' } }, config, m.request)).status, 403);
  assert.equal((await dashboardAction({ ...input, body: { action: 'unlock', secret: 'wrong' } }, config, m.request)).status, 403);
  assert.equal((await dashboardAction({ ...input, body: { action: 'unlock', secret: config.adminSecret } }, { ...config, adminSecret: '' }, m.request)).status, 503);
});

test('accepts a configured admin secret of three or more characters', async () => {
  for (const secret of ['abc', 'abcdefg']) {
    const m = mock();
    const configured = { ...config, adminSecret: secret };
    const unlocked = await dashboardAction({ ...input, body: { action: 'unlock', secret } }, configured, m.request);
    assert.equal(unlocked.status, 200);
    const adminCookie = unlocked.cookies.find(c => c.startsWith('dp_provider_admin=')).split(';')[0];
    assert.equal((await dashboardAction({ ...input, cookie: input.cookie + '; ' + adminCookie, body: { action: 'snapshot' } }, configured, m.request)).status, 200);
    assert.equal((await dashboardAction({ ...input, body: { action: 'unlock', secret: 'wrong' } }, configured, m.request)).status, 403);
    assert.equal((await dashboardAction({ ...input, body: { action: 'snapshot' } }, configured, m.request)).status, 403);
  }
});
test('rejects missing, blank or shorter-than-three-character admin secrets', async () => {
  for (const secret of ['', 'ab', '   ']) {
    const m = mock();
    const result = await dashboardAction({ ...input, body: { action: 'unlock', secret } }, { ...config, adminSecret: secret }, m.request);
    assert.equal(result.status, 503);
    assert.match(result.body.error, /at least 3 characters/);
  }
});
