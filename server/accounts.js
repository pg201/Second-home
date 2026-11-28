
import { randomBytes, scryptSync, timingSafeEqual, createHash } from 'node:crypto';

export function hashPassword(password, salt = randomBytes(16).toString('hex')) {
  return salt + ':' + scryptSync(password, salt, 64).toString('hex');
}
export function verifyPassword(password, stored) {
  const computed = hashPassword(password, stored.split(':')[0]);
  return timingSafeEqual(Buffer.from(computed), Buffer.from(stored));
}
export function tokenHash(token) {
  return createHash('sha256').update(token).digest('hex');
}
