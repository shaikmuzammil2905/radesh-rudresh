'use client';

import React, { useState, useEffect } from 'react';
import {
  Wallet,
  Building,
  RefreshCw,
  Eye,
  X,
  ExternalLink,
  Image as ImageIcon,
  CheckCircle2,
  User,
  CreditCard,
} from 'lucide-react';
import { AdminHeader } from '@/components/admin/AdminHeader';
import { WithdrawalPaymentStatus, WithdrawalRequest } from '@/types';

const formatPrice = (val?: number | string) => {
  if (val === undefined || val === null || val === '') return '0';
  const num = typeof val === 'string' ? parseFloat(val) : val;
  if (isNaN(num)) return '0';
  return num.toString().replace(/\B(?=(\d{3})+(?!\d))/g, ',');
};

const PAYMENT_STATUSES: WithdrawalPaymentStatus[] = [
  'Pending',
  'Payment Submitted',
  'Payment Processing',
  'Paid',
  'Payment Verified',
  'Approved',
  'Completed',
  'Failed',
  'Rejected',
];

const resolveScreenshotSrc = (url?: string) => {
  if (!url) return '';
  if (url.startsWith('data:') || url.startsWith('/api/upload')) return url;
  if (url.includes('amazonaws.com/')) {
    return `/api/upload?url=${encodeURIComponent(url)}`;
  }
  return url;
};

