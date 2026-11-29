'use client';

import React, { useState } from 'react';
import {
  Search,
  Filter,
  CheckCircle2,
  Clock,
  Truck,
  Building,
  User,
  Phone,
  Check,
  AlertCircle,
} from 'lucide-react';

interface VendorOrder {
  id: string;
  orderNumber: string;
  customerName: string;
  date: string;
  amount: string;
  status: 'New' | 'Confirmed' | 'Ongoing' | 'Completed';
  items: string;
}

export default function VendorOrdersPage() {
  const [activeTab, setActiveTab] = useState<'New' | 'Confirmed' | 'Ongoing' | 'Completed'>('New');
  const [search, setSearch] = useState('');
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  const [orders, setOrders] = useState<VendorOrder[]>([
    {
      id: 'ord-1',
      orderNumber: '#RR102458',
      customerName: 'Amit Sharma',
      date: '12 Mar 2026, 10:24 AM',
      amount: '₹ 24,950',
      status: 'New',
      items: '50 Bags UltraTech Cement + 1,000 Red Bricks',
    },
    {
      id: 'ord-2',
      orderNumber: '#RR102457',
      customerName: 'Neha Patil',
      date: '12 Mar 2026, 09:48 AM',
      amount: '₹ 68,400',
      status: 'New',
      items: '1.2 Tons TMT Steel Bar (12 mm)',
    },
    {
      id: 'ord-3',
      orderNumber: '#RR102456',
      customerName: 'Suresh Builders',
      date: '12 Mar 2026, 09:12 AM',
      amount: '₹ 1,42,000',
      status: 'New',
      items: '320 Sq.Ft. Italian Statuario White Marble Slabs',
    },
    {
      id: 'ord-4',
      orderNumber: '#RR102455',
      customerName: 'Om Infra Projects',
      date: '11 Mar 2026, 06:34 PM',
      amount: '₹ 37,500',
      status: 'New',
      items: '20 Tons Fine Construction River Sand',
    },
    {
      id: 'ord-5',
      orderNumber: '#RR102450',
      customerName: 'Kailash Stone Works',
      date: '10 Mar 2026, 02:15 PM',
      amount: '₹ 84,200',
      status: 'Confirmed',
      items: 'Black Galaxy Granite Kitchen Slabs',
    },
    {
      id: 'ord-6',
      orderNumber: '#RR102444',
      customerName: 'Vikramaditya Reddy',
      date: '08 Mar 2026, 11:30 AM',
      amount: '₹ 1,12,000',
      status: 'Ongoing',
      items: 'Statuario Marble & CNC Custom Jali Work',
    },
  ]);

  const tabs = [
    { label: 'New (32)', value: 'New' as const },
    { label: 'Confirmed (108)', value: 'Confirmed' as const },
    { label: 'Ongoing (64)', value: 'Ongoing' as const },
    { label: 'Completed (820)', value: 'Completed' as const },
  ];

  const handleConfirmOrder = (orderId: string) => {
    setOrders((prev) =>
      prev.map((o) => (o.id === orderId ? { ...o, status: 'Confirmed' } : o))
    );
    setSuccessMsg(`Order confirmed! Dispatch request sent to logistics hub.`);
    setTimeout(() => setSuccessMsg(null), 3000);
  };

  const filtered = orders.filter((o) => {
    const matchesTab = o.status === activeTab;
    const matchesSearch =
      o.customerName.toLowerCase().includes(search.toLowerCase()) ||
      o.orderNumber.toLowerCase().includes(search.toLowerCase());
    return matchesTab && matchesSearch;
  });

  return (
    <div className="w-full max-w-full overflow-x-hidden p-3 sm:p-6 lg:p-8 space-y-4 max-w-5xl mx-auto font-sans">
      {/* Top Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-1">
        <div>
          <h1 className="text-lg font-black text-gray-900 tracking-tight">Order Management</h1>
          <p className="text-xs text-gray-500">Live incoming orders from developers and homeowners</p>
        </div>
      </div>

      {successMsg && (
        <div className="p-3 bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-bold rounded-xl flex items-center gap-2 animate-in fade-in">
          <CheckCircle2 className="w-4 h-4 text-emerald-600" />
          <span>{successMsg}</span>
        </div>
      )}

      {/* Status Tabs matching image copy 25.png Screen 5 */}
      <div className="w-full max-w-full overflow-x-auto pb-1.5 scrollbar-none flex items-center gap-2">
        {tabs.map((t) => {
          const isActive = activeTab === t.value;
          return (
            <button
              key={t.value}
              onClick={() => setActiveTab(t.value)}
              className={`px-4 py-2 rounded-xl text-xs font-bold whitespace-nowrap transition cursor-pointer ${
                isActive
                  ? 'bg-brand-500 text-white shadow-xs'
                  : 'bg-white text-gray-600 border border-gray-200 hover:bg-gray-50'
              }`}
            >
              {t.label}
            </button>
          );
        })}
      </div>

      {/* Orders List matching image copy 25.png Screen 5 */}
      <div className="space-y-3">
        {filtered.length === 0 ? (
          <div className="py-12 bg-white rounded-2xl border border-gray-100 text-center text-xs text-gray-400">
            No orders found under {activeTab} status.
          </div>
        ) : (
          filtered.map((ord) => (
            <div
              key={ord.id}
              className="p-4 bg-white rounded-2xl border border-gray-100 shadow-2xs hover:shadow-md transition space-y-3"
            >
              <div className="flex items-start justify-between gap-2">
                <div>
                  <h3 className="font-bold text-sm text-gray-900">{ord.customerName}</h3>
                  <div className="text-[11px] text-gray-500 mt-0.5 font-mono">
                    Order ID: <span className="font-bold text-gray-700">{ord.orderNumber}</span>
                  </div>
                  <div className="text-[10px] text-gray-400 mt-0.5">{ord.date}</div>
                </div>

                <div className="text-right">
                  <div className="text-base sm:text-lg font-black text-gray-900 tracking-tight">
                    {ord.amount}
                  </div>
                  <span
                    className={`inline-block px-2 py-0.5 rounded-full text-[9.5px] font-bold mt-0.5 ${
                      ord.status === 'New'
                        ? 'bg-amber-50 text-amber-700'
                        : ord.status === 'Confirmed'
                        ? 'bg-blue-50 text-blue-700'
                        : 'bg-emerald-50 text-emerald-700'
                    }`}
                  >
                    {ord.status}
                  </span>
                </div>
              </div>

              {/* Items summary */}
              <div className="p-2.5 bg-slate-50 rounded-xl text-xs text-gray-700 font-medium">
                {ord.items}
              </div>

              {/* Action Button matching screenshot */}
              <div className="flex items-center justify-end gap-2 pt-1">
                {ord.status === 'New' ? (
                  <button
                    onClick={() => handleConfirmOrder(ord.id)}
                    className="px-4 py-2 bg-gradient-to-r from-brand-600 to-pink-600 hover:from-brand-700 hover:to-pink-700 text-white font-bold rounded-xl text-xs shadow-md shadow-brand-500/20 active:scale-95 transition cursor-pointer"
                  >
                    Confirm Order
                  </button>
                ) : (
                  <div className="text-xs font-bold text-emerald-600 flex items-center gap-1">
                    <Check className="w-3.5 h-3.5" />
                    <span>Order Confirmed & Processing</span>
                  </div>
                )}
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
}
