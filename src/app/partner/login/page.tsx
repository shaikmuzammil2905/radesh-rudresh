'use client';

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import {
  Users,
  Truck,
  ArrowLeft,
  Lock,
  Phone,
  ArrowRight,
  Loader2,
  AlertCircle,
  HardHat,
  Sparkles,
  ShieldCheck
} from 'lucide-react';
import { authenticatePlatformUser } from '@/lib/authStore';

export default function PartnerLoginPage() {
  const router = useRouter();
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const handleLogin = async (e?: React.FormEvent, customPhone?: string, customPass?: string) => {
    if (e) e.preventDefault();
    setLoading(true);
    setErrorMsg(null);

    const loginPhone = customPhone || phone;
    const loginPass = customPass || password;

    try {
      const authRes = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' },
        body: JSON.stringify({ identifier: loginPhone, password: loginPass, role: 'worker' }),
      });

      const authData = await authRes.json().catch(() => null);
      if (authRes.ok && authData?.ok && authData?.user) {
        if (typeof window !== 'undefined') {
          localStorage.setItem('rr_partner_session', JSON.stringify(authData.user));
        }
        router.push('/partner/dashboard');
        return;
      }

      if (authRes.status === 403 && authData?.error) {
        throw new Error(authData.error);
      }

      const auth = authenticatePlatformUser(loginPhone, loginPass, 'worker');
      if (auth.ok && auth.user) {
        if (typeof window !== 'undefined') {
          localStorage.setItem('rr_partner_session', JSON.stringify(auth.user));
        }
        router.push('/partner/dashboard');
        return;
      }

      throw new Error(authData?.error || auth.error || 'Invalid credentials');
    } catch (err: any) {
      setErrorMsg(err.message || 'Login error');
    } finally {
      setLoading(false);
    }
  };

  const fillDemoAccount = (role: 'Worker' | 'Rider') => {
    if (role === 'Worker') {
      setPhone('+91 98491 11222');
      setPassword('password123');
      handleLogin(undefined, '+91 98491 11222', 'password123');
    } else {
      setPhone('+91 99882 33445');
      setPassword('password123');
      handleLogin(undefined, '+91 99882 33445', 'password123');
    }
  };

  return (
    <div className="w-full min-h-screen bg-white text-gray-900 flex flex-col justify-between max-w-md mx-auto p-5 relative font-sans selection:bg-brand-500 selection:text-white">
      {/* Top Bar */}
      <div className="flex items-center justify-between relative z-10">
        <button
          onClick={() => router.push('/partner')}
          className="flex items-center gap-1.5 text-xs text-gray-500 hover:text-gray-900 font-bold transition cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Back</span>
        </button>
        <span className="px-2.5 py-1 bg-brand-50 text-brand-600 rounded-full text-[10.5px] font-bold border border-brand-200">
          Partner Access
        </span>
      </div>

      {/* Middle Form Area */}
      <div className="space-y-6 relative z-10 py-6">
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
            <h1 className="text-xl sm:text-2xl font-black text-gray-900">Partner Sign In</h1>
            <p className="text-xs text-gray-500 mt-0.5">
              Access your active jobs, site dispatches, and daily earnings.
            </p>
          </div>
        </div>

        {/* Clean White Card Form */}
        <div className="bg-white rounded-3xl p-6 sm:p-7 border border-gray-100 shadow-xl shadow-gray-200/50">
          <form onSubmit={handleLogin} className="space-y-4">
            <div>
              <label className="text-xs font-bold text-gray-700 block mb-1.5">Registered Phone Number</label>
              <div className="relative">
                <Phone className="w-4 h-4 text-gray-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="tel"
                  required
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="+91 98490 00000"
                  className="w-full pl-10 pr-3 py-2.5 bg-slate-50 border border-gray-200 rounded-xl text-xs font-medium text-gray-900 placeholder:text-gray-400 focus:bg-white focus:outline-hidden focus:border-brand-500 transition"
                />
              </div>
            </div>

            <div>
              <label className="text-xs font-bold text-gray-700 block mb-1.5">Password / Security PIN</label>
              <div className="relative">
                <Lock className="w-4 h-4 text-gray-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full pl-10 pr-3 py-2.5 bg-slate-50 border border-gray-200 rounded-xl text-xs font-medium text-gray-900 placeholder:text-gray-400 focus:bg-white focus:outline-hidden focus:border-brand-500 transition"
                />
              </div>
            </div>

            {errorMsg && (
              <div className="p-3 bg-red-50 border border-red-200 rounded-xl text-xs text-red-600 font-semibold flex items-center gap-2">
                <AlertCircle className="w-4 h-4 shrink-0 text-red-500" />
                <span>{errorMsg}</span>
              </div>
            )}

            <button
              type="submit"
              disabled={loading}
              className="w-full py-3 px-4 bg-gradient-to-r from-brand-500 to-pink-600 hover:from-brand-600 hover:to-pink-700 active:scale-98 text-white rounded-xl font-black text-xs transition shadow-lg shadow-brand-500/25 flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
            >
              {loading ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <ArrowRight className="w-4 h-4" />
              )}
              <span>{loading ? 'Authenticating...' : 'Sign In to Dashboard'}</span>
            </button>
          </form>

          {/* Quick Demo Logins for Testing */}
          <div className="space-y-2 pt-4 mt-4 border-t border-gray-100">
            <span className="text-[10px] font-bold text-gray-400 uppercase tracking-wider block text-center">
              Instant Demo Sign-In
            </span>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => fillDemoAccount('Worker')}
                className="p-2.5 rounded-xl bg-slate-50 hover:bg-slate-100 border border-gray-200 text-left active:scale-95 transition cursor-pointer"
              >
                <div className="text-[11px] font-bold text-brand-600 flex items-center gap-1">
                  <Users className="w-3.5 h-3.5" />
                  <span>Ramesh (Artisan)</span>
                </div>
                <div className="text-[9.5px] text-gray-500">Master Marble Fitter</div>
              </button>

              <button
                type="button"
                onClick={() => fillDemoAccount('Rider')}
                className="p-2.5 rounded-xl bg-slate-50 hover:bg-slate-100 border border-gray-200 text-left active:scale-95 transition cursor-pointer"
              >
                <div className="text-[11px] font-bold text-blue-600 flex items-center gap-1">
                  <Truck className="w-3.5 h-3.5" />
                  <span>Syed Imran (Rider)</span>
                </div>
                <div className="text-[9.5px] text-gray-500">Crane Truck Fleet</div>
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Bottom Switch to Register */}
      <div className="text-center py-2 relative z-10">
        <p className="text-xs text-gray-500">
          Not a registered partner yet?{' '}
          <button
            onClick={() => router.push('/partner/register')}
            className="font-bold text-brand-600 hover:text-brand-700 hover:underline cursor-pointer"
          >
            Apply to Join
          </button>
        </p>
      </div>
    </div>
  );
}
