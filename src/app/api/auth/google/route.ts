import { NextRequest, NextResponse } from 'next/server';

export const dynamic = 'force-dynamic';

export async function GET(req: NextRequest) {
  const clientId = process.env.GOOGLE_CLIENT_ID;
  const origin = req.nextUrl.origin;

  if (!clientId) {
    return NextResponse.redirect(
      `${origin}/?authError=${encodeURIComponent(
        'Google Sign-In requires GOOGLE_CLIENT_ID and GOOGLE_CLIENT_SECRET in environment variables.'
      )}`
    );
  }

  const redirectUri = `${origin}/api/auth/google/callback`;
  const platform = req.nextUrl.searchParams.get('platform');
  const rawScheme = req.nextUrl.searchParams.get('redirect_scheme') || 'radheshrudi://auth';
  const safeMobileRedirect =
    platform === 'mobile' && (rawScheme.startsWith('radheshrudi://') || rawScheme.startsWith('exp://'))
      ? rawScheme
      : '';
  const state = safeMobileRedirect
    ? Buffer.from(JSON.stringify({ mobileRedirect: safeMobileRedirect })).toString('base64url')
    : '';

  const params = new URLSearchParams({
    client_id: clientId,
    redirect_uri: redirectUri,
    response_type: 'code',
    scope: 'openid email profile',
    access_type: 'offline',
    prompt: 'select_account',
    ...(state ? { state } : {}),
  });

  return NextResponse.redirect(
    `https://accounts.google.com/o/oauth2/v2/auth?${params.toString()}`
  );
}
