import test from 'node:test';
import assert from 'node:assert/strict';
import { analysisScanAction, calculateScan } from '../src/server/analysisScan.ts';
const provider = '11111111-1111-4111-8111-111111111111';
const user = '22222222-2222-4222-8222-222222222222';
const config = { url: 'https://project.supabase.co', anonKey: 'sb_publishable_test', serviceKey: 'sb_secret_test' };
const input = { method: 'POST', origin: 'https://example.com', host: 'example.com', secure: true,
  cookie: 'dp_provider_access=provider-token; dp_client_session=client-token',
  body: { marketId: 'vol_10_1s', digits: [7, 7, 2, 7, 1] } };
function mock(valid = true) {
  const calls = [];
  const request = async (url, init) => {
    calls.push([url, init]);
    if (url.endsWith('/auth/v1/user')) return Response.json({ id: user });
    if (url.includes('/analysis_tool_providers?')) return Response.json([{ id: provider, name: 'Seller', slug: 'seller' }]);
    if (url.includes('/rpc/analysis_tool_validate_session')) return Response.json(valid ? { sessionId: 'ok' } : null);
    return new Response(null, { status: 500 });
  };
  return { request, calls };
}
test('calculates a bounded scan from supplied digits', () => {
  const r = calculateScan('vol_10_1s', [7, 7, 2, 7, 1]);
  assert.equal(r.predictionNumber, 7);
  assert.match(r.analysisReasoning, /3 of 5/);
  assert.equal(calculateScan('unknown', [1]), null);
  assert.equal(calculateScan('vol_10_1s', [10]), null);
  assert.equal(calculateScan('vol_10_1s', []), null);
});
test('requires same-origin active client session', async () => {
  const m = mock(false);
  assert.equal((await analysisScanAction({ ...input, origin: 'https://evil.example' }, config, m.request)).status, 403);
  assert.equal(m.calls.length, 0);
  assert.equal((await analysisScanAction(input, config, m.request)).status, 401);
  assert.equal((await analysisScanAction({ ...input, cookie: '' }, config, m.request)).status, 401);
});
test('returns scan only after validation and rejects invalid samples', async () => {
  const m = mock();
  const r = await analysisScanAction(input, config, m.request);
  assert.equal(r.status, 200);
  assert.equal(r.body.result.predictionNumber, 7);
  assert.ok(m.calls.some(([u]) => u.includes('/rpc/analysis_tool_validate_session')));
  assert.equal((await analysisScanAction({ ...input, body: { marketId: 'vol_10_1s', digits: [99] } }, config, m.request)).status, 400);
});
