import { NextResponse } from 'next/server';
import { getUserAccounts, upsertUserAccount } from '@/lib/db';
import { hashPassword, verifyPurposeToken } from '@/lib/serverAuth';

export const dynamic = 'force-dynamic';

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const token = String(body.token || '').trim();
    const newPassword = String(body.newPassword || '').trim();

    if (!token || newPassword.length < 6) {
      return NextResponse.json(
        { success: false, message: 'Valid reset token and a new password (min 6 characters) are required.' },
        { status: 400 }
      );
    }

    const payload = verifyPurposeToken<{
      userId: string;
      email: string;
      role: string;
      pwdFingerprint: string;
    }>(token);

    if (!payload) {
      return NextResponse.json(
        { success: false, message: 'Reset link is invalid or has expired. Please request a new one.' },
        { status: 400 }
      );
    }

    const accounts = await getUserAccounts();
    const account = accounts.find((a) => a.id === payload.userId);
    if (!account || account.passwordHash.slice(-12) !== payload.pwdFingerprint) {
      return NextResponse.json(
        { success: false, message: 'This reset link has already been used or is invalid.' },
        { status: 400 }
      );
    }

    await upsertUserAccount({
      ...account,
      passwordHash: hashPassword(newPassword),
      updatedAt: new Date().toISOString(),
    });

    return NextResponse.json({
      success: true,
      message: 'Password updated successfully! You can now sign in with your new password.',
    });
  } catch (err: any) {
    return NextResponse.json(
      { success: false, message: err?.message || 'Failed to reset password.' },
      { status: 500 }
    );
  }
}
