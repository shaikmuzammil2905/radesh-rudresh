import { NextResponse } from 'next/server';
import {
  getApplicationById,
  updateApplicationStatus,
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
    const requestedChanges = String(
      body.reason || body.requestedChanges || 'Please update your KYC details and resubmit.'
    ).trim();

    const existingApp = await getApplicationById(id);
    if (!existingApp) {
      return NextResponse.json(
        { success: false, message: 'Application not found.' },
        { status: 404 }
      );
    }

    const updatedApp = await updateApplicationStatus(id, 'changes_requested', {
      requestedChanges,
    });
    if (!updatedApp) {
      return NextResponse.json(
        { success: false, message: 'Unable to request changes.' },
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
        status: 'changes_requested',
        isApproved: false,
      });
    }

    await addApprovalHistory({
      applicationId: id,
      entityType: updatedApp.applicantType,
      adminId: session.userId,
      adminName: session.name || 'Super Admin',
      action: 'changes_requested',
      reason: requestedChanges,
    });

    const eventName =
      updatedApp.applicantType === 'vendor'
        ? 'vendor.changes_requested'
        : 'worker.changes_requested';

    await addNotification({
      targetRole: updatedApp.applicantType,
      targetUserId: userAcc?.id || updatedApp.userId,
      eventType: eventName,
      title: 'Changes Requested',
      message: requestedChanges,
      referenceId: id,
    });

    await addAuditLog(
      `${updatedApp.applicantType.toUpperCase()}_CHANGES_REQUESTED`,
      `Requested changes for ${updatedApp.fullName} (${id}): ${requestedChanges}`,
      session.name || 'Super Admin'
    );

    publishRealtimeEvent({
      event: eventName,
      entityType: updatedApp.applicantType,
      entityId: id,
      status: 'changes_requested',
      userId: userAcc?.id || updatedApp.userId,
      title: 'Changes Requested',
      message: requestedChanges,
    });

    return NextResponse.json({
      success: true,
      status: 'changes_requested',
      application: updatedApp,
    });
  } catch (err: any) {
    return NextResponse.json(
      { success: false, message: err?.message || 'Request changes failed' },
      { status: 500 }
    );
  }
}
