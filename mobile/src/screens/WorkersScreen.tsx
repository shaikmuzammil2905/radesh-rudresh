import React, { useState } from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  Image,
  TextInput,
  StyleSheet,
  RefreshControl,
  Alert,
} from 'react-native';
import { useMobileApp } from '../context/MobileAppContext';
import { resolveImageUrl } from '../config/api';
import { AppIcon } from '../components/AppIcons';
import { GlobalLocationBar } from '../components/GlobalLocationBar';

export const WorkersScreen: React.FC = () => {
  const { apiBaseUrl, workers, loading, refreshAll, openBookWorker } = useMobileApp();
  const [search, setSearch] = useState('');

  const filtered = workers.filter((w) => {
    const q = search.trim().toLowerCase();
    return (
      !q ||
      w.name.toLowerCase().includes(q) ||
      w.skill.toLowerCase().includes(q) ||
      w.category.toLowerCase().includes(q)
    );
  });

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.headerTitle}>Verified Artisans &amp; Fitters</Text>
      </View>

      <GlobalLocationBar />

      <View style={styles.searchWrap}>
        <AppIcon name="search" size={17} color="#9ca3af" />
        <TextInput
          value={search}
          onChangeText={setSearch}
          placeholder="Search tile fitter, marble polisher..."
          placeholderTextColor="#9ca3af"
          style={styles.searchInput}
        />
      </View>

      <ScrollView
        contentContainerStyle={styles.listContent}
        refreshControl={<RefreshControl refreshing={loading} onRefresh={refreshAll} tintColor="#ec4899" />}
      >
        {filtered.map((w) => (
          <View key={w.id} style={styles.card}>
            <Image source={{ uri: resolveImageUrl(w.photo, apiBaseUrl) }} style={styles.avatar} />
            <View style={{ flex: 1 }}>
              <View style={styles.nameRow}>
                <Text style={styles.name}>{w.name}</Text>
                {w.verified && <AppIcon name="check" size={14} color="#10b981" />}
              </View>
              <Text style={styles.skill}>{w.skill}</Text>
              <Text style={styles.meta}>
                ★ {w.rating} ({w.reviewCount}) • {w.experienceYears} yrs exp • {w.distanceKm} km
              </Text>
              <View style={styles.bottomRow}>
                <Text style={styles.rate}>₹{w.ratePerDay}/day</Text>
                <TouchableOpacity style={styles.bookBtn} onPress={() => openBookWorker(w)}>
                  <Text style={styles.bookBtnText}>Book Now</Text>
                </TouchableOpacity>
              </View>
            </View>
          </View>
        ))}
      </ScrollView>
    </View>
  );
};

