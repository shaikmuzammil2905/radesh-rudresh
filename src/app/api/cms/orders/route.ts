import { NextResponse } from 'next/server';
import { revalidatePath } from 'next/cache';
import {
  getOrders,
  getOrderById,
  saveOrder,
  getBookings,
  saveBooking,
  updateOrderStatusAndSchedule,
  updateOrderLiveLocation,
} from '@/lib/db';

export const dynamic = 'force-dynamic';
export const revalidate = 0;

export async function GET(req: Request) {
  try {
    const { searchParams } = new URL(req.url);
    const orderId = searchParams.get('id');

    if (orderId) {
      const order = getOrderById(orderId);
      if (!order) {
        return NextResponse.json({ success: false, message: 'Order not found' }, { status: 404 });
      }
      return NextResponse.json(
        { success: true, order },
        {
          headers: {
            'Cache-Control': 'no-store, no-cache, must-revalidate, proxy-revalidate',
          },
        }
      );
    }

    const orders = getOrders();
    const bookings = getBookings();
    return NextResponse.json(
      { success: true, orders: orders || [], bookings: bookings || [] },
      {
        headers: {
          'Cache-Control': 'no-store, no-cache, must-revalidate, proxy-revalidate',
        },
      }
    );
  } catch (err: any) {
    return NextResponse.json({ success: false, message: err?.message }, { status: 500 });
  }
}

export async function POST(req: Request) {
  try {
    const body = await req.json();
    if (body.type === 'booking') {
      const saved = saveBooking(body.booking);
      try {
        revalidatePath('/admin/orders');
        revalidatePath('/admin/dashboard');
      } catch {}
      return NextResponse.json({ success: true, booking: saved });
    } else {
      const saved = saveOrder(body.order);
      try {
        revalidatePath('/admin/orders');
        revalidatePath('/admin/dashboard');
      } catch {}
      return NextResponse.json({ success: true, order: saved });
    }
  } catch (err: any) {
    return NextResponse.json({ success: false, message: err?.message }, { status: 500 });
  }
}

export async function PATCH(req: Request) {
  try {
    const body = await req.json();
    const { orderId } = body;

    if (!orderId) {
      return NextResponse.json({ success: false, message: 'orderId is required' }, { status: 400 });
    }

    // Handle live GPS driver location update
    if (body.action === 'gps' || body.driverLocation) {
      const coords = body.driverLocation || {
        latitude: body.latitude,
        longitude: body.longitude,
        accuracy: body.accuracy,
        active: body.active !== false,
      };

      const updated = updateOrderLiveLocation(orderId, coords);
      if (!updated) {
        return NextResponse.json({ success: false, message: 'Order not found' }, { status: 404 });
      }
      return NextResponse.json({ success: true, order: updated });
    }

    // Handle status & delivery schedule update
    const updated = updateOrderStatusAndSchedule(orderId, {
      status: body.status,
      scheduledDeliveryDate: body.scheduledDeliveryDate,
      scheduledDeliveryWeekday: body.scheduledDeliveryWeekday,
      scheduledDeliveryTime: body.scheduledDeliveryTime,
      deliveryNotes: body.deliveryNotes,
      updatedBy: body.updatedBy || 'Admin',
      trackingStep: body.trackingStep,
    });

    if (!updated) {
      return NextResponse.json({ success: false, message: 'Order not found' }, { status: 404 });
    }

    try {
      revalidatePath('/admin/orders');
      revalidatePath('/admin/dashboard');
    } catch {}

    return NextResponse.json({ success: true, order: updated });
  } catch (err: any) {
    return NextResponse.json({ success: false, message: err?.message }, { status: 500 });
  }
}
