import React, { useEffect, useRef, useState } from 'react';
import { clientRequest } from '../lib/clientSession';

export function WorkspaceSessionBar({ onExpired, onSignOut }: {
  onExpired: () => void; onSignOut: () => Promise<void>;
}) {
  const callbacks = useRef({ onExpired });
  callbacks.current = { onExpired };
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  useEffect(() => {
    let live = true;
    let checking = false;
    const check = async () => {
      if (checking) return;
      checking = true;
      try {
        const result = await clientRequest('check');
        if (!result.session && live) callbacks.current.onExpired();
      } catch {
        if (live) callbacks.current.onExpired();
      } finally { checking = false; }
    };
    void check();
    const timer = window.setInterval(check, 15000);
    window.addEventListener('focus', check);
    const onVisible = () => { if (document.visibilityState === 'visible') void check(); };
    document.addEventListener('visibilitychange', onVisible);
    return () => { live = false; window.clearInterval(timer); window.removeEventListener('focus', check); document.removeEventListener('visibilitychange', onVisible); };
  }, []);
  async function signOut() {
    setBusy(true); setError('');
    try { await onSignOut(); } catch { setError('Sign-out failed. Please try again.'); }
    finally { setBusy(false); }
  }
  return <div className="max-w-7xl mx-auto px-4 lg:px-8 pt-3 flex flex-wrap items-center justify-end gap-3">
    <span role="status" className="mr-auto text-xs text-amber-300">Sample market data · Scores do not predict wins</span>
    <a href="/?provider-dashboard=1" className="rounded-xl border border-zinc-600 px-4 py-2 text-sm text-zinc-200">Provider dashboard</a>
    <a href="/?master-admin=1" className="rounded-xl border border-zinc-600 px-4 py-2 text-sm text-zinc-200">Master Admin</a>
    {error && <span role="alert" className="text-sm text-red-300">{error}</span>}
    <button type="button" disabled={busy} onClick={signOut} className="rounded-xl border border-zinc-600 px-4 py-2 text-sm text-zinc-200">
      {busy ? 'Signing out…' : 'Sign out of client account'}
    </button>
  </div>;
}
