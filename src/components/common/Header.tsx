'use client';

import React from 'react';
import { Menu, ShoppingBag, ArrowLeft, Heart, PhoneCall, HelpCircle, LogIn, User, MapPin, RefreshCw } from 'lucide-react';
import { useApp } from '@/context/AppContext';
import { ActiveScreen } from '@/types';

interface HeaderProps {
  title?: string;
  showBack?: boolean;
  onBack?: () => void;
  showWishlist?: boolean;
  showCart?: boolean;
  showMenu?: boolean;
  showHelp?: boolean;
  variant?: 'home' | 'standard' | 'minimal';
}

export const Header: React.FC<HeaderProps> = ({
  title,
  showBack = false,
  onBack,
  showWishlist = false,
  showCart = true,
  showMenu = false,
  showHelp = false,
  variant = 'standard'
}) => {
  const {
    cartCount,
    navigateTo,
    goBack,
    wishlist,
    setIsDrawerOpen,
    isLoggedIn,
    userName,
    setIsAuthModalOpen,
    detectedAddress,
    userAddress,
    detectingLocation,
    detectCurrentLocation,
  } = useApp();

  const activeLocationText = userAddress || detectedAddress;

  const handleBack = () => {
    if (onBack) {
      onBack();
    } else {
      goBack();
    }
  };

  if (variant === 'home') {
    return (
      <header className="sticky top-0 z-40 bg-white/95 backdrop-blur-md border-b border-gray-100 shadow-xs">
        <div className="px-4 py-2.5 flex items-center justify-between">
        <button
          onClick={() => setIsDrawerOpen(true)}
          aria-label="Open menu"
          className="p-2 -ml-2 text-gray-800 hover:text-brand-500 rounded-full active:scale-95 transition-all"
        >
          <Menu className="w-6 h-6 stroke-[2.2]" />
        </button>

        {/* Centered Brand Logo from image copy 30.png */}
        <div 
          onClick={() => navigateTo('home')} 
          className="flex flex-col items-center cursor-pointer select-none group"
        >
          <img 
            src="/assets/brand_logo_transparent.png" 
            alt="Radhesh & Rudresh - Infra Developers Pvt. Ltd." 
            className="h-10 w-auto object-contain transition-transform group-hover:scale-105"
          />
        </div>

        {/* Right Actions: Login / User + Cart Button */}
        <div className="flex items-center gap-1.5">
          {isLoggedIn ? (
            <button
              onClick={() => setIsDrawerOpen(true)}
              className="flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-slate-100 text-slate-800 text-[11px] font-bold"
            >
              <User className="w-3.5 h-3.5 text-brand-500" />
              <span className="max-w-[72px] truncate">{userName || 'Account'}</span>
            </button>
          ) : (
            <button
              onClick={() => setIsAuthModalOpen(true)}
              className="flex items-center gap-1 px-3 py-1.5 rounded-xl bg-brand-500 hover:bg-brand-600 text-white text-xs font-bold shadow-xs transition"
            >
              <LogIn className="w-3.5 h-3.5" />
              <span>Login</span>
            </button>
          )}

          <button
            onClick={() => navigateTo('cart')}
            aria-label="View shopping cart"
            className="relative p-2 -mr-1 text-gray-800 hover:text-brand-500 rounded-full active:scale-95 transition-all"
          >
            <ShoppingBag className="w-6 h-6 stroke-[2]" />
            {cartCount > 0 && (
              <span className="absolute top-1 right-1 bg-brand-500 text-white text-[10px] font-bold w-4 h-4 rounded-full flex items-center justify-center shadow-xs animate-scale-in">
                {cartCount}
              </span>
            )}
          </button>
        </div>
        </div>
        <div className="bg-amber-50/90 border-t border-amber-100 px-4 py-1.5 flex items-center justify-between gap-2 text-[11px]">
          <div className="flex items-center gap-1.5 min-w-0">
            <MapPin className="w-3.5 h-3.5 text-amber-700 shrink-0" />
            <span className="font-semibold text-amber-950 truncate">
              {detectingLocation ? 'Detecting your location...' : activeLocationText || 'Tap Auto-Detect for location'}
            </span>
          </div>
          <button
            type="button"
            onClick={detectCurrentLocation}
            className="flex items-center gap-1 text-amber-800 font-bold underline shrink-0 cursor-pointer"
          >
            <RefreshCw className={`w-3 h-3 ${detectingLocation ? 'animate-spin' : ''}`} />
            <span>{detectingLocation ? 'Updating' : 'Auto-Detect'}</span>
          </button>
        </div>
      </header>
    );
  }

  return (
    <header className="sticky top-0 z-40 bg-white/95 backdrop-blur-md border-b border-gray-100 shadow-xs">
      <div className="px-4 py-3 flex items-center justify-between">
      <div className="flex items-center gap-2">
        {showBack && (
          <button
            onClick={handleBack}
            aria-label="Go back"
            className="p-1.5 -ml-1.5 text-gray-800 hover:text-brand-500 rounded-full active:scale-95 transition-all"
          >
            <ArrowLeft className="w-5 h-5 stroke-[2.5]" />
          </button>
        )}
        <h1 className="font-bold text-base text-gray-900 tracking-tight line-clamp-1">
          {title}
        </h1>
      </div>

      <div className="flex items-center gap-1">
        {showWishlist && (
          <button
            onClick={() => navigateTo('products')}
            aria-label="Wishlist"
            className="relative p-2 text-gray-700 hover:text-brand-500 rounded-full active:scale-95 transition-all"
          >
            <Heart className="w-5 h-5 stroke-[2]" />
            {wishlist.length > 0 && (
              <span className="absolute top-1.5 right-1.5 w-2 h-2 rounded-full bg-brand-500" />
            )}
          </button>
        )}

        {showHelp && (
          <button
            onClick={() => navigateTo('support')}
            aria-label="Help & Support"
            className="p-2 text-gray-700 hover:text-brand-500 rounded-full active:scale-95 transition-all"
          >
            <HelpCircle className="w-5 h-5 stroke-[2]" />
          </button>
        )}

        {showCart && (
          <button
            onClick={() => navigateTo('cart')}
            aria-label="Shopping Cart"
            className="relative p-2 text-gray-700 hover:text-brand-500 rounded-full active:scale-95 transition-all"
          >
            <ShoppingBag className="w-5 h-5 stroke-[2]" />
            {cartCount > 0 && (
              <span className="absolute top-1 right-1 bg-brand-500 text-white text-[10px] font-bold w-4 h-4 rounded-full flex items-center justify-center shadow-xs">
                {cartCount}
              </span>
            )}
          </button>
        )}
      </div>
      </div>
      <div className="bg-amber-50/90 border-t border-amber-100 px-4 py-1 flex items-center justify-between gap-2 text-[10.5px]">
        <div className="flex items-center gap-1 min-w-0">
          <MapPin className="w-3 h-3 text-amber-700 shrink-0" />
          <span className="font-medium text-amber-950 truncate">
            {detectingLocation ? 'Detecting location...' : activeLocationText || 'Tap Auto-Detect for location'}
          </span>
        </div>
        <button
          type="button"
          onClick={detectCurrentLocation}
          className="text-amber-800 font-bold underline shrink-0 cursor-pointer"
        >
          {detectingLocation ? 'Updating' : 'Auto-Detect'}
        </button>
      </div>
    </header>
  );
};
