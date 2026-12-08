export type UserRole = 'super_admin' | 'seller' | 'customer';

export type FulfillmentMode = 'zasa_managed' | 'seller_managed';

export type ListingSource = 'demo_catalog' | 'verified_seller';

export type SellerApprovalStatus =
  | 'pending_approval'
  | 'approved'
  | 'rejected'
  | 'suspended';

export type CoreCategorySlug =
  | 'grocery'
  | 'fashion'
  | 'electronics'
  | 'home-kitchen'
  | 'beauty'
  | 'sports-fitness'
  | 'mens-clothing'
  | 'womens-clothing'
  | 'kids-clothing'
  | 'footwear'
  | 'accessories'
  | 'winter-wear'
  | 'bags-accessories'
  | 'watches-jewellery'
  | 'books-stationery'
  | 'toys-games'
  | 'home-cleaning'
  | 'kitchen'
  | 'personal-care'
  | 'home-living'
  | 'mobile-accessories';

export type CategorySlug = CoreCategorySlug | (string & {});

export interface CategoryMeta {
  slug: CategorySlug;
  name: string;
  shortName: string;
  tagline: string;
  description: string;
  image: string;
  featuredSubcategories: string[];
}

export interface DemoSeller {
  id: string;
  storeName: string;
  legalName: string;
  city: string;
  rating: number;
  approvalStatus: SellerApprovalStatus;
  primaryFulfillment: FulfillmentMode;
  commissionRate: number; // configurable override; defaults to 0.10
  joinedYear: number;
}

export interface ProductSpec {
  label: string;
  value: string;
}

export interface Product {
  id: string;
  sku: string;
  title: string;
  brand: string;
  category: CategorySlug;
  subcategory: string;
  visualType: string;
  image: string;
  images: string[];
  price: number;
  mrp: number;
  discountPercent: number;
  rating: number;
  reviewCount: number;
  stock: number;
  sellerId: string;
  sellerName: string;
  fulfillmentMode: FulfillmentMode;
  deliveryEstimate: string;
  isTrending: boolean;
  isFeatured: boolean;
  isBestSeller: boolean;
  isNewArrival: boolean;
  isExclusiveDeal: boolean;
  isDailyDeal?: boolean;
  styleGroupKey?: string;
  salesCount: number;
  listingSource: ListingSource;
  isDemo: boolean;
  demoLabel: 'Demo Product' | 'Verified Seller Inventory';
  shortDescription: string;
  highlights: string[];
  variants: string[];
  sizes?: string[];
  colors?: string[];
  specs: ProductSpec[];
}

export interface SellerOfferComparisonItem {
  productId: string;
  sku: string;
  title: string;
  brand: string;
  sellerId: string;
  sellerName: string;
  sellerCity: string;
  sellerRating: number;
  price: number;
  mrp: number;
  discountPercent: number;
  stock: number;
  fulfillmentMode: FulfillmentMode;
  deliveryEstimate: string;
  rating: number;
  reviewCount: number;
  sizes: string[];
  colors: string[];
  listingSource: ListingSource;
}

export interface PromotionalBanner {
  id: string;
  slot: 'hero' | 'announcement' | 'editorial';
  kicker: string;
  title: string;
  subtitle: string;
  ctaLabel: string;
  ctaPath: string;
  image: string;
  discountText: string;
  isActive: boolean;
  displayOrder: number;
  updatedAt: string;
}

export interface NewsletterSubscriber {
  id: string;
  email: string;
  name: string;
  subscribedAt: string;
}

export interface BudgetCountsSummary {
  under49: number;
  under99: number;
  under199: number;
  under299: number;
  under499: number;
  under999: number;
}

export interface ProductFacets {
  brands: string[];
  subcategories: string[];
  sizes: string[];
  colors: string[];
  categoryCounts: Record<string, number>;
  sourceCounts: {
    demo_catalog: number;
    verified_seller: number;
  };
  budgetCounts?: BudgetCountsSummary;
  minPrice: number;
  maxPrice: number;
}

export interface ProductListResponse {
  total: number;
  page: number;
  limit: number;
  totalPages: number;
  products: Product[];
  facets: ProductFacets;
}

export interface StorefrontHighlights {
  trending: Product[];
  bestSellers: Product[];
  newArrivals: Product[];
  exclusiveDeals: Product[];
  dailyDeals?: Product[];
  dailyEssentials?: Product[];
  verifiedSellerItems: Product[];
  featuredBrands: Array<{ name: string; count: number; topCategory: string }>;
  budgetCounts?: BudgetCountsSummary;
}

export interface BulkValidationRowReport {
  row: number;
  sku: string;
  title: string;
  category: string;
  status: 'valid_new' | 'valid_update' | 'duplicate_in_file' | 'error';
  reason: string;
}

export interface BulkValidationPreviewResponse {
  totalRows: number;
  validNewCount: number;
  validUpdateCount: number;
  duplicateInFileCount: number;
  errorCount: number;
  rows: BulkValidationRowReport[];
  rowErrors: Array<{ row: number; sku: string; title: string; reason: string }>;
}

export interface SearchSuggestionResponse {
  query: string;
  products: Array<{
    id: string;
    sku: string;
    title: string;
    brand: string;
    category: CategorySlug;
    price: number;
    image: string;
    visualType: string;
    listingSource: ListingSource;
  }>;
  brands: string[];
  categories: Array<{ slug: string; name: string }>;
}

