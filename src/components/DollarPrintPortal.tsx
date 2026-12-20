import React, { useState } from 'react';
import { ArrowLeft, ArrowRight, Check, Copy, Eye, EyeOff, Fingerprint, Layers3, MessageCircle, Wallet, Smartphone, ShieldCheck, ChartNoAxesCombined } from 'lucide-react';
import './dollarprint-portal.css';

type Screen = 'provider' | 'payment' | 'client';
type PublicConfig = {
  providerName: string;
  contactNumber: string;
  mpesaNumber: string;
  airtelNumber: string;
  binanceAddress: string;
};
declare const __PORTAL_PUBLIC_CONFIG__: PublicConfig;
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
    <span className="dp-value">{value || 'Not configured'}</span>
    <button type="button" className="dp-copy" onClick={copy} disabled={!value} aria-label={'Copy ' + label}>
      {status === 'copied' ? <Check size={17} /> : <Copy size={17} />}
      <span>{status === 'copied' ? 'Copied' : 'Copy'}</span>
    </button>
    <span className="dp-sr" role="status">{status === 'error' ? 'Could not copy. Select the value to copy it manually.' : status === 'copied' ? 'Copied to clipboard' : ''}</span>
  </div>;
}

export function DollarPrintPortal() {
  const [screen, setScreen] = useState<Screen>('provider');
  const [visible, setVisible] = useState(false);
  const [notice, setNotice] = useState('');
  function navigate(next: Screen) {
    setScreen(next);
    setVisible(false);
    setNotice('');
    window.scrollTo({ top: 0 });
  }
  function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    // Phase 4 will replace this preview transition with verified provider authentication.
    if (screen === 'provider') navigate('client');
    else setNotice('Client authentication will be connected in a later phase. No credentials were sent.');
  }
  const paymentMethods = [
    { name: 'M-PESA', value: config.mpesaNumber, detail: 'Mobile money', icon: <Smartphone size={23} />, color: 'mpesa' },
    { name: 'Airtel Money', value: config.airtelNumber, detail: 'Mobile money', icon: <MessageCircle size={23} />, color: 'airtel' },
    { name: 'Binance USDT', value: config.binanceAddress, detail: 'TRC20 network', icon: <Wallet size={23} />, color: 'binance' },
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
          <div className="dp-methods">{paymentMethods.map(method => <section className="dp-card" key={method.name}>
            <div className="dp-method-title"><span className={'dp-method-icon ' + method.color}>{method.icon}</span><div><h2>{method.name}</h2><p>{method.detail}</p></div></div>
            <CopyValue value={method.value} label={method.name} />
          </section>)}</div>
          <section className="dp-contact"><div className="dp-method-title"><span className="dp-method-icon"><MessageCircle size={22} /></span><div><h2>Already paid?</h2><p>Contact your provider to receive your client login details.</p></div></div>
            <CopyValue value={config.contactNumber} label="provider contact number" />
            {config.contactNumber && <a className="dp-secondary" href={'tel:' + config.contactNumber}>Contact provider <ArrowRight size={16} /></a>}
          </section>
        </> : <>
          {screen === 'client' && <button className="dp-back" type="button" onClick={() => navigate('provider')}><ArrowLeft size={17} /> Back to provider login</button>}
          <div className="dp-heading">
            <span className="dp-heading-icon">{screen === 'provider' ? <ShieldCheck size={25} /> : <Fingerprint size={25} />}</span>
            <h1>{screen === 'provider' ? 'Provider login' : 'Client account'}</h1>
            <p>{screen === 'provider' ? 'Enter your provider details to continue.' : 'Enter your client login details to access the analysis workspace.'}</p>
          </div>
          <form key={screen} className="dp-form" onSubmit={submit}>
            <label>{screen === 'provider' ? 'Provider email' : 'Client username'}
              <input type={screen === 'provider' ? 'email' : 'text'} placeholder={screen === 'provider' ? 'Enter provider email' : 'Enter client username'} autoComplete="username" required />
            </label>
            <label>Password
              <span className="dp-password"><input type={visible ? 'text' : 'password'} placeholder="Enter password" autoComplete="current-password" required />
              <button type="button" onClick={() => setVisible(!visible)} aria-label={visible ? 'Hide password' : 'Show password'}>{visible ? <EyeOff size={19} /> : <Eye size={19} />}</button></span>
            </label>
            <button className="dp-primary" type="submit">{screen === 'provider' ? 'Continue' : 'Access Analysis Tool'} <ArrowRight size={19} /></button>
            {notice && <p className="dp-notice" role="status">{notice}</p>}
          </form>
          {screen === 'provider' && <div className="dp-pay-link"><span>Haven’t paid yet?</span><button type="button" onClick={() => navigate('payment')}>Proceed to payment <ArrowRight size={16} /></button></div>}
          <p className="dp-preview">Interface preview · Sign-in is not connected yet. Use sample details only.</p>
        </>}
      </div>
      <footer className="dp-footer">DollarPrint Analysis · {config.providerName}</footer>
    </section>
  </div>;
}
