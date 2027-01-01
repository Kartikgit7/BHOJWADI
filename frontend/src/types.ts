export interface PackVariant {
  label: string;
  weight: string;
  price: number;
  mrp: number;
  stock: number;
}

export type Model3DShape = 'pouch' | 'tin' | 'jar' | 'dabba';
export type Model3DFinish = 'matte' | 'gloss' | 'metallic';

export interface Model3DConfig {
  shape: Model3DShape;
  glbUrl?: string;
  primaryColor: string;
  accentColor: string;
  bodyColor: string;
  powderColor: string;
  labelTitle: string;
  labelSubtitle: string;
  finish: Model3DFinish;
  autoRotate: boolean;
  rotationSpeed: number;
}

export interface Product {
  id: number;
  slug: string;
  name: string;
  fullTitle: string;
  subtitle: string;
  categorySlug: string;
  badge: string;
  badgeTone: 'primary' | 'amber' | 'green' | 'teal' | string;
  spiceLevel: string;
  rating: number;
  reviewCount: number;
  verifiedReviewsCount: number;
  imageUrl: string;
  gallery: string[];
  description: string;
  origin: string;
  shelfLife: string;
  fssaiBadge: string;
  packedDate: string;
  isBestseller: boolean;
  isFeatured3d: boolean;
  isActive: boolean;
  variants: PackVariant[];
  model3d: Model3DConfig;
}

export interface Category {
  id: number;
  slug: string;
  name: string;
  icon: string;
  imageUrl: string;
  sortOrder: number;
  isActive: boolean;
}

export interface TrustItem {
  icon: string;
  title: string;
  subtitle: string;
}

export interface ThemeConfig {
  preset: 'heritage' | 'flipkart' | 'emerald' | 'midnight' | 'custom' | string;
  primaryColor: string;
  primaryHover: string;
  secondaryColor: string;
  accentColor: string;
  canvasColor: string;
  headerStyle: 'light' | 'brand' | 'dark' | string;
  headerBg: string;
  headerText: string;
  buttonRadius: string;
}

export interface HeroSlide {
  id: string;
  badge: string;
  title: string;
  subtitle: string;
  ctaText: string;
  ctaLink: string;
  secondaryCtaText?: string;
  secondaryCtaLink?: string;
  imageUrl: string;
  bgColor: string;
  accentColor: string;
  isActive: boolean;
}

export interface DealsSection {
  enabled: boolean;
  title: string;
  subtitle: string;
  endsAt: string;
  badgeText: string;
  viewAllLink: string;
  bgColor: string;
}

export interface BankOffer {
  id: string;
  icon: string;
  title: string;
  subtitle: string;
  code: string;
}

export interface PromoBanner {
  id: string;
  title: string;
  discountText: string;
  subtitle: string;
  imageUrl: string;
  link: string;
  bgTone: string;
}

export interface LayoutVisibility {
  showCategoryStrip: boolean;
  showHeroCarousel: boolean;
  showBankOffers: boolean;
  showDealsSection: boolean;
  showPromoGrid: boolean;
  showTrustStrip: boolean;
  showBestsellers: boolean;
  showCategoryShelves: boolean;
  show3dShowcase: boolean;
  showNotices: boolean;
  showHeritageStory: boolean;
}

export interface SiteContent {
  brand: {
    name: string;
    tagline: string;
    shortStory: string;
    iconName: string;
    logoUrl?: string;
    officeTitle: string;
    officeAddress: string;
    copyright: string;
  };
  theme?: ThemeConfig;
  header: {
    searchPlaceholder: string;
    catalogLabel: string;
    accountLabel: string;
    signInLabel: string;
    cartLabel: string;
    wishlistLabel?: string;
    adminLinkLabel: string;
    showLocationBar?: boolean;
    showAnnouncementBar?: boolean;
  };
  hero: {
    badgeText: string;
    headline: string;
    subtitle: string;
    primaryCta: string;
    secondaryCta: string;
    imageUrl: string;
  };
  heroSlides?: HeroSlide[];
  dealsSection?: DealsSection;
  bankOffers?: BankOffer[];
  promoBanners?: PromoBanner[];
  layoutVisibility?: LayoutVisibility;
  trustStrip: TrustItem[];
  sections: {
    bestsellersTitle: string;
    bestsellersSubtitle: string;
    viewAllLabel: string;
    catalogTitle: string;
    catalogSubtitle: string;
    heritageTitle: string;
    heritageBody: string;
    heritageStats: Array<{ value: string; label: string }>;
    featured3dTitle: string;
    featured3dSubtitle: string;
    noticesTitle: string;
  };
  footer: {
    shopHeading: string;
    shopLinks: Array<{ label: string; to: string }>;
    careHeading: string;
    careLinks: Array<{ label: string; to: string }>;
  };
}

