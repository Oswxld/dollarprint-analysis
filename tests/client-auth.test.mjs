import test from 'node:test';
import assert from 'node:assert/strict';
import { hashClientPassword } from '../src/server/clientPassword.ts';
import { clientAuthAction } from '../src/server/clientAuth.ts';

const config = { url: 'https://example.supabase.co', anonKey: 'sb_publishable_test', serviceKey: 'sb_secret_test' };
const base = { method: 'POST', origin: 'https://dollarprint.example', host: 'dollarprint.example', secure: true,
  cookie: 'dp_provider_access=provider-token' };
const providerUser = '11111111-1111-1111-1111-111111111111';
const storedHash = await hashClientPassword('client-password');
function fake({ claim = 'claimed', session = null, active = true, rateLimited = false } = {}) {
  const calls = [];
  const request = async (url, init = {}) => {
    const path = new URL(url).pathname;
    calls.push({ path, init });
    if (path === '/auth/v1/user') return Response.json({ id: providerUser });
    if (path === '/rest/v1/analysis_tool_providers') return Response.json([{ id: 'provider-id', name: 'Mash Traders', slug: 'mashtraders' }]);
    if (path === '/rest/v1/rpc/analysis_tool_begin_subaccount_login') return Response.json(rateLimited ? { rateLimited: true } :
      active ? { subscriptionId: 'subscription-id', passwordHash: storedHash } : null);
    if (path === '/rest/v1/rpc/analysis_tool_claim_subaccount_session') return Response.json(claim);
    if (path === '/rest/v1/rpc/analysis_tool_validate_session') return Response.json(session);
    if (path === '/rest/v1/analysis_tool_sessions') return new Response(null, { status: 204 });
    throw new Error('Unexpected path ' + path);
  };
  return { request, calls };
}
test('successful login issues only a hashed server-side session claim', async () => {
  const { request, calls } = fake();
  const result = await clientAuthAction({ ...base, body: { action: 'login', username: 'client1', password: 'client-password', deviceId: 'device' } }, config, request);
  assert.equal(result.status, 200);
  const cookie = result.cookies.find(c => c.startsWith('dp_client_session='));
  assert.ok(cookie.includes('HttpOnly') && cookie.includes('Secure'));
  const claim = JSON.parse(calls.find(c => c.path.endsWith('claim_subaccount_session')).init.body);
  assert.match(claim.p_token_hash, /^[0-9a-f]{64}$/);
  assert.equal(cookie.includes(claim.p_token_hash), false);
  assert.equal(JSON.stringify(result.body).includes(storedHash), false);
  assert.equal(claim.p_provider_id, 'provider-id');
  assert.equal(claim.p_subscription_id, 'subscription-id');
  assert.equal(calls.some(c => c.path.startsWith('/auth/v1/admin') || c.path === '/auth/v1/token'), false);
});
test('busy and suspended subscriptions cannot acquire sessions', async () => {
  for (const options of [{ claim: 'busy' }, { active: false }]) {
    const { request } = fake(options);
    const result = await clientAuthAction({ ...base, body: { action: 'login', username: 'client1', password: 'client-password' } }, config, request);
    assert.ok([401, 409].includes(result.status));
    assert.ok(!(result.cookies || []).some(c => c.startsWith('dp_client_session=')));
  }
});
test('checks revocation and logout', async () => {
  const { request, calls } = fake();
  const result = await clientAuthAction({ ...base, cookie: base.cookie + '; dp_client_session=token', body: { action: 'check' } }, config, request);
  assert.equal(result.status, 401);
  const logout = await clientAuthAction({ ...base, cookie: base.cookie + '; dp_client_session=token', body: { action: 'logout' } }, config, request);
  assert.equal(logout.status, 200);
  assert.ok(calls.some(c => c.path === '/rest/v1/analysis_tool_sessions' && c.init.method === 'PATCH'));
});
test('requires a server key and rejects cross-origin requests', async () => {
  const { request, calls } = fake();
  assert.equal((await clientAuthAction({ ...base, body: { action: 'check' } }, { ...config, serviceKey: config.anonKey }, request)).status, 503);
  assert.equal((await clientAuthAction({ ...base, origin: 'https://evil.example', body: {} }, config, request)).status, 403);
  assert.equal(calls.length, 0);
});

test('wrong passwords and limited attempts never claim a session', async () => {
  for (const [options, password, status] of [[{}, 'wrong-password', 401], [{ rateLimited: true }, 'client-password', 429]]) {
    const { request, calls } = fake(options);
    const result = await clientAuthAction({ ...base, body: { action: 'login', username: 'client1', password } }, config, request);
    assert.equal(result.status, status);
    assert.equal(calls.some(c => c.path.endsWith('claim_subaccount_session')), false);
  }
});
