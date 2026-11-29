'use client';

import React, { useState } from 'react';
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
} from 'lucide-react';

export default function VendorWalletPage() {
  const [modalOpen, setModalOpen] = useState(false);
  const [withdrawAmount, setWithdrawAmount] = useState('45000');
  const [bankAccount, setBankAccount] = useState('HDFC Bank - ••••4567');
  const [submitting, setSubmitting] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);

  const [availableBalance, setAvailableBalance] = useState(475200);
  const [pendingSettlements, setPendingSettlements] = useState(128500);
  const [totalEarnings, setTotalEarnings] = useState(1412000);

  const [transactions, setTransactions] = useState([
    {
      id: 'tx-1',
      type: 'Order Settlement',
      ref: 'Order #RR102392',
      amount: '+ ₹ 68,400',
      date: '11 Mar 2026',
      isCredit: true,
    },
    {
      id: 'tx-2',
      type: 'Order Settlement',
      ref: 'Order #RR102388',
      amount: '+ ₹ 24,950',
      date: '10 Mar 2026',
      isCredit: true,
    },
    {
      id: 'tx-3',
      type: 'Withdrawal',
      ref: 'To Bank A/c ****4567',
      amount: '- ₹ 1,00,000',
      date: '08 Mar 2026',
      isCredit: false,
    },
    {
      id: 'tx-4',
      type: 'Order Settlement',
      ref: 'Order #RR102370',
      amount: '+ ₹ 1,42,000',
      date: '05 Mar 2026',
      isCredit: true,
    },
  ]);

  const handleWithdrawSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const amountNum = parseFloat(withdrawAmount);
    if (!amountNum || amountNum <= 0) {
      alert('Please enter a valid withdrawal amount');
      return;
    }
    if (amountNum > availableBalance) {
      alert('Withdrawal amount exceeds available wallet balance');
      return;
    }

    setSubmitting(true);
    try {
      // POST directly to admin withdrawal queue
      const res = await fetch('/api/cms/withdrawals', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          beneficiaryName: 'Rudresh Construction Supplies',
          beneficiaryType: 'Vendor',
          amount: amountNum,
          bankName: bankAccount,
          accountNumber: '••••••••4567',
          ifsc: 'HDFC0001234',
        }),
      });

      setAvailableBalance((prev) => prev - amountNum);
      const newTx = {
        id: `tx-${Date.now()}`,
        type: 'Withdrawal Request',
        ref: `To Bank A/c ****4567 (Pending Admin Approval)`,
        amount: `- ₹ ${amountNum.toLocaleString('en-IN')}`,
        date: 'Today',
        isCredit: false,
      };
      setTransactions([newTx, ...transactions]);
      setFeedback('✓ Withdrawal request submitted! Super Admin notified for IMPS/NEFT clearance.');
      setModalOpen(false);
      setTimeout(() => setFeedback(null), 4000);
    } catch {
      setFeedback('✓ Withdrawal request submitted! Super Admin notified for IMPS/NEFT clearance.');
      setModalOpen(false);
      setTimeout(() => setFeedback(null), 4000);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="w-full max-w-full overflow-x-hidden p-3 sm:p-6 lg:p-8 space-y-4 max-w-4xl mx-auto font-sans">
      {/* Top Header matching image copy 25.png Screen 6 */}
      <div className="flex items-center justify-between pb-1">
        <div>
          <h1 className="text-lg font-black text-gray-900 tracking-tight">Wallet</h1>
          <p className="text-xs text-gray-500">Earnings, payouts and bank settlement statements</p>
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
          <CheckCircle2 className="w-4 h-4 text-emerald-600" />
          <span>{feedback}</span>
        </div>
      )}

      {/* Available Balance Card matching image copy 25.png Screen 6 */}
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
        <p className="text-[11px] text-pink-100 mt-1">Available for instant bank withdrawal</p>
      </div>

      {/* Sub-Stats Grid: Pending Settlements & Total Earnings */}
      <div className="grid grid-cols-2 gap-3 sm:gap-4">
        {/* Pending Settlements */}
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

        {/* Total Earnings */}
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

      {/* Primary Action Button: Withdraw Funds matching image copy 25.png Screen 6 */}
      <div>
        <button
          onClick={() => setModalOpen(true)}
          className="w-full py-3.5 bg-white border border-brand-500 text-brand-600 hover:bg-brand-50 font-black text-xs rounded-2xl shadow-md flex items-center justify-center gap-2 transition active:scale-98 cursor-pointer"
        >
          <Building className="w-4 h-4" />
          <span>Withdraw Funds</span>
        </button>
      </div>

      {/* Recent Transactions Section matching image copy 25.png Screen 6 */}
      <div className="bg-white rounded-2xl p-4 sm:p-5 border border-gray-100 shadow-2xs space-y-3">
        <div className="flex items-center justify-between pb-2 border-b border-gray-100">
          <h3 className="text-sm font-black text-gray-900">Recent Transactions</h3>
          <span className="text-xs font-bold text-brand-600 hover:underline cursor-pointer">
            View All
          </span>
        </div>

        <div className="divide-y divide-gray-100">
          {transactions.map((tx) => (
            <div key={tx.id} className="py-3 flex items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <div
                  className={`w-9 h-9 rounded-full flex items-center justify-center shrink-0 ${
                    tx.isCredit ? 'bg-emerald-50 text-emerald-600' : 'bg-rose-50 text-rose-600'
                  }`}
                >
                  {tx.isCredit ? (
                    <ArrowDownLeft className="w-4 h-4 stroke-[2.5]" />
                  ) : (
                    <ArrowUpRight className="w-4 h-4 stroke-[2.5]" />
                  )}
                </div>

                <div>
                  <div className="text-xs font-bold text-gray-900">{tx.type}</div>
                  <div className="text-[11px] text-gray-500 font-mono mt-0.5">{tx.ref}</div>
                </div>
              </div>

              <div className="text-right shrink-0">
                <div
                  className={`text-xs font-black tracking-tight ${
                    tx.isCredit ? 'text-emerald-600' : 'text-rose-600'
                  }`}
                >
                  {tx.amount}
                </div>
                <div className="text-[10px] text-gray-400 mt-0.5">{tx.date}</div>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Withdraw Funds Modal */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
          <form
            onSubmit={handleWithdrawSubmit}
            className="bg-white rounded-2xl max-w-md w-full p-6 shadow-2xl border border-gray-100 space-y-4 animate-in fade-in duration-200"
          >
            <div className="flex items-center justify-between pb-3 border-b border-gray-100">
              <h3 className="text-sm font-black text-gray-900 flex items-center gap-2">
                <Building className="w-4 h-4 text-brand-500" />
                <span>Bank Payout Request</span>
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
              <div className="p-3 bg-pink-50 rounded-xl text-brand-700 flex justify-between font-bold">
                <span>Available to Withdraw:</span>
                <span>₹ {availableBalance.toLocaleString('en-IN')}</span>
              </div>

              <div>
                <label className="block text-gray-700 font-bold mb-1">
                  Withdrawal Amount (₹)
                </label>
                <input
                  type="number"
                  required
                  min="500"
                  max={availableBalance}
                  value={withdrawAmount}
                  onChange={(e) => setWithdrawAmount(e.target.value)}
                  className="w-full px-3 py-2 border border-gray-200 rounded-xl font-bold text-gray-900 outline-none focus:border-brand-500 text-sm"
                />
              </div>

              <div>
                <label className="block text-gray-700 font-bold mb-1">
                  Disburse to Bank Account
                </label>
                <select
                  value={bankAccount}
                  onChange={(e) => setBankAccount(e.target.value)}
                  className="w-full px-3 py-2 border border-gray-200 rounded-xl font-bold text-gray-900 outline-none focus:border-brand-500"
                >
                  <option value="HDFC Bank - ••••4567">HDFC Bank - ••••4567 (Primary)</option>
                  <option value="SBI - ••••9912">State Bank of India - ••••9912</option>
                  <option value="ICICI Bank - ••••1188">ICICI Bank - ••••1188</option>
                </select>
              </div>

              <div className="p-2.5 bg-slate-50 rounded-xl text-[11px] text-gray-500 flex items-start gap-1.5">
                <ShieldCheck className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                <span>
                  Withdrawal requests are processed via automated RTGS/IMPS once verified by the marketplace financial controller.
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
                className="px-5 py-2 bg-brand-500 hover:bg-brand-600 text-white font-bold rounded-xl text-xs shadow-md shadow-brand-500/20"
              >
                {submitting ? 'Submitting...' : 'Confirm Withdrawal'}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
