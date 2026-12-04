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
  AppUser,
  UserRole,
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

export type ActivePanel = 'storefront' | 'vendor' | 'worker' | 'admin';

export interface AuthActionResult {
  success: boolean;
  message?: string;
  pendingApproval?: boolean;
  rejected?: boolean;
  user?: AppUser;
}

const DEFAULT_USERS: AppUser[] = [
  {
    id: 'admin-1',
    role: 'admin',
    name: 'Super Admin',
    emailOrPhone: 'admin@radheshrudresh.com',
    password: 'admin123',
    status: 'approved',
    createdAt: '2026-01-01T00:00:00.000Z',
  },
  {
    id: 'vend-1',
    role: 'vendor',
    name: 'Rudresh Stores',
    shopName: 'Rudresh Stores',
    emailOrPhone: 'vendor@radheshrudresh.com',
    password: 'vendor123',
    gstNumber: '36AAACR1234F1Z8',
    status: 'approved',
    createdAt: '2026-01-01T00:00:00.000Z',
  },
  {
    id: 'worker-1',
    role: 'worker',
    name: 'Ramesh Vishwakarma',
    emailOrPhone: 'worker@radheshrudresh.com',
    password: 'worker123',
    specialty: 'Italian Marble Laying',
    experienceYears: 12,
    ratePerSqFt: 45,
    available: true,
    status: 'approved',
    createdAt: '2026-01-01T00:00:00.000Z',
  },
];

