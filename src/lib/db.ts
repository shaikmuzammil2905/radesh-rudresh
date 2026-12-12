import fs from 'fs';
import path from 'path';
import {
  Product,
  Worker,
  HeroSlide,
  HomeCategoryCard,
  CustomerReview,
  Project,
  GalleryItem,
  Enquiry,
  PaymentRecord,
  SiteSettings,
  AuditLog,
  ProductOrder,
  WorkerBooking,
  Partner,
  Vendor,
  Customer,
  CouponOffer,
  SupportTicket,
  WithdrawalRequest,
  OrderStatus,
  PickupLocationInfo,
  DriverLiveLocation,
  ProductPriceHistory,
} from '@/types';
import {
  INITIAL_PRODUCTS,
  INITIAL_WORKERS,
  HERO_SLIDES,
  HOME_CATEGORIES,
  CUSTOMER_REVIEWS,
  INITIAL_ORDERS,
  INITIAL_BOOKINGS,
} from '@/data/mockData';
import { query, isDatabaseTemporarilyUnavailable } from '@/lib/postgres';
import { getJsonFromS3, putJsonToS3, isS3Configured } from '@/lib/s3';
import { DEFAULT_PRODUCT_SPEC_CONFIG, calculateTileTotalSqFt } from '@/lib/productSpecs';

export interface PlatformApplication {
  id: string;
  applicantType: 'vendor' | 'worker';
  fullName: string;
  email: string;
  phone: string;
  applicationData: Record<string, any>;
  documentUrls: string[];
  status: 'pending' | 'approved' | 'rejected' | 'suspended' | 'changes_requested';
  userId?: string;
  rejectionReason?: string;
  requestedChanges?: string;
  approvedBy?: string;
  approvedAt?: string;
  createdAt: string;
  updatedAt: string;
}

export interface ApprovalHistoryRecord {
  id: string;
  applicationId: string;
  entityType: 'vendor' | 'worker' | 'product';
  adminId: string;
  adminName: string;
  action: 'approved' | 'rejected' | 'changes_requested' | 'resubmitted';
  reason?: string;
  createdAt: string;
}

export interface PlatformNotification {
  id: string;
  targetRole: 'admin' | 'vendor' | 'worker' | 'customer';
  targetUserId?: string;
  eventType: string;
  title: string;
  message: string;
  referenceId?: string;
  read: boolean;
  createdAt: string;
}

export interface UserAccountRecord {
  id: string;
  role: 'admin' | 'vendor' | 'worker' | 'customer';
  fullName: string;
  email?: string;
  phone?: string;
  address?: string;
  city?: string;
  pincode?: string;
  location?: string;
  passwordHash: string;
  status: 'pending' | 'approved' | 'rejected' | 'suspended' | 'changes_requested';
  isApproved: boolean;
  approvedBy?: string;
  approvedAt?: string;
  rejectionReason?: string;
  applicationId?: string;
  createdAt: string;
  updatedAt: string;
}

interface CMSDatabase {
  products: Product[];
  workers: Worker[];
  heroSlides: HeroSlide[];
  categories: HomeCategoryCard[];
  projects: Project[];
  gallery: GalleryItem[];
  reviews: CustomerReview[];
  enquiries: Enquiry[];
  orders: ProductOrder[];
  bookings: WorkerBooking[];
  payments: PaymentRecord[];
  partners: Partner[];
  vendors: Vendor[];
  customers: Customer[];
  coupons: CouponOffer[];
  supportTickets: SupportTicket[];
  withdrawals: WithdrawalRequest[];
  settings: SiteSettings;
  auditLogs: AuditLog[];
  applications?: PlatformApplication[];
  approvalHistory?: ApprovalHistoryRecord[];
  notifications?: PlatformNotification[];
  userAccounts?: UserAccountRecord[];
}

// Check if PostgreSQL RDS is actively configured and reachable (guards against placeholder values)
function isPostgresConfigured(): boolean {
  if (isDatabaseTemporarilyUnavailable()) {
    return false;
  }

  const url =
    process.env.DATABASE_URL ||
    process.env.POSTGRES_URL ||
    process.env.RDS_CONNECTION_STRING ||
    '';

  const host = process.env.PGHOST || '';

  // If no URL and no remote host, do not treat as configured
  if (!url && (!host || host === 'localhost' || host === '127.0.0.1')) {
    return false;
  }

  // Check for dummy placeholder strings
  const isPlaceholder = (str: string) =>
    str.includes('your-rds-endpoint') ||
    str.includes('your_db_password') ||
    str.includes('your_password') ||
    str.includes('placeholder') ||
    str.includes('example.com') ||
    str.includes('[REDACTED]');

  if (url && isPlaceholder(url)) {
    return false;
  }

  if (host && isPlaceholder(host)) {
    return false;
  }

  return true;
}

// Fallback JSON persistence for offline/build environments
function getDbFilePath(): string {
  if (process.env.VERCEL || process.env.NODE_ENV === 'production') {
    const tmpPath = path.join('/tmp', 'cms_store.json');
    if (!fs.existsSync(tmpPath)) {
      const srcPath = path.join(process.cwd(), 'src', 'data', 'cms_store.json');
      if (fs.existsSync(srcPath)) {
        try {
          fs.copyFileSync(srcPath, tmpPath);
        } catch { }
      }
    }
    return tmpPath;
  }
  return path.join(process.cwd(), 'src', 'data', 'cms_store.json');
}

const DB_FILE_PATH = getDbFilePath();

const INITIAL_PROJECTS: Project[] = [
  {
    id: 'proj-1',
    title: 'Jubilee Hills Luxury Villa Residence',
    client: 'G.V. Construction & Architects',
    location: 'Jubilee Hills, Road No. 36, Hyderabad',
    category: 'Villa',
    image: '/assets/hero_slide_1.png',
    galleryImages: ['/assets/hero_slide_1.png', '/assets/cat_marbles_grand.png'],
    description: 'Complete Italian Statuario marble bookmatched flooring with custom onyx accent walls and precision waterjet cutting.',
    completionYear: '2025',
    featured: true,
  },
  {
    id: 'proj-2',
    title: 'HITEC City Corporate Headquarters',
    client: 'Infra Horizon Tech Park',
    location: 'Madhapur, HITEC City, Hyderabad',
    category: 'Commercial',
    image: '/assets/hero_slide_2.png',
    galleryImages: ['/assets/hero_slide_2.png', '/assets/prod_black_galaxy_grand.png'],
    description: 'Black Galaxy granite lobby cladding and heavy-traffic vitrified floor tiles engineered for 5,000+ daily footfall.',
    completionYear: '2024',
    featured: true,
  },
  {
    id: 'proj-3',
    title: 'Banjara Hills Royal Penthouse',
    client: 'Dr. K. Srinivas Rao',
    location: 'Banjara Hills, Road No. 12, Hyderabad',
    category: 'Residential',
    image: '/assets/hero_slide_3.png',
    galleryImages: ['/assets/hero_slide_3.png', '/assets/cat_granites_grand.png'],
    description: 'Bespoke marble staircase, outdoor granite pool deck, and fluted marble bathroom vanities.',
    completionYear: '2025',
    featured: false,
  },
];

const INITIAL_GALLERY: GalleryItem[] = [
  {
    id: 'gal-1',
    title: 'Italian Statuario Living Room Flooring',
    category: 'Marble Flooring',
    image: '/assets/cat_marbles_grand.png',
    description: 'Flawless bookmatch pattern laid by verified master fitters at Jubilee Hills residence.',
    tags: ['Marble', 'Flooring', 'Italian Statuario'],
  },
  {
    id: 'gal-2',
    title: 'Polished Black Galaxy Kitchen Countertop',
    category: 'Granite Countertops',
    image: '/assets/prod_black_galaxy_grand.png',
    description: 'Double bevel edged 20mm granite with seamless under-mount sink cutout.',
    tags: ['Granite', 'Kitchen', 'Countertops'],
  },
  {
    id: 'gal-3',
    title: 'Onyx Backlit Accent Feature Wall',
    category: 'Wall Cladding',
    image: '/assets/hero_slide_1.png',
    description: 'Translucent Iranian honey onyx illuminated with warm 3000K LED diffusers.',
    tags: ['Onyx', 'Wall Cladding', 'Backlit'],
  },
  {
    id: 'gal-4',
    title: 'Anti-Skid Vitrified Tile Outdoor Patio',
    category: 'Tile Work',
    image: '/assets/hero_slide_2.png',
    description: 'Heavy duty R11 slip-resistant outdoor porcelain tiles engineered for monsoons.',
    tags: ['Tiles', 'Outdoor', 'Anti-Skid'],
  },
];

const INITIAL_ENQUIRIES: Enquiry[] = [
  {
    id: 'enq-1',
    name: 'Rajesh Varma',
    phone: '+91 98480 99887',
    email: 'rajesh.varma@gmail.com',
    subject: 'Italian Marble Bulk Quotation',
    message: 'Require 4,500 sq.ft of premium Italian Statuario slabs for an ongoing commercial clubhouse in Kokapet. Need sample delivery and bulk pricing.',
    status: 'In Progress',
    createdAt: '2026-02-18T10:30:00.000Z',
  },
  {
    id: 'enq-2',
    name: 'Pooja Reddy',
    phone: '+91 97000 11223',
    email: 'pooja.interior@reddyassociates.com',
    subject: 'Artisan Tile Fitting Team',
    message: 'Need a certified 4-member artisan team for precision vitrified tile laying in Gachibowli starting next Monday.',
    status: 'New',
    createdAt: '2026-02-20T14:15:00.000Z',
  },
  {
    id: 'enq-3',
    name: 'Vikram Choudhary',
    phone: '+91 94400 55667',
    email: 'vikram@choudharybuilders.in',
    subject: 'Granite Kerb Stones & Paving',
    message: 'Looking for 12,000 sq.ft Flamed Grey Granite for driveway and walkway paving. Please share technical data sheet.',
    status: 'Closed',
    createdAt: '2026-02-15T09:00:00.000Z',
  },
];

const INITIAL_PAYMENTS: PaymentRecord[] = [
  {
    id: 'pay-1',
    razorpayOrderId: 'order_Nz82Lk9Qp0A',
    razorpayPaymentId: 'pay_Nz82Lk9Qp0A',
    amount: 145000,
    currency: 'INR',
    status: 'captured',
    customerName: 'Anand Kumar',
    customerPhone: '+91 98480 12345',
    referenceType: 'order',
    referenceId: 'ORD-2026-001',
    createdAt: '2026-02-18T11:45:00.000Z',
  },
  {
    id: 'pay-2',
    razorpayOrderId: 'order_UPI20260219',
    razorpayPaymentId: 'pay_UPI20260219',
    amount: 98000,
    currency: 'INR',
    status: 'captured',
    customerName: 'Suresh Babu',
    customerPhone: '+91 98481 23456',
    referenceType: 'order',
    referenceId: 'ORD-2026-002',
    createdAt: '2026-02-19T16:20:00.000Z',
  },
  {
    id: 'pay-3',
    razorpayOrderId: 'order_TXN984712',
    razorpayPaymentId: 'pay_TXN984712',
    amount: 234000,
    currency: 'INR',
    status: 'captured',
    customerName: 'Meenakshi Sundaram',
    customerPhone: '+91 98482 34567',
    referenceType: 'order',
    referenceId: 'ORD-2026-003',
    createdAt: '2026-02-20T10:05:00.000Z',
  },
  {
    id: 'pay-4',
    razorpayOrderId: 'order_Ox91Mm3Vr7B',
    razorpayPaymentId: 'pay_Ox91Mm3Vr7B',
    amount: 45000,
    currency: 'INR',
    status: 'captured',
    customerName: 'Dr. K. Srinivas Rao',
    customerPhone: '+91 98483 45678',
    referenceType: 'order',
    referenceId: 'ORD-2026-004',
    createdAt: '2026-02-21T14:40:00.000Z',
  },
];

