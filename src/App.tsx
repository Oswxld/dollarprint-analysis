import React, { useState, useEffect } from 'react';
import { ActivePage, ScanResult, ThemeColor, UserConnection, VolatilityMarket } from './types';
import { INITIAL_VOLATILITY_MARKETS } from './data/markets';
import { getThemeStyles } from './utils/theme';
import { Header } from './components/Header';
import { FrontLoginPage } from './components/FrontLoginPage';
import { WorkspaceSessionBar } from './components/WorkspaceSessionBar';
import { clientRequest } from './lib/clientSession';
import { LoginDashboard } from './components/LoginDashboard';
import { ScanHud } from './components/ScanHud';
import { DerivDCircles } from './components/DerivDCircles';
import { VolatilityGrid } from './components/VolatilityGrid';
import { DerivDigitStream } from './components/DerivDigitStream';
import { UserGuide } from './components/UserGuide';
import { OtherMarketsPage } from './components/OtherMarketsPage';
import { EntrySection } from './components/EntrySection';
import { BotSyncModal } from './components/BotSyncModal';
import { RotConnectedBanner } from './components/RotConnectedBanner';
import { generateUniqueRotSession } from './utils/rot';
import { Layers, ArrowLeft, ArrowRight, ShieldCheck, Zap, Target } from 'lucide-react';

