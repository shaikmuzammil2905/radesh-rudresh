'use client';

import React, { useState } from 'react';
import {
  Wallet,
  TrendingUp,
  Clock,
  CheckCircle2,
  Building,
  ArrowUpRight,
  ArrowDownLeft,
  DollarSign,
  AlertCircle,
  Plus,
} from 'lucide-react';

export default function WorkerEarningsPage() {
  const [balance, setBalance] = useState(8500);
  const [totalWithdrawn, setTotalWithdrawn] = useState(28000);
  const [showWithdrawModal, setShowWithdrawModal] = useState(false);
  const [withdrawAmount, setWithdrawAmount] = useState('5000');
  const [payoutStatus, setPayoutStatus] = useState<string | null>(null);

  const [history, setHistory] = useState([
    {
      id: 'WDR-902',
      type: 'Bank Transfer (IMPS)',
      date: '25 Nov 2026',
      amount: 4500,
      status: 'Completed',
      bank: 'SBI - ••••9912',
    },
    {
      id: 'WDR-899',
      type: 'Bank Transfer (IMPS)',
      date: '18 Nov 2026',
      amount: 6000,
      status: 'Completed',
      bank: 'SBI - ••••9912',
    },
    {
      id: 'WDR-891',
      type: 'Bank Transfer (IMPS)',
      date: '10 Nov 2026',
      amount: 5500,
      status: 'Completed',
      bank: 'SBI - ••••9912',
    },
  ]);

  const handleWithdraw = async (e: React.FormEvent) => {
    e.preventDefault();
    const amt = parseFloat(withdrawAmount);
    if (isNaN(amt) || amt <= 0 || amt > balance) {
      alert('Please enter a valid amount within your available balance.');
      return;
    }

    try {
      const res = await fetch('/api/cms/withdrawals', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          beneficiaryName: 'Srinivas R',
          beneficiaryType: 'Worker',
          bankName: 'SBI - ••••9912',
          accountNumber: '••••••••9912',
          ifsc: 'SBIN0001234',
          amount: amt,
        }),
      });

      if (res.ok) {
        setBalance((prev) => prev - amt);
        setHistory([
          {
            id: `WDR-${Date.now().toString().slice(-3)}`,
            type: 'Bank Transfer (Pending)',
            date: 'Just Now',
            amount: amt,
            status: 'Pending',
            bank: 'SBI - ••••9912',
          },
          ...history,
        ]);
        setShowWithdrawModal(false);
        setPayoutStatus('Withdrawal submitted! Admin will disburse payout within 24 hours.');
        setTimeout(() => setPayoutStatus(null), 4000);
      }
    } catch {
      alert('Failed to submit withdrawal request.');
    }
  };

  return (
    <div className="space-y-6">
      {/* Overview Header */}
      <div className="bg-gradient-to-r from-slate-900 to-slate-800 rounded-3xl p-6 sm:p-7 text-white shadow-xl border border-slate-700 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <span className="text-xs font-bold text-slate-400 uppercase tracking-wider block">
              Available Payout Balance
            </span>
            <div className="text-3xl sm:text-4xl font-black text-white mt-1">
              ₹{balance.toLocaleString('en-IN')}
            </div>
            <p className="text-xs text-slate-300 mt-1">
              Direct settlement to State Bank of India (••••9912)
            </p>
          </div>

          <button
            onClick={() => setShowWithdrawModal(true)}
            className="inline-flex items-center justify-center gap-2 px-6 py-3 bg-gradient-to-r from-brand-500 to-pink-600 hover:from-brand-600 hover:to-pink-700 text-white rounded-2xl text-xs font-black shadow-lg shadow-brand-500/25 transition cursor-pointer"
          >
            <ArrowUpRight className="w-4 h-4" />
            <span>Withdraw to Bank</span>
          </button>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 pt-4 border-t border-slate-700/80 text-xs">
          <div>
            <span className="text-slate-400 block text-[10px] font-bold uppercase">
              Total Disbursed
            </span>
            <span className="text-base font-black text-emerald-400">
              ₹{totalWithdrawn.toLocaleString('en-IN')}
            </span>
          </div>
          <div>
            <span className="text-slate-400 block text-[10px] font-bold uppercase">Today&apos;s Wage</span>
            <span className="text-base font-black text-brand-400">₹1,200</span>
          </div>
          <div>
            <span className="text-slate-400 block text-[10px] font-bold uppercase">Bank Account</span>
            <span className="text-base font-bold text-white">SBI (Active)</span>
          </div>
        </div>
      </div>

      {payoutStatus && (
        <div className="bg-emerald-600 text-white text-xs font-bold px-4 py-3 rounded-2xl shadow-lg flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4" />
          <span>{payoutStatus}</span>
        </div>
      )}

      {/* Payout History */}
      <div className="bg-white rounded-3xl p-5 sm:p-6 border border-gray-100 shadow-2xs space-y-4">
        <div className="flex items-center justify-between pb-3 border-b border-gray-100">
          <h3 className="text-sm font-black text-gray-900 uppercase tracking-wider">
            Payout &amp; Settlement History
          </h3>
          <span className="text-xs text-gray-400">{history.length} transactions</span>
        </div>

        <div className="divide-y divide-gray-100">
          {history.map((tx) => (
            <div key={tx.id} className="py-3.5 flex items-center justify-between gap-3 text-xs">
              <div className="flex items-center gap-3">
                <div
                  className={`w-9 h-9 rounded-xl flex items-center justify-center font-bold ${
                    tx.status === 'Completed'
                      ? 'bg-emerald-50 text-emerald-600'
                      : 'bg-amber-50 text-amber-600'
                  }`}
                >
                  <ArrowDownLeft className="w-4 h-4" />
                </div>
                <div>
                  <div className="font-bold text-gray-900">{tx.type}</div>
                  <div className="text-[11px] text-gray-500">
                    {tx.id} &bull; {tx.date} &bull; {tx.bank}
                  </div>
                </div>
              </div>

              <div className="text-right">
                <span className="font-black text-gray-900 text-sm block">
                  ₹{tx.amount.toLocaleString('en-IN')}
                </span>
                <span
                  className={`text-[10px] font-bold ${
                    tx.status === 'Completed' ? 'text-emerald-600' : 'text-amber-600'
                  }`}
                >
                  {tx.status}
                </span>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* WITHDRAW MODAL */}
      {showWithdrawModal && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-3xl max-w-sm w-full p-6 shadow-2xl space-y-4 border border-gray-100 animate-in fade-in zoom-in duration-150">
            <div className="flex items-center justify-between pb-2 border-b border-gray-100">
              <h3 className="font-black text-gray-900 text-sm">Request Bank Payout</h3>
              <button
                onClick={() => setShowWithdrawModal(false)}
                className="text-gray-400 hover:text-gray-600 text-sm font-bold"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleWithdraw} className="space-y-3 text-xs">
              <div className="bg-slate-50 p-3 rounded-2xl">
                <span className="text-[10px] text-gray-400 block font-semibold">DESTINATION BANK</span>
                <span className="font-bold text-gray-900">State Bank of India &bull; ••••9912</span>
                <span className="text-[10px] text-emerald-600 font-bold block mt-0.5">
                  ✓ Verified Payout Account
                </span>
              </div>

              <div>
                <label className="block font-bold text-gray-700 mb-1">
                  Withdrawal Amount (₹)
                </label>
                <input
                  type="number"
                  max={balance}
                  value={withdrawAmount}
                  onChange={(e) => setWithdrawAmount(e.target.value)}
                  className="w-full px-3 py-2.5 bg-slate-50 border border-gray-200 rounded-xl font-black text-base text-gray-900 outline-none"
                />
                <span className="text-[10px] text-gray-500 mt-1 block">
                  Available: ₹{balance.toLocaleString('en-IN')}
                </span>
              </div>

              <div className="flex items-center gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowWithdrawModal(false)}
                  className="w-1/2 py-2.5 bg-gray-100 hover:bg-gray-200 text-gray-700 font-bold rounded-xl text-xs transition"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="w-1/2 py-2.5 bg-brand-500 hover:bg-brand-600 text-white font-bold rounded-xl text-xs transition shadow-md"
                >
                  Confirm Payout
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
