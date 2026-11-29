'use client';

import React from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
  Home,
  Briefcase,
  Wallet,
  User,
  HardHat,
  LogOut,
  Bell,
  CheckCircle2,
  Settings,
} from 'lucide-react';

export default function WorkerLayout({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();

  // If on login or register, don't show the dashboard shell navigation
  const isAuthPage = pathname === '/worker/login' || pathname === '/worker/register';
  if (isAuthPage) {
    return <div className="w-full min-h-screen bg-white text-gray-900 font-sans">{children}</div>;
  }

  const navItems = [
    { label: 'Home', href: '/worker', icon: Home },
    { label: 'Jobs', href: '/worker/jobs', icon: Briefcase },
    { label: 'Earnings', href: '/worker/earnings', icon: Wallet },
    { label: 'Profile', href: '/worker/profile', icon: User },
  ];

  return (
    <div className="min-h-screen bg-[#F8FAFC] text-slate-800 flex flex-col font-sans">
      {/* Top Header for Desktop & Mobile */}
      <header className="sticky top-0 z-30 bg-white/95 backdrop-blur-md border-b border-gray-200/80 px-4 sm:px-8 py-3 flex items-center justify-between shadow-2xs">
        <div className="flex items-center gap-3">
          <Link href="/worker" className="flex items-center gap-2.5 group">
            <div className="w-9 h-9 rounded-xl bg-white border border-gray-200 flex items-center justify-center p-1 shadow-xs group-hover:scale-105 transition-transform">
              <img
                src="/assets/brand_monogram_transparent.png"
                alt="RR"
                className="w-full h-full object-contain"
              />
            </div>
            <div>
              <div className="text-xs font-black uppercase tracking-wider text-gray-900">
                RADHESH & RUDRESH
              </div>
              <div className="text-[10px] font-bold text-brand-600 uppercase tracking-widest flex items-center gap-1">
                <span>WORKER PANEL</span>
                <span className="inline-block w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse"></span>
              </div>
            </div>
          </Link>
        </div>

        {/* Desktop Navigation Links */}
        <nav className="hidden md:flex items-center gap-1 bg-slate-100 p-1 rounded-xl">
          {navItems.map((item) => {
            const Icon = item.icon;
            const isActive =
              pathname === item.href ||
              (item.href !== '/worker' && pathname?.startsWith(item.href));
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-xs font-bold transition ${
                  isActive
                    ? 'bg-white text-brand-600 shadow-2xs'
                    : 'text-gray-600 hover:text-gray-900 hover:bg-white/60'
                }`}
              >
                <Icon className="w-4 h-4" />
                <span>{item.label}</span>
              </Link>
            );
          })}
        </nav>

        {/* Header Right Worker Status & Actions */}
        <div className="flex items-center gap-2 sm:gap-3">
          <Link
            href="/worker/profile"
            className="flex items-center gap-2 p-1 sm:px-2.5 sm:py-1.5 rounded-xl hover:bg-gray-100 transition"
          >
            <div className="w-8 h-8 rounded-full bg-gradient-to-tr from-brand-600 to-pink-500 text-white font-bold text-xs flex items-center justify-center shadow-xs">
              SR
            </div>
            <div className="hidden sm:block text-left">
              <div className="text-xs font-bold text-gray-900 flex items-center gap-1">
                <span>Srinivas R</span>
                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500" />
              </div>
              <div className="text-[10px] text-gray-500">Master Artisan</div>
            </div>
          </Link>

          <Link
            href="/admin/workers"
            className="hidden sm:inline-flex items-center gap-1 text-[11px] font-bold text-brand-600 bg-pink-50 hover:bg-pink-100 px-2.5 py-1.5 rounded-lg border border-pink-200 transition"
          >
            <span>Admin Sync</span>
          </Link>

          <Link
            href="/worker/login"
            className="p-2 text-gray-400 hover:text-rose-600 hover:bg-rose-50 rounded-xl transition"
            title="Logout"
          >
            <LogOut className="w-4 h-4" />
          </Link>
        </div>
      </header>

      {/* Main Content Workspace */}
      <main className="flex-1 pb-20 md:pb-8 max-w-5xl mx-auto w-full px-3 sm:px-6 pt-4 sm:pt-6">
        {children}
      </main>

      {/* Mobile Sticky Footer Navigation Bar */}
      <nav className="fixed bottom-0 left-0 right-0 z-40 bg-white/95 backdrop-blur-md border-t border-gray-200/90 py-1.5 px-3 flex md:hidden items-center justify-around shadow-2xl">
        {navItems.map((item) => {
          const Icon = item.icon;
          const isActive =
            pathname === item.href ||
            (item.href !== '/worker' && pathname?.startsWith(item.href));

          return (
            <Link
              key={item.href}
              href={item.href}
              className={`flex flex-col items-center justify-center py-1 px-3 rounded-xl transition ${
                isActive ? 'text-brand-600 font-bold' : 'text-gray-500 hover:text-gray-900'
              }`}
            >
              <div
                className={`p-1 rounded-xl transition ${
                  isActive ? 'bg-pink-50 text-brand-600 shadow-2xs' : 'text-gray-500'
                }`}
              >
                <Icon className="w-4 h-4" />
              </div>
              <span className="text-[10px] mt-0.5 tracking-tight font-medium">{item.label}</span>
            </Link>
          );
        })}
      </nav>
    </div>
  );
}
