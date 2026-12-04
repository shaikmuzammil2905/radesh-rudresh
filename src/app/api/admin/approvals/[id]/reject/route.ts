import { NextResponse } from 'next/server';
import {
  getApplicationById,
  updateApplicationStatus,
  updateVendorStatus,
  updatePartnerStatus,
  getUserAccounts,
  upsertUserAccount,
  addApprovalHistory,
  addNotification,
  addAuditLog,
} from '@/lib/db';
import { getServerSession } from '@/lib/serverAuth';
import { publishRealtimeEvent } from '@/lib/realtime';

export const dynamic = 'force-dynamic';
export const revalidate = 0;

export async function POST(
  req: Request,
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
    const body = await req.json().catch(() => ({}));
    const reason = String(body.reason || 'Application did not meet KYC / verification requirements.').trim();

    const existingApp = await getApplicationById(id);
    if (!existingApp) {
      return NextResponse.json(
        { success: false, message: 'Application not found.' },
        { status: 404 }
      );
    }

    const updatedApp = await updateApplicationStatus(id, 'rejected', {
      rejectionReason: reason,
    });
    if (!updatedApp) {
      return NextResponse.json(
        { success: false, message: 'Unable to reject application.' },
        { status: 400 }
      );
    }

    const accounts = await getUserAccounts();
    const userAcc = accounts.find(
      (a) => a.applicationId === id || a.id === updatedApp.userId
    );
    if (userAcc) {
      await upsertUserAccount({
        ...userAcc,
        status: 'rejected',
        isApproved: false,
        rejectionReason: reason,
      });
    }

    if (updatedApp.applicantType === 'vendor') {
      await updateVendorStatus(id, 'Suspended', 'Rejected');
    } else {
      await updatePartnerStatus(id, 'Suspended');
    }

    await addApprovalHistory({
      applicationId: id,
      entityType: updatedApp.applicantType,
      adminId: session.userId,
      adminName: session.name || 'Super Admin',
      action: 'rejected',
      reason,
    });

    const eventName =
      updatedApp.applicantType === 'vendor' ? 'vendor.rejected' : 'worker.rejected';

    await addNotification({
      targetRole: updatedApp.applicantType,
      targetUserId: userAcc?.id || updatedApp.userId,
      eventType: eventName,
      title: 'Application Rejected',
      message: reason,
      referenceId: id,
    });

    await addAuditLog(
      `${updatedApp.applicantType.toUpperCase()}_REJECTED`,
      `Rejected ${updatedApp.fullName} (${id}): ${reason}`,
      session.name || 'Super Admin'
    );

    publishRealtimeEvent({
      event: eventName,
      entityType: updatedApp.applicantType,
      entityId: id,
      status: 'rejected',
      userId: userAcc?.id || updatedApp.userId,
      title: 'Application Rejected',
      message: `${updatedApp.fullName} was rejected: ${reason}`,
    });

    return NextResponse.json({
      success: true,
      status: 'rejected',
      application: updatedApp,
    });
  } catch (err: any) {
    return NextResponse.json(
      { success: false, message: err?.message || 'Rejection failed' },
      { status: 500 }
    );
  }
}