const INITIAL_SETTINGS: SiteSettings = {
  companyName: 'Radhesh & Rudresh – Infra Developers Pvt. Ltd.',
  subtitle: 'Premium Marble & Tile Shopping and Instant Nearby Worker Booking Platform',
  tagline: 'Building Trust. Creating Futures.',
  phone: '+91 98480 12345',
  whatsapp: '+91 98480 12345',
  email: 'contact@radheshrudresh.com',
  address: 'Plot No. 42, Marble Industrial Zone, Near Outer Ring Road, Hyderabad, Telangana – 500072',
  gstNumber: '36AAACR1234F1Z8',
  googleMapsUrl: 'https://maps.google.com/?q=Hyderabad,Telangana',
  heroHeadline: 'Premium Marbles & Tiles',
  heroSubheadline: 'Hand-picked luxury stones and verified master craftsmen direct to your construction site.',
  socialLinks: {
    instagram: 'https://instagram.com/radheshrudresh',
    facebook: 'https://facebook.com/radheshrudresh',
    youtube: 'https://youtube.com/@radheshrudresh',
    linkedin: 'https://linkedin.com/company/radhesh-rudresh',
  },
  productSpecConfig: DEFAULT_PRODUCT_SPEC_CONFIG,
};

const INITIAL_AUDIT_LOGS: AuditLog[] = [
  {
    id: 'log-1',
    action: 'SYSTEM_INIT',
    details: 'Dynamic CMS initialized with PostgreSQL RDS queries.',
    user: 'System',
    timestamp: new Date().toISOString(),
  },
];

const INITIAL_PARTNERS: Partner[] = [
  {
    id: 'partner-w1',
    type: 'Worker',
    name: 'Ramesh Kumar',
    phone: '+91 98491 11222',
    email: 'ramesh.kumar@radheshrudresh.com',
    password: 'password123',
    city: 'Hyderabad',
    serviceArea: 'Jubilee Hills, Banjara Hills',
    photo: '/assets/artisan_1.png',
    idProofUrl: 'https://rudra-infra.s3.ap-south-2.amazonaws.com/kyc/ramesh_aadhar.pdf',
    verified: true,
    isOnline: true,
    status: 'Approved',
    rating: 4.9,
    completedJobs: 142,
    totalEarnings: 120700,
    createdAt: '2026-01-10T10:00:00.000Z',
    category: 'Marble Fitter',
    skill: 'Italian Marble Laying & Inlay Work',
    ratePerDay: 850,
    ratePerHour: 150,
    experienceYears: 12,
    about: 'Specialist in bookmatched Statuario and diamond edge polishing with 12+ years experience across luxury villas.',
  },
  {
    id: 'partner-r1',
    type: 'Rider',
    name: 'Syed Imran',
    phone: '+91 99882 33445',
    email: 'imran.delivery@radheshrudresh.com',
    password: 'password123',
    city: 'Hyderabad',
    serviceArea: 'All Hyderabad & Secunderabad',
    photo: '/assets/artisan_2.png',
    idProofUrl: 'https://rudra-infra.s3.ap-south-2.amazonaws.com/kyc/imran_dl.pdf',
    verified: true,
    isOnline: true,
    status: 'Approved',
    rating: 4.8,
    completedJobs: 98,
    totalEarnings: 84500,
    createdAt: '2026-02-15T14:30:00.000Z',
    vehicleType: 'Tata 407 Tempo',
    vehicleNumber: 'TS 09 UA 4521',
    drivingLicenseNumber: 'TS0920190048123',
    maxCapacityTons: 3.5,
  },
];

const INITIAL_VENDORS: Vendor[] = [
  {
    id: 'vend-1',
    name: 'Shree Marble Traders',
    businessName: 'Shree Marble Traders Pvt. Ltd.',
    businessType: 'Marble & Granite',
    phone: '+91 98290 11223',
    email: 'sales@shreemarble.com',
    location: 'Jaipur, RJ',
    kycStatus: 'Verified',
    status: 'Active',
    productsCount: 24,
    totalSales: 4850000,
    walletBalance: 395000,
    commissionRate: 8,
    joinedDate: 'Jan 15, 2025',
    kycDocUrl: 'https://rudra-infra.s3.ap-south-2.amazonaws.com/kyc/shree_gst.pdf',
  },
  {
    id: 'vend-2',
    name: 'Kailash Stone World',
    businessName: 'Kailash Natural Stones Corp.',
    businessType: 'Marble & Stone',
    phone: '+91 94140 44556',
    email: 'kailash@stoneworld.in',
    location: 'Udaipur, RJ',
    kycStatus: 'Verified',
    status: 'Active',
    productsCount: 18,
    totalSales: 3120000,
    walletBalance: 248000,
    commissionRate: 8,
    joinedDate: 'Jan 22, 2025',
    kycDocUrl: 'https://rudra-infra.s3.ap-south-2.amazonaws.com/kyc/kailash_gst.pdf',
  },
];

const INITIAL_CUSTOMERS: Customer[] = [
  {
    id: 'cust-1',
    name: 'Anand Kumar',
    phone: '+91 98480 12345',
    email: 'anand.kumar@gmail.com',
    location: 'Jubilee Hills, Hyderabad',
    status: 'Active',
    totalOrders: 6,
    totalSpent: 691200,
    totalBookings: 3,
    joinedDate: 'Jan 10, 2025',
  },
  {
    id: 'cust-2',
    name: 'Neha Sharma',
    phone: '+91 99880 54321',
    email: 'neha.sharma@designstudio.com',
    location: 'Banjara Hills, Hyderabad',
    status: 'Active',
    totalOrders: 4,
    totalSpent: 124750,
    totalBookings: 2,
    joinedDate: 'Jan 14, 2025',
  },
];

const INITIAL_COUPONS: CouponOffer[] = [
  {
    id: 'cpn-1',
    code: 'RUDRA5000',
    discountType: 'Fixed',
    discountValue: 5000,
    minOrder: 50000,
    maxDiscount: 5000,
    status: 'Active',
    usageCount: 42,
    validUntil: '31 Dec 2026',
  },
];

const INITIAL_SUPPORT_TICKETS: SupportTicket[] = [
  {
    id: 'TCK-1001',
    customerName: 'Anand Kumar',
    customerPhone: '+91 98480 12345',
    category: 'Order Issue',
    subject: 'Delayed Heavy Crane Truck for Jubilee Hills Site',
    status: 'In Progress',
    priority: 'High',
    createdAt: '2026-02-28T10:00:00.000Z',
  },
];

const INITIAL_WITHDRAWALS: WithdrawalRequest[] = [
  {
    id: 'WDR-901',
    beneficiaryName: 'Shree Marble Traders',
    beneficiaryType: 'Vendor',
    amount: 125000,
    bankName: 'HDFC Bank',
    accountNumber: '••••••••4812',
    ifsc: 'HDFC0001234',
    status: 'Pending',
    requestedAt: 'Jan 29, 2025',
  },
];

// Fallback in-memory cache
let inMemoryDB: CMSDatabase | null = null;

function loadFallbackDatabase(): CMSDatabase {
  try {
    if (fs.existsSync(DB_FILE_PATH)) {
      const data = fs.readFileSync(DB_FILE_PATH, 'utf-8');
      inMemoryDB = JSON.parse(data);
      return inMemoryDB!;
    }
  } catch { }
  if (inMemoryDB) return inMemoryDB;

  inMemoryDB = {
    products: INITIAL_PRODUCTS,
    workers: INITIAL_WORKERS,
    heroSlides: HERO_SLIDES,
    categories: HOME_CATEGORIES,
    projects: INITIAL_PROJECTS,
    gallery: INITIAL_GALLERY,
    reviews: CUSTOMER_REVIEWS,
    enquiries: INITIAL_ENQUIRIES,
    orders: INITIAL_ORDERS,
    bookings: INITIAL_BOOKINGS,
    payments: INITIAL_PAYMENTS,
    partners: INITIAL_PARTNERS,
    vendors: INITIAL_VENDORS,
    customers: INITIAL_CUSTOMERS,
    coupons: INITIAL_COUPONS,
    supportTickets: INITIAL_SUPPORT_TICKETS,
    withdrawals: INITIAL_WITHDRAWALS,
    settings: INITIAL_SETTINGS,
    auditLogs: INITIAL_AUDIT_LOGS,
  };
  return inMemoryDB;
}

const S3_CMS_KEY = 'cms/cms_store.json';

function saveFallbackDatabase(db: CMSDatabase): void {
  inMemoryDB = db;
  try {
    fs.writeFileSync(DB_FILE_PATH, JSON.stringify(db, null, 2), 'utf-8');
  } catch { }
  if (isS3Configured()) {
    putJsonToS3(S3_CMS_KEY, db).catch(() => {});
  }
}

async function loadFallbackDatabaseAsync(): Promise<CMSDatabase> {
  if (isS3Configured()) {
    const s3Db = await getJsonFromS3<CMSDatabase>(S3_CMS_KEY);
    if (s3Db && Array.isArray(s3Db.products)) {
      inMemoryDB = s3Db;
      try {
        fs.writeFileSync(DB_FILE_PATH, JSON.stringify(s3Db, null, 2), 'utf-8');
      } catch { }
      return s3Db;
    }
  }
  return loadFallbackDatabase();
}

async function saveFallbackDatabaseAsync(db: CMSDatabase): Promise<void> {
  inMemoryDB = db;
  try {
    fs.writeFileSync(DB_FILE_PATH, JSON.stringify(db, null, 2), 'utf-8');
  } catch { }
  if (isS3Configured()) {
    await putJsonToS3(S3_CMS_KEY, db);
  }
}

export const DEFAULT_CENTRAL_PICKUP: PickupLocationInfo = {
  name: 'Radhesh & Rudresh Central Stockyard & Quarry Hub',
  address: 'Plot 42, Marble Industrial Complex, Banjara Hills Rd 12, Hyderabad',
  phone: '+91 98480 12345',
  coordinates: [78.4357, 17.4156],
};

// ==========================================
// MAPPERS FOR POSTGRESQL RELATIONAL ROWS
// ==========================================

function mapOrderRow(row: any): ProductOrder {
  const pickup = typeof row.pickup_location === 'string' ? JSON.parse(row.pickup_location) : (row.pickup_location || DEFAULT_CENTRAL_PICKUP);
  const deliveryCoords = typeof row.delivery_coordinates === 'string' ? JSON.parse(row.delivery_coordinates) : (row.delivery_coordinates || [78.3845, 17.4483]);
  const driverLoc = typeof row.driver_location === 'string' ? JSON.parse(row.driver_location) : row.driver_location;

  let parsedItems = [];
  if (Array.isArray(row.items)) {
    parsedItems = row.items.map((it: any) => ({
      product: it.product || {
        id: it.productId || 'p-gen',
        name: it.productName || 'Italian Marble Slab',
        category: it.productCategory || 'Marble',
        pricePerSqFt: Number(it.pricePerSqFt || 1000),
        rating: 4.8,
        reviewCount: 95,
        stockSqFt: 5000,
        minOrderSqFt: 50,
        description: '',
        features: [],
        image: it.productImage || '/assets/prod_italian_statuario_grand.png',
      },
      areaSqFt: Number(it.areaSqFt || 100),
      subtotal: Number(it.subtotal || 0),
    }));
  }

  return {
    id: row.id,
    customerName: row.customer_name,
    customerPhone: row.customer_phone,
    customerEmail: row.customer_email || undefined,
    contactName: row.contact_name || row.customer_name,
    contactPhone: row.contact_phone || row.customer_phone,
    siteAddress: row.site_address,
    pickupLocation: pickup,
    deliveryCoordinates: deliveryCoords,
    subtotal: Number(row.subtotal),
    deliveryCharges: Number(row.delivery_charges || 0),
    totalAmount: Number(row.total_amount),
    paymentMethod: row.payment_method,
    paymentStatus: row.payment_status || 'Pending',
    paymentId: row.payment_id || undefined,
    status: row.status as OrderStatus,
    scheduledDeliveryDate: row.scheduled_delivery_date || undefined,
    scheduledDeliveryWeekday: row.scheduled_delivery_weekday || undefined,
    scheduledDeliveryTime: row.scheduled_delivery_time || undefined,
    deliveryNotes: row.delivery_notes || undefined,
    trackingStep: Number(row.tracking_step || 1),
    driverLocation: driverLoc || undefined,
    createdAt: row.created_at ? new Date(row.created_at).toISOString() : new Date().toISOString(),
    estimatedDelivery: row.scheduled_delivery_date
      ? `${row.scheduled_delivery_weekday ? row.scheduled_delivery_weekday + ', ' : ''}${row.scheduled_delivery_date} (${row.scheduled_delivery_time || 'General Shift'})`
      : 'Scheduled by Admin Dispatch',
    items: parsedItems,
  };
}

