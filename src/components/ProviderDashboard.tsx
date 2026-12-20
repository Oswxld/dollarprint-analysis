import React, { useEffect, useState } from 'react';
import { Activity, ArrowLeft, CalendarDays, CheckCircle2, Clock3, CreditCard, LayoutDashboard, LogOut, Plus, Search, ShieldAlert, Smartphone, Users, Wallet, X } from 'lucide-react';
import { dashboardRequest, type Dashboard, type Client, type Payment } from '../lib/providerDashboard';
import './provider-dashboard.css';

type View = 'dashboard' | 'add' | 'details' | 'payments';
type Operation = 'extend' | 'suspend' | 'reset' | 'resume';
type Modal = { type: 'manage'; client: Client; operation: Operation } | { type: 'payment' } | { type: 'verify'; payment: Payment };
const methods: Record<string, string> = { mpesa: 'M-PESA', airtel_money: 'Airtel Money', binance_usdt_trc20: 'Binance USDT (TRC20)' };
const today = () => new Date().toISOString().slice(0, 10);
function plusDays(date: string, days: number) {
  const d = new Date(date + 'T00:00:00Z');
  if (!Number.isFinite(d.getTime())) return '';
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}
function dateLabel(value: string | null) { return value ? new Date(value).toLocaleDateString(undefined, { year: 'numeric', month: 'short', day: 'numeric', timeZone: 'UTC' }) : '—'; }
function statusOf(client: Client) {
  if (client.status === 'suspended') return 'Suspended';
  if (client.status !== 'active') return client.status === 'pending' ? 'Pending' : 'Expired';
  if (client.starts_at && Date.parse(client.starts_at) > Date.now()) return 'Scheduled';
  if (client.expires_at && Date.parse(client.expires_at) <= Date.now()) return 'Expired';
  if (client.expires_at && Date.parse(client.expires_at) <= Date.now() + 7 * 86400000) return 'Expiring soon';
  return 'Active';
}
function Badge({ status }: { status: string }) {
  return <span className={'pd-badge pd-' + status.toLowerCase().replace(/ /g, '-')}>{status}</span>;
}
function PaymentFields() {
  const [method, setMethod] = useState('mpesa');
  return <>
    <label>Payment method<select name="method" value={method} onChange={e => setMethod(e.target.value)}>{Object.entries(methods).map(([v, l]) => <option key={v} value={v}>{l}</option>)}</select></label>
    <div className="pd-fields"><label>Amount<input name="amount" type="number" min="0.000001" step="any" required placeholder="e.g. 2500" /></label>
      <label>Currency<select key={method} name="currency" defaultValue={method === 'binance_usdt_trc20' ? 'USDT' : 'KES'}><option>KES</option><option>USDT</option><option>USD</option></select></label></div>
    <label>Payment reference<input name="reference" maxLength={120} required placeholder="Transaction reference" /></label>
  </>;
}
function paymentFields(form: FormData) {
  return { method: String(form.get('method')), amount: String(form.get('amount')), currency: String(form.get('currency')), reference: String(form.get('reference')).trim() };
}

