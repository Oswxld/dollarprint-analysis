import React from 'react';
import { ActivePage, ThemeColor } from '../types';
import { getThemeStyles } from '../utils/theme';
import { DollarSign, Cpu, Layers, ShieldCheck, Activity, KeyRound, LogIn, Lock, CheckCircle2, ChevronRight, Target } from 'lucide-react';

interface HeaderProps {
  theme: ThemeColor;
  setTheme: (theme: ThemeColor) => void;
  activePage: ActivePage;
  setActivePage: (page: ActivePage) => void;
  isConnected: boolean;
  loginId: string;
  unlockedPages?: ActivePage[];
}

const THEME_OPTIONS: { id: ThemeColor; label: string; colorClass: string }[] = [
  { id: 'black', label: 'Black', colorClass: 'bg-zinc-900 text-white border-zinc-700' },
  { id: 'blue', label: 'Blue', colorClass: 'bg-cyan-600 text-white border-cyan-400' },
  { id: 'white', label: 'White', colorClass: 'bg-slate-100 text-slate-900 border-slate-300' },
  { id: 'green', label: 'Green', colorClass: 'bg-emerald-500 text-slate-900 border-emerald-400' },
  { id: 'red', label: 'Red', colorClass: 'bg-rose-600 text-white border-rose-400' },
  { id: 'yellow', label: 'Yellow', colorClass: 'bg-amber-400 text-slate-900 border-amber-300' },
  { id: 'matte', label: 'Matte (Anti-Glare)', colorClass: 'bg-zinc-800 text-zinc-300 border-zinc-600' },
  { id: 'deriv', label: 'Deriv White', colorClass: 'bg-white text-red-600 border-red-500 font-bold' },
];

interface StepDef {
  id: ActivePage;
  stepNum: number;
  label: string;
  shortLabel: string;
  icon: React.ComponentType<{ className?: string }>;
}

const STEP_FLOW: StepDef[] = [
  { id: 'front_login', stepNum: 1, label: 'Step 1: Front Login', shortLabel: '1. Login', icon: LogIn },
  { id: 'token_setup', stepNum: 2, label: 'Step 2: Token Setup', shortLabel: '2. Token', icon: KeyRound },
  { id: 'matches', stepNum: 3, label: 'Step 3: Matches Analysis', shortLabel: '3. Matches', icon: Cpu },
  { id: 'bulk_section', stepNum: 4, label: 'Step 4: Entry Section', shortLabel: '4. Entry', icon: Target },
];

