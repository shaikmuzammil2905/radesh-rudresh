'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import {
  TrendingUp,
  DollarSign,
  Download,
  Calendar,
  CreditCard,
  Building,
  ArrowUpRight,
  Filter,
  Store,
  Users,
  Home,
  ShoppingBag,
} from 'lucide-react';
import { AdminHeader } from '@/components/admin/AdminHeader';

const formatPrice = (val?: number | string) => {
  if (val === undefined || val === null || val === '') return '0';
  const num = typeof val === 'string' ? parseFloat(val) : val;
  if (isNaN(num)) return '0';
  return num.toString().replace(/\B(?=(\d{3})+(?!\d))/g, ',');
};

export default function SalesAdminPage() {
  const [stats] = useState({
    grossSales: 48672000,
    platformCommission: 6245000,
    vendorPayouts: 39427000,
    workerPayouts: 3000000,
  });

  return (
    <div className="min-h-screen bg-[#F8FAFC]">
      <AdminHeader
        title="Marketplace Sales & Revenue Ledger"
        breadcrumbs={[{ label: 'Sales' }]}
      />

      <div className="p-3 sm:p-6 lg:p-8 space-y-6 max-w-[1700px] mx-auto">
        {/* Quick Nav Bar */}
        <div className="flex items-center gap-2 overflow-x-auto pb-1 scrollbar-none">
          <Link
            href="/admin/dashboard"
            className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white hover:bg-slate-50 text-gray-700 font-bold text-xs border border-gray-200 shadow-2xs transition shrink-0"
          >
            <Home className="w-3.5 h-3.5 text-brand-500" />
            <span>Home / Dashboard</span>
          </Link>
          <Link
            href="/admin/vendors"
            className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white hover:bg-amber-50 hover:text-amber-700 text-gray-700 font-bold text-xs border border-gray-200 shadow-2xs transition shrink-0"
          >
            <Store className="w-3.5 h-3.5 text-amber-500" />
            <span>Vendors</span>
          </Link>
          <Link
            href="/admin/workers"
            className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white hover:bg-purple-50 hover:text-purple-700 text-gray-700 font-bold text-xs border border-gray-200 shadow-2xs transition shrink-0"
          >
            <Users className="w-3.5 h-3.5 text-purple-500" />
            <span>Workers</span>
          </Link>
          <Link
            href="/admin/sales"
            className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-brand-500 text-white font-bold text-xs shadow-md shadow-brand-500/20 shrink-0"
          >
            <TrendingUp className="w-3.5 h-3.5" />
            <span>Sales & Ledger</span>
          </Link>
          <Link
            href="/admin/orders"
            className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white hover:bg-slate-50 text-gray-700 font-bold text-xs border border-gray-200 shadow-2xs transition shrink-0"
          >
            <ShoppingBag className="w-3.5 h-3.5 text-blue-500" />
            <span>Orders</span>
          </Link>
        </div>

        {/* KPI Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="bg-white p-5 rounded-2xl border border-gray-100 shadow-2xs">
            <span className="text-xs font-semibold text-gray-500">Gross Platform GMV</span>
            <div className="text-2xl font-black text-gray-900 mt-1">₹{(stats.grossSales / 100000).toFixed(2)} Lakhs</div>
            <span className="text-[11px] font-bold text-emerald-600 mt-1 inline-block">↑ 22.4% this quarter</span>
          </div>

          <div className="bg-white p-5 rounded-2xl border border-gray-100 shadow-2xs">
            <span className="text-xs font-semibold text-gray-500">Platform Retained Commission</span>
            <div className="text-2xl font-black text-brand-600 mt-1">₹{(stats.platformCommission / 100000).toFixed(2)} Lakhs</div>
            <span className="text-[11px] font-bold text-gray-400 mt-1 inline-block">Avg 12.8% on orders</span>
          </div>

          <div className="bg-white p-5 rounded-2xl border border-gray-100 shadow-2xs">
            <span className="text-xs font-semibold text-gray-500">Disbursed to Marble Vendors</span>
            <div className="text-2xl font-black text-gray-900 mt-1">₹{(stats.vendorPayouts / 100000).toFixed(2)} Lakhs</div>
            <span className="text-[11px] font-bold text-emerald-600 mt-1 inline-block">100% Settled via IMPS/NEFT</span>
          </div>

          <div className="bg-white p-5 rounded-2xl border border-gray-100 shadow-2xs">
            <span className="text-xs font-semibold text-gray-500">Worker & Artisan Wages Paid</span>
            <div className="text-2xl font-black text-gray-900 mt-1">₹{(stats.workerPayouts / 100000).toFixed(2)} Lakhs</div>
            <span className="text-[11px] font-bold text-purple-600 mt-1 inline-block">Daily wage transfers</span>
          </div>
        </div>

        {/* Ledger Breakdown */}
        <div className="bg-white rounded-2xl p-4 sm:p-6 border border-gray-100 shadow-2xs">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between pb-4 border-b border-gray-100 gap-3">
            <div>
              <h3 className="text-sm font-black text-gray-900">Recent Financial Settlements</h3>
              <p className="text-xs text-gray-500">Direct quarry vendor and contractor bank disbursements</p>
            </div>
            <button
              onClick={() => alert('Exporting CSV Ledger for FY 2025-26...')}
              className="px-3.5 py-1.5 bg-gray-100 hover:bg-gray-200 text-gray-700 font-bold rounded-xl text-xs flex items-center gap-1.5 transition self-start sm:self-auto cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Export CSV</span>
            </button>
          </div>

          {/* Mobile Card List (< sm) */}
          <div className="block sm:hidden divide-y divide-gray-100 pt-2">
            {[
              { ref: 'TXN-9921', name: 'Shree Marble Traders', type: 'Vendor Payout', gross: 280000, fee: 28000, net: 252000, status: 'Completed' },
              { ref: 'TXN-9920', name: 'Kailash Stone World', type: 'Vendor Payout', gross: 450000, fee: 45000, net: 405000, status: 'Completed' },
              { ref: 'TXN-9919', name: 'Ramesh Sharma (Artisan)', type: 'Worker Wage', gross: 12500, fee: 1250, net: 11250, status: 'Completed' },
              { ref: 'TXN-9918', name: 'Mewar Marble Co.', type: 'Vendor Payout', gross: 320000, fee: 32000, net: 288000, status: 'Completed' },
            ].map((row, i) => (
              <div key={i} className="py-3.5 space-y-2 text-xs">
                <div className="flex items-center justify-between">
                  <span className="font-mono font-bold text-gray-900">{row.ref}</span>
                  <span className="px-2 py-0.5 text-[9.5px] font-bold rounded-full bg-emerald-50 text-emerald-700">
                    {row.status}
                  </span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="font-bold text-gray-800 text-sm">{row.name}</span>
                  <span className="text-[10px] text-gray-400">{row.type}</span>
                </div>
                <div className="grid grid-cols-3 gap-2 bg-slate-50 p-2.5 rounded-xl text-center">
                  <div>
                    <span className="text-[9.5px] text-gray-400 block font-semibold">GROSS</span>
                    <span className="font-bold text-gray-800">₹{formatPrice(row.gross)}</span>
                  </div>
                  <div>
                    <span className="text-[9.5px] text-gray-400 block font-semibold">MARGIN</span>
                    <span className="font-bold text-brand-600">-₹{formatPrice(row.fee)}</span>
                  </div>
                  <div>
                    <span className="text-[9.5px] text-gray-400 block font-semibold">NET PAYOUT</span>
                    <span className="font-black text-emerald-600">₹{formatPrice(row.net)}</span>
                  </div>
                </div>
              </div>
            ))}
          </div>

          {/* Desktop Table (>= sm) */}
          <div className="hidden sm:block overflow-x-auto pt-3">
            <table className="w-full text-left text-xs">
              <thead className="text-gray-400 border-b border-gray-100 text-[11px] uppercase tracking-wider">
                <tr>
                  <th className="py-2.5 font-bold">Transaction Ref</th>
                  <th className="py-2.5 font-bold">Beneficiary Entity</th>
                  <th className="py-2.5 font-bold">Type</th>
                  <th className="py-2.5 font-bold">Gross Amount</th>
                  <th className="py-2.5 font-bold">Platform Margin</th>
                  <th className="py-2.5 font-bold">Net Payout</th>
                  <th className="py-2.5 font-bold text-right">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {[
                  { ref: 'TXN-9921', name: 'Shree Marble Traders', type: 'Vendor Payout', gross: 280000, fee: 28000, net: 252000, status: 'Completed' },
                  { ref: 'TXN-9920', name: 'Kailash Stone World', type: 'Vendor Payout', gross: 450000, fee: 45000, net: 405000, status: 'Completed' },
                  { ref: 'TXN-9919', name: 'Ramesh Sharma (Artisan)', type: 'Worker Wage', gross: 12500, fee: 1250, net: 11250, status: 'Completed' },
                  { ref: 'TXN-9918', name: 'Mewar Marble Co.', type: 'Vendor Payout', gross: 320000, fee: 32000, net: 288000, status: 'Completed' },
                ].map((row, i) => (
                  <tr key={i} className="hover:bg-gray-50/70 transition">
                    <td className="py-3 font-mono font-bold text-gray-900">{row.ref}</td>
                    <td className="py-3 font-semibold text-gray-800">{row.name}</td>
                    <td className="py-3 text-gray-500">{row.type}</td>
                    <td className="py-3 font-bold text-gray-900">₹{formatPrice(row.gross)}</td>
                    <td className="py-3 font-bold text-brand-600">-₹{formatPrice(row.fee)}</td>
                    <td className="py-3 font-black text-emerald-600">₹{formatPrice(row.net)}</td>
                    <td className="py-3 text-right">
                      <span className="px-2 py-0.5 text-[10px] font-bold rounded-full bg-emerald-50 text-emerald-700">
                        {row.status}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
}
