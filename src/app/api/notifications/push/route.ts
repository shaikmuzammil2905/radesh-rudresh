import { NextResponse } from 'next/server';
import {
  getRegisteredExpoTokens,
  registerExpoPushToken,
  sendExpoPushNotification,
} from '@/lib/expoPush';
import { getNotifications } from '@/lib/db';
import { getServerSession } from '@/lib/serverAuth';

export const dynamic = 'force-dynamic';
export const revalidate = 0;

export async function GET() {
  try {
    const session = getServerSession();
    if (!session) {
      return NextResponse.json(
        { success: false, message: 'Authentication required.', notifications: [] },
        { status: 401 }
      );
    }

    const notifications = await getNotifications({
      targetRole: session.role,
      targetUserId: session.role === 'admin' ? undefined : session.userId,
    });

    return NextResponse.json({
      success: true,
      notifications: notifications.map((n) => ({
        id: n.id,
        title: n.title,
        message: n.message,
        type: n.eventType.includes('booking')
          ? 'booking'
          : n.eventType.includes('order')
          ? 'order'
          : 'system',
        timestamp: n.createdAt,
        referenceId: n.referenceId,
        read: n.read,
      })),
    });
  } catch (err: any) {
    return NextResponse.json({ success: false, message: err?.message }, { status: 500 });
  }
}

export async function POST(req: Request) {
  try {
    const session = getServerSession();
    if (!session) {
      return NextResponse.json(
        { success: false, message: 'Authentication required.' },
        { status: 401 }
      );
    }

    const body = await req.json();
    const action = body.action || (body.token ? 'register' : 'send');

    if (action === 'register') {
      if (!body.token || typeof body.token !== 'string') {
        return NextResponse.json(
          { success: false, message: 'Expo push token is required' },
          { status: 400 }
        );
      }
      const tokens = await registerExpoPushToken({
        token: body.token,
        platform: body.platform,
        deviceName: body.deviceName,
        updatedAt: new Date().toISOString(),
      });
      return NextResponse.json({
        success: true,
        registeredDevices: tokens.length,
      });
    }

    if (session.role !== 'admin') {
      return NextResponse.json(
        { success: false, message: 'Only Admin can send push notifications.' },
        { status: 403 }
      );
    }

    if (!body.title || !body.body) {
      return NextResponse.json(
        { success: false, message: 'title and body are required' },
        { status: 400 }
      );
    }

    const result = await sendExpoPushNotification({
      title: body.title,
      body: body.body,
      type: body.type || 'system',
      data: body.data || {},
      to: body.to,
    });

    return NextResponse.json({
      success: true,
      ...result,
    });
  } catch (err: any) {
    return NextResponse.json({ success: false, message: err?.message }, { status: 500 });
  }
}
