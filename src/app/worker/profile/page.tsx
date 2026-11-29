'use client';

import React, { useState, useEffect, Suspense } from 'react';
import { useSearchParams } from 'next/navigation';
import {
  User,
  CheckCircle2,
  Briefcase,
  FileText,
  Plus,
  Trash2,
  Save,
  Check,
  ShieldCheck,
  MapPin,
  Phone,
  Mail,
  ToggleLeft,
  ToggleRight,
  Loader2,
  Camera,
  MessageCircle,
  Upload,
  Sparkles,
} from 'lucide-react';

function WorkerProfileContent() {
  const searchParams = useSearchParams();
  const initialTab = (searchParams.get('tab') as 'profile' | 'skills' | 'documents') || 'profile';

  const [activeTab, setActiveTab] = useState<'profile' | 'skills' | 'documents'>(initialTab);
  const [available, setAvailable] = useState(true);
  const [savedToast, setSavedToast] = useState(false);

  // Profile Information
  const [photo, setPhoto] = useState('/assets/artisan_1.png');
  const [profile, setProfile] = useState({
    name: 'Srinivas R',
    phone: '+91 98480 12345',
    whatsapp: '+91 98480 12345',
    email: 'srinivas.mason@gmail.com',
    city: 'Hyderabad',
    experienceYears: 6,
    trade: 'Master Stone Mason & Italian Marble Artisan',
    about: 'Experienced artisan skilled in Italian marble dry-lay, bookmatching, Klindex diamond mirror polishing, and large format 4x2 vitrified tiles.',
    workType: 'Full-time Artisan',
  });

  // Skills List (Zero pricing)
  const [skills, setSkills] = useState<string[]>([
    'Italian Marble Bookmatching',
    'Diamond Floor Mirror Polishing',
    'Large Format 4x2 Tile Fixing',
    'Granite Kitchen Countertop Moulding',
    'Dry-Lay Base Mortar Leveling',
    'Brick & Stone Masonry',
  ]);

  const [newSkill, setNewSkill] = useState('');

  // Load saved state
  useEffect(() => {
    if (typeof window !== 'undefined') {
      const savedPhoto = localStorage.getItem('rr_worker_photo');
      if (savedPhoto) setPhoto(savedPhoto);

      const savedPhone = localStorage.getItem('rr_worker_phone');
      if (savedPhone) setProfile((p) => ({ ...p, phone: savedPhone }));

      const savedWa = localStorage.getItem('rr_worker_whatsapp');
      if (savedWa) setProfile((p) => ({ ...p, whatsapp: savedWa }));
    }
  }, []);

  const handlePhotoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        if (typeof reader.result === 'string') {
          setPhoto(reader.result);
          if (typeof window !== 'undefined') {
            localStorage.setItem('rr_worker_photo', reader.result);
          }
          triggerSave('Profile picture updated successfully!');
        }
      };
      reader.readAsDataURL(file);
    }
  };

  const handleAddSkill = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newSkill.trim()) return;
    setSkills([...skills, newSkill.trim()]);
    setNewSkill('');
    triggerSave('New trade skill added!');
  };

  const handleRemoveSkill = (index: number) => {
    setSkills(skills.filter((_, i) => i !== index));
    triggerSave('Skill removed.');
  };

  const [toastMsg, setToastMsg] = useState('Updated successfully!');
  const triggerSave = (msg = 'Updated successfully! Your contact numbers and profile are live.') => {
    if (typeof window !== 'undefined') {
      localStorage.setItem('rr_worker_phone', profile.phone);
      localStorage.setItem('rr_worker_whatsapp', profile.whatsapp);
    }
    setToastMsg(msg);
    setSavedToast(true);
    setTimeout(() => setSavedToast(false), 3000);
  };

  return (
    <div className="space-y-6">
      {/* HEADER SECTION */}
      <div className="bg-white rounded-3xl p-5 sm:p-7 border border-gray-100 shadow-2xs space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            {/* Profile Photo with Upload Trigger */}
            <div className="relative group shrink-0">
              <div className="w-16 h-16 sm:w-20 sm:h-20 rounded-2xl overflow-hidden bg-slate-100 border-2 border-brand-500 shadow-md">
                <img
                  src={photo}
                  alt={profile.name}
                  className="w-full h-full object-cover object-top"
                  onError={(e) => {
                    e.currentTarget.src = '/assets/artisan_1.png';
                  }}
                />
              </div>

              <label
                htmlFor="profile-photo-change"
                className="absolute -bottom-1 -right-1 w-7 h-7 rounded-full bg-brand-500 hover:bg-brand-600 text-white flex items-center justify-center cursor-pointer shadow-md transition-transform active:scale-90 border-2 border-white"
                title="Change Photo"
              >
                <Camera className="w-3.5 h-3.5" />
                <input
                  id="profile-photo-change"
                  type="file"
                  accept="image/*"
                  onChange={handlePhotoUpload}
                  className="hidden"
                />
              </label>
            </div>

            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-lg sm:text-2xl font-black text-gray-900 tracking-tight">
                  {profile.name}
                </h1>
                <span className="bg-emerald-50 text-emerald-700 text-[10px] font-black uppercase px-2 py-0.5 rounded-full border border-emerald-200">
                  Verified Artisan
                </span>
              </div>
              <p className="text-xs text-gray-500 mt-0.5 flex items-center gap-2">
                <span className="font-semibold text-brand-600">{profile.trade}</span>
                <span>&bull;</span>
                <span className="flex items-center gap-0.5">
                  <MapPin className="w-3 h-3 text-brand-500" />
                  {profile.city}
                </span>
              </p>
            </div>
          </div>

          {/* Availability Toggle */}
          <div className="flex items-center gap-3 bg-slate-50 p-2 sm:px-4 sm:py-2.5 rounded-2xl border border-gray-200/70">
            <div className="text-left">
              <span className="text-[10px] font-bold text-gray-400 block uppercase">
                Contractor Availability
              </span>
              <span
                className={`text-xs font-bold ${
                  available ? 'text-emerald-600' : 'text-gray-400'
                }`}
              >
                {available ? 'Available for Site Visits' : 'Currently Busy'}
              </span>
            </div>
            <button
              onClick={() => {
                setAvailable(!available);
                triggerSave(available ? 'Marked as busy' : 'Marked as available for hire');
              }}
              className="cursor-pointer"
            >
              {available ? (
                <ToggleRight className="w-8 h-8 text-emerald-600" />
              ) : (
                <ToggleLeft className="w-8 h-8 text-gray-400" />
              )}
            </button>
          </div>
        </div>

        {/* 3 SUB-TABS (ZERO PRICING) */}
        <div className="flex items-center gap-2 border-b border-gray-100 pt-2">
          <button
            onClick={() => setActiveTab('profile')}
            className={`pb-3 px-3 text-xs font-bold transition border-b-2 cursor-pointer ${
              activeTab === 'profile'
                ? 'border-brand-600 text-brand-600 font-black'
                : 'border-transparent text-gray-500 hover:text-gray-900'
            }`}
          >
            Contact &amp; Profile Details
          </button>
          <button
            onClick={() => setActiveTab('skills')}
            className={`pb-3 px-3 text-xs font-bold transition border-b-2 cursor-pointer ${
              activeTab === 'skills'
                ? 'border-brand-600 text-brand-600 font-black'
                : 'border-transparent text-gray-500 hover:text-gray-900'
            }`}
          >
            Trade Skills &amp; Experience
          </button>
          <button
            onClick={() => setActiveTab('documents')}
            className={`pb-3 px-3 text-xs font-bold transition border-b-2 cursor-pointer ${
              activeTab === 'documents'
                ? 'border-brand-600 text-brand-600 font-black'
                : 'border-transparent text-gray-500 hover:text-gray-900'
            }`}
          >
            KYC &amp; Verification
          </button>
        </div>
      </div>

      {/* TOAST CONFIRMATION */}
      {savedToast && (
        <div className="bg-emerald-600 text-white text-xs font-bold px-4 py-3 rounded-2xl shadow-lg flex items-center justify-between animate-in fade-in slide-in-from-top duration-200">
          <div className="flex items-center gap-2">
            <Check className="w-4 h-4" />
            <span>{toastMsg}</span>
          </div>
        </div>
      )}

      {/* TAB 1: CONTACT & PROFILE DETAILS */}
      {activeTab === 'profile' && (
        <div className="space-y-6">
          {/* Direct Communication Channels Card */}
          <div className="bg-white rounded-3xl p-5 sm:p-6 border border-gray-100 shadow-2xs space-y-4">
            <div className="border-b border-gray-100 pb-3">
              <h3 className="text-sm font-black text-gray-900 uppercase tracking-wider flex items-center gap-2">
                <Phone className="w-4 h-4 text-brand-600" />
                <span>Client Calling &amp; WhatsApp Communication</span>
              </h3>
              <p className="text-xs text-gray-500 mt-0.5">
                Specify which phone number receives direct client phone calls and which receives WhatsApp job requests.
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
              {/* Phone Calling Number */}
              <div className="p-4 bg-slate-50 rounded-2xl border border-gray-200 space-y-2">
                <label className="block font-bold text-gray-700 flex items-center gap-1.5">
                  <Phone className="w-3.5 h-3.5 text-blue-600" />
                  <span>Incoming Call Number *</span>
                </label>
                <input
                  type="tel"
                  value={profile.phone}
                  onChange={(e) => setProfile({ ...profile, phone: e.target.value })}
                  placeholder="+91 98480 12345"
                  className="w-full px-3 py-2 bg-white border border-gray-200 rounded-xl font-bold text-gray-900 outline-none focus:border-brand-500"
                />
                <div className="flex items-center justify-between pt-1">
                  <span className="text-[10px] text-gray-400">Where clients will ring your phone</span>
                  <a
                    href={`tel:${profile.phone.replace(/\s+/g, '')}`}
                    className="text-[10.5px] font-bold text-blue-600 hover:underline flex items-center gap-1"
                  >
                    <span>Test Call</span>
                  </a>
                </div>
              </div>

              {/* WhatsApp Direct Number */}
              <div className="p-4 bg-emerald-50/50 rounded-2xl border border-emerald-200 space-y-2">
                <label className="block font-bold text-emerald-800 flex items-center gap-1.5">
                  <MessageCircle className="w-3.5 h-3.5 text-emerald-600" />
                  <span>WhatsApp Business / Direct Number *</span>
                </label>
                <input
                  type="tel"
                  value={profile.whatsapp}
                  onChange={(e) => setProfile({ ...profile, whatsapp: e.target.value })}
                  placeholder="+91 98480 12345"
                  className="w-full px-3 py-2 bg-white border border-emerald-200 rounded-xl font-bold text-gray-900 outline-none focus:border-emerald-500"
                />
                <div className="flex items-center justify-between pt-1">
                  <span className="text-[10px] text-emerald-700">Where clients send site drawings &amp; photos</span>
                  <a
                    href={`https://wa.me/${profile.whatsapp.replace(/[^0-9]/g, '')}?text=Hello%20${profile.name},%20testing%20WhatsApp%20connection.`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-[10.5px] font-bold text-emerald-700 hover:underline flex items-center gap-1"
                  >
                    <span>Test WhatsApp</span>
                  </a>
                </div>
              </div>
            </div>
          </div>

          {/* Personal Information */}
          <div className="bg-white rounded-3xl p-5 sm:p-6 border border-gray-100 shadow-2xs space-y-4">
            <h3 className="text-sm font-black text-gray-900 uppercase tracking-wider pb-2 border-b border-gray-100">
              Personal Information
            </h3>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
              <div>
                <label className="block font-bold text-gray-700 mb-1">Full Legal Name</label>
                <input
                  type="text"
                  value={profile.name}
                  onChange={(e) => setProfile({ ...profile, name: e.target.value })}
                  className="w-full px-3 py-2 bg-slate-50 border border-gray-200 rounded-xl font-bold text-gray-900"
                />
              </div>

              <div>
                <label className="block font-bold text-gray-700 mb-1">Email Address</label>
                <input
                  type="email"
                  value={profile.email}
                  onChange={(e) => setProfile({ ...profile, email: e.target.value })}
                  className="w-full px-3 py-2 bg-slate-50 border border-gray-200 rounded-xl font-medium text-gray-900"
                />
              </div>

              <div>
                <label className="block font-bold text-gray-700 mb-1">Primary Trade Title</label>
                <input
                  type="text"
                  value={profile.trade}
                  onChange={(e) => setProfile({ ...profile, trade: e.target.value })}
                  className="w-full px-3 py-2 bg-slate-50 border border-gray-200 rounded-xl font-bold text-gray-900"
                />
              </div>

              <div>
                <label className="block font-bold text-gray-700 mb-1">Operating City</label>
                <input
                  type="text"
                  value={profile.city}
                  onChange={(e) => setProfile({ ...profile, city: e.target.value })}
                  className="w-full px-3 py-2 bg-slate-50 border border-gray-200 rounded-xl font-medium text-gray-900"
                />
              </div>

              <div className="sm:col-span-2">
                <label className="block font-bold text-gray-700 mb-1">Professional Bio &amp; Specialty</label>
                <textarea
                  rows={3}
                  value={profile.about}
                  onChange={(e) => setProfile({ ...profile, about: e.target.value })}
                  className="w-full px-3 py-2 bg-slate-50 border border-gray-200 rounded-xl font-medium text-gray-900 resize-none outline-none focus:border-brand-500"
                />
              </div>
            </div>

            <div className="pt-2 flex justify-end">
              <button
                onClick={() => triggerSave('Profile details saved successfully!')}
                className="inline-flex items-center gap-2 px-5 py-2.5 bg-gradient-to-r from-brand-500 to-pink-600 hover:from-brand-600 hover:to-pink-700 text-white rounded-xl text-xs font-bold shadow-md shadow-brand-500/20 transition cursor-pointer"
              >
                <Save className="w-4 h-4" />
                <span>Save Contact &amp; Profile</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* TAB 2: SKILLS & TRADE (ZERO PRICING) */}
      {activeTab === 'skills' && (
        <div className="space-y-6">
          <div className="bg-white rounded-3xl p-5 sm:p-6 border border-gray-100 shadow-2xs space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-gray-100">
              <div>
                <h3 className="text-sm font-black text-gray-900 uppercase tracking-wider">
                  Specialized Trade Skills ({skills.length})
                </h3>
                <p className="text-xs text-gray-500">
                  Skills displayed to customers when searching for stone artisans and fitters.
                </p>
              </div>
            </div>

            {/* Add Skill Form */}
            <form onSubmit={handleAddSkill} className="flex gap-2">
              <input
                type="text"
                value={newSkill}
                onChange={(e) => setNewSkill(e.target.value)}
                placeholder="e.g. CNC Stone Inlay, Staircase Bullnosing..."
                className="flex-1 px-3 py-2 bg-slate-50 border border-gray-200 rounded-xl text-xs font-bold text-gray-900 outline-none focus:border-brand-500"
              />
              <button
                type="submit"
                className="px-4 py-2 bg-brand-500 hover:bg-brand-600 text-white rounded-xl text-xs font-bold flex items-center gap-1.5 transition cursor-pointer shrink-0"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Add Skill</span>
              </button>
            </form>

            {/* Skills Chips Grid */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-2">
              {skills.map((skill, index) => (
                <div
                  key={index}
                  className="flex items-center justify-between p-3 bg-slate-50 rounded-xl border border-gray-200/80 transition hover:border-brand-200"
                >
                  <div className="flex items-center gap-2.5">
                    <div className="w-2 h-2 rounded-full bg-brand-500" />
                    <span className="text-xs font-bold text-gray-800">{skill}</span>
                  </div>
                  <button
                    onClick={() => handleRemoveSkill(index)}
                    className="p-1 text-gray-400 hover:text-rose-600 transition"
                    title="Remove"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              ))}
            </div>
          </div>

          {/* Professional Credentials Card */}
          <div className="bg-white rounded-3xl p-5 sm:p-6 border border-gray-100 shadow-2xs space-y-4">
            <h3 className="text-sm font-black text-gray-900 uppercase tracking-wider pb-2 border-b border-gray-100">
              Work Experience &amp; Status
            </h3>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
              <div>
                <label className="block font-bold text-gray-700 mb-1">Years of Site Experience</label>
                <input
                  type="number"
                  value={profile.experienceYears}
                  onChange={(e) => setProfile({ ...profile, experienceYears: Number(e.target.value) || 0 })}
                  className="w-full px-3 py-2 bg-slate-50 border border-gray-200 rounded-xl font-bold text-gray-900"
                />
              </div>

              <div>
                <label className="block font-bold text-gray-700 mb-1">Artisan Employment Mode</label>
                <select
                  value={profile.workType}
                  onChange={(e) => setProfile({ ...profile, workType: e.target.value })}
                  className="w-full px-3 py-2 bg-slate-50 border border-gray-200 rounded-xl font-bold text-gray-900"
                >
                  <option value="Full-time Artisan">Full-time Artisan</option>
                  <option value="Independent Contractor">Independent Contractor</option>
                  <option value="Master Specialist">Master Specialist</option>
                </select>
              </div>
            </div>

            <div className="pt-2 flex justify-end">
              <button
                onClick={() => triggerSave('Trade qualifications saved!')}
                className="inline-flex items-center gap-2 px-5 py-2.5 bg-brand-500 hover:bg-brand-600 text-white rounded-xl text-xs font-bold shadow-md transition cursor-pointer"
              >
                <Save className="w-4 h-4" />
                <span>Save Trade Details</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* TAB 3: KYC & VERIFICATION */}
      {activeTab === 'documents' && (
        <div className="space-y-6">
          <div className="bg-white rounded-3xl p-5 sm:p-6 border border-gray-100 shadow-2xs space-y-4">
            <h3 className="text-sm font-black text-gray-900 uppercase tracking-wider pb-2 border-b border-gray-100">
              Identity Verification (KYC)
            </h3>

            <div className="space-y-3 text-xs">
              <div className="p-4 bg-emerald-50/60 rounded-2xl border border-emerald-200/80 flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl bg-emerald-500 text-white flex items-center justify-center font-bold">
                    <ShieldCheck className="w-5 h-5" />
                  </div>
                  <div>
                    <h4 className="font-bold text-sm text-gray-900">Aadhaar Card KYC</h4>
                    <span className="text-[11px] text-emerald-700 font-semibold">
                      Verified &bull; UIDAI Checked
                    </span>
                  </div>
                </div>
                <span className="px-3 py-1 bg-emerald-100 text-emerald-800 rounded-full font-black text-[10px] uppercase">
                  Verified
                </span>
              </div>

              <div className="p-4 bg-slate-50 rounded-2xl border border-gray-200/80 flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center font-bold">
                    <Briefcase className="w-5 h-5" />
                  </div>
                  <div>
                    <h4 className="font-bold text-sm text-gray-900">Trade Skill Certificate</h4>
                    <span className="text-[11px] text-gray-500">
                      National Skill Development Corporation (NSDC)
                    </span>
                  </div>
                </div>
                <span className="px-3 py-1 bg-blue-50 text-blue-700 rounded-full font-black text-[10px] uppercase border border-blue-200">
                  Active
                </span>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default function WorkerProfilePage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-[50vh] flex items-center justify-center">
          <Loader2 className="w-6 h-6 text-brand-500 animate-spin" />
        </div>
      }
    >
      <WorkerProfileContent />
    </Suspense>
  );
}
