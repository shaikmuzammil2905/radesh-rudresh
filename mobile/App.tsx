import React, { useState } from 'react';
import { View, Text, TouchableOpacity, StyleSheet, Modal, Platform, StatusBar as RNStatusBar } from 'react-native';
import { SafeAreaProvider, useSafeAreaInsets } from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';
import { useFonts } from 'expo-font';
import { Ionicons } from '@expo/vector-icons';
import { MobileAppProvider, useMobileApp } from './src/context/MobileAppContext';
import { SplashScreenView } from './src/components/SplashScreenView';
import { HomeScreen } from './src/screens/HomeScreen';
import { ProductsScreen } from './src/screens/ProductsScreen';
import { ProductDetailScreen } from './src/screens/ProductDetailScreen';
import { CartCheckoutModal } from './src/screens/CartCheckoutModal';
import { WorkersScreen, BookWorkerModal } from './src/screens/WorkersScreen';
import { OrdersScreen } from './src/screens/OrdersScreen';
import { NotificationsScreen } from './src/screens/NotificationsScreen';
import { VendorPanelScreen } from './src/screens/VendorPanelScreen';
import { WorkerPanelScreen } from './src/screens/WorkerPanelScreen';
import { ActiveTab } from './src/types';

const TABS: {
  id: ActiveTab;
  label: string;
  icon: keyof typeof Ionicons.glyphMap;
  activeIcon: keyof typeof Ionicons.glyphMap;
}[] = [
  { id: 'home', label: 'Home', icon: 'home-outline', activeIcon: 'home' },
  { id: 'products', label: 'Catalog', icon: 'grid-outline', activeIcon: 'grid' },
  { id: 'workers', label: 'Artisans', icon: 'construct-outline', activeIcon: 'construct' },
  { id: 'orders', label: 'Orders', icon: 'bag-handle-outline', activeIcon: 'bag-handle' },
  { id: 'notifications', label: 'Alerts', icon: 'notifications-outline', activeIcon: 'notifications' },
];

const AppShell: React.FC = () => {
  const { activeTab, setActiveTab, modalScreen, setModalScreen, unreadCount, inAppBanner, dismissBanner } =
    useMobileApp();
  const [role, setRole] = useState<'customer' | 'vendor' | 'worker'>('customer');
  const [showSplash, setShowSplash] = useState(true);
  const insets = useSafeAreaInsets();

  // Guarantee Ionicons font is loaded in release APK builds
  useFonts(Ionicons.font);

  const topPadding =
    Platform.OS === 'android'
      ? Math.max(insets.top, RNStatusBar.currentHeight || 28) + 4
      : Math.max(insets.top, 8);
  const bottomPadding = Math.max(insets.bottom, 8);

  return (
    <View style={[styles.safeArea, { paddingTop: topPadding, paddingBottom: bottomPadding }]}>
      <StatusBar
        style={showSplash ? 'light' : 'dark'}
        backgroundColor={showSplash ? '#0F172A' : '#ffffff'}
      />

      {showSplash && <SplashScreenView onFinish={() => setShowSplash(false)} />}

      {/* Top Role Switcher: Customer | Vendor | Worker */}
      <View style={styles.roleBar}>
        {(['customer', 'vendor', 'worker'] as const).map((r) => {
          const active = role === r;
          return (
            <TouchableOpacity
              key={r}
              onPress={() => setRole(r)}
              style={[styles.rolePill, active && styles.rolePillActive]}
            >
              <Text style={[styles.roleText, active && styles.roleTextActive]}>
                {r === 'customer' ? 'Customer App' : r === 'vendor' ? 'Vendor Panel' : 'Worker Panel'}
              </Text>
            </TouchableOpacity>
          );
        })}
      </View>

      {/* Live In-App Notification Banner */}
      {inAppBanner && (
        <TouchableOpacity
          activeOpacity={0.9}
          onPress={() => {
            dismissBanner();
            setRole('customer');
            setActiveTab('notifications');
          }}
          style={[styles.banner, { top: topPadding + 48 }]}
        >
          <Ionicons name="notifications" size={18} color="#fff" />
          <View style={{ flex: 1 }}>
            <Text style={styles.bannerTitle} numberOfLines={1}>
              {inAppBanner.title}
            </Text>
            <Text style={styles.bannerMsg} numberOfLines={2}>
              {inAppBanner.message}
            </Text>
          </View>
          <TouchableOpacity onPress={dismissBanner}>
            <Ionicons name="close" size={18} color="#fff" />
          </TouchableOpacity>
        </TouchableOpacity>
      )}

      {/* Main Active Role / Tab */}
      <View style={{ flex: 1 }}>
        {role === 'vendor' ? (
          <VendorPanelScreen />
        ) : role === 'worker' ? (
          <WorkerPanelScreen />
        ) : (
          <>
            {activeTab === 'home' && <HomeScreen />}
            {activeTab === 'products' && <ProductsScreen />}
            {activeTab === 'workers' && <WorkersScreen />}
            {activeTab === 'orders' && <OrdersScreen />}
            {activeTab === 'notifications' && <NotificationsScreen />}
          </>
        )}
      </View>

      {/* Bottom Tab Navigation (Customer App) */}
      {role === 'customer' && (
        <View style={styles.tabBar}>
          {TABS.map((t) => {
            const active = activeTab === t.id;
            return (
              <TouchableOpacity
                key={t.id}
                onPress={() => setActiveTab(t.id)}
                style={styles.tabItem}
              >
                <View>
                  <Ionicons
                    name={active ? t.activeIcon : t.icon}
                    size={22}
                    color={active ? '#EC4899' : '#64748B'}
                  />
                  {t.id === 'notifications' && unreadCount > 0 && (
                    <View style={styles.tabBadge}>
                      <Text style={styles.tabBadgeText}>{unreadCount > 9 ? '9+' : unreadCount}</Text>
                    </View>
                  )}
                </View>
                <Text style={[styles.tabLabel, active && styles.tabLabelActive]}>{t.label}</Text>
              </TouchableOpacity>
            );
          })}
        </View>
      )}

      {/* Modal Stack for Product Detail, Cart, Checkout, Book Worker */}
      <Modal
        visible={modalScreen !== null}
        animationType="slide"
        onRequestClose={() => setModalScreen(null)}
      >
        <View style={[styles.safeArea, { paddingTop: topPadding, paddingBottom: bottomPadding }]}>
          {modalScreen === 'product-detail' && <ProductDetailScreen />}
          {modalScreen === 'cart' && <CartCheckoutModal mode="cart" />}
          {modalScreen === 'checkout' && <CartCheckoutModal mode="checkout" />}
          {modalScreen === 'book-worker' && <BookWorkerModal />}
        </View>
      </Modal>
    </View>
  );
};

