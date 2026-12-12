import { NextResponse } from 'next/server';
import { getServerSession } from '@/lib/serverAuth';
import { getUserAccounts } from '@/lib/db';

export const dynamic = 'force-dynamic';
export const revalidate = 0;

export async function GET(req: Request) {
  const session = getServerSession(req);
  if (!session) {
    return NextResponse.json(
      { success: false, authenticated: false, error: 'Authentication required' },
      { status: 401, headers: { 'Cache-Control': 'no-store' } }
    );
  }

  try {
    const accounts = await getUserAccounts();
    const account = accounts.find(
      (a) =>
        a.id === session.userId ||
        (session.email && a.email?.toLowerCase() === session.email.toLowerCase()) ||
        (session.phone && a.phone === session.phone)
    );

    const user = {
      id: account?.id || session.userId,
      role: account?.role || session.role,
      name: account?.fullName || session.name,
      email: account?.email || session.email || '',
      phone: account?.phone || session.phone || '',
      mobile: account?.phone || session.phone || '',
      address: account?.address || '',
      city: account?.city || '',
      pincode: account?.pincode || '',
      location: account?.location || account?.address || '',
      status: account?.status || session.status,
      isApproved: account?.isApproved ?? session.isApproved,
    };

    return NextResponse.json(
      { success: true, authenticated: true, user, profile: user },
      { headers: { 'Cache-Control': 'no-store, no-cache, must-revalidate' } }
    );
  } catch {
    const user = {
      id: session.userId,
      role: session.role,
      name: session.name,
      email: session.email || '',
      phone: session.phone || '',
      mobile: session.phone || '',
      address: '',
      city: '',
      pincode: '',
      location: '',
      status: session.status,
      isApproved: session.isApproved,
    };
    return NextResponse.json(
      { success: true, authenticated: true, user, profile: user },
      { headers: { 'Cache-Control': 'no-store, no-cache, must-revalidate' } }
    );
  }
}
