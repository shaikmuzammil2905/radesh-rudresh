import { NextResponse } from 'next/server';
import crypto from 'crypto';
import { sendOtpEmail } from '@/lib/mailer';
import { checkRateLimit, signPurposeToken } from '@/lib/serverAuth';

export const dynamic = 'force-dynamic';

export async function POST(req: Request) {
  try {
    const ip = req.headers.get('x-forwarded-for') || 'local';
    if (!checkRateLimit(`otp-send:${ip}`, 10, 60_000)) {
      return NextResponse.json(
        { success: false, message: 'Too many OTP requests. Please wait a minute.' },
        { status: 429 }
      );
    }

    const body = await req.json();
    const email = String(body.email || '').trim().toLowerCase();
    const purpose = (body.purpose === 'signup' || body.purpose === 'login' ? body.purpose : 'verify') as
      | 'signup'
      | 'login'
      | 'verify';

    if (!email || !email.includes('@')) {
      return NextResponse.json(
        { success: false, message: 'A valid email address is required.' },
        { status: 400 }
      );
    }

    const otpCode = String(crypto.randomInt(100000, 999999));
    const otpHash = crypto.createHash('sha256').update(`${email}:${otpCode}`).digest('hex');

    const mailRes = await sendOtpEmail(email, otpCode, purpose);
    if (!mailRes.sent) {
      return NextResponse.json(
        { success: false, message: mailRes.error || 'Failed to send OTP email.' },
        { status: 500 }
      );
    }

    const otpToken = signPurposeToken({ email, otpHash, purpose }, 10 * 60_000);

    return NextResponse.json({
      success: true,
      message: `OTP sent to ${email}. Please check your inbox.`,
      otpToken,
    });
  } catch (err: any) {
    return NextResponse.json(
      { success: false, message: err?.message || 'Unable to send OTP.' },
      { status: 500 }
    );
  }
}
