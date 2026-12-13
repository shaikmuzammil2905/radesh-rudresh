import React, { useState, useMemo } from 'react';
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
import { useMobileApp } from '../context/MobileAppContext';
import { getCleanProductImage } from '../utils/cleanImages';
import { AppIcon } from '../components/AppIcons';
import { GlobalLocationBar } from '../components/GlobalLocationBar';
import { ProductCategory } from '../types';

const ALL_CATEGORIES: ProductCategory[] = [
  'All',
  'Marble',
  'Granite',
  'Tiles',
  'Quartz',
  'Natural Stone',
  'Bathroom Collection',
  'Kitchen Collection',
];

export const ProductsScreen: React.FC = () => {
  const {
    apiBaseUrl,
    products,
    loading,
    refreshAll,
    selectedCategory,
    setSelectedCategory,
    searchQuery,
    setSearchQuery,
    openProductDetail,
    addToCart,
    wishlist,
    toggleWishlist,
    setModalScreen,
    cart,
  } = useMobileApp();

  const [sortBy, setSortBy] = useState<'popular' | 'price-low' | 'price-high'>('popular');

  const filtered = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const list = products.filter((p) => {
      const catOk = selectedCategory === 'All' || p.category === selectedCategory;
      const searchOk =
        !q ||
        p.name.toLowerCase().includes(q) ||
        p.category.toLowerCase().includes(q) ||
        (p.companyBrand && p.companyBrand.toLowerCase().includes(q));
      return catOk && searchOk;
    });
    if (sortBy === 'price-low') return [...list].sort((a, b) => a.pricePerSqFt - b.pricePerSqFt);
    if (sortBy === 'price-high') return [...list].sort((a, b) => b.pricePerSqFt - a.pricePerSqFt);
    return list;
  }, [products, selectedCategory, searchQuery, sortBy]);

  return (
    <View style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <Text style={styles.headerTitle}>Catalog</Text>
        <TouchableOpacity style={styles.cartBtn} onPress={() => setModalScreen('cart')}>
          <AppIcon name="bag" size={20} color="#0F172A" />
          {cart.length > 0 && (
            <View style={styles.badge}>
              <Text style={styles.badgeText}>{cart.length}</Text>
            </View>
          )}
        </TouchableOpacity>
      </View>

      <GlobalLocationBar />

      {/* Search & Non-Truncated Sort Row */}
      <View style={styles.searchRow}>
        <View style={styles.searchWrap}>
          <AppIcon name="search" size={17} color="#94A3B8" />
          <TextInput
            value={searchQuery}
            onChangeText={setSearchQuery}
            placeholder="Search products or brand..."
            placeholderTextColor="#94A3B8"
            style={styles.searchInput}
          />
        </View>
        <TouchableOpacity
          style={styles.sortBtn}
          onPress={() =>
            setSortBy((prev) =>
              prev === 'popular' ? 'price-low' : prev === 'price-low' ? 'price-high' : 'popular'
            )
          }
        >
          <Text style={styles.sortText} numberOfLines={1}>
            {sortBy === 'popular' ? 'Popular' : sortBy === 'price-low' ? 'Low to High' : 'High to Low'}
          </Text>
          <AppIcon name="sort" size={14} color="#334155" />
        </TouchableOpacity>
      </View>

      {/* Category Filter Pills (Properly padded, never overlaps grid below) */}
      <View style={styles.catBarWrap}>
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.catBarContent}
        >
          {ALL_CATEGORIES.map((cat) => {
            const active = selectedCategory === cat;
            return (
              <TouchableOpacity
                key={cat}
                onPress={() => setSelectedCategory(cat)}
                style={[styles.catPill, active && styles.catPillActive]}
              >
                <Text style={[styles.catPillText, active && styles.catPillTextActive]}>{cat}</Text>
              </TouchableOpacity>
            );
          })}
        </ScrollView>
      </View>

      {/* Products Grid */}
      <ScrollView
        contentContainerStyle={styles.gridContent}
        refreshControl={<RefreshControl refreshing={loading} onRefresh={refreshAll} tintColor="#EC4899" />}
      >
        <Text style={styles.countText}>Showing {filtered.length} products</Text>

        {filtered.length === 0 ? (
          <View style={styles.emptyBox}>
            <AppIcon name="cube" size={36} color="#CBD5E1" />
            <Text style={styles.emptyText}>No products match your filter.</Text>
          </View>
        ) : (
          <View style={styles.grid}>
            {filtered.map((p) => {
              const isFav = wishlist.includes(p.id);
              const isOut = p.stockStatus === 'Out of Stock';
              return (
                <View key={p.id} style={styles.card}>
                  <TouchableOpacity
                    activeOpacity={0.85}
                    onPress={() => openProductDetail(p)}
                    style={styles.cardImgWrap}
                  >
                    <Image
                      source={{ uri: getCleanProductImage(p, apiBaseUrl) }}
                      style={styles.cardImg}
                    />
                    <TouchableOpacity
                      style={styles.heartBtn}
                      onPress={() => toggleWishlist(p.id)}
                    >
                      <AppIcon
                        name={isFav ? 'heart-filled' : 'heart'}
                        size={15}
                        color={isFav ? '#EC4899' : '#475569'}
                      />
                    </TouchableOpacity>
                    <View style={[styles.stockTag, isOut && styles.stockTagOut]}>
                      <Text style={styles.stockTagText}>{p.stockStatus}</Text>
                    </View>
                  </TouchableOpacity>

                  <View style={styles.cardBody}>
                    <TouchableOpacity onPress={() => openProductDetail(p)}>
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
                    </TouchableOpacity>

                    <TouchableOpacity
                      style={styles.detailBtn}
                      onPress={() => openProductDetail(p)}
                    >
                      <Text style={styles.detailBtnText}>View Details</Text>
                    </TouchableOpacity>
                    <TouchableOpacity
                      disabled={isOut}
                      style={[styles.addBtn, isOut && styles.addBtnDisabled]}
                      onPress={() => addToCart(p, 100)}
                    >
                      <Text style={[styles.addBtnText, isOut && { color: '#9CA3AF' }]}>
                        {isOut ? 'Out of Stock' : '+ Add to Cart'}
                      </Text>
                    </TouchableOpacity>
                  </View>
                </View>
              );
            })}
          </View>
        )}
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
    paddingHorizontal: 16,
    paddingTop: 12,
    paddingBottom: 10,
    backgroundColor: '#fff',
    borderBottomWidth: 1,
    borderBottomColor: '#F1F5F9',
  },
  headerTitle: { fontSize: 18, fontWeight: '900', color: '#0F172A' },
  cartBtn: {
    width: 40,
    height: 40,
    borderRadius: 12,
    backgroundColor: '#fff',
    borderWidth: 1,
    borderColor: '#E2E8F0',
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
    backgroundColor: '#EC4899',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 4,
  },
  badgeText: { color: '#fff', fontSize: 10, fontWeight: '800' },
  searchRow: { flexDirection: 'row', paddingHorizontal: 16, paddingTop: 12, gap: 8 },
  searchWrap: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#fff',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    paddingHorizontal: 10,
    height: 42,
    gap: 6,
  },
  searchInput: { flex: 1, fontSize: 12.5, fontWeight: '600', color: '#0F172A' },
  sortBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 5,
    backgroundColor: '#fff',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    paddingHorizontal: 12,
    minWidth: 112,
    flexShrink: 0,
    height: 42,
  },
  sortText: { fontSize: 12, fontWeight: '700', color: '#334155' },
  catBarWrap: {
    paddingVertical: 12,
    flexShrink: 0,
  },
  catBarContent: {
    paddingHorizontal: 16,
    gap: 8,
    alignItems: 'center',
  },
  catPill: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 20,
    backgroundColor: '#fff',
    borderWidth: 1,
    borderColor: '#E2E8F0',
    justifyContent: 'center',
  },
  catPillActive: { backgroundColor: '#EC4899', borderColor: '#EC4899' },
  catPillText: { fontSize: 12, fontWeight: '700', color: '#475569' },
  catPillTextActive: { color: '#fff' },
  gridContent: { paddingHorizontal: 16, paddingTop: 4, paddingBottom: 16 },
  countText: { fontSize: 11.5, color: '#64748B', fontWeight: '600', marginBottom: 10 },
  emptyBox: { backgroundColor: '#fff', borderRadius: 16, padding: 36, alignItems: 'center', gap: 8 },
  emptyText: { fontSize: 13, color: '#64748B', fontWeight: '600' },
  grid: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between' },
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
  heartBtn: {
    position: 'absolute',
    top: 8,
    right: 8,
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: 'rgba(255,255,255,0.92)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  stockTag: {
    position: 'absolute',
    bottom: 8,
    left: 8,
    backgroundColor: '#10B981',
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 4,
  },
  stockTagOut: { backgroundColor: '#EF4444' },
  stockTagText: { color: '#fff', fontSize: 9, fontWeight: '900' },
  cardBody: { padding: 10 },
  cardMeta: { fontSize: 10, fontWeight: '700', color: '#EC4899', marginBottom: 2 },
  cardTitle: { fontSize: 12.5, fontWeight: '800', color: '#0F172A', marginBottom: 4 },
  priceRow: { flexDirection: 'row', alignItems: 'baseline', marginBottom: 8 },
  priceText: { fontSize: 14, fontWeight: '900', color: '#EC4899' },
  priceUnit: { fontSize: 10, color: '#64748B' },
  detailBtn: {
    backgroundColor: '#F8FAFC',
    borderWidth: 1,
    borderColor: '#E2E8F0',
    borderRadius: 10,
    paddingVertical: 6,
    alignItems: 'center',
    marginBottom: 6,
  },
  detailBtnText: { fontSize: 11, fontWeight: '700', color: '#334155' },
  addBtn: {
    backgroundColor: '#EC4899',
    borderRadius: 10,
    paddingVertical: 7,
    alignItems: 'center',
  },
  addBtnDisabled: { backgroundColor: '#F1F5F9' },
  addBtnText: { fontSize: 11, fontWeight: '800', color: '#fff' },
});