function mapProductRow(row: any): Product {
  const gallery = typeof row.gallery === 'string' ? JSON.parse(row.gallery) : (row.gallery || []);
  const features = typeof row.features === 'string' ? JSON.parse(row.features) : (row.features || {});
  const price = Number(row.admin_final_price ?? features.adminFinalPrice ?? row.price_per_sqft ?? 350);
  const vPrice = Number(row.vendor_price ?? features.vendorPrice ?? row.vendor_base_price ?? price);
  const comm = Number(row.commission_percent || 8);
  const rawStatus = row.approval_status || features.approvalStatus;
  const isPub = row.published !== undefined
    ? Boolean(row.published)
    : (features.published !== undefined
      ? Boolean(features.published)
      : (rawStatus === 'Published' || (!row.vendor_id && !rawStatus)));

  return {
    id: row.id,
    vendorId: row.vendor_id || features.vendorId || undefined,
    name: row.name,
    category: row.category,
    pricePerSqFt: price,
    adminFinalPrice: price,
    vendorPrice: vPrice,
    vendorBasePrice: vPrice,
    rating: Number(row.rating || 4.8),
    reviewCount: Number(row.review_count || 120),
    stockStatus: (row.status || 'In Stock') as any,
    availableStockSqFt: Number(row.stock_sqft || 5000),
    vendorName: row.vendor_name || features.vendorName || 'Radhesh & Rudresh Quarry Division',
    vendorLocation: row.vendor_location || features.vendorLocation || 'Hyderabad',
    type: row.type || features.type || 'Natural Stone',
    finish: row.finish || features.finish || 'Polished High Gloss',
    thickness: row.thickness || features.thickness || '18mm - 20mm',
    usage: row.usage || features.usage || 'Flooring, Countertops, Wall Cladding',
    description: row.description || '',
    image: row.image || '/assets/prod_italian_statuario_grand.png',
    galleryImages: Array.isArray(gallery) && gallery.length > 0 ? gallery : [row.image || '/assets/prod_italian_statuario_grand.png'],
    featured: Boolean(row.featured ?? features.featured),
    bestSeller: Boolean(row.best_seller ?? features.bestSeller),
    commissionPercent: comm,
    commissionAmount: Math.round((price * comm) / 100),
    approvalStatus: (row.approval_status || features.approvalStatus || (isPub ? 'Published' : 'Pending')) as any,
    published: isPub,
    adminFeedback: row.admin_feedback || features.adminFeedback || undefined,
    submittedAt: row.submitted_at || features.submittedAt || (row.created_at ? new Date(row.created_at).toISOString() : undefined),
    reviewedAt: row.reviewed_at || features.reviewedAt || undefined,
    publishedAt: row.published_at || features.publishedAt || undefined,
    updatedAt: row.updated_at || features.updatedAt || undefined,
    companyBrand: features.companyBrand || undefined,
    tileSize: features.tileSize || undefined,
    boxCoverageSqFt: features.boxCoverageSqFt !== undefined ? Number(features.boxCoverageSqFt) : undefined,
    availableBoxes: features.availableBoxes !== undefined ? Number(features.availableBoxes) : undefined,
    piecesPerBox: features.piecesPerBox !== undefined ? Number(features.piecesPerBox) : undefined,
    tileType: features.tileType || undefined,
    tileQuality: features.tileQuality || undefined,
    material: features.material || undefined,
    colorDesign: features.colorDesign || undefined,
    shape: features.shape || undefined,
    application: Array.isArray(features.application) ? features.application : undefined,
    totalPiecesInStock: features.totalPiecesInStock !== undefined ? Number(features.totalPiecesInStock) : undefined,
    categorySpecs: features.categorySpecs || undefined,
  };
}

function mapWorkerRow(row: any): Worker {
  const portfolio = typeof row.portfolio_images === 'string' ? JSON.parse(row.portfolio_images) : (row.portfolio_images || []);
  return {
    id: row.id,
    name: row.name,
    skill: row.skill,
    category: row.category,
    ratePerDay: Number(row.rate_per_day || 850),
    ratePerHour: Number(row.rate_per_hour || 120),
    rating: Number(row.rating || 4.9),
    reviewCount: Number(row.review_count || 85),
    experienceYears: Number(row.experience_years || 5),
    completedJobs: Number(row.completed_jobs || 80),
    distanceKm: Number(row.distance_km || 2.5),
    isOnline: Boolean(row.is_online),
    isAvailableNow: Boolean(row.is_available_now),
    serviceArea: row.service_area || 'Hyderabad',
    about: row.about || '',
    photo: row.photo || '/assets/artisan_1.png',
    portfolioImages: Array.isArray(portfolio) ? portfolio : [],
    phone: row.phone || '+91 98480 12345',
    verified: Boolean(row.verified),
    estimatedArrivalMin: Number(row.estimated_arrival_min || 30),
  };
}

function mapPartnerRow(row: any): Partner {
  return {
    id: row.id,
    type: row.role as 'Worker' | 'Rider',
    name: row.name,
    phone: row.phone,
    email: row.email || `${row.id}@radheshrudresh.com`,
    password: row.password || 'password123',
    city: row.city || 'Hyderabad',
    serviceArea: row.service_area || 'All Hyderabad & Secunderabad',
    photo: row.photo || '/assets/artisan_1.png',
    idProofUrl: row.id_proof_url || 'https://rudra-infra.s3.ap-south-2.amazonaws.com/kyc/proof.pdf',
    verified: Boolean(row.verified !== false),
    isOnline: Boolean(row.on_duty),
    status: row.status || 'Approved',
    rating: Number(row.rating || 4.8),
    completedJobs: Number(row.total_completed_jobs || 0),
    totalEarnings: Number(row.total_earnings || 0),
    createdAt: row.created_at ? new Date(row.created_at).toISOString() : new Date().toISOString(),
    category: row.service_category || 'Marble Fitter',
    skill: row.skill || 'Italian Marble Laying',
    experienceYears: Number(row.experience_years || 3),
    about: row.about || '',
    vehicleType: row.vehicle_type || undefined,
    vehicleNumber: row.vehicle_number || undefined,
    drivingLicenseNumber: row.driving_license || undefined,
  };
}

function mapVendorRow(row: any): Vendor {
  return {
    id: row.id,
    name: row.contact_person || row.business_name,
    businessName: row.business_name,
    businessType: 'Marble & Granite',
    phone: row.phone,
    email: row.email,
    location: `${row.city || 'Hyderabad'}, ${row.state || 'TS'}`,
    kycStatus: row.kyc_status === 'Approved' ? 'Verified' : (row.kyc_status as any),
    status: row.status as any,
    productsCount: 24,
    totalSales: 4850000,
    walletBalance: 395000,
    commissionRate: Number(row.commission_percent || 8),
    joinedDate: row.created_at ? new Date(row.created_at).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }) : 'Jan 15, 2025',
    kycDocUrl: 'https://rudra-infra.s3.ap-south-2.amazonaws.com/kyc/gst.pdf',
  };
}

function mapCustomerRow(row: any): Customer {
  return {
    id: row.id,
    name: row.name,
    phone: row.phone,
    email: row.email || '',
    location: row.city || 'Hyderabad',
    status: (row.status || 'Active') as any,
    totalOrders: Number(row.total_orders || 0),
    totalSpent: Number(row.total_spent || 0),
    totalBookings: 1,
    joinedDate: row.created_at ? new Date(row.created_at).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }) : 'Jan 10, 2025',
  };
}

// ==========================================
// PRODUCTS (POSTGRESQL RDS QUERIES)
// ==========================================

export async function getProducts(): Promise<Product[]> {
  if (isPostgresConfigured()) {
    try {
      const res = await query('SELECT * FROM products ORDER BY created_at DESC');
      if (res && Array.isArray(res.rows) && res.rows.length > 0) {
        return res.rows.map(mapProductRow);
      }
    } catch (err) {
      console.warn('PostgreSQL getProducts error, falling back to local store:', (err as any).message);
    }
  }
  const fallbackDb = await loadFallbackDatabaseAsync();
  const sourceProducts =
    Array.isArray(fallbackDb.products) && fallbackDb.products.length > 0
      ? fallbackDb.products
      : INITIAL_PRODUCTS;
  return sourceProducts.map((p) => {
    if (!p.vendorId && p.published === undefined && p.approvalStatus === undefined) {
      return {
        ...p,
        approvalStatus: 'Published' as const,
        published: true,
        adminFinalPrice: p.adminFinalPrice ?? p.pricePerSqFt,
        vendorPrice: p.vendorPrice ?? p.pricePerSqFt,
      };
    }
    return p;
  });
}

let productSchemaEnsured = false;

async function ensureProductColumnsAndTable(): Promise<void> {
  if (productSchemaEnsured) return;
  try {
    await query(`ALTER TABLE products ADD COLUMN IF NOT EXISTS admin_final_price NUMERIC(12,2)`);
    await query(`ALTER TABLE products ADD COLUMN IF NOT EXISTS vendor_price NUMERIC(12,2)`);
    await query(`ALTER TABLE products ADD COLUMN IF NOT EXISTS published BOOLEAN DEFAULT false`);
    await query(`ALTER TABLE products ADD COLUMN IF NOT EXISTS admin_feedback TEXT`);
    await query(`ALTER TABLE products ADD COLUMN IF NOT EXISTS submitted_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP`);
    await query(`ALTER TABLE products ADD COLUMN IF NOT EXISTS reviewed_at TIMESTAMP WITH TIME ZONE`);
    await query(`ALTER TABLE products ADD COLUMN IF NOT EXISTS published_at TIMESTAMP WITH TIME ZONE`);
    await query(`ALTER TABLE products ADD COLUMN IF NOT EXISTS updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP`);
    await query(`ALTER TABLE products ALTER COLUMN price_per_sqft TYPE NUMERIC(12,2)`);
    await query(`
      CREATE TABLE IF NOT EXISTS product_price_history (
        id VARCHAR(64) PRIMARY KEY,
        product_id VARCHAR(64) REFERENCES products(id) ON DELETE CASCADE,
        prev_vendor_price NUMERIC(12,2),
        new_vendor_price NUMERIC(12,2),
        prev_admin_final_price NUMERIC(12,2),
        new_admin_final_price NUMERIC(12,2),
        changed_by VARCHAR(32) NOT NULL,
        changed_by_name VARCHAR(128),
        change_reason TEXT,
        created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
      )
    `);
    productSchemaEnsured = true;
  } catch (err: any) {
    console.warn('ensureProductColumnsAndTable warning:', err?.message);
  }
}

