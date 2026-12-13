import React, { createContext, useContext, useState, useEffect, useCallback, useRef } from 'react';
import { Linking } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as Notifications from 'expo-notifications';
import * as Location from 'expo-location';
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
import { DEFAULT_API_BASE_URL, GOOGLE_WEB_CLIENT_ID } from '../config/api';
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
    id: 'admin-super-1',
    role: 'admin',
    name: 'Super Admin',
    emailOrPhone: 'admin@radheshrudresh.com',
    password: 'admin123',
    status: 'approved',
    createdAt: '2026-01-01T00:00:00.000Z',
  },
];

const DEFAULT_NOTIFICATIONS: AppNotification[] = [
  {
    id: 'notif-default-1',
    title: 'Welcome to Radhesh & Rudresh',
    message: 'Direct quarry Italian Marbles, Granite & Master Artisans ready for your site.',
    type: 'system',
    timestamp: new Date().toISOString(),
    read: false,
  },
  {
    id: 'notif-default-2',
    title: 'Master Artisans Available',
    message: 'Verified tile fitters and marble polishers are available for site visits.',
    type: 'booking',
    timestamp: new Date().toISOString(),
    read: false,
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
  loginWithGoogleNative: () => Promise<AuthActionResult>;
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
    saveToProfile?: boolean;
  }) => Promise<ProductOrder | null>;
  bookWorker: (params: {
    worker: Worker;
    requirementType: 'Per Day' | 'Per Hour' | 'Project Based';
    numberOfWorkers: number;
    date: string;
    timeSlot: string;
    siteAddress: string;
    saveToProfile?: boolean;
  }) => Promise<WorkerBooking | null>;
  refreshCheckoutProfile: () => Promise<AppUser | null>;
  updateUserProfile: (payload: {
    name?: string;
    phone?: string;
    address?: string;
  }) => Promise<boolean>;
  detectedAddress: string;
  detectingLocation: boolean;
  detectCurrentLocation: () => void;
  updateDetectedAddress: (addr: string) => void;
  notifications: AppNotification[];
  unreadCount: number;
  markNotificationRead: (id: string) => void;
  markAllNotificationsRead: () => void;
  clearNotifications: () => void;
  restoreNotifications: () => void;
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
  const [authToken, setAuthToken] = useState<string | null>(null);
  const [detectedAddress, setDetectedAddress] = useState<string>('');
  const [detectingLocation, setDetectingLocation] = useState<boolean>(false);

  const updateDetectedAddress = useCallback((nextAddr: string) => {
    const clean = nextAddr.trim();
    setDetectedAddress(clean);
    if (clean) {
      AsyncStorage.setItem('rr_mobile_detected_address', clean).catch(() => {});
      setCurrentUser((prev) => {
        if (!prev) return prev;
        const updated = { ...prev, address: clean };
        AsyncStorage.setItem('rr_mobile_current_user', JSON.stringify(updated)).catch(() => {});
        return updated;
      });
    }
  }, []);

  const detectCurrentLocation = useCallback(async () => {
    setDetectingLocation(true);

    const ipFallback = async () => {
      const providers: Array<() => Promise<string>> = [
        async () => {
          const res = await fetch('https://ipwho.is/');
          const data = await res.json();
          if (data?.success === false) return '';
          return [data?.city, data?.region, data?.postal, data?.country].filter(Boolean).join(', ');
        },
        async () => {
          const res = await fetch('https://ipapi.co/json/');
          const data = await res.json();
          return [data?.city, data?.region, data?.postal, data?.country_name].filter(Boolean).join(', ');
        },
        async () => {
          const res = await fetch('https://freeipapi.com/api/json');
          const data = await res.json();
          return [data?.cityName, data?.regionName, data?.zipCode, data?.countryName].filter(Boolean).join(', ');
        },
      ];

      for (const getAddr of providers) {
        try {
          const addr = await getAddr();
          if (addr && addr.trim()) {
            updateDetectedAddress(addr);
            return true;
          }
        } catch {
          // try next provider
        }
      }
      return false;
    };

    try {
      const { status } = await Location.requestForegroundPermissionsAsync();
      if (status === 'granted') {
        const pos = await Location.getCurrentPositionAsync({
          accuracy: Location.Accuracy.Balanced,
        });
        const { latitude, longitude } = pos.coords;

        // 1. Native Android/iOS reverse geocoding
        try {
          const places = await Location.reverseGeocodeAsync({ latitude, longitude });
          if (places && places.length > 0) {
            const p = places[0];
            const parts = [
              p.name,
              p.street,
              p.district || p.subregion,
              p.city,
              p.region,
              p.postalCode,
            ].filter(Boolean);
            const uniqueParts = Array.from(new Set(parts));
            if (uniqueParts.length > 0) {
              updateDetectedAddress(uniqueParts.join(', '));
              setDetectingLocation(false);
              return;
            }
          }
        } catch {
          // fallback to Nominatim below
        }

        // 2. OpenStreetMap Nominatim reverse geocoding fallback
        try {
          const res = await fetch(
            `https://nominatim.openstreetmap.org/reverse?format=json&lat=${latitude}&lon=${longitude}`,
            { headers: { 'User-Agent': 'RadheshRudreshApp/1.0' } }
          );
          const data = await res.json();
          if (data?.display_name) {
            updateDetectedAddress(data.display_name);
            setDetectingLocation(false);
            return;
          }
        } catch {
          // fallback to IP providers below
        }
      }

      await ipFallback();
    } catch {
      await ipFallback();
    } finally {
      setDetectingLocation(false);
    }
  }, [updateDetectedAddress]);

  useEffect(() => {
    AsyncStorage.getItem('rr_mobile_auth_token')
      .then((t) => {
        if (t) setAuthToken(t);
      })
      .catch(() => {});
    AsyncStorage.getItem('rr_mobile_detected_address')
      .then((saved) => {
        if (saved) setDetectedAddress(saved);
        else detectCurrentLocation();
      })
      .catch(() => detectCurrentLocation());
  }, [detectCurrentLocation]);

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
    const token = authToken || (await AsyncStorage.getItem('rr_mobile_auth_token').catch(() => null));
    const authHeaders: Record<string, string> = token ? { Authorization: `Bearer ${token}` } : {};
    try {
      const [prodRes, workRes, ordRes, notifRes, vendRes, partRes] = await Promise.all([
        fetch(`${base}/api/cms/products?storefront=true`, { cache: 'no-store' }).catch(() => null),
        fetch(`${base}/api/cms/workers`, { cache: 'no-store' }).catch(() => null),
        currentUser ? fetch(`${base}/api/cms/orders`, { headers: authHeaders, cache: 'no-store' }).catch(() => null) : Promise.resolve(null),
        currentUser ? fetch(`${base}/api/notifications/push`, { headers: authHeaders, cache: 'no-store' }).catch(() => null) : Promise.resolve(null),
        currentUser?.role === 'admin' ? fetch(`${base}/api/cms/vendors`, { headers: authHeaders, cache: 'no-store' }).catch(() => null) : Promise.resolve(null),
        currentUser?.role === 'admin' ? fetch(`${base}/api/cms/partners`, { headers: authHeaders, cache: 'no-store' }).catch(() => null) : Promise.resolve(null),
      ]);

      if (vendRes && vendRes.ok && partRes && partRes.ok) {
        const [vJson, pJson] = await Promise.all([vendRes.json(), partRes.json()]);
        const backendVendors: AppUser[] = Array.isArray(vJson?.vendors)
          ? vJson.vendors.map((v: any) => ({
              id: v.id,
              role: 'vendor' as const,
              name: v.name || v.businessName,
              shopName: v.businessName,
              gstNumber: v.gstNumber,
              emailOrPhone: v.phone || v.email || '',
              password: '',
              status:
                v.status === 'Active' || v.kycStatus === 'Approved' || v.kycStatus === 'Verified'
                  ? ('approved' as const)
                  : v.status === 'Rejected' || v.kycStatus === 'Rejected'
                  ? ('rejected' as const)
                  : ('pending' as const),
              createdAt: v.joinedDate || new Date().toISOString(),
            }))
          : [];
        const backendPartners: AppUser[] = Array.isArray(pJson?.partners)
          ? pJson.partners.map((p: any) => ({
              id: p.id,
              role: 'worker' as const,
              name: p.name,
              emailOrPhone: p.phone || p.email || '',
              password: '',
              specialty: p.skill || p.serviceCategory || p.category,
              experienceYears: p.experienceYears,
              ratePerSqFt: Math.round((p.ratePerDay || 800) / 20),
              status:
                p.status === 'Approved' || p.verified
                  ? ('approved' as const)
                  : p.status === 'Suspended' || p.status === 'Rejected'
                  ? ('rejected' as const)
                  : ('pending' as const),
              createdAt: p.createdAt || new Date().toISOString(),
            }))
          : [];

        if (backendVendors.length > 0 || backendPartners.length > 0) {
          setUsers((prev) => {
            const backendMap = new Map([...backendVendors, ...backendPartners].map((u) => [u.id, u]));
            const prevById = new Map(prev.map((u) => [u.id, u]));
            const mergedBackend = [...backendVendors, ...backendPartners].map((bu) => {
              const local = prevById.get(bu.id);
              if (!local) return bu;
              return {
                ...bu,
                password: local.password || bu.password,
                status: local.status === 'approved' ? ('approved' as const) : bu.status,
              };
            });
            const localOnly = prev.filter((u) => !backendMap.has(u.id));
            const merged = [...mergedBackend, ...localOnly];
            AsyncStorage.setItem('rr_mobile_users', JSON.stringify(merged)).catch(() => {});
            return merged;
          });
        }
      }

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
  }, [apiBaseUrl, currentUser]);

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
        if (savedUrl && !savedUrl.includes('vercel.app')) {
          setApiBaseUrlState(savedUrl);
        } else if (savedUrl && savedUrl.includes('vercel.app')) {
          setApiBaseUrlState(DEFAULT_API_BASE_URL);
          AsyncStorage.setItem('rr_mobile_api_url', DEFAULT_API_BASE_URL).catch(() => {});
        }
        if (savedCart) setCart(JSON.parse(savedCart));
        if (savedWish) setWishlist(JSON.parse(savedWish));
        if (savedUsers) {
          const parsed: AppUser[] = JSON.parse(savedUsers);
          if (Array.isArray(parsed) && parsed.length > 0) {
            const hasAdmin = parsed.some((u) => u.role === 'admin');
            setUsers(hasAdmin ? parsed : [...parsed, ...DEFAULT_USERS]);
          }
        }
        if (savedSession) {
          const u: AppUser = JSON.parse(savedSession);
          if (u && u.status === 'approved') {
            setCurrentUser(u);
            if (u.role === 'vendor') setActivePanel('vendor');
            else if (u.role === 'worker') setActivePanel('worker');
            else if (u.role === 'admin') setActivePanel('admin');
            if (savedNotifs !== null) {
              const parsedNotifs = JSON.parse(savedNotifs);
              if (Array.isArray(parsedNotifs)) setNotifications(parsedNotifs);
            }
          }
        }
      } catch {}
    })();
  }, []);

  useEffect(() => {
    const handleDeepLinkUrl = async (url: string | null) => {
      if (!url || !url.includes('token=')) return;
      try {
        const match = url.match(/[?&]token=([^&#]+)/);
        const token = match ? decodeURIComponent(match[1]) : '';
        if (!token) return;

        setAuthToken(token);
        await AsyncStorage.setItem('rr_mobile_auth_token', token);
        const base = apiBaseUrl.replace(/\/+$/, '');
        const res = await fetch(`${base}/api/auth/me`, {
          headers: { Authorization: `Bearer ${token}` },
          cache: 'no-store',
        });
        if (!res.ok) return;
        const data = await res.json();
        if (data?.authenticated && data?.user) {
          const loggedUser: AppUser = {
            id: data.user.id,
            role: data.user.role || 'customer',
            name: data.user.name || 'Google User',
            emailOrPhone: data.user.phone || data.user.email || '',
            password: '',
            status: 'approved',
            createdAt: new Date().toISOString(),
            address: data.user.address || detectedAddress || '',
          };
          setCurrentUser(loggedUser);
          AsyncStorage.setItem('rr_mobile_current_user', JSON.stringify(loggedUser)).catch(() => {});
          if (loggedUser.address) updateDetectedAddress(loggedUser.address);
          setAuthModalOpen(false);
          setActivePanel(
            loggedUser.role === 'vendor'
              ? 'vendor'
              : loggedUser.role === 'worker'
              ? 'worker'
              : loggedUser.role === 'admin'
              ? 'admin'
              : 'storefront'
          );
          addInAppNotification({
            title: 'Signed in with Google',
            message: `Welcome, ${loggedUser.name}!`,
            type: 'system',
          });
          refreshAll();
        }
      } catch {
        // ignore invalid deep-link URL
      }
    };

    Linking.getInitialURL().then(handleDeepLinkUrl).catch(() => {});
    const sub = Linking.addEventListener('url', (event) => {
      handleDeepLinkUrl(event.url);
    });
    return () => {
      sub.remove();
    };
  }, [apiBaseUrl, detectedAddress, updateDetectedAddress, addInAppNotification, refreshAll]);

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

  const refreshCheckoutProfile = useCallback(async (): Promise<AppUser | null> => {
    const base = apiBaseUrl.replace(/\/+$/, '');
    const token = authToken || (await AsyncStorage.getItem('rr_mobile_auth_token').catch(() => null));
    if (!token) return currentUser;
    try {
      const res = await fetch(`${base}/api/auth/me`, {
        headers: { Authorization: `Bearer ${token}` },
        cache: 'no-store',
      });
      if (!res.ok) return currentUser;
      const data = await res.json();
      if (data?.authenticated && data?.user) {
        const synced: AppUser = {
          ...(currentUser || {
            id: data.user.id,
            role: data.user.role,
            name: data.user.name,
            emailOrPhone: data.user.phone || data.user.email || '',
            password: '',
            status: 'approved',
            createdAt: new Date().toISOString(),
          }),
          name: data.user.name || currentUser?.name || 'User',
          emailOrPhone: data.user.phone || data.user.email || currentUser?.emailOrPhone || '',
          address: data.user.address || data.user.location || currentUser?.address || '',
        };
        setCurrentUser(synced);
        AsyncStorage.setItem('rr_mobile_current_user', JSON.stringify(synced)).catch(() => {});
        if (synced.address) updateDetectedAddress(synced.address);
        return synced;
      }
    } catch {}
    return currentUser;
  }, [apiBaseUrl, authToken, currentUser]);

  const updateUserProfile = useCallback(
    async (payload: { name?: string; phone?: string; address?: string }): Promise<boolean> => {
      const base = apiBaseUrl.replace(/\/+$/, '');
      const token = authToken || (await AsyncStorage.getItem('rr_mobile_auth_token').catch(() => null));
      if (!token) return false;
      try {
        const res = await fetch(`${base}/api/user/profile`, {
          method: 'PUT',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify(payload),
        });
        if (!res.ok) return false;
        const data = await res.json();
        if (data?.success && data?.profile && currentUser) {
          const synced: AppUser = {
            ...currentUser,
            name: data.profile.name || currentUser.name,
            emailOrPhone: data.profile.phone || currentUser.emailOrPhone,
            address: data.profile.address || currentUser.address,
          };
          setCurrentUser(synced);
          AsyncStorage.setItem('rr_mobile_current_user', JSON.stringify(synced)).catch(() => {});
          return true;
        }
      } catch {}
      return false;
    },
    [apiBaseUrl, authToken, currentUser]
  );

  const placeOrder: MobileAppContextType['placeOrder'] = async ({
    siteAddress,
    contactName,
    contactPhone,
    paymentMethod,
    saveToProfile = true,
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
      const token = authToken || (await AsyncStorage.getItem('rr_mobile_auth_token').catch(() => null));
      const res = await fetch(`${apiBaseUrl.replace(/\/+$/, '')}/api/cms/orders`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        body: JSON.stringify({ order: newOrder, saveToProfile }),
      });
      if (res.status === 401) {
        setAuthModalOpen(true);
        return null;
      }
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
    saveToProfile = true,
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
      const token = authToken || (await AsyncStorage.getItem('rr_mobile_auth_token').catch(() => null));
      const res = await fetch(`${apiBaseUrl.replace(/\/+$/, '')}/api/cms/orders`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        body: JSON.stringify({ type: 'booking', booking: newBooking, saveToProfile }),
      });
      if (res.status === 401) {
        setAuthModalOpen(true);
        return null;
      }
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

  const clearNotifications = () => {
    setNotifications((prev) => {
      if (prev.length > 0) {
        AsyncStorage.setItem('rr_mobile_notifications_backup', JSON.stringify(prev)).catch(() => {});
      }
      AsyncStorage.setItem('rr_mobile_notifications', JSON.stringify([])).catch(() => {});
      return [];
    });
  };

  const restoreNotifications = () => {
    AsyncStorage.getItem('rr_mobile_notifications_backup')
      .then((raw) => {
        const parsed: AppNotification[] = raw ? JSON.parse(raw) : [];
        const restored = Array.isArray(parsed) && parsed.length > 0 ? parsed : DEFAULT_NOTIFICATIONS;
        setNotifications(restored);
        AsyncStorage.setItem('rr_mobile_notifications', JSON.stringify(restored)).catch(() => {});
      })
      .catch(() => {
        setNotifications(DEFAULT_NOTIFICATIONS);
        AsyncStorage.setItem('rr_mobile_notifications', JSON.stringify(DEFAULT_NOTIFICATIONS)).catch(() => {});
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
    const cleanName = input.name.trim();
    const cleanIdentifier = input.emailOrPhone.trim();
    const normalizedId = cleanIdentifier.toLowerCase();
    const cleanPassword = input.password.trim();

    if (!cleanName || !cleanIdentifier || !cleanPassword) {
      return { success: false, message: 'Please fill all required fields.' };
    }
    if (input.role === 'vendor' && !input.shopName?.trim()) {
      return { success: false, message: 'Business / Shop Name is required for Vendor registration.' };
    }

    let latestUsers = users;
    try {
      const raw = await AsyncStorage.getItem('rr_mobile_users');
      if (raw) {
        const parsed: AppUser[] = JSON.parse(raw);
        if (Array.isArray(parsed) && parsed.length > 0) latestUsers = parsed;
      }
    } catch {}

    const duplicate = latestUsers.find(
      (u) => u.role === input.role && u.emailOrPhone.trim().toLowerCase() === normalizedId
    );
    if (duplicate) {
      return {
        success: false,
        message: `An account with this mobile/email already exists for ${input.role}. Please login instead.`,
      };
    }

    const pendingApproval = input.role === 'vendor' || input.role === 'worker';
      const effectiveAddress = input.address?.trim() || detectedAddress;
      let savedUser: AppUser = {
      ...input,
      name: cleanName,
      emailOrPhone: cleanIdentifier,
      password: cleanPassword,
      address: effectiveAddress || undefined,
      id: `${input.role}-${Date.now()}`,
      status: pendingApproval ? 'pending' : 'approved',
      createdAt: new Date().toISOString(),
    };

    // Persist locally first so registration NEVER fails due to offline/backend issues
    const initialNextUsers = [savedUser, ...latestUsers];
    persistUsers(initialNextUsers);

    // Best-effort optional backend sync (never blocks or throws Network Error)
    const base = apiBaseUrl.replace(/\/+$/, '');
    try {
      if (input.role === 'vendor' || input.role === 'worker') {
        const isEmail = cleanIdentifier.includes('@');
        const res = await fetch(`${base}/api/applications/register`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' },
          body: JSON.stringify({
            applicantType: input.role,
            fullName: cleanName,
            email: isEmail ? cleanIdentifier : '',
            phone: isEmail ? '' : cleanIdentifier,
            password: cleanPassword,
            applicationData: {
              businessName: input.shopName,
              shopName: input.shopName,
              gstNumber: input.gstNumber,
              city: input.address || 'Hyderabad',
              category: input.specialty || 'Marble Fitter',
              skill: input.specialty || 'Marble & Tile Artisan',
              experienceYears: input.experienceYears || 5,
              ratePerDay: (input.ratePerSqFt || 45) * 20,
            },
          }),
        });
        if (res.ok) {
          const data = await res.json().catch(() => null);
          if (data?.applicationId) {
            savedUser = { ...savedUser, id: data.applicationId };
            persistUsers([savedUser, ...latestUsers]);
          }
        }
      } else {
        const res = await fetch(`${base}/api/auth/signup`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' },
          body: JSON.stringify({
            role: input.role,
            name: cleanName,
            mobile: cleanIdentifier,
            email: cleanIdentifier,
            emailOrPhone: cleanIdentifier,
            password: cleanPassword,
            address: effectiveAddress,
          }),
        });
        if (res.ok) {
          const data = await res.json().catch(() => null);
          if (data?.ok && data?.user?.id) {
            savedUser = {
              ...savedUser,
              id: data.user.id,
              createdAt: data.user.createdAt || savedUser.createdAt,
            };
            persistUsers([savedUser, ...latestUsers]);
          }
        }
      }
    } catch {
      // Optional backend sync failed silently; local registration remains persisted
    }

    if (!pendingApproval) {
      setCurrentUser(savedUser);
      setActivePanel('storefront');
      AsyncStorage.setItem('rr_mobile_current_user', JSON.stringify(savedUser)).catch(() => {});
      addInAppNotification({
        title: 'Welcome to Radhesh & Rudresh!',
        message: `Signed in as ${savedUser.name}.`,
        type: 'system',
      });
      return { success: true, user: savedUser };
    }

    addInAppNotification({
      title: 'Registration Submitted',
      message: `${input.role === 'vendor' ? 'Vendor' : 'Worker'} application for ${savedUser.name} sent to Admin for verification.`,
      type: 'system',
    });
    return {
      success: true,
      pendingApproval: true,
      user: savedUser,
      message: 'Application submitted! Admin will review and approve your account shortly.',
    };
  };

  const loginUser: MobileAppContextType['loginUser'] = async (emailOrPhone, password, role) => {
    const cleanIdentifier = emailOrPhone.trim();
    const normalizedId = cleanIdentifier.toLowerCase();
    const cleanPassword = password.trim();
    const targetRole: UserRole = role || 'customer';

    if (!cleanIdentifier || !cleanPassword) {
      return { success: false, message: 'Please enter both mobile/email and password.' };
    }

    // Always read freshest persisted users from AsyncStorage
    let latestUsers = users;
    try {
      const raw = await AsyncStorage.getItem('rr_mobile_users');
      if (raw) {
        const parsed: AppUser[] = JSON.parse(raw);
        if (Array.isArray(parsed) && parsed.length > 0) {
          latestUsers = parsed;
        }
      }
    } catch {}

    // Ensure Super Admin exists
    if (!latestUsers.some((u) => u.role === 'admin')) {
      latestUsers = [...latestUsers, ...DEFAULT_USERS];
    }

    const localMatch = latestUsers.find(
      (u) =>
        u.role === targetRole &&
        u.emailOrPhone.trim().toLowerCase() === normalizedId &&
        u.password.trim() === cleanPassword
    );

    // Best-effort optional backend login check
    const base = apiBaseUrl.replace(/\/+$/, '');
    try {
      const res = await fetch(`${base}/api/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' },
        body: JSON.stringify({
          identifier: cleanIdentifier,
          password: cleanPassword,
          role: targetRole,
          fallbackAddress: detectedAddress,
        }),
      });
      const data = await res.json().catch(() => null);

      if (res.ok && data?.ok && data?.user) {
        const loggedUser: AppUser = {
          id: data.user.id,
          role: data.user.role,
          name: data.user.name || localMatch?.name || 'User',
          emailOrPhone: data.user.mobile || data.user.email || cleanIdentifier,
          password: cleanPassword,
          status: 'approved',
          createdAt: data.user.createdAt || new Date().toISOString(),
          shopName: data.user.shopName || localMatch?.shopName,
          gstNumber: data.user.gstNumber || localMatch?.gstNumber,
          specialty: data.user.specialty || localMatch?.specialty,
          experienceYears: data.user.experienceYears || localMatch?.experienceYears,
          ratePerSqFt: data.user.ratePerSqFt || localMatch?.ratePerSqFt,
          address: data.user.address || localMatch?.address,
        };

        if (data.token) {
          setAuthToken(data.token);
          AsyncStorage.setItem('rr_mobile_auth_token', data.token).catch(() => {});
        }
        if (loggedUser.address) {
          updateDetectedAddress(loggedUser.address);
        }
        persistUsers([loggedUser, ...latestUsers.filter((u) => u.id !== loggedUser.id)]);
        setCurrentUser(loggedUser);
        AsyncStorage.setItem('rr_mobile_current_user', JSON.stringify(loggedUser)).catch(() => {});
        if (loggedUser.role === 'vendor') setActivePanel('vendor');
        else if (loggedUser.role === 'worker') setActivePanel('worker');
        else if (loggedUser.role === 'admin') setActivePanel('admin');
        else setActivePanel('storefront');
        return { success: true, user: loggedUser };
      }

      if (res.status === 403 && (data?.code === 'PENDING_APPROVAL' || data?.code === 'REJECTED')) {
        // If local Admin already approved this exact user, honor local approval
        if (localMatch && localMatch.status === 'approved') {
          setCurrentUser(localMatch);
          AsyncStorage.setItem('rr_mobile_current_user', JSON.stringify(localMatch)).catch(() => {});
          if (localMatch.role === 'vendor') setActivePanel('vendor');
          else if (localMatch.role === 'worker') setActivePanel('worker');
          else if (localMatch.role === 'admin') setActivePanel('admin');
          else setActivePanel('storefront');
          return { success: true, user: localMatch };
        }
        return {
          success: false,
          pendingApproval: data.code === 'PENDING_APPROVAL',
          rejected: data.code === 'REJECTED',
          message: data.error || data.message || 'Account pending Admin approval.',
        };
      }
    } catch {
      // Backend unreachable; seamlessly fall back to local AsyncStorage auth
    }

    if (!localMatch) {
      return {
        success: false,
        message: 'Invalid mobile/email or password for the selected role.',
      };
    }

    if (localMatch.status === 'pending' && (localMatch.role === 'vendor' || localMatch.role === 'worker')) {
      return {
        success: false,
        pendingApproval: true,
        message: 'Your account is Pending Admin Approval. Please wait for Super Admin verification.',
      };
    }

    if (localMatch.status === 'rejected') {
      return {
        success: false,
        rejected: true,
        message: localMatch.rejectionReason || 'Your registration was rejected by Admin.',
      };
    }

    setCurrentUser(localMatch);
    AsyncStorage.setItem('rr_mobile_current_user', JSON.stringify(localMatch)).catch(() => {});
    if (localMatch.role === 'vendor') setActivePanel('vendor');
    else if (localMatch.role === 'worker') setActivePanel('worker');
    else if (localMatch.role === 'admin') setActivePanel('admin');
    else setActivePanel('storefront');

    return { success: true, user: localMatch };
  };

  const loginWithGoogleNative = async (): Promise<AuthActionResult> => {
    try {
      let GoogleSigninModule: any = null;
      try {
        GoogleSigninModule = require('@react-native-google-signin/google-signin')?.GoogleSignin;
      } catch {
        GoogleSigninModule = null;
      }

      if (!GoogleSigninModule) {
        return {
          success: false,
          message: 'Native Google Sign-In requires the updated Android app build (not Expo Go).',
        };
      }

      GoogleSigninModule.configure({
        webClientId: GOOGLE_WEB_CLIENT_ID,
        offlineAccess: false,
      });

      await GoogleSigninModule.hasPlayServices({ showPlayServicesUpdateDialog: true });
      const signInResult = await GoogleSigninModule.signIn();
      const idToken =
        signInResult?.data?.idToken ||
        signInResult?.idToken ||
        '';

      if (!idToken) {
        return {
          success: false,
          message: 'Google Sign-In cancelled or no ID token returned.',
        };
      }

      const base = apiBaseUrl.replace(/\/+$/, '');
      const res = await fetch(`${base}/api/auth/google/mobile`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' },
        body: JSON.stringify({
          idToken,
          fallbackAddress: detectedAddress,
        }),
      });
      const data = await res.json().catch(() => null);
      if (!res.ok || !data?.ok || !data?.user) {
        return {
          success: false,
          message: data?.message || 'Google authentication failed on server.',
        };
      }

      const loggedUser: AppUser = {
        id: data.user.id,
        role: data.user.role || 'customer',
        name: data.user.name || 'Google User',
        emailOrPhone: data.user.phone || data.user.email || '',
        password: '',
        status: 'approved',
        createdAt: new Date().toISOString(),
        address: data.user.address || detectedAddress || '',
      };

      if (data.token) {
        setAuthToken(data.token);
        AsyncStorage.setItem('rr_mobile_auth_token', data.token).catch(() => {});
      }
      if (loggedUser.address) {
        updateDetectedAddress(loggedUser.address);
      }
      setCurrentUser(loggedUser);
      AsyncStorage.setItem('rr_mobile_current_user', JSON.stringify(loggedUser)).catch(() => {});
      setAuthModalOpen(false);
      setActivePanel('storefront');
      addInAppNotification({
        title: 'Signed in with Google',
        message: `Welcome, ${loggedUser.name}!`,
        type: 'system',
      });
      refreshAll();
      return { success: true, user: loggedUser };
    } catch (err: any) {
      const msg = String(err?.message || '');
      if (msg.toLowerCase().includes('cancel')) {
        return { success: false, message: 'Google Sign-In cancelled.' };
      }
      return {
        success: false,
        message: msg || 'Unable to complete native Google Sign-In. Ensure SHA-1 is added in Google Cloud Console.',
      };
    }
  };

  const logoutUser = () => {
    const base = apiBaseUrl.replace(/\/+$/, '');
    fetch(`${base}/api/auth/logout`, { method: 'POST' }).catch(() => {});
    setCurrentUser(null);
    setAuthToken(null);
    setActivePanel('storefront');
    setAccountMenuOpen(false);
    setOrders([]);
    setBookings([]);
    setNotifications([]);
    AsyncStorage.removeItem('rr_mobile_current_user').catch(() => {});
    AsyncStorage.removeItem('rr_mobile_auth_token').catch(() => {});
    AsyncStorage.removeItem('rr_mobile_notifications').catch(() => {});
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
        loginWithGoogleNative,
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
        refreshCheckoutProfile,
        updateUserProfile,
        detectedAddress,
        detectingLocation,
        detectCurrentLocation,
        updateDetectedAddress,
        notifications,
        unreadCount,
        markNotificationRead,
        markAllNotificationsRead,
        clearNotifications,
        restoreNotifications,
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