export default function App() {
  // Theme state defaulting to 'black' (dark luxury cyber theme)
  const [theme, setTheme] = useState<ThemeColor>('black');
  
  // Sequential Step-by-Step Flow: Step 1 (front_login) -> Step 2 (token_setup) -> Step 3 (matches) -> Step 4 (bulk_section)
  const [clientAuthenticated, setClientAuthenticated] = useState(false);
  const [activePage, setActivePage] = useState<ActivePage>('front_login');
  const [unlockedPages, setUnlockedPages] = useState<ActivePage[]>(['front_login']);

  const unlockPage = (page: ActivePage) => {
    setUnlockedPages((prev) => (prev.includes(page) ? prev : [...prev, page]));
  };

  // Connection & Login state with unique ROT Deriv WebSocket Session
  const [connection, setConnection] = useState<UserConnection>(() => {
    const initialRot = generateUniqueRotSession('CR884192');
    return {
      loginId: '',
      apiToken: '',
      sixCode: '',
      isConnected: false,
      botSynced: false,
      accountBalance: 0,
      ...initialRot,
    };
  });

  // Volatility Markets State
  const [markets, setMarkets] = useState<VolatilityMarket[]>(INITIAL_VOLATILITY_MARKETS);
  const [selectedMarket, setSelectedMarket] = useState<VolatilityMarket>(INITIAL_VOLATILITY_MARKETS[9] || INITIAL_VOLATILITY_MARKETS[0]);

  // Market Selection Transition State (4-second "Connecting to synchronized bot" state)
  const [connectingState, setConnectingState] = useState<{
    isConnecting: boolean;
    targetMarket: VolatilityMarket | null;
    secondsLeft: number;
  }>({
    isConnecting: false,
    targetMarket: null,
    secondsLeft: 4,
  });

  // Scan Result State
  const [scanResult, setScanResult] = useState<ScanResult | null>(null);

  const styles = getThemeStyles(theme);

  // Trigger 4-second "Connecting to synchronized bot" transition before switching volatility
  const handleSelectMarketWithBotSync = (targetMarket: VolatilityMarket) => {
    if (targetMarket.id === selectedMarket.id && !connectingState.isConnecting) {
      return;
    }
    setConnectingState({
      isConnecting: true,
      targetMarket,
      secondsLeft: 4,
    });
  };

  // Timer countdown handler for 4-second bot sync overlay
  useEffect(() => {
    let timer: NodeJS.Timeout;
    if (connectingState.isConnecting && connectingState.secondsLeft > 0) {
      timer = setInterval(() => {
        setConnectingState((prev) => {
          if (prev.secondsLeft <= 1) {
            return { ...prev, secondsLeft: 0 };
          }
          return { ...prev, secondsLeft: prev.secondsLeft - 1 };
        });
      }, 1000);
    } else if (connectingState.isConnecting && connectingState.secondsLeft === 0) {
      if (connectingState.targetMarket) {
        const target = connectingState.targetMarket;
        setSelectedMarket(target);


      }
      setConnectingState({ isConnecting: false, targetMarket: null, secondsLeft: 0 });
    }
    return () => clearInterval(timer);
  }, [connectingState.isConnecting, connectingState.secondsLeft]);

  // Keep selectedMarket synchronized when scanResult changes to a new predicted volatility
  useEffect(() => {
    if (scanResult?.bestPickVolatility) {
      const matched = markets.find((m) => m.name === scanResult.bestPickVolatility);
      if (matched && matched.id !== selectedMarket.id) {
        setSelectedMarket(matched);
      }
    }
  }, [scanResult?.bestPickVolatility, markets]);

  // Step 1: Front Page LOGIN button -> Generates new session, unlocks and takes to Step 2: Token Setup
  const handleFrontLogin = () => {
    setClientAuthenticated(true);
    const freshRot = generateUniqueRotSession(connection.loginId, connection.apiToken);
    setConnection((prev) => ({
      ...prev,
      ...freshRot,
    }));
    unlockPage('token_setup');
    unlockPage('matches');
    setActivePage('matches');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  // Step 2: Green ROT button click -> Generates a DIFFERENT unique ROT per login and takes to Step 3: Matches Analysis
  const handlePressRot = () => {
    const rotSession = generateUniqueRotSession(connection.loginId, connection.apiToken);
    setConnection((prev) => ({
      ...prev,
      isConnected: true,
      botSynced: true,
      ...rotSession,
    }));
    unlockPage('matches');
    setActivePage('matches');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  // Dedicated ROT Refresh Handler (Allows rotating or generating a brand new ROT on the fly)
  const handleRefreshRotSession = () => {
    const rotSession = generateUniqueRotSession(connection.loginId, connection.apiToken);
    setConnection((prev) => ({
      ...prev,
      ...rotSession,
    }));
  };

  // Red DOT button click -> Takes to Step 1: Front Page
  const returnToPortal = () => {
    setClientAuthenticated(false);
    setScanResult(null);
    setMarkets(INITIAL_VOLATILITY_MARKETS);
    setSelectedMarket(INITIAL_VOLATILITY_MARKETS[9] || INITIAL_VOLATILITY_MARKETS[0]);
    setConnectingState({ isConnecting: false, targetMarket: null, secondsLeft: 4 });
    setConnection(prev => ({ ...prev, loginId: '', apiToken: '', sixCode: '', isConnected: false, botSynced: false, accountBalance: 0 }));
    setUnlockedPages(['front_login']);
    setActivePage('front_login');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const signOutWorkspace = async () => {
    await clientRequest('logout');
    returnToPortal();
  };
  const handlePressDot = () => {
    void signOutWorkspace().catch(() => { window.alert('Sign-out failed. Please try again.'); });
  };
  useEffect(() => {
    const expired = () => returnToPortal();
    window.addEventListener('dp-session-expired', expired);
    return () => window.removeEventListener('dp-session-expired', expired);
  }, []);

  // Step 3 -> Step 4: Takes to dedicated Bulk Section
  const handleGoToBulkSection = () => {
    unlockPage('bulk_section');
    setActivePage('bulk_section');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  // Other Markets flow
  const handleGoToOtherMarkets = () => {
    unlockPage('other_markets');
    setActivePage('other_markets');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleApplyAiPrediction = (pred: {
    bestPickVolatility: string;
    predictionNumber: number;
    confidenceLevel: number;
    reasoning: string;
  }) => {
    setScanResult({
      bestPickVolatility: pred.bestPickVolatility,
      predictionNumber: pred.predictionNumber,
      confidenceLevel: pred.confidenceLevel,
      tradeType: 'MATCHES',
      stakeMultiplier: '1.2x',
      analysisReasoning: pred.reasoning,
      botSignalCode: `DP_AI_MATCH_${pred.predictionNumber}_CONF_${Math.floor(pred.confidenceLevel)}`,
      timeRemaining: 20,
    });
  };

  if (!clientAuthenticated) return <FrontLoginPage theme={theme} connection={connection} setConnection={setConnection} onLogin={handleFrontLogin} />;

  return (
    <div className={`min-h-screen ${styles.bgApp} transition-colors duration-300 font-sans selection:bg-emerald-500 selection:text-slate-900 ${activePage === 'front_login' ? '' : 'pb-16'}`}>
      
      {/* Top Application Header with Step-by-Step Procedure Bar */}
      {activePage !== 'front_login' && <Header
        theme={theme}
        setTheme={setTheme}
        activePage={activePage}
        setActivePage={(page) => { if (page === 'front_login') handlePressDot(); else setActivePage(page); }}
        isConnected={connection.isConnected}
        loginId={connection.loginId}
        unlockedPages={unlockedPages}
      />}

      {activePage !== 'front_login' && <WorkspaceSessionBar onExpired={returnToPortal} onSignOut={signOutWorkspace} />}

      {/* Main Content Area */}
      <main className={activePage === 'front_login' ? 'w-full' : 'max-w-7xl mx-auto px-4 lg:px-8 pt-6 space-y-8'}>
        
        {/* STEP 1: FRONT LOGIN PAGE */}
        {activePage === 'front_login' && (
          <FrontLoginPage
            theme={theme}
            connection={connection}
            setConnection={setConnection}
            onLogin={handleFrontLogin}
          />
        )}

        {/* STEP 2: LOGINS & API TOKEN SETUP DASHBOARD */}
        {activePage === 'token_setup' && (
          <LoginDashboard
            theme={theme}
            connection={connection}
            setConnection={setConnection}
            onPressRot={handlePressRot}
            onPressDot={handlePressDot}
          />
        )}

        {/* STEP 3: MATCHES ANALYSIS DASHBOARD */}
        {activePage === 'matches' && (
          <div className="space-y-8 animate-fadeIn">
            
            {/* Step 3 Header Status Strip */}
            <div className={`p-4 rounded-2xl ${
              theme === 'white' || theme === 'deriv'
                ? 'bg-slate-100 border border-slate-300'
                : 'bg-zinc-900/90 border border-zinc-800'
            } flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 shadow-md`}>
              <div className="flex items-center gap-2">
                <span className="px-3 py-1 rounded-full bg-emerald-500/20 text-emerald-300 border border-emerald-400/50 font-mono text-xs font-black uppercase flex items-center gap-1.5">
                  <span className="w-2 h-2 rounded-full bg-emerald-400 animate-ping" />
                  <span>STEP 3 OF 4: MATCHES ANALYSIS</span>
                </span>
                <span className="text-xs text-zinc-400 font-mono hidden md:inline">
                  Single market prediction, digit stream & volatility scanner
                </span>
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setActivePage('token_setup');
                    window.scrollTo({ top: 0, behavior: 'smooth' });
                  }}
                  className="px-3 py-1.5 rounded-xl bg-zinc-800 hover:bg-zinc-700 text-zinc-300 text-xs font-mono font-bold flex items-center gap-1.5 border border-zinc-700 cursor-pointer"
                >
                  <ArrowLeft className="w-3.5 h-3.5" />
                  <span>Back to Token Setup</span>
                </button>

                <button
                  id="btn-matches-top-bulk-cta"
                  type="button"
                  onClick={handleGoToBulkSection}
                  className="px-3.5 py-1.5 rounded-xl bg-gradient-to-r from-cyan-600 to-emerald-600 hover:from-cyan-500 hover:to-emerald-500 text-white text-xs font-mono font-black uppercase flex items-center gap-1.5 shadow-[0_0_15px_rgba(6,182,212,0.5)] cursor-pointer"
                >
                  <Target className="w-3.5 h-3.5 text-yellow-300 animate-pulse" />
                  <span>Next: Entry Section ➔</span>
                </button>
              </div>
            </div>

            {/* ROT DERIV WEBSOCKET CONNECTED DEDICATED PLACE (Different ROT per Login) */}
            <RotConnectedBanner
              theme={theme}
              connection={connection}
              onRefreshRotSession={handleRefreshRotSession}
              onGoToTokenSetup={() => {
                setActivePage('token_setup');
                window.scrollTo({ top: 0, behavior: 'smooth' });
              }}
            />

            {/* 1. SCAN FOR PREDICTION HUD */}
            <ScanHud
              theme={theme}
              markets={markets}
              scanResult={scanResult}
              setScanResult={setScanResult}
              connection={connection}
              onSelectMarket={handleSelectMarketWithBotSync}
              selectedMarketId={selectedMarket.id}
              onTriggerDCircles={() => {
                const el = document.getElementById('dcircles-section');
                if (el) el.scrollIntoView({ behavior: 'smooth' });
              }}
              onGoToOtherMarkets={handleGoToOtherMarkets}
              onGoToBulkSection={handleGoToBulkSection}
            />

            {/* 2. DERIV DCIRCLES (DIGIT STATS & PATTERN ENGINE) */}
            <div id="dcircles-section">
              <DerivDCircles
                theme={theme}
                selectedMarket={selectedMarket}
                scanResult={scanResult}
                onApplyPrediction={handleApplyAiPrediction}
              />
            </div>

            {/* 3. VOLATILITY MARKETS GRID (10 INDICES WITH 5s SCANNER) */}
            <VolatilityGrid
              theme={theme}
              markets={markets}
              selectedMarketId={selectedMarket.id}
              onSelectMarket={(m) => handleSelectMarketWithBotSync(m)}
              onMarketsUpdate={(newM) => setMarkets(newM)}
            />

            {/* 4. DERIV NUMBERS & RUNNING PATTERNS */}
            <DerivDigitStream
              theme={theme}
              market={selectedMarket}
            />

            {/* 5. USER GUIDE & BOT INTEGRATION INSTRUCTIONS */}
            <UserGuide theme={theme} />

            {/* 6. STEP 4 ACTION: DEDICATED CALL TO ACTION TO PROCEED TO ENTRY SECTION */}
            <div
              id="step-4-entry-cta"
              className={`p-6 sm:p-8 rounded-3xl border-2 ${
                theme === 'white' || theme === 'deriv'
                  ? 'bg-gradient-to-r from-cyan-50 via-white to-emerald-50 border-cyan-400 shadow-xl'
                  : 'bg-gradient-to-r from-cyan-950/80 via-zinc-950 to-emerald-950/80 border-cyan-500/80 shadow-[0_0_35px_rgba(6,182,212,0.3)]'
              } flex flex-col md:flex-row items-center justify-between gap-6`}
            >
              <div className="space-y-2 text-center md:text-left">
                <div className="flex flex-wrap items-center justify-center md:justify-start gap-2">
                  <span className="px-3 py-1 rounded-full bg-cyan-500/20 text-[#00f0ff] border border-cyan-400/50 text-xs font-mono font-black uppercase tracking-wider flex items-center gap-1.5 shadow-sm">
                    <span className="w-2 h-2 rounded-full bg-[#00f0ff] animate-ping" />
                    <span>NEXT STEP: STEP 4 OF 4</span>
                  </span>
                  <span className="px-3 py-1 rounded-full bg-emerald-500/20 text-[#00ff66] border border-[#00ff66]/50 text-xs font-mono font-black uppercase">
                    ENTRY & PREDICTION NUMBERS
                  </span>
                </div>
                <h3 className={`text-2xl sm:text-3xl font-black uppercase font-mono tracking-tight ${
                  theme === 'white' || theme === 'deriv' ? 'text-slate-950' : 'text-white'
                }`}>
                  CLICK HERE FOR ENTRY SECTION
                </h3>
                <p className={`text-xs sm:text-sm ${
                  theme === 'white' || theme === 'deriv' ? 'text-slate-800 font-bold' : 'text-zinc-300 font-medium'
                } font-mono max-w-2xl leading-relaxed`}>
                  You have analyzed the single volatility match. Click below to proceed to the Entry Section to generate optimal Entry Numbers (Trigger Digits) and Prediction Numbers (Target Match Digits) from Deriv WebSockets and D-Circles.
                </p>
              </div>

              <div className="flex flex-col sm:flex-row items-center gap-3 shrink-0 w-full md:w-auto">
                <button
                  id="btn-matches-proceed-to-entry"
                  type="button"
                  onClick={handleGoToBulkSection}
                  className="w-full sm:w-auto px-8 py-4 rounded-2xl bg-gradient-to-r from-cyan-500 via-teal-500 to-emerald-400 hover:from-cyan-400 hover:to-emerald-300 text-slate-950 font-mono font-black text-sm sm:text-base uppercase tracking-wider flex items-center justify-center gap-2.5 shadow-[0_0_25px_rgba(6,182,212,0.7)] transition-all transform active:scale-95 cursor-pointer border-2 border-white"
                >
                  <Target className="w-5 h-5 text-slate-950 animate-pulse" />
                  <span>PROCEED TO ENTRY SECTION ➔</span>
                </button>
              </div>
            </div>

          </div>
        )}

        {/* STEP 4: ENTRY SECTION (ENTRY & PREDICTION NUMBERS) */}
        {activePage === 'bulk_section' && (
          <div className="animate-fadeIn space-y-6">
            {/* Step 4 Header Navigation Ribbon */}
            <div className={`p-4 rounded-2xl ${
              theme === 'white' || theme === 'deriv'
                ? 'bg-slate-100 border border-slate-300'
                : 'bg-zinc-900/90 border border-zinc-800'
            } flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 shadow-md`}>
              <div className="flex items-center gap-2">
                <span className="px-3 py-1 rounded-full bg-cyan-500/20 text-[#00f0ff] border border-cyan-400/50 font-mono text-xs font-black uppercase flex items-center gap-1.5 shadow-sm">
                  <span className="w-2 h-2 rounded-full bg-[#00f0ff] animate-ping" />
                  <span>STEP 4 OF 4: ENTRY SECTION</span>
                </span>
                <span className="text-xs text-zinc-400 font-mono hidden md:inline">
                  Deriv WebSocket & D-Circles Entry Numbers & Prediction Numbers Analyzer
                </span>
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setActivePage('matches');
                    window.scrollTo({ top: 0, behavior: 'smooth' });
                  }}
                  className="px-3.5 py-1.5 rounded-xl bg-zinc-800 hover:bg-zinc-700 text-cyan-300 text-xs font-mono font-bold flex items-center gap-1.5 border border-zinc-700 cursor-pointer transition-all"
                >
                  <ArrowLeft className="w-3.5 h-3.5" />
                  <span>Back to Matches Analysis</span>
                </button>

                <button
                  type="button"
                  onClick={handleGoToOtherMarkets}
                  className="px-3.5 py-1.5 rounded-xl bg-rose-950/60 hover:bg-rose-900/60 text-rose-300 text-xs font-mono font-bold flex items-center gap-1.5 border border-rose-500/40 cursor-pointer transition-all"
                >
                  <span>Other Markets ➔</span>
                </button>
              </div>
            </div>

            <EntrySection
              theme={theme}
              markets={markets}
              selectedMarket={selectedMarket}
              onSelectMarket={handleSelectMarketWithBotSync}
              connection={connection}
              setConnection={setConnection}
              isFullPage={true}
              onBackToMatches={() => {
                setActivePage('matches');
                window.scrollTo({ top: 0, behavior: 'smooth' });
              }}
              onGoToOtherMarkets={handleGoToOtherMarkets}
            />
          </div>
        )}

        {/* STEP 5: OTHER MARKETS & ADVANCED ALGORITHMIC SUITE */}
        {activePage === 'other_markets' && (
          <div className="animate-fadeIn space-y-6">
            {/* Other Markets Header Ribbon */}
            <div className={`p-4 rounded-2xl ${
              theme === 'white' || theme === 'deriv'
                ? 'bg-slate-100 border border-slate-300'
                : 'bg-zinc-900/90 border border-zinc-800'
            } flex items-center justify-between gap-3 shadow-md`}>
              <div className="flex items-center gap-2">
                <span className="px-3 py-1 rounded-full bg-rose-500/20 text-rose-300 border border-rose-400/50 font-mono text-xs font-black uppercase">
                  STEP 5: OTHER MARKETS
                </span>
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setActivePage('matches');
                    window.scrollTo({ top: 0, behavior: 'smooth' });
                  }}
                  className="px-3.5 py-1.5 rounded-xl bg-zinc-800 hover:bg-zinc-700 text-cyan-300 text-xs font-mono font-bold flex items-center gap-1.5 border border-zinc-700 cursor-pointer"
                >
                  <ArrowLeft className="w-3.5 h-3.5" />
                  <span>Matches Analysis</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setActivePage('bulk_section');
                    window.scrollTo({ top: 0, behavior: 'smooth' });
                  }}
                  className="px-3.5 py-1.5 rounded-xl bg-cyan-950/60 hover:bg-cyan-900/60 text-cyan-300 text-xs font-mono font-bold flex items-center gap-1.5 border border-cyan-500/40 cursor-pointer"
                >
                  <Target className="w-3.5 h-3.5" />
                  <span>Entry Section</span>
                </button>
              </div>
            </div>

            <OtherMarketsPage
              theme={theme}
              markets={markets}
              onBackToMatches={() => {
                setActivePage('matches');
                window.scrollTo({ top: 0, behavior: 'smooth' });
              }}
            />
          </div>
        )}

      </main>

      {/* Footer Branding */}
      <footer className="max-w-7xl mx-auto px-4 lg:px-8 mt-12 pt-6 border-t border-zinc-800/80 text-center text-xs text-zinc-300 font-mono flex flex-col sm:flex-row items-center justify-between gap-2 font-medium">
        <div>
          DollarPrint Analysis &copy; {new Date().getFullYear()} • Price 100USD • Deriv WebSocket Synchronized Engine
        </div>
        <div className="flex items-center gap-3">
          <span className="text-emerald-400 font-black">User: {connection.loginId || 'Connected'}</span>
          <span>•</span>
          <span className="text-amber-300 font-black">Six Code: {connection.sixCode || '000000'}</span>
        </div>
      </footer>

      {/* Bot Sync Connecting Modal Transition Overlay (4-Second Countdown) */}
      <BotSyncModal
        isConnecting={connectingState.isConnecting}
        targetMarket={connectingState.targetMarket}
        secondsLeft={connectingState.secondsLeft}
      />

    </div>
  );
}
