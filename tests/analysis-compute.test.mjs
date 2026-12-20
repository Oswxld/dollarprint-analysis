import test from 'node:test';
import assert from 'node:assert/strict';
import { computeEntry, computeRanking, computeCircles } from '../src/server/analysisCalculations.ts';
import { analysisComputeAction } from '../src/server/analysisCompute.ts';
import { INITIAL_VOLATILITY_MARKETS as markets } from '../src/data/markets.ts';

test('server calculations retain expected shapes', () => {
  const entry = computeEntry(markets);
  for (const m of markets) {
    assert.notEqual(entry[m.id].entryNumber, entry[m.id].predictionNumber);
    assert.notEqual(entry[m.id].secondaryPrediction, entry[m.id].predictionNumber);
  }
  for (const strategy of ['BEST_DCIRCLES','OVER_1','OVER_2','OVER_4','PARITY_BIAS','SEQUENTIAL']) {
    const ranked = computeRanking(markets, strategy);
    assert.equal(ranked.length, markets.length);
    assert.ok(ranked.every(m => Number.isFinite(m.strategyScore)));
  }
  const stats = computeCircles([7, 7, 2], 7);
  assert.equal(stats.length, 10);
  assert.equal(stats[7].count, 2);
});
test('rejects unauthenticated and cross-origin requests', async () => {
  const input = { method: 'POST', origin: 'https://example.com', host: 'example.com', secure: true,
    body: { kind: 'circles', payload: { digits: [7], target: 7 } } };
  const config = { url: 'https://project.supabase.co', anonKey: 'sb_publishable_test', serviceKey: 'sb_secret_test' };
  assert.equal((await analysisComputeAction(input, config)).status, 401);
  assert.equal((await analysisComputeAction({ ...input, origin: 'https://evil.example' }, config)).status, 403);
});
