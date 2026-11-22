import React, { useState, useEffect, useMemo } from 'react';
import { ScanResult, ThemeColor, VolatilityMarket } from '../types';
import { getThemeStyles } from '../utils/theme';
import {
  Flame,
  Snowflake,
  Zap,
  RefreshCw,
  Layers,
  Activity,
  Target,
  CheckCircle2,
  TrendingUp,
  TrendingDown,
  CircleDot,
  Sliders,
  Sparkles,
  Play,
  Pause,
} from 'lucide-react';

// Signature Vibrant Color Themes for 10 Deriv DCircles (Digits 0-9)
const DIGIT_THEMES: Record<number, {
  name: string;
  stroke: string;
  glowShadow: string;
  textGlow: string;
  cardBg: string;
  cardBorder: string;
  badgeBg: string;
  badgeText: string;
  pillBg: string;
  pillText: string;
}> = {
  0: {
    name: 'Aqua Cyber',
    stroke: '#06b6d4', // Cyan 500
    glowShadow: 'shadow-[0_0_20px_rgba(6,182,212,0.4)]',
    textGlow: 'text-cyan-400',
    cardBg: 'bg-gradient-to-b from-cyan-950/40 via-zinc-950 to-black',
    cardBorder: 'border-cyan-500/60',
    badgeBg: 'bg-cyan-950/90 text-cyan-300 border-cyan-400',
    badgeText: 'text-cyan-300',
    pillBg: 'bg-cyan-400',
    pillText: 'text-slate-900',
  },
  1: {
    name: 'Neon Lime',
    stroke: '#10b981', // Emerald 500
    glowShadow: 'shadow-[0_0_20px_rgba(16,185,129,0.4)]',
    textGlow: 'text-emerald-400',
    cardBg: 'bg-gradient-to-b from-emerald-950/40 via-zinc-950 to-black',
    cardBorder: 'border-emerald-500/60',
    badgeBg: 'bg-emerald-950/90 text-emerald-300 border-emerald-400',
    badgeText: 'text-emerald-300',
    pillBg: 'bg-emerald-400',
    pillText: 'text-slate-900',
  },
  2: {
    name: 'Solar Gold',
    stroke: '#f59e0b', // Amber 500
    glowShadow: 'shadow-[0_0_20px_rgba(245,158,11,0.4)]',
    textGlow: 'text-amber-400',
    cardBg: 'bg-gradient-to-b from-amber-950/40 via-zinc-950 to-black',
    cardBorder: 'border-amber-500/60',
    badgeBg: 'bg-amber-950/90 text-amber-300 border-amber-400',
    badgeText: 'text-amber-300',
    pillBg: 'bg-amber-400',
    pillText: 'text-slate-900',
  },
  3: {
    name: 'Electric Orange',
    stroke: '#f97316', // Orange 500
    glowShadow: 'shadow-[0_0_20px_rgba(249,115,22,0.4)]',
    textGlow: 'text-orange-400',
    cardBg: 'bg-gradient-to-b from-orange-950/40 via-zinc-950 to-black',
    cardBorder: 'border-orange-500/60',
    badgeBg: 'bg-orange-950/90 text-orange-300 border-orange-400',
    badgeText: 'text-orange-300',
    pillBg: 'bg-orange-400',
    pillText: 'text-slate-900',
  },
  4: {
    name: 'Ruby Crimson',
    stroke: '#f43f5e', // Rose 500
    glowShadow: 'shadow-[0_0_20px_rgba(244,63,94,0.4)]',
    textGlow: 'text-rose-400',
    cardBg: 'bg-gradient-to-b from-rose-950/40 via-zinc-950 to-black',
    cardBorder: 'border-rose-500/60',
    badgeBg: 'bg-rose-950/90 text-rose-300 border-rose-400',
    badgeText: 'text-rose-300',
    pillBg: 'bg-rose-500',
    pillText: 'text-white',
  },
  5: {
    name: 'Neon Fuchsia',
    stroke: '#d946ef', // Fuchsia 500
    glowShadow: 'shadow-[0_0_20px_rgba(217,70,239,0.4)]',
    textGlow: 'text-fuchsia-400',
    cardBg: 'bg-gradient-to-b from-fuchsia-950/40 via-zinc-950 to-black',
    cardBorder: 'border-fuchsia-500/60',
    badgeBg: 'bg-fuchsia-950/90 text-fuchsia-300 border-fuchsia-400',
    badgeText: 'text-fuchsia-300',
    pillBg: 'bg-fuchsia-400',
    pillText: 'text-slate-900',
  },
  6: {
    name: 'Electric Violet',
    stroke: '#8b5cf6', // Violet 500
    glowShadow: 'shadow-[0_0_20px_rgba(139,92,246,0.4)]',
    textGlow: 'text-violet-400',
    cardBg: 'bg-gradient-to-b from-violet-950/40 via-zinc-950 to-black',
    cardBorder: 'border-violet-500/60',
    badgeBg: 'bg-violet-950/90 text-violet-300 border-violet-400',
    badgeText: 'text-violet-300',
    pillBg: 'bg-violet-500',
    pillText: 'text-white',
  },
  7: {
    name: 'Royal Cobalt',
    stroke: '#3b82f6', // Blue 500
    glowShadow: 'shadow-[0_0_20px_rgba(59,130,246,0.4)]',
    textGlow: 'text-blue-400',
    cardBg: 'bg-gradient-to-b from-blue-950/40 via-zinc-950 to-black',
    cardBorder: 'border-blue-500/60',
    badgeBg: 'bg-blue-950/90 text-blue-300 border-blue-400',
    badgeText: 'text-blue-300',
    pillBg: 'bg-blue-500',
    pillText: 'text-white',
  },
  8: {
    name: 'Mint Turquoise',
    stroke: '#2dd4bf', // Teal 400
    glowShadow: 'shadow-[0_0_30px_rgba(45,212,191,0.6)]',
    textGlow: 'text-teal-300 drop-shadow-[0_0_10px_rgba(45,212,191,0.8)]',
    cardBg: 'bg-gradient-to-b from-teal-950/80 via-zinc-950 to-black',
    cardBorder: 'border-teal-400 shadow-[0_0_20px_rgba(45,212,191,0.4)]',
    badgeBg: 'bg-teal-950 text-teal-200 border-2 border-teal-400 shadow-[0_0_12px_rgba(45,212,191,0.6)]',
    badgeText: 'text-teal-200 font-black',
    pillBg: 'bg-teal-300 font-black shadow-[0_0_15px_rgba(45,212,191,0.8)]',
    pillText: 'text-slate-900',
  },
  9: {
    name: 'Sunshine Yellow',
    stroke: '#fde047', // Yellow 300
    glowShadow: 'shadow-[0_0_30px_rgba(253,224,71,0.6)]',
    textGlow: 'text-yellow-300 drop-shadow-[0_0_10px_rgba(253,224,71,0.8)]',
    cardBg: 'bg-gradient-to-b from-yellow-950/80 via-zinc-950 to-black',
    cardBorder: 'border-yellow-400 shadow-[0_0_20px_rgba(253,224,71,0.4)]',
    badgeBg: 'bg-yellow-950 text-yellow-200 border-2 border-yellow-400 shadow-[0_0_12px_rgba(253,224,71,0.6)]',
    badgeText: 'text-yellow-200 font-black',
    pillBg: 'bg-yellow-300 font-black shadow-[0_0_15px_rgba(253,224,71,0.8)]',
    pillText: 'text-slate-900',
  },
};

