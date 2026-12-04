import React, { createContext, useContext, useState, useEffect, useCallback, useRef } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as Notifications from 'expo-notifications';
import {
  Product,
  Worker,
  CartItem,
  ProductOrder,
  WorkerBooking,
  AppNotification,
  ActiveTab,
  ModalScreen,
  ProductCategory,
} from '../types';
import { DEFAULT_API_BASE_URL } from '../config/api';
import {
  registerForPushNotificationsAsync,
  triggerLocalExpoNotification,
  sendExternalExpoPush,
} from '../services/notifications';

interface InAppBanner {
  id: string;
  title: string;
  message: string;
  type: AppNotification['type'];
}

interface MobileAppContextType {
  apiBaseUrl: string;
  setApiBaseUrl: (url: string) => Promise<void>;
  activeTab: ActiveTab;
  setActiveTab: (tab: ActiveTab) => void;
  modalScreen: ModalScreen;
  setModalScreen: (m: ModalScreen) => void;
  products: Product[];
  workers: Worker[];
  orders: ProductOrder[];
  bookings: WorkerBooking[];
  loading: boolean;
  refreshAll: () => Promise<void>;
  selectedCategory: ProductCategory;
  setSelectedCategory: (cat: ProductCategory) => void;
  searchQuery: string;
  setSearchQuery: (q: string) => void;
  selectedProduct: Product | null;
  openProductDetail: (p: Product) => void;
  selectedWorker: Worker | null;
  openBookWorker: (w: Worker) => void;
  cart: CartItem[];
  addToCart: (product: Product, areaSqFt: number) => void;
  updateCartQty: (productId: string, areaSqFt: number) => void;
  removeFromCart: (productId: string) => void;
  clearCart: () => void;
  wishlist: string[];
  toggleWishlist: (productId: string) => void;
  placeOrder: (params: {
    siteAddress: string;
    contactName: string;
    contactPhone: string;
    paymentMethod: string;
  }) => Promise<ProductOrder | null>;
  bookWorker: (params: {
    worker: Worker;
    requirementType: 'Per Day' | 'Per Hour' | 'Project Based';
    numberOfWorkers: number;
    date: string;
    timeSlot: string;
    siteAddress: string;
  }) => Promise<WorkerBooking | null>;
  notifications: AppNotification[];
  unreadCount: number;
  markNotificationRead: (id: string) => void;
  markAllNotificationsRead: () => void;
  addInAppNotification: (n: Omit<AppNotification, 'id' | 'timestamp' | 'read'>) => void;
  inAppBanner: InAppBanner | null;
  dismissBanner: () => void;
  expoPushToken: string | null;
  sendTestPushNotification: () => Promise<void>;
}

const MobileAppContext = createContext<MobileAppContextType | undefined>(undefined);

