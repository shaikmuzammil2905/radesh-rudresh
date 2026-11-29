'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import {
  Users,
  Plus,
  Search,
  MoreVertical,
  CheckCircle2,
  X,
  Phone,
  HardHat,
  ShieldCheck,
  User,
} from 'lucide-react';

interface VendorStaff {
  id: string;
  code: string;
  name: string;
  role: string;
  status: 'Active' | 'Inactive';
  phone: string;
}

export default function VendorWorkersPage() {
  const [activeTab, setActiveTab] = useState<'Workers' | 'Profile & Settings'>('Workers');
  const [modalOpen, setModalOpen] = useState(false);
  const [successToast, setSuccessToast] = useState<string | null>(null);

  const [workers, setWorkers] = useState<VendorStaff[]>([
    {
      id: 'vw-1',
      code: 'WRK001',
      name: 'Ramesh Kumar',
      role: 'Site Supervisor',
      status: 'Active',
      phone: '+91 98491 11222',
    },
    {
      id: 'vw-2',
      code: 'WRK002',
      name: 'Vikram Singh',
      role: 'Material Handler',
      status: 'Active',
      phone: '+91 99882 33445',
    },
    {
      id: 'vw-3',
      code: 'WRK003',
      name: 'Sandeep Yadav',
      role: 'Driver',
      status: 'Active',
      phone: '+91 94401 54321',
    },
    {
      id: 'vw-4',
      code: 'WRK004',
      name: 'Ajay Pawar',
      role: 'Store Assistant',
      status: 'Inactive',
      phone: '+91 98281 77889',
    },
  ]);

  const [newName, setNewName] = useState('');
  const [newRole, setNewRole] = useState('Site Fitter');
  const [newPhone, setNewPhone] = useState('+91 98490 12345');

  const toggleStatus = (id: string) => {
    setWorkers((prev) =>
      prev.map((w) =>
        w.id === id ? { ...w, status: w.status === 'Active' ? 'Inactive' : 'Active' } : w
      )
    );
  };

  const handleAddWorker = (e: React.FormEvent) => {
    e.preventDefault();
    const newW: VendorStaff = {
      id: `vw-${Date.now()}`,
      code: `WRK00${workers.length + 1}`,
      name: newName,
      role: newRole,
      status: 'Active',
      phone: newPhone,
    };
    setWorkers([...workers, newW]);
    setModalOpen(false);
    setNewName('');
    setSuccessToast(`✓ Worker ${newName} added to your shop staff.`);
    setTimeout(() => setSuccessToast(null), 3000);
  };

  return (
    <div className="w-full max-w-full overflow-x-hidden p-3 sm:p-6 lg:p-8 space-y-4 max-w-5xl mx-auto font-sans">
      {/* Top Header */}
      <div className="flex items-center justify-between pb-1">
        <div>
          <h1 className="text-lg font-black text-gray-900 tracking-tight">My Workers & Staff</h1>
          <p className="text-xs text-gray-500">Manage site handlers, drivers, and supervisors</p>
        </div>
      </div>

      {successToast && (
        <div className="p-3 bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-bold rounded-xl flex items-center gap-2 animate-in fade-in">
          <CheckCircle2 className="w-4 h-4 text-emerald-600" />
          <span>{successToast}</span>
        </div>
      )}

      {/* Switcher Tabs matching image copy 25.png Screen 8 */}
      <div className="bg-gray-100 p-1 rounded-xl flex items-center text-xs font-bold text-gray-600 max-w-sm">
        <button
          onClick={() => setActiveTab('Workers')}
          className={`flex-1 py-1.5 rounded-lg transition cursor-pointer ${
            activeTab === 'Workers' ? 'bg-white text-gray-900 shadow-2xs font-black' : 'hover:text-gray-900'
          }`}
        >
          Workers ({workers.length})
        </button>
        <Link
          href="/vendor/profile"
          className="flex-1 py-1.5 rounded-lg text-center hover:text-gray-900 transition"
        >
          Profile & Settings
        </Link>
      </div>

      {/* Add Worker Button matching image copy 25.png Screen 8 */}
      <div>
        <button
          onClick={() => setModalOpen(true)}
          className="w-full py-3 bg-gradient-to-r from-brand-600 via-pink-600 to-brand-500 hover:from-brand-700 hover:to-pink-600 text-white font-bold text-xs rounded-xl shadow-md shadow-brand-500/20 flex items-center justify-center gap-2 transition active:scale-98 cursor-pointer"
        >
          <Plus className="w-4 h-4" />
          <span>+ Add Worker</span>
        </button>
      </div>

      {/* Workers Roster List matching image copy 25.png Screen 8 */}
      <div className="space-y-3">
        {workers.map((w) => (
          <div
            key={w.id}
            className="p-3.5 sm:p-4 bg-white rounded-2xl border border-gray-100 shadow-2xs hover:shadow-md transition flex items-center justify-between gap-3"
          >
            {/* Avatar & details */}
            <div className="flex items-center gap-3">
              <div className="w-11 h-11 rounded-full bg-slate-100 border border-gray-200 flex items-center justify-center text-gray-700 font-black text-sm shrink-0">
                {w.name.charAt(0)}
              </div>

              <div>
                <h3 className="font-bold text-xs sm:text-sm text-gray-900">{w.name}</h3>
                <div className="text-[11px] text-gray-500 mt-0.5">{w.role}</div>
                <div className="text-[10px] text-gray-400 font-mono mt-0.5">ID: {w.code}</div>
              </div>
            </div>

            {/* Right status badge & actions */}
            <div className="flex items-center gap-2">
              <button
                onClick={() => toggleStatus(w.id)}
                className={`px-3 py-1 rounded-full text-[10.5px] font-bold transition cursor-pointer ${
                  w.status === 'Active'
                    ? 'bg-emerald-50 text-emerald-700 hover:bg-emerald-100'
                    : 'bg-rose-50 text-rose-700 hover:bg-rose-100'
                }`}
              >
                {w.status}
              </button>

              <button
                onClick={() => alert(`Calling ${w.name}: ${w.phone}`)}
                className="p-1.5 text-gray-400 hover:text-gray-700 rounded-lg hover:bg-gray-100"
                title="Call Worker"
              >
                <Phone className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        ))}
      </div>

      {/* Add Worker Modal */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
          <form
            onSubmit={handleAddWorker}
            className="bg-white rounded-2xl max-w-sm w-full p-6 shadow-2xl border border-gray-100 space-y-4 animate-in fade-in duration-200"
          >
            <div className="flex items-center justify-between pb-3 border-b border-gray-100">
              <h3 className="text-sm font-black text-gray-900 flex items-center gap-2">
                <Users className="w-4 h-4 text-brand-500" />
                <span>Add Worker / Staff</span>
              </h3>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="text-gray-400 hover:text-gray-600 p-1"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-3 text-xs">
              <div>
                <label className="block text-gray-700 font-bold mb-1">Full Name *</label>
                <input
                  type="text"
                  required
                  value={newName}
                  onChange={(e) => setNewName(e.target.value)}
                  placeholder="e.g. Ramesh Sharma"
                  className="w-full px-3 py-2 border border-gray-200 rounded-xl font-bold text-gray-800 outline-none focus:border-brand-500"
                />
              </div>

              <div>
                <label className="block text-gray-700 font-bold mb-1">Role / Job Title</label>
                <input
                  type="text"
                  required
                  value={newRole}
                  onChange={(e) => setNewRole(e.target.value)}
                  placeholder="e.g. Site Supervisor / Crane Operator"
                  className="w-full px-3 py-2 border border-gray-200 rounded-xl font-bold text-gray-800 outline-none focus:border-brand-500"
                />
              </div>

              <div>
                <label className="block text-gray-700 font-bold mb-1">Contact Phone</label>
                <input
                  type="text"
                  required
                  value={newPhone}
                  onChange={(e) => setNewPhone(e.target.value)}
                  className="w-full px-3 py-2 border border-gray-200 rounded-xl font-bold text-gray-800 outline-none focus:border-brand-500"
                />
              </div>
            </div>

            <div className="pt-3 border-t border-gray-100 flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="px-4 py-2 bg-gray-100 font-bold rounded-xl text-xs text-gray-700"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-5 py-2 bg-brand-500 hover:bg-brand-600 text-white font-bold rounded-xl text-xs shadow-md shadow-brand-500/20"
              >
                Save Worker
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
