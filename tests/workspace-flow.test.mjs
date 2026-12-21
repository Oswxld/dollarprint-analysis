import test from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { masterAdminAction } from '../src/server/masterAdmin.ts';
import { providerAuthAction } from '../src/server/providerAuth.ts';
import { dashboardAction } from '../src/server/providerDashboard.ts';
import { clientAuthAction } from '../src/server/clientAuth.ts';
import { analysisScanAction } from '../src/server/analysisScan.ts';
import { analysisComputeAction } from '../src/server/analysisCompute.ts';

const ids = {
  master: '11111111-1111-4111-8111-111111111111',
  owner: '22222222-2222-4222-8222-222222222222',
  client: '33333333-3333-4333-8333-333333333333',
  provider: '44444444-4444-4444-8444-444444444444',
  sub: '55555555-5555-4555-8555-555555555555',
  payment: '66666666-6666-4666-8666-666666666666'
};
const config = { url: 'https://project.supabase.co', anonKey: 'sb_publishable_test',
  serviceKey: 'sb_secret_test', adminSecret: 'a'.repeat(48) };
const base = { method: 'POST', origin: 'https://example.com', host: 'example.com', secure: true };
const hash = x => createHash('sha256').update(x).digest('hex');
const cookies = result => (result.cookies || []).map(c => c.split(';')[0]).join('; ');

// An in-memory Supabase HTTP double. The SQL transaction is also tested separately in Dwellio.
function database() {
  let subscription = null, session = null, rate = 0, payment = null;
  const users = { master: ids.master, owner: ids.owner };
  const provider = { id: ids.provider, name: 'Mash Traders', slug: 'mashtraders', owner_user_id: ids.owner, active: true };
  async function request(raw, init = {}) {
    const url = new URL(raw), path = url.pathname, method = init.method || 'GET';
    const body = init.body ? JSON.parse(init.body) : {};
    if (path === '/auth/v1/token') {
      const who = String(body.email || '').split('@')[0];
      if (!users[who] || body.password !== 'test-password') return new Response(null, { status: 400 });
      return Response.json({ access_token: who, refresh_token: 'refresh-' + who, expires_in: 3600, user: { id: users[who] } });
    }
    if (path === '/auth/v1/user') {
      const who = String(init.headers?.Authorization || '').replace('Bearer ', '');
      return users[who] ? Response.json({ id: users[who] }) : new Response(null, { status: 401 });
    }
    if (path === '/auth/v1/logout') return Response.json({});
    if (path.endsWith('/analysis_tool_admins')) return Response.json(url.searchParams.get('user_id') === 'eq.' + ids.master ? [{ user_id: ids.master }] : []);
    if (path.endsWith('/analysis_tool_providers')) {
      if (method === 'PATCH') { rate = body.commission_bps; return Response.json([{ id: ids.provider }]); }
      const owner = url.searchParams.get('owner_user_id');
      return Response.json(!owner || owner === 'eq.' + ids.owner ? [provider] : []);
    }
    if (path.endsWith('/analysis_tool_subscriptions')) return Response.json(subscription ? [subscription] : []);
    if (path.endsWith('/analysis_tool_payments')) return Response.json(payment ? [payment] : []);
    if (path.endsWith('/analysis_tool_sessions')) return Response.json([]);
    if (path.includes('/rpc/')) {
      const fn = path.split('/').pop();
      if (fn === 'analysis_tool_find_auth_user') return Response.json(ids.client);
      if (fn === 'analysis_tool_activate_subaccount') {
        subscription = { id: ids.sub, provider_id: ids.provider, client_username: body.p_username, passwordHash: body.p_password_hash,
          status: 'active', starts_at: body.p_start, expires_at: body.p_expiry };
        payment = { id: ids.payment, subscription_id: ids.sub, provider_id: ids.provider, status: 'verified', amount: body.p_amount, currency: body.p_currency };
        assert.equal(rate, 1250);
        return Response.json(ids.sub);
      }
      if (fn === 'analysis_tool_begin_subaccount_login') return Response.json(subscription?.client_username === body.p_username && body.p_provider_id === ids.provider && subscription.status === 'active' ? { subscriptionId: ids.sub, passwordHash: subscription.passwordHash } : null);
      if (fn === 'analysis_tool_claim_subaccount_session') {
        assert.equal(body.p_provider_id, ids.provider);
        assert.equal(body.p_password_hash, subscription.passwordHash);
        session = body.p_token_hash; return Response.json('claimed');
      }
      if (fn === 'analysis_tool_validate_session') {
        return Response.json(session && session === body.p_token_hash && body.p_provider_id === ids.provider && subscription?.status === 'active'
          ? { sessionId: 'session', subscriptionId: ids.sub, userId: ids.sub } : null);
      }
      if (fn === 'analysis_tool_manage_client') {
        if (body.p_provider_id !== ids.provider || body.p_subscription_id !== ids.sub) return Response.json(false);
        if (body.p_action === 'reset' || body.p_action === 'suspend') session = null;
        if (body.p_action === 'suspend') subscription.status = 'suspended';
        return Response.json(true);
      }
    }
    throw new Error('Unexpected test request: ' + method + ' ' + path);
  }
  return request;
}
test('master → provider → client → protected analysis → reset', async () => {
  const request = database();
  const master = await masterAdminAction({ ...base, body: { action: 'login', email: 'master@example.com', password: 'test-password' } }, config, request);
  assert.equal(master.status, 200);
  assert.equal((await masterAdminAction({ ...base, cookie: cookies(master), body: { action: 'rate', providerId: ids.provider, bps: 1250 } }, config, request)).status, 200);
  const provider = await providerAuthAction({ ...base, body: { action: 'login', email: 'owner@example.com', password: 'test-password' } }, config, request);
  assert.equal(provider.status, 200);
  const providerCookie = cookies(provider);
  assert.equal((await dashboardAction({ ...base, cookie: providerCookie, body: { action: 'snapshot' } }, config, request)).status, 403);
  const unlock = await dashboardAction({ ...base, cookie: providerCookie, body: { action: 'unlock', secret: config.adminSecret } }, config, request);
  const dashboardCookie = providerCookie + '; ' + cookies(unlock);
  const activation = await dashboardAction({ ...base, cookie: dashboardCookie, body: {
    action: 'activate', password: 'test-password', username: 'client123', start: '2020-01-01', expiry: '2099-01-01',
    method: 'mpesa', reference: 'TEST-123', amount: 100, currency: 'KES', verified: true
  } }, config, request);
  assert.equal(activation.status, 200);
  const login = await clientAuthAction({ ...base, cookie: providerCookie, body: {
    action: 'login', username: 'client123', password: 'test-password', deviceId: 'test-browser'
  } }, config, request);
  assert.equal(login.status, 200);
  const clientCookie = providerCookie + '; ' + cookies(login);
  const scan = { ...base, cookie: clientCookie, body: { marketId: 'vol_10_1s', digits: [7, 7, 2] } };
  assert.equal((await analysisScanAction(scan, config, request)).status, 200);
  assert.equal((await analysisComputeAction({ ...scan, body: { kind: 'circles', payload: { digits: [7, 7, 2], target: 7 } } }, config, request)).status, 200);
  assert.equal((await dashboardAction({ ...base, cookie: dashboardCookie, body: { action: 'manage', subscriptionId: ids.sub, operation: 'reset' } }, config, request)).status, 200);
  assert.equal((await analysisScanAction(scan, config, request)).status, 401);
  assert.equal((await analysisComputeAction({ ...scan, body: { kind: 'circles', payload: { digits: [7], target: 7 } } }, config, request)).status, 401);
});
