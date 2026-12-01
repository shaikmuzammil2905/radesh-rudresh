'use client';

import React, { useState, useEffect } from 'react';
import {
  Wallet,
  ArrowUpRight,
  Clock,
  Calendar,
  Building,
  CheckCircle2,
  X,
  ShieldCheck,
  AlertCircle,
  HelpCircle,
  Eye,
  Image as ImageIcon,
  RefreshCw,
} from 'lucide-react';
import { WithdrawalRequest } from '@/types';

const resolveScreenshotSrc = (url?: string) => {
  if (!url) return '';
  if (url.startsWith('data:') || url.startsWith('/api/upload')) return url;
  if (url.includes('amazonaws.com/')) {
    return `/api/upload?url=${encodeURIComponent(url)}`;
  }
  return url;
};

export function VendorWithdrawalsView() {
  const [vendorSession, setVendorSession] = useState<{
    id: string;
    businessName?: string;
    name?: string;
    phone?: string;
    email?: string;
  }>({
    id: 'vend-1',
    businessName: 'Rudresh Construction Supplies',
  });

  const [modalOpen, setModalOpen] = useState(false);
  const [withdrawAmount, setWithdrawAmount] = useState('5000');
  const [bankName, setBankName] = useState('HDFC Bank');
  const [accountHolderName, setAccountHolderName] = useState('');
  const [accountNumber, setAccountNumber] = useState('');
  const [ifscCode, setIfscCode] = useState('');
  const [formError, setFormError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);

  const [withdrawals, setWithdrawals] = useState<WithdrawalRequest[]>([]);
  const [loadingRequests, setLoadingRequests] = useState(true);
  const [selectedRequest, setSelectedRequest] = useState<WithdrawalRequest | null>(null);
  const [previewScreenshotUrl, setPreviewScreenshotUrl] = useState<string | null>(null);

  const [availableBalance, setAvailableBalance] = useState(475200);
  const [pendingSettlements] = useState(128500);
  const [totalEarnings] = useState(1412000);

  const loadVendorWithdrawals = async (vendorId: string) => {
    try {
      setLoadingRequests(true);
      const res = await fetch(`/api/cms/withdrawals?vendorId=${encodeURIComponent(vendorId)}`, {
        cache: 'no-store',
      });
      if (res.ok) {
        const data = await res.json();
        if (data.success && Array.isArray(data.withdrawals)) {
          setWithdrawals(data.withdrawals);
          if (selectedRequest) {
            const fresh = data.withdrawals.find((w: WithdrawalRequest) => w.id === selectedRequest.id);
            if (fresh) setSelectedRequest(fresh);
          }
        }
      }
    } catch (e) {
      console.error('Failed to load vendor withdrawals:', e);
    } finally {
      setLoadingRequests(false);
    }
  };

  useEffect(() => {
    let current = {
      id: 'vend-1',
      businessName: 'Rudresh Construction Supplies',
      name: 'Vendor Partner',
      phone: '',
      email: '',
    };
    try {
      const stored = localStorage.getItem('rr_vendor_session');
      if (stored) current = JSON.parse(stored);
    } catch {}
    setVendorSession(current);
    setAccountHolderName(current.businessName || current.name || '');
    loadVendorWithdrawals(current.id);
  }, []);

  const handleWithdrawSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);

    const amountNum = parseFloat(withdrawAmount);
    if (!bankName.trim()) {
      setFormError('Please enter your Bank Name.');
      return;
    }
    if (!accountHolderName.trim()) {
      setFormError('Please enter the Account Holder Name.');
      return;
    }
    if (!accountNumber.trim() || accountNumber.trim().length < 6) {
      setFormError('Please enter a valid Bank Account Number (minimum 6 digits).');
      return;
    }
    if (!/^[A-Za-z]{4}0[A-Za-z0-9]{6}$/.test(ifscCode.trim())) {
      setFormError('Please enter a valid 11-character IFSC Code (e.g. HDFC0001234).');
      return;
    }
    if (!amountNum || amountNum <= 0) {
      setFormError('Please enter a valid positive withdrawal amount.');
      return;
    }
    if (amountNum > availableBalance) {
      setFormError('Withdrawal amount exceeds available balance.');
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch('/api/cms/withdrawals', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          vendorId: vendorSession.id,
          vendorPhone: vendorSession.phone,
          vendorEmail: vendorSession.email,
          beneficiaryName: vendorSession.businessName || vendorSession.name || 'Vendor Partner',
          beneficiaryType: 'Vendor',
          accountHolderName: accountHolderName.trim(),
          amount: amountNum,
          bankName: bankName.trim(),
          accountNumber: accountNumber.trim(),
          ifsc: ifscCode.trim().toUpperCase(),
        }),
      });

      const data = await res.json();
      if (!res.ok || !data.success) {
        setFormError(data.message || 'Failed to submit withdrawal request.');
        return;
      }

      setAvailableBalance((prev) => Math.max(0, prev - amountNum));
      setWithdrawals((prev) => [data.withdrawal, ...prev]);
      setFeedback('✓ Withdrawal request submitted! Admin will review your bank details and upload the payment proof once paid.');
      setModalOpen(false);
      setAccountNumber('');
      setIfscCode('');
      setTimeout(() => setFeedback(null), 5000);
    } catch (err: any) {
      setFormError(err?.message || 'Error communicating with server');
    } finally {
      setSubmitting(false);
    }
  };

  const getTimelineStep = (w: WithdrawalRequest): number => {
    if (w.status === 'Rejected' || w.status === 'Failed') return -1;
    if ((w.status === 'Paid' || w.status === 'Completed' || w.paymentStatus === 'Completed') && w.screenshotUrl) return 5;
    if (w.status === 'Paid' || w.status === 'Completed' || w.paymentStatus === 'Completed') return 4;
    if (w.status === 'Payment Processing' || w.paymentStatus === 'Processing') return 3;
    if (w.status === 'Approved') return 2;
    return 1;
  };

  const getStatusBadgeColor = (status: WithdrawalRequest['status']) => {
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

  return (
    <div className="w-full max-w-full overflow-x-hidden p-3 sm:p-6 lg:p-8 space-y-4 max-w-4xl mx-auto font-sans pb-24">
      {/* Header */}
      <div className="flex items-center justify-between pb-1">
        <div>
          <h1 className="text-lg font-black text-gray-900 tracking-tight">Vendor Withdrawals</h1>
          <p className="text-xs text-gray-500">Request bank payouts and track Admin payment proofs</p>
        </div>
        <button
          onClick={() => alert('Support helpline: contact@radheshrudresh.com')}
          className="text-gray-400 hover:text-gray-600 p-1"
          title="Help & Settlement Rules"
        >
          <HelpCircle className="w-5 h-5" />
        </button>
      </div>

      {feedback && (
        <div className="p-3 bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-bold rounded-xl flex items-center gap-2 animate-in fade-in">
          <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
          <span>{feedback}</span>
        </div>
      )}

      {/* Available Balance Card */}
      <div className="relative overflow-hidden rounded-2xl bg-gradient-to-r from-brand-600 via-pink-600 to-rose-500 p-5 sm:p-6 text-white shadow-xl shadow-brand-500/25">
        <div className="flex items-center gap-3 mb-2">
          <div className="w-9 h-9 rounded-xl bg-white/20 backdrop-blur-md flex items-center justify-center">
            <Wallet className="w-5 h-5 text-white" />
          </div>
          <span className="text-xs font-bold uppercase tracking-wider text-pink-100">
            Available Balance
          </span>
        </div>

        <div className="text-2xl sm:text-3xl font-black tracking-tight">
          ₹ {availableBalance.toLocaleString('en-IN')}
        </div>
        <p className="text-[11px] text-pink-100 mt-1">Available to request bank withdrawal</p>
      </div>

      {/* Sub-Stats Grid */}
      <div className="grid grid-cols-2 gap-3 sm:gap-4">
        <div className="bg-white p-4 rounded-2xl border border-gray-100 shadow-2xs">
          <div className="flex items-center gap-2 mb-1.5">
            <div className="w-7 h-7 rounded-lg bg-amber-50 text-amber-600 flex items-center justify-center">
              <Clock className="w-4 h-4" />
            </div>
            <span className="text-[11px] font-bold text-gray-500">Pending Settlements</span>
          </div>
          <div className="text-base sm:text-lg font-black text-gray-900 tracking-tight">
            ₹ {pendingSettlements.toLocaleString('en-IN')}
          </div>
          <span className="text-[10px] text-gray-400 mt-0.5 block">Held in customer escrow</span>
        </div>

        <div className="bg-white p-4 rounded-2xl border border-gray-100 shadow-2xs">
          <div className="flex items-center gap-2 mb-1.5">
            <div className="w-7 h-7 rounded-lg bg-emerald-50 text-emerald-600 flex items-center justify-center">
              <Calendar className="w-4 h-4" />
            </div>
            <span className="text-[11px] font-bold text-gray-500">Total Earnings</span>
          </div>
          <div className="text-base sm:text-lg font-black text-gray-900 tracking-tight">
            ₹ {totalEarnings.toLocaleString('en-IN')}
          </div>
          <span className="text-[10px] text-emerald-600 font-bold mt-0.5 block">All-time revenue</span>
        </div>
      </div>

      {/* Primary Action: Request Withdrawal */}
      <div>
        <button
          onClick={() => {
            setFormError(null);
            setModalOpen(true);
          }}
          className="w-full py-3.5 bg-white border border-brand-500 text-brand-600 hover:bg-brand-50 font-black text-xs rounded-2xl shadow-md flex items-center justify-center gap-2 transition active:scale-98 cursor-pointer"
        >
          <Building className="w-4 h-4" />
          <span>Request Withdrawal</span>
        </button>
      </div>

      {/* Withdrawal History */}
      <div className="bg-white rounded-2xl p-4 sm:p-5 border border-gray-100 shadow-2xs space-y-3">
        <div className="flex items-center justify-between pb-2 border-b border-gray-100">
          <div>
            <h3 className="text-sm font-black text-gray-900">Withdrawal History</h3>
            <p className="text-[11px] text-gray-400">Track payout status &amp; Admin-uploaded payment screenshots</p>
          </div>
          <button
            onClick={() => loadVendorWithdrawals(vendorSession.id)}
            className="p-2 text-gray-400 hover:text-gray-700 bg-gray-50 border border-gray-200 rounded-xl cursor-pointer"
            title="Refresh"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loadingRequests ? 'animate-spin' : ''}`} />
          </button>
        </div>

        {withdrawals.length === 0 ? (
          <div className="py-10 text-center text-xs text-gray-400">
            No withdrawal requests submitted yet. Click &ldquo;Request Withdrawal&rdquo; above to submit your bank details.
          </div>
        ) : (
          <div className="divide-y divide-gray-100">
            {withdrawals.map((req) => {
              const isPaid = req.status === 'Paid' || req.status === 'Completed' || req.paymentStatus === 'Completed';
              return (
                <div
                  key={req.id}
                  onClick={() => setSelectedRequest(req)}
                  className="py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 cursor-pointer hover:bg-slate-50/70 rounded-xl px-2 transition"
                >
                  <div className="flex items-start gap-3 min-w-0">
                    {req.screenshotUrl ? (
                      <img
                        src={resolveScreenshotSrc(req.screenshotUrl)}
                        alt="Admin Payment Proof"
                        onClick={(e) => {
                          e.stopPropagation();
                          setPreviewScreenshotUrl(resolveScreenshotSrc(req.screenshotUrl));
                        }}
                        className="w-12 h-12 rounded-xl object-cover border border-emerald-200 shrink-0 cursor-pointer"
                      />
                    ) : (
                      <div className="w-12 h-12 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center shrink-0">
                        <ArrowUpRight className="w-5 h-5" />
                      </div>
                    )}

                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className="font-mono text-[10.5px] font-bold text-brand-600">#{req.id}</span>
                        <span className={`text-[9.5px] font-bold px-2 py-0.5 rounded-full border ${getStatusBadgeColor(req.status)}`}>
                          {req.status === 'Pending' ? 'Pending Admin Payment' : req.status}
                        </span>
                        {req.paymentStatus && (
                          <span className="text-[9.5px] font-bold px-2 py-0.5 rounded-full bg-slate-100 text-slate-700">
                            Payment: {req.paymentStatus}
                          </span>
                        )}
                      </div>
                      <div className="text-xs font-bold text-gray-900 mt-0.5 truncate">
                        {req.bankName} &bull; {req.accountHolderName || req.beneficiaryName}
                      </div>
                      <div className="text-[10.5px] text-gray-500 font-mono truncate">
                        A/c {req.accountNumber} &bull; IFSC: {req.ifsc} &bull; {req.requestedAt}
                      </div>
                      {isPaid && req.transactionId && (
                        <div className="text-[10.5px] text-emerald-700 font-mono font-bold mt-0.5">
                          TXN ID: {req.transactionId} &bull; Paid: {req.paymentDate || req.requestedAt}
                        </div>
                      )}
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center justify-between sm:justify-end gap-2 shrink-0">
                    <div className="text-left sm:text-right mr-1">
                      <div className="text-sm font-black text-gray-900">
                        ₹ {Number(req.paidAmount || req.amount).toLocaleString('en-IN')}
                      </div>
                      <div className="text-[10px] text-gray-400">
                        {req.screenshotUrl ? 'Proof uploaded by Admin' : 'Screenshot: Not available yet'}
                      </div>
                    </div>

                    {req.screenshotUrl && (
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          setPreviewScreenshotUrl(resolveScreenshotSrc(req.screenshotUrl));
                        }}
                        className="px-3 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-[11px] flex items-center gap-1 cursor-pointer"
                      >
                        <ImageIcon className="w-3.5 h-3.5" />
                        <span>View Payment Screenshot</span>
                      </button>
                    )}

                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        setSelectedRequest(req);
                      }}
                      className="px-3 py-1.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white font-bold text-[11px] flex items-center gap-1 cursor-pointer"
                    >
                      <Eye className="w-3.5 h-3.5" />
                      <span>Details</span>
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Request Withdrawal Modal (Vendor submits Bank Details ONLY — NO screenshot upload) */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4">
          <form
            onSubmit={handleWithdrawSubmit}
            className="bg-white rounded-t-3xl sm:rounded-2xl max-w-md w-full p-5 sm:p-6 shadow-2xl border border-gray-100 space-y-4 max-h-[92vh] overflow-y-auto"
          >
            <div className="flex items-center justify-between pb-3 border-b border-gray-100">
              <h3 className="text-sm font-black text-gray-900 flex items-center gap-2">
                <Building className="w-4 h-4 text-brand-500" />
                <span>Request Withdrawal</span>
              </h3>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="text-gray-400 hover:text-gray-600 p-1"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {formError && (
              <div className="p-2.5 bg-rose-50 border border-rose-200 rounded-xl text-xs text-rose-700 font-bold flex items-center gap-1.5">
                <AlertCircle className="w-4 h-4 shrink-0" />
                <span>{formError}</span>
              </div>
            )}

            <div className="space-y-3 text-xs">
              <div className="p-3 bg-pink-50 rounded-xl text-brand-700 flex justify-between font-bold">
                <span>Available Balance:</span>
                <span>₹ {availableBalance.toLocaleString('en-IN')}</span>
              </div>

              <div>
                <label className="block text-gray-700 font-bold mb-1">Withdrawal Amount (₹) *</label>
                <input
                  type="number"
                  required
                  min="1"
                  step="0.01"
                  max={availableBalance}
                  value={withdrawAmount}
                  onChange={(e) => setWithdrawAmount(e.target.value)}
                  className="w-full px-3 py-2 border border-gray-200 rounded-xl font-bold text-gray-900 outline-none focus:border-brand-500 text-sm"
                />
              </div>

              <div>
                <label className="block text-gray-700 font-bold mb-1">Bank Name *</label>
                <input
                  type="text"
                  required
                  value={bankName}
                  onChange={(e) => setBankName(e.target.value)}
                  placeholder="e.g. HDFC Bank, SBI, ICICI Bank"
                  className="w-full px-3 py-2 border border-gray-200 rounded-xl font-bold text-gray-900 outline-none focus:border-brand-500"
                />
              </div>

              <div>
                <label className="block text-gray-700 font-bold mb-1">Account Holder Name *</label>
                <input
                  type="text"
                  required
                  value={accountHolderName}
                  onChange={(e) => setAccountHolderName(e.target.value)}
                  placeholder="Full name as per bank account"
                  className="w-full px-3 py-2 border border-gray-200 rounded-xl font-bold text-gray-900 outline-none focus:border-brand-500"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-gray-700 font-bold mb-1">Account Number *</label>
                  <input
                    type="text"
                    required
                    value={accountNumber}
                    onChange={(e) => setAccountNumber(e.target.value)}
                    placeholder="e.g. 50100234894567"
                    className="w-full px-3 py-2 border border-gray-200 rounded-xl font-mono font-bold text-gray-900 outline-none focus:border-brand-500"
                  />
                </div>

                <div>
                  <label className="block text-gray-700 font-bold mb-1">IFSC Code *</label>
                  <input
                    type="text"
                    required
                    maxLength={11}
                    value={ifscCode}
                    onChange={(e) => setIfscCode(e.target.value.toUpperCase())}
                    placeholder="e.g. HDFC0001234"
                    className="w-full px-3 py-2 border border-gray-200 rounded-xl font-mono font-bold text-gray-900 uppercase outline-none focus:border-brand-500"
                  />
                </div>
              </div>

              <div className="p-2.5 bg-slate-50 rounded-xl text-[11px] text-gray-500 flex items-start gap-1.5">
                <ShieldCheck className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                <span>
                  After you submit this request, Admin will review your bank details, transfer the payout, and upload the payment screenshot here.
                </span>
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
                disabled={submitting}
                className="px-5 py-2 bg-brand-500 hover:bg-brand-600 disabled:opacity-50 text-white font-bold rounded-xl text-xs shadow-md shadow-brand-500/20 cursor-pointer"
              >
                {submitting ? 'Submitting...' : 'Request Withdrawal'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Vendor Withdrawal Details Modal (Timeline + Admin Payment Result + Admin Screenshot) */}
      {selectedRequest && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4">
          <div className="bg-white rounded-t-3xl sm:rounded-2xl max-w-md w-full p-5 sm:p-6 shadow-2xl border border-gray-100 space-y-4 max-h-[92vh] overflow-y-auto">
            <div className="flex items-center justify-between pb-3 border-b border-gray-100">
              <div>
                <h3 className="text-sm font-black text-gray-900">Withdrawal Request #{selectedRequest.id}</h3>
                <p className="text-[10.5px] text-gray-400">Requested on {selectedRequest.requestedAt}</p>
              </div>
              <button
                onClick={() => setSelectedRequest(null)}
                className="p-1.5 rounded-lg text-gray-400 hover:text-gray-700 hover:bg-gray-100"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-3 text-xs">
              {/* Summary */}
              <div className="p-3 bg-slate-50 rounded-xl border border-gray-200 space-y-1.5">
                <div className="flex justify-between">
                  <span className="text-gray-500">Withdrawal Status:</span>
                  <span className={`font-bold px-2 py-0.5 rounded-full border text-[10px] ${getStatusBadgeColor(selectedRequest.status)}`}>
                    {selectedRequest.status === 'Pending' ? 'Pending Admin Payment' : selectedRequest.status}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-500">Requested Amount:</span>
                  <span className="font-black text-gray-900">₹ {Number(selectedRequest.amount).toLocaleString('en-IN')}</span>
                </div>
                {selectedRequest.paidAmount && (
                  <div className="flex justify-between">
                    <span className="text-gray-500">Paid Amount:</span>
                    <span className="font-black text-emerald-700">₹ {Number(selectedRequest.paidAmount).toLocaleString('en-IN')}</span>
                  </div>
                )}
                {selectedRequest.paymentDate && (
                  <div className="flex justify-between">
                    <span className="text-gray-500">Payment Date:</span>
                    <span className="font-bold text-gray-900">{selectedRequest.paymentDate}</span>
                  </div>
                )}
                {selectedRequest.transactionId && (
                  <div className="flex justify-between">
                    <span className="text-gray-500">Transaction ID:</span>
                    <span className="font-mono font-bold text-brand-700">{selectedRequest.transactionId}</span>
                  </div>
                )}
                {selectedRequest.adminNotes && (
                  <div className="pt-1 border-t border-gray-200 text-[11px] text-gray-600">
                    <span className="font-bold text-gray-700">Admin Note: </span>
                    {selectedRequest.adminNotes}
                  </div>
                )}
              </div>

              {/* Bank Details */}
              <div className="p-3 bg-slate-50 rounded-xl border border-gray-200 space-y-1">
                <div className="text-[10px] font-extrabold uppercase text-gray-400">Your Bank Details</div>
                <div className="flex justify-between">
                  <span className="text-gray-500">Bank Name:</span>
                  <span className="font-bold text-gray-900">{selectedRequest.bankName}</span>
                </div>
                {selectedRequest.accountHolderName && (
                  <div className="flex justify-between">
                    <span className="text-gray-500">Account Holder:</span>
                    <span className="font-bold text-gray-900">{selectedRequest.accountHolderName}</span>
                  </div>
                )}
                <div className="flex justify-between">
                  <span className="text-gray-500">Account Number:</span>
                  <span className="font-mono font-bold text-gray-900">{selectedRequest.accountNumber}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-500">IFSC Code:</span>
                  <span className="font-mono font-bold text-gray-900">{selectedRequest.ifsc}</span>
                </div>
              </div>

              {/* Vendor Withdrawal Status Timeline */}
              {getTimelineStep(selectedRequest) === -1 ? (
                <div className="p-3 bg-rose-50 border border-rose-200 rounded-xl text-xs font-bold text-rose-700">
                  This withdrawal request was {selectedRequest.status}. {selectedRequest.adminNotes || ''}
                </div>
              ) : (
                <div className="p-3 bg-white rounded-xl border border-gray-200 space-y-2.5">
                  <div className="text-[10px] font-extrabold uppercase text-gray-400">Withdrawal Status Timeline</div>
                  <div className="space-y-2.5 relative pl-5 before:content-[''] before:absolute before:left-2 before:top-1.5 before:bottom-1.5 before:w-0.5 before:bg-slate-200">
                    {[
                      { step: 1, title: 'Withdrawal Requested', desc: 'Vendor submitted withdrawal request.' },
                      { step: 2, title: 'Request Under Review', desc: 'Admin is reviewing the request.' },
                      { step: 3, title: 'Payment Processing', desc: 'Admin is processing the payout.' },
                      { step: 4, title: 'Payment Completed', desc: 'Payment has been successfully made.' },
                      { step: 5, title: 'Screenshot Uploaded', desc: 'Payment proof has been uploaded by Admin.' },
                    ].map((s) => {
                      const curr = getTimelineStep(selectedRequest);
                      const done = curr >= s.step;
                      const active = curr === s.step;
                      return (
                        <div key={s.step} className="relative">
                          <span
                            className={`absolute -left-5 top-0.5 w-3.5 h-3.5 rounded-full border-2 flex items-center justify-center text-[8px] font-black ${
                              done
                                ? 'bg-emerald-500 border-white text-white ring-2 ring-emerald-200'
                                : 'bg-white border-gray-300'
                            } ${active ? 'bg-brand-500 ring-brand-200 scale-110' : ''}`}
                          >
                            {done ? '✓' : ''}
                          </span>
                          <div className={`text-[11px] ${active ? 'font-black text-brand-600' : done ? 'font-bold text-gray-900' : 'text-gray-400'}`}>
                            {s.title}
                          </div>
                          <div className="text-[10px] text-gray-500">{s.desc}</div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* Admin-Uploaded Payment Screenshot */}
              {selectedRequest.screenshotUrl ? (
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-[10px] font-extrabold uppercase text-emerald-700">Admin Payment Proof Screenshot</span>
                    <button
                      type="button"
                      onClick={() => setPreviewScreenshotUrl(resolveScreenshotSrc(selectedRequest.screenshotUrl))}
                      className="text-[11px] font-bold text-brand-600 flex items-center gap-1 hover:underline cursor-pointer"
                    >
                      <ImageIcon className="w-3.5 h-3.5" />
                      <span>View Payment Screenshot</span>
                    </button>
                  </div>
                  <img
                    src={resolveScreenshotSrc(selectedRequest.screenshotUrl)}
                    alt="Admin Payment Screenshot"
                    onClick={() => setPreviewScreenshotUrl(resolveScreenshotSrc(selectedRequest.screenshotUrl))}
                    className="w-full max-h-60 object-contain rounded-xl border border-emerald-200 bg-slate-50 cursor-pointer"
                  />
                </div>
              ) : (
                <div className="p-3 bg-amber-50 border border-amber-200 rounded-xl text-[11px] text-amber-800">
                  <strong>Payment Screenshot:</strong> Not available yet (Admin will upload payment proof after completing payout).
                </div>
              )}
            </div>

            <button
              onClick={() => setSelectedRequest(null)}
              className="w-full py-2.5 bg-slate-900 text-white font-bold rounded-xl text-xs cursor-pointer"
            >
              Close
            </button>
          </div>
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
              <span className="text-xs font-black text-gray-900">Admin Payment Screenshot</span>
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
              alt="Admin Payment Screenshot"
              className="w-full max-h-[75vh] object-contain rounded-xl bg-slate-50"
            />
          </div>
        </div>
      )}
    </div>
  );
}
