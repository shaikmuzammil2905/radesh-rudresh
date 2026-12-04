import { NextResponse } from 'next/server';
import {
  getApplicationById,
  updateApplicationStatus,
  updateVendorStatus,
  updatePartnerStatus,
  getUserAccounts,
  upsertUserAccount,
  saveWorker,
  addApprovalHistory,
  addNotification,
  addAuditLog,
} from '@/lib/db';
import { getServerSession } from '@/lib/serverAuth';
import { publishRealtimeEvent } from '@/lib/realtime';

export const dynamic = 'force-dynamic';
export const revalidate = 0;

export async function POST(
  _req: Request,
  { params }: { params: { id: string } }
) {
  const session = getServerSession();
  if (!session || session.role !== 'admin') {
    return NextResponse.json(
      { success: false, message: 'Admin authorization required.' },
      { status: 403 }
    );
  }

  try {
    const id = params.id;
    const existingApp = await getApplicationById(id);
    if (!existingApp) {
      return NextResponse.json(
        { success: false, message: 'Application not found.' },
        { status: 404 }
      );
    }

    const updatedApp = await updateApplicationStatus(id, 'approved', {
      approvedBy: session.name || session.userId,
    });

    if (!updatedApp) {
      return NextResponse.json(
        { success: false, message: 'Unable to approve application.' },
        { status: 400 }
      );
    }

    // Activate associated user account (no duplicate accounts)
    const accounts = await getUserAccounts();
    const userAcc = accounts.find(
      (a) => a.applicationId === id || a.id === updatedApp.userId
    );
    if (userAcc) {
      await upsertUserAccount({
        ...userAcc,
        status: 'approved',
        isApproved: true,
        approvedBy: session.name || session.userId,
        approvedAt: new Date().toISOString(),
        rejectionReason: undefined,
      });
    }

    // Sync vendors / partners + publish approved Worker to Storefront Artisans
    if (updatedApp.applicantType === 'vendor') {
      await updateVendorStatus(id, 'Active', 'Verified');
    } else {
      await updatePartnerStatus(id, 'Approved');
      await saveWorker({
        id,
        name: updatedApp.fullName,
        skill: updatedApp.applicationData?.skill || 'Tile & Marble Artisan',
        category: (updatedApp.applicationData?.category as any) || 'Marble Fitter',
        ratePerDay: Number(updatedApp.applicationData?.ratePerDay) || 850,
        ratePerHour: 150,
        rating: 4.9,
        reviewCount: 1,
        experienceYears: Number(updatedApp.applicationData?.experienceYears) || 3,
        completedJobs: 0,
        distanceKm: 2.0,
        isOnline: true,
        isAvailableNow: true,
        photo: '/assets/artisan_1.png',
        serviceArea: updatedApp.applicationData?.city || 'Hyderabad',
        verified: true,
        phone: updatedApp.phone,
        about: `Verified ${updatedApp.applicationData?.skill || 'Artisan'}`,
        portfolioImages: [],
      });
    }

    await addApprovalHistory({
      applicationId: id,
      entityType: updatedApp.applicantType,
      adminId: session.userId,
      adminName: session.name || 'Super Admin',
      action: 'approved',
    });

    const eventName =
      updatedApp.applicantType === 'vendor' ? 'vendor.approved' : 'worker.approved';

    await addNotification({
      targetRole: updatedApp.applicantType,
      targetUserId: userAcc?.id || updatedApp.userId,
      eventType: eventName,
      title: 'Application Approved!',
      message: `Your ${updatedApp.applicantType} account is now active. You can access your dashboard.`,
      referenceId: id,
    });

    await addAuditLog(
      `${updatedApp.applicantType.toUpperCase()}_APPROVED`,
      `Approved ${updatedApp.fullName} (${id})`,
      session.name || 'Super Admin'
    );

    publishRealtimeEvent({
      event: eventName,
      entityType: updatedApp.applicantType,
      entityId: id,
      status: 'approved',
      userId: userAcc?.id || updatedApp.userId,
      title: 'Application Approved',
      message: `${updatedApp.fullName} (${updatedApp.applicantType}) has been approved.`,
    });

    return NextResponse.json({
      success: true,
      status: 'approved',
      application: updatedApp,
    });
  } catch (err: any) {
    return NextResponse.json(
      { success: false, message: err?.message || 'Approval failed' },
      { status: 500 }
    );
  }
}
