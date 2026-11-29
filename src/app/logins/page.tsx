'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import {
  ShieldCheck,
  Store,
  HardHat,
  Truck,
  User,
  ArrowRight,
  Copy,
  Check,
  ExternalLink,
  ChevronRight,
  KeyRound,
  Sparkles,
  Lock,
} from 'lucide-react';

interface PortalCardProps {
  title: string;
  badge: string;
  badgeColor: string;
  icon: React.ElementType;
  iconBg: string;
  description: string;
  loginUrl: string;
  registerUrl?: string;
  emailOrPhone: string;
  password?: string;
  features: string[];
}

export default function AllLoginsPage() {
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  const copyCreds = (key: string, text: string) => {
    navigator.clipboard.writeText(text);
    setCopiedKey(key);
    setTimeout(() => setCopiedKey(null), 2000);
  };

  const portals: PortalCardProps[] = [
    {
      title: 'Super Admin Portal',
      badge: 'Enterprise HQ',
      badgeColor: 'bg-rose-50 text-rose-700 border-rose-200',
      icon: ShieldCheck,
      iconBg: 'bg-rose-500 text-white',
      description: 'Master operations, vendor approvals, marble catalog, order dispatch, AWS CMS & settlement queues.',
      loginUrl: '/admin/login',
      emailOrPhone: 'admin@radheshrudresh.com',
      password: 'Admin@Rudra2026!',
      features: ['Quarry & Vendor Approvals', 'Live AWS S3 CMS Sync', 'Banking Payout Queue', 'Sales & Commissions'],
    },
    {
      title: 'Vendor Partner Portal',
      badge: 'Suppliers & Stores',
      badgeColor: 'bg-pink-50 text-brand-700 border-pink-200',
      icon: Store,
      iconBg: 'bg-brand-500 text-white',
      description: 'Manage warehouse inventory, low-stock alerts, incoming site orders, staff and bank wallet settlements.',
      loginUrl: '/vendor/login',
      registerUrl: '/vendor/register',
      emailOrPhone: 'rudresh.stores@gmail.com',
      password: 'Vendor@2026!',
      features: ['Product Inventory (248)', 'Low-Stock Alerts', 'Order Confirmation', 'Direct Bank Withdrawals'],
    },
    {
      title: 'Worker & Artisan Panel',
      badge: 'Skilled Craftsmen',
      badgeColor: 'bg-amber-50 text-amber-700 border-amber-200',
      icon: HardHat,
      iconBg: 'bg-amber-500 text-white',
      description: 'Daily construction site assignments, hourly wage pricing (₹350/hr), and bank earnings ledger.',
      loginUrl: '/worker/login',
      registerUrl: '/worker/register',
      emailOrPhone: '+91 98480 12345',
      password: '123456',
      features: ['Today’s Active Job (₹1,200)', 'Hourly Skills & Pricing', 'Client Direct Bookings', 'Fast Bank Transfer'],
    },
    {
      title: 'Logistics & Fleet Driver',
      badge: 'Transporters',
      badgeColor: 'bg-blue-50 text-blue-700 border-blue-200',
      icon: Truck,
      iconBg: 'bg-blue-500 text-white',
      description: 'Heavy crane trucks, 14-wheelers, Tata 407 marble crate logistics, delivery dispatch & site transit.',
      loginUrl: '/partner/login',
      registerUrl: '/partner/register',
      emailOrPhone: '+91 98491 11222',
      password: 'password123',
      features: ['Daily Site Trips', 'Freight Invoicing (₹1.5k - ₹6k)', 'Turn-by-turn Navigation', 'Direct Payouts'],
    },
  ];

  return (
    <div className="min-h-screen bg-[#0B0F19] text-slate-100 font-sans selection:bg-brand-500 selection:text-white py-8 px-4 sm:px-6 lg:px-8">
      {/* Background ambient lighting */}
      <div className="fixed inset-0 pointer-events-none overflow-hidden">
        <div className="absolute top-0 left-1/4 w-96 h-96 bg-brand-500/10 rounded-full blur-3xl" />
        <div className="absolute bottom-0 right-1/4 w-96 h-96 bg-blue-500/10 rounded-full blur-3xl" />
      </div>

      <div className="max-w-6xl mx-auto relative z-10 space-y-8">
        {/* Top Header */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-slate-800/80">
          <Link href="/" className="flex items-center gap-3 group">
            <div className="w-11 h-11 rounded-2xl bg-gradient-to-tr from-brand-500 via-pink-600 to-rose-500 flex items-center justify-center p-2 shadow-lg shadow-brand-500/30 group-hover:scale-105 transition-transform">
              <img
                src="/assets/rr_monogram.png"
                alt="RR"
                className="w-full h-full object-contain filter brightness-200 invert"
                onError={(e) => {
                  (e.currentTarget as HTMLElement).style.display = 'none';
                }}
              />
            </div>
            <div>
              <div className="font-black text-sm tracking-wider text-white uppercase flex items-center gap-2">
                <span>RADHESH &amp; RUDRESH</span>
              </div>
              <div className="text-[10px] font-bold tracking-widest text-brand-400 uppercase">
                ALL PORTAL LOGINS &amp; GATEWAYS
              </div>
            </div>
          </Link>

          <Link
            href="/"
            className="inline-flex items-center gap-1.5 px-4 py-2 bg-slate-800/80 hover:bg-slate-700 border border-slate-700 rounded-xl text-xs font-bold text-slate-300 transition"
          >
            <User className="w-4 h-4 text-brand-400" />
            <span>Open Customer Storefront</span>
          </Link>
        </div>

        {/* Hero Title */}
        <div className="text-center max-w-2xl mx-auto space-y-2">
          <span className="inline-flex items-center gap-1.5 px-3 py-1 bg-brand-500/10 border border-brand-500/20 text-brand-400 rounded-full text-xs font-bold">
            <KeyRound className="w-3.5 h-3.5" />
            <span>Unified Role-Based Authentication</span>
          </span>
          <h1 className="text-2xl sm:text-4xl font-black text-white tracking-tight">
            Select Your Portal to Sign In
          </h1>
          <p className="text-xs sm:text-sm text-slate-400 leading-relaxed">
            Direct access to Super Admin, Vendor Stores, Construction Workers, and Logistics Fleet with verified demo credentials.
          </p>
        </div>

        {/* Portals Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5 sm:gap-6">
          {portals.map((portal) => {
            const Icon = portal.icon;
            return (
              <div
                key={portal.title}
                className="bg-slate-900/90 backdrop-blur-md rounded-3xl p-5 sm:p-6 border border-slate-800 shadow-xl hover:border-slate-700 transition flex flex-col justify-between space-y-4"
              >
                <div className="space-y-3.5">
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-center gap-3">
                      <div
                        className={`w-12 h-12 rounded-2xl ${portal.iconBg} flex items-center justify-center shadow-md shrink-0`}
                      >
                        <Icon className="w-6 h-6" />
                      </div>
                      <div>
                        <h2 className="font-bold text-base sm:text-lg text-white">
                          {portal.title}
                        </h2>
                        <span
                          className={`inline-block mt-0.5 px-2 py-0.5 text-[10px] font-bold rounded-full border ${portal.badgeColor}`}
                        >
                          {portal.badge}
                        </span>
                      </div>
                    </div>
                  </div>

                  <p className="text-xs text-slate-400 leading-relaxed">
                    {portal.description}
                  </p>

                  {/* Highlights */}
                  <div className="grid grid-cols-2 gap-1.5 pt-1 text-[11px] text-slate-300">
                    {portal.features.map((feat) => (
                      <div key={feat} className="flex items-center gap-1.5">
                        <span className="w-1 h-1 rounded-full bg-brand-400 shrink-0" />
                        <span className="truncate">{feat}</span>
                      </div>
                    ))}
                  </div>

                  {/* Quick Credentials Box */}
                  <div className="bg-slate-950/80 rounded-2xl p-3 border border-slate-800/80 space-y-2 text-xs">
                    <div className="flex items-center justify-between text-[11px] text-slate-400 font-bold uppercase tracking-wider">
                      <span>Verified Demo Credentials</span>
                      <button
                        onClick={() =>
                          copyCreds(portal.title, `${portal.emailOrPhone} | ${portal.password}`)
                        }
                        className="text-brand-400 hover:text-brand-300 flex items-center gap-1 text-[10px] font-bold cursor-pointer"
                      >
                        {copiedKey === portal.title ? (
                          <>
                            <Check className="w-3 h-3 text-emerald-400" />
                            <span className="text-emerald-400">Copied!</span>
                          </>
                        ) : (
                          <>
                            <Copy className="w-3 h-3" />
                            <span>Copy</span>
                          </>
                        )}
                      </button>
                    </div>

                    <div className="space-y-1 font-mono text-[11.5px]">
                      <div className="flex items-center justify-between bg-slate-900/60 px-2.5 py-1.5 rounded-lg border border-slate-800">
                        <span className="text-slate-400 font-sans text-[10px]">ID / Email:</span>
                        <span className="text-white font-bold">{portal.emailOrPhone}</span>
                      </div>
                      {portal.password && (
                        <div className="flex items-center justify-between bg-slate-900/60 px-2.5 py-1.5 rounded-lg border border-slate-800">
                          <span className="text-slate-400 font-sans text-[10px]">Password:</span>
                          <span className="text-white font-bold">{portal.password}</span>
                        </div>
                      )}
                    </div>
                  </div>
                </div>

                {/* Action Buttons */}
                <div className="pt-2 flex flex-col sm:flex-row items-center gap-2">
                  <Link
                    href={portal.loginUrl}
                    className="w-full sm:flex-1 py-3 px-4 bg-gradient-to-r from-brand-500 to-pink-600 hover:from-brand-600 hover:to-pink-700 text-white font-black rounded-xl text-xs transition shadow-md shadow-brand-500/25 flex items-center justify-center gap-2 cursor-pointer active:scale-98"
                  >
                    <span>Sign In to {portal.title.split(' ')[0]}</span>
                    <ArrowRight className="w-4 h-4" />
                  </Link>

                  {portal.registerUrl && (
                    <Link
                      href={portal.registerUrl}
                      className="w-full sm:w-auto py-3 px-4 bg-slate-800 hover:bg-slate-700 text-slate-200 font-bold rounded-xl text-xs transition border border-slate-700 text-center cursor-pointer"
                    >
                      Register
                    </Link>
                  )}
                </div>
              </div>
            );
          })}
        </div>

        {/* Customer Storefront Banner */}
        <div className="bg-gradient-to-r from-slate-900 via-slate-800 to-slate-900 rounded-3xl p-5 sm:p-6 border border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-1">
            <span className="text-xs font-bold uppercase text-brand-400 tracking-wider">
              Customer Storefront
            </span>
            <h3 className="text-lg font-black text-white">
              Looking to Buy Marble Slabs or Book Workers?
            </h3>
            <p className="text-xs text-slate-400">
              Browse our complete catalog of Italian Marbles, Granites, Vitrified Tiles and hire on-demand master polishers.
            </p>
          </div>

          <Link
            href="/"
            className="inline-flex items-center justify-center gap-2 px-5 py-3 bg-white text-gray-900 hover:bg-gray-100 font-black rounded-xl text-xs transition shrink-0 shadow-md"
          >
            <span>Open Website</span>
            <ExternalLink className="w-4 h-4" />
          </Link>
        </div>
      </div>
    </div>
  );
}
