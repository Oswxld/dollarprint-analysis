import { randomBytes, scrypt, timingSafeEqual } from 'node:crypto';

export const validClientPassword = (password: string) => password.length >= 8 && password.length <= 128 && password.trim().length >= 8;
const format = /^scrypt\$([a-f0-9]{32})\$([a-f0-9]{128})$/;
const derive = (password: string, salt: Buffer): Promise<Buffer> => new Promise((resolve, reject) =>
  scrypt(password, salt, 64, { N: 32768, r: 8, p: 3, maxmem: 64 * 1024 * 1024 }, (err, key) => err ? reject(err) : resolve(key)));
export async function hashClientPassword(password: string) {
  if (!validClientPassword(password)) throw new Error('Client password must contain 8–128 characters.');
  const salt = randomBytes(16);
  const key = await derive(password, salt);
  return 'scrypt$' + salt.toString('hex') + '$' + key.toString('hex');
}
export async function verifyClientPassword(password: string, encoded: string) {
  const match = format.exec(encoded);
  const salt = match ? Buffer.from(match[1], 'hex') : Buffer.alloc(16);
  const expected = match ? Buffer.from(match[2], 'hex') : Buffer.alloc(64);
  const actual = await derive(password, salt);
  return timingSafeEqual(actual, expected) && match !== null;
}
