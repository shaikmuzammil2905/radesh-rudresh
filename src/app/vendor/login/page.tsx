'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Mail, Lock, Eye, EyeOff, ArrowLeft, Store, ShieldCheck, CheckCircle2 } from 'lucide-react';
import { authenticatePlatformUser } from '@/lib/authStore';

export default function VendorLoginPage() {
  const router = useRouter();
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);

    try {
      // 1. Authenticate against shared backend database (S3 / Postgres)
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' },
        body: JSON.stringify({ identifier, password, role: 'vendor' }),
      });

      const data = await res.json().catch(() => null);
      if (res.ok && data?.ok && data?.user) {
        localStorage.setItem(
          'rr_vendor_session',
          JSON.stringify({
            id: data.user.applicationId || data.user.id,
            userId: data.user.id,
            name: data.user.name,
            businessName: data.user.shopName || data.user.name,
            phone: data.user.mobile || identifier,
            email: data.user.email || identifier,
            status: 'Active',
          })
        );
        router.push('/vendor');
        return;
      }

      if (res.status === 403 && data?.error) {
        setError(data.error);
        return;
      }

      // 2. Same-browser fallback if registered locally
      const auth = authenticatePlatformUser(identifier, password, 'vendor');
      if (auth.ok && auth.user) {
        localStorage.setItem(
          'rr_vendor_session',
          JSON.stringify({
            id: auth.user.id,
            name: auth.user.name,
            businessName: auth.user.businessName || auth.user.shopName || auth.user.name,
            phone: auth.user.phone || auth.user.rawIdentifier,
            email: auth.user.email || auth.user.rawIdentifier,
            gstNumber: auth.user.gstNumber,
            status: 'Active',
          })
        );
        router.push('/vendor');
        return;
      }

      setError(data?.error || auth.error || 'Invalid Mobile/Email or Password.');
    } catch {
      setError('Unable to verify credentials. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-b from-slate-50 via-white to-pink-50/30 flex flex-col justify-between p-4 sm:p-6 max-w-md mx-auto relative shadow-2xl overflow-hidden font-sans">
      {/* Top back button */}
      <div className="pt-2 flex items-center justify-between">
        <Link
          href="/"
          className="inline-flex items-center gap-1.5 text-xs text-gray-500 hover:text-gray-900 font-bold transition"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Back to Store</span>
        </Link>
        <span className="px-2.5 py-1 bg-brand-50 text-brand-600 rounded-full text-[10.5px] font-bold border border-brand-200">
          Vendor Portal
        </span>
      </div>

      {/* Main Login Form matching image copy 25.png Screen 1 */}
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
            <h2 className="text-xl font-black text-gray-900 tracking-tight">Vendor Panel</h2>
            <p className="text-xs text-gray-500 mt-0.5">Login to your vendor account</p>
          </div>
        </div>

        {error && (
          <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-semibold">
            {error}
          </div>
        )}

        <form onSubmit={handleLogin} className="space-y-4">
          {/* Phone Number / Email */}
          <div className="space-y-1">
            <div className="relative">
              <Mail className="w-4 h-4 text-gray-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                required
                value={identifier}
                onChange={(e) => setIdentifier(e.target.value)}
                placeholder="Phone Number / Email"
                className="w-full pl-10 pr-4 py-3 bg-white border border-gray-200 rounded-xl text-xs font-bold text-gray-800 placeholder:text-gray-400 outline-none focus:border-brand-500 focus:ring-2 focus:ring-brand-500/10 transition shadow-2xs"
              />
            </div>
          </div>

          {/* Password */}
          <div className="space-y-1">
            <div className="relative">
              <Lock className="w-4 h-4 text-gray-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type={showPassword ? 'text' : 'password'}
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Password"
                className="w-full pl-10 pr-10 py-3 bg-white border border-gray-200 rounded-xl text-xs font-bold text-gray-800 placeholder:text-gray-400 outline-none focus:border-brand-500 focus:ring-2 focus:ring-brand-500/10 transition shadow-2xs"
              />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                className="absolute right-3.5 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600 cursor-pointer"
              >
                {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
          </div>

          {/* Login Button */}
          <button
            type="submit"
            disabled={loading}
            className="w-full py-3 bg-gradient-to-r from-brand-600 via-pink-600 to-brand-500 hover:from-brand-700 hover:to-pink-600 text-white font-bold rounded-xl text-xs shadow-md shadow-brand-500/25 active:scale-98 transition disabled:opacity-50 cursor-pointer"
          >
            {loading ? 'Logging in...' : 'Login'}
          </button>

          <div className="text-center">
            <button
              type="button"
              onClick={() => alert('Please contact Admin Support at contact@radheshrudresh.com for password reset.')}
              className="text-xs text-gray-500 hover:text-brand-600 font-semibold transition"
            >
              Forgot Password?
            </button>
          </div>
        </form>

        {/* Register Now Box */}
        <div className="pt-4 border-t border-gray-100 text-center space-y-2">
          <p className="text-xs text-gray-500">New to Vendor Panel?</p>
          <Link
            href="/vendor/register"
            className="w-full block py-2.5 bg-white border border-brand-500 text-brand-600 hover:bg-brand-50 font-bold rounded-xl text-xs transition text-center shadow-2xs"
          >
            Register Now
          </Link>
        </div>
      </div>

      {/* Skyline footer illustration */}
      <div className="text-center pb-2 text-[10px] text-gray-400 flex items-center justify-center gap-1">
        <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" />
        <span>Verified Marble & Developer Marketplace Infrastructure</span>
      </div>
    </div>
  );
}
