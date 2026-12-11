export type UserRole = 'CUSTOMER' | 'STAFF' | 'ADMIN';
export type MemberTier = 'BRONZE' | 'SILVER' | 'GOLD' | 'PLATINUM';
export type RfmSegment = 'NEW' | 'LOYAL' | 'AT_RISK' | 'DORMANT';
export type OrderStatus = 'RECEIVED' | 'PREPARING' | 'READY' | 'COMPLETED' | 'CANCELLED';
export type PaymentMethod = 'QRIS' | 'EWALLET' | 'BANK_TRANSFER' | 'CASH_AT_OUTLET';

export interface TierProgress {
  currentTier: MemberTier;
  nextTier: MemberTier | null;
  lifetimePoints: number;
  pointsToNextTier: number;
  progressPercent: number;
}

export interface UserPreference {
  id: string;
  userId: string;
  drinkType: 'KOPI' | 'NONKOPI' | 'KEDUANYA';
  sweetnessLevel: 'TANPA_GULA' | 'SEDIKIT_MANIS' | 'NORMAL' | 'EKSTRA_MANIS';
  favoriteCategory: 'KOPI_SUSU' | 'ESPRESSO' | 'SEDUH_MANUAL' | 'TEH' | 'COKELAT';
  cafeActivity: 'KERJA_DARI_KAFE' | 'BELAJAR' | 'KUMPUL_TEMAN' | 'BAWA_PULANG';
  favoriteTime: 'PAGI' | 'SIANG' | 'MALAM';
  iceLevel?: string | null;
  milkType?: string | null;
}

export interface Branch {
  id: string;
  code: string;
  branchName: string;
  shortName: string;
  address: string;
  city: string;
  openHours: string;
  isOpen: boolean;
  estimatedPrepMinutes: number;
  estimatedPrepRange: string;
  distanceKm?: number | null;
}

export interface MenuItem {
  id: string;
  sku: string;
  name: string;
  description: string;
  category: string;
  subCategory: string;
  badge: string | null;
  basePrice: number;
  largeSizeUpcharge: number;
  supportsHot: boolean;
  supportsIced: boolean;
  supportsSweetness: boolean;
  flavorTags: string;
  imageUrl: string | null;
  isAvailable: boolean;
  orderCount: number;
  matchScore?: number;
  matchBadge?: string;
}

export interface User {
  id: string;
  memberCode: string;
  memberQrCode: string;
  qrDataUrl?: string;
  referralCode: string;
  name: string;
  email: string;
  phone: string;
  avatarUrl?: string | null;
  role: UserRole;
  pointsBalance: number;
  lifetimePoints: number;
  memberTier: MemberTier;
  rfmSegment: RfmSegment;
  tierProgress: TierProgress;
  notifyOrderStatus?: boolean;
  notifyPromoRecommendation?: boolean;
  notifyCommunityNews?: boolean;
  preference?: UserPreference | null;
  preferredBranch?: Branch | null;
  staffBranch?: Branch | null;
  activeVouchersCount?: number;
  unreadNotificationsCount?: number;
  createdAt?: string;
}

export interface Voucher {
  id: string;
  promoCode: string;
  title: string;
  label: string;
  description: string;
  terms: string;
  rewardType: string;
  discountPercent?: number | null;
  maxDiscountAmount?: number | null;
  fixedDiscountAmount?: number | null;
  minOrderAmount: number;
  pointsRequired: number;
  validDaysAfterClaim: number;
  canRedeem?: boolean;
  shortfall?: number;
}

export interface UserVoucher {
  id: string;
  userId: string;
  voucherId: string;
  rewardCode: string;
  status: 'ACTIVE' | 'USED' | 'EXPIRED';
  redeemedAt: string;
  expiredAt: string;
  usedAt?: string | null;
  voucher: Voucher;
}

export interface CartItem {
  cartItemId: string;
  menu: MenuItem;
  quantity: number;
  temperature?: 'PANAS' | 'DINGIN';
  size: 'REGULER' | 'BESAR';
  sweetness?: 'TANPA_GULA' | 'SEDIKIT' | 'NORMAL' | 'EKSTRA';
  customNotes?: string;
}

export interface OrderItem {
  id: string;
  menuId: string;
  quantity: number;
  temperature?: string | null;
  size?: string | null;
  sweetness?: string | null;
  customNotes?: string | null;
  unitPrice: number;
  subtotal: number;
  menu: MenuItem;
}

export interface Order {
  id: string;
  orderNumber: string;
  userId?: string | null;
  branchId: string;
  branch: Branch;
  orderChannel: 'APP' | 'QR_TABLE' | 'POS';
  orderStatus: OrderStatus;
  paymentMethod: PaymentMethod;
  paymentProvider?: string | null;
  paymentStatus: 'PENDING' | 'PAID' | 'FAILED' | 'REFUNDED';
  paidAt?: string | null;
  subtotalAmount: number;
  voucherDiscountAmount: number;
  pointsRedeemed: number;
  pointsDiscountAmount: number;
  totalAmount: number;
  pointsEarned: number;
  estimatedReadyAt?: string | null;
  receivedAt: string;
  preparingAt?: string | null;
  readyAt?: string | null;
  completedAt?: string | null;
  createdAt: string;
  items: OrderItem[];
  review?: Review | null;
  complaints?: ComplaintTicket[];
  timeline?: Array<{
    step: number;
    key: string;
    label: string;
    timestamp: string | null;
    completed: boolean;
  }>;
}

export interface Review {
  id: string;
  orderId: string;
  overallRating: number;
  productQualityScore: number;
  serviceQualityScore: number;
  waitTimeScore: number;
  csatScore: number;
  cesScore: number;
  comment?: string | null;
  adminReply?: string | null;
  repliedAt?: string | null;
  createdAt: string;
  order?: { id: string; orderNumber: string; createdAt?: string };
  branch?: { id: string; shortName: string };
}

export interface ComplaintTicket {
  id: string;
  ticketNumber: string;
  orderId: string;
  category: string;
  description: string;
  status: 'SUBMITTED' | 'IN_PROGRESS' | 'RESOLVED';
  submittedAt: string;
  inProgressAt?: string | null;
  resolvedAt?: string | null;
  order?: { id: string; orderNumber: string };
  branch?: { id: string; shortName: string };
  messages: Array<{
    id: string;
    senderRole: string;
    senderName: string;
    message: string;
    createdAt: string;
  }>;
  timeline?: Array<{
    step: number;
    key: string;
    label: string;
    timestamp: string | null;
    completed: boolean;
  }>;
}

export interface AppNotification {
  id: string;
  category: 'ORDER_STATUS' | 'PROMO_RECOMMENDATION' | 'COMMUNITY_NEWS';
  title: string;
  body: string;
  isRead: boolean;
  actionUrl?: string | null;
  createdAt: string;
}
