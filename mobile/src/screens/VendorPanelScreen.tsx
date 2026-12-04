import React, { useState, useEffect, useCallback } from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  TextInput,
  Image,
  StyleSheet,
  RefreshControl,
  Alert,
  Modal,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useMobileApp } from '../context/MobileAppContext';
import { getCleanProductImage } from '../utils/cleanImages';
import { AppIcon } from '../components/AppIcons';
import { Product } from '../types';

const TILE_BRANDS = ['Kajaria', 'CERA', 'Somany', 'Johnson', 'Orientbell'];
const TILE_SIZES = [
  { label: '1 × 1 ft', sqFtPerPiece: 1 },
  { label: '2 × 2 ft', sqFtPerPiece: 4 },
  { label: '3 × 3 ft', sqFtPerPiece: 9 },
  { label: '4 × 2 ft', sqFtPerPiece: 8 },
  { label: '4 × 4 ft', sqFtPerPiece: 16 },
];
const TILE_GRADES = ['Premium', 'Medium', 'Standard', 'Economy', 'Commercial'];
const TILE_FINISHES = ['Glassy', 'Glazed', 'Matt', 'Glossy', 'Anti-Skid', 'Polished'];
const TILE_MATERIALS = ['Vitrified', 'Ceramic', 'Porcelain', 'Double Charge'];
const TILE_COLORS = ['Marble', 'Wooden', 'Stone', 'Solid', 'Geometric'];
const PRESET_IMAGES = [
  { label: 'Italian White', src: '/assets/prod_italian_white_grand.png' },
  { label: 'Black Galaxy', src: '/assets/prod_black_galaxy_grand.png' },
  { label: 'Crema Marfil', src: '/assets/prod_crema_marfil_grand.png' },
  { label: 'Statuario', src: '/assets/prod_statuario_grand.png' },
];

