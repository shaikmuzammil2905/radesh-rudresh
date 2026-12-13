import { NextResponse } from 'next/server';
import crypto from 'crypto';
import { findUserAccountByIdentifier, upsertUserAccount } from '@/lib/db';
import { attachSessionCookie, createAuthToken, hashPassword } from '@/lib/serverAuth';

export const dynamic = 'force-dynamic';
export const revalidate = 0;

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const idToken = String(body.idToken || '').trim();
    const fallbackAddress = String(body.fallbackAddress || body.address || '').trim();

    if (!idToken) {
      return NextResponse.json(
        { ok: false, success: false, message: 'Google idToken is required.' },
        { status: 400 }
      );
    }

    // Verify Google ID token directly with Google tokeninfo endpoint
    const verifyRes = await fetch(
      `https://oauth2.googleapis.com/tokeninfo?id_token=${encodeURIComponent(idToken)}`
    );
    const tokenInfo = await verifyRes.json();

    if (!verifyRes.ok || !tokenInfo?.email) {
      return NextResponse.json(
        { ok: false, success: false, message: 'Invalid or expired Google token.' },
        { status: 401 }
      );
    }

    const expectedClientId = process.env.GOOGLE_CLIENT_ID;
    if (expectedClientId && tokenInfo.aud && tokenInfo.aud !== expectedClientId) {
      return NextResponse.json(
        { ok: false, success: false, message: 'Google token audience mismatch.' },
        { status: 401 }
      );
    }

    const email = String(tokenInfo.email).trim().toLowerCase();
    const fullName = String(tokenInfo.name || email.split('@')[0] || 'Google User').trim();
    const now = new Date().toISOString();

    let account = await findUserAccountByIdentifier(email, 'customer');
    if (!account) {
      account = {
        id: `cust-google-${Date.now()}`,
        role: 'customer',
        fullName,
        email,
        phone: '',
        address: fallbackAddress || undefined,
        location: fallbackAddress || undefined,
        passwordHash: hashPassword(crypto.randomBytes(24).toString('hex')),
        status: 'approved',
        isApproved: true,
        createdAt: now,
        updatedAt: now,
      };
      await upsertUserAccount(account);
    } else if (!account.address && fallbackAddress) {
      account = await upsertUserAccount({
        ...account,
        address: fallbackAddress,
        location: account.location || fallbackAddress,
        updatedAt: now,
      });
    }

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

    const res = NextResponse.json(
      { ok: true, success: true, token, user: safeUser },
      { headers: { 'Cache-Control': 'no-store, no-cache, must-revalidate' } }
    );
    attachSessionCookie(res, sessionPayload);
    return res;
  } catch (err: any) {
    return NextResponse.json(
      { ok: false, success: false, message: err?.message || 'Google authentication failed.' },
      { status: 500 }
    );
  }
}
