import { ThemeColor } from '../types';

export interface ThemeStyles {
  bgApp: string;
  cardBg: string;
  cardBorder: string;
  textPrimary: string;
  textSecondary: string;
  accentGlow: string;
  headerBg: string;
  badgeBg: string;
  highlightText: string;
  buttonRot: string;
  buttonDot: string;
  activeTabBg: string;
  inputBg: string;
}

export function getThemeStyles(theme: ThemeColor): ThemeStyles {
  switch (theme) {
    case 'blue':
      return {
        bgApp: 'bg-slate-950 text-cyan-50',
        cardBg: 'bg-slate-900/95 backdrop-blur-xl shadow-[0_0_30px_rgba(6,182,212,0.25)]',
        cardBorder: 'border-cyan-400/80 hover:border-amber-300 shadow-[0_0_15px_rgba(6,182,212,0.4)]',
        textPrimary: 'text-cyan-200 drop-shadow-[0_0_8px_rgba(6,182,212,0.6)]',
        textSecondary: 'text-slate-200',
        accentGlow: 'shadow-[0_0_35px_rgba(6,182,212,0.6)] ring-1 ring-cyan-400/60',
        headerBg: 'bg-slate-950/95 border-b-2 border-cyan-400/80 shadow-[0_0_20px_rgba(6,182,212,0.4)]',
        badgeBg: 'bg-gradient-to-r from-cyan-500/30 via-amber-500/30 to-blue-500/30 text-amber-300 border-2 border-cyan-300 shadow-[0_0_15px_rgba(6,182,212,0.5)] font-black',
        highlightText: 'text-amber-300 drop-shadow-[0_0_10px_rgba(252,211,77,0.8)] font-black',
        buttonRot: 'bg-gradient-to-r from-emerald-400 via-green-300 to-cyan-400 hover:from-emerald-300 hover:to-cyan-200 text-black font-black shadow-[0_0_25px_rgba(52,211,153,0.8)] border border-emerald-300',
        buttonDot: 'bg-gradient-to-r from-orange-500 via-rose-500 to-red-500 hover:from-orange-400 hover:to-red-400 text-white font-black shadow-[0_0_25px_rgba(244,63,94,0.8)] border border-rose-300',
        activeTabBg: 'bg-gradient-to-r from-cyan-400 via-amber-300 to-cyan-300 text-black font-black shadow-[0_0_20px_rgba(6,182,212,0.8)] border border-cyan-200',
        inputBg: 'bg-slate-900 border-2 border-cyan-400 text-cyan-100 focus:border-amber-300 focus:ring-2 focus:ring-amber-400 shadow-[0_0_12px_rgba(6,182,212,0.3)]',
      };

    case 'white':
      return {
        bgApp: 'bg-slate-100 text-slate-900 font-sans',
        cardBg: 'bg-white shadow-md border-2 border-slate-200 hover:border-amber-500/80 transition-all',
        cardBorder: 'border-slate-300 hover:border-slate-500',
        textPrimary: 'text-slate-950 font-black',
        textSecondary: 'text-slate-800 font-bold',
        accentGlow: 'shadow-xl shadow-amber-500/20 ring-2 ring-amber-400',
        headerBg: 'bg-white/95 border-b-2 border-slate-300 shadow-sm backdrop-blur-md',
        badgeBg: 'bg-slate-950 text-amber-400 border-2 border-slate-950 font-black shadow-sm',
        highlightText: 'text-amber-600 font-black',
        buttonRot: 'bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 text-white font-black shadow-lg border border-emerald-500',
        buttonDot: 'bg-gradient-to-r from-amber-400 to-yellow-400 hover:from-amber-300 hover:to-yellow-300 text-slate-950 font-black shadow-lg border border-amber-500',
        activeTabBg: 'bg-gradient-to-r from-amber-400 via-amber-300 to-yellow-400 text-slate-950 font-black shadow-md border border-amber-500',
        inputBg: 'bg-white border-2 border-slate-300 text-slate-950 font-extrabold focus:border-amber-500 focus:ring-2 focus:ring-amber-200',
      };

    case 'green':
      return {
        bgApp: 'bg-emerald-950 text-emerald-50',
        cardBg: 'bg-emerald-900/95 backdrop-blur-xl shadow-[0_0_30px_rgba(16,185,129,0.3)]',
        cardBorder: 'border-emerald-400/80 hover:border-amber-300 shadow-[0_0_15px_rgba(16,185,129,0.5)]',
        textPrimary: 'text-emerald-200 drop-shadow-[0_0_8px_rgba(16,185,129,0.7)]',
        textSecondary: 'text-emerald-100',
        accentGlow: 'shadow-[0_0_35px_rgba(16,185,129,0.7)] ring-1 ring-emerald-400/60',
        headerBg: 'bg-emerald-950/95 border-b-2 border-emerald-400/80 shadow-[0_0_20px_rgba(16,185,129,0.4)]',
        badgeBg: 'bg-gradient-to-r from-emerald-500/30 via-amber-500/30 to-teal-500/30 text-amber-300 border-2 border-emerald-300 shadow-[0_0_15px_rgba(16,185,129,0.5)] font-black',
        highlightText: 'text-amber-300 drop-shadow-[0_0_10px_rgba(252,211,77,0.8)] font-black',
        buttonRot: 'bg-gradient-to-r from-emerald-300 via-green-300 to-teal-300 hover:from-emerald-200 hover:to-teal-200 text-black font-black shadow-[0_0_25px_rgba(52,211,153,0.9)] border border-emerald-200',
        buttonDot: 'bg-gradient-to-r from-orange-500 via-rose-500 to-red-500 hover:from-orange-400 hover:to-red-400 text-white font-black shadow-[0_0_25px_rgba(244,63,94,0.8)] border border-rose-300',
        activeTabBg: 'bg-gradient-to-r from-emerald-400 via-amber-300 to-emerald-300 text-black font-black shadow-[0_0_20px_rgba(16,185,129,0.8)] border border-emerald-200',
        inputBg: 'bg-emerald-950 border-2 border-emerald-400 text-emerald-100 focus:border-amber-300 shadow-[0_0_12px_rgba(16,185,129,0.4)]',
      };

    case 'red':
      return {
        bgApp: 'bg-neutral-950 text-rose-50',
        cardBg: 'bg-neutral-900/95 backdrop-blur-xl shadow-[0_0_30px_rgba(244,63,94,0.3)]',
        cardBorder: 'border-rose-400/80 hover:border-amber-300 shadow-[0_0_15px_rgba(244,63,94,0.5)]',
        textPrimary: 'text-rose-200 drop-shadow-[0_0_8px_rgba(244,63,94,0.7)]',
        textSecondary: 'text-neutral-200',
        accentGlow: 'shadow-[0_0_35px_rgba(244,63,94,0.7)] ring-1 ring-rose-400/60',
        headerBg: 'bg-neutral-950/95 border-b-2 border-rose-400/80 shadow-[0_0_20px_rgba(244,63,94,0.4)]',
        badgeBg: 'bg-gradient-to-r from-rose-500/30 via-amber-500/30 to-red-500/30 text-amber-300 border-2 border-rose-300 shadow-[0_0_15px_rgba(244,63,94,0.5)] font-black',
        highlightText: 'text-amber-300 drop-shadow-[0_0_10px_rgba(252,211,77,0.8)] font-black',
        buttonRot: 'bg-gradient-to-r from-emerald-400 to-teal-400 hover:from-emerald-300 hover:to-teal-300 text-black font-black shadow-[0_0_25px_rgba(52,211,153,0.8)] border border-emerald-300',
        buttonDot: 'bg-gradient-to-r from-orange-500 via-rose-500 to-red-500 hover:from-orange-400 hover:to-red-400 text-white font-black shadow-[0_0_25px_rgba(244,63,94,0.9)] border border-rose-200',
        activeTabBg: 'bg-gradient-to-r from-rose-400 via-amber-300 to-rose-300 text-black font-black shadow-[0_0_20px_rgba(244,63,94,0.8)] border border-rose-200',
        inputBg: 'bg-neutral-900 border-2 border-rose-400 text-rose-100 focus:border-amber-300 shadow-[0_0_12px_rgba(244,63,94,0.4)]',
      };

    case 'yellow':
      return {
        bgApp: 'bg-zinc-950 text-amber-50',
        cardBg: 'bg-zinc-900/95 backdrop-blur-xl shadow-[0_0_30px_rgba(251,191,36,0.3)]',
        cardBorder: 'border-amber-400/80 hover:border-yellow-300 shadow-[0_0_15px_rgba(251,191,36,0.5)]',
        textPrimary: 'text-amber-200 drop-shadow-[0_0_8px_rgba(251,191,36,0.7)]',
        textSecondary: 'text-zinc-200',
        accentGlow: 'shadow-[0_0_35px_rgba(251,191,36,0.7)] ring-1 ring-amber-400/60',
        headerBg: 'bg-zinc-950/95 border-b-2 border-amber-400/80 shadow-[0_0_20px_rgba(251,191,36,0.4)]',
        badgeBg: 'bg-gradient-to-r from-amber-500/30 via-yellow-500/30 to-amber-400/30 text-amber-300 border-2 border-amber-300 shadow-[0_0_15px_rgba(251,191,36,0.5)] font-black',
        highlightText: 'text-yellow-300 drop-shadow-[0_0_10px_rgba(253,224,71,0.9)] font-black',
        buttonRot: 'bg-gradient-to-r from-emerald-400 via-green-300 to-teal-400 hover:from-emerald-300 hover:to-teal-300 text-black font-black shadow-[0_0_25px_rgba(52,211,153,0.8)] border border-emerald-300',
        buttonDot: 'bg-gradient-to-r from-orange-500 via-rose-500 to-red-500 hover:from-orange-400 hover:to-red-400 text-white font-black shadow-[0_0_25px_rgba(244,63,94,0.8)] border border-rose-300',
        activeTabBg: 'bg-gradient-to-r from-amber-400 via-yellow-300 to-amber-300 text-black font-black shadow-[0_0_20px_rgba(251,191,36,0.9)] border border-amber-200',
        inputBg: 'bg-zinc-900 border-2 border-amber-400 text-amber-100 focus:border-yellow-300 shadow-[0_0_12px_rgba(251,191,36,0.4)]',
      };

    case 'matte':
      return {
        bgApp: 'bg-zinc-950 text-zinc-200 font-sans shadow-none',
        cardBg: 'bg-zinc-900 border border-zinc-800 shadow-none backdrop-blur-none',
        cardBorder: 'border-zinc-700 hover:border-zinc-500 shadow-none',
        textPrimary: 'text-zinc-100 font-extrabold shadow-none',
        textSecondary: 'text-zinc-400 font-medium',
        accentGlow: 'shadow-none ring-1 ring-zinc-700',
        headerBg: 'bg-zinc-950 border-b border-zinc-800 shadow-none',
        badgeBg: 'bg-zinc-800 text-amber-300 border border-zinc-700 font-black shadow-none',
        highlightText: 'text-amber-400 font-black shadow-none',
        buttonRot: 'bg-emerald-700 hover:bg-emerald-600 text-white font-black shadow-none border border-emerald-600',
        buttonDot: 'bg-rose-700 hover:bg-rose-600 text-white font-black shadow-none border border-rose-600',
        activeTabBg: 'bg-zinc-800 text-amber-300 font-black border border-amber-500/60 shadow-none',
        inputBg: 'bg-zinc-900 border border-zinc-700 text-zinc-100 focus:border-amber-400 shadow-none',
      };

    case 'deriv':
      return {
        bgApp: 'bg-slate-50 text-black font-sans',
        cardBg: 'bg-white shadow-[0_4px_25px_rgba(239,68,68,0.12)] border-2 border-red-200/80',
        cardBorder: 'border-red-200 hover:border-red-500 shadow-md',
        textPrimary: 'text-black font-black',
        textSecondary: 'text-black font-bold',
        accentGlow: 'shadow-xl shadow-red-500/20 ring-2 ring-red-500/40',
        headerBg: 'bg-white/95 border-b-2 border-red-500 shadow-sm',
        badgeBg: 'bg-red-600 text-white border-2 border-red-700 font-black shadow-md',
        highlightText: 'text-red-600 font-black',
        buttonRot: 'bg-gradient-to-r from-emerald-600 to-green-600 hover:from-emerald-500 hover:to-green-500 text-white font-black shadow-lg border border-emerald-400',
        buttonDot: 'bg-gradient-to-r from-red-600 to-rose-600 hover:from-red-500 hover:to-rose-500 text-white font-black shadow-lg border border-red-400',
        activeTabBg: 'bg-gradient-to-r from-red-600 to-rose-600 text-white font-black shadow-md border border-red-500',
        inputBg: 'bg-white border-2 border-slate-300 text-black font-bold focus:border-red-500 focus:ring-2 focus:ring-red-200',
      };

    case 'black':
    default:
      return {
        bgApp: 'bg-black text-slate-100',
        cardBg: 'bg-zinc-950/95 backdrop-blur-xl shadow-[0_0_30px_rgba(251,191,36,0.25)]',
        cardBorder: 'border-amber-400/80 hover:border-cyan-300 shadow-[0_0_15px_rgba(251,191,36,0.4)]',
        textPrimary: 'text-zinc-100 drop-shadow-[0_0_8px_rgba(255,255,255,0.6)]',
        textSecondary: 'text-zinc-200',
        accentGlow: 'shadow-[0_0_35px_rgba(251,191,36,0.6)] ring-1 ring-amber-400/60',
        headerBg: 'bg-zinc-950/95 border-b-2 border-amber-400/80 shadow-[0_0_20px_rgba(251,191,36,0.4)]',
        badgeBg: 'bg-gradient-to-r from-amber-500/30 via-cyan-500/30 to-rose-500/30 text-amber-300 border-2 border-amber-300 shadow-[0_0_15px_rgba(251,191,36,0.5)] font-black',
        highlightText: 'text-amber-300 drop-shadow-[0_0_10px_rgba(252,211,77,0.9)] font-black',
        buttonRot: 'bg-gradient-to-r from-emerald-400 via-green-300 to-teal-300 hover:from-emerald-300 hover:to-teal-200 text-black font-black shadow-[0_0_25px_rgba(52,211,153,0.85)] border border-emerald-300',
        buttonDot: 'bg-gradient-to-r from-red-500 via-rose-500 to-amber-500 hover:from-red-400 hover:to-amber-400 text-white font-black shadow-[0_0_25px_rgba(239,68,68,0.85)] border border-rose-300',
        activeTabBg: 'bg-gradient-to-r from-amber-400 via-yellow-300 to-amber-300 text-black font-black shadow-[0_0_22px_rgba(251,191,36,0.9)] border border-amber-200',
        inputBg: 'bg-zinc-900 border-2 border-amber-400 text-white focus:border-cyan-300 shadow-[0_0_12px_rgba(251,191,36,0.4)]',
      };
  }
}
