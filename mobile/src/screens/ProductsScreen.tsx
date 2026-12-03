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
import { Ionicons } from '@expo/vector-icons';
import { useMobileApp } from '../context/MobileAppContext';
import { resolveImageUrl } from '../config/api';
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
          <Ionicons name="bag-outline" size={20} color="#111827" />
          {cart.length > 0 && (
            <View style={styles.badge}>
              <Text style={styles.badgeText}>{cart.length}</Text>
            </View>
          )}
        </TouchableOpacity>
      </View>

      {/* Search & Sort */}
      <View style={styles.searchRow}>
        <View style={styles.searchWrap}>
          <Ionicons name="search-outline" size={17} color="#9ca3af" />
          <TextInput
            value={searchQuery}
            onChangeText={setSearchQuery}
            placeholder="Search products or brand..."
            placeholderTextColor="#9ca3af"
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
          <Ionicons name="swap-vertical-outline" size={16} color="#374151" />
          <Text style={styles.sortText}>
            {sortBy === 'popular' ? 'Popular' : sortBy === 'price-low' ? 'Low ₹' : 'High ₹'}
          </Text>
        </TouchableOpacity>
      </View>

      {/* Category Chips */}
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        style={styles.catBar}
        contentContainerStyle={{ paddingHorizontal: 16 }}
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

      {/* Products Grid */}
      <ScrollView
        contentContainerStyle={styles.gridContent}
        refreshControl={<RefreshControl refreshing={loading} onRefresh={refreshAll} tintColor="#ec4899" />}
      >
        <Text style={styles.countText}>Showing {filtered.length} products</Text>

        {filtered.length === 0 ? (
          <View style={styles.emptyBox}>
            <Ionicons name="cube-outline" size={36} color="#cbd5e1" />
            <Text style={styles.emptyText}>No products match your filter.</Text>
          </View>
        ) : (
          <View style={styles.grid}>
            {filtered.map((p) => {
              const isFav = wishlist.includes(p.id);
              const isOut = p.stockStatus === 'Out of Stock';
              return (
                <View key={p.id} style={styles.card}>
                  <TouchableOpacity activeOpacity={0.85} onPress={() => openProductDetail(p)}>
                    <Image
                      source={{ uri: resolveImageUrl(p.image, apiBaseUrl) }}
                      style={styles.cardImg}
                    />
                    <TouchableOpacity
                      style={styles.heartBtn}
                      onPress={() => toggleWishlist(p.id)}
                    >
                      <Ionicons
                        name={isFav ? 'heart' : 'heart-outline'}
                        size={16}
                        color={isFav ? '#ec4899' : '#4b5563'}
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
                      <Text style={[styles.addBtnText, isOut && { color: '#9ca3af' }]}>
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
    borderBottomColor: '#f1f5f9',
  },
  headerTitle: { fontSize: 18, fontWeight: '900', color: '#111827' },
  cartBtn: {
    width: 38,
    height: 38,
    borderRadius: 12,
    backgroundColor: '#f8fafc',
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
  searchRow: { flexDirection: 'row', paddingHorizontal: 16, paddingTop: 12, gap: 8 },
  searchWrap: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#fff',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#e5e7eb',
    paddingHorizontal: 10,
    height: 40,
    gap: 6,
  },
  searchInput: { flex: 1, fontSize: 12.5, fontWeight: '600', color: '#111827' },
  sortBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: '#fff',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#e5e7eb',
    paddingHorizontal: 10,
    height: 40,
  },
  sortText: { fontSize: 11.5, fontWeight: '700', color: '#374151' },
  catBar: { maxHeight: 48, marginTop: 10 },
  catPill: {
    paddingHorizontal: 14,
    paddingVertical: 7,
    borderRadius: 20,
    backgroundColor: '#fff',
    borderWidth: 1,
    borderColor: '#e5e7eb',
    marginRight: 8,
    height: 34,
    justifyContent: 'center',
  },
  catPillActive: { backgroundColor: '#ec4899', borderColor: '#ec4899' },
  catPillText: { fontSize: 12, fontWeight: '700', color: '#4b5563' },
  catPillTextActive: { color: '#fff' },
  gridContent: { padding: 16, paddingBottom: 96 },
  countText: { fontSize: 11.5, color: '#6b7280', fontWeight: '600', marginBottom: 10 },
  emptyBox: { backgroundColor: '#fff', borderRadius: 16, padding: 36, alignItems: 'center', gap: 8 },
  emptyText: { fontSize: 13, color: '#6b7280', fontWeight: '600' },
  grid: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between' },
  card: {
    width: '48.5%',
    backgroundColor: '#fff',
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#f1f5f9',
    overflow: 'hidden',
    marginBottom: 12,
  },
  cardImg: { width: '100%', height: 120, backgroundColor: '#f3f4f6' },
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
    backgroundColor: '#10b981',
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 4,
  },
  stockTagOut: { backgroundColor: '#ef4444' },
  stockTagText: { color: '#fff', fontSize: 9, fontWeight: '900' },
  cardBody: { padding: 10 },
  cardMeta: { fontSize: 10, fontWeight: '700', color: '#ec4899', marginBottom: 2 },
  cardTitle: { fontSize: 12.5, fontWeight: '800', color: '#111827', marginBottom: 4 },
  priceRow: { flexDirection: 'row', alignItems: 'baseline', marginBottom: 8 },
  priceText: { fontSize: 14, fontWeight: '900', color: '#ec4899' },
  priceUnit: { fontSize: 10, color: '#6b7280' },
  detailBtn: {
    backgroundColor: '#f8fafc',
    borderWidth: 1,
    borderColor: '#e5e7eb',
    borderRadius: 10,
    paddingVertical: 6,
    alignItems: 'center',
    marginBottom: 6,
  },
  detailBtnText: { fontSize: 11, fontWeight: '700', color: '#374151' },
  addBtn: {
    backgroundColor: '#ec4899',
    borderRadius: 10,
    paddingVertical: 7,
    alignItems: 'center',
  },
  addBtnDisabled: { backgroundColor: '#f3f4f6' },
  addBtnText: { fontSize: 11, fontWeight: '800', color: '#fff' },
});
