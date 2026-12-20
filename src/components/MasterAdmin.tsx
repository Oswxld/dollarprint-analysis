import React, { useEffect, useState } from 'react';
import { Activity, ArrowLeft, CheckCircle2, CreditCard, KeyRound, LogOut, Settings2, ShieldCheck, Users, Wallet } from 'lucide-react';
import './provider-dashboard.css';
import './master-admin.css';

type Provider = { id: string; name: string; slug: string; active: boolean; commission_bps: number };
type Payment = { id: string; provider_id: string; amount: number | string; currency: string; status: string; created_at: string };
type Commission = { id: string; payment_id: string; rate: number | string; amount: number | string; currency: string; status: string; created_at: string; analysis_tool_payments: { provider_id: string } };
type Receipt = { id: string; provider_id: string; currency: string; amount: number | string; reference: string; received_at: string };
type Subscription = { id: string; provider_id: string; client_username: string | null; status: string; starts_at: string | null; expires_at: string | null };
type Snapshot = { providers: Provider[]; payments: Payment[]; commissions: Commission[]; receipts: Receipt[]; subscriptions: Subscription[] };
class RequestError extends Error { status: number; constructor(message: string, status: number) { super(message); this.status = status; } }
async function request<T = { ok: boolean }>(action: string, fields: Record<string, unknown> = {}): Promise<T> {
  const r = await fetch('/api/master-admin', { method: 'POST', credentials: 'same-origin', headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ action, ...fields }) });
  const data = await r.json();
  if (!r.ok) throw new RequestError(data.error || 'Request failed.', r.status);
  return data as T;
}
const date = (v: string | null) => v ? new Date(v).toLocaleDateString(undefined, { timeZone: 'UTC' }) : '—';
const money = (v: number | string, c: string) => c + ' ' + Number(v).toLocaleString(undefined, { maximumFractionDigits: 8 });
function totals(rows: { currency: string; amount: number | string }[]) {
  const sums: Record<string, number> = {};
  for (const row of rows) sums[row.currency] = (sums[row.currency] || 0) + Number(row.amount);
  return Object.entries(sums).map(([c, n]) => money(n, c)).join(' · ') || '—';
}
export function MasterAdmin() {
  const [state, setState] = useState<'checking' | 'login' | 'dashboard'>('checking');
  const [data, setData] = useState<Snapshot | null>(null);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [busy, setBusy] = useState(false);
  const [selected, setSelected] = useState('');
  const [tab, setTab] = useState<'providers' | 'commissions' | 'receipts'>('providers');
  const [modal, setModal] = useState<{ kind: 'add' } | { kind: 'rate'; provider: Provider } | { kind: 'receive'; provider: Provider; currency: string; entries: Commission[] } | null>(null);
  const [rate, setRate] = useState('');
  useEffect(() => {
    let live = true;
    request('session').then(() => request<Snapshot>('snapshot')).then(d => { if (live) { setData(d); setState('dashboard'); } })
      .catch(e => { if (live) { setState('login'); if (!(e instanceof RequestError && e.status === 401)) setError(e.message); } });
    return () => { live = false; };
  }, []);
  async function refresh() { setData(await request<Snapshot>('snapshot')); }
  async function login(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault(); const f = new FormData(e.currentTarget);
    setBusy(true); setError('');
    try { await request('login', { email: String(f.get('email')), password: String(f.get('password')) }); await refresh(); setState('dashboard'); }
    catch (e) { setError(e instanceof Error ? e.message : 'Sign-in failed.'); } finally { setBusy(false); }
  }
  async function logout() {
    setBusy(true); setError('');
    try { await request('logout'); setData(null); setState('login'); setModal(null); setNotice(''); }
    catch { setError('Sign-out failed. Please try again.'); } finally { setBusy(false); }
  }
  async function save(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault(); if (!modal) return;
    const f = new FormData(e.currentTarget);
    setBusy(true); setError(''); setNotice('');
    try {
      if (modal.kind === 'add') {
        const percent = Number(rate);
        if (!rate.trim() || !Number.isFinite(percent) || percent < 0 || percent > 100 || Math.abs(percent * 100 - Math.round(percent * 100)) > 0.000001) throw new Error('Enter a rate from 0 to 100 with up to two decimals.');
        await request('add_provider', { name: String(f.get('name')), slug: String(f.get('slug')), email: String(f.get('email')), bps: Math.round(percent * 100) });
      } else if (modal.kind === 'rate') {
        const percent = Number(rate);
        if (!rate.trim() || !Number.isFinite(percent) || percent < 0 || percent > 100 || Math.abs(percent * 100 - Math.round(percent * 100)) > 0.000001) throw new Error('Enter a rate from 0 to 100 with up to two decimals.');
        await request('rate', { providerId: modal.provider.id, bps: Math.round(percent * 100) });
      } else {
        await request('receive', { providerId: modal.provider.id, currency: modal.currency, entries: modal.entries.map(c => c.id),
          reference: String(f.get('reference') || ''), confirmed: f.get('confirmed') === 'on' });
      }
      setModal(null); setNotice('Saved successfully.');
      try { await refresh(); } catch { setError('Saved, but refresh failed. Reload to see the latest records.'); }
    } catch (e) {
      if (e instanceof RequestError && e.status === 401) { setState('login'); setData(null); setModal(null); }
      setError(e instanceof Error ? e.message : 'Could not save.');
    } finally { setBusy(false); }
  }
  function openRate(p: Provider) { setRate(String(p.commission_bps / 100)); setError(''); setNotice(''); setModal({ kind: 'rate', provider: p }); }
  const providers = data?.providers || [];
  const commissions = data?.commissions || [];
  const payments = data?.payments || [];
  const owed = commissions.filter(c => c.status === 'owed');
  const received = data?.receipts || [];
  const subs = data?.subscriptions || [];
  const name = (id: string) => providers.find(p => p.id === id)?.name || 'Provider';
  function groups() {
    const map = new Map<string, { providerId: string; currency: string; entries: Commission[] }>();
    for (const c of owed) {
      const providerId = c.analysis_tool_payments.provider_id; const key = providerId + ':' + c.currency;
      const g = map.get(key) || { providerId, currency: c.currency, entries: [] }; g.entries.push(c); map.set(key, g);
    }
    return [...map.values()];
  }
  return <div className="pd-shell ma-shell">
    <header className="pd-header"><div className="pd-brand"><span><Activity size={22} /></span> DollarPrint <b>Analysis</b></div>
      <span className="pd-provider"><ShieldCheck size={17} /> Master Admin</span>
      {state === 'dashboard' && <button className="pd-icon" disabled={busy} onClick={() => void logout()} aria-label="Sign out"><LogOut size={19} /></button>}</header>
    {state === 'checking' && <main className="pd-content" role="status">Checking admin access…</main>}
    {state === 'login' && <main className="pd-content ma-login"><section className="pd-card pd-form-card">
      <a className="pd-link" href="/"><ArrowLeft size={16} /> Back to portal</a>
      <h1>Master Admin</h1><p>Sign in with your authorized Dwellio account.</p>
      <form className="pd-form" onSubmit={login}>
        <label>Email<input name="email" type="email" autoComplete="username" required /></label>
        <label>Password<input name="password" type="password" autoComplete="current-password" required /></label>
        {error && <p className="pd-alert error" role="alert">{error}</p>}
        <button className="pd-btn" disabled={busy}><KeyRound size={17} /> {busy ? 'Signing in…' : 'Sign in'}</button>
      </form>
    </section></main>}
    {state === 'dashboard' && data && <div className="pd-layout">
      <nav className="pd-nav ma-nav" aria-label="Master Admin navigation">
        <button className={tab === 'providers' ? 'selected' : ''} onClick={() => setTab('providers')}><Users size={18} /> Providers</button>
        <button className={tab === 'commissions' ? 'selected' : ''} onClick={() => setTab('commissions')}><Wallet size={18} /> Commissions</button>
        <button className={tab === 'receipts' ? 'selected' : ''} onClick={() => setTab('receipts')}><CreditCard size={18} /> Receipts</button>
        <a className="pd-link" href="/"><ArrowLeft size={16} /> Portal</a>
      </nav>
      <main className="pd-content">
        <div className="pd-title"><div><h1>Master Admin</h1><p>Monitor providers, client access and commission income.</p></div></div>
        {error && <p className="pd-alert error" role="alert">{error}</p>}
        {notice && <p className="pd-alert" role="status"><CheckCircle2 size={17} /> {notice}</p>}
        <div className="pd-stats">
          <div className="pd-stat"><span><Users size={20} /></span><small>Providers</small><strong>{providers.length}</strong></div>
          <div className="pd-stat"><span><Users size={20} /></span><small>Client subscriptions</small><strong>{subs.length}</strong></div>
          <div className="pd-stat"><span><CreditCard size={20} /></span><small>Verified sales</small><strong>{totals(payments.filter(p => p.status === 'verified'))}</strong></div>
          <div className="pd-stat"><span><Wallet size={20} /></span><small>Commission owed</small><strong>{totals(owed)}</strong></div>
          <div className="pd-stat"><span><CheckCircle2 size={20} /></span><small>Commission received</small><strong>{totals(received)}</strong></div>
        </div>
        <div className="ma-tabs">{(['providers','commissions','receipts'] as const).map(t => <button key={t} className={tab === t ? 'selected' : ''} onClick={() => setTab(t)}>{t}</button>)}</div>
        {tab === 'providers' && <section className="pd-card"><div className="ma-row-head"><h2>Providers</h2>
          <button className="pd-btn" onClick={() => { setRate('0'); setError(''); setNotice(''); setModal({ kind: 'add' }); }}>Add provider</button></div>
          {providers.length === 0 && <p className="pd-empty">No providers yet.</p>}
          {providers.map(p => <article className="ma-row" key={p.id}>
            <div className="ma-row-head"><div><h3>{p.name}</h3><p>{p.slug} · {p.active ? 'Active' : 'Inactive'} · {subs.filter(s => s.provider_id === p.id).length} clients</p></div>
              <button className="pd-secondary" onClick={() => openRate(p)}><Settings2 size={16} /> Rate {p.commission_bps / 100}%</button></div>
            <button className="pd-link" onClick={() => setSelected(selected === p.id ? '' : p.id)}>{selected === p.id ? 'Hide clients' : 'View clients'}</button>
            {selected === p.id && <div className="ma-clients">{subs.filter(s => s.provider_id === p.id).map(s => <div key={s.id}><b>{s.client_username || 'Unnamed client'}</b><span>{s.status} · Expires {date(s.expires_at)}</span></div>)}
              {!subs.some(s => s.provider_id === p.id) && <p>No client subscriptions.</p>}</div>}
          </article>)}
        </section>}
        {tab === 'commissions' && <section className="pd-card"><h2>Outstanding commissions</h2>
          {groups().map(g => <article className="ma-row" key={g.providerId + g.currency}><div className="ma-row-head">
            <div><h3>{name(g.providerId)}</h3><p>{g.entries.length} sales · {totals(g.entries)}</p></div>
            <button className="pd-secondary" onClick={() => { const p = providers.find(p => p.id === g.providerId); if (p) { setError(''); setModal({ kind: 'receive', provider: p, currency: g.currency, entries: g.entries }); } }}>Record receipt</button>
          </div></article>)}
          {!owed.length && <p className="pd-empty">No outstanding commissions.</p>}
          <h2>Commission ledger</h2>
          {commissions.map(c => <div className="ma-row ma-row-head" key={c.id}><div><b>{name(c.analysis_tool_payments.provider_id)}</b><p>{date(c.created_at)} · {c.rate}%</p></div><span>{money(c.amount,c.currency)} · {c.status}</span></div>)}
        </section>}
        {tab === 'receipts' && <section className="pd-card"><h2>Commission receipts</h2>
          {received.map(r => <div className="ma-row ma-row-head" key={r.id}><div><b>{name(r.provider_id)}</b><p>{r.reference} · {date(r.received_at)}</p></div><span>{money(r.amount,r.currency)}</span></div>)}
          {!received.length && <p className="pd-empty">No commission receipts recorded.</p>}
        </section>}
      </main>
    </div>}
    {modal && <div className="pd-overlay"><section className="pd-dialog" role="dialog" aria-modal="true" aria-label="Confirm admin action">
      <button className="pd-close" onClick={() => { setModal(null); setError(''); }} aria-label="Close">×</button>
      <h2>{modal.kind === 'add' ? 'Add provider' : modal.kind === 'rate' ? 'Set commission rate' : 'Record commission received'}</h2>
      {modal.kind !== 'add' && <p>{modal.provider.name}</p>}
      <form className="pd-form" onSubmit={save}>
        {modal.kind === 'add' ? <><label>Provider name<input name="name" maxLength={100} required /></label>
          <label>Provider slug<input name="slug" placeholder="e.g. mash-traders" pattern="[a-z0-9]+(-[a-z0-9]+)*" maxLength={80} required /></label>
          <label>Confirmed Dwellio email<input name="email" type="email" required /></label>
          <label>Commission rate (%)<input type="number" min="0" max="100" step="0.01" value={rate} onChange={e => setRate(e.target.value)} required /></label></> : modal.kind === 'rate' ? <><label>Rate (%)<input type="number" min="0" max="100" step="0.01" value={rate} onChange={e => setRate(e.target.value)} required /></label>
          <p>Applies to future verified payments.</p></> : <>
          <p>{totals(modal.entries)} across {modal.entries.length} sales.</p>
          <label>Receipt reference<input name="reference" maxLength={120} required /></label>
          <label className="pd-check"><input name="confirmed" type="checkbox" required /> I have received this commission.</label>
        </>}
        {error && <p className="pd-alert error" role="alert">{error}</p>}
        <div className="pd-actions"><button type="button" className="pd-secondary" onClick={() => setModal(null)}>Cancel</button>
          <button className="pd-btn" disabled={busy}>Save</button></div>
      </form>
    </section></div>}
  </div>;
}
