'use client';

import React, { useEffect, useState } from 'react';
import {
  ArrowLeft,
  MapPin,
  CheckCircle2,
  CreditCard,
  Building2,
  Phone,
  ShieldCheck,
  Check,
  ChevronRight,
  UserCheck,
  Lock
} from 'lucide-react';
import { useApp } from '@/context/AppContext';
import { getProductSpecEntries } from '@/lib/productSpecs';
import { Header } from '../common/Header';
import confetti from 'canvas-confetti';

export const CheckoutScreen: React.FC = () => {
  const {
    cart,
    cartTotalAmount,
    addresses,
    selectedAddress,
    setSelectedAddress,
    addOrder,
    navigateTo,
    isLoggedIn,
    setIsAuthModalOpen,
    userName,
    userPhone,
    userEmail,
    userAddress,
    detectedAddress,
    updateDetectedAddress,
    refreshCheckoutProfile,
    updateUserProfile
  } = useApp();

  const [paymentMethod, setPaymentMethod] = useState<'UPI' | 'Credit/Debit Card' | 'Net Banking' | 'Cash on Delivery'>('UPI');
  const [upiOption, setUpiOption] = useState<'GPay' | 'PhonePe' | 'Paytm'>('GPay');
  const [contactName, setContactName] = useState('');
  const [contactPhone, setContactPhone] = useState('');
  const [deliveryAddress, setDeliveryAddress] = useState('');
  const [isEditingManual, setIsEditingManual] = useState(false);
  const [saveToProfile, setSaveToProfile] = useState(true);
  const [siteNote, setSiteNote] = useState('');
  const [formError, setFormError] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    if (!isLoggedIn) {
      setIsAuthModalOpen(true);
      return;
    }
    refreshCheckoutProfile();
  }, [isLoggedIn, refreshCheckoutProfile, setIsAuthModalOpen]);

  useEffect(() => {
    if (!isLoggedIn) return;
    const resolvedName = userName && userName !== 'User' ? userName : '';
    const resolvedPhone = userPhone || '';
    const resolvedAddress =
      userAddress ||
      detectedAddress ||
      (selectedAddress?.fullAddress
        ? `${selectedAddress.fullAddress}${selectedAddress.city ? `, ${selectedAddress.city}` : ''}${selectedAddress.pincode ? ` - ${selectedAddress.pincode}` : ''}`
        : '');
    setContactName((prev) => prev || resolvedName);
    setContactPhone((prev) => prev || resolvedPhone);
    setDeliveryAddress((prev) => prev || resolvedAddress);
    if (!resolvedName || !resolvedPhone || !resolvedAddress) {
      setIsEditingManual(true);
    }
  }, [isLoggedIn, userName, userPhone, userAddress, detectedAddress, selectedAddress]);

  const gst = Math.round(cartTotalAmount * 0.18);
  const delivery = cartTotalAmount > 25000 || cartTotalAmount === 0 ? 0 : 500;
  const grandTotal = cartTotalAmount + gst + delivery;

  const completeOrderPlacement = (method: string, paymentRef: string) => {
    // Confetti blast
    confetti({
      particleCount: 90,
      spread: 70,
      origin: { y: 0.6 }
    });

    const orderItems = cart.map((item) => ({
      product: item.product,
      areaSqFt: item.areaSqFt,
      subtotal: item.areaSqFt * item.product.pricePerSqFt
    }));

    const finalAddress =
      deliveryAddress.trim() ||
      `${selectedAddress.fullAddress}, ${selectedAddress.city} - ${selectedAddress.pincode}`;

    updateDetectedAddress(finalAddress);
    if (saveToProfile) {
      updateUserProfile({
        name: contactName.trim(),
        phone: contactPhone.trim(),
        address: finalAddress,
      });
    }

    addOrder({
      items: orderItems,
      siteAddress: finalAddress,
      contactName: contactName.trim(),
      contactPhone: contactPhone.trim(),
      customerName: contactName.trim(),
      customerPhone: contactPhone.trim(),
      paymentMethod: method as any,
      paymentStatus: method === 'Cash on Delivery' ? 'Pending' : 'Paid',
      paymentId: paymentRef,
      subtotal: cartTotalAmount,
      deliveryCharges: delivery,
      totalAmount: grandTotal,
      estimatedDelivery: 'Scheduled Dispatch',
      deliveryCoordinates: [78.3845, 17.4483], // Default Hitec City construction site
    });

    setIsSubmitting(false);
    navigateTo('orders');
  };

  const handlePlaceOrder = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError('');
    if (!isLoggedIn) {
      setIsAuthModalOpen(true);
      return;
    }
    if (!contactName.trim() || !contactPhone.trim() || !deliveryAddress.trim()) {
      setFormError('Please enter your Name, Phone Number, and Delivery Address.');
      setIsEditingManual(true);
      return;
    }
    if (cart.length === 0) return;

    setIsSubmitting(true);

    if (paymentMethod === 'Cash on Delivery') {
      setTimeout(() => {
        completeOrderPlacement('Cash on Delivery', 'COD-PENDING');
      }, 800);
      return;
    }

    try {
      // 1. Create order on server via Razorpay API
      const res = await fetch('/api/razorpay/create-order', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          amount: grandTotal,
          receipt: `rcpt_${Date.now()}`,
          notes: {
            customer: contactName,
            phone: contactPhone,
          },
        }),
      });

      const orderData = await res.json();
      if (!orderData.success) {
        throw new Error(orderData.message || 'Payment initiation failed');
      }

      const options = {
        key: orderData.keyId,
        amount: orderData.amount,
        currency: orderData.currency,
        name: 'Radhesh & Rudresh Infra Developers',
        description: 'Marble Slabs Supply Order',
        image: '/assets/rr_monogram.png',
        order_id: orderData.orderId,
        prefill: {
          name: contactName,
          contact: contactPhone,
          email: 'sales@radheshrudresh.com',
        },
        theme: {
          color: '#E91E63',
        },
        handler: async function (response: any) {
          // 2. Verify signature on backend
          try {
            const verifyRes = await fetch('/api/razorpay/verify-payment', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({
                ...response,
                amount: grandTotal,
                customerName: contactName,
                customerPhone: contactPhone,
                referenceType: 'order',
                referenceId: orderData.orderId,
              }),
            });
            const verifyData = await verifyRes.json();
            if (verifyData.success) {
              completeOrderPlacement('Razorpay Online', response.razorpay_payment_id);
            } else {
              alert('Payment signature verification failed.');
              setIsSubmitting(false);
            }
          } catch (err) {
            alert('Verification network error');
            setIsSubmitting(false);
          }
        },
        modal: {
          ondismiss: function () {
            setIsSubmitting(false);
          },
        },
      };

      if (typeof window !== 'undefined' && (window as any).Razorpay) {
        const rzp = new (window as any).Razorpay(options);
        rzp.open();
      } else {
        const script = document.createElement('script');
        script.src = 'https://checkout.razorpay.com/v1/checkout.js';
        script.onload = () => {
          const rzp = new (window as any).Razorpay(options);
          rzp.open();
        };
        script.onerror = () => {
          alert('Could not initialize Razorpay modal. Placing order as site deposit.');
          completeOrderPlacement('Site Deposit Token', 'OFFLINE');
        };
        document.body.appendChild(script);
      }
    } catch (err: any) {
      console.error(err);
      alert(err?.message || 'Payment initiation failed. Placing order as offline token.');
      completeOrderPlacement('Site Deposit Token', 'OFFLINE');
    }
  };

  if (!isLoggedIn) {
    return (
      <div className="pb-24 bg-slate-50 min-h-screen">
        <Header title="Checkout" showBack={true} showCart={false} />
        <div className="p-6 max-w-md mx-auto mt-10 bg-white rounded-2xl border border-gray-200 shadow-xs text-center space-y-4">
          <div className="w-14 h-14 mx-auto rounded-full bg-pink-50 flex items-center justify-center text-brand-500">
            <Lock className="w-7 h-7" />
          </div>
          <h2 className="text-base font-black text-gray-900">Sign In Required to Checkout</h2>
          <p className="text-xs text-gray-600 leading-relaxed">
            Your cart ({cart.length} {cart.length === 1 ? 'item' : 'items'}) is saved. Sign in to auto-fill your saved profile, phone number, and delivery location.
          </p>
          <button
            type="button"
            onClick={() => setIsAuthModalOpen(true)}
            className="w-full py-3 px-4 rounded-xl bg-brand-500 hover:bg-brand-600 text-white text-xs font-black transition cursor-pointer"
          >
            Login / Create Account to Continue
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="pb-32 bg-slate-50 min-h-screen">
      <Header title="Checkout" showBack={true} showCart={false} />

      <form onSubmit={handlePlaceOrder} className="p-4 space-y-4">
        {/* Logged-in Profile Summary Card */}
        <div className="bg-emerald-50/80 border border-emerald-200 rounded-2xl p-4 flex items-start justify-between gap-3">
          <div className="space-y-1 min-w-0">
            <div className="flex items-center gap-1.5 text-[10.5px] font-black uppercase tracking-wider text-emerald-700">
              <UserCheck className="w-3.5 h-3.5" />
              <span>Logged-In Profile</span>
            </div>
            <p className="text-xs font-bold text-gray-900 truncate">{contactName || userName || 'Name not set'}</p>
            <p className="text-[11px] text-gray-700">Phone: {contactPhone || userPhone || 'Not provided'}</p>
            {userEmail && <p className="text-[11px] text-gray-600 truncate">{userEmail}</p>}
            <p className="text-[11px] text-gray-700 line-clamp-2">
              Location: {deliveryAddress || 'Address required'}
            </p>
          </div>
          <button
            type="button"
            onClick={() => setIsEditingManual((prev) => !prev)}
            className="text-[11px] font-bold text-emerald-700 underline shrink-0 cursor-pointer"
          >
            {isEditingManual ? 'Use Saved' : 'Edit Manually'}
          </button>
        </div>

        {formError && (
          <div className="p-3 bg-red-50 border border-red-200 rounded-xl text-xs font-semibold text-red-700">
            {formError}
          </div>
        )}

        {/* Delivery / Site Address Selection */}
        <div className="bg-white rounded-2xl p-4 border border-gray-100 shadow-2xs space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="font-black text-xs text-gray-900 uppercase tracking-wider flex items-center gap-1.5">
              <MapPin className="w-3.5 h-3.5 text-brand-500" />
              <span>1. Delivery / Site Address</span>
            </h3>
            <button
              type="button"
              onClick={() => setIsEditingManual(true)}
              className="text-[11px] font-bold text-brand-500 hover:underline cursor-pointer"
            >
              Change
            </button>
          </div>

          <textarea
            rows={2}
            required
            readOnly={!isEditingManual && Boolean(deliveryAddress)}
            placeholder="Enter complete delivery / construction site address"
            value={deliveryAddress}
            onChange={(e) => setDeliveryAddress(e.target.value)}
            className={`w-full p-2.5 border border-gray-200 rounded-xl text-xs font-medium focus:outline-hidden focus:border-brand-500 ${
              !isEditingManual && deliveryAddress ? 'bg-gray-50 text-gray-700' : 'bg-white text-gray-900'
            }`}
          />
        </div>

        {/* Customer Contact Information */}
        <div className="bg-white rounded-2xl p-4 border border-gray-100 shadow-2xs space-y-3">
          <h3 className="font-black text-xs text-gray-900 uppercase tracking-wider">
            2. Site Contact Information
          </h3>

          <div className="grid grid-cols-2 gap-2 text-xs">
            <div>
              <label className="text-[10.5px] font-semibold text-gray-600 block mb-1">Receiver Name *</label>
              <input
                type="text"
                required
                readOnly={!isEditingManual && Boolean(contactName)}
                placeholder="Full Name"
                value={contactName}
                onChange={(e) => setContactName(e.target.value)}
                className={`w-full p-2 border border-gray-200 rounded-xl font-medium focus:outline-hidden focus:border-brand-500 ${
                  !isEditingManual && contactName ? 'bg-gray-50 text-gray-700' : 'bg-white text-gray-900'
                }`}
              />
            </div>
            <div>
              <label className="text-[10.5px] font-semibold text-gray-600 block mb-1">Site Phone *</label>
              <input
                type="tel"
                required
                readOnly={!isEditingManual && Boolean(contactPhone)}
                placeholder="10-digit mobile"
                value={contactPhone}
                onChange={(e) => setContactPhone(e.target.value)}
                className={`w-full p-2 border border-gray-200 rounded-xl font-medium focus:outline-hidden focus:border-brand-500 ${
                  !isEditingManual && contactPhone ? 'bg-gray-50 text-gray-700' : 'bg-white text-gray-900'
                }`}
              />
            </div>
          </div>

          {(isEditingManual || !userAddress || !userPhone) && (
            <label className="flex items-center gap-2 text-[11px] text-gray-700 font-medium cursor-pointer">
              <input
                type="checkbox"
                checked={saveToProfile}
                onChange={(e) => setSaveToProfile(e.target.checked)}
                className="accent-brand-500"
              />
              <span>Save this address &amp; number to my profile (syncs across Web &amp; App)</span>
            </label>
          )}

          <div>
            <label className="text-[10.5px] font-semibold text-gray-600 block mb-1">Site Delivery Instructions (Optional)</label>
            <input
              type="text"
              placeholder="e.g. Crane required for 4th floor lifting"
              value={siteNote}
              onChange={(e) => setSiteNote(e.target.value)}
              className="w-full p-2 bg-gray-50 border border-gray-200 rounded-xl text-xs font-medium focus:bg-white focus:border-brand-500 focus:outline-hidden"
            />
          </div>
        </div>

        {/* Order Items Preview */}
        <div className="bg-white rounded-2xl p-4 border border-gray-100 shadow-2xs space-y-2.5">
          <h3 className="font-black text-xs text-gray-900 uppercase tracking-wider">
            3. Order Items ({cart.length})
          </h3>

          <div className="divide-y divide-gray-100">
            {cart.map((item) => (
              <div key={item.product.id} className="py-2 flex items-center justify-between text-xs">
                <div className="flex items-center gap-2">
                  <img
                    src={item.product.image}
                    alt={item.product.name}
                    className="w-8 h-8 rounded-lg object-cover border"
                  />
                  <div>
                    <span className="font-bold text-gray-900 block line-clamp-1">{item.product.name}</span>
                    <span className="text-[10px] text-gray-500">{item.areaSqFt} Sq.ft @ ₹{item.product.pricePerSqFt}</span>
                    <div className="flex flex-wrap gap-1 mt-1">
                      {getProductSpecEntries(item.product).slice(0, 5).map((spec) => (
                        <span
                          key={spec.label}
                          className="text-[9px] bg-slate-100 text-slate-700 font-semibold px-1.5 py-0.5 rounded"
                        >
                          {spec.label}: {spec.value}
                        </span>
                      ))}
                    </div>
                  </div>
                </div>
                <span className="font-black text-gray-900">
                  ₹{(item.areaSqFt * item.product.pricePerSqFt).toLocaleString()}
                </span>
              </div>
            ))}
          </div>
        </div>

        {/* Payment Method Selection */}
        <div className="bg-white rounded-2xl p-4 border border-gray-100 shadow-2xs space-y-3">
          <h3 className="font-black text-xs text-gray-900 uppercase tracking-wider">
            4. Payment Method
          </h3>

          <div className="space-y-2">
            {[
              { id: 'UPI', label: 'UPI (Google Pay, PhonePe, Paytm)', desc: 'Instant 0% transaction charges' },
              { id: 'Credit/Debit Card', label: 'Credit / Debit Card', desc: 'Visa, MasterCard, RuPay, Amex' },
              { id: 'Net Banking', label: 'Net Banking', desc: 'All Indian major banks supported' },
              { id: 'Cash on Delivery', label: 'Cash on Delivery / Site Token', desc: 'Advance deposit + balance on delivery' }
            ].map((option) => {
              const isSelected = paymentMethod === option.id;
              return (
                <div
                  key={option.id}
                  onClick={() => setPaymentMethod(option.id as any)}
                  className={`p-3 rounded-xl border transition cursor-pointer flex items-center justify-between ${
                    isSelected
                      ? 'border-brand-500 bg-brand-50/30'
                      : 'border-gray-200 hover:bg-gray-50'
                  }`}
                >
                  <div>
                    <span className="font-bold text-xs text-gray-900 block">{option.label}</span>
                    <span className="text-[10px] text-gray-500">{option.desc}</span>
                  </div>
                  <div
                    className={`w-4 h-4 rounded-full border flex items-center justify-center ${
                      isSelected ? 'border-brand-500 bg-brand-500 text-white' : 'border-gray-300'
                    }`}
                  >
                    {isSelected && <Check className="w-3 h-3 stroke-[3]" />}
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Price Breakdown */}
        <div className="bg-white rounded-2xl p-4 border border-gray-100 shadow-2xs space-y-2 text-xs">
          <h4 className="font-black text-xs text-gray-900 uppercase tracking-wider mb-1">
            Price Breakdown
          </h4>
          <div className="flex justify-between text-gray-600">
            <span>Subtotal</span>
            <span className="font-bold">₹{cartTotalAmount.toLocaleString()}</span>
          </div>
          <div className="flex justify-between text-gray-500">
            <span>GST (18%)</span>
            <span>₹{gst.toLocaleString()}</span>
          </div>
          <div className="flex justify-between text-gray-500">
            <span>Delivery & Handling</span>
            <span className={delivery === 0 ? 'text-emerald-600 font-bold' : ''}>
              {delivery === 0 ? 'FREE' : `₹${delivery}`}
            </span>
          </div>
          <div className="pt-2 border-t border-dashed border-gray-200 flex justify-between font-black text-sm text-gray-900">
            <span>Total Payable</span>
            <span className="text-brand-500">₹{grandTotal.toLocaleString()}</span>
          </div>
        </div>

        {/* Sticky Place Order Button */}
        <div className="fixed bottom-0 left-0 right-0 max-w-md mx-auto bg-white/95 backdrop-blur-md border-t border-gray-200 p-3 z-40 shadow-lg">
          <button
            type="submit"
            disabled={isSubmitting}
            className="w-full py-3.5 px-6 rounded-xl bg-brand-500 hover:bg-brand-600 active:scale-98 text-white font-black text-xs transition-all shadow-md flex items-center justify-center gap-2"
          >
            {isSubmitting ? (
              <span className="animate-pulse">Processing Order...</span>
            ) : (
              <>
                <span>PLACE ORDER • ₹{grandTotal.toLocaleString()}</span>
                <ChevronRight className="w-4 h-4" />
              </>
            )}
          </button>
        </div>
      </form>
    </div>
  );
};