export async function saveProduct(product: Product): Promise<Product> {
  const id = product.id || `prod-${Date.now()}`;
  product.id = id;

  const vPrice = product.vendorPrice !== undefined
    ? Number(product.vendorPrice)
    : (product.vendorBasePrice !== undefined ? Number(product.vendorBasePrice) : Number(product.pricePerSqFt));
  const adminPrice = product.adminFinalPrice !== undefined
    ? Number(product.adminFinalPrice)
    : Number(product.pricePerSqFt);

  product.vendorPrice = Number(vPrice.toFixed(2));
  product.vendorBasePrice = product.vendorPrice;
  product.adminFinalPrice = Number(adminPrice.toFixed(2));
  product.pricePerSqFt = product.adminFinalPrice; // Customer-facing price

  if (
    product.category === 'Tiles' &&
    product.boxCoverageSqFt !== undefined &&
    product.availableBoxes !== undefined
  ) {
    product.availableStockSqFt = calculateTileTotalSqFt(product.availableBoxes, product.boxCoverageSqFt);
  }

  const nowIso = new Date().toISOString();
  const featuresData = {
    vendorId: product.vendorId || undefined,
    vendorName: product.vendorName,
    vendorLocation: product.vendorLocation,
    type: product.type,
    finish: product.finish,
    thickness: product.thickness,
    usage: product.usage,
    companyBrand: product.companyBrand || undefined,
    tileSize: product.tileSize || undefined,
    boxCoverageSqFt: product.boxCoverageSqFt !== undefined ? Number(product.boxCoverageSqFt) : undefined,
    availableBoxes: product.availableBoxes !== undefined ? Number(product.availableBoxes) : undefined,
    piecesPerBox: product.piecesPerBox !== undefined ? Number(product.piecesPerBox) : undefined,
    tileType: product.tileType || undefined,
    tileQuality: product.tileQuality || undefined,
    material: product.material || undefined,
    colorDesign: product.colorDesign || undefined,
    shape: product.shape || undefined,
    application: Array.isArray(product.application) ? product.application : undefined,
    totalPiecesInStock:
      product.totalPiecesInStock !== undefined
        ? Number(product.totalPiecesInStock)
        : (product.availableBoxes !== undefined && product.piecesPerBox !== undefined
            ? Number(product.availableBoxes) * Number(product.piecesPerBox)
            : undefined),
    categorySpecs: product.categorySpecs || undefined,
    featured: Boolean(product.featured),
    bestSeller: Boolean(product.bestSeller),
    published: Boolean(product.published),
    vendorPrice: product.vendorPrice,
    adminFinalPrice: product.adminFinalPrice,
    approvalStatus: product.approvalStatus || 'Pending',
    adminFeedback: product.adminFeedback || null,
    submittedAt: product.submittedAt || nowIso,
    reviewedAt: product.reviewedAt || null,
    publishedAt: product.publishedAt || null,
    updatedAt: nowIso,
  };

  if (isPostgresConfigured()) {
    try {
      await ensureProductColumnsAndTable();

      // Guard against FK violation if vendorId is a local/demo ID not yet in vendors table
      let safeVendorFk: string | null = product.vendorId || null;
      if (safeVendorFk) {
        try {
          const vCheck = await query('SELECT id FROM vendors WHERE id = $1 LIMIT 1', [safeVendorFk]);
          if (!vCheck.rows || vCheck.rows.length === 0) {
            safeVendorFk = null;
          }
        } catch {
          safeVendorFk = null;
        }
      }

      await query(
        `INSERT INTO products (
          id, vendor_id, name, category, price_per_sqft, admin_final_price, vendor_price,
          rating, review_count, stock_sqft, min_order_sqft, description, features, image, gallery,
          status, approval_status, published, admin_feedback, commission_percent,
          submitted_at, reviewed_at, published_at, updated_at
        ) VALUES (
          $1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15, $16, $17, $18, $19, $20, $21, $22, $23, $24
        ) ON CONFLICT (id) DO UPDATE SET
          vendor_id = COALESCE(EXCLUDED.vendor_id, products.vendor_id),
          name = EXCLUDED.name,
          category = EXCLUDED.category,
          price_per_sqft = EXCLUDED.price_per_sqft,
          admin_final_price = EXCLUDED.admin_final_price,
          vendor_price = EXCLUDED.vendor_price,
          rating = EXCLUDED.rating,
          review_count = EXCLUDED.review_count,
          stock_sqft = EXCLUDED.stock_sqft,
          min_order_sqft = EXCLUDED.min_order_sqft,
          description = EXCLUDED.description,
          features = EXCLUDED.features,
          image = EXCLUDED.image,
          gallery = EXCLUDED.gallery,
          status = EXCLUDED.status,
          approval_status = EXCLUDED.approval_status,
          published = EXCLUDED.published,
          admin_feedback = EXCLUDED.admin_feedback,
          commission_percent = EXCLUDED.commission_percent,
          submitted_at = EXCLUDED.submitted_at,
          reviewed_at = EXCLUDED.reviewed_at,
          published_at = EXCLUDED.published_at,
          updated_at = EXCLUDED.updated_at`,
        [
          id,
          safeVendorFk,
          product.name,
          product.category,
          product.adminFinalPrice,
          product.adminFinalPrice,
          product.vendorPrice,
          product.rating || 4.8,
          product.reviewCount || 120,
          product.availableStockSqFt || 5000,
          50,
          product.description || '',
          JSON.stringify(featuresData),
          product.image || '/assets/prod_italian_statuario_grand.png',
          JSON.stringify(product.galleryImages || []),
          product.stockStatus || 'In Stock',
          product.approvalStatus || 'Pending',
          Boolean(product.published),
          product.adminFeedback || null,
          product.commissionPercent || 8,
          product.submittedAt || nowIso,
          product.reviewedAt || null,
          product.publishedAt || null,
          nowIso,
        ]
      );
    } catch (err: any) {
      const isNetworkOffline =
        isDatabaseTemporarilyUnavailable() ||
        err?.code === 'ENOTFOUND' ||
        err?.code === 'ECONNREFUSED' ||
        err?.code === 'EHOSTUNREACH' ||
        err?.code === 'ETIMEDOUT';
      if (!isNetworkOffline) {
        console.error('PostgreSQL saveProduct failed:', err?.message);
        throw new Error(`Database save failed: ${err?.message || 'Unknown PostgreSQL error'}`);
      }
      console.warn('PostgreSQL saveProduct offline, using fallback:', err?.message);
    }
  }

  // Always sync to fallback database so both engines reflect the change immediately
  const db = await loadFallbackDatabaseAsync();
  const index = db.products.findIndex((p) => p.id === product.id);
  if (index >= 0) {
    db.products[index] = { ...product, ...featuresData };
  } else {
    db.products.unshift({ ...product, ...featuresData });
  }
  await saveFallbackDatabaseAsync(db);
  return product;
}

export async function savePriceHistory(record: ProductPriceHistory): Promise<ProductPriceHistory> {
  const id = record.id || `ph-${Date.now()}`;
  record.id = id;

  if (isPostgresConfigured()) {
    try {
      await query(
        `INSERT INTO product_price_history (
          id, product_id, prev_vendor_price, new_vendor_price,
          prev_admin_final_price, new_admin_final_price,
          changed_by, changed_by_name, change_reason, created_at
        ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)`,
        [
          id,
          record.productId,
          record.prevVendorPrice || null,
          record.newVendorPrice || null,
          record.prevAdminFinalPrice || null,
          record.newAdminFinalPrice || null,
          record.changedBy,
          record.changedByName || null,
          record.changeReason || null,
          record.createdAt || new Date().toISOString(),
        ]
      );
      return record;
    } catch (err) {
      console.warn('PostgreSQL savePriceHistory warning, fallback cache used:', (err as any).message);
    }
  }

  const db = await loadFallbackDatabaseAsync();
  if (!(db as any).priceHistory) {
    (db as any).priceHistory = [];
  }
  (db as any).priceHistory.unshift(record);
  await saveFallbackDatabaseAsync(db);
  return record;
}

export async function getPriceHistory(productId?: string): Promise<ProductPriceHistory[]> {
  if (isPostgresConfigured()) {
    try {
      const sql = productId
        ? 'SELECT * FROM product_price_history WHERE product_id = $1 ORDER BY created_at DESC'
        : 'SELECT * FROM product_price_history ORDER BY created_at DESC LIMIT 100';
      const res = await query(sql, productId ? [productId] : undefined);
      if (res && Array.isArray(res.rows) && res.rows.length > 0) {
        return res.rows.map((r: any) => ({
          id: r.id,
          productId: r.product_id,
          prevVendorPrice: r.prev_vendor_price ? Number(r.prev_vendor_price) : undefined,
          newVendorPrice: r.new_vendor_price ? Number(r.new_vendor_price) : undefined,
          prevAdminFinalPrice: r.prev_admin_final_price ? Number(r.prev_admin_final_price) : undefined,
          newAdminFinalPrice: r.new_admin_final_price ? Number(r.new_admin_final_price) : undefined,
          changedBy: r.changed_by,
          changedByName: r.changed_by_name,
          changeReason: r.change_reason,
          createdAt: r.created_at ? new Date(r.created_at).toISOString() : new Date().toISOString(),
        }));
      }
    } catch (err) {
      console.warn('PostgreSQL getPriceHistory fallback:', (err as any).message);
    }
  }

  const db = await loadFallbackDatabaseAsync();
  const all: ProductPriceHistory[] = (db as any).priceHistory || [];
  return productId ? all.filter((h) => h.productId === productId) : all;
}

export async function deleteProduct(productId: string): Promise<boolean> {
  let deletedFromPg = false;
  if (isPostgresConfigured()) {
    try {
      const res = await query('DELETE FROM products WHERE id = $1', [productId]);
      deletedFromPg = (res.rowCount ?? 0) > 0;
    } catch (err) {
      console.warn('PostgreSQL deleteProduct error, using fallback:', (err as any).message);
    }
  }

  // Always delete from fallback database so changes are visible everywhere
  const db = await loadFallbackDatabaseAsync();
  const initLen = db.products.length;
  db.products = db.products.filter((p) => p.id !== productId);
  if (db.products.length !== initLen) {
    await saveFallbackDatabaseAsync(db);
    return true;
  }
  return deletedFromPg;
}

// ==========================================
// WORKERS & ARTISANS (POSTGRESQL RDS)
// ==========================================

export async function getWorkers(): Promise<Worker[]> {
  if (isPostgresConfigured()) {
    try {
      const res = await query('SELECT * FROM workers ORDER BY created_at DESC');
      if (res.rows && res.rows.length > 0) {
        return res.rows.map(mapWorkerRow);
      }
    } catch (err) {
      console.warn('PostgreSQL getWorkers error, using fallback:', (err as any).message);
    }
  }
  return loadFallbackDatabase().workers;
}

