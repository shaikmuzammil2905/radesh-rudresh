'use client';

import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import {
  ActiveScreen,
  Product,
  Worker,
  WorkerBooking,
  ProductOrder,
  CartItem,
  Address,
  AppNotification,
  WorkerCategory,
  ProductCategory
} from '../types';
import {
  INITIAL_PRODUCTS,
  INITIAL_WORKERS,
  INITIAL_ORDERS,
  INITIAL_BOOKINGS,
  SAVED_ADDRESSES,
  INITIAL_NOTIFICATIONS
} from '../data/mockData';

interface AppContextType {
  // Navigation
  currentScreen: ActiveScreen;
  screenHistory: ActiveScreen[];
  navigateTo: (screen: ActiveScreen) => void;
  goBack: () => void;
  
  // Selection
  selectedProduct: Product | null;
  setSelectedProduct: (p: Product | null) => void;
  selectedWorker: Worker | null;
  setSelectedWorker: (w: Worker | null) => void;
  selectedCategory: ProductCategory;
  setSelectedCategory: (cat: ProductCategory) => void;
  selectedWorkerCategory: WorkerCategory | 'All';
  setSelectedWorkerCategory: (cat: WorkerCategory | 'All') => void;
  
  // Confirmation state
  lastConfirmedBooking: WorkerBooking | null;
  setLastConfirmedBooking: (b: WorkerBooking | null) => void;
  lastConfirmedOrder: ProductOrder | null;
  setLastConfirmedOrder: (o: ProductOrder | null) => void;
  
  // Search & Location
  globalSearchQuery: string;
  setGlobalSearchQuery: (q: string) => void;
  selectedLocation: string;
  setSelectedLocation: (loc: string) => void;
  detectedAddress: string;
  detectingLocation: boolean;
  detectCurrentLocation: () => void;
  updateDetectedAddress: (addr: string) => void;
  availableNowFilter: boolean;
  setAvailableNowFilter: (val: boolean) => void;
  
  // Products Live Catalog
  products: Product[];
  setProducts: (p: Product[]) => void;
  refreshProducts: () => Promise<Product[]>;

  // Cart
  cart: CartItem[];
  addToCart: (product: Product, areaSqFt?: number) => void;
  updateCartArea: (productId: string, areaSqFt: number) => void;
  removeFromCart: (productId: string) => void;
  clearCart: () => void;
  cartTotalSqFt: number;
  cartTotalAmount: number;
  cartCount: number;
  
  // Wishlist
  wishlist: string[];
  toggleWishlist: (productId: string) => void;
  isWishlisted: (productId: string) => boolean;
  
  // Orders & Bookings
  orders: ProductOrder[];
  bookings: WorkerBooking[];
  addOrder: (order: Omit<ProductOrder, 'id' | 'createdAt' | 'status' | 'trackingStep'>) => ProductOrder;
  addBooking: (booking: Omit<WorkerBooking, 'id' | 'createdAt' | 'status' | 'trackingStep'>) => WorkerBooking;
  cancelBooking: (bookingId: string) => void;
  cancelOrder: (orderId: string) => void;
  
  // Addresses
  addresses: Address[];
  selectedAddress: Address;
  setSelectedAddress: (addr: Address) => void;
  addAddress: (addr: Omit<Address, 'id'>) => void;
  
  // Notifications
  notifications: AppNotification[];
  unreadNotifCount: number;
  markNotifAsRead: (id: string) => void;
  
  // Auth & Profile
  isLoggedIn: boolean;
  loginUser: (phone: string, name?: string) => void;
  logoutUser: () => void;
  isAuthModalOpen: boolean;
  setIsAuthModalOpen: (open: boolean) => void;
  isDrawerOpen: boolean;
  setIsDrawerOpen: (open: boolean) => void;
  userName: string;
  userPhone: string;
  userEmail: string;
  userAddress: string;
  userCity: string;
  userPincode: string;
  refreshCheckoutProfile: () => Promise<void>;
  updateUserProfile: (payload: {
    name?: string;
    phone?: string;
    address?: string;
    city?: string;
    pincode?: string;
  }) => Promise<boolean>;
}

const AppContext = createContext<AppContextType | undefined>(undefined);