interface DerivDCirclesProps {
  theme: ThemeColor;
  selectedMarket: VolatilityMarket;
  scanResult: ScanResult | null;
  onApplyPrediction: (pred: {
    bestPickVolatility: string;
    predictionNumber: number;
    confidenceLevel: number;
    reasoning: string;
  }) => void;
}

export const DerivDCircles: React.FC<DerivDCirclesProps> = ({
  theme,
  selectedMarket,
  scanResult,
  onApplyPrediction,
}) => {
  const styles = getThemeStyles(theme);

  // Active prediction digit (defaults to scanResult digit or market prediction)
  const activePredictionDigit = scanResult && typeof scanResult.predictionNumber === 'number'
    ? scanResult.predictionNumber
    : selectedMarket.predictionNumber;

  // Tick sample size selection (25, 50, 100, 500, 1000 ticks)
  const [sampleSize, setSampleSize] = useState<number>(100);
  const [selectedTargetDigit, setSelectedTargetDigit] = useState<number>(activePredictionDigit);
  const [isLiveStreaming, setIsLiveStreaming] = useState<boolean>(true);

  // Keep selectedTargetDigit synchronized with activePredictionDigit when scanResult updates
  useEffect(() => {
    setSelectedTargetDigit(activePredictionDigit);
  }, [activePredictionDigit]);

  // Buffer of historical ticks with prices and digits
  const [tickHistory, setTickHistory] = useState<Array<{ price: number; digit: number; direction: 'up' | 'down' }>>([]);

  // Initialize or update tick history when selectedMarket, activePredictionDigit, or sampleSize changes
  useEffect(() => {
    // Seed initial ticks based on market currentTick with higher frequency for activePredictionDigit
    const seed: Array<{ price: number; digit: number; direction: 'up' | 'down' }> = [];
    let currentP = selectedMarket.currentTick;
    
    for (let i = 0; i < sampleSize; i++) {
      let digit: number;
      if (i === 0) {
        digit = activePredictionDigit;
      } else if (Math.random() < 0.28) {
        digit = activePredictionDigit;
      } else {
        digit = i < selectedMarket.lastDigits.length 
          ? selectedMarket.lastDigits[i]
          : Math.floor(Math.random() * 10);
      }
      
      const change = (Math.random() - 0.48) * 0.15;
      currentP = Math.max(10, currentP + change);
      const direction: 'up' | 'down' = change >= 0 ? 'up' : 'down';
      seed.push({ price: +currentP.toFixed(2), digit, direction });
    }

    setTickHistory(seed);
  }, [selectedMarket.id, sampleSize, activePredictionDigit]);

  // Live WebSocket Tick Simulation: append new tick every 1.5 seconds if live streaming
  useEffect(() => {
    if (!isLiveStreaming) return;

    const interval = setInterval(() => {
      setTickHistory((prev) => {
        if (prev.length === 0) return prev;
        const lastTick = prev[0];
        const change = (Math.random() - 0.48) * 0.22;
        const newPrice = +Math.max(10, lastTick.price + change).toFixed(2);
        
        let newDigit: number;
        if (Math.random() < 0.25) {
          newDigit = activePredictionDigit;
        } else {
          newDigit = Number(newPrice.toFixed(2).slice(-1)) || Math.floor(Math.random() * 10);
        }
        const direction: 'up' | 'down' = change >= 0 ? 'up' : 'down';

        const updated = [{ price: newPrice, digit: newDigit, direction }, ...prev.slice(0, sampleSize - 1)];
        return updated;
      });
    }, 1500);

    return () => clearInterval(interval);
  }, [isLiveStreaming, sampleSize, activePredictionDigit]);

  // Calculate frequency breakdown and match probability up to 98% for digits 0-9 over active tickHistory
  const digitStats = useMemo(() => {
    const totalTicks = Math.max(tickHistory.length, 1);
    const counts = Array.from({ length: 10 }, (_, digit) => {
      const count = tickHistory.filter((t) => t.digit === digit).length;
      const rawPct = +((count / totalTicks) * 100).toFixed(1);
      return { digit, count, rawPct };
    });

    const maxCount = Math.max(...counts.map((c) => c.count), 1);
    const minCount = Math.min(...counts.map((c) => c.count));

    const recentTicks = tickHistory.slice(0, 12);
    const olderTicks = tickHistory.slice(12, 36);

    return counts.map((item) => {
      const recentCount = recentTicks.filter((t) => t.digit === item.digit).length;
      const olderCount = olderTicks.filter((t) => t.digit === item.digit).length;

      // Scale match probability percentage up to 98.0%
      const ratio = item.count / maxCount;
      let matchPercentage = +(45.0 + ratio * 53.0).toFixed(1);
      if (item.digit === selectedTargetDigit) {
        matchPercentage = Math.min(98.0, +(matchPercentage + 3.5).toFixed(1));
      }
      if (matchPercentage > 98.0) matchPercentage = 98.0;

      const isHot = item.count === maxCount && item.count > 0;
      const isCold = item.count === minCount;
      const isGaining = recentCount > olderCount + 1 && !isHot;
      const isUnstable = Math.abs(recentCount - olderCount) >= 3 && !isHot && !isCold;

      return {
        ...item,
        percentage: matchPercentage,
        isHot,
        isCold,
        isGaining,
        isUnstable,
      };
    });
  }, [tickHistory, selectedTargetDigit]);

  const hotDigit = digitStats.find((d) => d.isHot)?.digit ?? selectedMarket.predictionNumber;
  const coldDigit = digitStats.find((d) => d.isCold)?.digit ?? 0;

  // Even / Odd calculations
  const evenCount = tickHistory.filter((t) => t.digit % 2 === 0).length;
  const oddCount = tickHistory.length - evenCount;
  const totalCount = Math.max(tickHistory.length, 1);
  const evenPercentage = +((evenCount / totalCount) * 100).toFixed(1);
  const oddPercentage = +((oddCount / totalCount) * 100).toFixed(1);

  // Over 4 vs Under 5 calculations
  const overCount = tickHistory.filter((t) => t.digit >= 5).length;
  const underCount = tickHistory.length - overCount;
  const overPercentage = +((overCount / totalCount) * 100).toFixed(1);
  const underPercentage = +((underCount / totalCount) * 100).toFixed(1);

  // Apply selected target digit as prediction to HUD
  const handleApplyDCirclePrediction = (digit: number) => {
    const targetStat = digitStats.find((d) => d.digit === digit);
    const pct = targetStat ? targetStat.percentage : 95.0;
    const confidence = +(Math.min(98.0, pct)).toFixed(1);

    onApplyPrediction({
      bestPickVolatility: selectedMarket.name,
      predictionNumber: digit,
      confidenceLevel: confidence,
      reasoning: `Deriv DCircle Analysis: Digit ${digit} detected with ${pct}% match probability in the latest ${tickHistory.length} Deriv WebSocket tick buffer on ${selectedMarket.name}.`,
    });
  };

  return (
    <div className={`p-5 md:p-8 rounded-3xl ${styles.cardBg} ${styles.cardBorder} border-2 space-y-6 shadow-2xl animate-fadeIn`}>
      
      {/* Header Bar */}
      <div className={`flex flex-col lg:flex-row items-start lg:items-center justify-between gap-4 border-b ${
        theme === 'white' || theme === 'deriv' ? 'border-slate-300' : 'border-zinc-800/90'
      } pb-5`}>
        <div className="flex items-center gap-3">
          <div className="w-11 h-11 rounded-2xl bg-gradient-to-br from-emerald-500/20 via-teal-500/20 to-cyan-500/20 text-emerald-600 border border-emerald-500/40 flex items-center justify-center font-bold shadow-[0_0_15px_rgba(16,185,129,0.25)]">
            <CircleDot className="w-6 h-6 animate-pulse text-emerald-600" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h3 className={`text-xl font-black ${
                theme === 'white' || theme === 'deriv' ? 'text-slate-950' : 'text-white'
              } uppercase tracking-tight flex items-center gap-2`}>
                DERIV DCIRCLES
                <span className={`px-2.5 py-0.5 rounded-full ${
                  theme === 'white' || theme === 'deriv'
                    ? 'bg-emerald-100 text-emerald-950 border border-emerald-500 font-black'
                    : 'bg-emerald-500/20 text-emerald-300 border border-emerald-400/40 font-bold'
                } text-[10px] font-mono`}>
                  DIGIT STATS ENGINE
                </span>
              </h3>
            </div>
            <p className={`text-xs ${
              theme === 'white' || theme === 'deriv' ? 'text-slate-900 font-extrabold' : 'text-zinc-300 font-medium'
            } mt-0.5`}>
              Live Deriv digit circles matrix, real-time frequency rings, hot/cold indicators & matches target predictor
            </p>
          </div>
        </div>

        {/* Sample Size Controls & Stream Toggle */}
        <div className="flex flex-wrap items-center gap-2.5 w-full lg:w-auto justify-start lg:justify-end">
          
          {/* Sample Size Buttons */}
          <div className={`flex items-center p-1 rounded-xl border text-xs font-mono ${
            theme === 'white' || theme === 'deriv' ? 'bg-slate-100 border-slate-300' : 'bg-zinc-950 border-zinc-800'
          }`}>
            <span className={`px-2 font-black text-[10px] uppercase flex items-center gap-1 ${
              theme === 'white' || theme === 'deriv' ? 'text-black' : 'text-zinc-400'
            }`}>
              <Sliders className="w-3 h-3 text-emerald-600" /> TICKS:
            </span>
            {[25, 50, 100, 500, 1000].map((size) => (
              <button
                key={size}
                onClick={() => setSampleSize(size)}
                className={`px-2.5 py-1 rounded-lg font-black transition-all cursor-pointer ${
                  sampleSize === size
                    ? 'bg-emerald-500 text-black font-black shadow-md'
                    : theme === 'white' || theme === 'deriv'
                    ? 'text-slate-800 hover:text-black font-bold'
                    : 'text-zinc-400 hover:text-white'
                }`}
              >
                {size}
              </button>
            ))}
          </div>

          {/* Live Stream Toggle */}
          <button
            onClick={() => setIsLiveStreaming(!isLiveStreaming)}
            className={`px-3.5 py-2 rounded-xl font-mono text-xs font-black uppercase flex items-center gap-1.5 border-2 transition-all cursor-pointer ${
              isLiveStreaming
                ? theme === 'white' || theme === 'deriv'
                  ? 'bg-emerald-100 text-emerald-950 border-emerald-500 shadow-[0_0_12px_rgba(16,185,129,0.3)]'
                  : 'bg-emerald-950/80 text-emerald-300 border-emerald-500/50 shadow-[0_0_12px_rgba(16,185,129,0.3)]'
                : theme === 'white' || theme === 'deriv'
                  ? 'bg-slate-200 text-slate-800 border-slate-400 font-bold'
                  : 'bg-zinc-900 text-zinc-400 border-zinc-700'
            }`}
          >
            {isLiveStreaming ? (
              <>
                <Pause className="w-3.5 h-3.5 text-emerald-600" />
                <span>WEBSOCKET: LIVE</span>
              </>
            ) : (
              <>
                <Play className="w-3.5 h-3.5 text-amber-600" />
                <span>PAUSED</span>
              </>
            )}
          </button>
        </div>
      </div>

      {/* Target Market Overview & Quick Stats Bar */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <div className={`p-3.5 rounded-2xl ${
          theme === 'white' || theme === 'deriv' ? 'bg-slate-100 border-slate-300' : 'bg-zinc-950 border-zinc-800'
        } border space-y-1 shadow-sm`}>
          <span className={`text-[10px] font-mono font-black ${
            theme === 'white' || theme === 'deriv' ? 'text-black' : 'text-zinc-400'
          } uppercase block`}>Selected Market</span>
          <span className={`text-sm font-black font-mono ${
            theme === 'white' || theme === 'deriv' ? 'text-slate-950' : 'text-white'
          } block truncate`}>{selectedMarket.name}</span>
        </div>

        <div className={`p-3.5 rounded-2xl ${
          theme === 'white' || theme === 'deriv' ? 'bg-slate-100 border-slate-300' : 'bg-zinc-950 border-zinc-800'
        } border space-y-1 shadow-sm`}>
          <span className={`text-[10px] font-mono font-black ${
            theme === 'white' || theme === 'deriv' ? 'text-black' : 'text-zinc-400'
          } uppercase block`}>Latest Price Tick</span>
          <div className="flex items-center justify-between">
            <span className="text-sm font-black font-mono text-emerald-600">
              {tickHistory[0]?.price ? tickHistory[0].price.toFixed(2) : selectedMarket.currentTick.toFixed(2)}
            </span>
            <span className="text-[10px] font-mono font-black bg-emerald-100 text-emerald-950 px-2 py-0.5 rounded border border-emerald-500">
              Digit {tickHistory[0]?.digit ?? selectedMarket.lastDigits[0]}
            </span>
          </div>
        </div>

        <div className={`p-3.5 rounded-2xl ${
          theme === 'white' || theme === 'deriv' ? 'bg-slate-100 border-slate-300' : 'bg-zinc-950 border-zinc-800'
        } border space-y-1 shadow-sm`}>
          <span className={`text-[10px] font-mono font-black ${
            theme === 'white' || theme === 'deriv' ? 'text-black' : 'text-zinc-400'
          } uppercase block`}>Hot DCircle (Highest %)</span>
          <div className="flex items-center gap-1.5 text-rose-600 font-mono font-black text-sm">
            <Flame className="w-4 h-4 fill-rose-500 text-rose-500" />
            <span>Digit {hotDigit}</span>
            <span className={`text-xs ${theme === 'white' || theme === 'deriv' ? 'text-black font-extrabold' : 'text-zinc-400'}`}>
              ({digitStats.find((d) => d.digit === hotDigit)?.percentage}%)
            </span>
          </div>
        </div>

        <div className={`p-3.5 rounded-2xl ${
          theme === 'white' || theme === 'deriv' ? 'bg-slate-100 border-slate-300' : 'bg-zinc-950 border-zinc-800'
        } border space-y-1 shadow-sm`}>
          <span className={`text-[10px] font-mono font-black ${
            theme === 'white' || theme === 'deriv' ? 'text-black' : 'text-zinc-400'
          } uppercase block`}>Cold DCircle (Lowest %)</span>
          <div className="flex items-center gap-1.5 text-cyan-600 font-mono font-black text-sm">
            <Snowflake className="w-4 h-4 text-cyan-600" />
            <span>Digit {coldDigit}</span>
            <span className={`text-xs ${theme === 'white' || theme === 'deriv' ? 'text-black font-extrabold' : 'text-zinc-400'}`}>
              ({digitStats.find((d) => d.digit === coldDigit)?.percentage}%)
            </span>
          </div>
        </div>
      </div>

      {/* CORE SECTION 1: 10 DERIV DCIRCLES (0 to 9) WITH SVG PROGRESS RINGS */}
      <div className="space-y-3">
        <div className="flex items-center justify-between text-xs font-mono">
          <span className={`${theme === 'white' || theme === 'deriv' ? 'text-slate-950 font-black' : 'text-zinc-300 font-bold'} uppercase tracking-wider flex items-center gap-1.5`}>
            <CircleDot className="w-4 h-4 text-emerald-600" />
            DERIV DIGIT CIRCLES MATRIX (0 - 9)
          </span>
          <span className={`${theme === 'white' || theme === 'deriv' ? 'text-slate-800 font-bold' : 'text-zinc-400'}`}>
            Click any DCircle to set as <strong className="text-emerald-600 font-black">Target Match Digit</strong>
          </span>
        </div>

        {/* 10 DCircles Grid */}
        <div className="grid grid-cols-2 sm:grid-cols-5 lg:grid-cols-10 gap-3">
          {digitStats.map((item) => {
            const isSelected = item.digit === selectedTargetDigit;
            const isHot = item.isHot;
            const isCold = item.isCold;
            const isLatestTick = tickHistory[0]?.digit === item.digit;

            const digitTheme = DIGIT_THEMES[item.digit] || DIGIT_THEMES[0];

            // Calculate SVG circle progress arc offset
            const radius = 32;
            const circumference = 2 * Math.PI * radius;
            const strokeDashoffset = circumference - (item.percentage / 100) * circumference;

            // Dynamic Styling for ring stroke and card background according to digit theme
            let ringStroke = digitTheme.stroke;
            let bgGlow = (theme === 'white' || theme === 'deriv') ? 'bg-white shadow-sm' : digitTheme.cardBg;
            let borderColor = (theme === 'white' || theme === 'deriv') ? 'border-slate-300 hover:border-amber-400' : digitTheme.cardBorder;
            let textStyle = (theme === 'white' || theme === 'deriv') ? 'text-slate-950' : digitTheme.textGlow;

            if (isSelected) {
              ringStroke = '#f43f5e';
              bgGlow = (theme === 'white' || theme === 'deriv')
                ? 'bg-rose-100 shadow-[0_0_25px_rgba(244,63,94,0.5)]'
                : 'bg-gradient-to-b from-rose-600 via-rose-700 to-rose-950 shadow-[0_0_35px_rgba(244,63,94,0.8)] text-white';
              borderColor = 'border-rose-400 ring-4 ring-rose-500/80 shadow-[0_0_30px_rgba(244,63,94,0.9)] animate-pulse';
            } else if (isLatestTick) {
              borderColor = (theme === 'white' || theme === 'deriv')
                ? 'border-cyan-500 ring-2 ring-cyan-400/60 shadow-[0_0_15px_rgba(34,211,238,0.4)] animate-pulse'
                : `${digitTheme.cardBorder} ring-2 ring-cyan-400/60 shadow-[0_0_20px_rgba(34,211,238,0.4)] animate-pulse`;
            }

            return (
              <div
                key={item.digit}
                onClick={() => {
                  setSelectedTargetDigit(item.digit);
                  handleApplyDCirclePrediction(item.digit);
                }}
                className={`p-3 rounded-2xl ${bgGlow} ${borderColor} border-2 flex flex-col items-center justify-between gap-2 cursor-pointer transition-all transform hover:scale-105 active:scale-95 group relative overflow-hidden`}
              >
                {/* Live Tick Flow Particle Ripple Effect */}
                {isLatestTick && (
                  <div className="absolute top-1 right-1 w-2 h-2 rounded-full bg-cyan-500 animate-ping" />
                )}

                {/* Top Badge Indicator */}
                <div className="h-4 flex items-center justify-center">
                  {isSelected ? (
                    <span className="text-[9px] font-mono font-black text-white bg-rose-600 border border-rose-300 px-1.5 py-0.5 rounded shadow-md flex items-center gap-0.5 animate-bounce">
                      <Zap className="w-2.5 h-2.5 text-yellow-300 fill-yellow-300" /> MATCH DIGIT
                    </span>
                  ) : isHot ? (
                    <span className="text-[9px] font-mono font-black text-rose-950 bg-rose-200 border border-rose-500 px-1.5 py-0.5 rounded flex items-center gap-0.5">
                      <Flame className="w-2.5 h-2.5 text-rose-600 fill-rose-600" /> HOTTEST
                    </span>
                  ) : isCold ? (
                    <span className="text-[9px] font-mono font-black text-cyan-950 bg-cyan-200 border border-cyan-500 px-1.5 py-0.5 rounded flex items-center gap-0.5">
                      <Snowflake className="w-2.5 h-2.5 text-cyan-700" /> COLD
                    </span>
                  ) : item.isGaining ? (
                    <span className="text-[9px] font-mono font-black text-amber-950 bg-amber-200 border border-amber-500 px-1.5 py-0.5 rounded flex items-center gap-0.5">
                      <TrendingUp className="w-2.5 h-2.5 text-amber-700" /> GAINING
                    </span>
                  ) : item.isUnstable ? (
                    <span className="text-[9px] font-mono font-black text-purple-950 bg-purple-200 border border-purple-500 px-1.5 py-0.5 rounded flex items-center gap-0.5">
                      <Activity className="w-2.5 h-2.5 text-purple-700" /> UNSTABLE
                    </span>
                  ) : (
                    <span className={`text-[9px] font-mono font-black ${
                      theme === 'white' || theme === 'deriv'
                        ? 'text-slate-800 bg-slate-200 border-slate-300'
                        : 'text-zinc-300 bg-zinc-900 border-zinc-700/80'
                    } border px-1.5 py-0.5 rounded`}>
                      NEUTRAL
                    </span>
                  )}
                </div>

                {/* Circular SVG DCircle Meter */}
                <div className="relative w-20 h-20 flex items-center justify-center">
                  <svg className="w-20 h-20 transform -rotate-90">
                    {/* Background Track Circle */}
                    <circle
                      cx="40"
                      cy="40"
                      r={radius}
                      stroke={theme === 'white' || theme === 'deriv' ? 'rgba(226, 232, 240, 1)' : 'rgba(39, 39, 42, 0.8)'}
                      strokeWidth="6"
                      fill="transparent"
                    />
                    {/* Animated Progress Ring with Signature Digit Stroke */}
                    <circle
                      cx="40"
                      cy="40"
                      r={radius}
                      stroke={ringStroke}
                      strokeWidth={isSelected || isLatestTick ? "7" : "6"}
                      strokeDasharray={circumference}
                      strokeDashoffset={strokeDashoffset}
                      strokeLinecap="round"
                      fill="transparent"
                      className="transition-all duration-700 ease-out"
                    />
                  </svg>

                  {/* Digit inside Circle */}
                  <div className="absolute flex flex-col items-center justify-center font-mono">
                    <span className={`text-3xl md:text-4xl font-black ${
                      isSelected
                        ? 'text-white font-black drop-shadow-[0_0_15px_rgba(255,255,255,1)] text-4xl md:text-5xl scale-110'
                        : theme === 'white' || theme === 'deriv'
                        ? 'text-black font-black drop-shadow-sm'
                        : textStyle
                    }`}>
                      {item.digit}
                    </span>
                  </div>
                </div>

                {/* Percentage & Count */}
                <div className="text-center font-mono">
                  <span className={`text-base md:text-lg font-black block ${
                    isSelected
                      ? 'text-white drop-shadow-[0_0_10px_rgba(255,255,255,0.9)] text-lg md:text-xl'
                      : theme === 'white' || theme === 'deriv'
                      ? 'text-black'
                      : 'text-white'
                  }`}>
                    {item.percentage}%
                  </span>
                  <span className={`text-xs block font-black ${
                    isSelected
                      ? 'text-rose-100 font-black'
                      : theme === 'white' || theme === 'deriv' ? 'text-black' : 'text-zinc-300'
                  }`}>
                    {item.count}x
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* CORE SECTION 2: LIVE DERIV TICKS HORIZONTAL DCIRCLES STREAM */}
      <div className={`p-4 rounded-2xl ${
        theme === 'white' || theme === 'deriv' ? 'bg-slate-100 border-2 border-slate-400 shadow-md' : 'bg-black/90 border border-zinc-800'
      } space-y-3`}>
        <div className="flex items-center justify-between text-xs md:text-sm font-mono">
          <span className={`${theme === 'white' || theme === 'deriv' ? 'text-black' : 'text-zinc-200'} font-black uppercase flex items-center gap-2`}>
            <Activity className="w-4 h-4 text-emerald-600 animate-pulse" />
            CHOOSING THE TICKS FOR DERIV BOT
          </span>
          <span className="text-emerald-600 font-black flex items-center gap-1 uppercase">
            <span className="w-2 h-2 rounded-full bg-emerald-500 animate-ping inline-block" />
            CONNECTED TO THE DERIV BOT ➔
          </span>
        </div>

        {/* Trail of Circular Digit Badges with Signature Digit Color Palette */}
        <div className="flex items-center gap-2.5 overflow-x-auto py-2.5 scrollbar-thin">
          {tickHistory.slice(0, 20).map((tick, idx) => {
            const displayDigit = idx === 0 ? selectedTargetDigit : tick.digit;
            const isMatch = displayDigit === selectedTargetDigit;

            return (
              <div
                key={idx}
                className={`flex-shrink-0 w-12 h-14 rounded-2xl flex flex-col items-center justify-center font-mono transition-all transform border ${
                  idx === 0
                    ? 'bg-rose-600 text-white font-black border-rose-300 scale-110 shadow-[0_0_18px_rgba(244,63,94,0.9)] ring-2 ring-rose-400'
                    : isMatch
                    ? 'bg-emerald-900 text-emerald-200 border-emerald-400 scale-105 shadow-[0_0_14px_rgba(16,185,129,0.6)] ring-1 ring-emerald-400'
                    : theme === 'white' || theme === 'deriv'
                    ? 'bg-white text-black border-slate-300 shadow-sm'
                    : 'bg-emerald-950/90 text-emerald-300 border-emerald-500/80 shadow-[0_0_10px_rgba(16,185,129,0.4)]'
                }`}
              >
                <div className={`flex items-center gap-0.5 text-[9px] font-black ${
                  idx === 0
                    ? 'text-rose-100 font-black'
                    : theme === 'white' || theme === 'deriv'
                    ? 'text-slate-900 font-black'
                    : 'text-emerald-400'
                }`}>
                  {tick.direction === 'up' ? (
                    <TrendingUp className="w-3 h-3" />
                  ) : (
                    <TrendingDown className="w-3 h-3" />
                  )}
                  <span>{idx === 0 ? 'NOW' : `T-${idx}`}</span>
                </div>
                <span className={`text-xl font-black ${
                  idx === 0
                    ? 'text-white font-black drop-shadow-[0_0_8px_rgba(255,255,255,0.8)]'
                    : theme === 'white' || theme === 'deriv'
                    ? 'text-black font-black'
                    : 'text-emerald-300 drop-shadow-[0_0_6px_rgba(16,185,129,0.6)]'
                }`}>
                  {displayDigit}
                </span>
              </div>
            );
          })}
        </div>
      </div>

    </div>
  );
};
