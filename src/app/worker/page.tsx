'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import {
  Briefcase,
  CheckCircle2,
  Clock,
  MapPin,
  Calendar,
  ChevronRight,
  Sparkles,
  Phone,
  MessageCircle,
  Camera,
  UserCheck,
  ShieldCheck,
  ArrowRight,
} from 'lucide-react';

export default function WorkerDashboardPage() {
  const [jobModal, setJobModal] = useState(false);
  const [photo, setPhoto] = useState('/assets/artisan_1.png');
  const [phone, setPhone] = useState('+91 98480 12345');
  const [whatsapp, setWhatsapp] = useState('+91 98480 12345');

  const [liveStatus, setLiveStatus] = useState<'approved' | 'pending' | 'rejected' | 'changes_requested'>('approved');
  const [statusMessage, setStatusMessage] = useState<string | null>(null);

  // Load worker contact & photo from localStorage + live session SSE
  useEffect(() => {
    if (typeof window !== 'undefined') {
      const savedPhoto = localStorage.getItem('rr_worker_photo');
      if (savedPhoto) setPhoto(savedPhoto);

      const savedPhone = localStorage.getItem('rr_worker_phone');
      if (savedPhone) setPhone(savedPhone);

      const savedWa = localStorage.getItem('rr_worker_whatsapp');
      if (savedWa) setWhatsapp(savedWa);
    }

    const syncSession = async () => {
      try {
        const res = await fetch('/api/auth/session', { cache: 'no-store' });
        if (res.ok) {
          const data = await res.json();
          if (data?.authenticated && data?.user) {
            const st = (data.user.status || 'approved') as any;
            setLiveStatus(st);
            setStatusMessage(data.user.rejectionReason || data.user.requestedChanges || null);
            if (data.user.phone) {
              setPhone(data.user.phone);
              setWhatsapp(data.user.phone);
            }
          }
        }
      } catch {}
    };

    syncSession();
    let es: EventSource | null = null;
    try {
      es = new EventSource('/api/events?role=worker');
      ['worker.approved', 'worker.rejected', 'worker.changes_requested', 'application:updated'].forEach(
        (ev) => es?.addEventListener(ev, syncSession)
      );
    } catch {}
    return () => es?.close();
  }, []);

  if (liveStatus !== 'approved') {
    return (
      <div className="w-full max-w-xl mx-auto p-6 my-12 bg-white rounded-3xl border border-gray-100 shadow-xl text-center space-y-4">
        <div className="w-14 h-14 rounded-full bg-amber-50 border border-amber-200 flex items-center justify-center mx-auto">
          <Clock className="w-7 h-7 text-amber-600" />
        </div>
        <h2 className="text-lg font-black text-gray-900 capitalize">
          Artisan Application {liveStatus.replace('_', ' ')}
        </h2>
        <p className="text-xs text-gray-600">
          {statusMessage ||
            'Your artisan registration is awaiting Admin approval in Centralized Approvals Hub. This page will unlock automatically once approved.'}
        </p>
        <Link
          href="/worker/login"
          className="inline-block px-5 py-2.5 bg-brand-500 text-white rounded-xl text-xs font-bold"
        >
          Back to Worker Login
        </Link>
      </div>
    );
  }

  const handlePhotoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        if (typeof reader.result === 'string') {
          setPhoto(reader.result);
          localStorage.setItem('rr_worker_photo', reader.result);
        }
      };
      reader.readAsDataURL(file);
    }
  };

  return (
    <div className="space-y-5 sm:space-y-6">
      {/* 1. WELCOME HERO BANNER WITH PHOTO UPDATE */}
      <div className="bg-gradient-to-r from-slate-900 via-slate-800 to-slate-900 rounded-3xl p-5 sm:p-7 text-white shadow-xl relative overflow-hidden border border-slate-700/60">
        <div className="absolute right-0 top-0 bottom-0 w-1/3 bg-radial from-brand-500/20 to-transparent pointer-events-none" />
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 relative z-10">
          <div className="flex items-center gap-3.5">
            {/* Worker Photo with Live Camera Upload Button */}
            <div className="relative group shrink-0">
              <div className="w-16 h-16 sm:w-20 sm:h-20 rounded-2xl overflow-hidden bg-slate-800 border-2 border-brand-500/80 shadow-lg shadow-brand-500/30">
                <img
                  src={photo}
                  alt="Worker Profile"
                  className="w-full h-full object-cover object-top"
                  onError={(e) => {
                    e.currentTarget.src = '/assets/artisan_1.png';
                  }}
                />
              </div>

              {/* Camera Upload Badge */}
              <label
                htmlFor="worker-photo-input"
                className="absolute -bottom-1.5 -right-1.5 w-7 h-7 rounded-full bg-brand-500 hover:bg-brand-600 text-white flex items-center justify-center cursor-pointer shadow-md transition-transform active:scale-90 border-2 border-slate-900"
                title="Update Profile Photo"
              >
                <Camera className="w-3.5 h-3.5" />
                <input
                  id="worker-photo-input"
                  type="file"
                  accept="image/*"
                  onChange={handlePhotoUpload}
                  className="hidden"
                />
              </label>
            </div>

            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-xl sm:text-2xl font-black text-white tracking-tight">
                  Srinivas R
                </h1>
                <span className="inline-flex items-center gap-1 bg-emerald-500/20 text-emerald-400 border border-emerald-500/30 text-[10px] font-bold px-2 py-0.5 rounded-full">
                  <CheckCircle2 className="w-3 h-3 text-emerald-400" />
                  <span>Verified Artisan</span>
                </span>
              </div>
              <p className="text-xs sm:text-sm text-slate-300 font-medium mt-0.5">
                Construction Worker &bull; Master Stone Mason &bull; Hyderabad
              </p>
              <div className="flex items-center gap-2 text-[11px] text-pink-300 font-semibold mt-1">
                <span>Specialist in Italian Marble, Vitrified Tiles &amp; Dry-Lay</span>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <Link
              href="/worker/profile"
              className="px-4 py-2.5 bg-white/10 hover:bg-white/20 text-white rounded-xl text-xs font-bold transition border border-white/15 backdrop-blur-xs flex items-center gap-1.5"
            >
              <UserCheck className="w-4 h-4 text-brand-400" />
              <span>Edit Profile &amp; Details</span>
            </Link>
          </div>
        </div>
      </div>

      {/* 2. DIRECT CLIENT CONTACT & WHATSAPP / CALL DETAILS CARD */}
      <div className="bg-white rounded-3xl p-5 sm:p-6 border border-gray-100 shadow-xl shadow-gray-200/50 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-3 border-b border-gray-100">
          <div>
            <h2 className="text-sm font-black text-gray-900 tracking-tight flex items-center gap-2">
              <ShieldCheck className="w-4 h-4 text-brand-600" />
              <span>Direct Customer Communication &amp; Verified Numbers</span>
            </h2>
            <p className="text-[11px] text-gray-500 mt-0.5">
              Clients call and send site job details directly to these verified numbers.
            </p>
          </div>
          <Link
            href="/worker/profile"
            className="text-xs font-bold text-brand-600 hover:text-brand-700 flex items-center gap-1 shrink-0"
          >
            <span>Change Numbers</span>
            <ChevronRight className="w-3.5 h-3.5" />
          </Link>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 sm:gap-4">
          {/* Phone Call Channel */}
          <div className="p-4 bg-slate-50 rounded-2xl border border-gray-200/80 flex items-center justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0">
              <div className="w-11 h-11 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center shrink-0 border border-blue-100">
                <Phone className="w-5 h-5" />
              </div>
              <div className="min-w-0">
                <span className="text-[10px] font-bold text-gray-400 uppercase tracking-wider block">
                  Calling Phone Number
                </span>
                <span className="text-sm font-black text-gray-900 block truncate">
                  {phone}
                </span>
                <span className="text-[10px] text-emerald-600 font-semibold">
                  Direct client calls enabled
                </span>
              </div>
            </div>

            <a
              href={`tel:${phone.replace(/\s+/g, '')}`}
              className="px-3.5 py-2 bg-blue-600 hover:bg-blue-700 active:scale-95 text-white font-bold text-xs rounded-xl shadow-xs transition shrink-0 flex items-center gap-1.5"
            >
              <Phone className="w-3.5 h-3.5" />
              <span>Call</span>
            </a>
          </div>

          {/* WhatsApp Channel */}
          <div className="p-4 bg-emerald-50/50 rounded-2xl border border-emerald-200/80 flex items-center justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0">
              <div className="w-11 h-11 rounded-xl bg-emerald-500 text-white flex items-center justify-center shrink-0 shadow-xs">
                <MessageCircle className="w-5 h-5" />
              </div>
              <div className="min-w-0">
                <span className="text-[10px] font-bold text-emerald-700 uppercase tracking-wider block">
                  WhatsApp Direct Number
                </span>
                <span className="text-sm font-black text-gray-900 block truncate">
                  {whatsapp}
                </span>
                <span className="text-[10px] text-emerald-700 font-semibold">
                  Site plans &amp; photo chat enabled
                </span>
              </div>
            </div>

            <a
              href={`https://wa.me/${whatsapp.replace(/[^0-9]/g, '')}?text=Hello%20Srinivas,%20I%20am%20contacting%20you%20from%20Radhesh%20%26%20Rudresh.`}
              target="_blank"
              rel="noopener noreferrer"
              className="px-3.5 py-2 bg-emerald-600 hover:bg-emerald-700 active:scale-95 text-white font-bold text-xs rounded-xl shadow-xs transition shrink-0 flex items-center gap-1.5"
            >
              <MessageCircle className="w-3.5 h-3.5" />
              <span>WhatsApp</span>
            </a>
          </div>
        </div>
      </div>

      {/* 3. TODAY'S ACTIVE ASSIGNMENT */}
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

        <div className="pt-2 flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-t border-gray-100">
          <div className="text-xs text-gray-500">
            Client / Supervisor: <strong className="text-gray-900 font-bold">Raghavendra Rao (Rudra Builders)</strong>
          </div>
          <div className="flex items-center gap-2">
            <a
              href="tel:+919849029050"
              className="px-3 py-1.5 bg-blue-50 text-blue-600 rounded-xl text-xs font-bold border border-blue-200 flex items-center gap-1 hover:bg-blue-100 transition"
            >
              <Phone className="w-3.5 h-3.5" />
              <span>Call Supervisor</span>
            </a>
            <button
              onClick={() => setJobModal(true)}
              className="inline-flex items-center gap-1.5 px-4 py-1.5 bg-slate-900 hover:bg-slate-800 text-white rounded-xl text-xs font-bold transition shadow-xs cursor-pointer"
            >
              <span>View Specifications</span>
              <ChevronRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </div>

      {/* 4. QUICK ACTIONS (NO EARNINGS, NO PRICING) */}
      <div className="space-y-3">
        <h3 className="text-xs font-bold text-gray-500 uppercase tracking-wider">
          Quick Actions
        </h3>
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
          <Link
            href="/worker/profile"
            className="bg-white hover:bg-slate-50 p-4 rounded-2xl border border-gray-100 shadow-2xs flex flex-col items-center text-center gap-2 group transition"
          >
            <div className="w-10 h-10 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center group-hover:scale-110 transition-transform">
              <UserCheck className="w-5 h-5" />
            </div>
            <span className="text-xs font-bold text-gray-800">Update Profile &amp; Photo</span>
          </Link>

          <Link
            href="/worker/jobs"
            className="bg-white hover:bg-amber-50/50 p-4 rounded-2xl border border-gray-100 shadow-2xs flex flex-col items-center text-center gap-2 group transition"
          >
            <div className="w-10 h-10 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center group-hover:scale-110 transition-transform">
              <Briefcase className="w-5 h-5" />
            </div>
            <span className="text-xs font-bold text-gray-800">My Site Jobs</span>
          </Link>

          <Link
            href="/worker/profile"
            className="bg-white hover:bg-emerald-50/50 p-4 rounded-2xl border border-gray-100 shadow-2xs flex flex-col items-center text-center gap-2 group transition"
          >
            <div className="w-10 h-10 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center group-hover:scale-110 transition-transform">
              <MessageCircle className="w-5 h-5" />
            </div>
            <span className="text-xs font-bold text-gray-800">WhatsApp &amp; Call Setup</span>
          </Link>
        </div>
      </div>

      {/* 5. DIRECT PROFILE BROADCAST BANNER */}
      <div className="bg-gradient-to-r from-pink-600 via-brand-600 to-rose-600 rounded-3xl p-5 sm:p-6 text-white shadow-lg shadow-brand-500/20 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="flex items-center gap-1.5 text-xs font-black uppercase tracking-wider text-pink-200">
            <Sparkles className="w-4 h-4 text-amber-300" />
            <span>Direct Client Bookings Live</span>
          </div>
          <h3 className="text-base sm:text-lg font-black tracking-tight">
            Your Artisan Profile is Verified &amp; Searchable
          </h3>
          <p className="text-xs text-white/90 max-w-xl">
            Builders, architects and homeowners across Hyderabad can view your masonry, tile and marble skills to hire you directly.
          </p>
        </div>

        <Link
          href="/worker/profile"
          className="inline-flex items-center justify-center gap-2 px-5 py-2.5 bg-white text-brand-600 hover:bg-gray-50 rounded-xl text-xs font-bold shadow-md transition active:scale-95 shrink-0"
        >
          <span>View Profile</span>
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
                className="text-gray-400 hover:text-gray-600 text-sm font-bold cursor-pointer"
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
                  <span className="text-[10px] text-gray-400 block font-semibold">STATUS</span>
                  <span className="font-black text-emerald-600">Active On Site</span>
                </div>
              </div>
            </div>

            <button
              onClick={() => setJobModal(false)}
              className="w-full py-2.5 bg-slate-900 text-white rounded-xl text-xs font-bold transition hover:bg-slate-800 cursor-pointer"
            >
              Close Details
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