export const BookWorkerModal: React.FC = () => {
  const {
    selectedWorker,
    setModalScreen,
    setActiveTab,
    bookWorker,
    currentUser,
    setAuthModalOpen,
    detectedAddress,
    refreshCheckoutProfile,
    updateUserProfile,
  } = useMobileApp();
  const [reqType, setReqType] = useState<'Per Day' | 'Per Hour'>('Per Day');
  const [numWorkers, setNumWorkers] = useState('1');
  const [date, setDate] = useState('Tomorrow');
  const [timeSlot, setTimeSlot] = useState('09:00 AM');
  const [siteAddress, setSiteAddress] = useState(currentUser?.address || detectedAddress || '');
  const [submitting, setSubmitting] = useState(false);

  React.useEffect(() => {
    if (currentUser) {
      refreshCheckoutProfile();
    }
  }, [currentUser?.id, refreshCheckoutProfile]);

  React.useEffect(() => {
    const resolved = currentUser?.address || detectedAddress || '';
    if (resolved) setSiteAddress((prev) => prev || resolved);
  }, [currentUser, detectedAddress]);

  if (!selectedWorker) return null;

  const handleConfirm = async () => {
    if (!currentUser) {
      Alert.alert('Login Required', 'Please sign in before booking an artisan.');
      setAuthModalOpen(true);
      return;
    }
    if (!siteAddress.trim()) {
      Alert.alert('Site Address Required', 'Please enter your construction site address.');
      return;
    }
    setSubmitting(true);
    updateUserProfile({ address: siteAddress.trim() });
    const saved = await bookWorker({
      worker: selectedWorker,
      requirementType: reqType,
      numberOfWorkers: Math.max(1, parseInt(numWorkers, 10) || 1),
      date,
      timeSlot,
      siteAddress: siteAddress.trim(),
      saveToProfile: true,
    });
    setSubmitting(false);
    if (saved) {
      Alert.alert('Booking Requested!', `Booking ${saved.id} sent for ${selectedWorker.name}.`);
      setModalScreen(null);
      setActiveTab('orders');
    } else {
      Alert.alert('Error', 'Unable to submit booking right now.');
    }
  };

  return (
    <View style={styles.container}>
      <View style={styles.modalHeader}>
        <TouchableOpacity onPress={() => setModalScreen(null)}>
          <AppIcon name="back" size={20} color="#111827" />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Book {selectedWorker.name}</Text>
        <View style={{ width: 24 }} />
      </View>

      <ScrollView contentContainerStyle={{ padding: 16, gap: 12 }}>
        {!currentUser ? (
          <View style={[styles.formCard, { backgroundColor: '#FFFBEB', borderColor: '#FDE68A', borderWidth: 1 }]}>
            <Text style={{ fontSize: 13, fontWeight: '900', color: '#92400E' }}>Sign In Required to Book</Text>
            <Text style={{ fontSize: 11.5, color: '#78350F', marginTop: 2 }}>
              Sign in to auto-fill your profile &amp; construction site address.
            </Text>
            <TouchableOpacity
              style={[styles.confirmBtn, { marginTop: 8, paddingVertical: 10 }]}
              onPress={() => setAuthModalOpen(true)}
            >
              <Text style={styles.confirmBtnText}>Login / Sign Up to Continue</Text>
            </TouchableOpacity>
          </View>
        ) : (
          <View style={[styles.formCard, { backgroundColor: '#ECFDF5', borderColor: '#A7F3D0', borderWidth: 1 }]}>
            <Text style={{ fontSize: 11, fontWeight: '900', color: '#047857' }}>LOGGED-IN PROFILE</Text>
            <Text style={{ fontSize: 12.5, fontWeight: '800', color: '#111827' }}>{currentUser.name}</Text>
            <Text style={{ fontSize: 11.5, color: '#374151' }}>{currentUser.emailOrPhone}</Text>
          </View>
        )}

        <View style={styles.formCard}>
          <Text style={styles.label}>Booking Type</Text>
          <View style={{ flexDirection: 'row', gap: 8 }}>
            {(['Per Day', 'Per Hour'] as const).map((t) => (
              <TouchableOpacity
                key={t}
                onPress={() => setReqType(t)}
                style={[styles.typeBtn, reqType === t && styles.typeBtnActive]}
              >
                <Text style={[styles.typeBtnText, reqType === t && { color: '#fff' }]}>
                  {t} (₹{t === 'Per Day' ? selectedWorker.ratePerDay : selectedWorker.ratePerHour})
                </Text>
              </TouchableOpacity>
            ))}
          </View>

          <Text style={styles.label}>Number of Artisans</Text>
          <TextInput
            value={numWorkers}
            onChangeText={setNumWorkers}
            keyboardType="numeric"
            style={styles.input}
          />
          <Text style={styles.label}>Preferred Date</Text>
          <TextInput value={date} onChangeText={setDate} style={styles.input} />
          <Text style={styles.label}>Time Slot</Text>
          <TextInput value={timeSlot} onChangeText={setTimeSlot} style={styles.input} />
          <Text style={styles.label}>Site Address</Text>
          <TextInput value={siteAddress} onChangeText={setSiteAddress} style={styles.input} />
        </View>

        <TouchableOpacity
          disabled={submitting}
          style={[styles.confirmBtn, submitting && { opacity: 0.6 }]}
          onPress={handleConfirm}
        >
          <Text style={styles.confirmBtnText}>
            {submitting ? 'Confirming...' : 'Confirm Artisan Booking'}
          </Text>
        </TouchableOpacity>
      </ScrollView>
    </View>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#F8FAFC' },
  header: {
    paddingHorizontal: 16,
    paddingVertical: 14,
    backgroundColor: '#fff',
    borderBottomWidth: 1,
    borderBottomColor: '#f1f5f9',
  },
  modalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 14,
    backgroundColor: '#fff',
    borderBottomWidth: 1,
    borderBottomColor: '#f1f5f9',
  },
  headerTitle: { fontSize: 16, fontWeight: '900', color: '#111827' },
  searchWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#fff',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#e5e7eb',
    margin: 16,
    marginBottom: 8,
    paddingHorizontal: 12,
    height: 42,
    gap: 8,
  },
  searchInput: { flex: 1, fontSize: 12.5, fontWeight: '600', color: '#111827' },
  listContent: { padding: 16, paddingBottom: 16, gap: 12 },
  card: {
    flexDirection: 'row',
    gap: 12,
    backgroundColor: '#fff',
    borderRadius: 16,
    padding: 12,
    borderWidth: 1,
    borderColor: '#f1f5f9',
  },
  avatar: { width: 64, height: 64, borderRadius: 16, backgroundColor: '#f3f4f6' },
  nameRow: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  name: { fontSize: 14, fontWeight: '900', color: '#111827' },
  skill: { fontSize: 12, fontWeight: '700', color: '#ec4899', marginTop: 1 },
  meta: { fontSize: 11, color: '#6b7280', marginTop: 3 },
  bottomRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 8,
  },
  rate: { fontSize: 13.5, fontWeight: '900', color: '#111827' },
  bookBtn: {
    backgroundColor: '#ec4899',
    paddingHorizontal: 14,
    paddingVertical: 7,
    borderRadius: 10,
  },
  bookBtnText: { color: '#fff', fontSize: 11.5, fontWeight: '800' },
  formCard: {
    backgroundColor: '#fff',
    borderRadius: 16,
    padding: 14,
    borderWidth: 1,
    borderColor: '#f1f5f9',
    gap: 8,
  },
  label: { fontSize: 11.5, fontWeight: '700', color: '#4b5563', marginTop: 4 },
  input: {
    borderWidth: 1,
    borderColor: '#e5e7eb',
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 9,
    fontSize: 13,
    fontWeight: '600',
    color: '#111827',
    backgroundColor: '#f9fafb',
  },
  typeBtn: {
    flex: 1,
    paddingVertical: 10,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#e5e7eb',
    alignItems: 'center',
  },
  typeBtnActive: { backgroundColor: '#ec4899', borderColor: '#ec4899' },
  typeBtnText: { fontSize: 12, fontWeight: '800', color: '#374151' },
  confirmBtn: {
    backgroundColor: '#ec4899',
    borderRadius: 14,
    paddingVertical: 14,
    alignItems: 'center',
  },
  confirmBtnText: { color: '#fff', fontSize: 13.5, fontWeight: '900' },
});
