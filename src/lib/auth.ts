import crypto from 'node:crypto';
import { cookies } from 'next/headers';

export const ADMIN_COOKIE = 'fg_admin';

/**
 * No fallback password on purpose. The source is public, so any default baked in
 * here would be a published key to the admin console. If ADMIN_PASSWORD is unset
 * the door is simply locked for everyone.
 */
export function adminPassword(): string {
  return process.env.ADMIN_PASSWORD ?? '';
}

export function adminConfigured(): boolean {
  return adminPassword().length > 0;
}

function secret(): string {
  return process.env.SESSION_SECRET || `fg-session::${adminPassword()}`;
}

/** Signed, self-contained session value: <expiry>.<hmac> */
export function issueSession(days = 30): string {
  const expires = Date.now() + days * 24 * 60 * 60 * 1000;
  const sig = crypto.createHmac('sha256', secret()).update(String(expires)).digest('hex');
  return `${expires}.${sig}`;
}

export function verifySession(value: string | undefined): boolean {
  if (!value) return false;
  const [expires, sig] = value.split('.');
  if (!expires || !sig) return false;
  if (Number(expires) < Date.now()) return false;
  const expected = crypto.createHmac('sha256', secret()).update(expires).digest('hex');
  const a = Buffer.from(sig, 'utf8');
  const b = Buffer.from(expected, 'utf8');
  return a.length === b.length && crypto.timingSafeEqual(a, b);
}

export function checkPassword(input: string): boolean {
  const expected = adminPassword();
  if (!expected) return false; // nothing configured — refuse everyone
  const a = Buffer.from(input ?? '', 'utf8');
  const b = Buffer.from(expected, 'utf8');
  if (a.length !== b.length) return false;
  return crypto.timingSafeEqual(a, b);
}

export async function isAdmin(): Promise<boolean> {
  const jar = await cookies();
  return verifySession(jar.get(ADMIN_COOKIE)?.value);
}