export default function App() {
  return (
    <SafeAreaProvider>
      <MobileAppProvider>
        <AppShell />
      </MobileAppProvider>
    </SafeAreaProvider>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: '#ffffff' },
  roleBar: {
    flexDirection: 'row',
    backgroundColor: '#F1F5F9',
    padding: 4,
    marginHorizontal: 14,
    marginTop: 4,
    marginBottom: 6,
    borderRadius: 12,
    gap: 4,
  },
  rolePill: {
    flex: 1,
    paddingVertical: 7,
    borderRadius: 9,
    alignItems: 'center',
  },
  rolePillActive: {
    backgroundColor: '#EC4899',
  },
  roleText: {
    fontSize: 11,
    fontWeight: '700',
    color: '#475569',
  },
  roleTextActive: {
    color: '#ffffff',
    fontWeight: '900',
  },
  banner: {
    position: 'absolute',
    left: 14,
    right: 14,
    zIndex: 100,
    backgroundColor: '#0F172A',
    borderRadius: 14,
    padding: 12,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    shadowColor: '#000',
    shadowOpacity: 0.25,
    shadowRadius: 8,
    elevation: 6,
  },
  bannerTitle: { color: '#fff', fontSize: 12.5, fontWeight: '900' },
  bannerMsg: { color: '#e5e7eb', fontSize: 11.5, marginTop: 1 },
  tabBar: {
    flexDirection: 'row',
    backgroundColor: '#ffffff',
    borderTopWidth: 1,
    borderTopColor: '#E2E8F0',
    paddingTop: 8,
    paddingBottom: 4,
    paddingHorizontal: 6,
  },
  tabItem: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 3 },
  tabLabel: { fontSize: 10.5, fontWeight: '700', color: '#64748B' },
  tabLabelActive: { color: '#EC4899', fontWeight: '900' },
  tabBadge: {
    position: 'absolute',
    top: -4,
    right: -8,
    minWidth: 16,
    height: 16,
    borderRadius: 8,
    backgroundColor: '#EC4899',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 3,
  },
  tabBadgeText: { color: '#fff', fontSize: 9, fontWeight: '900' },
});
