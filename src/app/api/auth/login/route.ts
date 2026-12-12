import { NextResponse } from 'next/server';
import {
  authenticateWithIntegrity,
  getMergedLiveAuthAccounts,
  UserRole,
} from '@/lib/authIntegrity';
import { findUserAccountByIdentifier, upsertUserAccount } from '@/lib/db';
import {
  verifyPassword,
  attachSessionCookie,
  createAuthToken,
  checkRateLimit,
  ServerUserRole,
} from '@/lib/serverAuth';

export const dynamic = 'force-dynamic';
export const revalidate = 0;

export async function POST(req: Request) {
  try {
    const ip = req.headers.get('x-forwarded-for') || 'local';
    if (!checkRateLimit(`login:${ip}`, 30, 60_000)) {
      return NextResponse.json(
        { ok: false, success: false, error: 'Too many login attempts. Please wait a minute.' },
        { status: 429 }
      );
    }

    const body = await req.json();

    // Support both unified { identifier, password, role } and legacy Admin { email, password }
    const identifier = String(body.identifier || body.email || body.phone || '').trim();
    const password = String(body.password || '');
    const selectedRole = (body.role || 'admin') as UserRole;
    const fallbackAddress = String(body.fallbackAddress || body.detectedAddress || body.address || '').trim();

    if (!identifier || !password) {
      return NextResponse.json(
        { ok: false, success: false, code: 'INVALID_INPUT', error: 'Mobile/Email and password are required.' },
        { status: 400 }
      );
    }

    // 1. Check persistent shared userAccounts table (S3 / Postgres)
    let dbAccount = await findUserAccountByIdentifier(identifier, selectedRole as ServerUserRole);
    if (dbAccount) {
      if (!verifyPassword(password, dbAccount.passwordHash)) {
        return NextResponse.json(
          { ok: false, success: false, code: 'INVALID_CREDENTIALS', error: 'Invalid credentials.' },
          { status: 401 }
        );
      }

      if (dbAccount.status === 'pending' || dbAccount.status === 'changes_requested') {
        return NextResponse.json(
          {
            ok: false,
            success: false,
            code: 'PENDING_APPROVAL',
            error: `Your ${dbAccount.role.toUpperCase()} registration is pending in Admin Centralized Approvals Hub.`,
            message: `Your ${dbAccount.role.toUpperCase()} registration is pending in Admin Centralized Approvals Hub.`,
          },
          { status: 403 }
        );
      }

      if (dbAccount.status === 'rejected' || dbAccount.status === 'suspended') {
        return NextResponse.json(
          {
            ok: false,
            success: false,
            code: 'REJECTED',
            error: dbAccount.rejectionReason || 'Your registration was declined by Admin.',
            message: dbAccount.rejectionReason || 'Your registration was declined by Admin.',
          },
          { status: 403 }
        );
      }

      if (!dbAccount.address && fallbackAddress) {
        try {
          dbAccount = await upsertUserAccount({
            ...dbAccount,
            address: fallbackAddress,
            location: dbAccount.location || fallbackAddress,
            updatedAt: new Date().toISOString(),
          });
        } catch {
          // ignore optional profile address backfill error
        }
      }

      const safeUser = {
        id: dbAccount.id,
        role: dbAccount.role,
        name: dbAccount.fullName,
        email: dbAccount.email,
        mobile: dbAccount.phone,
        phone: dbAccount.phone,
        address: dbAccount.address || '',
        city: dbAccount.city || '',
        pincode: dbAccount.pincode || '',
        location: dbAccount.location || dbAccount.address || '',
        status: dbAccount.status,
        isApproved: dbAccount.isApproved,
        applicationId: dbAccount.applicationId,
      };

      const sessionPayload = {
        userId: dbAccount.id,
        role: dbAccount.role,
        name: dbAccount.fullName,
        email: dbAccount.email,
        phone: dbAccount.phone,
        status: dbAccount.status,
        isApproved: dbAccount.isApproved,
      };
      const token = createAuthToken(sessionPayload);

      const response = NextResponse.json(
        { ok: true, success: true, token, user: safeUser },
        { headers: { 'Cache-Control': 'no-store, no-cache, must-revalidate' } }
      );
      attachSessionCookie(response, sessionPayload);
      if (dbAccount.role === 'vendor') {
        response.cookies.set('rr_vendor_token', dbAccount.applicationId || dbAccount.id, {
          httpOnly: true,
          secure: process.env.NODE_ENV === 'production',
          sameSite: 'lax',
          maxAge: 60 * 60 * 24 * 7,
          path: '/',
        });
      }
      return response;
    }

    // 2. Fallback to legacy / seeded authIntegrity accounts (including Admin)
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

    const fallbackPayload = {
      userId: result.user.id,
      role: result.user.role as ServerUserRole,
      name: result.user.name || 'User',
      email: result.user.email,
      phone: result.user.mobile,
      status: result.user.status || 'approved',
      isApproved: true,
    };
    const token = createAuthToken(fallbackPayload);

    const response = NextResponse.json(
      {
        ok: true,
        success: true,
        token,
        user: {
          ...result.user,
          phone: result.user.mobile,
          address: (result.user as any).address || '',
          city: (result.user as any).city || '',
          pincode: (result.user as any).pincode || '',
          location: (result.user as any).location || (result.user as any).address || '',
        },
      },
      { headers: { 'Cache-Control': 'no-store, no-cache, must-revalidate' } }
    );

    attachSessionCookie(response, fallbackPayload);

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
