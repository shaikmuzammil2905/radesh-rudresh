'use client';

import React from 'react';
import { useRouter } from 'next/navigation';
import {
  Users,
  Truck,
  ShieldCheck,
  ArrowRight,
  CheckCircle2,
  HardHat,
  ChevronRight,
  Phone,
  Sparkles,
  ArrowLeft
} from 'lucide-react';

export default function PartnerLandingPage() {
  const router = useRouter();

  return (
    <div className="w-full min-h-screen bg-white text-gray-900 flex flex-col justify-between max-w-md mx-auto relative font-sans selection:bg-brand-500 selection:text-white">
      {/* Top Header */}
      <div className="p-5 flex items-center justify-between relative z-10 border-b border-gray-100">
        <button
          onClick={() => router.push('/')}
          className="flex items-center gap-1.5 text-xs text-gray-500 hover:text-gray-900 font-bold transition cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Back to Store</span>
        </button>

        <span className="px-3 py-1 bg-brand-50 rounded-full text-[10.5px] font-bold text-brand-700 border border-brand-200 flex items-center gap-1.5">
          <ShieldCheck className="w-3.5 h-3.5 text-brand-600" />
          <span>Official Partner Network</span>
        </span>
      </div>

      {/* Hero Branding */}
      <div className="px-6 py-4 text-center relative z-10 space-y-3">
        <div className="w-16 h-16 mx-auto rounded-2xl bg-gradient-to-tr from-brand-500 via-pink-600 to-rose-500 p-2.5 shadow-xl shadow-brand-500/25 flex items-center justify-center">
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
          <h1 className="text-xl font-black tracking-tight text-gray-900 uppercase">
            Radhesh &amp; Rudresh
          </h1>
          <p className="text-[11px] font-bold tracking-widest text-brand-600 uppercase mt-0.5">
            Partner &amp; Logistics Portal
          </p>
        </div>

        <p className="text-xs text-gray-600 leading-relaxed max-w-xs mx-auto">
          Join Hyderabad’s fastest growing network of verified stone fitters, master artisans, and heavy crane transporters.
        </p>
      </div>

      {/* Two Main Partner Categories */}
      <div className="px-5 space-y-3 relative z-10">
        {/* Worker / Artisan Card */}
        <div
          onClick={() => router.push('/partner/register?type=Worker')}
          className="p-4 rounded-2xl bg-white border border-gray-200 hover:border-brand-500 transition-all cursor-pointer group active:scale-98 shadow-sm hover:shadow-md"
        >
          <div className="flex items-start gap-3.5">
            <div className="w-12 h-12 rounded-xl bg-pink-50 text-brand-600 border border-brand-200 flex items-center justify-center shrink-0 group-hover:scale-105 transition-transform">
              <Users className="w-6 h-6 stroke-[2]" />
            </div>

            <div className="flex-1 min-w-0">
              <div className="flex items-center justify-between">
                <h3 className="font-bold text-sm text-gray-900 group-hover:text-brand-600 transition-colors">
                  Skilled Artisan / Worker
                </h3>
                <ChevronRight className="w-4 h-4 text-gray-400 group-hover:text-gray-900 transition-transform group-hover:translate-x-0.5" />
              </div>
              <p className="text-[11px] text-gray-500 mt-1 line-clamp-2">
                For Masons, Italian Marble Fitters, Granite Polishers &amp; Tile Specialists. Receive daily bookings direct to site.
              </p>
              <div className="flex items-center gap-2 mt-2 text-[10px] font-semibold text-brand-600">
                <span>Earn ₹800 - ₹2,500/Day</span>
                <span>•</span>
                <span>Instant Payouts</span>
              </div>
            </div>
          </div>
        </div>

        {/* Rider / Transporter Card */}
        <div
          onClick={() => router.push('/partner/register?type=Rider')}
          className="p-4 rounded-2xl bg-white border border-gray-200 hover:border-blue-500 transition-all cursor-pointer group active:scale-98 shadow-sm hover:shadow-md"
        >
          <div className="flex items-start gap-3.5">
            <div className="w-12 h-12 rounded-xl bg-blue-50 text-blue-600 border border-blue-200 flex items-center justify-center shrink-0 group-hover:scale-105 transition-transform">
              <Truck className="w-6 h-6 stroke-[2]" />
            </div>

            <div className="flex-1 min-w-0">
              <div className="flex items-center justify-between">
                <h3 className="font-bold text-sm text-gray-900 group-hover:text-blue-600 transition-colors">
                  Delivery Rider &amp; Fleet Driver
                </h3>
                <ChevronRight className="w-4 h-4 text-gray-400 group-hover:text-gray-900 transition-transform group-hover:translate-x-0.5" />
              </div>
              <p className="text-[11px] text-gray-500 mt-1 line-clamp-2">
                For Crane Trucks, 14-Wheelers, Tata 407 &amp; Tempo owners. Deliver marble slab crates from quarries to sites.
              </p>
              <div className="flex items-center gap-2 mt-2 text-[10px] font-semibold text-blue-600">
                <span>Per Trip Freight ₹1,500 - ₹6,000</span>
                <span>•</span>
                <span>Daily Trips</span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Trust Highlights */}
      <div className="px-6 py-4 grid grid-cols-3 gap-2 text-center relative z-10 border-t border-gray-100 mt-2">
        <div className="p-2.5 rounded-xl bg-slate-50 border border-gray-100">
          <div className="text-sm font-black text-gray-900">500+</div>
          <div className="text-[9.5px] text-gray-500 font-medium">Active Partners</div>
        </div>
        <div className="p-2.5 rounded-xl bg-emerald-50 border border-emerald-100">
          <div className="text-sm font-black text-emerald-600">100%</div>
          <div className="text-[9.5px] text-emerald-700 font-medium">Direct Payment</div>
        </div>
        <div className="p-2.5 rounded-xl bg-pink-50 border border-pink-100">
          <div className="text-sm font-black text-brand-600">AWS Cloud</div>
          <div className="text-[9.5px] text-brand-700 font-medium">Verified KYC</div>
        </div>
      </div>

      {/* Bottom Sticky Action Bar */}
      <div className="p-5 bg-white border-t border-gray-100 relative z-20 space-y-2.5">
        <button
          onClick={() => router.push('/partner/register')}
          className="w-full py-3.5 px-4 bg-gradient-to-r from-brand-500 to-pink-600 hover:from-brand-600 hover:to-pink-700 active:scale-98 text-white rounded-xl font-black text-xs transition shadow-lg shadow-brand-500/25 flex items-center justify-center gap-2 cursor-pointer"
        >
          <span>Register as New Partner</span>
          <ArrowRight className="w-4 h-4" />
        </button>

        <button
          onClick={() => router.push('/partner/login')}
          className="w-full py-3 px-4 bg-slate-50 hover:bg-slate-100 active:scale-98 text-gray-700 rounded-xl font-bold text-xs transition border border-gray-200 flex items-center justify-center gap-2 cursor-pointer"
        >
          <span>Already Registered? Partner Login</span>
        </button>
      </div>
    </div>
  );
}
