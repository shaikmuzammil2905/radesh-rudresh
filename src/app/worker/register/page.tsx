'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  HardHat,
  User,
  Phone,
  Mail,
  MapPin,
  CheckCircle2,
  ArrowRight,
  ShieldCheck,
  Briefcase,
  DollarSign,
  AlertCircle,
  Loader2,
  Lock,
} from 'lucide-react';

export default function WorkerRegisterPage() {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);

  // Form State
  const [formData, setFormData] = useState({
    name: '',
    phone: '',
    email: '',
    password: '',
    city: 'Hyderabad',
    category: 'Mason',
    skill: 'Master Tile & Marble Artisan',
    ratePerHour: 350,
    ratePerDay: 1200,
    experienceYears: 5,
    about: 'Experienced artisan skilled in Italian marble dry-lay, bookmatching, and large format vitrified tiles.',
  });

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.name || !formData.phone) {
      setError('Please provide your full name and phone number.');
      return;
    }

    setLoading(true);
    setError(null);

    try {
      const res = await fetch('/api/partner/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...formData,
          type: 'Worker',
        }),
      });

      const data = await res.json();
      if (data.success) {
        setSuccess(true);
        setTimeout(() => {
          router.push('/worker');
        }, 1500);
      } else {
        setError(data.message || 'Registration failed. Please try again.');
      }
    } catch (err: any) {
      setError(err?.message || 'Network error during registration.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-b from-slate-50 via-white to-pink-50/30 text-gray-900 flex flex-col justify-center py-10 px-4 sm:px-6 lg:px-8 font-sans">
      <div className="max-w-md w-full mx-auto space-y-6">
        {/* Brand Header */}
        <div className="text-center space-y-2">
          <Link href="/worker" className="inline-flex flex-col items-center gap-2 group">
            <div className="w-16 h-16 rounded-2xl bg-gradient-to-tr from-brand-500 via-pink-600 to-rose-500 flex items-center justify-center p-2.5 shadow-xl shadow-brand-500/25 group-hover:scale-105 transition-transform">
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
          </Link>
          <div className="pt-1">
            <h1 className="text-xl sm:text-2xl font-black tracking-tight text-gray-900">
              Join as a Worker / Artisan
            </h1>
            <p className="text-xs text-gray-500 mt-0.5">
              Get hired for stone masonry, tile fitting, and marble polishing jobs across your city.
            </p>
          </div>
        </div>

        {/* Clean White Card Form */}
        <div className="bg-white rounded-3xl p-6 sm:p-7 border border-gray-100 shadow-xl shadow-gray-200/50">
          {error && (
            <div className="mb-4 bg-rose-50 border border-rose-200 text-rose-700 px-3.5 py-2.5 rounded-xl text-xs flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0 text-rose-500" />
              <span>{error}</span>
            </div>
          )}

          {success && (
            <div className="mb-4 bg-emerald-50 border border-emerald-200 text-emerald-700 px-3.5 py-2.5 rounded-xl text-xs flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 shrink-0 text-emerald-500" />
              <span>Registration submitted! Your profile is streaming to Admin Panel...</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4 text-xs">
            <div>
              <label className="block text-gray-700 font-bold mb-1">Full Legal Name *</label>
              <div className="relative">
                <User className="w-4 h-4 text-gray-400 absolute left-3 top-3" />
                <input
                  type="text"
                  required
                  placeholder="e.g. Srinivas Reddy"
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  className="w-full pl-9 pr-3 py-2.5 bg-slate-50 border border-gray-200 rounded-xl text-gray-900 outline-none focus:border-brand-500 focus:bg-white font-medium transition"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-gray-700 font-bold mb-1">Mobile Number *</label>
                <div className="relative">
                  <Phone className="w-4 h-4 text-gray-400 absolute left-3 top-3" />
                  <input
                    type="tel"
                    required
                    placeholder="+91 98480 12345"
                    value={formData.phone}
                    onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                    className="w-full pl-9 pr-3 py-2.5 bg-slate-50 border border-gray-200 rounded-xl text-gray-900 outline-none focus:border-brand-500 focus:bg-white font-medium transition"
                  />
                </div>
              </div>

              <div>
                <label className="block text-gray-700 font-bold mb-1">Password</label>
                <div className="relative">
                  <Lock className="w-4 h-4 text-gray-400 absolute left-3 top-3" />
                  <input
                    type="password"
                    placeholder="••••••••"
                    value={formData.password}
                    onChange={(e) => setFormData({ ...formData, password: e.target.value })}
                    className="w-full pl-9 pr-3 py-2.5 bg-slate-50 border border-gray-200 rounded-xl text-gray-900 outline-none focus:border-brand-500 focus:bg-white font-medium transition"
                  />
                </div>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-gray-700 font-bold mb-1">Trade Category</label>
                <select
                  value={formData.category}
                  onChange={(e) => setFormData({ ...formData, category: e.target.value })}
                  className="w-full px-3 py-2.5 bg-slate-50 border border-gray-200 rounded-xl text-gray-900 outline-none focus:border-brand-500 focus:bg-white font-medium transition"
                >
                  <option value="Mason">Mason (Stone/Brick)</option>
                  <option value="Tile Fitter">Tile Fitter</option>
                  <option value="Marble Polisher">Marble Polisher</option>
                  <option value="Granite Cutter">Granite Cutter</option>
                  <option value="Painter">Painter</option>
                  <option value="Plumber">Plumber</option>
                </select>
              </div>

              <div>
                <label className="block text-gray-700 font-bold mb-1">Operating City</label>
                <input
                  type="text"
                  value={formData.city}
                  onChange={(e) => setFormData({ ...formData, city: e.target.value })}
                  className="w-full px-3 py-2.5 bg-slate-50 border border-gray-200 rounded-xl text-gray-900 outline-none focus:border-brand-500 focus:bg-white font-medium transition"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-gray-700 font-bold mb-1">Hourly Rate (₹/hr)</label>
                <input
                  type="number"
                  value={formData.ratePerHour}
                  onChange={(e) => setFormData({ ...formData, ratePerHour: Number(e.target.value) })}
                  className="w-full px-3 py-2.5 bg-slate-50 border border-gray-200 rounded-xl text-gray-900 font-bold outline-none focus:border-brand-500 focus:bg-white transition"
                />
              </div>

              <div>
                <label className="block text-gray-700 font-bold mb-1">Daily Wage (₹/day)</label>
                <input
                  type="number"
                  value={formData.ratePerDay}
                  onChange={(e) => setFormData({ ...formData, ratePerDay: Number(e.target.value) })}
                  className="w-full px-3 py-2.5 bg-slate-50 border border-gray-200 rounded-xl text-gray-900 font-bold outline-none focus:border-brand-500 focus:bg-white transition"
                />
              </div>
            </div>

            <div>
              <label className="block text-gray-700 font-bold mb-1">Primary Skill Headline</label>
              <input
                type="text"
                placeholder="e.g. Master Tile Laying & Bookmatched Marble"
                value={formData.skill}
                onChange={(e) => setFormData({ ...formData, skill: e.target.value })}
                className="w-full px-3 py-2.5 bg-slate-50 border border-gray-200 rounded-xl text-gray-900 outline-none focus:border-brand-500 focus:bg-white font-medium transition"
              />
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full py-3 bg-gradient-to-r from-brand-500 to-pink-600 hover:from-brand-600 hover:to-pink-700 text-white font-black rounded-xl text-sm shadow-lg shadow-brand-500/25 transition flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
            >
              {loading ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>Submitting to Admin Panel...</span>
                </>
              ) : (
                <>
                  <span>Register &amp; Open Worker Dashboard</span>
                  <ArrowRight className="w-4 h-4" />
                </>
              )}
            </button>
          </form>

          <div className="mt-5 text-center text-xs text-gray-500">
            Already registered?{' '}
            <Link href="/worker/login" className="text-brand-600 hover:text-brand-700 font-bold">
              Sign In
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
