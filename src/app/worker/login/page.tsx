'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Phone, Lock, Eye, EyeOff, ArrowRight, ArrowLeft, Loader2, ShieldCheck } from 'lucide-react';
import { authenticatePlatformUser } from '@/lib/authStore';

export default function WorkerLoginPage() {
  const router = useRouter();
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);

    try {
      const auth = authenticatePlatformUser(phone, password, 'worker');
      if (auth.ok && auth.user) {
        localStorage.setItem('rr_partner_session', JSON.stringify(auth.user));
        router.push('/worker');
        return;
      }

      if (auth.error && (auth.error.includes('pending') || auth.error.includes('declined'))) {
        setError(auth.error);
        return;
      }

      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ identifier: phone, password, role: 'worker' }),
      }).catch(() => null);

      if (res && res.ok) {
        const data = await res.json();
        if (data.ok && data.user) {
          localStorage.setItem('rr_partner_session', JSON.stringify(data.user));
          router.push('/worker');
          return;
        }
      }

      setError(auth.error || 'Invalid Mobile/Email or Password. Use your registered credentials.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="w-full min-h-screen bg-white text-gray-900 flex flex-col justify-between p-4 sm:p-6 max-w-md mx-auto relative font-sans">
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
        {/* Official Corporate Logo from image copy 30.png */}
        <div className="text-center space-y-1">
          <div className="flex justify-center">
            <img
              src="/assets/brand_logo_official.png"
              alt="Radhesh & Rudresh Infra Developers Pvt. Ltd."
              className="w-44 sm:w-48 h-auto object-contain mx-auto transition-transform hover:scale-102"
            />
          </div>

          <div className="pt-2">
            <h1 className="text-2xl font-black tracking-tight text-gray-900">
              Worker &amp; Artisan Sign In
            </h1>
            <p className="text-xs text-gray-500 mt-0.5">
              Direct client calls, verified work requests, and professional artisan profile.
            </p>
          </div>
        </div>

        {/* Clean White Card Form */}
        <div className="bg-white rounded-3xl p-6 sm:p-7 border border-gray-100 shadow-xl shadow-gray-200/50">
          {error && (
            <div className="mb-4 p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-semibold">
              {error}
            </div>
          )}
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
        <span>Direct Client Calls & WhatsApp &bull; Verified Construction Network</span>
      </div>
    </div>
  );
}
