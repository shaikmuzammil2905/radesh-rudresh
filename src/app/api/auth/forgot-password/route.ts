import { NextRequest, NextResponse } from 'next/server';
import { findUserAccountByIdentifier } from '@/lib/db';
import { sendPasswordResetEmail } from '@/lib/mailer';
import { checkRateLimit, ServerUserRole, signPurposeToken } from '@/lib/serverAuth';

export const dynamic = 'force-dynamic';

export async function POST(req: NextRequest) {
  try {
    const ip = req.headers.get('x-forwarded-for') || 'local';
    if (!checkRateLimit(`forgot-pwd:${ip}`, 10, 60_000)) {
      return NextResponse.json(
        { success: false, message: 'Too many requests. Please wait a minute.' },
        { status: 429 }
      );
    }

    const body = await req.json();
    const email = String(body.email || '').trim().toLowerCase();
    const role = body.role ? (String(body.role).toLowerCase() as ServerUserRole) : undefined;

    if (!email || !email.includes('@')) {
      return NextResponse.json(
        { success: false, message: 'Please enter a valid email address.' },
        { status: 400 }
      );
    }

    const account = await findUserAccountByIdentifier(email, role);
    if (account && account.email) {
      const resetToken = signPurposeToken(
        {
          userId: account.id,
          email: account.email.toLowerCase(),
          role: account.role,
          pwdFingerprint: account.passwordHash.slice(-12),
        },
        15 * 60_000
      );

      const resetUrl = `${req.nextUrl.origin}/reset-password?token=${encodeURIComponent(resetToken)}`;
      const mailRes = await sendPasswordResetEmail(account.email, resetUrl);
      if (!mailRes.sent) {
        return NextResponse.json(
          { success: false, message: mailRes.error || 'Failed to send password reset email.' },
          { status: 500 }
        );
      }
    }

    return NextResponse.json({
      success: true,
      message: 'If an account is registered with that email, a password reset link has been sent to your inbox.',
    });
  } catch (err: any) {
    return NextResponse.json(
      { success: false, message: err?.message || 'Unable to process forgot password request.' },
      { status: 500 }
    );
  }
}
