'use client';

import React, { useEffect, useState } from 'react';
import { AdminHeader } from '@/components/admin/AdminHeader';
import { PaymentRecord, WithdrawalPaymentStatus, WithdrawalRequest } from '@/types';
import {
  CreditCard,
  CheckCircle2,
  RefreshCw,
  ExternalLink,
  Eye,
  X,
  Building,
  User,
  Image as ImageIcon,
} from 'lucide-react';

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

export default function AdminPaymentsPage() {
  const [activeTab, setActiveTab] = useState<'vendor_payouts' | 'razorpay'>('vendor_payouts');
  const [payments, setPayments] = useState<PaymentRecord[]>([]);
  const [withdrawals, setWithdrawals] = useState<WithdrawalRequest[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedTx, setSelectedTx] = useState<WithdrawalRequest | null>(null);
  const [previewScreenshotUrl, setPreviewScreenshotUrl] = useState<string | null>(null);
  const [updatingStatus, setUpdatingStatus] = useState(false);

  const fetchAll = async () => {
    try {
      setLoading(true);
      const [payRes, wdrRes] = await Promise.all([
        fetch('/api/cms/payments', { cache: 'no-store' }),
        fetch('/api/cms/withdrawals', { cache: 'no-store' }),
      ]);
      const payData = await payRes.json();
      const wdrData = await wdrRes.json();
      if (payData.success) setPayments(payData.payments || []);
      if (wdrData.success) setWithdrawals(wdrData.withdrawals || []);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAll();
  }, []);

  const handleStatusChange = async (tx: WithdrawalRequest, status: WithdrawalPaymentStatus) => {
    setUpdatingStatus(true);
    try {
      const res = await fetch('/api/cms/withdrawals', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id: tx.id, status, fallbackRecord: tx }),
      });
      const data = await res.json();
      if (res.ok && data.success) {
        setWithdrawals((prev) => prev.map((w) => (w.id === tx.id ? data.withdrawal : w)));
        setSelectedTx(data.withdrawal);
      } else {
        alert(data.message || 'Failed to update payment status');
      }
    } catch {
      alert('Network error updating status');
    } finally {
      setUpdatingStatus(false);
    }
  };

  const totalVolume = payments.reduce((acc, p) => acc + (p.amount || 0), 0);

  return (
    <div className="min-h-screen bg-[#F8FAFC] pb-24">
      <AdminHeader
        title="Transactions & Payment Ledger"
        subtitle="Vendor bank payout requests with screenshots and live Razorpay customer transactions."
      />

      <div className="p-3 sm:p-6 lg:p-8 space-y-6 max-w-[1700px] mx-auto">
        {/* Gateway Overview Banner */}
        <div className="bg-gradient-to-r from-blue-900 to-indigo-900 text-white rounded-2xl p-5 shadow-lg flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 border border-blue-800">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 rounded-xl bg-blue-500/20 border border-blue-400/40 text-blue-300 flex items-center justify-center shrink-0">
              <CreditCard className="w-6 h-6" />
            </div>
            <div>
              <div className="font-black text-sm flex items-center gap-2">
                <span>Marketplace Transactions &amp; Payouts</span>
              </div>
              <div className="text-xs text-blue-200 mt-0.5">
                {withdrawals.length} Vendor Payment Requests &bull; {payments.length} Customer Razorpay Payments
              </div>
            </div>
          </div>

          <div className="text-left sm:text-right">
            <div className="text-xs text-blue-200">Total Captured Volume</div>
            <div className="text-xl sm:text-2xl font-black">₹{totalVolume.toLocaleString('en-IN')}</div>
          </div>
        </div>

        {/* Section Tabs */}
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <button
              onClick={() => setActiveTab('vendor_payouts')}
              className={`px-4 py-2 rounded-xl text-xs font-bold transition cursor-pointer ${
                activeTab === 'vendor_payouts'
                  ? 'bg-brand-500 text-white shadow-sm'
                  : 'bg-white text-gray-600 border border-gray-200'
              }`}
            >
              Vendor Payment Requests ({withdrawals.length})
            </button>
            <button
              onClick={() => setActiveTab('razorpay')}
              className={`px-4 py-2 rounded-xl text-xs font-bold transition cursor-pointer ${
                activeTab === 'razorpay'
                  ? 'bg-brand-500 text-white shadow-sm'
                  : 'bg-white text-gray-600 border border-gray-200'
              }`}
            >
              Customer Razorpay Ledger ({payments.length})
            </button>
          </div>

          <button
            onClick={fetchAll}
            className="text-xs font-bold text-brand-600 hover:text-brand-700 flex items-center gap-1 px-3 py-2 bg-white border border-gray-200 rounded-xl cursor-pointer"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
            <span>Refresh</span>
          </button>
        </div>

        {/* VENDOR PAYMENT REQUESTS TAB */}
        {activeTab === 'vendor_payouts' && (
          <div className="bg-white rounded-2xl border border-gray-200/80 shadow-2xs overflow-hidden">
            {/* Mobile Cards */}
            <div className="block lg:hidden divide-y divide-gray-100 p-4">
              {withdrawals.map((w) => (
                <div key={w.id} className="py-3 space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="font-mono text-xs font-bold text-brand-600">#{w.transactionId || w.id}</span>
                    <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-slate-100 text-slate-700">
                      {w.status}
                    </span>
                  </div>
                  <div className="font-bold text-sm text-gray-900">{w.beneficiaryName}</div>
                  <div className="text-[11px] font-mono text-gray-600">
                    {w.bankName} &bull; A/c: {w.accountNumber} &bull; IFSC: {w.ifsc}
                  </div>
                  <div className="flex items-center justify-between pt-1">
                    <span className="font-black text-gray-900 text-sm">₹{Number(w.amount).toLocaleString('en-IN')}</span>
                    <button
                      onClick={() => setSelectedTx(w)}
                      className="px-3 py-1.5 rounded-xl bg-slate-900 text-white text-xs font-bold flex items-center gap-1 cursor-pointer"
                    >
                      <Eye className="w-3.5 h-3.5" />
                      <span>View Details</span>
                    </button>
                  </div>
                </div>
              ))}
            </div>

            {/* Desktop Table */}
            <div className="hidden lg:block overflow-x-auto">
              <table className="w-full text-left text-xs min-w-[900px]">
                <thead className="bg-gray-50/80 text-gray-500 font-bold border-b border-gray-100">
                  <tr>
                    <th className="py-3 px-4">Transaction ID</th>
                    <th className="py-3 px-4">Vendor</th>
                    <th className="py-3 px-4">Bank &amp; Account</th>
                    <th className="py-3 px-4">IFSC</th>
                    <th className="py-3 px-4">Amount</th>
                    <th className="py-3 px-4">Date</th>
                    <th className="py-3 px-4">Screenshot</th>
                    <th className="py-3 px-4">Status</th>
                    <th className="py-3 px-4 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100 font-medium">
                  {withdrawals.map((w) => (
                    <tr key={w.id} className="hover:bg-gray-50/60 transition">
                      <td className="py-3 px-4 font-mono font-bold text-brand-600">{w.transactionId || w.id}</td>
                      <td className="py-3 px-4">
                        <div className="font-bold text-gray-900">{w.beneficiaryName}</div>
                        <div className="text-[10.5px] text-gray-400">{w.vendorId || w.beneficiaryType}</div>
                      </td>
                      <td className="py-3 px-4">
                        <div className="font-bold text-gray-800">{w.bankName}</div>
                        <div className="font-mono text-[11px] text-gray-600">{w.accountNumber}</div>
                      </td>
                      <td className="py-3 px-4 font-mono font-bold text-gray-700">{w.ifsc}</td>
                      <td className="py-3 px-4 font-black text-gray-900">₹{Number(w.amount).toLocaleString('en-IN')}</td>
                      <td className="py-3 px-4 text-gray-500">{w.requestedAt}</td>
                      <td className="py-3 px-4">
                        {w.screenshotUrl ? (
                          <img
                            src={resolveScreenshotSrc(w.screenshotUrl)}
                            alt="Screenshot"
                            onClick={() => setPreviewScreenshotUrl(resolveScreenshotSrc(w.screenshotUrl))}
                            className="w-9 h-9 rounded-lg object-cover border cursor-pointer"
                          />
                        ) : (
                          <span className="text-[10px] text-gray-400">None</span>
                        )}
                      </td>
                      <td className="py-3 px-4">
                        <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-slate-100 text-slate-700">
                          {w.status}
                        </span>
                      </td>
                      <td className="py-3 px-4 text-right">
                        <button
                          onClick={() => setSelectedTx(w)}
                          className="px-3 py-1.5 rounded-xl bg-slate-900 text-white text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer"
                        >
                          <Eye className="w-3 h-3" />
                          <span>View Details</span>
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* RAZORPAY CUSTOMER TRANSACTIONS TAB */}
        {activeTab === 'razorpay' && (
          <div className="bg-white rounded-2xl border border-gray-200/80 shadow-2xs overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs min-w-[640px]">
                <thead className="bg-gray-50/80 text-gray-500 font-bold border-b border-gray-100">
                  <tr>
                    <th className="py-3 px-4">Transaction ID</th>
                    <th className="py-3 px-4">Order ID</th>
                    <th className="py-3 px-4">Customer</th>
                    <th className="py-3 px-4">Amount</th>
                    <th className="py-3 px-4">Status</th>
                    <th className="py-3 px-4">Date</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100 font-medium">
                  {payments.map((p) => (
                    <tr key={p.id} className="hover:bg-gray-50/60 transition">
                      <td className="py-3 px-4 font-mono font-bold text-gray-900">
                        {p.razorpayPaymentId || p.id}
                      </td>
                      <td className="py-3 px-4 font-mono text-gray-600">{p.razorpayOrderId}</td>
                      <td className="py-3 px-4">
                        <div className="font-bold text-gray-900">{p.customerName}</div>
                        <div className="text-[11px] text-gray-400">{p.customerPhone}</div>
                      </td>
                      <td className="py-3 px-4 font-black text-gray-900 text-sm">
                        ₹{p.amount.toLocaleString('en-IN')}
                      </td>
                      <td className="py-3 px-4">
                        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10.5px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">
                          <CheckCircle2 className="w-3 h-3 text-emerald-600" />
                          <span>Captured</span>
                        </span>
                      </td>
                      <td className="py-3 px-4 text-gray-400 text-[11px]">
                        {new Date(p.createdAt).toLocaleString()}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>

      {/* VIEW DETAILS MODAL */}
      {selectedTx && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4">
          <div className="bg-white rounded-t-3xl sm:rounded-2xl max-w-lg w-full p-5 sm:p-6 shadow-2xl border border-gray-100 space-y-4 max-h-[92vh] overflow-y-auto">
            <div className="flex items-center justify-between pb-3 border-b border-gray-100">
              <div>
                <h3 className="text-sm font-black text-gray-900">Transaction Details</h3>
                <p className="text-[11px] text-gray-500 font-mono">
                  TXN: {selectedTx.transactionId || selectedTx.id} &bull; Req #{selectedTx.id}
                </p>
              </div>
              <button
                onClick={() => setSelectedTx(null)}
                className="p-1.5 rounded-lg text-gray-400 hover:text-gray-700"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-3 text-xs">
              <div className="p-3 bg-slate-50 rounded-xl border border-gray-200 space-y-1">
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
              </div>

              <div className="p-3 bg-blue-50/50 rounded-xl border border-blue-100 space-y-1">
                <div className="text-[10px] font-extrabold uppercase text-blue-700 flex items-center gap-1">
                  <Building className="w-3.5 h-3.5" /> Bank Information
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

              <div className="p-3 bg-slate-50 rounded-xl border border-gray-200 space-y-2">
                <div className="flex justify-between">
                  <span className="text-gray-500">Amount:</span>
                  <span className="font-black text-brand-600 text-sm">₹{Number(selectedTx.amount).toLocaleString('en-IN')}</span>
                </div>
                <div>
                  <label className="block text-[10.5px] font-bold text-gray-700 mb-1">Payment Status</label>
                  <select
                    disabled={updatingStatus}
                    value={selectedTx.status}
                    onChange={(e) => handleStatusChange(selectedTx, e.target.value as WithdrawalPaymentStatus)}
                    className="w-full p-2 bg-white border border-gray-200 rounded-xl font-bold text-gray-900"
                  >
                    {PAYMENT_STATUSES.map((st) => (
                      <option key={st} value={st}>
                        {st}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {selectedTx.screenshotUrl ? (
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-[10px] font-extrabold uppercase text-gray-400 flex items-center gap-1">
                      <ImageIcon className="w-3.5 h-3.5" /> Payment Screenshot
                    </span>
                    <button
                      type="button"
                      onClick={() => setPreviewScreenshotUrl(resolveScreenshotSrc(selectedTx.screenshotUrl))}
                      className="text-[11px] font-bold text-brand-600 flex items-center gap-1 hover:underline cursor-pointer"
                    >
                      <span>View Screenshot</span>
                      <ExternalLink className="w-3 h-3" />
                    </button>
                  </div>
                  <img
                    src={resolveScreenshotSrc(selectedTx.screenshotUrl)}
                    alt="Payment Screenshot"
                    onClick={() => setPreviewScreenshotUrl(resolveScreenshotSrc(selectedTx.screenshotUrl))}
                    className="w-full max-h-64 object-contain rounded-xl border border-gray-200 bg-slate-50 cursor-pointer hover:opacity-95"
                  />
                </div>
              ) : (
                <div className="p-3 bg-amber-50 border border-amber-200 rounded-xl text-[11px] text-amber-800">
                  No payment screenshot uploaded.
                </div>
              )}
            </div>

            <button
              onClick={() => setSelectedTx(null)}
              className="w-full py-2.5 bg-slate-900 text-white font-bold rounded-xl text-xs cursor-pointer"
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
