import test from 'node:test';
import assert from 'node:assert/strict';
import { validateSupabasePublicConfig } from '../src/lib/supabasePublicConfig.ts';

const url = 'https://example.supabase.co';
test('accepts publishable keys and normalizes URL', () => {
  const result = validateSupabasePublicConfig({ url: url + '/', anonKey: 'sb_publishable_example' });
  assert.deepEqual(result, { ok: true, config: { url, anonKey: 'sb_publishable_example' } });
});
test('accepts legacy anon JWT and rejects service-role JWT', () => {
  const token = role => 'header.' + Buffer.from(JSON.stringify({ role })).toString('base64url') + '.signature';
  assert.equal(validateSupabasePublicConfig({ url, anonKey: token('anon') }).ok, true);
  assert.equal(validateSupabasePublicConfig({ url, anonKey: token('service_role') }).ok, false);
});
test('rejects secret keys, missing values and unsafe URLs', () => {
  for (const input of [
    { url, anonKey: 'sb_secret_example' },
    { url: '', anonKey: '' },
    { url: 'http://example.supabase.co', anonKey: 'sb_publishable_example' },
    { url: 'https://user:pass@example.supabase.co', anonKey: 'sb_publishable_example' },
    { url: url + '/rest/v1', anonKey: 'sb_publishable_example' }
  ]) assert.equal(validateSupabasePublicConfig(input).ok, false);
});
test('allows local Supabase development', () => {
  assert.equal(validateSupabasePublicConfig({ url: 'http://localhost:54321', anonKey: 'sb_publishable_example' }).ok, true);
});
