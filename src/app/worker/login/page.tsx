'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Phone, Lock, Eye, EyeOff, ArrowRight, ArrowLeft, Loader2, ShieldCheck } from 'lucide-react';

export default function WorkerLoginPage() {
  const router = useRouter();
  const [phone, setPhone] = useState('+91 98480 12345');
  const [password, setPassword] = useState('123456');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);

  const handleLogin = (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setTimeout(() => {
      setLoading(false);
      router.push('/worker');
    }, 700);
  };

  return (
    <div className="min-h-screen bg-gradient-to-b from-slate-50 via-white to-pink-50/30 text-gray-900 flex flex-col justify-between p-4 sm:p-6 max-w-md mx-auto relative shadow-2xl overflow-hidden font-sans">
      {/* Top Navigation */}
      <div className="pt-2 flex items-center justify-between">
        <Link
          href="/"
          className="inline-flex items-center gap-1.5 text-xs text-gray-500 hover:text-gray-900 font-bold transition"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Back to Store</span>
        </Link>
        <span className="px-2.5 py-1 bg-brand-50 text-brand-600 rounded-full text-[10.5px] font-bold border border-brand-200">
          Worker Panel
        </span>
      </div>

      {/* Main Container */}
      <div className="my-auto py-8 space-y-6">
        {/* Brand Header with Official Monogram Logo */}
        <div className="text-center space-y-2">
          <div className="w-16 h-16 rounded-2xl bg-gradient-to-tr from-brand-500 via-pink-600 to-rose-500 flex items-center justify-center p-2.5 mx-auto shadow-xl shadow-brand-500/25">
            <img
              src="/assets/rr_monogram.png"
              alt="Radhesh & Rudresh"
              className="w-full h-full object-contain filter brightness-200 invert"
              onError={(e) => {
                (e.currentTarget as HTMLElement).style.display = 'none';
              }}
            />
          </div>

          <div>
            <div className="font-black text-xs tracking-wider text-gray-900 uppercase">
              RADHESH &amp; RUDRESH
            </div>
            <div className="text-[9.5px] font-bold tracking-widest text-gray-400 uppercase">
              INFRA DEVELOPERS PVT. LTD.
            </div>
            <div className="text-[8.5px] font-semibold text-brand-500 tracking-wider">
              BUILDING TRUST. CREATING FUTURES.
            </div>
          </div>

          <div className="pt-1">
            <h1 className="text-2xl font-black tracking-tight text-gray-900">
              Worker &amp; Artisan Sign In
            </h1>
            <p className="text-xs text-gray-500 mt-0.5">
              Access your active jobs, daily wage earnings, and verified contractor requests.
            </p>
          </div>
        </div>

        {/* Clean White Card Form */}
        <div className="bg-white rounded-3xl p-6 sm:p-7 border border-gray-100 shadow-xl shadow-gray-200/50">
          <form onSubmit={handleLogin} className="space-y-4 text-xs">
            <div>
              <label className="block text-gray-700 font-bold mb-1">Mobile Number</label>
              <div className="relative">
                <Phone className="w-4 h-4 text-gray-400 absolute left-3 top-3" />
                <input
                  type="tel"
                  required
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  className="w-full pl-9 pr-3 py-2.5 bg-slate-50 border border-gray-200 rounded-xl text-gray-900 outline-none focus:border-brand-500 focus:bg-white font-medium transition"
                />
              </div>
            </div>

            <div>
              <label className="block text-gray-700 font-bold mb-1">Password</label>
              <div className="relative">
                <Lock className="w-4 h-4 text-gray-400 absolute left-3 top-3" />
                <input
                  type={showPassword ? 'text' : 'password'}
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full pl-9 pr-9 py-2.5 bg-slate-50 border border-gray-200 rounded-xl text-gray-900 outline-none focus:border-brand-500 focus:bg-white font-medium transition"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3 top-3 text-gray-400 hover:text-gray-700"
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full py-3 bg-gradient-to-r from-brand-500 to-pink-600 hover:from-brand-600 hover:to-pink-700 text-white font-black rounded-xl text-sm shadow-lg shadow-brand-500/25 transition flex items-center justify-center gap-2 cursor-pointer active:scale-98 disabled:opacity-50"
            >
              {loading ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>Signing In...</span>
                </>
              ) : (
                <>
                  <span>Sign In to Worker Panel</span>
                  <ArrowRight className="w-4 h-4" />
                </>
              )}
            </button>
          </form>

          <div className="mt-5 text-center text-xs text-gray-500">
            Don&apos;t have an account?{' '}
            <Link href="/worker/register" className="text-brand-600 hover:text-brand-700 font-bold">
              Register as Worker
            </Link>
          </div>
        </div>
      </div>

      {/* Footer Security Badge */}
      <div className="pt-4 text-center text-[10.5px] text-gray-400 flex items-center justify-center gap-1.5">
        <ShieldCheck className="w-3.5 h-3.5 text-emerald-500" />
        <span>Direct Bank Payouts &bull; Verified Construction Network</span>
      </div>
    </div>
  );
}
