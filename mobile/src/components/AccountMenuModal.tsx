import React from 'react';
import { View, Text, Modal, TouchableOpacity, StyleSheet } from 'react-native';
import { useMobileApp } from '../context/MobileAppContext';
import { AppIcon } from './AppIcons';

export const AccountMenuModal: React.FC = () => {
  const {
    accountMenuOpen,
    setAccountMenuOpen,
    currentUser,
    activePanel,
    setActivePanel,
    setActiveTab,
    logoutUser,
  } = useMobileApp();

  if (!currentUser) return null;

  const dashboardPanel =
    currentUser.role === 'admin'
      ? 'admin'
      : currentUser.role === 'vendor'
      ? 'vendor'
      : currentUser.role === 'worker'
      ? 'worker'
      : 'storefront';

  return (
    <Modal
      visible={accountMenuOpen}
      transparent
      animationType="fade"
      onRequestClose={() => setAccountMenuOpen(false)}
    >
      <TouchableOpacity
        activeOpacity={1}
        onPress={() => setAccountMenuOpen(false)}
        style={styles.overlay}
      >
        <View style={styles.sheet} onStartShouldSetResponder={() => true}>
          <View style={styles.topRow}>
            <View style={styles.avatar}>
              <AppIcon name="user" size={22} color="#EC4899" />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.name}>{currentUser.shopName || currentUser.name}</Text>
              <Text style={styles.sub}>{currentUser.emailOrPhone}</Text>
            </View>
            <View style={styles.roleBadge}>
              <Text style={styles.roleText}>{currentUser.role.toUpperCase()}</Text>
            </View>
          </View>

          {currentUser.role !== 'customer' && (
            <TouchableOpacity
              style={styles.menuBtn}
              onPress={() => {
                setActivePanel(activePanel === dashboardPanel ? 'storefront' : dashboardPanel);
                setAccountMenuOpen(false);
              }}
            >
              <AppIcon name="grid" size={18} color="#0F172A" />
              <Text style={styles.menuText}>
                {activePanel === dashboardPanel
                  ? 'Switch to Customer Storefront'
                  : `Open ${currentUser.role.charAt(0).toUpperCase() + currentUser.role.slice(1)} Dashboard`}
              </Text>
            </TouchableOpacity>
          )}

          <TouchableOpacity
            style={styles.menuBtn}
            onPress={() => {
              setActivePanel('storefront');
              setActiveTab('orders');
              setAccountMenuOpen(false);
            }}
          >
            <AppIcon name="package" size={18} color="#0F172A" />
            <Text style={styles.menuText}>My Orders &amp; Bookings</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.menuBtn}
            onPress={() => {
              setActivePanel('storefront');
              setActiveTab('notifications');
              setAccountMenuOpen(false);
            }}
          >
            <AppIcon name="bell" size={18} color="#0F172A" />
            <Text style={styles.menuText}>Notifications &amp; Settings</Text>
          </TouchableOpacity>

          <TouchableOpacity style={styles.logoutBtn} onPress={logoutUser}>
            <Text style={styles.logoutText}>Logout</Text>
          </TouchableOpacity>
        </View>
      </TouchableOpacity>
    </Modal>
  );
};

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(15,23,42,0.55)',
    justifyContent: 'flex-end',
    padding: 14,
  },
  sheet: {
    backgroundColor: '#fff',
    borderRadius: 24,
    padding: 18,
    gap: 10,
  },
  topRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingBottom: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#F1F5F9',
  },
  avatar: {
    width: 44,
    height: 44,
    borderRadius: 14,
    backgroundColor: '#FDF2F8',
    alignItems: 'center',
    justifyContent: 'center',
  },
  name: { fontSize: 15, fontWeight: '900', color: '#0F172A' },
  sub: { fontSize: 11.5, color: '#64748B', marginTop: 1 },
  roleBadge: {
    backgroundColor: '#0F172A',
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: 8,
  },
  roleText: { color: '#FDE68A', fontSize: 10, fontWeight: '900' },
  menuBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingVertical: 12,
    paddingHorizontal: 12,
    borderRadius: 12,
    backgroundColor: '#F8FAFC',
  },
  menuText: { fontSize: 13, fontWeight: '700', color: '#0F172A' },
  logoutBtn: {
    marginTop: 4,
    backgroundColor: '#FEE2E2',
    borderRadius: 12,
    paddingVertical: 12,
    alignItems: 'center',
  },
  logoutText: { color: '#B91C1C', fontSize: 13, fontWeight: '900' },
});
