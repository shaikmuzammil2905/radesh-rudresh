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
import { OrderStatus } from '@/types';
import { sendExpoPushNotification } from '@/lib/expoPush';

export const dynamic = 'force-dynamic';
export const revalidate = 0;

const ADMIN_TOKEN = 'radhesh-rudresh-authenticated-admin';

const ALLOWED_ORDER_STATUSES: OrderStatus[] = [
  'Placed',
  'Order Confirmed',
  'Confirmed',
  'Order Processing',
  'Preparing',
  'Getting Packed',
  'Packed',
  'Ready for Pickup',
  'Picked Up',
  'Order Dispatched',
  'Dispatched',
  'In Transit',
  'Coming Soon',
  'Coming Tomorrow',
  'Coming Today',
  'Coming Today Evening',
  'Arriving in 2 Days',
  'Out for Delivery',
  'Delivered',
  'Cancelled',
];

function isAdminRequest(req: Request): boolean {
  const header = req.headers.get('cookie') || '';
  return header.includes(`rr_admin_token=${ADMIN_TOKEN}`);
}

const NO_STORE_HEADERS = {
  'Cache-Control': 'no-store, no-cache, must-revalidate, proxy-revalidate',
};

export async function GET(req: Request) {
  try {
    const { searchParams } = new URL(req.url);
    const orderId = searchParams.get('id');

    if (orderId) {
      const order = await getOrderById(orderId);
      if (!order) {
        return NextResponse.json({ success: false, message: 'Order not found' }, { status: 404 });
      }
      return NextResponse.json({ success: true, order }, { headers: NO_STORE_HEADERS });
    }

    const orders = await getOrders();
    const bookings = await getBookings();
    return NextResponse.json(
      { success: true, orders: orders || [], bookings: bookings || [] },
      { headers: NO_STORE_HEADERS }
    );
  } catch (err: any) {
    return NextResponse.json({ success: false, message: err?.message }, { status: 500 });
  }
}

export async function POST(req: Request) {
  try {
    const body = await req.json();
    if (body.type === 'booking') {
      const saved = await saveBooking(body.booking);
      sendExpoPushNotification({
        title: 'Worker Booking Confirmed',
        body: `Your booking for ${saved?.workerName || 'Artisan'} (${saved?.category || 'Service'}) has been placed.`,
        type: 'booking',
        data: { referenceId: saved?.id },
      }).catch(() => {});
      try {
        revalidatePath('/admin/orders');
        revalidatePath('/admin/dashboard');
      } catch {}
      return NextResponse.json({ success: true, booking: saved });
    } else {
      const saved = await saveOrder(body.order);
      sendExpoPushNotification({
        title: 'Order Placed Successfully',
        body: `Order ${saved?.id || ''} for ₹${saved?.totalAmount?.toLocaleString('en-IN') || ''} has been received.`,
        type: 'order',
        data: { referenceId: saved?.id },
      }).catch(() => {});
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

    // Only Admin can update customer order tracking status, delivery dates, or GPS
    if (!isAdminRequest(req)) {
      return NextResponse.json(
        { success: false, message: 'Forbidden: Only Admin can update customer order status and tracking' },
        { status: 403 }
      );
    }

    // Handle live GPS driver location update
    if (body.action === 'gps' || body.driverLocation) {
      const coords = body.driverLocation || {
        latitude: body.latitude,
        longitude: body.longitude,
        accuracy: body.accuracy,
        active: body.active !== false,
      };

      const updated = await updateOrderLiveLocation(orderId, coords);
      if (!updated) {
        return NextResponse.json({ success: false, message: 'Order not found' }, { status: 404 });
      }
      return NextResponse.json({ success: true, order: updated }, { headers: NO_STORE_HEADERS });
    }

    if (!body.status || !ALLOWED_ORDER_STATUSES.includes(body.status)) {
      return NextResponse.json(
        { success: false, message: 'Invalid or unsupported order status' },
        { status: 400 }
      );
    }

    // If serverless container doesn't have the order yet and Admin sent orderFallback, hydrate first
    const existing = await getOrderById(orderId);
    if (!existing && body.orderFallback && body.orderFallback.id === orderId) {
      await saveOrder(body.orderFallback);
    }

    const updated = await updateOrderStatusAndSchedule(
      orderId,
      body.status,
      body.trackingStep || 1,
      body.scheduledDeliveryDate,
      body.scheduledDeliveryWeekday,
      body.scheduledDeliveryTime,
      body.deliveryNotes,
      body.updatedBy || 'Super Admin'
    );

    if (!updated) {
      return NextResponse.json({ success: false, message: 'Order not found' }, { status: 404 });
    }

    try {
      revalidatePath('/admin/orders');
      revalidatePath('/admin/dashboard');
    } catch {}

    sendExpoPushNotification({
      title: `Order ${updated.status}`,
      body: `Order ${updated.id} is now "${updated.status}".`,
      type: 'order',
      data: { referenceId: updated.id },
    }).catch(() => {});

    return NextResponse.json({ success: true, order: updated }, { headers: NO_STORE_HEADERS });
  } catch (err: any) {
    return NextResponse.json({ success: false, message: err?.message }, { status: 500 });
  }
}
