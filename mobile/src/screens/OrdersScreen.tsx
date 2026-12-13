import React, { useState } from 'react';
import { View, Text, ScrollView, TouchableOpacity, StyleSheet, RefreshControl } from 'react-native';
import { useMobileApp } from '../context/MobileAppContext';
import { GlobalLocationBar } from '../components/GlobalLocationBar';

export const OrdersScreen: React.FC = () => {
  const { orders, bookings, loading, refreshAll, currentUser, setAuthModalOpen } = useMobileApp();
  const [tab, setTab] = useState<'orders' | 'bookings'>('orders');

  if (!currentUser) {
    return (
      <View style={styles.container}>
        <View style={styles.header}>
          <Text style={styles.headerTitle}>Orders &amp; Bookings</Text>
        </View>
        <GlobalLocationBar />
        <View style={{ padding: 24, margin: 16, backgroundColor: '#FFF', borderRadius: 16, alignItems: 'center', gap: 10 }}>
          <Text style={{ fontSize: 16, fontWeight: '800', color: '#0F172A' }}>Sign In Required</Text>
          <Text style={{ fontSize: 12, color: '#64748B', textAlign: 'center' }}>
            Please sign in to view orders and bookings specific to your account.
          </Text>
          <TouchableOpacity
            onPress={() => setAuthModalOpen(true)}
            style={{ backgroundColor: '#ec4899', paddingHorizontal: 20, paddingVertical: 10, borderRadius: 10 }}
          >
            <Text style={{ color: '#FFF', fontWeight: '800', fontSize: 13 }}>Login / Sign Up</Text>
          </TouchableOpacity>
        </View>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.headerTitle}>Orders &amp; Bookings</Text>
        <View style={styles.tabs}>
          <TouchableOpacity
            onPress={() => setTab('orders')}
            style={[styles.tabBtn, tab === 'orders' && styles.tabBtnActive]}
          >
            <Text style={[styles.tabText, tab === 'orders' && styles.tabTextActive]}>
              Orders ({orders.length})
            </Text>
          </TouchableOpacity>
          <TouchableOpacity
            onPress={() => setTab('bookings')}
            style={[styles.tabBtn, tab === 'bookings' && styles.tabBtnActive]}
          >
            <Text style={[styles.tabText, tab === 'bookings' && styles.tabTextActive]}>
              Bookings ({bookings.length})
            </Text>
          </TouchableOpacity>
        </View>
      </View>

      <GlobalLocationBar />

      <ScrollView
        contentContainerStyle={styles.content}
        refreshControl={<RefreshControl refreshing={loading} onRefresh={refreshAll} tintColor="#ec4899" />}
      >
        {tab === 'orders' ? (
          orders.length === 0 ? (
            <View style={styles.emptyBox}>
              <Text style={styles.emptyText}>No product orders yet.</Text>
            </View>
          ) : (
            orders.map((ord) => (
              <View key={ord.id} style={styles.card}>
                <View style={styles.topRow}>
                  <Text style={styles.idText}>{ord.id}</Text>
                  <View style={styles.statusBadge}>
                    <Text style={styles.statusText}>{ord.status}</Text>
                  </View>
                </View>
                <Text style={styles.subText}>{ord.siteAddress}</Text>
                <View style={styles.bottomRow}>
                  <Text style={styles.countText}>{ord.items?.length || 0} item(s)</Text>
                  <Text style={styles.amountText}>
                    ₹{(ord.totalAmount || 0).toLocaleString('en-IN')}
                  </Text>
                </View>
              </View>
            ))
          )
        ) : bookings.length === 0 ? (
          <View style={styles.emptyBox}>
            <Text style={styles.emptyText}>No artisan bookings yet.</Text>
          </View>
        ) : (
          bookings.map((b) => (
            <View key={b.id} style={styles.card}>
              <View style={styles.topRow}>
                <Text style={styles.idText}>{b.workerName}</Text>
                <View style={styles.statusBadge}>
                  <Text style={styles.statusText}>{b.status}</Text>
                </View>
              </View>
              <Text style={styles.subText}>
                {b.workerSkill} • {b.date} ({b.timeSlot})
              </Text>
              <View style={styles.bottomRow}>
                <Text style={styles.countText}>{b.siteAddress}</Text>
                <Text style={styles.amountText}>₹{(b.totalAmount || 0).toLocaleString('en-IN')}</Text>
              </View>
            </View>
          ))
        )}
      </ScrollView>
    </View>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#F8FAFC' },
  header: {
    padding: 16,
    backgroundColor: '#fff',
    borderBottomWidth: 1,
    borderBottomColor: '#f1f5f9',
    gap: 10,
  },
  headerTitle: { fontSize: 18, fontWeight: '900', color: '#111827' },
  tabs: { flexDirection: 'row', backgroundColor: '#f1f5f9', borderRadius: 12, padding: 4 },
  tabBtn: { flex: 1, paddingVertical: 8, borderRadius: 9, alignItems: 'center' },
  tabBtnActive: { backgroundColor: '#fff' },
  tabText: { fontSize: 12, fontWeight: '700', color: '#6b7280' },
  tabTextActive: { color: '#ec4899', fontWeight: '900' },
  content: { padding: 16, paddingBottom: 16, gap: 12 },
  emptyBox: { backgroundColor: '#fff', borderRadius: 16, padding: 32, alignItems: 'center' },
  emptyText: { fontSize: 13, color: '#6b7280', fontWeight: '600' },
  card: {
    backgroundColor: '#fff',
    borderRadius: 16,
    padding: 14,
    borderWidth: 1,
    borderColor: '#f1f5f9',
    gap: 6,
  },
  topRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  idText: { fontSize: 14, fontWeight: '900', color: '#111827' },
  statusBadge: {
    backgroundColor: '#fdf2f8',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 8,
  },
  statusText: { fontSize: 10.5, fontWeight: '800', color: '#ec4899' },
  subText: { fontSize: 12, color: '#6b7280' },
  bottomRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    borderTopWidth: 1,
    borderTopColor: '#f1f5f9',
    paddingTop: 8,
    marginTop: 4,
  },
  countText: { fontSize: 11.5, color: '#6b7280', flex: 1, marginRight: 8 },
  amountText: { fontSize: 14, fontWeight: '900', color: '#111827' },
});
