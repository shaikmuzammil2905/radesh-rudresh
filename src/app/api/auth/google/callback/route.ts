import { NextRequest, NextResponse } from 'next/server';
import { findUserAccountByIdentifier, upsertUserAccount } from '@/lib/db';
import { attachSessionCookie, createAuthToken, hashPassword } from '@/lib/serverAuth';
import crypto from 'crypto';

export const dynamic = 'force-dynamic';

function resolvePublicOrigin(req: NextRequest): string {
  const proto = req.headers.get('x-forwarded-proto') || 'https';
  const host = req.headers.get('x-forwarded-host') || req.headers.get('host') || '';
  if (host && !host.includes('127.0.0.1') && !host.includes('localhost')) {
    return `${proto}://${host}`;
  }
  return process.env.NEXT_PUBLIC_SITE_URL || 'https://radeshrudresh.com';
}

export async function GET(req: NextRequest) {
  const origin = resolvePublicOrigin(req);
  const code = req.nextUrl.searchParams.get('code');
  const clientId = process.env.GOOGLE_CLIENT_ID;
  const clientSecret = process.env.GOOGLE_CLIENT_SECRET;

  if (!code || !clientId || !clientSecret) {
    return NextResponse.redirect(
      `${origin}/?authError=${encodeURIComponent('Google authentication failed or is not configured.')}`
    );
  }

  try {
    const tokenRes = await fetch('https://oauth2.googleapis.com/token', {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({
        code,
        client_id: clientId,
        client_secret: clientSecret,
        redirect_uri: `${origin}/api/auth/google/callback`,
        grant_type: 'authorization_code',
      }).toString(),
    });

    const tokenData = await tokenRes.json();
    if (!tokenRes.ok || !tokenData.access_token) {
      return NextResponse.redirect(
        `${origin}/?authError=${encodeURIComponent('Unable to exchange Google authorization code.')}`
      );
    }

    const userRes = await fetch('https://www.googleapis.com/oauth2/v2/userinfo', {
      headers: { Authorization: `Bearer ${tokenData.access_token}` },
    });
    const profile = await userRes.json();

    const email = String(profile.email || '').trim().toLowerCase();
    const fullName = String(profile.name || email.split('@')[0] || 'Google User').trim();

    if (!email) {
      return NextResponse.redirect(
        `${origin}/?authError=${encodeURIComponent('Google account did not return an email address.')}`
      );
    }

    let account = await findUserAccountByIdentifier(email, 'customer');
    const now = new Date().toISOString();

    if (!account) {
      account = {
        id: `cust-google-${Date.now()}`,
        role: 'customer',
        fullName,
        email,
        phone: '',
        passwordHash: hashPassword(crypto.randomBytes(24).toString('hex')),
        status: 'approved',
        isApproved: true,
        createdAt: now,
        updatedAt: now,
      };
      await upsertUserAccount(account);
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

    // Check if initiated from Mobile App deep link
    const stateParam = req.nextUrl.searchParams.get('state');
    if (stateParam) {
      try {
        const parsed = JSON.parse(Buffer.from(stateParam, 'base64url').toString('utf8'));
        const target = String(parsed?.mobileRedirect || '');
        if (target.startsWith('radheshrudi://') || target.startsWith('exp://')) {
          const mobileToken = createAuthToken(sessionPayload);
          const sep = target.includes('?') ? '&' : '?';
          return NextResponse.redirect(`${target}${sep}token=${encodeURIComponent(mobileToken)}`);
        }
      } catch {
        // ignore invalid state and fall back to web redirect
      }
    }

    const res = NextResponse.redirect(`${origin}/?login=google_success`);
    attachSessionCookie(res, sessionPayload);
    return res;
  } catch {
    return NextResponse.redirect(
      `${origin}/?authError=${encodeURIComponent('Unexpected error during Google sign-in.')}`
    );
  }
}
