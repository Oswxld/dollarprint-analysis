import test from 'node:test';
import assert from 'node:assert/strict';
import { getPaymentOptions, paymentOptionsHandler } from '../src/server/paymentOptions.ts';

test('returns only the configured public payment fields', () => {
  const address = 'T' + '1'.repeat(33);
  assert.deepEqual(getPaymentOptions({
    PROVIDER_NAME: 'Mash Traders', PROVIDER_CONTACT_NUMBER: '+254700000001',
    MPESA_NUMBER: '0700000002', AIRTEL_NUMBER: '0700000003',
    BINANCE_USDT_TRC20_ADDRESS: address, PRIVATE_SECRET: 'never expose'
  }), {
    providerName: 'Mash Traders', contactNumber: '+254700000001',
    mpesaNumber: '0700000002', airtelNumber: '0700000003', binanceAddress: address
  });
});
test('unconfigured or malformed values are unavailable', () => {
  const result = getPaymentOptions({ MPESA_NUMBER: 'javascript:alert(1)', BINANCE_USDT_TRC20_ADDRESS: 'wrong-network' });
  assert.equal(result.mpesaNumber, '');
  assert.equal(result.binanceAddress, '');
  assert.equal(result.providerName, 'Mash Traders');
});
test('endpoint rejects writes and disables caching', () => {
  const headers = {};
  let body;
  const res = { setHeader: (k, v) => { headers[k] = v; }, end: v => { body = v; } };
  paymentOptionsHandler({ method: 'POST' }, res);
  assert.equal(res.statusCode, 405);
  assert.equal(headers['Cache-Control'], 'no-store');
  assert.ok(JSON.parse(body).error);
});
