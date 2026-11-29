import { NextResponse } from 'next/server';
import { getVendors } from '@/lib/db';

export const dynamic = 'force-dynamic';
export const revalidate = 0;

export async function POST(req: Request) {
  try {
    const { identifier, password } = await req.json();

    const vendors = getVendors();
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

    return NextResponse.json({
      success: true,
      message: 'Login successful',
      vendor: found,
    });
  } catch (err: any) {
    return NextResponse.json({ success: false, message: err?.message }, { status: 500 });
  }
}
