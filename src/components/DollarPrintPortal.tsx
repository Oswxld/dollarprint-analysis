import React, { useEffect, useRef, useState } from 'react';
import { ArrowLeft, ArrowRight, Check, Copy, Eye, EyeOff, Fingerprint, Layers3, MessageCircle, Wallet, Smartphone, ShieldCheck, ChartNoAxesCombined } from 'lucide-react';
import './dollarprint-portal.css';
import { ProviderDashboard } from './ProviderDashboard';
import { MasterAdmin } from './MasterAdmin';
import { browserDeviceId, clientRequest } from '../lib/clientSession';

type Screen = 'provider' | 'payment' | 'client' | 'dashboard';
type PublicConfig = {
  providerName: string;
  contactNumber: string;
  mpesaNumber: string;
  airtelNumber: string;
  binanceAddress: string;
};
declare const __PORTAL_PUBLIC_CONFIG__: { providerName: string };
const config = __PORTAL_PUBLIC_CONFIG__;

function CopyValue({ value, label }: { value: string; label: string }) {
  const [status, setStatus] = useState<'idle' | 'copied' | 'error'>('idle');
  async function copy() {
    try {
      await navigator.clipboard.writeText(value);
      setStatus('copied');
    } catch {
      setStatus('error');
    }
    window.setTimeout(() => setStatus('idle'), 2500);
  }
  return <div className="dp-value-row">
    <span className="dp-value">{value || 'Unavailable — contact your provider'}</span>
    <button type="button" className="dp-copy" onClick={copy} disabled={!value} aria-label={'Copy ' + label}>
      {status === 'copied' ? <Check size={17} /> : <Copy size={17} />}
      <span>{status === 'copied' ? 'Copied' : 'Copy'}</span>
    </button>
    <span className={status === 'error' ? 'dp-copy-error' : 'dp-sr'} role="status">{status === 'error' ? 'Could not copy. Select the value to copy it manually.' : status === 'copied' ? 'Copied to clipboard' : ''}</span>
  </div>;
}

type Provider = { id: string; name: string; slug: string };
async function providerRequest(action: string, fields: Record<string, string> = {}) {
  let response: Response;
  try {
    response = await fetch('/api/provider-auth', {
      method: 'POST', credentials: 'same-origin', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action, ...fields }), signal: AbortSignal.timeout(20000)
    });
  } catch {
    throw new Error('Could not reach the sign-in service. Check your connection and try again.');
  }
  const data = await response.json().catch(() => null) as { provider?: Provider; error?: string } | null;
  if (!data) throw new Error('The sign-in service returned an unexpected response. Please try again.');
  if (!response.ok) throw new Error(data.error || 'Provider sign-in failed. Please try again.');
  return data;
}
let restoreRequest: Promise<{ provider?: Provider }> | null = null;
function restoreProvider() {
  if (!restoreRequest) {
    restoreRequest = providerRequest('session').catch(() => ({})).finally(() => { restoreRequest = null; });
  }
  return restoreRequest;
}

