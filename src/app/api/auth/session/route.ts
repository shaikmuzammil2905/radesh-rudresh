import { NextResponse } from 'next/server';
import { getServerSession } from '@/lib/serverAuth';
import { getUserAccounts, getApplicationById } from '@/lib/db';

export const dynamic = 'force-dynamic';
export const revalidate = 0;

export async function GET() {
  const session = getServerSession();
  if (!session) {
    return NextResponse.json({ authenticated: false, user: null }, { status: 401 });
  }

  // Refresh live approval status from shared backend store
  const accounts = await getUserAccounts();
  const liveAccount = accounts.find((a) => a.id === session.userId);

  if (liveAccount) {
    const app = liveAccount.applicationId
      ? await getApplicationById(liveAccount.applicationId)
      : null;

    return NextResponse.json({
      authenticated: true,
      user: {
        id: liveAccount.id,
        role: liveAccount.role,
        name: liveAccount.fullName,
        email: liveAccount.email,
        phone: liveAccount.phone,
        status: liveAccount.status,
        isApproved: liveAccount.isApproved,
        rejectionReason: liveAccount.rejectionReason || app?.rejectionReason,
        requestedChanges: app?.requestedChanges,
        applicationId: liveAccount.applicationId,
        applicationData: app?.applicationData,
      },
    });
  }

  return NextResponse.json({
    authenticated: true,
    user: {
      id: session.userId,
      role: session.role,
      name: session.name,
      email: session.email,
      phone: session.phone,
      status: session.status,
      isApproved: session.isApproved,
    },
  });
}
