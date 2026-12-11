'use client';

import React, { useState, useEffect } from 'react';
import {
  ArrowLeft,
  ChevronRight,
  Package,
  HardHat,
  Calendar,
  Clock,
  Phone,
  CheckCircle,
  Truck,
  Building,
  Star,
  X,
  AlertCircle,
  MapPin,
  Building2,
  Navigation,
  RefreshCw,
  Radio,
  ShieldCheck,
} from 'lucide-react';
import { useApp } from '@/context/AppContext';
import { Header } from '../common/Header';
import { ProductOrder, WorkerBooking, OrderStatus, BookingStatus } from '@/types';
import { OrderDeliveryMap } from '../admin/OrderDeliveryMap';

export const OrdersAndBookingsScreen: React.FC = () => {
  const {
    orders,
    bookings,
    cancelBooking,
    cancelOrder,
    navigateTo,
    setSelectedProduct,
    isLoggedIn,
    setIsAuthModalOpen,
  } = useApp();

  const [activeTab, setActiveTab] = useState<'products' | 'workers'>('products');
  const [selectedOrder, setSelectedOrder] = useState<ProductOrder | null>(null);
  const [selectedBooking, setSelectedBooking] = useState<WorkerBooking | null>(null);
  const [ratingModal, setRatingModal] = useState<string | null>(null);

  if (!isLoggedIn) {
    return (
      <div className="min-h-screen bg-slate-50 pb-24">
        <Header title="Orders & Bookings" showBack={true} showCart={true} />
        <div className="p-6 max-w-md mx-auto mt-10 bg-white rounded-3xl border border-slate-200 text-center space-y-3 shadow-xs">
          <Package className="w-10 h-10 text-brand-500 mx-auto" />
          <h2 className="text-base font-black text-slate-900">Sign In Required</h2>
          <p className="text-xs text-slate-500">
            Please log in with your account to view your orders, deliveries, and artisan bookings.
          </p>
          <button
            onClick={() => setIsAuthModalOpen(true)}
            className="px-6 py-2.5 bg-brand-500 hover:bg-brand-600 text-white rounded-xl text-xs font-bold"
          >
            Login / Sign Up
          </button>
        </div>
      </div>
    );
  }

  // Auto-poll latest order state from server so customer sees live admin status & GPS updates
  useEffect(() => {
    if (!selectedOrder) return;
    const fetchLatest = async () => {
      try {
        const res = await fetch(`/api/cms/orders?id=${selectedOrder.id}`);
        if (res.ok) {
          const data = await res.json();
          if (data.success && data.order) {
            setSelectedOrder(data.order);
          }
        }
      } catch {}
    };
    const interval = setInterval(fetchLatest, 3500);
    return () => clearInterval(interval);
  }, [selectedOrder?.id]);

  const getStatusRank = (status: OrderStatus): number => {
    switch (status) {
      case 'Placed':
        return 0;
      case 'Order Confirmed':
      case 'Confirmed':
        return 1;
      case 'Order Processing':
      case 'Preparing':
        return 2;
      case 'Getting Packed':
      case 'Packed':
      case 'Ready for Pickup':
        return 3;
      case 'Order Dispatched':
      case 'Dispatched':
      case 'Picked Up':
        return 4;
      case 'In Transit':
      case 'Coming Soon':
      case 'Arriving in 2 Days':
        return 5;
      case 'Coming Tomorrow':
      case 'Coming Today':
      case 'Coming Today Evening':
      case 'Out for Delivery':
        return 6;
      case 'Delivered':
        return 7;
      case 'Cancelled':
        return -1;
      default:
        return 1;
    }
  };

  const getOrderStatusBadge = (status: OrderStatus) => {
    switch (status) {
      case 'Delivered':
        return 'bg-emerald-50 text-emerald-700 border-emerald-200';
      case 'Order Dispatched':
      case 'Dispatched':
      case 'In Transit':
      case 'Out for Delivery':
      case 'Coming Today':
      case 'Coming Today Evening':
        return 'bg-blue-50 text-blue-700 border-blue-200';
      case 'Coming Tomorrow':
      case 'Coming Soon':
      case 'Arriving in 2 Days':
        return 'bg-indigo-50 text-indigo-700 border-indigo-200';
      case 'Order Confirmed':
      case 'Confirmed':
      case 'Order Processing':
      case 'Preparing':
      case 'Getting Packed':
      case 'Packed':
        return 'bg-amber-50 text-amber-700 border-amber-200';
      case 'Cancelled':
        return 'bg-red-50 text-red-700 border-red-200';
      default:
        return 'bg-purple-50 text-purple-700 border-purple-200';
    }
  };

  const getBookingStatusBadge = (status: BookingStatus) => {
    switch (status) {
      case 'Completed':
        return 'bg-emerald-50 text-emerald-700 border-emerald-200';
      case 'On the Way':
      case 'In Progress':
        return 'bg-blue-50 text-blue-700 border-blue-200';
      case 'Accepted':
        return 'bg-amber-50 text-amber-700 border-amber-200';
      case 'Cancelled':
        return 'bg-red-50 text-red-700 border-red-200';
      default:
        return 'bg-purple-50 text-purple-700 border-purple-200';
    }
  };

  return (
    <div className="pb-24 bg-slate-50 min-h-screen">
      {/* Top Header matching Screen 8: Back, My Orders & Bookings */}
      <Header
        title="My Orders & Bookings"
        showBack={true}
        showCart={true}
      />

      {/* Segmented Tab Bar matching Screen 8: Products | Worker Bookings */}
      <div className="bg-white px-4 py-2.5 border-b border-gray-100 sticky top-[57px] z-30 shadow-2xs">
        <div className="flex bg-gray-100 p-1 rounded-xl">
          <button
            onClick={() => setActiveTab('products')}
            className={`flex-1 py-2 rounded-lg text-xs font-black transition-all duration-200 ${
              activeTab === 'products'
                ? 'bg-brand-500 text-white shadow-xs'
                : 'text-gray-600 hover:text-gray-900'
            }`}
          >
            Products ({orders.length})
          </button>
          <button
            onClick={() => setActiveTab('workers')}
            className={`flex-1 py-2 rounded-lg text-xs font-black transition-all duration-200 ${
              activeTab === 'workers'
                ? 'bg-brand-500 text-white shadow-xs'
                : 'text-gray-600 hover:text-gray-900'
            }`}
          >
            Worker Bookings ({bookings.length})
          </button>
        </div>
      </div>

      <div className="p-4 space-y-3">
        {/* Products Tab Content matching Screen 8 */}
        {activeTab === 'products' && (
          <div className="space-y-3">
            {orders.length === 0 ? (
              <div className="bg-white rounded-2xl p-8 text-center border border-gray-200/80 my-4">
                <Package className="w-10 h-10 text-gray-300 mx-auto mb-2" />
                <p className="text-gray-500 text-xs">No product orders placed yet.</p>
                <button
                  onClick={() => navigateTo('products')}
                  className="mt-3 px-4 py-1.5 bg-brand-500 text-white rounded-xl text-xs font-bold"
                >
                  Shop Marbles & Tiles
                </button>
              </div>
            ) : (
              orders.map((order) => {
                const firstItem = order.items[0];
                return (
                  <div
                    key={order.id}
                    onClick={() => setSelectedOrder(order)}
                    className="bg-white rounded-2xl p-3.5 border border-gray-100 shadow-2xs hover:shadow-xs transition-all cursor-pointer group active:scale-98"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex items-center gap-3 min-w-0">
                        <div className="w-14 h-14 rounded-xl overflow-hidden bg-gray-100 border border-gray-200 shrink-0">
                          <img
                            src={firstItem?.product.image || '/assets/prod_italian_white.png'}
                            alt={firstItem?.product.name}
                            className="w-full h-full object-cover"
                          />
                        </div>

                        <div className="min-w-0">
                          <div className="text-[10px] font-mono font-bold text-gray-400">#{order.id} &bull; {order.createdAt}</div>
                          <h4 className="font-bold text-xs text-gray-900 group-hover:text-brand-500 transition-colors truncate">
                            {firstItem?.product.name || 'Marble Order'}
                            {order.items.length > 1 && ` + ${order.items.length - 1} more`}
                          </h4>

                          <div className="text-xs font-black text-gray-800 mt-0.5">
                            ₹{order.totalAmount.toLocaleString('en-IN')}{' '}
                            <span className="text-[10px] text-gray-500 font-normal">
                              ({firstItem?.areaSqFt} Sq.ft)
                            </span>
                          </div>

                          <div className="mt-1 flex flex-wrap items-center gap-1.5">
                            <span
                              className={`text-[9.5px] font-bold px-2 py-0.5 rounded-full border ${getOrderStatusBadge(
                                order.status
                              )}`}
                            >
                              {order.status}
                            </span>
                            {order.paymentStatus && (
                              <span className="text-[9.5px] font-bold px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200">
                                {order.paymentStatus}
                              </span>
                            )}
                          </div>
                        </div>
                      </div>

                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          setSelectedOrder(order);
                        }}
                        className="shrink-0 px-3 py-1.5 rounded-xl bg-brand-500 hover:bg-brand-600 text-white font-bold text-[11px] shadow-xs transition cursor-pointer flex items-center gap-1"
                      >
                        <Truck className="w-3.5 h-3.5" />
                        <span>Track Order</span>
                      </button>
                    </div>

                    {(order.scheduledDeliveryDate || order.deliveryNotes) && (
                      <div className="mt-2.5 pt-2 border-t border-gray-100 flex flex-wrap items-center justify-between gap-2 text-[10.5px]">
                        {order.scheduledDeliveryDate && (
                          <span className="text-brand-700 font-bold flex items-center gap-1">
                            <Calendar className="w-3 h-3 text-brand-500" />
                            Expected: {order.scheduledDeliveryDate}
                          </span>
                        )}
                        {order.deliveryNotes && (
                          <span className="text-gray-500 truncate max-w-full">{order.deliveryNotes}</span>
                        )}
                      </div>
                    )}
                  </div>
                );
              })
            )}
          </div>
        )}

        {/* Worker Bookings Tab Content matching Screen 8 */}
        {activeTab === 'workers' && (
          <div className="space-y-3">
            {bookings.length === 0 ? (
              <div className="bg-white rounded-2xl p-8 text-center border border-gray-200/80 my-4">
                <HardHat className="w-10 h-10 text-gray-300 mx-auto mb-2" />
                <p className="text-gray-500 text-xs">No worker bookings made yet.</p>
                <button
                  onClick={() => navigateTo('worker-categories')}
                  className="mt-3 px-4 py-1.5 bg-brand-500 text-white rounded-xl text-xs font-bold"
                >
                  Book a Worker
                </button>
              </div>
            ) : (
              bookings.map((booking) => (
                <div
                  key={booking.id}
                  onClick={() => setSelectedBooking(booking)}
                  className="bg-white rounded-2xl p-3.5 border border-gray-100 shadow-2xs hover:shadow-xs transition-all cursor-pointer group active:scale-98"
                >
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      <div className="w-14 h-14 rounded-xl overflow-hidden bg-gray-100 border border-gray-200 shrink-0">
                        <img
                          src={booking.workerPhoto || '/assets/worker_tile_fitter.png'}
                          alt={booking.workerName}
                          className="w-full h-full object-cover"
                        />
                      </div>

                      <div>
                        <h4 className="font-bold text-xs text-gray-900 group-hover:text-brand-500 transition-colors">
                          {booking.workerSkill || booking.workerName}
                        </h4>

                        <div className="text-[11px] text-gray-600 mt-0.5 flex items-center gap-1">
                          <Calendar className="w-3 h-3 text-gray-400" />
                          <span>{booking.date}, 9:00 AM</span>
                        </div>

                        <div className="mt-1">
                          <span
                            className={`text-[9.5px] font-bold px-2 py-0.5 rounded-full border ${getBookingStatusBadge(
                              booking.status
                            )}`}
                          >
                            {booking.status === 'Accepted' ? 'Upcoming' : booking.status}
                          </span>
                        </div>
                      </div>
                    </div>

                    <ChevronRight className="w-4 h-4 text-gray-400 group-hover:text-brand-500 group-hover:translate-x-0.5 transition-all" />
                  </div>
                </div>
              ))
            )}
          </div>
        )}
      </div>

      {/* Product Order Tracking Modal with Real-time Mapbox & 7-Step Workflow */}
      {selectedOrder && (
        <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/60 backdrop-blur-xs p-0 sm:p-4">
          <div className="bg-white w-full max-w-lg rounded-t-3xl sm:rounded-3xl overflow-hidden shadow-2xl p-5 sm:p-6 animate-slide-up max-h-[92vh] overflow-y-auto space-y-4">
            {/* Modal Header */}
            <div className="flex justify-between items-center pb-3 border-b border-gray-100">
              <div>
                <div className="flex items-center gap-2">
                  <h3 className="font-black text-base text-gray-900">Order #{selectedOrder.id}</h3>
                  <span
                    className={`text-[10px] font-bold px-2 py-0.5 rounded-full border ${getOrderStatusBadge(
                      selectedOrder.status
                    )}`}
                  >
                    {selectedOrder.status}
                  </span>
                </div>
                <p className="text-[10.5px] text-gray-400">Placed on {selectedOrder.createdAt}</p>
              </div>
              <button
                onClick={() => setSelectedOrder(null)}
                className="p-1.5 rounded-full text-gray-400 hover:text-gray-700 hover:bg-gray-100"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Scheduled Delivery Window Banner */}
            {selectedOrder.scheduledDeliveryDate && (
              <div className="p-3.5 bg-brand-50/70 border border-brand-200 rounded-2xl space-y-1">
                <div className="flex items-center gap-2 text-brand-700 font-bold text-xs">
                  <Calendar className="w-4 h-4 text-brand-500" />
                  <span>Scheduled Delivery Window</span>
                </div>
                <div className="text-sm font-black text-gray-900">
                  {selectedOrder.scheduledDeliveryWeekday}, {selectedOrder.scheduledDeliveryDate}
                </div>
                <div className="text-xs text-gray-600 font-semibold flex items-center gap-1.5">
                  <Clock className="w-3.5 h-3.5 text-gray-400" />
                  <span>Expected Arrival: {selectedOrder.scheduledDeliveryTime}</span>
                </div>
                {selectedOrder.deliveryNotes && (
                  <p className="text-[11px] text-gray-500 italic pt-1">
                    Notes: {selectedOrder.deliveryNotes}
                  </p>
                )}
              </div>
            )}

            {/* Interactive Mapbox GPS Route */}
            <div className="space-y-1.5">
              <div className="flex items-center justify-between text-xs">
                <span className="font-bold text-gray-800 flex items-center gap-1.5">
                  <Navigation className="w-3.5 h-3.5 text-brand-500" />
                  <span>Live Delivery Route &amp; Hub Tracking</span>
                </span>
                {selectedOrder.driverLocation?.active && (
                  <span className="text-[10.5px] text-emerald-600 font-bold flex items-center gap-1">
                    <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
                    GPS Live
                  </span>
                )}
              </div>

              <OrderDeliveryMap
                pickupLocation={selectedOrder.pickupLocation || {
                  name: 'Radhesh & Rudresh Central Stockyard & Quarry Hub',
                  address: 'Plot 42, Marble Industrial Complex, Banjara Hills Rd 12, Hyderabad',
                  phone: '+91 98480 12345',
                  coordinates: [78.4357, 17.4156],
                }}
                deliveryAddress={selectedOrder.siteAddress}
                deliveryCoordinates={selectedOrder.deliveryCoordinates || [78.3845, 17.4483]}
                driverLocation={selectedOrder.driverLocation}
                isOutForDelivery={selectedOrder.status === 'Out for Delivery'}
              />
            </div>

            {/* Dynamic Flipkart-Style Order Tracking Timeline */}
            <div className="py-2 space-y-3">
              <div className="flex items-center justify-between">
                <h4 className="font-black text-xs text-gray-900 uppercase tracking-wider">
                  Order Tracking Timeline
                </h4>
                <span className="text-[10px] font-bold text-brand-600 bg-brand-50 px-2 py-0.5 rounded-full border border-brand-200">
                  {selectedOrder.status}
                </span>
              </div>

              {selectedOrder.status === 'Cancelled' ? (
                <div className="p-3.5 bg-rose-50 border border-rose-200 rounded-2xl text-xs text-rose-800 font-bold flex items-center gap-2">
                  <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
                  <span>This order was cancelled. {selectedOrder.deliveryNotes || ''}</span>
                </div>
              ) : (
                <div className="space-y-3.5 relative pl-6 before:content-[''] before:absolute before:left-2.5 before:top-2 before:bottom-2 before:w-0.5 before:bg-slate-200">
                  {[
                    {
                      rank: 1,
                      title: 'Order Confirmed',
                      desc: 'Payment completed and order confirmed.',
                    },
                    {
                      rank: 2,
                      title: 'Order Processing',
                      desc: 'Your order is being processed by our stone specialists.',
                    },
                    {
                      rank: 3,
                      title: 'Getting Packed',
                      desc: 'Marble slabs are being cut, inspected, and packed securely.',
                    },
                    {
                      rank: 4,
                      title: 'Order Dispatched',
                      desc: 'Your order has been dispatched from our warehouse.',
                    },
                    {
                      rank: 5,
                      title: 'In Transit',
                      desc: 'Your order is currently in transit toward your delivery site.',
                    },
                    {
                      rank: 6,
                      title:
                        getStatusRank(selectedOrder.status) === 6
                          ? selectedOrder.status
                          : 'Expected Arrival',
                      desc: selectedOrder.scheduledDeliveryDate
                        ? `Expected delivery: ${selectedOrder.scheduledDeliveryDate}${selectedOrder.scheduledDeliveryTime ? ' (' + selectedOrder.scheduledDeliveryTime + ')' : ''}`
                        : 'Scheduled for upcoming site arrival.',
                    },
                    {
                      rank: 7,
                      title: 'Delivered',
                      desc: 'Your order has been delivered successfully.',
                    },
                  ].map((item, i) => {
                    const currentRank = getStatusRank(selectedOrder.status);
                    const isDone = currentRank >= item.rank;
                    const isCurrent = currentRank === item.rank;

                    return (
                      <div key={i} className="relative">
                        <span
                          className={`absolute -left-6 top-0.5 w-4 h-4 rounded-full border-2 flex items-center justify-center text-[9px] font-black transition-all ${
                            isDone
                              ? 'bg-emerald-500 border-white text-white ring-2 ring-emerald-200'
                              : 'bg-white border-gray-300 text-gray-400'
                          } ${isCurrent ? 'bg-brand-500 ring-3 ring-brand-200 scale-110' : ''}`}
                        >
                          {isDone ? '✓' : ''}
                        </span>
                        <div
                          className={`text-xs ${
                            isCurrent
                              ? 'font-black text-brand-600'
                              : isDone
                              ? 'font-bold text-gray-900'
                              : 'font-medium text-gray-400'
                          }`}
                        >
                          {item.title}
                        </div>
                        <div className="text-[10.5px] text-gray-500">
                          {isCurrent && selectedOrder.deliveryNotes ? selectedOrder.deliveryNotes : item.desc}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}

              {/* Preserved Admin Tracking History */}
              {selectedOrder.statusHistory && selectedOrder.statusHistory.length > 0 && (
                <div className="pt-2">
                  <div className="text-[10px] font-extrabold uppercase tracking-wider text-gray-400 mb-1.5">
                    Latest Updates &amp; History
                  </div>
                  <div className="bg-slate-50 rounded-2xl border border-gray-200 divide-y divide-gray-100 max-h-40 overflow-y-auto">
                    {[...selectedOrder.statusHistory].reverse().map((ev, idx) => (
                      <div key={idx} className="p-2.5 text-[11px] flex items-start justify-between gap-2">
                        <div>
                          <span className="font-bold text-gray-900">{ev.status}</span>
                          {ev.notes && <p className="text-[10px] text-gray-600 mt-0.5">{ev.notes}</p>}
                        </div>
                        <span className="text-[9.5px] font-mono text-gray-400 shrink-0">
                          {new Date(ev.timestamp).toLocaleDateString('en-GB', { day: '2-digit', month: 'short' })},{' '}
                          {new Date(ev.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>

            {/* Pickup & Delivery Addresses */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-[11px]">
              <div className="p-3 bg-slate-50 rounded-xl border border-gray-200">
                <span className="font-bold text-gray-700 block uppercase text-[10px]">Pickup Quarry Hub</span>
                <span className="font-semibold text-gray-900 block mt-0.5">
                  {selectedOrder.pickupLocation?.name || 'Radhesh & Rudresh Central Stockyard'}
                </span>
                <span className="text-gray-500 text-[10px] block mt-0.5">
                  {selectedOrder.pickupLocation?.address || 'Plot 42, Banjara Hills, Hyderabad'}
                </span>
              </div>

              <div className="p-3 bg-pink-50/50 rounded-xl border border-pink-100">
                <span className="font-bold text-brand-700 block uppercase text-[10px]">Delivery Site Address</span>
                <span className="font-semibold text-gray-900 block mt-0.5">
                  {selectedOrder.contactName || selectedOrder.customerName || 'Customer'}
                </span>
                <span className="text-gray-600 text-[10px] block mt-0.5">
                  {selectedOrder.siteAddress}
                </span>
              </div>
            </div>

            {/* Order Items & Billed Amount */}
            <div className="bg-gray-50 p-3 rounded-2xl border border-gray-200 space-y-2 text-xs">
              <div className="font-bold text-gray-700 text-[11px] uppercase">Ordered Marble Items</div>
              {selectedOrder.items.map((it, idx) => (
                <div key={idx} className="flex justify-between items-center">
                  <span className="text-gray-800">{it.product.name} ({it.areaSqFt} Sq.ft)</span>
                  <span className="font-bold text-gray-900">₹{it.subtotal.toLocaleString()}</span>
                </div>
              ))}
              <div className="pt-2 border-t border-gray-200 flex justify-between font-black text-gray-900">
                <span>Total Amount ({selectedOrder.paymentMethod})</span>
                <span className="text-brand-600 text-sm">₹{selectedOrder.totalAmount.toLocaleString()}</span>
              </div>
            </div>

            {/* Modal Actions */}
            <div className="pt-2 flex gap-2">
              {selectedOrder.status !== 'Delivered' && selectedOrder.status !== 'Cancelled' && (
                <button
                  onClick={() => {
                    cancelOrder(selectedOrder.id);
                    setSelectedOrder(null);
                  }}
                  className="flex-1 py-2.5 border border-red-300 text-red-600 hover:bg-red-50 rounded-xl text-xs font-bold transition"
                >
                  Cancel Order
                </button>
              )}
              <button
                onClick={() => setSelectedOrder(null)}
                className="flex-1 py-2.5 bg-slate-900 text-white rounded-xl text-xs font-bold transition hover:bg-slate-800"
              >
                Close Tracking
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Worker Booking Tracking Modal */}
      {selectedBooking && (
        <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/60 backdrop-blur-xs p-0 sm:p-4">
          <div className="bg-white w-full max-w-md rounded-t-3xl sm:rounded-2xl overflow-hidden shadow-2xl p-5 animate-slide-up max-h-[90vh] overflow-y-auto">
            <div className="flex justify-between items-center pb-3 border-b border-gray-100">
              <div>
                <h3 className="font-black text-sm text-gray-900">Booking #{selectedBooking.id}</h3>
                <p className="text-[10px] text-gray-500">{selectedBooking.workerName}</p>
              </div>
              <button
                onClick={() => setSelectedBooking(null)}
                className="p-1 rounded-full text-gray-400 hover:text-gray-700"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Live Worker Status */}
            <div className="py-4">
              <h4 className="font-bold text-xs text-gray-900 mb-3">Live Service Status</h4>
              <div className="space-y-4 relative pl-6 before:content-[''] before:absolute before:left-2.5 before:top-2 before:bottom-2 before:w-0.5 before:bg-brand-200">
                {[
                  { step: 'Booking Requested', desc: 'Request broadcast to worker', done: true },
                  { step: 'Worker Accepted', desc: 'Worker confirmed date & slot', done: true },
                  { step: 'On the Way to Site', desc: 'Traveling to site with tools', done: selectedBooking.status === 'On the Way' || selectedBooking.status === 'Completed' },
                  { step: 'Work In Progress / Completed', desc: 'Job execution and sign-off', done: selectedBooking.status === 'Completed' }
                ].map((item, i) => (
                  <div key={i} className="relative">
                    <span
                      className={`absolute -left-6 top-0.5 w-3.5 h-3.5 rounded-full border-2 ${
                        item.done
                          ? 'bg-brand-500 border-white ring-2 ring-brand-300'
                          : 'bg-white border-gray-300'
                      }`}
                    />
                    <div className="font-bold text-xs text-gray-900">{item.step}</div>
                    <div className="text-[10.5px] text-gray-500">{item.desc}</div>
                  </div>
                ))}
              </div>
            </div>

            {/* Booking Details Card */}
            <div className="bg-gray-50 p-3 rounded-xl border border-gray-200 space-y-1.5 text-xs mb-4">
              <div className="flex justify-between">
                <span className="text-gray-500">Scheduled Date:</span>
                <span className="font-bold text-gray-900">{selectedBooking.date}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-500">Time Window:</span>
                <span className="font-bold text-gray-900">{selectedBooking.timeSlot}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-500">Team Size:</span>
                <span className="font-bold text-gray-900">{selectedBooking.numberOfWorkers} Worker(s)</span>
              </div>
              <div className="flex justify-between pt-1 border-t border-gray-200">
                <span className="font-bold text-gray-900">Total Charges:</span>
                <span className="font-black text-brand-500">₹{selectedBooking.totalAmount}</span>
              </div>
            </div>

            {/* Action buttons */}
            <div className="flex gap-2">
              <button
                onClick={() => alert(`Calling assigned worker...`)}
                className="flex-1 py-2.5 bg-brand-500 text-white rounded-xl text-xs font-bold flex items-center justify-center gap-1.5"
              >
                <Phone className="w-3.5 h-3.5" />
                <span>Call Worker</span>
              </button>

              {selectedBooking.status === 'Completed' ? (
                <button
                  onClick={() => setRatingModal(selectedBooking.id)}
                  className="flex-1 py-2.5 border border-brand-500 text-brand-600 rounded-xl text-xs font-bold"
                >
                  Rate Worker ★
                </button>
              ) : (
                <button
                  onClick={() => {
                    cancelBooking(selectedBooking.id);
                    setSelectedBooking(null);
                  }}
                  className="py-2.5 px-3 border border-red-300 text-red-500 rounded-xl text-xs font-bold"
                >
                  Cancel
                </button>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Rating Modal */}
      {ratingModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4">
          <div className="bg-white rounded-2xl p-5 max-w-sm w-full text-center space-y-3">
            <h3 className="font-black text-sm text-gray-900">Rate Your Service Experience</h3>
            <p className="text-xs text-gray-500">How was the skill and precision of your worker?</p>
            <div className="flex justify-center gap-2 py-2 text-amber-400">
              {[1, 2, 3, 4, 5].map((star) => (
                <Star key={star} className="w-8 h-8 fill-amber-400 cursor-pointer hover:scale-110 transition" />
              ))}
            </div>
            <button
              onClick={() => {
                alert('Thank you! Your feedback helps us maintain premium quality workers.');
                setRatingModal(null);
              }}
              className="w-full py-2.5 bg-brand-500 text-white rounded-xl text-xs font-bold"
            >
              Submit Review
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
