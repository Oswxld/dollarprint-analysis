import React from 'react';
import { VolatilityMarket, ThemeColor } from '../types';
import { getThemeStyles } from '../utils/theme';
import { BarChart2, Hash, Flame, Snowflake, Activity, Percent } from 'lucide-react';

interface DerivDigitStreamProps {
  theme: ThemeColor;
  market: VolatilityMarket;
}

export const DerivDigitStream: React.FC<DerivDigitStreamProps> = ({ theme, market }) => {
  const styles = getThemeStyles(theme);

  // Compute digit frequency distribution for digits 0 through 9
  const digitCounts = Array.from({ length: 10 }, (_, digit) => {
    const count = market.lastDigits.filter((d) => d === digit).length;
    const percentage = +( (count / market.lastDigits.length) * 100 ).toFixed(1);
    return { digit, count, percentage };
  });

  const maxCount = Math.max(...digitCounts.map((d) => d.count), 1);

  return (
    <div className={`p-6 rounded-2xl ${styles.cardBg} ${styles.cardBorder} border space-y-6`}>
      
      {/* Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 border-b border-zinc-800/80 pb-4">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-xl bg-emerald-500/20 text-emerald-400 border border-emerald-500/30 flex items-center justify-center font-bold">
            <BarChart2 className="w-5 h-5" />
          </div>
          <div>
            <h3 className="text-lg font-black uppercase tracking-tight flex items-center gap-2">
              DERIV NUMBERS & PATTERN ANALYZER
              <span className="px-2 py-0.5 rounded bg-zinc-900 text-emerald-400 text-[10px] font-mono border border-zinc-800">
                {market.name}
              </span>
            </h3>
            <p className="text-xs text-zinc-400">Live last-digit stream, frequency histogram, and matches/differs probabilities</p>
          </div>
        </div>

        <div className="flex items-center gap-2 text-xs font-mono text-zinc-400">
          <Activity className="w-4 h-4 text-emerald-400 animate-pulse" />
          <span>Deriv WebSocket Buffer: 10 Ticks</span>
        </div>
      </div>

      {/* 1. Live Running Digits Feed */}
      <div className={`p-4 rounded-xl ${
        theme === 'white' || theme === 'deriv' ? 'bg-slate-100 border-slate-300' : 'bg-black/80 border-zinc-800'
      } border space-y-2`}>
        <div className="flex items-center justify-between text-xs font-mono">
          <span className="text-zinc-400 uppercase flex items-center gap-1">
            <Hash className="w-3.5 h-3.5 text-emerald-400" />
            LIVE RUNNING TICK STREAM (DERIV TICKERS)
          </span>
          <span className="text-emerald-400 font-bold">NEWEST TICK ➔</span>
        </div>

        <div className="flex items-center gap-2 overflow-x-auto py-2">
          {market.lastDigits.map((digit, idx) => {
            const isPrediction = digit === market.predictionNumber;
            return (
              <div
                key={idx}
                className={`flex-shrink-0 w-11 h-12 rounded-xl flex flex-col items-center justify-center font-mono transition-all transform hover:scale-105 border ${
                  idx === 0
                    ? 'bg-emerald-500 text-slate-900 font-black border-emerald-400 scale-105 ring-2 ring-emerald-400/40'
                    : isPrediction
                    ? 'bg-emerald-950 text-emerald-300 border-emerald-500/50'
                    : theme === 'white' || theme === 'deriv'
                    ? 'bg-white text-slate-900 border-slate-300'
                    : 'bg-zinc-900 text-white border-zinc-800'
                }`}
              >
                <span className="text-xs text-zinc-400 text-[9px] uppercase">{idx === 0 ? 'LATEST' : `T-${idx}`}</span>
                <span className="text-lg font-black">{digit}</span>
              </div>
            );
          })}
        </div>
      </div>

      {/* 2. Digit Frequency Histogram (Digits 0-9) */}
      <div className="space-y-3">
        <div className="flex items-center justify-between text-xs font-mono">
          <span className="text-zinc-400 uppercase">DIGIT FREQUENCY DISTRIBUTION (0 - 9)</span>
          <span className="text-zinc-400">Target Match Digit: <strong className="text-emerald-400">Digit {market.predictionNumber}</strong></span>
        </div>

        <div className="grid grid-cols-10 gap-2">
          {digitCounts.map(({ digit, count, percentage }) => {
            const isMatchTarget = digit === market.predictionNumber;
            const isHot = count === maxCount && count > 1;

            return (
              <div
                key={digit}
                className={`p-2 rounded-xl text-center border space-y-2 flex flex-col justify-between ${
                  isMatchTarget
                    ? 'bg-emerald-950/60 border-emerald-400 ring-1 ring-emerald-500/40'
                    : isHot
                    ? 'bg-amber-950/40 border-amber-500/50'
                    : 'bg-zinc-950 border-zinc-800'
                }`}
              >
                <div className="flex items-center justify-between text-[10px] font-mono text-zinc-400">
                  <span>d{digit}</span>
                  {isHot && <Flame className="w-3 h-3 text-amber-400 fill-amber-400" />}
                </div>

                {/* Vertical Bar */}
                <div className="w-full bg-zinc-900 h-16 rounded-md overflow-hidden relative flex items-end p-0.5">
                  <div
                    className={`w-full rounded transition-all duration-500 ${
                      isMatchTarget
                        ? 'bg-emerald-400'
                        : isHot
                        ? 'bg-amber-400'
                        : 'bg-cyan-500'
                    }`}
                    style={{ height: `${Math.max(15, (count / maxCount) * 100)}%` }}
                  />
                </div>

                <div>
                  <span className="text-xs font-black font-mono block text-white">{count}x</span>
                  <span className="text-[9px] font-mono text-zinc-400 block">{percentage}%</span>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* 3. Market Pattern Breakdown Ratios */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        
        {/* Even vs Odd */}
        <div className="p-4 rounded-xl bg-zinc-950 border border-zinc-800 space-y-2">
          <div className="flex items-center justify-between text-xs font-mono">
            <span className="text-zinc-400 uppercase">EVEN vs ODD RATIO</span>
            <span className="text-emerald-400 font-bold">{market.evenPercentage}% / {market.oddPercentage}%</span>
          </div>
          <div className="w-full bg-zinc-900 h-2 rounded-full overflow-hidden flex">
            <div className="bg-emerald-400 h-full transition-all" style={{ width: `${market.evenPercentage}%` }} />
            <div className="bg-cyan-500 h-full transition-all" style={{ width: `${market.oddPercentage}%` }} />
          </div>
          <div className="flex justify-between text-[10px] font-mono text-zinc-400">
            <span>EVEN (0,2,4,6,8)</span>
            <span>ODD (1,3,5,7,9)</span>
          </div>
        </div>

        {/* Over vs Under */}
        <div className="p-4 rounded-xl bg-zinc-950 border border-zinc-800 space-y-2">
          <div className="flex items-center justify-between text-xs font-mono">
            <span className="text-zinc-400 uppercase">OVER 4 vs UNDER 5</span>
            <span className="text-amber-400 font-bold">{market.overPercentage}% / {market.underPercentage}%</span>
          </div>
          <div className="w-full bg-zinc-900 h-2 rounded-full overflow-hidden flex">
            <div className="bg-amber-400 h-full transition-all" style={{ width: `${market.overPercentage}%` }} />
            <div className="bg-purple-500 h-full transition-all" style={{ width: `${market.underPercentage}%` }} />
          </div>
          <div className="flex justify-between text-[10px] font-mono text-zinc-400">
            <span>OVER (5-9)</span>
            <span>UNDER (0-4)</span>
          </div>
        </div>

        {/* Matches vs Differs Probability */}
        <div className="p-4 rounded-xl bg-zinc-950 border border-zinc-800 space-y-2">
          <div className="flex items-center justify-between text-xs font-mono">
            <span className="text-zinc-400 uppercase">MATCH PROBABILITY</span>
            <span className="text-emerald-400 font-extrabold">{market.matchStrength}%</span>
          </div>
          <div className="w-full bg-zinc-900 h-2 rounded-full overflow-hidden">
            <div className="bg-emerald-400 h-full transition-all" style={{ width: `${market.matchStrength}%` }} />
          </div>
          <div className="flex justify-between text-[10px] font-mono text-zinc-400">
            <span>Target Digit {market.predictionNumber}</span>
            <span>Confidence: High</span>
          </div>
        </div>

      </div>

    </div>
  );
};