export async function saveWorker(worker: Worker): Promise<Worker> {
  if (isPostgresConfigured()) {
    try {
      const id = worker.id || `worker-${Date.now()}`;
      await query(
        `INSERT INTO workers (
          id, name, skill, category, rating, review_count, experience_years,
          distance_km, is_online, is_available_now, service_area, about, photo,
          portfolio_images, phone, whatsapp, verified
        ) VALUES (
          $1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15, $16, $17
        ) ON CONFLICT (id) DO UPDATE SET
          name = EXCLUDED.name,
          skill = EXCLUDED.skill,
          category = EXCLUDED.category,
          rating = EXCLUDED.rating,
          review_count = EXCLUDED.review_count,
          experience_years = EXCLUDED.experience_years,
          distance_km = EXCLUDED.distance_km,
          is_online = EXCLUDED.is_online,
          is_available_now = EXCLUDED.is_available_now,
          service_area = EXCLUDED.service_area,
          about = EXCLUDED.about,
          photo = EXCLUDED.photo,
          portfolio_images = EXCLUDED.portfolio_images,
          phone = EXCLUDED.phone,
          whatsapp = EXCLUDED.whatsapp,
          verified = EXCLUDED.verified`,
        [
          id,
          worker.name,
          worker.skill,
          worker.category,
          worker.rating || 4.9,
          worker.reviewCount || 85,
          worker.experienceYears || 5,
          worker.distanceKm || 2.5,
          worker.isOnline ?? true,
          worker.isAvailableNow ?? true,
          worker.serviceArea || 'Hyderabad',
          worker.about || '',
          worker.photo || '/assets/artisan_1.png',
          JSON.stringify(worker.portfolioImages || []),
          worker.phone || '+91 98480 12345',
          worker.whatsapp || '+91 98480 12345',
          worker.verified ?? true,
        ]
      );
      worker.id = id;
      return worker;
    } catch (err) {
      console.warn('PostgreSQL saveWorker error, using fallback:', (err as any).message);
    }
  }

  const db = loadFallbackDatabase();
  const index = db.workers.findIndex((w) => w.id === worker.id);
  if (index >= 0) {
    db.workers[index] = worker;
  } else {
    worker.id = worker.id || `worker-${Date.now()}`;
    db.workers.unshift(worker);
  }
  saveFallbackDatabase(db);
  return worker;
}

export async function deleteWorker(workerId: string): Promise<boolean> {
  if (isPostgresConfigured()) {
    try {
      const res = await query('DELETE FROM workers WHERE id = $1', [workerId]);
      return (res.rowCount ?? 0) > 0;
    } catch (err) {
      console.warn('PostgreSQL deleteWorker error, using fallback:', (err as any).message);
    }
  }

  const db = loadFallbackDatabase();
  const initLen = db.workers.length;
  db.workers = db.workers.filter((w) => w.id !== workerId);
  if (db.workers.length !== initLen) {
    saveFallbackDatabase(db);
    return true;
  }
  return false;
}

// ==========================================
// ORDERS (POSTGRESQL RDS QUERIES)
// ==========================================

const ORDERS_SELECT_QUERY = `
  SELECT 
    o.id,
    o.customer_name,
    o.customer_phone,
    o.customer_email,
    o.contact_name,
    o.contact_phone,
    o.site_address,
    o.pickup_location,
    o.delivery_coordinates,
    o.subtotal,
    o.delivery_charges,
    o.total_amount,
    o.payment_method,
    o.payment_status,
    o.payment_id,
    o.status,
    o.scheduled_delivery_date,
    o.scheduled_delivery_weekday,
    o.scheduled_delivery_time,
    o.delivery_notes,
    o.tracking_step,
    o.driver_location,
    o.created_at,
    COALESCE(
      json_agg(
        json_build_object(
          'productId', oi.product_id,
          'productName', oi.product_name,
          'productImage', oi.product_image,
          'productCategory', oi.product_category,
          'pricePerSqFt', oi.price_per_sqft,
          'areaSqFt', oi.area_sqft,
          'subtotal', oi.subtotal
        )
      ) FILTER (WHERE oi.id IS NOT NULL), '[]'::json
    ) AS items
  FROM orders o
  LEFT JOIN order_items oi ON o.id = oi.order_id
`;

export async function getOrders(): Promise<ProductOrder[]> {
  if (isPostgresConfigured()) {
    try {
      const sql = `${ORDERS_SELECT_QUERY} GROUP BY o.id ORDER BY o.created_at DESC`;
      const res = await query(sql);
      if (res.rows && res.rows.length > 0) {
        return res.rows.map(mapOrderRow);
      }
    } catch (err) {
      console.warn('PostgreSQL getOrders error, falling back:', (err as any).message);
    }
  }
  const fallbackDb = await loadFallbackDatabaseAsync();
  return fallbackDb.orders;
}

export async function getOrderById(id: string): Promise<ProductOrder | null> {
  if (isPostgresConfigured()) {
    try {
      const sql = `${ORDERS_SELECT_QUERY} WHERE o.id = $1 GROUP BY o.id LIMIT 1`;
      const res = await query(sql, [id]);
      if (res.rows && res.rows.length > 0) {
        return mapOrderRow(res.rows[0]);
      }
    } catch (err) {
      console.warn('PostgreSQL getOrderById error, using fallback:', (err as any).message);
    }
  }

  const db = await loadFallbackDatabaseAsync();
  return db.orders.find((o) => o.id === id) || null;
}

export async function saveOrder(order: ProductOrder): Promise<ProductOrder> {
  const pickup = order.pickupLocation || DEFAULT_CENTRAL_PICKUP;
  const deliveryCoords = order.deliveryCoordinates || [78.3845, 17.4483];

  if (isPostgresConfigured()) {
    try {
      const id = order.id || `ORD-${Date.now()}`;
      await query(
        `INSERT INTO orders (
          id, customer_name, customer_phone, customer_email, contact_name, contact_phone,
          site_address, pickup_location, delivery_coordinates, subtotal, delivery_charges,
          total_amount, payment_method, payment_status, payment_id, status,
          scheduled_delivery_date, scheduled_delivery_weekday, scheduled_delivery_time,
          delivery_notes, tracking_step, driver_location, created_at
        ) VALUES (
          $1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15, $16, $17, $18, $19, $20, $21, $22, $23
        ) ON CONFLICT (id) DO UPDATE SET
          status = EXCLUDED.status,
          payment_status = EXCLUDED.payment_status,
          payment_id = EXCLUDED.payment_id,
          scheduled_delivery_date = EXCLUDED.scheduled_delivery_date,
          scheduled_delivery_weekday = EXCLUDED.scheduled_delivery_weekday,
          scheduled_delivery_time = EXCLUDED.scheduled_delivery_time,
          delivery_notes = EXCLUDED.delivery_notes,
          tracking_step = EXCLUDED.tracking_step,
          driver_location = EXCLUDED.driver_location,
          updated_at = CURRENT_TIMESTAMP`,
        [
          id,
          order.customerName || order.contactName,
          order.customerPhone || order.contactPhone,
          order.customerEmail || null,
          order.contactName,
          order.contactPhone,
          order.siteAddress,
          JSON.stringify(pickup),
          JSON.stringify(deliveryCoords),
          order.subtotal,
          order.deliveryCharges || 0,
          order.totalAmount,
          order.paymentMethod,
          order.paymentStatus || 'Pending',
          order.paymentId || null,
          order.status || 'Placed',
          order.scheduledDeliveryDate || null,
          order.scheduledDeliveryWeekday || null,
          order.scheduledDeliveryTime || null,
          order.deliveryNotes || null,
          order.trackingStep || 1,
          order.driverLocation ? JSON.stringify(order.driverLocation) : null,
          order.createdAt ? new Date(order.createdAt) : new Date(),
        ]
      );

      // Upsert order items
      if (order.items && order.items.length > 0) {
        await query('DELETE FROM order_items WHERE order_id = $1', [id]);
        for (const item of order.items) {
          await query(
            `INSERT INTO order_items (
              order_id, product_id, product_name, product_image, product_category,
              price_per_sqft, area_sqft, subtotal
            ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8)`,
            [
              id,
              item.product?.id || null,
              item.product?.name || 'Marble Slab',
              item.product?.image || '/assets/prod_italian_statuario_grand.png',
              item.product?.category || 'Marble',
              item.product?.pricePerSqFt || 0,
              item.areaSqFt || 100,
              item.subtotal || 0,
            ]
          );
        }
      }

      order.id = id;
      order.pickupLocation = pickup;
      order.deliveryCoordinates = deliveryCoords;
      return order;
    } catch (err) {
      console.warn('PostgreSQL saveOrder error, using fallback:', (err as any).message);
    }
  }

  const db = await loadFallbackDatabaseAsync();
  const index = db.orders.findIndex((o) => o.id === order.id);
  order.pickupLocation = pickup;
  order.deliveryCoordinates = deliveryCoords;

  if (index >= 0) {
    db.orders[index] = order;
  } else {
    order.id = order.id || `ORD-${Date.now()}`;
    db.orders.unshift(order);
  }
  await saveFallbackDatabaseAsync(db);
  return order;
}

export async function updateOrderStatusAndSchedule(
  orderId: string,
  status: OrderStatus,
  trackingStep: number,
  scheduledDeliveryDate?: string,
  scheduledDeliveryWeekday?: string,
  scheduledDeliveryTime?: string,
  deliveryNotes?: string,
  updatedBy: string = 'Super Admin'
): Promise<ProductOrder | null> {
  const nowIso = new Date().toISOString();
  const noteText = deliveryNotes || `Status updated to ${status}`;

  if (isPostgresConfigured()) {
    try {
      await query(
        `UPDATE orders SET
          status = $1,
          tracking_step = $2,
          scheduled_delivery_date = COALESCE($3, scheduled_delivery_date),
          scheduled_delivery_weekday = COALESCE($4, scheduled_delivery_weekday),
          scheduled_delivery_time = COALESCE($5, scheduled_delivery_time),
          delivery_notes = COALESCE($6, delivery_notes),
          updated_at = CURRENT_TIMESTAMP
        WHERE id = $7`,
        [
          status,
          trackingStep,
          scheduledDeliveryDate || null,
          scheduledDeliveryWeekday || null,
          scheduledDeliveryTime || null,
          deliveryNotes || null,
          orderId,
        ]
      );

      await query(
        `INSERT INTO order_status_history (order_id, status, notes, updated_by)
         VALUES ($1, $2, $3, $4)`,
        [orderId, status, noteText, updatedBy]
      );

      return await getOrderById(orderId);
    } catch (err) {
      console.warn('PostgreSQL updateOrderStatus error, using fallback:', (err as any).message);
    }
  }

  const db = await loadFallbackDatabaseAsync();
  const index = db.orders.findIndex((o) => o.id === orderId);
  if (index === -1) return null;

  const order = db.orders[index];
  order.status = status;
  order.trackingStep = trackingStep;
  if (scheduledDeliveryDate) order.scheduledDeliveryDate = scheduledDeliveryDate;
  if (scheduledDeliveryWeekday) order.scheduledDeliveryWeekday = scheduledDeliveryWeekday;
  if (scheduledDeliveryTime) order.scheduledDeliveryTime = scheduledDeliveryTime;
  if (deliveryNotes !== undefined) order.deliveryNotes = deliveryNotes;

  if (order.scheduledDeliveryDate) {
    order.estimatedDelivery = `${order.scheduledDeliveryWeekday ? order.scheduledDeliveryWeekday + ', ' : ''}${order.scheduledDeliveryDate}${order.scheduledDeliveryTime ? ' (' + order.scheduledDeliveryTime + ')' : ''}`;
  }

  // Append to tracking history — never overwrite previous events
  const history = Array.isArray(order.statusHistory) ? [...order.statusHistory] : [];
  history.push({
    status,
    timestamp: nowIso,
    notes: noteText,
    updatedBy,
  });
  order.statusHistory = history;

  db.orders[index] = order;
  await saveFallbackDatabaseAsync(db);
  return order;
}

export async function updateOrderLiveLocation(
  orderId: string,
  location: DriverLiveLocation
): Promise<ProductOrder | null> {
  if (isPostgresConfigured()) {
    try {
      await query(
        `UPDATE orders SET
          driver_location = $1,
          updated_at = CURRENT_TIMESTAMP
        WHERE id = $2`,
        [JSON.stringify(location), orderId]
      );
      return await getOrderById(orderId);
    } catch (err) {
      console.warn('PostgreSQL updateOrderLiveLocation error, using fallback:', (err as any).message);
    }
  }

  const db = await loadFallbackDatabaseAsync();
  const index = db.orders.findIndex((o) => o.id === orderId);
  if (index === -1) return null;

  db.orders[index].driverLocation = location;
  await saveFallbackDatabaseAsync(db);
  return db.orders[index];
}

