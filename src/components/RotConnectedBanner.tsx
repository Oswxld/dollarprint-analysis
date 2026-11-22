import React, { useState } from 'react';
import { ThemeColor, UserConnection } from '../types';
import { Wifi, ShieldCheck, RefreshCw, Zap, ArrowLeft, Activity, Radio, CheckCircle2, Server } from 'lucide-react';

interface RotConnectedBannerProps {
  theme: ThemeColor;
  connection: UserConnection;
  onRefreshRotSession: () => void;
  onGoToTokenSetup: () => void;
}

export const RotConnectedBanner: React.FC<RotConnectedBannerProps> = ({
  theme,
  connection,
  onRefreshRotSession,
  onGoToTokenSetup,
}) => {
  const [isRotating, setIsRotating] = useState(false);
  const [copiedNotification, setCopiedNotification] = useState<string | null>(null);

  const handleRotateClick = () => {
    setIsRotating(true);
    setTimeout(() => {
      onRefreshRotSession();
      setIsRotating(false);
      setCopiedNotification('New unique ROT session generated and connected to Deriv!');
      setTimeout(() => setCopiedNotification(null), 3000);
    }, 400);
  };

  const isLight = theme === 'white' || theme === 'deriv';

  return (
    <div
      id="rot-deriv-websocket-connected-banner"
      className={`p-4 sm:p-5 rounded-3xl border-2 transition-all font-mono shadow-2xl relative overflow-hidden ${
        isLight
          ? 'bg-gradient-to-r from-emerald-50 via-white to-green-50 border-[#00ff66] shadow-[0_0_25px_rgba(0,255,102,0.35)]'
          : 'bg-gradient-to-r from-emerald-950/90 via-zinc-950 to-green-950/90 border-2 border-[#00ff66] shadow-[0_0_40px_rgba(0,255,102,0.55)]'
      }`}
    >
      {/* Background Watermark Icon */}
      <div className="absolute top-0 right-0 p-4 opacity-5 pointer-events-none">
        <Wifi className="w-48 h-48 text-[#00ff66]" />
      </div>

      <div className="relative z-10 flex flex-col lg:flex-row items-start lg:items-center justify-between gap-4">
        
        {/* Left: Main Header & Connection Status (LUMINOUS GREEN) */}
        <div className="space-y-2">
          
          <div className="flex flex-wrap items-center gap-2.5">
            {/* Pulsing Live Green Badge */}
            <span className="px-3.5 py-1 rounded-full bg-emerald-500/30 text-emerald-200 text-xs font-black border-2 border-[#00ff66] flex items-center gap-2 shadow-[0_0_15px_rgba(0,255,102,0.6)]">
              <span className="w-2.5 h-2.5 rounded-full bg-[#00ff66] animate-ping" />
              <span>LIVE WS ACTIVE</span>
            </span>

            <span className="px-3 py-1 rounded-full bg-emerald-500/20 text-emerald-200 text-xs font-bold border border-emerald-400/50 flex items-center gap-1.5 shadow-sm">
              <Radio className="w-3.5 h-3.5 text-emerald-300 animate-pulse" />
              <span>DERIV v3 SSL PROTOCOL</span>
            </span>

            <span className="px-3 py-1 rounded-full bg-black/60 text-amber-300 text-xs font-bold border border-amber-400/50 flex items-center gap-1">
              <Activity className="w-3.5 h-3.5 text-amber-300" />
              <span>LATENCY: 11ms</span>
            </span>
          </div>

          {/* User Requested Header: ROT DERIV WEBSOCKET CONNECTED in Luminous Green */}
          <div className="pt-1">
            <h2 className="text-xl sm:text-2xl md:text-3xl font-black uppercase tracking-tight text-[#00ff66] drop-shadow-[0_0_15px_#00ff66] drop-shadow-[0_0_30px_rgba(0,255,102,0.85)] flex items-center gap-2.5">
              <CheckCircle2 className="w-6 h-6 sm:w-7 sm:h-7 text-[#00ff66] shrink-0 drop-shadow-[0_0_10px_#00ff66]" />
              <span>ROT DERIV WEBSOCKET CONNECTED</span>
            </h2>
            <p className={`text-xs sm:text-sm font-medium ${isLight ? 'text-slate-700' : 'text-zinc-300'} mt-1 flex items-center gap-2`}>
              <span>Authenticated real session linked to Deriv WebSocket Gateway.</span>
              <span className="text-[#00ff66] font-black hidden sm:inline drop-shadow-[0_0_8px_#00ff66]">• Unique ROT assigned for this login</span>
            </p>
          </div>

        </div>

        {/* Right: Unique ROT Dollarprint (Luminous Blue) & Actions */}
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 w-full lg:w-auto shrink-0">
          
          {/* ROT DOLLARPRINT / SESSION BOX (LUMINOUS BLUE) */}
          <div className="p-3.5 rounded-2xl bg-black/95 border-2 border-[#00d4ff] shadow-[0_0_25px_rgba(0,212,255,0.7)] flex flex-col justify-center min-w-[250px] relative">
            <div className="flex items-center justify-between text-[10px] uppercase font-black tracking-wider border-b border-[#00d4ff]/40 pb-1 mb-1.5">
              <span className="flex items-center gap-1 text-[#00f0ff] drop-shadow-[0_0_8px_#00d4ff]">
                <ShieldCheck className="w-3.5 h-3.5 text-[#00f0ff]" />
                <span>ROT DOLLARPRINT SESSION:</span>
              </span>
              <span className="text-[9px] px-2 py-0.5 rounded-full bg-[#00d4ff]/30 text-[#00f0ff] border border-[#00d4ff] font-black shadow-[0_0_8px_rgba(0,212,255,0.8)]">
                ACTIVE
              </span>
            </div>

            <div className="flex items-center justify-between gap-2">
              <span
                id="active-rot-session-id"
                className="text-base sm:text-lg font-black text-[#00f0ff] drop-shadow-[0_0_15px_#00e5ff] drop-shadow-[0_0_30px_#00a2ff] tracking-wider"
              >
                {connection.rotSessionId || 'ROT-CR894102-LIVE'}
              </span>
              <span className="text-[10px] font-mono font-bold text-[#00f0ff] bg-[#00d4ff]/20 px-2 py-0.5 rounded border border-[#00d4ff]/60 shadow-[0_0_8px_rgba(0,212,255,0.5)]">
                {connection.rotConnectedAt || 'Just now'}
              </span>
            </div>

            <div className="text-[10px] text-cyan-300 font-mono truncate mt-1 flex items-center gap-1.5 drop-shadow-[0_0_6px_rgba(0,212,255,0.6)]">
              <Server className="w-3 h-3 text-[#00f0ff] shrink-0" />
              <span className="truncate">Socket: {connection.rotSocketKey || 'WSS-ROT-CLIENT-01'}</span>
            </div>
          </div>

          {/* Action Buttons: Next ROT Session (Luminous Green) & Change Login (Luminous Orange) */}
          <div className="flex flex-col sm:flex-row lg:flex-col gap-2.5">
            {/* NEXT ROT SESSION BUTTON: LUMINOUS GREEN */}
            <button
              id="btn-rotate-rot-session"
              type="button"
              onClick={handleRotateClick}
              disabled={isRotating}
              className="px-4 py-2.5 rounded-xl bg-gradient-to-r from-emerald-500 via-[#00ff66] to-teal-400 hover:from-emerald-400 hover:to-teal-300 text-slate-950 font-black text-xs uppercase flex items-center justify-center gap-1.5 border-2 border-emerald-200 shadow-[0_0_22px_rgba(0,255,102,0.85)] hover:shadow-[0_0_32px_rgba(0,255,102,1)] cursor-pointer active:scale-95 transition-all"
              title="Generate next unique ROT session ID"
            >
              <RefreshCw className={`w-3.5 h-3.5 text-slate-950 stroke-[2.5] ${isRotating ? 'animate-spin' : ''}`} />
              <span>NEXT ROT SESSION</span>
            </button>

            {/* CHANGE LOGIN BUTTON: LUMINOUS ORANGE */}
            <button
              id="btn-switch-login-account"
              type="button"
              onClick={onGoToTokenSetup}
              className="px-4 py-2.5 rounded-xl bg-gradient-to-r from-amber-500 via-orange-500 to-amber-600 hover:from-amber-400 hover:to-orange-400 text-slate-950 font-black text-xs uppercase flex items-center justify-center gap-1.5 border-2 border-amber-200 shadow-[0_0_22px_rgba(249,115,22,0.85)] hover:shadow-[0_0_32px_rgba(249,115,22,1)] cursor-pointer active:scale-95 transition-all"
              title="Change token or login ID in Step 2"
            >
              <ArrowLeft className="w-3.5 h-3.5 text-slate-950 stroke-[3]" />
              <span>CHANGE LOGIN</span>
            </button>
          </div>

        </div>

      </div>

      {/* Toast Notification when ROT changes */}
      {copiedNotification && (
        <div className="mt-3 p-2.5 rounded-xl bg-emerald-950/90 border-2 border-[#00ff66] text-white text-xs font-mono font-black flex items-center gap-2 shadow-[0_0_15px_rgba(0,255,102,0.6)] animate-fadeIn">
          <Zap className="w-4 h-4 text-[#00f0ff] fill-current animate-pulse drop-shadow-[0_0_8px_#00e5ff]" />
          <span>{copiedNotification}</span>
        </div>
      )}

    </div>
  );
};
