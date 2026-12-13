import React from 'react';
import { View, Text, ScrollView, TouchableOpacity, StyleSheet } from 'react-native';
import { useMobileApp } from '../context/MobileAppContext';
import { AppIcon } from '../components/AppIcons';
import { GlobalLocationBar } from '../components/GlobalLocationBar';

export const NotificationsScreen: React.FC = () => {
  const {
    currentUser,
    setAuthModalOpen,
    notifications,
    markNotificationRead,
    markAllNotificationsRead,
    clearNotifications,
    restoreNotifications,
    setActiveTab,
  } = useMobileApp();

  if (!currentUser) {
    return (
      <ScrollView style={styles.container} contentContainerStyle={styles.content}>
        <GlobalLocationBar />
        <View style={styles.emptyCard}>
          <AppIcon name="bell" size={32} color="#EC4899" />
          <Text style={styles.emptyTitle}>Sign In Required</Text>
          <Text style={styles.emptySub}>
            Please sign in to view notifications specific to your account.
          </Text>
          <TouchableOpacity onPress={() => setAuthModalOpen(true)} style={styles.emptyRestoreBtn}>
            <Text style={styles.emptyRestoreText}>Login / Sign Up</Text>
          </TouchableOpacity>
        </View>
      </ScrollView>
    );
  }

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      <GlobalLocationBar />
      <View style={styles.sectionHeader}>
        <Text style={styles.sectionTitle}>Recent Alerts</Text>
        <View style={styles.actionRow}>
          {notifications.length > 0 ? (
            <>
              <TouchableOpacity onPress={markAllNotificationsRead} style={styles.linkBtn}>
                <Text style={styles.linkText}>Mark read</Text>
              </TouchableOpacity>
              <TouchableOpacity onPress={clearNotifications} style={styles.clearBtn}>
                <AppIcon name="trash" size={13} color="#DC2626" />
                <Text style={styles.clearBtnText}>Clear</Text>
              </TouchableOpacity>
            </>
          ) : (
            <TouchableOpacity onPress={restoreNotifications} style={styles.restoreBtn}>
              <Text style={styles.restoreBtnText}>All Return</Text>
            </TouchableOpacity>
          )}
        </View>
      </View>

      {notifications.length === 0 ? (
        <View style={styles.emptyCard}>
          <AppIcon name="bell" size={32} color="#CBD5E1" />
          <Text style={styles.emptyTitle}>No Alerts</Text>
          <Text style={styles.emptySub}>
            All alerts are cleared. Tap "All Return" to restore previous notifications.
          </Text>
          <TouchableOpacity onPress={restoreNotifications} style={styles.emptyRestoreBtn}>
            <Text style={styles.emptyRestoreText}>All Return</Text>
          </TouchableOpacity>
        </View>
      ) : (
        notifications.map((n) => (
          <TouchableOpacity
            key={n.id}
            style={[styles.notifCard, !n.read && styles.notifUnread]}
            onPress={() => {
              markNotificationRead(n.id);
              if (n.type === 'order' || n.type === 'booking') {
                setActiveTab('orders');
              }
            }}
          >
            <View style={styles.notifTop}>
              <Text style={styles.notifTitle}>{n.title}</Text>
              {!n.read && <View style={styles.unreadDot} />}
            </View>
            <Text style={styles.notifMsg}>{n.message}</Text>
            <Text style={styles.notifTime}>
              {new Date(n.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
            </Text>
          </TouchableOpacity>
        ))
      )}
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#F8FAFC' },
  content: { padding: 16, paddingBottom: 16, gap: 10 },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 4,
  },
  sectionTitle: { fontSize: 16, fontWeight: '800', color: '#0F172A' },
  actionRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  linkBtn: { paddingVertical: 5, paddingHorizontal: 8 },
  linkText: { fontSize: 12, fontWeight: '700', color: '#EC4899' },
  clearBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: '#FEF2F2',
    borderWidth: 1,
    borderColor: '#FECACA',
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 8,
  },
  clearBtnText: { fontSize: 12, fontWeight: '700', color: '#DC2626' },
  restoreBtn: {
    backgroundColor: '#EFF6FF',
    borderWidth: 1,
    borderColor: '#BFDBFE',
    paddingHorizontal: 12,
    paddingVertical: 5,
    borderRadius: 8,
  },
  restoreBtnText: { fontSize: 12, fontWeight: '700', color: '#1D4ED8' },
  emptyCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 14,
    padding: 28,
    alignItems: 'center',
    gap: 8,
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  emptyTitle: { fontSize: 15, fontWeight: '800', color: '#0F172A' },
  emptySub: { fontSize: 12, color: '#64748B', textAlign: 'center', lineHeight: 18 },
  emptyRestoreBtn: {
    marginTop: 6,
    backgroundColor: '#EC4899',
    paddingHorizontal: 18,
    paddingVertical: 9,
    borderRadius: 10,
  },
  emptyRestoreText: { color: '#FFFFFF', fontSize: 13, fontWeight: '800' },
  notifCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    padding: 12,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    gap: 4,
  },
  notifUnread: { borderColor: '#FBCFE8', backgroundColor: '#FDF2F8' },
  notifTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  notifTitle: { fontSize: 13, fontWeight: '800', color: '#0F172A' },
  unreadDot: { width: 8, height: 8, borderRadius: 4, backgroundColor: '#EC4899' },
  notifMsg: { fontSize: 12, color: '#475569', lineHeight: 17 },
  notifTime: { fontSize: 10, color: '#94A3B8' },
});
