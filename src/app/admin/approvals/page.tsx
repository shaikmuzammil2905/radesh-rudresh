'use client';

import React, { useState, useEffect, useCallback } from 'react';
import {
  CheckCircle2,
  XCircle,
  Store,
  Users,
  PackageCheck,
  Search,
  RefreshCw,
  Eye,
  Check,
  X,
  MessageSquareWarning,
  Clock,
  ShieldAlert,
  ChevronLeft,
  ChevronRight,
  Wifi,
} from 'lucide-react';
import { AdminHeader } from '@/components/admin/AdminHeader';
import { Product } from '@/types';
import { updateUserApprovalStatus } from '@/lib/authStore';

interface ApprovalApp {
  id: string;
  applicantType: 'vendor' | 'worker';
  fullName: string;
  email: string;
  phone: string;
  applicationData: Record<string, any>;
  documentUrls: string[];
  status: 'pending' | 'approved' | 'rejected' | 'suspended' | 'changes_requested';
  rejectionReason?: string;
  requestedChanges?: string;
  approvedBy?: string;
  approvedAt?: string;
  createdAt: string;
  updatedAt: string;
}

interface ApprovalCounts {
  totalVendors: number;
  pendingVendors: number;
  approvedVendors: number;
  rejectedVendors: number;
  totalWorkers: number;
  pendingWorkers: number;
  approvedWorkers: number;
  rejectedWorkers: number;
  totalProducts: number;
  pendingProducts: number;
  approvedProducts: number;
  rejectedProducts: number;
}

const INITIAL_COUNTS: ApprovalCounts = {
  totalVendors: 0,
  pendingVendors: 0,
  approvedVendors: 0,
  rejectedVendors: 0,
  totalWorkers: 0,
  pendingWorkers: 0,
  approvedWorkers: 0,
  rejectedWorkers: 0,
  totalProducts: 0,
  pendingProducts: 0,
  approvedProducts: 0,
  rejectedProducts: 0,
};

