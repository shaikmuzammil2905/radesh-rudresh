import React, { useState } from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  StyleSheet,
  RefreshControl,
} from 'react-native';
import { useMobileApp } from '../context/MobileAppContext';
import { AppIcon } from '../components/AppIcons';

export const AdminPanelScreen: React.FC = () => {
  const {
    users,
    orders,
    loading,
    refreshAll,
    approveUser,
    rejectUser,
    setAccountMenuOpen,
  } = useMobileApp();

  const [tab, setTab] = useState<'approvals' | 'users' | 'orders'>('approvals');

  const pendingUsers = users.filter((u) => u.status === 'pending');
  const approvedVendors = users.filter((u) => u.role === 'vendor' && u.status === 'approved');
  const approvedWorkers = users.filter((u) => u.role === 'worker' && u.status === 'approved');
  const customers = users.filter((u) => u.role === 'customer');

  return (
    <View style={styles.container}>
      {/* Admin Header */}
      <View style={styles.header}>
        <View>
          <Text style={styles.title}>Super Admin Portal</Text>
          <Text style={styles.subtitle}>Approve Vendors, Artisans &amp; Monitor Orders</Text>
        </View>
        <TouchableOpacity style={styles.accountBtn} onPress={() => setAccountMenuOpen(true)}>
          <AppIcon name="user" size={18} color="#0F172A" />
          <Text style={styles.accountBtnText}>Admin</Text>
        </TouchableOpacity>
      </View>

      {/* KPI Cards */}
      <View style={styles.kpiRow}>
        <View style={styles.kpiCard}>
          <Text style={styles.kpiVal}>{pendingUsers.length}</Text>
          <Text style={styles.kpiLbl}>Pending</Text>
        </View>
        <View style={styles.kpiCard}>
          <Text style={[styles.kpiVal, { color: '#EC4899' }]}>{approvedVendors.length}</Text>
          <Text style={styles.kpiLbl}>Vendors</Text>
        </View>
        <View style={styles.kpiCard}>
          <Text style={[styles.kpiVal, { color: '#059669' }]}>{approvedWorkers.length}</Text>
          <Text style={styles.kpiLbl}>Workers</Text>
        </View>
        <View style={styles.kpiCard}>
          <Text style={styles.kpiVal}>{customers.length}</Text>
          <Text style={styles.kpiLbl}>Customers</Text>
        </View>
      </View>

      {/* Tabs */}
      <View style={styles.tabs}>
        {(
          [
            { id: 'approvals', label: `Approvals (${pendingUsers.length})` },
            { id: 'users', label: `Users (${users.length})` },
            { id: 'orders', label: `Orders (${orders.length})` },
          ] as const
        ).map((t) => (
          <TouchableOpacity
            key={t.id}
            onPress={() => setTab(t.id)}
            style={[styles.tabBtn, tab === t.id && styles.tabBtnActive]}
          >
            <Text style={[styles.tabText, tab === t.id && styles.tabTextActive]}>{t.label}</Text>
          </TouchableOpacity>
        ))}
      </View>

      <ScrollView
        contentContainerStyle={styles.content}
        refreshControl={<RefreshControl refreshing={loading} onRefresh={refreshAll} tintColor="#EC4899" />}
      >
        {tab === 'approvals' &&
          (pendingUsers.length === 0 ? (
            <View style={styles.emptyBox}>
              <AppIcon name="check" size={32} color="#10B981" />
              <Text style={styles.emptyTitle}>All Caught Up!</Text>
              <Text style={styles.emptySub}>No pending Vendor or Worker registrations.</Text>
            </View>
          ) : (
            pendingUsers.map((u) => (
              <View key={u.id} style={styles.card}>
                <View style={styles.cardTop}>
                  <Text style={styles.cardTitle}>{u.shopName || u.name}</Text>
                  <View style={styles.rolePill}>
                    <Text style={styles.rolePillText}>{u.role.toUpperCase()}</Text>
                  </View>
                </View>
                <Text style={styles.meta}>Owner / Contact: {u.name} • {u.emailOrPhone}</Text>
                {u.role === 'vendor' && (
                  <Text style={styles.meta}>GST / License: {u.gstNumber || 'Not provided'}</Text>
                )}
                {u.role === 'worker' && (
                  <Text style={styles.meta}>
                    Specialty: {u.specialty} • {u.experienceYears} yrs • ₹{u.ratePerSqFt}/Sq.ft
                  </Text>
                )}

                <View style={styles.actionRow}>
                  <TouchableOpacity
                    style={styles.rejectBtn}
                    onPress={() => rejectUser(u.id)}
                  >
                    <Text style={styles.rejectText}>Reject</Text>
                  </TouchableOpacity>
                  <TouchableOpacity
                    style={styles.approveBtn}
                    onPress={() => approveUser(u.id)}
                  >
                    <AppIcon name="check" size={14} color="#fff" />
                    <Text style={styles.approveText}>Approve &amp; Activate</Text>
                  </TouchableOpacity>
                </View>
              </View>
            ))
          ))}

        {tab === 'users' &&
          users.map((u) => (
            <View key={u.id} style={styles.card}>
              <View style={styles.cardTop}>
                <Text style={styles.cardTitle}>{u.shopName || u.name}</Text>
                <View
                  style={[
                    styles.statusPill,
                    u.status === 'approved'
                      ? styles.statusApproved
                      : u.status === 'pending'
                      ? styles.statusPending
                      : styles.statusRejected,
                  ]}
                >
                  <Text style={styles.statusText}>{u.status.toUpperCase()}</Text>
                </View>
              </View>
              <Text style={styles.meta}>
                {u.role.toUpperCase()} • {u.emailOrPhone}
              </Text>
            </View>
          ))}

        {tab === 'orders' &&
          orders.map((ord) => (
            <View key={ord.id} style={styles.card}>
              <View style={styles.cardTop}>
                <Text style={styles.cardTitle}>{ord.id}</Text>
                <View style={styles.rolePill}>
                  <Text style={styles.rolePillText}>{ord.status}</Text>
                </View>
              </View>
              <Text style={styles.meta}>{ord.siteAddress}</Text>
              <Text style={styles.amount}>₹{(ord.totalAmount || 0).toLocaleString('en-IN')}</Text>
            </View>
          ))}
      </ScrollView>
    </View>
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
  title: { fontSize: 17, fontWeight: '900', color: '#0F172A' },
  subtitle: { fontSize: 11, color: '#64748B', fontWeight: '600' },
  accountBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 10,
    paddingVertical: 7,
    borderRadius: 10,
    backgroundColor: '#F1F5F9',
  },
  accountBtnText: { fontSize: 11.5, fontWeight: '800', color: '#0F172A' },
  kpiRow: { flexDirection: 'row', padding: 12, gap: 8 },
  kpiCard: {
    flex: 1,
    backgroundColor: '#fff',
    borderRadius: 14,
    padding: 10,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  kpiVal: { fontSize: 18, fontWeight: '900', color: '#0F172A' },
  kpiLbl: { fontSize: 10, fontWeight: '700', color: '#64748B', marginTop: 2 },
  tabs: {
    flexDirection: 'row',
    marginHorizontal: 12,
    backgroundColor: '#E2E8F0',
    borderRadius: 12,
    padding: 4,
    gap: 4,
  },
  tabBtn: { flex: 1, paddingVertical: 8, borderRadius: 9, alignItems: 'center' },
  tabBtnActive: { backgroundColor: '#fff' },
  tabText: { fontSize: 11.5, fontWeight: '700', color: '#475569' },
  tabTextActive: { color: '#EC4899', fontWeight: '900' },
  content: { padding: 12, paddingBottom: 16, gap: 10 },
  emptyBox: {
    backgroundColor: '#fff',
    borderRadius: 16,
    padding: 32,
    alignItems: 'center',
    gap: 6,
  },
  emptyTitle: { fontSize: 15, fontWeight: '900', color: '#0F172A' },
  emptySub: { fontSize: 12, color: '#64748B' },
  card: {
    backgroundColor: '#fff',
    borderRadius: 16,
    padding: 14,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    gap: 6,
  },
  cardTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  cardTitle: { fontSize: 14, fontWeight: '900', color: '#0F172A', flex: 1, marginRight: 8 },
  rolePill: { backgroundColor: '#FDF2F8', paddingHorizontal: 8, paddingVertical: 3, borderRadius: 8 },
  rolePillText: { fontSize: 10, fontWeight: '900', color: '#EC4899' },
  meta: { fontSize: 12, color: '#475569' },
  amount: { fontSize: 14, fontWeight: '900', color: '#0F172A', marginTop: 2 },
  actionRow: { flexDirection: 'row', gap: 8, marginTop: 6 },
  rejectBtn: {
    flex: 1,
    backgroundColor: '#FEE2E2',
    borderRadius: 10,
    paddingVertical: 10,
    alignItems: 'center',
  },
  rejectText: { color: '#B91C1C', fontSize: 12, fontWeight: '800' },
  approveBtn: {
    flex: 2,
    flexDirection: 'row',
    gap: 5,
    backgroundColor: '#059669',
    borderRadius: 10,
    paddingVertical: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  approveText: { color: '#fff', fontSize: 12, fontWeight: '900' },
  statusPill: { paddingHorizontal: 8, paddingVertical: 3, borderRadius: 8 },
  statusApproved: { backgroundColor: '#D1FAE5' },
  statusPending: { backgroundColor: '#FEF3C7' },
  statusRejected: { backgroundColor: '#FEE2E2' },
  statusText: { fontSize: 9.5, fontWeight: '900', color: '#0F172A' },
});
