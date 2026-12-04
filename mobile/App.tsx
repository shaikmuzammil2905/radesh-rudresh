import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet, Modal } from 'react-native';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';
import { Ionicons } from '@expo/vector-icons';
import { MobileAppProvider, useMobileApp } from './src/context/MobileAppContext';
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

const TABS: { id: ActiveTab; label: string; icon: keyof typeof Ionicons.glyphMap }[] = [
  { id: 'home', label: 'Home', icon: 'home-outline' },
  { id: 'products', label: 'Catalog', icon: 'grid-outline' },
  { id: 'workers', label: 'Artisans', icon: 'hammer-outline' },
  { id: 'orders', label: 'Orders', icon: 'receipt-outline' },
  { id: 'notifications', label: 'Alerts', icon: 'notifications-outline' },
];

const AppShell: React.FC = () => {
  const { activeTab, setActiveTab, modalScreen, setModalScreen, unreadCount, inAppBanner, dismissBanner } =
    useMobileApp();
  const [role, setRole] = React.useState<'customer' | 'vendor' | 'worker'>('customer');

  return (
    <SafeAreaView style={styles.safeArea} edges={['top', 'bottom']}>
      <StatusBar style="dark" />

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
            setActiveTab('notifications');
          }}
          style={styles.banner}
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
                    name={t.icon}
                    size={21}
                    color={active ? '#ec4899' : '#6b7280'}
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
        <SafeAreaView style={styles.safeArea} edges={['top', 'bottom']}>
          {modalScreen === 'product-detail' && <ProductDetailScreen />}
          {modalScreen === 'cart' && <CartCheckoutModal mode="cart" />}
          {modalScreen === 'checkout' && <CartCheckoutModal mode="checkout" />}
          {modalScreen === 'book-worker' && <BookWorkerModal />}
        </SafeAreaView>
      </Modal>
    </SafeAreaView>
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
  safeArea: { flex: 1, backgroundColor: '#fff' },
  roleBar: {
    flexDirection: 'row',
    backgroundColor: '#f1f5f9',
    padding: 4,
    marginHorizontal: 12,
    marginTop: 6,
    marginBottom: 4,
    borderRadius: 12,
    gap: 4,
  },
  rolePill: {
    flex: 1,
    paddingVertical: 6,
    borderRadius: 9,
    alignItems: 'center',
  },
  rolePillActive: {
    backgroundColor: '#111827',
  },
  roleText: {
    fontSize: 11,
    fontWeight: '700',
    color: '#4b5563',
  },
  roleTextActive: {
    color: '#fff',
    fontWeight: '900',
  },
  banner: {
    position: 'absolute',
    top: 48,
    left: 14,
    right: 14,
    zIndex: 100,
    backgroundColor: '#111827',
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
    backgroundColor: '#fff',
    borderTopWidth: 1,
    borderTopColor: '#e5e7eb',
    paddingVertical: 8,
    paddingHorizontal: 6,
  },
  tabItem: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 2 },
  tabLabel: { fontSize: 10, fontWeight: '700', color: '#6b7280' },
  tabLabelActive: { color: '#ec4899', fontWeight: '900' },
  tabBadge: {
    position: 'absolute',
    top: -4,
    right: -8,
    minWidth: 16,
    height: 16,
    borderRadius: 8,
    backgroundColor: '#ec4899',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 3,
  },
  tabBadgeText: { color: '#fff', fontSize: 9, fontWeight: '900' },
});