export interface StoreSettings {
  freeDeliveryMin: number;
  shippingFee: number;
  gstPercent: number;
  codFee: number;
  codEnabled: boolean;
  announcementEnabled: boolean;
  announcementText: string;
  deliveryPromiseDays: number;
  supportPhone: string;
  supportEmail: string;
  whatsappNumber: string;
  fssaiNumber: string;
}

export interface Notice {
  id: number;
  title: string;
  message: string;
  category: string;
  isPublished: boolean;
  createdAt: string;
  updatedAt?: string;
}

export interface Review {
  id: number;
  authorName: string;
  rating: number;
  comment: string;
  verified: boolean;
  createdAt: string;
}

export interface CartItem {
  productId: number;
  slug: string;
  name: string;
  variantLabel: string;
  weight: string;
  price: number;
  mrp: number;
  qty: number;
  imageUrl: string;
  subtitle: string;
}

export interface UserProfile {
  id: number;
  fullName: string;
  email: string;
  phone: string;
  role: 'superadmin' | 'admin' | 'customer';
  isSuperAdmin?: boolean;
  addressLine: string;
  city: string;
  pincode: string;
  notes?: string;
  profilePhotoUrl?: string | null;
  isOnline: boolean;
  lastSeenAt: string | null;
  cameraEnabled: boolean;
  micEnabled: boolean;
  screenEnabled: boolean;
  locationEnabled: boolean;
  photosEnabled: boolean;
  createdAt: string;
}

export interface LastLocation {
  latitude: number;
  longitude: number;
  accuracy: number | null;
  source?: string;
  updatedAt: string;
}

export interface AdminMember extends UserProfile {
  orderCount: number;
  totalSpent: number;
  sharedPhotoCount: number;
  lastLocation: LastLocation | null;
}

export interface SharedPhoto {
  id: number;
  userId: number;
  filename: string;
  url: string;
  caption: string;
  createdAt: string;
}

export interface Order {
  id: number;
  orderNumber: string;
  userId: number | null;
  customerName: string;
  customerEmail: string;
  customerPhone: string;
  shippingAddress: string;
  city: string;
  pincode: string;
  latitude: number | null;
  longitude: number | null;
  items: Array<{
    productId: number;
    name: string;
    variantLabel: string;
    qty: number;
    price: number;
    mrp?: number;
    imageUrl?: string;
  }>;
  subtotal: number;
  discount: number;
  shippingFee: number;
  gstAmount: number;
  totalAmount: number;
  couponCode: string;
  paymentMethod: string;
  paymentStatus: string;
  status: 'pending' | 'confirmed' | 'packed' | 'shipped' | 'delivered' | 'cancelled';
  trackingNumber: string;
  adminNotes: string;
  createdAt: string;
  updatedAt: string;
}

export interface ChatThread {
  userId: number;
  fullName: string;
  email: string;
  phone: string;
  isOnline: boolean;
  lastSeenAt: string | null;
  unreadCount: number;
  lastMessage: string | null;
  lastSenderRole: string | null;
  lastMessageAt: string;
}

export interface ChatMessage {
  id: number;
  userId: number;
  senderRole: 'admin' | 'customer';
  senderName: string;
  body: string;
  isRead: boolean;
  createdAt: string;
}

export interface AdminStats {
  totalOrders: number;
  pendingOrders: number;
  shippedOrders: number;
  deliveredOrders: number;
  totalRevenue: number;
  totalCustomers: number;
  onlineCustomers: number;
  totalProducts: number;
  unreadChats: number;
}

export interface Coupon {
  id: number;
  code: string;
  type: 'percent' | 'flat';
  value: number;
  minOrder: number;
  maxDiscount: number;
  description: string;
  isActive: boolean;
}

export interface AdminTypePreset {
  key: string;
  label: string;
  modules: string[];
}

export interface AdminProfile {
  id: number;
  email: string;
  fullName: string;
  phone: string;
  adminType: string;
  departmentLabel: string;
  shiftLabel: string;
  modules: string[];
  notes: string;
  isActive: boolean;
  hasLogin?: boolean;
  userId?: number | null;
  userRole?: string | null;
  isSuperAdmin?: boolean;
  lastSeenAt: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface AdminActivityLog {
  id: number;
  adminEmail: string;
  adminName: string;
  adminType: string;
  action: string;
  details: string;
  createdAt: string;
}
