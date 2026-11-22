import React from 'react';
import { VolatilityMarket } from '../types';
import { Cpu, RefreshCw, Zap, Bot, ShieldCheck } from 'lucide-react';

interface BotSyncModalProps {
  isConnecting: boolean;
  targetMarket: VolatilityMarket | null;
  secondsLeft: number;
}

export const BotSyncModal: React.FC<BotSyncModalProps> = ({
  isConnecting,
  targetMarket,
  secondsLeft,
}) => {
  if (!isConnecting || !targetMarket) return null;

  // Status message according to countdown
  let stepDetail = 'Initializing WebSocket handshake with Deriv API server...';
  if (secondsLeft === 3) {
    stepDetail = 'Attaching live digit stream & packet listener...';
  } else if (secondsLeft === 2) {
    stepDetail = 'Synchronizing DCircle matrix algorithms...';
  } else if (secondsLeft === 1) {
    stepDetail = 'Finalizing automated bot strategy parameters...';
  } else if (secondsLeft <= 0) {
    stepDetail = 'Handshake complete! Loading market analysis...';
  }

  const progressPercentage = Math.min(100, Math.max(0, ((4 - secondsLeft) / 4) * 100));

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/92 backdrop-blur-md p-4 animate-fadeIn">
      
      {/* Sleek Cyber Card Container */}
      <div className="max-w-md w-full bg-zinc-950 border-2 border-emerald-400 p-6 md:p-8 rounded-3xl space-y-6 shadow-[0_0_60px_rgba(16,185,129,0.35)] text-center relative overflow-hidden">
        
        {/* Animated Background Glow Accent */}
        <div className="absolute -top-24 -left-24 w-48 h-48 bg-emerald-500/20 rounded-full blur-3xl pointer-events-none" />
        <div className="absolute -bottom-24 -right-24 w-48 h-48 bg-cyan-500/20 rounded-full blur-3xl pointer-events-none" />

        {/* Top Handshake Badge */}
        <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-emerald-500/15 border border-emerald-400/50 text-emerald-300 font-mono text-[10px] font-black uppercase tracking-wider">
          <Bot className="w-3.5 h-3.5 text-emerald-400 animate-pulse" />
          <span>DERIV BOT HANDSHAKE</span>
        </div>

        {/* Central Icon & Live Countdown */}
        <div className="relative flex flex-col items-center justify-center space-y-3 py-2">
          
          <div className="relative w-24 h-24 flex items-center justify-center">
            {/* Outer spinning ring */}
            <div className="absolute inset-0 rounded-full border-4 border-emerald-500/20 border-t-emerald-400 animate-spin" />
            
            {/* Center Digit Countdown */}
            <div className="font-mono text-4xl font-black text-emerald-400 drop-shadow-[0_0_15px_rgba(16,185,129,0.6)]">
              {secondsLeft}s
            </div>
          </div>

          <div className="space-y-1">
            <h3 className="text-xl font-black text-white uppercase tracking-tight flex items-center justify-center gap-2">
              <Zap className="w-5 h-5 text-emerald-400 fill-emerald-400" />
              CONNECTING TO DERIV BOT
            </h3>
            <p className="text-xs text-emerald-300 font-mono font-bold">
              Connecting to deriv bot for four seconds...
            </p>
          </div>
        </div>

        {/* Target Market Info Box & Offered Prediction */}
        <div className="p-3.5 rounded-2xl bg-zinc-900/90 border border-zinc-800 space-y-2 font-mono text-left">
          <div className="flex items-center justify-between text-[10px] text-zinc-400 uppercase font-bold">
            <span>Target Volatility Index</span>
            <span className="text-emerald-400 font-bold">{targetMarket.code}</span>
          </div>
          <div className="text-sm font-black text-white truncate">
            {targetMarket.name}
          </div>

          <div className="pt-2 border-t border-zinc-800/80 flex items-center justify-between">
            <span className="text-[10px] uppercase font-bold text-amber-400 flex items-center gap-1">
              <Zap className="w-3 h-3 text-amber-400 fill-amber-400" />
              OFFERED PREDICTION
            </span>
            <span className="text-sm font-black text-amber-300 font-mono bg-amber-950/80 px-2 py-0.5 rounded border border-amber-400/50">
              Digit {targetMarket.predictionNumber} ({targetMarket.matchStrength}%)
            </span>
          </div>
        </div>

        {/* Progress Bar */}
        <div className="space-y-2">
          <div className="w-full bg-zinc-900 h-2.5 rounded-full overflow-hidden p-0.5 border border-zinc-800">
            <div
              className="bg-gradient-to-r from-emerald-500 via-teal-400 to-cyan-400 h-full rounded-full transition-all duration-1000 ease-linear shadow-[0_0_10px_rgba(16,185,129,0.5)]"
              style={{ width: `${progressPercentage}%` }}
            />
          </div>

          {/* Sub-step Detail */}
          <div className="flex items-center justify-center gap-1.5 text-[11px] font-mono text-zinc-300">
            <RefreshCw className="w-3 h-3 text-emerald-400 animate-spin" />
            <span>{stepDetail}</span>
          </div>
        </div>

        {/* Bottom Lock Indicator */}
        <div className="pt-2 border-t border-zinc-800/80 flex items-center justify-center gap-1.5 text-[10px] font-mono text-zinc-400 font-semibold">
          <ShieldCheck className="w-3.5 h-3.5 text-emerald-400" />
          <span>WebSocket Session Port 3000 • Deriv Bot Connected</span>
        </div>

      </div>

    </div>
  );
};
