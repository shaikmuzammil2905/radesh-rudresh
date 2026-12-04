import React, { useState } from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  TextInput,
  StyleSheet,
  Alert,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useMobileApp } from '../context/MobileAppContext';

export const NotificationsScreen: React.FC = () => {
  const {
    notifications,
    markNotificationRead,
    markAllNotificationsRead,
    expoPushToken,
    sendTestPushNotification,
    apiBaseUrl,
    setApiBaseUrl,
    refreshAll,
  } = useMobileApp();

  const [urlInput, setUrlInput] = useState(apiBaseUrl);

  const handleSaveUrl = async () => {
    if (!urlInput.trim().startsWith('http')) {
      Alert.alert('Invalid URL', 'Please enter a valid http:// or https:// backend URL.');
      return;
    }
    await setApiBaseUrl(urlInput);
    await refreshAll();
    Alert.alert('Connected', `Backend synced to ${urlInput.trim()}`);
  };

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.headerTitle}>Notifications &amp; Expo Push</Text>
        {notifications.length > 0 && (
          <TouchableOpacity onPress={markAllNotificationsRead}>
            <Text style={styles.markAll}>Mark all read</Text>
          </TouchableOpacity>
        )}
      </View>

      <ScrollView contentContainerStyle={styles.content}>
        {/* Expo Push Status Card */}
        <View style={styles.pushCard}>
          <View style={styles.pushHeader}>
            <Ionicons name="notifications" size={18} color="#ec4899" />
            <Text style={styles.pushTitle}>Expo In-App &amp; External Push</Text>
          </View>
          <Text style={styles.pushDesc}>
            {expoPushToken
              ? `Connected: ${expoPushToken}`
              : 'Running in simulator or Expo Go without device push token — in-app & local Expo notifications remain active.'}
          </Text>
          <TouchableOpacity style={styles.testBtn} onPress={sendTestPushNotification}>
            <Ionicons name="paper-plane-outline" size={15} color="#fff" />
            <Text style={styles.testBtnText}>Send Test Expo Notification</Text>
          </TouchableOpacity>
        </View>

        {/* Shared Backend URL Card */}
        <View style={styles.pushCard}>
          <Text style={styles.pushTitle}>Shared Backend URL</Text>
          <View style={styles.urlRow}>
            <TextInput
              value={urlInput}
              onChangeText={setUrlInput}
              autoCapitalize="none"
              style={styles.urlInput}
              placeholder="https://radesh-rudresh-gra1.vercel.app"
            />
            <TouchableOpacity style={styles.saveUrlBtn} onPress={handleSaveUrl}>
              <Text style={styles.saveUrlText}>Sync</Text>
            </TouchableOpacity>
          </View>
        </View>

        {/* In-App Notifications Feed */}
        <Text style={styles.sectionHeading}>Recent Alerts ({notifications.length})</Text>
        {notifications.length === 0 ? (
          <View style={styles.emptyBox}>
            <Ionicons name="notifications-off-outline" size={32} color="#cbd5e1" />
            <Text style={styles.emptyText}>No notifications yet.</Text>
          </View>
        ) : (
          notifications.map((n) => (
            <TouchableOpacity
              key={n.id}
              onPress={() => markNotificationRead(n.id)}
              style={[styles.notifCard, !n.read && styles.notifCardUnread]}
            >
              <View style={styles.notifTop}>
                <Text style={styles.notifTitle}>{n.title}</Text>
                {!n.read && <View style={styles.unreadDot} />}
              </View>
              <Text style={styles.notifMsg}>{n.message}</Text>
              <Text style={styles.notifTime}>
                {new Date(n.timestamp).toLocaleString('en-IN', {
                  day: 'numeric',
                  month: 'short',
                  hour: '2-digit',
                  minute: '2-digit',
                })}
              </Text>
            </TouchableOpacity>
          ))
        )}
      </ScrollView>
    </View>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#F8FAFC' },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 16,
    backgroundColor: '#fff',
    borderBottomWidth: 1,
    borderBottomColor: '#f1f5f9',
  },
  headerTitle: { fontSize: 17, fontWeight: '900', color: '#111827' },
  markAll: { fontSize: 12, fontWeight: '700', color: '#ec4899' },
  content: { padding: 16, paddingBottom: 96, gap: 12 },
  pushCard: {
    backgroundColor: '#fff',
    borderRadius: 16,
    padding: 14,
    borderWidth: 1,
    borderColor: '#e5e7eb',
    gap: 8,
  },
  pushHeader: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  pushTitle: { fontSize: 13, fontWeight: '900', color: '#111827' },
  pushDesc: { fontSize: 11.5, color: '#6b7280', lineHeight: 16 },
  testBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    backgroundColor: '#ec4899',
    borderRadius: 12,
    paddingVertical: 10,
  },
  testBtnText: { color: '#fff', fontSize: 12, fontWeight: '800' },
  urlRow: { flexDirection: 'row', gap: 8 },
  urlInput: {
    flex: 1,
    borderWidth: 1,
    borderColor: '#e5e7eb',
    borderRadius: 10,
    paddingHorizontal: 10,
    paddingVertical: 8,
    fontSize: 12,
    color: '#111827',
    backgroundColor: '#f9fafb',
  },
  saveUrlBtn: {
    backgroundColor: '#111827',
    paddingHorizontal: 16,
    borderRadius: 10,
    justifyContent: 'center',
  },
  saveUrlText: { color: '#fff', fontSize: 12, fontWeight: '800' },
  sectionHeading: { fontSize: 13, fontWeight: '900', color: '#111827', marginTop: 4 },
  emptyBox: { backgroundColor: '#fff', borderRadius: 16, padding: 28, alignItems: 'center', gap: 6 },
  emptyText: { fontSize: 12.5, color: '#6b7280' },
  notifCard: {
    backgroundColor: '#fff',
    borderRadius: 14,
    padding: 12,
    borderWidth: 1,
    borderColor: '#f1f5f9',
    gap: 4,
  },
  notifCardUnread: { borderColor: '#fbcfe8', backgroundColor: '#fdf2f8' },
  notifTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  notifTitle: { fontSize: 13, fontWeight: '800', color: '#111827' },
  unreadDot: { width: 8, height: 8, borderRadius: 4, backgroundColor: '#ec4899' },
  notifMsg: { fontSize: 12, color: '#4b5563', lineHeight: 17 },
  notifTime: { fontSize: 10, color: '#9ca3af', marginTop: 2 },
});
