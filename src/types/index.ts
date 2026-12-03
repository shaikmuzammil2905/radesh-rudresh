export type ProductCategory = 
  | 'All' 
  | 'Marble' 
  | 'Granite' 
  | 'Tiles' 
  | 'Quartz' 
  | 'Natural Stone'
  | 'Bathroom Collection'
  | 'Kitchen Collection';

export type StockStatus = 'In Stock' | 'Limited Stock' | 'Out of Stock' | 'Available on Request';

export type ProductApprovalStatus =
  | 'Pending'
  | 'Under Review'
  | 'Approved'
  | 'Published'
  | 'Rejected'
  | 'Changes Requested';

export interface ProductPriceHistory {
  id: string;
  productId: string;
  prevVendorPrice?: number;
  newVendorPrice?: number;
  prevAdminFinalPrice?: number;
  newAdminFinalPrice?: number;
  changedBy: 'Admin' | 'Vendor';
  changedByName?: string;
  changeReason?: string;
  createdAt: string;
}

export interface Product {
  id: string;
  name: string;
  category: ProductCategory;
  pricePerSqFt: number; // Final selling price displayed to public customers
  adminFinalPrice?: number; // Explicit admin-set customer price
  vendorPrice?: number; // Original price quoted by vendor (hidden from public shoppers)
  vendorBasePrice?: number; // Backward compatibility alias
  rating: number;
  reviewCount: number;
  stockStatus: StockStatus;
  availableStockSqFt: number;
  vendorName: string;
  vendorLocation: string;
  type: string;
  finish: string;
  thickness: string;
  usage: string;
  description: string;
  image: string;
  galleryImages: string[];
  featured?: boolean;
  bestSeller?: boolean;
  commissionPercent?: number;
  commissionAmount?: number;
  vendorId?: string;
  approvalStatus?: ProductApprovalStatus;
  published?: boolean;
  adminFeedback?: string | null;
  submittedAt?: string | null;
  reviewedAt?: string | null;
  publishedAt?: string | null;
  updatedAt?: string | null;
  priceHistory?: ProductPriceHistory[];
  // Category-specific structured specifications (e.g., Tiles)
  companyBrand?: string;
  tileSize?: string;
  boxCoverageSqFt?: number;
  availableBoxes?: number;
  piecesPerBox?: number;
  tileType?: string;
  tileQuality?: string;
  material?: string;
  colorDesign?: string;
  shape?: string;
  application?: string[];
  totalPiecesInStock?: number;
  categorySpecs?: Record<string, string | number | string[]>;
}

export type WorkerCategory = 
  | 'Mason'
  | 'Tile Fitter'
  | 'Marble Fitter'
  | 'Marble Polisher'
  | 'Granite Fitter'
  | 'Painter'
  | 'Plumber'
  | 'Electrician'
  | 'Carpenter'
  | 'Labor / Helper'
  | 'Other Services';

export interface Worker {
  id: string;
  name: string;
  skill: string;
  category: WorkerCategory;
  ratePerDay: number;
  ratePerHour: number;
  rating: number;
  reviewCount: number;
  experienceYears: number;
  completedJobs: number;
  distanceKm: number;
  isOnline: boolean;
  isAvailableNow: boolean;
  photo: string;
  serviceArea: string;
  verified: boolean;
  portfolioImages: string[];
  phone: string;
  whatsapp?: string;
  about: string;
  estimatedArrivalMin?: number;
}

export type BookingStatus = 'Requested' | 'Accepted' | 'On the Way' | 'In Progress' | 'Completed' | 'Cancelled';

export interface WorkerBooking {
  id: string;
  workerId: string;
  workerName: string;
  workerSkill: string;
  workerPhoto: string;
  customerName?: string;
  customerPhone?: string;
  scheduledDate?: string;
  scheduledTimeSlot?: string;
  category?: WorkerCategory | string;
  requirementType: 'Per Day' | 'Per Hour' | 'Project Based';
  numberOfWorkers: number;
  date: string;
  timeSlot: string;
  siteAddress: string;
  jobDescription?: string;
  ratePerUnit: number;
  totalAmount: number;
  status: BookingStatus;
  createdAt: string;
  trackingStep?: number;
  paymentMethod?: string;
  paymentId?: string;
  paymentStatus?: 'Pending' | 'Paid' | 'Advance Paid';
}

