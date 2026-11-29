'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { HardHat, Phone, Lock, Eye, EyeOff, ArrowRight, Loader2 } from 'lucide-react';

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
    <div className="min-h-screen bg-slate-900 text-white flex flex-col justify-center py-12 px-4 sm:px-6 lg:px-8 font-sans">
      <div className="max-w-md w-full mx-auto space-y-6">
        <div className="text-center space-y-2">
          {/* Official Brand Monogram Logo */}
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
            <div className="font-black text-xs tracking-wider text-white uppercase">
              RADHESH &amp; RUDRESH
            </div>
            <div className="text-[9.5px] font-bold tracking-widest text-brand-400 uppercase">
              INFRA DEVELOPERS PVT. LTD.
            </div>
            <div className="text-[8.5px] font-semibold text-pink-300 tracking-wider">
              BUILDING TRUST. CREATING FUTURES.
            </div>
          </div>

          <div className="pt-1">
            <h1 className="text-xl sm:text-2xl font-black tracking-tight text-white">
              Worker &amp; Artisan Sign In
            </h1>
            <p className="text-xs text-slate-400 mt-0.5">
              Access your active jobs, daily wage earnings, and verified contractor requests.
            </p>
          </div>
        </div>

        <div className="bg-slate-800/80 backdrop-blur-md rounded-3xl p-6 sm:p-7 border border-slate-700 shadow-2xl">
          <form onSubmit={handleLogin} className="space-y-4 text-xs">
            <div>
              <label className="block text-slate-300 font-bold mb-1">Mobile Number</label>
              <div className="relative">
                <Phone className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
                <input
                  type="tel"
                  required
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  className="w-full pl-9 pr-3 py-2.5 bg-slate-900 border border-slate-700 rounded-xl text-white outline-none focus:border-brand-500 font-medium"
                />
              </div>
            </div>

            <div>
              <label className="block text-slate-300 font-bold mb-1">Password</label>
              <div className="relative">
                <Lock className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
                <input
                  type={showPassword ? 'text' : 'password'}
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full pl-9 pr-9 py-2.5 bg-slate-900 border border-slate-700 rounded-xl text-white outline-none focus:border-brand-500 font-medium"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3 top-3 text-slate-400 hover:text-white"
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full py-3 bg-gradient-to-r from-brand-500 to-pink-600 hover:from-brand-600 hover:to-pink-700 text-white font-black rounded-xl text-sm shadow-lg shadow-brand-500/25 transition flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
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

          <div className="mt-5 text-center text-xs text-slate-400">
            Don&apos;t have an account?{' '}
            <Link href="/worker/register" className="text-pink-400 hover:text-pink-300 font-bold">
              Register as Worker
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
