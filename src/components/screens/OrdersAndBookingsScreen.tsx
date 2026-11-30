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
    setSelectedProduct
  } = useApp();

  const [activeTab, setActiveTab] = useState<'products' | 'workers'>('products');
  const [selectedOrder, setSelectedOrder] = useState<ProductOrder | null>(null);
  const [selectedBooking, setSelectedBooking] = useState<WorkerBooking | null>(null);
  const [ratingModal, setRatingModal] = useState<string | null>(null);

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

  const getStepCompleted = (stepStatus: OrderStatus, currentStatus: OrderStatus) => {
    const statusOrder: OrderStatus[] = [
      'Placed',
      'Confirmed',
      'Preparing',
      'Ready for Pickup',
      'Picked Up',
      'Out for Delivery',
      'Delivered',
    ];
    const normalized = currentStatus === 'Packed' ? 'Preparing' : currentStatus === 'Dispatched' ? 'Out for Delivery' : currentStatus;
    const currentIndex = statusOrder.indexOf(normalized as OrderStatus);
    const stepIndex = statusOrder.indexOf(stepStatus);
    return stepIndex <= currentIndex;
  };

  const getOrderStatusBadge = (status: OrderStatus) => {
    switch (status) {
      case 'Delivered':
        return 'bg-emerald-50 text-emerald-700 border-emerald-200';
      case 'Dispatched':
        return 'bg-blue-50 text-blue-700 border-blue-200';
      case 'Packed':
      case 'Confirmed':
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
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-3">
                        <div className="w-14 h-14 rounded-xl overflow-hidden bg-gray-100 border border-gray-200 shrink-0">
                          <img
                            src={firstItem?.product.image || '/assets/prod_italian_white.png'}
                            alt={firstItem?.product.name}
                            className="w-full h-full object-cover"
                          />
                        </div>

                        <div>
                          <h4 className="font-bold text-xs text-gray-900 group-hover:text-brand-500 transition-colors">
                            {firstItem?.product.name || 'Marble Order'}
                            {order.items.length > 1 && ` + ${order.items.length - 1} more`}
                          </h4>

                          <div className="text-xs font-black text-gray-800 mt-0.5">
                            ₹{order.totalAmount.toLocaleString()}{' '}
                            <span className="text-[10px] text-gray-500 font-normal">
                              ({firstItem?.areaSqFt} Sq.ft)
                            </span>
                          </div>

                          <div className="mt-1">
                            <span
                              className={`text-[9.5px] font-bold px-2 py-0.5 rounded-full border ${getOrderStatusBadge(
                                order.status
                              )}`}
                            >
                              {order.status === 'Dispatched' ? 'In Transit' : order.status}
                            </span>
                          </div>
                        </div>
                      </div>

                      <ChevronRight className="w-4 h-4 text-gray-400 group-hover:text-brand-500 group-hover:translate-x-0.5 transition-all" />
                    </div>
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

            {/* 7-Step Visual Timeline */}
            <div className="py-2">
              <h4 className="font-black text-xs text-gray-900 mb-3 uppercase tracking-wider">
                Order Status Workflow
              </h4>
              <div className="space-y-3.5 relative pl-6 before:content-[''] before:absolute before:left-2.5 before:top-2 before:bottom-2 before:w-0.5 before:bg-slate-200">
                {[
                  {
                    step: 'Placed',
                    title: '1. Order Placed',
                    desc: 'Order received and logged in central quarry queue.',
                  },
                  {
                    step: 'Confirmed',
                    title: '2. Order Confirmed',
                    desc: selectedOrder.scheduledDeliveryDate
                      ? `Scheduled for ${selectedOrder.scheduledDeliveryWeekday}, ${selectedOrder.scheduledDeliveryDate} (${selectedOrder.scheduledDeliveryTime})`
                      : 'Confirmed by admin team. Awaiting schedule.',
                  },
                  {
                    step: 'Preparing',
                    title: '3. Preparing & Processing',
                    desc: 'Marble slabs selected, edge-cut, and secured on transport pallets.',
                  },
                  {
                    step: 'Ready for Pickup',
                    title: '4. Ready for Pickup',
                    desc: 'Staged at quarry bay ready for fleet dispatch.',
                  },
                  {
                    step: 'Picked Up',
                    title: '5. Picked Up',
                    desc: 'Loaded onto crane transport vehicle by Radhesh & Rudresh crew.',
                  },
                  {
                    step: 'Out for Delivery',
                    title: '6. Out for Delivery',
                    desc: 'Vehicle in transit to customer site with live GPS broadcast.',
                  },
                  {
                    step: 'Delivered',
                    title: '7. Delivered Successfully',
                    desc: 'Unloaded and verified by customer at site.',
                  },
                ].map((item, i) => {
                  const isDone = getStepCompleted(item.step as OrderStatus, selectedOrder.status);
                  const isCurrent =
                    selectedOrder.status === item.step ||
                    (selectedOrder.status === 'Packed' && item.step === 'Preparing') ||
                    (selectedOrder.status === 'Dispatched' && item.step === 'Out for Delivery');

                  return (
                    <div key={i} className="relative">
                      <span
                        className={`absolute -left-6 top-0.5 w-3.5 h-3.5 rounded-full border-2 transition-all ${
                          isDone
                            ? 'bg-brand-500 border-white ring-2 ring-brand-300'
                            : 'bg-white border-gray-300'
                        } ${isCurrent ? 'ring-3 ring-brand-500 scale-110' : ''}`}
                      />
                      <div className={`text-xs ${isCurrent ? 'font-black text-brand-600' : isDone ? 'font-bold text-gray-900' : 'text-gray-400'}`}>
                        {item.title}
                      </div>
                      <div className="text-[10.5px] text-gray-500">{item.desc}</div>
                    </div>
                  );
                })}
              </div>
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
