'use client';

import React, { useState } from 'react';
import {
  Mail,
  Lock,
  X,
  User,
  ArrowRight,
  CheckCircle2,
  AlertCircle,
  Loader2,
  KeyRound,
  MapPin,
  RefreshCw,
} from 'lucide-react';
import { useApp } from '@/context/AppContext';

export const AuthModal: React.FC = () => {
  const {
    isAuthModalOpen,
    setIsAuthModalOpen,
    loginUser,
    detectedAddress,
    detectingLocation,
    detectCurrentLocation,
    updateDetectedAddress,
  } = useApp();

  const [tab, setTab] = useState<'login' | 'signup' | 'forgot'>('login');
  const [loginMethod, setLoginMethod] = useState<'password' | 'otp'>('password');

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [otpCode, setOtpCode] = useState('');
  const [otpToken, setOtpToken] = useState<string | null>(null);
  const [otpSent, setOtpSent] = useState(false);

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [info, setInfo] = useState<string | null>(null);

  if (!isAuthModalOpen) return null;

  const resetMessages = () => {
    setError(null);
    setInfo(null);
  };

  const handlePasswordLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    resetMessages();
    setLoading(true);
    try {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' },
        body: JSON.stringify({
          identifier: email.trim(),
          password,
          role: 'customer',
          fallbackAddress: detectedAddress,
        }),
      });
      const data = await res.json();
      if (!res.ok || !data.ok || !data.user) {
        setError(data.error || data.message || 'Invalid email or password.');
        return;
      }
      if (data.user.address || detectedAddress) {
        updateDetectedAddress(data.user.address || detectedAddress);
      }
      loginUser(data.user.mobile || data.user.email || email.trim(), data.user.name || 'Customer');
    } catch {
      setError('Unable to sign in. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const handleSendOtp = async () => {
    resetMessages();
    if (!email.trim() || !email.includes('@')) {
      setError('Please enter a valid email address.');
      return;
    }
    setLoading(true);
    try {
      const res = await fetch('/api/auth/otp/send', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: email.trim(),
          purpose: tab === 'signup' ? 'signup' : 'login',
        }),
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        setError(data.message || 'Failed to send OTP email.');
        return;
      }
      setOtpToken(data.otpToken);
      setOtpSent(true);
      setInfo(data.message || 'OTP sent to your email inbox.');
    } catch {
      setError('Network error sending OTP.');
    } finally {
      setLoading(false);
    }
  };

  const handleVerifyOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    resetMessages();
    if (!otpToken || !otpCode.trim()) {
      setError('Please enter the 6-digit OTP sent to your email.');
      return;
    }
    setLoading(true);
    try {
      const res = await fetch('/api/auth/otp/verify', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: email.trim(),
          otpCode: otpCode.trim(),
          otpToken,
          role: 'customer',
          name: name.trim(),
          password: password.trim(),
          address: detectedAddress,
          fallbackAddress: detectedAddress,
        }),
      });
      const data = await res.json();
      if (!res.ok || !data.ok || !data.user) {
        setError(data.message || 'Invalid OTP.');
        return;
      }
      if (data.user.address || detectedAddress) {
        updateDetectedAddress(data.user.address || detectedAddress);
      }
      loginUser(data.user.mobile || data.user.email || email.trim(), data.user.name || 'Customer');
    } catch {
      setError('Unable to verify OTP.');
    } finally {
      setLoading(false);
    }
  };

  const handleForgotPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    resetMessages();
    if (!email.trim() || !email.includes('@')) {
      setError('Please enter your registered email address.');
      return;
    }
    setLoading(true);
    try {
      const res = await fetch('/api/auth/forgot-password', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: email.trim() }),
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        setError(data.message || 'Failed to send reset link.');
        return;
      }
      setInfo(data.message);
    } catch {
      setError('Network error sending reset link.');
    } finally {
      setLoading(false);
    }
  };

  const handleContinueWithGoogle = () => {
    window.location.href = '/api/auth/google';
  };

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/60 backdrop-blur-xs p-0 sm:p-4">
      <div className="bg-white w-full max-w-md rounded-t-3xl sm:rounded-2xl overflow-hidden shadow-2xl p-5 sm:p-6 space-y-4">
        <div className="flex justify-between items-center">
          <div className="flex items-center gap-2">
            <img src="/assets/brand_monogram_transparent.png" alt="Logo" className="h-6 w-auto" />
            <span className="font-bold text-xs uppercase tracking-wider text-brand-500">
              Radhesh &amp; Rudresh
            </span>
          </div>
          <button
            onClick={() => setIsAuthModalOpen(false)}
            className="p-1.5 text-gray-400 hover:text-gray-700 rounded-full"
            aria-label="Close"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Login / Sign Up Tabs */}
        {tab !== 'forgot' && (
          <div className="grid grid-cols-2 bg-slate-100 p-1 rounded-xl text-xs font-bold">
            <button
              type="button"
              onClick={() => {
                setTab('login');
                setOtpSent(false);
                resetMessages();
              }}
              className={`py-2 rounded-lg transition ${
                tab === 'login' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600'
              }`}
            >
              Login
            </button>
            <button
              type="button"
              onClick={() => {
                setTab('signup');
                setOtpSent(false);
                resetMessages();
              }}
              className={`py-2 rounded-lg transition ${
                tab === 'signup' ? 'bg-brand-500 text-white shadow-xs' : 'text-slate-600'
              }`}
            >
              Sign Up
            </button>
          </div>
        )}

        {error && (
          <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-semibold flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        {info && (
          <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-semibold flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 shrink-0" />
            <span>{info}</span>
          </div>
        )}

        {tab === 'forgot' ? (
          <form onSubmit={handleForgotPassword} className="space-y-3">
            <div>
              <h2 className="text-base font-black text-gray-900">Forgot Password</h2>
              <p className="text-xs text-gray-500 mt-0.5">
                Enter your email address to receive a password reset link directly in your inbox.
              </p>
            </div>
            <div>
              <label className="text-[11px] font-semibold text-gray-700 block mb-1">Email Address</label>
              <div className="relative">
                <Mail className="w-4 h-4 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@example.com"
                  className="w-full pl-9 pr-3 py-2.5 text-xs border border-gray-200 rounded-xl outline-none focus:border-brand-500"
                />
              </div>
            </div>
            <button
              type="submit"
              disabled={loading}
              className="w-full py-2.5 bg-brand-500 hover:bg-brand-600 text-white rounded-xl text-xs font-bold flex items-center justify-center gap-2 disabled:opacity-60"
            >
              {loading && <Loader2 className="w-4 h-4 animate-spin" />}
              <span>Send Reset Link</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setTab('login');
                resetMessages();
              }}
              className="w-full text-center text-xs font-semibold text-gray-500 hover:text-gray-800"
            >
              Back to Login
            </button>
          </form>
        ) : (
          <div className="space-y-3.5">
            {/* Continue with Google */}
            <button
              type="button"
              onClick={handleContinueWithGoogle}
              className="w-full py-2.5 px-4 bg-white hover:bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold text-slate-800 flex items-center justify-center gap-2.5 shadow-2xs transition"
            >
              <svg className="w-4 h-4" viewBox="0 0 24 24">
                <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" />
                <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" />
                <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" />
                <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" />
              </svg>
              <span>Continue with Google</span>
            </button>

            <div className="flex items-center gap-2 text-[11px] text-gray-400">
              <div className="h-px bg-gray-200 flex-1" />
              <span>or with Email</span>
              <div className="h-px bg-gray-200 flex-1" />
            </div>

            {tab === 'login' && (
              <div className="flex gap-2 text-[11px] font-bold">
                <button
                  type="button"
                  onClick={() => {
                    setLoginMethod('password');
                    setOtpSent(false);
                    resetMessages();
                  }}
                  className={`flex-1 py-1.5 rounded-lg border ${
                    loginMethod === 'password'
                      ? 'border-brand-500 bg-pink-50 text-brand-700'
                      : 'border-gray-200 text-gray-600'
                  }`}
                >
                  Email &amp; Password
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setLoginMethod('otp');
                    resetMessages();
                  }}
                  className={`flex-1 py-1.5 rounded-lg border ${
                    loginMethod === 'otp'
                      ? 'border-brand-500 bg-pink-50 text-brand-700'
                      : 'border-gray-200 text-gray-600'
                  }`}
                >
                  Email OTP
                </button>
              </div>
            )}

            {tab === 'login' && loginMethod === 'password' ? (
              <form onSubmit={handlePasswordLogin} className="space-y-3">
                <div>
                  <label className="text-[11px] font-semibold text-gray-700 block mb-1">
                    Email Address
                  </label>
                  <div className="relative">
                    <Mail className="w-4 h-4 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2" />
                    <input
                      type="email"
                      required
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="you@example.com"
                      className="w-full pl-9 pr-3 py-2.5 text-xs border border-gray-200 rounded-xl outline-none focus:border-brand-500"
                    />
                  </div>
                </div>

                <div>
                  <div className="flex items-center justify-between mb-1">
                    <label className="text-[11px] font-semibold text-gray-700">Password</label>
                    <button
                      type="button"
                      onClick={() => {
                        setTab('forgot');
                        resetMessages();
                      }}
                      className="text-[11px] font-bold text-brand-600 hover:underline"
                    >
                      Forgot Password?
                    </button>
                  </div>
                  <div className="relative">
                    <Lock className="w-4 h-4 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2" />
                    <input
                      type="password"
                      required
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="Enter your password"
                      className="w-full pl-9 pr-3 py-2.5 text-xs border border-gray-200 rounded-xl outline-none focus:border-brand-500"
                    />
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={loading}
                  className="w-full py-2.5 px-4 bg-brand-500 hover:bg-brand-600 text-white rounded-xl text-xs font-bold flex items-center justify-center gap-2 disabled:opacity-60"
                >
                  {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <ArrowRight className="w-4 h-4" />}
                  <span>Sign In</span>
                </button>
              </form>
            ) : (
              <form onSubmit={handleVerifyOtp} className="space-y-3">
                {tab === 'signup' && (
                  <>
                    <div>
                      <label className="text-[11px] font-semibold text-gray-700 block mb-1">Full Name</label>
                      <div className="relative">
                        <User className="w-4 h-4 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2" />
                        <input
                          type="text"
                          required
                          value={name}
                          onChange={(e) => setName(e.target.value)}
                          placeholder="Enter your full name"
                          className="w-full pl-9 pr-3 py-2 text-xs border border-gray-200 rounded-xl outline-none focus:border-brand-500"
                        />
                      </div>
                    </div>
                    <div>
                      <label className="text-[11px] font-semibold text-gray-700 block mb-1">Create Password</label>
                      <div className="relative">
                        <Lock className="w-4 h-4 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2" />
                        <input
                          type="password"
                          required
                          value={password}
                          onChange={(e) => setPassword(e.target.value)}
                          placeholder="Minimum 6 characters"
                          className="w-full pl-9 pr-3 py-2 text-xs border border-gray-200 rounded-xl outline-none focus:border-brand-500"
                        />
                      </div>
                    </div>
                  </>
                )}

                <div>
                  <label className="text-[11px] font-semibold text-gray-700 block mb-1">Email Address</label>
                  <div className="flex gap-2">
                    <div className="relative flex-1">
                      <Mail className="w-4 h-4 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2" />
                      <input
                        type="email"
                        required
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        placeholder="you@example.com"
                        className="w-full pl-9 pr-3 py-2 text-xs border border-gray-200 rounded-xl outline-none focus:border-brand-500"
                      />
                    </div>
                    <button
                      type="button"
                      disabled={loading}
                      onClick={handleSendOtp}
                      className="px-3 py-2 bg-slate-900 text-white rounded-xl text-xs font-bold shrink-0 disabled:opacity-50"
                    >
                      {otpSent ? 'Resend' : 'Send OTP'}
                    </button>
                  </div>
                </div>

                {otpSent && (
                  <div>
                    <label className="text-[11px] font-semibold text-gray-700 block mb-1">
                      6-Digit Email OTP
                    </label>
                    <div className="relative">
                      <KeyRound className="w-4 h-4 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2" />
                      <input
                        type="text"
                        maxLength={6}
                        required
                        value={otpCode}
                        onChange={(e) => setOtpCode(e.target.value.replace(/\D/g, ''))}
                        placeholder="Enter 6-digit OTP from inbox"
                        className="w-full pl-9 pr-3 py-2.5 text-xs font-mono tracking-widest border border-gray-200 rounded-xl outline-none focus:border-brand-500"
                      />
                    </div>
                    <button
                      type="submit"
                      disabled={loading}
                      className="mt-3 w-full py-2.5 bg-brand-500 hover:bg-brand-600 text-white rounded-xl text-xs font-bold flex items-center justify-center gap-2 disabled:opacity-60"
                    >
                      {loading && <Loader2 className="w-4 h-4 animate-spin" />}
                      <span>{tab === 'signup' ? 'Verify OTP & Create Account' : 'Verify OTP & Login'}</span>
                    </button>
                  </div>
                )}
              </form>
            )}

            {/* Automatic Detected Location Bar at bottom of Login & Sign Up */}
            <div className="pt-3 border-t border-gray-100 space-y-1.5">
              <div className="flex items-center justify-between">
                <span className="text-[10.5px] font-bold uppercase tracking-wider text-emerald-700 flex items-center gap-1">
                  <MapPin className="w-3 h-3" />
                  <span>Automatic Detected Address</span>
                </span>
                <button
                  type="button"
                  onClick={detectCurrentLocation}
                  className="text-[10.5px] font-bold text-brand-500 flex items-center gap-1 hover:underline cursor-pointer"
                >
                  <RefreshCw className={`w-3 h-3 ${detectingLocation ? 'animate-spin' : ''}`} />
                  <span>{detectingLocation ? 'Detecting...' : 'Refresh GPS'}</span>
                </button>
              </div>
              <textarea
                rows={2}
                value={detectedAddress}
                onChange={(e) => updateDetectedAddress(e.target.value)}
                placeholder="Detecting your current location automatically..."
                className="w-full p-2 text-[11px] bg-emerald-50/70 border border-emerald-200 rounded-xl text-gray-800 focus:outline-hidden focus:border-emerald-500"
              />
              <p className="text-[10px] text-gray-500">
                {tab === 'signup'
                  ? 'This address will be saved to your profile and auto-filled at Checkout.'
                  : 'Used to auto-sync your delivery address for Cart & Checkout.'}
              </p>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
