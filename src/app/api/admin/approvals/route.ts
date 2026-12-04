import { NextResponse } from 'next/server';
import {
  getApplications,
  getProducts,
  getApprovalHistory,
  getNotifications,
} from '@/lib/db';
import { getServerSession } from '@/lib/serverAuth';

export const dynamic = 'force-dynamic';
export const revalidate = 0;

export async function GET(req: Request) {
  const session = getServerSession();
  if (!session || session.role !== 'admin') {
    return NextResponse.json(
      { success: false, message: 'Admin authorization required.' },
      { status: 403 }
    );
  }

  try {
    const { searchParams } = new URL(req.url);
    const statusFilter = (searchParams.get('status') || 'pending').toLowerCase();
    const search = (searchParams.get('search') || '').trim().toLowerCase();
    const page = Math.max(1, parseInt(searchParams.get('page') || '1', 10));
    const limit = Math.min(100, Math.max(1, parseInt(searchParams.get('limit') || '25', 10)));

    const [allApps, allProducts, history, notifications] = await Promise.all([
      getApplications(),
      getProducts(),
      getApprovalHistory(),
      getNotifications({ targetRole: 'admin' }),
    ]);

    const allVendors = allApps.filter((a) => a.applicantType === 'vendor');
    const allWorkers = allApps.filter((a) => a.applicantType === 'worker');

    const mapProductStatus = (p: any) => {
      const s = String(p.approvalStatus || '').toLowerCase();
      if (s === 'published' || s === 'approved' || p.published === true) return 'approved';
      if (s === 'rejected') return 'rejected';
      if (s === 'changes requested') return 'changes_requested';
      return 'pending';
    };

    const vendorProducts = allProducts.filter(
      (p) => Boolean(p.vendorId) || (p.approvalStatus && p.approvalStatus !== 'Published')
    );

    const counts = {
      totalVendors: allVendors.length,
      pendingVendors: allVendors.filter((v) => v.status === 'pending' || v.status === 'changes_requested').length,
      approvedVendors: allVendors.filter((v) => v.status === 'approved').length,
      rejectedVendors: allVendors.filter((v) => v.status === 'rejected').length,
      totalWorkers: allWorkers.length,
      pendingWorkers: allWorkers.filter((w) => w.status === 'pending' || w.status === 'changes_requested').length,
      approvedWorkers: allWorkers.filter((w) => w.status === 'approved').length,
      rejectedWorkers: allWorkers.filter((w) => w.status === 'rejected').length,
      totalProducts: vendorProducts.length,
      pendingProducts: vendorProducts.filter((p) => mapProductStatus(p) === 'pending' || mapProductStatus(p) === 'changes_requested').length,
      approvedProducts: vendorProducts.filter((p) => mapProductStatus(p) === 'approved').length,
      rejectedProducts: vendorProducts.filter((p) => mapProductStatus(p) === 'rejected').length,
    };

    const filterApp = (list: typeof allApps) =>
      list.filter((item) => {
        const matchesStatus =
          statusFilter === 'all' ||
          item.status === statusFilter ||
          (statusFilter === 'pending' && item.status === 'changes_requested');
        const matchesSearch =
          !search ||
          item.fullName.toLowerCase().includes(search) ||
          item.email.toLowerCase().includes(search) ||
          item.phone.toLowerCase().includes(search) ||
          String(item.applicationData?.businessName || '').toLowerCase().includes(search) ||
          String(item.applicationData?.category || '').toLowerCase().includes(search);
        return matchesStatus && matchesSearch;
      });

    const filteredVendors = filterApp(allVendors);
    const filteredWorkers = filterApp(allWorkers);
    const filteredProducts = vendorProducts.filter((p) => {
      const norm = mapProductStatus(p);
      const matchesStatus =
        statusFilter === 'all' ||
        norm === statusFilter ||
        (statusFilter === 'pending' && norm === 'changes_requested');
      const matchesSearch =
        !search ||
        p.name.toLowerCase().includes(search) ||
        String(p.vendorName || '').toLowerCase().includes(search) ||
        String(p.category || '').toLowerCase().includes(search);
      return matchesStatus && matchesSearch;
    });

    const start = (page - 1) * limit;

    return NextResponse.json({
      success: true,
      counts,
      vendors: filteredVendors.slice(start, start + limit),
      workers: filteredWorkers.slice(start, start + limit),
      products: filteredProducts.slice(start, start + limit),
      totalFiltered: {
        vendors: filteredVendors.length,
        workers: filteredWorkers.length,
        products: filteredProducts.length,
      },
      history: history.slice(0, 50),
      notifications: notifications.slice(0, 20),
    });
  } catch (err: any) {
    return NextResponse.json(
      { success: false, message: err?.message || 'Failed to load approvals' },
      { status: 500 }
    );
  }
}
