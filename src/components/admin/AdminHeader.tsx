'use client';

import React, { useState, useEffect } from 'react';
import {
  Menu,
  Bell,
  Search,
  Cloud,
  CreditCard,
  Building,
  CheckCircle,
  ExternalLink,
  ShieldCheck,
  ChevronDown,
  LogOut,
  Settings,
  User,
  Home,
  Store,
  Users,
  TrendingUp,
} from 'lucide-react';
import Link from 'next/link';
import { useAdmin } from '@/context/AdminContext';
import { getAllPlatformUsers, subscribePlatformUsers, PlatformUser } from '@/lib/authStore';

interface HeaderProps {
  title: string;
  subtitle?: string;
  breadcrumbs?: { label: string; href?: string }[];
  onToggleMobileMenu?: () => void;
  onSearch?: (query: string) => void;
}

export const AdminHeader: React.FC<HeaderProps> = ({
  title,
  subtitle,
  breadcrumbs,
  onToggleMobileMenu,
  onSearch,
}) => {
  const { toggleMobileSidebar } = useAdmin();
  const [searchVal, setSearchVal] = useState('');
  const [showNotifications, setShowNotifications] = useState(false);
  const [showUserMenu, setShowUserMenu] = useState(false);
  const [pendingUsers, setPendingUsers] = useState<PlatformUser[]>([]);
  const [serverNotifs, setServerNotifs] = useState<{ id: string; title: string; time: string; desc: string }[]>([]);
  const [pendingCount, setPendingCount] = useState(0);

  useEffect(() => {
    const syncLocal = () => {
      setPendingUsers(
        getAllPlatformUsers().filter(
          (u) => (u.role === 'vendor' || u.role === 'worker') && u.status === 'pending'
        )
      );
    };
    const fetchServerApprovals = async () => {
      try {
        const res = await fetch('/api/admin/approvals?status=pending&limit=10', { cache: 'no-store' });
        if (res.ok) {
          const data = await res.json();
          if (data.success && data.counts) {
            const totalP =
              (data.counts.pendingVendors || 0) +
              (data.counts.pendingWorkers || 0) +
              (data.counts.pendingProducts || 0);
            setPendingCount(totalP);
            const items: { id: string; title: string; time: string; desc: string }[] = [
              ...(data.vendors || []).slice(0, 4).map((v: any) => ({
                id: v.id,
                title: 'Pending Vendor Approval',
                time: new Date(v.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
                desc: `${v.applicationData?.businessName || v.fullName} (${v.phone || v.email})`,
              })),
              ...(data.workers || []).slice(0, 4).map((w: any) => ({
                id: w.id,
                title: 'Pending Worker Approval',
                time: new Date(w.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
                desc: `${w.fullName} (${w.applicationData?.category || 'Artisan'})`,
              })),
              ...(data.products || []).slice(0, 3).map((p: any) => ({
                id: p.id,
                title: 'Pending Product Review',
                time: 'New',
                desc: `${p.name} by ${p.vendorName || 'Vendor'}`,
              })),
            ];
            setServerNotifs(items);
          }
        }
      } catch {}
    };

    syncLocal();
    fetchServerApprovals();
    const unsubLocal = subscribePlatformUsers(syncLocal);
    let es: EventSource | null = null;
    try {
      es = new EventSource('/api/events?role=admin');
      ['vendor.registered', 'worker.registered', 'product.submitted', 'application:created', 'application:updated'].forEach(
        (ev) => es?.addEventListener(ev, fetchServerApprovals)
      );
    } catch {}

    return () => {
      unsubLocal();
      es?.close();
    };
  }, []);

  const handleToggle = () => {
    if (onToggleMobileMenu) {
      onToggleMobileMenu();
    } else {
      toggleMobileSidebar();
    }
  };

  const notifications =
    serverNotifs.length > 0
      ? serverNotifs
      : pendingUsers.map((u) => ({
          id: u.id,
          title: u.role === 'vendor' ? 'Pending Vendor Approval' : 'Pending Worker Approval',
          time: u.submittedAt,
          desc:
            u.role === 'vendor'
              ? `${u.businessName || u.shopName || u.name} (${u.rawIdentifier}) awaiting KYC approval`
              : `${u.name} (${u.specialty || 'Artisan'}) awaiting verification`,
        }));
  const badgeCount = Math.max(pendingCount, pendingUsers.length);

  return (
    <header className="sticky top-0 z-20 bg-white/95 backdrop-blur-md border-b border-gray-200/80 px-3 sm:px-6 py-2.5 sm:py-3 flex items-center justify-between shadow-2xs">
      {/* Left: Mobile Toggle, Home Button & Breadcrumbs / Title */}
      <div className="flex items-center gap-2 sm:gap-3">
        <button
          onClick={handleToggle}
          className="lg:hidden p-2 -ml-1 text-gray-700 hover:text-brand-500 rounded-lg hover:bg-gray-100 transition cursor-pointer"
          aria-label="Open Admin Navigation Menu"
        >
          <Menu className="w-5 h-5 text-gray-800" />
        </button>

        {/* Quick Direct Home Button */}
        <Link
          href="/admin/dashboard"
          className="flex items-center gap-1.5 px-2.5 py-1.5 bg-slate-100 hover:bg-brand-50 hover:text-brand-600 text-slate-700 rounded-xl text-xs font-bold transition shrink-0"
          title="Admin Home / Dashboard"
        >
          <Home className="w-3.5 h-3.5 text-brand-500" />
          <span className="hidden sm:inline">Home</span>
        </Link>

        <div>
          {/* Breadcrumb with Clickable Admin/Home root link */}
          {breadcrumbs && breadcrumbs.length > 0 ? (
            <div className="flex items-center gap-1.5 text-[11px] font-medium text-gray-400 mb-0.5">
              <Link href="/admin/dashboard" className="hover:text-brand-500 transition font-semibold text-gray-500">
                Admin
              </Link>
              {breadcrumbs.map((b, idx) => (
                <React.Fragment key={idx}>
                  <span>/</span>
                  {b.href ? (
                    <Link href={b.href} className="hover:text-brand-500 transition">
                      {b.label}
                    </Link>
                  ) : (
                    <span className="text-gray-800 font-bold">{b.label}</span>
                  )}
                </React.Fragment>
              ))}
            </div>
          ) : (
            <div className="flex items-center gap-1.5 text-[11px] font-medium text-gray-400 mb-0.5">
              <Link href="/admin/dashboard" className="hover:text-brand-500 transition font-semibold text-gray-500">
                Admin
              </Link>
              <span>/</span>
              <span className="text-gray-800 font-bold">{title}</span>
            </div>
          )}

          <h1 className="text-base sm:text-lg font-black text-gray-900 tracking-tight flex items-center gap-2">
            <span>{title}</span>
          </h1>
        </div>
      </div>

      {/* Quick Navigation Buttons for Vendors, Workers, Sales */}
      <div className="hidden xl:flex items-center gap-1.5 bg-slate-100/80 p-1 rounded-xl text-xs font-bold text-gray-600">
        <Link
          href="/admin/vendors"
          className="flex items-center gap-1.5 px-3 py-1 rounded-lg hover:bg-white hover:text-gray-900 hover:shadow-2xs transition"
        >
          <Store className="w-3.5 h-3.5 text-amber-600" />
          <span>Vendors</span>
        </Link>
        <Link
          href="/admin/workers"
          className="flex items-center gap-1.5 px-3 py-1 rounded-lg hover:bg-white hover:text-gray-900 hover:shadow-2xs transition"
        >
          <Users className="w-3.5 h-3.5 text-purple-600" />
          <span>Workers</span>
        </Link>
        <Link
          href="/admin/sales"
          className="flex items-center gap-1.5 px-3 py-1 rounded-lg hover:bg-white hover:text-gray-900 hover:shadow-2xs transition"
        >
          <TrendingUp className="w-3.5 h-3.5 text-brand-600" />
          <span>Sales</span>
        </Link>
      </div>

      {/* Center: Global Search Bar */}
      <div className="hidden md:flex items-center flex-1 max-w-sm mx-4">
        <div className="relative w-full">
          <Search className="w-4 h-4 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchVal}
            onChange={(e) => {
              setSearchVal(e.target.value);
              onSearch?.(e.target.value);
            }}
            placeholder="Search vendors, products, orders..."
            className="w-full pl-9 pr-14 py-1.5 bg-gray-50/80 border border-gray-200 focus:border-brand-500 focus:bg-white rounded-xl text-xs text-gray-900 placeholder:text-gray-400 outline-none transition shadow-2xs"
          />
          <kbd className="absolute right-2.5 top-1/2 -translate-y-1/2 px-1.5 py-0.5 text-[10px] font-bold text-gray-400 bg-gray-100 border border-gray-200 rounded">
            Ctrl K
          </kbd>
        </div>
      </div>

      {/* Right Actions: S3 Badge, Razorpay, Notification Bell, Super Admin Profile */}
      <div className="flex items-center gap-2 sm:gap-3">
        {/* AWS S3 status badge */}
        <div className="hidden 2xl:flex items-center gap-1.5 px-2.5 py-1 bg-amber-50 border border-amber-200/70 rounded-full text-[11px] font-bold text-amber-800">
          <Cloud className="w-3.5 h-3.5 text-amber-600" />
          <span>S3: rudra-infra</span>
        </div>

        {/* Razorpay status */}
        <div className="hidden lg:flex items-center gap-1.5 px-2.5 py-1 bg-emerald-50 border border-emerald-200/70 rounded-full text-[11px] font-bold text-emerald-800">
          <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" />
          <span>Razorpay Live</span>
        </div>

        {/* Notifications Icon with Badge */}
        <div className="relative">
          <button
            onClick={() => setShowNotifications(!showNotifications)}
            className="relative p-2 text-gray-600 hover:text-gray-900 hover:bg-gray-100 rounded-xl transition"
            aria-label="Notifications"
          >
            <Bell className="w-5 h-5" />
            <span className="absolute top-1 right-1 w-4 h-4 bg-brand-500 text-white text-[10px] font-bold rounded-full flex items-center justify-center shadow-xs">
              {badgeCount}
            </span>
          </button>

          {showNotifications && (
            <div className="absolute right-0 mt-2 w-80 bg-white border border-gray-100 rounded-2xl shadow-xl p-3 z-50 text-xs">
              <div className="flex items-center justify-between pb-2 border-b border-gray-100">
                <span className="font-bold text-gray-900">Notifications</span>
                <span className="text-[10px] text-brand-600 font-bold bg-pink-50 px-2 py-0.5 rounded-full">
                  {badgeCount} Pending
                </span>
              </div>
              <div className="divide-y divide-gray-100 max-h-64 overflow-y-auto">
                {notifications.map((n) => (
                  <div key={n.id} className="py-2.5 hover:bg-gray-50 px-1 rounded-lg transition cursor-pointer">
                    <div className="flex items-center justify-between">
                      <span className="font-bold text-gray-800">{n.title}</span>
                      <span className="text-[10px] text-gray-400">{n.time}</span>
                    </div>
                    <p className="text-[11px] text-gray-500 mt-0.5 leading-snug">{n.desc}</p>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* User Profile Dropdown matching Reference UI */}
        <div className="relative">
          <button
            onClick={() => setShowUserMenu(!showUserMenu)}
            className="flex items-center gap-2 pl-2 border-l border-gray-200 hover:opacity-90 transition text-left cursor-pointer"
          >
            <div className="w-8 h-8 rounded-full bg-gradient-to-tr from-brand-500 to-pink-500 text-white font-black text-xs flex items-center justify-center shadow-xs">
              RR
            </div>
            <div className="hidden sm:block text-left text-xs">
              <div className="font-bold text-gray-900 leading-tight">Super Admin</div>
              <div className="text-[10px] text-gray-400">Head of Operations</div>
            </div>
            <ChevronDown className="w-3.5 h-3.5 text-gray-400 hidden sm:block" />
          </button>

          {showUserMenu && (
            <div className="absolute right-0 mt-2 w-48 bg-white border border-gray-100 rounded-2xl shadow-xl p-2 z-50 text-xs space-y-1">
              <div className="px-3 py-2 border-b border-gray-100">
                <p className="font-bold text-gray-900">Radhesh Rudresh</p>
                <p className="text-[10px] text-gray-500">admin@radheshrudresh.com</p>
              </div>
              <Link
                href="/admin/settings"
                onClick={() => setShowUserMenu(false)}
                className="flex items-center gap-2 px-3 py-2 text-gray-700 hover:bg-gray-50 rounded-xl"
              >
                <Settings className="w-4 h-4 text-gray-400" />
                <span>Platform Settings</span>
              </Link>
              <Link
                href="/admin/staff"
                onClick={() => setShowUserMenu(false)}
                className="flex items-center gap-2 px-3 py-2 text-gray-700 hover:bg-gray-50 rounded-xl"
              >
                <User className="w-4 h-4 text-gray-400" />
                <span>Admin Roles & Staff</span>
              </Link>
              <div className="pt-1 border-t border-gray-100">
                <button
                  onClick={async () => {
                    try {
                      await fetch('/api/auth/logout', { method: 'POST' });
                    } catch {}
                    window.location.href = '/admin/login';
                  }}
                  className="flex items-center gap-2 w-full px-3 py-2 text-rose-600 hover:bg-rose-50 rounded-xl font-semibold text-left"
                >
                  <LogOut className="w-4 h-4 text-rose-500" />
                  <span>Logout</span>
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </header>
  );
};
