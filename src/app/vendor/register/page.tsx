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
  Lock,
} from 'lucide-react';
import { registerPlatformUser } from '@/lib/authStore';

export default function VendorRegisterPage() {
  const router = useRouter();
  const [step, setStep] = useState(1);
  const [loading, setLoading] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // Form states
  const [businessName, setBusinessName] = useState('');
  const [businessType, setBusinessType] = useState('Proprietorship');
  const [gstNumber, setGstNumber] = useState('');
  const [ownerName, setOwnerName] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');

  const [shopName, setShopName] = useState('');
  const [shopAddress, setShopAddress] = useState('');
  const [city, setCity] = useState('Hyderabad');

  const [gstDocUploaded, setGstDocUploaded] = useState(true);
  const [tradeDocUploaded, setTradeDocUploaded] = useState(true);
  const [bankAccount, setBankAccount] = useState('');
  const [ifsc, setIfsc] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    if (step < 3) {
      if (step === 1 && (!businessName.trim() || !phone.trim() || !password.trim())) {
        setErrorMsg('Please fill Business Name, Phone Number, and Password.');
        return;
      }
      setStep(step + 1);
      return;
    }

    setLoading(true);
    try {
      const res = await fetch('/api/applications/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          applicantType: 'vendor',
          fullName: ownerName.trim() || businessName.trim(),
          email: email.trim(),
          phone: phone.trim(),
          password: password.trim(),
          applicationData: {
            businessName: businessName.trim(),
            businessType,
            gstNumber: gstNumber.trim(),
            shopName: shopName.trim() || businessName.trim(),
            shopAddress,
            location: shopAddress || `${city}, Telangana`,
            city,
            state: 'Telangana',
            bankAccount,
            ifsc,
          },
          documentUrls: [],
        }),
      });

      const data = await res.json();
      if (!res.ok || !data.success) {
        setErrorMsg(data.message || 'Registration failed.');
        return;
      }

      // Also mirror in local authStore for same-browser convenience
      registerPlatformUser({
        role: 'vendor',
        name: ownerName.trim() || businessName.trim(),
        identifier: phone.trim() || email.trim(),
        phone: phone.trim(),
        email: email.trim(),
        city: city.trim(),
        password: password.trim(),
        shopName: shopName.trim() || businessName.trim(),
        businessName: businessName.trim(),
        gstNumber: gstNumber.trim(),
      });

      setSubmitted(true);
    } catch {
      setErrorMsg('Network error submitting registration. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  if (submitted) {
    return (
      <div className="min-h-screen bg-slate-50 flex flex-col justify-center items-center p-6 max-w-lg mx-auto font-sans">
        <div className="bg-white rounded-3xl border border-gray-100 shadow-xl p-8 text-center space-y-4 w-full">
          <div className="w-16 h-16 rounded-full bg-amber-50 border border-amber-200 flex items-center justify-center mx-auto">
            <CheckCircle2 className="w-8 h-8 text-amber-600" />
          </div>
          <h2 className="text-lg font-black text-gray-900">
            Vendor Registration Submitted — Pending Admin Approval
          </h2>
          <p className="text-xs text-gray-500 leading-relaxed">
            Your application for <strong className="text-gray-900">{businessName}</strong> has been sent to{' '}
            <strong className="text-gray-900">Admin Centralized Approvals Hub</strong>. Once approved, log in with{' '}
            <strong className="text-brand-600">{phone || email}</strong> and your registered password.
          </p>
          <div className="pt-2 space-y-2">
            <Link
              href="/vendor/login"
              className="w-full block py-3 bg-brand-500 hover:bg-brand-600 text-white font-bold rounded-xl text-xs transition"
            >
              Go to Vendor Login
            </Link>
            <Link
              href="/"
              className="w-full block py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold rounded-xl text-xs transition"
            >
              Back to Marketplace
            </Link>
          </div>
        </div>
      </div>
    );
  }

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
        {errorMsg && (
          <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-semibold">
            {errorMsg}
          </div>
        )}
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

            <div>
              <label className="block text-xs font-bold text-gray-700 mb-1">Login Password *</label>
              <div className="relative">
                <Lock className="w-4 h-4 text-gray-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Create password for Vendor login"
                  className="w-full pl-10 pr-3.5 py-2.5 bg-white border border-gray-200 rounded-xl text-xs font-bold text-gray-800 outline-none focus:border-brand-500 shadow-2xs"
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
              ? 'Submit Vendor Registration for Approval'
              : 'Continue'}
          </button>
        </div>
      </form>
    </div>
  );
}