export function ProviderDashboard({ onBack, onSignOut }: { onBack: () => void; onSignOut: () => Promise<void> }) {
  const [locked, setLocked] = useState(false);
  const [view, setView] = useState<View>('dashboard');
  const [data, setData] = useState<Dashboard | null>(null);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [busy, setBusy] = useState(false);
  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState('All');
  const [selected, setSelected] = useState('');
  const [modal, setModal] = useState<Modal | null>(null);
  const [days, setDays] = useState(30);
  const [start, setStart] = useState(today);
  const [expiry, setExpiry] = useState(() => plusDays(today(), 30));
  const [duration, setDuration] = useState(30);
  useEffect(() => {
    let live = true;
    dashboardRequest('snapshot').then(d => { if (live) setData(d); }).catch(e => { if (live) { if (e.message === 'Provider admin unlock required.') setLocked(true); else setError(e.message); } });
    return () => { live = false; };
  }, []);
  async function unlock(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const secret = String(new FormData(e.currentTarget).get('secret') || '');
    setBusy(true); setError('');
    try {
      await dashboardRequest('unlock', { secret });
      await refresh(); setLocked(false);
    } catch (e) { setError(e instanceof Error ? e.message : 'Unlock failed.'); }
    finally { setBusy(false); }
  }
  async function refresh() { setData(await dashboardRequest('snapshot')); }
  function go(next: View, id = '') {
    setView(next); setSelected(id); setError(''); setNotice(''); setModal(null); window.scrollTo({ top: 0 });
    if (next === 'add') { setStart(today()); setDuration(30); setExpiry(plusDays(today(), 30)); }
  }
  async function change(action: string, fields: Record<string, unknown>, next?: View) {
    setBusy(true); setError(''); setNotice('');
    try {
      await dashboardRequest(action, fields);
      setModal(null);
      if (next) setView(next);
      setNotice('Action completed.');
      try { await refresh(); } catch { setError('Saved successfully, but the dashboard could not refresh. Reload to see the latest records.'); }
    } catch (e) { setError(e instanceof Error ? e.message : 'Action failed.'); }
    finally { setBusy(false); }
  }
  async function activate(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    await change('activate', { email: String(f.get('email')), username: String(f.get('username')), start, expiry,
      ...paymentFields(f), verified: f.get('verified') === 'on' }, 'dashboard');
  }
  async function record(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault(); const f = new FormData(e.currentTarget);
    await change('payment', { subscriptionId: String(f.get('client')), ...paymentFields(f), verified: f.get('verified') === 'on' });
  }
  function manage(client: Client, operation: Operation) { setDays(30); setError(''); setModal({ type: 'manage', client, operation }); }
  const clients = data?.clients || [];
  const payments = data?.payments || [];
  const sessions = data?.sessions || [];
  const current = clients.find(c => c.id === selected);
  const visible = clients.filter(c => (c.client_username || '').toLowerCase().includes(search.toLowerCase()) && (filter === 'All' || statusOf(c) === filter));
  const verified = payments.filter(p => p.status === 'verified');
  const totals = verified.reduce<Record<string, number>>((a, p) => { a[p.currency] = (a[p.currency] || 0) + Number(p.amount); return a; }, {});
  const sales = Object.entries(totals).map(([c, n]) => c + ' ' + n.toLocaleString()).join(' · ') || '—';
  const sessionFor = (id: string) => sessions.find(s => s.subscription_id === id);
  const actionLabel: Record<Operation, string> = { extend: 'Extend subscription', suspend: 'Suspend access', reset: 'Reset session', resume: 'Resume access' };
  if (locked) return <div className="pd-shell"><header className="pd-header"><div className="pd-brand"><span><Activity size={22} /></span> DollarPrint <b>Analysis</b></div></header>
    <main className="pd-content"><section className="pd-card pd-form-card">
      <button className="pd-link" onClick={onBack}><ArrowLeft size={16} /> Back to client login</button>
      <h1>Provider dashboard</h1><p>Enter your private admin access key to manage clients and payments.</p>
      <form className="pd-form" onSubmit={unlock}><label>Admin access key<input name="secret" type="password" autoComplete="current-password" required /></label>
        {error && <p className="pd-alert error" role="alert">{error}</p>}
        <button className="pd-btn" disabled={busy}>Unlock dashboard</button>
      </form>
    </section></main></div>;
  const nav = <><button className={view === 'dashboard' || view === 'details' ? 'selected' : ''} onClick={() => go('dashboard')}><LayoutDashboard size={19} /> Clients</button>
    <button className={view === 'add' ? 'selected' : ''} onClick={() => go('add')}><Plus size={19} /> Add Client</button>
    <button className={view === 'payments' ? 'selected' : ''} onClick={() => go('payments')}><CreditCard size={19} /> Payments</button></>;
  return <div className="pd-shell">
    <header className="pd-header"><div className="pd-brand"><span><Activity size={22} /></span> DollarPrint <b>Analysis</b></div>
      <div className="pd-provider"><Users size={17} /> {data?.provider.name || 'Provider'}</div>
      <button className="pd-icon" onClick={async () => { try { try { await dashboardRequest('lock'); } catch { /* Provider sign-out also clears the admin cookie. */ } await onSignOut(); } catch { setError('Sign-out failed.'); } }} aria-label="Sign out"><LogOut size={19} /></button></header>
    <div className="pd-layout"><nav className="pd-nav" aria-label="Provider navigation">{nav}<button onClick={onBack}><ArrowLeft size={18} /> Client login</button></nav>
      <main className="pd-content">
        {error && <p className="pd-alert error" role="alert">{error}</p>}
        {notice && <p className="pd-alert" role="status"><CheckCircle2 size={17} /> {notice}</p>}
        {!data && !error && <p role="status">Loading dashboard…</p>}
        {!data && error && <button className="pd-btn" onClick={() => { setError(''); void refresh().catch(e => setError(e.message)); }}>Try again</button>}
        {data && view === 'dashboard' && <>
          <div className="pd-title"><div><h1>Provider Dashboard</h1><p>Manage active subscriptions, client sessions and verified payments.</p></div>
            <button className="pd-btn" onClick={() => go('add')}><Plus size={19} /> Add Client</button></div>
          <div className="pd-stats">{[
            ['Total clients', String(clients.length), <Users size={21} />],
            ['Active subscriptions', String(clients.filter(c => ['Active','Expiring soon'].includes(statusOf(c))).length), <CheckCircle2 size={21} />],
            ['Expiring soon', String(clients.filter(c => statusOf(c) === 'Expiring soon').length), <Clock3 size={21} />],
            ['Expired subscriptions', String(clients.filter(c => statusOf(c) === 'Expired').length), <CalendarDays size={21} />],
            ['Verified sales', sales, <Wallet size={21} />]
          ].map(([label, value, icon]) => <div className="pd-stat" key={String(label)}><span>{icon}</span><small>{label}</small><strong>{value}</strong></div>)}</div>
          <section className="pd-card"><div className="pd-section-title"><h2>Clients</h2></div>
            <div className="pd-search"><Search size={18} /><input aria-label="Search clients" placeholder="Search by client username..." value={search} onChange={e => setSearch(e.target.value)} /></div>
            <div className="pd-filters">{['All','Active','Expiring soon','Expired','Suspended','Scheduled','Pending'].map(f => <button key={f} className={filter === f ? 'selected' : ''} onClick={() => setFilter(f)}>{f}</button>)}</div>
            <div className="pd-client-head"><span>Client</span><span>Status</span><span>Expiry</span><span>Session</span><span>Actions</span></div>
            {visible.length === 0 && <p className="pd-empty">No clients found. Add a client to get started.</p>}
            {visible.map(c => <div className="pd-client-row" key={c.id}>
              <button className="pd-name" onClick={() => go('details', c.id)}>{c.client_username || 'Unnamed client'}</button>
              <Badge status={statusOf(c)} /><span>{dateLabel(c.expires_at)}</span>
              <span className="pd-muted">{sessionFor(c.id) ? 'Active session' : 'No session'}</span>
              <button className="pd-link" onClick={() => go('details', c.id)}>Details →</button>
            </div>)}
          </section>
        </>}
        {data && view === 'add' && <section className="pd-card pd-form-card">
          <button className="pd-link" onClick={() => go('dashboard')}><ArrowLeft size={16} /> Back to clients</button>
          <h1>Add Client</h1><p>Activate an existing account with a verified payment.</p>
          <form className="pd-form" onSubmit={activate}>
            <label>Existing account email<input name="email" type="email" required placeholder="client@example.com" /></label>
            <label>Client username<input name="username" pattern="[a-zA-Z0-9][a-zA-Z0-9_.-]{2,39}" required placeholder="e.g. wanjiku_fx" /></label>
            <label>Subscription duration<select value={duration} onChange={e => { const n = Number(e.target.value); setDuration(n); setExpiry(plusDays(start,n)); }}>
              {[30,90,180,365].map(n => <option key={n} value={n}>{n} days</option>)}</select></label>
            <div className="pd-fields"><label>Start date<input type="date" value={start} required onChange={e => { setStart(e.target.value); setExpiry(plusDays(e.target.value,duration)); }} /></label>
              <label>Expiry date<input type="date" value={expiry} min={plusDays(start,1)} required onChange={e => setExpiry(e.target.value)} /></label></div>
            <PaymentFields />
            <label className="pd-check"><input name="verified" type="checkbox" required /> I verified this payment with the payment provider.</label>
            <div className="pd-actions"><button type="button" className="pd-secondary" onClick={() => go('dashboard')}>Cancel</button>
              <button className="pd-btn" disabled={busy}>{busy ? 'Activating…' : 'Activate Client'}</button></div>
          </form>
        </section>}
        {data && view === 'details' && current && <>
          <button className="pd-link" onClick={() => go('dashboard')}><ArrowLeft size={16} /> Back to clients</button>
          <div className="pd-title"><div><h1>{current.client_username || 'Client'}</h1><Badge status={statusOf(current)} /></div></div>
          <section className="pd-card"><h2>Subscription Summary</h2><div className="pd-summary">
            <span>Start date <b>{dateLabel(current.starts_at)}</b></span><span>Expiry date <b>{dateLabel(current.expires_at)}</b></span></div>
            <div className="pd-actions">{(['extend','reset',statusOf(current) === 'Suspended' ? 'resume' : 'suspend'] as Operation[]).map(op =>
              <button className="pd-secondary" key={op} onClick={() => manage(current,op)}>{actionLabel[op]}</button>)}</div></section>
          <section className="pd-card"><h2><Smartphone size={20} /> Current Session</h2><p>{sessionFor(current.id) ? 'Active · Last seen ' + dateLabel(sessionFor(current.id)!.last_seen_at) : 'No active session'}</p></section>
          <section className="pd-card"><h2>Payment History</h2>{payments.filter(p => p.subscription_id === current.id).map(p =>
            <div className="pd-payment-line" key={p.id}><span>{methods[p.method] || p.method} · {p.currency} {Number(p.amount).toLocaleString()}<small>{p.reference} · {dateLabel(p.created_at)}</small></span><Badge status={p.status === 'verified' ? 'Verified' : 'Pending'} /></div>)}
            {!payments.some(p => p.subscription_id === current.id) && <p className="pd-empty">No payments recorded.</p>}</section>
        </>}
        {data && view === 'payments' && <>
          <div className="pd-title"><div><h1>Payment Records</h1><p>Review verified transfers and record manual payments.</p></div>
            <button className="pd-btn" onClick={() => { setError(''); setModal({ type: 'payment' }); }}><Plus size={18} /> Record Payment</button></div>
          <section className="pd-card">{payments.length === 0 && <p className="pd-empty">No payments recorded.</p>}
            {payments.map(p => <div className="pd-payment-line" key={p.id}><span><b>{methods[p.method] || p.method}</b> · {p.currency} {Number(p.amount).toLocaleString()}
              <small>{clients.find(c => c.id === p.subscription_id)?.client_username || 'Client'} · {p.reference} · {dateLabel(p.created_at)}</small></span>
              <Badge status={p.status === 'verified' ? 'Verified' : p.status === 'rejected' ? 'Rejected' : 'Pending'} />
              {p.status === 'pending' && <button className="pd-link" onClick={() => setModal({ type: 'verify', payment: p })}>Verify</button>}</div>)}
          </section>
        </>}
      </main>
    </div>
    <nav className="pd-mobile-nav" aria-label="Mobile provider navigation">{nav}<button onClick={onBack}><ArrowLeft size={18} /> Client login</button></nav>
    {modal && <div className="pd-overlay"><section role="dialog" aria-modal="true" aria-label="Confirm action" className="pd-dialog">
      <button className="pd-close" aria-label="Close dialog" onClick={() => { setModal(null); setError(''); }}><X size={20} /></button>
      {error && <p className="pd-alert error" role="alert">{error}</p>}
      {modal.type === 'manage' && <>
        <h2>{actionLabel[modal.operation]}</h2><p>Confirm this action for {modal.client.client_username}.</p>
        {modal.operation === 'extend' && <label>Additional days<input type="number" min={1} max={365} value={days} onChange={e => setDays(Number(e.target.value))} /></label>}
        {modal.operation === 'reset' && <p>The current client session will be signed out.</p>}
        {modal.operation === 'suspend' && <p>Access and active sessions will be revoked.</p>}
        <div className="pd-actions"><button className="pd-secondary" onClick={() => setModal(null)}>Cancel</button>
          <button className="pd-btn" disabled={busy} onClick={() => void change('manage', { subscriptionId: modal.client.id, operation: modal.operation, days })}>Confirm</button></div>
      </>}
      {modal.type === 'payment' && <>
        <h2>Record Payment</h2><p>Enter the transfer details for a client.</p>
        <form className="pd-form" onSubmit={record}><label>Client<select name="client" required><option value="">Select client</option>{clients.map(c => <option key={c.id} value={c.id}>{c.client_username}</option>)}</select></label>
          <PaymentFields /><label className="pd-check"><input type="checkbox" name="verified" /> I verified this payment. Leave unchecked to record as pending.</label>
          <div className="pd-actions"><button type="button" className="pd-secondary" onClick={() => setModal(null)}>Cancel</button><button className="pd-btn" disabled={busy}>Confirm &amp; Record</button></div>
        </form>
      </>}
      {modal.type === 'verify' && <>
        <h2>Confirm Payment Record</h2><p>Verify {methods[modal.payment.method]} transfer {modal.payment.reference} for {modal.payment.currency} {Number(modal.payment.amount).toLocaleString()}.</p>
        <div className="pd-actions"><button className="pd-secondary" onClick={() => setModal(null)}>Cancel</button>
          <button className="pd-btn" disabled={busy} onClick={() => void change('verify_payment', { paymentId: modal.payment.id, confirmed: true })}>Confirm &amp; Verify</button></div>
      </>}
    </section></div>}
  </div>;
}