// ==========================================
// PARTNERS (FLEET & RIDERS)
// ==========================================

export async function getPartners(): Promise<Partner[]> {
  if (isPostgresConfigured()) {
    try {
      const res = await query('SELECT * FROM partners ORDER BY created_at DESC');
      if (res.rows && res.rows.length > 0) {
        return res.rows.map(mapPartnerRow);
      }
    } catch (err) {
      console.warn('PostgreSQL getPartners error, using fallback:', (err as any).message);
    }
  }
  const db = await loadFallbackDatabaseAsync();
  return db.partners;
}

export async function getPartnerById(id: string): Promise<Partner | undefined> {
  if (isPostgresConfigured()) {
    try {
      const res = await query('SELECT * FROM partners WHERE id = $1 LIMIT 1', [id]);
      if (res.rows && res.rows.length > 0) {
        return mapPartnerRow(res.rows[0]);
      }
    } catch (err) {
      console.warn('PostgreSQL getPartnerById error, using fallback:', (err as any).message);
    }
  }
  return loadFallbackDatabase().partners.find((p) => p.id === id);
}

export async function getPartnerByPhone(phone: string): Promise<Partner | undefined> {
  const clean = phone.replace(/\D/g, '');
  if (isPostgresConfigured()) {
    try {
      const res = await query(
        `SELECT * FROM partners 
         WHERE regexp_replace(phone, '\\D', '', 'g') = $1
         LIMIT 1`,
        [clean]
      );
      if (res.rows && res.rows.length > 0) {
        return mapPartnerRow(res.rows[0]);
      }
    } catch (err) {
      console.warn('PostgreSQL getPartnerByPhone error, using fallback:', (err as any).message);
    }
  }

  return loadFallbackDatabase().partners.find((p) => {
    const pClean = p.phone.replace(/\D/g, '');
    return pClean === clean || pClean.endsWith(clean) || clean.endsWith(pClean);
  });
}

export async function savePartner(partner: Partner): Promise<Partner> {
  if (isPostgresConfigured()) {
    try {
      const id = partner.id || `partner-${Date.now()}`;
      await query(
        `INSERT INTO partners (
          id, name, phone, role, service_category, city, experience_years,
          status, on_duty, total_completed_jobs, total_earnings, vehicle_type,
          vehicle_number, driving_license, photo, created_at
        ) VALUES (
          $1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15, $16
        ) ON CONFLICT (id) DO UPDATE SET
          name = EXCLUDED.name,
          phone = EXCLUDED.phone,
          status = EXCLUDED.status,
          on_duty = EXCLUDED.on_duty,
          total_completed_jobs = EXCLUDED.total_completed_jobs,
          total_earnings = EXCLUDED.total_earnings,
          photo = EXCLUDED.photo`,
        [
          id,
          partner.name,
          partner.phone,
          partner.type,
          partner.category || 'Marble Fitter',
          partner.city || 'Hyderabad',
          partner.experienceYears || 3,
          partner.status || 'Approved',
          partner.isOnline ?? false,
          partner.completedJobs || 0,
          partner.totalEarnings || 0,
          partner.vehicleType || null,
          partner.vehicleNumber || null,
          partner.drivingLicenseNumber || null,
          partner.photo || '/assets/artisan_1.png',
          partner.createdAt ? new Date(partner.createdAt) : new Date(),
        ]
      );
      partner.id = id;
      return partner;
    } catch (err) {
      console.warn('PostgreSQL savePartner error, using fallback:', (err as any).message);
    }
  }

  const db = await loadFallbackDatabaseAsync();
  const index = db.partners.findIndex((p) => p.id === partner.id);
  if (index >= 0) {
    db.partners[index] = partner;
  } else {
    partner.id = partner.id || `partner-${Date.now()}`;
    db.partners.unshift(partner);
  }
  await saveFallbackDatabaseAsync(db);
  return partner;
}

export async function updatePartnerStatus(
  id: string,
  status: Partner['status']
): Promise<Partner | null> {
  if (isPostgresConfigured()) {
    try {
      await query('UPDATE partners SET status = $1 WHERE id = $2', [status, id]);
      return (await getPartnerById(id)) || null;
    } catch (err) {
      console.warn('PostgreSQL updatePartnerStatus error, using fallback:', (err as any).message);
    }
  }

  const db = await loadFallbackDatabaseAsync();
  const partner = db.partners.find((p) => p.id === id);
  if (!partner) return null;
  partner.status = status;
  if (status === 'Approved') partner.verified = true;
  if (status === 'Suspended') partner.verified = false;
  await saveFallbackDatabaseAsync(db);
  return partner;
}

export async function updatePartnerDuty(id: string, isOnline: boolean): Promise<Partner | null> {
  if (isPostgresConfigured()) {
    try {
      await query('UPDATE partners SET on_duty = $1, last_active = CURRENT_TIMESTAMP WHERE id = $2', [isOnline, id]);
      return (await getPartnerById(id)) || null;
    } catch (err) {
      console.warn('PostgreSQL updatePartnerDuty error, using fallback:', (err as any).message);
    }
  }

  const db = loadFallbackDatabase();
  const partner = db.partners.find((p) => p.id === id);
  if (!partner) return null;
  partner.isOnline = isOnline;
  saveFallbackDatabase(db);
  return partner;
}

// ==========================================
// VENDORS & SUPPLIERS
// ==========================================

export async function getVendors(): Promise<Vendor[]> {
  if (isPostgresConfigured()) {
    try {
      const res = await query('SELECT * FROM vendors ORDER BY created_at DESC');
      if (res.rows && res.rows.length > 0) {
        return res.rows.map(mapVendorRow);
      }
    } catch (err) {
      console.warn('PostgreSQL getVendors error, using fallback:', (err as any).message);
    }
  }
  const db = await loadFallbackDatabaseAsync();
  return db.vendors;
}

export async function saveVendor(vendor: Vendor): Promise<Vendor> {
  if (isPostgresConfigured()) {
    try {
      const id = vendor.id || `vend-${Date.now()}`;
      await query(
        `INSERT INTO vendors (
          id, business_name, contact_person, email, phone, password,
          city, state, status, kyc_status, commission_percent
        ) VALUES (
          $1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11
        ) ON CONFLICT (id) DO UPDATE SET
          business_name = EXCLUDED.business_name,
          contact_person = EXCLUDED.contact_person,
          phone = EXCLUDED.phone,
          status = EXCLUDED.status,
          kyc_status = EXCLUDED.kyc_status,
          commission_percent = EXCLUDED.commission_percent,
          updated_at = CURRENT_TIMESTAMP`,
        [
          id,
          vendor.businessName,
          vendor.name,
          vendor.email,
          vendor.phone,
          'Vendor@2026!',
          vendor.location?.split(',')[0]?.trim() || 'Hyderabad',
          vendor.location?.split(',')[1]?.trim() || 'TS',
          vendor.status || 'Active',
          vendor.kycStatus === 'Verified' ? 'Approved' : 'Pending',
          vendor.commissionRate || 8,
        ]
      );
      vendor.id = id;
      return vendor;
    } catch (err) {
      console.warn('PostgreSQL saveVendor error, using fallback:', (err as any).message);
    }
  }

  const db = await loadFallbackDatabaseAsync();
  const index = db.vendors.findIndex((v) => v.id === vendor.id);
  if (index >= 0) {
    db.vendors[index] = vendor;
  } else {
    vendor.id = vendor.id || `vend-${Date.now()}`;
    db.vendors.unshift(vendor);
  }
  await saveFallbackDatabaseAsync(db);
  return vendor;
}

export async function updateVendorStatus(
  id: string,
  status: 'Active' | 'Suspended' | 'Pending',
  kycStatus?: 'Verified' | 'Pending' | 'Rejected'
): Promise<Vendor | null> {
  if (isPostgresConfigured()) {
    try {
      const kycVal = kycStatus === 'Verified' ? 'Approved' : (kycStatus || 'Approved');
      await query(
        `UPDATE vendors SET
          status = $1,
          kyc_status = COALESCE($2, kyc_status),
          updated_at = CURRENT_TIMESTAMP
        WHERE id = $3`,
        [status, kycVal, id]
      );
      const res = await query('SELECT * FROM vendors WHERE id = $1 LIMIT 1', [id]);
      if (res.rows.length > 0) return mapVendorRow(res.rows[0]);
    } catch (err) {
      console.warn('PostgreSQL updateVendorStatus error, using fallback:', (err as any).message);
    }
  }

  const db = await loadFallbackDatabaseAsync();
  const vendor = db.vendors.find((v) => v.id === id);
  if (!vendor) return null;
  vendor.status = status;
  if (kycStatus) vendor.kycStatus = kycStatus;
  await saveFallbackDatabaseAsync(db);
  return vendor;
}

export async function deleteVendor(id: string): Promise<boolean> {
  if (isPostgresConfigured()) {
    try {
      const res = await query('DELETE FROM vendors WHERE id = $1', [id]);
      return (res.rowCount ?? 0) > 0;
    } catch (err) {
      console.warn('PostgreSQL deleteVendor error, using fallback:', (err as any).message);
    }
  }

  const db = loadFallbackDatabase();
  const init = db.vendors.length;
  db.vendors = db.vendors.filter((v) => v.id !== id);
  if (db.vendors.length !== init) {
    saveFallbackDatabase(db);
    return true;
  }
  return false;
}

// ==========================================
// CUSTOMERS & CLIENTS
// ==========================================

export async function getCustomers(): Promise<Customer[]> {
  if (isPostgresConfigured()) {
    try {
      const res = await query('SELECT * FROM customers ORDER BY created_at DESC');
      if (res.rows && res.rows.length > 0) {
        return res.rows.map(mapCustomerRow);
      }
    } catch (err) {
      console.warn('PostgreSQL getCustomers error, using fallback:', (err as any).message);
    }
  }
  return loadFallbackDatabase().customers;
}

export async function updateCustomerStatus(
  id: string,
  status: 'Active' | 'Blocked'
): Promise<Customer | null> {
  if (isPostgresConfigured()) {
    try {
      await query('UPDATE customers SET status = $1 WHERE id = $2', [status, id]);
      const res = await query('SELECT * FROM customers WHERE id = $1 LIMIT 1', [id]);
      if (res.rows.length > 0) return mapCustomerRow(res.rows[0]);
    } catch (err) {
      console.warn('PostgreSQL updateCustomerStatus error, using fallback:', (err as any).message);
    }
  }

  const db = loadFallbackDatabase();
  const customer = db.customers.find((c) => c.id === id);
  if (!customer) return null;
  customer.status = status;
  saveFallbackDatabase(db);
  return customer;
}

// ==========================================
// PAYMENTS & TRANSACTIONS
// ==========================================

export async function getPayments(): Promise<PaymentRecord[]> {
  if (isPostgresConfigured()) {
    try {
      const res = await query('SELECT * FROM payments ORDER BY created_at DESC');
      if (res.rows && res.rows.length > 0) {
        return res.rows.map((row: any) => ({
          id: row.id,
          razorpayOrderId: row.razorpay_order_id || row.order_id || `order_${row.id}`,
          razorpayPaymentId: row.razorpay_payment_id || row.transaction_ref,
          amount: Number(row.amount),
          currency: row.currency || 'INR',
          status: (row.status === 'captured' || row.status === 'Success') ? 'captured' : (row.status === 'failed' ? 'failed' : 'pending'),
          customerName: row.customer_name || 'Valued Customer',
          customerPhone: row.customer_phone || '+91 98490 00000',
          referenceType: (row.reference_type as any) || 'order',
          referenceId: row.reference_id || row.order_id || `ref_${row.id}`,
          createdAt: row.created_at ? new Date(row.created_at).toISOString() : new Date().toISOString(),
        }));
      }
    } catch (err) {
      console.warn('PostgreSQL getPayments error, using fallback:', (err as any).message);
    }
  }
  return loadFallbackDatabase().payments;
}

