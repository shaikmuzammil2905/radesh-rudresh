'use client';

import React, { useEffect, useState, useRef, useMemo } from 'react';
import { useSearchParams } from 'next/navigation';
import { AdminHeader } from '@/components/admin/AdminHeader';
import { ProductOrder, WorkerBooking, OrderStatus } from '@/types';
import { OrderDeliveryMap } from '@/components/admin/OrderDeliveryMap';
import {
  ShoppingBag,
  Users,
  MapPin,
  Phone,
  CheckCircle,
  Clock,
  Search,
  Filter,
  Calendar,
  Truck,
  Package,
  Navigation,
  Eye,
  X,
  Check,
  AlertCircle,
  Volume2,
  RefreshCw,
  CreditCard,
  Building2,
  Send,
  Radio,
  ChevronRight,
  ShieldCheck,
  Clock4,
  ExternalLink,
} from 'lucide-react';

const ORDER_STATUS_TABS: { label: string; value: string; badgeColor: string }[] = [
  { label: 'All Orders', value: 'all', badgeColor: 'bg-slate-100 text-slate-700' },
  { label: 'New Orders', value: 'Placed', badgeColor: 'bg-rose-50 text-rose-700 border-rose-200' },
  { label: 'Confirmed', value: 'Confirmed', badgeColor: 'bg-blue-50 text-blue-700 border-blue-200' },
  { label: 'Preparing', value: 'Preparing', badgeColor: 'bg-amber-50 text-amber-700 border-amber-200' },
  { label: 'Ready for Pickup', value: 'Ready for Pickup', badgeColor: 'bg-purple-50 text-purple-700 border-purple-200' },
  { label: 'Picked Up', value: 'Picked Up', badgeColor: 'bg-indigo-50 text-indigo-700 border-indigo-200' },
  { label: 'Out for Delivery', value: 'Out for Delivery', badgeColor: 'bg-orange-50 text-orange-700 border-orange-200' },
  { label: 'Delivered', value: 'Delivered', badgeColor: 'bg-emerald-50 text-emerald-700 border-emerald-200' },
  { label: 'Cancelled', value: 'Cancelled', badgeColor: 'bg-red-50 text-red-700 border-red-200' },
];

const TIME_SLOTS = [
  'Morning (9:00 AM – 12:00 PM)',
  'Afternoon (12:00 PM – 4:00 PM)',
  'Evening (4:00 PM – 8:00 PM)',
  'Today Evening',
  '9:00 AM – 11:00 AM',
  '11:00 AM – 1:00 PM',
  '1:00 PM – 3:00 PM',
  '3:00 PM – 5:00 PM',
  '5:00 PM – 7:00 PM',
  'Full Day (9:00 AM – 6:00 PM)',
];

