'use client';

import React, { useState, useEffect, useMemo } from 'react';
import {
  Building,
  RefreshCw,
  Eye,
  X,
  Image as ImageIcon,
  CheckCircle2,
  User,
  CreditCard,
  Search,
  Upload,
  Trash2,
  AlertCircle,
  Send,
} from 'lucide-react';
import { AdminHeader } from '@/components/admin/AdminHeader';
import { WithdrawalPaymentStatus, WithdrawalRequest } from '@/types';

const formatPrice = (val?: number | string) => {
  if (val === undefined || val === null || val === '') return '0';
  const num = typeof val === 'string' ? parseFloat(val) : val;
  if (isNaN(num)) return '0';
  return num.toString().replace(/\B(?=(\d{3})+(?!\d))/g, ',');
};

const resolveScreenshotSrc = (url?: string) => {
  if (!url) return '';
  if (url.startsWith('data:') || url.startsWith('/api/upload')) return url;
  if (url.includes('amazonaws.com/')) {
    return `/api/upload?url=${encodeURIComponent(url)}`;
  }
  return url;
};

type FilterTab = 'All' | 'Pending' | 'Processing' | 'Paid' | 'Rejected' | 'Failed';

export function AdminWithdrawalsView() {
  const [withdrawals, setWithdrawals] = useState<WithdrawalRequest[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<FilterTab>('All');
  const [search, setSearch] = useState('');

  const [selectedTx, setSelectedTx] = useState<WithdrawalRequest | null>(null);
  const [previewScreenshotUrl, setPreviewScreenshotUrl] = useState<string | null>(null);

  // Admin Make Payment Modal State
  const [paymentModalOpen, setPaymentModalOpen] = useState(false);
  const [paidAmount, setPaidAmount] = useState('');
  const [paymentDate, setPaymentDate] = useState('');
  const [transactionId, setTransactionId] = useState('');
  const [paymentMethod, setPaymentMethod] = useState('Bank Transfer');
  const [adminNotes, setAdminNotes] = useState('');
  const [screenshotUrl, setScreenshotUrl] = useState('');
  const [uploadingScreenshot, setUploadingScreenshot] = useState(false);
  const [paymentError, setPaymentError] = useState<string | null>(null);
  const [submittingPayment, setSubmittingPayment] = useState(false);

  const loadWithdrawals = async () => {
    try {
      setLoading(true);
      const res = await fetch('/api/cms/withdrawals', { cache: 'no-store' });
      if (res.ok) {
        const data = await res.json();
        setWithdrawals(Array.isArray(data) ? data : (data.withdrawals || []));
      }
    } catch (e) {
      console.error('Failed to load withdrawals:', e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadWithdrawals();
  }, []);

  const openMakePayment = (w: WithdrawalRequest) => {
    setSelectedTx(w);
    setPaidAmount(String(w.paidAmount || w.amount || ''));
    setPaymentDate(new Date().toISOString().split('T')[0]);
    setTransactionId(w.transactionId || `TXN${Date.now().toString().slice(-8)}`);
    setPaymentMethod(w.paymentMethod || 'Bank Transfer');
    setAdminNotes(w.adminNotes || '');
    setScreenshotUrl(w.screenshotUrl || '');
    setPaymentError(null);
    setPaymentModalOpen(true);
  };

  const handleAdminScreenshotUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setUploadingScreenshot(true);
    setPaymentError(null);
    try {
      const formData = new FormData();
      formData.append('file', file);
      formData.append('folder', 'admin-payout-screenshots');

      const res = await fetch('/api/upload', {
        method: 'POST',
        body: formData,
      });
      const data = await res.json();
      if (res.ok && data.success && data.url) {
        setScreenshotUrl(data.url);
      } else {
        const reader = new FileReader();
        reader.onloadend = () => {
          if (typeof reader.result === 'string') {
            setScreenshotUrl(reader.result);
          } else {
            setPaymentError(data.message || 'Failed to upload screenshot');
          }
        };
        reader.readAsDataURL(file);
      }
    } catch {
      const reader = new FileReader();
      reader.onloadend = () => {
        if (typeof reader.result === 'string') {
          setScreenshotUrl(reader.result);
        } else {
          setPaymentError('Network error uploading screenshot');
        }
      };
      reader.readAsDataURL(file);
    } finally {
      setUploadingScreenshot(false);
    }
  };

  const handleSubmitPayment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedTx) return;
    setPaymentError(null);

    const paidNum = parseFloat(paidAmount);
    if (!Number.isFinite(paidNum) || paidNum <= 0) {
      setPaymentError('Please enter a valid Paid Amount.');
      return;
    }
    if (!paymentDate) {
      setPaymentError('Please select the Payment Date.');
      return;
    }
    if (!transactionId.trim()) {
      setPaymentError('Please enter the Transaction ID / Reference Number.');
      return;
    }
    if (!screenshotUrl) {
      setPaymentError('Please upload the Payment Screenshot proof before submitting.');
      return;
    }

    setSubmittingPayment(true);
    try {
      const formattedDate = new Date(paymentDate + 'T00:00:00').toLocaleDateString('en-GB', {
        day: 'numeric',
        month: 'long',
        year: 'numeric',
      });

      const res = await fetch('/api/cms/withdrawals', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          id: selectedTx.id,
          action: 'submit_payment',
          paidAmount: paidNum,
          paymentDate: formattedDate,
          transactionId: transactionId.trim(),
          paymentMethod,
          screenshotUrl,
          adminNotes: adminNotes.trim(),
          fallbackRecord: selectedTx,
        }),
      });

      if (res.status === 401 || res.status === 403) {
        alert('Admin session required. Please sign in at /admin/login.');
        window.location.href = '/admin/login';
        return;
      }

      const data = await res.json();
      if (!res.ok || !data.success) {
        setPaymentError(data.message || 'Failed to submit payment');
        return;
      }

      setWithdrawals((prev) =>
        prev.map((w) => (w.id === selectedTx.id ? data.withdrawal : w))
      );
      setSelectedTx(data.withdrawal);
      setPaymentModalOpen(false);
    } catch (err: any) {
      setPaymentError(err?.message || 'Error submitting payment');
    } finally {
      setSubmittingPayment(false);
    }
  };

  const handleQuickStatusUpdate = async (
    w: WithdrawalRequest,
    status: WithdrawalPaymentStatus
  ) => {
    try {
      const res = await fetch('/api/cms/withdrawals', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id: w.id, status, fallbackRecord: w }),
      });
      if (res.status === 401 || res.status === 403) {
        alert('Admin session required. Please sign in at /admin/login.');
        window.location.href = '/admin/login';
        return;
      }
      const data = await res.json();
      if (res.ok && data.success) {
        setWithdrawals((prev) =>
          prev.map((item) => (item.id === w.id ? data.withdrawal : item))
        );
        if (selectedTx?.id === w.id) setSelectedTx(data.withdrawal);
      } else {
        alert(data.message || 'Failed to update status');
      }
    } catch {
      alert('Network error updating status');
    }
  };

  const filtered = useMemo(() => {
    return withdrawals.filter((w) => {
      if (activeTab === 'Pending' && w.status !== 'Pending') return false;
      if (activeTab === 'Processing' && w.status !== 'Payment Processing' && w.paymentStatus !== 'Processing') return false;
      if (activeTab === 'Paid' && w.status !== 'Paid' && w.status !== 'Completed' && w.status !== 'Approved') return false;
      if (activeTab === 'Rejected' && w.status !== 'Rejected') return false;
      if (activeTab === 'Failed' && w.status !== 'Failed') return false;

      if (search.trim()) {
        const q = search.toLowerCase();
        const hay = `${w.id} ${w.transactionId || ''} ${w.beneficiaryName} ${w.vendorId || ''} ${w.bankName} ${w.accountNumber}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [withdrawals, activeTab, search]);

  const getBadgeStyle = (status: WithdrawalPaymentStatus) => {
    switch (status) {
      case 'Paid':
      case 'Payment Verified':
      case 'Approved':
      case 'Completed':
        return 'bg-emerald-50 text-emerald-700 border-emerald-200';
      case 'Payment Submitted':
      case 'Payment Processing':
        return 'bg-blue-50 text-blue-700 border-blue-200';
      case 'Failed':
      case 'Rejected':
        return 'bg-rose-50 text-rose-700 border-rose-200';
      default:
        return 'bg-amber-50 text-amber-700 border-amber-200';
    }
  };

  const pendingTotal = withdrawals
    .filter((w) => w.status === 'Pending' || w.status === 'Payment Processing')
    .reduce((acc, w) => acc + (w.amount || 0), 0);

  const settledTotal = withdrawals
    .filter((w) => w.status === 'Paid' || w.status === 'Approved' || w.status === 'Completed')
    .reduce((acc, w) => acc + (w.paidAmount || w.amount || 0), 0);

  return (
    <div className="min-h-screen bg-[#F8FAFC] pb-24">
      <AdminHeader
        title="Vendor Withdrawals & Payouts"
        breadcrumbs={[{ label: 'Vendor Withdrawals' }]}
      />

      <div className="p-3 sm:p-6 lg:p-8 space-y-5 max-w-[1700px] mx-auto">
        {/* KPIs */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5 sm:gap-5">
          <div className="bg-white p-4 sm:p-5 rounded-2xl border border-gray-100 shadow-2xs">
            <span className="text-xs font-semibold text-gray-500">Total Requests</span>
            <div className="text-xl sm:text-2xl font-black text-gray-900 mt-1">{withdrawals.length}</div>
            <p className="text-[11px] text-gray-400 mt-1">Across all registered vendors</p>
          </div>

          <div className="bg-white p-4 sm:p-5 rounded-2xl border border-gray-100 shadow-2xs">
            <span className="text-xs font-semibold text-gray-500">Pending Vendor Payouts</span>
            <div className="text-xl sm:text-2xl font-black text-amber-600 mt-1">
              ₹{formatPrice(pendingTotal)}
            </div>
            <p className="text-[11px] text-gray-400 mt-1">
              {withdrawals.filter((w) => w.status === 'Pending').length} requests awaiting Admin payment
            </p>
          </div>

          <div className="bg-white p-4 sm:p-5 rounded-2xl border border-gray-100 shadow-2xs">
            <span className="text-xs font-semibold text-gray-500">Completed Payouts</span>
            <div className="text-xl sm:text-2xl font-black text-emerald-600 mt-1">
              ₹{formatPrice(settledTotal)}
            </div>
            <p className="text-[11px] text-gray-400 mt-1">Paid with Admin proof screenshots</p>
          </div>
        </div>

        {/* Filter & Search Bar */}
        <div className="bg-white rounded-2xl p-4 sm:p-5 border border-gray-100 shadow-2xs space-y-3">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
            <div className="flex items-center gap-1.5 overflow-x-auto pb-1 scrollbar-none">
              {(['All', 'Pending', 'Processing', 'Paid', 'Rejected', 'Failed'] as FilterTab[]).map((tab) => (
                <button
                  key={tab}
                  onClick={() => setActiveTab(tab)}
                  className={`px-3 py-1.5 rounded-xl text-xs font-bold whitespace-nowrap transition cursor-pointer ${
                    activeTab === tab
                      ? 'bg-brand-500 text-white shadow-xs'
                      : 'bg-slate-100 text-gray-600 hover:bg-slate-200'
                  }`}
                >
                  {tab}
                </button>
              ))}
            </div>

            <div className="flex items-center gap-2">
              <div className="relative flex-1 md:w-72">
                <Search className="w-3.5 h-3.5 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Search Vendor, ID, TXN..."
                  className="w-full pl-8 pr-3 py-2 bg-slate-50 border border-gray-200 rounded-xl text-xs text-gray-900 outline-none focus:border-brand-500"
                />
              </div>
              <button
                onClick={loadWithdrawals}
                className="p-2 text-gray-500 hover:text-gray-800 bg-slate-50 border border-gray-200 rounded-xl cursor-pointer"
                title="Refresh"
              >
                <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
              </button>
            </div>
          </div>

          {/* MOBILE CARDS (< lg) */}
          <div className="block lg:hidden divide-y divide-gray-100 pt-1">
            {filtered.length === 0 ? (
              <div className="py-10 text-center text-xs text-gray-400">No withdrawal requests match your filter.</div>
            ) : (
              filtered.map((w) => {
                const isPaid = w.status === 'Paid' || w.status === 'Completed' || w.paymentStatus === 'Completed';
                return (
                  <div key={w.id} className="py-3.5 space-y-2.5">
                    <div className="flex items-center justify-between">
                      <span className="font-mono font-bold text-brand-600 text-xs">#{w.id}</span>
                      <div className="flex items-center gap-1.5">
                        <span className={`px-2 py-0.5 text-[10px] font-bold rounded-full border ${getBadgeStyle(w.status)}`}>
                          {w.status}
                        </span>
                      </div>
                    </div>

                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <div className="font-bold text-gray-900 text-sm truncate">{w.beneficiaryName}</div>
                        <div className="text-[11px] text-gray-500">
                          {w.vendorId ? `Vendor ID: ${w.vendorId}` : w.beneficiaryType} &bull; {w.requestedAt}
                        </div>
                        <div className="text-[11px] font-mono text-gray-700 mt-1">
                          {w.bankName} &bull; A/c: <strong>{w.accountNumber}</strong> &bull; IFSC: <strong>{w.ifsc}</strong>
                        </div>
                        {w.accountHolderName && (
                          <div className="text-[10.5px] text-gray-500">Holder: {w.accountHolderName}</div>
                        )}
                      </div>

                      {w.screenshotUrl && (
                        <img
                          src={resolveScreenshotSrc(w.screenshotUrl)}
                          alt="Payment Proof"
                          onClick={() => setPreviewScreenshotUrl(resolveScreenshotSrc(w.screenshotUrl))}
                          className="w-11 h-11 rounded-xl object-cover border border-emerald-200 shrink-0 cursor-pointer"
                        />
                      )}
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-2 bg-slate-50 p-2.5 rounded-xl">
                      <div>
                        <span className="text-[9.5px] text-gray-400 block font-semibold">REQUESTED AMOUNT</span>
                        <span className="font-black text-gray-900 text-sm">₹{formatPrice(w.amount)}</span>
                      </div>

                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => setSelectedTx(w)}
                          className="px-3 py-1.5 bg-slate-900 hover:bg-slate-800 text-white font-bold rounded-xl text-xs shadow-xs transition flex items-center gap-1 cursor-pointer"
                        >
                          <Eye className="w-3.5 h-3.5" />
                          <span>View Details</span>
                        </button>

                        {!isPaid && w.status !== 'Rejected' && (
                          <button
                            type="button"
                            onClick={() => openMakePayment(w)}
                            className="px-3 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white font-bold rounded-xl text-xs shadow-xs transition cursor-pointer"
                          >
                            Make Payment
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })
            )}
          </div>

          {/* DESKTOP TABLE (>= lg) */}
          <div className="hidden lg:block overflow-x-auto pt-2">
            <table className="w-full min-w-[1000px] text-left text-xs">
              <thead className="text-gray-400 border-b border-gray-100 text-[11px] uppercase tracking-wider">
                <tr>
                  <th className="py-2.5 font-bold">Request / TXN</th>
                  <th className="py-2.5 font-bold">Vendor</th>
                  <th className="py-2.5 font-bold">Bank &amp; Account Holder</th>
                  <th className="py-2.5 font-bold">Account &amp; IFSC</th>
                  <th className="py-2.5 font-bold">Amount</th>
                  <th className="py-2.5 font-bold">Screenshot</th>
                  <th className="py-2.5 font-bold">Status</th>
                  <th className="py-2.5 font-bold text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100 font-medium">
                {filtered.map((w) => {
                  const isPaid = w.status === 'Paid' || w.status === 'Completed' || w.paymentStatus === 'Completed';
                  return (
                    <tr key={w.id} className="hover:bg-gray-50/70 transition">
                      <td className="py-3 font-mono font-bold text-brand-600">
                        <div>#{w.id}</div>
                        {w.transactionId && <div className="text-[10px] text-gray-400">{w.transactionId}</div>}
                        <div className="text-[10px] text-gray-400 font-sans">{w.requestedAt}</div>
                      </td>
                      <td className="py-3">
                        <div className="font-bold text-gray-900">{w.beneficiaryName}</div>
                        <div className="text-[10.5px] text-gray-400">{w.vendorId || w.beneficiaryType}</div>
                      </td>
                      <td className="py-3">
                        <div className="font-bold text-gray-800">{w.bankName}</div>
                        <div className="text-[10.5px] text-gray-500">{w.accountHolderName || w.beneficiaryName}</div>
                      </td>
                      <td className="py-3 font-mono">
                        <div className="font-bold text-gray-800">{w.accountNumber}</div>
                        <div className="text-[10.5px] text-gray-500">{w.ifsc}</div>
                      </td>
                      <td className="py-3 font-black text-gray-900">
                        <div>₹{formatPrice(w.amount)}</div>
                        {w.paymentDate && <div className="text-[10px] font-normal text-emerald-600">{w.paymentDate}</div>}
                      </td>
                      <td className="py-3">
                        {w.screenshotUrl ? (
                          <img
                            src={resolveScreenshotSrc(w.screenshotUrl)}
                            alt="Screenshot"
                            onClick={() => setPreviewScreenshotUrl(resolveScreenshotSrc(w.screenshotUrl))}
                            className="w-9 h-9 rounded-lg object-cover border border-emerald-200 cursor-pointer hover:scale-105 transition"
                          />
                        ) : (
                          <span className="text-[10px] text-gray-400">Pending</span>
                        )}
                      </td>
                      <td className="py-3">
                        <span className={`px-2 py-0.5 text-[10px] font-bold rounded-full border ${getBadgeStyle(w.status)}`}>
                          {w.status}
                        </span>
                      </td>
                      <td className="py-3 text-right">
                        <div className="inline-flex items-center gap-1.5">
                          <button
                            onClick={() => setSelectedTx(w)}
                            className="px-2.5 py-1.5 bg-slate-900 hover:bg-slate-800 text-white font-bold rounded-lg text-[11px] transition flex items-center gap-1 cursor-pointer"
                          >
                            <Eye className="w-3 h-3" />
                            <span>View Details</span>
                          </button>
                          {!isPaid && w.status !== 'Rejected' && (
                            <button
                              onClick={() => openMakePayment(w)}
                              className="px-2.5 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white font-bold rounded-lg text-[11px] transition cursor-pointer"
                            >
                              Make Payment
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {/* VIEW DETAILS MODAL */}
      {selectedTx && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4">
          <div className="bg-white rounded-t-3xl sm:rounded-2xl max-w-lg w-full p-5 sm:p-6 shadow-2xl border border-gray-100 space-y-4 max-h-[92vh] overflow-y-auto">
            <div className="flex items-center justify-between pb-3 border-b border-gray-100">
              <div>
                <h3 className="text-sm font-black text-gray-900">Withdrawal Request #{selectedTx.id}</h3>
                <p className="text-[11px] text-gray-500">Requested on {selectedTx.requestedAt}</p>
              </div>
              <button
                onClick={() => setSelectedTx(null)}
                className="p-1.5 rounded-lg text-gray-400 hover:text-gray-700"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-3 text-xs">
              {/* Vendor Details */}
              <div className="p-3 bg-slate-50 rounded-xl border border-gray-200 space-y-1">
                <div className="text-[10px] font-extrabold uppercase text-gray-400 flex items-center gap-1">
                  <User className="w-3.5 h-3.5" /> Vendor Details
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-500">Vendor Name:</span>
                  <span className="font-bold text-gray-900">{selectedTx.beneficiaryName}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-500">Vendor ID:</span>
                  <span className="font-mono font-bold text-gray-800">{selectedTx.vendorId || 'N/A'}</span>
                </div>
                {selectedTx.vendorEmail && (
                  <div className="flex justify-between">
                    <span className="text-gray-500">Vendor Email:</span>
                    <span className="font-semibold text-gray-800">{selectedTx.vendorEmail}</span>
                  </div>
                )}
                {selectedTx.vendorPhone && (
                  <div className="flex justify-between">
                    <span className="text-gray-500">Vendor Mobile:</span>
                    <span className="font-semibold text-gray-800">{selectedTx.vendorPhone}</span>
                  </div>
                )}
              </div>

              {/* Complete Bank Details */}
              <div className="p-3 bg-blue-50/50 rounded-xl border border-blue-100 space-y-1">
                <div className="text-[10px] font-extrabold uppercase text-blue-700 flex items-center gap-1">
                  <Building className="w-3.5 h-3.5" /> Bank Details (For Admin Payout)
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-600">Bank Name:</span>
                  <span className="font-bold text-gray-900">{selectedTx.bankName}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-600">Account Holder Name:</span>
                  <span className="font-bold text-gray-900">{selectedTx.accountHolderName || selectedTx.beneficiaryName}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-600">Account Number:</span>
                  <span className="font-mono font-black text-gray-900">{selectedTx.accountNumber}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-600">IFSC Code:</span>
                  <span className="font-mono font-black text-gray-900">{selectedTx.ifsc}</span>
                </div>
              </div>

              {/* Withdrawal & Payment Details */}
              <div className="p-3 bg-slate-50 rounded-xl border border-gray-200 space-y-1.5">
                <div className="text-[10px] font-extrabold uppercase text-gray-400 flex items-center gap-1">
                  <CreditCard className="w-3.5 h-3.5" /> Withdrawal &amp; Payment Status
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-500">Requested Amount:</span>
                  <span className="font-black text-brand-600 text-sm">₹{formatPrice(selectedTx.amount)}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-500">Withdrawal Status:</span>
                  <span className={`font-bold px-2 py-0.5 rounded-full border text-[10px] ${getBadgeStyle(selectedTx.status)}`}>
                    {selectedTx.status}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-500">Payment Status:</span>
                  <span className="font-bold text-gray-900">{selectedTx.paymentStatus || 'Pending'}</span>
                </div>
                {selectedTx.transactionId && (
                  <div className="flex justify-between">
                    <span className="text-gray-500">Transaction ID:</span>
                    <span className="font-mono font-bold text-gray-900">{selectedTx.transactionId}</span>
                  </div>
                )}
                {selectedTx.paymentDate && (
                  <div className="flex justify-between">
                    <span className="text-gray-500">Payment Date:</span>
                    <span className="font-bold text-gray-900">{selectedTx.paymentDate}</span>
                  </div>
                )}
              </div>

              {/* Admin Uploaded Screenshot */}
              {selectedTx.screenshotUrl && (
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-[10px] font-extrabold uppercase text-emerald-700 flex items-center gap-1">
                      <ImageIcon className="w-3.5 h-3.5" /> Uploaded Payment Screenshot
                    </span>
                    <button
                      type="button"
                      onClick={() => setPreviewScreenshotUrl(resolveScreenshotSrc(selectedTx.screenshotUrl))}
                      className="text-[11px] font-bold text-brand-600 hover:underline cursor-pointer"
                    >
                      View Screenshot
                    </button>
                  </div>
                  <img
                    src={resolveScreenshotSrc(selectedTx.screenshotUrl)}
                    alt="Admin Payment Screenshot"
                    onClick={() => setPreviewScreenshotUrl(resolveScreenshotSrc(selectedTx.screenshotUrl))}
                    className="w-full max-h-56 object-contain rounded-xl border border-emerald-200 bg-slate-50 cursor-pointer"
                  />
                </div>
              )}
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-gray-100">
              <div className="flex items-center gap-2">
                {selectedTx.status !== 'Paid' && selectedTx.status !== 'Rejected' && (
                  <>
                    <button
                      type="button"
                      onClick={() => handleQuickStatusUpdate(selectedTx, 'Payment Processing')}
                      className="px-3 py-2 bg-blue-50 text-blue-700 font-bold rounded-xl text-xs cursor-pointer"
                    >
                      Mark Processing
                    </button>
                    <button
                      type="button"
                      onClick={() => handleQuickStatusUpdate(selectedTx, 'Rejected')}
                      className="px-3 py-2 bg-rose-50 text-rose-700 font-bold rounded-xl text-xs cursor-pointer"
                    >
                      Reject
                    </button>
                  </>
                )}
              </div>

              <div className="flex items-center gap-2 ml-auto">
                {selectedTx.status !== 'Paid' && selectedTx.status !== 'Rejected' && (
                  <button
                    type="button"
                    onClick={() => openMakePayment(selectedTx)}
                    className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white font-black rounded-xl text-xs shadow-sm cursor-pointer"
                  >
                    Make Payment
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setSelectedTx(null)}
                  className="px-4 py-2 bg-slate-900 text-white font-bold rounded-xl text-xs cursor-pointer"
                >
                  Close
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ADMIN MAKE PAYMENT & UPLOAD SCREENSHOT MODAL */}
      {paymentModalOpen && selectedTx && (
        <div className="fixed inset-0 z-[60] bg-black/65 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4">
          <form
            onSubmit={handleSubmitPayment}
            className="bg-white rounded-t-3xl sm:rounded-2xl max-w-lg w-full p-5 sm:p-6 shadow-2xl border border-gray-100 space-y-4 max-h-[92vh] overflow-y-auto"
          >
            <div className="flex items-center justify-between pb-3 border-b border-gray-100">
              <div>
                <h3 className="text-sm font-black text-gray-900">Complete Payout — #{selectedTx.id}</h3>
                <p className="text-[11px] text-gray-500">
                  Pay to {selectedTx.beneficiaryName} ({selectedTx.bankName} • {selectedTx.accountNumber})
                </p>
              </div>
              <button
                type="button"
                onClick={() => setPaymentModalOpen(false)}
                className="p-1.5 rounded-lg text-gray-400 hover:text-gray-700"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {paymentError && (
              <div className="p-2.5 bg-rose-50 border border-rose-200 rounded-xl text-xs font-bold text-rose-700 flex items-center gap-1.5">
                <AlertCircle className="w-4 h-4 shrink-0" />
                <span>{paymentError}</span>
              </div>
            )}

            <div className="space-y-3 text-xs">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-gray-700 mb-1">Amount Paid (₹) *</label>
                  <input
                    type="number"
                    required
                    min="1"
                    step="0.01"
                    value={paidAmount}
                    onChange={(e) => setPaidAmount(e.target.value)}
                    className="w-full px-3 py-2 border border-gray-200 rounded-xl font-bold text-gray-900 outline-none focus:border-brand-500"
                  />
                </div>

                <div>
                  <label className="block font-bold text-gray-700 mb-1">Payment Date *</label>
                  <input
                    type="date"
                    required
                    value={paymentDate}
                    onChange={(e) => setPaymentDate(e.target.value)}
                    className="w-full px-3 py-2 border border-gray-200 rounded-xl font-bold text-gray-900 outline-none focus:border-brand-500"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-gray-700 mb-1">Transaction ID / Ref No. *</label>
                  <input
                    type="text"
                    required
                    value={transactionId}
                    onChange={(e) => setTransactionId(e.target.value)}
                    placeholder="e.g. TXN12345678"
                    className="w-full px-3 py-2 border border-gray-200 rounded-xl font-mono font-bold text-gray-900 outline-none focus:border-brand-500"
                  />
                </div>

                <div>
                  <label className="block font-bold text-gray-700 mb-1">Payment Method *</label>
                  <select
                    value={paymentMethod}
                    onChange={(e) => setPaymentMethod(e.target.value)}
                    className="w-full px-3 py-2 border border-gray-200 rounded-xl font-semibold text-gray-900 outline-none focus:border-brand-500"
                  >
                    <option value="Bank Transfer">Bank Transfer (IMPS/NEFT/RTGS)</option>
                    <option value="UPI">UPI</option>
                    <option value="Corporate Debit Card">Corporate Debit Card</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block font-bold text-gray-700 mb-1">Payment Notes (Optional)</label>
                <textarea
                  rows={2}
                  value={adminNotes}
                  onChange={(e) => setAdminNotes(e.target.value)}
                  placeholder="e.g. Settled via HDFC corporate IMPS transfer."
                  className="w-full px-3 py-2 border border-gray-200 rounded-xl text-gray-900 outline-none focus:border-brand-500 resize-none"
                />
              </div>

              {/* Admin-Only Payment Screenshot Upload */}
              <div>
                <label className="block font-bold text-gray-700 mb-1">
                  Upload Payment Screenshot * (Visible to Vendor after Submit)
                </label>
                <div className="border-2 border-dashed border-gray-200 rounded-xl p-3.5 text-center space-y-2 bg-slate-50">
                  <div className="flex flex-wrap items-center justify-center gap-2">
                    <label className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-white border border-gray-200 rounded-xl font-bold text-gray-700 hover:border-brand-500 hover:text-brand-600 cursor-pointer shadow-2xs">
                      <Upload className="w-3.5 h-3.5" />
                      <span>
                        {uploadingScreenshot
                          ? 'Uploading...'
                          : screenshotUrl
                          ? 'Replace Screenshot'
                          : 'Upload Payment Screenshot'}
                      </span>
                      <input
                        type="file"
                        accept="image/*"
                        onChange={handleAdminScreenshotUpload}
                        className="hidden"
                      />
                    </label>

                    {screenshotUrl && (
                      <button
                        type="button"
                        onClick={() => setScreenshotUrl('')}
                        className="inline-flex items-center gap-1 px-3 py-2 bg-rose-50 text-rose-700 rounded-xl font-bold cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                        <span>Remove</span>
                      </button>
                    )}
                  </div>

                  {screenshotUrl && (
                    <div className="pt-1 space-y-1">
                      <img
                        src={resolveScreenshotSrc(screenshotUrl)}
                        alt="Admin uploaded payment screenshot"
                        className="w-28 h-28 object-cover rounded-xl mx-auto border border-emerald-300 shadow-xs"
                      />
                      <span className="text-[10.5px] font-bold text-emerald-700 inline-flex items-center gap-1">
                        <CheckCircle2 className="w-3.5 h-3.5" /> Screenshot uploaded &amp; ready
                      </span>
                    </div>
                  )}
                </div>
              </div>
            </div>

            <div className="pt-3 border-t border-gray-100 flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => setPaymentModalOpen(false)}
                className="px-4 py-2 bg-gray-100 font-bold rounded-xl text-xs text-gray-700"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={submittingPayment || uploadingScreenshot}
                className="px-5 py-2 bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white font-black rounded-xl text-xs shadow-md flex items-center gap-1.5 cursor-pointer"
              >
                <Send className="w-3.5 h-3.5" />
                <span>{submittingPayment ? 'Submitting...' : 'Submit Payment'}</span>
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Full-Screen Screenshot Lightbox Viewer */}
      {previewScreenshotUrl && (
        <div
          className="fixed inset-0 z-[70] bg-black/85 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={() => setPreviewScreenshotUrl(null)}
        >
          <div
            className="relative max-w-2xl w-full bg-white rounded-2xl p-3 shadow-2xl space-y-2"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between px-1">
              <span className="text-xs font-black text-gray-900">Payment Screenshot Preview</span>
              <button
                type="button"
                onClick={() => setPreviewScreenshotUrl(null)}
                className="p-1.5 rounded-lg bg-gray-100 hover:bg-gray-200 text-gray-700 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <img
              src={previewScreenshotUrl}
              alt="Full Payment Screenshot"
              className="w-full max-h-[75vh] object-contain rounded-xl bg-slate-50"
            />
          </div>
        </div>
      )}
    </div>
  );
}
