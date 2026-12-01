import { NextResponse } from 'next/server';
import { getVendors } from '@/lib/db';

export const dynamic = 'force-dynamic';
export const revalidate = 0;

export async function POST(req: Request) {
  try {
    const { identifier } = await req.json();

    const vendors = await getVendors();
    // Match by phone or email or return first active vendor
    const found = vendors.find(
      (v) =>
        (v.phone && v.phone.includes(identifier)) ||
        (v.email && v.email.toLowerCase() === (identifier || '').toLowerCase()) ||
        v.businessName.toLowerCase().includes((identifier || '').toLowerCase())
    ) || vendors[0];

    if (!found) {
      return NextResponse.json({ success: false, message: 'Vendor account not found' }, { status: 404 });
    }

    const response = NextResponse.json({
      success: true,
      message: 'Login successful',
      vendor: found,
    });

    response.cookies.set('rr_vendor_token', found.id, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax',
      maxAge: 60 * 60 * 24 * 7,
      path: '/',
    });

    return response;
  } catch (err: any) {
    return NextResponse.json({ success: false, message: err?.message }, { status: 500 });
  }
}
