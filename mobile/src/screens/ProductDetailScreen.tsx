import React, { useState } from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  Image,
  StyleSheet,
  Dimensions,
} from 'react-native';
import { useMobileApp } from '../context/MobileAppContext';
import { getCleanProductImage } from '../utils/cleanImages';
import { getProductSpecEntries } from '../utils/productSpecs';
import { AppIcon } from '../components/AppIcons';

const { width: SCREEN_WIDTH } = Dimensions.get('window');

export const ProductDetailScreen: React.FC = () => {
  const {
    apiBaseUrl,
    selectedProduct,
    setModalScreen,
    addToCart,
    wishlist,
    toggleWishlist,
  } = useMobileApp();

  const [activeIdx, setActiveIdx] = useState(0);
  const [areaSqFt, setAreaSqFt] = useState(100);

  if (!selectedProduct) return null;

  const gallery = Array.from(
    new Set(
      [selectedProduct.image, ...(selectedProduct.galleryImages || [])].filter(
        (u): u is string => Boolean(u && u.trim())
      )
    )
  );
  const isFav = wishlist.includes(selectedProduct.id);
  const specs = getProductSpecEntries(selectedProduct);
  const subtotal = areaSqFt * selectedProduct.pricePerSqFt;
  const gst = Math.round(subtotal * 0.18);
  const delivery = subtotal > 25000 ? 0 : 500;
  const total = subtotal + gst + delivery;

  return (
    <View style={styles.container}>
      {/* Top Bar */}
      <View style={styles.topBar}>
        <TouchableOpacity style={styles.topBtn} onPress={() => setModalScreen(null)}>
          <AppIcon name="back" size={20} color="#111827" />
        </TouchableOpacity>
        <Text style={styles.topTitle}>Product Details</Text>
        <View style={styles.topRight}>
          <TouchableOpacity style={styles.topBtn} onPress={() => toggleWishlist(selectedProduct.id)}>
            <AppIcon
              name={isFav ? 'heart-filled' : 'heart'}
              size={20}
              color={isFav ? '#ec4899' : '#111827'}
            />
          </TouchableOpacity>
          <TouchableOpacity style={styles.topBtn} onPress={() => setModalScreen('cart')}>
            <AppIcon name="bag" size={20} color="#111827" />
          </TouchableOpacity>
        </View>
      </View>

      <ScrollView contentContainerStyle={styles.scrollContent}>
        {/* Swipeable Main Image Gallery */}
        <ScrollView
          horizontal
          pagingEnabled
          showsHorizontalScrollIndicator={false}
          onMomentumScrollEnd={(e) => {
            const idx = Math.round(e.nativeEvent.contentOffset.x / SCREEN_WIDTH);
            setActiveIdx(idx);
          }}
        >
          {gallery.map((img, i) => (
            <Image
              key={`${img}-${i}`}
              source={{ uri: i === 0 ? getCleanProductImage(selectedProduct, apiBaseUrl) : getCleanProductImage({ ...selectedProduct, image: img }, apiBaseUrl) }}
              style={styles.heroImg}
            />
          ))}
        </ScrollView>

        {/* Thumbnails (only when >1 image) */}
        {gallery.length > 1 && (
          <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.thumbRow}>
            {gallery.map((img, idx) => (
              <TouchableOpacity
                key={`${img}-thumb-${idx}`}
                onPress={() => setActiveIdx(idx)}
                style={[styles.thumbBox, activeIdx === idx && styles.thumbBoxActive]}
              >
                <Image
                  source={{ uri: idx === 0 ? getCleanProductImage(selectedProduct, apiBaseUrl) : getCleanProductImage({ ...selectedProduct, image: img }, apiBaseUrl) }}
                  style={styles.thumbImg}
                />
              </TouchableOpacity>
            ))}
          </ScrollView>
        )}

        <View style={styles.body}>
          {/* Badges & Stock */}
          <View style={styles.badgeRow}>
            <View style={styles.badgeLeft}>
              <View style={styles.catBadge}>
                <Text style={styles.catBadgeText}>{selectedProduct.category}</Text>
              </View>
              {selectedProduct.companyBrand && (
                <View style={styles.brandBadge}>
                  <Text style={styles.brandBadgeText}>{selectedProduct.companyBrand}</Text>
                </View>
              )}
            </View>
            <View style={styles.stockBadge}>
              <Text style={styles.stockBadgeText}>
                Available Stock: {selectedProduct.availableStockSqFt.toLocaleString('en-IN')} Sq. Ft.
              </Text>
            </View>
          </View>

          <Text style={styles.title}>{selectedProduct.name}</Text>

          <View style={styles.priceRow}>
            <Text style={styles.price}>₹{selectedProduct.pricePerSqFt}</Text>
            <Text style={styles.priceUnit}> / Sq.ft</Text>
          </View>

          <View style={styles.ratingRow}>
            <AppIcon name="star" size={15} color="#f59e0b" />
            <Text style={styles.ratingVal}>{selectedProduct.rating}</Text>
            <Text style={styles.ratingCnt}>({selectedProduct.reviewCount} Reviews)</Text>
          </View>

          {/* Complete Product Specifications Table */}
          <View style={styles.specCard}>
            <Text style={styles.specHeading}>PRODUCT SPECIFICATIONS</Text>
            {specs.map((item) => (
              <View key={item.label} style={styles.specRow}>
                <Text style={styles.specLabel}>• {item.label}</Text>
                <Text style={styles.specValue}>{item.value}</Text>
              </View>
            ))}
          </View>

          {/* Description */}
          {Boolean(selectedProduct.description) && (
            <View style={styles.descCard}>
              <Text style={styles.specHeading}>DESCRIPTION</Text>
              <Text style={styles.descText}>{selectedProduct.description}</Text>
            </View>
          )}

          {/* Required Area Calculator */}
          <View style={styles.calcCard}>
            <View style={styles.calcHeader}>
              <View>
                <Text style={styles.calcTitle}>Required Area</Text>
                <Text style={styles.calcSub}>Calculate pricing for your site</Text>
              </View>
              <View style={styles.stepper}>
                <TouchableOpacity
                  style={styles.stepBtn}
                  onPress={() => setAreaSqFt((prev) => Math.max(10, prev - 25))}
                >
                  <AppIcon name="minus" size={16} color="#374151" />
                </TouchableOpacity>
                <Text style={styles.stepVal}>{areaSqFt} Sq.ft</Text>
                <TouchableOpacity
                  style={[styles.stepBtn, styles.stepBtnAdd]}
                  onPress={() => setAreaSqFt((prev) => prev + 25)}
                >
                  <AppIcon name="plus" size={16} color="#ec4899" />
                </TouchableOpacity>
              </View>
            </View>

            <View style={styles.presetRow}>
              {[50, 100, 250, 500, 1000].map((preset) => (
                <TouchableOpacity
                  key={preset}
                  onPress={() => setAreaSqFt(preset)}
                  style={[styles.presetChip, areaSqFt === preset && styles.presetChipActive]}
                >
                  <Text style={[styles.presetText, areaSqFt === preset && styles.presetTextActive]}>
                    {preset}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>

            <View style={styles.breakdown}>
              <View style={styles.breakRow}>
                <Text style={styles.breakLabel}>Subtotal ({areaSqFt} Sq.ft)</Text>
                <Text style={styles.breakVal}>₹{subtotal.toLocaleString('en-IN')}</Text>
              </View>
              <View style={styles.breakRow}>
                <Text style={styles.breakLabel}>GST (18%)</Text>
                <Text style={styles.breakVal}>₹{gst.toLocaleString('en-IN')}</Text>
              </View>
              <View style={styles.breakRow}>
                <Text style={styles.breakLabel}>Delivery</Text>
                <Text style={styles.breakVal}>{delivery === 0 ? 'FREE' : `₹${delivery}`}</Text>
              </View>
              <View style={[styles.breakRow, styles.breakTotalRow]}>
                <Text style={styles.breakTotalLabel}>Estimated Total</Text>
                <Text style={styles.breakTotalVal}>₹{total.toLocaleString('en-IN')}</Text>
              </View>
            </View>
          </View>
        </View>
      </ScrollView>

      {/* Bottom Sticky Action Bar */}
      <View style={styles.footer}>
        <TouchableOpacity
          style={styles.cartActionBtn}
          onPress={() => addToCart(selectedProduct, areaSqFt)}
        >
          <Text style={styles.cartActionText}>Add to Cart</Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={styles.buyActionBtn}
          onPress={() => {
            addToCart(selectedProduct, areaSqFt);
            setModalScreen('cart');
          }}
        >
          <Text style={styles.buyActionText}>Buy Now</Text>
        </TouchableOpacity>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#fff' },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: '#f1f5f9',
  },
  topBtn: { padding: 6 },
  topTitle: { fontSize: 15, fontWeight: '900', color: '#111827' },
  topRight: { flexDirection: 'row', gap: 6 },
  scrollContent: { paddingBottom: 100 },
  heroImg: { width: SCREEN_WIDTH, height: 270, backgroundColor: '#f3f4f6' },
  thumbRow: { paddingHorizontal: 14, paddingVertical: 10, borderBottomWidth: 1, borderBottomColor: '#f1f5f9' },
  thumbBox: {
    width: 60,
    height: 54,
    borderRadius: 10,
    overflow: 'hidden',
    borderWidth: 2,
    borderColor: '#e5e7eb',
    marginRight: 8,
  },
  thumbBoxActive: { borderColor: '#ec4899' },
  thumbImg: { width: '100%', height: '100%' },
  body: { padding: 16, gap: 12 },
  badgeRow: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: 6 },
  badgeLeft: { flexDirection: 'row', gap: 6 },
  catBadge: { backgroundColor: '#fdf2f8', paddingHorizontal: 8, paddingVertical: 4, borderRadius: 6 },
  catBadgeText: { color: '#db2777', fontSize: 11, fontWeight: '800' },
  brandBadge: { backgroundColor: '#f1f5f9', paddingHorizontal: 8, paddingVertical: 4, borderRadius: 6 },
  brandBadgeText: { color: '#374151', fontSize: 11, fontWeight: '800' },
  stockBadge: { backgroundColor: '#ecfdf5', paddingHorizontal: 8, paddingVertical: 4, borderRadius: 12 },
  stockBadgeText: { color: '#059669', fontSize: 10.5, fontWeight: '800' },
  title: { fontSize: 20, fontWeight: '900', color: '#111827' },
  priceRow: { flexDirection: 'row', alignItems: 'baseline' },
  price: { fontSize: 24, fontWeight: '900', color: '#ec4899' },
  priceUnit: { fontSize: 12, color: '#6b7280', fontWeight: '600' },
  ratingRow: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  ratingVal: { fontSize: 13, fontWeight: '800', color: '#111827' },
  ratingCnt: { fontSize: 12, color: '#6b7280' },
  specCard: {
    backgroundColor: '#f8fafc',
    borderRadius: 16,
    padding: 14,
    borderWidth: 1,
    borderColor: '#f1f5f9',
  },
  specHeading: { fontSize: 11, fontWeight: '900', color: '#111827', letterSpacing: 0.6, marginBottom: 8 },
  specRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 6,
    borderBottomWidth: 1,
    borderBottomColor: '#e2e8f0',
  },
  specLabel: { fontSize: 12, color: '#6b7280' },
  specValue: { fontSize: 12, fontWeight: '800', color: '#1f2937', maxWidth: '58%', textAlign: 'right' },
  descCard: {
    backgroundColor: '#f8fafc',
    borderRadius: 16,
    padding: 14,
    borderWidth: 1,
    borderColor: '#f1f5f9',
  },
  descText: { fontSize: 12.5, color: '#4b5563', lineHeight: 19 },
  calcCard: {
    backgroundColor: '#fff',
    borderRadius: 16,
    padding: 14,
    borderWidth: 1,
    borderColor: '#fbcfe8',
    gap: 10,
  },
  calcHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  calcTitle: { fontSize: 13, fontWeight: '800', color: '#111827' },
  calcSub: { fontSize: 10.5, color: '#6b7280' },
  stepper: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  stepBtn: {
    width: 30,
    height: 30,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#d1d5db',
    alignItems: 'center',
    justifyContent: 'center',
  },
  stepBtnAdd: { borderColor: '#ec4899', backgroundColor: '#fdf2f8' },
  stepVal: { fontSize: 12.5, fontWeight: '900', color: '#111827', minWidth: 66, textAlign: 'center' },
  presetRow: { flexDirection: 'row', gap: 6 },
  presetChip: {
    flex: 1,
    paddingVertical: 6,
    borderRadius: 8,
    backgroundColor: '#f8fafc',
    borderWidth: 1,
    borderColor: '#e2e8f0',
    alignItems: 'center',
  },
  presetChipActive: { backgroundColor: '#ec4899', borderColor: '#ec4899' },
  presetText: { fontSize: 11, fontWeight: '800', color: '#374151' },
  presetTextActive: { color: '#fff' },
  breakdown: { borderTopWidth: 1, borderTopColor: '#f1f5f9', paddingTop: 8, gap: 4 },
  breakRow: { flexDirection: 'row', justifyContent: 'space-between' },
  breakLabel: { fontSize: 12, color: '#6b7280' },
  breakVal: { fontSize: 12, fontWeight: '700', color: '#111827' },
  breakTotalRow: { borderTopWidth: 1, borderTopColor: '#f1f5f9', paddingTop: 6, marginTop: 4 },
  breakTotalLabel: { fontSize: 13, fontWeight: '900', color: '#111827' },
  breakTotalVal: { fontSize: 15, fontWeight: '900', color: '#ec4899' },
  footer: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    flexDirection: 'row',
    gap: 10,
    padding: 12,
    backgroundColor: '#fff',
    borderTopWidth: 1,
    borderTopColor: '#e5e7eb',
  },
  cartActionBtn: {
    flex: 1,
    borderWidth: 1.5,
    borderColor: '#ec4899',
    borderRadius: 14,
    paddingVertical: 13,
    alignItems: 'center',
  },
  cartActionText: { color: '#ec4899', fontWeight: '900', fontSize: 13 },
  buyActionBtn: {
    flex: 1,
    backgroundColor: '#ec4899',
    borderRadius: 14,
    paddingVertical: 13,
    alignItems: 'center',
  },
  buyActionText: { color: '#fff', fontWeight: '900', fontSize: 13 },
});
