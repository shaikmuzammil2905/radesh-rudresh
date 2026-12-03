import React from 'react';
import {
  View,
  Text,
  ScrollView,
  TextInput,
  TouchableOpacity,
  Image,
  StyleSheet,
  RefreshControl,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useMobileApp } from '../context/MobileAppContext';
import { resolveImageUrl } from '../config/api';
import { ProductCategory } from '../types';

const CATEGORIES: { id: ProductCategory; label: string; icon: keyof typeof Ionicons.glyphMap }[] = [
  { id: 'Marble', label: 'Marble', icon: 'layers-outline' },
  { id: 'Granite', label: 'Granite', icon: 'cube-outline' },
  { id: 'Tiles', label: 'Tiles', icon: 'grid-outline' },
  { id: 'Natural Stone', label: 'Natural Stone', icon: 'diamond-outline' },
  { id: 'Quartz', label: 'Quartz', icon: 'sparkles-outline' },
];

export const HomeScreen: React.FC = () => {
  const {
    apiBaseUrl,
    products,
    workers,
    loading,
    refreshAll,
    searchQuery,
    setSearchQuery,
    setSelectedCategory,
    setActiveTab,
    openProductDetail,
    openBookWorker,
    addToCart,
    cart,
    unreadCount,
    setModalScreen,
  } = useMobileApp();

  const cartCount = cart.length;
  const featuredProducts = products.slice(0, 6);
  const topWorkers = workers.slice(0, 4);

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={styles.content}
      refreshControl={<RefreshControl refreshing={loading} onRefresh={refreshAll} tintColor="#ec4899" />}
    >
      {/* Top App Header */}
      <View style={styles.header}>
        <View>
          <Text style={styles.brandTitle}>Radhesh &amp; Rudresh</Text>
          <Text style={styles.brandSub}>Marbles, Tiles &amp; Master Artisans</Text>
        </View>
        <View style={styles.headerActions}>
          <TouchableOpacity
            style={styles.iconBtn}
            onPress={() => setActiveTab('notifications')}
          >
            <Ionicons name="notifications-outline" size={20} color="#111827" />
            {unreadCount > 0 && (
              <View style={styles.badge}>
                <Text style={styles.badgeText}>{unreadCount > 9 ? '9+' : unreadCount}</Text>
              </View>
            )}
          </TouchableOpacity>
          <TouchableOpacity
            style={styles.iconBtn}
            onPress={() => setModalScreen('cart')}
          >
            <Ionicons name="bag-outline" size={20} color="#111827" />
            {cartCount > 0 && (
              <View style={styles.badge}>
                <Text style={styles.badgeText}>{cartCount}</Text>
              </View>
            )}
          </TouchableOpacity>
        </View>
      </View>

      {/* Search Bar */}
      <View style={styles.searchWrap}>
        <Ionicons name="search-outline" size={18} color="#9ca3af" />
        <TextInput
          value={searchQuery}
          onChangeText={(txt) => {
            setSearchQuery(txt);
          }}
          onSubmitEditing={() => setActiveTab('products')}
          placeholder="Search marbles, tiles, CERA, Kajaria..."
          placeholderTextColor="#9ca3af"
          style={styles.searchInput}
        />
        {searchQuery.length > 0 && (
          <TouchableOpacity onPress={() => setSearchQuery('')}>
            <Ionicons name="close-circle" size={18} color="#9ca3af" />
          </TouchableOpacity>
        )}
      </View>

      {/* Hero Promo Card */}
      <View style={styles.heroCard}>
        <View style={styles.heroBadge}>
          <Text style={styles.heroBadgeText}>DIRECT QUARRY &amp; BRAND PRICING</Text>
        </View>
        <Text style={styles.heroTitle}>Premium Marbles &amp; Tiles</Text>
        <Text style={styles.heroSubtitle}>
          Direct wholesale-grade stones, branded tiles &amp; verified craftsmen to your site.
        </Text>
        <View style={styles.heroBtns}>
          <TouchableOpacity
            style={styles.heroPrimaryBtn}
            onPress={() => {
              setSelectedCategory('Tiles');
              setActiveTab('products');
            }}
          >
            <Text style={styles.heroPrimaryBtnText}>Shop Tiles</Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={styles.heroSecondaryBtn}
            onPress={() => setActiveTab('workers')}
          >
            <Text style={styles.heroSecondaryBtnText}>Book Artisans</Text>
          </TouchableOpacity>
        </View>
      </View>

      {/* Categories Strip */}
      <View style={styles.sectionHeader}>
        <Text style={styles.sectionTitle}>Browse Categories</Text>
        <TouchableOpacity
          onPress={() => {
            setSelectedCategory('All');
            setActiveTab('products');
          }}
        >
          <Text style={styles.seeAll}>See All</Text>
        </TouchableOpacity>
      </View>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.catScroll}>
        {CATEGORIES.map((cat) => (
          <TouchableOpacity
            key={cat.id}
            style={styles.catChip}
            onPress={() => {
              setSelectedCategory(cat.id);
              setActiveTab('products');
            }}
          >
            <View style={styles.catIconBox}>
              <Ionicons name={cat.icon} size={18} color="#ec4899" />
            </View>
            <Text style={styles.catLabel}>{cat.label}</Text>
          </TouchableOpacity>
        ))}
      </ScrollView>

      {/* Featured Products Grid */}
      <View style={styles.sectionHeader}>
        <Text style={styles.sectionTitle}>Featured Catalog</Text>
        <TouchableOpacity onPress={() => setActiveTab('products')}>
          <Text style={styles.seeAll}>Explore</Text>
        </TouchableOpacity>
      </View>

      {featuredProducts.length === 0 ? (
        <View style={styles.emptyBox}>
          <Text style={styles.emptyText}>
            {loading ? 'Loading live catalog...' : 'No published products yet. Pull to refresh.'}
          </Text>
        </View>
      ) : (
        <View style={styles.grid}>
          {featuredProducts.map((p) => (
            <TouchableOpacity
              key={p.id}
              style={styles.card}
              activeOpacity={0.85}
              onPress={() => openProductDetail(p)}
            >
              <Image
                source={{ uri: resolveImageUrl(p.image, apiBaseUrl) }}
                style={styles.cardImg}
              />
              <View style={styles.cardBody}>
                <Text style={styles.cardMeta} numberOfLines={1}>
                  {p.category}
                  {p.companyBrand ? ` • ${p.companyBrand}` : ''}
                </Text>
                <Text style={styles.cardTitle} numberOfLines={1}>
                  {p.name}
                </Text>
                <View style={styles.priceRow}>
                  <Text style={styles.priceText}>₹{p.pricePerSqFt}</Text>
                  <Text style={styles.priceUnit}> / Sq.ft</Text>
                </View>
                <TouchableOpacity
                  style={styles.addBtn}
                  onPress={() => addToCart(p, 100)}
                >
                  <Ionicons name="add" size={14} color="#ec4899" />
                  <Text style={styles.addBtnText}>Add to Cart</Text>
                </TouchableOpacity>
              </View>
            </TouchableOpacity>
          ))}
        </View>
      )}

      {/* Nearby Verified Artisans */}
      <View style={styles.sectionHeader}>
        <Text style={styles.sectionTitle}>Verified Artisans Nearby</Text>
        <TouchableOpacity onPress={() => setActiveTab('workers')}>
          <Text style={styles.seeAll}>View All</Text>
        </TouchableOpacity>
      </View>

      <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.workerScroll}>
        {topWorkers.map((w) => (
          <TouchableOpacity
            key={w.id}
            style={styles.workerCard}
            onPress={() => openBookWorker(w)}
          >
            <Image
              source={{ uri: resolveImageUrl(w.photo, apiBaseUrl) }}
              style={styles.workerAvatar}
            />
            <Text style={styles.workerName} numberOfLines={1}>
              {w.name}
            </Text>
            <Text style={styles.workerSkill} numberOfLines={1}>
              {w.skill}
            </Text>
            <Text style={styles.workerRate}>₹{w.ratePerDay}/day</Text>
          </TouchableOpacity>
        ))}
      </ScrollView>
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#F8FAFC' },
  content: { padding: 16, paddingBottom: 96 },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 14,
  },
  brandTitle: { fontSize: 18, fontWeight: '900', color: '#111827' },
  brandSub: { fontSize: 11, color: '#6b7280', fontWeight: '600' },
  headerActions: { flexDirection: 'row', gap: 10 },
  iconBtn: {
    width: 40,
    height: 40,
    borderRadius: 12,
    backgroundColor: '#ffffff',
    borderWidth: 1,
    borderColor: '#e5e7eb',
    alignItems: 'center',
    justifyContent: 'center',
  },
  badge: {
    position: 'absolute',
    top: -4,
    right: -4,
    minWidth: 18,
    height: 18,
    borderRadius: 9,
    backgroundColor: '#ec4899',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 4,
  },
  badgeText: { color: '#fff', fontSize: 10, fontWeight: '800' },
  searchWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#fff',
    borderRadius: 14,
    borderWidth: 1,
    borderColor: '#e5e7eb',
    paddingHorizontal: 12,
    height: 44,
    marginBottom: 16,
    gap: 8,
  },
  searchInput: { flex: 1, fontSize: 13, fontWeight: '600', color: '#111827' },
  heroCard: {
    backgroundColor: '#111827',
    borderRadius: 20,
    padding: 18,
    marginBottom: 20,
  },
  heroBadge: {
    alignSelf: 'flex-start',
    backgroundColor: 'rgba(236,72,153,0.2)',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 8,
    marginBottom: 8,
  },
  heroBadgeText: { color: '#f9a8d4', fontSize: 10, fontWeight: '800' },
  heroTitle: { color: '#fff', fontSize: 20, fontWeight: '900', marginBottom: 4 },
  heroSubtitle: { color: '#d1d5db', fontSize: 12, lineHeight: 18, marginBottom: 14 },
  heroBtns: { flexDirection: 'row', gap: 10 },
  heroPrimaryBtn: {
    backgroundColor: '#ec4899',
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 12,
  },
  heroPrimaryBtnText: { color: '#fff', fontWeight: '800', fontSize: 12 },
  heroSecondaryBtn: {
    backgroundColor: 'rgba(255,255,255,0.12)',
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 12,
  },
  heroSecondaryBtnText: { color: '#fff', fontWeight: '700', fontSize: 12 },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 10,
  },
  sectionTitle: { fontSize: 15, fontWeight: '900', color: '#111827' },
  seeAll: { fontSize: 12, fontWeight: '700', color: '#ec4899' },
  catScroll: { marginBottom: 20 },
  catChip: {
    backgroundColor: '#fff',
    borderRadius: 14,
    borderWidth: 1,
    borderColor: '#e5e7eb',
    padding: 10,
    alignItems: 'center',
    marginRight: 10,
    width: 88,
  },
  catIconBox: {
    width: 36,
    height: 36,
    borderRadius: 10,
    backgroundColor: '#fdf2f8',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 6,
  },
  catLabel: { fontSize: 11, fontWeight: '700', color: '#374151', textAlign: 'center' },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    marginBottom: 16,
  },
  card: {
    width: '48.5%',
    backgroundColor: '#fff',
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#f1f5f9',
    overflow: 'hidden',
    marginBottom: 12,
  },
  cardImg: { width: '100%', height: 115, backgroundColor: '#f3f4f6' },
  cardBody: { padding: 10 },
  cardMeta: { fontSize: 10, fontWeight: '700', color: '#ec4899', marginBottom: 2 },
  cardTitle: { fontSize: 12.5, fontWeight: '800', color: '#111827', marginBottom: 4 },
  priceRow: { flexDirection: 'row', alignItems: 'baseline', marginBottom: 8 },
  priceText: { fontSize: 14, fontWeight: '900', color: '#ec4899' },
  priceUnit: { fontSize: 10, color: '#6b7280', fontWeight: '600' },
  addBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
    borderWidth: 1,
    borderColor: '#ec4899',
    borderRadius: 10,
    paddingVertical: 6,
  },
  addBtnText: { fontSize: 11, fontWeight: '800', color: '#ec4899' },
  emptyBox: {
    backgroundColor: '#fff',
    borderRadius: 16,
    padding: 24,
    alignItems: 'center',
    marginBottom: 20,
  },
  emptyText: { fontSize: 12, color: '#6b7280', fontWeight: '600' },
  workerScroll: { marginBottom: 12 },
  workerCard: {
    width: 132,
    backgroundColor: '#fff',
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#e5e7eb',
    padding: 12,
    alignItems: 'center',
    marginRight: 10,
  },
  workerAvatar: { width: 54, height: 54, borderRadius: 27, marginBottom: 8, backgroundColor: '#f3f4f6' },
  workerName: { fontSize: 12, fontWeight: '800', color: '#111827' },
  workerSkill: { fontSize: 10.5, color: '#6b7280', marginTop: 2 },
  workerRate: { fontSize: 11.5, fontWeight: '900', color: '#ec4899', marginTop: 6 },
});
