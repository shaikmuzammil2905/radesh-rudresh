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
  addNotification,
  getUserAccounts,
  upsertUserAccount,
} from '@/lib/db';
import { OrderStatus } from '@/types';
import { sendExpoPushNotification } from '@/lib/expoPush';
import { getServerSession } from '@/lib/serverAuth';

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

function normStr(val?: string | null): string {
  return (val || '').trim().toLowerCase();
}

function phoneMatches(a?: string | null, b?: string | null): boolean {
  const da = (a || '').replace(/\D/g, '');
  const db = (b || '').replace(/\D/g, '');
  if (da.length < 10 || db.length < 10) return false;
  return da.slice(-10) === db.slice(-10);
}

export async function GET(req: Request) {
  try {
    const session = getServerSession(req);
    if (!session) {
      return NextResponse.json(
        { success: false, message: 'Authentication required to view orders.', orders: [], bookings: [] },
        { status: 401, headers: NO_STORE_HEADERS }
      );
    }

    const { searchParams } = new URL(req.url);
    const orderId = searchParams.get('id');

    if (orderId) {
      const order = await getOrderById(orderId);
      if (!order) {
        return NextResponse.json({ success: false, message: 'Order not found' }, { status: 404 });
      }
      const isOwner =
        session.role === 'admin' ||
        (order as any).userId === session.userId ||
        (session.email && normStr((order as any).customerEmail) === normStr(session.email)) ||
        phoneMatches(order.customerPhone, session.phone);
      if (!isOwner) {
        return NextResponse.json({ success: false, message: 'Forbidden' }, { status: 403 });
      }
      return NextResponse.json({ success: true, order }, { headers: NO_STORE_HEADERS });
    }

    const [allOrders, allBookings] = await Promise.all([getOrders(), getBookings()]);

    if (session.role === 'admin') {
      return NextResponse.json(
        { success: true, orders: allOrders || [], bookings: allBookings || [] },
        { headers: NO_STORE_HEADERS }
      );
    }

    const scopedOrders = (allOrders || []).filter((o: any) => {
      if (session.role === 'vendor') {
        return Array.isArray(o.items) && o.items.some((it: any) => it.product?.vendorId === session.userId);
      }
      return (
        o.userId === session.userId ||
        (session.email && normStr(o.customerEmail) === normStr(session.email)) ||
        phoneMatches(o.customerPhone, session.phone)
      );
    });

    const scopedBookings = (allBookings || []).filter((b: any) => {
      if (session.role === 'worker') {
        return b.workerId === session.userId;
      }
      return (
        b.userId === session.userId ||
        (session.email && normStr(b.customerEmail) === normStr(session.email)) ||
        phoneMatches(b.customerPhone, session.phone)
      );
    });

    return NextResponse.json(
      { success: true, orders: scopedOrders, bookings: scopedBookings },
      { headers: NO_STORE_HEADERS }
    );
  } catch (err: any) {
    return NextResponse.json({ success: false, message: err?.message }, { status: 500 });
  }
}

export async function POST(req: Request) {
  try {
    const session = getServerSession(req);
    if (!session) {
      return NextResponse.json(
        { success: false, error: 'Authentication required to place an order', message: 'Please sign in before placing an order or booking.' },
        { status: 401 }
      );
    }

    const body = await req.json();

    // Sync customer name/phone/address to userAccounts when requested
    const shouldSaveToProfile = Boolean(
      body.saveToProfile || body.order?.saveToProfile || body.booking?.saveToProfile
    );
    if (shouldSaveToProfile) {
      try {
        const accounts = await getUserAccounts();
        const existing = accounts.find(
          (a) =>
            a.id === session.userId ||
            (session.email && a.email?.toLowerCase() === session.email.toLowerCase()) ||
            (session.phone && a.phone === session.phone)
        );
        const src = body.booking || body.order || body;
        const nextName = String(src?.customerName || existing?.fullName || session.name || '').trim();
        const nextPhone = String(src?.customerPhone || existing?.phone || session.phone || '').trim();
        const nextAddress = String(src?.siteAddress || src?.deliveryAddress || src?.address || existing?.address || '').trim();
        const now = new Date().toISOString();
        await upsertUserAccount({
          id: existing?.id || session.userId,
          role: existing?.role || session.role,
          fullName: nextName || existing?.fullName || session.name,
          email: existing?.email || session.email,
          phone: nextPhone || existing?.phone || session.phone,
          address: nextAddress || existing?.address,
          city: existing?.city,
          pincode: existing?.pincode,
          location: nextAddress || existing?.location,
          passwordHash: existing?.passwordHash || '',
          status: existing?.status || (session.status as any) || 'approved',
          isApproved: existing?.isApproved ?? session.isApproved,
          approvedBy: existing?.approvedBy,
          approvedAt: existing?.approvedAt,
          rejectionReason: existing?.rejectionReason,
          applicationId: existing?.applicationId,
          createdAt: existing?.createdAt || now,
          updatedAt: now,
        });
      } catch {
        // Do not block order placement if optional profile sync fails
      }
    }
    if (body.type === 'booking') {
      const bookingPayload = {
        ...body.booking,
        userId: session.userId,
        customerEmail: session.email,
        customerPhone: body.booking?.customerPhone || session.phone,
      };
      const saved = await saveBooking(bookingPayload);
      await addNotification({
        targetRole: 'customer',
        targetUserId: session.userId,
        eventType: 'booking.created',
        title: 'Worker Booking Confirmed',
        message: `Your booking for ${saved?.workerName || 'Artisan'} (${saved?.category || 'Service'}) has been placed.`,
        referenceId: saved?.id,
      });
      sendExpoPushNotification({
        title: 'Worker Booking Confirmed',
        body: `Your booking for ${saved?.workerName || 'Artisan'} (${saved?.category || 'Service'}) has been placed.`,
        type: 'booking',
        data: { referenceId: saved?.id, userId: session.userId },
      }).catch(() => {});
      try {
        revalidatePath('/admin/orders');
        revalidatePath('/admin/dashboard');
      } catch {}
      return NextResponse.json({ success: true, booking: saved });
    } else {
      const orderPayload = {
        ...body.order,
        userId: session.userId,
        customerEmail: session.email,
        customerPhone: body.order?.customerPhone || session.phone,
      };
      const saved = await saveOrder(orderPayload);
      await addNotification({
        targetRole: 'customer',
        targetUserId: session.userId,
        eventType: 'order.created',
        title: 'Order Placed Successfully',
        message: `Order ${saved?.id || ''} for ₹${saved?.totalAmount?.toLocaleString('en-IN') || ''} has been received.`,
        referenceId: saved?.id,
      });
      sendExpoPushNotification({
        title: 'Order Placed Successfully',
        body: `Order ${saved?.id || ''} for ₹${saved?.totalAmount?.toLocaleString('en-IN') || ''} has been received.`,
        type: 'order',
        data: { referenceId: saved?.id, userId: session.userId },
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
