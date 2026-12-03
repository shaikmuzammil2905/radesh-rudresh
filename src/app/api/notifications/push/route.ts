import { NextResponse } from 'next/server';
import {
  getRegisteredExpoTokens,
  registerExpoPushToken,
  getBroadcastNotifications,
  sendExpoPushNotification,
} from '@/lib/expoPush';

export const dynamic = 'force-dynamic';
export const revalidate = 0;

export async function GET() {
  try {
    const [tokens, notifications] = await Promise.all([
      getRegisteredExpoTokens(),
      getBroadcastNotifications(),
    ]);
    return NextResponse.json({
      success: true,
      registeredDevices: tokens.length,
      notifications,
    });
  } catch (err: any) {
    return NextResponse.json({ success: false, message: err?.message }, { status: 500 });
  }
}

export async function POST(req: Request) {
  try {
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