export default function WalletAdminPage() {
  const [withdrawals, setWithdrawals] = useState<WithdrawalRequest[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedTx, setSelectedTx] = useState<WithdrawalRequest | null>(null);
  const [previewScreenshotUrl, setPreviewScreenshotUrl] = useState<string | null>(null);
  const [statusUpdating, setStatusUpdating] = useState(false);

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

  const handleStatusUpdate = async (
    w: WithdrawalRequest,
    newStatus: WithdrawalPaymentStatus
  ) => {
    setStatusUpdating(true);
    try {
      const res = await fetch('/api/cms/withdrawals', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id: w.id, status: newStatus, fallbackRecord: w }),
      });
      const data = await res.json();
      if (res.ok && data.success) {
        setWithdrawals((prev) =>
          prev.map((item) => (item.id === w.id ? data.withdrawal : item))
        );
        if (selectedTx?.id === w.id) {
          setSelectedTx(data.withdrawal);
        }
      } else {
        alert(data.message || 'Failed to update payout status');
      }
    } catch {
      alert('Failed to update payout request');
    } finally {
      setStatusUpdating(false);
    }
  };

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
    .filter((w) => w.status === 'Pending' || w.status === 'Payment Submitted' || w.status === 'Payment Processing')
    .reduce((acc, w) => acc + (w.amount || 0), 0);

  const settledTotal = withdrawals
    .filter((w) => w.status === 'Approved' || w.status === 'Completed' || w.status === 'Paid' || w.status === 'Payment Verified')
    .reduce((acc, w) => acc + (w.amount || 0), 0);

  return (
    <div className="min-h-screen bg-[#F8FAFC] pb-24">
      <AdminHeader
        title="Escrow & Wallet Settlements"
        breadcrumbs={[{ label: 'Wallet' }]}
      />

      <div className="p-3 sm:p-6 lg:p-8 space-y-6 max-w-[1700px] mx-auto">
        {/* Wallet Balances KPI */}
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3.5 sm:gap-5">
          <div className="bg-white p-4 sm:p-5 rounded-2xl border border-gray-100 shadow-2xs">
            <span className="text-xs font-semibold text-gray-500">Marketplace Escrow Hold</span>
            <div className="text-xl sm:text-2xl font-black text-gray-900 mt-1">₹84,20,500</div>
            <p className="text-[11px] text-gray-400 mt-1">Held until customer delivery confirmation</p>
          </div>

          <div className="bg-white p-4 sm:p-5 rounded-2xl border border-gray-100 shadow-2xs">
            <span className="text-xs font-semibold text-gray-500">Pending Payment Requests</span>
            <div className="text-xl sm:text-2xl font-black text-amber-600 mt-1">
              ₹{formatPrice(pendingTotal)}
            </div>
            <p className="text-[11px] text-gray-400 mt-1">
              {withdrawals.filter((w) => w.status === 'Pending' || w.status === 'Payment Submitted').length} payouts awaiting verification
            </p>
          </div>

          <div className="bg-white p-4 sm:p-5 rounded-2xl border border-gray-100 shadow-2xs sm:col-span-2 md:col-span-1">
            <span className="text-xs font-semibold text-gray-500">Settled Payouts</span>
            <div className="text-xl sm:text-2xl font-black text-emerald-600 mt-1">
              ₹{formatPrice(4280000 + settledTotal)}
            </div>
            <p className="text-[11px] text-gray-400 mt-1">Instant payouts to vendor &amp; worker bank accounts</p>
          </div>
        </div>

        {/* Withdrawals Section */}
        <div className="bg-white rounded-2xl p-4 sm:p-6 border border-gray-100 shadow-2xs">
          <div className="flex items-center justify-between pb-4 border-b border-gray-100">
            <div>
              <h3 className="text-sm font-black text-gray-900">Withdrawal &amp; Vendor Payment Queue</h3>
              <p className="text-xs text-gray-500">Complete bank details, IFSC codes &amp; payment screenshots</p>
            </div>
            <button
              onClick={loadWithdrawals}
              className="p-2 text-gray-400 hover:text-gray-700 bg-gray-50 border border-gray-200 rounded-xl cursor-pointer"
              title="Refresh Queue"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
            </button>
          </div>

          {/* MOBILE CARD VIEW (< lg) */}
          <div className="block lg:hidden divide-y divide-gray-100 pt-2">
            {withdrawals.length === 0 ? (
              <div className="py-8 text-center text-xs text-gray-400">No withdrawal requests found.</div>
            ) : (
              withdrawals.map((w) => (
                <div key={w.id} className="py-3.5 space-y-2.5">
                  <div className="flex items-center justify-between">
                    <span className="font-mono font-bold text-brand-600 text-xs">#{w.id}</span>
                    <span className={`px-2 py-0.5 text-[10px] font-bold rounded-full border ${getBadgeStyle(w.status)}`}>
                      {w.status}
                    </span>
                  </div>

                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <div className="font-bold text-gray-900 text-sm truncate">{w.beneficiaryName}</div>
                      <div className="text-[11px] text-gray-500">
                        {w.beneficiaryType} {w.vendorId ? `(${w.vendorId})` : ''} &bull; {w.requestedAt}
                      </div>
                      <div className="text-[11px] font-mono text-gray-700 mt-1">
                        {w.bankName} &bull; A/c: <strong>{w.accountNumber}</strong> &bull; IFSC: <strong>{w.ifsc}</strong>
                      </div>
                    </div>

                    {w.screenshotUrl && (
                      <img
                        src={resolveScreenshotSrc(w.screenshotUrl)}
                        alt="Screenshot"
                        onClick={() => setPreviewScreenshotUrl(resolveScreenshotSrc(w.screenshotUrl))}
                        className="w-11 h-11 rounded-xl object-cover border border-gray-200 shrink-0 cursor-pointer"
                      />
                    )}
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-2 bg-slate-50 p-2.5 rounded-xl">
                    <div>
                      <span className="text-[9.5px] text-gray-400 block font-semibold">PAYOUT AMOUNT</span>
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

                      {(w.status === 'Pending' || w.status === 'Payment Submitted') && (
                        <button
                          type="button"
                          onClick={() => handleStatusUpdate(w, 'Paid')}
                          className="px-3 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white font-bold rounded-xl text-xs shadow-xs transition cursor-pointer"
                        >
                          Approve
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              ))
            )}
          </div>

          {/* DESKTOP TABLE VIEW (>= lg) */}
          <div className="hidden lg:block overflow-x-auto pt-3">
            <table className="w-full min-w-[900px] text-left text-xs">
              <thead className="text-gray-400 border-b border-gray-100 text-[11px] uppercase tracking-wider">
                <tr>
                  <th className="py-2.5 font-bold">Request / TXN ID</th>
                  <th className="py-2.5 font-bold">Vendor / Beneficiary</th>
                  <th className="py-2.5 font-bold">Bank Name &amp; Account</th>
                  <th className="py-2.5 font-bold">IFSC Code</th>
                  <th className="py-2.5 font-bold">Amount</th>
                  <th className="py-2.5 font-bold">Screenshot</th>
                  <th className="py-2.5 font-bold">Status</th>
                  <th className="py-2.5 font-bold text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100 font-medium">
                {withdrawals.map((w) => (
                  <tr key={w.id} className="hover:bg-gray-50/70 transition">
                    <td className="py-3 font-mono font-bold text-brand-600">
                      <div>#{w.id}</div>
                      {w.transactionId && <div className="text-[10px] text-gray-400">{w.transactionId}</div>}
                    </td>
                    <td className="py-3">
                      <div className="font-bold text-gray-900">{w.beneficiaryName}</div>
                      <div className="text-[10.5px] text-gray-400">{w.beneficiaryType} {w.vendorId ? `• ${w.vendorId}` : ''}</div>
                    </td>
                    <td className="py-3">
                      <div className="font-bold text-gray-800">{w.bankName}</div>
                      <div className="font-mono text-[11px] text-gray-600">{w.accountNumber}</div>
                    </td>
                    <td className="py-3 font-mono font-bold text-gray-700">{w.ifsc}</td>
                    <td className="py-3 font-black text-gray-900">₹{formatPrice(w.amount)}</td>
                    <td className="py-3">
                      {w.screenshotUrl ? (
                        <img
                          src={resolveScreenshotSrc(w.screenshotUrl)}
                          alt="Screenshot"
                          onClick={() => setPreviewScreenshotUrl(resolveScreenshotSrc(w.screenshotUrl))}
                          className="w-9 h-9 rounded-lg object-cover border border-gray-200 cursor-pointer hover:scale-105 transition"
                        />
                      ) : (
                        <span className="text-[10px] text-gray-400">None</span>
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
                          className="px-2.5 py-1 bg-slate-900 hover:bg-slate-800 text-white font-bold rounded-lg text-[11px] transition flex items-center gap-1 cursor-pointer"
                        >
                          <Eye className="w-3 h-3" />
                          <span>View Details</span>
                        </button>
                        {(w.status === 'Pending' || w.status === 'Payment Submitted') && (
                          <button
                            onClick={() => handleStatusUpdate(w, 'Paid')}
                            className="px-2.5 py-1 bg-emerald-600 hover:bg-emerald-700 text-white font-bold rounded-lg text-[11px] transition cursor-pointer"
                          >
                            Approve
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {/* ADMIN VIEW DETAILS MODAL (Vendor Info, Full Bank Info, Payment Info, Screenshot) */}
      {selectedTx && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4">
          <div className="bg-white rounded-t-3xl sm:rounded-2xl max-w-lg w-full p-5 sm:p-6 shadow-2xl border border-gray-100 space-y-4 max-h-[92vh] overflow-y-auto">
            <div className="flex items-center justify-between pb-3 border-b border-gray-100">
              <div>
                <h3 className="text-sm font-black text-gray-900">Transaction &amp; Payout Details</h3>
                <p className="text-[11px] text-gray-500 font-mono">
                  Request #{selectedTx.id} &bull; TXN: {selectedTx.transactionId || selectedTx.id}
                </p>
              </div>
              <button
                onClick={() => setSelectedTx(null)}
                className="p-1.5 rounded-lg text-gray-400 hover:text-gray-700 hover:bg-gray-100"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-3 text-xs">
              {/* Vendor Information */}
              <div className="p-3 bg-slate-50 rounded-xl border border-gray-200 space-y-1.5">
                <div className="text-[10px] font-extrabold uppercase text-gray-400 flex items-center gap-1">
                  <User className="w-3.5 h-3.5" /> Vendor Information
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-500">Vendor Name:</span>
                  <span className="font-bold text-gray-900">{selectedTx.beneficiaryName}</span>
                </div>
                {selectedTx.vendorId && (
                  <div className="flex justify-between">
                    <span className="text-gray-500">Vendor ID:</span>
                    <span className="font-mono font-bold text-gray-800">{selectedTx.vendorId}</span>
                  </div>
                )}
                {(selectedTx.vendorPhone || selectedTx.vendorEmail) && (
                  <div className="flex justify-between">
                    <span className="text-gray-500">Contact:</span>
                    <span className="font-semibold text-gray-800">
                      {[selectedTx.vendorPhone, selectedTx.vendorEmail].filter(Boolean).join(' • ')}
                    </span>
                  </div>
                )}
              </div>

              {/* Full Bank Information (Unhidden for Admin) */}
              <div className="p-3 bg-blue-50/50 rounded-xl border border-blue-100 space-y-1.5">
                <div className="text-[10px] font-extrabold uppercase text-blue-700 flex items-center gap-1">
                  <Building className="w-3.5 h-3.5" /> Bank Account Details
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-600">Bank Name:</span>
                  <span className="font-bold text-gray-900">{selectedTx.bankName}</span>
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

              {/* Payment Information & Status Control */}
              <div className="p-3 bg-slate-50 rounded-xl border border-gray-200 space-y-2">
                <div className="text-[10px] font-extrabold uppercase text-gray-400 flex items-center gap-1">
                  <CreditCard className="w-3.5 h-3.5" /> Payment Information
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-500">Amount:</span>
                  <span className="font-black text-brand-600 text-sm">₹{formatPrice(selectedTx.amount)}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-500">Request Date:</span>
                  <span className="font-semibold text-gray-800">{selectedTx.requestedAt}</span>
                </div>
                <div className="pt-1">
                  <label className="block text-[10.5px] font-bold text-gray-700 mb-1">Update Payment Status</label>
                  <select
                    disabled={statusUpdating}
                    value={selectedTx.status}
                    onChange={(e) => handleStatusUpdate(selectedTx, e.target.value as WithdrawalPaymentStatus)}
                    className="w-full p-2 bg-white border border-gray-200 rounded-xl font-bold text-gray-900 outline-none focus:border-brand-500"
                  >
                    {PAYMENT_STATUSES.map((st) => (
                      <option key={st} value={st}>
                        {st}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {/* Payment Screenshot */}
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-[10px] font-extrabold uppercase text-gray-400 flex items-center gap-1">
                    <ImageIcon className="w-3.5 h-3.5" /> Payment Screenshot
                  </span>
                  {selectedTx.screenshotUrl && (
                    <button
                      type="button"
                      onClick={() => setPreviewScreenshotUrl(resolveScreenshotSrc(selectedTx.screenshotUrl))}
                      className="text-[11px] font-bold text-brand-600 flex items-center gap-1 hover:underline cursor-pointer"
                    >
                      <span>View Screenshot</span>
                      <ExternalLink className="w-3 h-3" />
                    </button>
                  )}
                </div>

                {selectedTx.screenshotUrl ? (
                  <img
                    src={resolveScreenshotSrc(selectedTx.screenshotUrl)}
                    alt="Vendor Payment Screenshot"
                    onClick={() => setPreviewScreenshotUrl(resolveScreenshotSrc(selectedTx.screenshotUrl))}
                    className="w-full max-h-64 object-contain rounded-xl border border-gray-200 bg-slate-50 cursor-pointer hover:opacity-95"
                  />
                ) : (
                  <div className="p-3 bg-amber-50 border border-amber-200 rounded-xl text-[11px] text-amber-800">
                    No screenshot uploaded by vendor for this request.
                  </div>
                )}
              </div>
            </div>

            <button
              onClick={() => setSelectedTx(null)}
              className="w-full py-2.5 bg-slate-900 hover:bg-slate-800 text-white font-bold rounded-xl text-xs cursor-pointer"
            >
              Close
            </button>
          </div>
        </div>
      )}

      {/* Full-Screen Screenshot Lightbox Popup */}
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