export type OrderStatus =
  | 'Placed'
  | 'Order Confirmed'
  | 'Confirmed'
  | 'Order Processing'
  | 'Preparing'
  | 'Getting Packed'
  | 'Packed'
  | 'Ready for Pickup'
  | 'Picked Up'
  | 'Order Dispatched'
  | 'Dispatched'
  | 'In Transit'
  | 'Coming Soon'
  | 'Coming Tomorrow'
  | 'Coming Today'
  | 'Coming Today Evening'
  | 'Arriving in 2 Days'
  | 'Out for Delivery'
  | 'Delivered'
  | 'Cancelled';

export interface CartItem {
  product: Product;
  areaSqFt: number;
}

export interface OrderStatusHistoryItem {
  status: OrderStatus;
  timestamp: string;
  notes?: string;
  updatedBy?: string;
}

export interface PickupLocationInfo {
  name: string;
  address: string;
  phone: string;
  coordinates: [number, number]; // [lng, lat]
}

export interface DriverLiveLocation {
  latitude: number;
  longitude: number;
  accuracy?: number;
  updatedAt: string;
  active: boolean;
}

export interface ProductOrder {
  id: string;
  items: {
    product: Product;
    areaSqFt: number;
    subtotal: number;
  }[];
  siteAddress: string;
  contactName: string;
  contactPhone: string;
  customerName?: string;
  customerPhone?: string;
  customerEmail?: string;
  paymentMethod: 'UPI' | 'Credit/Debit Card' | 'Net Banking' | 'Cash on Delivery' | 'Razorpay Online';
  subtotal: number;
  deliveryCharges: number;
  totalAmount: number;
  status: OrderStatus;
  createdAt: string;
  estimatedDelivery: string;
  trackingStep?: number;
  paymentId?: string;
  paymentStatus?: 'Pending' | 'Paid' | 'Advance Paid';
  pickupLocation?: PickupLocationInfo;
  deliveryCoordinates?: [number, number]; // [lng, lat]
  scheduledDeliveryDate?: string;
  scheduledDeliveryWeekday?: string;
  scheduledDeliveryTime?: string;
  deliveryNotes?: string;
  statusHistory?: OrderStatusHistoryItem[];
  driverLocation?: DriverLiveLocation;
}

export interface Address {
  id: string;
  name: string;
  label: 'Home' | 'Site' | 'Office' | 'Warehouse';
  fullAddress: string;
  city: string;
  state: string;
  pincode: string;
  phone: string;
  isDefault?: boolean;
}

export interface AppNotification {
  id: string;
  title: string;
  message: string;
  type: 'order' | 'booking' | 'offer' | 'system';
  timestamp: string;
  read: boolean;
  referenceId?: string;
}

export interface HomeCategoryCard {
  id: ProductCategory;
  title: string;
  subtitle: string;
  image: string;
  itemCount: number;
  badge?: string;
}

export interface HeroSlide {
  id: string;
  title: string;
  subtitle: string;
  highlightText: string;
  ctaText: string;
  image: string;
  badge: string;
  targetCategory?: ProductCategory;
  targetScreen?: ActiveScreen;
}

export interface CustomerReview {
  id: string;
  authorName: string;
  authorRole: string;
  authorLocation: string;
  rating: number;
  date: string;
  comment: string;
  avatar: string;
  stoneUsed: string;
}

export interface Project {
  id: string;
  title: string;
  client: string;
  location: string;
  category: 'Commercial' | 'Residential' | 'Villa' | 'Hospitality';
  image: string;
  galleryImages: string[];
  description: string;
  completionYear: string;
  featured?: boolean;
}

export interface GalleryItem {
  id: string;
  title: string;
  category: string;
  image: string;
  description?: string;
  tags: string[];
}

export interface Enquiry {
  id: string;
  name: string;
  phone: string;
  email?: string;
  subject: string;
  message: string;
  status: 'New' | 'Contacted' | 'In Progress' | 'Converted' | 'Closed';
  notes?: string;
  createdAt: string;
}

export interface PaymentRecord {
  id: string;
  razorpayOrderId: string;
  razorpayPaymentId?: string;
  amount: number;
  currency: string;
  status: 'captured' | 'failed' | 'pending';
  customerName: string;
  customerPhone: string;
  referenceType: 'order' | 'booking';
  referenceId: string;
  createdAt: string;
}

export interface SiteSettings {
  companyName: string;
  subtitle: string;
  tagline: string;
  phone: string;
  whatsapp: string;
  email: string;
  address: string;
  gstNumber: string;
  googleMapsUrl: string;
  heroHeadline: string;
  heroSubheadline: string;
  socialLinks: {
    instagram: string;
    facebook: string;
    youtube: string;
    linkedin: string;
  };
  productSpecConfig?: ProductSpecConfig;
}

