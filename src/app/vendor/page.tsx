'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import {
  Package,
  ShoppingBag,
  FileText,
  TrendingUp,
  Wallet,
  AlertTriangle,
  ChevronRight,
  Store,
  ArrowUpRight,
  Clock,
  CheckCircle2,
  Users,
  Layers,
  Sparkles,
  Building,
} from 'lucide-react';

export default function VendorDashboardPage() {
  const [vendor, setVendor] = useState<any>({
    name: 'Rudresh Stores',
    businessName: 'Rudresh Construction Supplies',
    totalProducts: 248,
    totalOrders: 1026,
    pendingOrders: 32,
    revenue: 1284500,
    walletBalance: 475200,
    lowStockCount: 7,
  });

  const [liveStatus, setLiveStatus] = useState<'approved' | 'pending' | 'rejected' | 'changes_requested'>('approved');
  const [statusMessage, setStatusMessage] = useState<string | null>(null);

  useEffect(() => {
    if (typeof window !== 'undefined') {
      const stored = localStorage.getItem('rr_vendor_session');
      if (stored) {
        try {
          const v = JSON.parse(stored);
          setVendor((prev: any) => ({
            ...prev,
            ...v,
            name: v.name || v.businessName || prev.name,
          }));
        } catch {}
      }
    }

    const syncSession = async () => {
      try {
        const res = await fetch('/api/auth/session', { cache: 'no-store' });
        if (res.ok) {
          const data = await res.json();
          if (data?.authenticated && data?.user) {
            setVendor((prev: any) => ({ ...prev, ...data.user }));
            const st = (data.user.status || 'approved') as any;
            setLiveStatus(st);
            setStatusMessage(data.user.rejectionReason || data.user.requestedChanges || null);
          }
        }
      } catch {}
    };

    syncSession();

    let es: EventSource | null = null;
    try {
      es = new EventSource('/api/events?role=vendor');
      ['vendor.approved', 'vendor.rejected', 'vendor.changes_requested', 'product.approved', 'product.rejected', 'application:updated'].forEach(
        (ev) => es?.addEventListener(ev, syncSession)
      );
    } catch {}

    return () => es?.close();
  }, []);

  if (liveStatus !== 'approved') {
    return (
      <div className="w-full max-w-xl mx-auto p-6 my-12 bg-white rounded-3xl border border-gray-100 shadow-xl text-center space-y-4">
        <div className="w-14 h-14 rounded-full bg-amber-50 border border-amber-200 flex items-center justify-center mx-auto">
          <Clock className="w-7 h-7 text-amber-600" />
        </div>
        <h2 className="text-lg font-black text-gray-900 capitalize">
          Vendor Application {liveStatus.replace('_', ' ')}
        </h2>
        <p className="text-xs text-gray-600">
          {statusMessage ||
            'Your vendor registration is awaiting Admin approval in Centralized Approvals Hub. This page will unlock automatically once approved.'}
        </p>
        <Link
          href="/vendor/login"
          className="inline-block px-5 py-2.5 bg-brand-500 text-white rounded-xl text-xs font-bold"
        >
          Back to Vendor Login
        </Link>
      </div>
    );
  }

  return (
    <div className="w-full max-w-full overflow-x-hidden p-3 sm:p-6 lg:p-8 space-y-5 max-w-5xl mx-auto font-sans">
      {/* Mobile Title Bar (for < md) */}
      <div className="flex md:hidden items-center justify-between pb-1">
        <div>
          <h1 className="text-base font-black text-gray-900 tracking-tight">Vendor Dashboard</h1>
          <p className="text-[11px] text-gray-500">Overview of products, orders and earnings</p>
        </div>
        <Link
          href="/vendor/wallet"
          className="px-2.5 py-1 bg-pink-50 border border-pink-200 text-brand-600 rounded-xl text-xs font-black"
        >
          ₹ 4.75L
        </Link>
      </div>

      {/* Greeting */}
      <div className="flex items-center justify-between">
        <h2 className="text-base sm:text-lg font-black text-gray-900 flex items-center gap-2">
          <span>Hello, {vendor.name || 'Rudresh Stores'}</span>
          <span className="text-xl">👋</span>
        </h2>
        <span className="hidden sm:inline-block px-2.5 py-0.5 bg-emerald-50 text-emerald-700 text-xs font-bold rounded-full border border-emerald-200">
          Verified Quarry & Vendor Partner
        </span>
      </div>

      {/* Hero Banner matching image copy 25.png Screen 3 */}
      <div className="relative overflow-hidden rounded-2xl bg-gradient-to-r from-brand-600 via-pink-600 to-rose-500 p-5 sm:p-6 text-white shadow-xl shadow-brand-500/20">
        {/* Abstract background circles */}
        <div className="absolute -top-10 -right-10 w-48 h-48 bg-white/10 rounded-full blur-2xl pointer-events-none" />
        <div className="absolute -bottom-10 -left-10 w-48 h-48 bg-black/10 rounded-full blur-xl pointer-events-none" />

        <div className="relative z-10 flex items-center justify-between gap-4">
          <div className="space-y-1.5 max-w-md">
            <h3 className="text-base sm:text-xl font-black tracking-tight leading-snug">
              Grow Your Business with Radhesh & Rudresh
            </h3>
            <p className="text-xs sm:text-sm text-pink-100 font-medium">
              List products, manage orders, track earnings & more.
            </p>
            <div className="pt-2 flex items-center gap-2">
              <Link
                href="/vendor/products"
                className="px-3.5 py-1.5 bg-white text-brand-600 hover:bg-pink-50 font-bold text-xs rounded-xl shadow-xs transition"
              >
                + Add New Products
              </Link>
              <Link
                href="/vendor/orders"
                className="px-3.5 py-1.5 bg-white/20 hover:bg-white/30 text-white font-bold text-xs rounded-xl backdrop-blur-xs transition"
              >
                View Orders (32)
              </Link>
            </div>
          </div>

          {/* Building graphic illustration matching screenshot */}
          <div className="hidden sm:flex items-center justify-center w-24 h-24 rounded-2xl bg-white/15 backdrop-blur-md border border-white/20 shadow-inner shrink-0">
            <Building className="w-12 h-12 text-white/90" />
          </div>
        </div>
      </div>

      {/* 4 Stats Cards in 2x2 Grid matching image copy 25.png Screen 3 */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        {/* Card 1: Total Products */}
        <Link
          href="/vendor/products"
          className="bg-white p-4 rounded-2xl border border-gray-100 shadow-2xs hover:shadow-md hover:border-brand-200 transition group block"
        >
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs font-semibold text-gray-500">Total Products</span>
            <div className="w-8 h-8 rounded-xl bg-slate-50 text-gray-600 flex items-center justify-center group-hover:scale-105 transition-transform">
              <Package className="w-4 h-4" />
            </div>
          </div>
          <div className="text-xl sm:text-2xl font-black text-gray-900 tracking-tight">
            {vendor.totalProducts || 248}
          </div>
          <span className="text-[10px] text-brand-600 font-bold mt-1 inline-block">
            View catalog &rarr;
          </span>
        </Link>

        {/* Card 2: Total Orders */}
        <Link
          href="/vendor/orders"
          className="bg-white p-4 rounded-2xl border border-gray-100 shadow-2xs hover:shadow-md hover:border-brand-200 transition group block"
        >
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs font-semibold text-gray-500">Total Orders</span>
            <div className="w-8 h-8 rounded-xl bg-pink-50 text-brand-500 flex items-center justify-center group-hover:scale-105 transition-transform">
              <ShoppingBag className="w-4 h-4" />
            </div>
          </div>
          <div className="text-xl sm:text-2xl font-black text-gray-900 tracking-tight">
            {(vendor.totalOrders || 1026).toLocaleString()}
          </div>
          <span className="text-[10px] text-emerald-600 font-bold mt-1 inline-block">
            All-time fulfilled
          </span>
        </Link>

        {/* Card 3: Pending Orders */}
        <Link
          href="/vendor/orders"
          className="bg-white p-4 rounded-2xl border border-gray-100 shadow-2xs hover:shadow-md hover:border-brand-200 transition group block"
        >
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs font-semibold text-gray-500">Pending Orders</span>
            <div className="w-8 h-8 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center group-hover:scale-105 transition-transform">
              <FileText className="w-4 h-4" />
            </div>
          </div>
          <div className="text-xl sm:text-2xl font-black text-amber-600 tracking-tight">
            {vendor.pendingOrders || 32}
          </div>
          <span className="text-[10px] text-amber-600 font-bold mt-1 inline-block">
            Action required &rarr;
          </span>
        </Link>

        {/* Card 4: Revenue */}
        <Link
          href="/vendor/wallet"
          className="bg-white p-4 rounded-2xl border border-gray-100 shadow-2xs hover:shadow-md hover:border-brand-200 transition group block"
        >
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs font-semibold text-gray-500">Revenue</span>
            <div className="w-8 h-8 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center group-hover:scale-105 transition-transform">
              <TrendingUp className="w-4 h-4" />
            </div>
          </div>
          <div className="text-xl sm:text-2xl font-black text-gray-900 tracking-tight">
            ₹ 12,84,500
          </div>
          <span className="text-[10px] text-emerald-600 font-bold mt-1 inline-block">
            + 18.2% this month
          </span>
        </Link>
      </div>

      {/* Wallet Balance Card matching image copy 25.png Screen 3 */}
      <Link
        href="/vendor/wallet"
        className="p-4 bg-white rounded-2xl border border-gray-100 shadow-2xs flex items-center justify-between hover:shadow-md hover:border-brand-200 transition cursor-pointer group"
      >
        <div className="flex items-center gap-3.5">
          <div className="w-10 h-10 rounded-xl bg-pink-50 border border-pink-100 text-brand-600 flex items-center justify-center group-hover:scale-105 transition-transform">
            <Wallet className="w-5 h-5" />
          </div>
          <div>
            <span className="text-xs font-semibold text-gray-500">Wallet Balance</span>
            <div className="text-base sm:text-lg font-black text-gray-900 tracking-tight">
              ₹ 4,75,200
            </div>
          </div>
        </div>

        <div className="flex items-center gap-1 text-xs font-bold text-brand-600 group-hover:translate-x-0.5 transition-transform">
          <span className="hidden sm:inline">Withdraw</span>
          <ChevronRight className="w-4 h-4 text-gray-400 group-hover:text-brand-600" />
        </div>
      </Link>

      {/* Low-Stock Alerts Card matching image copy 25.png Screen 3 */}
      <Link
        href="/vendor/inventory"
        className="p-4 bg-amber-50/70 border border-amber-200/80 rounded-2xl flex items-center justify-between hover:bg-amber-50 transition cursor-pointer group"
      >
        <div className="flex items-center gap-3.5">
          <div className="w-10 h-10 rounded-xl bg-amber-100 text-amber-700 flex items-center justify-center">
            <AlertTriangle className="w-5 h-5" />
          </div>
          <div>
            <span className="text-xs font-bold text-amber-900">Low-Stock Alerts</span>
            <div className="text-xs font-medium text-amber-700">
              7 products are running low on stock
            </div>
          </div>
        </div>

        <ChevronRight className="w-4 h-4 text-amber-600 group-hover:translate-x-0.5 transition-transform" />
      </Link>

      {/* Operations Quick Links */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-2">
        <Link
          href="/vendor/products"
          className="p-3 bg-white border border-gray-100 rounded-xl text-center hover:bg-slate-50 transition"
        >
          <Package className="w-5 h-5 mx-auto text-brand-500 mb-1" />
          <span className="text-xs font-bold text-gray-800 block">Manage Products</span>
          <span className="text-[10px] text-gray-400">248 listed items</span>
        </Link>
        <Link
          href="/vendor/inventory"
          className="p-3 bg-white border border-gray-100 rounded-xl text-center hover:bg-slate-50 transition"
        >
          <Layers className="w-5 h-5 mx-auto text-blue-500 mb-1" />
          <span className="text-xs font-bold text-gray-800 block">Stock & Warehouse</span>
          <span className="text-[10px] text-gray-400">Live quantity tracker</span>
        </Link>
        <Link
          href="/vendor/workers"
          className="p-3 bg-white border border-gray-100 rounded-xl text-center hover:bg-slate-50 transition"
        >
          <Users className="w-5 h-5 mx-auto text-purple-500 mb-1" />
          <span className="text-xs font-bold text-gray-800 block">My Workers</span>
          <span className="text-[10px] text-gray-400">Staff & logistics roster</span>
        </Link>
        <Link
          href="/vendor/profile"
          className="p-3 bg-white border border-gray-100 rounded-xl text-center hover:bg-slate-50 transition"
        >
          <Store className="w-5 h-5 mx-auto text-emerald-500 mb-1" />
          <span className="text-xs font-bold text-gray-800 block">Shop Profile</span>
          <span className="text-[10px] text-gray-400">Operating hours & KYC</span>
        </Link>
      </div>
    </div>
  );
}
