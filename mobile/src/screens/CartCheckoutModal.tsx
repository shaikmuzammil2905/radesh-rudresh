import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  Image,
  TextInput,
  StyleSheet,
  Alert,
} from 'react-native';
import { useMobileApp } from '../context/MobileAppContext';
import { getCleanProductImage } from '../utils/cleanImages';
import { getProductSpecEntries } from '../utils/productSpecs';
import { AppIcon } from '../components/AppIcons';

export const CartCheckoutModal: React.FC<{ mode: 'cart' | 'checkout' }> = ({ mode }) => {
  const {
    apiBaseUrl,
    cart,
    updateCartQty,
    removeFromCart,
    setModalScreen,
    setActiveTab,
    placeOrder,
    currentUser,
    setAuthModalOpen,
    refreshCheckoutProfile,
    updateUserProfile,
    detectedAddress,
  } = useMobileApp();

  const userPhone =
    currentUser?.emailOrPhone && !currentUser.emailOrPhone.includes('@')
      ? currentUser.emailOrPhone
      : '';

  const [siteAddress, setSiteAddress] = useState(currentUser?.address || detectedAddress || '');
  const [contactName, setContactName] = useState(currentUser?.name || '');
  const [contactPhone, setContactPhone] = useState(userPhone);
  const [manualEdit, setManualEdit] = useState(false);
  const [saveToProfile, setSaveToProfile] = useState(true);

  useEffect(() => {
    if (mode === 'checkout' && currentUser) {
      refreshCheckoutProfile();
    }
  }, [mode, currentUser?.id, refreshCheckoutProfile]);

  useEffect(() => {
    const nextAddr = currentUser?.address || detectedAddress || '';
    const nextName = currentUser?.name || '';
    const nextPhone =
      currentUser?.emailOrPhone && !currentUser.emailOrPhone.includes('@')
        ? currentUser.emailOrPhone
        : '';
    setSiteAddress((prev) => prev || nextAddr);
    setContactName((prev) => prev || nextName);
    setContactPhone((prev) => prev || nextPhone);
    if (!nextAddr || !nextName || !nextPhone) {
      setManualEdit(true);
    }
  }, [currentUser, detectedAddress]);
  const [paymentMethod, setPaymentMethod] = useState('UPI');
  const [placing, setPlacing] = useState(false);

  const subtotal = cart.reduce((sum, i) => sum + i.areaSqFt * i.product.pricePerSqFt, 0);
  const delivery = subtotal > 25000 ? 0 : cart.length > 0 ? 500 : 0;
  const gst = Math.round(subtotal * 0.18);
  const total = subtotal + gst + delivery;

  const handlePlaceOrder = async () => {
    if (!currentUser) {
      Alert.alert('Login Required', 'Please sign in before placing an order.');
      setAuthModalOpen(true);
      return;
    }
    if (!siteAddress.trim() || !contactName.trim() || !contactPhone.trim()) {
      Alert.alert('Missing Details', 'Please enter site address, contact name, and phone.');
      setManualEdit(true);
      return;
    }
    setPlacing(true);
    if (saveToProfile) {
      updateUserProfile({
        name: contactName.trim(),
        phone: contactPhone.trim(),
        address: siteAddress.trim(),
      });
    }
    const saved = await placeOrder({
      siteAddress: siteAddress.trim(),
      contactName: contactName.trim(),
      contactPhone: contactPhone.trim(),
      paymentMethod,
      saveToProfile,
    });
    setPlacing(false);
    if (saved) {
      Alert.alert('Order Placed!', `Order ${saved.id} has been placed successfully.`);
      setModalScreen(null);
      setActiveTab('orders');
    } else {
      Alert.alert('Error', 'Failed to place order. Please check your connection.');
    }
  };

  return (
    <View style={styles.container}>
      <View style={styles.topBar}>
        <TouchableOpacity
          style={styles.backBtn}
          onPress={() => setModalScreen(mode === 'checkout' ? 'cart' : null)}
        >
          <AppIcon name="back" size={20} color="#111827" />
        </TouchableOpacity>
        <Text style={styles.topTitle}>
          {mode === 'checkout' ? 'Checkout & Delivery' : `Your Cart (${cart.length})`}
        </Text>
        <View style={{ width: 32 }} />
      </View>

      {cart.length === 0 ? (
        <View style={styles.emptyBox}>
          <AppIcon name="bag" size={44} color="#cbd5e1" />
          <Text style={styles.emptyTitle}>Your Cart is Empty</Text>
          <Text style={styles.emptySub}>Explore marbles, tiles &amp; stones to add to cart.</Text>
          <TouchableOpacity
            style={styles.exploreBtn}
            onPress={() => {
              setModalScreen(null);
              setActiveTab('products');
            }}
          >
            <Text style={styles.exploreBtnText}>Browse Catalog</Text>
          </TouchableOpacity>
        </View>
      ) : (
        <>
          <ScrollView contentContainerStyle={styles.scrollContent}>
            {mode === 'cart' ? (
              cart.map((item) => (
                <View key={item.product.id} style={styles.cartCard}>
                  <View style={styles.cartRow}>
                    <Image
                      source={{ uri: getCleanProductImage(item.product, apiBaseUrl) }}
                      style={styles.itemImg}
                    />
                    <View style={styles.itemInfo}>
                      <View style={styles.itemHeader}>
                        <Text style={styles.itemTitle} numberOfLines={1}>
                          {item.product.name}
                        </Text>
                        <TouchableOpacity onPress={() => removeFromCart(item.product.id)}>
                          <AppIcon name="trash" size={17} color="#ef4444" />
                        </TouchableOpacity>
                      </View>
                      <Text style={styles.itemPrice}>₹{item.product.pricePerSqFt} / Sq.ft</Text>
                      <View style={styles.specWrap}>
                        {getProductSpecEntries(item.product)
                          .slice(0, 6)
                          .map((spec) => (
                            <View key={spec.label} style={styles.specPill}>
                              <Text style={styles.specPillText}>
                                {spec.label}: {spec.value}
                              </Text>
                            </View>
                          ))}
                      </View>
                    </View>
                  </View>

                  <View style={styles.stepperRow}>
                    <View style={styles.stepper}>
                      <TouchableOpacity
                        style={styles.stepBtn}
                        onPress={() => updateCartQty(item.product.id, Math.max(10, item.areaSqFt - 25))}
                      >
                        <AppIcon name="minus" size={14} color="#374151" />
                      </TouchableOpacity>
                      <Text style={styles.stepText}>{item.areaSqFt} Sq.ft</Text>
                      <TouchableOpacity
                        style={[styles.stepBtn, styles.stepBtnAdd]}
                        onPress={() => updateCartQty(item.product.id, item.areaSqFt + 25)}
                      >
                        <AppIcon name="plus" size={14} color="#ec4899" />
                      </TouchableOpacity>
                    </View>
                    <Text style={styles.lineTotal}>
                      ₹{(item.areaSqFt * item.product.pricePerSqFt).toLocaleString('en-IN')}
                    </Text>
                  </View>
                </View>
              ))
            ) : (
              <View style={{ gap: 14 }}>
                {!currentUser ? (
                  <View style={[styles.formCard, { backgroundColor: '#fffbeb', borderColor: '#fde68a', borderWidth: 1 }]}>
                    <Text style={{ fontSize: 13, fontWeight: '900', color: '#92400e' }}>Sign In Required to Checkout</Text>
                    <Text style={{ fontSize: 11.5, color: '#78350f', marginTop: 4, marginBottom: 10 }}>
                      Your cart is saved. Sign in to auto-fill your saved profile, phone, and delivery address.
                    </Text>
                    <TouchableOpacity
                      style={[styles.primaryBtn, { paddingVertical: 11 }]}
                      onPress={() => setAuthModalOpen(true)}
                    >
                      <Text style={styles.primaryBtnText}>Login / Sign Up to Continue</Text>
                    </TouchableOpacity>
                  </View>
                ) : (
                  <View style={[styles.formCard, { backgroundColor: '#ecfdf5', borderColor: '#a7f3d0', borderWidth: 1 }]}>
                    <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
                      <Text style={{ fontSize: 11, fontWeight: '900', color: '#047857' }}>LOGGED-IN PROFILE</Text>
                      <TouchableOpacity onPress={() => setManualEdit((p) => !p)}>
                        <Text style={{ fontSize: 11.5, fontWeight: '800', color: '#047857', textDecorationLine: 'underline' }}>
                          {manualEdit ? 'Use Saved' : 'Edit Manually'}
                        </Text>
                      </TouchableOpacity>
                    </View>
                    <Text style={{ fontSize: 13, fontWeight: '800', color: '#111827', marginTop: 4 }}>
                      {contactName || currentUser.name}
                    </Text>
                    <Text style={{ fontSize: 11.5, color: '#374151', marginTop: 2 }}>
                      Phone: {contactPhone || currentUser.emailOrPhone || 'Not provided'}
                    </Text>
                    <Text style={{ fontSize: 11.5, color: '#374151', marginTop: 2 }}>
                      Location: {siteAddress || 'Address required'}
                    </Text>
                  </View>
                )}

                <View style={styles.formCard}>
                  <Text style={styles.cardHeading}>1. DELIVERY SITE &amp; CONTACT</Text>
                  <Text style={styles.label}>Site Address *</Text>
                  <TextInput
                    value={siteAddress}
                    editable={manualEdit || !siteAddress}
                    onChangeText={setSiteAddress}
                    style={[styles.input, !manualEdit && siteAddress ? { backgroundColor: '#f1f5f9', color: '#475569' } : null]}
                    placeholder="Full construction site address"
                  />
                  <Text style={styles.label}>Contact Name *</Text>
                  <TextInput
                    value={contactName}
                    editable={manualEdit || !contactName}
                    onChangeText={setContactName}
                    style={[styles.input, !manualEdit && contactName ? { backgroundColor: '#f1f5f9', color: '#475569' } : null]}
                    placeholder="Receiver name"
                  />
                  <Text style={styles.label}>Phone Number *</Text>
                  <TextInput
                    value={contactPhone}
                    editable={manualEdit || !contactPhone}
                    onChangeText={setContactPhone}
                    keyboardType="phone-pad"
                    style={[styles.input, !manualEdit && contactPhone ? { backgroundColor: '#f1f5f9', color: '#475569' } : null]}
                    placeholder="10-digit mobile number"
                  />
                  <TouchableOpacity
                    onPress={() => setSaveToProfile((p) => !p)}
                    style={{ flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 10 }}
                  >
                    <View
                      style={{
                        width: 16,
                        height: 16,
                        borderRadius: 4,
                        borderWidth: 1.5,
                        borderColor: '#ec4899',
                        backgroundColor: saveToProfile ? '#ec4899' : '#fff',
                        alignItems: 'center',
                        justifyContent: 'center',
                      }}
                    >
                      {saveToProfile && <Text style={{ color: '#fff', fontSize: 10, fontWeight: '900' }}>✓</Text>}
                    </View>
                    <Text style={{ fontSize: 11.5, color: '#374151', fontWeight: '600' }}>
                      Save details to my profile (syncs Web &amp; App)
                    </Text>
                  </TouchableOpacity>
                </View>

                <View style={styles.formCard}>
                  <Text style={styles.cardHeading}>2. ORDER ITEMS ({cart.length})</Text>
                  {cart.map((item) => (
                    <View key={item.product.id} style={styles.checkoutItem}>
                      <Image
                        source={{ uri: getCleanProductImage(item.product, apiBaseUrl) }}
                        style={styles.checkoutImg}
                      />
                      <View style={{ flex: 1 }}>
                        <Text style={styles.checkoutName} numberOfLines={1}>
                          {item.product.name}
                        </Text>
                        <Text style={styles.checkoutSub}>
                          {item.areaSqFt} Sq.ft @ ₹{item.product.pricePerSqFt}
                        </Text>
                        <View style={styles.specWrap}>
                          {getProductSpecEntries(item.product)
                            .slice(0, 5)
                            .map((spec) => (
                              <View key={spec.label} style={styles.specPill}>
                                <Text style={styles.specPillText}>
                                  {spec.label}: {spec.value}
                                </Text>
                              </View>
                            ))}
                        </View>
                      </View>
                      <Text style={styles.checkoutPrice}>
                        ₹{(item.areaSqFt * item.product.pricePerSqFt).toLocaleString('en-IN')}
                      </Text>
                    </View>
                  ))}
                </View>

                <View style={styles.formCard}>
                  <Text style={styles.cardHeading}>3. PAYMENT METHOD</Text>
                  {['UPI', 'Credit/Debit Card', 'Net Banking', 'Cash on Delivery'].map((pm) => (
                    <TouchableOpacity
                      key={pm}
                      onPress={() => setPaymentMethod(pm)}
                      style={[styles.pmRow, paymentMethod === pm && styles.pmRowActive]}
                    >
                      <View style={{ width: 18, height: 18, borderRadius: 9, borderWidth: 2, borderColor: paymentMethod === pm ? '#ec4899' : '#9ca3af', alignItems: 'center', justifyContent: 'center' }}>
                        {paymentMethod === pm && <View style={{ width: 9, height: 9, borderRadius: 5, backgroundColor: '#ec4899' }} />}
                      </View>
                      <Text style={styles.pmText}>{pm}</Text>
                    </TouchableOpacity>
                  ))}
                </View>
              </View>
            )}

            {/* Price Summary */}
            <View style={styles.summaryCard}>
              <View style={styles.sumRow}>
                <Text style={styles.sumLabel}>Subtotal</Text>
                <Text style={styles.sumVal}>₹{subtotal.toLocaleString('en-IN')}</Text>
              </View>
              <View style={styles.sumRow}>
                <Text style={styles.sumLabel}>GST (18%)</Text>
                <Text style={styles.sumVal}>₹{gst.toLocaleString('en-IN')}</Text>
              </View>
              <View style={styles.sumRow}>
                <Text style={styles.sumLabel}>Delivery</Text>
                <Text style={styles.sumVal}>{delivery === 0 ? 'FREE' : `₹${delivery}`}</Text>
              </View>
              <View style={[styles.sumRow, styles.sumTotalRow]}>
                <Text style={styles.sumTotalLabel}>Total Payable</Text>
                <Text style={styles.sumTotalVal}>₹{total.toLocaleString('en-IN')}</Text>
              </View>
            </View>
          </ScrollView>

          <View style={styles.footer}>
            {mode === 'cart' ? (
              <TouchableOpacity
                style={styles.primaryBtn}
                onPress={() => {
                  if (!currentUser) {
                    setAuthModalOpen(true);
                    return;
                  }
                  setModalScreen('checkout');
                }}
              >
                <Text style={styles.primaryBtnText}>
                  {currentUser ? `Proceed to Checkout • ₹${total.toLocaleString('en-IN')}` : `Login to Checkout • ₹${total.toLocaleString('en-IN')}`}
                </Text>
              </TouchableOpacity>
            ) : (
              <TouchableOpacity
                disabled={placing}
                style={[styles.primaryBtn, placing && { opacity: 0.6 }]}
                onPress={handlePlaceOrder}
              >
                <Text style={styles.primaryBtnText}>
                  {placing ? 'Placing Order...' : `Confirm & Place Order • ₹${total.toLocaleString('en-IN')}`}
                </Text>
              </TouchableOpacity>
            )}
          </View>
        </>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#F8FAFC' },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 14,
    backgroundColor: '#fff',
    borderBottomWidth: 1,
    borderBottomColor: '#f1f5f9',
  },
  backBtn: { padding: 4 },
  topTitle: { fontSize: 15, fontWeight: '900', color: '#111827' },
  emptyBox: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 32, gap: 8 },
  emptyTitle: { fontSize: 16, fontWeight: '900', color: '#111827' },
  emptySub: { fontSize: 12, color: '#6b7280', textAlign: 'center' },
  exploreBtn: {
    marginTop: 8,
    backgroundColor: '#ec4899',
    paddingHorizontal: 20,
    paddingVertical: 11,
    borderRadius: 12,
  },
  exploreBtnText: { color: '#fff', fontWeight: '800', fontSize: 12.5 },
  scrollContent: { padding: 14, paddingBottom: 100, gap: 12 },
  cartCard: {
    backgroundColor: '#fff',
    borderRadius: 16,
    padding: 12,
    borderWidth: 1,
    borderColor: '#f1f5f9',
    gap: 10,
  },
  cartRow: { flexDirection: 'row', gap: 10 },
  itemImg: { width: 70, height: 70, borderRadius: 12, backgroundColor: '#f3f4f6' },
  itemInfo: { flex: 1 },
  itemHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  itemTitle: { fontSize: 13, fontWeight: '800', color: '#111827', flex: 1, marginRight: 6 },
  itemPrice: { fontSize: 12.5, fontWeight: '900', color: '#ec4899', marginTop: 2 },
  specWrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 4, marginTop: 6 },
  specPill: { backgroundColor: '#f1f5f9', paddingHorizontal: 6, paddingVertical: 2, borderRadius: 5 },
  specPillText: { fontSize: 9.5, fontWeight: '700', color: '#334155' },
  stepperRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    borderTopWidth: 1,
    borderTopColor: '#f1f5f9',
    paddingTop: 8,
  },
  stepper: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  stepBtn: {
    width: 28,
    height: 28,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#d1d5db',
    alignItems: 'center',
    justifyContent: 'center',
  },
  stepBtnAdd: { borderColor: '#ec4899', backgroundColor: '#fdf2f8' },
  stepText: { fontSize: 12, fontWeight: '800', color: '#111827' },
  lineTotal: { fontSize: 14, fontWeight: '900', color: '#111827' },
  formCard: {
    backgroundColor: '#fff',
    borderRadius: 16,
    padding: 14,
    borderWidth: 1,
    borderColor: '#f1f5f9',
    gap: 8,
  },
  cardHeading: { fontSize: 11, fontWeight: '900', color: '#111827', letterSpacing: 0.5 },
  label: { fontSize: 11, fontWeight: '700', color: '#4b5563', marginTop: 2 },
  input: {
    borderWidth: 1,
    borderColor: '#e5e7eb',
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 9,
    fontSize: 12.5,
    fontWeight: '600',
    color: '#111827',
    backgroundColor: '#f9fafb',
  },
  checkoutItem: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 10,
    paddingVertical: 8,
    borderBottomWidth: 1,
    borderBottomColor: '#f1f5f9',
  },
  checkoutImg: { width: 44, height: 44, borderRadius: 10, backgroundColor: '#f3f4f6' },
  checkoutName: { fontSize: 12.5, fontWeight: '800', color: '#111827' },
  checkoutSub: { fontSize: 11, color: '#6b7280', marginTop: 1 },
  checkoutPrice: { fontSize: 12.5, fontWeight: '900', color: '#111827' },
  pmRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    padding: 10,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#e5e7eb',
  },
  pmRowActive: { borderColor: '#ec4899', backgroundColor: '#fdf2f8' },
  pmText: { fontSize: 12.5, fontWeight: '700', color: '#111827' },
  summaryCard: {
    backgroundColor: '#fff',
    borderRadius: 16,
    padding: 14,
    borderWidth: 1,
    borderColor: '#f1f5f9',
    gap: 6,
  },
  sumRow: { flexDirection: 'row', justifyContent: 'space-between' },
  sumLabel: { fontSize: 12, color: '#6b7280' },
  sumVal: { fontSize: 12, fontWeight: '700', color: '#111827' },
  sumTotalRow: { borderTopWidth: 1, borderTopColor: '#f1f5f9', paddingTop: 8, marginTop: 4 },
  sumTotalLabel: { fontSize: 13.5, fontWeight: '900', color: '#111827' },
  sumTotalVal: { fontSize: 16, fontWeight: '900', color: '#ec4899' },
  footer: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    padding: 12,
    backgroundColor: '#fff',
    borderTopWidth: 1,
    borderTopColor: '#e5e7eb',
  },
  primaryBtn: {
    backgroundColor: '#ec4899',
    borderRadius: 14,
    paddingVertical: 14,
    alignItems: 'center',
  },
  primaryBtnText: { color: '#fff', fontSize: 13.5, fontWeight: '900' },
});
