export type ProductCategory =
  | 'All'
  | 'Marble'
  | 'Granite'
  | 'Tiles'
  | 'Quartz'
  | 'Natural Stone'
  | 'Bathroom Collection'
  | 'Kitchen Collection';

export interface Product {
  id: string;
  name: string;
  category: ProductCategory;
  pricePerSqFt: number;
  rating: number;
  reviewCount: number;
  stockStatus: 'In Stock' | 'Limited Stock' | 'Out of Stock' | 'Available on Request';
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
  published?: boolean;
  approvalStatus?: string;
  // Tile & category-specific specifications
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
}

export interface Worker {
  id: string;
  name: string;
  skill: string;
  category: string;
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
  phone: string;
  about: string;
  estimatedArrivalMin?: number;
}

export interface CartItem {
  product: Product;
  areaSqFt: number;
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
  paymentMethod: string;
  subtotal: number;
  deliveryCharges: number;
  totalAmount: number;
  status: string;
  createdAt: string;
  estimatedDelivery: string;
}

export interface WorkerBooking {
  id: string;
  workerId: string;
  workerName: string;
  workerSkill: string;
  workerPhoto: string;
  requirementType: 'Per Day' | 'Per Hour' | 'Project Based';
  numberOfWorkers: number;
  date: string;
  timeSlot: string;
  siteAddress: string;
  ratePerUnit: number;
  totalAmount: number;
  status: string;
  createdAt: string;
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

export type ActiveTab = 'home' | 'products' | 'workers' | 'orders' | 'notifications';

export type UserRole = 'customer' | 'vendor' | 'worker' | 'admin';
export type ApprovalStatus = 'approved' | 'pending' | 'rejected';

export interface AppUser {
  id: string;
  role: UserRole;
  name: string;
  emailOrPhone: string;
  password: string;
  status: ApprovalStatus;
  rejectionReason?: string;
  createdAt: string;
  address?: string;
  shopName?: string;
  gstNumber?: string;
  specialty?: string;
  experienceYears?: number;
  ratePerSqFt?: number;
  available?: boolean;
}

export type ModalScreen =
  | null
  | 'product-detail'
  | 'cart'
  | 'checkout'
  | 'book-worker'
  | 'menu';