export const VendorPanelScreen: React.FC = () => {
  const { apiBaseUrl, addInAppNotification, currentUser, setAccountMenuOpen } = useMobileApp();
  const [vendor, setVendor] = useState<{ id: string; businessName: string; name?: string }>({
    id: currentUser?.id || 'vend-1',
    businessName: currentUser?.shopName || currentUser?.name || 'Rudresh Stores',
    name: currentUser?.name,
  });
  const [loginIdentifier, setLoginIdentifier] = useState('');
  const [showLogin, setShowLogin] = useState(false);

  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [addOpen, setAddOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  // Add Product Form State
  const [name, setName] = useState('');
  const [category, setCategory] = useState<'Tiles' | 'Marble' | 'Granite' | 'Natural Stone'>('Tiles');
  const [brand, setBrand] = useState('CERA');
  const [customBrand, setCustomBrand] = useState('');
  const [tileSize, setTileSize] = useState('2 × 2 ft');
  const [piecesPerBox, setPiecesPerBox] = useState('4');
  const [availableBoxes, setAvailableBoxes] = useState('20');
  const [boxCoverage, setBoxCoverage] = useState('16');
  const [tileGrade, setTileGrade] = useState('Premium');
  const [tileFinish, setTileFinish] = useState('Glazed');
  const [tileMaterial, setTileMaterial] = useState('Vitrified');
  const [tileColor, setTileColor] = useState('Marble');
  const [wholesalePrice, setWholesalePrice] = useState('350');
  const [stockSqFt, setStockSqFt] = useState('1000');
  const [image, setImage] = useState('/assets/prod_italian_white_grand.png');
  const [description, setDescription] = useState('');

  const loadVendorProducts = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch(
        `${apiBaseUrl.replace(/\/+$/, '')}/api/cms/products?vendorId=${encodeURIComponent(vendor.id)}`
      );
      const json = await res.json();
      if (json.success && Array.isArray(json.products)) {
        setProducts(json.products);
      }
    } catch (err) {
      console.warn('Vendor load error:', err);
    } finally {
      setLoading(false);
    }
  }, [apiBaseUrl, vendor.id]);

  useEffect(() => {
    loadVendorProducts();
  }, [loadVendorProducts]);

  const handleVendorLogin = async () => {
    if (!loginIdentifier.trim()) return;
    try {
      const res = await fetch(`${apiBaseUrl.replace(/\/+$/, '')}/api/vendor/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ identifier: loginIdentifier.trim() }),
      });
      const json = await res.json();
      if (json.success && json.vendor) {
        setVendor({
          id: json.vendor.id,
          businessName: json.vendor.businessName || json.vendor.name,
          name: json.vendor.name,
        });
        setShowLogin(false);
        Alert.alert('Signed In', `Welcome ${json.vendor.businessName || json.vendor.name}`);
      } else {
        Alert.alert('Login Failed', json.message || 'Vendor not found');
      }
    } catch {
      Alert.alert('Error', 'Could not reach server');
    }
  };

  const totalPieces = (Number(availableBoxes) || 0) * (Number(piecesPerBox) || 0);
  const totalCoverage = Math.round((Number(availableBoxes) || 0) * (Number(boxCoverage) || 0) * 100) / 100;

  const handleSubmitProduct = async () => {
    const finalBrand = brand === 'Other' ? customBrand.trim() : brand;
    if (!name.trim()) {
      Alert.alert('Required', 'Please enter Product Name');
      return;
    }
    const priceNum = Number(wholesalePrice);
    if (!Number.isFinite(priceNum) || priceNum <= 0) {
      Alert.alert('Required', 'Please enter a valid positive Wholesale Price');
      return;
    }

    const payload: any = {
      name: name.trim(),
      category,
      vendorId: vendor.id,
      vendorName: vendor.businessName,
      vendorLocation: 'Hyderabad',
      vendorPrice: priceNum,
      pricePerSqFt: priceNum,
      image,
      galleryImages: [image],
      description: description.trim(),
    };

    if (category === 'Tiles') {
      if (!finalBrand) {
        Alert.alert('Required', 'Please select or enter Brand Name');
        return;
      }
      payload.companyBrand = finalBrand;
      payload.tileSize = tileSize;
      payload.boxCoverageSqFt = Number(boxCoverage) || 16;
      payload.availableBoxes = Number(availableBoxes) || 0;
      payload.piecesPerBox = Number(piecesPerBox) || 4;
      payload.tileType = tileFinish;
      payload.tileQuality = tileGrade;
      payload.material = tileMaterial;
      payload.colorDesign = tileColor;
      payload.totalPiecesInStock = totalPieces;
      payload.availableStockSqFt = totalCoverage;
    } else {
      payload.availableStockSqFt = Number(stockSqFt) || 1000;
      payload.type = 'Natural Stone';
      payload.finish = 'Mirror Polished';
      payload.thickness = '18mm';
    }

    setSubmitting(true);
    try {
      const res = await fetch(`${apiBaseUrl.replace(/\/+$/, '')}/api/cms/products`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const json = await res.json();
      if (json.success) {
        addInAppNotification({
          title: 'Product Submitted',
          message: `${name.trim()} submitted for Admin approval.`,
          type: 'system',
        });
        setAddOpen(false);
        setName('');
        setDescription('');
        loadVendorProducts();
      } else {
        Alert.alert('Validation Error', json.message || 'Failed to submit product');
      }
    } catch {
      Alert.alert('Network Error', 'Failed to reach backend');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <View style={styles.container}>
      {/* Vendor Header */}
      <View style={styles.header}>
        <View>
          <Text style={styles.title}>Vendor Panel</Text>
          <Text style={styles.subtitle}>{vendor.businessName}</Text>
        </View>
        <View style={{ flexDirection: 'row', gap: 8 }}>
          <TouchableOpacity style={styles.switchBtn} onPress={() => setAccountMenuOpen(true)}>
            <AppIcon name="user" size={15} color="#374151" />
            <Text style={styles.switchBtnText}>Account</Text>
          </TouchableOpacity>
          <TouchableOpacity style={styles.addBtn} onPress={() => setAddOpen(true)}>
            <AppIcon name="plus" size={16} color="#fff" />
            <Text style={styles.addBtnText}>Add Product</Text>
          </TouchableOpacity>
        </View>
      </View>

      {/* Stats Strip */}
      <View style={styles.statsRow}>
        <View style={styles.statBox}>
          <Text style={styles.statVal}>{products.length}</Text>
          <Text style={styles.statLbl}>Total</Text>
        </View>
        <View style={styles.statBox}>
          <Text style={[styles.statVal, { color: '#059669' }]}>
            {products.filter((p) => p.published || p.approvalStatus === 'Published').length}
          </Text>
          <Text style={styles.statLbl}>Published</Text>
        </View>
        <View style={styles.statBox}>
          <Text style={[styles.statVal, { color: '#d97706' }]}>
            {products.filter((p) => p.approvalStatus === 'Pending').length}
          </Text>
          <Text style={styles.statLbl}>Pending</Text>
        </View>
      </View>

      <ScrollView
        contentContainerStyle={styles.listContent}
        refreshControl={
          <RefreshControl refreshing={loading} onRefresh={loadVendorProducts} tintColor="#ec4899" />
        }
      >
        {products.length === 0 ? (
          <View style={styles.emptyBox}>
            <AppIcon name="cube" size={36} color="#cbd5e1" />
            <Text style={styles.emptyText}>
              {loading ? 'Loading vendor catalog...' : 'No products submitted yet.'}
            </Text>
          </View>
        ) : (
          products.map((p) => (
            <View key={p.id} style={styles.prodCard}>
              <Image
                source={{ uri: getCleanProductImage(p, apiBaseUrl) }}
                style={styles.prodImg}
              />
              <View style={{ flex: 1 }}>
                <Text style={styles.prodTitle} numberOfLines={1}>
                  {p.name}
                </Text>
                <Text style={styles.prodMeta}>
                  {p.category}
                  {p.companyBrand ? ` • ${p.companyBrand}` : ''}
                  {p.tileSize ? ` • ${p.tileSize}` : ''}
                </Text>
                <View style={styles.prodBottom}>
                  <Text style={styles.prodPrice}>₹{p.pricePerSqFt}/Sq.ft</Text>
                  <View style={styles.statusPill}>
                    <Text style={styles.statusPillText}>
                      {p.published ? 'Live' : p.approvalStatus || 'Pending'}
                    </Text>
                  </View>
                </View>
              </View>
            </View>
          ))
        )}
      </ScrollView>

      {/* Vendor Switch / Login Modal */}
      <Modal visible={showLogin} transparent animationType="fade" onRequestClose={() => setShowLogin(false)}>
        <View style={styles.overlay}>
          <View style={styles.loginBox}>
            <Text style={styles.loginTitle}>Vendor Account Sign-In</Text>
            <TextInput
              value={loginIdentifier}
              onChangeText={setLoginIdentifier}
              placeholder="Phone, email, or business name"
              style={styles.input}
            />
            <View style={{ flexDirection: 'row', gap: 8, justifyContent: 'flex-end' }}>
              <TouchableOpacity style={styles.cancelBtn} onPress={() => setShowLogin(false)}>
                <Text style={styles.cancelText}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity style={styles.submitBtn} onPress={handleVendorLogin}>
                <Text style={styles.submitText}>Sign In</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

      {/* Add Product Modal */}
      <Modal visible={addOpen} animationType="slide" onRequestClose={() => setAddOpen(false)}>
        <SafeAreaView style={{ flex: 1, backgroundColor: '#F8FAFC' }} edges={['top', 'bottom']}>
          <View style={styles.modalHeader}>
            <TouchableOpacity onPress={() => setAddOpen(false)}>
              <AppIcon name="close" size={22} color="#111827" />
            </TouchableOpacity>
            <Text style={styles.title}>Add {category === 'Tiles' ? 'Tile' : category} Product</Text>
            <View style={{ width: 22 }} />
          </View>

          <ScrollView contentContainerStyle={{ padding: 16, gap: 12, paddingBottom: 40 }}>
            <View style={styles.formCard}>
              <Text style={styles.label}>Product Name *</Text>
              <TextInput
                value={name}
                onChangeText={setName}
                placeholder="e.g. Marble Glossy Tile"
                style={styles.input}
              />

              <Text style={styles.label}>Category *</Text>
              <View style={styles.chipRow}>
                {(['Tiles', 'Marble', 'Granite', 'Natural Stone'] as const).map((cat) => (
                  <TouchableOpacity
                    key={cat}
                    onPress={() => setCategory(cat)}
                    style={[styles.chip, category === cat && styles.chipActive]}
                  >
                    <Text style={[styles.chipText, category === cat && styles.chipTextActive]}>
                      {cat}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>
            </View>

            {category === 'Tiles' ? (
              <>
                <View style={styles.formCard}>
                  <Text style={styles.label}>Brand / Company *</Text>
                  <View style={styles.chipRow}>
                    {[...TILE_BRANDS, 'Other'].map((b) => (
                      <TouchableOpacity
                        key={b}
                        onPress={() => setBrand(b)}
                        style={[styles.chip, brand === b && styles.chipActive]}
                      >
                        <Text style={[styles.chipText, brand === b && styles.chipTextActive]}>{b}</Text>
                      </TouchableOpacity>
                    ))}
                  </View>
                  {brand === 'Other' && (
                    <TextInput
                      value={customBrand}
                      onChangeText={setCustomBrand}
                      placeholder="Enter brand name"
                      style={styles.input}
                    />
                  )}

                  <Text style={styles.label}>Tile Size *</Text>
                  <View style={styles.chipRow}>
                    {TILE_SIZES.map((sz) => (
                      <TouchableOpacity
                        key={sz.label}
                        onPress={() => {
                          setTileSize(sz.label);
                          setBoxCoverage(String(sz.sqFtPerPiece * (Number(piecesPerBox) || 4)));
                        }}
                        style={[styles.chip, tileSize === sz.label && styles.chipActive]}
                      >
                        <Text style={[styles.chipText, tileSize === sz.label && styles.chipTextActive]}>
                          {sz.label}
                        </Text>
                      </TouchableOpacity>
                    ))}
                  </View>

                  <Text style={styles.label}>Tile Type / Grade *</Text>
                  <View style={styles.chipRow}>
                    {TILE_GRADES.map((g) => (
                      <TouchableOpacity
                        key={g}
                        onPress={() => setTileGrade(g)}
                        style={[styles.chip, tileGrade === g && styles.chipActive]}
                      >
                        <Text style={[styles.chipText, tileGrade === g && styles.chipTextActive]}>{g}</Text>
                      </TouchableOpacity>
                    ))}
                  </View>
                </View>

                <View style={styles.formCard}>
                  <Text style={styles.label}>Pieces per Box *</Text>
                  <TextInput
                    value={piecesPerBox}
                    onChangeText={(v) => {
                      setPiecesPerBox(v);
                      const preset = TILE_SIZES.find((s) => s.label === tileSize);
                      if (preset && Number(v) > 0) setBoxCoverage(String(preset.sqFtPerPiece * Number(v)));
                    }}
                    keyboardType="numeric"
                    style={styles.input}
                  />
                  <Text style={styles.label}>Available Boxes *</Text>
                  <TextInput
                    value={availableBoxes}
                    onChangeText={setAvailableBoxes}
                    keyboardType="numeric"
                    style={styles.input}
                  />
                  <Text style={styles.label}>1 Box Coverage (Sq. Ft.) *</Text>
                  <TextInput
                    value={boxCoverage}
                    onChangeText={setBoxCoverage}
                    keyboardType="numeric"
                    style={styles.input}
                  />
                  <View style={styles.calcBanner}>
                    <Text style={styles.calcText}>Total Pieces: {totalPieces} pcs</Text>
                    <Text style={styles.calcText}>Total Area: {totalCoverage} Sq. Ft.</Text>
                  </View>
                </View>

                <View style={styles.formCard}>
                  <Text style={styles.label}>Finish / Surface *</Text>
                  <View style={styles.chipRow}>
                    {TILE_FINISHES.map((f) => (
                      <TouchableOpacity
                        key={f}
                        onPress={() => setTileFinish(f)}
                        style={[styles.chip, tileFinish === f && styles.chipActive]}
                      >
                        <Text style={[styles.chipText, tileFinish === f && styles.chipTextActive]}>{f}</Text>
                      </TouchableOpacity>
                    ))}
                  </View>
                  <Text style={styles.label}>Material</Text>
                  <View style={styles.chipRow}>
                    {TILE_MATERIALS.map((m) => (
                      <TouchableOpacity
                        key={m}
                        onPress={() => setTileMaterial(m)}
                        style={[styles.chip, tileMaterial === m && styles.chipActive]}
                      >
                        <Text style={[styles.chipText, tileMaterial === m && styles.chipTextActive]}>{m}</Text>
                      </TouchableOpacity>
                    ))}
                  </View>
                  <Text style={styles.label}>Color / Design</Text>
                  <View style={styles.chipRow}>
                    {TILE_COLORS.map((c) => (
                      <TouchableOpacity
                        key={c}
                        onPress={() => setTileColor(c)}
                        style={[styles.chip, tileColor === c && styles.chipActive]}
                      >
                        <Text style={[styles.chipText, tileColor === c && styles.chipTextActive]}>{c}</Text>
                      </TouchableOpacity>
                    ))}
                  </View>
                </View>
              </>
            ) : (
              <View style={styles.formCard}>
                <Text style={styles.label}>Available Stock (Sq. Ft.) *</Text>
                <TextInput
                  value={stockSqFt}
                  onChangeText={setStockSqFt}
                  keyboardType="numeric"
                  style={styles.input}
                />
              </View>
            )}

            <View style={styles.formCard}>
              <Text style={styles.label}>Product Image Preset / URL *</Text>
              <View style={styles.chipRow}>
                {PRESET_IMAGES.map((img) => (
                  <TouchableOpacity
                    key={img.src}
                    onPress={() => setImage(img.src)}
                    style={[styles.chip, image === img.src && styles.chipActive]}
                  >
                    <Text style={[styles.chipText, image === img.src && styles.chipTextActive]}>
                      {img.label}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>
              <Text style={styles.label}>Your Quoted Wholesale Price (₹ / Sq.ft) *</Text>
              <TextInput
                value={wholesalePrice}
                onChangeText={setWholesalePrice}
                keyboardType="numeric"
                style={styles.input}
              />
              <Text style={styles.label}>Description (Optional)</Text>
              <TextInput
                value={description}
                onChangeText={setDescription}
                multiline
                numberOfLines={3}
                placeholder="Batch details, notes..."
                style={[styles.input, { height: 70, textAlignVertical: 'top' }]}
              />
            </View>

            <TouchableOpacity
              disabled={submitting}
              style={[styles.submitFullBtn, submitting && { opacity: 0.6 }]}
              onPress={handleSubmitProduct}
            >
              <Text style={styles.submitText}>
                {submitting ? 'Submitting...' : 'Submit for Admin Approval'}
              </Text>
            </TouchableOpacity>
          </ScrollView>
        </SafeAreaView>
      </Modal>
    </View>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#F8FAFC' },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 14,
    backgroundColor: '#fff',
    borderBottomWidth: 1,
    borderBottomColor: '#f1f5f9',
  },
  modalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 14,
    backgroundColor: '#fff',
    borderBottomWidth: 1,
    borderBottomColor: '#e5e7eb',
  },
  title: { fontSize: 16, fontWeight: '900', color: '#111827' },
  subtitle: { fontSize: 11, color: '#6b7280', fontWeight: '600' },
  switchBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 10,
    paddingVertical: 7,
    borderRadius: 10,
    backgroundColor: '#f1f5f9',
  },
  switchBtnText: { fontSize: 11.5, fontWeight: '700', color: '#374151' },
  addBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 10,
    backgroundColor: '#ec4899',
  },
  addBtnText: { fontSize: 11.5, fontWeight: '800', color: '#fff' },
  statsRow: { flexDirection: 'row', padding: 12, gap: 10 },
  statBox: {
    flex: 1,
    backgroundColor: '#fff',
    borderRadius: 14,
    padding: 12,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#f1f5f9',
  },
  statVal: { fontSize: 18, fontWeight: '900', color: '#111827' },
  statLbl: { fontSize: 10.5, color: '#6b7280', fontWeight: '700', marginTop: 2 },
  listContent: { padding: 12, paddingBottom: 96, gap: 10 },
  emptyBox: { backgroundColor: '#fff', borderRadius: 16, padding: 32, alignItems: 'center', gap: 6 },
  emptyText: { fontSize: 12.5, color: '#6b7280' },
  prodCard: {
    flexDirection: 'row',
    gap: 12,
    backgroundColor: '#fff',
    borderRadius: 14,
    padding: 12,
    borderWidth: 1,
    borderColor: '#f1f5f9',
  },
  prodImg: { width: 60, height: 60, borderRadius: 10, backgroundColor: '#f3f4f6' },
  prodTitle: { fontSize: 13.5, fontWeight: '800', color: '#111827' },
  prodMeta: { fontSize: 11, color: '#6b7280', marginTop: 2 },
  prodBottom: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: 6 },
  prodPrice: { fontSize: 13, fontWeight: '900', color: '#ec4899' },
  statusPill: { backgroundColor: '#fdf2f8', paddingHorizontal: 8, paddingVertical: 2, borderRadius: 8 },
  statusPillText: { fontSize: 10, fontWeight: '800', color: '#ec4899' },
  overlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.5)', justifyContent: 'center', padding: 20 },
  loginBox: { backgroundColor: '#fff', borderRadius: 20, padding: 18, gap: 12 },
  loginTitle: { fontSize: 15, fontWeight: '900', color: '#111827' },
  formCard: { backgroundColor: '#fff', borderRadius: 16, padding: 14, borderWidth: 1, borderColor: '#e5e7eb', gap: 8 },
  label: { fontSize: 11.5, fontWeight: '800', color: '#374151', marginTop: 2 },
  input: {
    borderWidth: 1,
    borderColor: '#e5e7eb',
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 9,
    fontSize: 13,
    fontWeight: '600',
    color: '#111827',
    backgroundColor: '#f9fafb',
  },
  chipRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  chip: {
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#e5e7eb',
    backgroundColor: '#f8fafc',
  },
  chipActive: { backgroundColor: '#ec4899', borderColor: '#ec4899' },
  chipText: { fontSize: 11, fontWeight: '700', color: '#374151' },
  chipTextActive: { color: '#fff' },
  calcBanner: {
    backgroundColor: '#ecfdf5',
    borderRadius: 10,
    padding: 10,
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 4,
  },
  calcText: { fontSize: 11.5, fontWeight: '900', color: '#065f46' },
  cancelBtn: { paddingHorizontal: 14, paddingVertical: 10, borderRadius: 10, backgroundColor: '#f1f5f9' },
  cancelText: { fontSize: 12, fontWeight: '700', color: '#374151' },
  submitBtn: { paddingHorizontal: 16, paddingVertical: 10, borderRadius: 10, backgroundColor: '#ec4899' },
  submitFullBtn: { paddingVertical: 14, borderRadius: 14, backgroundColor: '#ec4899', alignItems: 'center' },
  submitText: { fontSize: 13, fontWeight: '900', color: '#fff' },
});
