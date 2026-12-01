'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import {
  Home,
  LayoutDashboard,
  Store,
  Users,
  UserCheck,
  PackageCheck,
  ShoppingBag,
  TrendingUp,
  CheckCircle2,
  FileBarChart2,
  Wallet,
  Settings,
  ExternalLink,
  LogOut,
  Sparkles,
  ShieldAlert,
  Headphones,
  Tag,
  Building2,
  Truck,
  ChevronDown,
  ChevronRight,
  CircleDot,
  X,
} from 'lucide-react';

interface SidebarProps {
  onCloseMobile?: () => void;
  pendingApprovalsCount?: number;
}

export const AdminSidebar: React.FC<SidebarProps> = ({ onCloseMobile, pendingApprovalsCount = 12 }) => {
  const pathname = usePathname();
  const router = useRouter();
  const [orderMenuOpen, setOrderMenuOpen] = useState(true);
  const [newOrdersCount, setNewOrdersCount] = useState(0);

  useEffect(() => {
    async function checkNewOrders() {
      try {
        const res = await fetch('/api/cms/orders');
        if (res.ok) {
          const data = await res.json();
          if (Array.isArray(data.orders)) {
            const placed = data.orders.filter((o: any) => o.status === 'Placed').length;
            setNewOrdersCount(placed);
          }
        }
      } catch {}
    }
    checkNewOrders();
    const interval = setInterval(checkNewOrders, 5000);
    return () => clearInterval(interval);
  }, []);

  // Core Navigation Items matching Reference UI and Scope of Work
  const primaryNav = [
    { label: 'Home / Dashboard', href: '/admin/dashboard', icon: Home },
    { label: 'Vendors', href: '/admin/vendors', icon: Store },
    { label: 'Workers', href: '/admin/workers', icon: Users },
    { label: 'Customers', href: '/admin/customers', icon: UserCheck },
    { label: 'Products', href: '/admin/products', icon: PackageCheck },
    { label: 'Vendor Requests', href: '/admin/vendor-requests', icon: PackageCheck },
    { label: 'Sales', href: '/admin/sales', icon: TrendingUp },
    {
      label: 'Approvals',
      href: '/admin/approvals',
      icon: CheckCircle2,
      badge: pendingApprovalsCount > 0 ? String(pendingApprovalsCount) : undefined,
    },
    { label: 'Reports', href: '/admin/reports', icon: FileBarChart2 },
    { label: 'Vendor Withdrawals', href: '/admin/withdrawals', icon: Wallet },
    { label: 'Settings', href: '/admin/settings', icon: Settings },
  ];

  // Dedicated ORDER MANAGEMENT Sub-Workflow
  const orderSubNav = [
    { label: 'All Orders', href: '/admin/orders?status=all' },
    { label: 'New Orders', href: '/admin/orders?status=Placed', badge: newOrdersCount > 0 ? String(newOrdersCount) : undefined },
    { label: 'Confirmed Orders', href: '/admin/orders?status=Confirmed' },
    { label: 'Preparing Orders', href: '/admin/orders?status=Preparing' },
    { label: 'Ready for Pickup', href: '/admin/orders?status=Ready for Pickup' },
    { label: 'Picked Up', href: '/admin/orders?status=Picked Up' },
    { label: 'Out for Delivery', href: '/admin/orders?status=Out for Delivery' },
    { label: 'Delivered', href: '/admin/orders?status=Delivered' },
    { label: 'Cancelled Orders', href: '/admin/orders?status=Cancelled' },
  ];

  // Additional Operations Tools
  const secondaryNav = [
    { label: 'Offers & Coupons', href: '/admin/offers', icon: Tag },
    { label: 'Support & Tickets', href: '/admin/support', icon: Headphones },
    { label: 'Sub-Admins & Staff', href: '/admin/staff', icon: ShieldAlert },
    { label: 'Homepage CMS', href: '/admin/pages', icon: Sparkles },
  ];

  const handleLogout = async () => {
    try {
      await fetch('/api/auth/logout', { method: 'POST' });
    } catch {}
    router.push('/admin/login');
  };

  return (
    <aside className="w-full lg:w-64 bg-[#0B0F19] text-slate-300 flex flex-col justify-between shrink-0 h-full lg:h-screen max-h-[100dvh] sticky top-0 border-r border-slate-800/80 z-30 select-none shadow-2xl overflow-hidden">
      {/* Brand Header */}
      <div className="flex-1 flex flex-col min-h-0 overflow-hidden">
        <div className="p-3.5 sm:p-4 border-b border-slate-800/80 flex items-center justify-between bg-[#080B12] shrink-0">
          <Link
            href="/admin/dashboard"
            onClick={() => onCloseMobile?.()}
            className="flex items-center gap-2.5 cursor-pointer group min-w-0"
          >
            <div className="w-8 h-8 rounded-xl bg-white border border-slate-700/80 flex items-center justify-center p-1 shadow-sm shrink-0 group-hover:scale-105 transition-transform">
              <img
                src="/assets/brand_monogram_transparent.png"
                alt="Radhesh & Rudresh"
                className="w-full h-full object-contain"
              />
            </div>
            <div className="min-w-0">
              <div className="font-black text-[11px] sm:text-xs tracking-wider text-white uppercase truncate flex items-center gap-1.5">
                <span>RADHESH & RUDRESH</span>
              </div>
              <div className="text-[9px] font-bold tracking-widest text-brand-400 uppercase truncate">
                SUPER ADMIN PANEL
              </div>
            </div>
          </Link>

          {onCloseMobile && (
            <button
              onClick={onCloseMobile}
              className="lg:hidden p-2 text-slate-400 hover:text-white rounded-xl bg-slate-800/90 hover:bg-slate-700 transition cursor-pointer shrink-0 ml-1 active:scale-95"
              aria-label="Close Admin Navigation Menu"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>

        {/* Navigation Menu (Smooth Mobile Scrollable) */}
        <nav className="p-3 space-y-1 overflow-y-auto flex-1 custom-scrollbar overscroll-contain">
          <div className="px-3 pt-2 pb-1.5 text-[10px] font-extrabold uppercase tracking-widest text-slate-400">
            Main Navigation
          </div>
          {primaryNav.map((item) => {
            const Icon = item.icon;
            const isActive =
              pathname === item.href ||
              (item.href !== '/admin/dashboard' && pathname?.startsWith(item.href));

            return (
              <Link
                key={item.href}
                href={item.href}
                onClick={() => onCloseMobile?.()}
                className={`w-full flex items-center justify-between px-3 py-2.5 rounded-xl text-xs font-semibold transition-all group text-left cursor-pointer ${
                  isActive
                    ? 'bg-brand-500 text-white shadow-md shadow-brand-500/25 font-bold'
                    : 'text-slate-300 hover:bg-slate-800/70 hover:text-white'
                }`}
              >
                <div className="flex items-center gap-3">
                  <Icon
                    className={`w-4 h-4 transition-transform group-hover:scale-110 ${
                      isActive ? 'text-white' : 'text-slate-400'
                    }`}
                  />
                  <span>{item.label}</span>
                </div>
                {item.badge && (
                  <span
                    className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                      isActive
                        ? 'bg-white text-brand-600'
                        : 'bg-brand-500/20 text-brand-400 border border-brand-500/40'
                    }`}
                  >
                    {item.badge}
                  </span>
                )}
              </Link>
            );
          })}

          {/* Dedicated ORDER MANAGEMENT Section */}
          <div className="pt-3 pb-1">
            <button
              onClick={() => setOrderMenuOpen(!orderMenuOpen)}
              className="w-full flex items-center justify-between px-3 py-1.5 text-[10px] font-extrabold uppercase tracking-widest text-slate-400 hover:text-white transition cursor-pointer"
            >
              <div className="flex items-center gap-2 text-brand-400">
                <Truck className="w-3.5 h-3.5" />
                <span>ORDER MANAGEMENT</span>
              </div>
              <div className="flex items-center gap-1.5">
                {newOrdersCount > 0 && (
                  <span className="px-1.5 py-0.2 rounded-full text-[9px] font-black bg-rose-500 text-white animate-pulse">
                    {newOrdersCount} NEW
                  </span>
                )}
                {orderMenuOpen ? <ChevronDown className="w-3 h-3" /> : <ChevronRight className="w-3 h-3" />}
              </div>
            </button>

            {orderMenuOpen && (
              <div className="mt-1 space-y-0.5 pl-2 border-l border-slate-800 ml-3">
                {orderSubNav.map((sub) => (
                  <Link
                    key={sub.label}
                    href={sub.href}
                    onClick={() => onCloseMobile?.()}
                    className={`flex items-center justify-between px-2.5 py-1.5 rounded-lg text-[11px] font-medium transition cursor-pointer ${
                      sub.badge
                        ? 'text-rose-400 hover:text-rose-300 font-bold bg-rose-500/10'
                        : 'text-slate-400 hover:text-slate-100 hover:bg-slate-800/40'
                    }`}
                  >
                    <span>{sub.label}</span>
                    {sub.badge && (
                      <span className="px-1.5 py-0.2 bg-rose-500 text-white rounded-full text-[9px] font-black animate-pulse">
                        {sub.badge}
                      </span>
                    )}
                  </Link>
                ))}
              </div>
            )}
          </div>

          <div className="px-3 pt-4 pb-1.5 text-[10px] font-extrabold uppercase tracking-widest text-slate-400">
            Operations & Media
          </div>
          {secondaryNav.map((item) => {
            const Icon = item.icon;
            const isActive = pathname === item.href;
            return (
              <Link
                key={item.href}
                href={item.href}
                onClick={() => onCloseMobile?.()}
                className={`w-full flex items-center gap-3 px-3 py-2 rounded-xl text-xs font-semibold transition-all text-left cursor-pointer ${
                  isActive
                    ? 'bg-slate-800 text-brand-400 font-bold'
                    : 'text-slate-400 hover:bg-slate-800/60 hover:text-slate-200'
                }`}
              >
                <Icon className={`w-4 h-4 ${isActive ? 'text-brand-400' : 'text-slate-400'}`} />
                <span>{item.label}</span>
              </Link>
            );
          })}
        </nav>
      </div>

      {/* Skyline & Footer - Fixed Docked at bottom with safe-area spacing */}
      <div className="p-3 border-t border-slate-800/80 bg-[#080B12] shrink-0 pb-[max(0.85rem,env(safe-area-inset-bottom))]">
        {/* City Skyline Graphic */}
        <div className="mb-2.5 px-2.5 py-1.5 rounded-xl bg-slate-900/80 border border-slate-800 flex items-center justify-between text-[11px]">
          <div className="flex items-center gap-2">
            <Building2 className="w-4 h-4 text-brand-400 shrink-0" />
            <span className="text-slate-300 font-medium truncate">Jaipur HQ & Hubs</span>
          </div>
          <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse shrink-0" title="System Live" />
        </div>

        <div className="flex items-center justify-between gap-1.5 pt-0.5">
          <Link
            href="/"
            target="_blank"
            className="flex-1 flex items-center justify-center gap-1.5 px-3 py-2 bg-slate-800/80 hover:bg-slate-800 text-slate-300 hover:text-white rounded-xl text-xs font-bold transition"
            title="Open Public Customer Marketplace"
          >
            <ExternalLink className="w-3.5 h-3.5" />
            <span>Storefront</span>
          </Link>
          <button
            onClick={handleLogout}
            className="p-2 text-slate-400 hover:text-rose-400 hover:bg-slate-800/80 rounded-xl transition cursor-pointer shrink-0"
            title="Logout"
          >
            <LogOut className="w-4 h-4" />
          </button>
        </div>
      </div>
    </aside>
  );
};