export interface CartItem {
  productId: string;
  quantity: number;
  selectedVariant: string;
}

export interface SubOrderPreview {
  subOrderId: string;
  sellerId: string;
  sellerName: string;
  fulfillmentMode: FulfillmentMode;
  fulfillmentLabel: string;
  deliveryEstimate: string;
  items: Array<{
    productId: string;
    title: string;
    sku: string;
    variant: string;
    quantity: number;
    unitPrice: number;
    lineTotal: number;
  }>;
  grossSubtotal: number;
  deliveryFee: number;
  commissionRate: number;
  platformCommission: number;
  netSellerPayout: number;
  buyerPayable: number;
}

export interface MultiSellerOrderPreview {
  previewId: string;
  defaultCommissionRate: number;
  appliedCommissionRate: number;
  subOrders: SubOrderPreview[];
  grandSubtotal: number;
  totalDeliveryFee: number;
  couponCode?: string;
  couponDiscount?: number;
  couponTitle?: string;
  couponError?: string;
  rewardPointsUsed?: number;
  rewardDiscount?: number;
  estimatedPointsEarned?: number;
  totalPlatformCommission: number;
  totalSellerPayout: number;
  grandTotal: number;
  paymentState: 'not_processed_demo_preview';
}

export interface RoleCapability {
  role: UserRole;
  label: string;
  summary: string;
  authRequirement: string;
  permissions: string[];
}

export type ProductApprovalStatus = 'pending_approval' | 'approved' | 'rejected';

export type OrderStatus =
  | 'placed'
  | 'processing'
  | 'shipped'
  | 'delivered'
  | 'cancelled'
  | 'returned';

export type DeliveryStatus =
  | 'awaiting_dispatch'
  | 'picked_up'
  | 'in_transit'
  | 'out_for_delivery'
  | 'delivered'
  | 'exception';

export type PaymentSettlementStatus =
  | 'pending_gateway'
  | 'captured'
  | 'failed'
  | 'cod_scheduled'
  | 'cod_collected'
  | 'settled_to_seller'
  | 'held_for_review'
  | 'refund_pending'
  | 'refunded'
  | 'voided';

export type PaymentMethodOption = 'cod_scheduled' | 'razorpay' | 'pending_gateway';

export type CodCollectionStatus =
  | 'pending_collection'
  | 'collected'
  | 'remitted_to_seller'
  | 'failed_delivery'
  | 'cancelled';

export type ReturnStatus = 'requested' | 'approved' | 'rejected' | 'received' | 'refunded';

export type RefundStatus = 'pending' | 'approved' | 'processed_manual' | 'failed';

export type CustomerAccountStatus = 'active' | 'suspended';

export interface InventoryMovementRecord {
  id: string;
  productId: string;
  sku: string;
  productTitle?: string;
  sellerId: string;
  delta: number;
  previousStock: number;
  newStock: number;
  reason: string;
  referenceId: string;
  actor: string;
  createdAt: string;
}

export interface LowStockProductItem {
  id: string;
  sku: string;
  title: string;
  category: string;
  sellerId: string;
  sellerName: string;
  stock: number;
  price: number;
  approvalStatus: ProductApprovalStatus;
}

