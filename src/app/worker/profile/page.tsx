'use client';

import React, { useState, useEffect, Suspense } from 'react';
import { useSearchParams } from 'next/navigation';
import {
  User,
  CheckCircle2,
  DollarSign,
  Briefcase,
  FileText,
  Plus,
  Trash2,
  Edit,
  Save,
  Check,
  ShieldCheck,
  MapPin,
  Phone,
  Mail,
  ToggleLeft,
  ToggleRight,
  Loader2,
} from 'lucide-react';

interface ServiceItem {
  id: string;
  name: string;
  ratePerHour: number;
}

function WorkerProfileContent() {
  const searchParams = useSearchParams();
  const initialTab = (searchParams.get('tab') as 'profile' | 'skills' | 'documents') || 'skills';

  const [activeTab, setActiveTab] = useState<'profile' | 'skills' | 'documents'>(initialTab);
  const [available, setAvailable] = useState(true);
  const [savedToast, setSavedToast] = useState(false);

  // Profile Information
  const [profile, setProfile] = useState({
    name: 'Srinivas R',
    phone: '+91 98480 12345',
    email: 'srinivas.mason@gmail.com',
    city: 'Hyderabad',
    experienceYears: 6,
    skills: 'Tile laying, Italian marble bookmatching, Klindex polishing, Brick masonry',
    workType: 'Full-time Artisan',
  });

  // Services & Pricing matching Screen 2 of reference image
  const [services, setServices] = useState<ServiceItem[]>([
    { id: 'srv-1', name: 'Masonry Work', ratePerHour: 350 },
    { id: 'srv-2', name: 'Plastering', ratePerHour: 320 },
    { id: 'srv-3', name: 'Tile Fixing', ratePerHour: 400 },
  ]);

  // Modal to add another service
  const [showAddModal, setShowAddModal] = useState(false);
  const [newServiceName, setNewServiceName] = useState('');
  const [newServiceRate, setNewServiceRate] = useState(350);

  const handleAddService = () => {
    if (!newServiceName) return;
    const newSrv: ServiceItem = {
      id: `srv-${Date.now()}`,
      name: newServiceName,
      ratePerHour: Number(newServiceRate) || 350,
    };
    setServices([...services, newSrv]);
    setNewServiceName('');
    setNewServiceRate(350);
    setShowAddModal(false);
    triggerSave();
  };

  const handleRemoveService = (id: string) => {
    setServices(services.filter((s) => s.id !== id));
    triggerSave();
  };

  const triggerSave = () => {
    setSavedToast(true);
    setTimeout(() => setSavedToast(false), 3000);
  };

  return (
    <div className="space-y-6">
      {/* HEADER SECTION */}
      <div className="bg-white rounded-3xl p-5 sm:p-7 border border-gray-100 shadow-2xs space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <div className="relative">
              <div className="w-16 h-16 sm:w-20 sm:h-20 rounded-2xl bg-gradient-to-tr from-brand-600 to-pink-500 text-white font-black text-2xl flex items-center justify-center shadow-md">
                SR
              </div>
              <div
                className="absolute -bottom-1 -right-1 bg-white rounded-full p-1 shadow-xs"
                title="Verified by Rudresh"
              >
                <CheckCircle2 className="w-5 h-5 text-emerald-500 fill-emerald-50" />
              </div>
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
                <span>{profile.workType}</span>
                <span>&bull;</span>
                <span className="flex items-center gap-0.5">
                  <MapPin className="w-3 h-3 text-brand-500" />
                  {profile.city}
                </span>
              </p>
            </div>
          </div>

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
                {available ? 'Available for Hire' : 'Currently Busy'}
              </span>
            </div>
            <button
              onClick={() => {
                setAvailable(!available);
                triggerSave();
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

        {/* 3 SUB-TABS */}
        <div className="flex items-center gap-2 border-b border-gray-100 pt-2">
          <button
            onClick={() => setActiveTab('profile')}
            className={`pb-3 px-3 text-xs font-bold transition border-b-2 cursor-pointer ${
              activeTab === 'profile'
                ? 'border-brand-600 text-brand-600 font-black'
                : 'border-transparent text-gray-500 hover:text-gray-900'
            }`}
          >
            Profile
          </button>
          <button
            onClick={() => setActiveTab('skills')}
            className={`pb-3 px-3 text-xs font-bold transition border-b-2 cursor-pointer ${
              activeTab === 'skills'
                ? 'border-brand-600 text-brand-600 font-black'
                : 'border-transparent text-gray-500 hover:text-gray-900'
            }`}
          >
            Skills &amp; Pricing
          </button>
          <button
            onClick={() => setActiveTab('documents')}
            className={`pb-3 px-3 text-xs font-bold transition border-b-2 cursor-pointer ${
              activeTab === 'documents'
                ? 'border-brand-600 text-brand-600 font-black'
                : 'border-transparent text-gray-500 hover:text-gray-900'
            }`}
          >
            Documents
          </button>
        </div>
      </div>

      {/* TOAST CONFIRMATION */}
      {savedToast && (
        <div className="bg-emerald-600 text-white text-xs font-bold px-4 py-3 rounded-2xl shadow-lg flex items-center justify-between animate-in fade-in slide-in-from-top duration-200">
          <div className="flex items-center gap-2">
            <Check className="w-4 h-4" />
            <span>Updated successfully! Your rates and details are live for contractors.</span>
          </div>
        </div>
      )}

      {/* TAB 1: SKILLS & PRICING (SCREEN 2 FOCUS) */}
      {activeTab === 'skills' && (
        <div className="space-y-6">
          <div className="bg-white rounded-3xl p-5 sm:p-6 border border-gray-100 shadow-2xs space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-gray-100">
              <div>
                <h3 className="text-sm font-black text-gray-900 uppercase tracking-wider">
                  Services &amp; Pricing
                </h3>
                <p className="text-xs text-gray-500">
                  Set hourly rates for each skill to help contractors hire you at clear prices.
                </p>
              </div>

              <button
                onClick={() => setShowAddModal(true)}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-pink-50 hover:bg-pink-100 text-brand-600 rounded-xl text-xs font-bold transition border border-pink-200 cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Add Another Service</span>
              </button>
            </div>

            <div className="space-y-3">
              {services.map((item) => (
                <div
                  key={item.id}
                  className="flex items-center justify-between p-3.5 bg-slate-50 hover:bg-slate-100/80 rounded-2xl border border-gray-200/60 transition"
                >
                  <div className="flex items-center gap-3">
                    <div className="w-8 h-8 rounded-xl bg-white text-brand-600 flex items-center justify-center font-bold text-xs shadow-2xs">
                      ⚡
                    </div>
                    <div>
                      <h4 className="font-bold text-sm text-gray-900">{item.name}</h4>
                      <span className="text-[11px] text-gray-500">Standard Contractor Rate</span>
                    </div>
                  </div>

                  <div className="flex items-center gap-3">
                    <span className="font-black text-sm text-gray-900 bg-white px-3 py-1.5 rounded-xl border border-gray-200">
                      ₹{item.ratePerHour}/hr
                    </span>

                    <button
                      onClick={() => handleRemoveService(item.id)}
                      className="p-1.5 text-gray-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition"
                      title="Remove"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* PROFESSIONAL INFO */}
          <div className="bg-white rounded-3xl p-5 sm:p-6 border border-gray-100 shadow-2xs space-y-4">
            <h3 className="text-sm font-black text-gray-900 uppercase tracking-wider pb-2 border-b border-gray-100">
              Professional Info
            </h3>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
              <div>
                <label className="block font-bold text-gray-700 mb-1">Experience</label>
                <div className="px-3 py-2.5 bg-slate-50 border border-gray-200 rounded-xl font-bold text-gray-900">
                  {profile.experienceYears} Years in Construction &amp; Stone Fitting
                </div>
              </div>

              <div>
                <label className="block font-bold text-gray-700 mb-1">Work Type</label>
                <div className="px-3 py-2.5 bg-slate-50 border border-gray-200 rounded-xl font-bold text-gray-900">
                  {profile.workType} (Daily / Hourly Basis)
                </div>
              </div>

              <div className="sm:col-span-2">
                <label className="block font-bold text-gray-700 mb-1">Professional Skills</label>
                <div className="px-3 py-2.5 bg-slate-50 border border-gray-200 rounded-xl font-medium text-gray-800 leading-relaxed">
                  {profile.skills}
                </div>
              </div>
            </div>

            <div className="pt-2 flex justify-end">
              <button
                onClick={triggerSave}
                className="inline-flex items-center gap-2 px-5 py-2.5 bg-gradient-to-r from-brand-500 to-pink-600 hover:from-brand-600 hover:to-pink-700 text-white rounded-xl text-xs font-bold shadow-md shadow-brand-500/20 transition cursor-pointer"
              >
                <Save className="w-4 h-4" />
                <span>Save All Details</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* TAB 2: PROFILE */}
      {activeTab === 'profile' && (
        <div className="bg-white rounded-3xl p-5 sm:p-6 border border-gray-100 shadow-2xs space-y-4">
          <h3 className="text-sm font-black text-gray-900 uppercase tracking-wider pb-2 border-b border-gray-100">
            Personal &amp; Contact Details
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
              <label className="block font-bold text-gray-700 mb-1">Phone Number</label>
              <input
                type="text"
                value={profile.phone}
                onChange={(e) => setProfile({ ...profile, phone: e.target.value })}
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
              <label className="block font-bold text-gray-700 mb-1">Operating City</label>
              <input
                type="text"
                value={profile.city}
                onChange={(e) => setProfile({ ...profile, city: e.target.value })}
                className="w-full px-3 py-2 bg-slate-50 border border-gray-200 rounded-xl font-medium text-gray-900"
              />
            </div>
          </div>

          <div className="pt-2 flex justify-end">
            <button
              onClick={triggerSave}
              className="inline-flex items-center gap-2 px-5 py-2.5 bg-brand-500 hover:bg-brand-600 text-white rounded-xl text-xs font-bold shadow-md transition"
            >
              <Save className="w-4 h-4" />
              <span>Update Profile</span>
            </button>
          </div>
        </div>
      )}

      {/* TAB 3: DOCUMENTS */}
      {activeTab === 'documents' && (
        <div className="bg-white rounded-3xl p-5 sm:p-6 border border-gray-100 shadow-2xs space-y-4">
          <h3 className="text-sm font-black text-gray-900 uppercase tracking-wider pb-2 border-b border-gray-100">
            KYC &amp; Verification Documents
          </h3>

          <div className="space-y-3 text-xs">
            <div className="flex items-center justify-between p-3.5 bg-slate-50 rounded-2xl border border-gray-200/60">
              <div className="flex items-center gap-3">
                <FileText className="w-5 h-5 text-brand-600" />
                <div>
                  <h4 className="font-bold text-gray-900">Aadhaar Card (Front &amp; Back)</h4>
                  <span className="text-[11px] text-emerald-600 font-bold">✓ Verified by Admin</span>
                </div>
              </div>
              <span className="text-gray-400 font-mono text-[11px]">•••• 9812</span>
            </div>

            <div className="flex items-center justify-between p-3.5 bg-slate-50 rounded-2xl border border-gray-200/60">
              <div className="flex items-center gap-3">
                <ShieldCheck className="w-5 h-5 text-emerald-600" />
                <div>
                  <h4 className="font-bold text-gray-900">Trade Skill Certification</h4>
                  <span className="text-[11px] text-emerald-600 font-bold">✓ Master Mason Grade A</span>
                </div>
              </div>
              <span className="text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-md font-bold text-[10px]">
                Active
              </span>
            </div>
          </div>
        </div>
      )}

      {/* ADD ANOTHER SERVICE MODAL */}
      {showAddModal && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-3xl max-w-sm w-full p-6 shadow-2xl space-y-4 border border-gray-100">
            <div className="flex items-center justify-between pb-2 border-b border-gray-100">
              <h3 className="font-black text-gray-900 text-sm">Add Another Service</h3>
              <button
                onClick={() => setShowAddModal(false)}
                className="text-gray-400 hover:text-gray-600 text-sm font-bold"
              >
                ✕
              </button>
            </div>

            <div className="space-y-3 text-xs">
              <div>
                <label className="block font-bold text-gray-700 mb-1">Service / Skill Name</label>
                <input
                  type="text"
                  placeholder="e.g. Italian Marble Polishing"
                  value={newServiceName}
                  onChange={(e) => setNewServiceName(e.target.value)}
                  className="w-full px-3 py-2 bg-slate-50 border border-gray-200 rounded-xl font-medium text-gray-900 outline-none"
                />
              </div>

              <div>
                <label className="block font-bold text-gray-700 mb-1">Hourly Rate (₹/hr)</label>
                <input
                  type="number"
                  placeholder="e.g. 450"
                  value={newServiceRate}
                  onChange={(e) => setNewServiceRate(Number(e.target.value))}
                  className="w-full px-3 py-2 bg-slate-50 border border-gray-200 rounded-xl font-bold text-gray-900 outline-none"
                />
              </div>
            </div>

            <div className="flex items-center gap-2 pt-2">
              <button
                onClick={() => setShowAddModal(false)}
                className="w-1/2 py-2.5 bg-gray-100 hover:bg-gray-200 text-gray-700 font-bold rounded-xl text-xs transition"
              >
                Cancel
              </button>
              <button
                onClick={handleAddService}
                className="w-1/2 py-2.5 bg-brand-500 hover:bg-brand-600 text-white font-bold rounded-xl text-xs transition shadow-md"
              >
                Add Service
              </button>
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
        <div className="py-20 flex flex-col items-center justify-center text-gray-400 gap-2">
          <Loader2 className="w-6 h-6 animate-spin text-brand-500" />
          <span className="text-xs">Loading artisan profile...</span>
        </div>
      }
    >
      <WorkerProfileContent />
    </Suspense>
  );
}
