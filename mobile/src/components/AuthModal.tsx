import React, { useState } from 'react';
import {
  View,
  Text,
  Modal,
  TouchableOpacity,
  TextInput,
  ScrollView,
  StyleSheet,
  Platform,
  StatusBar as RNStatusBar,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useMobileApp } from '../context/MobileAppContext';
import { AppIcon } from './AppIcons';
import { UserRole } from '../types';

const WORKER_SPECIALTIES = [
  'Italian Marble Laying',
  'Granite Countertop',
  'Vitrified Tile Flooring',
  'Stone Cladding',
];

export const AuthModal: React.FC = () => {
  const {
    authModalOpen,
    setAuthModalOpen,
    loginUser,
    loginWithGoogleNative,
    registerUser,
    apiBaseUrl,
    detectedAddress,
    detectingLocation,
    detectCurrentLocation,
    updateDetectedAddress,
  } = useMobileApp();
  const insets = useSafeAreaInsets();
  const topPad =
    Platform.OS === 'android'
      ? Math.max(insets.top, RNStatusBar.currentHeight || 28)
      : Math.max(insets.top, 12);

  const [mode, setMode] = useState<'login' | 'register' | 'forgot'>('login');
  const [loginMethod, setLoginMethod] = useState<'password' | 'otp'>('password');
  const [otpCode, setOtpCode] = useState('');
  const [otpToken, setOtpToken] = useState<string | null>(null);
  const [otpSent, setOtpSent] = useState(false);
  const [busy, setBusy] = useState(false);
  const [role, setRole] = useState<UserRole>('customer');
  const [emailOrPhone, setEmailOrPhone] = useState('');
  const [password, setPassword] = useState('');

  // Registration fields
  const [name, setName] = useState('');
  const [address, setAddress] = useState(detectedAddress || '');
  const [shopName, setShopName] = useState('');
  const [gstNumber, setGstNumber] = useState('');
  const [specialty, setSpecialty] = useState(WORKER_SPECIALTIES[0]);
  const [experienceYears, setExperienceYears] = useState('5');
  const [ratePerSqFt, setRatePerSqFt] = useState('45');

  const [statusMsg, setStatusMsg] = useState<{ type: 'error' | 'pending' | 'success'; text: string } | null>(null);
  const [pendingSubmitted, setPendingSubmitted] = useState(false);

  const resetForm = () => {
    setStatusMsg(null);
    setPendingSubmitted(false);
    setOtpSent(false);
    setOtpCode('');
    setOtpToken(null);
  };

  const handleSendOtp = async () => {
    const cleanEmail = emailOrPhone.trim().toLowerCase();
    if (!cleanEmail || !cleanEmail.includes('@')) {
      setStatusMsg({ type: 'error', text: 'Please enter a valid email address for OTP.' });
      return;
    }
    setBusy(true);
    setStatusMsg(null);
    try {
      const res = await fetch(`${apiBaseUrl.replace(/\/+$/, '')}/api/auth/otp/send`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: cleanEmail, purpose: 'login' }),
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        setStatusMsg({ type: 'error', text: data.message || 'Failed to send OTP.' });
        return;
      }
      setOtpToken(data.otpToken);
      setOtpSent(true);
      setStatusMsg({ type: 'success', text: data.message || 'OTP sent to your email inbox.' });
    } catch {
      setStatusMsg({ type: 'error', text: 'Unable to send OTP right now.' });
    } finally {
      setBusy(false);
    }
  };

  const handleVerifyOtpLogin = async () => {
    const cleanEmail = emailOrPhone.trim().toLowerCase();
    if (!otpToken || !otpCode.trim()) {
      setStatusMsg({ type: 'error', text: 'Please enter the 6-digit OTP from your email.' });
      return;
    }
    setBusy(true);
    setStatusMsg(null);
    try {
      const res = await fetch(`${apiBaseUrl.replace(/\/+$/, '')}/api/auth/otp/verify`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: cleanEmail, otpCode: otpCode.trim(), otpToken, role }),
      });
      const data = await res.json();
      if (!res.ok || !data.ok || !data.user) {
        setStatusMsg({ type: 'error', text: data.message || 'Invalid OTP.' });
        return;
      }
      setAuthModalOpen(false);
      resetForm();
    } catch {
      setStatusMsg({ type: 'error', text: 'Unable to verify OTP.' });
    } finally {
      setBusy(false);
    }
  };

  const handleForgotPassword = async () => {
    const cleanEmail = emailOrPhone.trim().toLowerCase();
    if (!cleanEmail || !cleanEmail.includes('@')) {
      setStatusMsg({ type: 'error', text: 'Please enter your registered email address.' });
      return;
    }
    setBusy(true);
    setStatusMsg(null);
    try {
      const res = await fetch(`${apiBaseUrl.replace(/\/+$/, '')}/api/auth/forgot-password`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: cleanEmail, role }),
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        setStatusMsg({ type: 'error', text: data.message || 'Failed to send reset link.' });
        return;
      }
      setStatusMsg({ type: 'success', text: data.message });
    } catch {
      setStatusMsg({ type: 'error', text: 'Unable to send reset link.' });
    } finally {
      setBusy(false);
    }
  };

  const handleNativeGoogleLogin = async () => {
    setBusy(true);
    setStatusMsg(null);
    const res = await loginWithGoogleNative(role);
    setBusy(false);
    if (res.success) {
      resetForm();
    } else if (res.notRegistered && res.prefill) {
      if (res.prefill.name) setName(res.prefill.name);
      if (res.prefill.email) setEmailOrPhone(res.prefill.email);
      setMode('register');
      setStatusMsg({ type: 'pending', text: res.message || 'Please complete your registration.' });
    } else {
      setStatusMsg({
        type: res.pendingApproval ? 'pending' : 'error',
        text: res.message || 'Google Sign-In failed.',
      });
    }
  };

  const handleLogin = async () => {
    setStatusMsg(null);
    if (!emailOrPhone.trim() || !password.trim()) {
      setStatusMsg({ type: 'error', text: 'Please enter mobile/email and password.' });
      return;
    }
    const res = await loginUser(emailOrPhone, password, role);
    if (res.success) {
      setStatusMsg(null);
      setAuthModalOpen(false);
      resetForm();
    } else {
      setStatusMsg({
        type: res.pendingApproval ? 'pending' : 'error',
        text: res.message || 'Login failed.',
      });
    }
  };

  const handleRegister = async () => {
    setStatusMsg(null);
    if (!name.trim() || !emailOrPhone.trim() || !password.trim()) {
      setStatusMsg({ type: 'error', text: 'Please fill all required fields.' });
      return;
    }
    if (role === 'vendor' && !shopName.trim()) {
      setStatusMsg({ type: 'error', text: 'Business / Shop Name is required for Vendors.' });
      return;
    }

    const res = await registerUser({
      role,
      name: name.trim(),
      emailOrPhone: emailOrPhone.trim(),
      password: password.trim(),
      address: role === 'customer' ? address.trim() : undefined,
      shopName: role === 'vendor' ? shopName.trim() : undefined,
      gstNumber: role === 'vendor' ? gstNumber.trim() : undefined,
      specialty: role === 'worker' ? specialty : undefined,
      experienceYears: role === 'worker' ? Number(experienceYears) || 3 : undefined,
      ratePerSqFt: role === 'worker' ? Number(ratePerSqFt) || 40 : undefined,
      available: role === 'worker' ? true : undefined,
    });

    if (!res.success) {
      setStatusMsg({ type: 'error', text: res.message || 'Registration failed.' });
      return;
    }

    if (res.pendingApproval) {
      setPendingSubmitted(true);
    } else {
      setAuthModalOpen(false);
      resetForm();
    }
  };

  return (
    <Modal visible={authModalOpen} animationType="slide" onRequestClose={() => setAuthModalOpen(false)}>
      <View style={[styles.container, { paddingTop: topPad }]}>
        {/* Header */}
        <View style={styles.header}>
          <Text style={styles.headerTitle}>
            {mode === 'login' ? 'Sign In to Radhesh & Rudresh' : 'Create Account'}
          </Text>
          <TouchableOpacity
            style={styles.closeBtn}
            onPress={() => {
              setAuthModalOpen(false);
              resetForm();
            }}
          >
            <AppIcon name="close" size={20} color="#0F172A" />
          </TouchableOpacity>
        </View>

        <ScrollView contentContainerStyle={styles.scrollContent}>
          {pendingSubmitted ? (
            <View style={styles.pendingBox}>
              <View style={styles.pendingIcon}>
                <AppIcon name="check" size={28} color="#D97706" />
              </View>
              <Text style={styles.pendingTitle}>Registration Submitted — Pending Admin Approval</Text>
              <Text style={styles.pendingDesc}>
                Your {role === 'vendor' ? 'Vendor' : 'Master Artisan'} profile is under Super Admin
                review. Once approved by Admin, you can log in to access your dedicated dashboard.
              </Text>
              <TouchableOpacity
                style={styles.primaryBtn}
                onPress={() => {
                  setPendingSubmitted(false);
                  setMode('login');
                }}
              >
                <Text style={styles.primaryBtnText}>Back to Login</Text>
              </TouchableOpacity>
            </View>
          ) : (
            <>
              {/* Login / Register Toggle */}
              <View style={styles.modeTabs}>
                <TouchableOpacity
                  onPress={() => {
                    setMode('login');
                    resetForm();
                  }}
                  style={[styles.modeTab, mode === 'login' && styles.modeTabActive]}
                >
                  <Text style={[styles.modeText, mode === 'login' && styles.modeTextActive]}>
                    Login
                  </Text>
                </TouchableOpacity>
                <TouchableOpacity
                  onPress={() => {
                    setMode('register');
                    if (role === 'admin') setRole('customer');
                    resetForm();
                  }}
                  style={[styles.modeTab, mode === 'register' && styles.modeTabActive]}
                >
                  <Text style={[styles.modeText, mode === 'register' && styles.modeTextActive]}>
                    Sign Up
                  </Text>
                </TouchableOpacity>
              </View>

              {/* Role Selector */}
              <Text style={styles.sectionLabel}>Select Role</Text>
              <View style={styles.roleRow}>
                {(mode === 'login'
                  ? (['customer', 'vendor', 'worker', 'admin'] as UserRole[])
                  : (['customer', 'vendor', 'worker'] as UserRole[])
                ).map((r) => {
                  const active = role === r;
                  return (
                    <TouchableOpacity
                      key={r}
                      onPress={() => {
                        setRole(r);
                        setStatusMsg(null);
                      }}
                      style={[styles.roleChip, active && styles.roleChipActive]}
                    >
                      <Text style={[styles.roleChipText, active && styles.roleChipTextActive]}>
                        {r.charAt(0).toUpperCase() + r.slice(1)}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </View>

              {statusMsg && (
                <View
                  style={[
                    styles.alertBox,
                    statusMsg.type === 'pending'
                      ? styles.alertPending
                      : statusMsg.type === 'success'
                      ? { backgroundColor: '#ECFDF5', borderColor: '#10B981' }
                      : styles.alertError,
                  ]}
                >
                  <Text
                    style={[
                      styles.alertText,
                      statusMsg.type === 'pending'
                        ? { color: '#92400E' }
                        : statusMsg.type === 'success'
                        ? { color: '#065F46' }
                        : { color: '#991B1B' },
                    ]}
                  >
                    {statusMsg.text}
                  </Text>
                </View>
              )}

              {/* Form Fields */}
              <View style={styles.card}>
                {mode === 'register' && (
                  <>
                    <Text style={styles.label}>
                      {role === 'vendor' ? 'Owner Full Name *' : 'Full Name *'}
                    </Text>
                    <TextInput
                      value={name}
                      onChangeText={setName}
                      placeholder="Enter your full name"
                      style={styles.input}
                    />
                  </>
                )}

                {mode === 'register' && role === 'vendor' && (
                  <>
                    <Text style={styles.label}>Business / Shop Name *</Text>
                    <TextInput
                      value={shopName}
                      onChangeText={setShopName}
                      placeholder="e.g. Sri Venkateswara Marbles"
                      style={styles.input}
                    />
                    <Text style={styles.label}>GST / Trade License No.</Text>
                    <TextInput
                      value={gstNumber}
                      onChangeText={setGstNumber}
                      placeholder="e.g. 36AAACR1234F1Z8"
                      style={styles.input}
                    />
                  </>
                )}

                {mode === 'register' && role === 'customer' && (
                  <>
                    <Text style={styles.label}>Delivery City / Site Address</Text>
                    <TextInput
                      value={address}
                      onChangeText={setAddress}
                      placeholder="e.g. Banjara Hills, Hyderabad"
                      style={styles.input}
                    />
                  </>
                )}

                {mode === 'register' && role === 'worker' && (
                  <>
                    <Text style={styles.label}>Trade Specialty *</Text>
                    <View style={styles.specWrap}>
                      {WORKER_SPECIALTIES.map((sp) => (
                        <TouchableOpacity
                          key={sp}
                          onPress={() => setSpecialty(sp)}
                          style={[styles.specChip, specialty === sp && styles.specChipActive]}
                        >
                          <Text
                            style={[
                              styles.specChipText,
                              specialty === sp && styles.specChipTextActive,
                            ]}
                          >
                            {sp}
                          </Text>
                        </TouchableOpacity>
                      ))}
                    </View>

                    <View style={{ flexDirection: 'row', gap: 10 }}>
                      <View style={{ flex: 1 }}>
                        <Text style={styles.label}>Experience (Years)</Text>
                        <TextInput
                          value={experienceYears}
                          onChangeText={setExperienceYears}
                          keyboardType="numeric"
                          style={styles.input}
                        />
                      </View>
                      <View style={{ flex: 1 }}>
                        <Text style={styles.label}>Rate / Sq.ft (₹)</Text>
                        <TextInput
                          value={ratePerSqFt}
                          onChangeText={setRatePerSqFt}
                          keyboardType="numeric"
                          style={styles.input}
                        />
                      </View>
                    </View>
                  </>
                )}

                <Text style={styles.label}>Mobile Number or Email *</Text>
                <TextInput
                  value={emailOrPhone}
                  onChangeText={(txt) => {
                    setEmailOrPhone(txt);
                    if (statusMsg) setStatusMsg(null);
                  }}
                  autoCapitalize="none"
                  placeholder={
                    role === 'admin' ? 'admin@radheshrudresh.com' : '9848012345 or email@example.com'
                  }
                  style={styles.input}
                />

                {mode === 'login' && (
                  <>
                    <TouchableOpacity
                      disabled={busy}
                      style={{
                        borderWidth: 1,
                        borderColor: '#CBD5E1',
                        backgroundColor: '#FFFFFF',
                        borderRadius: 12,
                        paddingVertical: 11,
                        alignItems: 'center',
                        opacity: busy ? 0.6 : 1,
                      }}
                      onPress={handleNativeGoogleLogin}
                    >
                      <Text style={{ fontSize: 13, fontWeight: '800', color: '#0F172A' }}>
                        {busy ? 'Signing in with Google...' : 'Continue with Google'}
                      </Text>
                    </TouchableOpacity>

                    <View style={{ flexDirection: 'row', gap: 8, marginTop: 4 }}>
                      <TouchableOpacity
                        onPress={() => {
                          setLoginMethod('password');
                          setOtpSent(false);
                        }}
                        style={{
                          flex: 1,
                          paddingVertical: 7,
                          borderRadius: 8,
                          borderWidth: 1,
                          borderColor: loginMethod === 'password' ? '#EC4899' : '#E2E8F0',
                          backgroundColor: loginMethod === 'password' ? '#FDF2F8' : '#FFFFFF',
                          alignItems: 'center',
                        }}
                      >
                        <Text style={{ fontSize: 11, fontWeight: '800', color: loginMethod === 'password' ? '#BE185D' : '#475569' }}>
                          Email &amp; Password
                        </Text>
                      </TouchableOpacity>
                      <TouchableOpacity
                        onPress={() => setLoginMethod('otp')}
                        style={{
                          flex: 1,
                          paddingVertical: 7,
                          borderRadius: 8,
                          borderWidth: 1,
                          borderColor: loginMethod === 'otp' ? '#EC4899' : '#E2E8F0',
                          backgroundColor: loginMethod === 'otp' ? '#FDF2F8' : '#FFFFFF',
                          alignItems: 'center',
                        }}
                      >
                        <Text style={{ fontSize: 11, fontWeight: '800', color: loginMethod === 'otp' ? '#BE185D' : '#475569' }}>
                          Email OTP
                        </Text>
                      </TouchableOpacity>
                    </View>
                  </>
                )}

                {mode === 'forgot' ? (
                  <>
                    <TouchableOpacity
                      disabled={busy}
                      style={styles.primaryBtn}
                      onPress={handleForgotPassword}
                    >
                      <Text style={styles.primaryBtnText}>
                        {busy ? 'Sending Reset Link...' : 'Send Password Reset Link'}
                      </Text>
                    </TouchableOpacity>
                    <TouchableOpacity
                      onPress={() => {
                        setMode('login');
                        resetForm();
                      }}
                      style={{ alignItems: 'center', paddingVertical: 6 }}
                    >
                      <Text style={{ fontSize: 12, fontWeight: '700', color: '#64748B' }}>
                        Back to Login
                      </Text>
                    </TouchableOpacity>
                  </>
                ) : mode === 'login' && loginMethod === 'otp' ? (
                  <>
                    <TouchableOpacity
                      disabled={busy}
                      style={[styles.primaryBtn, { backgroundColor: '#0F172A' }]}
                      onPress={handleSendOtp}
                    >
                      <Text style={styles.primaryBtnText}>
                        {otpSent ? 'Resend Email OTP' : 'Send Email OTP'}
                      </Text>
                    </TouchableOpacity>
                    {otpSent && (
                      <>
                        <Text style={styles.label}>6-Digit Email OTP *</Text>
                        <TextInput
                          value={otpCode}
                          onChangeText={(t) => setOtpCode(t.replace(/\D/g, ''))}
                          keyboardType="number-pad"
                          maxLength={6}
                          placeholder="Enter 6-digit OTP"
                          style={styles.input}
                        />
                        <TouchableOpacity
                          disabled={busy}
                          style={styles.primaryBtn}
                          onPress={handleVerifyOtpLogin}
                        >
                          <Text style={styles.primaryBtnText}>Verify OTP &amp; Login</Text>
                        </TouchableOpacity>
                      </>
                    )}
                  </>
                ) : (
                  <>
                    <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
                      <Text style={styles.label}>Password *</Text>
                      {mode === 'login' && (
                        <TouchableOpacity
                          onPress={() => {
                            setMode('forgot');
                            setStatusMsg(null);
                          }}
                        >
                          <Text style={{ fontSize: 11, fontWeight: '800', color: '#EC4899' }}>
                            Forgot Password?
                          </Text>
                        </TouchableOpacity>
                      )}
                    </View>
                    <TextInput
                      value={password}
                      onChangeText={(txt) => {
                        setPassword(txt);
                        if (statusMsg) setStatusMsg(null);
                      }}
                      secureTextEntry
                      placeholder="Enter password"
                      style={styles.input}
                    />

                    <TouchableOpacity
                      style={styles.primaryBtn}
                      onPress={mode === 'login' ? handleLogin : handleRegister}
                    >
                      <Text style={styles.primaryBtnText}>
                        {mode === 'login'
                          ? `Login as ${role.charAt(0).toUpperCase() + role.slice(1)}`
                          : `Submit ${role.charAt(0).toUpperCase() + role.slice(1)} Registration`}
                      </Text>
                    </TouchableOpacity>

                    {/* Automatic Detected Location Bar at bottom of Login & Sign Up */}
                    <View
                      style={{
                        marginTop: 12,
                        paddingTop: 12,
                        borderTopWidth: 1,
                        borderTopColor: '#E2E8F0',
                        gap: 6,
                      }}
                    >
                      <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
                        <Text style={{ fontSize: 11, fontWeight: '800', color: '#047857' }}>
                          📍 AUTOMATIC DETECTED ADDRESS
                        </Text>
                        <TouchableOpacity onPress={detectCurrentLocation}>
                          <Text style={{ fontSize: 11, fontWeight: '700', color: '#EC4899', textDecorationLine: 'underline' }}>
                            {detectingLocation ? 'Detecting...' : 'Refresh GPS'}
                          </Text>
                        </TouchableOpacity>
                      </View>
                      <TextInput
                        value={address || detectedAddress}
                        onChangeText={(txt) => {
                          setAddress(txt);
                          updateDetectedAddress(txt);
                        }}
                        multiline
                        placeholder="Detecting your current location automatically..."
                        style={[
                          styles.input,
                          {
                            backgroundColor: '#ECFDF5',
                            borderColor: '#A7F3D0',
                            minHeight: 46,
                            fontSize: 12,
                          },
                        ]}
                      />
                      <Text style={{ fontSize: 10.5, color: '#64748B' }}>
                        {mode === 'register'
                          ? 'Saved automatically to your profile and auto-filled at Checkout.'
                          : 'Used to auto-sync your delivery address for Cart & Checkout.'}
                      </Text>
                    </View>
                  </>
                )}
              </View>
            </>
          )}
        </ScrollView>
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#F8FAFC' },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 16,
    backgroundColor: '#fff',
    borderBottomWidth: 1,
    borderBottomColor: '#E2E8F0',
  },
  headerTitle: { fontSize: 16, fontWeight: '900', color: '#0F172A' },
  closeBtn: {
    width: 36,
    height: 36,
    borderRadius: 10,
    backgroundColor: '#F1F5F9',
    alignItems: 'center',
    justifyContent: 'center',
  },
  scrollContent: { padding: 16, gap: 14, paddingBottom: 40 },
  modeTabs: {
    flexDirection: 'row',
    backgroundColor: '#E2E8F0',
    borderRadius: 12,
    padding: 4,
    gap: 4,
  },
  modeTab: { flex: 1, paddingVertical: 9, borderRadius: 9, alignItems: 'center' },
  modeTabActive: { backgroundColor: '#fff' },
  modeText: { fontSize: 13, fontWeight: '700', color: '#475569' },
  modeTextActive: { color: '#EC4899', fontWeight: '900' },
  sectionLabel: { fontSize: 12, fontWeight: '800', color: '#334155' },
  roleRow: { flexDirection: 'row', gap: 8, flexWrap: 'wrap' },
  roleChip: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 20,
    backgroundColor: '#fff',
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  roleChipActive: { backgroundColor: '#EC4899', borderColor: '#EC4899' },
  roleChipText: { fontSize: 12, fontWeight: '700', color: '#334155' },
  roleChipTextActive: { color: '#fff', fontWeight: '900' },
  alertBox: { padding: 12, borderRadius: 12, borderWidth: 1 },
  alertPending: { backgroundColor: '#FEF3C7', borderColor: '#F59E0B' },
  alertError: { backgroundColor: '#FEE2E2', borderColor: '#EF4444' },
  alertText: { fontSize: 12, fontWeight: '700' },
  card: {
    backgroundColor: '#fff',
    borderRadius: 18,
    padding: 16,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    gap: 10,
  },
  label: { fontSize: 11.5, fontWeight: '800', color: '#334155', marginTop: 2 },
  input: {
    borderWidth: 1,
    borderColor: '#E2E8F0',
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 13,
    fontWeight: '600',
    color: '#0F172A',
    backgroundColor: '#F8FAFC',
  },
  specWrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  specChip: {
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    backgroundColor: '#F8FAFC',
  },
  specChipActive: { backgroundColor: '#FDF2F8', borderColor: '#EC4899' },
  specChipText: { fontSize: 11, fontWeight: '700', color: '#475569' },
  specChipTextActive: { color: '#DB2777' },
  primaryBtn: {
    marginTop: 6,
    backgroundColor: '#EC4899',
    borderRadius: 12,
    paddingVertical: 13,
    alignItems: 'center',
  },
  primaryBtnText: { color: '#fff', fontSize: 13.5, fontWeight: '900' },
  demoCard: {
    backgroundColor: '#fff',
    borderRadius: 16,
    padding: 14,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    gap: 10,
  },
  demoTitle: { fontSize: 12, fontWeight: '800', color: '#475569' },
  demoRow: { flexDirection: 'row', gap: 8 },
  demoBtn: {
    flex: 1,
    backgroundColor: '#0F172A',
    paddingVertical: 9,
    borderRadius: 10,
    alignItems: 'center',
  },
  demoBtnText: { color: '#fff', fontSize: 11, fontWeight: '800' },
  pendingBox: {
    backgroundColor: '#fff',
    borderRadius: 20,
    padding: 24,
    alignItems: 'center',
    gap: 12,
    borderWidth: 1,
    borderColor: '#FDE68A',
  },
  pendingIcon: {
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: '#FEF3C7',
    alignItems: 'center',
    justifyContent: 'center',
  },
  pendingTitle: { fontSize: 16, fontWeight: '900', color: '#0F172A', textAlign: 'center' },
  pendingDesc: { fontSize: 12.5, color: '#475569', textAlign: 'center', lineHeight: 19 },
});
