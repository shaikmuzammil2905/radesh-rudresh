'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import {
  Briefcase,
  CheckCircle2,
  Clock,
  TrendingUp,
  MapPin,
  Calendar,
  ChevronRight,
  HardHat,
  Sparkles,
  ArrowRight,
  DollarSign,
  UserCheck,
  Tag,
  Eye,
} from 'lucide-react';

export default function WorkerDashboardPage() {
  const [jobModal, setJobModal] = useState(false);

  return (
    <div className="space-y-5 sm:space-y-6">
      {/* 1. WELCOME HERO BANNER */}
      <div className="bg-gradient-to-r from-slate-900 via-slate-800 to-slate-900 rounded-3xl p-5 sm:p-7 text-white shadow-xl relative overflow-hidden border border-slate-700/60">
        <div className="absolute right-0 top-0 bottom-0 w-1/3 bg-radial from-brand-500/20 to-transparent pointer-events-none" />
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 relative z-10">
          <div className="flex items-center gap-3.5">
            <div className="w-14 h-14 rounded-2xl bg-gradient-to-tr from-brand-500 to-pink-500 p-0.5 shadow-lg shadow-brand-500/30 shrink-0">
              <div className="w-full h-full rounded-[14px] bg-slate-900 flex items-center justify-center font-black text-lg text-white">
                SR
              </div>
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-xl sm:text-2xl font-black text-white tracking-tight">
                  Srinivas R
                </h1>
                <span className="inline-flex items-center gap-1 bg-emerald-500/20 text-emerald-400 border border-emerald-500/30 text-[10px] font-bold px-2 py-0.5 rounded-full">
                  <CheckCircle2 className="w-3 h-3 text-emerald-400" />
                  <span>Verified</span>
                </span>
              </div>
              <p className="text-xs sm:text-sm text-slate-300 font-medium mt-0.5">
                Construction Worker &bull; Master Stone Mason &bull; Hyderabad
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <Link
              href="/worker/profile"
              className="px-4 py-2 bg-white/10 hover:bg-white/20 text-white rounded-xl text-xs font-bold transition border border-white/10 backdrop-blur-xs"
            >
              My Profile
            </Link>
            <Link
              href="/worker/profile?tab=skills"
              className="px-4 py-2 bg-gradient-to-r from-brand-500 to-pink-600 hover:from-brand-600 hover:to-pink-700 text-white rounded-xl text-xs font-bold shadow-md shadow-brand-500/20 transition"
            >
              Update Pricing
            </Link>
          </div>
        </div>
      </div>

      {/* 2. 4 METRIC KPI CARDS */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        {/* Total Jobs */}
        <div className="bg-white p-4 sm:p-5 rounded-2xl border border-gray-100 shadow-2xs hover:shadow-sm transition">
          <div className="flex items-center justify-between mb-2">
            <span className="text-[11px] font-bold text-gray-500 uppercase tracking-wider">
              Total Jobs
            </span>
            <div className="w-8 h-8 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center">
              <Briefcase className="w-4 h-4" />
            </div>
          </div>
          <div className="text-2xl sm:text-3xl font-black text-gray-900">24</div>
          <span className="text-[10px] text-emerald-600 font-bold mt-1 block">
            +3 new this month
          </span>
        </div>

        {/* Completed */}
        <div className="bg-white p-4 sm:p-5 rounded-2xl border border-gray-100 shadow-2xs hover:shadow-sm transition">
          <div className="flex items-center justify-between mb-2">
            <span className="text-[11px] font-bold text-gray-500 uppercase tracking-wider">
              Completed
            </span>
            <div className="w-8 h-8 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center">
              <CheckCircle2 className="w-4 h-4" />
            </div>
          </div>
          <div className="text-2xl sm:text-3xl font-black text-gray-900">18</div>
          <span className="text-[10px] text-gray-400 font-medium mt-1 block">
            Verified by client
          </span>
        </div>

        {/* Ongoing */}
        <div className="bg-white p-4 sm:p-5 rounded-2xl border border-gray-100 shadow-2xs hover:shadow-sm transition">
          <div className="flex items-center justify-between mb-2">
            <span className="text-[11px] font-bold text-gray-500 uppercase tracking-wider">
              Ongoing
            </span>
            <div className="w-8 h-8 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center">
              <Clock className="w-4 h-4" />
            </div>
          </div>
          <div className="text-2xl sm:text-3xl font-black text-gray-900">2</div>
          <span className="text-[10px] text-amber-600 font-bold mt-1 block">
            1 job active today
          </span>
        </div>

        {/* Total Earnings */}
        <div className="bg-white p-4 sm:p-5 rounded-2xl border border-gray-100 shadow-2xs hover:shadow-sm transition">
          <div className="flex items-center justify-between mb-2">
            <span className="text-[11px] font-bold text-gray-500 uppercase tracking-wider">
              Total Earnings
            </span>
            <div className="w-8 h-8 rounded-xl bg-brand-50 text-brand-600 flex items-center justify-center">
              <DollarSign className="w-4 h-4" />
            </div>
          </div>
          <div className="text-2xl sm:text-3xl font-black text-gray-900">₹36,500</div>
          <span className="text-[10px] text-emerald-600 font-bold mt-1 block">
            ₹1,200 pending today
          </span>
        </div>
      </div>

      {/* 3. TODAY'S JOB CARD */}
      <div className="bg-white rounded-3xl p-5 sm:p-6 border border-gray-200/80 shadow-2xs space-y-4">
        <div className="flex items-center justify-between pb-3 border-b border-gray-100">
          <div className="flex items-center gap-2">
            <div className="w-2.5 h-2.5 rounded-full bg-emerald-500 animate-ping" />
            <h2 className="font-black text-sm sm:text-base text-gray-900 tracking-tight">
              Today&apos;s Active Assignment
            </h2>
          </div>
          <span className="px-2.5 py-1 rounded-full text-[11px] font-black uppercase tracking-wider bg-emerald-50 text-emerald-700 border border-emerald-200">
            In Progress
          </span>
        </div>

        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-2">
            <h3 className="font-bold text-base text-gray-900">
              Site Work &ndash; Block A, Miyapur, Hyderabad
            </h3>

            <div className="flex flex-wrap items-center gap-3 text-xs text-gray-600">
              <span className="flex items-center gap-1">
                <Calendar className="w-3.5 h-3.5 text-gray-400" />
                <span>27 Nov 2026</span>
              </span>
              <span className="flex items-center gap-1">
                <Clock className="w-3.5 h-3.5 text-gray-400" />
                <span>9:00 AM &ndash; 6:00 PM</span>
              </span>
              <span className="flex items-center gap-1">
                <MapPin className="w-3.5 h-3.5 text-brand-500" />
                <span>Miyapur Metro Station Road, Pillar 104</span>
              </span>
            </div>
          </div>

          <div className="flex sm:flex-col items-center sm:items-end justify-between sm:justify-center border-t sm:border-t-0 pt-3 sm:pt-0 border-gray-100">
            <span className="text-[10px] font-bold text-gray-400 uppercase tracking-wider">
              Daily Agreed Wage
            </span>
            <span className="text-xl font-black text-gray-900">₹1,200</span>
          </div>
        </div>

        <div className="pt-2 flex items-center justify-between">
          <div className="text-xs text-gray-500">
            Assigned by: <strong className="text-gray-900 font-bold">Rudra Builders &amp; Infra</strong>
          </div>
          <button
            onClick={() => setJobModal(true)}
            className="inline-flex items-center gap-1.5 px-4 py-2 bg-slate-900 hover:bg-slate-800 text-white rounded-xl text-xs font-bold transition shadow-xs cursor-pointer"
          >
            <span>View Job Details</span>
            <ChevronRight className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* 4. QUICK ACTIONS */}
      <div className="space-y-3">
        <h3 className="text-xs font-bold text-gray-500 uppercase tracking-wider">
          Quick Actions
        </h3>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          <Link
            href="/worker/profile"
            className="bg-white hover:bg-slate-50 p-4 rounded-2xl border border-gray-100 shadow-2xs flex flex-col items-center text-center gap-2 group transition"
          >
            <div className="w-10 h-10 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center group-hover:scale-110 transition-transform">
              <UserCheck className="w-5 h-5" />
            </div>
            <span className="text-xs font-bold text-gray-800">Update Profile</span>
          </Link>

          <Link
            href="/worker/profile?tab=skills"
            className="bg-white hover:bg-pink-50/50 p-4 rounded-2xl border border-gray-100 shadow-2xs flex flex-col items-center text-center gap-2 group transition"
          >
            <div className="w-10 h-10 rounded-xl bg-pink-50 text-brand-600 flex items-center justify-center group-hover:scale-110 transition-transform">
              <Tag className="w-5 h-5" />
            </div>
            <span className="text-xs font-bold text-gray-800">My Prices &amp; Wages</span>
          </Link>

          <Link
            href="/worker/jobs"
            className="bg-white hover:bg-amber-50/50 p-4 rounded-2xl border border-gray-100 shadow-2xs flex flex-col items-center text-center gap-2 group transition"
          >
            <div className="w-10 h-10 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center group-hover:scale-110 transition-transform">
              <Briefcase className="w-5 h-5" />
            </div>
            <span className="text-xs font-bold text-gray-800">My Jobs</span>
          </Link>

          <Link
            href="/worker/earnings"
            className="bg-white hover:bg-emerald-50/50 p-4 rounded-2xl border border-gray-100 shadow-2xs flex flex-col items-center text-center gap-2 group transition"
          >
            <div className="w-10 h-10 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center group-hover:scale-110 transition-transform">
              <TrendingUp className="w-5 h-5" />
            </div>
            <span className="text-xs font-bold text-gray-800">Earnings</span>
          </Link>
        </div>
      </div>

      {/* 5. PROMOTIONAL SKILLS BANNER */}
      <div className="bg-gradient-to-r from-pink-600 via-brand-600 to-rose-600 rounded-3xl p-5 sm:p-6 text-white shadow-lg shadow-brand-500/20 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="flex items-center gap-1.5 text-xs font-black uppercase tracking-wider text-pink-200">
            <Sparkles className="w-4 h-4 text-amber-300" />
            <span>Increase Your Bookings</span>
          </div>
          <h3 className="text-base sm:text-lg font-black tracking-tight">
            Update Your Skills &amp; Pricing
          </h3>
          <p className="text-xs text-white/90 max-w-xl">
            Keep your hourly rates and stone skills up to date so architects and builders hire you faster.
          </p>
        </div>

        <Link
          href="/worker/profile?tab=skills"
          className="inline-flex items-center justify-center gap-2 px-5 py-2.5 bg-white text-brand-600 hover:bg-gray-50 rounded-xl text-xs font-bold shadow-md transition active:scale-95 shrink-0"
        >
          <span>Update Now</span>
          <ArrowRight className="w-4 h-4" />
        </Link>
      </div>

      {/* JOB DETAILS MODAL */}
      {jobModal && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-3xl max-w-md w-full p-6 shadow-2xl space-y-4 border border-gray-100 animate-in fade-in zoom-in duration-150">
            <div className="flex items-center justify-between pb-3 border-b border-gray-100">
              <h3 className="font-black text-gray-900 text-base">Assignment Specifications</h3>
              <button
                onClick={() => setJobModal(false)}
                className="text-gray-400 hover:text-gray-600 text-sm font-bold"
              >
                ✕
              </button>
            </div>

            <div className="space-y-3 text-xs">
              <div className="bg-slate-50 p-3.5 rounded-2xl space-y-1.5">
                <span className="text-[10px] font-bold text-gray-400 uppercase">Site Location</span>
                <p className="font-bold text-gray-900 text-sm">
                  Block A, Villa #42, Miyapur, Hyderabad &ndash; 500049
                </p>
                <p className="text-gray-500">Contact Person: Raghavendra Rao (+91 98490 29050)</p>
              </div>

              <div className="bg-slate-50 p-3.5 rounded-2xl space-y-1.5">
                <span className="text-[10px] font-bold text-gray-400 uppercase">Work Scope</span>
                <p className="text-gray-700">
                  Precision Italian Marble Bookmatching Dry-Lay and Base Mortar Leveling for 1,200 sq.ft living hall.
                </p>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="bg-slate-50 p-3 rounded-xl">
                  <span className="text-[10px] text-gray-400 block font-semibold">SHIFT TIME</span>
                  <span className="font-bold text-gray-900">9:00 AM &ndash; 6:00 PM</span>
                </div>
                <div className="bg-slate-50 p-3 rounded-xl">
                  <span className="text-[10px] text-gray-400 block font-semibold">PAYOUT RATE</span>
                  <span className="font-black text-brand-600">₹1,200 / Day</span>
                </div>
              </div>
            </div>

            <button
              onClick={() => setJobModal(false)}
              className="w-full py-2.5 bg-slate-900 text-white rounded-xl text-xs font-bold transition hover:bg-slate-800"
            >
              Close Details
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
