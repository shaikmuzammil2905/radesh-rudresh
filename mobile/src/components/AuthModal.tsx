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
  const { authModalOpen, setAuthModalOpen, loginUser, registerUser } = useMobileApp();
  const insets = useSafeAreaInsets();
  const topPad =
    Platform.OS === 'android'
      ? Math.max(insets.top, RNStatusBar.currentHeight || 28)
      : Math.max(insets.top, 12);

  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [role, setRole] = useState<UserRole>('customer');
  const [emailOrPhone, setEmailOrPhone] = useState('');
  const [password, setPassword] = useState('');

  // Registration fields
  const [name, setName] = useState('');
  const [address, setAddress] = useState('');
  const [shopName, setShopName] = useState('');
  const [gstNumber, setGstNumber] = useState('');
  const [specialty, setSpecialty] = useState(WORKER_SPECIALTIES[0]);
  const [experienceYears, setExperienceYears] = useState('5');
  const [ratePerSqFt, setRatePerSqFt] = useState('45');

  const [statusMsg, setStatusMsg] = useState<{ type: 'error' | 'pending'; text: string } | null>(null);
  const [pendingSubmitted, setPendingSubmitted] = useState(false);

  const resetForm = () => {
    setStatusMsg(null);
    setPendingSubmitted(false);
  };

  const handleLogin = async () => {
    setStatusMsg(null);
    if (!emailOrPhone.trim() || !password.trim()) {
      setStatusMsg({ type: 'error', text: 'Please enter mobile/email and password.' });
      return;
    }
    const res = await loginUser(emailOrPhone, password, role);
    if (res.success) {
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

  const handleQuickDemo = async (demoRole: UserRole) => {
    const creds: Record<UserRole, [string, string]> = {
      admin: ['admin@radheshrudresh.com', 'admin123'],
      vendor: ['vendor@radheshrudresh.com', 'vendor123'],
      worker: ['worker@radheshrudresh.com', 'worker123'],
      customer: ['admin@radheshrudresh.com', 'admin123'],
    };
    const [id, pw] = creds[demoRole];
    const res = await loginUser(id, pw, demoRole);
    if (res.success) {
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
                    statusMsg.type === 'pending' ? styles.alertPending : styles.alertError,
                  ]}
                >
                  <Text
                    style={[
                      styles.alertText,
                      statusMsg.type === 'pending' ? { color: '#92400E' } : { color: '#991B1B' },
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
                  onChangeText={setEmailOrPhone}
                  autoCapitalize="none"
                  placeholder={
                    role === 'admin' ? 'admin@radheshrudresh.com' : '9848012345 or email@example.com'
                  }
                  style={styles.input}
                />

                <Text style={styles.label}>Password *</Text>
                <TextInput
                  value={password}
                  onChangeText={setPassword}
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
              </View>

              {/* Quick Demo Login Helpers */}
              {mode === 'login' && (
                <View style={styles.demoCard}>
                  <Text style={styles.demoTitle}>Quick Demo Access</Text>
                  <View style={styles.demoRow}>
                    <TouchableOpacity
                      style={styles.demoBtn}
                      onPress={() => handleQuickDemo('admin')}
                    >
                      <Text style={styles.demoBtnText}>Demo Admin</Text>
                    </TouchableOpacity>
                    <TouchableOpacity
                      style={styles.demoBtn}
                      onPress={() => handleQuickDemo('vendor')}
                    >
                      <Text style={styles.demoBtnText}>Demo Vendor</Text>
                    </TouchableOpacity>
                    <TouchableOpacity
                      style={styles.demoBtn}
                      onPress={() => handleQuickDemo('worker')}
                    >
                      <Text style={styles.demoBtnText}>Demo Worker</Text>
                    </TouchableOpacity>
                  </View>
                </View>
              )}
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
