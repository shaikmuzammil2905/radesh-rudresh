import { NextResponse } from 'next/server';
import crypto from 'crypto';
import { OAuth2Client } from 'google-auth-library';
import { findUserAccountByIdentifier, upsertUserAccount } from '@/lib/db';
import { attachSessionCookie, createAuthToken, hashPassword, ServerUserRole } from '@/lib/serverAuth';

export const dynamic = 'force-dynamic';
export const revalidate = 0;

const DEFAULT_WEB_CLIENT_ID =
  '210912764180-p0fsqsvhtvut17oqbqrj6u745eh4s7v5.apps.googleusercontent.com';

const googleClient = new OAuth2Client(process.env.GOOGLE_CLIENT_ID || DEFAULT_WEB_CLIENT_ID);

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const idToken = String(body.idToken || '').trim();
    const requestedRole = (body.role || 'customer') as ServerUserRole;
    const fallbackAddress = String(body.fallbackAddress || body.address || '').trim();

    if (!idToken) {
      return NextResponse.json(
        { status: 'error', ok: false, success: false, message: 'Google idToken is required.' },
        { status: 400 }
      );
    }

    const audiences = [
      process.env.GOOGLE_CLIENT_ID || DEFAULT_WEB_CLIENT_ID,
      process.env.GOOGLE_ANDROID_CLIENT_ID,
      '210912764180-5ia9b6qi1q2u1l7areukefe7v19op3a3.apps.googleusercontent.com',
      '210912764180-rg0tk51rqfd9d2s0g4qkb1tqipuscjav.apps.googleusercontent.com',
    ].filter(Boolean) as string[];

    const ticket = await googleClient.verifyIdToken({
      idToken,
      audience: audiences,
    });
    const payload = ticket.getPayload();

    if (!payload?.email) {
      return NextResponse.json(
        { status: 'error', ok: false, success: false, message: 'Invalid Google token payload.' },
        { status: 401 }
      );
    }

    const email = String(payload.email).trim().toLowerCase();
    const fullName = String(payload.name || email.split('@')[0] || 'Google User').trim();
    const now = new Date().toISOString();

    let account = await findUserAccountByIdentifier(email, requestedRole);

    if (!account) {
      if (requestedRole !== 'customer') {
        return NextResponse.json(
          {
            status: 'not_registered',
            ok: false,
            success: false,
            prefill: { email, name: fullName },
            message: `No ${requestedRole} account found for ${email}. Please register first.`,
          },
          { status: 404 }
        );
      }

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
    } else {
      if (account.status === 'pending' || account.status === 'changes_requested') {
        return NextResponse.json(
          {
            status: 'pending_approval',
            ok: false,
            success: false,
            code: 'PENDING_APPROVAL',
            message: `Your ${account.role.toUpperCase()} registration is pending in Admin Centralized Approvals Hub.`,
          },
          { status: 403 }
        );
      }
      if (account.status === 'rejected' || account.status === 'suspended') {
        return NextResponse.json(
          {
            status: 'rejected',
            ok: false,
            success: false,
            code: 'REJECTED',
            message: account.rejectionReason || 'Your account was declined by Admin.',
          },
          { status: 403 }
        );
      }
      if (!account.address && fallbackAddress) {
        account = await upsertUserAccount({
          ...account,
          address: fallbackAddress,
          location: account.location || fallbackAddress,
          updatedAt: now,
        });
      }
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
      picture: payload.picture || '',
      googleId: payload.sub,
      status: account.status,
      isApproved: account.isApproved,
    };

    const res = NextResponse.json(
      { status: 'success', ok: true, success: true, token, user: safeUser },
      { headers: { 'Cache-Control': 'no-store, no-cache, must-revalidate' } }
    );
    attachSessionCookie(res, sessionPayload);
    return res;
  } catch (err: any) {
    return NextResponse.json(
      {
        status: 'error',
        ok: false,
        success: false,
        message: err?.message || 'Google token verification failed.',
      },
      { status: 401 }
    );
  }
}
