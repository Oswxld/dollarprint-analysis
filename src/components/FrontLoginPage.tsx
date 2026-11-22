import React, { useState } from 'react';
import { UserConnection, ThemeColor } from '../types';
import { getThemeStyles } from '../utils/theme';
import { LogIn, DollarSign, ShieldCheck, ArrowRight, Lock, Radio } from 'lucide-react';

interface FrontLoginPageProps {
  theme: ThemeColor;
  connection: UserConnection;
  setConnection: React.Dispatch<React.SetStateAction<UserConnection>>;
  onLogin: () => void;
}

export const FrontLoginPage: React.FC<FrontLoginPageProps> = ({
  theme,
  connection,
  setConnection,
  onLogin,
}) => {
  const styles = getThemeStyles(theme);
  const [passwordInput, setPasswordInput] = useState('');
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    
    // Strict password verification: only 'tracyfx' can unlock
    if (passwordInput.trim().toLowerCase() !== 'tracyfx') {
      setErrorMessage("ACCESS DENIED: Invalid Access Key! Only the authorized key can unlock.");
      return;
    }

    setErrorMessage(null);
    setConnection((prev) => ({
      ...prev,
      loginId: prev.loginId || 'Dollarprint Pro',
    }));
    onLogin();
  };

  return (
    <div className="max-w-2xl mx-auto py-6 space-y-8 animate-fadeIn">
      
      {/* Tool Branding & Identity Card - Blue & Green Theme */}
      <div className={`p-8 rounded-3xl ${styles.cardBg} border-2 border-cyan-500/60 shadow-[0_0_35px_rgba(6,182,212,0.35)] relative overflow-hidden text-center space-y-6`}>
        
        {/* Background Icon Watermark */}
        <div className="absolute -top-10 -right-10 opacity-10 pointer-events-none">
          <DollarSign className="w-64 h-64 text-cyan-400" />
        </div>

        {/* Top Badges (Green & Blue) */}
        <div className="flex flex-wrap items-center justify-center gap-2.5">
          <span className="px-4 py-1.5 rounded-full bg-emerald-500/20 text-emerald-300 text-xs font-mono font-extrabold border border-emerald-400/50 tracking-wider flex items-center gap-1.5 shadow-[0_0_15px_rgba(16,185,129,0.3)]">
            <span className="w-2 h-2 rounded-full bg-emerald-400 animate-ping" />
            <span>STEP 1 OF 4 • FRONT ACCESS LOGIN</span>
          </span>
          <span className="px-4 py-1.5 rounded-full bg-cyan-500/20 text-cyan-300 text-xs font-mono font-black border border-cyan-400/50 tracking-wider shadow-[0_0_15px_rgba(6,182,212,0.3)]">
            PRICE: 100USD
          </span>
        </div>

        {/* Main Title with Blue & Green Gradient */}
        <div className="space-y-1.5">
          <h1 className={`text-3xl md:text-4xl font-black tracking-tight uppercase ${
            theme === 'white' || theme === 'deriv' ? 'text-black font-black' : 'text-white'
          } drop-shadow-md`}>
            DOLLARPRINT <span className="text-transparent bg-clip-text bg-gradient-to-r from-cyan-400 via-teal-300 to-emerald-400 font-black drop-shadow-[0_0_20px_rgba(6,182,212,0.5)]">ANALYZER</span>
          </h1>
          <p className={`text-sm md:text-base ${
            theme === 'white' || theme === 'deriv' ? 'text-black font-extrabold' : 'text-zinc-200 font-medium'
          } max-w-lg mx-auto leading-relaxed`}>
            Synthetic Indices Trading Predictor & Deriv Matches WebSocket Analysis Tool
          </p>
        </div>

        {/* WebSocket Connection Server Indicator (Green & Blue) */}
        <div className="inline-flex flex-col sm:flex-row items-center gap-2 px-4 py-2 rounded-xl bg-black/90 border-2 border-emerald-400 text-emerald-400 font-mono text-xs font-extrabold shadow-[0_0_20px_rgba(52,211,153,0.35)]">
          <div className="flex items-center gap-2">
            <span className="w-2.5 h-2.5 rounded-full bg-emerald-400 animate-ping" />
            <Radio className="w-3.5 h-3.5 text-emerald-400 animate-pulse" />
            <span className="text-zinc-200 uppercase tracking-wider">WEBSOCKET CONNECTED:</span>
          </div>
          <span className="text-cyan-300 font-black tracking-widest bg-emerald-950/90 px-2.5 py-0.5 rounded-lg border border-cyan-400/60 shadow-[0_0_10px_rgba(6,182,212,0.4)]">
            www.deriv.com
          </span>
        </div>

      </div>

      {/* Login Feed Form - Blue & Green Theme with Red Security Verification */}
      <div className={`p-5 md:p-6 rounded-2xl ${styles.cardBg} border-2 border-cyan-500/60 space-y-4 shadow-[0_0_35px_rgba(6,182,212,0.25)]`}>
        
        {/* Security Verification Part in Luminous Red */}
        <div className={`p-3.5 rounded-xl ${
          theme === 'white' || theme === 'deriv'
            ? 'bg-rose-50 border-2 border-red-500/60 shadow-[0_0_15px_rgba(255,0,51,0.2)]'
            : 'bg-red-950/40 border-2 border-red-500/50 shadow-[0_0_20px_rgba(255,0,51,0.25)]'
        } text-center space-y-1`}>
          <div className="flex items-center justify-center gap-2">
            <Lock className="w-5 h-5 text-[#ff0033] drop-shadow-[0_0_10px_#ff0033]" />
            <h2 className="text-lg font-black text-[#ff0033] uppercase tracking-wider drop-shadow-[0_0_14px_rgba(255,0,51,0.8)]">
              SECURITY VERIFICATION
            </h2>
          </div>
          <p className={`text-[11px] font-mono font-bold ${
            theme === 'white' || theme === 'deriv' ? 'text-rose-900' : 'text-rose-300'
          }`}>
            Authorized access key required to unlock Dollarprint Analyzer suite
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          
          {/* Error Message Box */}
          {errorMessage && (
            <div className="p-3.5 rounded-xl bg-rose-950/90 border-2 border-rose-500 text-rose-200 text-xs font-mono font-bold space-y-1 shadow-[0_0_15px_rgba(244,63,94,0.3)] animate-shake">
              <div className="flex items-center gap-2 text-rose-400 font-black">
                <Lock className="w-4 h-4 text-rose-400" />
                <span>SECURITY VERIFICATION FAILED</span>
              </div>
              <p>{errorMessage}</p>
            </div>
          )}

          {/* Access Password Field (Strictly locked: only 'tracyfx' unlocks) */}
          <div className="space-y-1.5">
            <label className={`text-xs font-mono font-black uppercase ${
              theme === 'white' || theme === 'deriv' ? 'text-slate-950' : 'text-zinc-200'
            } flex items-center justify-between`}>
              <span>Access Key</span>
              <span className="text-[11px] text-rose-400 font-black font-mono flex items-center gap-1">
                <Lock className="w-3 h-3 text-rose-400" /> Encrypted Key Required
              </span>
            </label>

            <div className="relative">
              <input
                id="front-login-password-input"
                type="password"
                value={passwordInput}
                onChange={(e) => {
                  setPasswordInput(e.target.value);
                  if (errorMessage) setErrorMessage(null);
                }}
                placeholder="••••••••••••"
                className={`w-full px-4 py-3 rounded-xl ${styles.inputBg} font-mono text-sm font-bold focus:outline-none focus:ring-2 focus:ring-cyan-400 transition-all border ${
                  errorMessage ? 'border-rose-500 ring-2 ring-rose-500/50' : 'border-cyan-500/40'
                } placeholder-zinc-500 tracking-widest`}
                autoComplete="current-password"
                required
              />
            </div>

            <p className={`text-[11px] ${theme === 'white' || theme === 'deriv' ? 'text-slate-900 font-bold' : 'text-zinc-400'} font-mono`}>
              Access is strictly protected. Only the authorized access key can unlock the Dollarprint Analyzer suite.
            </p>
          </div>

          {/* Login Button - High-Visibility Luminous Green */}
          <button
            id="btn-front-page-login"
            type="submit"
            className="w-full py-3.5 rounded-xl bg-gradient-to-r from-emerald-500 via-[#00ff66] to-teal-400 hover:from-emerald-400 hover:via-[#33ff85] hover:to-teal-300 text-slate-950 font-black text-sm sm:text-base uppercase tracking-wider flex items-center justify-center gap-2 shadow-[0_0_30px_rgba(0,255,102,0.85)] hover:shadow-[0_0_45px_rgba(0,255,102,1)] transition-all transform active:scale-95 cursor-pointer border-2 border-[#00ff66]"
          >
            <LogIn className="w-5 h-5 stroke-[3]" />
            <span>LOGIN ➔ PROCEED TO TOKEN SETUP</span>
            <ArrowRight className="w-5 h-5 stroke-[3]" />
          </button>

        </form>

        <div className={`pt-4 border-t ${theme === 'white' || theme === 'deriv' ? 'border-slate-300 text-slate-900' : 'border-zinc-800 text-zinc-400'} text-center flex items-center justify-center gap-2 text-xs font-mono font-black`}>
          <ShieldCheck className="w-4 h-4 text-emerald-400" />
          <span className="text-emerald-400">Licensed Dollarprint Tool (Price: 100USD)</span>
        </div>

      </div>

    </div>
  );
};