export interface PaymentRecord {
  id: string;
  orderId: string;
  customerId: string | null;
  customerName?: string;
  customerEmail?: string;
  paymentMethod: string;
  paymentProvider: string;
  amount: number;
  amountPaise: number;
  currency: string;
  status: string;
  providerReference: string;
  razorpayOrderId: string;
  razorpayPaymentId: string;
  razorpaySignatureVerified: boolean;
  failureCode: string;
  failureReason: string;
  capturedAt: string;
  idempotencyKey: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface PaymentAttemptRecord {
  id: string;
  orderId: string;
  paymentId: string;
  customerId: string | null;
  customerEmail: string;
  provider: string;
  razorpayOrderId: string;
  razorpayPaymentId: string;
  amountPaise: number;
  currency: string;
  status: 'created' | 'attempted' | 'captured' | 'failed' | 'cancelled';
  failureCode: string;
  failureDescription: string;
  source: 'checkout' | 'verify' | 'webhook' | 'cancel_endpoint';
  createdAt: string;
  updatedAt: string;
}

export interface WebhookEventRecord {
  id: string;
  eventId: string;
  provider: string;
  eventType: string;
  razorpayOrderId: string;
  razorpayPaymentId: string;
  orderId: string;
  signatureVerified: boolean;
  processingStatus: 'processed' | 'duplicate_ignored' | 'ignored' | 'error';
  processingNote: string;
  payloadJson: string;
  receivedAt: string;
  processedAt: string;
}

export interface CodCollectionRecord {
  id: string;
  orderId: string;
  subOrderId: string;
  sellerId: string;
  sellerName: string;
  customerName: string;
  shippingCity: string;
  fulfillmentMode: FulfillmentMode;
  deliveryStatus: DeliveryStatus;
  expectedAmount: number;
  collectedAmount: number;
  collectionStatus: CodCollectionStatus;
  collectedBy: string;
  collectionReference: string;
  collectedAt: string;
  remittedAt: string;
  notes: string;
  updatedAt: string;
}

export interface ShipmentEvent {
  status: DeliveryStatus | 'cancelled';
  message: string;
  location?: string;
  timestamp: string;
}

export interface ShipmentRecord {
  id: string;
  subOrderId: string;
  orderId: string;
  sellerId: string;
  fulfillmentMode: FulfillmentMode;
  courierPartner: string;
  trackingCode: string;
  status: DeliveryStatus;
  events: ShipmentEvent[];
  shippedAt: string;
  deliveredAt: string;
  updatedAt: string;
}

export interface ReturnRequestRecord {
  id: string;
  orderId: string;
  subOrderId: string;
  customerId: string;
  customerName?: string;
  customerEmail?: string;
  sellerId: string;
  sellerName?: string;
  productId: string;
  productTitle: string;
  quantity: number;
  reason: string;
  details: string;
  refundAmount: number;
  status: ReturnStatus;
  resolutionNote: string;
  createdAt: string;
  updatedAt: string;
}

export interface RefundRecord {
  id: string;
  returnId: string | null;
  orderId: string;
  subOrderId: string;
  paymentId: string | null;
  customerId: string | null;
  sellerId: string;
  sellerName?: string;
  amount: number;
  commissionReversed: number;
  netSellerDeduction: number;
  status: RefundStatus;
  razorpayRefundId: string;
  gatewayStatus: 'manual_reconciled' | 'razorpay_processed' | 'razorpay_failed' | 'not_applicable';
  methodNote: string;
  processedBy: string;
  createdAt: string;
  updatedAt: string;
}

export interface AdminProfile {
  id: string;
  fullName: string;
  email: string;
  phone: string;
  title: string;
  role: 'super_admin';
  authSource: 'database' | 'env_passcode';
  createdAt: string;
  updatedAt: string;
}

export interface AdminSellerRecord {
  id: string;
  storeName: string;
  legalName: string;
  ownerName: string;
  email: string;
  phone: string;
  city: string;
  primaryCategory: string;
  taxId: string;
  rating: number;
  approvalStatus: SellerApprovalStatus;
  primaryFulfillment: FulfillmentMode;
  commissionRate: number | null; // null = inherit global default (10%)
  effectiveCommissionRate: number;
  notes: string;
  description?: string;
  logoUrl?: string;
  bannerUrl?: string;
  supportEmail?: string;
  returnPolicy?: string;
  payoutAccountLabel?: string;
  hasCredentials?: boolean;
  joinedYear: number;
  skuCount: number;
  approvedSkuCount: number;
  totalRevenue: number;
  totalCommission?: number;
  totalNetPayout?: number;
  orderCount?: number;
  createdAt: string;
  updatedAt: string;
}

export interface SellerAuthProfile {
  id: string;
  storeName: string;
  legalName: string;
  ownerName: string;
  email: string;
  phone: string;
  city: string;
  primaryCategory: string;
  taxId: string;
  rating: number;
  approvalStatus: SellerApprovalStatus;
  primaryFulfillment: FulfillmentMode;
  commissionRate: number | null;
  effectiveCommissionRate: number;
  notes: string;
  description: string;
  logoUrl: string;
  bannerUrl: string;
  supportEmail: string;
  returnPolicy: string;
  payoutAccountLabel: string;
  joinedYear: number;
  role: 'seller';
  createdAt: string;
  updatedAt: string;
}

export interface CommissionRecord {
  id: string;
  orderId: string;
  subOrderId: string;
  sellerId: string;
  sellerName: string;
  fulfillmentMode: FulfillmentMode;
  deliveryStatus: DeliveryStatus;
  grossAmount: number;
  commissionRate: number;
  commissionAmount: number;
  netPayout: number;
  settlementStatus: PaymentSettlementStatus;
  customerName: string;
  shippingCity: string;
  createdAt: string;
  updatedAt: string;
}

export interface SellerDashboardAnalytics {
  totalProducts: number;
  approvedProducts: number;
  pendingProducts: number;
  rejectedProducts: number;
  lowStockCount: number;
  totalOrders: number;
  totalUnitsSold: number;
  grossSales: number;
  totalCommission: number;
  netEarnings: number;
  settledEarnings: number;
  pendingEarnings: number;
  heldEarnings: number;
  codPendingAmount?: number;
  codCollectedAmount?: number;
  codRemittedAmount?: number;
  codPendingCount?: number;
  monthlySeries: Array<{
    month: string;
    orders: number;
    grossSales: number;
    commissionAmount: number;
    netEarnings: number;
  }>;
  categoryBreakdown: Array<{
    category: string;
    skuCount: number;
    totalStock: number;
    avgPrice: number;
  }>;
  topProducts: Array<{
    productId: string;
    title: string;
    sku: string;
    unitsSold: number;
    grossSales: number;
  }>;
}

export interface AdminCategoryRecord {
  slug: string;
  name: string;
  shortName: string;
  tagline: string;
  description: string;
  image: string;
  commissionRate: number | null;
  effectiveCommissionRate: number;
  isActive: boolean;
  displayOrder: number;
  featuredSubcategories: string[];
  productCount: number;
  updatedAt: string;
}

export interface AdminProductRecord extends Product {
  approvalStatus: ProductApprovalStatus;
  moderationNote: string;
  createdAt: string;
  updatedAt: string;
}

export interface AdminSubOrderRecord {
  subOrderId: string;
  orderId: string;
  sellerId: string;
  sellerName: string;
  fulfillmentMode: FulfillmentMode;
  deliveryStatus: DeliveryStatus;
  trackingCode: string;
  courierPartner: string;
  deliveryEstimate: string;
  grossSubtotal: number;
  deliveryFee: number;
  commissionRate: number;
  platformCommission: number;
  netSellerPayout: number;
  settlementStatus: PaymentSettlementStatus;
  items: Array<{
    productId: string;
    title: string;
    sku: string;
    variant: string;
    quantity: number;
    unitPrice: number;
    lineTotal: number;
  }>;
  updatedAt: string;
}

export interface AdminOrderRecord {
  orderId: string;
  customerId: string | null;
  customerName: string;
  customerEmail: string;
  shippingCity: string;
  shippingAddress: string;
  orderStatus: OrderStatus;
  paymentMethod: string;
  paymentState: string;
  grandSubtotal: number;
  totalDeliveryFee: number;
  couponCode?: string;
  couponDiscount?: number;
  rewardPointsUsed?: number;
  rewardDiscount?: number;
  rewardPointsEarned?: number;
  totalPlatformCommission: number;
  totalSellerPayout: number;
  grandTotal: number;
  createdAt: string;
  updatedAt: string;
  subOrders: AdminSubOrderRecord[];
  shippingPhone?: string;
  shippingPostalCode?: string;
  cancellationReason?: string;
  cancelledAt?: string;
}

export interface CustomerSubOrderRecord extends AdminSubOrderRecord {
  shipment: ShipmentRecord | null;
  codCollection?: CodCollectionRecord | null;
}

export interface CustomerOrderRecord {
  orderId: string;
  customerId: string | null;
  customerName: string;
  customerEmail: string;
  shippingCity: string;
  shippingAddress: string;
  shippingPhone: string;
  shippingPostalCode: string;
  orderStatus: OrderStatus;
  paymentMethod: string;
  paymentState: string;
  cancellationReason: string;
  cancelledAt: string;
  grandSubtotal: number;
  totalDeliveryFee: number;
  couponCode?: string;
  couponDiscount?: number;
  rewardPointsUsed?: number;
  rewardDiscount?: number;
  rewardPointsEarned?: number;
  totalPlatformCommission: number;
  totalSellerPayout: number;
  grandTotal: number;
  createdAt: string;
  updatedAt: string;
  payment: PaymentRecord | null;
  subOrders: CustomerSubOrderRecord[];
  returns: ReturnRequestRecord[];
  refunds: RefundRecord[];
}

export interface CustomerAddress {
  id: string;
  label: string;
  recipient: string;
  phone?: string;
  line1: string;
  line2?: string;
  city: string;
  state: string;
  postalCode: string;
  isDefault?: boolean;
}

export interface CustomerProfile {
  customerId: string;
  preferredDepartment: string;
  preferredFulfillment: FulfillmentMode | 'mixed';
  newsletterOptIn: boolean;
  deliveryNotes: string;
  bio: string;
  updatedAt: string;
}

export type ReviewModerationStatus = 'approved' | 'pending' | 'rejected';

export interface ProductReviewRecord {
  id: string;
  productId: string;
  productTitle?: string;
  productSku?: string;
  productImage?: string;
  customerId?: string;
  authorName: string;
  orderId: string | null;
  rating: number;
  title: string;
  comment: string;
  verifiedPurchase: boolean;
  moderationStatus: ReviewModerationStatus;
  moderationNote: string;
  helpfulCount: number;
  isOwnReview?: boolean;
  createdAt: string;
  updatedAt: string;
}

export type CustomerNotificationType = 'order' | 'payment' | 'refund' | 'account' | 'support' | 'reward';

export interface CustomerNotificationRecord {
  id: string;
  customerId: string;
  type: CustomerNotificationType;
  title: string;
  message: string;
  linkPath: string;
  isRead: boolean;
  createdAt: string;
}

export type CouponDiscountType = 'percent' | 'flat';

export interface CouponRecord {
  id: string;
  code: string;
  title: string;
  description: string;
  discountType: CouponDiscountType;
  discountValue: number;
  maxDiscount: number | null;
  minOrderAmount: number;
  applicableCategory: string;
  usageLimit: number | null;
  perCustomerLimit: number;
  usedCount: number;
  isActive: boolean;
  startsAt: string;
  expiresAt: string;
  createdBy: string;
  createdAt: string;
  updatedAt: string;
}

export interface CouponValidationResult {
  valid: boolean;
  code: string;
  discountAmount: number;
  coupon?: CouponRecord;
  error?: string;
}

export type LoyaltyTier = 'Bronze' | 'Silver' | 'Gold' | 'Privé';

export interface CustomerRewardsSummary {
  customerId: string;
  pointsBalance: number;
  lifetimeEarned: number;
  lifetimeRedeemed: number;
  tier: LoyaltyTier;
  nextTier: LoyaltyTier | null;
  pointsToNextTier: number;
  pointValueInr: number;
  updatedAt: string;
}

export type RewardTransactionType =
  | 'earn_order'
  | 'redeem_checkout'
  | 'reverse_cancel'
  | 'reverse_refund'
  | 'admin_adjustment';

export interface RewardTransactionRecord {
  id: string;
  customerId: string;
  orderId: string;
  type: RewardTransactionType;
  pointsDelta: number;
  balanceAfter: number;
  description: string;
  actor: string;
  createdAt: string;
}

export interface AdminRewardOverviewItem {
  customerId: string;
  customerName: string;
  customerEmail: string;
  pointsBalance: number;
  lifetimeEarned: number;
  lifetimeRedeemed: number;
  tier: LoyaltyTier;
  updatedAt: string;
}

export type SupportTicketStatus = 'open' | 'in_progress' | 'resolved' | 'closed';
export type SupportTicketCategory = 'order' | 'payment' | 'refund' | 'product' | 'account' | 'seller' | 'other';
export type SupportTicketPriority = 'normal' | 'high' | 'urgent';

export interface SupportTicketMessage {
  id: string;
  senderRole: 'customer' | 'super_admin';
  senderName: string;
  body: string;
  createdAt: string;
}

export interface SupportTicketRecord {
  id: string;
  ticketNumber: string;
  customerId: string;
  customerName: string;
  customerEmail?: string;
  orderId: string;
  category: SupportTicketCategory;
  subject: string;
  priority: SupportTicketPriority;
  status: SupportTicketStatus;
  messages: SupportTicketMessage[];
  assignedAdmin: string;
  createdAt: string;
  updatedAt: string;
}

export interface AdminCustomerRecord {
  id: string;
  fullName: string;
  email: string;
  phone: string;
  status: CustomerAccountStatus;
  emailVerified?: boolean;
  phoneVerified?: boolean;
  addressCount: number;
  orderCount: number;
  totalSpent: number;
  ticketCount?: number;
  reviewCount?: number;
  wishlistCount?: number;
  preferredDepartment?: string;
  createdAt: string;
}

export interface WebsiteSettings {
  siteName: string;
  ownerName: string;
  footerCredit: string;
  supportEmail: string;
  defaultCommissionRate: number;
  zasaFreeShippingThreshold: number;
  zasaShippingFee: number;
  sellerFreeShippingThreshold: number;
  sellerShippingFee: number;
  requireSellerApproval: boolean;
  requireProductApproval: boolean;
  maintenanceMode: boolean;
  updatedAt: string;
}

export interface AdminDashboardStats {
  totalProducts: number;
  approvedProducts: number;
  pendingProducts: number;
  rejectedProducts: number;
  demoCatalogProducts: number;
  verifiedSellerProducts: number;
  totalSellers: number;
  approvedSellers: number;
  pendingSellers: number;
  suspendedOrRejectedSellers: number;
  totalCategories: number;
  activeCategories: number;
  totalCustomers: number;
  totalOrders: number;
  totalSubOrders: number;
  zasaManagedSubOrders: number;
  sellerManagedSubOrders: number;
  grossMerchandiseValue: number;
  totalPlatformCommission: number;
  totalNetSellerPayout: number;
  settledPayouts: number;
  pendingPayouts: number;
  openInquiries: number;
  newsletterSubscribers: number;
  activeBanners: number;
  lowStockProducts: number;
  pendingReturns: number;
  pendingRefunds: number;
  cancelledOrders: number;
  totalRefundedAmount: number;
  capturedPaymentsCount: number;
  failedPaymentsCount: number;
  pendingCodCount: number;
  collectedCodAmount: number;
  pendingCodAmount: number;
  webhookEventsCount: number;
  pendingReviews?: number;
  openSupportTickets?: number;
  activeCoupons?: number;
  totalPointsIssued?: number;
}

export interface AdminAuditLog {
  id: string;
  adminEmail: string;
  action: string;
  targetType: string;
  targetId: string;
  details: string;
  createdAt: string;
}

export type RazorpayMode = 'unconfigured' | 'test' | 'live_locked' | 'live';

export interface PlatformReadiness {
  backendRuntime: 'express';
  firebaseConnected: boolean;
  databaseConnected: boolean;
  databaseEngine: 'sqlite';
  paymentGatewayConnected: boolean;
  razorpayConfigured: boolean;
  razorpayWebhookConfigured: boolean;
  razorpayMode: RazorpayMode;
  razorpayLiveEnabled: boolean;
  codEnabled: boolean;
  adminAuthConfigured: boolean;
  adminBootstrapRequired: boolean;
  adminEnvPasscodeActive: boolean;
  emailVerificationConfigured?: boolean;
  mobileOtpConfigured?: boolean;
  sessionMode: 'sqlite-persistent';
  defaultCommissionRate: number;
}

export const DEFAULT_COMMISSION_RATE = 0.1; // 10% configurable default platform commission

export const BRAND_INFO = {
  name: 'ZA-SA E-COMMERCE',
  owner: 'Zabiullah Alam',
  footerCredit: 'Powered by Zabiullah Alam',
  supportEmail: 'concierge@zasa-ecommerce.example',
  location: 'International Luxury Multi-Vendor Marketplace',
};

export const CATEGORIES: CategoryMeta[] = [
  {
    slug: 'grocery',
    name: 'Grocery & Gourmet Pantry',
    shortName: 'Grocery',
    tagline: 'Single-estate reserves, cold-pressed oils, saffron & artisanal pantry',
    description:
      'Provenance-verified reserves, cold-pressed Mediterranean and Indian oils, single-estate coffees, heirloom grains, and climate-controlled staples.',
    image: '/src/assets/images/lux_cat_grocery_1796524135510.jpg',
    featuredSubcategories: ['Oils & Condiments', 'Coffee & Tea', 'Dry Fruits & Grains', 'Honey & Sweeteners', 'Spices & Seasoning', 'Beverages'],
  },
  {
    slug: 'fashion',
    name: 'Fashion & Atelier',
    shortName: 'Fashion',
    tagline: 'Savile-inspired tailoring, heritage weaves, shirts, T-shirts, jeans & pants',
    description:
      'Hand-finished merino tailoring, long-staple Giza shirting, tees, denim jeans, tailored pants, Goodyear-welted footwear, and heirloom linens.',
    image: '/src/assets/images/lux_cat_fashion_1796524134922.jpg',
    featuredSubcategories: ['Shirts', 'T-Shirts', 'Jeans', 'Pants', 'Outerwear', 'Ethnic & Casual', 'Knitwear'],
  },
  {
    slug: 'electronics',
    name: 'Electronics, Mobiles & PCs',
    shortName: 'Electronics',
    tagline: 'Mobiles, laptops, desktop PCs, audiophile acoustics & precision tech',
    description:
      'Smartphones and tablets, OLED laptops, desktop PCs, studio headphones, 4K monitors, mechanical keyboards, printers, and GaN power hardware.',
    image: '/src/assets/images/lux_cat_electronics_1796524134394.jpg',
    featuredSubcategories: ['Mobiles', 'Laptops', 'PCs', 'Tablets', 'Audio & Headphones', 'Monitors', 'Keyboards & Mouse', 'Printers & Accessories'],
  },
  {
    slug: 'home-kitchen',
    name: 'Home, Kitchen, Decor & Furniture',
    shortName: 'Home & Kitchen',
    tagline: 'Cookware, kitchen appliances, furniture, home decor & architectural lighting',
    description:
      'Modular furniture, wall art and home decor, espresso and kitchen appliances, enameled cast iron cookware, luxury bedding, and opal brass lighting.',
    image: '/src/assets/images/cat_home_kitchen_showcase_1796521477057.jpg',
    featuredSubcategories: ['Kitchen', 'Home Decor', 'Furniture', 'Cookware & Appliances', 'Bedding & Bath', 'Lighting & Lamps', 'Wall Art & Clocks', 'Storage'],
  },
  {
    slug: 'beauty',
    name: 'Beauty & Apothecary',
    shortName: 'Beauty',
    tagline: 'Clinical actives, botanical elixirs, porcelain rituals & extrait fragrance',
    description:
      'Temperature-protected bio-ferment serums, five-ceramide barrier complexes, mineral UV shields, silk sleep accessories, and small-batch extraits.',
    image: '/src/assets/images/lux_cat_beauty_1796524134998.jpg',
    featuredSubcategories: ['Serums & Actives', 'Moisturizers & SPF', 'Cleansers & Toners', 'Hair & Body', 'Fragrance & Tools'],
  },
  {
    slug: 'sports-fitness',
    name: 'Sports & Performance Atelier',
    shortName: 'Sports & Fitness',
    tagline: 'Carbon court frames, brass-inlaid strength gear & endurance recovery',
    description:
      'Aerospace carbon-fiber rackets, precision-milled iron kettlebells, multi-sport telemetry wearables, percussive recovery tools, and studio mats.',
    image: '/src/assets/images/lux_cat_sports_1796524133598.jpg',
    featuredSubcategories: ['Strength & Conditioning', 'Court & Racquet Sports', 'Running & Endurance', 'Yoga & Mobility', 'Recovery & Hydration'],
  },
  {
    slug: 'mens-clothing',
    name: "Men's Fashion",
    shortName: "Men's",
    tagline: 'T-shirts, shirts, jeans, trousers, shorts, jackets, hoodies, kurtas & ethnic wear',
    description:
      'Complete menswear wardrobe from value everyday cotton T-shirts and slim jeans to office shirts, winter jackets, hoodies, kurtas, trousers, shorts, and ethnic wear.',
    image: '/src/assets/images/cat_mens_clothing_1796708107775.jpg',
    featuredSubcategories: [
      'T-Shirts',
      'Shirts',
      'Jeans',
      'Trousers',
      'Shorts',
      'Jackets',
      'Hoodies',
      'Kurtas',
      'Ethnic Wear',
      'Pants',
      'Tracksuits',
    ],
  },
  {
    slug: 'womens-clothing',
    name: "Women's Fashion",
    shortName: "Women's",
    tagline: 'Kurtis, sarees, suits, tops, dresses, jeans, leggings, nightwear & dupattas',
    description:
      'Versatile womenswear spanning daily cotton kurtis, festive silk sarees, salwar suits, contemporary tops and dresses, stretch leggings, jeans, nightwear, and dupattas.',
    image: '/src/assets/images/cat_womens_clothing_1796708108954.jpg',
    featuredSubcategories: [
      'Kurtis',
      'Sarees',
      'Suits',
      'Tops',
      'Dresses',
      'Jeans',
      'Leggings',
      'Nightwear',
      'Dupattas',
      'Ethnic Wear',
    ],
  },
  {
    slug: 'kids-clothing',
    name: 'Kids Fashion',
    shortName: "Kids'",
    tagline: 'Baby clothing, boys clothing, girls clothing, school wear & party wear',
    description:
      'Comfortable, durable clothing for babies, boys, and girls crafted for everyday play, school routines, party wear, and family celebrations.',
    image: '/src/assets/images/cat_kids_clothing_1796708110014.jpg',
    featuredSubcategories: [
      'Baby Clothing',
      'Boys Clothing',
      'Girls Clothing',
      'School Wear',
      'Party Wear',
      'Boys Casual & Tees',
      'Girls Dresses & Sets',
      'Ethnic & Festive',
    ],
  },
  {
    slug: 'footwear',
    name: 'Footwear',
    shortName: 'Footwear',
    tagline: 'Sneakers, sports shoes, formal shoes, sandals & daily slippers',
    description:
      'Multi-brand footwear spanning street sneakers, running sports shoes, formal leather shoes, comfortable sandals, and daily-wear slippers.',
    image: '/src/assets/images/cat_footwear_collection_1796708110846.jpg',
    featuredSubcategories: ['Sneakers', 'Sports Shoes', 'Formal Shoes', 'Sandals', 'Slippers', 'Shoes'],
  },
  {
    slug: 'accessories',
    name: 'Accessories',
    shortName: 'Accessories',
    tagline: 'Watches, bags, wallets, belts, sunglasses & everyday caps',
    description:
      'Curated everyday carry and wardrobe accessories including analog and digital watches, bags, stitched wallets, leather belts, UV sunglasses, and structured caps.',
    image: '/src/assets/images/cat_accessories_edit_1796721200397.jpg',
    featuredSubcategories: ['Watches', 'Bags', 'Wallets', 'Belts', 'Sunglasses', 'Caps'],
  },
  {
    slug: 'winter-wear',
    name: 'Winter Wear',
    shortName: 'Winter Wear',
    tagline: 'Sweaters, insulated jackets, heavyweight hoodies & thermal wear',
    description:
      'Cold-weather essentials spanning fine knit sweaters, tailored and puffer jackets, brushed fleece hoodies, and breathable thermal layers.',
    image: '/src/assets/images/cat_winter_wear_1796721200308.jpg',
    featuredSubcategories: ['Sweaters', 'Jackets', 'Hoodies', 'Thermal Wear'],
  },
  {
    slug: 'home-cleaning',
    name: 'Home Cleaning',
    shortName: 'Cleaning',
    tagline: 'Detergents, dishwash liquids, floor cleaners, mops & scrub brushes',
    description:
      'Daily household hygiene supplies covering laundry detergents, concentrated dishwash, surface and floor cleaners, spin mops, and natural bristle brushes.',
    image: '/src/assets/images/cat_home_cleaning_1796721200776.jpg',
    featuredSubcategories: ['Detergents', 'Dishwash', 'Floor Cleaners', 'Mops', 'Brushes'],
  },
  {
    slug: 'kitchen',
    name: 'Kitchen Essentials',
    shortName: 'Kitchen',
    tagline: 'Utensils, cookware, airtight storage containers, bottles & lunch boxes',
    description:
      'Practical kitchenware for daily cooking and prep: stainless steel utensils, tri-ply cookware, modular airtight storage containers, insulated bottles, and office lunch boxes.',
    image: '/src/assets/images/cat_home_kitchen_showcase_1796521477057.jpg',
    featuredSubcategories: ['Utensils', 'Cookware', 'Storage Containers', 'Bottles', 'Lunch Boxes'],
  },
  {
    slug: 'personal-care',
    name: 'Personal Care',
    shortName: 'Personal Care',
    tagline: 'Soaps, shampoos, toothpaste, bath towels, combs & daily skincare',
    description:
      'Everyday grooming and bath essentials spanning bathing soaps, nourishing shampoos, oral care toothpaste, plush cotton towels, wooden combs, and daily skincare.',
    image: '/src/assets/images/cat_personal_care_1796721200582.jpg',
    featuredSubcategories: ['Soaps', 'Shampoos', 'Toothpaste', 'Towels', 'Combs', 'Skincare'],
  },
  {
    slug: 'home-living',
    name: 'Home & Living',
    shortName: 'Home & Living',
    tagline: 'Bedsheets, pillows, window curtains, floor mats & home storage products',
    description:
      'Warm domestic textiles and room organizers including breathable cotton bedsheets, supportive pillows, blackout curtains, door and runner mats, and closet storage.',
    image: '/src/assets/images/cat_home_living_1796721201732.jpg',
    featuredSubcategories: ['Bedsheets', 'Pillows', 'Curtains', 'Mats', 'Storage Products'],
  },
  {
    slug: 'bags-accessories',
    name: 'Handbags, Backpacks & Wallets',
    shortName: 'Bags & Wallets',
    tagline: 'Structured handbags, laptop backpacks, everyday totes & stitched wallets',
    description:
      'Practical and refined carry essentials including college and office backpacks, women’s totes and sling handbags, travel duffels, and RFID wallets.',
    image: '/src/assets/images/cat_bags_wallets_1796708112209.jpg',
    featuredSubcategories: ['Handbags', 'Backpacks', 'Wallets', 'Sling & Tote Bags', 'Travel Bags'],
  },
  {
    slug: 'watches-jewellery',
    name: 'Watches & Jewellery',
    shortName: 'Watches & Jewellery',
    tagline: 'Analog & digital watches, fashion jewellery & occasion sets',
    description:
      'Curated timepieces, minimal jewellery sets, earrings, bracelets, and occasion accents across value and collector tiers.',
    image: '/src/assets/images/cat_watches_jewellery_1796708111619.jpg',
    featuredSubcategories: ['Watches', 'Jewellery', 'Earrings & Necklaces', 'Style Accessories'],
  },
  {
    slug: 'books-stationery',
    name: 'Stationery & Books',
    shortName: 'Stationery & Books',
    tagline: 'Notebooks, pens, pencils, school bags, art supplies & educational books',
    description:
      'School and office stationery alongside academic and leisure books: ruled notebooks, gel and fountain pens, sketching pencils, ergonomic school bags, and art supplies.',
    image: '/src/assets/images/cat_books_stationery_1796719919660.jpg',
    featuredSubcategories: ['Notebooks', 'Pens', 'Pencils', 'School Bags', 'Art Supplies', 'Books', 'Stationery'],
  },
  {
    slug: 'mobile-accessories',
    name: 'Mobile Accessories',
    shortName: 'Mobile Gear',
    tagline: 'Fast chargers, braided cables, phone covers, desk stands & earphones',
    description:
      'Reliable everyday smartphone essentials: GaN USB-C chargers, reinforced data cables, protective phone covers, adjustable aluminum desk stands, and wired or wireless earphones.',
    image: '/src/assets/images/cat_mobile_accessories_1796721200409.jpg',
    featuredSubcategories: ['Chargers', 'Cables', 'Phone Covers', 'Stands', 'Earphones'],
  },
  {
    slug: 'toys-games',
    name: 'Toys, Games & Baby',
    shortName: 'Toys & Games',
    tagline: 'Educational toys, wooden board games, puzzles, soft toys & baby essentials',
    description:
      'STEM building sets, family board games and puzzles, soft plush toys, outdoor play gear, and gentle everyday essentials for infants and toddlers.',
    image: '/src/assets/images/cat_toys_games_1796719920200.jpg',
    featuredSubcategories: ['Toys', 'Board Games & Puzzles', 'Educational Toys', 'Soft Toys', 'Outdoor Play', 'Baby Products'],
  },
];

export const BUDGET_PRICE_TIERS = [
  { maxPrice: 49, label: 'Under ₹49', tag: 'Daily Essentials' },
  { maxPrice: 99, label: 'Under ₹99', tag: 'Pocket Finds' },
  { maxPrice: 199, label: 'Under ₹199', tag: 'Value Wardrobe' },
  { maxPrice: 299, label: 'Under ₹299', tag: 'Everyday Picks' },
  { maxPrice: 499, label: 'Under ₹499', tag: 'Fashion & Carry' },
  { maxPrice: 999, label: 'Under ₹999', tag: 'Signature Edits' },
] as const;

export const HERO_BANNER_IMAGE = '/src/assets/images/lux_hero_atelier_1796524132640.jpg';

export const ROLE_ARCHITECTURE: RoleCapability[] = [
  {
    role: 'super_admin',
    label: 'Super Admin',
    summary:
      'Platform governance role owned by Zabiullah Alam controlling seller onboarding, catalog moderation, promotional campaigns, CSV bulk ops, and 10% commission reconciliation.',
    authRequirement:
      'Server-side ADMIN_EMAIL / ADMIN_PASSCODE or scrypt-hashed Super Admin claim verified on SQLite + signed HMAC Bearer tokens.',
    permissions: [
      'Approve, reject, or suspend seller applications and inspect store SKUs',
      'Moderate product listings, upload multi-image galleries, and bulk import/export CSV',
      'Configure default 10% commission rate, category overrides, and promotional banners',
      'Manage multi-seller orders across ZA-SA-managed and seller-managed fulfillment',
    ],
  },
  {
    role: 'seller',
    label: 'Seller',
    summary:
      'Verified maison or merchant partner managing authenticated SKUs, live warehouse stock, and direct or ZA-SA-managed global dispatch.',
    authRequirement:
      'Seller onboarding queued in SQLite; requires explicit Super Admin approval before listings go live on the storefront.',
    permissions: [
      'Apply as an independent partner selecting ZA-SA-managed or seller-managed delivery',
      'Distinguish live Verified Seller Inventory from labeled marketplace Demo Products',
      'Submit SKU listings with specifications, variants, and gallery media for approval',
      'Receive transparent sub-order payouts net of configurable 10% commission',
    ],
  },
  {
    role: 'customer',
    label: 'Customer',
    summary:
      'International shopper experience supporting multi-seller luxury discovery, side-by-side comparison, wishlists, mixed-delivery carts, and saved accounts.',
    authRequirement:
      'Persistent SQLite customer accounts with scrypt authentication, saved delivery addresses, and multi-seller order tracking.',
    permissions: [
      'Explore 1,000+ unique demo items alongside live Verified Seller Inventory across 6 departments',
      'Filter by price, rating, delivery mode, source, and compare up to 4 products side by side',
      'Save wishlists, browse recently viewed items, and build unified multi-seller carts',
      'Review itemized sub-order splits before payment gateway integration',
    ],
  },
];

export function formatINR(amount: number): string {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
  }).format(Math.round(amount));
}

export function calculateCommissionSplit(
  grossSubtotal: number,
  commissionRate: number = DEFAULT_COMMISSION_RATE,
  deliveryFee: number = 0,
) {
  const safeRate = Math.min(0.5, Math.max(0, Number.isFinite(commissionRate) ? commissionRate : DEFAULT_COMMISSION_RATE));
  const platformCommission = Math.round(grossSubtotal * safeRate);
  const netSellerPayout = Math.max(0, grossSubtotal - platformCommission);
  const buyerPayable = grossSubtotal + deliveryFee;

  return {
    commissionRate: safeRate,
    platformCommission,
    netSellerPayout,
    deliveryFee,
    buyerPayable,
  };
}
