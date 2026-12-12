import crypto from 'crypto';
import { cookies, headers } from 'next/headers';
import { NextResponse } from 'next/server';

export type ServerUserRole = 'admin' | 'vendor' | 'worker' | 'customer';

export interface SessionPayload {
  userId: string;
  role: ServerUserRole;
  name: string;
  email?: string;
  phone?: string;
  status: string;
  isApproved: boolean;
  exp: number;
}

const SESSION_COOKIE_NAME = 'rr_session';
const SECRET =
  process.env.ADMIN_JWT_SECRET ||
  process.env.NEXTAUTH_SECRET ||
  'radhesh-rudresh-dev-session-secret-2026';

export function hashPassword(password: string): string {
  const clean = password.trim();
  const salt = crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(clean, salt, 64).toString('hex');
  return `scrypt:${salt}:${derived}`;
}

export function verifyPassword(password: string, stored: string | undefined): boolean {
  if (!stored) return false;
  const clean = password.trim();
  if (stored.startsWith('scrypt:')) {
    const parts = stored.split(':');
    if (parts.length !== 3) return false;
    const [, salt, hashHex] = parts;
    const derived = crypto.scryptSync(clean, salt, 64);
    const expected = Buffer.from(hashHex, 'hex');
    if (derived.length !== expected.length) return false;
    return crypto.timingSafeEqual(derived, expected);
  }
  // Legacy plaintext compatibility for older seed records
  return clean === stored.trim();
}

function signToken(payload: SessionPayload): string {
  const data = Buffer.from(JSON.stringify(payload)).toString('base64url');
  const sig = crypto.createHmac('sha256', SECRET).update(data).digest('base64url');
  return `${data}.${sig}`;
}

export function verifyToken(token: string | undefined | null): SessionPayload | null {
  if (!token || !token.includes('.')) return null;
  const [data, sig] = token.split('.');
  if (!data || !sig) return null;
  const expectedSig = crypto.createHmac('sha256', SECRET).update(data).digest('base64url');
  const a = Buffer.from(sig);
  const b = Buffer.from(expectedSig);
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) return null;
  try {
    const parsed = JSON.parse(Buffer.from(data, 'base64url').toString('utf8')) as SessionPayload;
    if (!parsed.exp || Date.now() > parsed.exp) return null;
    return parsed;
  } catch {
    return null;
  }
}

export function createAuthToken(payload: Omit<SessionPayload, 'exp'>): string {
  return signToken({
    ...payload,
    exp: Date.now() + 7 * 24 * 60 * 60 * 1000,
  });
}

export function attachSessionCookie(res: NextResponse, payload: Omit<SessionPayload, 'exp'>): string {
  const token = createAuthToken(payload);
  res.cookies.set(SESSION_COOKIE_NAME, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    maxAge: 7 * 24 * 60 * 60,
    path: '/',
  });
  return token;
}

export function clearSessionCookie(res: NextResponse): void {
  res.cookies.set(SESSION_COOKIE_NAME, '', {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    maxAge: 0,
    path: '/',
  });
}

export function getServerSession(req?: Request): SessionPayload | null {
  try {
    // 1. Check Authorization: Bearer <token> (for Mobile App & API clients)
    const authHeader = req?.headers?.get('authorization') || headers().get('authorization');
    if (authHeader && authHeader.toLowerCase().startsWith('bearer ')) {
      const bearerToken = authHeader.slice(7).trim();
      const verifiedBearer = verifyToken(bearerToken);
      if (verifiedBearer) return verifiedBearer;
    }

    // 2. Check HttpOnly rr_session cookie (for Web browser)
    const cookieStore = cookies();
    const token = cookieStore.get(SESSION_COOKIE_NAME)?.value;
    if (token) {
      const verified = verifyToken(token);
      if (verified) return verified;
    }
    // Backward compatibility with existing rr_admin_token cookie
    const legacyAdmin = cookieStore.get('rr_admin_token')?.value;
    if (legacyAdmin) {
      return {
        userId: 'admin-super-1',
        role: 'admin',
        name: 'Super Admin',
        email: process.env.ADMIN_DEFAULT_EMAIL || 'admin@radheshrudresh.com',
        status: 'approved',
        isApproved: true,
        exp: Date.now() + 3600 * 1000,
      };
    }
    return null;
  } catch {
    return null;
  }
}

// Simple sliding-window rate limiter for auth & registration endpoints
const rateMap = new Map<string, { count: number; resetAt: number }>();

export function signPurposeToken(payload: Record<string, unknown>, ttlMs: number): string {
  const full = { ...payload, exp: Date.now() + ttlMs };
  const data = Buffer.from(JSON.stringify(full)).toString('base64url');
  const sig = crypto.createHmac('sha256', SECRET).update(data).digest('base64url');
  return `${data}.${sig}`;
}

export function verifyPurposeToken<T = Record<string, any>>(token: string | undefined | null): T | null {
  if (!token || !token.includes('.')) return null;
  const [data, sig] = token.split('.');
  if (!data || !sig) return null;
  const expectedSig = crypto.createHmac('sha256', SECRET).update(data).digest('base64url');
  const a = Buffer.from(sig);
  const b = Buffer.from(expectedSig);
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) return null;
  try {
    const parsed = JSON.parse(Buffer.from(data, 'base64url').toString('utf8')) as T & { exp?: number };
    if (!parsed.exp || Date.now() > parsed.exp) return null;
    return parsed;
  } catch {
    return null;
  }
}

export function checkRateLimit(key: string, maxRequests = 30, windowMs = 60_000): boolean {
  const now = Date.now();
  const entry = rateMap.get(key);
  if (!entry || now > entry.resetAt) {
    rateMap.set(key, { count: 1, resetAt: now + windowMs });
    return true;
  }
  if (entry.count >= maxRequests) return false;
  entry.count += 1;
  return true;
}
