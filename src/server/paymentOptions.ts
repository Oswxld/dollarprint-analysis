import type { IncomingMessage, ServerResponse } from 'node:http';

export type PaymentOptions = {
  providerName: string;
  contactNumber: string;
  mpesaNumber: string;
  airtelNumber: string;
  binanceAddress: string;
};

export function getPaymentOptions(env: Record<string, string | undefined>): PaymentOptions {
  const value = (key: string) => (env[key] || '').trim();
  const phone = (key: string) => {
    const number = value(key);
    return /^\+?[0-9][0-9 ()-]{5,20}$/.test(number) ? number : '';
  };
  const address = value('BINANCE_USDT_TRC20_ADDRESS');
  return {
    providerName: value('PROVIDER_NAME') || 'Mash Traders',
    contactNumber: phone('PROVIDER_CONTACT_NUMBER'),
    mpesaNumber: phone('MPESA_NUMBER'),
    airtelNumber: phone('AIRTEL_NUMBER'),
    binanceAddress: /^T[1-9A-HJ-NP-Za-km-z]{33}$/.test(address) ? address : '',
  };
}

export function paymentOptionsHandler(req: IncomingMessage, res: ServerResponse) {
  res.setHeader('Cache-Control', 'no-store');
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  if (req.method !== 'GET') {
    res.statusCode = 405;
    res.setHeader('Allow', 'GET');
    res.end(JSON.stringify({ error: 'Method not allowed.' }));
    return;
  }
  res.statusCode = 200;
  res.end(JSON.stringify(getPaymentOptions(process.env)));
}