export const MobileAppProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [apiBaseUrl, setApiBaseUrlState] = useState(DEFAULT_API_BASE_URL);
  const [activeTab, setActiveTab] = useState<ActiveTab>('home');
  const [modalScreen, setModalScreen] = useState<ModalScreen>(null);
  const [products, setProducts] = useState<Product[]>([]);
  const [workers, setWorkers] = useState<Worker[]>([]);
  const [orders, setOrders] = useState<ProductOrder[]>([]);
  const [bookings, setBookings] = useState<WorkerBooking[]>([]);
  const [loading, setLoading] = useState(true);

  const [selectedCategory, setSelectedCategory] = useState<ProductCategory>('All');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null);
  const [selectedWorker, setSelectedWorker] = useState<Worker | null>(null);

  const [cart, setCart] = useState<CartItem[]>([]);
  const [wishlist, setWishlist] = useState<string[]>([]);
  const [notifications, setNotifications] = useState<AppNotification[]>([]);
  const [inAppBanner, setInAppBanner] = useState<InAppBanner | null>(null);
  const [expoPushToken, setExpoPushToken] = useState<string | null>(null);

  const bannerTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const showBanner = useCallback((banner: InAppBanner) => {
    setInAppBanner(banner);
    if (bannerTimerRef.current) clearTimeout(bannerTimerRef.current);
    bannerTimerRef.current = setTimeout(() => setInAppBanner(null), 4000);
  }, []);

  const addInAppNotification = useCallback(
    (n: Omit<AppNotification, 'id' | 'timestamp' | 'read'>) => {
      const nextItem: AppNotification = {
        ...n,
        id: `notif-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        timestamp: new Date().toISOString(),
        read: false,
      };
      setNotifications((prev) => {
        const updated = [nextItem, ...prev].slice(0, 50);
        AsyncStorage.setItem('rr_mobile_notifications', JSON.stringify(updated)).catch(() => {});
        return updated;
      });
      showBanner({
        id: nextItem.id,
        title: nextItem.title,
        message: nextItem.message,
        type: nextItem.type,
      });
    },
    [showBanner]
  );

  const refreshAll = useCallback(async () => {
    setLoading(true);
    const base = apiBaseUrl.replace(/\/+$/, '');
    try {
      const [prodRes, workRes, ordRes, notifRes] = await Promise.all([
        fetch(`${base}/api/cms/products?storefront=true`).catch(() => null),
        fetch(`${base}/api/cms/workers`).catch(() => null),
        fetch(`${base}/api/cms/orders`).catch(() => null),
        fetch(`${base}/api/notifications/push`).catch(() => null),
      ]);

      if (prodRes && prodRes.ok) {
        const pJson = await prodRes.json();
        if (pJson.success && Array.isArray(pJson.products)) {
          setProducts(pJson.products);
        }
      }
      if (workRes && workRes.ok) {
        const wJson = await workRes.json();
        if (wJson.success && Array.isArray(wJson.workers)) {
          setWorkers(wJson.workers);
        }
      }
      if (ordRes && ordRes.ok) {
        const oJson = await ordRes.json();
        if (oJson.success) {
          if (Array.isArray(oJson.orders)) setOrders(oJson.orders);
          if (Array.isArray(oJson.bookings)) setBookings(oJson.bookings);
        }
      }
      if (notifRes && notifRes.ok) {
        const nJson = await notifRes.json();
        if (nJson.success && Array.isArray(nJson.notifications)) {
          setNotifications((prev) => {
            const existingIds = new Set(prev.map((x) => x.id));
            const incoming: AppNotification[] = nJson.notifications
              .filter((item: any) => !existingIds.has(item.id))
              .map((item: any) => ({
                id: item.id,
                title: item.title,
                message: item.message,
                type: item.type || 'system',
                timestamp: item.timestamp,
                read: false,
                referenceId: item.referenceId,
              }));
            if (incoming.length === 0) return prev;
            const merged = [...incoming, ...prev].slice(0, 50);
            AsyncStorage.setItem('rr_mobile_notifications', JSON.stringify(merged)).catch(() => {});
            return merged;
          });
        }
      }
    } catch (err) {
      console.warn('Refresh error:', err);
    } finally {
      setLoading(false);
    }
  }, [apiBaseUrl]);

  useEffect(() => {
    (async () => {
      try {
        const [savedUrl, savedCart, savedWish, savedNotifs] = await Promise.all([
          AsyncStorage.getItem('rr_mobile_api_url'),
          AsyncStorage.getItem('rr_mobile_cart'),
          AsyncStorage.getItem('rr_mobile_wishlist'),
          AsyncStorage.getItem('rr_mobile_notifications'),
        ]);
        if (savedUrl && savedUrl !== 'https://radesh-rudresh.vercel.app') {
          setApiBaseUrlState(savedUrl);
        } else if (savedUrl === 'https://radesh-rudresh.vercel.app') {
          setApiBaseUrlState(DEFAULT_API_BASE_URL);
          AsyncStorage.setItem('rr_mobile_api_url', DEFAULT_API_BASE_URL).catch(() => {});
        }
        if (savedCart) setCart(JSON.parse(savedCart));
        if (savedWish) setWishlist(JSON.parse(savedWish));
        if (savedNotifs) setNotifications(JSON.parse(savedNotifs));
      } catch {}
    })();
  }, []);

  useEffect(() => {
    refreshAll();
    registerForPushNotificationsAsync(apiBaseUrl).then((token) => {
      if (token) setExpoPushToken(token);
    });

    const receivedSub = Notifications.addNotificationReceivedListener((notification) => {
      const content = notification.request.content;
      addInAppNotification({
        title: content.title || 'Radhesh & Rudresh',
        message: content.body || 'New marketplace update',
        type: ((content.data as any)?.type as AppNotification['type']) || 'system',
        referenceId: (content.data as any)?.referenceId,
      });
    });

    const responseSub = Notifications.addNotificationResponseReceivedListener((response) => {
      const data = response.notification.request.content.data as any;
      if (data?.type === 'order' || data?.type === 'booking') {
        setActiveTab('orders');
      } else {
        setActiveTab('notifications');
      }
    });

    return () => {
      receivedSub.remove();
      responseSub.remove();
    };
  }, [apiBaseUrl, refreshAll, addInAppNotification]);

  const setApiBaseUrl = async (url: string) => {
    const clean = url.trim().replace(/\/+$/, '');
    setApiBaseUrlState(clean);
    await AsyncStorage.setItem('rr_mobile_api_url', clean);
  };

  const openProductDetail = (p: Product) => {
    setSelectedProduct(p);
    setModalScreen('product-detail');
  };

  const openBookWorker = (w: Worker) => {
    setSelectedWorker(w);
    setModalScreen('book-worker');
  };

  const addToCart = (product: Product, areaSqFt: number) => {
    setCart((prev) => {
      const idx = prev.findIndex((i) => i.product.id === product.id);
      const next =
        idx >= 0
          ? prev.map((i, k) => (k === idx ? { ...i, areaSqFt: i.areaSqFt + areaSqFt } : i))
          : [...prev, { product, areaSqFt }];
      AsyncStorage.setItem('rr_mobile_cart', JSON.stringify(next)).catch(() => {});
      return next;
    });
    addInAppNotification({
      title: 'Added to Cart',
      message: `${product.name} (${areaSqFt} Sq. Ft.) added to your cart.`,
      type: 'order',
      referenceId: product.id,
    });
  };

  const updateCartQty = (productId: string, areaSqFt: number) => {
    setCart((prev) => {
      const next = prev
        .map((i) => (i.product.id === productId ? { ...i, areaSqFt: Math.max(1, areaSqFt) } : i))
        .filter((i) => i.areaSqFt > 0);
      AsyncStorage.setItem('rr_mobile_cart', JSON.stringify(next)).catch(() => {});
      return next;
    });
  };

  const removeFromCart = (productId: string) => {
    setCart((prev) => {
      const next = prev.filter((i) => i.product.id !== productId);
      AsyncStorage.setItem('rr_mobile_cart', JSON.stringify(next)).catch(() => {});
      return next;
    });
  };

  const clearCart = () => {
    setCart([]);
    AsyncStorage.removeItem('rr_mobile_cart').catch(() => {});
  };

  const toggleWishlist = (productId: string) => {
    setWishlist((prev) => {
      const next = prev.includes(productId)
        ? prev.filter((id) => id !== productId)
        : [...prev, productId];
      AsyncStorage.setItem('rr_mobile_wishlist', JSON.stringify(next)).catch(() => {});
      return next;
    });
  };

  const placeOrder: MobileAppContextType['placeOrder'] = async ({
    siteAddress,
    contactName,
    contactPhone,
    paymentMethod,
  }) => {
    if (cart.length === 0) return null;
    const subtotal = cart.reduce((sum, i) => sum + i.areaSqFt * i.product.pricePerSqFt, 0);
    const deliveryCharges = subtotal > 25000 ? 0 : 500;
    const gst = Math.round(subtotal * 0.18);
    const totalAmount = subtotal + gst + deliveryCharges;

    const newOrder: ProductOrder = {
      id: `ORD-${Date.now().toString().slice(-6)}`,
      items: cart.map((i) => ({
        product: i.product,
        areaSqFt: i.areaSqFt,
        subtotal: i.areaSqFt * i.product.pricePerSqFt,
      })),
      siteAddress,
      contactName,
      contactPhone,
      paymentMethod,
      subtotal,
      deliveryCharges,
      totalAmount,
      status: 'Placed',
      createdAt: new Date().toISOString(),
      estimatedDelivery: '2-4 Business Days',
    };

    try {
      const res = await fetch(`${apiBaseUrl.replace(/\/+$/, '')}/api/cms/orders`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ order: newOrder }),
      });
      const json = await res.json();
      const saved = json.order || newOrder;
      setOrders((prev) => [saved, ...prev]);
      clearCart();
      await triggerLocalExpoNotification(
        'Order Confirmed!',
        `Order ${saved.id} (₹${totalAmount.toLocaleString('en-IN')}) has been placed.`,
        { type: 'order', referenceId: saved.id }
      );
      return saved;
    } catch {
      return null;
    }
  };

  const bookWorker: MobileAppContextType['bookWorker'] = async ({
    worker,
    requirementType,
    numberOfWorkers,
    date,
    timeSlot,
    siteAddress,
  }) => {
    const unitRate = requirementType === 'Per Hour' ? worker.ratePerHour : worker.ratePerDay;
    const totalAmount = unitRate * numberOfWorkers;
    const newBooking: WorkerBooking = {
      id: `BKG-${Date.now().toString().slice(-6)}`,
      workerId: worker.id,
      workerName: worker.name,
      workerSkill: worker.skill,
      workerPhoto: worker.photo,
      requirementType,
      numberOfWorkers,
      date,
      timeSlot,
      siteAddress,
      ratePerUnit: unitRate,
      totalAmount,
      status: 'Requested',
      createdAt: new Date().toISOString(),
    };

    try {
      const res = await fetch(`${apiBaseUrl.replace(/\/+$/, '')}/api/cms/orders`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ type: 'booking', booking: newBooking }),
      });
      const json = await res.json();
      const saved = json.booking || newBooking;
      setBookings((prev) => [saved, ...prev]);
      await triggerLocalExpoNotification(
        'Artisan Booking Requested!',
        `${worker.name} booked for ${date} (${timeSlot}).`,
        { type: 'booking', referenceId: saved.id }
      );
      return saved;
    } catch {
      return null;
    }
  };

  const markNotificationRead = (id: string) => {
    setNotifications((prev) => {
      const next = prev.map((n) => (n.id === id ? { ...n, read: true } : n));
      AsyncStorage.setItem('rr_mobile_notifications', JSON.stringify(next)).catch(() => {});
      return next;
    });
  };

  const markAllNotificationsRead = () => {
    setNotifications((prev) => {
      const next = prev.map((n) => ({ ...n, read: true }));
      AsyncStorage.setItem('rr_mobile_notifications', JSON.stringify(next)).catch(() => {});
      return next;
    });
  };

  const sendTestPushNotification = async () => {
    await triggerLocalExpoNotification(
      'Radhesh & Rudresh Alert',
      'In-app & Expo notification system is active!',
      { type: 'system' }
    );
    if (expoPushToken) {
      await sendExternalExpoPush(apiBaseUrl, {
        title: 'External Expo Push Verified',
        body: 'Your device is connected to Radhesh & Rudresh push notifications.',
        type: 'system',
        to: expoPushToken,
      });
    }
  };

  const unreadCount = notifications.filter((n) => !n.read).length;

  return (
    <MobileAppContext.Provider
      value={{
        apiBaseUrl,
        setApiBaseUrl,
        activeTab,
        setActiveTab,
        modalScreen,
        setModalScreen,
        products,
        workers,
        orders,
        bookings,
        loading,
        refreshAll,
        selectedCategory,
        setSelectedCategory,
        searchQuery,
        setSearchQuery,
        selectedProduct,
        openProductDetail,
        selectedWorker,
        openBookWorker,
        cart,
        addToCart,
        updateCartQty,
        removeFromCart,
        clearCart,
        wishlist,
        toggleWishlist,
        placeOrder,
        bookWorker,
        notifications,
        unreadCount,
        markNotificationRead,
        markAllNotificationsRead,
        addInAppNotification,
        inAppBanner,
        dismissBanner: () => setInAppBanner(null),
        expoPushToken,
        sendTestPushNotification,
      }}
    >
      {children}
    </MobileAppContext.Provider>
  );
};

export const useMobileApp = () => {
  const ctx = useContext(MobileAppContext);
  if (!ctx) throw new Error('useMobileApp must be used inside MobileAppProvider');
  return ctx;
};