export interface ProductSpecConfig {
  tileBrands: string[];
  tileSizes: string[];
  tileTypes: string[];
  tileQualities: string[];
}

export interface AuditLog {
  id: string;
  action: string;
  details: string;
  user: string;
  timestamp: string;
}

export type PartnerType = 'Worker' | 'Rider';

export interface Partner {
  id: string;
  type: PartnerType;
  name: string;
  phone: string;
  email: string;
  password?: string;
  city: string;
  serviceArea: string;
  photo: string;
  idProofUrl?: string; // Stored in AWS S3
  verified: boolean;
  isOnline: boolean;
  status: 'Pending' | 'Approved' | 'Suspended';
  rating: number;
  completedJobs: number;
  totalEarnings: number;
  createdAt: string;

  // Worker specific
  category?: WorkerCategory;
  serviceCategory?: string;
  role?: string;
  dailyRate?: number;
  skill?: string;
  ratePerDay?: number;
  ratePerHour?: number;
  experienceYears?: number;
  about?: string;

  // Rider specific
  vehicleType?: 'Crane Truck' | 'Heavy Trailer' | 'Tata 407 Tempo' | 'Pickup Truck' | 'Electric Cargo';
  vehicleNumber?: string;
  drivingLicenseNumber?: string;
  maxCapacityTons?: number;
}

export interface Vendor {
  id: string;
  name: string;
  businessName: string;
  businessType: string;
  phone: string;
  email: string;
  location: string;
  city?: string;
  state?: string;
  gstNumber?: string;
  kycStatus: 'Verified' | 'Pending' | 'Rejected' | 'Approved';
  status: 'Active' | 'Pending' | 'Suspended' | 'Rejected';
  productsCount: number;
  totalSales: number;
  walletBalance: number;
  commissionRate: number; // e.g. 8%
  joinedDate: string;
  kycDocUrl?: string;
}

export interface Customer {
  id: string;
  name: string;
  phone: string;
  email: string;
  location: string;
  city?: string;
  state?: string;
  status: 'Active' | 'Blocked';
  totalOrders: number;
  totalSpent: number;
  totalBookings: number;
  joinedDate: string;
}

export interface CouponOffer {
  id: string;
  code: string;
  title?: string;
  discountType: 'Percentage' | 'Fixed';
  discountValue: number;
  discountPercent?: number;
  minOrder: number;
  minOrderAmount?: number;
  maxDiscount: number;
  status: 'Active' | 'Expired';
  active?: boolean;
  usageCount: number;
  usedCount?: number;
  validUntil: string;
  validTill?: string;
}

export interface SupportTicket {
  id: string;
  customerName: string;
  customerPhone: string;
  category: 'Order Issue' | 'Payment Issue' | 'Product Issue' | 'Worker Booking' | 'Refund' | 'General';
  subject: string;
  status: 'Open' | 'In Progress' | 'Resolved' | 'Closed';
  priority: 'High' | 'Medium' | 'Low';
  createdAt: string;
}

export type WithdrawalPaymentStatus =
  | 'Pending'
  | 'Payment Submitted'
  | 'Payment Processing'
  | 'Paid'
  | 'Payment Verified'
  | 'Approved'
  | 'Completed'
  | 'Failed'
  | 'Rejected';

export interface WithdrawalRequest {
  id: string;
  vendorId?: string;
  vendorPhone?: string;
  vendorEmail?: string;
  transactionId?: string;
  beneficiaryName: string;
  beneficiaryType: 'Vendor' | 'Worker';
  accountHolderName?: string;
  amount: number;
  paidAmount?: number;
  bankName: string;
  accountNumber: string;
  ifsc: string;
  paymentMethod?: string;
  paymentDate?: string;
  screenshotUrl?: string;
  screenshotUploadedAt?: string;
  paidByAdmin?: string;
  adminNotes?: string;
  status: WithdrawalPaymentStatus;
  paymentStatus?: 'Pending' | 'Processing' | 'Completed' | 'Failed' | 'Rejected';
  requestedAt: string;
  updatedAt?: string;
}

export type ActiveScreen = 
  | 'splash'
  | 'home'
  | 'products'
  | 'product-detail'
  | 'cart'
  | 'checkout'
  | 'worker-categories'
  | 'nearby-workers'
  | 'worker-profile'
  | 'book-worker'
  | 'booking-confirmation'
  | 'orders'
  | 'menu'
  | 'profile'
  | 'addresses'
  | 'notifications'
  | 'support';
