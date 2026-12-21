import test from 'node:test';
import assert from 'node:assert/strict';
import { hashClientPassword, verifyClientPassword } from '../src/server/clientPassword.ts';
test('password hashes are randomly salted and verify only matching passwords', async () => {
  const a = await hashClientPassword('my-private-password');
  const b = await hashClientPassword('my-private-password');
  assert.notEqual(a, b);
  assert.match(a, /^scrypt\$[a-f0-9]{32}\$[a-f0-9]{128}$/);
  assert.equal(await verifyClientPassword('my-private-password', a), true);
  assert.equal(await verifyClientPassword('incorrect-password', a), false);
  assert.equal(await verifyClientPassword('my-private-password', ''), false);
  const shortHash = await hashClientPassword('1');
  assert.equal(await verifyClientPassword('1', shortHash), true);
  await assert.rejects(hashClientPassword(''));
  await assert.rejects(hashClientPassword('   '));
});