interface MobileAppContextType {
  apiBaseUrl: string;
  setApiBaseUrl: (url: string) => Promise<void>;
  activeTab: ActiveTab;
  setActiveTab: (tab: ActiveTab) => void;
  activePanel: ActivePanel;
  setActivePanel: (panel: ActivePanel) => void;
  currentUser: AppUser | null;
  users: AppUser[];
  authModalOpen: boolean;
  setAuthModalOpen: (open: boolean) => void;
  accountMenuOpen: boolean;
  setAccountMenuOpen: (open: boolean) => void;
  loginUser: (emailOrPhone: string, password: string, role?: UserRole) => Promise<AuthActionResult>;
  registerUser: (input: Omit<AppUser, 'id' | 'status' | 'createdAt'>) => Promise<AuthActionResult>;
  logoutUser: () => void;
  approveUser: (userId: string) => Promise<void>;
  rejectUser: (userId: string, reason?: string) => Promise<void>;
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
  const [activePanel, setActivePanel] = useState<ActivePanel>('storefront');
  const [currentUser, setCurrentUser] = useState<AppUser | null>(null);
  const [users, setUsers] = useState<AppUser[]>(DEFAULT_USERS);
  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [accountMenuOpen, setAccountMenuOpen] = useState(false);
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
          const approvedLocalWorkers: Worker[] = users
            .filter((u) => u.role === 'worker' && u.status === 'approved' && !u.id.startsWith('worker-1'))
            .map((u) => ({
              id: u.id,
              name: u.name,
              skill: u.specialty || 'Tile & Marble Fitter',
              category: 'Tile Fitter',
              ratePerDay: (u.ratePerSqFt || 45) * 20,
              ratePerHour: 150,
              rating: 4.9,
              reviewCount: 1,
              experienceYears: u.experienceYears || 5,
              completedJobs: 0,
              distanceKm: 2.0,
              isOnline: u.available !== false,
              isAvailableNow: u.available !== false,
              photo: '/assets/artisan_1.png',
              serviceArea: 'Hyderabad',
              verified: true,
              phone: u.emailOrPhone,
              about: `Verified ${u.specialty || 'Artisan'} with ${u.experienceYears || 5} years experience.`,
            }));
          const backendIds = new Set(wJson.workers.map((w: Worker) => w.id));
          setWorkers([...approvedLocalWorkers.filter((w) => !backendIds.has(w.id)), ...wJson.workers]);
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
        const [savedUrl, savedCart, savedWish, savedNotifs, savedUsers, savedSession] = await Promise.all([
          AsyncStorage.getItem('rr_mobile_api_url'),
          AsyncStorage.getItem('rr_mobile_cart'),
          AsyncStorage.getItem('rr_mobile_wishlist'),
          AsyncStorage.getItem('rr_mobile_notifications'),
          AsyncStorage.getItem('rr_mobile_users'),
          AsyncStorage.getItem('rr_mobile_current_user'),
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
        if (savedUsers) {
          const parsed: AppUser[] = JSON.parse(savedUsers);
          if (Array.isArray(parsed) && parsed.length > 0) setUsers(parsed);
        }
        if (savedSession) {
          const u: AppUser = JSON.parse(savedSession);
          if (u && u.status === 'approved') {
            setCurrentUser(u);
            if (u.role === 'vendor') setActivePanel('vendor');
            else if (u.role === 'worker') setActivePanel('worker');
            else if (u.role === 'admin') setActivePanel('admin');
          }
        }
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

  const persistUsers = (nextUsers: AppUser[]) => {
    setUsers(nextUsers);
    AsyncStorage.setItem('rr_mobile_users', JSON.stringify(nextUsers)).catch(() => {});
  };

  const registerUser: MobileAppContextType['registerUser'] = async (input) => {
    const identifier = input.emailOrPhone.trim().toLowerCase();
    const exists = users.find((u) => u.emailOrPhone.trim().toLowerCase() === identifier && u.role === input.role);
    if (exists) {
      return { success: false, message: 'An account with this phone/email already exists for this role.' };
    }

    const isInstant = input.role === 'customer';
    const newUser: AppUser = {
      ...input,
      id: `${input.role}-${Date.now()}`,
      status: isInstant ? 'approved' : 'pending',
      createdAt: new Date().toISOString(),
    };

    const nextUsers = [newUser, ...users];
    persistUsers(nextUsers);

    // Sync Vendor or Worker registration to shared backend
    const base = apiBaseUrl.replace(/\/+$/, '');
    if (input.role === 'vendor') {
      fetch(`${base}/api/vendor/register`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          id: newUser.id,
          name: newUser.name,
          businessName: newUser.shopName || newUser.name,
          phone: newUser.emailOrPhone,
          email: newUser.emailOrPhone.includes('@') ? newUser.emailOrPhone : `${newUser.id}@vendor.local`,
          gstNumber: newUser.gstNumber || 'Pending',
          location: 'Hyderabad',
        }),
      }).catch(() => {});
    } else if (input.role === 'worker') {
      fetch(`${base}/api/partner/register`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          id: newUser.id,
          type: 'Worker',
          name: newUser.name,
          phone: newUser.emailOrPhone,
          email: newUser.emailOrPhone.includes('@') ? newUser.emailOrPhone : `${newUser.id}@worker.local`,
          serviceCategory: newUser.specialty || 'Tile Fitter',
          experienceYears: newUser.experienceYears || 3,
          dailyRate: (newUser.ratePerSqFt || 40) * 20,
          city: 'Hyderabad',
        }),
      }).catch(() => {});
    }

    if (isInstant) {
      setCurrentUser(newUser);
      setActivePanel('storefront');
      AsyncStorage.setItem('rr_mobile_current_user', JSON.stringify(newUser)).catch(() => {});
      addInAppNotification({
        title: 'Welcome to Radhesh & Rudresh!',
        message: `Signed in as ${newUser.name}.`,
        type: 'system',
      });
      return { success: true, user: newUser };
    }

    addInAppNotification({
      title: 'Registration Submitted',
      message: `${input.role === 'vendor' ? 'Vendor' : 'Worker'} application is pending Admin approval.`,
      type: 'system',
    });
    return { success: true, pendingApproval: true, user: newUser };
  };

  const loginUser: MobileAppContextType['loginUser'] = async (emailOrPhone, password, role) => {
    const idClean = emailOrPhone.trim().toLowerCase();
    const matched = users.find(
      (u) =>
        u.emailOrPhone.trim().toLowerCase() === idClean &&
        u.password === password &&
        (!role || u.role === role)
    );

    if (!matched) {
      return { success: false, message: 'Invalid credentials or role selected.' };
    }
    if (matched.status === 'pending') {
      return {
        success: false,
        pendingApproval: true,
        message: 'Your account is Pending Admin Approval. Please wait for Super Admin verification.',
      };
    }
    if (matched.status === 'rejected') {
      return {
        success: false,
        rejected: true,
        message: matched.rejectionReason || 'Your registration was declined by Admin.',
      };
    }

    setCurrentUser(matched);
    AsyncStorage.setItem('rr_mobile_current_user', JSON.stringify(matched)).catch(() => {});
    if (matched.role === 'vendor') setActivePanel('vendor');
    else if (matched.role === 'worker') setActivePanel('worker');
    else if (matched.role === 'admin') setActivePanel('admin');
    else setActivePanel('storefront');

    return { success: true, user: matched };
  };

  const logoutUser = () => {
    setCurrentUser(null);
    setActivePanel('storefront');
    setAccountMenuOpen(false);
    AsyncStorage.removeItem('rr_mobile_current_user').catch(() => {});
  };

  const approveUser = async (userId: string) => {
    const target = users.find((u) => u.id === userId);
    const nextUsers = users.map((u) => (u.id === userId ? { ...u, status: 'approved' as const } : u));
    persistUsers(nextUsers);

    const base = apiBaseUrl.replace(/\/+$/, '');
    if (target?.role === 'vendor') {
      fetch(`${base}/api/cms/vendors`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id: userId, status: 'Active', kycStatus: 'Approved' }),
      }).catch(() => {});
    } else if (target?.role === 'worker') {
      fetch(`${base}/api/cms/partners`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id: userId, status: 'Approved' }),
      }).catch(() => {});

      const newWorker: Worker = {
        id: target.id,
        name: target.name,
        skill: target.specialty || 'Tile & Marble Fitter',
        category: 'Tile Fitter',
        ratePerDay: (target.ratePerSqFt || 45) * 20,
        ratePerHour: 150,
        rating: 4.9,
        reviewCount: 1,
        experienceYears: target.experienceYears || 5,
        completedJobs: 0,
        distanceKm: 2.0,
        isOnline: true,
        isAvailableNow: true,
        photo: '/assets/artisan_1.png',
        serviceArea: 'Hyderabad',
        verified: true,
        phone: target.emailOrPhone,
        about: `Verified ${target.specialty || 'Artisan'} with ${target.experienceYears || 5} years experience.`,
      };
      setWorkers((prev) => [newWorker, ...prev.filter((w) => w.id !== target.id)]);
    }

    addInAppNotification({
      title: 'Account Approved',
      message: `${target?.name || 'User'} (${target?.role}) has been approved.`,
      type: 'system',
    });
  };

  const rejectUser = async (userId: string, reason = 'Did not meet verification guidelines.') => {
    const target = users.find((u) => u.id === userId);
    const nextUsers = users.map((u) =>
      u.id === userId ? { ...u, status: 'rejected' as const, rejectionReason: reason } : u
    );
    persistUsers(nextUsers);

    const base = apiBaseUrl.replace(/\/+$/, '');
    if (target?.role === 'vendor') {
      fetch(`${base}/api/cms/vendors`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id: userId, status: 'Rejected', kycStatus: 'Rejected' }),
      }).catch(() => {});
    } else if (target?.role === 'worker') {
      fetch(`${base}/api/cms/partners`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id: userId, status: 'Rejected' }),
      }).catch(() => {});
    }

    addInAppNotification({
      title: 'Account Rejected',
      message: `${target?.name || 'User'} registration was rejected.`,
      type: 'system',
    });
  };

  return (
    <MobileAppContext.Provider
      value={{
        apiBaseUrl,
        setApiBaseUrl,
        activeTab,
        setActiveTab,
        activePanel,
        setActivePanel,
        currentUser,
        users,
        authModalOpen,
        setAuthModalOpen,
        accountMenuOpen,
        setAccountMenuOpen,
        loginUser,
        registerUser,
        logoutUser,
        approveUser,
        rejectUser,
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
