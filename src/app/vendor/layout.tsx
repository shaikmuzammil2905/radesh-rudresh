'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import {
  Home,
  Package,
  ShoppingBag,
  Wallet,
  User,
  Bell,
  Menu,
  X,
  ExternalLink,
  Layers,
  Users,
  LogOut,
  Building2,
} from 'lucide-react';

export default function VendorLayout({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [vendorName, setVendorName] = useState('Rudresh Stores');

  useEffect(() => {
    if (typeof window !== 'undefined') {
      const stored = localStorage.getItem('rr_vendor_session');
      if (stored) {
        try {
          const v = JSON.parse(stored);
          if (v.businessName) setVendorName(v.businessName);
        } catch {}
      }
    }
  }, []);

  // Login & Register pages render full screen without vendor chrome
  if (pathname === '/vendor/login' || pathname === '/vendor/register') {
    return <div className="min-h-screen bg-slate-50">{children}</div>;
  }

  const navItems = [
    { label: 'Home', href: '/vendor', icon: Home },
    { label: 'Products', href: '/vendor/products', icon: Package },
    { label: 'Orders', href: '/vendor/orders', icon: ShoppingBag, badge: '32' },
    { label: 'Inventory', href: '/vendor/inventory', icon: Layers },
    { label: 'Wallet', href: '/vendor/wallet', icon: Wallet },
    { label: 'Workers', href: '/vendor/workers', icon: Users },
    { label: 'Profile', href: '/vendor/profile', icon: User },
  ];

  const mobileBottomNav = [
    { label: 'Home', href: '/vendor', icon: Home },
    { label: 'Products', href: '/vendor/products', icon: Package },
    { label: 'Orders', href: '/vendor/orders', icon: ShoppingBag },
    { label: 'Wallet', href: '/vendor/wallet', icon: Wallet },
    { label: 'Profile', href: '/vendor/profile', icon: User },
  ];

  const handleLogout = () => {
    if (typeof window !== 'undefined') {
      localStorage.removeItem('rr_vendor_session');
    }
    router.push('/vendor/login');
  };

  return (
    <div className="min-h-screen bg-[#F8FAFC] flex flex-col font-sans w-full max-w-full overflow-x-hidden">
      {/* DESKTOP HEADER & TOP NAVIGATION */}
      <header className="sticky top-0 z-30 bg-white border-b border-gray-100 shadow-2xs w-full max-w-full">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-16">
            {/* Left: Brand Monogram & Title */}
            <div className="flex items-center gap-3">
              <Link href="/vendor" className="flex items-center gap-2.5 group">
                <div className="w-9 h-9 rounded-xl bg-gradient-to-tr from-brand-500 via-pink-600 to-rose-500 flex items-center justify-center p-1.5 shadow-md shadow-brand-500/20 group-hover:scale-105 transition-transform">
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
                  <div className="font-black text-xs tracking-wider text-gray-900 uppercase">
                    Radhesh & Rudresh
                  </div>
                  <div className="text-[10px] font-bold tracking-widest text-brand-600 uppercase">
                    Vendor Partner Portal
                  </div>
                </div>
              </Link>
            </div>

            {/* Center Desktop Nav Tabs */}
            <nav className="hidden md:flex items-center gap-1">
              {navItems.map((item) => {
                const Icon = item.icon;
                const isActive =
                  pathname === item.href ||
                  (item.href !== '/vendor' && pathname?.startsWith(item.href));

                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    className={`flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-bold transition ${
                      isActive
                        ? 'bg-brand-500 text-white shadow-xs'
                        : 'text-gray-600 hover:text-gray-900 hover:bg-gray-100'
                    }`}
                  >
                    <Icon className="w-3.5 h-3.5" />
                    <span>{item.label}</span>
                    {item.badge && (
                      <span
                        className={`text-[9.5px] font-bold px-1.5 py-0.2 rounded-full ${
                          isActive
                            ? 'bg-white text-brand-600'
                            : 'bg-brand-50 text-brand-600 border border-brand-200'
                        }`}
                      >
                        {item.badge}
                      </span>
                    )}
                  </Link>
                );
              })}
            </nav>

            {/* Right: Wallet Balance & Actions */}
            <div className="flex items-center gap-3">
              <Link
                href="/vendor/wallet"
                className="hidden sm:flex items-center gap-1.5 px-3 py-1.5 bg-pink-50 border border-pink-200 rounded-xl text-xs font-black text-brand-600 hover:bg-pink-100 transition"
                title="Available Wallet Balance"
              >
                <Wallet className="w-3.5 h-3.5" />
                <span>₹ 4,75,200</span>
              </Link>

              <div className="relative">
                <button
                  className="p-2 text-gray-600 hover:text-gray-900 hover:bg-gray-100 rounded-xl transition relative"
                  aria-label="Notifications"
                >
                  <Bell className="w-4 h-4" />
                  <span className="absolute top-1.5 right-1.5 w-2 h-2 bg-brand-500 rounded-full" />
                </button>
              </div>

              <div className="hidden sm:flex items-center gap-2 pl-2 border-l border-gray-200">
                <div className="w-7 h-7 rounded-full bg-gradient-to-tr from-brand-500 to-pink-500 text-white font-black text-xs flex items-center justify-center">
                  {vendorName.charAt(0)}
                </div>
                <div className="text-left text-xs hidden lg:block">
                  <div className="font-bold text-gray-900 leading-tight truncate max-w-[120px]">
                    {vendorName}
                  </div>
                  <div className="text-[10px] text-emerald-600 font-semibold">Verified Vendor</div>
                </div>
              </div>

              <button
                onClick={handleLogout}
                className="p-2 text-gray-400 hover:text-rose-600 rounded-xl hover:bg-rose-50 transition"
                title="Logout"
              >
                <LogOut className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>
      </header>

      {/* MAIN CONTENT AREA */}
      <main className="flex-1 w-full max-w-7xl mx-auto overflow-x-hidden pb-24 md:pb-8">
        {children}
      </main>

      {/* MOBILE STICKY BOTTOM NAVIGATION BAR matching image copy 25.png */}
      <nav className="fixed bottom-0 left-0 right-0 z-40 bg-white/95 backdrop-blur-md border-t border-gray-200/90 py-1.5 px-3 flex md:hidden items-center justify-around shadow-2xl">
        {mobileBottomNav.map((item) => {
          const Icon = item.icon;
          const isActive =
            pathname === item.href ||
            (item.href !== '/vendor' && pathname?.startsWith(item.href));

          return (
            <Link
              key={item.href}
              href={item.href}
              className={`flex flex-col items-center justify-center py-1 px-3 rounded-xl transition ${
                isActive ? 'text-brand-600 font-bold' : 'text-gray-400 hover:text-gray-700'
              }`}
            >
              <div
                className={`p-1 rounded-xl transition ${
                  isActive ? 'bg-pink-50 text-brand-600 shadow-2xs' : 'text-gray-400'
                }`}
              >
                <Icon className="w-4 h-4" />
              </div>
              <span className="text-[10px] mt-0.5 tracking-tight font-semibold">{item.label}</span>
            </Link>
          );
        })}
      </nav>
    </div>
  );
}