export function AppProvider({ children }: { children: React.ReactNode }) {
  const [currentScreen, setCurrentScreen] = useState<ActiveScreen>('splash');
  const [screenHistory, setScreenHistory] = useState<ActiveScreen[]>(['splash']);
  
  const [selectedProduct, setSelectedProduct] = useState<Product | null>(INITIAL_PRODUCTS[0]);
  const [selectedWorker, setSelectedWorker] = useState<Worker | null>(INITIAL_WORKERS[0]);
  const [selectedCategory, setSelectedCategory] = useState<ProductCategory>('All');
  const [selectedWorkerCategory, setSelectedWorkerCategory] = useState<WorkerCategory | 'All'>('All');
  
  const [lastConfirmedBooking, setLastConfirmedBooking] = useState<WorkerBooking | null>(null);
  const [lastConfirmedOrder, setLastConfirmedOrder] = useState<ProductOrder | null>(null);
  
  const [globalSearchQuery, setGlobalSearchQuery] = useState('');
  const [selectedLocation, setSelectedLocation] = useState('Hyderabad, Telangana');
  const [detectedAddress, setDetectedAddress] = useState('');
  const [detectingLocation, setDetectingLocation] = useState(false);
  const [availableNowFilter, setAvailableNowFilter] = useState(false);

  const updateDetectedAddress = useCallback((nextAddr: string) => {
    const clean = nextAddr.trim();
    setDetectedAddress(clean);
    if (clean) {
      setSelectedLocation(clean);
      try {
        localStorage.setItem('rr_detected_address', clean);
      } catch {}
    }
  }, []);

  const detectCurrentLocation = useCallback(() => {
    if (typeof window === 'undefined') return;
    setDetectingLocation(true);

    const ipFallback = async () => {
      try {
        const res = await fetch('https://ipapi.co/json/');
        const data = await res.json();
        const parts = [data?.city, data?.region, data?.postal, data?.country_name].filter(Boolean);
        if (parts.length > 0) {
          updateDetectedAddress(parts.join(', '));
        }
      } catch {
        // ignore IP fallback errors
      } finally {
        setDetectingLocation(false);
      }
    };

    if (!('geolocation' in navigator)) {
      ipFallback();
      return;
    }

    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        try {
          const { latitude, longitude } = pos.coords;
          const res = await fetch(
            `https://nominatim.openstreetmap.org/reverse?format=json&lat=${latitude}&lon=${longitude}`
          );
          const data = await res.json();
          if (data?.display_name) {
            updateDetectedAddress(data.display_name);
            setDetectingLocation(false);
            return;
          }
          await ipFallback();
        } catch {
          await ipFallback();
        }
      },
      () => {
        ipFallback();
      },
      { enableHighAccuracy: true, timeout: 8000 }
    );
  }, [updateDetectedAddress]);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    try {
      const saved = localStorage.getItem('rr_detected_address') || '';
      if (saved) {
        setDetectedAddress(saved);
        setSelectedLocation(saved);
      } else {
        detectCurrentLocation();
      }
    } catch {
      detectCurrentLocation();
    }
  }, [detectCurrentLocation]);

  // Live Products Catalog (synchronized with central database & Admin CMS)
  const [products, setProducts] = useState<Product[]>(INITIAL_PRODUCTS);

  const refreshProducts = useCallback(async () => {
    try {
      const res = await fetch('/api/cms/products?storefront=true', { cache: 'no-store' });
      if (res.ok) {
        const data = await res.json();
        if (data.success && Array.isArray(data.products)) {
          setProducts(data.products);
          setSelectedProduct((prev) => {
            if (!prev) return prev;
            const fresh = data.products.find((p: Product) => p.id === prev.id);
            return fresh || { ...prev, published: false, approvalStatus: 'Rejected' };
          });
          return data.products;
        }
      }
    } catch {}
    return [];
  }, []);

  useEffect(() => {
    refreshProducts();
    const interval = setInterval(refreshProducts, 4000);
    return () => clearInterval(interval);
  }, [refreshProducts]);

  // Auth (never auto-login; verified via /api/auth/me)
  const [isLoggedIn, setIsLoggedIn] = useState(false);
  const [userName, setUserName] = useState('');
  const [userPhone, setUserPhone] = useState('');
  const [userEmail, setUserEmail] = useState('');
  const [userAddress, setUserAddress] = useState('');
  const [userCity, setUserCity] = useState('');
  const [userPincode, setUserPincode] = useState('');
  const [isAuthModalOpen, setIsAuthModalOpen] = useState(false);
  const [isDrawerOpen, setIsDrawerOpen] = useState(false);

  // Orders & Bookings (empty until authenticated)
  const [orders, setOrders] = useState<ProductOrder[]>([]);
  const [bookings, setBookings] = useState<WorkerBooking[]>([]);

  // Addresses & Notifications (empty until authenticated)
  const [addresses, setAddresses] = useState<Address[]>([]);
  const [selectedAddress, setSelectedAddress] = useState<Address>(SAVED_ADDRESSES[0]);
  const [notifications, setNotifications] = useState<AppNotification[]>([]);

  const fetchScopedUserData = useCallback(async () => {
    try {
      const [ordRes, notifRes] = await Promise.all([
        fetch('/api/cms/orders', { cache: 'no-store' }),
        fetch('/api/notifications/push', { cache: 'no-store' }),
      ]);
      if (ordRes.ok) {
        const data = await ordRes.json();
        if (data.success) {
          setOrders(Array.isArray(data.orders) ? data.orders : []);
          setBookings(Array.isArray(data.bookings) ? data.bookings : []);
        }
      }
      if (notifRes.ok) {
        const nData = await notifRes.json();
        if (nData.success && Array.isArray(nData.notifications)) {
          setNotifications(nData.notifications);
        }
      }
    } catch {}
  }, []);

  const applyHydratedProfile = useCallback((u: any) => {
    if (!u) return;
    const name = u.name || 'User';
    const phone = u.phone || u.mobile || '';
    const email = u.email || '';
    const address = u.address || u.location || '';
    const city = u.city || '';
    const pincode = u.pincode || '';
    setUserName(name);
    setUserPhone(phone || email);
    setUserEmail(email);
    setUserAddress(address);
    setUserCity(city);
    setUserPincode(pincode);
    if (address) {
      updateDetectedAddress(address);
      setSelectedAddress((prev) => ({
        ...prev,
        id: prev?.id || 'addr-profile',
        label: prev?.label || 'Saved',
        name,
        phone: phone || prev?.phone || '',
        fullAddress: address,
        city: city || prev?.city || 'Hyderabad',
        state: prev?.state || 'Telangana',
        pincode: pincode || prev?.pincode || '',
      }));
    }
  }, [updateDetectedAddress]);

  const refreshCheckoutProfile = useCallback(async () => {
    try {
      const res = await fetch('/api/auth/me', { cache: 'no-store' });
      if (res.ok) {
        const data = await res.json();
        if (data.authenticated && data.user) {
          setIsLoggedIn(true);
          applyHydratedProfile(data.user);
        }
      }
    } catch {}
  }, [applyHydratedProfile]);

  const updateUserProfile = useCallback(
    async (payload: {
      name?: string;
      phone?: string;
      address?: string;
      city?: string;
      pincode?: string;
    }): Promise<boolean> => {
      try {
        const res = await fetch('/api/user/profile', {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload),
        });
        if (!res.ok) return false;
        const data = await res.json();
        if (data.success && data.profile) {
          applyHydratedProfile(data.profile);
          return true;
        }
      } catch {}
      return false;
    },
    [applyHydratedProfile]
  );

  // Verify server session on mount
  useEffect(() => {
    (async () => {
      try {
        const res = await fetch('/api/auth/me', { cache: 'no-store' });
        if (res.ok) {
          const data = await res.json();
          if (data.authenticated && data.user) {
            setIsLoggedIn(true);
            applyHydratedProfile(data.user);
            await fetchScopedUserData();
          }
        }
      } catch {}
    })();
  }, [fetchScopedUserData, applyHydratedProfile]);

  // Poll scoped orders & notifications ONLY when logged in
  const refreshOrders = useCallback(async () => {
    if (!isLoggedIn) return;
    await fetchScopedUserData();
  }, [isLoggedIn, fetchScopedUserData]);

  useEffect(() => {
    if (!isLoggedIn) return;
    refreshOrders();
    const interval = setInterval(refreshOrders, 6000);
    return () => clearInterval(interval);
  }, [isLoggedIn, refreshOrders]);
  
  // Cart (empty by default until user adds items)
  const [cart, setCart] = useState<CartItem[]>([]);
  
  // Wishlist
  const [wishlist, setWishlist] = useState<string[]>([]);

  const navigateTo = (screen: ActiveScreen) => {
    if (screen === currentScreen) {
      if (typeof window !== 'undefined') {
        window.scrollTo({ top: 0, left: 0, behavior: 'instant' });
      }
      return;
    }
    setScreenHistory((prev) => [...prev, screen]);
    setCurrentScreen(screen);
    if (typeof window !== 'undefined') {
      window.scrollTo({ top: 0, left: 0, behavior: 'instant' });
    }
  };

  const goBack = () => {
    if (screenHistory.length > 1) {
      const nextHistory = [...screenHistory];
      nextHistory.pop();
      const previousScreen = nextHistory[nextHistory.length - 1];
      setScreenHistory(nextHistory);
      setCurrentScreen(previousScreen);
    } else {
      setCurrentScreen('home');
    }
  };

  const addToCart = (product: Product, areaSqFt = 100) => {
    setCart((prev) => {
      const existing = prev.find((item) => item.product.id === product.id);
      if (existing) {
        return prev.map((item) =>
          item.product.id === product.id
            ? { ...item, areaSqFt: item.areaSqFt + areaSqFt }
            : item
        );
      }
      return [...prev, { product, areaSqFt }];
    });
  };

  const updateCartArea = (productId: string, areaSqFt: number) => {
    if (areaSqFt <= 0) {
      removeFromCart(productId);
      return;
    }
    setCart((prev) =>
      prev.map((item) =>
        item.product.id === productId ? { ...item, areaSqFt } : item
      )
    );
  };

  const removeFromCart = (productId: string) => {
    setCart((prev) => prev.filter((item) => item.product.id !== productId));
  };

  const clearCart = () => {
    setCart([]);
  };

  const cartCount = cart.length;
  const cartTotalSqFt = cart.reduce((acc, item) => acc + item.areaSqFt, 0);
  const cartTotalAmount = cart.reduce(
    (acc, item) => acc + item.areaSqFt * item.product.pricePerSqFt,
    0
  );

  const toggleWishlist = (productId: string) => {
    setWishlist((prev) =>
      prev.includes(productId)
        ? prev.filter((id) => id !== productId)
        : [...prev, productId]
    );
  };

  const isWishlisted = (productId: string) => wishlist.includes(productId);

  const addOrder = (orderData: Omit<ProductOrder, 'id' | 'createdAt' | 'status' | 'trackingStep'>) => {
    const newId = `ORD-${Math.floor(10000 + Math.random() * 90000)}`;
    const isPaid = orderData.paymentStatus === 'Paid';
    const etaDate = new Date(Date.now() + 5 * 24 * 60 * 60 * 1000);
    const formattedEta = etaDate.toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' });
    const weekdayEta = etaDate.toLocaleDateString('en-US', { weekday: 'long' });

    const newOrder: ProductOrder = {
      ...orderData,
      id: newId,
      createdAt: new Date().toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' }) + ', ' + new Date().toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' }),
      status: isPaid ? 'Order Confirmed' : 'Placed',
      trackingStep: isPaid ? 2 : 1,
      scheduledDeliveryDate: orderData.scheduledDeliveryDate || formattedEta,
      scheduledDeliveryWeekday: orderData.scheduledDeliveryWeekday || weekdayEta,
      scheduledDeliveryTime: orderData.scheduledDeliveryTime || 'Morning (9:00 AM – 12:00 PM)',
      estimatedDelivery: orderData.estimatedDelivery && orderData.estimatedDelivery !== 'Scheduled Dispatch'
        ? orderData.estimatedDelivery
        : formattedEta,
      deliveryNotes: isPaid
        ? 'Payment completed and order confirmed. Preparing your marble slabs.'
        : 'Order placed via Cash on Delivery.',
      pickupLocation: orderData.pickupLocation || {
        name: 'Radhesh & Rudresh Central Stockyard & Quarry Hub',
        address: 'Plot 42, Marble Industrial Complex, Banjara Hills Rd 12, Hyderabad - 500034',
        phone: '+91 98480 12345',
        coordinates: [78.4357, 17.4156],
      },
      deliveryCoordinates: orderData.deliveryCoordinates || [78.3845, 17.4483],
      statusHistory: [
        {
          status: isPaid ? 'Order Confirmed' : 'Placed',
          timestamp: new Date().toISOString(),
          notes: isPaid
            ? 'Payment completed and order confirmed.'
            : 'Customer placed marble order via checkout.',
          updatedBy: isPaid ? 'Razorpay Checkout' : 'Customer',
        },
      ],
    };
    setOrders((prev) => [newOrder, ...prev]);
    setLastConfirmedOrder(newOrder);
    clearCart();

    // Directly sync new customer order to backend CMS & Admin Panel
    fetch('/api/cms/orders', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ type: 'order', order: newOrder }),
    }).catch(() => {});

    return newOrder;
  };

  const addBooking = (bookingData: Omit<WorkerBooking, 'id' | 'createdAt' | 'status' | 'trackingStep'>) => {
    const newId = `RRW${Math.floor(100000 + Math.random() * 900000)}`;
    const newBooking: WorkerBooking = {
      ...bookingData,
      id: newId,
      createdAt: new Date().toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' }) + ', ' + new Date().toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' }),
      status: 'Accepted',
      trackingStep: 1
    };
    setBookings((prev) => [newBooking, ...prev]);
    setLastConfirmedBooking(newBooking);

    // Directly sync new artisan booking to backend CMS & Admin Panel
    fetch('/api/cms/orders', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ type: 'booking', booking: newBooking }),
    }).catch(() => {});

    return newBooking;
  };

  const cancelBooking = (bookingId: string) => {
    setBookings((prev) =>
      prev.map((b) => (b.id === bookingId ? { ...b, status: 'Cancelled' } : b))
    );
  };

  const cancelOrder = (orderId: string) => {
    setOrders((prev) =>
      prev.map((o) => (o.id === orderId ? { ...o, status: 'Cancelled' } : o))
    );
  };

  const addAddress = (addrData: Omit<Address, 'id'>) => {
    const newAddr: Address = {
      ...addrData,
      id: `addr-${Date.now()}`
    };
    setAddresses((prev) => [newAddr, ...prev]);
  };

  const markNotifAsRead = (id: string) => {
    setNotifications((prev) =>
      prev.map((n) => (n.id === id ? { ...n, read: true } : n))
    );
  };

  const unreadNotifCount = notifications.filter((n) => !n.read).length;

  const loginUser = (phone: string, name = 'User') => {
    setIsLoggedIn(true);
    setUserPhone(phone);
    setUserName(name);
    setIsAuthModalOpen(false);
    refreshCheckoutProfile();
    fetchScopedUserData();
  };

  const logoutUser = () => {
    fetch('/api/auth/logout', { method: 'POST' }).catch(() => {});
    setIsLoggedIn(false);
    setUserName('');
    setUserPhone('');
    setUserEmail('');
    setUserAddress('');
    setUserCity('');
    setUserPincode('');
    setSelectedAddress(SAVED_ADDRESSES[0]);
    setOrders([]);
    setBookings([]);
    setNotifications([]);
    setAddresses([]);
    setLastConfirmedBooking(null);
    setLastConfirmedOrder(null);
  };

  return (
    <AppContext.Provider
      value={{
        currentScreen,
        screenHistory,
        navigateTo,
        goBack,
        selectedProduct,
        setSelectedProduct,
        selectedWorker,
        setSelectedWorker,
        selectedCategory,
        setSelectedCategory,
        selectedWorkerCategory,
        setSelectedWorkerCategory,
        lastConfirmedBooking,
        setLastConfirmedBooking,
        lastConfirmedOrder,
        setLastConfirmedOrder,
        globalSearchQuery,
        setGlobalSearchQuery,
        selectedLocation,
        setSelectedLocation,
        detectedAddress,
        detectingLocation,
        detectCurrentLocation,
        updateDetectedAddress,
        availableNowFilter,
        setAvailableNowFilter,
        products,
        setProducts,
        refreshProducts,
        cart,
        addToCart,
        updateCartArea,
        removeFromCart,
        clearCart,
        cartTotalSqFt,
        cartTotalAmount,
        cartCount,
        wishlist,
        toggleWishlist,
        isWishlisted,
        orders,
        bookings,
        addOrder,
        addBooking,
        cancelBooking,
        cancelOrder,
        addresses,
        selectedAddress,
        setSelectedAddress,
        addAddress,
        notifications,
        unreadNotifCount,
        markNotifAsRead,
        isLoggedIn,
        loginUser,
        logoutUser,
        isAuthModalOpen,
        setIsAuthModalOpen,
        isDrawerOpen,
        setIsDrawerOpen,
        userName,
        userPhone,
        userEmail,
        userAddress,
        userCity,
        userPincode,
        refreshCheckoutProfile,
        updateUserProfile
      }}
    >
      {children}
    </AppContext.Provider>
  );
}

export function useApp() {
  const context = useContext(AppContext);
  if (!context) {
    throw new Error('useApp must be used within an AppProvider');
  }
  return context;
}
