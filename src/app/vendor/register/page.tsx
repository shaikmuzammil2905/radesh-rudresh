'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  ArrowLeft,
  Building,
  Store,
  FileText,
  CheckCircle2,
  Upload,
  ShieldCheck,
  ChevronRight,
  Phone,
  Mail,
  MapPin,
  Check,
} from 'lucide-react';

export default function VendorRegisterPage() {
  const router = useRouter();
  const [step, setStep] = useState(1);
  const [loading, setLoading] = useState(false);

  // Form states matching image copy 25.png Screen 2
  const [businessName, setBusinessName] = useState('Rudresh Building Materials');
  const [businessType, setBusinessType] = useState('Proprietorship');
  const [gstNumber, setGstNumber] = useState('27ABCDE1234F1ZS');
  const [ownerName, setOwnerName] = useState('Rudresh Shaik');
  const [phone, setPhone] = useState('+91 98490 29050');
  const [email, setEmail] = useState('rudresh.materials@gmail.com');

  const [shopName, setShopName] = useState('Rudresh Construction Supplies');
  const [shopAddress, setShopAddress] = useState('Shop No. 12, Infra Market, Sector 5, Hyderabad, TS - 500072');
  const [city, setCity] = useState('Hyderabad');

  const [gstDocUploaded, setGstDocUploaded] = useState(true);
  const [tradeDocUploaded, setTradeDocUploaded] = useState(true);
  const [bankAccount, setBankAccount] = useState('••••••••4421');
  const [ifsc, setIfsc] = useState('HDFC0001234');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (step < 3) {
      setStep(step + 1);
      return;
    }

    setLoading(true);
    try {
      const payload = {
        name: ownerName,
        businessName,
        businessType,
        gstNumber,
        phone,
        email,
        shopName,
        shopAddress,
        city,
        bankAccount,
        ifsc,
        kycStatus: 'Pending',
        status: 'Active',
      };

      const res = await fetch('/api/vendor/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });

      const data = await res.json();
      if (data.success && data.vendor) {
        localStorage.setItem('rr_vendor_session', JSON.stringify(data.vendor));
      } else {
        localStorage.setItem('rr_vendor_session', JSON.stringify({ ...payload, id: `vend-${Date.now()}` }));
      }
      router.push('/vendor');
    } catch {
      localStorage.setItem('rr_vendor_session', JSON.stringify({ businessName, shopName, phone, email, id: `vend-${Date.now()}` }));
      router.push('/vendor');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col justify-between max-w-lg mx-auto relative shadow-2xl overflow-hidden font-sans">
      {/* Top Header */}
      <div className="bg-white border-b border-gray-100 p-4 sticky top-0 z-20 flex items-center justify-between shadow-2xs">
        <button
          onClick={() => {
            if (step > 1) setStep(step - 1);
            else router.push('/vendor/login');
          }}
          className="flex items-center gap-1.5 text-xs text-gray-600 hover:text-gray-900 font-bold transition"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Back</span>
        </button>

        <div className="text-center">
          <h2 className="text-sm font-black text-gray-900 tracking-tight">Register as Vendor</h2>
          <p className="text-[10px] text-gray-400">Create your vendor account and start selling</p>
        </div>

        <span className="w-8" />
      </div>

      {/* Progress Steps (1, 2, 3) */}
      <div className="bg-white px-6 py-3 border-b border-gray-100">
        <div className="flex items-center justify-between relative">
          {/* Connector Line */}
          <div className="absolute top-1/2 left-6 right-6 -translate-y-1/2 h-0.5 bg-gray-200 -z-0" />

          {/* Step 1 */}
          <div className="flex flex-col items-center gap-1 relative z-10">
            <div
              className={`w-7 h-7 rounded-full flex items-center justify-center text-xs font-bold transition ${
                step >= 1 ? 'bg-brand-500 text-white shadow-xs' : 'bg-gray-100 text-gray-400'
              }`}
            >
              1
            </div>
            <span className="text-[10px] font-bold text-gray-700">Business Details</span>
          </div>

          {/* Step 2 */}
          <div className="flex flex-col items-center gap-1 relative z-10">
            <div
              className={`w-7 h-7 rounded-full flex items-center justify-center text-xs font-bold transition ${
                step >= 2 ? 'bg-brand-500 text-white shadow-xs' : 'bg-gray-100 text-gray-400'
              }`}
            >
              2
            </div>
            <span className="text-[10px] font-bold text-gray-700">Shop Details</span>
          </div>

          {/* Step 3 */}
          <div className="flex flex-col items-center gap-1 relative z-10">
            <div
              className={`w-7 h-7 rounded-full flex items-center justify-center text-xs font-bold transition ${
                step >= 3 ? 'bg-brand-500 text-white shadow-xs' : 'bg-gray-100 text-gray-400'
              }`}
            >
              3
            </div>
            <span className="text-[10px] font-bold text-gray-700">Documents & Verify</span>
          </div>
        </div>
      </div>

      {/* Main Form Body */}
      <form onSubmit={handleSubmit} className="p-4 sm:p-6 space-y-4 flex-1">
        {step === 1 && (
          <div className="space-y-4 animate-in fade-in duration-200">
            <div className="flex items-center gap-2 pb-2 border-b border-gray-200">
              <Building className="w-4 h-4 text-brand-500" />
              <h3 className="text-xs font-black uppercase tracking-wider text-gray-800">
                Business Details
              </h3>
            </div>

            <div>
              <label className="block text-xs font-bold text-gray-700 mb-1">Business Name *</label>
              <input
                type="text"
                required
                value={businessName}
                onChange={(e) => setBusinessName(e.target.value)}
                placeholder="Rudresh Building Materials"
                className="w-full px-3.5 py-2.5 bg-white border border-gray-200 rounded-xl text-xs font-bold text-gray-800 outline-none focus:border-brand-500 shadow-2xs"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-gray-700 mb-1">Business Type *</label>
              <select
                value={businessType}
                onChange={(e) => setBusinessType(e.target.value)}
                className="w-full px-3.5 py-2.5 bg-white border border-gray-200 rounded-xl text-xs font-bold text-gray-800 outline-none focus:border-brand-500 shadow-2xs"
              >
                <option value="Proprietorship">Proprietorship</option>
                <option value="Partnership">Partnership Firm</option>
                <option value="Private Limited">Private Limited Company</option>
                <option value="LLP">Limited Liability Partnership</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-bold text-gray-700 mb-1">GST Number *</label>
              <input
                type="text"
                required
                value={gstNumber}
                onChange={(e) => setGstNumber(e.target.value.toUpperCase())}
                placeholder="27ABCDE1234F1ZS"
                className="w-full px-3.5 py-2.5 bg-white border border-gray-200 rounded-xl text-xs font-mono font-bold text-gray-800 outline-none focus:border-brand-500 shadow-2xs"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-gray-700 mb-1">Owner / Authorized Name</label>
              <input
                type="text"
                value={ownerName}
                onChange={(e) => setOwnerName(e.target.value)}
                placeholder="Rudresh Shaik"
                className="w-full px-3.5 py-2.5 bg-white border border-gray-200 rounded-xl text-xs font-bold text-gray-800 outline-none focus:border-brand-500 shadow-2xs"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-bold text-gray-700 mb-1">Phone Number *</label>
                <input
                  type="text"
                  required
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  className="w-full px-3.5 py-2.5 bg-white border border-gray-200 rounded-xl text-xs font-bold text-gray-800 outline-none focus:border-brand-500 shadow-2xs"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-gray-700 mb-1">Email Address</label>
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full px-3.5 py-2.5 bg-white border border-gray-200 rounded-xl text-xs font-bold text-gray-800 outline-none focus:border-brand-500 shadow-2xs"
                />
              </div>
            </div>
          </div>
        )}

        {step === 2 && (
          <div className="space-y-4 animate-in fade-in duration-200">
            <div className="flex items-center gap-2 pb-2 border-b border-gray-200">
              <Store className="w-4 h-4 text-brand-500" />
              <h3 className="text-xs font-black uppercase tracking-wider text-gray-800">
                Shop Details
              </h3>
            </div>

            <div>
              <label className="block text-xs font-bold text-gray-700 mb-1">Shop / Store Name *</label>
              <input
                type="text"
                required
                value={shopName}
                onChange={(e) => setShopName(e.target.value)}
                placeholder="Rudresh Construction Supplies"
                className="w-full px-3.5 py-2.5 bg-white border border-gray-200 rounded-xl text-xs font-bold text-gray-800 outline-none focus:border-brand-500 shadow-2xs"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-gray-700 mb-1">Shop Address *</label>
              <textarea
                required
                rows={3}
                value={shopAddress}
                onChange={(e) => setShopAddress(e.target.value)}
                placeholder="Shop No. 12, Infra Market, Sector 5..."
                className="w-full px-3.5 py-2.5 bg-white border border-gray-200 rounded-xl text-xs font-medium text-gray-800 outline-none focus:border-brand-500 shadow-2xs resize-none"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-bold text-gray-700 mb-1">Operating City</label>
                <input
                  type="text"
                  value={city}
                  onChange={(e) => setCity(e.target.value)}
                  placeholder="Hyderabad"
                  className="w-full px-3.5 py-2.5 bg-white border border-gray-200 rounded-xl text-xs font-bold text-gray-800 outline-none focus:border-brand-500 shadow-2xs"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-gray-700 mb-1">State</label>
                <input
                  type="text"
                  value="Telangana"
                  readOnly
                  className="w-full px-3.5 py-2.5 bg-gray-50 border border-gray-200 rounded-xl text-xs font-bold text-gray-600 outline-none"
                />
              </div>
            </div>
          </div>
        )}

        {step === 3 && (
          <div className="space-y-4 animate-in fade-in duration-200">
            <div className="flex items-center gap-2 pb-2 border-b border-gray-200">
              <FileText className="w-4 h-4 text-brand-500" />
              <h3 className="text-xs font-black uppercase tracking-wider text-gray-800">
                Business Proof / Documents
              </h3>
            </div>

            {/* GST Certificate Row */}
            <div className="p-3.5 bg-white border border-gray-200 rounded-2xl flex items-center justify-between shadow-2xs">
              <div className="flex items-center gap-3">
                <div className="w-9 h-9 rounded-xl bg-pink-50 text-brand-500 flex items-center justify-center">
                  <FileText className="w-5 h-5" />
                </div>
                <div>
                  <div className="text-xs font-bold text-gray-900">GST Certificate (PDF/JPG)</div>
                  <div className="text-[10.5px] text-gray-400">Verified official tax document</div>
                </div>
              </div>
              <span className="w-6 h-6 rounded-full bg-emerald-50 text-emerald-600 flex items-center justify-center border border-emerald-200">
                <Check className="w-3.5 h-3.5 stroke-[3]" />
              </span>
            </div>

            {/* Business Registration / Trade License Row */}
            <div className="p-3.5 bg-white border border-gray-200 rounded-2xl flex items-center justify-between shadow-2xs">
              <div className="flex items-center gap-3">
                <div className="w-9 h-9 rounded-xl bg-pink-50 text-brand-500 flex items-center justify-center">
                  <FileText className="w-5 h-5" />
                </div>
                <div>
                  <div className="text-xs font-bold text-gray-900">Business Registration / Trade License</div>
                  <div className="text-[10.5px] text-gray-400">Shop act or Udyam MSME certificate</div>
                </div>
              </div>
              <span className="w-6 h-6 rounded-full bg-emerald-50 text-emerald-600 flex items-center justify-center border border-emerald-200">
                <Check className="w-3.5 h-3.5 stroke-[3]" />
              </span>
            </div>

            {/* Bank Details for Payouts */}
            <div className="p-4 bg-slate-100/70 rounded-2xl space-y-3">
              <h4 className="text-xs font-bold text-gray-800 flex items-center gap-1.5">
                <ShieldCheck className="w-3.5 h-3.5 text-brand-500" />
                <span>Bank Account for Payout Settlements</span>
              </h4>
              <div className="grid grid-cols-2 gap-2 text-xs">
                <div>
                  <span className="text-[10px] text-gray-500 block">Bank Account No.</span>
                  <input
                    type="text"
                    value={bankAccount}
                    onChange={(e) => setBankAccount(e.target.value)}
                    className="w-full px-2.5 py-1.5 bg-white border border-gray-200 rounded-lg text-xs font-mono font-bold text-gray-800"
                  />
                </div>
                <div>
                  <span className="text-[10px] text-gray-500 block">IFSC Code</span>
                  <input
                    type="text"
                    value={ifsc}
                    onChange={(e) => setIfsc(e.target.value.toUpperCase())}
                    className="w-full px-2.5 py-1.5 bg-white border border-gray-200 rounded-lg text-xs font-mono font-bold text-gray-800"
                  />
                </div>
              </div>
            </div>

            <div className="p-3 bg-emerald-50 rounded-xl border border-emerald-200 text-[11px] text-emerald-800 flex items-start gap-2">
              <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
              <span>
                Your shop details will be sent directly to the Super Admin Panel for verification. You can start setting up your catalog immediately.
              </span>
            </div>
          </div>
        )}

        {/* Submit / Continue Button */}
        <div className="pt-4">
          <button
            type="submit"
            disabled={loading}
            className="w-full py-3.5 bg-gradient-to-r from-brand-600 via-pink-600 to-brand-500 hover:from-brand-700 hover:to-pink-600 text-white font-bold rounded-xl text-xs shadow-md shadow-brand-500/25 active:scale-98 transition disabled:opacity-50 cursor-pointer"
          >
            {loading
              ? 'Submitting to Admin Panel...'
              : step === 3
              ? 'Complete Registration & Open Dashboard'
              : 'Continue'}
          </button>
        </div>
      </form>
    </div>
  );
}
