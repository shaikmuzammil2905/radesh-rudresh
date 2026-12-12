import { NextResponse } from 'next/server';
import { saveVendor, savePartner, addAuditLog, upsertUserAccount } from '@/lib/db';
import { attachSessionCookie, createAuthToken, hashPassword } from '@/lib/serverAuth';
import {
  AuthAccount,
  UserRole,
  normalizeIdentifier,
  getStoredAuthAccounts,
  saveStoredAuthAccounts,
} from '@/lib/authIntegrity';

export const dynamic = 'force-dynamic';
export const revalidate = 0;

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const role = (body.role || 'customer') as UserRole;
    const name = String(body.name || '').trim();
    const rawMobile = String(body.mobile || body.emailOrPhone || '').trim();
    const rawEmail = String(body.email || body.emailOrPhone || '').trim();
    const password = String(body.password || '').trim();

    if (!name || (!rawMobile && !rawEmail) || !password) {
      return NextResponse.json(
        { ok: false, success: false, error: 'Name, Mobile/Email, and Password are required.' },
        { status: 400 }
      );
    }

    if (role === 'admin') {
      return NextResponse.json(
        { ok: false, success: false, error: 'Admin accounts cannot be self-registered.' },
        { status: 403 }
      );
    }

    const existing = await getStoredAuthAccounts();
    const cleanId = normalizeIdentifier(rawEmail || rawMobile);
    const duplicate = existing.find(
      (a) =>
        a.role === role &&
        ((a.email && normalizeIdentifier(a.email) === cleanId) ||
          (a.mobile && normalizeIdentifier(a.mobile) === cleanId))
    );

    if (duplicate) {
      return NextResponse.json(
        { ok: false, success: false, error: 'An account with this mobile number or email already exists.' },
        { status: 400 }
      );
    }

    const detectedAddress = String(body.address || body.location || '').trim();
    const autoApprove = role === 'customer';
    const id = `${role}-${Date.now()}`;
    const newAccount: AuthAccount = {
      id,
      role,
      name,
      email: rawEmail.includes('@') ? normalizeIdentifier(rawEmail) : `${id}@radheshrudresh.com`,
      mobile: rawMobile,
      password,
      status: autoApprove ? 'approved' : 'pending',
      isApproved: autoApprove,
      createdAt: new Date().toISOString(),
      address: detectedAddress || undefined,
      shopName: body.shopName ? String(body.shopName).trim() : undefined,
      gstNumber: body.gstNumber ? String(body.gstNumber).trim() : undefined,
      specialty: body.specialty ? String(body.specialty).trim() : undefined,
      experienceYears: body.experienceYears ? Number(body.experienceYears) : undefined,
      ratePerSqFt: body.ratePerSqFt ? Number(body.ratePerSqFt) : undefined,
    };

    await saveStoredAuthAccounts([newAccount, ...existing]);

    const now = new Date().toISOString();
    await upsertUserAccount({
      id,
      role,
      fullName: name,
      email: newAccount.email,
      phone: rawMobile || undefined,
      address: detectedAddress || undefined,
      location: detectedAddress || undefined,
      passwordHash: hashPassword(password),
      status: autoApprove ? 'approved' : 'pending',
      isApproved: autoApprove,
      createdAt: now,
      updatedAt: now,
    });

    if (role === 'vendor') {
      await saveVendor({
        id,
        name,
        businessName: newAccount.shopName || name,
        businessType: 'Proprietorship',
        phone: rawMobile || rawEmail,
        email: newAccount.email || '',
        location: 'Hyderabad, TS',
        city: 'Hyderabad',
        state: 'Telangana',
        gstNumber: newAccount.gstNumber || 'Pending',
        kycStatus: 'Pending',
        status: 'Pending',
        productsCount: 0,
        totalSales: 0,
        walletBalance: 0,
        commissionRate: 8,
        joinedDate: new Date().toLocaleDateString('en-US', {
          month: 'short',
          day: 'numeric',
          year: 'numeric',
        }),
      });
      await addAuditLog('VENDOR_SIGNUP', `Vendor signup pending approval: ${newAccount.shopName || name} (${id})`);
    } else if (role === 'worker') {
      await savePartner({
        id,
        type: 'Worker',
        name,
        phone: rawMobile || rawEmail,
        email: newAccount.email || '',
        password,
        city: 'Hyderabad',
        serviceArea: 'Hyderabad & Secunderabad',
        photo: '/assets/artisan_1.png',
        verified: false,
        isOnline: true,
        status: 'Pending',
        rating: 5.0,
        completedJobs: 0,
        totalEarnings: 0,
        createdAt: newAccount.createdAt || new Date().toISOString(),
        category: 'Mason',
        serviceCategory: newAccount.specialty || 'Tile & Marble Fitter',
        skill: newAccount.specialty || 'Tile & Marble Fitter',
        dailyRate: (newAccount.ratePerSqFt || 45) * 20,
        ratePerDay: (newAccount.ratePerSqFt || 45) * 20,
        ratePerHour: 150,
        experienceYears: newAccount.experienceYears || 3,
      });
      await addAuditLog('WORKER_SIGNUP', `Worker signup pending approval: ${name} (${id})`);
    }

    const { password: _pw, ...safeUser } = newAccount;
    const sessionPayload = {
      userId: id,
      role,
      name,
      email: newAccount.email,
      phone: rawMobile || undefined,
      status: autoApprove ? 'approved' : 'pending',
      isApproved: autoApprove,
    };
    const token = autoApprove ? createAuthToken(sessionPayload) : undefined;
    const res = NextResponse.json(
      { ok: true, success: true, token, user: safeUser, pendingApproval: !autoApprove },
      { headers: { 'Cache-Control': 'no-store, no-cache, must-revalidate' } }
    );
    if (autoApprove) {
      attachSessionCookie(res, sessionPayload);
    }
    return res;
  } catch (err: any) {
    return NextResponse.json(
      { ok: false, success: false, error: err?.message || 'Registration failed' },
      { status: 500 }
    );
  }
}
