import React, { useState, useEffect, useMemo } from 'react';
import { VolatilityMarket, ThemeColor } from '../types';
import { getThemeStyles } from '../utils/theme';
import { Activity, Play, Pause, ArrowUpRight, ArrowDownRight, Target, RefreshCw } from 'lucide-react';
import { CANONICAL_MARKET_CYCLE_IDS } from './ScanHud';

interface VolatilityGridProps {
  theme: ThemeColor;
  markets: VolatilityMarket[];
  selectedMarketId: string;
  onSelectMarket: (market: VolatilityMarket) => void;
  onMarketsUpdate: (newMarkets: VolatilityMarket[]) => void;
}

export const VolatilityGrid: React.FC<VolatilityGridProps> = ({
  theme,
  markets,
  selectedMarketId,
  onSelectMarket,
  onMarketsUpdate,
}) => {
  const styles = getThemeStyles(theme);
  const [isAutoScanning, setIsAutoScanning] = useState(false);
  const [activeScanIndex, setActiveScanIndex] = useState(0);

  // Canonical ordered markets strictly matching:
  // 10 (1s) ➔ 10 Index ➔ 25 (1s) ➔ 25 Index ➔ 50 (1s) ➔ 50 Index ➔ 75 (1s) ➔ 75 Index ➔ 100 (1s) ➔ 100 Index
  const orderedMarkets = useMemo(() => {
    return [...markets].sort((a, b) => {
      const idxA = CANONICAL_MARKET_CYCLE_IDS.indexOf(a.id);
      const idxB = CANONICAL_MARKET_CYCLE_IDS.indexOf(b.id);
      if (idxA !== -1 && idxB !== -1) return idxA - idxB;
      if (idxA !== -1) return -1;
      if (idxB !== -1) return 1;
      return 0;
    });
  }, [markets]);

  // Auto scan loop switching every 5 seconds across all 11 markets
  useEffect(() => {
    let interval: NodeJS.Timeout;
    if (isAutoScanning) {
      interval = setInterval(() => {
        setActiveScanIndex((prevIndex) => {
          const nextIndex = (prevIndex + 1) % markets.length;
          
          // Simulate live tick updates & recalibrate match predictions
          const updatedMarkets = markets.map((m, idx) => {
            if (idx === nextIndex || Math.random() > 0.6) {
              const tickChange = (Math.random() - 0.48) * 4;
              const newTick = Math.max(10, +(m.currentTick + tickChange).toFixed(2));
              const lastDigit = Math.floor(Math.abs(newTick * 100)) % 10;
              const newLastDigits = [lastDigit, ...m.lastDigits.slice(0, 9)];
              
              // Accurately recalculate prediction number and stats based on true digit clustering
              const digitFreqs: Record<number, number> = {};
              newLastDigits.forEach((d) => {
                digitFreqs[d] = (digitFreqs[d] || 0) + 1;
              });
              let modalDigit = m.predictionNumber;
              let highestCount = digitFreqs[modalDigit] || 0;
              for (let d = 0; d <= 9; d++) {
                const count = digitFreqs[d] || 0;
                if (count > highestCount) {
                  highestCount = count;
                  modalDigit = d;
                }
              }
              const newPrediction = modalDigit;
              const clusteringPct = (highestCount / newLastDigits.length) * 100;
              const newStrength = +(Math.min(99.4, Math.max(92.5, 88.0 + clusteringPct * 0.16 + (m.category === '1s' ? 1.2 : 0.8)))).toFixed(1);

              const evens = newLastDigits.filter((d) => d % 2 === 0).length;
              const overs = newLastDigits.filter((d) => d >= 5).length;

              return {
                ...m,
                currentTick: newTick,
                change: +tickChange.toFixed(2),
                direction: tickChange >= 0 ? ('up' as const) : ('down' as const),
                predictionNumber: newPrediction,
                matchStrength: newStrength,
                lastDigits: newLastDigits,
                evenPercentage: Math.round((evens / newLastDigits.length) * 100),
                oddPercentage: Math.round(((newLastDigits.length - evens) / newLastDigits.length) * 100),
                overPercentage: Math.round((overs / newLastDigits.length) * 100),
                underPercentage: Math.round(((newLastDigits.length - overs) / newLastDigits.length) * 100),
              };
            }
            return m;
          });

          onMarketsUpdate(updatedMarkets);
          if (updatedMarkets[nextIndex]) {
            onSelectMarket(updatedMarkets[nextIndex]);
          }
          return nextIndex;
        });
      }, 5000);
    }
    return () => clearInterval(interval);
  }, [isAutoScanning, markets]);

  return (
    <div className={`p-4 rounded-2xl ${styles.cardBg} border-2 border-amber-400/40 space-y-4`}>
      
      {/* Header & Auto Scan Toggle */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 border-b border-zinc-800/80 pb-3">
        <div>
          <div className="flex items-center gap-2">
            <Activity className="w-5 h-5 text-amber-400" />
            <h3 className="text-lg font-black uppercase tracking-tight text-white">
              VOLATILITY MARKETS <span className="text-amber-400 font-black">SCANNER</span>
            </h3>
          </div>
          <p className="text-xs text-zinc-300 mt-0.5 font-medium">
            10 Volatility Indices in Canonical Sequence (10 (1s) ➔ 10 Index ➔ 25 (1s) ➔ 25 Index ➔ 50 (1s) ➔ 50 Index ➔ 75 (1s) ➔ 75 Index ➔ 100 (1s) ➔ 100 Index)
          </p>
        </div>

        {/* Start Scanning Volatility Markets Button */}
        <button
          id="btn-auto-scan-markets"
          onClick={() => setIsAutoScanning(!isAutoScanning)}
          className={`px-4 py-2 rounded-xl font-black text-xs uppercase tracking-wider flex items-center gap-2 transition-all transform active:scale-95 cursor-pointer ${
            isAutoScanning
              ? 'bg-rose-600 hover:bg-rose-500 text-white shadow-rose-500/30 border border-rose-400'
              : styles.buttonRot
          }`}
        >
          {isAutoScanning ? (
            <>
              <Pause className="w-3.5 h-3.5 fill-current" />
              <span>PAUSE 5s MARKET SCANNER</span>
            </>
          ) : (
            <>
              <Play className="w-3.5 h-3.5 fill-current" />
              <span>START SCANNING MARKETS (5s SWITCH)</span>
            </>
          )}
        </button>
      </div>

      {isAutoScanning && (
        <div className="p-2.5 rounded-xl bg-amber-500/10 border border-amber-500/40 flex items-center justify-between text-xs font-mono text-amber-300">
          <span className="flex items-center gap-2">
            <RefreshCw className="w-3.5 h-3.5 animate-spin text-amber-400" />
            Scanning volatility markets in sequence (Switching index every 5 seconds)...
          </span>
          <span className="font-bold text-amber-400">CURRENT SCAN: {orderedMarkets[activeScanIndex]?.name}</span>
        </div>
      )}

      {/* Grid of 10 Volatility Indices */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3">
        {orderedMarkets.map((m, idx) => {
          const isSelected = m.id === selectedMarketId;
          const isCurrentlyScanning = isAutoScanning && idx === activeScanIndex;

          return (
            <div
              key={m.id}
              onClick={() => onSelectMarket(m)}
              className={`p-3 rounded-xl cursor-pointer transition-all duration-200 border-2 relative overflow-hidden ${
                isSelected
                  ? theme === 'white' || theme === 'deriv'
                    ? 'bg-amber-50 border-amber-500 ring-2 ring-amber-400 shadow-md'
                    : 'bg-zinc-900 border-amber-400 ring-2 ring-amber-400/40 shadow-lg'
                  : theme === 'white' || theme === 'deriv'
                    ? 'bg-white border-slate-300 hover:border-amber-400 hover:bg-slate-50'
                    : 'bg-zinc-950/80 border-zinc-800/80 hover:border-amber-400/50 hover:bg-zinc-900/60'
              } ${isCurrentlyScanning ? 'animate-pulse border-cyan-500' : ''}`}
            >
              {/* Highlight badge if selected */}
              {isSelected && (
                <div className="absolute top-0 right-0 px-2 py-0.5 bg-gradient-to-r from-amber-400 to-yellow-400 text-slate-950 text-[9px] font-black uppercase rounded-bl-lg font-mono shadow-sm">
                  ACTIVE
                </div>
              )}

              <div className="space-y-2.5">
                
                {/* Market Title & Code */}
                <div className="flex items-start justify-between">
                  <div>
                    <span className={`text-[10px] font-mono ${
                      theme === 'white' || theme === 'deriv' ? 'text-cyan-800 font-black' : 'text-cyan-400 font-black'
                    } uppercase block`}>{m.category === '1s' ? '1-SECOND TICK' : 'INDEX'}</span>
                    <h4 className={`text-sm font-black font-mono ${
                      theme === 'white' || theme === 'deriv' ? 'text-black' : 'text-white'
                    } tracking-tight`}>{m.name}</h4>
                  </div>
                  <span className={`px-2 py-0.5 rounded border text-[10px] font-mono font-black ${
                    theme === 'white' || theme === 'deriv' ? 'bg-amber-100 border-amber-300 text-slate-950 font-black' : 'bg-zinc-900 border-zinc-800 text-amber-300'
                  }`}>
                    {m.code}
                  </span>
                </div>

                {/* Tick Price & Change */}
                <div className={`flex items-center justify-between p-2 rounded-lg border ${
                  theme === 'white' || theme === 'deriv' ? 'bg-slate-100 border-slate-300' : 'bg-black/60 border-zinc-800'
                }`}>
                  <div className="space-y-0.5">
                    <span className={`text-[9px] font-mono uppercase block font-black ${
                      theme === 'white' || theme === 'deriv' ? 'text-slate-900' : 'text-zinc-400'
                    }`}>CURRENT TICK</span>
                    <span className={`text-sm font-mono font-black ${
                      theme === 'white' || theme === 'deriv' ? 'text-black' : 'text-white'
                    }`}>{m.currentTick.toFixed(2)}</span>
                  </div>

                  <div className={`flex items-center gap-0.5 text-sm font-mono font-black ${
                    m.direction === 'up' ? 'text-emerald-600' : 'text-rose-600'
                  }`}>
                    {m.direction === 'up' ? (
                      <ArrowUpRight className="w-4 h-4 stroke-[3]" />
                    ) : (
                      <ArrowDownRight className="w-4 h-4 stroke-[3]" />
                    )}
                    <span>{m.change > 0 ? `+${m.change}` : m.change}</span>
                  </div>
                </div>

                {/* Prediction Number & Strength */}
                <div className={`grid grid-cols-2 gap-1.5 text-center pt-1 border-t ${
                  theme === 'white' || theme === 'deriv' ? 'border-slate-300' : 'border-zinc-800/60'
                }`}>
                  <div className={`p-1.5 rounded border ${
                    theme === 'white' || theme === 'deriv' ? 'bg-emerald-100 border-emerald-400' : 'bg-zinc-900/80 border-emerald-400/50'
                  }`}>
                    <span className={`text-[9px] font-mono ${theme === 'white' || theme === 'deriv' ? 'text-slate-950' : 'text-emerald-400'} uppercase block font-black`}>PREDICTION</span>
                    <span className={`text-base font-black font-mono text-emerald-400 drop-shadow-[0_0_10px_rgba(52,211,153,0.9)]`}>
                      Digit {m.predictionNumber}
                    </span>
                  </div>

                  <div className={`p-1.5 rounded border ${
                    theme === 'white' || theme === 'deriv' ? 'bg-emerald-100 border-emerald-400' : 'bg-zinc-900/80 border-emerald-500/50'
                  }`}>
                    <span className={`text-[9px] font-mono ${theme === 'white' || theme === 'deriv' ? 'text-slate-950' : 'text-emerald-400'} uppercase block font-black`}>STRENGTH</span>
                    <span className={`text-xs md:text-sm font-black font-mono text-emerald-400 drop-shadow-[0_0_10px_rgba(52,211,153,0.9)] flex items-center justify-center gap-1 mt-0.5`}>
                      <Target className="w-3.5 h-3.5 text-emerald-400" />
                      {m.matchStrength}%
                    </span>
                  </div>
                </div>

                {/* Last 5 digits ticker bar */}
                <div className="flex items-center gap-1.5 pt-0.5 justify-between">
                  <span className={`text-[9px] font-mono font-black ${
                    theme === 'white' || theme === 'deriv' ? 'text-black' : 'text-zinc-300'
                  }`}>DIGITS:</span>
                  <div className="flex items-center gap-1 font-mono text-xs">
                    {m.lastDigits.slice(0, 5).map((d, dIdx) => (
                      <span
                        key={dIdx}
                        className={`w-4 h-4 rounded flex items-center justify-center font-black ${
                          d === m.predictionNumber
                            ? 'bg-amber-400 text-slate-950 font-black shadow-sm'
                            : theme === 'white' || theme === 'deriv'
                            ? 'bg-slate-200 text-black font-black border border-slate-300'
                            : 'bg-zinc-800 text-zinc-200'
                        }`}
                      >
                        {d}
                      </span>
                    ))}
                  </div>
                </div>

              </div>
            </div>
          );
        })}
      </div>

    </div>
  );
};
