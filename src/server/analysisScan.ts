import type { IncomingMessage, ServerResponse } from 'node:http';
import { INITIAL_VOLATILITY_MARKETS } from '../data/markets.ts';
import type { ScanResult } from '../types.ts';
import { clientAuthAction } from './clientAuth.ts';
type Config = { url: string; anonKey: string; serviceKey: string };
type Input = { method?: string; origin?: string; host?: string; cookie?: string; secure: boolean; body: unknown };
type Result = { status: number; body: Record<string, unknown>; cookies?: string[] };

export function calculateScan(marketId: string, digits: number[]): ScanResult | null {
  const market = INITIAL_VOLATILITY_MARKETS.find(m => m.id === marketId);
  if (!market || !Array.isArray(digits) || !digits.length || digits.length > 100 ||
      !digits.every(d => Number.isInteger(d) && d >= 0 && d <= 9)) return null;
  const counts = Array<number>(10).fill(0);
  for (const digit of digits) counts[digit]++;
  let modalDigit = market.predictionNumber;
  let highestCount = counts[modalDigit] || 0;
  for (let d = 0; d <= 9; d++) {
    const count = counts[d];
    if (count > highestCount || (count === highestCount && count > 0 &&
        digits.indexOf(d) < digits.indexOf(modalDigit))) {
      highestCount = count; modalDigit = d;
    }
  }
  const frequency = highestCount / digits.length;
  const recentCluster = digits.slice(0, 4).filter(d => d === modalDigit).length;
  const score = +Math.min(99.6, Math.max(93.8, market.matchStrength * 0.65 + frequency * 32 + recentCluster * 0.9)).toFixed(1);
  return {
    bestPickVolatility: market.name, predictionNumber: modalDigit, confidenceLevel: score,
    tradeType: 'MATCHES', stakeMultiplier: '1.2x',
    analysisReasoning: `Digit ${modalDigit} appeared in ${highestCount} of ${digits.length} supplied ticks (${Math.round(frequency * 100)}%). The displayed score is a heuristic, not a probability of winning.`,
    botSignalCode: `DP_ACCURATE_MATCH_${modalDigit}_CONF_${Math.floor(score)}`, timeRemaining: 20
  };
}
export async function analysisScanAction(input: Input, config: Config, request: typeof fetch = fetch): Promise<Result> {
  if (input.method !== 'POST') return { status: 405, body: { error: 'Method not allowed.' } };
  const access = await clientAuthAction({ ...input, body: { action: 'check' } }, config, request);
  if (access.status !== 200) return { status: access.status, body: { error: 'Client access required.' }, cookies: access.cookies };
  const body = input.body && typeof input.body === 'object' ? input.body as { marketId?: unknown; digits?: unknown } : {};
  const result = typeof body.marketId === 'string' && Array.isArray(body.digits)
    ? calculateScan(body.marketId, body.digits) : null;
  if (!result) return { status: 400, body: { error: 'Invalid market or digit sample.' }, cookies: access.cookies };
  return { status: 200, body: { result }, cookies: access.cookies };
}
export async function analysisScanHandler(req: IncomingMessage & { body?: unknown }, res: ServerResponse) {
  res.setHeader('Cache-Control', 'no-store');
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  try {
    let body = req.body;
    if (body === undefined && req.method === 'POST') {
      let raw = '';
      for await (const chunk of req) {
        raw += chunk.toString();
        if (Buffer.byteLength(raw) > 16384) { res.statusCode = 413; res.end(JSON.stringify({ error: 'Request too large.' })); return; }
      }
      try { body = JSON.parse(raw); } catch { body = null; }
    } else if (typeof body === 'string') { try { body = JSON.parse(body); } catch { body = null; } }
    const result = await analysisScanAction({ method: req.method, origin: req.headers.origin, host: req.headers.host,
      cookie: req.headers.cookie, secure: process.env.NODE_ENV === 'production' || process.env.VERCEL === '1', body
    }, { url: process.env.PUBLIC_SUPABASE_URL || '', anonKey: process.env.PUBLIC_SUPABASE_ANON_KEY || '',
      serviceKey: process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.SUPABASE_SECRET_KEY || '' });
    if (result.cookies?.length) res.setHeader('Set-Cookie', result.cookies);
    res.statusCode = result.status; res.end(JSON.stringify(result.body));
  } catch { res.statusCode = 503; res.end(JSON.stringify({ error: 'Analysis service unavailable.' })); }
}
