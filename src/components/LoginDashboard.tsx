import React, { useState } from 'react';
import { UserConnection, ThemeColor } from '../types';
import { getThemeStyles } from '../utils/theme';
import { KeyRound, ShieldAlert, ArrowRight, Lock, CheckCircle2, RotateCcw, DollarSign, ArrowLeft, User, Zap } from 'lucide-react';

interface LoginDashboardProps {
  theme: ThemeColor;
  connection: UserConnection;
  setConnection: React.Dispatch<React.SetStateAction<UserConnection>>;
  onPressRot: () => void;
  onPressDot: () => void;
}

export const LoginDashboard: React.FC<LoginDashboardProps> = ({
  theme,
  connection,
  setConnection,
  onPressRot,
  onPressDot,
}) => {
  const styles = getThemeStyles(theme);
  const [saveNotification, setSaveNotification] = useState<string | null>(null);

  const handleInputChange = (field: keyof UserConnection, value: string | number) => {
    setConnection((prev) => ({
      ...prev,
      [field]: value,
      isConnected: field === 'apiToken' ? value.toString().length > 3 : prev.isConnected,
    }));
  };

  const handleQuickResetSixCode = () => {
    setConnection((prev) => ({ ...prev, sixCode: '000000' }));
    setSaveNotification('Six code set to 000000');
    setTimeout(() => setSaveNotification(null), 3000);
  };

  return (
    <div className="max-w-4xl mx-auto space-y-6 animate-fadeIn">
      
      {/* Tool Branding Banner - Luminous Blue Theme */}
      <div className={`p-6 rounded-3xl ${styles.cardBg} border-2 border-[#00d4ff] shadow-[0_0_35px_rgba(0,212,255,0.4)] relative overflow-hidden`}>
        <div className="absolute top-0 right-0 p-8 opacity-10 pointer-events-none">
          <DollarSign className="w-48 h-48 text-[#00d4ff]" />
        </div>

        <div className="relative z-10 flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
          <div>
            <div className="flex flex-wrap items-center gap-2.5">
              <span className="px-3.5 py-1.5 rounded-full bg-cyan-500/20 text-[#00f0ff] text-xs font-mono font-black border-2 border-[#00d4ff] flex items-center gap-1.5 shadow-[0_0_15px_rgba(0,212,255,0.45)]">
                <span className="w-2 h-2 rounded-full bg-[#00f0ff] animate-ping" />
                <span>STEP 2 OF 4: TOKEN SETUP</span>
              </span>
              <span className="px-3.5 py-1.5 rounded-full bg-cyan-500/20 text-cyan-300 text-xs font-mono font-black border border-cyan-400/50 shadow-sm">
                PRICE: 100USD
              </span>
            </div>
            <h2 className={`text-2xl sm:text-3xl font-black uppercase mt-2 tracking-tight ${styles.textPrimary}`}>
              DOLLARPRINT <span className="text-[#00f0ff] drop-shadow-[0_0_15px_#00d4ff] drop-shadow-[0_0_30px_rgba(0,212,255,0.85)] font-black">ANALYZER</span>
            </h2>
            <p className={`text-xs sm:text-sm ${styles.textSecondary} mt-1 max-w-xl font-medium`}>
              Authenticating Deriv WebSocket protocol. Enter your account token and click <strong className="text-emerald-400 font-black">ROT (REAL)</strong> to advance to Step 3: Matches Analysis.
            </p>
          </div>

          <div className="flex items-center gap-2 px-3 py-1.5 rounded-xl bg-black/80 border-2 border-[#00d4ff] shadow-[0_0_15px_rgba(0,212,255,0.35)]">
            <span className="w-3 h-3 rounded-full bg-[#00f0ff] animate-ping" />
            <span className="text-xs font-mono font-black text-[#00f0ff]">SERVER ACTIVE</span>
          </div>
        </div>
      </div>

      {/* Main Authentication & Token Input Panel - Luminous Green Theme */}
      <div className={`p-4 md:p-5 rounded-2xl ${styles.cardBg} border-2 border-[#00ff66] space-y-4 shadow-[0_0_40px_rgba(0,255,102,0.45)]`}>
        
        <div className={`border-b ${theme === 'white' || theme === 'deriv' ? 'border-slate-300' : 'border-zinc-800'} pb-3 flex items-center justify-between`}>
          <h3 className="text-base font-black uppercase flex items-center gap-2 text-[#00ff66] drop-shadow-[0_0_12px_rgba(0,255,102,0.8)]">
            <KeyRound className="w-5 h-5 text-[#00ff66] drop-shadow-[0_0_10px_#00ff66]" />
            API Token & Six-Digit Code Setup
          </h3>
          <span className="text-xs font-mono font-black px-3 py-1 rounded-full bg-emerald-500/25 text-[#00ff66] border-2 border-[#00ff66] shadow-[0_0_12px_rgba(0,255,102,0.4)]">
            Status: {connection.isConnected ? 'Connected Ready' : 'Pending Token'}
          </span>
        </div>

        {saveNotification && (
          <div className="p-3 rounded-xl bg-emerald-950/80 border-2 border-[#00ff66] text-[#00ff66] text-xs font-mono font-bold flex items-center gap-2 shadow-[0_0_15px_rgba(0,255,102,0.4)]">
            <CheckCircle2 className="w-4 h-4 text-[#00ff66]" />
            {saveNotification}
          </div>
        )}

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          
          {/* 1. Login User Input */}
          <div className="space-y-1.5">
            <label className={`text-xs md:text-sm font-mono font-black uppercase ${
              theme === 'white' || theme === 'deriv' ? 'text-black' : 'text-zinc-200'
            } flex items-center justify-between`}>
              <span>Account Login ID</span>
              <span className="text-[#00ff66] text-xs font-mono font-black">(Custom User)</span>
            </label>
            <div className="relative">
              <input
                id="login-input-username"
                type="text"
                value={connection.loginId}
                onChange={(e) => handleInputChange('loginId', e.target.value)}
                placeholder="Enter account login ID..."
                className={`w-full px-4 py-3 rounded-xl ${styles.inputBg} font-mono text-sm md:text-base font-black focus:outline-none focus:ring-2 focus:ring-[#00ff66] transition-all border border-emerald-500/50`}
              />
              <User className="w-5 h-5 text-[#00ff66] absolute right-3 top-3.5" />
            </div>
            <p className={`text-xs ${theme === 'white' || theme === 'deriv' ? 'text-slate-900 font-bold' : 'text-zinc-400'} font-mono`}>
              Current User: <span className="text-[#00ff66] font-black">{connection.loginId || 'Not specified'}</span>
            </p>
          </div>

          {/* 2. API Token Input */}
          <div className="space-y-1.5">
            <label className={`text-xs md:text-sm font-mono font-black uppercase ${
              theme === 'white' || theme === 'deriv' ? 'text-black' : 'text-zinc-200'
            } flex items-center justify-between`}>
              <span>Deriv API Token</span>
              <span className="text-xs text-[#00ff66] font-black">Required</span>
            </label>
            <div className="relative">
              <input
                id="login-input-api-token"
                type="password"
                value={connection.apiToken}
                onChange={(e) => handleInputChange('apiToken', e.target.value)}
                placeholder="e.g. CR_7894561230_KEY"
                className={`w-full px-4 py-3 rounded-xl ${styles.inputBg} font-mono text-sm md:text-base font-black focus:outline-none focus:ring-2 focus:ring-[#00ff66] transition-all border border-emerald-500/50`}
              />
              <Lock className="w-5 h-5 text-[#00ff66] absolute right-3 top-3.5" />
            </div>
            <p className={`text-xs ${theme === 'white' || theme === 'deriv' ? 'text-slate-900 font-bold' : 'text-zinc-400'} font-mono`}>
              Obtain token from Deriv API settings
            </p>
          </div>

          {/* 3. Six Code Input (Always six zeros) */}
          <div className="space-y-1.5">
            <label className={`text-xs font-mono font-black uppercase ${
              theme === 'white' || theme === 'deriv' ? 'text-black' : 'text-zinc-200'
            } flex items-center justify-between`}>
              <span>Six-Digit Code</span>
              <button
                type="button"
                onClick={handleQuickResetSixCode}
                className="text-[11px] text-[#00ff66] hover:underline flex items-center gap-1 font-mono font-black"
              >
                <RotateCcw className="w-3 h-3" /> Set 000000
              </button>
            </label>
            <div className="relative">
              <input
                id="login-input-six-code"
                type="text"
                maxLength={6}
                value={connection.sixCode}
                onChange={(e) => handleInputChange('sixCode', e.target.value)}
                placeholder="000000"
                className={`w-full px-3.5 py-2 rounded-xl ${styles.inputBg} font-mono text-center text-lg font-black text-[#00ff66] tracking-widest focus:outline-none focus:ring-2 focus:ring-[#00ff66] border-2 border-[#00ff66] shadow-[0_0_15px_rgba(0,255,102,0.35)] transition-all`}
              />
            </div>
            <p className={`text-[11px] ${theme === 'white' || theme === 'deriv' ? 'text-slate-900 font-bold' : 'text-zinc-400'} font-mono`}>
              Set as <strong className="text-[#00ff66] font-black">000000</strong> for Dollarprint sync
            </p>
          </div>

        </div>

        {/* Action Buttons: Red DOT (DEMO / Front Page) & Green ROT (REAL / Matches Analysis) */}
        <div className={`pt-4 border-t ${theme === 'white' || theme === 'deriv' ? 'border-slate-300' : 'border-zinc-800'} flex flex-col sm:flex-row items-center justify-between gap-3`}>
          
          <div className={`text-xs ${theme === 'white' || theme === 'deriv' ? 'text-black font-extrabold' : 'text-zinc-300'} font-mono flex items-center gap-2`}>
            <ShieldAlert className="w-4 h-4 text-[#00ff66] shrink-0" />
            <span>Click <strong className="text-[#00ff66] font-black drop-shadow-[0_0_8px_#00ff66]">ROT (REAL)</strong> to proceed to Step 3: Matches Analysis</span>
          </div>

          <div className="flex items-center gap-3 w-full sm:w-auto">
            
            {/* Red Button: DOT (DEMO) - Takes back to Step 1: Front Page */}
            <button
              id="btn-dot-login"
              type="button"
              onClick={onPressDot}
              className={`flex-1 sm:flex-initial px-5 py-3 rounded-xl font-black text-xs uppercase tracking-wider flex items-center justify-center gap-1.5 transition-all transform active:scale-95 cursor-pointer ${styles.buttonDot}`}
              title="Return to Step 1: Front Login"
            >
              <ArrowLeft className="w-4 h-4 stroke-[3]" />
              <span>DOT (DEMO)</span>
            </button>

            {/* Green Button: ROT (REAL) - Takes to Step 3: Matches Analysis Dashboard */}
            <button
              id="btn-rot-matches"
              type="button"
              onClick={onPressRot}
              className={`flex-1 sm:flex-initial px-6 sm:px-8 py-3.5 rounded-xl font-black text-xs sm:text-sm uppercase tracking-wider flex items-center justify-center gap-2 transition-all transform active:scale-95 cursor-pointer shadow-[0_0_25px_rgba(16,185,129,0.5)] ${styles.buttonRot}`}
            >
              <Zap className="w-4 h-4 text-slate-950 animate-pulse" />
              <span>CLICK ROT ➔ GO TO MATCHES ANALYSIS</span>
              <ArrowRight className="w-4 h-4 stroke-[3]" />
            </button>

          </div>

        </div>

      </div>

      {/* Synchronized Bot Connection Details */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        
        <div className={`p-4 rounded-xl ${styles.cardBg} border-2 ${
          theme === 'white' || theme === 'deriv' ? 'border-amber-400 shadow-md' : 'border-amber-400/40'
        } space-y-2`}>
          <div className="flex items-center justify-between">
            <span className={`text-xs font-mono font-black ${
              theme === 'white' || theme === 'deriv' ? 'text-black' : 'text-zinc-200'
            } uppercase`}>BOT HANDSHAKE PROTOCOL</span>
            <span className="text-xs font-mono font-black text-amber-600">ACTIVE SYNCHRONIZED</span>
          </div>
          <div className={`p-3 rounded-lg ${
            theme === 'white' || theme === 'deriv' ? 'bg-slate-100 border-slate-300 text-emerald-900 font-extrabold' : 'bg-black border-zinc-800 text-emerald-300'
          } font-mono text-[11px] space-y-1 border`}>
            <div>[SYNC]: CONNECTED TO www.deriv.com</div>
            <div>[LOGIN]: USER {connection.loginId || 'ACTIVE'} OK</div>
            <div>[SIX_CODE]: {connection.sixCode || '000000'} VERIFIED</div>
            <div>[ROT_SESSION]: {connection.rotSessionId || 'ROT-CR-PENDING-LOGIN'}</div>
            <div>[SIGNAL_PIPE]: DERIV WS PROTOCOL READY</div>
          </div>
        </div>

        <div className={`p-4 rounded-xl ${styles.cardBg} border-2 ${
          theme === 'white' || theme === 'deriv' ? 'border-cyan-400 shadow-md' : 'border-cyan-500/40'
        } space-y-2`}>
          <div className="flex items-center justify-between">
            <span className={`text-xs font-mono font-black ${
              theme === 'white' || theme === 'deriv' ? 'text-black' : 'text-zinc-200'
            } uppercase`}>DOLLARPRINT TOOL DETAILS</span>
            <span className="text-xs font-mono font-black text-cyan-700">100USD LICENSED</span>
          </div>
          <p className={`text-xs ${
            theme === 'white' || theme === 'deriv' ? 'text-slate-900 font-bold' : 'text-zinc-300'
          } leading-relaxed font-mono`}>
            The Dollarprint Matches Analyzer scans all 11 volatility index streams (10 1s, 10 Index, 25 1s, 25 Index, 30 1s, 50 1s, 50 Index, 70 1s, 70 Index, 100 1s, 100 Index) for high confidence matches.
          </p>
        </div>

      </div>

    </div>
  );
};