const CONTROLLED_ORDER_STATUSES: OrderStatus[] = [
  'Order Confirmed',
  'Order Processing',
  'Getting Packed',
  'Packed',
  'Order Dispatched',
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

const STATUS_MESSAGE_PRESETS = [
  'Your order has been confirmed and is being processed.',
  'Your order is currently being packed.',
  'Your order has been dispatched and is on the way.',
  'Your order is currently in transit.',
  'Your order will arrive tomorrow.',
  'Your order is expected to arrive today evening.',
  'Your order has been delivered successfully.',
];

function AdminOrdersContent() {
  const searchParams = useSearchParams();
  const initialStatusFilter = searchParams.get('status') || 'all';

  const [mainTab, setMainTab] = useState<'orders' | 'bookings'>('orders');
  const [selectedStatusTab, setSelectedStatusTab] = useState<string>(initialStatusFilter);
  const [orders, setOrders] = useState<ProductOrder[]>([]);
  const [bookings, setBookings] = useState<WorkerBooking[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [selectedOrder, setSelectedOrder] = useState<ProductOrder | null>(null);

  // Delivery Scheduling & Status Update Modal State
  const [isScheduling, setIsScheduling] = useState<boolean>(false);
  const [scheduleStatus, setScheduleStatus] = useState<OrderStatus>('Order Confirmed');
  const [scheduleDate, setScheduleDate] = useState<string>('');
  const [scheduleTimeSlot, setScheduleTimeSlot] = useState<string>(TIME_SLOTS[0]);
  const [scheduleNotes, setScheduleNotes] = useState<string>('');
  const [isUpdatingStatus, setIsUpdatingStatus] = useState<boolean>(false);

  // Live GPS Tracking State
  const [isGpsTrackingActive, setIsGpsTrackingActive] = useState<boolean>(false);
  const [watchId, setWatchId] = useState<number | null>(null);
  const [gpsError, setGpsError] = useState<string | null>(null);

  // Audio Notification Reference
  const prevOrderCountRef = useRef<number>(0);
  const audioContextRef = useRef<AudioContext | null>(null);

  // Play audio chime when a new order arrives
  const playNewOrderChime = () => {
    try {
      if (!audioContextRef.current) {
        audioContextRef.current = new (window.AudioContext || (window as any).webkitAudioContext)();
      }
      const ctx = audioContextRef.current;
      if (ctx.state === 'suspended') {
        ctx.resume();
      }
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(587.33, ctx.currentTime); // D5
      osc.frequency.setValueAtTime(880, ctx.currentTime + 0.12); // A5
      gain.gain.setValueAtTime(0.2, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.4);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start();
      osc.stop(ctx.currentTime + 0.4);
    } catch {}
  };

  // Fetch orders with periodic polling for real-time live synchronization
  const fetchOrdersData = async (isBackground = false) => {
    try {
      if (!isBackground) setIsLoading(true);
      const res = await fetch('/api/cms/orders');
      if (res.ok) {
        const data = await res.json();
        const incomingOrders: ProductOrder[] = data.orders || [];
        const incomingBookings: WorkerBooking[] = data.bookings || [];

        // Check if new orders were placed
        if (
          prevOrderCountRef.current > 0 &&
          incomingOrders.length > prevOrderCountRef.current
        ) {
          playNewOrderChime();
        }
        prevOrderCountRef.current = incomingOrders.length;

        setOrders(incomingOrders);
        setBookings(incomingBookings);

        // Keep selectedOrder in sync
        if (selectedOrder) {
          const fresh = incomingOrders.find((o) => o.id === selectedOrder.id);
          if (fresh) setSelectedOrder(fresh);
        }
      }
    } catch (err) {
      console.error('Error fetching orders:', err);
    } finally {
      if (!isBackground) setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchOrdersData();
    // Auto-polling interval: 4 seconds for live sync without page reload
    const interval = setInterval(() => {
      fetchOrdersData(true);
    }, 4000);
    return () => clearInterval(interval);
  }, []);

  // Calculate Weekday automatically from Date
  const calculatedWeekday = useMemo(() => {
    if (!scheduleDate) return '';
    try {
      const parsed = new Date(scheduleDate + 'T00:00:00');
      return parsed.toLocaleDateString('en-US', { weekday: 'long' });
    } catch {
      return '';
    }
  }, [scheduleDate]);

  // Handle Order Status & Delivery Schedule Update
  const handleUpdateOrderStatus = async (
    orderId: string,
    newStatus: OrderStatus,
    scheduleDetails?: {
      date?: string;
      weekday?: string;
      time?: string;
      notes?: string;
    }
  ) => {
    setIsUpdatingStatus(true);
    try {
      const targetOrder = orders.find((o) => o.id === orderId) || selectedOrder;
      const res = await fetch('/api/cms/orders', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          orderId,
          status: newStatus,
          scheduledDeliveryDate: scheduleDetails?.date,
          scheduledDeliveryWeekday: scheduleDetails?.weekday,
          scheduledDeliveryTime: scheduleDetails?.time,
          deliveryNotes: scheduleDetails?.notes,
          updatedBy: 'Super Admin',
          orderFallback: targetOrder,
        }),
      });

      const data = await res.json();
      if (data.success && data.order) {
        // Update local state immediately
        setOrders((prev) =>
          prev.map((o) => (o.id === orderId ? data.order : o))
        );
        setSelectedOrder(data.order);
        setIsScheduling(false);
      } else {
        alert(data.message || 'Failed to update order status');
      }
    } catch (err: any) {
      alert(err?.message || 'Network error updating order');
    } finally {
      setIsUpdatingStatus(false);
    }
  };

  // Handle Live GPS Sharing for Out for Delivery
  const toggleLiveGpsSharing = (orderId: string) => {
    if (isGpsTrackingActive) {
      // Stop tracking
      if (watchId !== null) {
        navigator.geolocation.clearWatch(watchId);
        setWatchId(null);
      }
      setIsGpsTrackingActive(false);

      fetch('/api/cms/orders', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          orderId,
          action: 'gps',
          driverLocation: {
            latitude: 17.4483,
            longitude: 78.3845,
            active: false,
          },
        }),
      }).catch(() => {});
    } else {
      // Start tracking
      if (!('geolocation' in navigator)) {
        setGpsError('Geolocation is not supported by your browser');
        return;
      }

      setGpsError(null);
      const id = navigator.geolocation.watchPosition(
        async (position) => {
          setIsGpsTrackingActive(true);
          const { latitude, longitude, accuracy } = position.coords;

          try {
            const res = await fetch('/api/cms/orders', {
              method: 'PATCH',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({
                orderId,
                action: 'gps',
                driverLocation: {
                  latitude,
                  longitude,
                  accuracy,
                  active: true,
                },
              }),
            });
            const data = await res.json();
            if (data.success && data.order) {
              setSelectedOrder(data.order);
            }
          } catch {}
        },
        (error) => {
          console.warn('Geolocation error:', error);
          setGpsError(error.message || 'GPS location permission denied');
          setIsGpsTrackingActive(false);
        },
        { enableHighAccuracy: true, maximumAge: 5000, timeout: 10000 }
      );
      setWatchId(id);
    }
  };

  // Open Update Status & Delivery Calendar Modal
  const openScheduleModal = (order: ProductOrder) => {
    const today = new Date();
    const nextDate = new Date(today);
    nextDate.setDate(today.getDate() + 1);
    const defaultDateStr = nextDate.toISOString().split('T')[0];

    let initialDate = defaultDateStr;
    if (order.scheduledDeliveryDate) {
      if (/^\d{4}-\d{2}-\d{2}$/.test(order.scheduledDeliveryDate)) {
        initialDate = order.scheduledDeliveryDate;
      } else {
        const parsed = new Date(order.scheduledDeliveryDate);
        if (!isNaN(parsed.getTime())) {
          const y = parsed.getFullYear();
          const m = String(parsed.getMonth() + 1).padStart(2, '0');
          const d = String(parsed.getDate()).padStart(2, '0');
          initialDate = `${y}-${m}-${d}`;
        }
      }
    }

    setScheduleStatus(
      CONTROLLED_ORDER_STATUSES.includes(order.status) ? order.status : 'Order Confirmed'
    );
    setScheduleDate(initialDate);
    setScheduleTimeSlot(order.scheduledDeliveryTime || TIME_SLOTS[0]);
    setScheduleNotes(order.deliveryNotes || '');
    setIsScheduling(true);
  };

  // Filtered orders based on selected tab and search
  const filteredOrders = useMemo(() => {
    return orders.filter((ord) => {
      // Status filter
      if (selectedStatusTab !== 'all') {
        if (selectedStatusTab === 'Preparing') {
          if (ord.status !== 'Preparing' && ord.status !== 'Packed') return false;
        } else if (selectedStatusTab === 'Out for Delivery') {
          if (ord.status !== 'Out for Delivery' && ord.status !== 'Dispatched') return false;
        } else if (ord.status !== selectedStatusTab) {
          return false;
        }
      }

      // Search filter (Order ID, Customer, Phone)
      if (searchQuery.trim()) {
        const query = searchQuery.toLowerCase();
        const matchesId = ord.id?.toLowerCase().includes(query);
        const matchesName = (ord.contactName || ord.customerName || '').toLowerCase().includes(query);
        const matchesPhone = (ord.contactPhone || ord.customerPhone || '').toLowerCase().includes(query);
        return matchesId || matchesName || matchesPhone;
      }

      return true;
    });
  }, [orders, selectedStatusTab, searchQuery]);

  // Status counts for badges
  const statusCounts = useMemo(() => {
    const counts: Record<string, number> = { all: orders.length };
    orders.forEach((o) => {
      const s = o.status;
      counts[s] = (counts[s] || 0) + 1;
      if (s === 'Packed') counts['Preparing'] = (counts['Preparing'] || 0) + 1;
      if (s === 'Dispatched') counts['Out for Delivery'] = (counts['Out for Delivery'] || 0) + 1;
    });
    return counts;
  }, [orders]);

  const newOrdersCount = statusCounts['Placed'] || 0;

  return (
    <div className="space-y-6 select-none font-sans pb-12">
      {/* Top Header with Live Real-time Indicator */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-xl sm:text-2xl font-black text-gray-900 tracking-tight">
              Order Management &amp; Dispatches
            </h1>
            <span className="flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">
              <span className="w-2 h-2 rounded-full bg-emerald-500 animate-ping" />
              <span>Live Sync</span>
            </span>
          </div>
          <p className="text-xs text-gray-500 mt-1">
            Real-time marble orders, delivery scheduling, Mapbox dual-point GPS routes, and verified Razorpay receipts.
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          <button
            onClick={() => fetchOrdersData()}
            className="p-2.5 rounded-xl border border-gray-200 hover:bg-gray-50 text-gray-700 transition active:scale-95 flex items-center gap-1.5 text-xs font-bold shadow-2xs"
            title="Refresh Orders"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${isLoading ? 'animate-spin text-brand-600' : ''}`} />
            <span className="hidden sm:inline">Refresh</span>
          </button>

          {newOrdersCount > 0 && (
            <div className="px-3 py-1.5 bg-rose-50 border border-rose-200 text-rose-700 rounded-xl text-xs font-black flex items-center gap-2 shadow-2xs animate-pulse">
              <Volume2 className="w-4 h-4 text-rose-600" />
              <span>{newOrdersCount} New Supply Orders</span>
            </div>
          )}
        </div>
      </div>

      {/* Main Switcher: Marble Orders vs Worker Bookings */}
      <div className="flex gap-2 border-b border-gray-200 pb-2">
        <button
          onClick={() => setMainTab('orders')}
          className={`flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-bold transition shadow-2xs ${
            mainTab === 'orders'
              ? 'bg-brand-500 text-white shadow-brand-500/20'
              : 'bg-white hover:bg-gray-50 text-gray-700 border border-gray-200'
          }`}
        >
          <ShoppingBag className="w-4 h-4" />
          <span>Marble &amp; Tile Supply Orders ({orders.length})</span>
        </button>

        <button
          onClick={() => setMainTab('bookings')}
          className={`flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-bold transition shadow-2xs ${
            mainTab === 'bookings'
              ? 'bg-brand-500 text-white shadow-brand-500/20'
              : 'bg-white hover:bg-gray-50 text-gray-700 border border-gray-200'
          }`}
        >
          <Users className="w-4 h-4" />
          <span>Worker Artisan Consultations ({bookings.length})</span>
        </button>
      </div>

      {mainTab === 'orders' ? (
        <div className="space-y-4">
          {/* Order Status Filter Carousel Tabs */}
          <div className="flex items-center gap-2 overflow-x-auto pb-2 scrollbar-none">
            {ORDER_STATUS_TABS.map((tab) => {
              const count = statusCounts[tab.value] || 0;
              const isActive = selectedStatusTab === tab.value;
              return (
                <button
                  key={tab.value}
                  onClick={() => setSelectedStatusTab(tab.value)}
                  className={`flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-bold transition whitespace-nowrap shrink-0 border cursor-pointer ${
                    isActive
                      ? 'bg-slate-900 text-white border-slate-900 shadow-sm'
                      : 'bg-white text-gray-700 border-gray-200 hover:bg-gray-50'
                  }`}
                >
                  <span>{tab.label}</span>
                  <span
                    className={`px-2 py-0.2 rounded-full text-[10px] font-black ${
                      isActive ? 'bg-white/20 text-white' : tab.badgeColor
                    }`}
                  >
                    {count}
                  </span>
                </button>
              );
            })}
          </div>

          {/* Search Bar & Order Summary Bar */}
          <div className="bg-white p-3.5 sm:p-4 rounded-2xl border border-gray-200 shadow-2xs flex flex-col sm:flex-row items-center justify-between gap-3">
            <div className="relative w-full sm:w-80">
              <Search className="w-4 h-4 text-gray-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search by Order ID, Customer, Phone..."
                className="w-full pl-9 pr-3 py-2 bg-slate-50 border border-gray-200 rounded-xl text-xs text-gray-900 placeholder:text-gray-400 focus:bg-white focus:outline-hidden focus:border-brand-500 transition font-medium"
              />
              {searchQuery && (
                <button
                  onClick={() => setSearchQuery('')}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>

            <div className="text-xs text-gray-500 font-semibold flex items-center gap-2 self-end sm:self-auto">
              <span>Showing {filteredOrders.length} of {orders.length} orders</span>
            </div>
          </div>

          {/* Orders List / Cards */}
          {filteredOrders.length === 0 ? (
            <div className="bg-white rounded-3xl p-12 text-center border border-gray-200/80 shadow-2xs space-y-3">
              <Package className="w-12 h-12 text-gray-300 mx-auto" />
              <h3 className="text-sm font-black text-gray-700">No orders found</h3>
              <p className="text-xs text-gray-400 max-w-sm mx-auto">
                No orders match your status filter or search query. Customer orders placed on the website appear here automatically.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-3.5">
              {filteredOrders.map((ord) => (
                <div
                  key={ord.id}
                  onClick={() => setSelectedOrder(ord)}
                  className="bg-white hover:bg-slate-50/70 p-4 sm:p-5 rounded-2xl border border-gray-200/90 shadow-2xs transition hover:shadow-md cursor-pointer flex flex-col lg:flex-row lg:items-center justify-between gap-4"
                >
                  {/* Left Column: Order ID, Status, Items */}
                  <div className="space-y-2 flex-1 min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-mono font-black text-sm text-brand-600">#{ord.id}</span>
                      <span
                        className={`px-2.5 py-0.5 rounded-full text-[10.5px] font-black border ${
                          ord.status === 'Delivered'
                            ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                            : ord.status === 'Out for Delivery' || ord.status === 'Dispatched'
                            ? 'bg-orange-50 text-orange-700 border-orange-200'
                            : ord.status === 'Confirmed'
                            ? 'bg-blue-50 text-blue-700 border-blue-200'
                            : ord.status === 'Placed'
                            ? 'bg-rose-50 text-rose-700 border-rose-200 animate-pulse'
                            : 'bg-amber-50 text-amber-700 border-amber-200'
                        }`}
                      >
                        {ord.status}
                      </span>

                      {ord.paymentStatus && (
                        <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-slate-100 text-slate-700 border border-slate-200">
                          {ord.paymentStatus} ({ord.paymentMethod})
                        </span>
                      )}

                      <span className="text-gray-400 text-xs">• {ord.createdAt}</span>
                    </div>

                    {/* Products Summary */}
                    <div className="text-xs font-bold text-gray-900 truncate">
                      {Array.isArray(ord.items) && ord.items.length > 0
                        ? ord.items.map((i) => `${i.product?.name || 'Marble Slabs'} (${i.areaSqFt} Sq.ft)`).join(' + ')
                        : 'Custom Marble Slabs'}
                    </div>

                    {/* Customer & Delivery Address */}
                    <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-gray-600">
                      <span>
                        Client: <strong className="text-gray-900">{ord.contactName || ord.customerName || 'Customer'}</strong> ({ord.contactPhone || ord.customerPhone || 'N/A'})
                      </span>
                      <span>•</span>
                      <span className="truncate max-w-[280px] flex items-center gap-1 text-gray-500">
                        <MapPin className="w-3.5 h-3.5 text-brand-500 shrink-0" />
                        {ord.siteAddress}
                      </span>
                    </div>

                    {/* Scheduled Delivery Display */}
                    {ord.scheduledDeliveryDate && (
                      <div className="inline-flex items-center gap-1.5 px-2.5 py-1 bg-brand-50/70 border border-brand-200 rounded-lg text-[11px] font-bold text-brand-700">
                        <Calendar className="w-3.5 h-3.5 text-brand-500" />
                        <span>Scheduled: {ord.scheduledDeliveryWeekday}, {ord.scheduledDeliveryDate} ({ord.scheduledDeliveryTime})</span>
                      </div>
                    )}
                  </div>

                  {/* Right Column: Amount & Action Buttons */}
                  <div className="flex items-center justify-between lg:justify-end gap-3 pt-2 lg:pt-0 border-t lg:border-t-0 border-gray-100">
                    <div className="text-left lg:text-right">
                      <div className="text-base font-black text-gray-900">
                        ₹{(ord.totalAmount || 0).toLocaleString('en-IN')}
                      </div>
                      <div className="text-[10px] text-gray-400">Total Billed</div>
                    </div>

                    <div className="flex flex-wrap items-center justify-end gap-2">
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          setSelectedOrder(ord);
                          openScheduleModal(ord);
                        }}
                        className="px-3 py-2 rounded-xl bg-brand-500 hover:bg-brand-600 text-white font-bold text-xs shadow-xs transition flex items-center gap-1.5 cursor-pointer"
                      >
                        <Calendar className="w-3.5 h-3.5" />
                        <span>Update Status</span>
                      </button>

                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          setSelectedOrder(ord);
                        }}
                        className="px-3 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white font-bold text-xs shadow-xs transition flex items-center gap-1.5 cursor-pointer"
                      >
                        <Eye className="w-3.5 h-3.5" />
                        <span>Details &amp; Map</span>
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      ) : (
        /* Worker Artisan Bookings Tab */
        <div className="bg-white rounded-2xl border border-gray-200/90 shadow-2xs p-4 sm:p-5 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-bold text-gray-900">Worker Artisan Consultations ({bookings.length})</h2>
            <span className="text-xs text-brand-600 font-bold bg-pink-50 px-2.5 py-0.5 rounded-full">Direct Connect</span>
          </div>

          <div className="divide-y divide-gray-100 text-xs">
            {bookings.length === 0 ? (
              <div className="py-8 text-center text-gray-400">No worker consultations scheduled yet.</div>
            ) : (
              bookings.map((b) => (
                <div key={b.id} className="py-4 space-y-2">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1">
                    <div className="flex items-center gap-2">
                      <span className="font-mono font-black text-brand-600">#{b.id}</span>
                      <span className="font-bold px-2.5 py-0.5 rounded-full text-[10px] bg-purple-50 text-purple-700">
                        {b.status}
                      </span>
                      <span className="text-gray-400">{b.createdAt}</span>
                    </div>
                    <div className="font-black text-xs text-emerald-700 bg-emerald-50 px-2.5 py-0.5 rounded-full border border-emerald-200">
                      Direct Artisan Agreement
                    </div>
                  </div>

                  <div className="font-bold text-gray-900">
                    Artisan: {b.workerName} ({b.workerSkill})
                  </div>

                  <div className="text-gray-600 flex flex-wrap gap-x-4 gap-y-1">
                    <span>Shift: <strong>{b.requirementType}</strong> ({b.numberOfWorkers} Craftsmen)</span>
                    <span>Date: <strong>{b.date}</strong> ({b.timeSlot})</span>
                    <span>Site: {b.siteAddress}</span>
                  </div>

                  {b.jobDescription && (
                    <div className="text-gray-500 italic text-[11px] bg-slate-50 p-2 rounded-lg">
                      Note: &ldquo;{b.jobDescription}&rdquo;
                    </div>
                  )}
                </div>
              ))
            )}
          </div>
        </div>
      )}

      {/* ========================================================= */}
      {/* FULL ADMIN ORDER DETAILS & MAPBOX DELIVERY MODAL */}
      {/* ========================================================= */}
      {selectedOrder && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4 overflow-y-auto">
          <div className="bg-white rounded-3xl max-w-4xl w-full max-h-[92vh] overflow-y-auto shadow-2xl border border-gray-100 flex flex-col">
            {/* Modal Header */}
            <div className="p-4 sm:p-6 border-b border-gray-100 flex items-center justify-between sticky top-0 bg-white z-20">
              <div className="flex items-center gap-3">
                <div className="p-2.5 rounded-2xl bg-brand-50 text-brand-600">
                  <Package className="w-5 h-5" />
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <h2 className="text-base sm:text-lg font-black text-gray-900">
                      Order #{selectedOrder.id}
                    </h2>
                    <span
                      className={`px-2.5 py-0.5 rounded-full text-xs font-black border ${
                        selectedOrder.status === 'Delivered'
                          ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                          : selectedOrder.status === 'Out for Delivery' || selectedOrder.status === 'Dispatched'
                          ? 'bg-orange-50 text-orange-700 border-orange-200'
                          : selectedOrder.status === 'Confirmed'
                          ? 'bg-blue-50 text-blue-700 border-blue-200'
                          : 'bg-amber-50 text-amber-700 border-amber-200'
                      }`}
                    >
                      {selectedOrder.status}
                    </span>
                  </div>
                  <p className="text-[11px] text-gray-400">Placed on {selectedOrder.createdAt}</p>
                </div>
              </div>

              <button
                onClick={() => setSelectedOrder(null)}
                className="p-2 rounded-xl text-gray-400 hover:text-gray-700 hover:bg-gray-100 transition"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Modal Body */}
            <div className="p-4 sm:p-6 space-y-6 flex-1 text-xs">
              {/* Top Banner: Where to Collect & Where to Deliver */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {/* WHERE TO COLLECT */}
                <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200/80 space-y-2">
                  <div className="flex items-center gap-2 text-slate-800 font-black text-xs uppercase tracking-wider">
                    <Building2 className="w-4 h-4 text-slate-700" />
                    <span>WHERE TO COLLECT (PICKUP HUB)</span>
                  </div>
                  <div className="font-bold text-gray-900 text-sm">
                    {selectedOrder.pickupLocation?.name || 'Radhesh & Rudresh Central Stockyard & Quarry'}
                  </div>
                  <p className="text-gray-600 leading-relaxed text-[11px]">
                    {selectedOrder.pickupLocation?.address || 'Plot 42, Marble Industrial Complex, Banjara Hills Rd 12, Hyderabad'}
                  </p>
                  <div className="text-[11px] text-gray-500 font-semibold pt-1 flex items-center gap-1.5">
                    <Phone className="w-3.5 h-3.5 text-gray-400" />
                    <span>Quarry Contact: {selectedOrder.pickupLocation?.phone || '+91 98480 12345'}</span>
                  </div>
                </div>

                {/* WHERE TO DELIVER */}
                <div className="p-4 rounded-2xl bg-pink-50/50 border border-pink-200/80 space-y-2">
                  <div className="flex items-center gap-2 text-brand-800 font-black text-xs uppercase tracking-wider">
                    <MapPin className="w-4 h-4 text-brand-600" />
                    <span>WHERE TO DELIVER (CUSTOMER SITE)</span>
                  </div>
                  <div className="font-bold text-gray-900 text-sm">
                    {selectedOrder.contactName || selectedOrder.customerName || 'Site Customer'}
                  </div>
                  <p className="text-gray-700 leading-relaxed text-[11px]">
                    {selectedOrder.siteAddress}
                  </p>
                  <div className="text-[11px] text-gray-600 font-semibold pt-1 flex items-center gap-1.5">
                    <Phone className="w-3.5 h-3.5 text-brand-500" />
                    <span>Customer Phone: {selectedOrder.contactPhone || selectedOrder.customerPhone || 'N/A'}</span>
                  </div>
                </div>
              </div>

              {/* Mapbox Route & Live GPS Map */}
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <h3 className="font-black text-gray-900 text-xs uppercase tracking-wider flex items-center gap-2">
                    <Navigation className="w-4 h-4 text-brand-600" />
                    <span>Transit Map &amp; Driving Directions (Mapbox GPS)</span>
                  </h3>
                  {selectedOrder.driverLocation?.active && (
                    <span className="text-[11px] font-bold text-emerald-600 flex items-center gap-1">
                      <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
                      Live Driver Broadcast Active
                    </span>
                  )}
                </div>

                <OrderDeliveryMap
                  pickupLocation={selectedOrder.pickupLocation || {
                    name: 'Radhesh & Rudresh Central Stockyard',
                    address: 'Plot 42, Marble Industrial Complex, Banjara Hills Rd 12, Hyderabad',
                    phone: '+91 98480 12345',
                    coordinates: [78.4357, 17.4156],
                  }}
                  deliveryAddress={selectedOrder.siteAddress}
                  deliveryCoordinates={selectedOrder.deliveryCoordinates || [78.3845, 17.4483]}
                  driverLocation={selectedOrder.driverLocation}
                  isOutForDelivery={selectedOrder.status === 'Out for Delivery'}
                />

                {/* GPS Location Sharing Action Button */}
                <div className="bg-slate-50 p-3 rounded-xl border border-gray-200 flex flex-col sm:flex-row items-center justify-between gap-3">
                  <div className="text-gray-600 text-[11px]">
                    <strong>Live Dispatch Tracker:</strong> Enable GPS to transmit real-time delivery coordinates to customer tracking view.
                  </div>
                  <button
                    onClick={() => toggleLiveGpsSharing(selectedOrder.id)}
                    className={`px-4 py-2 rounded-xl text-xs font-bold transition flex items-center gap-2 shrink-0 ${
                      isGpsTrackingActive
                        ? 'bg-rose-600 hover:bg-rose-700 text-white shadow-xs'
                        : 'bg-emerald-600 hover:bg-emerald-700 text-white shadow-xs'
                    }`}
                  >
                    <Radio className={`w-3.5 h-3.5 ${isGpsTrackingActive ? 'animate-pulse' : ''}`} />
                    <span>{isGpsTrackingActive ? 'Stop Live GPS Broadcast' : 'Start Live GPS Location Sharing'}</span>
                  </button>
                </div>

                {gpsError && (
                  <p className="text-red-500 text-[11px] flex items-center gap-1">
                    <AlertCircle className="w-3.5 h-3.5" />
                    <span>{gpsError}</span>
                  </p>
                )}
              </div>

              {/* Delivery Schedule Banner */}
              <div className="p-4 rounded-2xl bg-amber-50/60 border border-amber-200 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
                <div className="space-y-1">
                  <div className="font-bold text-amber-900 text-xs flex items-center gap-1.5">
                    <Calendar className="w-4 h-4 text-amber-600" />
                    <span>Scheduled Delivery Window</span>
                  </div>
                  {selectedOrder.scheduledDeliveryDate ? (
                    <div className="text-xs text-amber-800 font-bold">
                      {selectedOrder.scheduledDeliveryWeekday}, {selectedOrder.scheduledDeliveryDate} • Slot: {selectedOrder.scheduledDeliveryTime}
                    </div>
                  ) : (
                    <div className="text-[11px] text-amber-700 font-medium">
                      Not yet scheduled. Click &quot;Schedule Delivery&quot; to pick a date &amp; time.
                    </div>
                  )}
                  {selectedOrder.deliveryNotes && (
                    <div className="text-[10.5px] text-gray-500 italic">
                      Notes: {selectedOrder.deliveryNotes}
                    </div>
                  )}
                </div>

                <button
                  onClick={() => openScheduleModal(selectedOrder)}
                  className="px-3.5 py-1.5 rounded-xl bg-amber-600 hover:bg-amber-700 text-white font-bold text-xs shadow-xs transition shrink-0"
                >
                  {selectedOrder.scheduledDeliveryDate ? 'Reschedule Delivery' : 'Schedule Delivery'}
                </button>
              </div>

              {/* Products Table */}
              <div className="space-y-2">
                <h3 className="font-black text-gray-900 text-xs uppercase tracking-wider">
                  Ordered Slabs &amp; Stone Inventory
                </h3>
                <div className="border border-gray-200 rounded-2xl overflow-hidden">
                  <table className="w-full text-left text-xs">
                    <thead className="bg-slate-50 border-b border-gray-200 text-gray-500">
                      <tr>
                        <th className="py-2.5 px-3 font-bold">Product</th>
                        <th className="py-2.5 px-3 font-bold">Area</th>
                        <th className="py-2.5 px-3 font-bold">Unit Price</th>
                        <th className="py-2.5 px-3 font-bold text-right">Subtotal</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-100">
                      {Array.isArray(selectedOrder.items) && selectedOrder.items.length > 0 ? (
                        selectedOrder.items.map((item, idx) => (
                          <tr key={idx} className="hover:bg-slate-50/50">
                            <td className="py-3 px-3 flex items-center gap-2.5">
                              {item.product?.image && (
                                <img
                                  src={item.product.image}
                                  alt={item.product.name}
                                  className="w-9 h-9 rounded-lg object-cover border"
                                />
                              )}
                              <div>
                                <div className="font-bold text-gray-900">{item.product?.name || 'Marble Slab'}</div>
                                <div className="text-[10px] text-gray-400">{item.product?.category}</div>
                              </div>
                            </td>
                            <td className="py-3 px-3 font-semibold text-gray-700">{item.areaSqFt} Sq.ft</td>
                            <td className="py-3 px-3 text-gray-600">₹{item.product?.pricePerSqFt || 0}/sq.ft</td>
                            <td className="py-3 px-3 text-right font-black text-gray-900">
                              ₹{(item.subtotal || 0).toLocaleString('en-IN')}
                            </td>
                          </tr>
                        ))
                      ) : (
                        <tr>
                          <td colSpan={4} className="py-4 text-center text-gray-400">
                            Standard Slabs Dispatch
                          </td>
                        </tr>
                      )}
                    </tbody>
                    <tfoot className="bg-slate-50/70 border-t border-gray-200 font-bold">
                      <tr>
                        <td colSpan={3} className="py-2.5 px-3 text-gray-600 text-right">
                          Grand Total (incl. Delivery &amp; GST):
                        </td>
                        <td className="py-2.5 px-3 text-right text-sm font-black text-brand-600">
                          ₹{(selectedOrder.totalAmount || 0).toLocaleString('en-IN')}
                        </td>
                      </tr>
                    </tfoot>
                  </table>
                </div>
              </div>

              {/* Status Workflow Action Pipeline */}
              <div className="space-y-2 pt-2">
                <h3 className="font-black text-gray-900 text-xs uppercase tracking-wider">
                  Update Order Pipeline Status
                </h3>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                  <button
                    disabled={isUpdatingStatus}
                    onClick={() => handleUpdateOrderStatus(selectedOrder.id, 'Confirmed')}
                    className={`p-2.5 rounded-xl font-bold text-xs border text-center transition ${
                      selectedOrder.status === 'Confirmed'
                        ? 'bg-blue-600 text-white border-blue-600 shadow-xs'
                        : 'bg-white hover:bg-blue-50 text-blue-700 border-blue-200'
                    }`}
                  >
                    1. Confirm Order
                  </button>

                  <button
                    disabled={isUpdatingStatus}
                    onClick={() => handleUpdateOrderStatus(selectedOrder.id, 'Preparing')}
                    className={`p-2.5 rounded-xl font-bold text-xs border text-center transition ${
                      selectedOrder.status === 'Preparing' || selectedOrder.status === 'Packed'
                        ? 'bg-amber-600 text-white border-amber-600 shadow-xs'
                        : 'bg-white hover:bg-amber-50 text-amber-700 border-amber-200'
                    }`}
                  >
                    2. Preparing &amp; Packing
                  </button>

                  <button
                    disabled={isUpdatingStatus}
                    onClick={() => handleUpdateOrderStatus(selectedOrder.id, 'Ready for Pickup')}
                    className={`p-2.5 rounded-xl font-bold text-xs border text-center transition ${
                      selectedOrder.status === 'Ready for Pickup'
                        ? 'bg-purple-600 text-white border-purple-600 shadow-xs'
                        : 'bg-white hover:bg-purple-50 text-purple-700 border-purple-200'
                    }`}
                  >
                    3. Ready for Pickup
                  </button>

                  <button
                    disabled={isUpdatingStatus}
                    onClick={() => handleUpdateOrderStatus(selectedOrder.id, 'Picked Up')}
                    className={`p-2.5 rounded-xl font-bold text-xs border text-center transition ${
                      selectedOrder.status === 'Picked Up'
                        ? 'bg-indigo-600 text-white border-indigo-600 shadow-xs'
                        : 'bg-white hover:bg-indigo-50 text-indigo-700 border-indigo-200'
                    }`}
                  >
                    4. Picked Up by Admin
                  </button>

                  <button
                    disabled={isUpdatingStatus}
                    onClick={() => handleUpdateOrderStatus(selectedOrder.id, 'Out for Delivery')}
                    className={`p-2.5 rounded-xl font-bold text-xs border text-center transition ${
                      selectedOrder.status === 'Out for Delivery' || selectedOrder.status === 'Dispatched'
                        ? 'bg-orange-600 text-white border-orange-600 shadow-xs'
                        : 'bg-white hover:bg-orange-50 text-orange-700 border-orange-200'
                    }`}
                  >
                    5. Out for Delivery
                  </button>

                  <button
                    disabled={isUpdatingStatus}
                    onClick={() => handleUpdateOrderStatus(selectedOrder.id, 'Delivered')}
                    className={`p-2.5 rounded-xl font-bold text-xs border text-center transition ${
                      selectedOrder.status === 'Delivered'
                        ? 'bg-emerald-600 text-white border-emerald-600 shadow-xs'
                        : 'bg-white hover:bg-emerald-50 text-emerald-700 border-emerald-200'
                    }`}
                  >
                    6. Delivered Successfully
                  </button>

                  <button
                    disabled={isUpdatingStatus}
                    onClick={() => handleUpdateOrderStatus(selectedOrder.id, 'Cancelled')}
                    className="p-2.5 rounded-xl font-bold text-xs border bg-white hover:bg-red-50 text-red-600 border-red-200 text-center transition"
                  >
                    Cancel Order
                  </button>
                </div>
              </div>

              {/* Status History Audit Trail */}
              {selectedOrder.statusHistory && selectedOrder.statusHistory.length > 0 && (
                <div className="space-y-2 pt-2">
                  <h3 className="font-black text-gray-900 text-xs uppercase tracking-wider">
                    Complete Order Tracking History ({selectedOrder.statusHistory.length} Events)
                  </h3>
                  <div className="bg-slate-50 rounded-2xl border border-gray-200 overflow-x-auto">
                    <table className="w-full text-left text-[11px] min-w-[460px]">
                      <thead className="bg-slate-100/80 text-gray-500 uppercase text-[10px] border-b border-gray-200">
                        <tr>
                          <th className="py-2 px-3 font-bold">Status</th>
                          <th className="py-2 px-3 font-bold">Date &amp; Time</th>
                          <th className="py-2 px-3 font-bold">Updated By</th>
                          <th className="py-2 px-3 font-bold">Message</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-gray-100">
                        {selectedOrder.statusHistory.map((h, i) => (
                          <tr key={i} className="hover:bg-white/80">
                            <td className="py-2 px-3 font-bold text-brand-700 whitespace-nowrap">{h.status}</td>
                            <td className="py-2 px-3 font-mono text-[10px] text-gray-500 whitespace-nowrap">
                              {new Date(h.timestamp).toLocaleDateString('en-GB', { day: '2-digit', month: 'short' })},{' '}
                              {new Date(h.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                            </td>
                            <td className="py-2 px-3 text-gray-700 font-semibold whitespace-nowrap">{h.updatedBy || 'Admin'}</td>
                            <td className="py-2 px-3 text-gray-600">{h.notes || '—'}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}
            </div>

            {/* Modal Footer */}
            <div className="p-4 sm:p-5 border-t border-gray-100 flex items-center justify-between bg-slate-50/60 sticky bottom-0 rounded-b-3xl">
              <span className="text-gray-500 text-xs">
                Status syncs automatically with customer tracking page.
              </span>
              <button
                onClick={() => setSelectedOrder(null)}
                className="px-5 py-2.5 bg-slate-900 hover:bg-slate-800 text-white rounded-xl font-bold text-xs transition"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ========================================================= */}
      {/* UPDATE ORDER STATUS & DELIVERY CALENDAR MODAL             */}
      {/* ========================================================= */}
      {isScheduling && selectedOrder && (
        <div className="fixed inset-0 z-[70] bg-slate-900/65 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4">
          <div className="bg-white rounded-t-3xl sm:rounded-3xl max-w-lg w-full p-5 sm:p-6 shadow-2xl border border-gray-100 space-y-4 max-h-[92vh] overflow-y-auto">
            <div className="flex items-center justify-between pb-2.5 border-b border-gray-100">
              <div className="flex items-center gap-2">
                <Calendar className="w-5 h-5 text-brand-500" />
                <div>
                  <h3 className="font-black text-sm text-gray-900">Update Order Status &amp; Delivery</h3>
                  <p className="text-[10.5px] text-gray-500 font-mono">Order #{selectedOrder.id}</p>
                </div>
              </div>
              <button
                onClick={() => setIsScheduling(false)}
                className="p-1.5 rounded-lg text-gray-400 hover:text-gray-700 hover:bg-gray-100"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-3.5 text-xs">
              {/* Controlled Order Status Selector */}
              <div>
                <label className="block font-bold text-gray-700 mb-1">Current Order Status *</label>
                <select
                  value={scheduleStatus}
                  onChange={(e) => setScheduleStatus(e.target.value as OrderStatus)}
                  className="w-full p-2.5 bg-slate-50 border border-gray-200 rounded-xl text-gray-900 font-bold focus:bg-white focus:outline-hidden focus:border-brand-500"
                >
                  {CONTROLLED_ORDER_STATUSES.map((st) => (
                    <option key={st} value={st}>
                      {st}
                    </option>
                  ))}
                </select>
              </div>

              {/* Delivery / Arrival Date Picker */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-gray-700 mb-1">Expected Delivery Date *</label>
                  <input
                    type="date"
                    value={scheduleDate}
                    onChange={(e) => setScheduleDate(e.target.value)}
                    className="w-full p-2.5 bg-slate-50 border border-gray-200 rounded-xl text-gray-900 font-bold focus:bg-white focus:outline-hidden focus:border-brand-500"
                  />
                </div>

                <div>
                  <label className="block font-bold text-gray-700 mb-1">Expected Time / Period</label>
                  <select
                    value={scheduleTimeSlot}
                    onChange={(e) => setScheduleTimeSlot(e.target.value)}
                    className="w-full p-2.5 bg-slate-50 border border-gray-200 rounded-xl text-gray-900 font-semibold focus:bg-white focus:outline-hidden focus:border-brand-500"
                  >
                    {TIME_SLOTS.map((slot) => (
                      <option key={slot} value={slot}>
                        {slot}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {/* Readable Date Preview */}
              {scheduleDate && (
                <div className="p-2.5 bg-brand-50/60 rounded-xl border border-brand-100 flex items-center justify-between">
                  <span className="text-gray-600 font-semibold text-[11px]">Customer Sees Expected Delivery:</span>
                  <span className="font-black text-brand-700 text-xs px-2.5 py-0.5 bg-white rounded-lg border border-brand-200">
                    {calculatedWeekday ? `${calculatedWeekday}, ` : ''}
                    {new Date(scheduleDate + 'T00:00:00').toLocaleDateString('en-GB', {
                      day: 'numeric',
                      month: 'long',
                      year: 'numeric',
                    })}
                  </span>
                </div>
              )}

              {/* Customer-Facing Status Message */}
              <div>
                <label className="block font-bold text-gray-700 mb-1">Customer-Facing Status Message</label>
                <textarea
                  rows={2}
                  value={scheduleNotes}
                  onChange={(e) => setScheduleNotes(e.target.value)}
                  placeholder="e.g. Your order is expected to arrive today evening."
                  className="w-full p-2.5 bg-slate-50 border border-gray-200 rounded-xl text-gray-900 focus:bg-white focus:outline-hidden focus:border-brand-500 resize-none font-medium"
                />
                <div className="flex flex-wrap gap-1.5 mt-2">
                  {STATUS_MESSAGE_PRESETS.slice(0, 4).map((preset, idx) => (
                    <button
                      key={idx}
                      type="button"
                      onClick={() => setScheduleNotes(preset)}
                      className="text-[10px] px-2 py-1 rounded-lg bg-slate-100 hover:bg-brand-50 text-slate-600 hover:text-brand-700 font-semibold transition cursor-pointer"
                    >
                      {preset}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {/* Save Status & Publish to Customer */}
            <div className="flex items-center gap-2 pt-2">
              <button
                type="button"
                onClick={() => setIsScheduling(false)}
                className="flex-1 py-2.5 rounded-xl border border-gray-200 font-bold text-xs text-gray-600 hover:bg-gray-50"
              >
                Cancel
              </button>

              <button
                type="button"
                disabled={isUpdatingStatus || !scheduleDate}
                onClick={() => {
                  const formattedDate = scheduleDate
                    ? new Date(scheduleDate + 'T00:00:00').toLocaleDateString('en-GB', {
                        day: 'numeric',
                        month: 'long',
                        year: 'numeric',
                      })
                    : undefined;
                  handleUpdateOrderStatus(selectedOrder.id, scheduleStatus, {
                    date: formattedDate || scheduleDate,
                    weekday: calculatedWeekday,
                    time: scheduleTimeSlot,
                    notes: scheduleNotes || `Order status updated to ${scheduleStatus}.`,
                  });
                }}
                className="flex-1 py-2.5 rounded-xl bg-brand-500 hover:bg-brand-600 text-white font-black text-xs transition shadow-md shadow-brand-500/20 disabled:opacity-50 flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <Check className="w-4 h-4" />
                <span>{isUpdatingStatus ? 'Saving...' : 'Save Status Update'}</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default function AdminOrdersPage() {
  return (
    <React.Suspense
      fallback={
        <div className="p-8 text-center text-xs text-gray-500 flex items-center justify-center gap-2">
          <div className="w-4 h-4 border-2 border-brand-500 border-t-transparent rounded-full animate-spin" />
          <span>Loading Order Management &amp; GPS Dispatches...</span>
        </div>
      }
    >
      <AdminOrdersContent />
    </React.Suspense>
  );
}
