'use client';

import React, { useState, useEffect } from 'react';
import {
  Wallet,
  ArrowDownLeft,
  ArrowUpRight,
  Clock,
  Calendar,
  Building,
  CheckCircle2,
  X,
  ShieldCheck,
  AlertCircle,
  HelpCircle,
  Upload,
  Eye,
  CreditCard,
  Image as ImageIcon,
  ExternalLink,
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

export default function VendorWalletPage() {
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
  const [withdrawAmount, setWithdrawAmount] = useState('45000');
  const [bankName, setBankName] = useState('HDFC Bank');
  const [accountNumber, setAccountNumber] = useState('');
  const [ifscCode, setIfscCode] = useState('');
  const [paymentMethod, setPaymentMethod] = useState('Debit Card / Bank Payout');
  const [screenshotUrl, setScreenshotUrl] = useState('');
  const [uploadingScreenshot, setUploadingScreenshot] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [formError, setFormError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);

  const [paymentRequests, setPaymentRequests] = useState<WithdrawalRequest[]>([]);
  const [loadingRequests, setLoadingRequests] = useState(true);
  const [selectedRequest, setSelectedRequest] = useState<WithdrawalRequest | null>(null);
  const [previewScreenshotUrl, setPreviewScreenshotUrl] = useState<string | null>(null);

  const [availableBalance, setAvailableBalance] = useState(475200);
  const [pendingSettlements] = useState(128500);
  const [totalEarnings] = useState(1412000);

  const loadVendorPayments = async (vendorId: string) => {
    try {
      setLoadingRequests(true);
      const res = await fetch(`/api/cms/withdrawals?vendorId=${encodeURIComponent(vendorId)}`, {
        cache: 'no-store',
      });
      if (res.ok) {
        const data = await res.json();
        if (data.success && Array.isArray(data.withdrawals)) {
          setPaymentRequests(data.withdrawals);
        }
      }
    } catch (e) {
      console.error('Failed to load vendor payment requests:', e);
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
    loadVendorPayments(current.id);
  }, []);

  const handleScreenshotUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setUploadingScreenshot(true);
    setUploadError(null);
    try {
      const formData = new FormData();
      formData.append('file', file);
      formData.append('folder', 'payment-screenshots');

      const res = await fetch('/api/upload', {
        method: 'POST',
        body: formData,
      });

      const data = await res.json();
      if (res.ok && data.success && data.url) {
        setScreenshotUrl(data.url);
      } else {
        // Fallback: store compressed base64 in database record if S3 upload fails
        const reader = new FileReader();
        reader.onloadend = () => {
          if (typeof reader.result === 'string') {
            setScreenshotUrl(reader.result);
          } else {
            setUploadError(data.message || 'Failed to upload screenshot');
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
          setUploadError('Network error uploading payment screenshot');
        }
      };
      reader.readAsDataURL(file);
    } finally {
      setUploadingScreenshot(false);
    }
  };

  const handleWithdrawSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);

    const amountNum = parseFloat(withdrawAmount);
    if (!bankName.trim()) {
      setFormError('Please enter your Bank Name.');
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
      setFormError('Please enter a valid positive payment amount.');
      return;
    }
    if (amountNum > availableBalance) {
      setFormError('Payment amount exceeds available wallet balance.');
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
          amount: amountNum,
          bankName: bankName.trim(),
          accountNumber: accountNumber.trim(),
          ifsc: ifscCode.trim().toUpperCase(),
          paymentMethod,
          screenshotUrl: screenshotUrl || undefined,
        }),
      });

      const data = await res.json();
      if (!res.ok || !data.success) {
        setFormError(data.message || 'Failed to submit payment request.');
        return;
      }

      setAvailableBalance((prev) => Math.max(0, prev - amountNum));
      setPaymentRequests((prev) => [data.withdrawal, ...prev]);
      setFeedback('✓ Payment request & bank details submitted! Admin can now review your details and screenshot.');
      setModalOpen(false);
      setAccountNumber('');
      setIfscCode('');
      setScreenshotUrl('');
      setTimeout(() => setFeedback(null), 4500);
    } catch (err: any) {
      setFormError(err?.message || 'Error communicating with server');
    } finally {
      setSubmitting(false);
    }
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
      {/* Top Header */}
      <div className="flex items-center justify-between pb-1">
        <div>
          <h1 className="text-lg font-black text-gray-900 tracking-tight">Wallet &amp; Payment Requests</h1>
          <p className="text-xs text-gray-500">Earnings, bank payout requests, and payment screenshot records</p>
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
        <p className="text-[11px] text-pink-100 mt-1">Available for Debit Card / Bank IMPS settlement</p>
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

      {/* Primary Action Button */}
      <div>
        <button
          onClick={() => {
            setFormError(null);
            setModalOpen(true);
          }}
          className="w-full py-3.5 bg-white border border-brand-500 text-brand-600 hover:bg-brand-50 font-black text-xs rounded-2xl shadow-md flex items-center justify-center gap-2 transition active:scale-98 cursor-pointer"
        >
          <CreditCard className="w-4 h-4" />
          <span>Submit Payment / Payout Request</span>
        </button>
      </div>

      {/* Persisted Payment Requests & Transaction History */}
      <div className="bg-white rounded-2xl p-4 sm:p-5 border border-gray-100 shadow-2xs space-y-3">
        <div className="flex items-center justify-between pb-2 border-b border-gray-100">
          <div>
            <h3 className="text-sm font-black text-gray-900">Payment Requests &amp; History</h3>
            <p className="text-[11px] text-gray-400">Bank payout records &amp; uploaded payment screenshots</p>
          </div>
          <button
            onClick={() => loadVendorPayments(vendorSession.id)}
            className="p-2 text-gray-400 hover:text-gray-700 bg-gray-50 border border-gray-200 rounded-xl cursor-pointer"
            title="Refresh"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loadingRequests ? 'animate-spin' : ''}`} />
          </button>
        </div>

        {paymentRequests.length === 0 ? (
          <div className="py-10 text-center text-xs text-gray-400">
            No payment requests submitted yet. Click &ldquo;Submit Payment / Payout Request&rdquo; above to add your bank details and payment screenshot.
          </div>
        ) : (
          <div className="divide-y divide-gray-100">
            {paymentRequests.map((req) => (
              <div key={req.id} className="py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="flex items-start gap-3 min-w-0">
                  {req.screenshotUrl ? (
                    <img
                      src={resolveScreenshotSrc(req.screenshotUrl)}
                      alt="Payment Screenshot"
                      onClick={() => setPreviewScreenshotUrl(resolveScreenshotSrc(req.screenshotUrl))}
                      className="w-12 h-12 rounded-xl object-cover border border-gray-200 shrink-0 cursor-pointer hover:opacity-90"
                    />
                  ) : (
                    <div className="w-12 h-12 rounded-xl bg-rose-50 text-rose-600 flex items-center justify-center shrink-0">
                      <ArrowUpRight className="w-5 h-5" />
                    </div>
                  )}

                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="font-mono text-[10.5px] font-bold text-brand-600">#{req.id}</span>
                      <span
                        className={`text-[9.5px] font-bold px-2 py-0.5 rounded-full border ${getStatusBadgeColor(
                          req.status
                        )}`}
                      >
                        {req.status}
                      </span>
                    </div>
                    <div className="text-xs font-bold text-gray-900 mt-0.5 truncate">
                      {req.bankName} &bull; A/c {req.accountNumber}
                    </div>
                    <div className="text-[10.5px] text-gray-500 font-mono">
                      IFSC: {req.ifsc} &bull; {req.requestedAt}
                    </div>
                  </div>
                </div>

                <div className="flex items-center justify-between sm:justify-end gap-3 shrink-0">
                  <div className="text-left sm:text-right">
                    <div className="text-sm font-black text-gray-900">
                      ₹ {Number(req.amount).toLocaleString('en-IN')}
                    </div>
                    {req.screenshotUrl && (
                      <span className="text-[10px] font-bold text-emerald-600 flex items-center gap-0.5 sm:justify-end">
                        <ImageIcon className="w-3 h-3" /> Screenshot attached
                      </span>
                    )}
                  </div>

                  <button
                    type="button"
                    onClick={() => setSelectedRequest(req)}
                    className="px-3 py-1.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white font-bold text-[11px] flex items-center gap-1 cursor-pointer"
                  >
                    <Eye className="w-3.5 h-3.5" />
                    <span>View Details</span>
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Submit Payment / Payout Request Modal */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4">
          <form
            onSubmit={handleWithdrawSubmit}
            className="bg-white rounded-t-3xl sm:rounded-2xl max-w-md w-full p-5 sm:p-6 shadow-2xl border border-gray-100 space-y-4 max-h-[92vh] overflow-y-auto"
          >
            <div className="flex items-center justify-between pb-3 border-b border-gray-100">
              <h3 className="text-sm font-black text-gray-900 flex items-center gap-2">
                <Building className="w-4 h-4 text-brand-500" />
                <span>Debit Card / Bank Payment Request</span>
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
                <label className="block text-gray-700 font-bold mb-1">Bank Name *</label>
                <input
                  type="text"
                  required
                  value={bankName}
                  onChange={(e) => setBankName(e.target.value)}
                  placeholder="e.g. HDFC Bank, State Bank of India, ICICI Bank"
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

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-gray-700 font-bold mb-1">Payment Amount (₹) *</label>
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
                  <label className="block text-gray-700 font-bold mb-1">Payment Mode</label>
                  <select
                    value={paymentMethod}
                    onChange={(e) => setPaymentMethod(e.target.value)}
                    className="w-full px-3 py-2 border border-gray-200 rounded-xl font-semibold text-gray-900 outline-none focus:border-brand-500"
                  >
                    <option value="Debit Card / Bank Payout">Debit Card / Bank Payout</option>
                    <option value="IMPS / NEFT Transfer">IMPS / NEFT Transfer</option>
                    <option value="RTGS Settlement">RTGS Settlement</option>
                  </select>
                </div>
              </div>

              {/* Payment Screenshot Upload */}
              <div>
                <label className="block text-gray-700 font-bold mb-1">
                  Upload Payment Screenshot (Stored Permanently)
                </label>
                <div className="border-2 border-dashed border-gray-200 rounded-xl p-3 text-center space-y-2 bg-slate-50">
                  <label className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-white border border-gray-200 rounded-xl font-bold text-gray-700 hover:border-brand-500 hover:text-brand-600 cursor-pointer shadow-2xs">
                    <Upload className="w-3.5 h-3.5" />
                    <span>{uploadingScreenshot ? 'Uploading...' : screenshotUrl ? 'Replace Screenshot' : 'Choose Screenshot Image'}</span>
                    <input
                      type="file"
                      accept="image/*"
                      onChange={handleScreenshotUpload}
                      className="hidden"
                    />
                  </label>

                  {uploadError && <p className="text-[11px] text-rose-600 font-bold">{uploadError}</p>}

                  {screenshotUrl && (
                    <div className="pt-1 space-y-1">
                      <img
                        src={screenshotUrl}
                        alt="Uploaded payment screenshot"
                        className="w-24 h-24 object-cover rounded-xl mx-auto border border-emerald-300 shadow-xs"
                      />
                      <span className="text-[10.5px] font-bold text-emerald-700 inline-flex items-center gap-1">
                        <CheckCircle2 className="w-3.5 h-3.5" /> Screenshot uploaded &amp; ready
                      </span>
                    </div>
                  )}
                </div>
              </div>

              <div className="p-2.5 bg-slate-50 rounded-xl text-[11px] text-gray-500 flex items-start gap-1.5">
                <ShieldCheck className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                <span>
                  Your bank details and uploaded screenshot are saved securely to the Admin Transactions &amp; Settlements queue.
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
                disabled={submitting || uploadingScreenshot}
                className="px-5 py-2 bg-brand-500 hover:bg-brand-600 disabled:opacity-50 text-white font-bold rounded-xl text-xs shadow-md shadow-brand-500/20 cursor-pointer"
              >
                {submitting ? 'Submitting...' : 'Submit Request'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Vendor View Details Modal (Shows Bank Info + Persisted Screenshot) */}
      {selectedRequest && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4">
          <div className="bg-white rounded-t-3xl sm:rounded-2xl max-w-md w-full p-5 sm:p-6 shadow-2xl border border-gray-100 space-y-4 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between pb-3 border-b border-gray-100">
              <div>
                <h3 className="text-sm font-black text-gray-900">Payment Request #{selectedRequest.id}</h3>
                <p className="text-[10.5px] text-gray-400 font-mono">TXN: {selectedRequest.transactionId || selectedRequest.id}</p>
              </div>
              <button
                onClick={() => setSelectedRequest(null)}
                className="p-1.5 rounded-lg text-gray-400 hover:text-gray-700 hover:bg-gray-100"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-3 text-xs">
              <div className="p-3 bg-slate-50 rounded-xl border border-gray-200 space-y-1.5">
                <div className="flex justify-between">
                  <span className="text-gray-500">Status:</span>
                  <span className={`font-bold px-2 py-0.5 rounded-full border text-[10px] ${getStatusBadgeColor(selectedRequest.status)}`}>
                    {selectedRequest.status}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-500">Amount:</span>
                  <span className="font-black text-gray-900">₹ {Number(selectedRequest.amount).toLocaleString('en-IN')}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-500">Request Date:</span>
                  <span className="font-semibold text-gray-800">{selectedRequest.requestedAt}</span>
                </div>
              </div>

              <div className="p-3 bg-slate-50 rounded-xl border border-gray-200 space-y-1.5">
                <div className="text-[10px] font-extrabold uppercase text-gray-400">Bank Details</div>
                <div className="flex justify-between">
                  <span className="text-gray-500">Bank Name:</span>
                  <span className="font-bold text-gray-900">{selectedRequest.bankName}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-500">Account Number:</span>
                  <span className="font-mono font-bold text-gray-900">{selectedRequest.accountNumber}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-500">IFSC Code:</span>
                  <span className="font-mono font-bold text-gray-900">{selectedRequest.ifsc}</span>
                </div>
              </div>

              {selectedRequest.screenshotUrl ? (
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-[10px] font-extrabold uppercase text-gray-400">Uploaded Payment Screenshot</span>
                    <button
                      type="button"
                      onClick={() => setPreviewScreenshotUrl(resolveScreenshotSrc(selectedRequest.screenshotUrl))}
                      className="text-[11px] font-bold text-brand-600 flex items-center gap-1 hover:underline cursor-pointer"
                    >
                      <span>View Screenshot</span>
                      <ExternalLink className="w-3 h-3" />
                    </button>
                  </div>
                  <img
                    src={resolveScreenshotSrc(selectedRequest.screenshotUrl)}
                    alt="Payment Screenshot"
                    onClick={() => setPreviewScreenshotUrl(resolveScreenshotSrc(selectedRequest.screenshotUrl))}
                    className="w-full max-h-64 object-contain rounded-xl border border-gray-200 bg-slate-50 cursor-pointer hover:opacity-95"
                  />
                </div>
              ) : (
                <div className="p-3 bg-amber-50 border border-amber-200 rounded-xl text-[11px] text-amber-800">
                  No payment screenshot attached for this request.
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