export async function recordPayment(payment: PaymentRecord): Promise<PaymentRecord> {
  if (isPostgresConfigured()) {
    try {
      const id = payment.id || `pay-${Date.now()}`;
      await query(
        `INSERT INTO payments (
          id, order_id, customer_name, amount, method, status, transaction_ref, date
        ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
        ON CONFLICT (id) DO UPDATE SET
          status = EXCLUDED.status,
          transaction_ref = EXCLUDED.transaction_ref`,
        [
          id,
          payment.referenceId || null,
          payment.customerName,
          payment.amount,
          'Razorpay',
          payment.status,
          payment.razorpayPaymentId || payment.razorpayOrderId,
          payment.createdAt ? new Date(payment.createdAt) : new Date(),
        ]
      );
      payment.id = id;
      return payment;
    } catch (err) {
      console.warn('PostgreSQL recordPayment error, using fallback:', (err as any).message);
    }
  }

  const db = loadFallbackDatabase();
  payment.id = payment.id || `pay-${Date.now()}`;
  db.payments.unshift(payment);
  saveFallbackDatabase(db);
  return payment;
}

// ==========================================
// WORKER BOOKINGS
// ==========================================

export async function getBookings(): Promise<WorkerBooking[]> {
  if (isPostgresConfigured()) {
    try {
      const res = await query('SELECT * FROM worker_bookings ORDER BY created_at DESC');
      if (res.rows && res.rows.length > 0) {
        return res.rows.map((row: any) => ({
          id: row.id,
          workerId: row.worker_id,
          workerName: row.worker_name,
          workerSkill: row.worker_skill,
          workerPhoto: row.worker_photo,
          requirementType: row.requirement_type,
          numberOfWorkers: Number(row.number_of_workers || 1),
          date: row.date,
          timeSlot: row.time_slot,
          siteAddress: row.site_address,
          jobDescription: row.job_description,
          ratePerUnit: Number(row.rate_per_unit || 0),
          totalAmount: Number(row.total_amount || 0),
          status: row.status,
          paymentMethod: row.payment_method,
          paymentId: row.payment_id,
          paymentStatus: row.payment_status,
          trackingStep: Number(row.tracking_step || 1),
          createdAt: row.created_at ? new Date(row.created_at).toISOString() : new Date().toISOString(),
        }));
      }
    } catch (err) {
      console.warn('PostgreSQL getBookings error, using fallback:', (err as any).message);
    }
  }
  return loadFallbackDatabase().bookings;
}

export async function saveBooking(booking: WorkerBooking): Promise<WorkerBooking> {
  if (isPostgresConfigured()) {
    try {
      const id = booking.id || `wb-${Date.now()}`;
      await query(
        `INSERT INTO worker_bookings (
          id, worker_id, worker_name, worker_skill, worker_photo, requirement_type,
          number_of_workers, date, time_slot, site_address, job_description,
          rate_per_unit, total_amount, status, payment_method, payment_id,
          payment_status, tracking_step
        ) VALUES (
          $1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15, $16, $17, $18
        ) ON CONFLICT (id) DO UPDATE SET
          status = EXCLUDED.status,
          tracking_step = EXCLUDED.tracking_step,
          payment_status = EXCLUDED.payment_status`,
        [
          id,
          booking.workerId || null,
          booking.workerName,
          booking.workerSkill || '',
          booking.workerPhoto || '/assets/artisan_1.png',
          booking.requirementType || 'Per Day Basis',
          booking.numberOfWorkers || 1,
          booking.date,
          booking.timeSlot,
          booking.siteAddress,
          booking.jobDescription || '',
          booking.ratePerUnit || 0,
          booking.totalAmount || 0,
          booking.status || 'Accepted',
          booking.paymentMethod || 'Direct Artisan Discussion',
          booking.paymentId || null,
          booking.paymentStatus || 'Pending',
          booking.trackingStep || 1,
        ]
      );
      booking.id = id;
      return booking;
    } catch (err) {
      console.warn('PostgreSQL saveBooking error, using fallback:', (err as any).message);
    }
  }

  const db = loadFallbackDatabase();
  const index = db.bookings.findIndex((b) => b.id === booking.id);
  if (index >= 0) {
    db.bookings[index] = booking;
  } else {
    booking.id = booking.id || `wb-${Date.now()}`;
    db.bookings.unshift(booking);
  }
  saveFallbackDatabase(db);
  return booking;
}

// ==========================================
// SITE SETTINGS, AUDIT LOGS, COUPONS, ETC.
// ==========================================

export async function getSettings(): Promise<SiteSettings> {
  if (isPostgresConfigured()) {
    try {
      const res = await query('SELECT key, value FROM site_settings');
      if (res.rows && res.rows.length > 0) {
        const s: any = { ...INITIAL_SETTINGS };
        for (const row of res.rows) {
          s[row.key] = typeof row.value === 'string' ? JSON.parse(row.value) : row.value;
        }
        return s;
      }
    } catch (err) {
      console.warn('PostgreSQL getSettings error, using fallback:', (err as any).message);
    }
  }
  const db = await loadFallbackDatabaseAsync();
  return db.settings;
}

export async function updateSettings(settings: Partial<SiteSettings>): Promise<SiteSettings> {
  if (isPostgresConfigured()) {
    try {
      for (const [key, val] of Object.entries(settings)) {
        await query(
          `INSERT INTO site_settings (key, value, updated_at)
           VALUES ($1, $2, CURRENT_TIMESTAMP)
           ON CONFLICT (key) DO UPDATE SET
             value = EXCLUDED.value,
             updated_at = CURRENT_TIMESTAMP`,
          [key, JSON.stringify(val)]
        );
      }
      return await getSettings();
    } catch (err) {
      console.warn('PostgreSQL updateSettings error, using fallback:', (err as any).message);
    }
  }

  const db = await loadFallbackDatabaseAsync();
  db.settings = { ...db.settings, ...settings };
  await saveFallbackDatabaseAsync(db);
  return db.settings;
}

export async function getAuditLogs(): Promise<AuditLog[]> {
  if (isPostgresConfigured()) {
    try {
      const res = await query('SELECT * FROM audit_logs ORDER BY timestamp DESC LIMIT 100');
      if (res.rows && res.rows.length > 0) {
        return res.rows.map((row: any) => ({
          id: String(row.id),
          action: row.action,
          details: row.details,
          user: row.user_name,
          timestamp: row.timestamp ? new Date(row.timestamp).toISOString() : new Date().toISOString(),
        }));
      }
    } catch (err) {
      console.warn('PostgreSQL getAuditLogs error, using fallback:', (err as any).message);
    }
  }
  const db = await loadFallbackDatabaseAsync();
  return db.auditLogs;
}

export async function addAuditLog(action: string, details: string, user: string = 'Admin'): Promise<AuditLog> {
  const log: AuditLog = {
    id: `log-${Date.now()}`,
    action,
    details,
    user,
    timestamp: new Date().toISOString(),
  };

  if (isPostgresConfigured()) {
    try {
      await query(
        'INSERT INTO audit_logs (action, details, user_name) VALUES ($1, $2, $3)',
        [action, details, user]
      );
      return log;
    } catch (err) {
      console.warn('PostgreSQL addAuditLog error, using fallback:', (err as any).message);
    }
  }

  const db = await loadFallbackDatabaseAsync();
  db.auditLogs.unshift(log);
  db.auditLogs = db.auditLogs.slice(0, 200);
  await saveFallbackDatabaseAsync(db);
  return log;
}

export async function getHeroSlides(): Promise<HeroSlide[]> {
  return loadFallbackDatabase().heroSlides;
}

export async function saveHeroSlides(slides: HeroSlide[]): Promise<HeroSlide[]> {
  const db = loadFallbackDatabase();
  db.heroSlides = slides;
  saveFallbackDatabase(db);
  return db.heroSlides;
}

export async function getCategories(): Promise<HomeCategoryCard[]> {
  return loadFallbackDatabase().categories;
}

export async function saveCategories(categories: HomeCategoryCard[]): Promise<HomeCategoryCard[]> {
  const db = loadFallbackDatabase();
  db.categories = categories;
  saveFallbackDatabase(db);
  return db.categories;
}

export async function getProjects(): Promise<Project[]> {
  if (isPostgresConfigured()) {
    try {
      const res = await query('SELECT * FROM projects ORDER BY created_at DESC');
      if (res.rows && res.rows.length > 0) {
        return res.rows.map((r: any) => ({
          id: r.id,
          title: r.title,
          client: r.client,
          location: r.location,
          category: r.category,
          image: r.image,
          galleryImages: typeof r.gallery_images === 'string' ? JSON.parse(r.gallery_images) : (r.gallery_images || []),
          description: r.description,
          completionYear: r.completion_year,
          featured: Boolean(r.featured),
        }));
      }
    } catch (err) { }
  }
  return loadFallbackDatabase().projects;
}

export async function saveProject(project: Project): Promise<Project> {
  const db = loadFallbackDatabase();
  const index = db.projects.findIndex((p) => p.id === project.id);
  if (index >= 0) {
    db.projects[index] = project;
  } else {
    project.id = project.id || `proj-${Date.now()}`;
    db.projects.unshift(project);
  }
  saveFallbackDatabase(db);
  return project;
}

export async function deleteProject(projectId: string): Promise<boolean> {
  const db = loadFallbackDatabase();
  const init = db.projects.length;
  db.projects = db.projects.filter((p) => p.id !== projectId);
  if (db.projects.length !== init) {
    saveFallbackDatabase(db);
    return true;
  }
  return false;
}

export async function getGallery(): Promise<GalleryItem[]> {
  return loadFallbackDatabase().gallery;
}

export async function saveGalleryItem(item: GalleryItem): Promise<GalleryItem> {
  const db = loadFallbackDatabase();
  const index = db.gallery.findIndex((g) => g.id === item.id);
  if (index >= 0) {
    db.gallery[index] = item;
  } else {
    item.id = item.id || `gal-${Date.now()}`;
    db.gallery.unshift(item);
  }
  saveFallbackDatabase(db);
  return item;
}

export async function deleteGalleryItem(id: string): Promise<boolean> {
  const db = loadFallbackDatabase();
  const init = db.gallery.length;
  db.gallery = db.gallery.filter((g) => g.id !== id);
  if (db.gallery.length !== init) {
    saveFallbackDatabase(db);
    return true;
  }
  return false;
}

export async function getEnquiries(): Promise<Enquiry[]> {
  return loadFallbackDatabase().enquiries;
}

export async function addEnquiry(enquiry: Omit<Enquiry, 'id' | 'createdAt'>): Promise<Enquiry> {
  const db = loadFallbackDatabase();
  const newEnquiry: Enquiry = {
    ...enquiry,
    id: `enq-${Date.now()}`,
    createdAt: new Date().toISOString(),
  };
  db.enquiries.unshift(newEnquiry);
  saveFallbackDatabase(db);
  return newEnquiry;
}

export async function updateEnquiryStatus(
  enquiryId: string,
  status: Enquiry['status']
): Promise<Enquiry | null> {
  const db = loadFallbackDatabase();
  const enq = db.enquiries.find((e) => e.id === enquiryId);
  if (!enq) return null;
  enq.status = status;
  saveFallbackDatabase(db);
  return enq;
}

export async function deleteEnquiry(enquiryId: string): Promise<boolean> {
  const db = loadFallbackDatabase();
  const init = db.enquiries.length;
  db.enquiries = db.enquiries.filter((e) => e.id !== enquiryId);
  if (db.enquiries.length !== init) {
    saveFallbackDatabase(db);
    return true;
  }
  return false;
}

export async function getCoupons(): Promise<CouponOffer[]> {
  return loadFallbackDatabase().coupons;
}

