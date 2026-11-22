import React from 'react';
import { USER_GUIDE_STEPS } from '../data/markets';
import { ThemeColor } from '../types';
import { getThemeStyles } from '../utils/theme';
import { BookOpen, CheckCircle2, Terminal } from 'lucide-react';

interface UserGuideProps {
  theme: ThemeColor;
}

export const UserGuide: React.FC<UserGuideProps> = ({ theme }) => {
  const styles = getThemeStyles(theme);

  return (
    <div className={`p-6 md:p-8 rounded-3xl ${styles.cardBg} ${styles.cardBorder} border-2 space-y-6 shadow-xl`}>
      
      {/* Header */}
      <div className={`flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 ${
        theme === 'white' || theme === 'deriv' ? 'border-b-2 border-slate-300' : 'border-b border-zinc-800'
      } pb-4`}>
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-2xl bg-amber-500/20 text-amber-500 border border-amber-400 flex items-center justify-center font-bold">
            <BookOpen className="w-5 h-5" />
          </div>
          <div>
            <h3 className={`text-xl font-black uppercase ${styles.textPrimary} tracking-tight flex items-center gap-2`}>
              DOLLARPRINT USER & DERIV BOT GUIDE
            </h3>
            <p className={`text-xs ${styles.textSecondary} font-medium`}>Step-by-step setup guide for Matches Analysis and automated Deriv WebSocket Bot integration</p>
          </div>
        </div>

        <span className="px-3 py-1 bg-amber-500/20 text-amber-600 text-xs font-mono font-black rounded-xl border border-amber-400">
          OFFICIAL PROTOCOL
        </span>
      </div>

      {/* Steps List */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {USER_GUIDE_STEPS.map((step) => (
          <div
            key={step.step}
            className={`p-5 rounded-2xl ${
              theme === 'white' || theme === 'deriv' ? 'bg-slate-50 border-slate-300' : 'bg-zinc-950 border-zinc-800'
            } border space-y-2 hover:border-amber-400 transition-all shadow-md`}
          >
            <div className="flex items-center justify-between">
              <span className="w-8 h-8 rounded-xl bg-emerald-500/20 text-emerald-600 border border-emerald-400 font-mono font-black text-xs flex items-center justify-center">
                {step.step}
              </span>
              <CheckCircle2 className="w-5 h-5 text-emerald-500" />
            </div>

            <h4 className={`text-sm font-black font-mono ${styles.textPrimary} pt-1`}>{step.title}</h4>
            <p className={`text-xs ${styles.textSecondary} leading-relaxed font-medium`}>{step.description}</p>
          </div>
        ))}
      </div>

      {/* Bot Connection Terminal Box */}
      <div className={`p-5 rounded-2xl ${
        theme === 'white' || theme === 'deriv' ? 'bg-slate-100 border-slate-300' : 'bg-black border-zinc-800'
      } border font-mono text-xs space-y-3 shadow-inner`}>
        <div className={`flex items-center justify-between ${
          theme === 'white' || theme === 'deriv' ? 'text-black font-black border-slate-300' : 'text-zinc-300 border-zinc-800'
        } border-b pb-2`}>
          <span className="flex items-center gap-2 text-emerald-600 font-bold">
            <Terminal className="w-4 h-4" />
            DERIV BOT WEBSOCKET PIPE LOG
          </span>
          <span className={`text-xs ${
            theme === 'white' || theme === 'deriv' ? 'text-black font-extrabold' : 'text-zinc-400'
          } font-bold`}>PORT: 3000 / DERIV WS</span>
        </div>

        <div className={`${
          theme === 'white' || theme === 'deriv' ? 'text-black font-bold' : 'text-zinc-200'
        } space-y-1.5 text-xs`}>
          <div><span className="text-emerald-600 font-bold">[INFO]</span> Initializing Dollarprint Analyzer v4.2...</div>
          <div><span className="text-emerald-600 font-bold">[INFO]</span> Authenticating User Session | Code: <strong className={styles.textPrimary}>000000</strong></div>
          <div><span className="text-emerald-600 font-bold">[INFO]</span> WebSocket Handshake: wss://www.deriv.com</div>
          <div><span className="text-cyan-600 font-bold">[SCAN]</span> Scanning 11 Volatility Indices (10 1s, 10 Index, 25 1s, 25 Index, 30 1s, 50 1s, 50 Index, 70 1s, 70 Index, 100 1s, 100 Index)</div>
          <div><span className="text-emerald-600 font-bold">[SIGNAL]</span> Match Signal Output: <strong className="text-emerald-700">DP_MATCH_PREDICTION_ACTIVE</strong></div>
        </div>
      </div>

    </div>
  );
};
