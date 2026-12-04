import { NextResponse } from 'next/server';
import { saveVendor, getVendors, addAuditLog } from '@/lib/db';
import { Vendor } from '@/types';

export const dynamic = 'force-dynamic';
export const revalidate = 0;

export async function POST(req: Request) {
  try {
    const body = await req.json();
    
    if (!body.businessName && !body.name) {
      return NextResponse.json(
        { success: false, message: 'Business name or owner name is required' },
        { status: 400 }
      );
    }

    const newVendor: Vendor = {
      id: body.id || `vend-${Date.now()}`,
      name: body.name || body.ownerName || 'Vendor Partner',
      businessName: body.businessName || body.shopName || 'Rudresh Construction Supplies',
      businessType: body.businessType || 'Proprietorship',
      phone: body.phone || '+91 98490 29050',
      email: body.email || 'vendor@radheshrudresh.com',
      location: body.location || body.shopAddress || 'Hyderabad, TS',
      city: body.city || 'Hyderabad',
      state: body.state || 'Telangana',
      gstNumber: body.gstNumber || '36AAACR1234F1Z8',
      kycStatus: 'Pending',
      status: 'Pending',
      productsCount: body.productsCount || 24,
      totalSales: body.totalSales || 1284500,
      walletBalance: body.walletBalance || 475200,
      commissionRate: body.commissionRate || 8,
      joinedDate: new Date().toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }),
      kycDocUrl: body.gstDocUrl || body.tradeDocUrl || 'https://rudra-infra.s3.ap-south-2.amazonaws.com/kyc/vendor_doc.pdf',
    };

    const saved = await saveVendor(newVendor);
    await addAuditLog('VENDOR_REGISTRATION', `New vendor registered: ${saved.businessName} (${saved.id})`);

    const response = NextResponse.json({
      success: true,
      message: 'Vendor registered successfully and submitted for admin verification',
      vendor: saved,
    });

    response.cookies.set('rr_vendor_token', saved.id, {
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
