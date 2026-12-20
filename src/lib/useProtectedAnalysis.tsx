import React, { useEffect, useRef, useState } from 'react';
import type { VolatilityMarket } from '../types';

export function compactMarkets(markets: VolatilityMarket[]) {
  return markets.slice(0, 10).map(m => ({
    id: m.id, currentTick: m.currentTick, change: m.change, direction: m.direction,
    predictionNumber: m.predictionNumber, matchStrength: m.matchStrength,
    evenPercentage: m.evenPercentage, oddPercentage: m.oddPercentage,
    overPercentage: m.overPercentage, underPercentage: m.underPercentage,
    lastDigits: m.lastDigits.slice(0, 100)
  }));
}

// Refresh at most once every five seconds while the screen is open.
export function useProtectedAnalysis<T>(kind: 'entry' | 'ranking' | 'circles',
  payload: Record<string, unknown>, scope = '', enabled = true) {
  const latest = useRef(payload);
  latest.current = payload;
  const [result, setResult] = useState<{ scope: string; data: T } | null>(null);
  const [error, setError] = useState('');
  const [attempt, setAttempt] = useState(0);
  useEffect(() => {
    if (!enabled) return;
    let live = true;
    let timer: ReturnType<typeof setTimeout>;
    const controller = new AbortController();
    setError('');
    async function refresh() {
      try {
        const response = await fetch('/api/analysis-compute', {
          method: 'POST', credentials: 'same-origin', signal: controller.signal,
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ kind, payload: latest.current })
        });
        const body = await response.json() as { data?: T; error?: string };
        if (!live) return;
        if (response.status === 401 || response.status === 403) {
          setResult(null);
          window.dispatchEvent(new Event('dp-session-expired'));
          return;
        }
        if (!response.ok || body.data === undefined) throw new Error(body.error || 'Analysis unavailable.');
        setResult({ scope, data: body.data }); setError('');
      } catch (e) {
        if (!live) return;
        setResult(null); setError(e instanceof Error ? e.message : 'Analysis unavailable.');
      }
      if (live) timer = setTimeout(refresh, 5000);
    }
    void refresh();
    return () => { live = false; controller.abort(); clearTimeout(timer); };
  }, [kind, scope, enabled, attempt]);
  return { data: enabled && result?.scope === scope ? result.data : null, error,
    retry: () => setAttempt(n => n + 1) };
}

export function AnalysisStatus({ error, retry }: { error: string; retry: () => void }) {
  return <div role={error ? 'alert' : 'status'} className="p-6 text-sm text-zinc-300">
    {error || 'Loading protected analysis…'}
    {error && <button type="button" onClick={retry} className="ml-3 underline">Retry</button>}
  </div>;
}