export default function ApprovalsAdminPage() {
  const [activeTab, setActiveTab] = useState<'vendors' | 'workers' | 'products'>('vendors');
  const [statusFilter, setStatusFilter] = useState<'pending' | 'approved' | 'rejected' | 'changes_requested' | 'all'>('pending');
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);

  const [counts, setCounts] = useState<ApprovalCounts>(INITIAL_COUNTS);
  const [vendors, setVendors] = useState<ApprovalApp[]>([]);
  const [workers, setWorkers] = useState<ApprovalApp[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [totalFiltered, setTotalFiltered] = useState({ vendors: 0, workers: 0, products: 0 });
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [liveConnected, setLiveConnected] = useState(false);

  const [detailItem, setDetailItem] = useState<{ kind: 'app' | 'product'; data: any } | null>(null);
  const [actionBusyId, setActionBusyId] = useState<string | null>(null);

  const loadData = useCallback(async () => {
    try {
      setLoading(true);
      setErrorMsg(null);
      const params = new URLSearchParams({
        status: statusFilter,
        search: search.trim(),
        page: String(page),
        limit: '25',
      });
      const res = await fetch(`/api/admin/approvals?${params.toString()}`, {
        cache: 'no-store',
        headers: { 'Cache-Control': 'no-store' },
      });

      if (res.status === 401 || res.status === 403) {
        setErrorMsg('Admin session required. Please sign in at /admin/login.');
        return;
      }

      const data = await res.json();
      if (!res.ok || !data.success) {
        setErrorMsg(data.message || 'Failed to load approvals from database.');
        return;
      }

      setCounts(data.counts || INITIAL_COUNTS);
      setVendors(Array.isArray(data.vendors) ? data.vendors : []);
      setWorkers(Array.isArray(data.workers) ? data.workers : []);
      setProducts(Array.isArray(data.products) ? data.products : []);
      setTotalFiltered(data.totalFiltered || { vendors: 0, workers: 0, products: 0 });
    } catch (e: any) {
      setErrorMsg(e?.message || 'Network error loading approvals.');
    } finally {
      setLoading(false);
    }
  }, [statusFilter, search, page]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  // Real-time SSE subscription + reconnect/focus refetch
  useEffect(() => {
    let es: EventSource | null = null;
    try {
      es = new EventSource('/api/events?role=admin');
      es.onopen = () => setLiveConnected(true);
      es.onerror = () => setLiveConnected(false);

      const handleEvent = () => {
        loadData();
      };

      const events = [
        'vendor.registered',
        'worker.registered',
        'product.submitted',
        'vendor.approved',
        'vendor.rejected',
        'vendor.changes_requested',
        'worker.approved',
        'worker.rejected',
        'worker.changes_requested',
        'product.approved',
        'product.rejected',
        'product.changes_requested',
        'application:created',
        'application:updated',
      ];
      events.forEach((ev) => es?.addEventListener(ev, handleEvent));
    } catch {
      setLiveConnected(false);
    }

    const onFocus = () => loadData();
    const onOnline = () => loadData();
    window.addEventListener('focus', onFocus);
    window.addEventListener('online', onOnline);

    return () => {
      es?.close();
      window.removeEventListener('focus', onFocus);
      window.removeEventListener('online', onOnline);
    };
  }, [loadData]);

  const handleApplicationAction = async (
    id: string,
    action: 'approve' | 'reject' | 'request-changes'
  ) => {
    let reason: string | undefined;
    if (action === 'reject') {
      const input = window.prompt('Enter rejection reason:');
      if (input === null) return;
      reason = input.trim() || 'Did not meet verification requirements.';
    } else if (action === 'request-changes') {
      const input = window.prompt('Describe the changes requested:');
      if (input === null) return;
      reason = input.trim() || 'Please update your KYC details and resubmit.';
    }

    setActionBusyId(id);
    try {
      const res = await fetch(`/api/admin/approvals/${id}/${action}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(reason ? { reason } : {}),
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        alert(data.message || `Failed to ${action} application.`);
        return;
      }
      if (action === 'approve') updateUserApprovalStatus(id, 'approved');
      if (action === 'reject') updateUserApprovalStatus(id, 'rejected');
      setDetailItem(null);
      await loadData();
    } catch {
      alert(`Network error while attempting to ${action}.`);
    } finally {
      setActionBusyId(null);
    }
  };

  const handleProductAction = async (
    p: Product,
    action: 'publish' | 'reject' | 'request_changes'
  ) => {
    let adminFeedback: string | undefined;
    if (action === 'reject' || action === 'request_changes') {
      const input = window.prompt(
        action === 'reject' ? 'Enter product rejection reason:' : 'Describe requested product changes:'
      );
      if (input === null) return;
      adminFeedback = input.trim() || 'Updated by Admin review.';
    }

    setActionBusyId(p.id);
    try {
      const res = await fetch('/api/cms/products', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          id: p.id,
          action,
          adminFinalPrice: p.adminFinalPrice || p.pricePerSqFt,
          adminFeedback,
          productFallback: p,
        }),
      });
      if (!res.ok) {
        const d = await res.json().catch(() => null);
        alert(d?.message || 'Failed to update product.');
        return;
      }
      setDetailItem(null);
      await loadData();
    } catch {
      alert('Network error updating product.');
    } finally {
      setActionBusyId(null);
    }
  };

  const totalPending = counts.pendingVendors + counts.pendingWorkers + counts.pendingProducts;

  const statusBadge = (status: string) => {
    const s = status.toLowerCase();
    if (s === 'approved' || s === 'published')
      return 'bg-emerald-50 text-emerald-700 border-emerald-200';
    if (s === 'rejected')
      return 'bg-rose-50 text-rose-700 border-rose-200';
    if (s === 'changes_requested' || s === 'changes requested')
      return 'bg-blue-50 text-blue-700 border-blue-200';
    return 'bg-amber-50 text-amber-700 border-amber-200';
  };

  const currentTotalFiltered =
    activeTab === 'vendors'
      ? totalFiltered.vendors
      : activeTab === 'workers'
      ? totalFiltered.workers
      : totalFiltered.products;

  return (
    <div className="min-h-screen bg-[#F8FAFC]">
      <AdminHeader
        title="Centralized Approvals Hub"
        breadcrumbs={[{ label: 'Approvals' }]}
      />

      <div className="p-3 sm:p-6 lg:p-8 space-y-5 max-w-[1700px] mx-auto">
        {/* Live KPI Summary Row */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
          <div className="bg-white p-4 rounded-2xl border border-gray-100 shadow-2xs">
            <div className="text-[11px] font-bold text-gray-500">Vendor Applications</div>
            <div className="text-xl font-black text-gray-900 mt-1">{counts.totalVendors}</div>
            <div className="text-[11px] text-gray-500 mt-1 flex flex-wrap gap-2">
              <span className="text-amber-600 font-bold">{counts.pendingVendors} Pending</span>
              <span className="text-emerald-600 font-bold">{counts.approvedVendors} Approved</span>
              <span className="text-rose-600 font-bold">{counts.rejectedVendors} Rejected</span>
            </div>
          </div>

          <div className="bg-white p-4 rounded-2xl border border-gray-100 shadow-2xs">
            <div className="text-[11px] font-bold text-gray-500">Worker Applications</div>
            <div className="text-xl font-black text-gray-900 mt-1">{counts.totalWorkers}</div>
            <div className="text-[11px] text-gray-500 mt-1 flex flex-wrap gap-2">
              <span className="text-amber-600 font-bold">{counts.pendingWorkers} Pending</span>
              <span className="text-emerald-600 font-bold">{counts.approvedWorkers} Approved</span>
              <span className="text-rose-600 font-bold">{counts.rejectedWorkers} Rejected</span>
            </div>
          </div>

          <div className="bg-white p-4 rounded-2xl border border-gray-100 shadow-2xs">
            <div className="text-[11px] font-bold text-gray-500">Vendor Products</div>
            <div className="text-xl font-black text-gray-900 mt-1">{counts.totalProducts}</div>
            <div className="text-[11px] text-gray-500 mt-1 flex flex-wrap gap-2">
              <span className="text-amber-600 font-bold">{counts.pendingProducts} Pending</span>
              <span className="text-emerald-600 font-bold">{counts.approvedProducts} Live</span>
            </div>
          </div>

          <div className="bg-white p-4 rounded-2xl border border-gray-100 shadow-2xs flex flex-col justify-between">
            <div className="text-[11px] font-bold text-gray-500">Real-Time Sync</div>
            <div className="flex items-center gap-2 mt-1">
              <span
                className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-bold border ${
                  liveConnected
                    ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                    : 'bg-slate-100 text-slate-600 border-slate-200'
                }`}
              >
                <Wifi className="w-3.5 h-3.5" />
                <span>{liveConnected ? 'Live SSE Connected' : 'Sync Polling Active'}</span>
              </span>
            </div>
            <div className="text-[11px] text-gray-400 mt-1">
              {totalPending} total awaiting decision
            </div>
          </div>
        </div>

        {/* Hub Header & Tabs */}
        <div className="bg-white p-4 sm:p-5 rounded-2xl border border-gray-100 shadow-2xs space-y-4">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div>
              <h2 className="text-base font-black text-gray-900 flex items-center gap-2 flex-wrap">
                <CheckCircle2 className="w-5 h-5 text-brand-500" />
                <span>Pending Platform Submissions</span>
                <span className="bg-brand-50 text-brand-600 font-bold px-2.5 py-0.5 rounded-full text-xs">
                  {totalPending} Awaiting Decision
                </span>
              </h2>
              <p className="text-xs text-gray-500 mt-1">
                Review marble vendors, artisan applications, and vendor product listings in real time.
              </p>
            </div>

            <div className="flex items-center gap-1.5 bg-gray-100 p-1 rounded-xl text-xs font-bold text-gray-600 self-start md:self-auto">
              <button
                onClick={() => {
                  setActiveTab('vendors');
                  setPage(1);
                }}
                className={`px-3 py-1.5 rounded-lg transition flex items-center gap-1.5 ${
                  activeTab === 'vendors' ? 'bg-white text-gray-900 shadow-xs' : 'hover:text-gray-900'
                }`}
              >
                <Store className="w-3.5 h-3.5" />
                <span>Vendors ({counts.pendingVendors})</span>
              </button>
              <button
                onClick={() => {
                  setActiveTab('workers');
                  setPage(1);
                }}
                className={`px-3 py-1.5 rounded-lg transition flex items-center gap-1.5 ${
                  activeTab === 'workers' ? 'bg-white text-gray-900 shadow-xs' : 'hover:text-gray-900'
                }`}
              >
                <Users className="w-3.5 h-3.5" />
                <span>Workers ({counts.pendingWorkers})</span>
              </button>
              <button
                onClick={() => {
                  setActiveTab('products');
                  setPage(1);
                }}
                className={`px-3 py-1.5 rounded-lg transition flex items-center gap-1.5 ${
                  activeTab === 'products' ? 'bg-white text-gray-900 shadow-xs' : 'hover:text-gray-900'
                }`}
              >
                <PackageCheck className="w-3.5 h-3.5" />
                <span>Products ({counts.pendingProducts})</span>
              </button>
            </div>
          </div>

          {/* Search & Status Filter Bar */}
          <div className="flex flex-col sm:flex-row gap-3 items-stretch sm:items-center justify-between pt-2 border-t border-gray-100">
            <div className="relative flex-1 max-w-md">
              <Search className="w-4 h-4 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={search}
                onChange={(e) => {
                  setSearch(e.target.value);
                  setPage(1);
                }}
                placeholder="Search by name, business, email, phone, or category..."
                className="w-full pl-9 pr-3 py-2 bg-gray-50 border border-gray-200 rounded-xl text-xs font-medium outline-none focus:border-brand-500 focus:bg-white"
              />
            </div>
            <div className="flex items-center gap-1.5 flex-wrap">
              {(['pending', 'approved', 'rejected', 'changes_requested', 'all'] as const).map((st) => (
                <button
                  key={st}
                  onClick={() => {
                    setStatusFilter(st);
                    setPage(1);
                  }}
                  className={`px-3 py-1.5 rounded-lg text-[11px] font-bold capitalize border transition ${
                    statusFilter === st
                      ? 'bg-brand-500 text-white border-brand-500'
                      : 'bg-white text-gray-600 border-gray-200 hover:bg-gray-50'
                  }`}
                >
                  {st.replace('_', ' ')}
                </button>
              ))}
              <button
                onClick={loadData}
                className="px-3 py-1.5 rounded-lg text-[11px] font-bold bg-slate-100 hover:bg-slate-200 text-slate-700 flex items-center gap-1"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
                <span>Refresh</span>
              </button>
            </div>
          </div>
        </div>

        {errorMsg && (
          <div className="p-4 rounded-2xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-semibold flex items-center gap-2">
            <ShieldAlert className="w-4 h-4 shrink-0" />
            <span>{errorMsg}</span>
          </div>
        )}

        {/* Tab 1: Vendor Approvals */}
        {activeTab === 'vendors' && (
          <div className="bg-white rounded-2xl border border-gray-100 shadow-2xs overflow-hidden">
            <div className="p-4 border-b border-gray-100 flex items-center justify-between">
              <span className="text-xs font-bold text-gray-700">
                Vendor KYC Verification Requests ({vendors.length})
              </span>
            </div>
            {loading && vendors.length === 0 ? (
              <div className="py-16 text-center text-xs text-gray-400">Loading vendor applications...</div>
            ) : vendors.length === 0 ? (
              <div className="py-16 text-center text-xs text-gray-400">
                <CheckCircle2 className="w-10 h-10 mx-auto text-emerald-400 mb-2" />
                No vendor onboarding applications match the selected filter.
              </div>
            ) : (
              <div className="divide-y divide-gray-100">
                {vendors.map((v) => (
                  <div key={v.id} className="p-4 sm:p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4 hover:bg-gray-50/50 transition">
                    <div className="space-y-1">
                      <div className="flex items-center gap-2 flex-wrap">
                        <h4 className="font-bold text-gray-900 text-sm">
                          {v.applicationData?.businessName || v.applicationData?.shopName || v.fullName}
                        </h4>
                        <span className={`px-2 py-0.5 text-[10px] font-bold rounded-full border capitalize ${statusBadge(v.status)}`}>
                          {v.status.replace('_', ' ')}
                        </span>
                        <span className="text-[10px] font-mono text-gray-400">{v.id}</span>
                      </div>
                      <div className="text-xs text-gray-500 flex flex-wrap gap-x-4 gap-y-1">
                        <span>Owner: <strong className="text-gray-800">{v.fullName}</strong></span>
                        <span>Phone: <strong className="text-gray-800">{v.phone}</strong></span>
                        <span>Email: <strong className="text-gray-800">{v.email}</strong></span>
                        <span>Location: <strong className="text-gray-800">{v.applicationData?.location || v.applicationData?.city || 'Hyderabad'}</strong></span>
                        <span>GST: <strong className="text-gray-800 font-mono">{v.applicationData?.gstNumber || 'Pending'}</strong></span>
                        <span>Submitted: <strong className="text-gray-700">{new Date(v.createdAt).toLocaleString()}</strong></span>
                      </div>
                    </div>
                    <div className="flex items-center gap-2 flex-wrap">
                      <button
                        onClick={() => setDetailItem({ kind: 'app', data: v })}
                        className="px-3 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl text-xs font-bold flex items-center gap-1"
                      >
                        <Eye className="w-3.5 h-3.5" />
                        <span>View</span>
                      </button>
                      {v.status !== 'approved' && (
                        <button
                          disabled={actionBusyId === v.id}
                          onClick={() => handleApplicationAction(v.id, 'approve')}
                          className="px-3.5 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold transition shadow-xs flex items-center gap-1 disabled:opacity-50"
                        >
                          <Check className="w-3.5 h-3.5" />
                          <span>Approve</span>
                        </button>
                      )}
                      {v.status !== 'changes_requested' && v.status !== 'approved' && (
                        <button
                          disabled={actionBusyId === v.id}
                          onClick={() => handleApplicationAction(v.id, 'request-changes')}
                          className="px-3 py-2 bg-blue-50 hover:bg-blue-100 text-blue-700 rounded-xl text-xs font-bold flex items-center gap-1 disabled:opacity-50"
                        >
                          <MessageSquareWarning className="w-3.5 h-3.5" />
                          <span>Changes</span>
                        </button>
                      )}
                      {v.status !== 'rejected' && (
                        <button
                          disabled={actionBusyId === v.id}
                          onClick={() => handleApplicationAction(v.id, 'reject')}
                          className="px-3 py-2 bg-rose-50 hover:bg-rose-100 text-rose-700 rounded-xl text-xs font-bold flex items-center gap-1 disabled:opacity-50"
                        >
                          <X className="w-3.5 h-3.5" />
                          <span>Reject</span>
                        </button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* Tab 2: Worker Approvals */}
        {activeTab === 'workers' && (
          <div className="bg-white rounded-2xl border border-gray-100 shadow-2xs overflow-hidden">
            <div className="p-4 border-b border-gray-100 flex items-center justify-between">
              <span className="text-xs font-bold text-gray-700">
                Artisan &amp; Worker Registrations ({workers.length})
              </span>
            </div>
            {loading && workers.length === 0 ? (
              <div className="py-16 text-center text-xs text-gray-400">Loading worker applications...</div>
            ) : workers.length === 0 ? (
              <div className="py-16 text-center text-xs text-gray-400">
                <CheckCircle2 className="w-10 h-10 mx-auto text-emerald-400 mb-2" />
                No artisan applications match the selected filter.
              </div>
            ) : (
              <div className="divide-y divide-gray-100">
                {workers.map((w) => (
                  <div key={w.id} className="p-4 sm:p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4 hover:bg-gray-50/50 transition">
                    <div className="space-y-1">
                      <div className="flex items-center gap-2 flex-wrap">
                        <h4 className="font-bold text-gray-900 text-sm">{w.fullName}</h4>
                        <span className="px-2 py-0.5 text-[10px] font-bold rounded-full bg-purple-50 text-purple-700 border border-purple-200">
                          {w.applicationData?.category || w.applicationData?.skill || 'Artisan'}
                        </span>
                        <span className={`px-2 py-0.5 text-[10px] font-bold rounded-full border capitalize ${statusBadge(w.status)}`}>
                          {w.status.replace('_', ' ')}
                        </span>
                      </div>
                      <div className="text-xs text-gray-500 flex flex-wrap gap-x-4 gap-y-1">
                        <span>Phone: <strong className="text-gray-800">{w.phone}</strong></span>
                        <span>Email: <strong className="text-gray-800">{w.email}</strong></span>
                        <span>Location: <strong className="text-gray-800">{w.applicationData?.city || 'Hyderabad'}</strong></span>
                        <span>Skill: <strong className="text-gray-800">{w.applicationData?.skill || 'Marble & Tile'}</strong></span>
                        <span>Experience: <strong className="text-gray-800">{w.applicationData?.experienceYears || 3} Years</strong></span>
                      </div>
                    </div>
                    <div className="flex items-center gap-2 flex-wrap">
                      <button
                        onClick={() => setDetailItem({ kind: 'app', data: w })}
                        className="px-3 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl text-xs font-bold flex items-center gap-1"
                      >
                        <Eye className="w-3.5 h-3.5" />
                        <span>View</span>
                      </button>
                      {w.status !== 'approved' && (
                        <button
                          disabled={actionBusyId === w.id}
                          onClick={() => handleApplicationAction(w.id, 'approve')}
                          className="px-3.5 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold transition shadow-xs flex items-center gap-1 disabled:opacity-50"
                        >
                          <Check className="w-3.5 h-3.5" />
                          <span>Approve &amp; List</span>
                        </button>
                      )}
                      {w.status !== 'changes_requested' && w.status !== 'approved' && (
                        <button
                          disabled={actionBusyId === w.id}
                          onClick={() => handleApplicationAction(w.id, 'request-changes')}
                          className="px-3 py-2 bg-blue-50 hover:bg-blue-100 text-blue-700 rounded-xl text-xs font-bold flex items-center gap-1 disabled:opacity-50"
                        >
                          <MessageSquareWarning className="w-3.5 h-3.5" />
                          <span>Changes</span>
                        </button>
                      )}
                      {w.status !== 'rejected' && (
                        <button
                          disabled={actionBusyId === w.id}
                          onClick={() => handleApplicationAction(w.id, 'reject')}
                          className="px-3 py-2 bg-rose-50 hover:bg-rose-100 text-rose-700 rounded-xl text-xs font-bold flex items-center gap-1 disabled:opacity-50"
                        >
                          <X className="w-3.5 h-3.5" />
                          <span>Reject</span>
                        </button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* Tab 3: Product Approvals */}
        {activeTab === 'products' && (
          <div className="bg-white rounded-2xl border border-gray-100 shadow-2xs overflow-hidden">
            <div className="p-4 border-b border-gray-100 flex items-center justify-between">
              <span className="text-xs font-bold text-gray-700">
                Vendor Product Submissions ({products.length})
              </span>
            </div>
            {loading && products.length === 0 ? (
              <div className="py-16 text-center text-xs text-gray-400">Loading product submissions...</div>
            ) : products.length === 0 ? (
              <div className="py-16 text-center text-xs text-gray-400">
                <CheckCircle2 className="w-10 h-10 mx-auto text-emerald-400 mb-2" />
                No product listings match the selected filter.
              </div>
            ) : (
              <div className="divide-y divide-gray-100">
                {products.map((p) => (
                  <div key={p.id} className="p-4 sm:p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4 hover:bg-gray-50/50 transition">
                    <div className="flex items-start gap-3">
                      <img
                        src={p.image || '/assets/prod_italian_statuario_grand.png'}
                        alt={p.name}
                        className="w-14 h-14 rounded-xl object-cover border border-gray-100 shrink-0"
                      />
                      <div className="space-y-1">
                        <div className="flex items-center gap-2 flex-wrap">
                          <h4 className="font-bold text-gray-900 text-sm">{p.name}</h4>
                          <span className={`px-2 py-0.5 text-[10px] font-bold rounded-full border ${statusBadge(p.approvalStatus || 'Pending')}`}>
                            {p.approvalStatus || 'Pending'}
                          </span>
                        </div>
                        <div className="text-xs text-gray-500 flex flex-wrap gap-x-4 gap-y-1">
                          <span>Vendor: <strong className="text-gray-800">{p.vendorName || 'Vendor'}</strong></span>
                          <span>Category: <strong className="text-gray-800">{p.category}</strong></span>
                          <span>Price: <strong className="text-gray-900">₹{p.vendorPrice || p.pricePerSqFt}/Sq.ft</strong></span>
                          <span>Stock: <strong className="text-gray-800">{p.availableStockSqFt ?? 0} Sq.ft</strong></span>
                        </div>
                      </div>
                    </div>
                    <div className="flex items-center gap-2 flex-wrap">
                      <button
                        onClick={() => setDetailItem({ kind: 'product', data: p })}
                        className="px-3 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl text-xs font-bold flex items-center gap-1"
                      >
                        <Eye className="w-3.5 h-3.5" />
                        <span>View</span>
                      </button>
                      <button
                        disabled={actionBusyId === p.id}
                        onClick={() => handleProductAction(p, 'publish')}
                        className="px-3.5 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold transition shadow-xs flex items-center gap-1 disabled:opacity-50"
                      >
                        <Check className="w-3.5 h-3.5" />
                        <span>Approve &amp; Publish</span>
                      </button>
                      <button
                        disabled={actionBusyId === p.id}
                        onClick={() => handleProductAction(p, 'request_changes')}
                        className="px-3 py-2 bg-blue-50 hover:bg-blue-100 text-blue-700 rounded-xl text-xs font-bold flex items-center gap-1 disabled:opacity-50"
                      >
                        <MessageSquareWarning className="w-3.5 h-3.5" />
                        <span>Changes</span>
                      </button>
                      <button
                        disabled={actionBusyId === p.id}
                        onClick={() => handleProductAction(p, 'reject')}
                        className="px-3 py-2 bg-rose-50 hover:bg-rose-100 text-rose-700 rounded-xl text-xs font-bold flex items-center gap-1 disabled:opacity-50"
                      >
                        <X className="w-3.5 h-3.5" />
                        <span>Reject</span>
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* Pagination */}
        {currentTotalFiltered > 25 && (
          <div className="flex items-center justify-between bg-white px-4 py-3 rounded-2xl border border-gray-100 text-xs">
            <span className="text-gray-500">
              Page {page} of {Math.ceil(currentTotalFiltered / 25)} ({currentTotalFiltered} total)
            </span>
            <div className="flex items-center gap-2">
              <button
                disabled={page <= 1}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                className="px-3 py-1.5 rounded-lg border border-gray-200 disabled:opacity-40 flex items-center gap-1 font-bold"
              >
                <ChevronLeft className="w-3.5 h-3.5" />
                <span>Prev</span>
              </button>
              <button
                disabled={page * 25 >= currentTotalFiltered}
                onClick={() => setPage((p) => p + 1)}
                className="px-3 py-1.5 rounded-lg border border-gray-200 disabled:opacity-40 flex items-center gap-1 font-bold"
              >
                <span>Next</span>
                <ChevronRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        )}
      </div>

      {/* View Details Modal */}
      {detailItem && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-lg w-full p-6 shadow-2xl space-y-4 max-h-[85vh] overflow-y-auto">
            <div className="flex items-center justify-between border-b border-gray-100 pb-3">
              <h3 className="text-sm font-black text-gray-900">
                {detailItem.kind === 'app'
                  ? `${detailItem.data.applicantType.toUpperCase()} Application Details`
                  : 'Product Submission Details'}
              </h3>
              <button
                onClick={() => setDetailItem(null)}
                className="p-1.5 rounded-lg hover:bg-gray-100 text-gray-500"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {detailItem.kind === 'app' ? (
              <div className="space-y-2 text-xs text-gray-700">
                <div><strong>Application ID:</strong> {detailItem.data.id}</div>
                <div><strong>Full Name:</strong> {detailItem.data.fullName}</div>
                <div><strong>Email:</strong> {detailItem.data.email}</div>
                <div><strong>Phone:</strong> {detailItem.data.phone}</div>
                <div><strong>Status:</strong> {detailItem.data.status}</div>
                <div><strong>Submitted:</strong> {new Date(detailItem.data.createdAt).toLocaleString()}</div>
                {detailItem.data.applicationData && (
                  <div className="p-3 bg-slate-50 rounded-xl space-y-1">
                    {Object.entries(detailItem.data.applicationData).map(([k, val]) =>
                      val ? (
                        <div key={k}>
                          <strong className="capitalize">{k}:</strong> {String(val)}
                        </div>
                      ) : null
                    )}
                  </div>
                )}
                {Array.isArray(detailItem.data.documentUrls) && detailItem.data.documentUrls.length > 0 && (
                  <div>
                    <strong>Documents ({detailItem.data.documentUrls.length}):</strong>
                    <div className="mt-1 space-y-1">
                      {detailItem.data.documentUrls.map((url: string, i: number) => (
                        <a
                          key={i}
                          href={url}
                          target="_blank"
                          rel="noreferrer"
                          className="block text-brand-600 underline truncate"
                        >
                          Document #{i + 1}
                        </a>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            ) : (
              <div className="space-y-2 text-xs text-gray-700">
                <div><strong>Product:</strong> {detailItem.data.name}</div>
                <div><strong>Vendor:</strong> {detailItem.data.vendorName}</div>
                <div><strong>Category:</strong> {detailItem.data.category}</div>
                <div><strong>Price:</strong> ₹{detailItem.data.vendorPrice || detailItem.data.pricePerSqFt}/Sq.ft</div>
                <div><strong>Stock:</strong> {detailItem.data.availableStockSqFt ?? 0} Sq.ft</div>
                <div><strong>Description:</strong> {detailItem.data.description}</div>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
