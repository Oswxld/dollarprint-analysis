import type { IncomingMessage, ServerResponse } from 'node:http';
import type { VolatilityMarket } from '../types.ts';
import type { SwitchStrategy } from '../lib/analysisTypes.ts';
import { INITIAL_VOLATILITY_MARKETS } from '../data/markets.js';
import { clientAuthAction } from './clientAuth.js';
import { computeEntry, computeRanking, computeCircles } from './analysisCalculations.js';

type Config = { url: string; anonKey: string; serviceKey: string };
type Input = { method?: string; origin?: string; host?: string; cookie?: string; secure: boolean; body: unknown };
type Result = { status: number; body: Record<string, unknown>; cookies?: string[] };
const strategies: SwitchStrategy[] = ['BEST_DCIRCLES','OVER_1','OVER_2','OVER_4','PARITY_BIAS','SEQUENTIAL'];
const digitsValid = (v: unknown, max: number): v is number[] =>
  Array.isArray(v) && v.length > 0 && v.length <= max && v.every(d => Number.isInteger(d) && d >= 0 && d <= 9);
const numberIn = (v: unknown, min: number, max: number): v is number =>
  typeof v === 'number' && Number.isFinite(v) && v >= min && v <= max;

function normalizeMarkets(value: unknown): VolatilityMarket[] | null {
  if (!Array.isArray(value) || !value.length || value.length > 10) return null;
  const result: VolatilityMarket[] = [];
  for (const row of value) {
    if (!row || typeof row !== 'object') return null;
    const base = INITIAL_VOLATILITY_MARKETS.find(m => m.id === row.id);
    if (!base || result.some(m => m.id === base.id) || !digitsValid(row.lastDigits, 100) ||
      !numberIn(row.currentTick, 0, 1e12) || !numberIn(row.change, -1e12, 1e12) ||
      !['up','down'].includes(row.direction) || !Number.isInteger(row.predictionNumber) ||
      !numberIn(row.predictionNumber, 0, 9) || !numberIn(row.matchStrength, 0, 100) ||
      ![row.evenPercentage,row.oddPercentage,row.overPercentage,row.underPercentage].every(v => numberIn(v, 0, 100))) return null;
    result.push({ ...base, currentTick: row.currentTick, change: row.change, direction: row.direction,
      predictionNumber: row.predictionNumber, matchStrength: row.matchStrength, lastDigits: row.lastDigits,
      evenPercentage: row.evenPercentage, oddPercentage: row.oddPercentage,
      overPercentage: row.overPercentage, underPercentage: row.underPercentage });
  }
  return result;
}

export async function analysisComputeAction(input: Input, config: Config, request: typeof fetch = fetch): Promise<Result> {
  if (input.method !== 'POST') return { status: 405, body: { error: 'Method not allowed.' } };
  const access = await clientAuthAction({ ...input, body: { action: 'check' } }, config, request);
  if (access.status !== 200) return { status: access.status, body: { error: 'Client access required.' }, cookies: access.cookies };
  const body = input.body && typeof input.body === 'object' ? input.body as { kind?: unknown; payload?: unknown } : {};
  const p = body.payload && typeof body.payload === 'object' ? body.payload as Record<string, unknown> : {};
  if (body.kind === 'circles' && digitsValid(p.digits, 1000) && Number.isInteger(p.target) && numberIn(p.target, 0, 9))
    return { status: 200, body: { data: computeCircles(p.digits, p.target) }, cookies: access.cookies };
  const markets = normalizeMarkets(p.markets);
  if (markets && body.kind === 'entry')
    return { status: 200, body: { data: computeEntry(markets) }, cookies: access.cookies };
  if (markets && body.kind === 'ranking' && strategies.includes(p.strategy as SwitchStrategy))
    return { status: 200, body: { data: computeRanking(markets, p.strategy as SwitchStrategy) }, cookies: access.cookies };
  return { status: 400, body: { error: 'Invalid analysis input.' }, cookies: access.cookies };
}
export async function analysisComputeHandler(req: IncomingMessage & { body?: unknown }, res: ServerResponse) {
  res.setHeader('Cache-Control', 'no-store');
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  try {
    let body = req.body;
    if (body === undefined && req.method === 'POST') {
      let raw = '';
      for await (const chunk of req) {
        raw += chunk.toString();
        if (Buffer.byteLength(raw) > 65536) { res.statusCode = 413; res.end(JSON.stringify({ error: 'Request too large.' })); return; }
      }
      try { body = JSON.parse(raw); } catch { body = null; }
    } else if (typeof body === 'string') { try { body = JSON.parse(body); } catch { body = null; } }
    const result = await analysisComputeAction({ method: req.method, origin: req.headers.origin, host: req.headers.host,
      cookie: req.headers.cookie, secure: process.env.NODE_ENV === 'production' || process.env.VERCEL === '1', body
    }, { url: process.env.PUBLIC_SUPABASE_URL || '', anonKey: process.env.PUBLIC_SUPABASE_ANON_KEY || '',
      serviceKey: process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.SUPABASE_SECRET_KEY || '' });
    if (result.cookies?.length) res.setHeader('Set-Cookie', result.cookies);
    res.statusCode = result.status; res.end(JSON.stringify(result.body));
  } catch { res.statusCode = 503; res.end(JSON.stringify({ error: 'Analysis service unavailable.' })); }
}
