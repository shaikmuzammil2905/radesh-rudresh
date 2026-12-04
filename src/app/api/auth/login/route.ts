import { NextResponse } from 'next/server';
import {
  authenticateWithIntegrity,
  getMergedLiveAuthAccounts,
  UserRole,
} from '@/lib/authIntegrity';

export const dynamic = 'force-dynamic';
export const revalidate = 0;

export async function POST(req: Request) {
  try {
    const body = await req.json();

    // Support both unified { identifier, password, role } and legacy Admin { email, password }
    const identifier = String(body.identifier || body.email || '').trim();
    const password = String(body.password || '');
    const selectedRole = (body.role || 'admin') as UserRole;

    const accounts = await getMergedLiveAuthAccounts();
    const result = authenticateWithIntegrity({
      identifier,
      password,
      selectedRole,
      accounts,
    });

    if (!result.ok || !result.user) {
      const status =
        result.code === 'PENDING_APPROVAL' || result.code === 'REJECTED'
          ? 403
          : result.code === 'INVALID_INPUT'
          ? 400
          : 401;
      return NextResponse.json(
        {
          ok: false,
          success: false,
          code: result.code,
          error: result.message,
          message: result.message,
        },
        {
          status,
          headers: { 'Cache-Control': 'no-store, no-cache, must-revalidate' },
        }
      );
    }

    const response = NextResponse.json(
      {
        ok: true,
        success: true,
        user: result.user,
      },
      { headers: { 'Cache-Control': 'no-store, no-cache, must-revalidate' } }
    );

    if (result.user.role === 'admin') {
      response.cookies.set('rr_admin_token', 'radhesh-rudresh-authenticated-admin', {
        httpOnly: true,
        secure: process.env.NODE_ENV === 'production',
        sameSite: 'lax',
        maxAge: 60 * 60 * 24 * 7,
        path: '/',
      });
    } else if (result.user.role === 'vendor') {
      response.cookies.set('rr_vendor_token', result.user.id, {
        httpOnly: true,
        secure: process.env.NODE_ENV === 'production',
        sameSite: 'lax',
        maxAge: 60 * 60 * 24 * 7,
        path: '/',
      });
    }

    return response;
  } catch (err: any) {
    return NextResponse.json(
      { ok: false, success: false, error: err?.message || 'Server error', message: err?.message || 'Server error' },
      { status: 500 }
    );
  }
}