export async function saveCoupon(coupon: CouponOffer): Promise<CouponOffer> {
  const db = loadFallbackDatabase();
  const index = db.coupons.findIndex((c) => c.id === coupon.id);
  if (index >= 0) {
    db.coupons[index] = coupon;
  } else {
    coupon.id = coupon.id || `cpn-${Date.now()}`;
    db.coupons.unshift(coupon);
  }
  saveFallbackDatabase(db);
  return coupon;
}

export async function deleteCoupon(id: string): Promise<boolean> {
  const db = loadFallbackDatabase();
  const init = db.coupons.length;
  db.coupons = db.coupons.filter((c) => c.id !== id);
  if (db.coupons.length !== init) {
    saveFallbackDatabase(db);
    return true;
  }
  return false;
}

export async function getSupportTickets(): Promise<SupportTicket[]> {
  return loadFallbackDatabase().supportTickets;
}

export async function updateSupportTicketStatus(
  id: string,
  status: SupportTicket['status']
): Promise<SupportTicket | null> {
  const db = loadFallbackDatabase();
  const ticket = db.supportTickets.find((t) => t.id === id);
  if (!ticket) return null;
  ticket.status = status;
  saveFallbackDatabase(db);
  return ticket;
}

export async function getWithdrawals(): Promise<WithdrawalRequest[]> {
  const db = await loadFallbackDatabaseAsync();
  return db.withdrawals || [];
}

export async function saveWithdrawal(withdrawal: WithdrawalRequest): Promise<WithdrawalRequest> {
  const db = await loadFallbackDatabaseAsync();
  if (!Array.isArray(db.withdrawals)) {
    db.withdrawals = [];
  }
  const index = db.withdrawals.findIndex((w) => w.id === withdrawal.id);
  if (index >= 0) {
    db.withdrawals[index] = withdrawal;
  } else {
    db.withdrawals.unshift(withdrawal);
  }
  await saveFallbackDatabaseAsync(db);
  return withdrawal;
}

export async function updateWithdrawalStatus(
  id: string,
  status: WithdrawalRequest['status'],
  updates?: Partial<WithdrawalRequest>
): Promise<WithdrawalRequest | null> {
  const db = await loadFallbackDatabaseAsync();
  const withdrawal = db.withdrawals.find((w) => w.id === id);
  if (!withdrawal) return null;
  withdrawal.status = status;
  if (updates?.paymentStatus !== undefined) withdrawal.paymentStatus = updates.paymentStatus;
  if (updates?.paidAmount !== undefined) withdrawal.paidAmount = updates.paidAmount;
  if (updates?.paymentDate !== undefined) withdrawal.paymentDate = updates.paymentDate;
  if (updates?.paymentMethod !== undefined) withdrawal.paymentMethod = updates.paymentMethod;
  if (updates?.paidByAdmin !== undefined) withdrawal.paidByAdmin = updates.paidByAdmin;
  if (updates?.screenshotUrl !== undefined) withdrawal.screenshotUrl = updates.screenshotUrl;
  if (updates?.screenshotUploadedAt !== undefined) withdrawal.screenshotUploadedAt = updates.screenshotUploadedAt;
  if (updates?.adminNotes !== undefined) withdrawal.adminNotes = updates.adminNotes;
  if (updates?.transactionId !== undefined) withdrawal.transactionId = updates.transactionId;
  withdrawal.updatedAt = new Date().toISOString();
  await saveFallbackDatabaseAsync(db);
  return withdrawal;
}

// ==========================================
// UNIFIED PLATFORM APPLICATIONS, USER ACCOUNTS, APPROVAL HISTORY & NOTIFICATIONS
// ==========================================

export async function getApplications(filter?: {
  applicantType?: 'vendor' | 'worker';
  status?: string;
}): Promise<PlatformApplication[]> {
  const db = await loadFallbackDatabaseAsync();
  let list = Array.isArray(db.applications) ? [...db.applications] : [];

  // Also synthesize any pending vendors/partners that were created directly via legacy endpoints
  const appIds = new Set(list.map((a) => a.id));
  for (const v of db.vendors || []) {
    if (!appIds.has(v.id) && (v.status === 'Pending' || v.kycStatus === 'Pending')) {
      list.push({
        id: v.id,
        applicantType: 'vendor',
        fullName: v.name,
        email: v.email || '',
        phone: v.phone || '',
        applicationData: {
          businessName: v.businessName,
          businessType: v.businessType,
          gstNumber: v.gstNumber,
          location: v.location,
          city: v.city,
          state: v.state,
        },
        documentUrls: v.kycDocUrl ? [v.kycDocUrl] : [],
        status: 'pending',
        createdAt: v.joinedDate || new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      });
    }
  }
  for (const p of db.partners || []) {
    if (!appIds.has(p.id) && (p.status === 'Pending' || !p.verified)) {
      list.push({
        id: p.id,
        applicantType: 'worker',
        fullName: p.name,
        email: p.email || '',
        phone: p.phone || '',
        applicationData: {
          category: p.category,
          skill: p.skill,
          city: p.city,
          serviceArea: p.serviceArea,
          experienceYears: p.experienceYears,
          ratePerDay: p.ratePerDay,
        },
        documentUrls: p.idProofUrl ? [p.idProofUrl] : [],
        status: 'pending',
        createdAt: p.createdAt || new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      });
    }
  }

  if (filter?.applicantType) {
    list = list.filter((a) => a.applicantType === filter.applicantType);
  }
  if (filter?.status && filter.status !== 'all') {
    list = list.filter((a) => a.status === filter.status);
  }
  return list.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
}

export async function getApplicationById(id: string): Promise<PlatformApplication | null> {
  const apps = await getApplications();
  return apps.find((a) => a.id === id) || null;
}

export async function saveApplication(app: PlatformApplication): Promise<PlatformApplication> {
  const db = await loadFallbackDatabaseAsync();
  if (!Array.isArray(db.applications)) db.applications = [];
  const idx = db.applications.findIndex((a) => a.id === app.id);
  if (idx >= 0) {
    db.applications[idx] = { ...app, updatedAt: new Date().toISOString() };
  } else {
    db.applications.unshift(app);
  }
  await saveFallbackDatabaseAsync(db);
  return app;
}

export async function updateApplicationStatus(
  id: string,
  status: PlatformApplication['status'],
  meta?: {
    approvedBy?: string;
    rejectionReason?: string;
    requestedChanges?: string;
  }
): Promise<PlatformApplication | null> {
  const db = await loadFallbackDatabaseAsync();
  if (!Array.isArray(db.applications)) db.applications = [];
  let app = db.applications.find((a) => a.id === id);

  if (!app) {
    const v = (db.vendors || []).find((x) => x.id === id);
    const p = (db.partners || []).find((x) => x.id === id);
    if (v) {
      app = {
        id: v.id,
        applicantType: 'vendor',
        fullName: v.name,
        email: v.email,
        phone: v.phone,
        applicationData: { businessName: v.businessName, gstNumber: v.gstNumber, city: v.city, location: v.location },
        documentUrls: v.kycDocUrl ? [v.kycDocUrl] : [],
        status: 'pending',
        createdAt: v.joinedDate || new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      };
      db.applications.unshift(app);
    } else if (p) {
      app = {
        id: p.id,
        applicantType: 'worker',
        fullName: p.name,
        email: p.email,
        phone: p.phone,
        applicationData: { category: p.category, skill: p.skill, city: p.city, experienceYears: p.experienceYears },
        documentUrls: p.idProofUrl ? [p.idProofUrl] : [],
        status: 'pending',
        createdAt: p.createdAt || new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      };
      db.applications.unshift(app);
    }
  }

  if (!app) return null;
  app.status = status;
  app.updatedAt = new Date().toISOString();
  if (status === 'approved') {
    app.approvedBy = meta?.approvedBy || 'Super Admin';
    app.approvedAt = new Date().toISOString();
    app.rejectionReason = undefined;
    app.requestedChanges = undefined;
  } else if (status === 'rejected') {
    app.rejectionReason = meta?.rejectionReason || 'Did not meet verification requirements.';
  } else if (status === 'changes_requested') {
    app.requestedChanges = meta?.requestedChanges || 'Please update your KYC details and resubmit.';
  }

  await saveFallbackDatabaseAsync(db);
  return app;
}

export async function getApprovalHistory(applicationId?: string): Promise<ApprovalHistoryRecord[]> {
  const db = await loadFallbackDatabaseAsync();
  const history = Array.isArray(db.approvalHistory) ? db.approvalHistory : [];
  if (applicationId) return history.filter((h) => h.applicationId === applicationId);
  return history;
}

export async function addApprovalHistory(record: Omit<ApprovalHistoryRecord, 'id' | 'createdAt'>): Promise<ApprovalHistoryRecord> {
  const db = await loadFallbackDatabaseAsync();
  if (!Array.isArray(db.approvalHistory)) db.approvalHistory = [];
  const item: ApprovalHistoryRecord = {
    ...record,
    id: `hist-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    createdAt: new Date().toISOString(),
  };
  db.approvalHistory.unshift(item);
  db.approvalHistory = db.approvalHistory.slice(0, 500);
  await saveFallbackDatabaseAsync(db);
  return item;
}

export async function getNotifications(filter?: {
  targetRole?: string;
  targetUserId?: string;
}): Promise<PlatformNotification[]> {
  const db = await loadFallbackDatabaseAsync();
  let list = Array.isArray(db.notifications) ? db.notifications : [];
  if (filter?.targetRole) {
    list = list.filter((n) => n.targetRole === filter.targetRole);
  }
  if (filter?.targetUserId) {
    list = list.filter((n) => !n.targetUserId || n.targetUserId === filter.targetUserId);
  }
  return list;
}

export async function addNotification(
  notif: Omit<PlatformNotification, 'id' | 'createdAt' | 'read'>
): Promise<PlatformNotification> {
  const db = await loadFallbackDatabaseAsync();
  if (!Array.isArray(db.notifications)) db.notifications = [];
  const item: PlatformNotification = {
    ...notif,
    id: `notif-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    read: false,
    createdAt: new Date().toISOString(),
  };
  db.notifications.unshift(item);
  db.notifications = db.notifications.slice(0, 200);
  await saveFallbackDatabaseAsync(db);
  return item;
}

export async function getUserAccounts(): Promise<UserAccountRecord[]> {
  const db = await loadFallbackDatabaseAsync();
  return Array.isArray(db.userAccounts) ? db.userAccounts : [];
}

export async function findUserAccountByIdentifier(
  identifier: string,
  role?: UserAccountRecord['role']
): Promise<UserAccountRecord | null> {
  const clean = identifier.trim().toLowerCase();
  const digits = clean.replace(/\D/g, '');
  const accounts = await getUserAccounts();
  return (
    accounts.find((acc) => {
      if (role && acc.role !== role) return false;
      const emailMatch = acc.email && acc.email.trim().toLowerCase() === clean;
      const phoneMatch = acc.phone && acc.phone.trim().toLowerCase() === clean;
      const digitsMatch =
        digits.length >= 10 &&
        acc.phone &&
        acc.phone.replace(/\D/g, '').endsWith(digits.slice(-10));
      return Boolean(emailMatch || phoneMatch || digitsMatch);
    }) || null
  );
}

export async function upsertUserAccount(account: UserAccountRecord): Promise<UserAccountRecord> {
  const db = await loadFallbackDatabaseAsync();
  if (!Array.isArray(db.userAccounts)) db.userAccounts = [];
  const idx = db.userAccounts.findIndex((a) => a.id === account.id);
  if (idx >= 0) {
    db.userAccounts[idx] = { ...account, updatedAt: new Date().toISOString() };
  } else {
    db.userAccounts.unshift(account);
  }
  await saveFallbackDatabaseAsync(db);
  return account;
}
