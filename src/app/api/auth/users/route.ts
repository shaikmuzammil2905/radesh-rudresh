import { NextResponse } from 'next/server';
import {
  AuthAccount,
  getStoredAuthAccounts,
  saveStoredAuthAccounts,
  normalizeIdentifier,
} from '@/lib/authIntegrity';
import { saveVendor, savePartner, updateVendorStatus, updatePartnerStatus } from '@/lib/db';

export const dynamic = 'force-dynamic';
export const revalidate = 0;

export async function GET() {
  try {
    const accounts = await getStoredAuthAccounts();
    return NextResponse.json({ ok: true, users: accounts });
  } catch (err: any) {
    return NextResponse.json({ ok: false, error: err?.message }, { status: 500 });
  }
}

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const accounts = await getStoredAuthAccounts();

    if (body.action === 'register' && body.user) {
      const u = body.user;
      const newAcc: AuthAccount = {
        id: u.id,
        role: u.role,
        name: u.name,
        email: u.email || (u.identifier?.includes('@') ? u.identifier : undefined),
        mobile: u.phone || u.rawIdentifier,
        password: u.password,
        status: u.status,
        isApproved: u.status === 'approved',
        createdAt: new Date().toISOString(),
        shopName: u.shopName || u.businessName,
        gstNumber: u.gstNumber,
        specialty: u.specialty,
        experienceYears: u.experienceYears,
        ratePerSqFt: u.ratePerSqFt,
      };
      const norm = normalizeIdentifier(u.identifier || '');
      const filtered = accounts.filter(
        (a) => !(a.role === newAcc.role && normalizeIdentifier(a.mobile || a.email || '') === norm)
      );
      await saveStoredAuthAccounts([newAcc, ...filtered]);

      if (u.role === 'vendor') {
        await saveVendor({
          id: u.id,
          name: u.name,
          businessName: u.businessName || u.shopName || u.name,
          businessType: 'Proprietorship',
          phone: u.phone || u.rawIdentifier,
          email: u.email || '',
          location: `${u.city || 'Hyderabad'}, TS`,
          city: u.city || 'Hyderabad',
          state: 'Telangana',
          gstNumber: u.gstNumber || 'Pending',
          kycStatus: 'Pending',
          status: 'Pending',
          productsCount: 0,
          totalSales: 0,
          walletBalance: 0,
          commissionRate: 8,
          joinedDate: u.submittedAt || new Date().toISOString(),
        });
      } else if (u.role === 'worker') {
        await savePartner({
          id: u.id,
          type: 'Worker',
          name: u.name,
          phone: u.phone || u.rawIdentifier,
          email: u.email || '',
          password: u.password,
          city: u.city || 'Hyderabad',
          serviceArea: u.city || 'Hyderabad',
          photo: '/assets/artisan_1.png',
          verified: false,
          isOnline: true,
          status: 'Pending',
          rating: 5.0,
          completedJobs: 0,
          totalEarnings: 0,
          createdAt: new Date().toISOString(),
          category: 'Mason',
          skill: u.specialty || 'Tile & Marble Artisan',
          ratePerDay: u.dailyRate || 800,
          ratePerHour: 150,
          experienceYears: u.experienceYears || 3,
        });
      }
      return NextResponse.json({ ok: true });
    }

    if (body.action === 'status' && body.userId && body.status) {
      const next = accounts.map((a) =>
        a.id === body.userId
          ? {
              ...a,
              status: body.status,
              isApproved: body.status === 'approved',
              approvedAt: body.status === 'approved' ? new Date().toISOString() : a.approvedAt,
            }
          : a
      );
      await saveStoredAuthAccounts(next);

      const target = next.find((a) => a.id === body.userId);
      if (target?.role === 'vendor') {
        await updateVendorStatus(
          body.userId,
          body.status === 'approved' ? 'Active' : 'Suspended',
          body.status === 'approved' ? 'Verified' : 'Rejected'
        );
      } else if (target?.role === 'worker') {
        await updatePartnerStatus(
          body.userId,
          body.status === 'approved' ? 'Approved' : 'Suspended'
        );
      }
      return NextResponse.json({ ok: true });
    }

    return NextResponse.json({ ok: false, error: 'Unsupported action' }, { status: 400 });
  } catch (err: any) {
    return NextResponse.json({ ok: false, error: err?.message }, { status: 500 });
  }
}
