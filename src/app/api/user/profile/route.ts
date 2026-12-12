import { NextResponse } from 'next/server';
import { attachSessionCookie, getServerSession } from '@/lib/serverAuth';
import { getUserAccounts, upsertUserAccount } from '@/lib/db';

export const dynamic = 'force-dynamic';
export const revalidate = 0;

export async function GET(req: Request) {
  const session = getServerSession(req);
  if (!session) {
    return NextResponse.json(
      { success: false, error: 'Authentication required' },
      { status: 401, headers: { 'Cache-Control': 'no-store' } }
    );
  }

  const accounts = await getUserAccounts();
  const account = accounts.find(
    (a) =>
      a.id === session.userId ||
      (session.email && a.email?.toLowerCase() === session.email.toLowerCase()) ||
      (session.phone && a.phone === session.phone)
  );

  const profile = {
    id: account?.id || session.userId,
    role: account?.role || session.role,
    name: account?.fullName || session.name,
    email: account?.email || session.email || '',
    phone: account?.phone || session.phone || '',
    address: account?.address || '',
    city: account?.city || '',
    pincode: account?.pincode || '',
    location: account?.location || account?.address || '',
  };

  return NextResponse.json(
    { success: true, profile },
    { headers: { 'Cache-Control': 'no-store, no-cache, must-revalidate' } }
  );
}

export async function PUT(req: Request) {
  const session = getServerSession(req);
  if (!session) {
    return NextResponse.json(
      { success: false, error: 'Authentication required to update profile' },
      { status: 401, headers: { 'Cache-Control': 'no-store' } }
    );
  }

  try {
    const body = await req.json();
    const accounts = await getUserAccounts();
    const existing = accounts.find(
      (a) =>
        a.id === session.userId ||
        (session.email && a.email?.toLowerCase() === session.email.toLowerCase()) ||
        (session.phone && a.phone === session.phone)
    );

    const nextName = String(body.name || body.fullName || existing?.fullName || session.name || 'User').trim();
    const nextPhone = String(body.phone || existing?.phone || session.phone || '').trim();
    const nextAddress = String(body.address || body.deliveryAddress || body.location || existing?.address || '').trim();
    const nextCity = String(body.city || existing?.city || '').trim();
    const nextPincode = String(body.pincode || existing?.pincode || '').trim();
    const nextLocation = String(body.location || nextAddress || existing?.location || '').trim();

    const now = new Date().toISOString();
    const updated = await upsertUserAccount({
      id: existing?.id || session.userId,
      role: existing?.role || session.role,
      fullName: nextName,
      email: existing?.email || session.email,
      phone: nextPhone || undefined,
      address: nextAddress || undefined,
      city: nextCity || undefined,
      pincode: nextPincode || undefined,
      location: nextLocation || undefined,
      passwordHash: existing?.passwordHash || '',
      status: existing?.status || (session.status as any) || 'approved',
      isApproved: existing?.isApproved ?? session.isApproved,
      approvedBy: existing?.approvedBy,
      approvedAt: existing?.approvedAt,
      rejectionReason: existing?.rejectionReason,
      applicationId: existing?.applicationId,
      createdAt: existing?.createdAt || now,
      updatedAt: now,
    });

    const profile = {
      id: updated.id,
      role: updated.role,
      name: updated.fullName,
      email: updated.email || '',
      phone: updated.phone || '',
      address: updated.address || '',
      city: updated.city || '',
      pincode: updated.pincode || '',
      location: updated.location || updated.address || '',
    };

    const res = NextResponse.json(
      { success: true, profile },
      { headers: { 'Cache-Control': 'no-store, no-cache, must-revalidate' } }
    );

    attachSessionCookie(res, {
      userId: updated.id,
      role: updated.role,
      name: updated.fullName,
      email: updated.email,
      phone: updated.phone,
      status: updated.status,
      isApproved: updated.isApproved,
    });

    return res;
  } catch (err: any) {
    return NextResponse.json(
      { success: false, error: err?.message || 'Failed to update profile' },
      { status: 500 }
    );
  }
}
