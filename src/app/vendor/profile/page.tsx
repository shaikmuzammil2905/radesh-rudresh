'use client';

import React, { useState, useEffect } from 'react';
import {
  Store,
  Building,
  Phone,
  Mail,
  MapPin,
  ShieldCheck,
  CreditCard,
  Clock,
  CheckCircle2,
  HelpCircle,
  Headphones,
  Save,
  LogOut,
} from 'lucide-react';
import { useRouter } from 'next/navigation';

export default function VendorProfilePage() {
  const router = useRouter();
  const [vendor, setVendor] = useState({
    businessName: 'Rudresh Construction Supplies',
    ownerName: 'Rudresh Shaik',
    phone: '+91 98490 29050',
    email: 'rudresh.stores@gmail.com',
    shopAddress: 'Shop No. 12, Infra Market, Sector 5, Hyderabad, TS - 500072',
    gstNumber: '27ABCDE1234F1ZS',
    bankAccount: 'HDFC Bank - ••••4567',
    ifsc: 'HDFC0001234',
    operatingHours: '8:00 AM - 8:00 PM (Mon-Sat)',
    kycStatus: 'Verified',
  });

  const [saving, setSaving] = useState(false);
  const [success, setSuccess] = useState<string | null>(null);

  useEffect(() => {
    if (typeof window !== 'undefined') {
      const stored = localStorage.getItem('rr_vendor_session');
      if (stored) {
        try {
          const v = JSON.parse(stored);
          setVendor((prev) => ({ ...prev, ...v }));
        } catch {}
      }
    }
  }, []);

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    if (typeof window !== 'undefined') {
      localStorage.setItem('rr_vendor_session', JSON.stringify(vendor));
    }
    setTimeout(() => {
      setSaving(false);
      setSuccess('✓ Profile & Shop settings updated successfully.');
      setTimeout(() => setSuccess(null), 3000);
    }, 600);
  };

  const handleLogout = () => {
    if (typeof window !== 'undefined') {
      localStorage.removeItem('rr_vendor_session');
    }
    router.push('/vendor/login');
  };

  return (
    <div className="w-full max-w-full overflow-x-hidden p-3 sm:p-6 lg:p-8 space-y-5 max-w-4xl mx-auto font-sans">
      {/* Top Header */}
      <div className="flex items-center justify-between pb-1">
        <div>
          <h1 className="text-lg font-black text-gray-900 tracking-tight">Shop Profile & Settings</h1>
          <p className="text-xs text-gray-500">Business registration, bank settlements and support</p>
        </div>
        <button
          onClick={handleLogout}
          className="px-3 py-1.5 bg-rose-50 hover:bg-rose-100 text-rose-700 font-bold rounded-xl text-xs flex items-center gap-1.5 transition cursor-pointer"
        >
          <LogOut className="w-3.5 h-3.5" />
          <span>Logout</span>
        </button>
      </div>

      {success && (
        <div className="p-3 bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-bold rounded-xl flex items-center gap-2 animate-in fade-in">
          <CheckCircle2 className="w-4 h-4 text-emerald-600" />
          <span>{success}</span>
        </div>
      )}

      {/* Profile Card Header */}
      <div className="p-5 bg-white rounded-2xl border border-gray-100 shadow-2xs flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-3.5">
          <div className="w-14 h-14 rounded-2xl bg-gradient-to-tr from-brand-500 to-pink-500 text-white font-black text-xl flex items-center justify-center shadow-md shadow-brand-500/25">
            {vendor.businessName.charAt(0)}
          </div>
          <div>
            <h2 className="text-base font-black text-gray-900">{vendor.businessName}</h2>
            <div className="text-xs text-gray-500 mt-0.5">Owner: {vendor.ownerName} &bull; {vendor.phone}</div>
            <div className="flex items-center gap-2 mt-1.5">
              <span className="px-2 py-0.5 bg-emerald-50 text-emerald-700 border border-emerald-200 text-[10px] font-bold rounded-full flex items-center gap-1">
                <ShieldCheck className="w-3 h-3 text-emerald-600" />
                <span>KYC {vendor.kycStatus}</span>
              </span>
              <span className="text-[10px] text-gray-400 font-mono">GST: {vendor.gstNumber}</span>
            </div>
          </div>
        </div>
      </div>

      {/* Profile Form */}
      <form onSubmit={handleSave} className="space-y-4">
        {/* Shop Info Box */}
        <div className="p-5 bg-white rounded-2xl border border-gray-100 shadow-2xs space-y-3">
          <h3 className="text-xs font-black uppercase tracking-wider text-gray-800 flex items-center gap-2">
            <Store className="w-4 h-4 text-brand-500" />
            <span>Storefront Information</span>
          </h3>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
            <div>
              <label className="block text-gray-700 font-bold mb-1">Store / Business Name</label>
              <input
                type="text"
                value={vendor.businessName}
                onChange={(e) => setVendor({ ...vendor, businessName: e.target.value })}
                className="w-full px-3 py-2 border border-gray-200 rounded-xl font-bold text-gray-800 outline-none focus:border-brand-500"
              />
            </div>
            <div>
              <label className="block text-gray-700 font-bold mb-1">Owner Name</label>
              <input
                type="text"
                value={vendor.ownerName}
                onChange={(e) => setVendor({ ...vendor, ownerName: e.target.value })}
                className="w-full px-3 py-2 border border-gray-200 rounded-xl font-bold text-gray-800 outline-none focus:border-brand-500"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
            <div>
              <label className="block text-gray-700 font-bold mb-1">Phone Number</label>
              <input
                type="text"
                value={vendor.phone}
                onChange={(e) => setVendor({ ...vendor, phone: e.target.value })}
                className="w-full px-3 py-2 border border-gray-200 rounded-xl font-bold text-gray-800 outline-none focus:border-brand-500"
              />
            </div>
            <div>
              <label className="block text-gray-700 font-bold mb-1">Contact Email</label>
              <input
                type="email"
                value={vendor.email}
                onChange={(e) => setVendor({ ...vendor, email: e.target.value })}
                className="w-full px-3 py-2 border border-gray-200 rounded-xl font-bold text-gray-800 outline-none focus:border-brand-500"
              />
            </div>
          </div>

          <div className="text-xs">
            <label className="block text-gray-700 font-bold mb-1">Shop Address</label>
            <textarea
              rows={2}
              value={vendor.shopAddress}
              onChange={(e) => setVendor({ ...vendor, shopAddress: e.target.value })}
              className="w-full px-3 py-2 border border-gray-200 rounded-xl font-medium text-gray-800 outline-none focus:border-brand-500 resize-none"
            />
          </div>

          <div className="text-xs">
            <label className="block text-gray-700 font-bold mb-1">Operating Hours</label>
            <input
              type="text"
              value={vendor.operatingHours}
              onChange={(e) => setVendor({ ...vendor, operatingHours: e.target.value })}
              className="w-full px-3 py-2 border border-gray-200 rounded-xl font-bold text-gray-800 outline-none focus:border-brand-500"
            />
          </div>
        </div>

        {/* Bank & Tax Box */}
        <div className="p-5 bg-white rounded-2xl border border-gray-100 shadow-2xs space-y-3">
          <h3 className="text-xs font-black uppercase tracking-wider text-gray-800 flex items-center gap-2">
            <CreditCard className="w-4 h-4 text-brand-500" />
            <span>Bank Account for Payout Settlements</span>
          </h3>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
            <div>
              <label className="block text-gray-700 font-bold mb-1">Registered Bank Account</label>
              <input
                type="text"
                value={vendor.bankAccount}
                onChange={(e) => setVendor({ ...vendor, bankAccount: e.target.value })}
                className="w-full px-3 py-2 border border-gray-200 rounded-xl font-bold text-gray-800 outline-none focus:border-brand-500"
              />
            </div>
            <div>
              <label className="block text-gray-700 font-bold mb-1">IFSC Code</label>
              <input
                type="text"
                value={vendor.ifsc}
                onChange={(e) => setVendor({ ...vendor, ifsc: e.target.value.toUpperCase() })}
                className="w-full px-3 py-2 border border-gray-200 rounded-xl font-bold text-gray-800 outline-none focus:border-brand-500 font-mono"
              />
            </div>
          </div>
        </div>

        {/* Save button */}
        <div className="flex justify-end">
          <button
            type="submit"
            disabled={saving}
            className="px-6 py-3 bg-brand-500 hover:bg-brand-600 text-white font-bold rounded-xl text-xs shadow-md shadow-brand-500/25 flex items-center gap-2 transition active:scale-95 cursor-pointer"
          >
            <Save className="w-4 h-4" />
            <span>{saving ? 'Saving Changes...' : 'Save Settings'}</span>
          </button>
        </div>
      </form>
    </div>
  );
}