export const Header: React.FC<HeaderProps> = ({
  theme,
  setTheme,
  activePage,
  setActivePage,
  isConnected,
  loginId,
  unlockedPages = ['front_login'],
}) => {
  const styles = getThemeStyles(theme);

  return (
    <header className={`sticky top-0 z-50 ${styles.headerBg} backdrop-blur-md px-2 sm:px-6 py-1.5 sm:py-3 transition-colors duration-300 shadow-md`}>
      <div className="max-w-7xl mx-auto flex flex-col md:flex-row items-center justify-between gap-1.5 sm:gap-4">
        
        {/* Top bar on mobile: Branding + Connection status side by side */}
        <div className="flex items-center justify-between w-full md:w-auto gap-2">
          {/* Branding & Price Tag */}
          <div className="flex items-center gap-1.5 sm:gap-3">
            <div
              className="w-7 h-7 sm:w-10 sm:h-10 rounded-lg sm:rounded-2xl bg-gradient-to-br from-emerald-400 to-cyan-500 flex items-center justify-center text-slate-900 font-black shadow-lg cursor-pointer shrink-0"
              onClick={() => setActivePage('front_login')}
              title="Return to Step 1"
            >
              <DollarSign className="w-4 h-4 sm:w-6 sm:h-6 stroke-[3]" />
            </div>
            <div>
              <div className="flex items-center gap-1 sm:gap-2">
                <h1
                  className={`text-xs sm:text-lg md:text-2xl font-black tracking-tight uppercase ${styles.textPrimary} cursor-pointer whitespace-nowrap`}
                  onClick={() => setActivePage('front_login')}
                >
                  DollarPrint <span className={styles.highlightText}>Analysis</span>
                </h1>
                {/* Tool Price Badge */}
                <span id="price-badge-100usd" className="px-1.5 py-0.5 sm:px-3 text-[9px] sm:text-xs font-black rounded-full bg-amber-500/20 text-amber-300 border border-amber-400/50 shadow-sm flex items-center gap-1 whitespace-nowrap">
                  <span className="w-1.5 h-1.5 sm:w-2 sm:h-2 rounded-full bg-amber-400 animate-pulse" />
                  PRICE 100USD
                </span>
              </div>
              <p className={`hidden sm:flex text-xs ${styles.textSecondary} items-center gap-2 font-medium`}>
                <span>Deriv Matches & Synthetic Indices Predictor</span>
                <span className="inline-block w-1 h-1 rounded-full bg-slate-400" />
                <span className="flex items-center gap-1 text-emerald-400 font-mono font-bold">
                  <Activity className="w-3.5 h-3.5 animate-pulse text-emerald-400" /> WebSocket Online
                </span>
              </p>
            </div>
          </div>

          {/* Mobile Connection status indicator */}
          <div className={`md:hidden px-2 py-0.5 rounded-lg text-[9px] font-mono font-black border flex items-center gap-1 shrink-0 ${
            isConnected
              ? 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40'
              : 'bg-rose-500/20 text-rose-300 border-rose-500/40'
          }`}>
            <ShieldCheck className="w-3 h-3 text-emerald-400" />
            <span>{isConnected ? 'LIVE' : 'OFFLINE'}</span>
          </div>
        </div>

        {/* Center: Step-by-Step Procedure Bar */}
        <nav
          aria-label="Step Navigation"
          className={`flex items-center justify-start sm:justify-center p-1 sm:p-1.5 rounded-xl sm:rounded-2xl ${
            theme === 'white' || theme === 'deriv' ? 'bg-slate-200/90 border-slate-300' : 'bg-zinc-900/90 border-zinc-800'
          } border gap-1 shadow-inner overflow-x-auto no-scrollbar max-w-full w-full md:w-auto shrink-0`}
        >
          {STEP_FLOW.map((step, idx) => {
            const Icon = step.icon;
            const isCurrent = activePage === step.id;
            const isUnlocked = unlockedPages.includes(step.id);

            return (
              <React.Fragment key={step.id}>
                {idx > 0 && (
                  <ChevronRight className="w-3 h-3 text-zinc-500 shrink-0 hidden sm:inline-block" />
                )}
                <button
                  id={`nav-step-${step.id}`}
                  type="button"
                  disabled={!isUnlocked}
                  onClick={() => {
                    if (isUnlocked) {
                      setActivePage(step.id);
                    }
                  }}
                  title={
                    isUnlocked
                      ? `Navigate to ${step.label}`
                      : `Locked: Complete previous steps to unlock ${step.label}`
                  }
                  className={`px-2 sm:px-3 py-1 sm:py-1.5 rounded-lg sm:rounded-xl text-[10px] sm:text-xs font-mono font-black transition-all flex items-center gap-1.5 shrink-0 whitespace-nowrap h-7 sm:h-auto sm:min-h-[38px] ${
                    isCurrent
                      ? styles.activeTabBg + ' ring-2 ring-amber-400/50 shadow-md'
                      : isUnlocked
                      ? theme === 'white' || theme === 'deriv'
                        ? 'text-slate-900 hover:bg-slate-300/80 cursor-pointer'
                        : 'text-zinc-300 hover:text-white hover:bg-zinc-800/80 cursor-pointer'
                      : 'opacity-40 text-zinc-500 cursor-not-allowed bg-zinc-950/30'
                  }`}
                >
                  <Icon className="w-3 h-3 sm:w-3.5 sm:h-3.5 shrink-0" />
                  <span className="hidden lg:inline">{step.label}</span>
                  <span className="lg:hidden">{step.shortLabel}</span>
                  {isUnlocked && !isCurrent && (
                    <CheckCircle2 className="w-2.5 h-2.5 text-emerald-400 shrink-0" />
                  )}
                  {!isUnlocked && (
                    <Lock className="w-2.5 h-2.5 text-zinc-500 shrink-0" />
                  )}
                </button>
              </React.Fragment>
            );
          })}

          {/* Optional Step 5: Other Markets (Unlocked after Matches) */}
          {unlockedPages.includes('other_markets') && (
            <>
              <ChevronRight className="w-3 h-3 text-zinc-500 shrink-0 hidden sm:inline-block" />
              <button
                id="nav-step-other-markets"
                type="button"
                onClick={() => setActivePage('other_markets')}
                className={`px-2 sm:px-3 py-1 sm:py-1.5 rounded-lg sm:rounded-xl text-[10px] sm:text-xs font-mono font-black transition-all flex items-center gap-1.5 cursor-pointer shrink-0 whitespace-nowrap h-7 sm:h-auto sm:min-h-[38px] ${
                  activePage === 'other_markets'
                    ? styles.activeTabBg + ' ring-2 ring-rose-400/50 shadow-md'
                    : 'text-rose-300 hover:text-white hover:bg-rose-950/50'
                }`}
              >
                <Activity className="w-3 h-3 sm:w-3.5 sm:h-3.5 text-rose-400" />
                <span>5. Other Markets</span>
              </button>
            </>
          )}
        </nav>

        {/* Right side: Color Theme Switcher & Desktop Connection Status */}
        <div className="hidden md:flex flex-wrap items-center justify-end gap-2.5 w-full md:w-auto">
          {/* Theme Palette buttons */}
          <div className={`flex items-center gap-1 p-1 rounded-xl ${
            theme === 'white' || theme === 'deriv' ? 'bg-slate-200/90 border-slate-300' : 'bg-zinc-900/90 border-zinc-800'
          } border overflow-x-auto no-scrollbar max-w-full shrink-0`}>
            <span className={`text-[10px] font-mono font-bold ${
              theme === 'white' || theme === 'deriv' ? 'text-black font-extrabold' : 'text-zinc-300'
            } uppercase tracking-wider px-1 whitespace-nowrap`}>Theme:</span>
            {THEME_OPTIONS.map((t) => (
              <button
                key={t.id}
                id={`theme-btn-${t.id}`}
                onClick={() => setTheme(t.id)}
                title={`Switch theme to ${t.label}`}
                className={`w-5 h-5 sm:w-6 sm:h-6 rounded-lg text-[9px] sm:text-[10px] font-extrabold transition-all flex items-center justify-center border cursor-pointer shrink-0 ${t.colorClass} ${
                  theme === t.id ? 'ring-2 ring-emerald-400 scale-105' : 'opacity-80 hover:opacity-100'
                }`}
              >
                {t.label.charAt(0)}
              </button>
            ))}
          </div>

          {/* Desktop Connection status indicator */}
          <div className={`px-3 py-1.5 rounded-xl text-xs font-mono font-black border flex items-center gap-1.5 shrink-0 ${
            isConnected
              ? 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40'
              : 'bg-rose-500/20 text-rose-300 border-rose-500/40'
          }`}>
            <ShieldCheck className="w-4 h-4 text-emerald-400" />
            <span>{isConnected ? 'CONNECTED' : 'DISCONNECTED'}</span>
          </div>
        </div>

      </div>
    </header>
  );
};
