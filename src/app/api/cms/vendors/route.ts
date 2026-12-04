import { NextResponse } from 'next/server';
import { revalidatePath } from 'next/cache';
import { getVendors, saveVendor, updateVendorStatus, deleteVendor } from '@/lib/db';
import { syncAuthAccountApproval } from '@/lib/authIntegrity';

export const dynamic = 'force-dynamic';
export const revalidate = 0;

export async function GET() {
  try {
    const vendors = await getVendors();
    return NextResponse.json(
      { success: true, vendors: vendors || [] },
      {
        headers: {
          'Cache-Control': 'no-store, no-cache, must-revalidate, proxy-revalidate',
        },
      }
    );
  } catch (err: any) {
    return NextResponse.json({ success: false, message: err.message }, { status: 500 });
  }
}

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const vendor = await saveVendor({
      ...body,
      id: body.id || `vend-${Date.now()}`,
      productsCount: body.productsCount || 0,
      totalSales: body.totalSales || 0,
      walletBalance: body.walletBalance || 0,
      commissionRate: body.commissionRate || 8,
      joinedDate: body.joinedDate || new Date().toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }),
    });
    return NextResponse.json({ success: true, vendor });
  } catch (err: any) {
    return NextResponse.json({ success: false, message: err.message }, { status: 500 });
  }
}

export async function PATCH(req: Request) {
  try {
    const { id, status, kycStatus } = await req.json();
    const updated = await updateVendorStatus(id, status, kycStatus);
    if (!updated) {
      return NextResponse.json({ success: false, message: 'Vendor not found' }, { status: 404 });
    }
    const isApproved = status === 'Active' || kycStatus === 'Approved' || kycStatus === 'Verified';
    await syncAuthAccountApproval(id, isApproved ? 'approved' : 'rejected');
    try {
      revalidatePath('/admin/approvals');
      revalidatePath('/admin/vendors');
    } catch {}
    return NextResponse.json({ success: true, vendor: updated });
  } catch (err: any) {
    return NextResponse.json({ success: false, message: err.message }, { status: 500 });
  }
}

export async function DELETE(req: Request) {
  try {
    const { searchParams } = new URL(req.url);
    const id = searchParams.get('id');
    if (!id) {
      return NextResponse.json({ success: false, message: 'Vendor ID required' }, { status: 400 });
    }
    const ok = await deleteVendor(id);
    return NextResponse.json({ success: ok });
  } catch (err: any) {
    return NextResponse.json({ success: false, message: err.message }, { status: 500 });
  }
}
