import { NextResponse } from 'next/server';
import crypto from 'crypto';
import { findUserAccountByIdentifier, upsertUserAccount } from '@/lib/db';
import {
  attachSessionCookie,
  createAuthToken,
  checkRateLimit,
  hashPassword,
  ServerUserRole,
  verifyPurposeToken,
} from '@/lib/serverAuth';

export const dynamic = 'force-dynamic';

export async function POST(req: Request) {
  try {
    const ip = req.headers.get('x-forwarded-for') || 'local';
    if (!checkRateLimit(`otp-verify:${ip}`, 20, 60_000)) {
      return NextResponse.json(
        { ok: false, success: false, message: 'Too many attempts. Please wait a minute.' },
        { status: 429 }
      );
    }

    const body = await req.json();
    const email = String(body.email || '').trim().toLowerCase();
    const otpCode = String(body.otpCode || '').trim();
    const otpToken = String(body.otpToken || '').trim();
    const role = (body.role || 'customer') as ServerUserRole;

    if (!email || !otpCode || !otpToken) {
      return NextResponse.json(
        { ok: false, success: false, message: 'Email, OTP code, and verification token are required.' },
        { status: 400 }
      );
    }

    const payload = verifyPurposeToken<{ email: string; otpHash: string; purpose: string }>(otpToken);
    if (!payload || payload.email !== email) {
      return NextResponse.json(
        { ok: false, success: false, message: 'OTP expired or invalid. Please request a new OTP.' },
        { status: 400 }
      );
    }

    const expectedHash = crypto.createHash('sha256').update(`${email}:${otpCode}`).digest('hex');
    if (expectedHash !== payload.otpHash) {
      return NextResponse.json(
        { ok: false, success: false, message: 'Incorrect OTP code.' },
        { status: 401 }
      );
    }

    const fallbackAddress = String(body.address || body.fallbackAddress || body.location || '').trim();
    let account = await findUserAccountByIdentifier(email, role);
    if (!account && role === 'customer') {
      const now = new Date().toISOString();
      const rawPassword = String(body.password || '').trim() || crypto.randomBytes(16).toString('hex');
      account = {
        id: `cust-${Date.now()}`,
        role: 'customer',
        fullName: String(body.name || email.split('@')[0]).trim(),
        email,
        phone: String(body.phone || '').trim(),
        address: fallbackAddress || undefined,
        location: fallbackAddress || undefined,
        passwordHash: hashPassword(rawPassword),
        status: 'approved',
        isApproved: true,
        createdAt: now,
        updatedAt: now,
      };
      await upsertUserAccount(account);
    } else if (account && !account.address && fallbackAddress) {
      account = await upsertUserAccount({
        ...account,
        address: fallbackAddress,
        location: account.location || fallbackAddress,
        updatedAt: new Date().toISOString(),
      });
    }

    if (!account) {
      return NextResponse.json(
        { ok: false, success: false, message: 'No account found for this email and role.' },
        { status: 404 }
      );
    }

    if (account.status !== 'approved' && account.role !== 'customer') {
      return NextResponse.json(
        {
          ok: false,
          success: false,
          message: `Your ${account.role.toUpperCase()} account is ${account.status}. Please wait for Admin approval.`,
        },
        { status: 403 }
      );
    }

    const safeUser = {
      id: account.id,
      role: account.role,
      name: account.fullName,
      email: account.email,
      mobile: account.phone,
      phone: account.phone,
      address: account.address || '',
      location: account.location || account.address || '',
      status: account.status,
      isApproved: account.isApproved,
    };

    const sessionPayload = {
      userId: account.id,
      role: account.role,
      name: account.fullName,
      email: account.email,
      phone: account.phone,
      status: account.status,
      isApproved: account.isApproved,
    };
    const token = createAuthToken(sessionPayload);
    const res = NextResponse.json({ ok: true, success: true, token, user: safeUser });
    attachSessionCookie(res, sessionPayload);
    return res;
  } catch (err: any) {
    return NextResponse.json(
      { ok: false, success: false, message: err?.message || 'OTP verification failed.' },
      { status: 500 }
    );
  }
}
