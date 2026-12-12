import React from 'react';
import {
  View,
  Text,
  ScrollView,
  TextInput,
  TouchableOpacity,
  Image,
  ImageBackground,
  StyleSheet,
  RefreshControl,
} from 'react-native';
import { useMobileApp } from '../context/MobileAppContext';
import { resolveImageUrl } from '../config/api';
import { CLEAN_CATEGORY_IMAGES, HERO_BANNER_IMAGE, getCleanProductImage } from '../utils/cleanImages';
import { AppIcon } from '../components/AppIcons';
import { ProductCategory } from '../types';

const CATEGORIES: { id: ProductCategory; label: string; image: string }[] = [
  { id: 'Marble', label: 'Marble', image: CLEAN_CATEGORY_IMAGES.Marble },
  { id: 'Granite', label: 'Granite', image: CLEAN_CATEGORY_IMAGES.Granite },
  { id: 'Tiles', label: 'Tiles', image: CLEAN_CATEGORY_IMAGES.Tiles },
  { id: 'Natural Stone', label: 'Natural Stone', image: CLEAN_CATEGORY_IMAGES['Natural Stone'] },
  { id: 'Quartz', label: 'Quartz', image: CLEAN_CATEGORY_IMAGES.Quartz },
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
    setModalScreen,
    currentUser,
    setAuthModalOpen,
    setAccountMenuOpen,
    detectedAddress,
    detectingLocation,
    detectCurrentLocation,
  } = useMobileApp();

  const activeLocationText = currentUser?.address || detectedAddress;

  const cartCount = cart.length;
  const featuredProducts = products.slice(0, 6);
  const topWorkers = workers.slice(0, 4);

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={styles.content}
      refreshControl={<RefreshControl refreshing={loading} onRefresh={refreshAll} tintColor="#EC4899" />}
    >
      {/* Top App Header */}
      <View style={styles.header}>
        <View style={styles.brandRow}>
          <Image
            source={require('../../assets/icon.png')}
            style={styles.brandLogo}
            resizeMode="contain"
          />
          <View>
            <Text style={styles.brandTitle}>Radhesh &amp; Rudresh</Text>
            <Text style={styles.brandSub}>Marbles, Tiles &amp; Master Artisans</Text>
          </View>
        </View>
        <View style={styles.headerActions}>
          <TouchableOpacity
            style={styles.iconBtn}
            onPress={() => setModalScreen('cart')}
            accessibilityLabel="Cart"
          >
            <AppIcon name="bag" size={20} color="#0F172A" />
            {cartCount > 0 && (
              <View style={styles.badge}>
                <Text style={styles.badgeText}>{cartCount}</Text>
              </View>
            )}
          </TouchableOpacity>

          {currentUser ? (
            <TouchableOpacity
              style={styles.userPillBtn}
              onPress={() => setAccountMenuOpen(true)}
            >
              <AppIcon name="user" size={16} color="#EC4899" />
              <Text style={styles.userPillText} numberOfLines={1}>
                {currentUser.role.charAt(0).toUpperCase() + currentUser.role.slice(1)}
              </Text>
            </TouchableOpacity>
          ) : (
            <TouchableOpacity
              style={styles.loginPillBtn}
              onPress={() => setAuthModalOpen(true)}
            >
              <AppIcon name="user" size={15} color="#ffffff" />
              <Text style={styles.loginPillText}>Login</Text>
            </TouchableOpacity>
          )}
        </View>
      </View>

      {/* Global Detected Location Bar */}
      <View
        style={{
          flexDirection: 'row',
          alignItems: 'center',
          justifyContent: 'space-between',
          backgroundColor: '#FFFBEB',
          borderWidth: 1,
          borderColor: '#FDE68A',
          borderRadius: 12,
          paddingHorizontal: 12,
          paddingVertical: 8,
          marginBottom: 10,
          gap: 8,
        }}
      >
        <Text style={{ flex: 1, fontSize: 11.5, color: '#78350F', fontWeight: '600' }} numberOfLines={1}>
          📍 {detectingLocation ? 'Detecting your location...' : activeLocationText || 'Tap Auto-Detect for location'}
        </Text>
        <TouchableOpacity onPress={detectCurrentLocation}>
          <Text style={{ fontSize: 11.5, fontWeight: '800', color: '#B45309', textDecorationLine: 'underline' }}>
            {detectingLocation ? 'Updating...' : 'Auto-Detect'}
          </Text>
        </TouchableOpacity>
      </View>

      {/* Search Bar */}
      <View style={styles.searchWrap}>
        <AppIcon name="search" size={18} color="#94A3B8" />
        <TextInput
          value={searchQuery}
          onChangeText={setSearchQuery}
          onSubmitEditing={() => setActiveTab('products')}
          placeholder="Search marbles, tiles, CERA, Kajaria..."
          placeholderTextColor="#94A3B8"
          style={styles.searchInput}
        />
        {searchQuery.length > 0 && (
          <TouchableOpacity onPress={() => setSearchQuery('')}>
            <AppIcon name="close" size={18} color="#94A3B8" />
          </TouchableOpacity>
        )}
      </View>

      {/* Full-Bleed Architectural Hero Banner */}
      <ImageBackground
        source={{ uri: HERO_BANNER_IMAGE }}
        style={styles.heroBanner}
        imageStyle={styles.heroBgImage}
      >
        <View style={styles.heroOverlay}>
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
      </ImageBackground>

      {/* Browse Categories with High-Res Material Swatches */}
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
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        style={styles.catScroll}
        contentContainerStyle={styles.catScrollContent}
      >
        {CATEGORIES.map((cat) => (
          <TouchableOpacity
            key={cat.id}
            style={styles.catChip}
            onPress={() => {
              setSelectedCategory(cat.id);
              setActiveTab('products');
            }}
          >
            <Image
              source={{ uri: cat.image }}
              style={styles.catThumb}
            />
            <Text style={styles.catLabel} numberOfLines={2}>
              {cat.label}
            </Text>
          </TouchableOpacity>
        ))}
      </ScrollView>

      {/* Featured Catalog Grid */}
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
              <View style={styles.cardImgWrap}>
                <Image
                  source={{ uri: getCleanProductImage(p, apiBaseUrl) }}
                  style={styles.cardImg}
                />
                <View style={styles.qualityTag}>
                  <Text style={styles.qualityTagText}>
                    {p.tileQuality || 'Premium Quality'}
                  </Text>
                </View>
              </View>
              <View style={styles.cardBody}>
                <Text style={styles.cardMeta} numberOfLines={1}>
                  {p.category}
                  {p.companyBrand ? ` • ${p.companyBrand}` : ''}
                </Text>
                <Text style={styles.cardTitle} numberOfLines={1}>
                  {p.name}
                </Text>
                <View style={styles.ratingRow}>
                  <AppIcon name="star" size={12} color="#F59E0B" />
                  <Text style={styles.ratingText}>{p.rating || 4.8}</Text>
                </View>
                <View style={styles.priceRow}>
                  <Text style={styles.priceText}>₹{p.pricePerSqFt}</Text>
                  <Text style={styles.priceUnit}> / Sq.ft</Text>
                </View>
                <TouchableOpacity
                  style={styles.addBtn}
                  onPress={() => addToCart(p, 100)}
                >
                  <AppIcon name="plus" size={13} color="#EC4899" />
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

      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        style={styles.workerScroll}
        contentContainerStyle={styles.catScrollContent}
      >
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
  content: { padding: 16, paddingBottom: 16 },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 14,
  },
  brandRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  brandLogo: { width: 36, height: 36, borderRadius: 10, backgroundColor: '#fff' },
  brandTitle: { fontSize: 17, fontWeight: '900', color: '#0F172A' },
  brandSub: { fontSize: 11, color: '#64748B', fontWeight: '600' },
  headerActions: { flexDirection: 'row', gap: 10 },
  iconBtn: {
    width: 40,
    height: 40,
    borderRadius: 12,
    backgroundColor: '#ffffff',
    borderWidth: 1,
    borderColor: '#E2E8F0',
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#000',
    shadowOpacity: 0.04,
    shadowRadius: 4,
    elevation: 1,
  },
  loginPillBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    height: 40,
    paddingHorizontal: 12,
    borderRadius: 12,
    backgroundColor: '#EC4899',
  },
  loginPillText: { color: '#ffffff', fontSize: 12, fontWeight: '800' },
  userPillBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    height: 40,
    paddingHorizontal: 10,
    borderRadius: 12,
    backgroundColor: '#FDF2F8',
    borderWidth: 1,
    borderColor: '#FBCFE8',
  },
  userPillText: { color: '#DB2777', fontSize: 11.5, fontWeight: '800' },
  badge: {
    position: 'absolute',
    top: -4,
    right: -4,
    minWidth: 18,
    height: 18,
    borderRadius: 9,
    backgroundColor: '#EC4899',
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
    borderColor: '#E2E8F0',
    paddingHorizontal: 12,
    height: 44,
    marginBottom: 16,
    gap: 8,
  },
  searchInput: { flex: 1, fontSize: 13, fontWeight: '600', color: '#0F172A' },
  heroBanner: {
    borderRadius: 20,
    overflow: 'hidden',
    marginBottom: 20,
    backgroundColor: '#0F172A',
  },
  heroBgImage: {
    borderRadius: 20,
  },
  heroOverlay: {
    backgroundColor: 'rgba(15, 23, 42, 0.72)',
    padding: 18,
  },
  heroBadge: {
    alignSelf: 'flex-start',
    backgroundColor: 'rgba(212, 175, 55, 0.22)',
    borderWidth: 1,
    borderColor: 'rgba(212, 175, 55, 0.5)',
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: 8,
    marginBottom: 8,
  },
  heroBadgeText: { color: '#FDE68A', fontSize: 10, fontWeight: '800', letterSpacing: 0.5 },
  heroTitle: { color: '#fff', fontSize: 21, fontWeight: '900', marginBottom: 4 },
  heroSubtitle: { color: '#E2E8F0', fontSize: 12, lineHeight: 18, marginBottom: 14 },
  heroBtns: { flexDirection: 'row', gap: 10 },
  heroPrimaryBtn: {
    backgroundColor: '#EC4899',
    paddingHorizontal: 18,
    paddingVertical: 10,
    borderRadius: 12,
  },
  heroPrimaryBtnText: { color: '#fff', fontWeight: '800', fontSize: 12.5 },
  heroSecondaryBtn: {
    backgroundColor: 'rgba(255,255,255,0.16)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.3)',
    paddingHorizontal: 18,
    paddingVertical: 10,
    borderRadius: 12,
  },
  heroSecondaryBtnText: { color: '#fff', fontWeight: '700', fontSize: 12.5 },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 10,
  },
  sectionTitle: { fontSize: 15.5, fontWeight: '900', color: '#0F172A' },
  seeAll: { fontSize: 12, fontWeight: '700', color: '#EC4899' },
  catScroll: { marginHorizontal: -16, marginBottom: 20 },
  catScrollContent: { paddingHorizontal: 16 },
  catChip: {
    backgroundColor: '#fff',
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    padding: 8,
    alignItems: 'center',
    marginRight: 10,
    width: 96,
  },
  catThumb: {
    width: 72,
    height: 56,
    borderRadius: 12,
    backgroundColor: '#F1F5F9',
    marginBottom: 6,
  },
  catLabel: { fontSize: 11, fontWeight: '800', color: '#1E293B', textAlign: 'center' },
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
    borderColor: '#E2E8F0',
    overflow: 'hidden',
    marginBottom: 12,
  },
  cardImgWrap: { position: 'relative', width: '100%', aspectRatio: 4 / 3, backgroundColor: '#F1F5F9' },
  cardImg: { width: '100%', height: '100%' },
  qualityTag: {
    position: 'absolute',
    top: 8,
    left: 8,
    backgroundColor: 'rgba(15, 23, 42, 0.82)',
    paddingHorizontal: 7,
    paddingVertical: 3,
    borderRadius: 6,
  },
  qualityTagText: { color: '#FDE68A', fontSize: 9, fontWeight: '800' },
  cardBody: { padding: 10 },
  cardMeta: { fontSize: 10, fontWeight: '700', color: '#EC4899', marginBottom: 2 },
  cardTitle: { fontSize: 13, fontWeight: '800', color: '#0F172A', marginBottom: 3 },
  ratingRow: { flexDirection: 'row', alignItems: 'center', gap: 3, marginBottom: 4 },
  ratingText: { fontSize: 11, fontWeight: '700', color: '#475569' },
  priceRow: { flexDirection: 'row', alignItems: 'baseline', marginBottom: 8 },
  priceText: { fontSize: 14.5, fontWeight: '900', color: '#EC4899' },
  priceUnit: { fontSize: 10, color: '#64748B', fontWeight: '600' },
  addBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 5,
    borderWidth: 1.2,
    borderColor: '#EC4899',
    borderRadius: 10,
    paddingVertical: 7,
  },
  addBtnText: { fontSize: 11, fontWeight: '800', color: '#EC4899' },
  emptyBox: {
    backgroundColor: '#fff',
    borderRadius: 16,
    padding: 24,
    alignItems: 'center',
    marginBottom: 20,
  },
  emptyText: { fontSize: 12, color: '#64748B', fontWeight: '600' },
  workerScroll: { marginHorizontal: -16, marginBottom: 12 },
  workerCard: {
    width: 132,
    backgroundColor: '#fff',
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    padding: 12,
    alignItems: 'center',
    marginRight: 10,
  },
  workerAvatar: { width: 54, height: 54, borderRadius: 27, marginBottom: 8, backgroundColor: '#F1F5F9' },
  workerName: { fontSize: 12, fontWeight: '800', color: '#0F172A' },
  workerSkill: { fontSize: 10.5, color: '#64748B', marginTop: 2 },
  workerRate: { fontSize: 11.5, fontWeight: '900', color: '#EC4899', marginTop: 6 },
});