export function DollarPrintPortal({ onAuthenticated }: { onAuthenticated: () => void }) {
  const authenticated = useRef(onAuthenticated);
  authenticated.current = onAuthenticated;
  const [screen, setScreen] = useState<Screen>('provider');
  const [visible, setVisible] = useState(false);
  const [notice, setNotice] = useState('');
  const [provider, setProvider] = useState<Provider | null>(null);
  const [busy, setBusy] = useState(false);
  const [paymentOptions, setPaymentOptions] = useState<PublicConfig | null>(null);
  const [paymentError, setPaymentError] = useState(false);
  const [paymentRetry, setPaymentRetry] = useState(0);
  useEffect(() => {
    if (screen !== 'payment') return;
    const controller = new AbortController();
    setPaymentOptions(null);
    setPaymentError(false);
    fetch('/api/payment-options', { signal: controller.signal, cache: 'no-store' })
      .then(response => {
        if (!response.ok) throw new Error('Payment options unavailable');
        return response.json() as Promise<PublicConfig>;
      })
      .then(data => { if (!controller.signal.aborted) setPaymentOptions(data); })
      .catch(() => { if (!controller.signal.aborted) setPaymentError(true); });
    return () => controller.abort();
  }, [screen, paymentRetry]);
  useEffect(() => {
    if (new URLSearchParams(window.location.search).get('master-admin') === '1') return;
    let mounted = true;
    restoreProvider().then(async data => {
      if (!mounted || !data.provider) return;
      setProvider(data.provider);
      if (new URLSearchParams(window.location.search).get('provider-dashboard') === '1') {
        window.history.replaceState({}, '', window.location.pathname);
        setScreen('dashboard');
        return;
      }
      setScreen('client');
      try {
        const session = await clientRequest('check');
        if (mounted && session.session) authenticated.current();
      } catch { /* Show client sign-in when no valid client session exists. */ }
    });
    return () => { mounted = false; };
  }, []);
  function navigate(next: Screen) {
    setScreen(next);
    setVisible(false);
    setNotice('');
    window.scrollTo({ top: 0 });
  }
  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setNotice('');
    const form = new FormData(event.currentTarget);
    const identifier = String(form.get(screen === 'client' ? 'username' : 'email') || '').trim();
    if (!identifier || !String(form.get('password') || '')) {
      setNotice('Enter your ' + (screen === 'client' ? 'username' : 'email') + ' and password.');
      return;
    }
    if (screen === 'provider' && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(identifier)) {
      setNotice('Enter a valid provider email address.');
      return;
    }
    setBusy(true);
    try {
      if (screen === 'client') {
        await clientRequest('login', {
          username: String(form.get('username') || ''), password: String(form.get('password') || ''),
          deviceId: browserDeviceId()
        });
        authenticated.current();
        return;
      }
      const data = await providerRequest('login', {
        email: String(form.get('email') || ''), password: String(form.get('password') || '')
      });
      if (!data.provider) throw new Error('Provider sign-in failed.');
      setProvider(data.provider);
      navigate('client');
    } catch (error) {
      setNotice(error instanceof Error ? error.message : 'Unable to sign in. Please try again.');
    } finally { setBusy(false); }
  }
  async function signOut() {
    setBusy(true);
    try {
      await clientRequest('logout');
      await providerRequest('logout');
      setProvider(null);
      navigate('provider');
    } catch {
      setNotice('Could not sign out. Please try again.');
      throw new Error('Sign-out failed.');
    } finally { setBusy(false); }
  }
  if (new URLSearchParams(window.location.search).get('master-admin') === '1') return <MasterAdmin />;
  if (screen === 'dashboard') return <ProviderDashboard onBack={() => navigate('client')} onSignOut={signOut} />;
  const paymentMethods = [
    { name: 'M-PESA', value: paymentOptions?.mpesaNumber || '', detail: 'Mobile money', icon: <Smartphone size={23} />, color: 'mpesa' },
    { name: 'Airtel Money', value: paymentOptions?.airtelNumber || '', detail: 'Mobile money', icon: <MessageCircle size={23} />, color: 'airtel' },
    { name: 'Binance USDT', value: paymentOptions?.binanceAddress || '', detail: 'TRC20 network', icon: <Wallet size={23} />, color: 'binance' },
  ];
  return <div className="dp-shell">
    <aside className="dp-art">
      <div className="dp-brand"><span className="dp-brand-icon"><ChartNoAxesCombined size={23} /></span><span>DollarPrint <em>Analysis</em></span></div>
      <div className="dp-art-center" aria-hidden="true">
        <div className="dp-orbit dp-orbit-one"></div><div className="dp-orbit dp-orbit-two"></div>
        <div className="dp-graphic"><Layers3 size={100} strokeWidth={1.4} /></div>
        <div className="dp-float"><ChartNoAxesCombined size={32} /></div>
      </div>
      <div className="dp-art-caption"><h2>Your analysis workspace</h2><p>A clear, focused space for market analysis.</p></div>
    </aside>
    <section className="dp-main">
      <div className="dp-mobile-brand dp-brand"><span className="dp-brand-icon"><ChartNoAxesCombined size={21} /></span><span>DollarPrint <em>Analysis</em></span></div>
      <div className="dp-panel">
        {screen === 'payment' ? <>
          <button className="dp-back" type="button" onClick={() => navigate('provider')}><ArrowLeft size={17} /> Back to login</button>
          <div className="dp-heading"><h1>Payment options</h1><p>Choose a payment method, then contact your provider for access.</p></div>
          {!paymentOptions && !paymentError && <p className="dp-notice" role="status">Loading payment options…</p>}
          {paymentError && <div className="dp-contact" role="alert"><p>Payment options could not be loaded.</p>
            <button type="button" className="dp-secondary" onClick={() => setPaymentRetry(n => n + 1)}>Try again</button></div>}
          {paymentOptions && <>
          <div className="dp-methods">{paymentMethods.map(method => <section className="dp-card" key={method.name}>
            <div className="dp-method-title"><span className={'dp-method-icon ' + method.color}>{method.icon}</span><div><h2>{method.name}</h2><p>{method.detail}</p></div></div>
            <CopyValue value={method.value} label={method.name} />
          </section>)}</div>
          <p className="dp-network-note">For Binance USDT, select the TRC20 network and verify the address before sending.</p>
          <section className="dp-contact"><div className="dp-method-title"><span className="dp-method-icon"><MessageCircle size={22} /></span><div><h2>Already paid?</h2><p>Contact your provider to receive your client login details.</p></div></div>
            <CopyValue value={paymentOptions.contactNumber} label="provider contact number" />
            {paymentOptions.contactNumber && <a className="dp-secondary" href={'tel:' + paymentOptions.contactNumber.replace(/[^+0-9]/g, '')}>Contact provider <ArrowRight size={16} /></a>}
          </section>
          </>}
        </> : <>
          {screen === 'client' && <button className="dp-back" type="button" disabled={busy} onClick={() => { void signOut().catch(() => {}); }}><ArrowLeft size={17} /> Sign out of provider</button>}
          <div className="dp-heading">
            <span className="dp-heading-icon">{screen === 'provider' ? <ShieldCheck size={25} /> : <Fingerprint size={25} />}</span>
            <h1>{screen === 'provider' ? 'Provider login' : 'Client account'}</h1>
            <p>{screen === 'provider' ? 'Enter your provider details to continue.' : 'Enter your client login details for ' + (provider?.name || 'your provider') + '.'}</p>
          </div>
          <form key={screen} className="dp-form" onSubmit={submit} noValidate>
            <label>{screen === 'provider' ? 'Provider email' : 'Client username'}
              <input name={screen === 'provider' ? 'email' : 'username'} type={screen === 'provider' ? 'email' : 'text'} placeholder={screen === 'provider' ? 'Enter provider email' : 'Enter client username'} autoComplete="username" required />
            </label>
            <label>Password
              <span className="dp-password"><input name="password" type={visible ? 'text' : 'password'} placeholder="Enter password" autoComplete="current-password" required />
              <button type="button" onClick={() => setVisible(!visible)} aria-label={visible ? 'Hide password' : 'Show password'}>{visible ? <EyeOff size={19} /> : <Eye size={19} />}</button></span>
            </label>
            <button className="dp-primary" type="submit" disabled={busy}>{busy ? 'Please wait…' : screen === 'provider' ? 'Continue' : 'Access Analysis Tool'} <ArrowRight size={19} /></button>
            {notice && <p className="dp-login-error" role="alert">{notice}</p>}
          </form>
          {screen === 'provider' && <div className="dp-pay-link"><span>Haven’t paid yet?</span><button type="button" onClick={() => navigate('payment')}>Proceed to payment <ArrowRight size={16} /></button></div>}
          {screen === 'client' && <><p className="dp-preview">One active session per client account.</p><div className="dp-pay-link"><button type="button" onClick={() => navigate('dashboard')}>Provider dashboard <ArrowRight size={16} /></button></div></>}
        </>}
      </div>
      <footer className="dp-footer">DollarPrint Analysis · {config.providerName} · <a href="/?master-admin=1">Master Admin</a></footer>
    </section>
  </div>;
}
