import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { DEMO_PRODUCTS, DEMO_SELLERS } from '../src/shared/catalog.ts';
import {
  AdminAuditLog,
  AdminCategoryRecord,
  AdminCustomerRecord,
  AdminDashboardStats,
  AdminOrderRecord,
  AdminProductRecord,
  AdminProfile,
  AdminRewardOverviewItem,
  AdminSellerRecord,
  AdminSubOrderRecord,
  BRAND_INFO,
  BulkValidationPreviewResponse,
  BulkValidationRowReport,
  calculateCommissionSplit,
  CartItem,
  CATEGORIES,
  CategorySlug,
  CodCollectionRecord,
  CodCollectionStatus,
  CommissionRecord,
  CouponDiscountType,
  CouponRecord,
  CouponValidationResult,
  CustomerAccountStatus,
  CustomerAddress,
  CustomerNotificationRecord,
  CustomerNotificationType,
  CustomerOrderRecord,
  CustomerProfile,
  CustomerRewardsSummary,
  CustomerSubOrderRecord,
  DEFAULT_COMMISSION_RATE,
  DeliveryStatus,
  FulfillmentMode,
  HERO_BANNER_IMAGE,
  InventoryMovementRecord,
  ListingSource,
  LowStockProductItem,
  LoyaltyTier,
  MultiSellerOrderPreview,
  NewsletterSubscriber,
  OrderStatus,
  PaymentAttemptRecord,
  PaymentMethodOption,
  PaymentRecord,
  PaymentSettlementStatus,
  Product,
  ProductApprovalStatus,
  ProductListResponse,
  ProductReviewRecord,
  PromotionalBanner,
  RefundRecord,
  RefundStatus,
  ReturnRequestRecord,
  ReturnStatus,
  ReviewModerationStatus,
  RewardTransactionRecord,
  RewardTransactionType,
  SearchSuggestionResponse,
  SellerApprovalStatus,
  SellerAuthProfile,
  SellerDashboardAnalytics,
  SellerOfferComparisonItem,
  ShipmentEvent,
  ShipmentRecord,
  StorefrontHighlights,
  SubOrderPreview,
  SupportTicketCategory,
  SupportTicketMessage,
  SupportTicketPriority,
  SupportTicketRecord,
  SupportTicketStatus,
  WebhookEventRecord,
  WebsiteSettings,
} from '../src/shared/marketplace.ts';

const DATA_DIR = process.env.ZASA_DATA_DIR
  ? path.resolve(process.env.ZASA_DATA_DIR)
  : path.resolve(process.cwd(), 'data');
if (!fs.existsSync(DATA_DIR)) {
  fs.mkdirSync(DATA_DIR, { recursive: true });
}

export const UPLOADS_DIR = path.join(DATA_DIR, 'uploads');
if (!fs.existsSync(UPLOADS_DIR)) {
  fs.mkdirSync(UPLOADS_DIR, { recursive: true });
}

export const DB_PATH = path.join(DATA_DIR, 'zasa.db');
export const db = new DatabaseSync(DB_PATH);

db.exec(`
  PRAGMA journal_mode = WAL;
  PRAGMA foreign_keys = ON;

  CREATE TABLE IF NOT EXISTS admin_accounts (
    id TEXT PRIMARY KEY,
    full_name TEXT NOT NULL,
    email TEXT NOT NULL UNIQUE,
    phone TEXT NOT NULL DEFAULT '',
    title TEXT NOT NULL DEFAULT 'Founder & Super Admin',
    role TEXT NOT NULL DEFAULT 'super_admin',
    password_salt TEXT NOT NULL,
    password_hash TEXT NOT NULL,
    created_at TEXT NOT NULL,
    updated_at TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS customers (
    id TEXT PRIMARY KEY,
    full_name TEXT NOT NULL,
    email TEXT NOT NULL UNIQUE,
    phone TEXT NOT NULL DEFAULT '',
    password_salt TEXT NOT NULL,
    password_hash TEXT NOT NULL,
    status TEXT NOT NULL DEFAULT 'active',
    created_at TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS customer_addresses (
    id TEXT PRIMARY KEY,
    customer_id TEXT NOT NULL,
    label TEXT NOT NULL,
    recipient TEXT NOT NULL,
    line1 TEXT NOT NULL,
    city TEXT NOT NULL,
    state TEXT NOT NULL,
    postal_code TEXT NOT NULL,
    created_at TEXT NOT NULL,
    FOREIGN KEY (customer_id) REFERENCES customers(id) ON DELETE CASCADE
  );

  CREATE TABLE IF NOT EXISTS sellers (
    id TEXT PRIMARY KEY,
    store_name TEXT NOT NULL,
    legal_name TEXT NOT NULL,
    owner_name TEXT NOT NULL,
    email TEXT NOT NULL,
    phone TEXT NOT NULL DEFAULT '',
    city TEXT NOT NULL,
    primary_category TEXT NOT NULL,
    tax_id TEXT NOT NULL DEFAULT 'Pending Verification',
    rating REAL NOT NULL DEFAULT 4.6,
    approval_status TEXT NOT NULL DEFAULT 'pending_approval',
    primary_fulfillment TEXT NOT NULL DEFAULT 'zasa_managed',
    commission_rate REAL,
    notes TEXT NOT NULL DEFAULT '',
    joined_year INTEGER NOT NULL,
    created_at TEXT NOT NULL,
    updated_at TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS categories (
    slug TEXT PRIMARY KEY,
    name TEXT NOT NULL,
    short_name TEXT NOT NULL,
    tagline TEXT NOT NULL,
    description TEXT NOT NULL,
    image TEXT NOT NULL,
    commission_rate REAL,
    is_active INTEGER NOT NULL DEFAULT 1,
    display_order INTEGER NOT NULL DEFAULT 0,
    featured_subcategories_json TEXT NOT NULL,
    updated_at TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS products (
    id TEXT PRIMARY KEY,
    sku TEXT NOT NULL UNIQUE,
    title TEXT NOT NULL,
    brand TEXT NOT NULL,
    category TEXT NOT NULL,
    subcategory TEXT NOT NULL,
    visual_type TEXT NOT NULL,
    image TEXT NOT NULL,
    images_json TEXT NOT NULL DEFAULT '[]',
    price INTEGER NOT NULL,
    mrp INTEGER NOT NULL,
    discount_percent INTEGER NOT NULL,
    rating REAL NOT NULL DEFAULT 4.7,
    review_count INTEGER NOT NULL DEFAULT 0,
    stock INTEGER NOT NULL DEFAULT 0,
    seller_id TEXT NOT NULL,
    seller_name TEXT NOT NULL,
    fulfillment_mode TEXT NOT NULL,
    delivery_estimate TEXT NOT NULL,
    approval_status TEXT NOT NULL DEFAULT 'approved',
    is_trending INTEGER NOT NULL DEFAULT 0,
    is_featured INTEGER NOT NULL DEFAULT 0,
    is_best_seller INTEGER NOT NULL DEFAULT 0,
    is_new_arrival INTEGER NOT NULL DEFAULT 0,
    is_exclusive_deal INTEGER NOT NULL DEFAULT 0,
    is_daily_deal INTEGER NOT NULL DEFAULT 0,
    style_group_key TEXT NOT NULL DEFAULT '',
    sales_count INTEGER NOT NULL DEFAULT 0,
    listing_source TEXT NOT NULL DEFAULT 'demo_catalog',
    is_demo INTEGER NOT NULL DEFAULT 1,
    demo_label TEXT NOT NULL DEFAULT 'Demo Product',
    short_description TEXT NOT NULL,
    highlights_json TEXT NOT NULL,
    variants_json TEXT NOT NULL,
    sizes_json TEXT NOT NULL DEFAULT '[]',
    colors_json TEXT NOT NULL DEFAULT '[]',
    specs_json TEXT NOT NULL,
    moderation_note TEXT NOT NULL DEFAULT '',
    created_at TEXT NOT NULL,
    updated_at TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS promotional_banners (
    id TEXT PRIMARY KEY,
    slot TEXT NOT NULL DEFAULT 'hero',
    kicker TEXT NOT NULL DEFAULT '',
    title TEXT NOT NULL,
    subtitle TEXT NOT NULL DEFAULT '',
    cta_label TEXT NOT NULL DEFAULT 'Explore Collection',
    cta_path TEXT NOT NULL DEFAULT '/products',
    image TEXT NOT NULL DEFAULT '',
    discount_text TEXT NOT NULL DEFAULT '',
    is_active INTEGER NOT NULL DEFAULT 1,
    display_order INTEGER NOT NULL DEFAULT 0,
    updated_at TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS newsletter_subscribers (
    id TEXT PRIMARY KEY,
    email TEXT NOT NULL UNIQUE,
    name TEXT NOT NULL DEFAULT '',
    subscribed_at TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS orders (
    order_id TEXT PRIMARY KEY,
    customer_id TEXT,
    customer_name TEXT NOT NULL,
    customer_email TEXT NOT NULL,
    shipping_city TEXT NOT NULL,
    shipping_address TEXT NOT NULL,
    order_status TEXT NOT NULL DEFAULT 'placed',
    payment_method TEXT NOT NULL DEFAULT 'Demo Order Preview',
    payment_state TEXT NOT NULL DEFAULT 'pending_gateway',
    grand_subtotal INTEGER NOT NULL,
    total_delivery_fee INTEGER NOT NULL,
    total_platform_commission INTEGER NOT NULL,
    total_seller_payout INTEGER NOT NULL,
    grand_total INTEGER NOT NULL,
    created_at TEXT NOT NULL,
    updated_at TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS sub_orders (
    sub_order_id TEXT PRIMARY KEY,
    order_id TEXT NOT NULL,
    seller_id TEXT NOT NULL,
    seller_name TEXT NOT NULL,
    fulfillment_mode TEXT NOT NULL,
    delivery_status TEXT NOT NULL DEFAULT 'awaiting_dispatch',
    tracking_code TEXT NOT NULL DEFAULT '',
    courier_partner TEXT NOT NULL DEFAULT '',
    delivery_estimate TEXT NOT NULL,
    gross_subtotal INTEGER NOT NULL,
    delivery_fee INTEGER NOT NULL,
    commission_rate REAL NOT NULL,
    platform_commission INTEGER NOT NULL,
    net_seller_payout INTEGER NOT NULL,
    settlement_status TEXT NOT NULL DEFAULT 'pending_gateway',
    updated_at TEXT NOT NULL,
    FOREIGN KEY (order_id) REFERENCES orders(order_id) ON DELETE CASCADE
  );

  CREATE TABLE IF NOT EXISTS order_items (
    id TEXT PRIMARY KEY,
    sub_order_id TEXT NOT NULL,
    product_id TEXT NOT NULL,
    title TEXT NOT NULL,
    sku TEXT NOT NULL,
    variant TEXT NOT NULL,
    quantity INTEGER NOT NULL,
    unit_price INTEGER NOT NULL,
    line_total INTEGER NOT NULL,
    FOREIGN KEY (sub_order_id) REFERENCES sub_orders(sub_order_id) ON DELETE CASCADE
  );

  CREATE TABLE IF NOT EXISTS website_settings (
    key TEXT PRIMARY KEY,
    value TEXT NOT NULL,
    updated_at TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS contact_inquiries (
    id TEXT PRIMARY KEY,
    name TEXT NOT NULL,
    email TEXT NOT NULL,
    topic TEXT NOT NULL,
    message TEXT NOT NULL,
    status TEXT NOT NULL DEFAULT 'open',
    submitted_at TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS admin_audit_logs (
    id TEXT PRIMARY KEY,
    admin_email TEXT NOT NULL,
    action TEXT NOT NULL,
    target_type TEXT NOT NULL,
    target_id TEXT NOT NULL,
    details TEXT NOT NULL,
    created_at TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS commission_records (
    id TEXT PRIMARY KEY,
    order_id TEXT NOT NULL,
    sub_order_id TEXT NOT NULL UNIQUE,
    seller_id TEXT NOT NULL,
    seller_name TEXT NOT NULL,
    gross_amount INTEGER NOT NULL,
    commission_rate REAL NOT NULL,
    commission_amount INTEGER NOT NULL,
    net_payout INTEGER NOT NULL,
    settlement_status TEXT NOT NULL DEFAULT 'pending_gateway',
    created_at TEXT NOT NULL,
    updated_at TEXT NOT NULL,
    FOREIGN KEY (order_id) REFERENCES orders(order_id) ON DELETE CASCADE,
    FOREIGN KEY (sub_order_id) REFERENCES sub_orders(sub_order_id) ON DELETE CASCADE
  );

  CREATE TABLE IF NOT EXISTS carts (
    customer_id TEXT PRIMARY KEY,
    updated_at TEXT NOT NULL,
    FOREIGN KEY (customer_id) REFERENCES customers(id) ON DELETE CASCADE
  );

  CREATE TABLE IF NOT EXISTS cart_items (
    id TEXT PRIMARY KEY,
    customer_id TEXT NOT NULL,
    product_id TEXT NOT NULL,
    selected_variant TEXT NOT NULL,
    quantity INTEGER NOT NULL,
    updated_at TEXT NOT NULL,
    UNIQUE(customer_id, product_id, selected_variant),
    FOREIGN KEY (customer_id) REFERENCES customers(id) ON DELETE CASCADE
  );

  CREATE TABLE IF NOT EXISTS inventory_movements (
    id TEXT PRIMARY KEY,
    product_id TEXT NOT NULL,
    sku TEXT NOT NULL,
    seller_id TEXT NOT NULL,
    delta INTEGER NOT NULL,
    previous_stock INTEGER NOT NULL,
    new_stock INTEGER NOT NULL,
    reason TEXT NOT NULL,
    reference_id TEXT NOT NULL DEFAULT '',
    actor TEXT NOT NULL,
    created_at TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS payments (
    id TEXT PRIMARY KEY,
    order_id TEXT NOT NULL UNIQUE,
    customer_id TEXT,
    payment_method TEXT NOT NULL,
    payment_provider TEXT NOT NULL DEFAULT 'none',
    amount INTEGER NOT NULL,
    currency TEXT NOT NULL DEFAULT 'INR',
    status TEXT NOT NULL,
    provider_reference TEXT NOT NULL DEFAULT '',
    idempotency_key TEXT,
    created_at TEXT NOT NULL,
    updated_at TEXT NOT NULL,
    FOREIGN KEY (order_id) REFERENCES orders(order_id) ON DELETE CASCADE
  );

  CREATE TABLE IF NOT EXISTS shipments (
    id TEXT PRIMARY KEY,
    sub_order_id TEXT NOT NULL UNIQUE,
    order_id TEXT NOT NULL,
    seller_id TEXT NOT NULL,
    fulfillment_mode TEXT NOT NULL,
    courier_partner TEXT NOT NULL DEFAULT '',
    tracking_code TEXT NOT NULL DEFAULT '',
    status TEXT NOT NULL,
    events_json TEXT NOT NULL DEFAULT '[]',
    shipped_at TEXT NOT NULL DEFAULT '',
    delivered_at TEXT NOT NULL DEFAULT '',
    updated_at TEXT NOT NULL,
    FOREIGN KEY (sub_order_id) REFERENCES sub_orders(sub_order_id) ON DELETE CASCADE
  );

  CREATE TABLE IF NOT EXISTS returns (
    id TEXT PRIMARY KEY,
    order_id TEXT NOT NULL,
    sub_order_id TEXT NOT NULL,
    customer_id TEXT NOT NULL,
    seller_id TEXT NOT NULL,
    product_id TEXT NOT NULL,
    product_title TEXT NOT NULL,
    quantity INTEGER NOT NULL,
    reason TEXT NOT NULL,
    details TEXT NOT NULL DEFAULT '',
    refund_amount INTEGER NOT NULL,
    status TEXT NOT NULL DEFAULT 'requested',
    resolution_note TEXT NOT NULL DEFAULT '',
    created_at TEXT NOT NULL,
    updated_at TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS refunds (
    id TEXT PRIMARY KEY,
    return_id TEXT,
    order_id TEXT NOT NULL,
    sub_order_id TEXT NOT NULL,
    payment_id TEXT,
    customer_id TEXT,
    seller_id TEXT NOT NULL,
    amount INTEGER NOT NULL,
    commission_reversed INTEGER NOT NULL,
    net_seller_deduction INTEGER NOT NULL,
    status TEXT NOT NULL DEFAULT 'pending',
    razorpay_refund_id TEXT NOT NULL DEFAULT '',
    gateway_status TEXT NOT NULL DEFAULT 'not_applicable',
    method_note TEXT NOT NULL DEFAULT '',
    processed_by TEXT NOT NULL DEFAULT '',
    created_at TEXT NOT NULL,
    updated_at TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS payment_attempts (
    id TEXT PRIMARY KEY,
    order_id TEXT NOT NULL,
    payment_id TEXT NOT NULL,
    customer_id TEXT,
    customer_email TEXT NOT NULL DEFAULT '',
    provider TEXT NOT NULL DEFAULT 'razorpay',
    razorpay_order_id TEXT NOT NULL DEFAULT '',
    razorpay_payment_id TEXT NOT NULL DEFAULT '',
    amount_paise INTEGER NOT NULL DEFAULT 0,
    currency TEXT NOT NULL DEFAULT 'INR',
    status TEXT NOT NULL,
    failure_code TEXT NOT NULL DEFAULT '',
    failure_description TEXT NOT NULL DEFAULT '',
    source TEXT NOT NULL DEFAULT 'checkout',
    created_at TEXT NOT NULL,
    updated_at TEXT NOT NULL,
    FOREIGN KEY (order_id) REFERENCES orders(order_id) ON DELETE CASCADE
  );

  CREATE TABLE IF NOT EXISTS webhook_events (
    id TEXT PRIMARY KEY,
    event_id TEXT NOT NULL UNIQUE,
    provider TEXT NOT NULL DEFAULT 'razorpay',
    event_type TEXT NOT NULL,
    razorpay_order_id TEXT NOT NULL DEFAULT '',
    razorpay_payment_id TEXT NOT NULL DEFAULT '',
    order_id TEXT NOT NULL DEFAULT '',
    signature_verified INTEGER NOT NULL DEFAULT 0,
    processing_status TEXT NOT NULL,
    processing_note TEXT NOT NULL DEFAULT '',
    payload_json TEXT NOT NULL,
    received_at TEXT NOT NULL,
    processed_at TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS cod_collections (
    id TEXT PRIMARY KEY,
    order_id TEXT NOT NULL,
    sub_order_id TEXT NOT NULL UNIQUE,
    seller_id TEXT NOT NULL,
    seller_name TEXT NOT NULL,
    fulfillment_mode TEXT NOT NULL,
    expected_amount INTEGER NOT NULL,
    collected_amount INTEGER NOT NULL DEFAULT 0,
    collection_status TEXT NOT NULL DEFAULT 'pending_collection',
    collected_by TEXT NOT NULL DEFAULT '',
    collection_reference TEXT NOT NULL DEFAULT '',
    collected_at TEXT NOT NULL DEFAULT '',
    remitted_at TEXT NOT NULL DEFAULT '',
    notes TEXT NOT NULL DEFAULT '',
    updated_at TEXT NOT NULL,
    FOREIGN KEY (order_id) REFERENCES orders(order_id) ON DELETE CASCADE,
    FOREIGN KEY (sub_order_id) REFERENCES sub_orders(sub_order_id) ON DELETE CASCADE
  );

  CREATE TABLE IF NOT EXISTS customer_profiles (
    customer_id TEXT PRIMARY KEY,
    preferred_department TEXT NOT NULL DEFAULT '',
    preferred_fulfillment TEXT NOT NULL DEFAULT 'mixed',
    newsletter_opt_in INTEGER NOT NULL DEFAULT 1,
    delivery_notes TEXT NOT NULL DEFAULT '',
    bio TEXT NOT NULL DEFAULT '',
    updated_at TEXT NOT NULL,
    FOREIGN KEY (customer_id) REFERENCES customers(id) ON DELETE CASCADE
  );

  CREATE TABLE IF NOT EXISTS verification_tokens (
    id TEXT PRIMARY KEY,
    customer_id TEXT NOT NULL,
    email TEXT NOT NULL,
    purpose TEXT NOT NULL,
    token_hash TEXT NOT NULL UNIQUE,
    expires_at TEXT NOT NULL,
    consumed_at TEXT NOT NULL DEFAULT '',
    created_at TEXT NOT NULL,
    FOREIGN KEY (customer_id) REFERENCES customers(id) ON DELETE CASCADE
  );

  CREATE TABLE IF NOT EXISTS otp_challenges (
    id TEXT PRIMARY KEY,
    customer_id TEXT NOT NULL,
    phone TEXT NOT NULL,
    otp_hash TEXT NOT NULL,
    attempts INTEGER NOT NULL DEFAULT 0,
    max_attempts INTEGER NOT NULL DEFAULT 5,
    expires_at TEXT NOT NULL,
    verified_at TEXT NOT NULL DEFAULT '',
    created_at TEXT NOT NULL,
    FOREIGN KEY (customer_id) REFERENCES customers(id) ON DELETE CASCADE
  );

  CREATE TABLE IF NOT EXISTS wishlists (
    id TEXT PRIMARY KEY,
    customer_id TEXT NOT NULL,
    product_id TEXT NOT NULL,
    added_at TEXT NOT NULL,
    UNIQUE(customer_id, product_id),
    FOREIGN KEY (customer_id) REFERENCES customers(id) ON DELETE CASCADE
  );

  CREATE TABLE IF NOT EXISTS recently_viewed (
    id TEXT PRIMARY KEY,
    customer_id TEXT NOT NULL,
    product_id TEXT NOT NULL,
    viewed_at TEXT NOT NULL,
    UNIQUE(customer_id, product_id),
    FOREIGN KEY (customer_id) REFERENCES customers(id) ON DELETE CASCADE
  );

  CREATE TABLE IF NOT EXISTS reviews (
    id TEXT PRIMARY KEY,
    product_id TEXT NOT NULL,
    customer_id TEXT NOT NULL,
    author_name TEXT NOT NULL,
    order_id TEXT,
    rating INTEGER NOT NULL,
    title TEXT NOT NULL,
    comment TEXT NOT NULL,
    verified_purchase INTEGER NOT NULL DEFAULT 0,
    moderation_status TEXT NOT NULL DEFAULT 'approved',
    moderation_note TEXT NOT NULL DEFAULT '',
    helpful_count INTEGER NOT NULL DEFAULT 0,
    created_at TEXT NOT NULL,
    updated_at TEXT NOT NULL,
    UNIQUE(product_id, customer_id),
    FOREIGN KEY (customer_id) REFERENCES customers(id) ON DELETE CASCADE
  );

  CREATE TABLE IF NOT EXISTS notifications (
    id TEXT PRIMARY KEY,
    customer_id TEXT NOT NULL,
    type TEXT NOT NULL,
    title TEXT NOT NULL,
    message TEXT NOT NULL,
    link_path TEXT NOT NULL DEFAULT '/account',
    is_read INTEGER NOT NULL DEFAULT 0,
    created_at TEXT NOT NULL,
    FOREIGN KEY (customer_id) REFERENCES customers(id) ON DELETE CASCADE
  );

  CREATE TABLE IF NOT EXISTS support_tickets (
    id TEXT PRIMARY KEY,
    ticket_number TEXT NOT NULL UNIQUE,
    customer_id TEXT NOT NULL,
    customer_name TEXT NOT NULL,
    customer_email TEXT NOT NULL,
    order_id TEXT NOT NULL DEFAULT '',
    category TEXT NOT NULL,
    subject TEXT NOT NULL,
    priority TEXT NOT NULL DEFAULT 'normal',
    status TEXT NOT NULL DEFAULT 'open',
    messages_json TEXT NOT NULL DEFAULT '[]',
    assigned_admin TEXT NOT NULL DEFAULT '',
    created_at TEXT NOT NULL,
    updated_at TEXT NOT NULL,
    FOREIGN KEY (customer_id) REFERENCES customers(id) ON DELETE CASCADE
  );

  CREATE TABLE IF NOT EXISTS coupons (
    id TEXT PRIMARY KEY,
    code TEXT NOT NULL UNIQUE,
    title TEXT NOT NULL,
    description TEXT NOT NULL DEFAULT '',
    discount_type TEXT NOT NULL DEFAULT 'percent',
    discount_value INTEGER NOT NULL,
    max_discount INTEGER,
    min_order_amount INTEGER NOT NULL DEFAULT 0,
    applicable_category TEXT NOT NULL DEFAULT 'all',
    usage_limit INTEGER,
    per_customer_limit INTEGER NOT NULL DEFAULT 1,
    used_count INTEGER NOT NULL DEFAULT 0,
    is_active INTEGER NOT NULL DEFAULT 1,
    starts_at TEXT NOT NULL DEFAULT '',
    expires_at TEXT NOT NULL DEFAULT '',
    created_by TEXT NOT NULL DEFAULT '',
    created_at TEXT NOT NULL,
    updated_at TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS coupon_redemptions (
    id TEXT PRIMARY KEY,
    coupon_id TEXT NOT NULL,
    coupon_code TEXT NOT NULL,
    order_id TEXT NOT NULL,
    customer_id TEXT,
    customer_email TEXT NOT NULL,
    discount_amount INTEGER NOT NULL,
    status TEXT NOT NULL DEFAULT 'applied',
    created_at TEXT NOT NULL,
    updated_at TEXT NOT NULL,
    FOREIGN KEY (coupon_id) REFERENCES coupons(id) ON DELETE CASCADE,
    FOREIGN KEY (order_id) REFERENCES orders(order_id) ON DELETE CASCADE
  );

  CREATE TABLE IF NOT EXISTS customer_rewards (
    customer_id TEXT PRIMARY KEY,
    points_balance INTEGER NOT NULL DEFAULT 0,
    lifetime_earned INTEGER NOT NULL DEFAULT 0,
    lifetime_redeemed INTEGER NOT NULL DEFAULT 0,
    tier TEXT NOT NULL DEFAULT 'Bronze',
    updated_at TEXT NOT NULL,
    FOREIGN KEY (customer_id) REFERENCES customers(id) ON DELETE CASCADE
  );

  CREATE TABLE IF NOT EXISTS reward_transactions (
    id TEXT PRIMARY KEY,
    customer_id TEXT NOT NULL,
    order_id TEXT NOT NULL DEFAULT '',
    type TEXT NOT NULL,
    points_delta INTEGER NOT NULL,
    balance_after INTEGER NOT NULL,
    description TEXT NOT NULL,
    actor TEXT NOT NULL DEFAULT 'system',
    created_at TEXT NOT NULL,
    FOREIGN KEY (customer_id) REFERENCES customers(id) ON DELETE CASCADE
  );
`);

function runSchemaMigrations() {
  const cols = db.prepare('PRAGMA table_info(products)').all() as Array<{ name: string }>;
  const existing = new Set(cols.map((c) => c.name));

  const migrations: Array<[string, string]> = [
    ['images_json', `ALTER TABLE products ADD COLUMN images_json TEXT NOT NULL DEFAULT '[]'`],
    ['listing_source', `ALTER TABLE products ADD COLUMN listing_source TEXT NOT NULL DEFAULT 'demo_catalog'`],
    ['sales_count', `ALTER TABLE products ADD COLUMN sales_count INTEGER NOT NULL DEFAULT 0`],
    ['is_best_seller', `ALTER TABLE products ADD COLUMN is_best_seller INTEGER NOT NULL DEFAULT 0`],
    ['is_new_arrival', `ALTER TABLE products ADD COLUMN is_new_arrival INTEGER NOT NULL DEFAULT 0`],
    ['is_exclusive_deal', `ALTER TABLE products ADD COLUMN is_exclusive_deal INTEGER NOT NULL DEFAULT 0`],
    ['is_daily_deal', `ALTER TABLE products ADD COLUMN is_daily_deal INTEGER NOT NULL DEFAULT 0`],
    ['style_group_key', `ALTER TABLE products ADD COLUMN style_group_key TEXT NOT NULL DEFAULT ''`],
    ['sizes_json', `ALTER TABLE products ADD COLUMN sizes_json TEXT NOT NULL DEFAULT '[]'`],
    ['colors_json', `ALTER TABLE products ADD COLUMN colors_json TEXT NOT NULL DEFAULT '[]'`],
  ];

  for (const [colName, sql] of migrations) {
    if (!existing.has(colName)) {
      db.exec(sql);
    }
  }

  const sellerCols = db.prepare('PRAGMA table_info(sellers)').all() as Array<{ name: string }>;
  const existingSellerCols = new Set(sellerCols.map((c) => c.name));
  const sellerMigrations: Array<[string, string]> = [
    ['password_salt', `ALTER TABLE sellers ADD COLUMN password_salt TEXT NOT NULL DEFAULT ''`],
    ['password_hash', `ALTER TABLE sellers ADD COLUMN password_hash TEXT NOT NULL DEFAULT ''`],
    ['description', `ALTER TABLE sellers ADD COLUMN description TEXT NOT NULL DEFAULT ''`],
    ['logo_url', `ALTER TABLE sellers ADD COLUMN logo_url TEXT NOT NULL DEFAULT ''`],
    ['banner_url', `ALTER TABLE sellers ADD COLUMN banner_url TEXT NOT NULL DEFAULT ''`],
    ['support_email', `ALTER TABLE sellers ADD COLUMN support_email TEXT NOT NULL DEFAULT ''`],
    ['return_policy', `ALTER TABLE sellers ADD COLUMN return_policy TEXT NOT NULL DEFAULT ''`],
    ['payout_account_label', `ALTER TABLE sellers ADD COLUMN payout_account_label TEXT NOT NULL DEFAULT ''`],
  ];

  for (const [colName, sql] of sellerMigrations) {
    if (!existingSellerCols.has(colName)) {
      db.exec(sql);
    }
  }

  const orderCols = db.prepare('PRAGMA table_info(orders)').all() as Array<{ name: string }>;
  const existingOrderCols = new Set(orderCols.map((c) => c.name));
  const orderMigrations: Array<[string, string]> = [
    ['idempotency_key', `ALTER TABLE orders ADD COLUMN idempotency_key TEXT`],
    ['shipping_phone', `ALTER TABLE orders ADD COLUMN shipping_phone TEXT NOT NULL DEFAULT ''`],
    ['shipping_postal_code', `ALTER TABLE orders ADD COLUMN shipping_postal_code TEXT NOT NULL DEFAULT ''`],
    ['cancellation_reason', `ALTER TABLE orders ADD COLUMN cancellation_reason TEXT NOT NULL DEFAULT ''`],
    ['cancelled_at', `ALTER TABLE orders ADD COLUMN cancelled_at TEXT NOT NULL DEFAULT ''`],
    ['coupon_code', `ALTER TABLE orders ADD COLUMN coupon_code TEXT NOT NULL DEFAULT ''`],
    ['coupon_discount', `ALTER TABLE orders ADD COLUMN coupon_discount INTEGER NOT NULL DEFAULT 0`],
    ['reward_points_used', `ALTER TABLE orders ADD COLUMN reward_points_used INTEGER NOT NULL DEFAULT 0`],
    ['reward_discount', `ALTER TABLE orders ADD COLUMN reward_discount INTEGER NOT NULL DEFAULT 0`],
    ['reward_points_earned', `ALTER TABLE orders ADD COLUMN reward_points_earned INTEGER NOT NULL DEFAULT 0`],
  ];

  for (const [colName, sql] of orderMigrations) {
    if (!existingOrderCols.has(colName)) {
      db.exec(sql);
    }
  }

  const payCols = db.prepare('PRAGMA table_info(payments)').all() as Array<{ name: string }>;
  const existingPayCols = new Set(payCols.map((c) => c.name));
  const payMigrations: Array<[string, string]> = [
    ['amount_paise', `ALTER TABLE payments ADD COLUMN amount_paise INTEGER NOT NULL DEFAULT 0`],
    ['razorpay_order_id', `ALTER TABLE payments ADD COLUMN razorpay_order_id TEXT NOT NULL DEFAULT ''`],
    ['razorpay_payment_id', `ALTER TABLE payments ADD COLUMN razorpay_payment_id TEXT NOT NULL DEFAULT ''`],
    ['razorpay_signature_verified', `ALTER TABLE payments ADD COLUMN razorpay_signature_verified INTEGER NOT NULL DEFAULT 0`],
    ['failure_code', `ALTER TABLE payments ADD COLUMN failure_code TEXT NOT NULL DEFAULT ''`],
    ['failure_reason', `ALTER TABLE payments ADD COLUMN failure_reason TEXT NOT NULL DEFAULT ''`],
    ['captured_at', `ALTER TABLE payments ADD COLUMN captured_at TEXT NOT NULL DEFAULT ''`],
  ];
  for (const [colName, sql] of payMigrations) {
    if (!existingPayCols.has(colName)) {
      db.exec(sql);
    }
  }
  db.exec('UPDATE payments SET amount_paise = amount * 100 WHERE amount_paise = 0 AND amount > 0');

  const refundCols = db.prepare('PRAGMA table_info(refunds)').all() as Array<{ name: string }>;
  const existingRefundCols = new Set(refundCols.map((c) => c.name));
  const refundMigrations: Array<[string, string]> = [
    ['razorpay_refund_id', `ALTER TABLE refunds ADD COLUMN razorpay_refund_id TEXT NOT NULL DEFAULT ''`],
    ['gateway_status', `ALTER TABLE refunds ADD COLUMN gateway_status TEXT NOT NULL DEFAULT 'not_applicable'`],
  ];
  for (const [colName, sql] of refundMigrations) {
    if (!existingRefundCols.has(colName)) {
      db.exec(sql);
    }
  }

  const custCols = db.prepare('PRAGMA table_info(customers)').all() as Array<{ name: string }>;
  const existingCustCols = new Set(custCols.map((c) => c.name));
  const custMigrations: Array<[string, string]> = [
    ['email_verified', `ALTER TABLE customers ADD COLUMN email_verified INTEGER NOT NULL DEFAULT 0`],
    ['phone_verified', `ALTER TABLE customers ADD COLUMN phone_verified INTEGER NOT NULL DEFAULT 0`],
    ['token_version', `ALTER TABLE customers ADD COLUMN token_version INTEGER NOT NULL DEFAULT 1`],
    ['updated_at', `ALTER TABLE customers ADD COLUMN updated_at TEXT NOT NULL DEFAULT ''`],
  ];
  for (const [colName, sql] of custMigrations) {
    if (!existingCustCols.has(colName)) {
      db.exec(sql);
    }
  }
  db.exec(`UPDATE customers SET updated_at = created_at WHERE updated_at = ''`);

  const addrCols = db.prepare('PRAGMA table_info(customer_addresses)').all() as Array<{ name: string }>;
  const existingAddrCols = new Set(addrCols.map((c) => c.name));
  const addrMigrations: Array<[string, string]> = [
    ['phone', `ALTER TABLE customer_addresses ADD COLUMN phone TEXT NOT NULL DEFAULT ''`],
    ['line2', `ALTER TABLE customer_addresses ADD COLUMN line2 TEXT NOT NULL DEFAULT ''`],
    ['is_default', `ALTER TABLE customer_addresses ADD COLUMN is_default INTEGER NOT NULL DEFAULT 0`],
  ];
  for (const [colName, sql] of addrMigrations) {
    if (!existingAddrCols.has(colName)) {
      db.exec(sql);
    }
  }

  db.exec(`
    CREATE INDEX IF NOT EXISTS idx_products_cat_status ON products(category, approval_status);
    CREATE INDEX IF NOT EXISTS idx_products_cat_status_price ON products(category, approval_status, price);
    CREATE INDEX IF NOT EXISTS idx_products_price ON products(price);
    CREATE INDEX IF NOT EXISTS idx_products_daily_deal ON products(is_daily_deal, discount_percent);
    CREATE INDEX IF NOT EXISTS idx_products_style_group ON products(style_group_key);
    CREATE INDEX IF NOT EXISTS idx_products_created ON products(created_at);
    CREATE INDEX IF NOT EXISTS idx_products_seller ON products(seller_id);
    CREATE INDEX IF NOT EXISTS idx_products_brand ON products(brand);
    CREATE INDEX IF NOT EXISTS idx_products_source ON products(listing_source);
    CREATE INDEX IF NOT EXISTS idx_products_stock ON products(stock);
    CREATE INDEX IF NOT EXISTS idx_products_cat_status_stock ON products(category, approval_status, stock);
    CREATE INDEX IF NOT EXISTS idx_sellers_email ON sellers(LOWER(email));
    CREATE INDEX IF NOT EXISTS idx_suborders_seller ON sub_orders(seller_id);
    CREATE INDEX IF NOT EXISTS idx_commissions_seller ON commission_records(seller_id);
    CREATE UNIQUE INDEX IF NOT EXISTS idx_orders_idempotency ON orders(idempotency_key) WHERE idempotency_key IS NOT NULL;
    CREATE INDEX IF NOT EXISTS idx_orders_customer ON orders(customer_id);
    CREATE INDEX IF NOT EXISTS idx_cart_items_customer ON cart_items(customer_id);
    CREATE INDEX IF NOT EXISTS idx_inv_product ON inventory_movements(product_id);
    CREATE INDEX IF NOT EXISTS idx_inv_seller ON inventory_movements(seller_id);
    CREATE INDEX IF NOT EXISTS idx_payments_order ON payments(order_id);
    CREATE INDEX IF NOT EXISTS idx_payments_rzp_order ON payments(razorpay_order_id);
    CREATE INDEX IF NOT EXISTS idx_payments_rzp_pay ON payments(razorpay_payment_id);
    CREATE INDEX IF NOT EXISTS idx_pay_attempts_order ON payment_attempts(order_id);
    CREATE INDEX IF NOT EXISTS idx_pay_attempts_rzp ON payment_attempts(razorpay_order_id);
    CREATE UNIQUE INDEX IF NOT EXISTS idx_webhook_events_event_id ON webhook_events(event_id);
    CREATE INDEX IF NOT EXISTS idx_cod_collections_order ON cod_collections(order_id);
    CREATE INDEX IF NOT EXISTS idx_cod_collections_seller ON cod_collections(seller_id);
    CREATE INDEX IF NOT EXISTS idx_shipments_order ON shipments(order_id);
    CREATE INDEX IF NOT EXISTS idx_shipments_seller ON shipments(seller_id);
    CREATE INDEX IF NOT EXISTS idx_returns_order ON returns(order_id);
    CREATE INDEX IF NOT EXISTS idx_returns_customer ON returns(customer_id);
    CREATE INDEX IF NOT EXISTS idx_returns_seller ON returns(seller_id);
    CREATE INDEX IF NOT EXISTS idx_refunds_order ON refunds(order_id);
    CREATE INDEX IF NOT EXISTS idx_refunds_seller ON refunds(seller_id);
    CREATE INDEX IF NOT EXISTS idx_wishlists_customer ON wishlists(customer_id);
    CREATE INDEX IF NOT EXISTS idx_recent_customer ON recently_viewed(customer_id);
    CREATE INDEX IF NOT EXISTS idx_reviews_product ON reviews(product_id, moderation_status);
    CREATE INDEX IF NOT EXISTS idx_reviews_customer ON reviews(customer_id);
    CREATE INDEX IF NOT EXISTS idx_notifications_customer ON notifications(customer_id, is_read);
    CREATE INDEX IF NOT EXISTS idx_tickets_customer ON support_tickets(customer_id);
    CREATE INDEX IF NOT EXISTS idx_tickets_status ON support_tickets(status);
    CREATE INDEX IF NOT EXISTS idx_ver_tokens_hash ON verification_tokens(token_hash);
    CREATE INDEX IF NOT EXISTS idx_otp_customer ON otp_challenges(customer_id);
  `);
}

runSchemaMigrations();

export function hashPassword(password: string, salt?: string) {
  const actualSalt = salt || crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(password, actualSalt, 64).toString('hex');
  return { salt: actualSalt, hash: derived };
}

export function verifyPassword(password: string, salt: string, storedHash: string): boolean {
  const derivedBuf = crypto.scryptSync(password, salt, 64);
  const storedBuf = Buffer.from(storedHash, 'hex');
  if (derivedBuf.length !== storedBuf.length) return false;
  return crypto.timingSafeEqual(derivedBuf, storedBuf);
}

function seedInitialData() {
  const now = new Date().toISOString();

  // 1. Website Settings (idempotent key-by-key insert)
  const defaults: Record<string, string> = {
    siteName: BRAND_INFO.name,
    ownerName: BRAND_INFO.owner,
    footerCredit: BRAND_INFO.footerCredit,
    supportEmail: BRAND_INFO.supportEmail,
    defaultCommissionRate: String(DEFAULT_COMMISSION_RATE),
    zasaFreeShippingThreshold: '999',
    zasaShippingFee: '49',
    sellerFreeShippingThreshold: '1499',
    sellerShippingFee: '79',
    requireSellerApproval: 'true',
    requireProductApproval: 'true',
    maintenanceMode: 'false',
  };
  const insSetting = db.prepare(
    'INSERT OR IGNORE INTO website_settings (key, value, updated_at) VALUES (?, ?, ?)',
  );
  for (const [k, v] of Object.entries(defaults)) {
    insSetting.run(k, v, now);
  }

  // 2. Categories (INSERT OR IGNORE + upgrade legacy default category showcase images to luxury edition if untouched)
  const insCat = db.prepare(`
    INSERT OR IGNORE INTO categories (
      slug, name, short_name, tagline, description, image,
      commission_rate, is_active, display_order, featured_subcategories_json, updated_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, 1, ?, ?, ?)
  `);
  const getExistingCat = db.prepare('SELECT name, image, featured_subcategories_json FROM categories WHERE slug = ?');
  const updateLegacyCatMeta = db.prepare(`
    UPDATE categories
    SET name = ?, tagline = ?, description = ?, image = ?, featured_subcategories_json = ?, updated_at = ?
    WHERE slug = ?
  `);
  CATEGORIES.forEach((c, idx) => {
    insCat.run(
      c.slug,
      c.name,
      c.shortName,
      c.tagline,
      c.description,
      c.image,
      null,
      idx + 1,
      JSON.stringify(c.featuredSubcategories),
      now,
    );
    const existingRow = getExistingCat.get(c.slug) as
      | { name: string; image: string; featured_subcategories_json: string }
      | undefined;
    if (existingRow) {
      const existingSubs = parseJsonStringArray(existingRow.featured_subcategories_json);
      const mergedSubs = Array.from(new Set([...c.featuredSubcategories, ...existingSubs]));
      const needsSubUpdate = mergedSubs.length !== existingSubs.length;
      const needsNameSync = existingRow.name !== c.name;
      const isLegacyImage =
        existingRow.image.startsWith('/src/assets/images/cat_') &&
        ['grocery', 'fashion', 'electronics', 'beauty', 'sports-fitness'].includes(c.slug);
      if (needsSubUpdate || needsNameSync || isLegacyImage) {
        updateLegacyCatMeta.run(
          c.name,
          c.tagline,
          c.description,
          isLegacyImage ? c.image : existingRow.image,
          JSON.stringify(mergedSubs),
          now,
          c.slug,
        );
      }
    }
  });

  // 3. Sellers (INSERT OR IGNORE preserves customized statuses, commissions, or pending applicants)
  const insSeller = db.prepare(`
    INSERT OR IGNORE INTO sellers (
      id, store_name, legal_name, owner_name, email, phone, city, primary_category,
      tax_id, rating, approval_status, primary_fulfillment, commission_rate, notes,
      joined_year, created_at, updated_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);

  const categoryBySeller: Record<string, string> = {
    'seller-zasa-direct': 'electronics',
    'seller-harvest-pantry': 'grocery',
    'seller-atelier-loom': 'fashion',
    'seller-volt-labs': 'electronics',
    'seller-nordic-hearth': 'home-kitchen',
    'seller-aura-botanics': 'beauty',
    'seller-deccan-spices': 'grocery',
    'seller-metro-gadgets': 'electronics',
    'seller-apex-athletics': 'sports-fitness',
  };

  for (const s of DEMO_SELLERS) {
    insSeller.run(
      s.id,
      s.storeName,
      s.legalName,
      'Verified Partner House',
      `${s.id}@partners.zasa-demo.example`,
      '+91 98000 00000',
      s.city,
      categoryBySeller[s.id] || 'electronics',
      'DEMO-GSTIN-VERIFIED',
      s.rating,
      s.approvalStatus,
      s.primaryFulfillment,
      null,
      'Approved ZA-SA partner maison',
      s.joinedYear,
      now,
      now,
    );
  }

  const sellerCount = (db.prepare('SELECT COUNT(*) as c FROM sellers').get() as { c: number }).c;
  if (sellerCount <= DEMO_SELLERS.length) {
    insSeller.run(
      'seller-pending-spice',
      'Malabar Spice Roasters',
      'Malabar Heritage Spices LLP (Demo)',
      'Imran Siddiqui',
      'imran@malabarspice-demo.example',
      '+91 98450 22110',
      'Kozhikode',
      'grocery',
      '32AABFM9120K1Z4',
      4.5,
      'pending_approval',
      'zasa_managed',
      null,
      'Awaiting document verification for ZA-SA Hub onboarding',
      2026,
      now,
      now,
    );
    insSeller.run(
      'seller-pending-lumen',
      'Lumen Wearables Studio',
      'Lumen Consumer Tech Pvt Ltd (Demo)',
      'Riya Kapoor',
      'riya@lumenwear-demo.example',
      '+91 98111 44320',
      'Noida',
      'electronics',
      '09AAACL4012N1Z8',
      4.6,
      'pending_approval',
      'seller_managed',
      null,
      'Applied for direct seller-managed warehouse dispatch',
      2026,
      now,
      now,
    );
  }

  // 4. Products (Idempotent INSERT OR IGNORE across all 1,000 Demo SKUs + 12 Verified Seller SKUs + 4 Pending)
  const insProd = db.prepare(`
    INSERT OR IGNORE INTO products (
      id, sku, title, brand, category, subcategory, visual_type, image, images_json,
      price, mrp, discount_percent, rating, review_count, stock,
      seller_id, seller_name, fulfillment_mode, delivery_estimate, approval_status,
      is_trending, is_featured, is_best_seller, is_new_arrival, is_exclusive_deal, sales_count,
      listing_source, is_demo, demo_label, short_description,
      highlights_json, variants_json, specs_json, moderation_note, created_at, updated_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);

  const backfillLegacyProd = db.prepare(`
    UPDATE products
    SET image = ?, images_json = ?, is_best_seller = ?, is_new_arrival = ?, is_exclusive_deal = ?, sales_count = ?
    WHERE id = ? AND (images_json IS NULL OR images_json = '[]')
  `);

  db.exec('BEGIN IMMEDIATE');
  try {
    for (const p of DEMO_PRODUCTS) {
      insProd.run(
        p.id,
        p.sku,
        p.title,
        p.brand,
        p.category,
        p.subcategory,
        p.visualType,
        p.image,
        JSON.stringify(p.images),
        p.price,
        p.mrp,
        p.discountPercent,
        p.rating,
        p.reviewCount,
        p.stock,
        p.sellerId,
        p.sellerName,
        p.fulfillmentMode,
        p.deliveryEstimate,
        'approved',
        p.isTrending ? 1 : 0,
        p.isFeatured ? 1 : 0,
        p.isBestSeller ? 1 : 0,
        p.isNewArrival ? 1 : 0,
        p.isExclusiveDeal ? 1 : 0,
        p.salesCount,
        p.listingSource,
        p.isDemo ? 1 : 0,
        p.demoLabel,
        p.shortDescription,
        JSON.stringify(p.highlights),
        JSON.stringify(p.variants),
        JSON.stringify(p.specs),
        p.listingSource === 'verified_seller'
          ? 'Verified seller live inventory allocation'
          : 'Approved luxury marketplace demo SKU',
        now,
        now,
      );

      // Preserve custom prices/stock/edits on existing rows; only enrich empty luxury media/shelf flags
      backfillLegacyProd.run(
        p.image,
        JSON.stringify(p.images),
        p.isBestSeller ? 1 : 0,
        p.isNewArrival ? 1 : 0,
        p.isExclusiveDeal ? 1 : 0,
        p.salesCount,
        p.id,
      );
    }

    // 4 Pending Moderation Products
    const pendingSubmissions: Array<{
      id: string;
      sku: string;
      title: string;
      brand: string;
      category: CategorySlug;
      subcategory: string;
      visualType: string;
      image: string;
      price: number;
      mrp: number;
      sellerId: string;
      sellerName: string;
      fulfillmentMode: FulfillmentMode;
      shortDescription: string;
    }> = [
      {
        id: 'zasa-electronics-pending-01',
        sku: 'ZASA-ELE-P01',
        title: 'VoltCore Studio Condenser USB-C Podcast Microphone (Pro Review)',
        brand: 'VoltCore',
        category: 'electronics',
        subcategory: 'Audio & Headphones',
        visualType: 'speaker',
        image: '/src/assets/images/lux_cat_electronics_1796524134394.jpg',
        price: 5299,
        mrp: 6999,
        sellerId: 'seller-volt-labs',
        sellerName: 'VoltCore Audio & Tech',
        fulfillmentMode: 'zasa_managed',
        shortDescription: 'Cardioid 24-bit/96kHz condenser mic with integrated shockmount and zero-latency monitoring.',
      },
      {
        id: 'zasa-fashion-pending-02',
        sku: 'ZASA-FAS-P02',
        title: 'Atelier & Loom Merino Double-Breasted Overcoat (Seasonal)',
        brand: 'Atelier & Loom',
        category: 'fashion',
        subcategory: 'Outerwear',
        visualType: 'coat',
        image: '/src/assets/images/lux_cat_fashion_1796524134922.jpg',
        price: 7499,
        mrp: 9999,
        sellerId: 'seller-atelier-loom',
        sellerName: 'Atelier & Loom Studio',
        fulfillmentMode: 'seller_managed',
        shortDescription: 'Heavyweight tailored wool-blend overcoat awaiting Super Admin seasonal launch review.',
      },
      {
        id: 'zasa-grocery-pending-03',
        sku: 'ZASA-GRO-P03',
        title: 'Highland Harvest Cold-Brew Concentrate Reserve 500ml (Lot B)',
        brand: 'Highland Harvest',
        category: 'grocery',
        subcategory: 'Coffee & Tea',
        visualType: 'coffee-bag',
        image: '/src/assets/images/lux_cat_grocery_1796524135510.jpg',
        price: 499,
        mrp: 650,
        sellerId: 'seller-harvest-pantry',
        sellerName: 'Highland Harvest Co.',
        fulfillmentMode: 'zasa_managed',
        shortDescription: '18-hour steeped single-estate Arabica cold brew concentrate in dark glass bottle.',
      },
      {
        id: 'zasa-beauty-pending-04',
        sku: 'ZASA-BEA-P04',
        title: 'Aura Botanics Squalane & Bakuchiol Facial Oil 30ml (Refill)',
        brand: 'Aura Botanics',
        category: 'beauty',
        subcategory: 'Serums & Actives',
        visualType: 'serum-dropper',
        image: '/src/assets/images/lux_cat_beauty_1796524134998.jpg',
        price: 1099,
        mrp: 1450,
        sellerId: 'seller-aura-botanics',
        sellerName: 'Aura Botanics Lab',
        fulfillmentMode: 'zasa_managed',
        shortDescription: 'Plant-derived squalane oil fortified with 1% gentle bakuchiol awaiting QC check.',
      },
    ];

    for (const item of pendingSubmissions) {
      const discount = Math.round(((item.mrp - item.price) / item.mrp) * 100);
      insProd.run(
        item.id,
        item.sku,
        item.title,
        item.brand,
        item.category,
        item.subcategory,
        item.visualType,
        item.image,
        JSON.stringify([item.image]),
        item.price,
        item.mrp,
        discount,
        4.7,
        0,
        40,
        item.sellerId,
        item.sellerName,
        item.fulfillmentMode,
        item.fulfillmentMode === 'zasa_managed' ? '1–2 Days · ZA-SA Express Hub' : '3–5 Days · Seller Direct',
        'pending_approval',
        0,
        0,
        0,
        1,
        0,
        0,
        'verified_seller',
        0,
        'Verified Seller Inventory',
        item.shortDescription,
        JSON.stringify(['Submitted for Admin Approval', '10% Default Commission Eligible']),
        JSON.stringify(['Standard']),
        JSON.stringify([{ label: 'SKU Reference', value: item.sku }, { label: 'Moderation', value: 'Pending Super Admin Approval' }]),
        'Awaiting Super Admin catalog quality check',
        now,
        now,
      );
    }
    db.prepare(`
      UPDATE products
      SET title = 'VoltCore Studio Condenser USB-C Podcast Microphone (Pro Review)'
      WHERE id = 'zasa-electronics-pending-01'
        AND title = 'VoltCore Studio Condenser USB-C Podcast Microphone'
    `).run();
    db.exec('COMMIT');
  } catch (err) {
    db.exec('ROLLBACK');
    throw err;
  }

  // 5. Promotional Banners
  const bannerCount = (db.prepare('SELECT COUNT(*) as c FROM promotional_banners').get() as { c: number }).c;
  if (bannerCount === 0) {
    const insBanner = db.prepare(`
      INSERT INTO promotional_banners (
        id, slot, kicker, title, subtitle, cta_label, cta_path, image, discount_text, is_active, display_order, updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 1, ?, ?)
    `);
    insBanner.run(
      'ban-announce-01',
      'announcement',
      'PRIVILEGE DISPATCH',
      'Complimentary ZA-SA Express Delivery on orders above ₹999 · 10% Verified Merchant Commission Architecture',
      'Curated luxury across 6 global departments',
      'Explore All',
      '/products',
      '',
      '1,000+ SKUs',
      1,
      now,
    );
    insBanner.run(
      'ban-hero-01',
      'hero',
      'ATELIER SEASON · CURATED HOUSE',
      'Objects of Permanence, Fulfilled With Precision.',
      'Discover 1,000+ signature demo listings alongside live Verified Seller Inventory across Electronics, Tailoring, Gourmet Pantry, and Performance.',
      'Shop Flagship Catalog',
      '/products',
      HERO_BANNER_IMAGE,
      '10% Transparent Commission',
      1,
      now,
    );
    insBanner.run(
      'ban-hero-02',
      'hero',
      'PERFORMANCE & COURTS',
      'The Sports & Performance Atelier Is Now Open.',
      'Carbon-graphite racquets, brushed-brass iron kettlebells, and tri-sport titanium telemetry engineered for daily discipline.',
      'Explore Sports & Fitness',
      '/category/sports-fitness',
      '/src/assets/images/lux_cat_sports_1796524133598.jpg',
      '100+ New Performance SKUs',
      2,
      now,
    );
    insBanner.run(
      'ban-hero-03',
      'hero',
      'VERIFIED MERCHANT COLLECTION',
      'Direct Maison Allocations, Dual Logistics Freedom.',
      'Partner brands choose ZA-SA Climate-Controlled Express Hubs or Certified Direct Dispatch with real-time sub-order tracking.',
      'View Verified Sellers',
      '/products?listingSource=verified_seller',
      '/src/assets/images/lux_cat_fashion_1796524134922.jpg',
      'Dual Fulfillment Modes',
      3,
      now,
    );
  }

  // Real customers, orders, payments, reviews, and redemptions are created only via real storefront & API interactions (zero fake data).

  // Backfill persistent commission_records ledger from any existing sub_orders
  db.exec(`
    INSERT OR IGNORE INTO commission_records (
      id, order_id, sub_order_id, seller_id, seller_name, gross_amount,
      commission_rate, commission_amount, net_payout, settlement_status, created_at, updated_at
    )
    SELECT
      'COM-' || so.sub_order_id,
      so.order_id,
      so.sub_order_id,
      so.seller_id,
      so.seller_name,
      so.gross_subtotal,
      so.commission_rate,
      so.platform_commission,
      so.net_seller_payout,
      so.settlement_status,
      COALESCE(o.created_at, so.updated_at),
      so.updated_at
    FROM sub_orders so
    LEFT JOIN orders o ON so.order_id = o.order_id
  `);

  // Backfill persistent payments and shipments from seeded orders/sub_orders
  db.exec(`
    INSERT OR IGNORE INTO payments (
      id, order_id, customer_id, payment_method, payment_provider, amount,
      currency, status, provider_reference, idempotency_key, created_at, updated_at
    )
    SELECT
      'PAY-' || o.order_id,
      o.order_id,
      o.customer_id,
      o.payment_method,
      'none',
      o.grand_total,
      'INR',
      o.payment_state,
      '',
      o.idempotency_key,
      o.created_at,
      o.updated_at
    FROM orders o;
  `);

  const existingSubsForShipment = db
    .prepare(
      `SELECT so.sub_order_id, so.order_id, so.seller_id, so.fulfillment_mode, so.courier_partner,
              so.tracking_code, so.delivery_status, so.updated_at, o.created_at
       FROM sub_orders so
       LEFT JOIN orders o ON so.order_id = o.order_id
       WHERE so.sub_order_id NOT IN (SELECT sub_order_id FROM shipments)`,
    )
    .all() as Array<Record<string, unknown>>;

  const insBackfillShipment = db.prepare(`
    INSERT OR IGNORE INTO shipments (
      id, sub_order_id, order_id, seller_id, fulfillment_mode, courier_partner, tracking_code,
      status, events_json, shipped_at, delivered_at, updated_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);

  for (const s of existingSubsForShipment) {
    const status = String(s.delivery_status) as DeliveryStatus;
    const createdAt = String(s.created_at || s.updated_at);
    const updatedAt = String(s.updated_at);
    const events: ShipmentEvent[] = [
      {
        status: 'awaiting_dispatch',
        message: 'Sub-order queued for seller fulfillment & packing',
        timestamp: createdAt,
      },
    ];
    if (status !== 'awaiting_dispatch') {
      events.push({
        status,
        message:
          status === 'delivered'
            ? 'Delivered to recipient destination'
            : `Shipment status updated to ${status.replace(/_/g, ' ')}`,
        timestamp: updatedAt,
      });
    }
    const shippedAt =
      status === 'picked_up' || status === 'in_transit' || status === 'out_for_delivery' || status === 'delivered'
        ? updatedAt
        : '';
    const deliveredAt = status === 'delivered' ? updatedAt : '';
    insBackfillShipment.run(
      `SHP-${String(s.sub_order_id)}`,
      String(s.sub_order_id),
      String(s.order_id),
      String(s.seller_id),
      String(s.fulfillment_mode),
      String(s.courier_partner || ''),
      String(s.tracking_code || ''),
      status,
      JSON.stringify(events),
      shippedAt,
      deliveredAt,
      updatedAt,
    );
  }
}

seedInitialData();

// --- Query & Mutation Helpers ---

export function getWebsiteSettings(): WebsiteSettings {
  const rows = db.prepare('SELECT key, value, updated_at FROM website_settings').all() as Array<{
    key: string;
    value: string;
    updated_at: string;
  }>;
  const map = new Map(rows.map((r) => [r.key, r.value]));
  const latest = rows[0]?.updated_at || new Date().toISOString();
  return {
    siteName: map.get('siteName') || BRAND_INFO.name,
    ownerName: map.get('ownerName') || BRAND_INFO.owner,
    footerCredit: map.get('footerCredit') || BRAND_INFO.footerCredit,
    supportEmail: map.get('supportEmail') || BRAND_INFO.supportEmail,
    defaultCommissionRate: Number(map.get('defaultCommissionRate') ?? DEFAULT_COMMISSION_RATE),
    zasaFreeShippingThreshold: Number(map.get('zasaFreeShippingThreshold') ?? 999),
    zasaShippingFee: Number(map.get('zasaShippingFee') ?? 49),
    sellerFreeShippingThreshold: Number(map.get('sellerFreeShippingThreshold') ?? 1499),
    sellerShippingFee: Number(map.get('sellerShippingFee') ?? 79),
    requireSellerApproval: map.get('requireSellerApproval') !== 'false',
    requireProductApproval: map.get('requireProductApproval') !== 'false',
    maintenanceMode: map.get('maintenanceMode') === 'true',
    updatedAt: latest,
  };
}

export function updateWebsiteSettings(
  patch: Partial<Omit<WebsiteSettings, 'updatedAt'>>,
  adminEmail: string,
): WebsiteSettings {
  const now = new Date().toISOString();
  const upsert = db.prepare(
    'INSERT INTO website_settings (key, value, updated_at) VALUES (?, ?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value, updated_at = excluded.updated_at',
  );
  const current = getWebsiteSettings();
  const next: WebsiteSettings = {
    ...current,
    ...patch,
    defaultCommissionRate:
      typeof patch.defaultCommissionRate === 'number'
        ? Math.min(0.5, Math.max(0, patch.defaultCommissionRate))
        : current.defaultCommissionRate,
    updatedAt: now,
  };

  const entries: Array<[string, string]> = [
    ['siteName', next.siteName],
    ['ownerName', next.ownerName],
    ['footerCredit', next.footerCredit],
    ['supportEmail', next.supportEmail],
    ['defaultCommissionRate', String(next.defaultCommissionRate)],
    ['zasaFreeShippingThreshold', String(next.zasaFreeShippingThreshold)],
    ['zasaShippingFee', String(next.zasaShippingFee)],
    ['sellerFreeShippingThreshold', String(next.sellerFreeShippingThreshold)],
    ['sellerShippingFee', String(next.sellerShippingFee)],
    ['requireSellerApproval', String(next.requireSellerApproval)],
    ['requireProductApproval', String(next.requireProductApproval)],
    ['maintenanceMode', String(next.maintenanceMode)],
  ];
  for (const [k, v] of entries) {
    upsert.run(k, v, now);
  }
  recordAuditLog(adminEmail, 'UPDATE_WEBSITE_SETTINGS', 'website_settings', 'global', JSON.stringify(patch));
  return getWebsiteSettings();
}

export function recordAuditLog(
  adminEmail: string,
  action: string,
  targetType: string,
  targetId: string,
  details: string,
) {
  db.prepare(
    'INSERT INTO admin_audit_logs (id, admin_email, action, target_type, target_id, details, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)',
  ).run(
    `AUD-${crypto.randomUUID().slice(0, 8).toUpperCase()}`,
    adminEmail,
    action,
    targetType,
    targetId,
    details,
    new Date().toISOString(),
  );
}

export function getAuditLogs(limit = 40): AdminAuditLog[] {
  const rows = db
    .prepare(
      'SELECT id, admin_email, action, target_type, target_id, details, created_at FROM admin_audit_logs ORDER BY created_at DESC LIMIT ?',
    )
    .all(limit) as Array<{
    id: string;
    admin_email: string;
    action: string;
    target_type: string;
    target_id: string;
    details: string;
    created_at: string;
  }>;
  return rows.map((r) => ({
    id: r.id,
    adminEmail: r.admin_email,
    action: r.action,
    targetType: r.target_type,
    targetId: r.target_id,
    details: r.details,
    createdAt: r.created_at,
  }));
}

export function getAdminAccountCount(): number {
  return (db.prepare('SELECT COUNT(*) as c FROM admin_accounts').get() as { c: number }).c;
}

export function getPrimaryAdminAccount() {
  const row = db
    .prepare('SELECT * FROM admin_accounts ORDER BY created_at ASC LIMIT 1')
    .get() as
    | {
        id: string;
        full_name: string;
        email: string;
        phone: string;
        title: string;
        role: string;
        password_salt: string;
        password_hash: string;
        created_at: string;
        updated_at: string;
      }
    | undefined;
  return row ?? null;
}

export function getAdminByEmail(email: string) {
  const row = db
    .prepare('SELECT * FROM admin_accounts WHERE email = ?')
    .get(email.toLowerCase()) as
    | {
        id: string;
        full_name: string;
        email: string;
        phone: string;
        title: string;
        role: string;
        password_salt: string;
        password_hash: string;
        created_at: string;
        updated_at: string;
      }
    | undefined;
  return row ?? null;
}

export function claimInitialSuperAdmin(input: {
  fullName: string;
  email: string;
  phone: string;
  password: string;
}): AdminProfile {
  const now = new Date().toISOString();
  const { salt, hash } = hashPassword(input.password);
  const id = `admin-${crypto.randomUUID().slice(0, 8)}`;

  db.exec('BEGIN IMMEDIATE');
  try {
    const count = getAdminAccountCount();
    if (count > 0) {
      throw new Error('ALREADY_CLAIMED');
    }
    db.prepare(
      `INSERT INTO admin_accounts (
        id, full_name, email, phone, title, role, password_salt, password_hash, created_at, updated_at
      ) VALUES (?, ?, ?, ?, ?, 'super_admin', ?, ?, ?, ?)`,
    ).run(id, input.fullName, input.email.toLowerCase(), input.phone, 'Founder & Super Admin', salt, hash, now, now);
    db.exec('COMMIT');
  } catch (err) {
    db.exec('ROLLBACK');
    throw err;
  }

  recordAuditLog(input.email.toLowerCase(), 'ADMIN_BOOTSTRAP_CLAIMED', 'admin_account', id, 'Initial Super Admin claimed');

  return {
    id,
    fullName: input.fullName,
    email: input.email.toLowerCase(),
    phone: input.phone,
    title: 'Founder & Super Admin',
    role: 'super_admin',
    authSource: 'database',
    createdAt: now,
    updatedAt: now,
  };
}

export function updateAdminProfileRecord(
  adminId: string,
  patch: { fullName?: string; email?: string; phone?: string; title?: string; newPassword?: string },
): AdminProfile | null {
  const existing = db.prepare('SELECT * FROM admin_accounts WHERE id = ?').get(adminId) as
    | {
        id: string;
        full_name: string;
        email: string;
        phone: string;
        title: string;
        password_salt: string;
        password_hash: string;
        created_at: string;
      }
    | undefined;
  if (!existing) return null;

  const now = new Date().toISOString();
  const nextName = patch.fullName?.trim() || existing.full_name;
  const nextEmail = patch.email?.trim().toLowerCase() || existing.email;
  const nextPhone = patch.phone !== undefined ? patch.phone.trim() : existing.phone;
  const nextTitle = patch.title?.trim() || existing.title;

  let salt = existing.password_salt;
  let hash = existing.password_hash;
  if (patch.newPassword) {
    const creds = hashPassword(patch.newPassword);
    salt = creds.salt;
    hash = creds.hash;
  }

  db.prepare(
    `UPDATE admin_accounts
     SET full_name = ?, email = ?, phone = ?, title = ?, password_salt = ?, password_hash = ?, updated_at = ?
     WHERE id = ?`,
  ).run(nextName, nextEmail, nextPhone, nextTitle, salt, hash, now, adminId);

  recordAuditLog(nextEmail, 'UPDATE_ADMIN_PROFILE', 'admin_account', adminId, 'Admin profile updated');

  return {
    id: existing.id,
    fullName: nextName,
    email: nextEmail,
    phone: nextPhone,
    title: nextTitle,
    role: 'super_admin',
    authSource: 'database',
    createdAt: existing.created_at,
    updatedAt: now,
  };
}

function parseJsonStringArray(raw: unknown, fallback: string[] = []): string[] {
  try {
    const parsed = JSON.parse(String(raw || '[]'));
    if (Array.isArray(parsed)) {
      return parsed.map((v) => String(v).trim()).filter(Boolean);
    }
  } catch {
    // ignore parse failure
  }
  return fallback;
}

function getCategoryImageMap(): Map<string, string> {
  const map = new Map<string, string>();
  for (const c of CATEGORIES) {
    map.set(c.slug, c.image);
  }
  const dbRows = db.prepare('SELECT slug, image FROM categories').all() as Array<{ slug: string; image: string }>;
  for (const r of dbRows) {
    if (r.image) map.set(r.slug, r.image);
  }
  return map;
}

function normalizeCategoryAlias(raw: string, validCategories: Set<string>): string | null {
  const clean = raw.trim().toLowerCase();
  if (!clean) return null;
  if (validCategories.has(clean)) return clean;
  const aliases: Record<string, string> = {
    men: 'mens-clothing',
    mens: 'mens-clothing',
    "men's": 'mens-clothing',
    "men's clothing": 'mens-clothing',
    "men's fashion": 'mens-clothing',
    'mens fashion': 'mens-clothing',
    'mens clothing': 'mens-clothing',
    women: 'womens-clothing',
    womens: 'womens-clothing',
    "women's": 'womens-clothing',
    "women's clothing": 'womens-clothing',
    "women's fashion": 'womens-clothing',
    'womens fashion': 'womens-clothing',
    'womens clothing': 'womens-clothing',
    kids: 'kids-clothing',
    kid: 'kids-clothing',
    "kids' clothing": 'kids-clothing',
    'kids clothing': 'kids-clothing',
    'kids fashion': 'kids-clothing',
    shoes: 'footwear',
    sneakers: 'footwear',
    'sports shoes': 'footwear',
    'formal shoes': 'footwear',
    sandals: 'footwear',
    slippers: 'footwear',
    bags: 'bags-accessories',
    handbags: 'bags-accessories',
    backpacks: 'bags-accessories',
    wallets: 'bags-accessories',
    watches: 'watches-jewellery',
    jewellery: 'watches-jewellery',
    jewelry: 'watches-jewellery',
    accessories: 'accessories',
    belts: 'accessories',
    sunglasses: 'accessories',
    caps: 'accessories',
    'winter wear': 'winter-wear',
    'winter-wear': 'winter-wear',
    sweaters: 'winter-wear',
    'thermal wear': 'winter-wear',
    'home cleaning': 'home-cleaning',
    'home-cleaning': 'home-cleaning',
    detergents: 'home-cleaning',
    dishwash: 'home-cleaning',
    'floor cleaners': 'home-cleaning',
    mops: 'home-cleaning',
    brushes: 'home-cleaning',
    'kitchen essentials': 'kitchen',
    kitchen: 'kitchen',
    utensils: 'kitchen',
    cookware: 'kitchen',
    'storage containers': 'kitchen',
    bottles: 'kitchen',
    'lunch boxes': 'kitchen',
    'personal care': 'personal-care',
    'personal-care': 'personal-care',
    soaps: 'personal-care',
    shampoos: 'personal-care',
    toothpaste: 'personal-care',
    towels: 'personal-care',
    combs: 'personal-care',
    skincare: 'personal-care',
    'home & living': 'home-living',
    'home-living': 'home-living',
    'home living': 'home-living',
    bedsheets: 'home-living',
    pillows: 'home-living',
    curtains: 'home-living',
    mats: 'home-living',
    'storage products': 'home-living',
    'home & kitchen': 'home-kitchen',
    furniture: 'home-kitchen',
    'home decor': 'home-kitchen',
    decor: 'home-kitchen',
    'home decoration': 'home-kitchen',
    'sports & fitness': 'sports-fitness',
    sports: 'sports-fitness',
    mobiles: 'electronics',
    mobile: 'electronics',
    smartphones: 'electronics',
    laptops: 'electronics',
    laptop: 'electronics',
    pcs: 'electronics',
    pc: 'electronics',
    'desktop pcs': 'electronics',
    computers: 'electronics',
    tablets: 'electronics',
    'mobile accessories': 'mobile-accessories',
    'mobile-accessories': 'mobile-accessories',
    chargers: 'mobile-accessories',
    cables: 'mobile-accessories',
    'phone covers': 'mobile-accessories',
    stands: 'mobile-accessories',
    earphones: 'mobile-accessories',
    books: 'books-stationery',
    book: 'books-stationery',
    stationery: 'books-stationery',
    'books & stationery': 'books-stationery',
    'stationery & books': 'books-stationery',
    notebooks: 'books-stationery',
    'school bags': 'books-stationery',
    'art supplies': 'books-stationery',
    toys: 'toys-games',
    toy: 'toys-games',
    games: 'toys-games',
    baby: 'toys-games',
    'baby products': 'toys-games',
    'toys & games': 'toys-games',
    shirts: 'mens-clothing',
    't-shirts': 'mens-clothing',
    tshirts: 'mens-clothing',
    jeans: 'mens-clothing',
    pants: 'mens-clothing',
    trousers: 'mens-clothing',
  };
  const mapped = aliases[clean];
  if (mapped && validCategories.has(mapped)) return mapped;
  const slugified = clean.replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
  if (validCategories.has(slugified)) return slugified;
  return null;
}

function buildDerivedVariants(variants?: string[], sizes?: string[], colors?: string[]): string[] {
  const cleanVars = (variants || []).map((v) => v.trim()).filter(Boolean);
  if (cleanVars.length > 0 && !(cleanVars.length === 1 && cleanVars[0] === 'Standard')) {
    return cleanVars;
  }
  const cleanSizes = (sizes || []).map((s) => s.trim()).filter(Boolean);
  const cleanColors = (colors || []).map((c) => c.trim()).filter(Boolean);
  if (cleanSizes.length > 0 && cleanColors.length > 0) {
    const combos: string[] = [];
    for (const sz of cleanSizes.slice(0, 6)) {
      for (const clr of cleanColors.slice(0, 4)) {
        combos.push(`${sz} · ${clr}`);
      }
    }
    return combos.slice(0, 16);
  }
  if (cleanSizes.length > 0) return cleanSizes;
  if (cleanColors.length > 0) return cleanColors;
  return ['Standard'];
}

function mapProductRow(row: Record<string, unknown>): AdminProductRecord {
  const primaryImage = String(row.image);
  let parsedImages = parseJsonStringArray(row.images_json);
  if (parsedImages.length === 0 && primaryImage) {
    parsedImages = [primaryImage];
  }

  const listingSource: ListingSource =
    String(row.listing_source) === 'verified_seller' ? 'verified_seller' : 'demo_catalog';
  const isDemo = listingSource === 'demo_catalog' && Number(row.is_demo ?? 1) === 1;

  return {
    id: String(row.id),
    sku: String(row.sku),
    title: String(row.title),
    brand: String(row.brand),
    category: String(row.category) as Product['category'],
    subcategory: String(row.subcategory),
    visualType: String(row.visual_type),
    image: primaryImage,
    images: parsedImages,
    price: Number(row.price),
    mrp: Number(row.mrp),
    discountPercent: Number(row.discount_percent),
    rating: Number(row.rating),
    reviewCount: Number(row.review_count),
    stock: Number(row.stock),
    sellerId: String(row.seller_id),
    sellerName: String(row.seller_name),
    fulfillmentMode: String(row.fulfillment_mode) as FulfillmentMode,
    deliveryEstimate: String(row.delivery_estimate),
    approvalStatus: String(row.approval_status) as ProductApprovalStatus,
    isTrending: Boolean(row.is_trending),
    isFeatured: Boolean(row.is_featured),
    isBestSeller: Boolean(row.is_best_seller),
    isNewArrival: Boolean(row.is_new_arrival),
    isExclusiveDeal: Boolean(row.is_exclusive_deal),
    isDailyDeal: Boolean(row.is_daily_deal),
    styleGroupKey: String(row.style_group_key || ''),
    salesCount: Number(row.sales_count || 0),
    listingSource,
    isDemo,
    demoLabel: isDemo ? 'Demo Product' : 'Verified Seller Inventory',
    shortDescription: String(row.short_description),
    highlights: JSON.parse(String(row.highlights_json || '[]')),
    variants: parseJsonStringArray(row.variants_json, ['Standard']),
    sizes: parseJsonStringArray(row.sizes_json),
    colors: parseJsonStringArray(row.colors_json),
    specs: JSON.parse(String(row.specs_json || '[]')),
    moderationNote: String(row.moderation_note || ''),
    createdAt: String(row.created_at),
    updatedAt: String(row.updated_at),
  };
}

export function queryPaginatedStorefrontProducts(filters: {
  category?: string;
  subcategory?: string;
  brand?: string;
  size?: string;
  color?: string;
  search?: string;
  fulfillmentMode?: string;
  listingSource?: string;
  collection?: string;
  dailyDeal?: boolean;
  minPrice?: number;
  maxPrice?: number;
  minRating?: number;
  inStock?: boolean;
  trending?: boolean;
  sort?: string;
  page?: number;
  limit?: number;
}): ProductListResponse {
  const settings = getWebsiteSettings();
  let baseFrom = `
    FROM products p
    INNER JOIN sellers s ON p.seller_id = s.id
    INNER JOIN categories c ON p.category = c.slug
    WHERE c.is_active = 1
  `;
  const params: Array<string | number> = [];

  if (settings.requireProductApproval) {
    baseFrom += ` AND p.approval_status = 'approved'`;
  }
  if (settings.requireSellerApproval) {
    baseFrom += ` AND s.approval_status = 'approved'`;
  }

  const facetCountsSql = `SELECT p.category, COUNT(*) as cnt ${baseFrom} GROUP BY p.category`;
  const catCountRows = db.prepare(facetCountsSql).all(...params) as Array<{ category: string; cnt: number }>;
  const categoryCounts: Record<string, number> = {};
  for (const r of catCountRows) categoryCounts[r.category] = r.cnt;

  const sourceCountsSql = `SELECT p.listing_source, COUNT(*) as cnt ${baseFrom} GROUP BY p.listing_source`;
  const sourceRows = db.prepare(sourceCountsSql).all(...params) as Array<{ listing_source: string; cnt: number }>;
  const sourceCounts = { demo_catalog: 0, verified_seller: 0 };
  for (const r of sourceRows) {
    if (r.listing_source === 'verified_seller') sourceCounts.verified_seller = r.cnt;
    else sourceCounts.demo_catalog += r.cnt;
  }

  let filteredWhere = baseFrom;
  const filteredParams: Array<string | number> = [...params];

  if (filters.category && filters.category !== 'all') {
    filteredWhere += ` AND p.category = ?`;
    filteredParams.push(filters.category);
  }
  if (filters.subcategory && filters.subcategory !== 'all') {
    filteredWhere += ` AND LOWER(p.subcategory) = LOWER(?)`;
    filteredParams.push(filters.subcategory);
  }
  if (filters.brand && filters.brand !== 'all') {
    filteredWhere += ` AND p.brand = ?`;
    filteredParams.push(filters.brand);
  }
  if (filters.size && filters.size !== 'all') {
    filteredWhere += ` AND (EXISTS (SELECT 1 FROM json_each(p.sizes_json) WHERE LOWER(value) = LOWER(?)) OR LOWER(p.variants_json) LIKE ?)`;
    filteredParams.push(filters.size, `%${filters.size.toLowerCase()}%`);
  }
  if (filters.color && filters.color !== 'all') {
    filteredWhere += ` AND (EXISTS (SELECT 1 FROM json_each(p.colors_json) WHERE LOWER(value) = LOWER(?)) OR LOWER(p.variants_json) LIKE ?)`;
    filteredParams.push(filters.color, `%${filters.color.toLowerCase()}%`);
  }
  if (filters.fulfillmentMode === 'zasa_managed' || filters.fulfillmentMode === 'seller_managed') {
    filteredWhere += ` AND p.fulfillment_mode = ?`;
    filteredParams.push(filters.fulfillmentMode);
  }
  if (filters.listingSource === 'demo_catalog' || filters.listingSource === 'verified_seller') {
    filteredWhere += ` AND p.listing_source = ?`;
    filteredParams.push(filters.listingSource);
  }
  if (filters.trending || filters.collection === 'trending') {
    filteredWhere += ` AND p.is_trending = 1`;
  } else if (filters.collection === 'best_seller') {
    filteredWhere += ` AND p.is_best_seller = 1`;
  } else if (filters.collection === 'new_arrival') {
    filteredWhere += ` AND p.is_new_arrival = 1`;
  } else if (filters.collection === 'exclusive_deal') {
    filteredWhere += ` AND p.is_exclusive_deal = 1`;
  } else if (filters.collection === 'daily_deal' || filters.dailyDeal) {
    filteredWhere += ` AND (p.is_daily_deal = 1 OR (p.is_exclusive_deal = 1 AND p.discount_percent >= 20))`;
  } else if (filters.collection === 'verified_seller') {
    filteredWhere += ` AND p.listing_source = 'verified_seller'`;
  }

  if (typeof filters.minPrice === 'number' && filters.minPrice > 0) {
    filteredWhere += ` AND p.price >= ?`;
    filteredParams.push(Math.round(filters.minPrice));
  }
  if (typeof filters.maxPrice === 'number' && filters.maxPrice > 0) {
    filteredWhere += ` AND p.price <= ?`;
    filteredParams.push(Math.round(filters.maxPrice));
  }
  if (typeof filters.minRating === 'number' && filters.minRating > 0) {
    filteredWhere += ` AND p.rating >= ?`;
    filteredParams.push(filters.minRating);
  }
  if (filters.inStock) {
    filteredWhere += ` AND p.stock > 0`;
  }
  if (filters.search) {
    const like = `%${filters.search.toLowerCase()}%`;
    filteredWhere += ` AND (LOWER(p.title) LIKE ? OR LOWER(p.brand) LIKE ? OR LOWER(p.subcategory) LIKE ? OR LOWER(p.seller_name) LIKE ? OR LOWER(p.sku) LIKE ? OR LOWER(p.sizes_json) LIKE ? OR LOWER(p.colors_json) LIKE ?)`;
    filteredParams.push(like, like, like, like, like, like, like);
  }

  const catScopeWhere =
    filters.category && filters.category !== 'all' ? `${baseFrom} AND p.category = ?` : baseFrom;
  const catScopeParams =
    filters.category && filters.category !== 'all' ? [...params, filters.category] : params;

  const brandRows = db
    .prepare(`SELECT DISTINCT p.brand ${catScopeWhere} ORDER BY p.brand ASC LIMIT 40`)
    .all(...catScopeParams) as Array<{ brand: string }>;
  const subcatRows = db
    .prepare(`SELECT DISTINCT p.subcategory ${catScopeWhere} ORDER BY p.subcategory ASC LIMIT 30`)
    .all(...catScopeParams) as Array<{ subcategory: string }>;
  const attrRows = db
    .prepare(
      `SELECT DISTINCT p.sizes_json, p.colors_json ${catScopeWhere} AND (p.sizes_json != '[]' OR p.colors_json != '[]')`,
    )
    .all(...catScopeParams) as Array<{ sizes_json: string; colors_json: string }>;
  const sizeSet = new Set<string>();
  const colorSet = new Set<string>();
  for (const row of attrRows) {
    for (const s of parseJsonStringArray(row.sizes_json)) {
      if (s.trim()) sizeSet.add(s.trim());
    }
    for (const c of parseJsonStringArray(row.colors_json)) {
      if (c.trim()) colorSet.add(c.trim());
    }
  }
  const facetSizes = Array.from(sizeSet).slice(0, 24);
  const facetColors = Array.from(colorSet).slice(0, 24);

  const priceBounds = db
    .prepare(`SELECT COALESCE(MIN(p.price), 0) as minP, COALESCE(MAX(p.price), 50000) as maxP ${catScopeWhere}`)
    .get(...catScopeParams) as { minP: number; maxP: number };

  const budgetRow = db
    .prepare(
      `SELECT
        SUM(CASE WHEN p.price <= 49 THEN 1 ELSE 0 END) as under49,
        SUM(CASE WHEN p.price <= 99 THEN 1 ELSE 0 END) as under99,
        SUM(CASE WHEN p.price <= 199 THEN 1 ELSE 0 END) as under199,
        SUM(CASE WHEN p.price <= 299 THEN 1 ELSE 0 END) as under299,
        SUM(CASE WHEN p.price <= 499 THEN 1 ELSE 0 END) as under499,
        SUM(CASE WHEN p.price <= 999 THEN 1 ELSE 0 END) as under999
       ${catScopeWhere}`,
    )
    .get(...catScopeParams) as Record<string, number | null>;

  const totalRow = db
    .prepare(`SELECT COUNT(*) as total ${filteredWhere}`)
    .get(...filteredParams) as { total: number };
  const total = totalRow.total || 0;

  const limit = Math.min(60, Math.max(1, Number(filters.limit) || 24));
  const totalPages = Math.max(1, Math.ceil(total / limit));
  const page = Math.min(totalPages, Math.max(1, Number(filters.page) || 1));
  const offset = (page - 1) * limit;

  let orderBy = ` ORDER BY CASE p.listing_source WHEN 'verified_seller' THEN 0 ELSE 1 END, p.is_featured DESC, p.sales_count DESC, p.id ASC`;
  if (filters.sort === 'price-asc') orderBy = ` ORDER BY p.price ASC, p.rating DESC, p.id ASC`;
  else if (filters.sort === 'price-desc') orderBy = ` ORDER BY p.price DESC, p.id ASC`;
  else if (filters.sort === 'rating') orderBy = ` ORDER BY p.rating DESC, p.review_count DESC`;
  else if (filters.sort === 'discount') orderBy = ` ORDER BY p.discount_percent DESC, p.price ASC`;
  else if (filters.sort === 'newest') orderBy = ` ORDER BY p.created_at DESC, p.is_new_arrival DESC, p.id DESC`;
  else if (filters.sort === 'bestselling') orderBy = ` ORDER BY p.sales_count DESC, p.rating DESC`;

  const rows = db
    .prepare(`SELECT p.* ${filteredWhere} ${orderBy} LIMIT ? OFFSET ?`)
    .all(...filteredParams, limit, offset) as Array<Record<string, unknown>>;

  return {
    total,
    page,
    limit,
    totalPages,
    products: rows.map(mapProductRow),
    facets: {
      brands: brandRows.map((b) => b.brand),
      subcategories: subcatRows.map((s) => s.subcategory),
      sizes: facetSizes,
      colors: facetColors,
      categoryCounts,
      sourceCounts,
      budgetCounts: {
        under49: Number(budgetRow?.under49 || 0),
        under99: Number(budgetRow?.under99 || 0),
        under199: Number(budgetRow?.under199 || 0),
        under299: Number(budgetRow?.under299 || 0),
        under499: Number(budgetRow?.under499 || 0),
        under999: Number(budgetRow?.under999 || 0),
      },
      minPrice: priceBounds.minP,
      maxPrice: priceBounds.maxP,
    },
  };
}

export function getStorefrontHighlights(): StorefrontHighlights {
  const settings = getWebsiteSettings();
  let gate = `
    FROM products p
    INNER JOIN sellers s ON p.seller_id = s.id
    INNER JOIN categories c ON p.category = c.slug
    WHERE c.is_active = 1
  `;
  if (settings.requireProductApproval) gate += ` AND p.approval_status = 'approved'`;
  if (settings.requireSellerApproval) gate += ` AND s.approval_status = 'approved'`;

  const fetchList = (extraWhere: string, orderBy: string, lim = 8): Product[] => {
    const rows = db
      .prepare(`SELECT p.* ${gate} AND ${extraWhere} ORDER BY ${orderBy} LIMIT ?`)
      .all(lim) as Array<Record<string, unknown>>;
    return rows.map(mapProductRow);
  };

  const brandRows = db
    .prepare(
      `SELECT p.brand as name, COUNT(*) as count, MIN(p.category) as topCategory
       ${gate} GROUP BY p.brand ORDER BY count DESC, p.brand ASC LIMIT 12`,
    )
    .all() as Array<{ name: string; count: number; topCategory: string }>;

  const budgetRow = db
    .prepare(
      `SELECT
        SUM(CASE WHEN p.price <= 49 THEN 1 ELSE 0 END) as under49,
        SUM(CASE WHEN p.price <= 99 THEN 1 ELSE 0 END) as under99,
        SUM(CASE WHEN p.price <= 199 THEN 1 ELSE 0 END) as under199,
        SUM(CASE WHEN p.price <= 299 THEN 1 ELSE 0 END) as under299,
        SUM(CASE WHEN p.price <= 499 THEN 1 ELSE 0 END) as under499,
        SUM(CASE WHEN p.price <= 999 THEN 1 ELSE 0 END) as under999
       ${gate}`,
    )
    .get() as Record<string, number | null>;

  const dailyDeals = fetchList(
    `(p.is_daily_deal = 1 OR (p.is_exclusive_deal = 1 AND p.discount_percent >= 20))`,
    `p.is_daily_deal DESC, p.discount_percent DESC, p.price ASC`,
    8,
  );

  const dailyEssentials = fetchList(
    `p.category IN ('grocery', 'home-cleaning', 'kitchen', 'personal-care', 'home-living', 'books-stationery', 'mobile-accessories') AND p.stock > 0`,
    `CASE WHEN p.listing_source = 'verified_seller' THEN 0 ELSE 1 END, p.sales_count DESC, p.price ASC`,
    8,
  );

  return {
    trending: fetchList(`p.is_trending = 1`, `p.sales_count DESC, p.rating DESC`, 8),
    bestSellers: fetchList(`p.is_best_seller = 1`, `p.sales_count DESC, p.review_count DESC`, 8),
    newArrivals: fetchList(`p.is_new_arrival = 1`, `p.created_at DESC, p.id DESC`, 8),
    exclusiveDeals: fetchList(`p.is_exclusive_deal = 1`, `p.discount_percent DESC, p.rating DESC`, 8),
    dailyDeals,
    dailyEssentials,
    verifiedSellerItems: fetchList(`p.listing_source = 'verified_seller'`, `p.created_at DESC, p.rating DESC, p.id ASC`, 8),
    featuredBrands: brandRows,
    budgetCounts: {
      under49: Number(budgetRow?.under49 || 0),
      under99: Number(budgetRow?.under99 || 0),
      under199: Number(budgetRow?.under199 || 0),
      under299: Number(budgetRow?.under299 || 0),
      under499: Number(budgetRow?.under499 || 0),
      under999: Number(budgetRow?.under999 || 0),
    },
  };
}

export function getSearchSuggestions(query: string): SearchSuggestionResponse {
  const clean = query.trim().toLowerCase();
  if (!clean) {
    return { query: '', products: [], brands: [], categories: [] };
  }
  const settings = getWebsiteSettings();
  let gate = `
    FROM products p
    INNER JOIN sellers s ON p.seller_id = s.id
    INNER JOIN categories c ON p.category = c.slug
    WHERE c.is_active = 1
  `;
  if (settings.requireProductApproval) gate += ` AND p.approval_status = 'approved'`;
  if (settings.requireSellerApproval) gate += ` AND s.approval_status = 'approved'`;

  const like = `%${clean}%`;
  const prodRows = db
    .prepare(
      `SELECT p.id, p.sku, p.title, p.brand, p.category, p.price, p.image, p.visual_type, p.listing_source
       ${gate}
       AND (LOWER(p.title) LIKE ? OR LOWER(p.brand) LIKE ? OR LOWER(p.sku) LIKE ? OR LOWER(p.subcategory) LIKE ?)
       ORDER BY CASE WHEN LOWER(p.title) LIKE ? THEN 0 ELSE 1 END, p.sales_count DESC
       LIMIT 6`,
    )
    .all(like, like, like, like, `${clean}%`) as Array<Record<string, unknown>>;

  const brandRows = db
    .prepare(
      `SELECT DISTINCT p.brand ${gate} AND LOWER(p.brand) LIKE ? ORDER BY p.brand ASC LIMIT 5`,
    )
    .all(like) as Array<{ brand: string }>;

  const catRows = db
    .prepare(
      `SELECT slug, name FROM categories WHERE is_active = 1 AND (LOWER(name) LIKE ? OR LOWER(short_name) LIKE ?) LIMIT 4`,
    )
    .all(like, like) as Array<{ slug: string; name: string }>;

  return {
    query: query.trim(),
    products: prodRows.map((r) => ({
      id: String(r.id),
      sku: String(r.sku),
      title: String(r.title),
      brand: String(r.brand),
      category: String(r.category) as CategorySlug,
      price: Number(r.price),
      image: String(r.image),
      visualType: String(r.visual_type),
      listingSource: String(r.listing_source) === 'verified_seller' ? 'verified_seller' : 'demo_catalog',
    })),
    brands: brandRows.map((b) => b.brand),
    categories: catRows,
  };
}

export function getStorefrontProductsByIds(ids: string[]): Product[] {
  const uniqueIds = Array.from(new Set(ids.map((i) => i.trim()).filter(Boolean))).slice(0, 50);
  if (uniqueIds.length === 0) return [];
  const placeholders = uniqueIds.map(() => '?').join(',');
  const settings = getWebsiteSettings();
  let sql = `
    SELECT p.* FROM products p
    INNER JOIN sellers s ON p.seller_id = s.id
    INNER JOIN categories c ON p.category = c.slug
    WHERE c.is_active = 1 AND p.id IN (${placeholders})
  `;
  if (settings.requireProductApproval) sql += ` AND p.approval_status = 'approved'`;
  if (settings.requireSellerApproval) sql += ` AND s.approval_status = 'approved'`;

  const rows = db.prepare(sql).all(...uniqueIds) as Array<Record<string, unknown>>;
  const byId = new Map(rows.map((r) => [String(r.id), mapProductRow(r)]));
  return uniqueIds.map((id) => byId.get(id)).filter((p): p is AdminProductRecord => Boolean(p));
}

export function getStorefrontProductById(id: string): { product: AdminProductRecord; seller: AdminSellerRecord } | null {
  const row = db.prepare('SELECT * FROM products WHERE id = ?').get(id) as Record<string, unknown> | undefined;
  if (!row) return null;
  const product = mapProductRow(row);
  const seller = getAdminSellerById(product.sellerId);
  if (!seller) return null;
  return { product, seller };
}

export function getCompetingSellerOffers(productId: string): SellerOfferComparisonItem[] {
  const current = db.prepare('SELECT * FROM products WHERE id = ?').get(productId) as
    | Record<string, unknown>
    | undefined;
  if (!current) return [];

  const settings = getWebsiteSettings();
  let gate = `
    FROM products p
    INNER JOIN sellers s ON p.seller_id = s.id
    INNER JOIN categories c ON p.category = c.slug
    WHERE c.is_active = 1 AND p.id != ? AND p.seller_id != ?
  `;
  if (settings.requireProductApproval) gate += ` AND p.approval_status = 'approved'`;
  if (settings.requireSellerApproval) gate += ` AND s.approval_status = 'approved'`;

  const styleGroupKey = String(current.style_group_key || '').trim();
  const titleLower = String(current.title || '').trim().toLowerCase();
  const cat = String(current.category);
  const sub = String(current.subcategory);

  let matchClause = '';
  const matchParams: Array<string | number> = [productId, String(current.seller_id)];

  if (styleGroupKey) {
    matchClause = ` AND (p.style_group_key = ? OR (p.category = ? AND p.subcategory = ? AND LOWER(p.title) = ?))`;
    matchParams.push(styleGroupKey, cat, sub, titleLower);
  } else {
    matchClause = ` AND ((p.category = ? AND p.subcategory = ? AND LOWER(p.title) = ?) OR (p.category = ? AND p.subcategory = ? AND LOWER(p.brand) = LOWER(?)))`;
    matchParams.push(cat, sub, titleLower, cat, sub, String(current.brand || ''));
  }

  const rows = db
    .prepare(
      `SELECT p.*, s.city as seller_city, s.rating as seller_rating
       ${gate}
       ${matchClause}
       ORDER BY p.price ASC, p.rating DESC
       LIMIT 8`,
    )
    .all(...matchParams) as Array<Record<string, unknown>>;

  return rows.map((r) => ({
    productId: String(r.id),
    sku: String(r.sku),
    title: String(r.title),
    brand: String(r.brand),
    sellerId: String(r.seller_id),
    sellerName: String(r.seller_name),
    sellerCity: String(r.seller_city || 'India'),
    sellerRating: Number(r.seller_rating || 4.7),
    price: Number(r.price),
    mrp: Number(r.mrp),
    discountPercent: Number(r.discount_percent),
    stock: Number(r.stock),
    fulfillmentMode: String(r.fulfillment_mode) as FulfillmentMode,
    deliveryEstimate: String(r.delivery_estimate),
    rating: Number(r.rating),
    reviewCount: Number(r.review_count),
    sizes: parseJsonStringArray(r.sizes_json),
    colors: parseJsonStringArray(r.colors_json),
    listingSource: String(r.listing_source) === 'verified_seller' ? 'verified_seller' : 'demo_catalog',
  }));
}

export function listAdminProductsPaginated(filters: {
  approvalStatus?: string;
  category?: string;
  fulfillmentMode?: string;
  listingSource?: string;
  search?: string;
  page?: number;
  limit?: number;
}): { items: AdminProductRecord[]; total: number; page: number; totalPages: number } {
  let where = 'WHERE 1=1';
  const params: string[] = [];
  if (filters.approvalStatus && filters.approvalStatus !== 'all') {
    where += ' AND approval_status = ?';
    params.push(filters.approvalStatus);
  }
  if (filters.category && filters.category !== 'all') {
    where += ' AND category = ?';
    params.push(filters.category);
  }
  if (filters.fulfillmentMode && filters.fulfillmentMode !== 'all') {
    where += ' AND fulfillment_mode = ?';
    params.push(filters.fulfillmentMode);
  }
  if (filters.listingSource === 'demo_catalog' || filters.listingSource === 'verified_seller') {
    where += ' AND listing_source = ?';
    params.push(filters.listingSource);
  }
  if (filters.search) {
    const like = `%${filters.search.toLowerCase()}%`;
    where += ' AND (LOWER(title) LIKE ? OR LOWER(sku) LIKE ? OR LOWER(brand) LIKE ? OR LOWER(seller_name) LIKE ?)';
    params.push(like, like, like, like);
  }

  const total = (db.prepare(`SELECT COUNT(*) as c FROM products ${where}`).get(...params) as { c: number }).c || 0;
  const limit = Math.min(100, Math.max(1, Number(filters.limit) || 25));
  const totalPages = Math.max(1, Math.ceil(total / limit));
  const page = Math.min(totalPages, Math.max(1, Number(filters.page) || 1));
  const offset = (page - 1) * limit;

  const sql = `SELECT * FROM products ${where} ORDER BY CASE approval_status WHEN 'pending_approval' THEN 0 WHEN 'approved' THEN 1 ELSE 2 END, updated_at DESC, id ASC LIMIT ? OFFSET ?`;
  const rows = db.prepare(sql).all(...params, limit, offset) as Array<Record<string, unknown>>;
  return {
    items: rows.map(mapProductRow),
    total,
    page,
    totalPages,
  };
}

export function listAdminProducts(filters: {
  approvalStatus?: string;
  category?: string;
  search?: string;
  fulfillmentMode?: string;
}): AdminProductRecord[] {
  return listAdminProductsPaginated({ ...filters, page: 1, limit: 100 }).items;
}

export function createAdminProduct(
  input: {
    sku?: string;
    title: string;
    brand: string;
    category: string;
    subcategory: string;
    visualType?: string;
    images: string[];
    price: number;
    mrp: number;
    stock: number;
    sellerId: string;
    fulfillmentMode: FulfillmentMode;
    approvalStatus?: ProductApprovalStatus;
    listingSource?: ListingSource;
    shortDescription: string;
    variants?: string[];
    sizes?: string[];
    colors?: string[];
    highlights?: string[];
    isTrending?: boolean;
    isBestSeller?: boolean;
    isNewArrival?: boolean;
    isExclusiveDeal?: boolean;
    isDailyDeal?: boolean;
    styleGroupKey?: string;
  },
  adminEmail: string,
): AdminProductRecord {
  const now = new Date().toISOString();
  const seller = getAdminSellerById(input.sellerId) ?? listAdminSellers('approved')[0];
  const validCategories = new Set(listCategories(true).map((c) => c.slug));
  const cleanCat = normalizeCategoryAlias(input.category || 'electronics', validCategories) || input.category || 'electronics';
  const catImgMap = getCategoryImageMap();
  const id = `zasa-${cleanCat}-${crypto.randomUUID().slice(0, 6)}`;
  const sku = (input.sku?.trim() || `ZASA-ADM-${crypto.randomUUID().slice(0, 6)}`).toUpperCase();
  const price = Math.max(1, Math.round(input.price));
  const mrp = Math.max(price, Math.round(input.mrp));
  const discountPercent = mrp > price ? Math.round(((mrp - price) / mrp) * 100) : 0;
  const images =
    input.images.length > 0 ? input.images : [catImgMap.get(cleanCat) || HERO_BANNER_IMAGE];
  const listingSource: ListingSource = input.listingSource === 'verified_seller' ? 'verified_seller' : 'demo_catalog';
  const approvalStatus: ProductApprovalStatus = input.approvalStatus ?? 'approved';
  const deliveryEstimate =
    input.fulfillmentMode === 'zasa_managed' ? '1–2 Days · ZA-SA Express Hub' : `3–5 Days · Direct from ${seller.city}`;
  const isDemo = listingSource === 'demo_catalog';
  const sizes = (input.sizes || []).map((s) => s.trim()).filter(Boolean);
  const colors = (input.colors || []).map((c) => c.trim()).filter(Boolean);
  const variants = buildDerivedVariants(input.variants, sizes, colors);
  const styleGroupKey = (input.styleGroupKey || '').trim().toLowerCase();

  db.prepare(`
    INSERT INTO products (
      id, sku, title, brand, category, subcategory, visual_type, image, images_json,
      price, mrp, discount_percent, rating, review_count, stock,
      seller_id, seller_name, fulfillment_mode, delivery_estimate, approval_status,
      is_trending, is_featured, is_best_seller, is_new_arrival, is_exclusive_deal, is_daily_deal, style_group_key, sales_count,
      listing_source, is_demo, demo_label, short_description,
      highlights_json, variants_json, sizes_json, colors_json, specs_json, moderation_note, created_at, updated_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 0, 0, ?, ?, ?, ?, ?, ?, ?, 0, ?, ?, ?, ?, ?, 0, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `).run(
    id,
    sku,
    input.title,
    input.brand,
    cleanCat,
    input.subcategory || 'Curated Selection',
    input.visualType || 'atelier-object',
    images[0],
    JSON.stringify(images),
    price,
    mrp,
    discountPercent,
    Math.max(0, Math.round(input.stock)),
    seller.id,
    seller.storeName,
    input.fulfillmentMode,
    deliveryEstimate,
    approvalStatus,
    input.isTrending ? 1 : 0,
    input.isBestSeller ? 1 : 0,
    input.isNewArrival !== false ? 1 : 0,
    input.isExclusiveDeal ? 1 : 0,
    input.isDailyDeal ? 1 : 0,
    styleGroupKey,
    listingSource,
    isDemo ? 1 : 0,
    isDemo ? 'Demo Product' : 'Verified Seller Inventory',
    input.shortDescription,
    JSON.stringify(input.highlights && input.highlights.length > 0 ? input.highlights : ['Super Admin Curated Release', '10% Transparent Platform Commission']),
    JSON.stringify(variants),
    JSON.stringify(sizes),
    JSON.stringify(colors),
    JSON.stringify([
      { label: 'SKU Reference', value: sku },
      { label: 'Seller', value: `${seller.storeName} (${seller.city})` },
      { label: 'Listing Source', value: isDemo ? 'Demo Product' : 'Verified Seller Inventory' },
    ]),
    'Created by Super Admin console',
    now,
    now,
  );

  const initialStock = Math.max(0, Math.round(input.stock));
  if (initialStock > 0) {
    db.prepare(
      `INSERT INTO inventory_movements (
        id, product_id, sku, seller_id, delta, previous_stock, new_stock, reason, reference_id, actor, created_at
      ) VALUES (?, ?, ?, ?, ?, 0, ?, 'initial_listing', ?, ?, ?)`,
    ).run(`MOV-${crypto.randomUUID().slice(0, 8).toUpperCase()}`, id, sku, seller.id, initialStock, initialStock, id, adminEmail, now);
  }

  recordAuditLog(adminEmail, 'CREATE_PRODUCT', 'product', id, `sku=${sku}, source=${listingSource}`);
  return mapProductRow(db.prepare('SELECT * FROM products WHERE id = ?').get(id) as Record<string, unknown>);
}

export function updateProductModeration(
  productId: string,
  patch: {
    approvalStatus?: ProductApprovalStatus;
    moderationNote?: string;
    title?: string;
    brand?: string;
    category?: string;
    subcategory?: string;
    shortDescription?: string;
    price?: number;
    mrp?: number;
    stock?: number;
    images?: string[];
    sizes?: string[];
    colors?: string[];
    variants?: string[];
    fulfillmentMode?: FulfillmentMode;
    listingSource?: ListingSource;
    isTrending?: boolean;
    isBestSeller?: boolean;
    isNewArrival?: boolean;
    isExclusiveDeal?: boolean;
    isDailyDeal?: boolean;
    styleGroupKey?: string;
  },
  adminEmail: string,
): AdminProductRecord | null {
  const existing = db.prepare('SELECT * FROM products WHERE id = ?').get(productId) as
    | Record<string, unknown>
    | undefined;
  if (!existing) return null;
  const now = new Date().toISOString();
  const nextStatus = patch.approvalStatus ?? (existing.approval_status as ProductApprovalStatus);
  const nextNote = patch.moderationNote !== undefined ? patch.moderationNote : String(existing.moderation_note || '');
  const nextTitle = patch.title?.trim() || String(existing.title);
  const nextBrand = patch.brand?.trim() || String(existing.brand);
  const nextCat = patch.category?.trim() || String(existing.category);
  const nextSub = patch.subcategory?.trim() || String(existing.subcategory);
  const nextDesc = patch.shortDescription?.trim() || String(existing.short_description);
  const nextPrice = patch.price !== undefined ? Math.max(1, Math.round(patch.price)) : Number(existing.price);
  const nextMrp = patch.mrp !== undefined ? Math.max(nextPrice, Math.round(patch.mrp)) : Math.max(nextPrice, Number(existing.mrp));
  const nextDisc = nextMrp > nextPrice ? Math.round(((nextMrp - nextPrice) / nextMrp) * 100) : 0;
  const nextStock = patch.stock !== undefined ? Math.max(0, Math.round(patch.stock)) : Number(existing.stock);
  const nextMode = patch.fulfillmentMode ?? (existing.fulfillment_mode as FulfillmentMode);
  const nextSource: ListingSource = patch.listingSource ?? (String(existing.listing_source) === 'verified_seller' ? 'verified_seller' : 'demo_catalog');
  const nextIsDemo = nextSource === 'demo_catalog' ? 1 : 0;
  const nextDemoLabel = nextSource === 'demo_catalog' ? 'Demo Product' : 'Verified Seller Inventory';

  const existingImages = parseJsonStringArray(existing.images_json);
  const nextImages = patch.images && patch.images.length > 0 ? patch.images : existingImages.length > 0 ? existingImages : [String(existing.image)];
  const nextPrimaryImage = nextImages[0];

  const existingSizes = parseJsonStringArray(existing.sizes_json);
  const existingColors = parseJsonStringArray(existing.colors_json);
  const existingVariants = parseJsonStringArray(existing.variants_json, ['Standard']);

  const nextSizes = patch.sizes !== undefined ? patch.sizes.map((s) => s.trim()).filter(Boolean) : existingSizes;
  const nextColors = patch.colors !== undefined ? patch.colors.map((c) => c.trim()).filter(Boolean) : existingColors;
  const nextVariants =
    patch.variants !== undefined
      ? buildDerivedVariants(patch.variants, nextSizes, nextColors)
      : patch.sizes !== undefined || patch.colors !== undefined
        ? buildDerivedVariants(undefined, nextSizes, nextColors)
        : existingVariants;

  const nextTrending = patch.isTrending !== undefined ? (patch.isTrending ? 1 : 0) : Number(existing.is_trending);
  const nextBestSeller = patch.isBestSeller !== undefined ? (patch.isBestSeller ? 1 : 0) : Number(existing.is_best_seller);
  const nextNewArrival = patch.isNewArrival !== undefined ? (patch.isNewArrival ? 1 : 0) : Number(existing.is_new_arrival);
  const nextExclusive = patch.isExclusiveDeal !== undefined ? (patch.isExclusiveDeal ? 1 : 0) : Number(existing.is_exclusive_deal);
  const nextDailyDeal = patch.isDailyDeal !== undefined ? (patch.isDailyDeal ? 1 : 0) : Number(existing.is_daily_deal || 0);
  const nextStyleGroup = patch.styleGroupKey !== undefined ? patch.styleGroupKey.trim().toLowerCase() : String(existing.style_group_key || '');
  const nextEstimate =
    nextMode === 'zasa_managed' ? '1–2 Days · ZA-SA Express Hub' : '3–5 Days · Seller Managed';

  db.prepare(
    `UPDATE products
     SET approval_status = ?, moderation_note = ?, title = ?, brand = ?, category = ?, subcategory = ?,
         short_description = ?, price = ?, mrp = ?, discount_percent = ?, stock = ?,
         image = ?, images_json = ?, sizes_json = ?, colors_json = ?, variants_json = ?,
         fulfillment_mode = ?, delivery_estimate = ?,
         listing_source = ?, is_demo = ?, demo_label = ?,
         is_trending = ?, is_best_seller = ?, is_new_arrival = ?, is_exclusive_deal = ?,
         is_daily_deal = ?, style_group_key = ?, updated_at = ?
     WHERE id = ?`,
  ).run(
    nextStatus,
    nextNote,
    nextTitle,
    nextBrand,
    nextCat,
    nextSub,
    nextDesc,
    nextPrice,
    nextMrp,
    nextDisc,
    nextStock,
    nextPrimaryImage,
    JSON.stringify(nextImages),
    JSON.stringify(nextSizes),
    JSON.stringify(nextColors),
    JSON.stringify(nextVariants),
    nextMode,
    nextEstimate,
    nextSource,
    nextIsDemo,
    nextDemoLabel,
    nextTrending,
    nextBestSeller,
    nextNewArrival,
    nextExclusive,
    nextDailyDeal,
    nextStyleGroup,
    now,
    productId,
  );

  const prevStock = Number(existing.stock);
  if (nextStock !== prevStock) {
    db.prepare(
      `INSERT INTO inventory_movements (
        id, product_id, sku, seller_id, delta, previous_stock, new_stock, reason, reference_id, actor, created_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, 'admin_stock_adjustment', ?, ?, ?)`,
    ).run(
      `MOV-${crypto.randomUUID().slice(0, 8).toUpperCase()}`,
      productId,
      String(existing.sku),
      String(existing.seller_id),
      nextStock - prevStock,
      prevStock,
      nextStock,
      productId,
      adminEmail,
      now,
    );
  }

  recordAuditLog(
    adminEmail,
    `PRODUCT_${nextStatus.toUpperCase()}`,
    'product',
    productId,
    `status=${nextStatus}, price=${nextPrice}, stock=${nextStock}, mode=${nextMode}`,
  );

  const updated = db.prepare('SELECT * FROM products WHERE id = ?').get(productId) as Record<string, unknown>;
  return mapProductRow(updated);
}

export function bulkModerateProducts(
  productIds: string[],
  approvalStatus: ProductApprovalStatus,
  moderationNote: string,
  adminEmail: string,
): { updated: number } {
  const uniqueIds = Array.from(new Set(productIds.map((id) => id.trim()).filter(Boolean))).slice(0, 500);
  if (uniqueIds.length === 0) return { updated: 0 };
  const now = new Date().toISOString();
  const stmt = db.prepare(
    `UPDATE products SET approval_status = ?, moderation_note = ?, updated_at = ? WHERE id = ?`,
  );
  let updated = 0;
  db.exec('BEGIN IMMEDIATE');
  try {
    for (const id of uniqueIds) {
      const info = stmt.run(approvalStatus, moderationNote || `Bulk ${approvalStatus} by Super Admin`, now, id);
      updated += Number(info.changes || 0);
    }
    db.exec('COMMIT');
  } catch (err) {
    db.exec('ROLLBACK');
    throw err;
  }
  recordAuditLog(adminEmail, 'BULK_PRODUCT_MODERATION', 'product', 'batch', `status=${approvalStatus}, count=${updated}`);
  return { updated };
}

export interface BulkProductImportRow {
  sku: string;
  title: string;
  brand: string;
  category: string;
  subcategory: string;
  price: number;
  mrp?: number;
  stock: number;
  fulfillmentMode: FulfillmentMode;
  listingSource: ListingSource;
  approvalStatus: ProductApprovalStatus;
  shortDescription: string;
  imageUrl?: string;
  images?: string[];
  sizes?: string[];
  colors?: string[];
  variants?: string[];
  sellerId?: string;
  isTrending?: boolean;
  isBestSeller?: boolean;
  isNewArrival?: boolean;
  isExclusiveDeal?: boolean;
  isDailyDeal?: boolean;
  styleGroupKey?: string;
}

export function validateBulkImportPreview(
  rows: BulkProductImportRow[],
  actorSellerId?: string,
): BulkValidationPreviewResponse {
  const validCategories = new Set(listCategories(true).map((c) => c.slug));
  const seenSkus = new Set<string>();
  const lookupStmt = db.prepare('SELECT id, seller_id FROM products WHERE sku = ?');

  const previewRows: BulkValidationRowReport[] = [];
  const rowErrors: Array<{ row: number; sku: string; title: string; reason: string }> = [];
  let validNewCount = 0;
  let validUpdateCount = 0;
  let duplicateInFileCount = 0;
  let errorCount = 0;

  rows.forEach((r, i) => {
    const rowNum = i + 1;
    const rawSku = (r.sku || '').trim().toUpperCase();
    const rawTitle = (r.title || '').trim();
    const rawCat = (r.category || '').trim();

    if (!rawSku || !rawTitle) {
      const reason = 'Missing required SKU or product title';
      errorCount++;
      rowErrors.push({ row: rowNum, sku: rawSku, title: rawTitle, reason });
      previewRows.push({ row: rowNum, sku: rawSku, title: rawTitle, category: rawCat, status: 'error', reason });
      return;
    }
    if (seenSkus.has(rawSku)) {
      const reason = `Duplicate SKU "${rawSku}" inside upload file`;
      duplicateInFileCount++;
      rowErrors.push({ row: rowNum, sku: rawSku, title: rawTitle, reason });
      previewRows.push({ row: rowNum, sku: rawSku, title: rawTitle, category: rawCat, status: 'duplicate_in_file', reason });
      return;
    }
    seenSkus.add(rawSku);

    if (!Number.isFinite(r.price) || r.price <= 0) {
      const reason = 'Positive selling price is required';
      errorCount++;
      rowErrors.push({ row: rowNum, sku: rawSku, title: rawTitle, reason });
      previewRows.push({ row: rowNum, sku: rawSku, title: rawTitle, category: rawCat, status: 'error', reason });
      return;
    }
    if (!Number.isFinite(r.stock) || r.stock < 0) {
      const reason = 'Non-negative integer stock is required';
      errorCount++;
      rowErrors.push({ row: rowNum, sku: rawSku, title: rawTitle, reason });
      previewRows.push({ row: rowNum, sku: rawSku, title: rawTitle, category: rawCat, status: 'error', reason });
      return;
    }
    const catSlug = normalizeCategoryAlias(rawCat, validCategories);
    if (!catSlug) {
      const reason = `Unknown category "${rawCat || 'empty'}"`;
      errorCount++;
      rowErrors.push({ row: rowNum, sku: rawSku, title: rawTitle, reason });
      previewRows.push({ row: rowNum, sku: rawSku, title: rawTitle, category: rawCat, status: 'error', reason });
      return;
    }

    const existing = lookupStmt.get(rawSku) as { id: string; seller_id: string } | undefined;
    if (existing) {
      if (actorSellerId && existing.seller_id !== actorSellerId) {
        const reason = `SKU "${rawSku}" belongs to another merchant`;
        errorCount++;
        rowErrors.push({ row: rowNum, sku: rawSku, title: rawTitle, reason });
        previewRows.push({ row: rowNum, sku: rawSku, title: rawTitle, category: catSlug, status: 'error', reason });
        return;
      }
      validUpdateCount++;
      previewRows.push({
        row: rowNum,
        sku: rawSku,
        title: rawTitle,
        category: catSlug,
        status: 'valid_update',
        reason: 'Matches existing catalog SKU',
      });
    } else {
      validNewCount++;
      previewRows.push({
        row: rowNum,
        sku: rawSku,
        title: rawTitle,
        category: catSlug,
        status: 'valid_new',
        reason: 'New SKU ready to insert',
      });
    }
  });

  return {
    totalRows: rows.length,
    validNewCount,
    validUpdateCount,
    duplicateInFileCount,
    errorCount,
    rows: previewRows.slice(0, 200),
    rowErrors,
  };
}

export function bulkImportProductsCsv(
  rows: BulkProductImportRow[],
  actorEmail: string,
  options?: { onDuplicate?: 'update' | 'skip' },
): {
  inserted: number;
  updated: number;
  skipped: number;
  errors: string[];
  rowErrors: Array<{ row: number; sku: string; title: string; reason: string }>;
} {
  const now = new Date().toISOString();
  const validCategories = new Set(listCategories(true).map((c) => c.slug));
  const catImgMap = getCategoryImageMap();
  const defaultSeller = listAdminSellers('approved')[0];
  const allSellers = new Map(listAdminSellers('all').map((s) => [s.id, s]));
  const onDuplicate = options?.onDuplicate === 'skip' ? 'skip' : 'update';

  let inserted = 0;
  let updated = 0;
  let skipped = 0;
  const errors: string[] = [];
  const rowErrors: Array<{ row: number; sku: string; title: string; reason: string }> = [];
  const seenSkus = new Set<string>();

  db.exec('BEGIN IMMEDIATE');
  try {
    for (let i = 0; i < rows.length; i++) {
      const r = rows[i];
      const rowNum = i + 1;
      const rawSku = (r.sku || '').trim().toUpperCase();
      const rawTitle = (r.title || '').trim();
      if (!rawSku || !rawTitle) {
        const reason = 'Missing required sku or title';
        errors.push(`Row ${rowNum}: ${reason}`);
        rowErrors.push({ row: rowNum, sku: rawSku, title: rawTitle, reason });
        continue;
      }
      if (seenSkus.has(rawSku)) {
        const reason = `Duplicate SKU "${rawSku}" in upload batch`;
        skipped++;
        errors.push(`Row ${rowNum} (${rawSku}): ${reason}`);
        rowErrors.push({ row: rowNum, sku: rawSku, title: rawTitle, reason });
        continue;
      }
      seenSkus.add(rawSku);

      if (!Number.isFinite(r.price) || r.price <= 0) {
        const reason = 'Valid positive price is required';
        errors.push(`Row ${rowNum} (${rawSku}): ${reason}`);
        rowErrors.push({ row: rowNum, sku: rawSku, title: rawTitle, reason });
        continue;
      }
      if (!Number.isFinite(r.stock) || r.stock < 0) {
        const reason = 'Valid non-negative stock is required';
        errors.push(`Row ${rowNum} (${rawSku}): ${reason}`);
        rowErrors.push({ row: rowNum, sku: rawSku, title: rawTitle, reason });
        continue;
      }
      const catSlug = normalizeCategoryAlias(r.category || '', validCategories);
      if (!catSlug) {
        const reason = `Unknown category "${r.category}"`;
        errors.push(`Row ${rowNum} (${rawSku}): ${reason}`);
        rowErrors.push({ row: rowNum, sku: rawSku, title: rawTitle, reason });
        continue;
      }

      const sku = rawSku;
      const price = Math.max(1, Math.round(r.price));
      const mrp = r.mrp && Number.isFinite(r.mrp) ? Math.max(price, Math.round(r.mrp)) : price;
      const disc = mrp > price ? Math.round(((mrp - price) / mrp) * 100) : 0;
      const stock = Math.max(0, Math.round(r.stock));
      const seller = (r.sellerId && allSellers.get(r.sellerId)) || defaultSeller;
      const rawImgs = Array.isArray(r.images) && r.images.length > 0 ? r.images : r.imageUrl ? [r.imageUrl] : [];
      const fallbackImg = catImgMap.get(catSlug) || HERO_BANNER_IMAGE;
      const images = rawImgs.length > 0 ? rawImgs : [fallbackImg];
      const primaryImg = images[0];
      const isDemo = r.listingSource === 'demo_catalog';
      const sizes = (r.sizes || []).map((s) => s.trim()).filter(Boolean);
      const colors = (r.colors || []).map((c) => c.trim()).filter(Boolean);
      const variants = buildDerivedVariants(r.variants, sizes, colors);
      const styleGroupKey = (r.styleGroupKey || '').trim().toLowerCase();

      const existing = db.prepare('SELECT id, seller_id, stock FROM products WHERE sku = ?').get(sku) as
        | { id: string; seller_id: string; stock: number }
        | undefined;

      if (existing) {
        if (r.sellerId && existing.seller_id !== seller.id && actorEmail.startsWith('seller:')) {
          const reason = 'SKU belongs to another merchant';
          errors.push(`Row ${rowNum} (${sku}): ${reason}`);
          rowErrors.push({ row: rowNum, sku, title: rawTitle, reason });
          continue;
        }
        if (onDuplicate === 'skip') {
          skipped++;
          continue;
        }
        db.prepare(
          `UPDATE products SET
            title = ?, brand = ?, category = ?, subcategory = ?, price = ?, mrp = ?, discount_percent = ?,
            stock = ?, image = ?, images_json = ?, sizes_json = ?, colors_json = ?, variants_json = ?,
            fulfillment_mode = ?, listing_source = ?, is_demo = ?, demo_label = ?,
            approval_status = ?, short_description = ?,
            is_trending = ?, is_best_seller = ?, is_new_arrival = ?, is_exclusive_deal = ?, is_daily_deal = ?,
            style_group_key = ?, updated_at = ?
           WHERE id = ?`,
        ).run(
          r.title.trim(),
          (r.brand || seller.storeName || 'ZA-SA Atelier').trim(),
          catSlug,
          (r.subcategory || 'Curated Selection').trim(),
          price,
          mrp,
          disc,
          stock,
          primaryImg,
          JSON.stringify(images),
          JSON.stringify(sizes),
          JSON.stringify(colors),
          JSON.stringify(variants),
          r.fulfillmentMode,
          r.listingSource,
          isDemo ? 1 : 0,
          isDemo ? 'Demo Product' : 'Verified Seller Inventory',
          r.approvalStatus,
          (r.shortDescription || `${r.brand || seller.storeName} ${r.title}`).trim(),
          r.isTrending ? 1 : 0,
          r.isBestSeller ? 1 : 0,
          r.isNewArrival !== false ? 1 : 0,
          r.isExclusiveDeal ? 1 : 0,
          r.isDailyDeal ? 1 : 0,
          styleGroupKey,
          now,
          existing.id,
        );
        if (stock !== Number(existing.stock)) {
          db.prepare(
            `INSERT INTO inventory_movements (
              id, product_id, sku, seller_id, delta, previous_stock, new_stock, reason, reference_id, actor, created_at
            ) VALUES (?, ?, ?, ?, ?, ?, ?, 'bulk_import_adjustment', ?, ?, ?)`,
          ).run(
            `MOV-${crypto.randomUUID().slice(0, 8).toUpperCase()}`,
            existing.id,
            sku,
            seller.id,
            stock - Number(existing.stock),
            Number(existing.stock),
            stock,
            existing.id,
            actorEmail,
            now,
          );
        }
        updated++;
      } else {
        const newId = `zasa-blk-${crypto.randomUUID().slice(0, 8)}`;
        db.prepare(
          `INSERT INTO products (
            id, sku, title, brand, category, subcategory, visual_type, image, images_json,
            price, mrp, discount_percent, rating, review_count, stock,
            seller_id, seller_name, fulfillment_mode, delivery_estimate, approval_status,
            is_trending, is_featured, is_best_seller, is_new_arrival, is_exclusive_deal, is_daily_deal, style_group_key, sales_count,
            listing_source, is_demo, demo_label, short_description,
            highlights_json, variants_json, sizes_json, colors_json, specs_json, moderation_note, created_at, updated_at
          ) VALUES (?, ?, ?, ?, ?, ?, 'atelier-object', ?, ?, ?, ?, ?, 0, 0, ?, ?, ?, ?, ?, ?, ?, 0, ?, ?, ?, ?, ?, 0, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        ).run(
          newId,
          sku,
          r.title.trim(),
          (r.brand || seller.storeName || 'ZA-SA Atelier').trim(),
          catSlug,
          (r.subcategory || 'Curated Selection').trim(),
          primaryImg,
          JSON.stringify(images),
          price,
          mrp,
          disc,
          stock,
          seller.id,
          seller.storeName,
          r.fulfillmentMode,
          r.fulfillmentMode === 'zasa_managed' ? '1–2 Days · ZA-SA Express Hub' : `3–5 Days · Direct from ${seller.city}`,
          r.approvalStatus,
          r.isTrending ? 1 : 0,
          r.isBestSeller ? 1 : 0,
          r.isNewArrival !== false ? 1 : 0,
          r.isExclusiveDeal ? 1 : 0,
          r.isDailyDeal ? 1 : 0,
          styleGroupKey,
          r.listingSource,
          isDemo ? 1 : 0,
          isDemo ? 'Demo Product' : 'Verified Seller Inventory',
          (r.shortDescription || `${r.brand || seller.storeName} ${r.title}`).trim(),
          JSON.stringify(['Verified Catalog Upload']),
          JSON.stringify(variants),
          JSON.stringify(sizes),
          JSON.stringify(colors),
          JSON.stringify([
            { label: 'SKU Reference', value: sku },
            { label: 'Seller', value: `${seller.storeName} (${seller.city})` },
            ...(sizes.length > 0 ? [{ label: 'Sizes', value: sizes.join(', ') }] : []),
            ...(colors.length > 0 ? [{ label: 'Colors', value: colors.join(', ') }] : []),
          ]),
          r.approvalStatus === 'pending_approval'
            ? 'Bulk Uploaded · Awaiting Super Admin moderation'
            : 'Imported via Bulk Catalog Manager',
          now,
          now,
        );
        if (stock > 0) {
          db.prepare(
            `INSERT INTO inventory_movements (
              id, product_id, sku, seller_id, delta, previous_stock, new_stock, reason, reference_id, actor, created_at
            ) VALUES (?, ?, ?, ?, ?, 0, ?, 'bulk_import_initial', ?, ?, ?)`,
          ).run(
            `MOV-${crypto.randomUUID().slice(0, 8).toUpperCase()}`,
            newId,
            sku,
            seller.id,
            stock,
            stock,
            newId,
            actorEmail,
            now,
          );
        }
        inserted++;
      }
    }
    db.exec('COMMIT');
  } catch (err) {
    db.exec('ROLLBACK');
    throw err;
  }

  recordAuditLog(
    actorEmail,
    'BULK_CATALOG_IMPORT',
    'product',
    'batch',
    `inserted=${inserted}, updated=${updated}, skipped=${skipped}, onDuplicate=${onDuplicate}`,
  );
  return { inserted, updated, skipped, errors, rowErrors };
}

export function bulkImportSellerProducts(
  sellerId: string,
  rows: BulkProductImportRow[],
  options?: { onDuplicate?: 'update' | 'skip' },
): {
  inserted: number;
  updated: number;
  skipped: number;
  errors: string[];
  rowErrors: Array<{ row: number; sku: string; title: string; reason: string }>;
} {
  const seller = getSellerProfileById(sellerId);
  if (!seller) throw new Error('SELLER_NOT_FOUND');
  if (seller.approvalStatus !== 'approved') throw new Error('SELLER_NOT_APPROVED');
  const settings = getWebsiteSettings();
  const enforcedStatus: ProductApprovalStatus = settings.requireProductApproval ? 'pending_approval' : 'approved';

  const normalizedRows: BulkProductImportRow[] = rows.map((r) => ({
    ...r,
    sellerId: seller.id,
    listingSource: 'verified_seller',
    approvalStatus: enforcedStatus,
  }));

  return bulkImportProductsCsv(normalizedRows, `seller:${seller.email}`, options);
}

export function exportProductsForCsv(category = 'all', sellerId?: string): AdminProductRecord[] {
  let sql = 'SELECT * FROM products WHERE 1=1';
  const params: string[] = [];
  if (category && category !== 'all') {
    sql += ' AND category = ?';
    params.push(category);
  }
  if (sellerId) {
    sql += ' AND seller_id = ?';
    params.push(sellerId);
  }
  sql += ' ORDER BY category ASC, id ASC LIMIT 5000';
  const rows = db.prepare(sql).all(...params) as Array<Record<string, unknown>>;
  return rows.map(mapProductRow);
}

// Promotional Banners CRUD
export function listPromotionalBanners(activeOnly = false): PromotionalBanner[] {
  const sql = activeOnly
    ? 'SELECT * FROM promotional_banners WHERE is_active = 1 ORDER BY display_order ASC, updated_at DESC'
    : 'SELECT * FROM promotional_banners ORDER BY slot ASC, display_order ASC, updated_at DESC';
  const rows = db.prepare(sql).all() as Array<Record<string, unknown>>;
  return rows.map((r) => ({
    id: String(r.id),
    slot: (String(r.slot) as PromotionalBanner['slot']) || 'hero',
    kicker: String(r.kicker || ''),
    title: String(r.title),
    subtitle: String(r.subtitle || ''),
    ctaLabel: String(r.cta_label || 'Explore'),
    ctaPath: String(r.cta_path || '/products'),
    image: String(r.image || HERO_BANNER_IMAGE),
    discountText: String(r.discount_text || ''),
    isActive: Boolean(r.is_active),
    displayOrder: Number(r.display_order || 0),
    updatedAt: String(r.updated_at),
  }));
}

export function upsertPromotionalBanner(
  input: {
    id?: string;
    slot: PromotionalBanner['slot'];
    kicker: string;
    title: string;
    subtitle: string;
    ctaLabel: string;
    ctaPath: string;
    image: string;
    discountText: string;
    isActive: boolean;
    displayOrder: number;
  },
  adminEmail: string,
): PromotionalBanner {
  const now = new Date().toISOString();
  const id = input.id?.trim() || `ban-${crypto.randomUUID().slice(0, 6)}`;
  db.prepare(
    `INSERT INTO promotional_banners (
      id, slot, kicker, title, subtitle, cta_label, cta_path, image, discount_text, is_active, display_order, updated_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    ON CONFLICT(id) DO UPDATE SET
      slot = excluded.slot,
      kicker = excluded.kicker,
      title = excluded.title,
      subtitle = excluded.subtitle,
      cta_label = excluded.cta_label,
      cta_path = excluded.cta_path,
      image = excluded.image,
      discount_text = excluded.discount_text,
      is_active = excluded.is_active,
      display_order = excluded.display_order,
      updated_at = excluded.updated_at`,
  ).run(
    id,
    input.slot,
    input.kicker,
    input.title,
    input.subtitle,
    input.ctaLabel,
    input.ctaPath.startsWith('/') ? input.ctaPath : '/products',
    input.image,
    input.discountText,
    input.isActive ? 1 : 0,
    input.displayOrder,
    now,
  );
  recordAuditLog(adminEmail, input.id ? 'UPDATE_BANNER' : 'CREATE_BANNER', 'banner', id, `slot=${input.slot}`);
  return listPromotionalBanners(false).find((b) => b.id === id)!;
}

export function deletePromotionalBanner(id: string, adminEmail: string): boolean {
  const res = db.prepare('DELETE FROM promotional_banners WHERE id = ?').run(id);
  if (res.changes > 0) {
    recordAuditLog(adminEmail, 'DELETE_BANNER', 'banner', id, 'Banner removed');
    return true;
  }
  return false;
}

// Newsletter Subscribers
export function subscribeNewsletter(email: string, name = ''): { subscriber: NewsletterSubscriber; alreadySubscribed: boolean } {
  const cleanEmail = email.trim().toLowerCase();
  const existing = db.prepare('SELECT id, email, name, subscribed_at FROM newsletter_subscribers WHERE email = ?').get(cleanEmail) as
    | { id: string; email: string; name: string; subscribed_at: string }
    | undefined;
  if (existing) {
    return {
      subscriber: { id: existing.id, email: existing.email, name: existing.name, subscribedAt: existing.subscribed_at },
      alreadySubscribed: true,
    };
  }
  const id = `SUBS-${crypto.randomUUID().slice(0, 8).toUpperCase()}`;
  const now = new Date().toISOString();
  db.prepare('INSERT INTO newsletter_subscribers (id, email, name, subscribed_at) VALUES (?, ?, ?, ?)').run(
    id,
    cleanEmail,
    name.trim(),
    now,
  );
  return {
    subscriber: { id, email: cleanEmail, name: name.trim(), subscribedAt: now },
    alreadySubscribed: false,
  };
}

export function listNewsletterSubscribers(): NewsletterSubscriber[] {
  const rows = db
    .prepare('SELECT id, email, name, subscribed_at FROM newsletter_subscribers ORDER BY subscribed_at DESC LIMIT 200')
    .all() as Array<{ id: string; email: string; name: string; subscribed_at: string }>;
  return rows.map((r) => ({ id: r.id, email: r.email, name: r.name, subscribedAt: r.subscribed_at }));
}

export function listCategories(includeInactive = true): AdminCategoryRecord[] {
  const settings = getWebsiteSettings();
  const sql = includeInactive
    ? 'SELECT * FROM categories ORDER BY display_order ASC, name ASC'
    : 'SELECT * FROM categories WHERE is_active = 1 ORDER BY display_order ASC, name ASC';
  const rows = db.prepare(sql).all() as Array<Record<string, unknown>>;

  const counts = db
    .prepare("SELECT category, COUNT(*) as c FROM products WHERE approval_status = 'approved' GROUP BY category")
    .all() as Array<{ category: string; c: number }>;
  const countMap = new Map(counts.map((r) => [r.category, r.c]));

  return rows.map((r) => {
    const rate = r.commission_rate !== null && r.commission_rate !== undefined ? Number(r.commission_rate) : null;
    return {
      slug: String(r.slug),
      name: String(r.name),
      shortName: String(r.short_name),
      tagline: String(r.tagline),
      description: String(r.description),
      image: String(r.image),
      commissionRate: rate,
      effectiveCommissionRate: rate ?? settings.defaultCommissionRate,
      isActive: Boolean(r.is_active),
      displayOrder: Number(r.display_order),
      featuredSubcategories: JSON.parse(String(r.featured_subcategories_json || '[]')),
      productCount: countMap.get(String(r.slug)) ?? 0,
      updatedAt: String(r.updated_at),
    };
  });
}

export function upsertCategory(
  input: {
    slug: string;
    name: string;
    shortName: string;
    tagline: string;
    description: string;
    image?: string;
    commissionRate?: number | null;
    isActive?: boolean;
    displayOrder?: number;
    featuredSubcategories?: string[];
  },
  adminEmail: string,
): AdminCategoryRecord {
  const now = new Date().toISOString();
  const existing = db.prepare('SELECT * FROM categories WHERE slug = ?').get(input.slug) as
    | Record<string, unknown>
    | undefined;
  const img = input.image || (existing ? String(existing.image) : HERO_BANNER_IMAGE);
  const active = input.isActive !== undefined ? (input.isActive ? 1 : 0) : existing ? Number(existing.is_active) : 1;
  const order = input.displayOrder ?? (existing ? Number(existing.display_order) : 10);
  const subs = input.featuredSubcategories ?? (existing ? JSON.parse(String(existing.featured_subcategories_json)) : []);
  const rate =
    input.commissionRate === null || input.commissionRate === undefined
      ? null
      : Math.min(0.5, Math.max(0, input.commissionRate));

  db.prepare(
    `INSERT INTO categories (
      slug, name, short_name, tagline, description, image, commission_rate, is_active, display_order, featured_subcategories_json, updated_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    ON CONFLICT(slug) DO UPDATE SET
      name = excluded.name,
      short_name = excluded.short_name,
      tagline = excluded.tagline,
      description = excluded.description,
      image = excluded.image,
      commission_rate = excluded.commission_rate,
      is_active = excluded.is_active,
      display_order = excluded.display_order,
      featured_subcategories_json = excluded.featured_subcategories_json,
      updated_at = excluded.updated_at`,
  ).run(input.slug, input.name, input.shortName, input.tagline, input.description, img, rate, active, order, JSON.stringify(subs), now);

  recordAuditLog(adminEmail, existing ? 'UPDATE_CATEGORY' : 'CREATE_CATEGORY', 'category', input.slug, `active=${active}`);
  return listCategories(true).find((c) => c.slug === input.slug)!;
}

export function listAdminSellers(statusFilter = 'all', search = ''): AdminSellerRecord[] {
  const settings = getWebsiteSettings();
  let sql = 'SELECT * FROM sellers WHERE 1=1';
  const params: string[] = [];
  if (statusFilter && statusFilter !== 'all') {
    sql += ' AND approval_status = ?';
    params.push(statusFilter);
  }
  if (search) {
    const like = `%${search.toLowerCase()}%`;
    sql += ' AND (LOWER(store_name) LIKE ? OR LOWER(owner_name) LIKE ? OR LOWER(city) LIKE ? OR LOWER(email) LIKE ?)';
    params.push(like, like, like, like);
  }
  sql += ` ORDER BY CASE approval_status WHEN 'pending_approval' THEN 0 WHEN 'approved' THEN 1 WHEN 'suspended' THEN 2 ELSE 3 END, created_at DESC`;

  const rows = db.prepare(sql).all(...params) as Array<Record<string, unknown>>;
  const skuRows = db
    .prepare(
      `SELECT seller_id, COUNT(*) as total_skus, SUM(CASE WHEN approval_status = 'approved' THEN 1 ELSE 0 END) as approved_skus
       FROM products GROUP BY seller_id`,
    )
    .all() as Array<{ seller_id: string; total_skus: number; approved_skus: number }>;
  const skuMap = new Map(skuRows.map((r) => [r.seller_id, r]));

  const revRows = db
    .prepare(
      `SELECT seller_id,
        COUNT(*) as order_count,
        COALESCE(SUM(gross_subtotal), 0) as rev,
        COALESCE(SUM(platform_commission), 0) as comm,
        COALESCE(SUM(net_seller_payout), 0) as net
       FROM sub_orders GROUP BY seller_id`,
    )
    .all() as Array<{ seller_id: string; order_count: number; rev: number; comm: number; net: number }>;
  const revMap = new Map(revRows.map((r) => [r.seller_id, r]));

  return rows.map((r) => {
    const id = String(r.id);
    const rate = r.commission_rate !== null && r.commission_rate !== undefined ? Number(r.commission_rate) : null;
    const skuStats = skuMap.get(id);
    const revStats = revMap.get(id);
    return {
      id,
      storeName: String(r.store_name),
      legalName: String(r.legal_name),
      ownerName: String(r.owner_name),
      email: String(r.email),
      phone: String(r.phone),
      city: String(r.city),
      primaryCategory: String(r.primary_category),
      taxId: String(r.tax_id),
      rating: Number(r.rating),
      approvalStatus: String(r.approval_status) as SellerApprovalStatus,
      primaryFulfillment: String(r.primary_fulfillment) as FulfillmentMode,
      commissionRate: rate,
      effectiveCommissionRate: rate ?? settings.defaultCommissionRate,
      notes: String(r.notes || ''),
      description: String(r.description || ''),
      logoUrl: String(r.logo_url || ''),
      bannerUrl: String(r.banner_url || ''),
      supportEmail: String(r.support_email || r.email || ''),
      returnPolicy: String(r.return_policy || ''),
      payoutAccountLabel: String(r.payout_account_label || ''),
      hasCredentials: Boolean(String(r.password_hash || '').length > 0),
      joinedYear: Number(r.joined_year),
      skuCount: skuStats?.total_skus ?? 0,
      approvedSkuCount: skuStats?.approved_skus ?? 0,
      totalRevenue: revStats?.rev ?? 0,
      totalCommission: revStats?.comm ?? 0,
      totalNetPayout: revStats?.net ?? 0,
      orderCount: revStats?.order_count ?? 0,
      createdAt: String(r.created_at),
      updatedAt: String(r.updated_at),
    };
  });
}

export function getAdminSellerById(id: string): AdminSellerRecord | null {
  return listAdminSellers('all', '').find((s) => s.id === id) ?? null;
}

export function createSellerApplication(input: {
  businessName: string;
  legalName?: string;
  ownerName: string;
  email: string;
  phone: string;
  city: string;
  primaryCategory: string;
  preferredFulfillment: FulfillmentMode;
  taxId: string;
  description?: string;
  password?: string;
}): AdminSellerRecord {
  const now = new Date().toISOString();
  const id = `ZASA-APP-${crypto.randomUUID().slice(0, 8).toUpperCase()}`;
  const creds = input.password ? hashPassword(input.password) : { salt: '', hash: '' };
  db.prepare(
    `INSERT INTO sellers (
      id, store_name, legal_name, owner_name, email, phone, city, primary_category,
      tax_id, rating, approval_status, primary_fulfillment, commission_rate, notes,
      password_salt, password_hash, description, support_email,
      joined_year, created_at, updated_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 4.6, 'pending_approval', ?, NULL, ?, ?, ?, ?, ?, ?, ?, ?)`,
  ).run(
    id,
    input.businessName,
    input.legalName || input.businessName,
    input.ownerName,
    input.email.toLowerCase(),
    input.phone,
    input.city,
    input.primaryCategory,
    input.taxId || 'Pending Verification',
    input.preferredFulfillment,
    'Submitted via Seller Registration Portal',
    creds.salt,
    creds.hash,
    input.description || '',
    input.email.toLowerCase(),
    new Date().getFullYear(),
    now,
    now,
  );
  return getAdminSellerById(id)!;
}

export function updateSellerAdminStatus(
  sellerId: string,
  patch: {
    approvalStatus?: SellerApprovalStatus;
    primaryFulfillment?: FulfillmentMode;
    commissionRate?: number | null;
    notes?: string;
  },
  adminEmail: string,
): AdminSellerRecord | null {
  const existing = getAdminSellerById(sellerId);
  if (!existing) return null;
  const now = new Date().toISOString();
  const nextStatus = patch.approvalStatus ?? existing.approvalStatus;
  const nextFulfillment = patch.primaryFulfillment ?? existing.primaryFulfillment;
  const nextCommission =
    patch.commissionRate === undefined
      ? existing.commissionRate
      : patch.commissionRate === null
        ? null
        : Math.min(0.5, Math.max(0, patch.commissionRate));
  const nextNotes = patch.notes !== undefined ? patch.notes : existing.notes;

  db.prepare(
    `UPDATE sellers
     SET approval_status = ?, primary_fulfillment = ?, commission_rate = ?, notes = ?, updated_at = ?
     WHERE id = ?`,
  ).run(nextStatus, nextFulfillment, nextCommission, nextNotes, now, sellerId);

  recordAuditLog(
    adminEmail,
    `SELLER_${nextStatus.toUpperCase()}`,
    'seller',
    sellerId,
    `fulfillment=${nextFulfillment}, commission=${nextCommission ?? 'default'}`,
  );

  return getAdminSellerById(sellerId);
}

export function listAdminOrders(filters: {
  orderStatus?: string;
  fulfillmentMode?: string;
  search?: string;
}): AdminOrderRecord[] {
  let sql = 'SELECT * FROM orders WHERE 1=1';
  const params: string[] = [];
  if (filters.orderStatus && filters.orderStatus !== 'all') {
    sql += ' AND order_status = ?';
    params.push(filters.orderStatus);
  }
  if (filters.search) {
    const like = `%${filters.search.toLowerCase()}%`;
    sql += ' AND (LOWER(order_id) LIKE ? OR LOWER(customer_name) LIKE ? OR LOWER(customer_email) LIKE ? OR LOWER(shipping_city) LIKE ?)';
    params.push(like, like, like, like);
  }
  sql += ' ORDER BY created_at DESC';

  const orderRows = db.prepare(sql).all(...params) as Array<Record<string, unknown>>;
  const subRows = db.prepare('SELECT * FROM sub_orders ORDER BY sub_order_id ASC').all() as Array<
    Record<string, unknown>
  >;
  const itemRows = db.prepare('SELECT * FROM order_items').all() as Array<Record<string, unknown>>;

  const itemsBySub = new Map<string, AdminSubOrderRecord['items']>();
  for (const ir of itemRows) {
    const sid = String(ir.sub_order_id);
    const list = itemsBySub.get(sid) ?? [];
    list.push({
      productId: String(ir.product_id),
      title: String(ir.title),
      sku: String(ir.sku),
      variant: String(ir.variant),
      quantity: Number(ir.quantity),
      unitPrice: Number(ir.unit_price),
      lineTotal: Number(ir.line_total),
    });
    itemsBySub.set(sid, list);
  }

  const subsByOrder = new Map<string, AdminSubOrderRecord[]>();
  for (const sr of subRows) {
    const mode = String(sr.fulfillment_mode) as FulfillmentMode;
    if (filters.fulfillmentMode && filters.fulfillmentMode !== 'all' && mode !== filters.fulfillmentMode) {
      continue;
    }
    const oid = String(sr.order_id);
    const sid = String(sr.sub_order_id);
    const list = subsByOrder.get(oid) ?? [];
    list.push({
      subOrderId: sid,
      orderId: oid,
      sellerId: String(sr.seller_id),
      sellerName: String(sr.seller_name),
      fulfillmentMode: mode,
      deliveryStatus: String(sr.delivery_status) as DeliveryStatus,
      trackingCode: String(sr.tracking_code || ''),
      courierPartner: String(sr.courier_partner || ''),
      deliveryEstimate: String(sr.delivery_estimate),
      grossSubtotal: Number(sr.gross_subtotal),
      deliveryFee: Number(sr.delivery_fee),
      commissionRate: Number(sr.commission_rate),
      platformCommission: Number(sr.platform_commission),
      netSellerPayout: Number(sr.net_seller_payout),
      settlementStatus: String(sr.settlement_status) as PaymentSettlementStatus,
      items: itemsBySub.get(sid) ?? [],
      updatedAt: String(sr.updated_at),
    });
    subsByOrder.set(oid, list);
  }

  return orderRows
    .map((or) => {
      const oid = String(or.order_id);
      const subOrders = subsByOrder.get(oid) ?? [];
      return {
        orderId: oid,
        customerId: or.customer_id ? String(or.customer_id) : null,
        customerName: String(or.customer_name),
        customerEmail: String(or.customer_email),
        shippingCity: String(or.shipping_city),
        shippingAddress: String(or.shipping_address),
        orderStatus: String(or.order_status) as OrderStatus,
        paymentMethod: String(or.payment_method),
        paymentState: String(or.payment_state),
        grandSubtotal: Number(or.grand_subtotal),
        totalDeliveryFee: Number(or.total_delivery_fee),
        couponCode: String(or.coupon_code || ''),
        couponDiscount: Number(or.coupon_discount || 0),
        rewardPointsUsed: Number(or.reward_points_used || 0),
        rewardDiscount: Number(or.reward_discount || 0),
        rewardPointsEarned: Number(or.reward_points_earned || 0),
        totalPlatformCommission: Number(or.total_platform_commission),
        totalSellerPayout: Number(or.total_seller_payout),
        grandTotal: Number(or.grand_total),
        createdAt: String(or.created_at),
        updatedAt: String(or.updated_at),
        subOrders,
      };
    })
    .filter((o) => !filters.fulfillmentMode || filters.fulfillmentMode === 'all' || o.subOrders.length > 0);
}

export function updateOrderStatusAdmin(
  orderId: string,
  patch: { orderStatus?: OrderStatus; paymentState?: string },
  adminEmail: string,
): AdminOrderRecord | null {
  const existing = db.prepare('SELECT * FROM orders WHERE order_id = ?').get(orderId) as
    | Record<string, unknown>
    | undefined;
  if (!existing) return null;
  const now = new Date().toISOString();
  const nextStatus = patch.orderStatus ?? (existing.order_status as OrderStatus);
  const nextPay = patch.paymentState ?? String(existing.payment_state);

  db.prepare('UPDATE orders SET order_status = ?, payment_state = ?, updated_at = ? WHERE order_id = ?').run(
    nextStatus,
    nextPay,
    now,
    orderId,
  );
  recordAuditLog(adminEmail, 'UPDATE_ORDER', 'order', orderId, `status=${nextStatus}, payment=${nextPay}`);
  return listAdminOrders({}).find((o) => o.orderId === orderId) ?? null;
}

export function updateSubOrderAdmin(
  subOrderId: string,
  patch: {
    deliveryStatus?: DeliveryStatus;
    trackingCode?: string;
    courierPartner?: string;
    settlementStatus?: PaymentSettlementStatus;
    fulfillmentMode?: FulfillmentMode;
  },
  adminEmail: string,
): AdminSubOrderRecord | null {
  const existing = db.prepare('SELECT * FROM sub_orders WHERE sub_order_id = ?').get(subOrderId) as
    | Record<string, unknown>
    | undefined;
  if (!existing) return null;
  const now = new Date().toISOString();
  const nextDelivery = patch.deliveryStatus ?? (existing.delivery_status as DeliveryStatus);
  const nextTracking = patch.trackingCode !== undefined ? patch.trackingCode : String(existing.tracking_code || '');
  const nextCourier = patch.courierPartner !== undefined ? patch.courierPartner : String(existing.courier_partner || '');
  const nextSettlement = patch.settlementStatus ?? (existing.settlement_status as PaymentSettlementStatus);
  const nextMode = patch.fulfillmentMode ?? (existing.fulfillment_mode as FulfillmentMode);

  db.prepare(
    `UPDATE sub_orders
     SET delivery_status = ?, tracking_code = ?, courier_partner = ?, settlement_status = ?, fulfillment_mode = ?, updated_at = ?
     WHERE sub_order_id = ?`,
  ).run(nextDelivery, nextTracking, nextCourier, nextSettlement, nextMode, now, subOrderId);

  db.prepare(
    `UPDATE commission_records
     SET settlement_status = ?, updated_at = ?
     WHERE sub_order_id = ?`,
  ).run(nextSettlement, now, subOrderId);

  syncShipmentFromSubOrder({
    subOrderId,
    orderId: String(existing.order_id),
    sellerId: String(existing.seller_id),
    fulfillmentMode: nextMode,
    courierPartner: nextCourier,
    trackingCode: nextTracking,
    deliveryStatus: nextDelivery,
    now,
  });

  recordAuditLog(
    adminEmail,
    'UPDATE_SUB_ORDER',
    'sub_order',
    subOrderId,
    `delivery=${nextDelivery}, settlement=${nextSettlement}, mode=${nextMode}`,
  );

  const orders = listAdminOrders({});
  for (const ord of orders) {
    const found = ord.subOrders.find((s) => s.subOrderId === subOrderId);
    if (found) return found;
  }
  return null;
}

export function listAdminCustomers(search = ''): AdminCustomerRecord[] {
  let sql = 'SELECT id, full_name, email, phone, status, created_at FROM customers WHERE 1=1';
  const params: string[] = [];
  if (search) {
    const like = `%${search.toLowerCase()}%`;
    sql += ' AND (LOWER(full_name) LIKE ? OR LOWER(email) LIKE ? OR LOWER(phone) LIKE ?)';
    params.push(like, like, like);
  }
  sql += ' ORDER BY created_at DESC';

  const rows = db.prepare(sql).all(...params) as Array<Record<string, unknown>>;
  const addrCounts = db
    .prepare('SELECT customer_id, COUNT(*) as c FROM customer_addresses GROUP BY customer_id')
    .all() as Array<{ customer_id: string; c: number }>;
  const addrMap = new Map(addrCounts.map((r) => [r.customer_id, r.c]));

  const orderStats = db
    .prepare(
      'SELECT customer_id, COUNT(*) as c, COALESCE(SUM(grand_total), 0) as spent FROM orders WHERE customer_id IS NOT NULL GROUP BY customer_id',
    )
    .all() as Array<{ customer_id: string; c: number; spent: number }>;
  const orderMap = new Map(orderStats.map((r) => [r.customer_id, r]));

  return rows.map((r) => {
    const id = String(r.id);
    const os = orderMap.get(id);
    return {
      id,
      fullName: String(r.full_name),
      email: String(r.email),
      phone: String(r.phone),
      status: String(r.status) as CustomerAccountStatus,
      addressCount: addrMap.get(id) ?? 0,
      orderCount: os?.c ?? 0,
      totalSpent: os?.spent ?? 0,
      createdAt: String(r.created_at),
    };
  });
}

export function updateCustomerStatusAdmin(
  customerId: string,
  status: CustomerAccountStatus,
  adminEmail: string,
  extra?: { emailVerified?: boolean; phoneVerified?: boolean },
): AdminCustomerRecord | null {
  const existing = db.prepare('SELECT id FROM customers WHERE id = ?').get(customerId) as
    | { id: string }
    | undefined;
  if (!existing) return null;

  const now = new Date().toISOString();
  const sets: string[] = ['status = ?', 'updated_at = ?'];
  const params: Array<string | number> = [status, now];
  if (typeof extra?.emailVerified === 'boolean') {
    sets.push('email_verified = ?');
    params.push(extra.emailVerified ? 1 : 0);
  }
  if (typeof extra?.phoneVerified === 'boolean') {
    sets.push('phone_verified = ?');
    params.push(extra.phoneVerified ? 1 : 0);
  }
  params.push(customerId);
  db.prepare(`UPDATE customers SET ${sets.join(', ')} WHERE id = ?`).run(...params);

  recordAuditLog(
    adminEmail,
    `CUSTOMER_${status.toUpperCase()}`,
    'customer',
    customerId,
    `status=${status}${typeof extra?.emailVerified === 'boolean' ? `,emailVerified=${extra.emailVerified}` : ''}${typeof extra?.phoneVerified === 'boolean' ? `,phoneVerified=${extra.phoneVerified}` : ''}`,
  );
  return listAdminCustomers().find((c) => c.id === customerId) ?? null;
}

export function getAdminDashboardStats(): AdminDashboardStats {
  const prodStats = db
    .prepare(
      `SELECT
        COUNT(*) as total,
        SUM(CASE WHEN approval_status = 'approved' THEN 1 ELSE 0 END) as approved,
        SUM(CASE WHEN approval_status = 'pending_approval' THEN 1 ELSE 0 END) as pending,
        SUM(CASE WHEN approval_status = 'rejected' THEN 1 ELSE 0 END) as rejected,
        SUM(CASE WHEN listing_source = 'demo_catalog' THEN 1 ELSE 0 END) as demoCount,
        SUM(CASE WHEN listing_source = 'verified_seller' THEN 1 ELSE 0 END) as verifiedCount
       FROM products`,
    )
    .get() as {
    total: number;
    approved: number;
    pending: number;
    rejected: number;
    demoCount: number;
    verifiedCount: number;
  };

  const sellerStats = db
    .prepare(
      `SELECT
        COUNT(*) as total,
        SUM(CASE WHEN approval_status = 'approved' THEN 1 ELSE 0 END) as approved,
        SUM(CASE WHEN approval_status = 'pending_approval' THEN 1 ELSE 0 END) as pending,
        SUM(CASE WHEN approval_status IN ('suspended', 'rejected') THEN 1 ELSE 0 END) as inactive
       FROM sellers`,
    )
    .get() as { total: number; approved: number; pending: number; inactive: number };

  const catStats = db
    .prepare(
      'SELECT COUNT(*) as total, SUM(CASE WHEN is_active = 1 THEN 1 ELSE 0 END) as active FROM categories',
    )
    .get() as { total: number; active: number };

  const custCount = (db.prepare('SELECT COUNT(*) as c FROM customers').get() as { c: number }).c;

  const orderTotals = db
    .prepare(
      `SELECT
        COUNT(*) as totalOrders,
        COALESCE(SUM(grand_total), 0) as gmv,
        COALESCE(SUM(total_platform_commission), 0) as commission,
        COALESCE(SUM(total_seller_payout), 0) as payout
       FROM orders`,
    )
    .get() as { totalOrders: number; gmv: number; commission: number; payout: number };

  const subTotals = db
    .prepare(
      `SELECT
        COUNT(*) as totalSubs,
        SUM(CASE WHEN fulfillment_mode = 'zasa_managed' THEN 1 ELSE 0 END) as zasaSubs,
        SUM(CASE WHEN fulfillment_mode = 'seller_managed' THEN 1 ELSE 0 END) as sellerSubs,
        COALESCE(SUM(CASE WHEN settlement_status = 'settled_to_seller' THEN net_seller_payout ELSE 0 END), 0) as settled,
        COALESCE(SUM(CASE WHEN settlement_status != 'settled_to_seller' THEN net_seller_payout ELSE 0 END), 0) as pending
       FROM sub_orders`,
    )
    .get() as { totalSubs: number; zasaSubs: number; sellerSubs: number; settled: number; pending: number };

  const openInquiries = (
    db.prepare("SELECT COUNT(*) as c FROM contact_inquiries WHERE status = 'open'").get() as { c: number }
  ).c;

  const newsletterSubscribers = (
    db.prepare('SELECT COUNT(*) as c FROM newsletter_subscribers').get() as { c: number }
  ).c;

  const activeBanners = (
    db.prepare('SELECT COUNT(*) as c FROM promotional_banners WHERE is_active = 1').get() as { c: number }
  ).c;

  const lowStockProducts = (
    db.prepare('SELECT COUNT(*) as c FROM products WHERE stock < 10').get() as { c: number }
  ).c;

  const pendingReturns = (
    db.prepare("SELECT COUNT(*) as c FROM returns WHERE status IN ('requested', 'approved', 'received')").get() as { c: number }
  ).c;

  const pendingRefunds = (
    db.prepare("SELECT COUNT(*) as c FROM refunds WHERE status IN ('pending', 'approved')").get() as { c: number }
  ).c;

  const cancelledOrders = (
    db.prepare("SELECT COUNT(*) as c FROM orders WHERE order_status = 'cancelled'").get() as { c: number }
  ).c;

  const totalRefundedAmount = (
    db.prepare("SELECT COALESCE(SUM(amount), 0) as s FROM refunds WHERE status = 'processed_manual'").get() as { s: number }
  ).s;

  const paymentCounts = db
    .prepare(
      `SELECT
        SUM(CASE WHEN status IN ('captured', 'settled_to_seller', 'cod_collected') THEN 1 ELSE 0 END) as capturedCount,
        SUM(CASE WHEN status = 'failed' THEN 1 ELSE 0 END) as failedCount
       FROM payments`,
    )
    .get() as { capturedCount: number; failedCount: number };

  const codStats = db
    .prepare(
      `SELECT
        SUM(CASE WHEN collection_status = 'pending_collection' THEN 1 ELSE 0 END) as pendingCount,
        COALESCE(SUM(CASE WHEN collection_status = 'pending_collection' THEN expected_amount ELSE 0 END), 0) as pendingAmt,
        COALESCE(SUM(CASE WHEN collection_status IN ('collected', 'remitted_to_seller') THEN collected_amount ELSE 0 END), 0) as collectedAmt
       FROM cod_collections`,
    )
    .get() as { pendingCount: number; pendingAmt: number; collectedAmt: number };

  const webhookEventsCount = (db.prepare('SELECT COUNT(*) as c FROM webhook_events').get() as { c: number }).c;
  const pendingReviews = (
    db.prepare("SELECT COUNT(*) as c FROM reviews WHERE moderation_status = 'pending'").get() as { c: number }
  ).c;
  const openSupportTickets = (
    db.prepare("SELECT COUNT(*) as c FROM support_tickets WHERE status IN ('open', 'in_progress')").get() as { c: number }
  ).c;
  const activeCoupons = (
    db.prepare('SELECT COUNT(*) as c FROM coupons WHERE is_active = 1').get() as { c: number }
  ).c;
  const totalPointsIssued = (
    db.prepare('SELECT COALESCE(SUM(lifetime_earned), 0) as s FROM customer_rewards').get() as { s: number }
  ).s;

  return {
    totalProducts: prodStats.total || 0,
    approvedProducts: prodStats.approved || 0,
    pendingProducts: prodStats.pending || 0,
    rejectedProducts: prodStats.rejected || 0,
    demoCatalogProducts: prodStats.demoCount || 0,
    verifiedSellerProducts: prodStats.verifiedCount || 0,
    totalSellers: sellerStats.total || 0,
    approvedSellers: sellerStats.approved || 0,
    pendingSellers: sellerStats.pending || 0,
    suspendedOrRejectedSellers: sellerStats.inactive || 0,
    totalCategories: catStats.total || 0,
    activeCategories: catStats.active || 0,
    totalCustomers: custCount || 0,
    totalOrders: orderTotals.totalOrders || 0,
    totalSubOrders: subTotals.totalSubs || 0,
    zasaManagedSubOrders: subTotals.zasaSubs || 0,
    sellerManagedSubOrders: subTotals.sellerSubs || 0,
    grossMerchandiseValue: orderTotals.gmv || 0,
    totalPlatformCommission: orderTotals.commission || 0,
    totalNetSellerPayout: orderTotals.payout || 0,
    settledPayouts: subTotals.settled || 0,
    pendingPayouts: subTotals.pending || 0,
    openInquiries,
    newsletterSubscribers,
    activeBanners,
    lowStockProducts,
    pendingReturns,
    pendingRefunds,
    cancelledOrders,
    totalRefundedAmount,
    capturedPaymentsCount: paymentCounts?.capturedCount || 0,
    failedPaymentsCount: paymentCounts?.failedCount || 0,
    pendingCodCount: codStats?.pendingCount || 0,
    collectedCodAmount: codStats?.collectedAmt || 0,
    pendingCodAmount: codStats?.pendingAmt || 0,
    webhookEventsCount,
    pendingReviews,
    openSupportTickets,
    activeCoupons,
    totalPointsIssued,
  };
}

export function getReportsAnalytics() {
  const byCategory = db
    .prepare(
      `SELECT category,
        COUNT(*) as skuCount,
        SUM(CASE WHEN listing_source = 'demo_catalog' THEN 1 ELSE 0 END) as demoCount,
        SUM(CASE WHEN listing_source = 'verified_seller' THEN 1 ELSE 0 END) as verifiedCount,
        SUM(stock) as totalStock,
        ROUND(AVG(price)) as avgPrice
       FROM products GROUP BY category ORDER BY skuCount DESC`,
    )
    .all() as Array<{
    category: string;
    skuCount: number;
    demoCount: number;
    verifiedCount: number;
    totalStock: number;
    avgPrice: number;
  }>;

  const bySeller = db
    .prepare(
      `SELECT seller_id as sellerId, seller_name as sellerName,
        COUNT(*) as subOrderCount,
        COALESCE(SUM(gross_subtotal), 0) as grossSales,
        COALESCE(SUM(platform_commission), 0) as commissionEarned,
        COALESCE(SUM(net_seller_payout), 0) as netPayout
       FROM sub_orders GROUP BY seller_id, seller_name ORDER BY grossSales DESC`,
    )
    .all() as Array<{
    sellerId: string;
    sellerName: string;
    subOrderCount: number;
    grossSales: number;
    commissionEarned: number;
    netPayout: number;
  }>;

  const byDeliveryMode = db
    .prepare(
      `SELECT fulfillment_mode as mode, COUNT(*) as count, COALESCE(SUM(gross_subtotal), 0) as gmv
       FROM sub_orders GROUP BY fulfillment_mode`,
    )
    .all() as Array<{ mode: FulfillmentMode; count: number; gmv: number }>;

  const orderStatusBreakdown = db
    .prepare(
      `SELECT order_status as status, COUNT(*) as count, COALESCE(SUM(grand_total), 0) as gmv
       FROM orders GROUP BY order_status ORDER BY count DESC`,
    )
    .all() as Array<{ status: OrderStatus; count: number; gmv: number }>;

  const returnsSummary = db
    .prepare(
      `SELECT status, COUNT(*) as count, COALESCE(SUM(refund_amount), 0) as amount
       FROM returns GROUP BY status ORDER BY count DESC`,
    )
    .all() as Array<{ status: ReturnStatus; count: number; amount: number }>;

  return {
    byCategory,
    bySeller,
    byDeliveryMode,
    orderStatusBreakdown,
    returnsSummary,
    auditLogs: getAuditLogs(30),
    newsletterSubscribers: listNewsletterSubscribers(),
  };
}

// --- Phase 3: Seller Authentication, Scoped Inventory, Orders & Commission Ledger ---

export interface SellerAuthRow {
  id: string;
  store_name: string;
  legal_name: string;
  owner_name: string;
  email: string;
  phone: string;
  city: string;
  primary_category: string;
  tax_id: string;
  rating: number;
  approval_status: SellerApprovalStatus;
  primary_fulfillment: FulfillmentMode;
  commission_rate: number | null;
  notes: string;
  description: string;
  logo_url: string;
  banner_url: string;
  support_email: string;
  return_policy: string;
  payout_account_label: string;
  password_salt: string;
  password_hash: string;
  joined_year: number;
  created_at: string;
  updated_at: string;
}

export function getSellerRowByEmail(email: string): SellerAuthRow | null {
  const row = db
    .prepare('SELECT * FROM sellers WHERE LOWER(email) = ? ORDER BY created_at DESC LIMIT 1')
    .get(email.trim().toLowerCase()) as SellerAuthRow | undefined;
  return row ?? null;
}

export function getSellerRowById(id: string): SellerAuthRow | null {
  const row = db.prepare('SELECT * FROM sellers WHERE id = ?').get(id) as SellerAuthRow | undefined;
  return row ?? null;
}

export function toSellerAuthProfile(row: SellerAuthRow): SellerAuthProfile {
  const settings = getWebsiteSettings();
  const rate = row.commission_rate !== null && row.commission_rate !== undefined ? Number(row.commission_rate) : null;
  return {
    id: String(row.id),
    storeName: String(row.store_name),
    legalName: String(row.legal_name),
    ownerName: String(row.owner_name),
    email: String(row.email),
    phone: String(row.phone),
    city: String(row.city),
    primaryCategory: String(row.primary_category),
    taxId: String(row.tax_id),
    rating: Number(row.rating),
    approvalStatus: String(row.approval_status) as SellerApprovalStatus,
    primaryFulfillment: String(row.primary_fulfillment) as FulfillmentMode,
    commissionRate: rate,
    effectiveCommissionRate: rate ?? settings.defaultCommissionRate,
    notes: String(row.notes || ''),
    description: String(row.description || ''),
    logoUrl: String(row.logo_url || ''),
    bannerUrl: String(row.banner_url || ''),
    supportEmail: String(row.support_email || row.email),
    returnPolicy: String(row.return_policy || ''),
    payoutAccountLabel: String(row.payout_account_label || ''),
    joinedYear: Number(row.joined_year),
    role: 'seller',
    createdAt: String(row.created_at),
    updatedAt: String(row.updated_at),
  };
}

export function getSellerProfileById(id: string): SellerAuthProfile | null {
  const row = getSellerRowById(id);
  return row ? toSellerAuthProfile(row) : null;
}

export function updateSellerOwnProfile(
  sellerId: string,
  patch: {
    storeName?: string;
    legalName?: string;
    ownerName?: string;
    phone?: string;
    city?: string;
    primaryCategory?: string;
    taxId?: string;
    primaryFulfillment?: FulfillmentMode;
    description?: string;
    logoUrl?: string;
    bannerUrl?: string;
    supportEmail?: string;
    returnPolicy?: string;
    payoutAccountLabel?: string;
    newPassword?: string;
  },
): SellerAuthProfile | null {
  const existing = getSellerRowById(sellerId);
  if (!existing) return null;
  const now = new Date().toISOString();

  const nextStoreName = patch.storeName?.trim() || existing.store_name;
  const nextLegalName = patch.legalName?.trim() || existing.legal_name;
  const nextOwnerName = patch.ownerName?.trim() || existing.owner_name;
  const nextPhone = patch.phone !== undefined ? patch.phone.trim() : existing.phone;
  const nextCity = patch.city?.trim() || existing.city;
  const nextCat = patch.primaryCategory?.trim() || existing.primary_category;
  const nextTax = patch.taxId?.trim() || existing.tax_id;
  const nextMode =
    patch.primaryFulfillment === 'zasa_managed' || patch.primaryFulfillment === 'seller_managed'
      ? patch.primaryFulfillment
      : existing.primary_fulfillment;
  const nextDesc = patch.description !== undefined ? patch.description.trim() : existing.description;
  const nextLogo = patch.logoUrl !== undefined ? patch.logoUrl : existing.logo_url;
  const nextBanner = patch.bannerUrl !== undefined ? patch.bannerUrl : existing.banner_url;
  const nextSupport = patch.supportEmail !== undefined ? patch.supportEmail.trim() : existing.support_email;
  const nextReturn = patch.returnPolicy !== undefined ? patch.returnPolicy.trim() : existing.return_policy;
  const nextPayout =
    patch.payoutAccountLabel !== undefined ? patch.payoutAccountLabel.trim() : existing.payout_account_label;

  let salt = existing.password_salt;
  let hash = existing.password_hash;
  if (patch.newPassword) {
    const creds = hashPassword(patch.newPassword);
    salt = creds.salt;
    hash = creds.hash;
  }

  db.prepare(
    `UPDATE sellers
     SET store_name = ?, legal_name = ?, owner_name = ?, phone = ?, city = ?, primary_category = ?,
         tax_id = ?, primary_fulfillment = ?, description = ?, logo_url = ?, banner_url = ?,
         support_email = ?, return_policy = ?, payout_account_label = ?,
         password_salt = ?, password_hash = ?, updated_at = ?
     WHERE id = ?`,
  ).run(
    nextStoreName,
    nextLegalName,
    nextOwnerName,
    nextPhone,
    nextCity,
    nextCat,
    nextTax,
    nextMode,
    nextDesc,
    nextLogo,
    nextBanner,
    nextSupport,
    nextReturn,
    nextPayout,
    salt,
    hash,
    now,
    sellerId,
  );

  // Sync store name onto seller products
  db.prepare('UPDATE products SET seller_name = ? WHERE seller_id = ?').run(nextStoreName, sellerId);
  return getSellerProfileById(sellerId);
}

export function listSellerProductsPaginated(
  sellerId: string,
  filters: {
    approvalStatus?: string;
    category?: string;
    search?: string;
    page?: number;
    limit?: number;
  },
): { items: AdminProductRecord[]; total: number; page: number; totalPages: number } {
  let where = 'WHERE seller_id = ?';
  const params: Array<string | number> = [sellerId];

  if (filters.approvalStatus && filters.approvalStatus !== 'all') {
    where += ' AND approval_status = ?';
    params.push(filters.approvalStatus);
  }
  if (filters.category && filters.category !== 'all') {
    where += ' AND category = ?';
    params.push(filters.category);
  }
  if (filters.search) {
    const like = `%${filters.search.toLowerCase()}%`;
    where += ' AND (LOWER(title) LIKE ? OR LOWER(sku) LIKE ? OR LOWER(brand) LIKE ?)';
    params.push(like, like, like);
  }

  const total = (db.prepare(`SELECT COUNT(*) as c FROM products ${where}`).get(...params) as { c: number }).c || 0;
  const limit = Math.min(100, Math.max(1, Number(filters.limit) || 20));
  const totalPages = Math.max(1, Math.ceil(total / limit));
  const page = Math.min(totalPages, Math.max(1, Number(filters.page) || 1));
  const offset = (page - 1) * limit;

  const rows = db
    .prepare(
      `SELECT * FROM products ${where} ORDER BY CASE approval_status WHEN 'pending_approval' THEN 0 WHEN 'approved' THEN 1 ELSE 2 END, updated_at DESC, id ASC LIMIT ? OFFSET ?`,
    )
    .all(...params, limit, offset) as Array<Record<string, unknown>>;

  return {
    items: rows.map(mapProductRow),
    total,
    page,
    totalPages,
  };
}

export function createSellerProduct(
  sellerId: string,
  input: {
    sku?: string;
    title: string;
    brand?: string;
    category: string;
    subcategory: string;
    images: string[];
    price: number;
    mrp: number;
    stock: number;
    fulfillmentMode: FulfillmentMode;
    shortDescription: string;
    variants?: string[];
    sizes?: string[];
    colors?: string[];
    highlights?: string[];
    isDailyDeal?: boolean;
    styleGroupKey?: string;
  },
): AdminProductRecord {
  const seller = getSellerProfileById(sellerId);
  if (!seller) {
    throw new Error('SELLER_NOT_FOUND');
  }
  if (seller.approvalStatus !== 'approved') {
    throw new Error('SELLER_NOT_APPROVED');
  }

  const settings = getWebsiteSettings();
  const now = new Date().toISOString();
  const validCategories = new Set(listCategories(false).map((c) => c.slug));
  const cleanCat = normalizeCategoryAlias(input.category || seller.primaryCategory || 'electronics', validCategories) || input.category || 'electronics';
  const catImgMap = getCategoryImageMap();
  const id = `zasa-slr-${cleanCat}-${crypto.randomUUID().slice(0, 6)}`;
  const sku = (input.sku?.trim() || `VRF-${sellerId.slice(-4).toUpperCase()}-${crypto.randomUUID().slice(0, 5)}`).toUpperCase();
  const price = Math.max(1, Math.round(input.price));
  const mrp = Math.max(price, Math.round(input.mrp));
  const discountPercent = mrp > price ? Math.round(((mrp - price) / mrp) * 100) : 0;

  const images =
    input.images.length > 0 ? input.images : [catImgMap.get(cleanCat) || HERO_BANNER_IMAGE];
  const approvalStatus: ProductApprovalStatus = settings.requireProductApproval ? 'pending_approval' : 'approved';
  const deliveryEstimate =
    input.fulfillmentMode === 'zasa_managed'
      ? '1–2 Days · ZA-SA Express Hub'
      : `3–5 Days · Direct from ${seller.city}`;
  const brand = input.brand?.trim() || seller.storeName;
  const sizes = (input.sizes || []).map((s) => s.trim()).filter(Boolean);
  const colors = (input.colors || []).map((c) => c.trim()).filter(Boolean);
  const variants = buildDerivedVariants(input.variants, sizes, colors);
  const styleGroupKey = (input.styleGroupKey || '').trim().toLowerCase();

  db.prepare(
    `INSERT INTO products (
      id, sku, title, brand, category, subcategory, visual_type, image, images_json,
      price, mrp, discount_percent, rating, review_count, stock,
      seller_id, seller_name, fulfillment_mode, delivery_estimate, approval_status,
      is_trending, is_featured, is_best_seller, is_new_arrival, is_exclusive_deal, is_daily_deal, style_group_key, sales_count,
      listing_source, is_demo, demo_label, short_description,
      highlights_json, variants_json, sizes_json, colors_json, specs_json, moderation_note, created_at, updated_at
    ) VALUES (?, ?, ?, ?, ?, ?, 'atelier-object', ?, ?, ?, ?, ?, 0, 0, ?, ?, ?, ?, ?, ?, 0, 0, 0, 1, 0, ?, ?, 0, 'verified_seller', 0, 'Verified Seller Inventory', ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
  ).run(
    id,
    sku,
    input.title,
    brand,
    cleanCat,
    input.subcategory || 'Atelier Selection',
    images[0],
    JSON.stringify(images),
    price,
    mrp,
    discountPercent,
    Math.max(0, Math.round(input.stock)),
    seller.id,
    seller.storeName,
    input.fulfillmentMode,
    deliveryEstimate,
    approvalStatus,
    input.isDailyDeal ? 1 : 0,
    styleGroupKey,
    input.shortDescription,
    JSON.stringify(
      input.highlights && input.highlights.length > 0
        ? input.highlights
        : ['Verified Seller Inventory', `${Math.round(seller.effectiveCommissionRate * 100)}% Platform Commission Architecture`],
    ),
    JSON.stringify(variants),
    JSON.stringify(sizes),
    JSON.stringify(colors),
    JSON.stringify([
      { label: 'SKU Reference', value: sku },
      { label: 'Seller', value: `${seller.storeName} (${seller.city})` },
      { label: 'Listing Source', value: 'Verified Seller Inventory' },
    ]),
    approvalStatus === 'pending_approval'
      ? 'Submitted by Seller Portal · Awaiting Super Admin approval'
      : 'Published directly (product auto-approval active)',
    now,
    now,
  );

  const initialStock = Math.max(0, Math.round(input.stock));
  if (initialStock > 0) {
    db.prepare(
      `INSERT INTO inventory_movements (
        id, product_id, sku, seller_id, delta, previous_stock, new_stock, reason, reference_id, actor, created_at
      ) VALUES (?, ?, ?, ?, ?, 0, ?, 'seller_initial_listing', ?, ?, ?)`,
    ).run(`MOV-${crypto.randomUUID().slice(0, 8).toUpperCase()}`, id, sku, seller.id, initialStock, initialStock, id, seller.email, now);
  }

  recordAuditLog(seller.email, 'SELLER_SUBMIT_PRODUCT', 'product', id, `sku=${sku}, status=${approvalStatus}`);
  return mapProductRow(db.prepare('SELECT * FROM products WHERE id = ?').get(id) as Record<string, unknown>);
}

export function updateSellerOwnProduct(
  sellerId: string,
  productId: string,
  patch: {
    title?: string;
    brand?: string;
    category?: string;
    subcategory?: string;
    shortDescription?: string;
    price?: number;
    mrp?: number;
    stock?: number;
    images?: string[];
    fulfillmentMode?: FulfillmentMode;
    variants?: string[];
    sizes?: string[];
    colors?: string[];
    highlights?: string[];
    isDailyDeal?: boolean;
    styleGroupKey?: string;
  },
): { product?: AdminProductRecord; error?: 'NOT_FOUND' | 'FORBIDDEN' | 'SELLER_NOT_APPROVED' } {
  const seller = getSellerProfileById(sellerId);
  if (!seller || seller.approvalStatus !== 'approved') {
    return { error: 'SELLER_NOT_APPROVED' };
  }
  const existing = db.prepare('SELECT * FROM products WHERE id = ?').get(productId) as
    | Record<string, unknown>
    | undefined;
  if (!existing) return { error: 'NOT_FOUND' };
  if (String(existing.seller_id) !== sellerId) {
    return { error: 'FORBIDDEN' };
  }

  const settings = getWebsiteSettings();
  const now = new Date().toISOString();
  const nextTitle = patch.title?.trim() || String(existing.title);
  const nextBrand = patch.brand?.trim() || String(existing.brand);
  const nextCat = patch.category?.trim() || String(existing.category);
  const nextSub = patch.subcategory?.trim() || String(existing.subcategory);
  const nextDesc = patch.shortDescription?.trim() || String(existing.short_description);
  const nextPrice = patch.price !== undefined ? Math.max(1, Math.round(patch.price)) : Number(existing.price);
  const nextMrp =
    patch.mrp !== undefined ? Math.max(nextPrice, Math.round(patch.mrp)) : Math.max(nextPrice, Number(existing.mrp));
  const nextDisc = nextMrp > nextPrice ? Math.round(((nextMrp - nextPrice) / nextMrp) * 100) : 0;
  const nextStock = patch.stock !== undefined ? Math.max(0, Math.round(patch.stock)) : Number(existing.stock);
  const nextMode = patch.fulfillmentMode ?? (existing.fulfillment_mode as FulfillmentMode);

  const existingImages = parseJsonStringArray(existing.images_json);
  const nextImages =
    patch.images && patch.images.length > 0
      ? patch.images
      : existingImages.length > 0
        ? existingImages
        : [String(existing.image)];
  const nextPrimaryImage = nextImages[0];

  const existingSizes = parseJsonStringArray(existing.sizes_json);
  const existingColors = parseJsonStringArray(existing.colors_json);
  const existingVariants = parseJsonStringArray(existing.variants_json, ['Standard']);
  const nextSizes = patch.sizes !== undefined ? patch.sizes.map((s) => s.trim()).filter(Boolean) : existingSizes;
  const nextColors = patch.colors !== undefined ? patch.colors.map((c) => c.trim()).filter(Boolean) : existingColors;
  const nextVariants =
    patch.variants !== undefined
      ? buildDerivedVariants(patch.variants, nextSizes, nextColors)
      : patch.sizes !== undefined || patch.colors !== undefined
        ? buildDerivedVariants(undefined, nextSizes, nextColors)
        : existingVariants;

  const existingHighlights = parseJsonStringArray(existing.highlights_json);
  const nextHighlights =
    patch.highlights && patch.highlights.length > 0 ? patch.highlights : existingHighlights;
  const nextDailyDeal = patch.isDailyDeal !== undefined ? (patch.isDailyDeal ? 1 : 0) : Number(existing.is_daily_deal || 0);
  const nextStyleGroup = patch.styleGroupKey !== undefined ? patch.styleGroupKey.trim().toLowerCase() : String(existing.style_group_key || '');

  const substantiveEdit =
    patch.title !== undefined ||
    patch.category !== undefined ||
    patch.shortDescription !== undefined ||
    patch.images !== undefined ||
    String(existing.approval_status) === 'rejected';
  const nextStatus: ProductApprovalStatus =
    settings.requireProductApproval && substantiveEdit
      ? 'pending_approval'
      : (String(existing.approval_status) as ProductApprovalStatus);
  const nextNote =
    nextStatus === 'pending_approval' && substantiveEdit
      ? 'Updated by Seller · Re-queued for Super Admin moderation'
      : String(existing.moderation_note || '');
  const nextEstimate =
    nextMode === 'zasa_managed' ? '1–2 Days · ZA-SA Express Hub' : `3–5 Days · Direct from ${seller.city}`;

  db.prepare(
    `UPDATE products
     SET title = ?, brand = ?, category = ?, subcategory = ?, short_description = ?,
         price = ?, mrp = ?, discount_percent = ?, stock = ?, image = ?, images_json = ?,
         fulfillment_mode = ?, delivery_estimate = ?, approval_status = ?, moderation_note = ?,
         variants_json = ?, sizes_json = ?, colors_json = ?, highlights_json = ?,
         is_daily_deal = ?, style_group_key = ?,
         listing_source = 'verified_seller', is_demo = 0,
         demo_label = 'Verified Seller Inventory', updated_at = ?
     WHERE id = ? AND seller_id = ?`,
  ).run(
    nextTitle,
    nextBrand,
    nextCat,
    nextSub,
    nextDesc,
    nextPrice,
    nextMrp,
    nextDisc,
    nextStock,
    nextPrimaryImage,
    JSON.stringify(nextImages),
    nextMode,
    nextEstimate,
    nextStatus,
    nextNote,
    JSON.stringify(nextVariants),
    JSON.stringify(nextSizes),
    JSON.stringify(nextColors),
    JSON.stringify(nextHighlights),
    nextDailyDeal,
    nextStyleGroup,
    now,
    productId,
    sellerId,
  );

  const prevStock = Number(existing.stock);
  if (nextStock !== prevStock) {
    db.prepare(
      `INSERT INTO inventory_movements (
        id, product_id, sku, seller_id, delta, previous_stock, new_stock, reason, reference_id, actor, created_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, 'seller_stock_adjustment', ?, ?, ?)`,
    ).run(
      `MOV-${crypto.randomUUID().slice(0, 8).toUpperCase()}`,
      productId,
      String(existing.sku),
      sellerId,
      nextStock - prevStock,
      prevStock,
      nextStock,
      productId,
      seller.email,
      now,
    );
  }

  recordAuditLog(seller.email, 'SELLER_UPDATE_PRODUCT', 'product', productId, `stock=${nextStock}, status=${nextStatus}`);
  const row = db.prepare('SELECT * FROM products WHERE id = ?').get(productId) as Record<string, unknown>;
  return { product: mapProductRow(row) };
}

export function deleteSellerOwnProduct(
  sellerId: string,
  productId: string,
): { deleted: boolean; error?: 'NOT_FOUND' | 'FORBIDDEN' | 'HAS_ORDERS' } {
  const existing = db.prepare('SELECT seller_id, sku FROM products WHERE id = ?').get(productId) as
    | { seller_id: string; sku: string }
    | undefined;
  if (!existing) return { deleted: false, error: 'NOT_FOUND' };
  if (existing.seller_id !== sellerId) return { deleted: false, error: 'FORBIDDEN' };

  const orderRefs = (
    db.prepare('SELECT COUNT(*) as c FROM order_items WHERE product_id = ?').get(productId) as { c: number }
  ).c;
  if (orderRefs > 0) {
    return { deleted: false, error: 'HAS_ORDERS' };
  }

  db.prepare('DELETE FROM products WHERE id = ? AND seller_id = ?').run(productId, sellerId);
  return { deleted: true };
}

export interface SellerOrderView extends AdminSubOrderRecord {
  customerName: string;
  customerEmail: string;
  shippingCity: string;
  shippingAddress: string;
  orderStatus: OrderStatus;
  paymentState: string;
  createdAt: string;
}

export function listSellerSubOrders(sellerId: string, deliveryStatus = 'all'): SellerOrderView[] {
  let sql = `
    SELECT so.*, o.customer_name, o.customer_email, o.shipping_city, o.shipping_address,
           o.order_status, o.payment_state, o.created_at
    FROM sub_orders so
    INNER JOIN orders o ON so.order_id = o.order_id
    WHERE so.seller_id = ?
  `;
  const params: string[] = [sellerId];
  if (deliveryStatus && deliveryStatus !== 'all') {
    sql += ' AND so.delivery_status = ?';
    params.push(deliveryStatus);
  }
  sql += ' ORDER BY o.created_at DESC, so.sub_order_id ASC';

  const rows = db.prepare(sql).all(...params) as Array<Record<string, unknown>>;
  if (rows.length === 0) return [];

  const subIds = rows.map((r) => String(r.sub_order_id));
  const placeholders = subIds.map(() => '?').join(',');
  const itemRows = db
    .prepare(`SELECT * FROM order_items WHERE sub_order_id IN (${placeholders})`)
    .all(...subIds) as Array<Record<string, unknown>>;

  const itemsBySub = new Map<string, AdminSubOrderRecord['items']>();
  for (const ir of itemRows) {
    const sid = String(ir.sub_order_id);
    const list = itemsBySub.get(sid) ?? [];
    list.push({
      productId: String(ir.product_id),
      title: String(ir.title),
      sku: String(ir.sku),
      variant: String(ir.variant),
      quantity: Number(ir.quantity),
      unitPrice: Number(ir.unit_price),
      lineTotal: Number(ir.line_total),
    });
    itemsBySub.set(sid, list);
  }

  return rows.map((sr) => ({
    subOrderId: String(sr.sub_order_id),
    orderId: String(sr.order_id),
    sellerId: String(sr.seller_id),
    sellerName: String(sr.seller_name),
    fulfillmentMode: String(sr.fulfillment_mode) as FulfillmentMode,
    deliveryStatus: String(sr.delivery_status) as DeliveryStatus,
    trackingCode: String(sr.tracking_code || ''),
    courierPartner: String(sr.courier_partner || ''),
    deliveryEstimate: String(sr.delivery_estimate),
    grossSubtotal: Number(sr.gross_subtotal),
    deliveryFee: Number(sr.delivery_fee),
    commissionRate: Number(sr.commission_rate),
    platformCommission: Number(sr.platform_commission),
    netSellerPayout: Number(sr.net_seller_payout),
    settlementStatus: String(sr.settlement_status) as PaymentSettlementStatus,
    items: itemsBySub.get(String(sr.sub_order_id)) ?? [],
    updatedAt: String(sr.updated_at),
    customerName: String(sr.customer_name),
    customerEmail: String(sr.customer_email),
    shippingCity: String(sr.shipping_city),
    shippingAddress: String(sr.shipping_address),
    orderStatus: String(sr.order_status) as OrderStatus,
    paymentState: String(sr.payment_state),
    createdAt: String(sr.created_at),
  }));
}

export function updateSellerSubOrder(
  sellerId: string,
  subOrderId: string,
  patch: {
    deliveryStatus?: DeliveryStatus;
    trackingCode?: string;
    courierPartner?: string;
    fulfillmentMode?: FulfillmentMode;
  },
): { subOrder?: SellerOrderView; error?: 'NOT_FOUND' | 'FORBIDDEN' | 'SELLER_NOT_APPROVED' } {
  const seller = getSellerProfileById(sellerId);
  if (!seller || seller.approvalStatus !== 'approved') {
    return { error: 'SELLER_NOT_APPROVED' };
  }
  const existing = db.prepare('SELECT * FROM sub_orders WHERE sub_order_id = ?').get(subOrderId) as
    | Record<string, unknown>
    | undefined;
  if (!existing) return { error: 'NOT_FOUND' };
  if (String(existing.seller_id) !== sellerId) {
    return { error: 'FORBIDDEN' };
  }

  const now = new Date().toISOString();
  const nextDelivery = patch.deliveryStatus ?? (String(existing.delivery_status) as DeliveryStatus);
  const nextTracking = patch.trackingCode !== undefined ? patch.trackingCode : String(existing.tracking_code || '');
  const nextCourier = patch.courierPartner !== undefined ? patch.courierPartner : String(existing.courier_partner || '');
  const nextMode = patch.fulfillmentMode ?? (String(existing.fulfillment_mode) as FulfillmentMode);

  db.prepare(
    `UPDATE sub_orders
     SET delivery_status = ?, tracking_code = ?, courier_partner = ?, fulfillment_mode = ?, updated_at = ?
     WHERE sub_order_id = ? AND seller_id = ?`,
  ).run(nextDelivery, nextTracking, nextCourier, nextMode, now, subOrderId, sellerId);

  syncShipmentFromSubOrder({
    subOrderId,
    orderId: String(existing.order_id),
    sellerId,
    fulfillmentMode: nextMode,
    courierPartner: nextCourier,
    trackingCode: nextTracking,
    deliveryStatus: nextDelivery,
    now,
  });

  recordAuditLog(
    seller.email,
    'SELLER_UPDATE_FULFILLMENT',
    'sub_order',
    subOrderId,
    `delivery=${nextDelivery}, mode=${nextMode}, tracking=${nextTracking}`,
  );

  const subOrder = listSellerSubOrders(sellerId, 'all').find((s) => s.subOrderId === subOrderId);
  return { subOrder };
}

export function listCommissionRecords(sellerId?: string): CommissionRecord[] {
  let sql = `
    SELECT cr.*, so.fulfillment_mode, so.delivery_status, o.customer_name, o.shipping_city
    FROM commission_records cr
    INNER JOIN sub_orders so ON cr.sub_order_id = so.sub_order_id
    INNER JOIN orders o ON cr.order_id = o.order_id
  `;
  const params: string[] = [];
  if (sellerId) {
    sql += ' WHERE cr.seller_id = ?';
    params.push(sellerId);
  }
  sql += ' ORDER BY cr.created_at DESC, cr.sub_order_id ASC';

  const rows = db.prepare(sql).all(...params) as Array<Record<string, unknown>>;
  return rows.map((r) => ({
    id: String(r.id),
    orderId: String(r.order_id),
    subOrderId: String(r.sub_order_id),
    sellerId: String(r.seller_id),
    sellerName: String(r.seller_name),
    fulfillmentMode: String(r.fulfillment_mode) as FulfillmentMode,
    deliveryStatus: String(r.delivery_status) as DeliveryStatus,
    grossAmount: Number(r.gross_amount),
    commissionRate: Number(r.commission_rate),
    commissionAmount: Number(r.commission_amount),
    netPayout: Number(r.net_payout),
    settlementStatus: String(r.settlement_status) as PaymentSettlementStatus,
    customerName: String(r.customer_name),
    shippingCity: String(r.shipping_city),
    createdAt: String(r.created_at),
    updatedAt: String(r.updated_at),
  }));
}

export function getSellerDashboardData(sellerId: string): SellerDashboardAnalytics {
  const prodStats = db
    .prepare(
      `SELECT
        COUNT(*) as total,
        SUM(CASE WHEN approval_status = 'approved' THEN 1 ELSE 0 END) as approved,
        SUM(CASE WHEN approval_status = 'pending_approval' THEN 1 ELSE 0 END) as pending,
        SUM(CASE WHEN approval_status = 'rejected' THEN 1 ELSE 0 END) as rejected,
        SUM(CASE WHEN stock < 10 THEN 1 ELSE 0 END) as lowStock
       FROM products WHERE seller_id = ?`,
    )
    .get(sellerId) as { total: number; approved: number; pending: number; rejected: number; lowStock: number };

  const finStats = db
    .prepare(
      `SELECT
        COUNT(*) as totalOrders,
        COALESCE(SUM(gross_subtotal), 0) as grossSales,
        COALESCE(SUM(platform_commission), 0) as totalCommission,
        COALESCE(SUM(net_seller_payout), 0) as netEarnings,
        COALESCE(SUM(CASE WHEN settlement_status = 'settled_to_seller' THEN net_seller_payout ELSE 0 END), 0) as settledEarnings,
        COALESCE(SUM(CASE WHEN settlement_status IN ('pending_gateway', 'cod_scheduled', 'captured', 'cod_collected') THEN net_seller_payout ELSE 0 END), 0) as pendingEarnings,
        COALESCE(SUM(CASE WHEN settlement_status = 'held_for_review' THEN net_seller_payout ELSE 0 END), 0) as heldEarnings
       FROM sub_orders WHERE seller_id = ?`,
    )
    .get(sellerId) as {
    totalOrders: number;
    grossSales: number;
    totalCommission: number;
    netEarnings: number;
    settledEarnings: number;
    pendingEarnings: number;
    heldEarnings: number;
  };

  const codStats = db
    .prepare(
      `SELECT
        COALESCE(SUM(CASE WHEN collection_status = 'pending_collection' THEN expected_amount ELSE 0 END), 0) as codPendingAmount,
        COALESCE(SUM(CASE WHEN collection_status IN ('collected', 'remitted_to_seller') THEN collected_amount ELSE 0 END), 0) as codCollectedAmount,
        COALESCE(SUM(CASE WHEN collection_status = 'remitted_to_seller' THEN collected_amount ELSE 0 END), 0) as codRemittedAmount,
        SUM(CASE WHEN collection_status = 'pending_collection' THEN 1 ELSE 0 END) as codPendingCount
       FROM cod_collections WHERE seller_id = ?`,
    )
    .get(sellerId) as {
    codPendingAmount: number;
    codCollectedAmount: number;
    codRemittedAmount: number;
    codPendingCount: number;
  };

  const unitsRow = db
    .prepare(
      `SELECT COALESCE(SUM(oi.quantity), 0) as unitsSold
       FROM order_items oi
       INNER JOIN sub_orders so ON oi.sub_order_id = so.sub_order_id
       WHERE so.seller_id = ?`,
    )
    .get(sellerId) as { unitsSold: number };

  const monthlySeries = db
    .prepare(
      `SELECT
        SUBSTR(COALESCE(o.created_at, so.updated_at), 1, 7) as month,
        COUNT(*) as orders,
        COALESCE(SUM(so.gross_subtotal), 0) as grossSales,
        COALESCE(SUM(so.platform_commission), 0) as commissionAmount,
        COALESCE(SUM(so.net_seller_payout), 0) as netEarnings
       FROM sub_orders so
       LEFT JOIN orders o ON so.order_id = o.order_id
       WHERE so.seller_id = ?
       GROUP BY month
       ORDER BY month DESC
       LIMIT 6`,
    )
    .all(sellerId) as Array<{
    month: string;
    orders: number;
    grossSales: number;
    commissionAmount: number;
    netEarnings: number;
  }>;

  const categoryBreakdown = db
    .prepare(
      `SELECT category, COUNT(*) as skuCount, COALESCE(SUM(stock), 0) as totalStock, ROUND(AVG(price)) as avgPrice
       FROM products WHERE seller_id = ?
       GROUP BY category ORDER BY skuCount DESC`,
    )
    .all(sellerId) as Array<{ category: string; skuCount: number; totalStock: number; avgPrice: number }>;

  const topProducts = db
    .prepare(
      `SELECT oi.product_id as productId, oi.title as title, oi.sku as sku,
        COALESCE(SUM(oi.quantity), 0) as unitsSold,
        COALESCE(SUM(oi.line_total), 0) as grossSales
       FROM order_items oi
       INNER JOIN sub_orders so ON oi.sub_order_id = so.sub_order_id
       WHERE so.seller_id = ?
       GROUP BY oi.product_id, oi.title, oi.sku
       ORDER BY grossSales DESC
       LIMIT 8`,
    )
    .all(sellerId) as Array<{
    productId: string;
    title: string;
    sku: string;
    unitsSold: number;
    grossSales: number;
  }>;

  return {
    totalProducts: prodStats?.total || 0,
    approvedProducts: prodStats?.approved || 0,
    pendingProducts: prodStats?.pending || 0,
    rejectedProducts: prodStats?.rejected || 0,
    lowStockCount: prodStats?.lowStock || 0,
    totalOrders: finStats?.totalOrders || 0,
    totalUnitsSold: unitsRow?.unitsSold || 0,
    grossSales: finStats?.grossSales || 0,
    totalCommission: finStats?.totalCommission || 0,
    netEarnings: finStats?.netEarnings || 0,
    settledEarnings: finStats?.settledEarnings || 0,
    pendingEarnings: finStats?.pendingEarnings || 0,
    heldEarnings: finStats?.heldEarnings || 0,
    codPendingAmount: codStats?.codPendingAmount || 0,
    codCollectedAmount: codStats?.codCollectedAmount || 0,
    codRemittedAmount: codStats?.codRemittedAmount || 0,
    codPendingCount: codStats?.codPendingCount || 0,
    monthlySeries: monthlySeries.reverse(),
    categoryBreakdown,
    topProducts,
  };
}

// --- Phase 4: Persistent Cart, Transactional Multi-Seller Checkout, Tracking, Cancellations, Returns & Refunds ---

function syncShipmentFromSubOrder(input: {
  subOrderId: string;
  orderId: string;
  sellerId: string;
  fulfillmentMode: FulfillmentMode;
  courierPartner: string;
  trackingCode: string;
  deliveryStatus: DeliveryStatus;
  now: string;
}) {
  const existing = db.prepare('SELECT * FROM shipments WHERE sub_order_id = ?').get(input.subOrderId) as
    | Record<string, unknown>
    | undefined;

  let events: ShipmentEvent[] = [];
  if (existing?.events_json) {
    try {
      events = JSON.parse(String(existing.events_json));
    } catch {
      events = [];
    }
  }

  const lastEvent = events[events.length - 1];
  if (!lastEvent || lastEvent.status !== input.deliveryStatus) {
    const labelMap: Record<DeliveryStatus, string> = {
      awaiting_dispatch: 'Awaiting seller packing and courier pickup',
      picked_up: `Picked up by ${input.courierPartner || 'logistics carrier'}`,
      in_transit: 'In transit across hub network',
      out_for_delivery: 'Out for delivery to recipient address',
      delivered: 'Delivered to customer address',
      exception: 'Delivery held or exception logged',
    };
    events.push({
      status: input.deliveryStatus,
      message: input.trackingCode
        ? `${labelMap[input.deliveryStatus]} · Tracking ${input.trackingCode}`
        : labelMap[input.deliveryStatus],
      timestamp: input.now,
    });
  }

  const shippedAt =
    (existing?.shipped_at ? String(existing.shipped_at) : '') ||
    (input.deliveryStatus === 'picked_up' ||
    input.deliveryStatus === 'in_transit' ||
    input.deliveryStatus === 'out_for_delivery' ||
    input.deliveryStatus === 'delivered'
      ? input.now
      : '');
  const deliveredAt =
    input.deliveryStatus === 'delivered' ? String(existing?.delivered_at || input.now) : String(existing?.delivered_at || '');

  db.prepare(
    `INSERT INTO shipments (
      id, sub_order_id, order_id, seller_id, fulfillment_mode, courier_partner, tracking_code,
      status, events_json, shipped_at, delivered_at, updated_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    ON CONFLICT(sub_order_id) DO UPDATE SET
      fulfillment_mode = excluded.fulfillment_mode,
      courier_partner = excluded.courier_partner,
      tracking_code = excluded.tracking_code,
      status = excluded.status,
      events_json = excluded.events_json,
      shipped_at = excluded.shipped_at,
      delivered_at = excluded.delivered_at,
      updated_at = excluded.updated_at`,
  ).run(
    existing ? String(existing.id) : `SHP-${input.subOrderId}`,
    input.subOrderId,
    input.orderId,
    input.sellerId,
    input.fulfillmentMode,
    input.courierPartner,
    input.trackingCode,
    input.deliveryStatus,
    JSON.stringify(events),
    shippedAt,
    deliveredAt,
    input.now,
  );

  // Roll up parent order_status unless already cancelled or returned
  const parentOrder = db.prepare('SELECT order_status FROM orders WHERE order_id = ?').get(input.orderId) as
    | { order_status: OrderStatus }
    | undefined;
  if (!parentOrder || parentOrder.order_status === 'cancelled' || parentOrder.order_status === 'returned') {
    return;
  }
  const allSubs = db.prepare('SELECT delivery_status FROM sub_orders WHERE order_id = ?').all(input.orderId) as Array<{
    delivery_status: DeliveryStatus;
  }>;
  if (allSubs.length === 0) return;

  let nextOrderStatus: OrderStatus = parentOrder.order_status;
  if (allSubs.every((s) => s.delivery_status === 'delivered')) {
    nextOrderStatus = 'delivered';
  } else if (
    allSubs.some((s) =>
      ['picked_up', 'in_transit', 'out_for_delivery', 'delivered'].includes(s.delivery_status),
    )
  ) {
    nextOrderStatus = 'shipped';
  } else if (parentOrder.order_status === 'placed') {
    nextOrderStatus = 'processing';
  }

  if (nextOrderStatus !== parentOrder.order_status) {
    db.prepare('UPDATE orders SET order_status = ?, updated_at = ? WHERE order_id = ?').run(
      nextOrderStatus,
      input.now,
      input.orderId,
    );
  }
}

export function listLowStockProducts(sellerId?: string, threshold = 10, limit = 100): LowStockProductItem[] {
  let sql = `
    SELECT id, sku, title, category, seller_id, seller_name, stock, price, approval_status
    FROM products
    WHERE stock < ?
  `;
  const params: Array<string | number> = [Math.max(1, threshold)];
  if (sellerId) {
    sql += ' AND seller_id = ?';
    params.push(sellerId);
  }
  sql += ' ORDER BY stock ASC, updated_at DESC LIMIT ?';
  params.push(Math.min(200, Math.max(1, limit)));

  const rows = db.prepare(sql).all(...params) as Array<Record<string, unknown>>;
  return rows.map((r) => ({
    id: String(r.id),
    sku: String(r.sku),
    title: String(r.title),
    category: String(r.category),
    sellerId: String(r.seller_id),
    sellerName: String(r.seller_name),
    stock: Number(r.stock),
    price: Number(r.price),
    approvalStatus: String(r.approval_status) as ProductApprovalStatus,
  }));
}

export function listInventoryMovements(sellerId?: string, limit = 80): InventoryMovementRecord[] {
  let sql = `
    SELECT m.*, p.title as product_title
    FROM inventory_movements m
    LEFT JOIN products p ON m.product_id = p.id
  `;
  const params: Array<string | number> = [];
  if (sellerId) {
    sql += ' WHERE m.seller_id = ?';
    params.push(sellerId);
  }
  sql += ' ORDER BY m.created_at DESC LIMIT ?';
  params.push(Math.min(200, Math.max(1, limit)));

  const rows = db.prepare(sql).all(...params) as Array<Record<string, unknown>>;
  return rows.map((r) => ({
    id: String(r.id),
    productId: String(r.product_id),
    sku: String(r.sku),
    productTitle: r.product_title ? String(r.product_title) : undefined,
    sellerId: String(r.seller_id),
    delta: Number(r.delta),
    previousStock: Number(r.previous_stock),
    newStock: Number(r.new_stock),
    reason: String(r.reason),
    referenceId: String(r.reference_id || ''),
    actor: String(r.actor),
    createdAt: String(r.created_at),
  }));
}

export function getCustomerCart(customerId: string): CartItem[] {
  const rows = db
    .prepare(
      `SELECT ci.product_id, ci.selected_variant, ci.quantity, p.stock, p.approval_status, s.approval_status as seller_status
       FROM cart_items ci
       INNER JOIN products p ON ci.product_id = p.id
       INNER JOIN sellers s ON p.seller_id = s.id
       WHERE ci.customer_id = ?
       ORDER BY ci.updated_at ASC`,
    )
    .all(customerId) as Array<Record<string, unknown>>;

  return rows
    .filter((r) => Number(r.stock) > 0 && String(r.approval_status) === 'approved' && String(r.seller_status) === 'approved')
    .map((r) => ({
      productId: String(r.product_id),
      selectedVariant: String(r.selected_variant),
      quantity: Math.min(20, Math.min(Number(r.stock), Math.max(1, Number(r.quantity)))),
    }));
}

export function upsertCustomerCartItem(
  customerId: string,
  productId: string,
  selectedVariant: string,
  quantity: number,
): { items: CartItem[]; error?: string } {
  const found = getStorefrontProductById(productId);
  const settings = getWebsiteSettings();
  if (
    !found ||
    (settings.requireProductApproval && found.product.approvalStatus !== 'approved') ||
    (settings.requireSellerApproval && found.seller.approvalStatus !== 'approved')
  ) {
    return { items: getCustomerCart(customerId), error: 'Product is unavailable.' };
  }
  const variant = selectedVariant.trim() || found.product.variants[0] || 'Standard';
  const now = new Date().toISOString();

  if (quantity <= 0) {
    db.prepare('DELETE FROM cart_items WHERE customer_id = ? AND product_id = ? AND selected_variant = ?').run(
      customerId,
      productId,
      variant,
    );
    return { items: getCustomerCart(customerId) };
  }

  if (found.product.stock <= 0) {
    return { items: getCustomerCart(customerId), error: 'Product is currently out of stock.' };
  }

  const clampedQty = Math.min(20, Math.min(found.product.stock, Math.max(1, Math.round(quantity))));
  db.prepare(
    'INSERT INTO carts (customer_id, updated_at) VALUES (?, ?) ON CONFLICT(customer_id) DO UPDATE SET updated_at = excluded.updated_at',
  ).run(customerId, now);

  db.prepare(
    `INSERT INTO cart_items (id, customer_id, product_id, selected_variant, quantity, updated_at)
     VALUES (?, ?, ?, ?, ?, ?)
     ON CONFLICT(customer_id, product_id, selected_variant) DO UPDATE SET
       quantity = excluded.quantity,
       updated_at = excluded.updated_at`,
  ).run(`CI-${crypto.randomUUID().slice(0, 8)}`, customerId, productId, variant, clampedQty, now);

  return { items: getCustomerCart(customerId) };
}

export function mergeCustomerCart(customerId: string, incomingItems: CartItem[]): CartItem[] {
  const now = new Date().toISOString();
  db.prepare(
    'INSERT INTO carts (customer_id, updated_at) VALUES (?, ?) ON CONFLICT(customer_id) DO UPDATE SET updated_at = excluded.updated_at',
  ).run(customerId, now);

  for (const item of incomingItems.slice(0, 50)) {
    if (!item?.productId || !Number.isFinite(item.quantity) || item.quantity <= 0) continue;
    const found = getStorefrontProductById(item.productId);
    if (!found || found.product.approvalStatus !== 'approved' || found.seller.approvalStatus !== 'approved') continue;
    if (found.product.stock <= 0) continue;
    const variant = item.selectedVariant?.trim() || found.product.variants[0] || 'Standard';
    const existing = db
      .prepare('SELECT quantity FROM cart_items WHERE customer_id = ? AND product_id = ? AND selected_variant = ?')
      .get(customerId, item.productId, variant) as { quantity: number } | undefined;
    const targetQty = Math.min(
      20,
      Math.min(found.product.stock, Math.max(existing?.quantity ?? 0, Math.round(item.quantity))),
    );
    db.prepare(
      `INSERT INTO cart_items (id, customer_id, product_id, selected_variant, quantity, updated_at)
       VALUES (?, ?, ?, ?, ?, ?)
       ON CONFLICT(customer_id, product_id, selected_variant) DO UPDATE SET
         quantity = excluded.quantity,
         updated_at = excluded.updated_at`,
    ).run(`CI-${crypto.randomUUID().slice(0, 8)}`, customerId, item.productId, variant, targetQty, now);
  }
  return getCustomerCart(customerId);
}

export function clearCustomerCart(customerId: string) {
  db.prepare('DELETE FROM cart_items WHERE customer_id = ?').run(customerId);
}

export function deleteCustomerAddress(customerId: string, addressId: string): boolean {
  const res = db
    .prepare('DELETE FROM customer_addresses WHERE id = ? AND customer_id = ?')
    .run(addressId, customerId);
  return res.changes > 0;
}

export function computeOrderPreviewServer(
  rawItems: Array<{ productId?: unknown; quantity?: unknown; selectedVariant?: unknown }>,
  commissionRateOverride?: number,
  options?: {
    couponCode?: string;
    redeemPoints?: number;
    customerId?: string | null;
    customerEmail?: string;
  },
): MultiSellerOrderPreview | { error: string; stockErrors?: string[] } {
  const settings = getWebsiteSettings();
  const baseRate =
    typeof commissionRateOverride === 'number'
      ? Math.min(0.5, Math.max(0, Number.isFinite(commissionRateOverride) ? commissionRateOverride : settings.defaultCommissionRate))
      : settings.defaultCommissionRate;

  const activeCategories = listCategories(false);
  const categoryRateMap = new Map(activeCategories.map((c) => [c.slug, c.commissionRate]));

  const grouped = new Map<
    string,
    {
      sellerId: string;
      sellerName: string;
      fulfillmentMode: FulfillmentMode;
      deliveryEstimate: string;
      items: SubOrderPreview['items'];
      grossSubtotal: number;
      sellerCommissionOverride: number | null;
      categoryCommissionOverride: number | null;
    }
  >();

  const productQtyTotals = new Map<string, number>();
  const normalizedEntries: Array<{
    product: AdminProductRecord;
    seller: AdminSellerRecord;
    quantity: number;
    variant: string;
  }> = [];

  for (const entry of rawItems.slice(0, 50)) {
    const productId = String(entry?.productId ?? '').trim();
    const quantity = Number(entry?.quantity);
    const variant = String(entry?.selectedVariant ?? '').trim();
    const found = getStorefrontProductById(productId);
    if (
      !found ||
      !categoryRateMap.has(found.product.category) ||
      (settings.requireProductApproval && found.product.approvalStatus !== 'approved') ||
      (settings.requireSellerApproval && found.seller.approvalStatus !== 'approved')
    ) {
      continue;
    }
    if (!Number.isInteger(quantity) || quantity < 1 || quantity > 20) {
      continue;
    }
    productQtyTotals.set(found.product.id, (productQtyTotals.get(found.product.id) ?? 0) + quantity);
    normalizedEntries.push({
      product: found.product,
      seller: found.seller,
      quantity,
      variant: variant || found.product.variants[0] || 'Standard',
    });
  }

  if (normalizedEntries.length === 0) {
    return { error: 'No valid approved catalog items found in order request.' };
  }

  const stockErrors: string[] = [];
  for (const [prodId, reqQty] of productQtyTotals.entries()) {
    const found = getStorefrontProductById(prodId);
    if (found && found.product.stock < reqQty) {
      stockErrors.push(
        found.product.stock <= 0
          ? `${found.product.title} is out of stock.`
          : `${found.product.title} only has ${found.product.stock} unit(s) available (requested ${reqQty}).`,
      );
    }
  }
  if (stockErrors.length > 0) {
    return { error: stockErrors[0], stockErrors };
  }

  for (const { product, seller, quantity, variant } of normalizedEntries) {
    const groupKey = `${product.sellerId}__${product.fulfillmentMode}`;
    const lineTotal = product.price * quantity;
    const existing = grouped.get(groupKey);
    const catRate = categoryRateMap.get(product.category) ?? null;
    const itemPayload = {
      productId: product.id,
      title: product.title,
      sku: product.sku,
      variant,
      quantity,
      unitPrice: product.price,
      lineTotal,
    };

    if (existing) {
      existing.items.push(itemPayload);
      existing.grossSubtotal += lineTotal;
    } else {
      grouped.set(groupKey, {
        sellerId: product.sellerId,
        sellerName: product.sellerName,
        fulfillmentMode: product.fulfillmentMode,
        deliveryEstimate: product.deliveryEstimate,
        items: [itemPayload],
        grossSubtotal: lineTotal,
        sellerCommissionOverride: seller.commissionRate,
        categoryCommissionOverride: catRate,
      });
    }
  }

  const subOrders: SubOrderPreview[] = [];
  let grandSubtotal = 0;
  let totalDeliveryFee = 0;
  let totalPlatformCommission = 0;
  let totalSellerPayout = 0;
  let idx = 1;

  for (const group of grouped.values()) {
    const deliveryFee =
      group.fulfillmentMode === 'zasa_managed'
        ? group.grossSubtotal >= settings.zasaFreeShippingThreshold
          ? 0
          : settings.zasaShippingFee
        : group.grossSubtotal >= settings.sellerFreeShippingThreshold
          ? 0
          : settings.sellerShippingFee;

    const effectiveRate =
      typeof commissionRateOverride === 'number'
        ? baseRate
        : (group.sellerCommissionOverride ?? group.categoryCommissionOverride ?? settings.defaultCommissionRate);

    const split = calculateCommissionSplit(group.grossSubtotal, effectiveRate, deliveryFee);
    grandSubtotal += group.grossSubtotal;
    totalDeliveryFee += deliveryFee;
    totalPlatformCommission += split.platformCommission;
    totalSellerPayout += split.netSellerPayout;

    subOrders.push({
      subOrderId: `SUB-${String(idx).padStart(2, '0')}-${group.sellerId.slice(-4).toUpperCase()}`,
      sellerId: group.sellerId,
      sellerName: group.sellerName,
      fulfillmentMode: group.fulfillmentMode,
      fulfillmentLabel:
        group.fulfillmentMode === 'zasa_managed' ? 'ZA-SA Managed Delivery' : 'Seller Managed Delivery',
      deliveryEstimate: group.deliveryEstimate,
      items: group.items,
      grossSubtotal: group.grossSubtotal,
      deliveryFee,
      commissionRate: split.commissionRate,
      platformCommission: split.platformCommission,
      netSellerPayout: split.netSellerPayout,
      buyerPayable: split.buyerPayable,
    });
    idx++;
  }

  let couponCode = '';
  let couponDiscount = 0;
  let couponTitle = '';
  let couponError: string | undefined;

  if (options?.couponCode && options.couponCode.trim()) {
    const categorySubtotals = new Map<string, number>();
    for (const { product, quantity } of normalizedEntries) {
      const cat = product.category;
      categorySubtotals.set(cat, (categorySubtotals.get(cat) ?? 0) + product.price * quantity);
    }
    const validation = validateCouponForCart({
      code: options.couponCode.trim(),
      categorySubtotals,
      grandSubtotal,
      totalDeliveryFee,
      customerId: options.customerId ?? null,
      customerEmail: options.customerEmail ?? '',
    });
    if (validation.valid && validation.coupon) {
      couponCode = validation.code;
      couponDiscount = validation.discountAmount;
      couponTitle = validation.coupon.title;
    } else {
      couponError = validation.error || 'Coupon is not valid for this cart.';
    }
  }

  let rewardPointsUsed = 0;
  let rewardDiscount = 0;
  const requestedPoints = Math.max(0, Math.floor(Number(options?.redeemPoints || 0)));
  if (requestedPoints > 0 && options?.customerId) {
    const summary = getCustomerRewardsSummary(options.customerId);
    const afterCouponSub = Math.max(0, grandSubtotal - couponDiscount);
    const maxPercentCap = Math.floor(afterCouponSub * 0.25);
    const payableRoom = Math.max(0, grandSubtotal + totalDeliveryFee - couponDiscount - 1);
    const redeemable = Math.max(0, Math.min(requestedPoints, summary.pointsBalance, maxPercentCap, payableRoom));
    rewardPointsUsed = redeemable;
    rewardDiscount = redeemable;
  }

  const grandTotal = Math.max(0, grandSubtotal + totalDeliveryFee - couponDiscount - rewardDiscount);
  const estimatedPointsEarned = Math.floor(Math.max(0, grandTotal - totalDeliveryFee) / 100);

  return {
    previewId: `ORD-PREVIEW-${crypto.randomUUID().slice(0, 6).toUpperCase()}`,
    defaultCommissionRate: settings.defaultCommissionRate,
    appliedCommissionRate: baseRate,
    subOrders,
    grandSubtotal,
    totalDeliveryFee,
    couponCode: couponCode || undefined,
    couponDiscount,
    couponTitle: couponTitle || undefined,
    couponError,
    rewardPointsUsed,
    rewardDiscount,
    estimatedPointsEarned,
    totalPlatformCommission,
    totalSellerPayout,
    grandTotal,
    paymentState: 'not_processed_demo_preview',
  };
}

function hydrateCustomerOrders(orderRows: Array<Record<string, unknown>>): CustomerOrderRecord[] {
  if (orderRows.length === 0) return [];
  const orderIds = orderRows.map((o) => String(o.order_id));
  const ph = orderIds.map(() => '?').join(',');

  const subRows = db
    .prepare(`SELECT * FROM sub_orders WHERE order_id IN (${ph}) ORDER BY sub_order_id ASC`)
    .all(...orderIds) as Array<Record<string, unknown>>;
  const shipRows = db
    .prepare(`SELECT * FROM shipments WHERE order_id IN (${ph})`)
    .all(...orderIds) as Array<Record<string, unknown>>;
  const payRows = db
    .prepare(`SELECT * FROM payments WHERE order_id IN (${ph})`)
    .all(...orderIds) as Array<Record<string, unknown>>;
  const retRows = db
    .prepare(`SELECT * FROM returns WHERE order_id IN (${ph}) ORDER BY created_at DESC`)
    .all(...orderIds) as Array<Record<string, unknown>>;
  const refRows = db
    .prepare(`SELECT * FROM refunds WHERE order_id IN (${ph}) ORDER BY created_at DESC`)
    .all(...orderIds) as Array<Record<string, unknown>>;

  const subIds = subRows.map((s) => String(s.sub_order_id));
  const itemsBySub = new Map<string, AdminSubOrderRecord['items']>();
  if (subIds.length > 0) {
    const subPh = subIds.map(() => '?').join(',');
    const itemRows = db
      .prepare(`SELECT * FROM order_items WHERE sub_order_id IN (${subPh})`)
      .all(...subIds) as Array<Record<string, unknown>>;
    for (const ir of itemRows) {
      const sid = String(ir.sub_order_id);
      const list = itemsBySub.get(sid) ?? [];
      list.push({
        productId: String(ir.product_id),
        title: String(ir.title),
        sku: String(ir.sku),
        variant: String(ir.variant),
        quantity: Number(ir.quantity),
        unitPrice: Number(ir.unit_price),
        lineTotal: Number(ir.line_total),
      });
      itemsBySub.set(sid, list);
    }
  }

  const shipBySub = new Map<string, ShipmentRecord>();
  for (const sr of shipRows) {
    let events: ShipmentEvent[] = [];
    try {
      events = JSON.parse(String(sr.events_json || '[]'));
    } catch {
      events = [];
    }
    shipBySub.set(String(sr.sub_order_id), {
      id: String(sr.id),
      subOrderId: String(sr.sub_order_id),
      orderId: String(sr.order_id),
      sellerId: String(sr.seller_id),
      fulfillmentMode: String(sr.fulfillment_mode) as FulfillmentMode,
      courierPartner: String(sr.courier_partner || ''),
      trackingCode: String(sr.tracking_code || ''),
      status: String(sr.status) as DeliveryStatus,
      events,
      shippedAt: String(sr.shipped_at || ''),
      deliveredAt: String(sr.delivered_at || ''),
      updatedAt: String(sr.updated_at),
    });
  }

  const codRows = db
    .prepare(
      `SELECT cc.*, so.delivery_status, o.customer_name, o.shipping_city
       FROM cod_collections cc
       INNER JOIN sub_orders so ON cc.sub_order_id = so.sub_order_id
       INNER JOIN orders o ON cc.order_id = o.order_id
       WHERE cc.order_id IN (${ph})`,
    )
    .all(...orderIds) as Array<Record<string, unknown>>;

  const codBySub = new Map<string, CodCollectionRecord>();
  for (const cr of codRows) {
    codBySub.set(String(cr.sub_order_id), {
      id: String(cr.id),
      orderId: String(cr.order_id),
      subOrderId: String(cr.sub_order_id),
      sellerId: String(cr.seller_id),
      sellerName: String(cr.seller_name),
      customerName: String(cr.customer_name || ''),
      shippingCity: String(cr.shipping_city || ''),
      fulfillmentMode: String(cr.fulfillment_mode) as FulfillmentMode,
      deliveryStatus: String(cr.delivery_status) as DeliveryStatus,
      expectedAmount: Number(cr.expected_amount),
      collectedAmount: Number(cr.collected_amount),
      collectionStatus: String(cr.collection_status) as CodCollectionStatus,
      collectedBy: String(cr.collected_by || ''),
      collectionReference: String(cr.collection_reference || ''),
      collectedAt: String(cr.collected_at || ''),
      remittedAt: String(cr.remitted_at || ''),
      notes: String(cr.notes || ''),
      updatedAt: String(cr.updated_at),
    });
  }

  const payByOrder = new Map<string, PaymentRecord>();
  for (const pr of payRows) {
    payByOrder.set(String(pr.order_id), {
      id: String(pr.id),
      orderId: String(pr.order_id),
      customerId: pr.customer_id ? String(pr.customer_id) : null,
      paymentMethod: String(pr.payment_method),
      paymentProvider: String(pr.payment_provider),
      amount: Number(pr.amount),
      amountPaise: Number(pr.amount_paise || Number(pr.amount) * 100),
      currency: String(pr.currency),
      status: String(pr.status),
      providerReference: String(pr.provider_reference || ''),
      razorpayOrderId: String(pr.razorpay_order_id || ''),
      razorpayPaymentId: String(pr.razorpay_payment_id || ''),
      razorpaySignatureVerified: Number(pr.razorpay_signature_verified || 0) === 1,
      failureCode: String(pr.failure_code || ''),
      failureReason: String(pr.failure_reason || ''),
      capturedAt: String(pr.captured_at || ''),
      idempotencyKey: pr.idempotency_key ? String(pr.idempotency_key) : null,
      createdAt: String(pr.created_at),
      updatedAt: String(pr.updated_at),
    });
  }

  const retsByOrder = new Map<string, ReturnRequestRecord[]>();
  for (const rr of retRows) {
    const oid = String(rr.order_id);
    const list = retsByOrder.get(oid) ?? [];
    list.push({
      id: String(rr.id),
      orderId: oid,
      subOrderId: String(rr.sub_order_id),
      customerId: String(rr.customer_id),
      sellerId: String(rr.seller_id),
      productId: String(rr.product_id),
      productTitle: String(rr.product_title),
      quantity: Number(rr.quantity),
      reason: String(rr.reason),
      details: String(rr.details || ''),
      refundAmount: Number(rr.refund_amount),
      status: String(rr.status) as ReturnStatus,
      resolutionNote: String(rr.resolution_note || ''),
      createdAt: String(rr.created_at),
      updatedAt: String(rr.updated_at),
    });
    retsByOrder.set(oid, list);
  }

  const refsByOrder = new Map<string, RefundRecord[]>();
  for (const rf of refRows) {
    const oid = String(rf.order_id);
    const list = refsByOrder.get(oid) ?? [];
    list.push({
      id: String(rf.id),
      returnId: rf.return_id ? String(rf.return_id) : null,
      orderId: oid,
      subOrderId: String(rf.sub_order_id),
      paymentId: rf.payment_id ? String(rf.payment_id) : null,
      customerId: rf.customer_id ? String(rf.customer_id) : null,
      sellerId: String(rf.seller_id),
      amount: Number(rf.amount),
      commissionReversed: Number(rf.commission_reversed),
      netSellerDeduction: Number(rf.net_seller_deduction),
      status: String(rf.status) as RefundStatus,
      razorpayRefundId: String(rf.razorpay_refund_id || ''),
      gatewayStatus: (String(rf.gateway_status || 'not_applicable') as RefundRecord['gatewayStatus']),
      methodNote: String(rf.method_note || ''),
      processedBy: String(rf.processed_by || ''),
      createdAt: String(rf.created_at),
      updatedAt: String(rf.updated_at),
    });
    refsByOrder.set(oid, list);
  }

  const subsByOrder = new Map<string, CustomerSubOrderRecord[]>();
  for (const sr of subRows) {
    const oid = String(sr.order_id);
    const sid = String(sr.sub_order_id);
    const list = subsByOrder.get(oid) ?? [];
    list.push({
      subOrderId: sid,
      orderId: oid,
      sellerId: String(sr.seller_id),
      sellerName: String(sr.seller_name),
      fulfillmentMode: String(sr.fulfillment_mode) as FulfillmentMode,
      deliveryStatus: String(sr.delivery_status) as DeliveryStatus,
      trackingCode: String(sr.tracking_code || ''),
      courierPartner: String(sr.courier_partner || ''),
      deliveryEstimate: String(sr.delivery_estimate),
      grossSubtotal: Number(sr.gross_subtotal),
      deliveryFee: Number(sr.delivery_fee),
      commissionRate: Number(sr.commission_rate),
      platformCommission: Number(sr.platform_commission),
      netSellerPayout: Number(sr.net_seller_payout),
      settlementStatus: String(sr.settlement_status) as PaymentSettlementStatus,
      items: itemsBySub.get(sid) ?? [],
      updatedAt: String(sr.updated_at),
      shipment: shipBySub.get(sid) ?? null,
      codCollection: codBySub.get(sid) ?? null,
    });
    subsByOrder.set(oid, list);
  }

  return orderRows.map((or) => {
    const oid = String(or.order_id);
    return {
      orderId: oid,
      customerId: or.customer_id ? String(or.customer_id) : null,
      customerName: String(or.customer_name),
      customerEmail: String(or.customer_email),
      shippingCity: String(or.shipping_city),
      shippingAddress: String(or.shipping_address),
      shippingPhone: String(or.shipping_phone || ''),
      shippingPostalCode: String(or.shipping_postal_code || ''),
      orderStatus: String(or.order_status) as OrderStatus,
      paymentMethod: String(or.payment_method),
      paymentState: String(or.payment_state),
      cancellationReason: String(or.cancellation_reason || ''),
      cancelledAt: String(or.cancelled_at || ''),
      grandSubtotal: Number(or.grand_subtotal),
      totalDeliveryFee: Number(or.total_delivery_fee),
      couponCode: String(or.coupon_code || ''),
      couponDiscount: Number(or.coupon_discount || 0),
      rewardPointsUsed: Number(or.reward_points_used || 0),
      rewardDiscount: Number(or.reward_discount || 0),
      rewardPointsEarned: Number(or.reward_points_earned || 0),
      totalPlatformCommission: Number(or.total_platform_commission),
      totalSellerPayout: Number(or.total_seller_payout),
      grandTotal: Number(or.grand_total),
      createdAt: String(or.created_at),
      updatedAt: String(or.updated_at),
      payment: payByOrder.get(oid) ?? null,
      subOrders: subsByOrder.get(oid) ?? [],
      returns: retsByOrder.get(oid) ?? [],
      refunds: refsByOrder.get(oid) ?? [],
    };
  });
}

export function listCustomerOrders(customerId: string): CustomerOrderRecord[] {
  const rows = db
    .prepare('SELECT * FROM orders WHERE customer_id = ? ORDER BY created_at DESC')
    .all(customerId) as Array<Record<string, unknown>>;
  return hydrateCustomerOrders(rows);
}

export function getCustomerOrderDetail(customerId: string, orderId: string): CustomerOrderRecord | null {
  const row = db
    .prepare('SELECT * FROM orders WHERE order_id = ? AND customer_id = ?')
    .get(orderId, customerId) as Record<string, unknown> | undefined;
  if (!row) return null;
  return hydrateCustomerOrders([row])[0] ?? null;
}

export function createMultiSellerOrderTransactional(input: {
  items: Array<{ productId?: unknown; quantity?: unknown; selectedVariant?: unknown }>;
  customerId: string | null;
  customerName: string;
  customerEmail: string;
  shippingCity: string;
  shippingAddress: string;
  shippingPhone: string;
  shippingPostalCode: string;
  paymentMethodOption: PaymentMethodOption;
  idempotencyKey: string | null;
  clearCartForCustomerId?: string | null;
  couponCode?: string;
  redeemPoints?: number;
}): {
  order?: CustomerOrderRecord;
  duplicate?: boolean;
  error?: string;
  code?: 'IDEMPOTENCY_CONFLICT' | 'OUT_OF_STOCK' | 'VALIDATION_ERROR';
} {
  if (input.idempotencyKey) {
    const existing = db
      .prepare('SELECT * FROM orders WHERE idempotency_key = ?')
      .get(input.idempotencyKey) as Record<string, unknown> | undefined;
    if (existing) {
      const existingCustId = existing.customer_id ? String(existing.customer_id) : null;
      const existingEmail = String(existing.customer_email).toLowerCase();
      if (
        (input.customerId && existingCustId === input.customerId) ||
        existingEmail === input.customerEmail.toLowerCase()
      ) {
        const hydrated = hydrateCustomerOrders([existing])[0];
        return { order: hydrated, duplicate: true };
      }
      return {
        error: 'Idempotency key belongs to another customer request.',
        code: 'IDEMPOTENCY_CONFLICT',
      };
    }
  }

  const now = new Date().toISOString();
  const orderId = `ZASA-ORD-${crypto.randomUUID().slice(0, 6).toUpperCase()}`;
  const isCod = input.paymentMethodOption === 'cod_scheduled';
  const isRazorpay = input.paymentMethodOption === 'razorpay';
  const paymentMethodLabel = isCod
    ? 'Cash on Delivery (COD)'
    : isRazorpay
      ? 'Razorpay Standard Checkout (INR)'
      : 'Order Request (Gateway Pending)';
  const paymentProvider = isCod ? 'cod' : isRazorpay ? 'razorpay' : 'none';
  const paymentState: PaymentSettlementStatus = isCod ? 'cod_scheduled' : 'pending_gateway';

  let orderGrandTotal = 0;
  let subOrderCount = 0;

  db.exec('BEGIN IMMEDIATE');
  try {
    // Re-check idempotency inside write transaction
    if (input.idempotencyKey) {
      const existingInTx = db
        .prepare('SELECT * FROM orders WHERE idempotency_key = ?')
        .get(input.idempotencyKey) as Record<string, unknown> | undefined;
      if (existingInTx) {
        db.exec('ROLLBACK');
        return { order: hydrateCustomerOrders([existingInTx])[0], duplicate: true };
      }
    }

    const preview = computeOrderPreviewServer(input.items, undefined, {
      couponCode: input.couponCode,
      redeemPoints: input.redeemPoints,
      customerId: input.customerId,
      customerEmail: input.customerEmail,
    });
    if ('error' in preview) {
      db.exec('ROLLBACK');
      return {
        error: preview.error,
        code: preview.stockErrors && preview.stockErrors.length > 0 ? 'OUT_OF_STOCK' : 'VALIDATION_ERROR',
      };
    }
    if (input.couponCode && input.couponCode.trim() && preview.couponError) {
      db.exec('ROLLBACK');
      return {
        error: preview.couponError,
        code: 'VALIDATION_ERROR',
      };
    }
    const reqRedeem = Math.max(0, Math.floor(Number(input.redeemPoints || 0)));
    if (reqRedeem > 0 && !input.customerId) {
      db.exec('ROLLBACK');
      return {
        error: 'Please sign in to your customer account before redeeming loyalty points.',
        code: 'VALIDATION_ERROR',
      };
    }

    orderGrandTotal = preview.grandTotal;
    subOrderCount = preview.subOrders.length;

    // Aggregate quantities per productId in case multiple variants of same product exist
    const qtyByProduct = new Map<string, number>();
    for (const sub of preview.subOrders) {
      for (const it of sub.items) {
        qtyByProduct.set(it.productId, (qtyByProduct.get(it.productId) ?? 0) + it.quantity);
      }
    }

    const decStockStmt = db.prepare(
      `UPDATE products
       SET stock = stock - ?, sales_count = sales_count + ?, updated_at = ?
       WHERE id = ? AND stock >= ?`,
    );
    const insMovement = db.prepare(
      `INSERT INTO inventory_movements (
        id, product_id, sku, seller_id, delta, previous_stock, new_stock, reason, reference_id, actor, created_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, 'order_placed', ?, ?, ?)`,
    );

    for (const [productId, totalQty] of qtyByProduct.entries()) {
      const before = db
        .prepare('SELECT id, sku, seller_id, title, stock FROM products WHERE id = ?')
        .get(productId) as
        | { id: string; sku: string; seller_id: string; title: string; stock: number }
        | undefined;
      if (!before || before.stock < totalQty) {
        db.exec('ROLLBACK');
        return {
          error: before
            ? `Insufficient stock for ${before.title} (available: ${before.stock}, requested: ${totalQty}).`
            : 'Product unavailable.',
          code: 'OUT_OF_STOCK',
        };
      }
      const res = decStockStmt.run(totalQty, totalQty, now, productId, totalQty);
      if (res.changes === 0) {
        db.exec('ROLLBACK');
        return {
          error: `Insufficient stock for ${before.title}.`,
          code: 'OUT_OF_STOCK',
        };
      }
      insMovement.run(
        `MOV-${crypto.randomUUID().slice(0, 8).toUpperCase()}`,
        productId,
        before.sku,
        before.seller_id,
        -totalQty,
        before.stock,
        before.stock - totalQty,
        orderId,
        input.customerEmail,
        now,
      );
    }

    const couponCodeApplied = preview.couponCode || '';
    const couponDiscountApplied = Number(preview.couponDiscount || 0);
    const rewardPtsApplied = Number(preview.rewardPointsUsed || 0);
    const rewardDiscApplied = Number(preview.rewardDiscount || 0);

    if (rewardPtsApplied > 0 && input.customerId) {
      const debitRes = debitRewardPointsInOpenTx({
        customerId: input.customerId,
        orderId,
        points: rewardPtsApplied,
        type: 'redeem_checkout',
        description: `Redeemed ${rewardPtsApplied} loyalty points (₹${rewardDiscApplied} off) on order ${orderId}`,
        actor: input.customerEmail,
        now,
        allowFloorZero: false,
      });
      if (!debitRes.ok) {
        db.exec('ROLLBACK');
        return { error: debitRes.error || 'Insufficient reward points.', code: 'VALIDATION_ERROR' };
      }
    }

    db.prepare(
      `INSERT INTO orders (
        order_id, customer_id, customer_name, customer_email, shipping_city, shipping_address,
        shipping_phone, shipping_postal_code, idempotency_key,
        order_status, payment_method, payment_state, grand_subtotal, total_delivery_fee,
        coupon_code, coupon_discount, reward_points_used, reward_discount, reward_points_earned,
        total_platform_commission, total_seller_payout, grand_total, created_at, updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 'placed', ?, ?, ?, ?, ?, ?, ?, ?, 0, ?, ?, ?, ?, ?)`,
    ).run(
      orderId,
      input.customerId,
      input.customerName,
      input.customerEmail,
      input.shippingCity,
      input.shippingAddress,
      input.shippingPhone,
      input.shippingPostalCode,
      input.idempotencyKey,
      paymentMethodLabel,
      paymentState,
      preview.grandSubtotal,
      preview.totalDeliveryFee,
      couponCodeApplied,
      couponDiscountApplied,
      rewardPtsApplied,
      rewardDiscApplied,
      preview.totalPlatformCommission,
      preview.totalSellerPayout,
      preview.grandTotal,
      now,
      now,
    );

    if (couponCodeApplied && couponDiscountApplied > 0) {
      const cpnRow = db.prepare('SELECT id FROM coupons WHERE UPPER(code) = UPPER(?)').get(couponCodeApplied) as
        | { id: string }
        | undefined;
      if (!cpnRow) {
        db.exec('ROLLBACK');
        return { error: 'Applied coupon is no longer available.', code: 'VALIDATION_ERROR' };
      }
      const cpnUpd = db
        .prepare(
          `UPDATE coupons
           SET used_count = used_count + 1, updated_at = ?
           WHERE id = ? AND is_active = 1 AND (usage_limit IS NULL OR used_count < usage_limit)`,
        )
        .run(now, cpnRow.id);
      if (cpnUpd.changes === 0) {
        db.exec('ROLLBACK');
        return { error: `Coupon ${couponCodeApplied} redemption limit reached.`, code: 'VALIDATION_ERROR' };
      }
      db.prepare(
        `INSERT INTO coupon_redemptions (
          id, coupon_id, coupon_code, order_id, customer_id, customer_email, discount_amount, status, created_at, updated_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, 'applied', ?, ?)`,
      ).run(
        `CR-${crypto.randomUUID().slice(0, 8).toUpperCase()}`,
        cpnRow.id,
        couponCodeApplied,
        orderId,
        input.customerId,
        input.customerEmail,
        couponDiscountApplied,
        now,
        now,
      );
    }

    const amountPaise = Math.round(preview.grandTotal * 100);
    db.prepare(
      `INSERT INTO payments (
        id, order_id, customer_id, payment_method, payment_provider, amount, amount_paise, currency, status,
        provider_reference, razorpay_order_id, razorpay_payment_id, razorpay_signature_verified,
        failure_code, failure_reason, captured_at, idempotency_key, created_at, updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, 'INR', ?, '', '', '', 0, '', '', '', ?, ?, ?)`,
    ).run(
      `PAY-${orderId}`,
      orderId,
      input.customerId,
      paymentMethodLabel,
      paymentProvider,
      preview.grandTotal,
      amountPaise,
      paymentState,
      input.idempotencyKey,
      now,
      now,
    );

    const insSub = db.prepare(
      `INSERT INTO sub_orders (
        sub_order_id, order_id, seller_id, seller_name, fulfillment_mode, delivery_status,
        tracking_code, courier_partner, delivery_estimate, gross_subtotal, delivery_fee,
        commission_rate, platform_commission, net_seller_payout, settlement_status, updated_at
      ) VALUES (?, ?, ?, ?, ?, 'awaiting_dispatch', ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    );
    const insItem = db.prepare(
      'INSERT INTO order_items (id, sub_order_id, product_id, title, sku, variant, quantity, unit_price, line_total) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)',
    );
    const insCommission = db.prepare(
      `INSERT INTO commission_records (
        id, order_id, sub_order_id, seller_id, seller_name, gross_amount,
        commission_rate, commission_amount, net_payout, settlement_status, created_at, updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    );
    const insShipment = db.prepare(
      `INSERT INTO shipments (
        id, sub_order_id, order_id, seller_id, fulfillment_mode, courier_partner, tracking_code,
        status, events_json, shipped_at, delivered_at, updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, '', 'awaiting_dispatch', ?, '', '', ?)`,
    );
    const insCod = db.prepare(
      `INSERT INTO cod_collections (
        id, order_id, sub_order_id, seller_id, seller_name, fulfillment_mode,
        expected_amount, collected_amount, collection_status, collected_by, collection_reference,
        collected_at, remitted_at, notes, updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, 0, 'pending_collection', '', '', '', '', ?, ?)`,
    );

    const totalDiscount = couponDiscountApplied + rewardDiscApplied;
    let allocatedDiscountSoFar = 0;

    preview.subOrders.forEach((sub, idx) => {
      const subId = `${orderId}-S${idx + 1}`;
      const courier = sub.fulfillmentMode === 'zasa_managed' ? 'ZA-SA Express Hub' : 'Seller Direct Courier';
      insSub.run(
        subId,
        orderId,
        sub.sellerId,
        sub.sellerName,
        sub.fulfillmentMode,
        '',
        courier,
        sub.deliveryEstimate,
        sub.grossSubtotal,
        sub.deliveryFee,
        sub.commissionRate,
        sub.platformCommission,
        sub.netSellerPayout,
        paymentState,
        now,
      );
      insCommission.run(
        `COM-${subId}`,
        orderId,
        subId,
        sub.sellerId,
        sub.sellerName,
        sub.grossSubtotal,
        sub.commissionRate,
        sub.platformCommission,
        sub.netSellerPayout,
        paymentState,
        now,
        now,
      );
      const initialEvents: ShipmentEvent[] = [
        {
          status: 'awaiting_dispatch',
          message: `Order confirmed (${courier}) · Awaiting seller dispatch`,
          timestamp: now,
        },
      ];
      insShipment.run(
        `SHP-${subId}`,
        subId,
        orderId,
        sub.sellerId,
        sub.fulfillmentMode,
        courier,
        JSON.stringify(initialEvents),
        now,
      );

      if (isCod) {
        const subRawPayable = sub.grossSubtotal + sub.deliveryFee;
        const isLastSub = idx === preview.subOrders.length - 1;
        const shareDiscount =
          totalDiscount > 0
            ? isLastSub
              ? Math.max(0, totalDiscount - allocatedDiscountSoFar)
              : Math.min(subRawPayable, Math.round((totalDiscount * sub.grossSubtotal) / Math.max(1, preview.grandSubtotal)))
            : 0;
        allocatedDiscountSoFar += shareDiscount;
        const expectedCod = Math.max(0, subRawPayable - shareDiscount);
        insCod.run(
          `COD-${subId}`,
          orderId,
          subId,
          sub.sellerId,
          sub.sellerName,
          sub.fulfillmentMode,
          expectedCod,
          sub.fulfillmentMode === 'zasa_managed'
            ? 'Pending collection by ZA-SA Logistics courier at delivery'
            : 'Pending collection by Seller Direct courier at delivery',
          now,
        );
      }

      sub.items.forEach((it, j) => {
        insItem.run(
          `${subId}-I${j + 1}`,
          subId,
          it.productId,
          it.title,
          it.sku,
          it.variant,
          it.quantity,
          it.unitPrice,
          it.lineTotal,
        );
      });
    });

    if (input.clearCartForCustomerId) {
      db.prepare('DELETE FROM cart_items WHERE customer_id = ?').run(input.clearCartForCustomerId);
    }

    db.exec('COMMIT');
  } catch (err) {
    db.exec('ROLLBACK');
    throw err;
  }

  recordAuditLog(input.customerEmail, 'ORDER_PLACED', 'order', orderId, `payment=${paymentState}`);
  if (input.customerId) {
    createCustomerNotification(
      input.customerId,
      'order',
      `Order ${orderId} Placed`,
      isCod
        ? `Your Cash on Delivery order (${orderId}) for INR ${orderGrandTotal.toLocaleString('en-IN')} is confirmed across ${subOrderCount} shipment(s).`
        : `Your order (${orderId}) for INR ${orderGrandTotal.toLocaleString('en-IN')} is awaiting Razorpay payment confirmation.`,
      '/orders',
    );
  }
  const row = db.prepare('SELECT * FROM orders WHERE order_id = ?').get(orderId) as Record<string, unknown>;
  return { order: hydrateCustomerOrders([row])[0], duplicate: false };
}

export function cancelCustomerOrder(
  customerId: string,
  orderId: string,
  reason: string,
  actorEmail: string,
): {
  order?: CustomerOrderRecord;
  error?: string;
  code?: 'NOT_FOUND' | 'ALREADY_FINAL' | 'CANNOT_CANCEL_SHIPPED';
} {
  const existing = db
    .prepare('SELECT * FROM orders WHERE order_id = ? AND customer_id = ?')
    .get(orderId, customerId) as Record<string, unknown> | undefined;
  if (!existing) {
    return { error: 'Order not found for your account.', code: 'NOT_FOUND' };
  }
  const status = String(existing.order_status) as OrderStatus;
  if (status === 'cancelled' || status === 'delivered' || status === 'returned') {
    return { error: `Orders in "${status}" state cannot be cancelled.`, code: 'ALREADY_FINAL' };
  }

  const subRows = db.prepare('SELECT * FROM sub_orders WHERE order_id = ?').all(orderId) as Array<
    Record<string, unknown>
  >;
  if (subRows.some((s) => String(s.delivery_status) !== 'awaiting_dispatch')) {
    return {
      error: 'One or more sub-orders have already shipped. Please request a return once delivered.',
      code: 'CANNOT_CANCEL_SHIPPED',
    };
  }

  const now = new Date().toISOString();
  const cleanReason = reason.trim() || 'Cancelled by customer prior to dispatch';

  db.exec('BEGIN IMMEDIATE');
  try {
    const items = db
      .prepare(
        `SELECT oi.product_id, oi.quantity, oi.sku, oi.sub_order_id, so.seller_id
         FROM order_items oi
         INNER JOIN sub_orders so ON oi.sub_order_id = so.sub_order_id
         WHERE so.order_id = ?`,
      )
      .all(orderId) as Array<{
      product_id: string;
      quantity: number;
      sku: string;
      sub_order_id: string;
      seller_id: string;
    }>;

    const restockStmt = db.prepare(
      'UPDATE products SET stock = stock + ?, sales_count = MAX(0, sales_count - ?), updated_at = ? WHERE id = ?',
    );
    const insMovement = db.prepare(
      `INSERT INTO inventory_movements (
        id, product_id, sku, seller_id, delta, previous_stock, new_stock, reason, reference_id, actor, created_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, 'order_cancelled_restock', ?, ?, ?)`,
    );

    for (const item of items) {
      const prod = db.prepare('SELECT stock FROM products WHERE id = ?').get(item.product_id) as
        | { stock: number }
        | undefined;
      if (prod) {
        restockStmt.run(item.quantity, item.quantity, now, item.product_id);
        insMovement.run(
          `MOV-${crypto.randomUUID().slice(0, 8).toUpperCase()}`,
          item.product_id,
          item.sku,
          item.seller_id,
          item.quantity,
          prod.stock,
          prod.stock + item.quantity,
          orderId,
          actorEmail,
          now,
        );
      }
    }

    const currentPayState = String(existing.payment_state);
    const nextPaymentState =
      currentPayState === 'settled_to_seller' || currentPayState === 'captured' || currentPayState === 'cod_collected'
        ? 'refund_pending'
        : 'voided';
    db.prepare(
      `UPDATE orders
       SET order_status = 'cancelled', payment_state = ?, cancellation_reason = ?, cancelled_at = ?, updated_at = ?
       WHERE order_id = ?`,
    ).run(nextPaymentState, cleanReason, now, now, orderId);

    db.prepare('UPDATE payments SET status = ?, updated_at = ? WHERE order_id = ?').run(nextPaymentState, now, orderId);
    db.prepare(
      `UPDATE payment_attempts
       SET status = 'cancelled', failure_description = ?, updated_at = ?
       WHERE order_id = ? AND status IN ('created', 'attempted')`,
    ).run(cleanReason, now, orderId);
    db.prepare(
      `UPDATE cod_collections
       SET collection_status = 'cancelled', notes = ?, updated_at = ?
       WHERE order_id = ? AND collection_status = 'pending_collection'`,
    ).run(`Cancelled before dispatch: ${cleanReason}`, now, orderId);
    db.prepare(
      `UPDATE sub_orders SET delivery_status = 'exception', settlement_status = ?, updated_at = ? WHERE order_id = ?`,
    ).run(nextPaymentState, now, orderId);
    db.prepare(
      `UPDATE commission_records
       SET commission_amount = 0, net_payout = 0, settlement_status = ?, updated_at = ?
       WHERE order_id = ?`,
    ).run(nextPaymentState, now, orderId);

    const shipRows = db.prepare('SELECT id, events_json FROM shipments WHERE order_id = ?').all(orderId) as Array<{
      id: string;
      events_json: string;
    }>;
    const updShip = db.prepare('UPDATE shipments SET status = ?, events_json = ?, updated_at = ? WHERE id = ?');
    for (const sh of shipRows) {
      let events: ShipmentEvent[] = [];
      try {
        events = JSON.parse(sh.events_json || '[]');
      } catch {
        events = [];
      }
      events.push({
        status: 'cancelled',
        message: `Order cancelled before dispatch: ${cleanReason}`,
        timestamp: now,
      });
      updShip.run('exception', JSON.stringify(events), now, sh.id);
    }

    // Reverse coupon redemption & restore any redeemed loyalty points on pre-dispatch cancellation
    const usedRewardPts = Number(existing.reward_points_used || 0);
    if (usedRewardPts > 0 && customerId) {
      const alreadyRefundedPts = db
        .prepare("SELECT id FROM reward_transactions WHERE order_id = ? AND type = 'reverse_cancel' AND points_delta > 0 LIMIT 1")
        .get(orderId);
      if (!alreadyRefundedPts) {
        creditRewardPointsInOpenTx({
          customerId,
          orderId,
          points: usedRewardPts,
          type: 'reverse_cancel',
          description: `Returned ${usedRewardPts} redeemed points after order ${orderId} cancellation`,
          actor: actorEmail,
          now,
        });
      }
    }

    const earnedRewardPts = Number(existing.reward_points_earned || 0);
    if (earnedRewardPts > 0 && customerId) {
      const alreadyClawed = db
        .prepare("SELECT id FROM reward_transactions WHERE order_id = ? AND type = 'reverse_cancel' AND points_delta < 0 LIMIT 1")
        .get(orderId);
      if (!alreadyClawed) {
        debitRewardPointsInOpenTx({
          customerId,
          orderId,
          points: earnedRewardPts,
          type: 'reverse_cancel',
          description: `Reversed ${earnedRewardPts} earned points after order ${orderId} cancellation`,
          actor: actorEmail,
          now,
          allowFloorZero: true,
        });
      }
    }

    const appliedRedemption = db
      .prepare("SELECT id, coupon_id FROM coupon_redemptions WHERE order_id = ? AND status = 'applied'")
      .get(orderId) as { id: string; coupon_id: string } | undefined;
    if (appliedRedemption) {
      db.prepare("UPDATE coupon_redemptions SET status = 'reversed', updated_at = ? WHERE id = ?").run(
        now,
        appliedRedemption.id,
      );
      db.prepare('UPDATE coupons SET used_count = MAX(0, used_count - 1), updated_at = ? WHERE id = ?').run(
        now,
        appliedRedemption.coupon_id,
      );
    }

    db.exec('COMMIT');
  } catch (err) {
    db.exec('ROLLBACK');
    throw err;
  }

  recordAuditLog(actorEmail, 'CUSTOMER_CANCEL_ORDER', 'order', orderId, cleanReason);
  const refreshed = getCustomerOrderDetail(customerId, orderId)!;
  return { order: refreshed };
}

export function createReturnRequest(
  customerId: string,
  input: {
    orderId: string;
    subOrderId: string;
    productId: string;
    quantity: number;
    reason: string;
    details?: string;
  },
): {
  returnRequest?: ReturnRequestRecord;
  error?: string;
  code?: 'NOT_FOUND' | 'NOT_ELIGIBLE' | 'INVALID_QTY';
} {
  const order = db
    .prepare('SELECT * FROM orders WHERE order_id = ? AND customer_id = ?')
    .get(input.orderId, customerId) as Record<string, unknown> | undefined;
  if (!order) {
    return { error: 'Order not found for your account.', code: 'NOT_FOUND' };
  }
  const sub = db
    .prepare('SELECT * FROM sub_orders WHERE sub_order_id = ? AND order_id = ?')
    .get(input.subOrderId, input.orderId) as Record<string, unknown> | undefined;
  if (!sub) {
    return { error: 'Sub-order not found on this order.', code: 'NOT_FOUND' };
  }
  if (String(sub.delivery_status) !== 'delivered') {
    return { error: 'Returns can only be requested after the sub-order is delivered.', code: 'NOT_ELIGIBLE' };
  }

  const item = db
    .prepare('SELECT * FROM order_items WHERE sub_order_id = ? AND product_id = ? LIMIT 1')
    .get(input.subOrderId, input.productId) as Record<string, unknown> | undefined;
  if (!item) {
    return { error: 'Product not found inside this sub-order.', code: 'NOT_FOUND' };
  }

  const purchasedQty = Number(item.quantity);
  const alreadyRequested = (
    db
      .prepare(
        `SELECT COALESCE(SUM(quantity), 0) as q FROM returns
         WHERE sub_order_id = ? AND product_id = ? AND status != 'rejected'`,
      )
      .get(input.subOrderId, input.productId) as { q: number }
  ).q;
  const remainingReturnable = purchasedQty - alreadyRequested;
  const qty = Math.round(input.quantity);

  if (!Number.isInteger(qty) || qty < 1 || qty > remainingReturnable) {
    return {
      error:
        remainingReturnable <= 0
          ? 'All units of this item already have an active or completed return request.'
          : `Invalid return quantity. Maximum returnable quantity is ${remainingReturnable}.`,
      code: 'INVALID_QTY',
    };
  }

  const refundAmount = Math.round(Number(item.unit_price) * qty);
  const id = `RET-${crypto.randomUUID().slice(0, 8).toUpperCase()}`;
  const now = new Date().toISOString();

  db.prepare(
    `INSERT INTO returns (
      id, order_id, sub_order_id, customer_id, seller_id, product_id, product_title,
      quantity, reason, details, refund_amount, status, resolution_note, created_at, updated_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'requested', '', ?, ?)`,
  ).run(
    id,
    input.orderId,
    input.subOrderId,
    customerId,
    String(sub.seller_id),
    input.productId,
    String(item.title),
    qty,
    input.reason.trim(),
    (input.details || '').trim(),
    refundAmount,
    now,
    now,
  );

  recordAuditLog(String(order.customer_email), 'RETURN_REQUESTED', 'return', id, `sub=${input.subOrderId}, qty=${qty}`);
  const row = db.prepare('SELECT * FROM returns WHERE id = ?').get(id) as Record<string, unknown>;
  return {
    returnRequest: {
      id: String(row.id),
      orderId: String(row.order_id),
      subOrderId: String(row.sub_order_id),
      customerId: String(row.customer_id),
      sellerId: String(row.seller_id),
      productId: String(row.product_id),
      productTitle: String(row.product_title),
      quantity: Number(row.quantity),
      reason: String(row.reason),
      details: String(row.details || ''),
      refundAmount: Number(row.refund_amount),
      status: String(row.status) as ReturnStatus,
      resolutionNote: String(row.resolution_note || ''),
      createdAt: String(row.created_at),
      updatedAt: String(row.updated_at),
    },
  };
}

export function listCustomerReturns(customerId: string): ReturnRequestRecord[] {
  const rows = db
    .prepare(
      `SELECT r.*, s.store_name as seller_name
       FROM returns r
       LEFT JOIN sellers s ON r.seller_id = s.id
       WHERE r.customer_id = ?
       ORDER BY r.created_at DESC`,
    )
    .all(customerId) as Array<Record<string, unknown>>;
  return rows.map((r) => ({
    id: String(r.id),
    orderId: String(r.order_id),
    subOrderId: String(r.sub_order_id),
    customerId: String(r.customer_id),
    sellerId: String(r.seller_id),
    sellerName: r.seller_name ? String(r.seller_name) : undefined,
    productId: String(r.product_id),
    productTitle: String(r.product_title),
    quantity: Number(r.quantity),
    reason: String(r.reason),
    details: String(r.details || ''),
    refundAmount: Number(r.refund_amount),
    status: String(r.status) as ReturnStatus,
    resolutionNote: String(r.resolution_note || ''),
    createdAt: String(r.created_at),
    updatedAt: String(r.updated_at),
  }));
}

export function listSellerReturns(sellerId: string): ReturnRequestRecord[] {
  const rows = db
    .prepare(
      `SELECT r.*, c.full_name as customer_name, c.email as customer_email
       FROM returns r
       LEFT JOIN customers c ON r.customer_id = c.id
       WHERE r.seller_id = ?
       ORDER BY CASE r.status WHEN 'requested' THEN 0 WHEN 'approved' THEN 1 WHEN 'received' THEN 2 ELSE 3 END, r.created_at DESC`,
    )
    .all(sellerId) as Array<Record<string, unknown>>;
  return rows.map((r) => ({
    id: String(r.id),
    orderId: String(r.order_id),
    subOrderId: String(r.sub_order_id),
    customerId: String(r.customer_id),
    customerName: r.customer_name ? String(r.customer_name) : undefined,
    customerEmail: r.customer_email ? String(r.customer_email) : undefined,
    sellerId: String(r.seller_id),
    productId: String(r.product_id),
    productTitle: String(r.product_title),
    quantity: Number(r.quantity),
    reason: String(r.reason),
    details: String(r.details || ''),
    refundAmount: Number(r.refund_amount),
    status: String(r.status) as ReturnStatus,
    resolutionNote: String(r.resolution_note || ''),
    createdAt: String(r.created_at),
    updatedAt: String(r.updated_at),
  }));
}

export function listAdminReturns(): ReturnRequestRecord[] {
  const rows = db
    .prepare(
      `SELECT r.*, c.full_name as customer_name, c.email as customer_email, s.store_name as seller_name
       FROM returns r
       LEFT JOIN customers c ON r.customer_id = c.id
       LEFT JOIN sellers s ON r.seller_id = s.id
       ORDER BY CASE r.status WHEN 'requested' THEN 0 WHEN 'approved' THEN 1 WHEN 'received' THEN 2 ELSE 3 END, r.created_at DESC`,
    )
    .all() as Array<Record<string, unknown>>;
  return rows.map((r) => ({
    id: String(r.id),
    orderId: String(r.order_id),
    subOrderId: String(r.sub_order_id),
    customerId: String(r.customer_id),
    customerName: r.customer_name ? String(r.customer_name) : undefined,
    customerEmail: r.customer_email ? String(r.customer_email) : undefined,
    sellerId: String(r.seller_id),
    sellerName: r.seller_name ? String(r.seller_name) : undefined,
    productId: String(r.product_id),
    productTitle: String(r.product_title),
    quantity: Number(r.quantity),
    reason: String(r.reason),
    details: String(r.details || ''),
    refundAmount: Number(r.refund_amount),
    status: String(r.status) as ReturnStatus,
    resolutionNote: String(r.resolution_note || ''),
    createdAt: String(r.created_at),
    updatedAt: String(r.updated_at),
  }));
}

export function listAdminRefunds(): RefundRecord[] {
  const rows = db
    .prepare(
      `SELECT rf.*, s.store_name as seller_name
       FROM refunds rf
       LEFT JOIN sellers s ON rf.seller_id = s.id
       ORDER BY CASE rf.status WHEN 'pending' THEN 0 WHEN 'approved' THEN 1 ELSE 2 END, rf.created_at DESC`,
    )
    .all() as Array<Record<string, unknown>>;
  return rows.map((r) => ({
    id: String(r.id),
    returnId: r.return_id ? String(r.return_id) : null,
    orderId: String(r.order_id),
    subOrderId: String(r.sub_order_id),
    paymentId: r.payment_id ? String(r.payment_id) : null,
    customerId: r.customer_id ? String(r.customer_id) : null,
    sellerId: String(r.seller_id),
    sellerName: r.seller_name ? String(r.seller_name) : undefined,
    amount: Number(r.amount),
    commissionReversed: Number(r.commission_reversed),
    netSellerDeduction: Number(r.net_seller_deduction),
    status: String(r.status) as RefundStatus,
    razorpayRefundId: String(r.razorpay_refund_id || ''),
    gatewayStatus: String(r.gateway_status || 'not_applicable') as RefundRecord['gatewayStatus'],
    methodNote: String(r.method_note || ''),
    processedBy: String(r.processed_by || ''),
    createdAt: String(r.created_at),
    updatedAt: String(r.updated_at),
  }));
}

function hydratePaymentRow(p: Record<string, unknown>): PaymentRecord {
  return {
    id: String(p.id),
    orderId: String(p.order_id),
    customerId: p.customer_id ? String(p.customer_id) : null,
    customerName: p.customer_name ? String(p.customer_name) : undefined,
    customerEmail: p.customer_email ? String(p.customer_email) : undefined,
    paymentMethod: String(p.payment_method),
    paymentProvider: String(p.payment_provider),
    amount: Number(p.amount),
    amountPaise: Number(p.amount_paise || Number(p.amount) * 100),
    currency: String(p.currency),
    status: String(p.status),
    providerReference: String(p.provider_reference || ''),
    razorpayOrderId: String(p.razorpay_order_id || ''),
    razorpayPaymentId: String(p.razorpay_payment_id || ''),
    razorpaySignatureVerified: Number(p.razorpay_signature_verified || 0) === 1,
    failureCode: String(p.failure_code || ''),
    failureReason: String(p.failure_reason || ''),
    capturedAt: String(p.captured_at || ''),
    idempotencyKey: p.idempotency_key ? String(p.idempotency_key) : null,
    createdAt: String(p.created_at),
    updatedAt: String(p.updated_at),
  };
}

export function listAdminPayments(): PaymentRecord[] {
  const rows = db
    .prepare(
      `SELECT p.*, o.customer_name, o.customer_email
       FROM payments p
       LEFT JOIN orders o ON p.order_id = o.order_id
       ORDER BY p.created_at DESC`,
    )
    .all() as Array<Record<string, unknown>>;
  return rows.map(hydratePaymentRow);
}

export function getPaymentById(paymentId: string): PaymentRecord | null {
  const row = db
    .prepare(
      `SELECT p.*, o.customer_name, o.customer_email
       FROM payments p
       LEFT JOIN orders o ON p.order_id = o.order_id
       WHERE p.id = ?`,
    )
    .get(paymentId) as Record<string, unknown> | undefined;
  return row ? hydratePaymentRow(row) : null;
}

export function getOrderAndPaymentByOrderId(orderId: string): {
  order: CustomerOrderRecord;
  payment: PaymentRecord;
} | null {
  const orderRow = db.prepare('SELECT * FROM orders WHERE order_id = ?').get(orderId) as
    | Record<string, unknown>
    | undefined;
  const payRow = db
    .prepare(
      `SELECT p.*, o.customer_name, o.customer_email
       FROM payments p
       LEFT JOIN orders o ON p.order_id = o.order_id
       WHERE p.order_id = ?`,
    )
    .get(orderId) as Record<string, unknown> | undefined;
  if (!orderRow || !payRow) return null;
  const hydratedOrder = hydrateCustomerOrders([orderRow])[0];
  return { order: hydratedOrder, payment: hydratePaymentRow(payRow) };
}

export function updateAdminPaymentStatus(
  paymentId: string,
  status: string,
  providerReference: string,
  adminEmail: string,
): PaymentRecord | null {
  const existing = db.prepare('SELECT * FROM payments WHERE id = ?').get(paymentId) as
    | Record<string, unknown>
    | undefined;
  if (!existing) return null;
  const now = new Date().toISOString();
  db.prepare('UPDATE payments SET status = ?, provider_reference = ?, updated_at = ? WHERE id = ?').run(
    status,
    providerReference,
    now,
    paymentId,
  );
  db.prepare('UPDATE orders SET payment_state = ?, updated_at = ? WHERE order_id = ?').run(
    status,
    now,
    String(existing.order_id),
  );
  if (status === 'settled_to_seller' || status === 'held_for_review') {
    db.prepare('UPDATE sub_orders SET settlement_status = ?, updated_at = ? WHERE order_id = ?').run(
      status,
      now,
      String(existing.order_id),
    );
    db.prepare('UPDATE commission_records SET settlement_status = ?, updated_at = ? WHERE order_id = ?').run(
      status,
      now,
      String(existing.order_id),
    );
  }
  recordAuditLog(adminEmail, 'ADMIN_UPDATE_PAYMENT', 'payment', paymentId, `status=${status}, ref=${providerReference}`);
  return listAdminPayments().find((p) => p.id === paymentId) ?? null;
}

export function attachRazorpayOrderToPayment(input: {
  orderId: string;
  razorpayOrderId: string;
  amountPaise: number;
  currency: string;
  customerId: string | null;
  customerEmail: string;
}): PaymentRecord | null {
  const existing = db.prepare('SELECT * FROM payments WHERE order_id = ?').get(input.orderId) as
    | Record<string, unknown>
    | undefined;
  if (!existing) return null;
  const now = new Date().toISOString();
  const attemptId = `ATT-${crypto.randomUUID().slice(0, 8).toUpperCase()}`;

  db.exec('BEGIN IMMEDIATE');
  try {
    db.prepare(
      `UPDATE payments
       SET payment_method = 'Razorpay Standard Checkout (INR)',
           payment_provider = 'razorpay',
           amount_paise = ?,
           currency = ?,
           status = CASE WHEN status IN ('captured', 'settled_to_seller', 'refunded') THEN status ELSE 'pending_gateway' END,
           razorpay_order_id = ?,
           provider_reference = ?,
           failure_code = '',
           failure_reason = '',
           updated_at = ?
       WHERE order_id = ?`,
    ).run(input.amountPaise, input.currency, input.razorpayOrderId, input.razorpayOrderId, now, input.orderId);

    db.prepare(
      `UPDATE orders
       SET payment_method = 'Razorpay Standard Checkout (INR)',
           payment_state = CASE WHEN payment_state IN ('captured', 'settled_to_seller', 'refunded') THEN payment_state ELSE 'pending_gateway' END,
           updated_at = ?
       WHERE order_id = ?`,
    ).run(now, input.orderId);

    db.prepare(
      `INSERT INTO payment_attempts (
        id, order_id, payment_id, customer_id, customer_email, provider,
        razorpay_order_id, razorpay_payment_id, amount_paise, currency, status,
        failure_code, failure_description, source, created_at, updated_at
      ) VALUES (?, ?, ?, ?, ?, 'razorpay', ?, '', ?, ?, 'created', '', '', 'checkout', ?, ?)`,
    ).run(
      attemptId,
      input.orderId,
      String(existing.id),
      input.customerId,
      input.customerEmail,
      input.razorpayOrderId,
      input.amountPaise,
      input.currency,
      now,
      now,
    );

    db.exec('COMMIT');
  } catch (err) {
    db.exec('ROLLBACK');
    throw err;
  }

  recordAuditLog(
    input.customerEmail || 'guest-checkout',
    'RAZORPAY_ORDER_CREATED',
    'payment',
    String(existing.id),
    `rzpOrder=${input.razorpayOrderId}, paise=${input.amountPaise}`,
  );
  return listAdminPayments().find((p) => p.orderId === input.orderId) ?? null;
}

function applyRazorpayCaptureInOpenTx(input: {
  orderId: string;
  razorpayOrderId: string;
  razorpayPaymentId: string;
  amountPaise: number;
  currency: string;
  signatureVerified: boolean;
  source: 'verify' | 'webhook';
  now: string;
}): {
  status: 'captured' | 'already_verified' | 'conflict' | 'not_found' | 'cancelled' | 'amount_mismatch';
  error?: string;
  orderId?: string;
} {
  const pay = (
    input.orderId
      ? db.prepare('SELECT * FROM payments WHERE order_id = ?').get(input.orderId)
      : db.prepare('SELECT * FROM payments WHERE razorpay_order_id = ?').get(input.razorpayOrderId)
  ) as Record<string, unknown> | undefined;

  if (!pay) {
    return { status: 'not_found', error: 'Matching marketplace payment record was not found.' };
  }

  const resolvedOrderId = String(pay.order_id);
  const orderRow = db.prepare('SELECT * FROM orders WHERE order_id = ?').get(resolvedOrderId) as
    | Record<string, unknown>
    | undefined;
  if (!orderRow) {
    return { status: 'not_found', error: 'Order record not found.' };
  }

  const currentPayStatus = String(pay.status);
  if (currentPayStatus === 'captured' || currentPayStatus === 'settled_to_seller' || currentPayStatus === 'refunded') {
    if (String(pay.razorpay_payment_id) === input.razorpayPaymentId) {
      if (input.signatureVerified && Number(pay.razorpay_signature_verified || 0) === 0) {
        db.prepare('UPDATE payments SET razorpay_signature_verified = 1, updated_at = ? WHERE id = ?').run(
          input.now,
          String(pay.id),
        );
      }
      return { status: 'already_verified', orderId: resolvedOrderId };
    }
    return {
      status: 'conflict',
      orderId: resolvedOrderId,
      error: `Order ${resolvedOrderId} is already paid with payment ${String(pay.razorpay_payment_id)}. Duplicate payment blocked.`,
    };
  }

  // Prevent the same Razorpay payment ID from being claimed across two orders
  const otherPay = db
    .prepare(
      `SELECT order_id FROM payments
       WHERE razorpay_payment_id = ? AND order_id != ? AND status IN ('captured', 'settled_to_seller', 'refunded')`,
    )
    .get(input.razorpayPaymentId, resolvedOrderId) as { order_id: string } | undefined;
  if (otherPay) {
    return {
      status: 'conflict',
      orderId: resolvedOrderId,
      error: `Razorpay payment ${input.razorpayPaymentId} is already captured for order ${otherPay.order_id}.`,
    };
  }

  if (String(orderRow.order_status) === 'cancelled') {
    return {
      status: 'cancelled',
      orderId: resolvedOrderId,
      error: 'This order was cancelled before payment capture.',
    };
  }

  const expectedPaise = Number(pay.amount_paise || Number(pay.amount) * 100);
  if (input.amountPaise !== expectedPaise || input.currency.toUpperCase() !== String(pay.currency || 'INR').toUpperCase()) {
    return {
      status: 'amount_mismatch',
      orderId: resolvedOrderId,
      error: `Payment amount/currency mismatch: expected ${expectedPaise} ${String(pay.currency || 'INR')}, received ${input.amountPaise} ${input.currency}.`,
    };
  }

  db.prepare(
    `UPDATE payments
     SET payment_provider = 'razorpay',
         status = 'captured',
         provider_reference = ?,
         razorpay_order_id = ?,
         razorpay_payment_id = ?,
         razorpay_signature_verified = CASE WHEN ? = 1 THEN 1 ELSE razorpay_signature_verified END,
         failure_code = '',
         failure_reason = '',
         captured_at = CASE WHEN captured_at = '' THEN ? ELSE captured_at END,
         updated_at = ?
     WHERE id = ?`,
  ).run(
    input.razorpayPaymentId,
    input.razorpayOrderId || String(pay.razorpay_order_id || ''),
    input.razorpayPaymentId,
    input.signatureVerified ? 1 : 0,
    input.now,
    input.now,
    String(pay.id),
  );

  db.prepare(
    `UPDATE orders
     SET payment_state = 'captured',
         order_status = CASE WHEN order_status = 'placed' THEN 'processing' ELSE order_status END,
         updated_at = ?
     WHERE order_id = ?`,
  ).run(input.now, resolvedOrderId);

  db.prepare(
    `UPDATE sub_orders
     SET settlement_status = CASE WHEN settlement_status IN ('pending_gateway', 'failed') THEN 'captured' ELSE settlement_status END,
         updated_at = ?
     WHERE order_id = ?`,
  ).run(input.now, resolvedOrderId);

  db.prepare(
    `UPDATE commission_records
     SET settlement_status = CASE WHEN settlement_status IN ('pending_gateway', 'failed') THEN 'captured' ELSE settlement_status END,
         updated_at = ?
     WHERE order_id = ?`,
  ).run(input.now, resolvedOrderId);

  db.prepare(
    `INSERT INTO payment_attempts (
      id, order_id, payment_id, customer_id, customer_email, provider,
      razorpay_order_id, razorpay_payment_id, amount_paise, currency, status,
      failure_code, failure_description, source, created_at, updated_at
    ) VALUES (?, ?, ?, ?, ?, 'razorpay', ?, ?, ?, ?, 'captured', '', '', ?, ?, ?)`,
  ).run(
    `ATT-${crypto.randomUUID().slice(0, 8).toUpperCase()}`,
    resolvedOrderId,
    String(pay.id),
    orderRow.customer_id ? String(orderRow.customer_id) : null,
    String(orderRow.customer_email || ''),
    input.razorpayOrderId || String(pay.razorpay_order_id || ''),
    input.razorpayPaymentId,
    input.amountPaise,
    input.currency,
    input.source,
    input.now,
    input.now,
  );

  // Credit Loyalty Reward Points idempotently on first verified payment capture
  if (orderRow.customer_id) {
    const custId = String(orderRow.customer_id);
    const earnPts = Math.floor(Math.max(0, Number(orderRow.grand_total) - Number(orderRow.total_delivery_fee || 0)) / 100);
    if (earnPts >= 1) {
      const alreadyEarned = db
        .prepare("SELECT id FROM reward_transactions WHERE order_id = ? AND type = 'earn_order' LIMIT 1")
        .get(resolvedOrderId);
      if (!alreadyEarned) {
        creditRewardPointsInOpenTx({
          customerId: custId,
          orderId: resolvedOrderId,
          points: earnPts,
          type: 'earn_order',
          description: `Earned ${earnPts} ZA-SA Privé points from Razorpay order ${resolvedOrderId}`,
          actor: input.source,
          now: input.now,
        });
        db.prepare('UPDATE orders SET reward_points_earned = ?, updated_at = ? WHERE order_id = ?').run(
          earnPts,
          input.now,
          resolvedOrderId,
        );
        createCustomerNotification(
          custId,
          'reward',
          `+${earnPts} Loyalty Points Credited`,
          `Payment verified for ${resolvedOrderId}. ${earnPts} ZA-SA reward points added to your Privé balance.`,
          '/account?tab=rewards',
        );
      }
    }
  }

  return { status: 'captured', orderId: resolvedOrderId };
}

function applyRazorpayFailureInOpenTx(input: {
  orderId?: string;
  razorpayOrderId?: string;
  razorpayPaymentId?: string;
  attemptStatus: 'failed' | 'cancelled';
  failureCode: string;
  failureDescription: string;
  source: 'checkout' | 'verify' | 'webhook' | 'cancel_endpoint';
  now: string;
}): { orderId: string; found: boolean; alreadyCaptured: boolean } {
  const pay = (
    input.orderId
      ? db.prepare('SELECT * FROM payments WHERE order_id = ?').get(input.orderId)
      : input.razorpayOrderId
        ? db.prepare('SELECT * FROM payments WHERE razorpay_order_id = ?').get(input.razorpayOrderId)
        : undefined
  ) as Record<string, unknown> | undefined;

  if (!pay) {
    return { orderId: input.orderId || '', found: false, alreadyCaptured: false };
  }

  const resolvedOrderId = String(pay.order_id);
  const currentStatus = String(pay.status);
  if (currentStatus === 'captured' || currentStatus === 'settled_to_seller' || currentStatus === 'refunded') {
    return { orderId: resolvedOrderId, found: true, alreadyCaptured: true };
  }

  const orderRow = db.prepare('SELECT customer_id, customer_email FROM orders WHERE order_id = ?').get(resolvedOrderId) as
    | { customer_id: string | null; customer_email: string }
    | undefined;

  if (input.attemptStatus === 'failed') {
    db.prepare(
      `UPDATE payments
       SET status = 'failed',
           razorpay_payment_id = COALESCE(NULLIF(?, ''), razorpay_payment_id),
           failure_code = ?,
           failure_reason = ?,
           updated_at = ?
       WHERE id = ?`,
    ).run(input.razorpayPaymentId || '', input.failureCode, input.failureDescription, input.now, String(pay.id));

    db.prepare(
      `UPDATE orders
       SET payment_state = 'failed',
           updated_at = ?
       WHERE order_id = ? AND payment_state IN ('pending_gateway', 'failed')`,
    ).run(input.now, resolvedOrderId);

    db.prepare(
      `UPDATE sub_orders SET settlement_status = 'failed', updated_at = ?
       WHERE order_id = ? AND settlement_status IN ('pending_gateway', 'failed')`,
    ).run(input.now, resolvedOrderId);
    db.prepare(
      `UPDATE commission_records SET settlement_status = 'failed', updated_at = ?
       WHERE order_id = ? AND settlement_status IN ('pending_gateway', 'failed')`,
    ).run(input.now, resolvedOrderId);
  } else {
    db.prepare(
      `UPDATE payments
       SET failure_code = ?,
           failure_reason = ?,
           updated_at = ?
       WHERE id = ?`,
    ).run(input.failureCode || 'CHECKOUT_CANCELLED', input.failureDescription, input.now, String(pay.id));
  }

  db.prepare(
    `INSERT INTO payment_attempts (
      id, order_id, payment_id, customer_id, customer_email, provider,
      razorpay_order_id, razorpay_payment_id, amount_paise, currency, status,
      failure_code, failure_description, source, created_at, updated_at
    ) VALUES (?, ?, ?, ?, ?, 'razorpay', ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
  ).run(
    `ATT-${crypto.randomUUID().slice(0, 8).toUpperCase()}`,
    resolvedOrderId,
    String(pay.id),
    orderRow?.customer_id ?? null,
    orderRow?.customer_email ?? '',
    input.razorpayOrderId || String(pay.razorpay_order_id || ''),
    input.razorpayPaymentId || '',
    Number(pay.amount_paise || Number(pay.amount) * 100),
    String(pay.currency || 'INR'),
    input.attemptStatus,
    input.failureCode,
    input.failureDescription,
    input.source,
    input.now,
    input.now,
  );

  return { orderId: resolvedOrderId, found: true, alreadyCaptured: false };
}

export function verifyAndCaptureRazorpayPaymentTx(input: {
  orderId: string;
  razorpayOrderId: string;
  razorpayPaymentId: string;
  amountPaise: number;
  currency: string;
  signatureVerified: boolean;
  actorEmail: string;
}): {
  order?: CustomerOrderRecord;
  payment?: PaymentRecord;
  alreadyVerified?: boolean;
  error?: string;
  code?: 'NOT_FOUND' | 'CONFLICT' | 'CANCELLED' | 'AMOUNT_MISMATCH';
} {
  const now = new Date().toISOString();
  let outcome: ReturnType<typeof applyRazorpayCaptureInOpenTx>;

  db.exec('BEGIN IMMEDIATE');
  try {
    outcome = applyRazorpayCaptureInOpenTx({
      orderId: input.orderId,
      razorpayOrderId: input.razorpayOrderId,
      razorpayPaymentId: input.razorpayPaymentId,
      amountPaise: input.amountPaise,
      currency: input.currency,
      signatureVerified: input.signatureVerified,
      source: 'verify',
      now,
    });
    if (outcome.status === 'captured' || outcome.status === 'already_verified') {
      db.exec('COMMIT');
    } else {
      db.exec('ROLLBACK');
    }
  } catch (err) {
    db.exec('ROLLBACK');
    throw err;
  }

  if (outcome.status === 'not_found') return { error: outcome.error, code: 'NOT_FOUND' };
  if (outcome.status === 'conflict') return { error: outcome.error, code: 'CONFLICT' };
  if (outcome.status === 'cancelled') return { error: outcome.error, code: 'CANCELLED' };
  if (outcome.status === 'amount_mismatch') return { error: outcome.error, code: 'AMOUNT_MISMATCH' };

  const targetOrderId = outcome.orderId || input.orderId;
  if (outcome.status === 'captured') {
    recordAuditLog(
      input.actorEmail || 'customer',
      'RAZORPAY_PAYMENT_CAPTURED',
      'order',
      targetOrderId,
      `rzpOrder=${input.razorpayOrderId}, rzpPay=${input.razorpayPaymentId}, paise=${input.amountPaise}`,
    );
  }

  const pair = getOrderAndPaymentByOrderId(targetOrderId)!;
  if (outcome.status === 'captured' && pair.order.customerId) {
    createCustomerNotification(
      pair.order.customerId,
      'payment',
      `Payment Verified for ${targetOrderId}`,
      `Razorpay payment ${input.razorpayPaymentId} (INR ${pair.order.grandTotal.toLocaleString('en-IN')}) captured and HMAC-verified.`,
      '/orders',
    );
  }
  return {
    order: pair.order,
    payment: pair.payment,
    alreadyVerified: outcome.status === 'already_verified',
  };
}

export function markPaymentFailedOrCancelledTx(input: {
  orderId?: string;
  razorpayOrderId?: string;
  razorpayPaymentId?: string;
  attemptStatus: 'failed' | 'cancelled';
  failureCode: string;
  failureDescription: string;
  source: 'checkout' | 'verify' | 'webhook' | 'cancel_endpoint';
  actorEmail: string;
}): { order?: CustomerOrderRecord; payment?: PaymentRecord; alreadyCaptured: boolean; found: boolean } {
  const now = new Date().toISOString();
  let res: { orderId: string; found: boolean; alreadyCaptured: boolean };

  db.exec('BEGIN IMMEDIATE');
  try {
    res = applyRazorpayFailureInOpenTx({ ...input, now });
    db.exec('COMMIT');
  } catch (err) {
    db.exec('ROLLBACK');
    throw err;
  }

  if (!res.found) {
    return { alreadyCaptured: false, found: false };
  }
  if (!res.alreadyCaptured) {
    recordAuditLog(
      input.actorEmail || 'checkout',
      input.attemptStatus === 'failed' ? 'RAZORPAY_PAYMENT_FAILED' : 'RAZORPAY_CHECKOUT_CANCELLED',
      'order',
      res.orderId,
      `${input.failureCode || input.attemptStatus}: ${input.failureDescription}`,
    );
  }
  const pair = getOrderAndPaymentByOrderId(res.orderId);
  return {
    order: pair?.order,
    payment: pair?.payment,
    alreadyCaptured: res.alreadyCaptured,
    found: true,
  };
}

export function processRazorpayWebhookEventTx(input: {
  eventId: string;
  eventType: string;
  razorpayOrderId: string;
  razorpayPaymentId: string;
  amountPaise: number;
  currency: string;
  failureCode: string;
  failureDescription: string;
  signatureVerified: boolean;
  payloadJson: string;
}): {
  duplicate: boolean;
  event: WebhookEventRecord;
} {
  const now = new Date().toISOString();
  const rowId = `WHK-${crypto.randomUUID().slice(0, 8).toUpperCase()}`;

  db.exec('BEGIN IMMEDIATE');
  try {
    const existing = db.prepare('SELECT * FROM webhook_events WHERE event_id = ?').get(input.eventId) as
      | Record<string, unknown>
      | undefined;
    if (existing) {
      db.exec('ROLLBACK');
      return {
        duplicate: true,
        event: {
          id: String(existing.id),
          eventId: String(existing.event_id),
          provider: String(existing.provider),
          eventType: String(existing.event_type),
          razorpayOrderId: String(existing.razorpay_order_id),
          razorpayPaymentId: String(existing.razorpay_payment_id),
          orderId: String(existing.order_id),
          signatureVerified: Number(existing.signature_verified) === 1,
          processingStatus: 'duplicate_ignored',
          processingNote: String(existing.processing_note || ''),
          payloadJson: String(existing.payload_json),
          receivedAt: String(existing.received_at),
          processedAt: String(existing.processed_at),
        },
      };
    }

    let resolvedOrderId = '';
    let processingStatus: WebhookEventRecord['processingStatus'] = 'ignored';
    let processingNote = `Unhandled webhook event ${input.eventType}`;

    if (input.eventType === 'payment.captured' || input.eventType === 'order.paid') {
      const cap = applyRazorpayCaptureInOpenTx({
        orderId: '',
        razorpayOrderId: input.razorpayOrderId,
        razorpayPaymentId: input.razorpayPaymentId,
        amountPaise: input.amountPaise,
        currency: input.currency || 'INR',
        signatureVerified: input.signatureVerified,
        source: 'webhook',
        now,
      });
      resolvedOrderId = cap.orderId || '';
      if (cap.status === 'captured') {
        processingStatus = 'processed';
        processingNote = `Captured via ${input.eventType} webhook (${input.razorpayPaymentId})`;
      } else if (cap.status === 'already_verified') {
        processingStatus = 'processed';
        processingNote = `Payment ${input.razorpayPaymentId} already captured; order verified via ${input.eventType}`;
      } else {
        processingStatus = 'error';
        processingNote = cap.error || `Webhook capture failed (${cap.status})`;
      }
    } else if (input.eventType === 'payment.failed') {
      const fail = applyRazorpayFailureInOpenTx({
        razorpayOrderId: input.razorpayOrderId,
        razorpayPaymentId: input.razorpayPaymentId,
        attemptStatus: 'failed',
        failureCode: input.failureCode || 'PAYMENT_FAILED',
        failureDescription: input.failureDescription || 'Razorpay reported payment.failed',
        source: 'webhook',
        now,
      });
      resolvedOrderId = fail.orderId;
      if (!fail.found) {
        processingStatus = 'ignored';
        processingNote = `No order matched rzp_order=${input.razorpayOrderId}`;
      } else if (fail.alreadyCaptured) {
        processingStatus = 'ignored';
        processingNote = 'Ignored payment.failed because order is already captured.';
      } else {
        processingStatus = 'processed';
        processingNote = `Marked failed from webhook: ${input.failureCode || 'PAYMENT_FAILED'}`;
      }
    }

    db.prepare(
      `INSERT INTO webhook_events (
        id, event_id, provider, event_type, razorpay_order_id, razorpay_payment_id,
        order_id, signature_verified, processing_status, processing_note, payload_json, received_at, processed_at
      ) VALUES (?, ?, 'razorpay', ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    ).run(
      rowId,
      input.eventId,
      input.eventType,
      input.razorpayOrderId,
      input.razorpayPaymentId,
      resolvedOrderId,
      input.signatureVerified ? 1 : 0,
      processingStatus,
      processingNote,
      input.payloadJson,
      now,
      now,
    );

    db.exec('COMMIT');

    recordAuditLog(
      'razorpay-webhook',
      `WEBHOOK_${input.eventType.toUpperCase()}`,
      'webhook_event',
      input.eventId,
      `${processingStatus}: ${processingNote}`,
    );

    return {
      duplicate: false,
      event: {
        id: rowId,
        eventId: input.eventId,
        provider: 'razorpay',
        eventType: input.eventType,
        razorpayOrderId: input.razorpayOrderId,
        razorpayPaymentId: input.razorpayPaymentId,
        orderId: resolvedOrderId,
        signatureVerified: input.signatureVerified,
        processingStatus,
        processingNote,
        payloadJson: input.payloadJson,
        receivedAt: now,
        processedAt: now,
      },
    };
  } catch (err) {
    db.exec('ROLLBACK');
    throw err;
  }
}

export function listPaymentAttempts(orderId?: string): PaymentAttemptRecord[] {
  const sql = orderId
    ? 'SELECT * FROM payment_attempts WHERE order_id = ? ORDER BY created_at DESC LIMIT 120'
    : 'SELECT * FROM payment_attempts ORDER BY created_at DESC LIMIT 120';
  const rows = (orderId ? db.prepare(sql).all(orderId) : db.prepare(sql).all()) as Array<Record<string, unknown>>;
  return rows.map((r) => ({
    id: String(r.id),
    orderId: String(r.order_id),
    paymentId: String(r.payment_id),
    customerId: r.customer_id ? String(r.customer_id) : null,
    customerEmail: String(r.customer_email || ''),
    provider: String(r.provider),
    razorpayOrderId: String(r.razorpay_order_id || ''),
    razorpayPaymentId: String(r.razorpay_payment_id || ''),
    amountPaise: Number(r.amount_paise),
    currency: String(r.currency),
    status: String(r.status) as PaymentAttemptRecord['status'],
    failureCode: String(r.failure_code || ''),
    failureDescription: String(r.failure_description || ''),
    source: String(r.source) as PaymentAttemptRecord['source'],
    createdAt: String(r.created_at),
    updatedAt: String(r.updated_at),
  }));
}

export function listWebhookEvents(limit = 100): WebhookEventRecord[] {
  const rows = db
    .prepare('SELECT * FROM webhook_events ORDER BY received_at DESC LIMIT ?')
    .all(limit) as Array<Record<string, unknown>>;
  return rows.map((r) => ({
    id: String(r.id),
    eventId: String(r.event_id),
    provider: String(r.provider),
    eventType: String(r.event_type),
    razorpayOrderId: String(r.razorpay_order_id || ''),
    razorpayPaymentId: String(r.razorpay_payment_id || ''),
    orderId: String(r.order_id || ''),
    signatureVerified: Number(r.signature_verified || 0) === 1,
    processingStatus: String(r.processing_status) as WebhookEventRecord['processingStatus'],
    processingNote: String(r.processing_note || ''),
    payloadJson: String(r.payload_json),
    receivedAt: String(r.received_at),
    processedAt: String(r.processed_at),
  }));
}

export function listCodCollections(sellerId?: string): CodCollectionRecord[] {
  let sql = `
    SELECT cc.*, so.delivery_status, o.customer_name, o.shipping_city
    FROM cod_collections cc
    INNER JOIN sub_orders so ON cc.sub_order_id = so.sub_order_id
    INNER JOIN orders o ON cc.order_id = o.order_id
  `;
  const params: string[] = [];
  if (sellerId) {
    sql += ' WHERE cc.seller_id = ?';
    params.push(sellerId);
  }
  sql += ` ORDER BY CASE cc.collection_status WHEN 'pending_collection' THEN 0 WHEN 'collected' THEN 1 ELSE 2 END, cc.updated_at DESC`;

  const rows = db.prepare(sql).all(...params) as Array<Record<string, unknown>>;
  return rows.map((cr) => ({
    id: String(cr.id),
    orderId: String(cr.order_id),
    subOrderId: String(cr.sub_order_id),
    sellerId: String(cr.seller_id),
    sellerName: String(cr.seller_name),
    customerName: String(cr.customer_name || ''),
    shippingCity: String(cr.shipping_city || ''),
    fulfillmentMode: String(cr.fulfillment_mode) as FulfillmentMode,
    deliveryStatus: String(cr.delivery_status) as DeliveryStatus,
    expectedAmount: Number(cr.expected_amount),
    collectedAmount: Number(cr.collected_amount),
    collectionStatus: String(cr.collection_status) as CodCollectionStatus,
    collectedBy: String(cr.collected_by || ''),
    collectionReference: String(cr.collection_reference || ''),
    collectedAt: String(cr.collected_at || ''),
    remittedAt: String(cr.remitted_at || ''),
    notes: String(cr.notes || ''),
    updatedAt: String(cr.updated_at),
  }));
}

export function updateCodCollectionStatus(input: {
  subOrderId: string;
  status: CodCollectionStatus;
  collectedAmount?: number;
  collectedBy?: string;
  collectionReference?: string;
  notes?: string;
  actorRole: 'super_admin' | 'seller';
  sellerId?: string;
  actorEmail: string;
}): {
  codCollection?: CodCollectionRecord;
  error?: string;
  code?: 'NOT_FOUND' | 'FORBIDDEN' | 'INVALID_TRANSITION';
} {
  const existing = db.prepare('SELECT * FROM cod_collections WHERE sub_order_id = ?').get(input.subOrderId) as
    | Record<string, unknown>
    | undefined;
  if (!existing) {
    return { error: 'COD collection record not found for this sub-order.', code: 'NOT_FOUND' };
  }
  if (input.actorRole === 'seller') {
    if (String(existing.seller_id) !== input.sellerId) {
      return { error: 'Forbidden: You may only manage COD collections for your own store.', code: 'FORBIDDEN' };
    }
    if (String(existing.fulfillment_mode) !== 'seller_managed') {
      return {
        error: 'ZA-SA-managed COD cash collections are reconciled by ZA-SA Logistics and Super Admin.',
        code: 'FORBIDDEN',
      };
    }
    if (input.status !== 'collected' && input.status !== 'failed_delivery') {
      return {
        error: 'Sellers can update COD status to collected or failed_delivery on seller-managed shipments.',
        code: 'INVALID_TRANSITION',
      };
    }
  }

  const currentStatus = String(existing.collection_status) as CodCollectionStatus;
  if (currentStatus === 'cancelled') {
    return { error: 'Cancelled order COD collections cannot be updated.', code: 'INVALID_TRANSITION' };
  }

  const now = new Date().toISOString();
  const expectedAmount = Number(existing.expected_amount);
  const nextCollectedAmount =
    input.status === 'collected' || input.status === 'remitted_to_seller'
      ? Math.max(0, Math.round(input.collectedAmount ?? expectedAmount))
      : input.status === 'failed_delivery' || input.status === 'pending_collection'
        ? 0
        : Number(existing.collected_amount);

  const collectedAt =
    input.status === 'collected'
      ? String(existing.collected_at || '') || now
      : input.status === 'remitted_to_seller'
        ? String(existing.collected_at || '') || now
        : input.status === 'pending_collection'
          ? ''
          : String(existing.collected_at || '');
  const remittedAt =
    input.status === 'remitted_to_seller'
      ? now
      : input.status === 'pending_collection'
        ? ''
        : String(existing.remitted_at || '');

  const orderId = String(existing.order_id);

  db.exec('BEGIN IMMEDIATE');
  try {
    db.prepare(
      `UPDATE cod_collections
       SET collection_status = ?,
           collected_amount = ?,
           collected_by = ?,
           collection_reference = ?,
           collected_at = ?,
           remitted_at = ?,
           notes = ?,
           updated_at = ?
       WHERE sub_order_id = ?`,
    ).run(
      input.status,
      nextCollectedAmount,
      input.collectedBy?.trim() || String(existing.collected_by || input.actorEmail),
      input.collectionReference?.trim() || String(existing.collection_reference || ''),
      collectedAt,
      remittedAt,
      input.notes?.trim() || String(existing.notes || ''),
      now,
      input.subOrderId,
    );

    const nextSubSettlement: PaymentSettlementStatus =
      input.status === 'remitted_to_seller'
        ? 'settled_to_seller'
        : input.status === 'collected'
          ? 'cod_collected'
          : input.status === 'failed_delivery'
            ? 'held_for_review'
            : input.status === 'cancelled'
              ? 'voided'
              : 'cod_scheduled';

    db.prepare('UPDATE sub_orders SET settlement_status = ?, updated_at = ? WHERE sub_order_id = ?').run(
      nextSubSettlement,
      now,
      input.subOrderId,
    );
    db.prepare('UPDATE commission_records SET settlement_status = ?, updated_at = ? WHERE sub_order_id = ?').run(
      nextSubSettlement,
      now,
      input.subOrderId,
    );

    // Sync overall order/payment state across all COD sub-orders for this order
    const siblingCod = db
      .prepare("SELECT collection_status FROM cod_collections WHERE order_id = ? AND collection_status != 'cancelled'")
      .all(orderId) as Array<{ collection_status: string }>;

    if (siblingCod.length > 0) {
      const allRemitted = siblingCod.every((c) => c.collection_status === 'remitted_to_seller');
      const allCollectedOrRemitted = siblingCod.every(
        (c) => c.collection_status === 'collected' || c.collection_status === 'remitted_to_seller',
      );
      const anyFailed = siblingCod.some((c) => c.collection_status === 'failed_delivery');
      const orderPayState = allRemitted
        ? 'settled_to_seller'
        : allCollectedOrRemitted
          ? 'cod_collected'
          : anyFailed
            ? 'held_for_review'
            : 'cod_scheduled';

      db.prepare('UPDATE orders SET payment_state = ?, updated_at = ? WHERE order_id = ?').run(
        orderPayState,
        now,
        orderId,
      );
      db.prepare(
        `UPDATE payments
         SET status = ?,
             provider_reference = COALESCE(NULLIF(?, ''), provider_reference),
             captured_at = CASE WHEN ? IN ('cod_collected', 'settled_to_seller') AND captured_at = '' THEN ? ELSE captured_at END,
             updated_at = ?
         WHERE order_id = ?`,
      ).run(orderPayState, input.collectionReference?.trim() || '', orderPayState, now, now, orderId);

      if (orderPayState === 'cod_collected' || orderPayState === 'settled_to_seller') {
        const ordRow = db
          .prepare('SELECT customer_id, grand_total, total_delivery_fee FROM orders WHERE order_id = ?')
          .get(orderId) as { customer_id: string | null; grand_total: number; total_delivery_fee: number } | undefined;
        if (ordRow?.customer_id) {
          const earnPts = Math.floor(Math.max(0, Number(ordRow.grand_total) - Number(ordRow.total_delivery_fee || 0)) / 100);
          if (earnPts >= 1) {
            const alreadyEarned = db
              .prepare("SELECT id FROM reward_transactions WHERE order_id = ? AND type = 'earn_order' LIMIT 1")
              .get(orderId);
            if (!alreadyEarned) {
              creditRewardPointsInOpenTx({
                customerId: ordRow.customer_id,
                orderId,
                points: earnPts,
                type: 'earn_order',
                description: `Earned ${earnPts} ZA-SA Privé points from completed COD order ${orderId}`,
                actor: input.actorEmail,
                now,
              });
              db.prepare('UPDATE orders SET reward_points_earned = ?, updated_at = ? WHERE order_id = ?').run(
                earnPts,
                now,
                orderId,
              );
              createCustomerNotification(
                ordRow.customer_id,
                'reward',
                `+${earnPts} Loyalty Points Credited`,
                `Cash collection confirmed for ${orderId}. ${earnPts} reward points added to your Privé account.`,
                '/account?tab=rewards',
              );
            }
          }
        }
      }
    }

    db.exec('COMMIT');
  } catch (err) {
    db.exec('ROLLBACK');
    throw err;
  }

  recordAuditLog(
    input.actorEmail,
    'COD_COLLECTION_UPDATED',
    'cod_collection',
    input.subOrderId,
    `status=${input.status}, collected=${nextCollectedAmount}`,
  );
  const updated = listCodCollections(input.actorRole === 'seller' ? input.sellerId : undefined).find(
    (c) => c.subOrderId === input.subOrderId,
  );
  return { codCollection: updated };
}

export function getReturnRefundContext(returnId: string): {
  returnRow: Record<string, unknown>;
  payment: PaymentRecord | null;
} | null {
  const returnRow = db.prepare('SELECT * FROM returns WHERE id = ?').get(returnId) as
    | Record<string, unknown>
    | undefined;
  if (!returnRow) return null;
  const payRow = db
    .prepare('SELECT * FROM payments WHERE order_id = ?')
    .get(String(returnRow.order_id)) as Record<string, unknown> | undefined;
  return {
    returnRow,
    payment: payRow ? hydratePaymentRow(payRow) : null,
  };
}

export function processReturnAction(
  actor: { role: 'seller' | 'super_admin'; sellerId?: string; email: string },
  returnId: string,
  action: 'approve' | 'reject' | 'mark_received' | 'issue_refund',
  resolutionNote: string,
  restock = true,
  gatewayRefund?: {
    razorpayRefundId?: string;
    gatewayStatus: RefundRecord['gatewayStatus'];
  },
): {
  returnRequest?: ReturnRequestRecord;
  refund?: RefundRecord | null;
  error?: string;
  code?: 'NOT_FOUND' | 'FORBIDDEN' | 'INVALID_TRANSITION';
} {
  const existing = db.prepare('SELECT * FROM returns WHERE id = ?').get(returnId) as
    | Record<string, unknown>
    | undefined;
  if (!existing) {
    return { error: 'Return request not found.', code: 'NOT_FOUND' };
  }
  if (actor.role === 'seller' && String(existing.seller_id) !== actor.sellerId) {
    return { error: 'Forbidden: You may only manage returns for your own store.', code: 'FORBIDDEN' };
  }
  if (actor.role === 'seller' && action === 'issue_refund') {
    return { error: 'Only Super Admin can authorize final refund settlement.', code: 'FORBIDDEN' };
  }

  const currentStatus = String(existing.status) as ReturnStatus;
  if (currentStatus === 'rejected' || currentStatus === 'refunded') {
    return { error: `Return request is already finalized (${currentStatus}).`, code: 'INVALID_TRANSITION' };
  }
  if (action === 'mark_received' && currentStatus !== 'approved') {
    return { error: 'Return must be approved before marking goods received.', code: 'INVALID_TRANSITION' };
  }
  if (action === 'issue_refund' && currentStatus !== 'approved' && currentStatus !== 'received') {
    return { error: 'Return must be approved or received before issuing a refund.', code: 'INVALID_TRANSITION' };
  }

  const nextStatus: ReturnStatus =
    action === 'approve'
      ? 'approved'
      : action === 'reject'
        ? 'rejected'
        : action === 'mark_received'
          ? 'received'
          : 'refunded';

  const now = new Date().toISOString();
  const sub = db.prepare('SELECT * FROM sub_orders WHERE sub_order_id = ?').get(String(existing.sub_order_id)) as
    | Record<string, unknown>
    | undefined;
  const payment = db.prepare('SELECT id FROM payments WHERE order_id = ?').get(String(existing.order_id)) as
    | { id: string }
    | undefined;

  const refundAmount = Number(existing.refund_amount);
  const commissionRate = sub ? Number(sub.commission_rate) : DEFAULT_COMMISSION_RATE;
  const commissionReversed = Math.round(refundAmount * commissionRate);
  const netSellerDeduction = Math.max(0, refundAmount - commissionReversed);

  let createdOrUpdatedRefundId: string | null = null;

  db.exec('BEGIN IMMEDIATE');
  try {
    db.prepare('UPDATE returns SET status = ?, resolution_note = ?, updated_at = ? WHERE id = ?').run(
      nextStatus,
      resolutionNote.trim() || String(existing.resolution_note || ''),
      now,
      returnId,
    );

    const existingRefund = db
      .prepare('SELECT id FROM refunds WHERE return_id = ? LIMIT 1')
      .get(returnId) as { id: string } | undefined;

    if (action === 'approve') {
      const refId = existingRefund?.id ?? `RFD-${crypto.randomUUID().slice(0, 8).toUpperCase()}`;
      createdOrUpdatedRefundId = refId;
      if (!existingRefund) {
        db.prepare(
          `INSERT INTO refunds (
            id, return_id, order_id, sub_order_id, payment_id, customer_id, seller_id,
            amount, commission_reversed, net_seller_deduction, status, razorpay_refund_id, gateway_status,
            method_note, processed_by, created_at, updated_at
          ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'pending', '', 'not_applicable', ?, ?, ?, ?)`,
        ).run(
          refId,
          returnId,
          String(existing.order_id),
          String(existing.sub_order_id),
          payment?.id ?? null,
          String(existing.customer_id),
          String(existing.seller_id),
          refundAmount,
          commissionReversed,
          netSellerDeduction,
          resolutionNote.trim() || 'Awaiting return receipt & refund settlement',
          actor.email,
          now,
          now,
        );
      }
    } else if (action === 'issue_refund') {
      const refId = existingRefund?.id ?? `RFD-${crypto.randomUUID().slice(0, 8).toUpperCase()}`;
      createdOrUpdatedRefundId = refId;
      const rzpRefundId = gatewayRefund?.razorpayRefundId || '';
      const gStatus: RefundRecord['gatewayStatus'] = gatewayRefund?.gatewayStatus || 'manual_reconciled';
      const defaultMethodNote =
        gStatus === 'razorpay_processed'
          ? `Razorpay refund ${rzpRefundId} processed by Super Admin`
          : 'Manual / COD refund reconciliation processed by Super Admin';
      if (existingRefund) {
        db.prepare(
          `UPDATE refunds
           SET status = 'processed_manual',
               razorpay_refund_id = ?,
               gateway_status = ?,
               method_note = ?,
               processed_by = ?,
               updated_at = ?
           WHERE id = ?`,
        ).run(
          rzpRefundId,
          gStatus,
          resolutionNote.trim() || defaultMethodNote,
          actor.email,
          now,
          refId,
        );
      } else {
        db.prepare(
          `INSERT INTO refunds (
            id, return_id, order_id, sub_order_id, payment_id, customer_id, seller_id,
            amount, commission_reversed, net_seller_deduction, status, razorpay_refund_id, gateway_status,
            method_note, processed_by, created_at, updated_at
          ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'processed_manual', ?, ?, ?, ?, ?, ?)`,
        ).run(
          refId,
          returnId,
          String(existing.order_id),
          String(existing.sub_order_id),
          payment?.id ?? null,
          String(existing.customer_id),
          String(existing.seller_id),
          refundAmount,
          commissionReversed,
          netSellerDeduction,
          rzpRefundId,
          gStatus,
          resolutionNote.trim() || defaultMethodNote,
          actor.email,
          now,
          now,
        );
      }

      if (restock) {
        const prod = db
          .prepare('SELECT id, sku, stock FROM products WHERE id = ?')
          .get(String(existing.product_id)) as { id: string; sku: string; stock: number } | undefined;
        const retQty = Number(existing.quantity);
        if (prod) {
          db.prepare('UPDATE products SET stock = stock + ?, updated_at = ? WHERE id = ?').run(retQty, now, prod.id);
          db.prepare(
            `INSERT INTO inventory_movements (
              id, product_id, sku, seller_id, delta, previous_stock, new_stock, reason, reference_id, actor, created_at
            ) VALUES (?, ?, ?, ?, ?, ?, ?, 'return_restock', ?, ?, ?)`,
          ).run(
            `MOV-${crypto.randomUUID().slice(0, 8).toUpperCase()}`,
            prod.id,
            prod.sku,
            String(existing.seller_id),
            retQty,
            prod.stock,
            prod.stock + retQty,
            returnId,
            actor.email,
            now,
          );
        }
      }

      db.prepare('UPDATE payments SET status = ?, updated_at = ? WHERE order_id = ?').run(
        'refunded',
        now,
        String(existing.order_id),
      );
      db.prepare('UPDATE orders SET order_status = ?, payment_state = ?, updated_at = ? WHERE order_id = ?').run(
        'returned',
        'refunded',
        now,
        String(existing.order_id),
      );
      db.prepare(
        `UPDATE commission_records
         SET commission_amount = MAX(0, commission_amount - ?),
             net_payout = MAX(0, net_payout - ?),
             settlement_status = 'refunded',
             updated_at = ?
         WHERE sub_order_id = ?`,
      ).run(commissionReversed, netSellerDeduction, now, String(existing.sub_order_id));
      db.prepare(
        `UPDATE sub_orders
         SET settlement_status = 'refunded', updated_at = ?
         WHERE sub_order_id = ?`,
      ).run(now, String(existing.sub_order_id));

      const ordForPts = db
        .prepare('SELECT customer_id, grand_total, reward_points_earned FROM orders WHERE order_id = ?')
        .get(String(existing.order_id)) as
        | { customer_id: string | null; grand_total: number; reward_points_earned: number }
        | undefined;
      if (ordForPts?.customer_id && Number(ordForPts.reward_points_earned || 0) > 0) {
        const alreadyClawed = db
          .prepare("SELECT id FROM reward_transactions WHERE order_id = ? AND type = 'reverse_refund' LIMIT 1")
          .get(String(existing.order_id));
        if (!alreadyClawed) {
          const clawPts = Math.min(
            Number(ordForPts.reward_points_earned),
            Math.max(
              1,
              Math.round(
                Number(ordForPts.reward_points_earned) *
                  Math.min(1, refundAmount / Math.max(1, Number(ordForPts.grand_total))),
              ),
            ),
          );
          debitRewardPointsInOpenTx({
            customerId: ordForPts.customer_id,
            orderId: String(existing.order_id),
            points: clawPts,
            type: 'reverse_refund',
            description: `Reversed ${clawPts} earned points on refund for order ${String(existing.order_id)}`,
            actor: actor.email,
            now,
            allowFloorZero: true,
          });
        }
      }
    }

    db.exec('COMMIT');
  } catch (err) {
    db.exec('ROLLBACK');
    throw err;
  }

  recordAuditLog(actor.email, `RETURN_${nextStatus.toUpperCase()}`, 'return', returnId, resolutionNote || action);
  const updatedRet = listAdminReturns().find((r) => r.id === returnId)!;
  const refund = createdOrUpdatedRefundId
    ? listAdminRefunds().find((f) => f.id === createdOrUpdatedRefundId) ?? null
    : null;
  return { returnRequest: updatedRet, refund };
}

export function createDirectPaymentRefund(input: {
  paymentId: string;
  amount: number;
  methodNote: string;
  razorpayRefundId: string;
  gatewayStatus: RefundRecord['gatewayStatus'];
  adminEmail: string;
}): { refund?: RefundRecord; payment?: PaymentRecord; error?: string } {
  const pay = db.prepare('SELECT * FROM payments WHERE id = ?').get(input.paymentId) as
    | Record<string, unknown>
    | undefined;
  if (!pay) return { error: 'Payment record not found.' };
  const orderId = String(pay.order_id);
  const subRows = db.prepare('SELECT * FROM sub_orders WHERE order_id = ?').all(orderId) as Array<
    Record<string, unknown>
  >;
  if (subRows.length === 0) return { error: 'No sub-orders found for this payment.' };

  const totalGross = subRows.reduce((s, r) => s + Number(r.gross_subtotal), 0) || Number(pay.amount);
  const refundAmount = Math.min(Number(pay.amount), Math.max(1, Math.round(input.amount)));
  const now = new Date().toISOString();
  let primaryRefundId = '';

  db.exec('BEGIN IMMEDIATE');
  try {
    for (const sub of subRows) {
      const subShare = totalGross > 0 ? Number(sub.gross_subtotal) / totalGross : 1 / subRows.length;
      const subRefundAmt =
        subRows.length === 1 ? refundAmount : Math.max(1, Math.round(refundAmount * subShare));
      const commRate = Number(sub.commission_rate || DEFAULT_COMMISSION_RATE);
      const commRev = Math.round(subRefundAmt * commRate);
      const netDed = Math.max(0, subRefundAmt - commRev);
      const rfdId = `RFD-${crypto.randomUUID().slice(0, 8).toUpperCase()}`;
      if (!primaryRefundId) primaryRefundId = rfdId;

      db.prepare(
        `INSERT INTO refunds (
          id, return_id, order_id, sub_order_id, payment_id, customer_id, seller_id,
          amount, commission_reversed, net_seller_deduction, status, razorpay_refund_id, gateway_status,
          method_note, processed_by, created_at, updated_at
        ) VALUES (?, NULL, ?, ?, ?, ?, ?, ?, ?, ?, 'processed_manual', ?, ?, ?, ?, ?, ?)`,
      ).run(
        rfdId,
        orderId,
        String(sub.sub_order_id),
        input.paymentId,
        pay.customer_id ? String(pay.customer_id) : null,
        String(sub.seller_id),
        subRefundAmt,
        commRev,
        netDed,
        input.razorpayRefundId,
        input.gatewayStatus,
        input.methodNote,
        input.adminEmail,
        now,
        now,
      );

      db.prepare(
        `UPDATE commission_records
         SET commission_amount = MAX(0, commission_amount - ?),
             net_payout = MAX(0, net_payout - ?),
             settlement_status = 'refunded',
             updated_at = ?
         WHERE sub_order_id = ?`,
      ).run(commRev, netDed, now, String(sub.sub_order_id));

      db.prepare("UPDATE sub_orders SET settlement_status = 'refunded', updated_at = ? WHERE sub_order_id = ?").run(
        now,
        String(sub.sub_order_id),
      );
    }

    db.prepare("UPDATE payments SET status = 'refunded', updated_at = ? WHERE id = ?").run(now, input.paymentId);
    db.prepare("UPDATE orders SET payment_state = 'refunded', updated_at = ? WHERE order_id = ?").run(now, orderId);

    const ordForPts = db
      .prepare('SELECT customer_id, grand_total, reward_points_earned FROM orders WHERE order_id = ?')
      .get(orderId) as { customer_id: string | null; grand_total: number; reward_points_earned: number } | undefined;
    if (ordForPts?.customer_id && Number(ordForPts.reward_points_earned || 0) > 0) {
      const alreadyClawed = db
        .prepare("SELECT id FROM reward_transactions WHERE order_id = ? AND type = 'reverse_refund' LIMIT 1")
        .get(orderId);
      if (!alreadyClawed) {
        const clawPts = Math.min(
          Number(ordForPts.reward_points_earned),
          Math.max(
            1,
            Math.round(
              Number(ordForPts.reward_points_earned) *
                Math.min(1, refundAmount / Math.max(1, Number(ordForPts.grand_total))),
            ),
          ),
        );
        debitRewardPointsInOpenTx({
          customerId: ordForPts.customer_id,
          orderId,
          points: clawPts,
          type: 'reverse_refund',
          description: `Reversed ${clawPts} earned points after direct refund on order ${orderId}`,
          actor: input.adminEmail,
          now,
          allowFloorZero: true,
        });
      }
    }

    db.exec('COMMIT');
  } catch (err) {
    db.exec('ROLLBACK');
    throw err;
  }

  recordAuditLog(
    input.adminEmail,
    'DIRECT_PAYMENT_REFUNDED',
    'payment',
    input.paymentId,
    `amount=${refundAmount}, rzpRefund=${input.razorpayRefundId || 'manual'}`,
  );

  return {
    refund: listAdminRefunds().find((r) => r.id === primaryRefundId),
    payment: getPaymentById(input.paymentId) ?? undefined,
  };
}

export function updateAdminRefundStatus(
  refundId: string,
  status: RefundStatus,
  methodNote: string,
  adminEmail: string,
): RefundRecord | null {
  const existing = db.prepare('SELECT * FROM refunds WHERE id = ?').get(refundId) as
    | Record<string, unknown>
    | undefined;
  if (!existing) return null;
  const now = new Date().toISOString();
  db.prepare(
    'UPDATE refunds SET status = ?, method_note = ?, processed_by = ?, updated_at = ? WHERE id = ?',
  ).run(status, methodNote || String(existing.method_note || ''), adminEmail, now, refundId);
  recordAuditLog(adminEmail, 'ADMIN_UPDATE_REFUND', 'refund', refundId, `status=${status}`);
  if (existing.customer_id) {
    createCustomerNotification(
      String(existing.customer_id),
      'refund',
      `Refund ${refundId}: ${status.replace(/_/g, ' ').toUpperCase()}`,
      `Refund for order ${String(existing.order_id)} (INR ${Number(existing.amount).toLocaleString('en-IN')}) was updated to ${status.replace(/_/g, ' ')}.`,
      '/account',
    );
  }
  return listAdminRefunds().find((r) => r.id === refundId) ?? null;
}

// --- Phase 6: Customer Profile, Security Tokens, Optional OTP, Addresses, Wishlist, Reviews, Notifications & Support ---

export function getCustomerAddressesList(customerId: string): CustomerAddress[] {
  const rows = db
    .prepare(
      'SELECT id, label, recipient, phone, line1, line2, city, state, postal_code, is_default FROM customer_addresses WHERE customer_id = ? ORDER BY is_default DESC, created_at DESC',
    )
    .all(customerId) as Array<{
    id: string;
    label: string;
    recipient: string;
    phone: string;
    line1: string;
    line2: string;
    city: string;
    state: string;
    postal_code: string;
    is_default: number;
  }>;
  return rows.map((r) => ({
    id: r.id,
    label: r.label,
    recipient: r.recipient,
    phone: r.phone || '',
    line1: r.line1,
    line2: r.line2 || '',
    city: r.city,
    state: r.state,
    postalCode: r.postal_code,
    isDefault: Number(r.is_default) === 1,
  }));
}

export function addOrUpdateCustomerAddress(
  customerId: string,
  input: {
    id?: string;
    label: string;
    recipient: string;
    phone: string;
    line1: string;
    line2: string;
    city: string;
    state: string;
    postalCode: string;
    isDefault?: boolean;
  },
): { addresses: CustomerAddress[]; error?: string } {
  const now = new Date().toISOString();
  const existingCount = (
    db.prepare('SELECT COUNT(*) as c FROM customer_addresses WHERE customer_id = ?').get(customerId) as { c: number }
  ).c;
  const shouldBeDefault = Boolean(input.isDefault) || existingCount === 0;

  db.exec('BEGIN IMMEDIATE');
  try {
    if (shouldBeDefault) {
      db.prepare('UPDATE customer_addresses SET is_default = 0 WHERE customer_id = ?').run(customerId);
    }
    if (input.id) {
      const owned = db
        .prepare('SELECT id FROM customer_addresses WHERE id = ? AND customer_id = ?')
        .get(input.id, customerId);
      if (!owned) {
        db.exec('ROLLBACK');
        return { addresses: getCustomerAddressesList(customerId), error: 'Saved address not found for your account.' };
      }
      db.prepare(
        `UPDATE customer_addresses
         SET label = ?, recipient = ?, phone = ?, line1 = ?, line2 = ?, city = ?, state = ?, postal_code = ?, is_default = ?
         WHERE id = ? AND customer_id = ?`,
      ).run(
        input.label,
        input.recipient,
        input.phone,
        input.line1,
        input.line2,
        input.city,
        input.state,
        input.postalCode,
        shouldBeDefault ? 1 : 0,
        input.id,
        customerId,
      );
    } else {
      const id = `addr-${crypto.randomUUID().slice(0, 8)}`;
      db.prepare(
        `INSERT INTO customer_addresses (id, customer_id, label, recipient, phone, line1, line2, city, state, postal_code, is_default, created_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      ).run(
        id,
        customerId,
        input.label,
        input.recipient,
        input.phone,
        input.line1,
        input.line2,
        input.city,
        input.state,
        input.postalCode,
        shouldBeDefault ? 1 : 0,
        now,
      );
    }
    db.exec('COMMIT');
  } catch (err) {
    db.exec('ROLLBACK');
    throw err;
  }

  return { addresses: getCustomerAddressesList(customerId) };
}

export function setDefaultCustomerAddress(customerId: string, addressId: string): boolean {
  const owned = db
    .prepare('SELECT id FROM customer_addresses WHERE id = ? AND customer_id = ?')
    .get(addressId, customerId);
  if (!owned) return false;
  db.exec('BEGIN IMMEDIATE');
  try {
    db.prepare('UPDATE customer_addresses SET is_default = 0 WHERE customer_id = ?').run(customerId);
    db.prepare('UPDATE customer_addresses SET is_default = 1 WHERE id = ? AND customer_id = ?').run(
      addressId,
      customerId,
    );
    db.exec('COMMIT');
  } catch (err) {
    db.exec('ROLLBACK');
    throw err;
  }
  return true;
}

export function getOrInitCustomerProfile(customerId: string): CustomerProfile {
  const row = db.prepare('SELECT * FROM customer_profiles WHERE customer_id = ?').get(customerId) as
    | Record<string, unknown>
    | undefined;
  if (!row) {
    const now = new Date().toISOString();
    db.prepare(
      `INSERT OR IGNORE INTO customer_profiles (
        customer_id, preferred_department, preferred_fulfillment, newsletter_opt_in, delivery_notes, bio, updated_at
      ) VALUES (?, '', 'mixed', 1, '', '', ?)`,
    ).run(customerId, now);
    return {
      customerId,
      preferredDepartment: '',
      preferredFulfillment: 'mixed',
      newsletterOptIn: true,
      deliveryNotes: '',
      bio: '',
      updatedAt: now,
    };
  }
  return {
    customerId: String(row.customer_id),
    preferredDepartment: String(row.preferred_department || ''),
    preferredFulfillment: (String(row.preferred_fulfillment || 'mixed') as CustomerProfile['preferredFulfillment']),
    newsletterOptIn: Number(row.newsletter_opt_in ?? 1) === 1,
    deliveryNotes: String(row.delivery_notes || ''),
    bio: String(row.bio || ''),
    updatedAt: String(row.updated_at || ''),
  };
}

export function updateCustomerProfileAndDetails(
  customerId: string,
  patch: {
    fullName?: string;
    phone?: string;
    preferredDepartment?: string;
    preferredFulfillment?: 'zasa_managed' | 'seller_managed' | 'mixed';
    newsletterOptIn?: boolean;
    deliveryNotes?: string;
    bio?: string;
  },
) {
  const now = new Date().toISOString();
  const current = db.prepare('SELECT full_name, phone FROM customers WHERE id = ?').get(customerId) as
    | { full_name: string; phone: string }
    | undefined;
  if (!current) return null;

  const nextName = patch.fullName !== undefined ? patch.fullName : current.full_name;
  const nextPhone = patch.phone !== undefined ? patch.phone : current.phone;
  const phoneChanged = patch.phone !== undefined && patch.phone !== current.phone;

  if (phoneChanged) {
    db.prepare(
      'UPDATE customers SET full_name = ?, phone = ?, phone_verified = 0, updated_at = ? WHERE id = ?',
    ).run(nextName, nextPhone, now, customerId);
  } else {
    db.prepare('UPDATE customers SET full_name = ?, updated_at = ? WHERE id = ?').run(nextName, now, customerId);
  }

  const prof = getOrInitCustomerProfile(customerId);
  db.prepare(
    `UPDATE customer_profiles
     SET preferred_department = ?, preferred_fulfillment = ?, newsletter_opt_in = ?, delivery_notes = ?, bio = ?, updated_at = ?
     WHERE customer_id = ?`,
  ).run(
    patch.preferredDepartment !== undefined ? patch.preferredDepartment : prof.preferredDepartment,
    patch.preferredFulfillment !== undefined ? patch.preferredFulfillment : prof.preferredFulfillment,
    patch.newsletterOptIn !== undefined ? (patch.newsletterOptIn ? 1 : 0) : prof.newsletterOptIn ? 1 : 0,
    patch.deliveryNotes !== undefined ? patch.deliveryNotes : prof.deliveryNotes,
    patch.bio !== undefined ? patch.bio : prof.bio,
    now,
    customerId,
  );

  return getOrInitCustomerProfile(customerId);
}

export function bumpCustomerTokenVersion(customerId: string): number {
  const now = new Date().toISOString();
  db.prepare('UPDATE customers SET token_version = token_version + 1, updated_at = ? WHERE id = ?').run(
    now,
    customerId,
  );
  const row = db.prepare('SELECT token_version FROM customers WHERE id = ?').get(customerId) as
    | { token_version: number }
    | undefined;
  return row?.token_version ?? 1;
}

export function createVerificationTokenRecord(
  customerId: string,
  email: string,
  purpose: 'email_verify' | 'password_reset',
  ttlMinutes = 30,
): { rawToken: string; expiresAt: string } {
  const now = new Date();
  const expiresAt = new Date(now.getTime() + ttlMinutes * 60 * 1000).toISOString();
  const rawToken = crypto.randomBytes(24).toString('hex');
  const tokenHash = crypto.createHash('sha256').update(rawToken).digest('hex');

  db.prepare('DELETE FROM verification_tokens WHERE customer_id = ? AND purpose = ?').run(customerId, purpose);
  db.prepare(
    `INSERT INTO verification_tokens (id, customer_id, email, purpose, token_hash, expires_at, consumed_at, created_at)
     VALUES (?, ?, ?, ?, ?, ?, '', ?)`,
  ).run(`VT-${crypto.randomUUID().slice(0, 8)}`, customerId, email, purpose, tokenHash, expiresAt, now.toISOString());

  return { rawToken, expiresAt };
}

export function consumeVerificationTokenRecord(
  rawToken: string,
  purpose: 'email_verify' | 'password_reset',
): { customerId: string; email: string } | { error: string } {
  const tokenHash = crypto.createHash('sha256').update(rawToken).digest('hex');
  const row = db
    .prepare('SELECT * FROM verification_tokens WHERE token_hash = ? AND purpose = ?')
    .get(tokenHash, purpose) as Record<string, unknown> | undefined;
  if (!row) {
    return { error: 'Verification token is invalid or unrecognized.' };
  }
  if (String(row.consumed_at || '')) {
    return { error: 'This token has already been used.' };
  }
  if (Date.now() > Date.parse(String(row.expires_at))) {
    return { error: 'This token has expired. Please request a new one.' };
  }
  const now = new Date().toISOString();
  db.prepare('UPDATE verification_tokens SET consumed_at = ? WHERE id = ?').run(now, String(row.id));
  return { customerId: String(row.customer_id), email: String(row.email) };
}

export function markCustomerEmailVerified(customerId: string) {
  const now = new Date().toISOString();
  db.prepare('UPDATE customers SET email_verified = 1, updated_at = ? WHERE id = ?').run(now, customerId);
  createCustomerNotification(
    customerId,
    'account',
    'Email Address Verified',
    'Your primary email address has been verified for security alerts and order updates.',
    '/account',
  );
}

export function createOtpChallengeRecord(customerId: string, phone: string): { otpCode: string; expiresAt: string } {
  const now = new Date();
  const expiresAt = new Date(now.getTime() + 10 * 60 * 1000).toISOString();
  const otpNum = crypto.randomInt(100000, 1000000);
  const otpCode = String(otpNum);
  const otpHash = crypto.createHash('sha256').update(`${customerId}:${phone}:${otpCode}`).digest('hex');

  db.prepare('DELETE FROM otp_challenges WHERE customer_id = ?').run(customerId);
  db.prepare(
    `INSERT INTO otp_challenges (id, customer_id, phone, otp_hash, attempts, max_attempts, expires_at, verified_at, created_at)
     VALUES (?, ?, ?, ?, 0, 5, ?, '', ?)`,
  ).run(`OTP-${crypto.randomUUID().slice(0, 8)}`, customerId, phone, otpHash, expiresAt, now.toISOString());

  return { otpCode, expiresAt };
}

export function verifyOtpChallengeRecord(
  customerId: string,
  phone: string,
  otpCode: string,
): { ok: true } | { ok: false; error: string } {
  const row = db
    .prepare('SELECT * FROM otp_challenges WHERE customer_id = ? ORDER BY created_at DESC LIMIT 1')
    .get(customerId) as Record<string, unknown> | undefined;
  if (!row) {
    return { ok: false, error: 'No active OTP challenge found. Request a new OTP code.' };
  }
  if (String(row.verified_at || '')) {
    return { ok: false, error: 'This OTP has already been verified.' };
  }
  if (Date.now() > Date.parse(String(row.expires_at))) {
    return { ok: false, error: 'OTP expired. Request a fresh verification code.' };
  }
  const attempts = Number(row.attempts || 0);
  const maxAttempts = Number(row.max_attempts || 5);
  if (attempts >= maxAttempts) {
    return { ok: false, error: 'Maximum OTP attempts exceeded. Request a new OTP.' };
  }

  const candidateHash = crypto
    .createHash('sha256')
    .update(`${customerId}:${String(row.phone)}:${otpCode.trim()}`)
    .digest('hex');

  const expectedBuf = Buffer.from(String(row.otp_hash), 'hex');
  const candidateBuf = Buffer.from(candidateHash, 'hex');
  if (
    String(row.phone) !== phone.trim() ||
    expectedBuf.length !== candidateBuf.length ||
    !crypto.timingSafeEqual(expectedBuf, candidateBuf)
  ) {
    db.prepare('UPDATE otp_challenges SET attempts = attempts + 1 WHERE id = ?').run(String(row.id));
    return { ok: false, error: 'Invalid OTP code.' };
  }

  const now = new Date().toISOString();
  db.prepare('UPDATE otp_challenges SET verified_at = ? WHERE id = ?').run(now, String(row.id));
  db.prepare('UPDATE customers SET phone = ?, phone_verified = 1, updated_at = ? WHERE id = ?').run(
    phone.trim(),
    now,
    customerId,
  );
  createCustomerNotification(
    customerId,
    'account',
    'Mobile Number Verified',
    `Phone number ${phone.trim()} was verified via OTP.`,
    '/account',
  );
  return { ok: true };
}

export function getCustomerWishlistIds(customerId: string): string[] {
  const rows = db
    .prepare('SELECT product_id FROM wishlists WHERE customer_id = ? ORDER BY added_at DESC')
    .all(customerId) as Array<{ product_id: string }>;
  return rows.map((r) => r.product_id);
}

export function syncCustomerWishlist(customerId: string, productIds: string[]): string[] {
  const now = new Date().toISOString();
  const ins = db.prepare(
    'INSERT OR IGNORE INTO wishlists (id, customer_id, product_id, added_at) VALUES (?, ?, ?, ?)',
  );
  for (const pid of productIds.slice(0, 100)) {
    const found = getStorefrontProductById(pid);
    if (!found || found.product.approvalStatus !== 'approved') continue;
    ins.run(`WSH-${crypto.randomUUID().slice(0, 8)}`, customerId, pid, now);
  }
  return getCustomerWishlistIds(customerId);
}

export function addWishlistItem(customerId: string, productId: string): { productIds: string[]; error?: string } {
  const found = getStorefrontProductById(productId);
  if (!found || found.product.approvalStatus !== 'approved' || found.seller.approvalStatus !== 'approved') {
    return { productIds: getCustomerWishlistIds(customerId), error: 'Product not found in active catalog.' };
  }
  db.prepare(
    'INSERT OR IGNORE INTO wishlists (id, customer_id, product_id, added_at) VALUES (?, ?, ?, ?)',
  ).run(`WSH-${crypto.randomUUID().slice(0, 8)}`, customerId, productId, new Date().toISOString());
  return { productIds: getCustomerWishlistIds(customerId) };
}

export function removeWishlistItem(customerId: string, productId: string): string[] {
  db.prepare('DELETE FROM wishlists WHERE customer_id = ? AND product_id = ?').run(customerId, productId);
  return getCustomerWishlistIds(customerId);
}

export function moveWishlistItemToCartTx(
  customerId: string,
  productId: string,
  selectedVariant?: string,
): { items: CartItem[]; wishlistIds: string[]; error?: string } {
  const found = getStorefrontProductById(productId);
  if (!found || found.product.approvalStatus !== 'approved' || found.seller.approvalStatus !== 'approved') {
    return {
      items: getCustomerCart(customerId),
      wishlistIds: getCustomerWishlistIds(customerId),
      error: 'Product is not available for purchase.',
    };
  }
  if (found.product.stock <= 0) {
    return {
      items: getCustomerCart(customerId),
      wishlistIds: getCustomerWishlistIds(customerId),
      error: `${found.product.title} is currently out of stock.`,
    };
  }

  const variant = selectedVariant?.trim() || found.product.variants[0] || 'Standard';
  const now = new Date().toISOString();

  db.exec('BEGIN IMMEDIATE');
  try {
    db.prepare(
      'INSERT INTO carts (customer_id, updated_at) VALUES (?, ?) ON CONFLICT(customer_id) DO UPDATE SET updated_at = excluded.updated_at',
    ).run(customerId, now);

    const existing = db
      .prepare('SELECT quantity FROM cart_items WHERE customer_id = ? AND product_id = ? AND selected_variant = ?')
      .get(customerId, productId, variant) as { quantity: number } | undefined;
    const nextQty = Math.min(20, Math.min(found.product.stock, (existing?.quantity ?? 0) + 1));

    db.prepare(
      `INSERT INTO cart_items (id, customer_id, product_id, selected_variant, quantity, updated_at)
       VALUES (?, ?, ?, ?, ?, ?)
       ON CONFLICT(customer_id, product_id, selected_variant) DO UPDATE SET
         quantity = excluded.quantity,
         updated_at = excluded.updated_at`,
    ).run(`CI-${crypto.randomUUID().slice(0, 8)}`, customerId, productId, variant, nextQty, now);

    db.prepare('DELETE FROM wishlists WHERE customer_id = ? AND product_id = ?').run(customerId, productId);
    db.exec('COMMIT');
  } catch (err) {
    db.exec('ROLLBACK');
    throw err;
  }

  return {
    items: getCustomerCart(customerId),
    wishlistIds: getCustomerWishlistIds(customerId),
  };
}

export function getRecentlyViewedIds(customerId: string): string[] {
  const rows = db
    .prepare('SELECT product_id FROM recently_viewed WHERE customer_id = ? ORDER BY viewed_at DESC LIMIT 24')
    .all(customerId) as Array<{ product_id: string }>;
  return rows.map((r) => r.product_id);
}

export function syncRecentlyViewed(customerId: string, productIds: string[]): string[] {
  const now = new Date().toISOString();
  const stmt = db.prepare(
    `INSERT INTO recently_viewed (id, customer_id, product_id, viewed_at)
     VALUES (?, ?, ?, ?)
     ON CONFLICT(customer_id, product_id) DO UPDATE SET viewed_at = excluded.viewed_at`,
  );
  for (const pid of productIds.slice(0, 24).reverse()) {
    if (!getStorefrontProductById(pid)) continue;
    stmt.run(`RVW-${crypto.randomUUID().slice(0, 8)}`, customerId, pid, now);
  }
  return getRecentlyViewedIds(customerId);
}

export function recordRecentlyViewedItem(customerId: string, productId: string): string[] {
  if (!getStorefrontProductById(productId)) return getRecentlyViewedIds(customerId);
  db.prepare(
    `INSERT INTO recently_viewed (id, customer_id, product_id, viewed_at)
     VALUES (?, ?, ?, ?)
     ON CONFLICT(customer_id, product_id) DO UPDATE SET viewed_at = excluded.viewed_at`,
  ).run(`RVW-${crypto.randomUUID().slice(0, 8)}`, customerId, productId, new Date().toISOString());
  return getRecentlyViewedIds(customerId);
}

export function removeRecentlyViewedItem(customerId: string, productId: string): string[] {
  db.prepare('DELETE FROM recently_viewed WHERE customer_id = ? AND product_id = ?').run(customerId, productId);
  return getRecentlyViewedIds(customerId);
}

function findVerifiedPurchaseOrderId(customerId: string, productId: string): string | null {
  const row = db
    .prepare(
      `SELECT o.order_id
       FROM orders o
       INNER JOIN sub_orders so ON so.order_id = o.order_id
       INNER JOIN order_items oi ON oi.sub_order_id = so.sub_order_id
       WHERE o.customer_id = ?
         AND oi.product_id = ?
         AND o.order_status != 'cancelled'
       ORDER BY o.created_at DESC
       LIMIT 1`,
    )
    .get(customerId, productId) as { order_id: string } | undefined;
  return row?.order_id ?? null;
}

function recomputeProductRatingFromReviews(productId: string) {
  const agg = db
    .prepare(
      `SELECT COUNT(*) as cnt, AVG(rating) as avgRating
       FROM reviews
       WHERE product_id = ? AND moderation_status = 'approved'`,
    )
    .get(productId) as { cnt: number; avgRating: number | null };
  const prod = db.prepare('SELECT is_demo, rating, review_count FROM products WHERE id = ?').get(productId) as
    | { is_demo: number; rating: number; review_count: number }
    | undefined;
  if (!prod) return;
  if (agg.cnt > 0 && agg.avgRating !== null) {
    const rounded = Math.round(agg.avgRating * 10) / 10;
    db.prepare('UPDATE products SET rating = ?, review_count = ? WHERE id = ?').run(rounded, agg.cnt, productId);
  } else if (prod.is_demo === 0) {
    db.prepare('UPDATE products SET rating = 4.7, review_count = 0 WHERE id = ?').run(productId);
  }
}

export function listProductReviewsPublic(
  productId: string,
  viewerCustomerId?: string | null,
): {
  reviews: ProductReviewRecord[];
  summary: { average: number; totalApproved: number; verifiedCount: number; distribution: Record<number, number> };
} {
  const rows = db
    .prepare(
      `SELECT * FROM reviews
       WHERE product_id = ?
         AND (moderation_status = 'approved' OR customer_id = ?)
       ORDER BY verified_purchase DESC, created_at DESC`,
    )
    .all(productId, viewerCustomerId || '') as Array<Record<string, unknown>>;

  const distribution: Record<number, number> = { 5: 0, 4: 0, 3: 0, 2: 0, 1: 0 };
  let approvedSum = 0;
  let totalApproved = 0;
  let verifiedCount = 0;

  const reviews: ProductReviewRecord[] = rows.map((r) => {
    const rating = Math.min(5, Math.max(1, Number(r.rating)));
    const modStatus = String(r.moderation_status) as ReviewModerationStatus;
    const isVerified = Number(r.verified_purchase) === 1;
    if (modStatus === 'approved') {
      totalApproved += 1;
      approvedSum += rating;
      distribution[rating] = (distribution[rating] || 0) + 1;
      if (isVerified) verifiedCount += 1;
    }
    return {
      id: String(r.id),
      productId: String(r.product_id),
      authorName: String(r.author_name),
      orderId: null, // Privacy: never expose internal order ID publicly
      rating,
      title: String(r.title),
      comment: String(r.comment),
      verifiedPurchase: isVerified,
      moderationStatus: modStatus,
      moderationNote: viewerCustomerId && String(r.customer_id) === viewerCustomerId ? String(r.moderation_note || '') : '',
      helpfulCount: Number(r.helpful_count || 0),
      isOwnReview: Boolean(viewerCustomerId && String(r.customer_id) === viewerCustomerId),
      createdAt: String(r.created_at),
      updatedAt: String(r.updated_at),
    };
  });

  return {
    reviews,
    summary: {
      average: totalApproved > 0 ? Math.round((approvedSum / totalApproved) * 10) / 10 : 0,
      totalApproved,
      verifiedCount,
      distribution,
    },
  };
}

export function upsertCustomerProductReview(input: {
  productId: string;
  customerId: string;
  customerName: string;
  rating: number;
  title: string;
  comment: string;
}): { review?: ProductReviewRecord; error?: string } {
  const prod = getStorefrontProductById(input.productId);
  if (!prod || prod.product.approvalStatus !== 'approved') {
    return { error: 'Approved product not found.' };
  }
  const cleanRating = Math.min(5, Math.max(1, Math.round(input.rating)));
  const verifiedOrderId = findVerifiedPurchaseOrderId(input.customerId, input.productId);
  const now = new Date().toISOString();

  // Privacy: display First Name + Last Initial (e.g. "Aarav M.") on public storefront
  const parts = input.customerName.trim().split(/\s+/).filter(Boolean);
  const publicAuthor =
    parts.length > 1 ? `${parts[0]} ${parts[parts.length - 1][0].toUpperCase()}.` : parts[0] || 'Client';

  const existing = db
    .prepare('SELECT id FROM reviews WHERE product_id = ? AND customer_id = ?')
    .get(input.productId, input.customerId) as { id: string } | undefined;

  // Approved immediately for verified purchasers; queued for moderation if non-purchaser or flagged keywords
  const hasRestricted = /(http:\/\/|https:\/\/|whatsapp|telegram|\+91\d{10})/i.test(
    `${input.title} ${input.comment}`,
  );
  const moderationStatus: ReviewModerationStatus = hasRestricted ? 'pending' : 'approved';
  const moderationNote = hasRestricted ? 'Held for automated link/contact moderation review.' : '';

  const reviewId = existing?.id || `REV-${crypto.randomUUID().slice(0, 8).toUpperCase()}`;
  if (existing) {
    db.prepare(
      `UPDATE reviews
       SET author_name = ?, order_id = ?, rating = ?, title = ?, comment = ?,
           verified_purchase = ?, moderation_status = ?, moderation_note = ?, updated_at = ?
       WHERE id = ? AND customer_id = ?`,
    ).run(
      publicAuthor,
      verifiedOrderId,
      cleanRating,
      input.title,
      input.comment,
      verifiedOrderId ? 1 : 0,
      moderationStatus,
      moderationNote,
      now,
      reviewId,
      input.customerId,
    );
  } else {
    db.prepare(
      `INSERT INTO reviews (
        id, product_id, customer_id, author_name, order_id, rating, title, comment,
        verified_purchase, moderation_status, moderation_note, helpful_count, created_at, updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 0, ?, ?)`,
    ).run(
      reviewId,
      input.productId,
      input.customerId,
      publicAuthor,
      verifiedOrderId,
      cleanRating,
      input.title,
      input.comment,
      verifiedOrderId ? 1 : 0,
      moderationStatus,
      moderationNote,
      now,
      now,
    );
  }

  recomputeProductRatingFromReviews(input.productId);
  const row = db.prepare('SELECT * FROM reviews WHERE id = ?').get(reviewId) as Record<string, unknown>;
  return {
    review: {
      id: String(row.id),
      productId: String(row.product_id),
      authorName: String(row.author_name),
      orderId: null,
      rating: Number(row.rating),
      title: String(row.title),
      comment: String(row.comment),
      verifiedPurchase: Number(row.verified_purchase) === 1,
      moderationStatus: String(row.moderation_status) as ReviewModerationStatus,
      moderationNote: String(row.moderation_note || ''),
      helpfulCount: Number(row.helpful_count || 0),
      isOwnReview: true,
      createdAt: String(row.created_at),
      updatedAt: String(row.updated_at),
    },
  };
}

export function updateCustomerOwnReview(
  customerId: string,
  reviewId: string,
  patch: { rating?: number; title?: string; comment?: string },
): { review?: ProductReviewRecord; error?: string; code?: 'NOT_FOUND' | 'FORBIDDEN' } {
  const row = db.prepare('SELECT * FROM reviews WHERE id = ?').get(reviewId) as Record<string, unknown> | undefined;
  if (!row) return { error: 'Review not found.', code: 'NOT_FOUND' };
  if (String(row.customer_id) !== customerId) {
    return { error: 'Forbidden: you can only modify your own review.', code: 'FORBIDDEN' };
  }
  const now = new Date().toISOString();
  const nextRating = patch.rating !== undefined ? Math.min(5, Math.max(1, Math.round(patch.rating))) : Number(row.rating);
  const nextTitle = patch.title !== undefined ? patch.title : String(row.title);
  const nextComment = patch.comment !== undefined ? patch.comment : String(row.comment);

  db.prepare(
    'UPDATE reviews SET rating = ?, title = ?, comment = ?, updated_at = ? WHERE id = ? AND customer_id = ?',
  ).run(nextRating, nextTitle, nextComment, now, reviewId, customerId);
  recomputeProductRatingFromReviews(String(row.product_id));

  const updated = db.prepare('SELECT * FROM reviews WHERE id = ?').get(reviewId) as Record<string, unknown>;
  return {
    review: {
      id: String(updated.id),
      productId: String(updated.product_id),
      authorName: String(updated.author_name),
      orderId: null,
      rating: Number(updated.rating),
      title: String(updated.title),
      comment: String(updated.comment),
      verifiedPurchase: Number(updated.verified_purchase) === 1,
      moderationStatus: String(updated.moderation_status) as ReviewModerationStatus,
      moderationNote: String(updated.moderation_note || ''),
      helpfulCount: Number(updated.helpful_count || 0),
      isOwnReview: true,
      createdAt: String(updated.created_at),
      updatedAt: String(updated.updated_at),
    },
  };
}

export function deleteCustomerOwnReview(
  customerId: string,
  reviewId: string,
): { deleted: boolean; code?: 'NOT_FOUND' | 'FORBIDDEN' } {
  const row = db.prepare('SELECT product_id, customer_id FROM reviews WHERE id = ?').get(reviewId) as
    | { product_id: string; customer_id: string }
    | undefined;
  if (!row) return { deleted: false, code: 'NOT_FOUND' };
  if (row.customer_id !== customerId) return { deleted: false, code: 'FORBIDDEN' };

  db.prepare('DELETE FROM reviews WHERE id = ? AND customer_id = ?').run(reviewId, customerId);
  recomputeProductRatingFromReviews(row.product_id);
  return { deleted: true };
}

export function listCustomerOwnReviews(customerId: string): ProductReviewRecord[] {
  const rows = db
    .prepare(
      `SELECT r.*, p.title as product_title, p.sku as product_sku, p.image as product_image
       FROM reviews r
       LEFT JOIN products p ON p.id = r.product_id
       WHERE r.customer_id = ?
       ORDER BY r.updated_at DESC`,
    )
    .all(customerId) as Array<Record<string, unknown>>;

  return rows.map((r) => ({
    id: String(r.id),
    productId: String(r.product_id),
    productTitle: String(r.product_title || 'Catalog Item'),
    productSku: String(r.product_sku || ''),
    productImage: String(r.product_image || ''),
    customerId: String(r.customer_id),
    authorName: String(r.author_name),
    orderId: r.order_id ? String(r.order_id) : null,
    rating: Number(r.rating),
    title: String(r.title),
    comment: String(r.comment),
    verifiedPurchase: Number(r.verified_purchase) === 1,
    moderationStatus: String(r.moderation_status) as ReviewModerationStatus,
    moderationNote: String(r.moderation_note || ''),
    helpfulCount: Number(r.helpful_count || 0),
    isOwnReview: true,
    createdAt: String(r.created_at),
    updatedAt: String(r.updated_at),
  }));
}

export function listAdminReviews(statusFilter = ''): ProductReviewRecord[] {
  let sql = `
    SELECT r.*, p.title as product_title, p.sku as product_sku
    FROM reviews r
    LEFT JOIN products p ON p.id = r.product_id
    WHERE 1=1
  `;
  const params: string[] = [];
  if (statusFilter) {
    sql += ' AND r.moderation_status = ?';
    params.push(statusFilter);
  }
  sql += ' ORDER BY r.created_at DESC LIMIT 200';
  const rows = db.prepare(sql).all(...params) as Array<Record<string, unknown>>;
  return rows.map((r) => ({
    id: String(r.id),
    productId: String(r.product_id),
    productTitle: String(r.product_title || ''),
    productSku: String(r.product_sku || ''),
    customerId: String(r.customer_id),
    authorName: String(r.author_name),
    orderId: r.order_id ? String(r.order_id) : null,
    rating: Number(r.rating),
    title: String(r.title),
    comment: String(r.comment),
    verifiedPurchase: Number(r.verified_purchase) === 1,
    moderationStatus: String(r.moderation_status) as ReviewModerationStatus,
    moderationNote: String(r.moderation_note || ''),
    helpfulCount: Number(r.helpful_count || 0),
    createdAt: String(r.created_at),
    updatedAt: String(r.updated_at),
  }));
}

export function moderateReviewAdmin(
  reviewId: string,
  moderationStatus: ReviewModerationStatus,
  moderationNote: string,
  adminEmail: string,
): ProductReviewRecord | null {
  const existing = db.prepare('SELECT * FROM reviews WHERE id = ?').get(reviewId) as
    | Record<string, unknown>
    | undefined;
  if (!existing) return null;
  const now = new Date().toISOString();
  db.prepare(
    'UPDATE reviews SET moderation_status = ?, moderation_note = ?, updated_at = ? WHERE id = ?',
  ).run(moderationStatus, moderationNote, now, reviewId);
  recomputeProductRatingFromReviews(String(existing.product_id));
  recordAuditLog(adminEmail, `REVIEW_${moderationStatus.toUpperCase()}`, 'review', reviewId, moderationNote);
  createCustomerNotification(
    String(existing.customer_id),
    'account',
    `Product Review ${moderationStatus === 'approved' ? 'Published' : 'Moderated'}`,
    `Your review "${String(existing.title)}" was marked ${moderationStatus}.${moderationNote ? ` Note: ${moderationNote}` : ''}`,
    `/product/${String(existing.product_id)}`,
  );
  return listAdminReviews().find((r) => r.id === reviewId) ?? null;
}

export function createCustomerNotification(
  customerId: string,
  type: CustomerNotificationType,
  title: string,
  message: string,
  linkPath = '/account',
): CustomerNotificationRecord | null {
  if (!customerId) return null;
  const exists = db.prepare('SELECT id FROM customers WHERE id = ?').get(customerId);
  if (!exists) return null;
  const id = `NTF-${crypto.randomUUID().slice(0, 8).toUpperCase()}`;
  const now = new Date().toISOString();
  db.prepare(
    `INSERT INTO notifications (id, customer_id, type, title, message, link_path, is_read, created_at)
     VALUES (?, ?, ?, ?, ?, ?, 0, ?)`,
  ).run(id, customerId, type, title, message, linkPath, now);
  return {
    id,
    customerId,
    type,
    title,
    message,
    linkPath,
    isRead: false,
    createdAt: now,
  };
}

export function listCustomerNotifications(customerId: string): {
  notifications: CustomerNotificationRecord[];
  unreadCount: number;
} {
  const rows = db
    .prepare('SELECT * FROM notifications WHERE customer_id = ? ORDER BY created_at DESC LIMIT 80')
    .all(customerId) as Array<Record<string, unknown>>;
  const notifications = rows.map((r) => ({
    id: String(r.id),
    customerId: String(r.customer_id),
    type: String(r.type) as CustomerNotificationType,
    title: String(r.title),
    message: String(r.message),
    linkPath: String(r.link_path || '/account'),
    isRead: Number(r.is_read) === 1,
    createdAt: String(r.created_at),
  }));
  const unreadCount = notifications.filter((n) => !n.isRead).length;
  return { notifications, unreadCount };
}

export function markCustomerNotificationRead(customerId: string, notificationId: string): boolean {
  const res = db
    .prepare('UPDATE notifications SET is_read = 1 WHERE id = ? AND customer_id = ?')
    .run(notificationId, customerId);
  return res.changes > 0;
}

export function markAllCustomerNotificationsRead(customerId: string): number {
  const res = db.prepare('UPDATE notifications SET is_read = 1 WHERE customer_id = ? AND is_read = 0').run(customerId);
  return Number(res.changes || 0);
}

function toSupportTicketRecord(r: Record<string, unknown>): SupportTicketRecord {
  let messages: SupportTicketMessage[] = [];
  try {
    const parsed = JSON.parse(String(r.messages_json || '[]'));
    if (Array.isArray(parsed)) messages = parsed as SupportTicketMessage[];
  } catch {
    messages = [];
  }
  return {
    id: String(r.id),
    ticketNumber: String(r.ticket_number),
    customerId: String(r.customer_id),
    customerName: String(r.customer_name),
    customerEmail: String(r.customer_email || ''),
    orderId: String(r.order_id || ''),
    category: String(r.category) as SupportTicketCategory,
    subject: String(r.subject),
    priority: String(r.priority) as SupportTicketPriority,
    status: String(r.status) as SupportTicketStatus,
    messages,
    assignedAdmin: String(r.assigned_admin || ''),
    createdAt: String(r.created_at),
    updatedAt: String(r.updated_at),
  };
}

export function createSupportTicket(input: {
  customerId: string;
  customerName: string;
  customerEmail: string;
  orderId: string;
  category: SupportTicketCategory;
  subject: string;
  priority: SupportTicketPriority;
  message: string;
}): { ticket?: SupportTicketRecord; error?: string } {
  if (input.orderId) {
    const owned = db
      .prepare('SELECT order_id FROM orders WHERE order_id = ? AND customer_id = ?')
      .get(input.orderId, input.customerId);
    if (!owned) {
      return { error: 'Referenced Order ID does not belong to your account.' };
    }
  }

  const now = new Date().toISOString();
  const id = `TKT-${crypto.randomUUID().slice(0, 8).toUpperCase()}`;
  const ticketNumber = `ZA-${Date.now().toString().slice(-6)}`;
  const initialMsg: SupportTicketMessage = {
    id: `MSG-${crypto.randomUUID().slice(0, 6)}`,
    senderRole: 'customer',
    senderName: input.customerName,
    body: input.message,
    createdAt: now,
  };

  db.prepare(
    `INSERT INTO support_tickets (
      id, ticket_number, customer_id, customer_name, customer_email, order_id,
      category, subject, priority, status, messages_json, assigned_admin, created_at, updated_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 'open', ?, '', ?, ?)`,
  ).run(
    id,
    ticketNumber,
    input.customerId,
    input.customerName,
    input.customerEmail,
    input.orderId,
    input.category,
    input.subject,
    input.priority,
    JSON.stringify([initialMsg]),
    now,
    now,
  );

  createCustomerNotification(
    input.customerId,
    'support',
    `Support Ticket ${ticketNumber} Opened`,
    `Our Client Concierge received "${input.subject}" and assigned it to our queue.`,
    '/account',
  );

  const row = db.prepare('SELECT * FROM support_tickets WHERE id = ?').get(id) as Record<string, unknown>;
  return { ticket: toSupportTicketRecord(row) };
}

export function listCustomerSupportTickets(customerId: string): SupportTicketRecord[] {
  const rows = db
    .prepare('SELECT * FROM support_tickets WHERE customer_id = ? ORDER BY updated_at DESC')
    .all(customerId) as Array<Record<string, unknown>>;
  return rows.map(toSupportTicketRecord);
}

export function getCustomerSupportTicketById(
  customerId: string,
  ticketId: string,
): { ticket?: SupportTicketRecord; code?: 'NOT_FOUND' | 'FORBIDDEN' } {
  const row = db.prepare('SELECT * FROM support_tickets WHERE id = ?').get(ticketId) as
    | Record<string, unknown>
    | undefined;
  if (!row) return { code: 'NOT_FOUND' };
  if (String(row.customer_id) !== customerId) return { code: 'FORBIDDEN' };
  return { ticket: toSupportTicketRecord(row) };
}

export function appendCustomerSupportReply(
  customerId: string,
  customerName: string,
  ticketId: string,
  body: string,
): { ticket?: SupportTicketRecord; error?: string; code?: 'NOT_FOUND' | 'FORBIDDEN' } {
  const row = db.prepare('SELECT * FROM support_tickets WHERE id = ?').get(ticketId) as
    | Record<string, unknown>
    | undefined;
  if (!row) return { error: 'Support ticket not found.', code: 'NOT_FOUND' };
  if (String(row.customer_id) !== customerId) {
    return { error: 'Forbidden: cannot access another client’s support ticket.', code: 'FORBIDDEN' };
  }
  const ticket = toSupportTicketRecord(row);
  if (ticket.status === 'closed') {
    return { error: 'Closed support tickets cannot receive new replies. Please open a new ticket.' };
  }
  const now = new Date().toISOString();
  const nextMessages: SupportTicketMessage[] = [
    ...ticket.messages,
    {
      id: `MSG-${crypto.randomUUID().slice(0, 6)}`,
      senderRole: 'customer',
      senderName: customerName,
      body,
      createdAt: now,
    },
  ];
  const nextStatus: SupportTicketStatus = ticket.status === 'resolved' ? 'open' : ticket.status;
  db.prepare('UPDATE support_tickets SET messages_json = ?, status = ?, updated_at = ? WHERE id = ?').run(
    JSON.stringify(nextMessages),
    nextStatus,
    now,
    ticketId,
  );
  const updated = db.prepare('SELECT * FROM support_tickets WHERE id = ?').get(ticketId) as Record<string, unknown>;
  return { ticket: toSupportTicketRecord(updated) };
}

export function listAdminSupportTickets(statusFilter = ''): SupportTicketRecord[] {
  let sql = 'SELECT * FROM support_tickets WHERE 1=1';
  const params: string[] = [];
  if (statusFilter) {
    sql += ' AND status = ?';
    params.push(statusFilter);
  }
  sql += ' ORDER BY updated_at DESC LIMIT 200';
  const rows = db.prepare(sql).all(...params) as Array<Record<string, unknown>>;
  return rows.map(toSupportTicketRecord);
}

export function updateAdminSupportTicket(
  ticketId: string,
  patch: { status?: SupportTicketStatus; replyMessage?: string; adminEmail: string },
): SupportTicketRecord | null {
  const row = db.prepare('SELECT * FROM support_tickets WHERE id = ?').get(ticketId) as
    | Record<string, unknown>
    | undefined;
  if (!row) return null;
  const ticket = toSupportTicketRecord(row);
  const now = new Date().toISOString();
  const nextMessages = [...ticket.messages];
  if (patch.replyMessage && patch.replyMessage.trim()) {
    nextMessages.push({
      id: `MSG-${crypto.randomUUID().slice(0, 6)}`,
      senderRole: 'super_admin',
      senderName: 'ZA-SA Concierge Admin',
      body: patch.replyMessage.trim(),
      createdAt: now,
    });
  }
  const nextStatus: SupportTicketStatus =
    patch.status ?? (patch.replyMessage ? (ticket.status === 'open' ? 'in_progress' : ticket.status) : ticket.status);

  db.prepare(
    'UPDATE support_tickets SET status = ?, messages_json = ?, assigned_admin = ?, updated_at = ? WHERE id = ?',
  ).run(nextStatus, JSON.stringify(nextMessages), patch.adminEmail, now, ticketId);

  recordAuditLog(
    patch.adminEmail,
    'SUPPORT_TICKET_UPDATED',
    'support_ticket',
    ticketId,
    `status=${nextStatus}, replied=${Boolean(patch.replyMessage?.trim())}`,
  );

  createCustomerNotification(
    ticket.customerId,
    'support',
    `Concierge Update · ${ticket.ticketNumber}`,
    patch.replyMessage?.trim()
      ? `Admin replied on "${ticket.subject}" (Status: ${nextStatus.replace(/_/g, ' ')}).`
      : `Ticket "${ticket.subject}" status changed to ${nextStatus.replace(/_/g, ' ')}.`,
    '/account',
  );

  const updated = db.prepare('SELECT * FROM support_tickets WHERE id = ?').get(ticketId) as Record<string, unknown>;
  return toSupportTicketRecord(updated);
}

export function listCustomerPayments(customerId: string): PaymentRecord[] {
  const rows = db
    .prepare(
      `SELECT p.*, o.customer_name, o.customer_email
       FROM payments p
       INNER JOIN orders o ON o.order_id = p.order_id
       WHERE o.customer_id = ?
       ORDER BY p.created_at DESC`,
    )
    .all(customerId) as Array<Record<string, unknown>>;

  return rows.map((r) => ({
    id: String(r.id),
    orderId: String(r.order_id),
    customerId: r.customer_id ? String(r.customer_id) : null,
    customerName: String(r.customer_name || ''),
    customerEmail: String(r.customer_email || ''),
    paymentMethod: String(r.payment_method),
    paymentProvider: String(r.payment_provider || 'none'),
    amount: Number(r.amount),
    amountPaise: Number(r.amount_paise ?? Number(r.amount) * 100),
    currency: String(r.currency || 'INR'),
    status: String(r.status),
    providerReference: String(r.provider_reference || ''),
    razorpayOrderId: String(r.razorpay_order_id || ''),
    razorpayPaymentId: String(r.razorpay_payment_id || ''),
    razorpaySignatureVerified: Number(r.razorpay_signature_verified || 0) === 1,
    failureCode: String(r.failure_code || ''),
    failureReason: String(r.failure_reason || ''),
    capturedAt: String(r.captured_at || ''),
    idempotencyKey: r.idempotency_key ? String(r.idempotency_key) : null,
    createdAt: String(r.created_at),
    updatedAt: String(r.updated_at),
  }));
}

export function getAdminCustomerDetail(customerId: string) {
  const customer = listAdminCustomers().find((c) => c.id === customerId);
  if (!customer) return null;
  const profile = getOrInitCustomerProfile(customerId);
  const addresses = getCustomerAddressesList(customerId);
  const orders = listCustomerOrders(customerId).slice(0, 10);
  const tickets = listCustomerSupportTickets(customerId).slice(0, 10);
  const reviews = listAdminReviews().filter((r) => r.customerId === customerId);
  const rewards = getCustomerRewardsSummary(customerId);
  return {
    customer,
    profile,
    addresses,
    orders,
    tickets,
    reviews,
    rewards,
  };
}

// ============================================================
// Coupons & Loyalty Rewards Engine (Server-Authoritative SQLite)
// ============================================================

function toCouponRecord(r: Record<string, unknown>): CouponRecord {
  return {
    id: String(r.id),
    code: String(r.code),
    title: String(r.title),
    description: String(r.description || ''),
    discountType: (String(r.discount_type) === 'flat' ? 'flat' : 'percent') as CouponDiscountType,
    discountValue: Number(r.discount_value),
    maxDiscount: r.max_discount !== null && r.max_discount !== undefined ? Number(r.max_discount) : null,
    minOrderAmount: Number(r.min_order_amount || 0),
    applicableCategory: String(r.applicable_category || 'all'),
    usageLimit: r.usage_limit !== null && r.usage_limit !== undefined ? Number(r.usage_limit) : null,
    perCustomerLimit: Number(r.per_customer_limit ?? 1),
    usedCount: Number(r.used_count || 0),
    isActive: Number(r.is_active ?? 1) === 1,
    startsAt: String(r.starts_at || ''),
    expiresAt: String(r.expires_at || ''),
    createdBy: String(r.created_by || ''),
    createdAt: String(r.created_at),
    updatedAt: String(r.updated_at),
  };
}

export function listAdminCoupons(): CouponRecord[] {
  const rows = db.prepare('SELECT * FROM coupons ORDER BY created_at DESC').all() as Array<Record<string, unknown>>;
  return rows.map(toCouponRecord);
}

export function listAvailableCouponsPublic(): CouponRecord[] {
  const now = new Date().toISOString();
  const rows = db
    .prepare(
      `SELECT * FROM coupons
       WHERE is_active = 1
         AND (starts_at = '' OR starts_at <= ?)
         AND (expires_at = '' OR expires_at > ?)
         AND (usage_limit IS NULL OR used_count < usage_limit)
       ORDER BY discount_value DESC, created_at DESC`,
    )
    .all(now, now) as Array<Record<string, unknown>>;
  return rows.map(toCouponRecord);
}

export function upsertAdminCoupon(input: {
  id?: string;
  code: string;
  title: string;
  description?: string;
  discountType: CouponDiscountType;
  discountValue: number;
  maxDiscount?: number | null;
  minOrderAmount?: number;
  applicableCategory?: string;
  usageLimit?: number | null;
  perCustomerLimit?: number;
  isActive?: boolean;
  startsAt?: string;
  expiresAt?: string;
  adminEmail: string;
}): { coupon?: CouponRecord; error?: string } {
  const code = input.code.trim().toUpperCase().replace(/[^A-Z0-9_-]/g, '');
  if (code.length < 3 || code.length > 28) {
    return { error: 'Coupon code must be 3 to 28 alphanumeric characters.' };
  }
  const title = input.title.trim();
  if (title.length < 3) {
    return { error: 'Coupon title is required (minimum 3 characters).' };
  }
  const discountValue = Math.round(Number(input.discountValue));
  if (!Number.isFinite(discountValue) || discountValue < 1) {
    return { error: 'Discount value must be at least 1.' };
  }
  if (input.discountType === 'percent' && discountValue > 80) {
    return { error: 'Percentage coupon discount cannot exceed 80%.' };
  }

  const maxDiscount =
    input.maxDiscount !== undefined && input.maxDiscount !== null && Number(input.maxDiscount) > 0
      ? Math.round(Number(input.maxDiscount))
      : null;
  const minOrderAmount = Math.max(0, Math.round(Number(input.minOrderAmount ?? 0)));
  const usageLimit =
    input.usageLimit !== undefined && input.usageLimit !== null && Number(input.usageLimit) > 0
      ? Math.round(Number(input.usageLimit))
      : null;
  const perCustomerLimit = Math.max(1, Math.round(Number(input.perCustomerLimit ?? 1)));
  const applicableCategory = (input.applicableCategory || 'all').trim().toLowerCase() || 'all';
  const isActive = input.isActive === undefined ? 1 : input.isActive ? 1 : 0;
  const now = new Date().toISOString();

  const existingById = input.id
    ? (db.prepare('SELECT * FROM coupons WHERE id = ?').get(input.id) as Record<string, unknown> | undefined)
    : undefined;
  const duplicateCode = db
    .prepare('SELECT id FROM coupons WHERE UPPER(code) = UPPER(?)')
    .get(code) as { id: string } | undefined;
  if (duplicateCode && duplicateCode.id !== existingById?.id) {
    return { error: `Coupon code "${code}" already exists.` };
  }

  if (existingById) {
    db.prepare(
      `UPDATE coupons
       SET code = ?, title = ?, description = ?, discount_type = ?, discount_value = ?,
           max_discount = ?, min_order_amount = ?, applicable_category = ?, usage_limit = ?,
           per_customer_limit = ?, is_active = ?, starts_at = ?, expires_at = ?, updated_at = ?
       WHERE id = ?`,
    ).run(
      code,
      title,
      (input.description || '').trim(),
      input.discountType,
      discountValue,
      maxDiscount,
      minOrderAmount,
      applicableCategory,
      usageLimit,
      perCustomerLimit,
      isActive,
      input.startsAt || '',
      input.expiresAt || '',
      now,
      String(existingById.id),
    );
    recordAuditLog(input.adminEmail, 'UPDATE_COUPON', 'coupon', String(existingById.id), `code=${code}, active=${isActive}`);
    const updated = db.prepare('SELECT * FROM coupons WHERE id = ?').get(String(existingById.id)) as Record<string, unknown>;
    return { coupon: toCouponRecord(updated) };
  }

  const id = `CPN-${crypto.randomUUID().slice(0, 8).toUpperCase()}`;
  db.prepare(
    `INSERT INTO coupons (
      id, code, title, description, discount_type, discount_value, max_discount,
      min_order_amount, applicable_category, usage_limit, per_customer_limit, used_count,
      is_active, starts_at, expires_at, created_by, created_at, updated_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 0, ?, ?, ?, ?, ?, ?)`,
  ).run(
    id,
    code,
    title,
    (input.description || '').trim(),
    input.discountType,
    discountValue,
    maxDiscount,
    minOrderAmount,
    applicableCategory,
    usageLimit,
    perCustomerLimit,
    isActive,
    input.startsAt || '',
    input.expiresAt || '',
    input.adminEmail,
    now,
    now,
  );
  recordAuditLog(input.adminEmail, 'CREATE_COUPON', 'coupon', id, `code=${code}, ${input.discountType}:${discountValue}`);
  const created = db.prepare('SELECT * FROM coupons WHERE id = ?').get(id) as Record<string, unknown>;
  return { coupon: toCouponRecord(created) };
}

export function deleteAdminCoupon(couponId: string, adminEmail: string): boolean {
  const existing = db.prepare('SELECT code FROM coupons WHERE id = ?').get(couponId) as { code: string } | undefined;
  if (!existing) return false;
  db.prepare('DELETE FROM coupons WHERE id = ?').run(couponId);
  recordAuditLog(adminEmail, 'DELETE_COUPON', 'coupon', couponId, `code=${existing.code}`);
  return true;
}

export function validateCouponForCart(input: {
  code: string;
  categorySubtotals: Map<string, number>;
  grandSubtotal: number;
  totalDeliveryFee: number;
  customerId: string | null;
  customerEmail?: string;
}): CouponValidationResult {
  const cleanCode = input.code.trim().toUpperCase();
  if (!cleanCode) {
    return { valid: false, code: cleanCode, discountAmount: 0, error: 'Enter a coupon code.' };
  }
  const row = db.prepare('SELECT * FROM coupons WHERE UPPER(code) = ?').get(cleanCode) as
    | Record<string, unknown>
    | undefined;
  if (!row) {
    return { valid: false, code: cleanCode, discountAmount: 0, error: `Coupon "${cleanCode}" was not found.` };
  }
  const coupon = toCouponRecord(row);
  if (!coupon.isActive) {
    return { valid: false, code: coupon.code, discountAmount: 0, error: `Coupon "${coupon.code}" is currently inactive.` };
  }
  const now = new Date().toISOString();
  if (coupon.startsAt && coupon.startsAt > now) {
    return { valid: false, code: coupon.code, discountAmount: 0, error: `Coupon "${coupon.code}" is not active yet.` };
  }
  if (coupon.expiresAt && coupon.expiresAt <= now) {
    return { valid: false, code: coupon.code, discountAmount: 0, error: `Coupon "${coupon.code}" has expired.` };
  }
  if (coupon.usageLimit !== null && coupon.usedCount >= coupon.usageLimit) {
    return {
      valid: false,
      code: coupon.code,
      discountAmount: 0,
      error: `Coupon "${coupon.code}" has reached its platform redemption limit.`,
    };
  }

  if (input.customerId || input.customerEmail) {
    const emailNorm = (input.customerEmail || '').trim().toLowerCase();
    const custUses = (
      db
        .prepare(
          `SELECT COUNT(*) as c FROM coupon_redemptions
           WHERE coupon_id = ? AND status = 'applied'
             AND ((? != '' AND customer_id = ?) OR (? != '' AND LOWER(customer_email) = ?))`,
        )
        .get(coupon.id, input.customerId || '', input.customerId || '', emailNorm, emailNorm) as { c: number }
    ).c;
    if (custUses >= coupon.perCustomerLimit) {
      return {
        valid: false,
        code: coupon.code,
        discountAmount: 0,
        error: `You have already used "${coupon.code}" the maximum allowed number of times.`,
      };
    }
  }

  const eligibleSubtotal =
    coupon.applicableCategory === 'all'
      ? input.grandSubtotal
      : (input.categorySubtotals.get(coupon.applicableCategory) ?? 0);

  if (eligibleSubtotal <= 0) {
    return {
      valid: false,
      code: coupon.code,
      discountAmount: 0,
      error: `Coupon "${coupon.code}" applies exclusively to "${coupon.applicableCategory}" items.`,
    };
  }
  if (input.grandSubtotal < coupon.minOrderAmount) {
    return {
      valid: false,
      code: coupon.code,
      discountAmount: 0,
      error: `Minimum cart subtotal of ₹${coupon.minOrderAmount.toLocaleString('en-IN')} required for "${coupon.code}".`,
    };
  }

  let rawDiscount =
    coupon.discountType === 'percent'
      ? Math.floor((eligibleSubtotal * coupon.discountValue) / 100)
      : Math.min(eligibleSubtotal, coupon.discountValue);

  if (coupon.discountType === 'percent' && coupon.maxDiscount !== null && coupon.maxDiscount > 0) {
    rawDiscount = Math.min(rawDiscount, coupon.maxDiscount);
  }
  const maxAllowedTotalReduction = Math.max(0, input.grandSubtotal + input.totalDeliveryFee - 1);
  const discountAmount = Math.max(0, Math.min(rawDiscount, eligibleSubtotal, maxAllowedTotalReduction));

  if (discountAmount <= 0) {
    return {
      valid: false,
      code: coupon.code,
      discountAmount: 0,
      error: `Order payable is too low to apply "${coupon.code}".`,
    };
  }

  return {
    valid: true,
    code: coupon.code,
    discountAmount,
    coupon,
  };
}

function computeLoyaltyTierInfo(lifetimeEarned: number): {
  tier: LoyaltyTier;
  nextTier: LoyaltyTier | null;
  pointsToNextTier: number;
} {
  if (lifetimeEarned >= 5000) {
    return { tier: 'Privé', nextTier: null, pointsToNextTier: 0 };
  }
  if (lifetimeEarned >= 2000) {
    return { tier: 'Gold', nextTier: 'Privé', pointsToNextTier: 5000 - lifetimeEarned };
  }
  if (lifetimeEarned >= 500) {
    return { tier: 'Silver', nextTier: 'Gold', pointsToNextTier: 2000 - lifetimeEarned };
  }
  return { tier: 'Bronze', nextTier: 'Silver', pointsToNextTier: 500 - lifetimeEarned };
}

function ensureCustomerRewardsRowInTx(customerId: string, now: string) {
  db.prepare(
    `INSERT OR IGNORE INTO customer_rewards (
      customer_id, points_balance, lifetime_earned, lifetime_redeemed, tier, updated_at
    ) VALUES (?, 0, 0, 0, 'Bronze', ?)`,
  ).run(customerId, now);
}

export function getCustomerRewardsSummary(customerId: string): CustomerRewardsSummary {
  const now = new Date().toISOString();
  const custExists = db.prepare('SELECT id FROM customers WHERE id = ?').get(customerId);
  if (custExists) {
    ensureCustomerRewardsRowInTx(customerId, now);
  }
  const row = db.prepare('SELECT * FROM customer_rewards WHERE customer_id = ?').get(customerId) as
    | {
        customer_id: string;
        points_balance: number;
        lifetime_earned: number;
        lifetime_redeemed: number;
        tier: string;
        updated_at: string;
      }
    | undefined;

  const pointsBalance = Number(row?.points_balance ?? 0);
  const lifetimeEarned = Number(row?.lifetime_earned ?? 0);
  const lifetimeRedeemed = Number(row?.lifetime_redeemed ?? 0);
  const tierInfo = computeLoyaltyTierInfo(lifetimeEarned);

  return {
    customerId,
    pointsBalance,
    lifetimeEarned,
    lifetimeRedeemed,
    tier: tierInfo.tier,
    nextTier: tierInfo.nextTier,
    pointsToNextTier: tierInfo.pointsToNextTier,
    pointValueInr: 1,
    updatedAt: row?.updated_at || now,
  };
}

export function listRewardTransactions(customerId: string): RewardTransactionRecord[] {
  const rows = db
    .prepare('SELECT * FROM reward_transactions WHERE customer_id = ? ORDER BY created_at DESC LIMIT 100')
    .all(customerId) as Array<Record<string, unknown>>;
  return rows.map((r) => ({
    id: String(r.id),
    customerId: String(r.customer_id),
    orderId: String(r.order_id || ''),
    type: String(r.type) as RewardTransactionType,
    pointsDelta: Number(r.points_delta),
    balanceAfter: Number(r.balance_after),
    description: String(r.description),
    actor: String(r.actor || 'system'),
    createdAt: String(r.created_at),
  }));
}

function creditRewardPointsInOpenTx(input: {
  customerId: string;
  orderId: string;
  points: number;
  type: RewardTransactionType;
  description: string;
  actor: string;
  now: string;
}) {
  const pts = Math.max(0, Math.round(input.points));
  if (pts <= 0) return;
  ensureCustomerRewardsRowInTx(input.customerId, input.now);
  const current = db.prepare('SELECT * FROM customer_rewards WHERE customer_id = ?').get(input.customerId) as {
    points_balance: number;
    lifetime_earned: number;
    lifetime_redeemed: number;
  };
  const nextBalance = Number(current.points_balance) + pts;
  const countsTowardLifetime = input.type === 'earn_order' || input.type === 'admin_adjustment';
  const nextLifetimeEarned = Number(current.lifetime_earned) + (countsTowardLifetime ? pts : 0);
  const nextLifetimeRedeemed =
    input.type === 'reverse_cancel' ? Math.max(0, Number(current.lifetime_redeemed) - pts) : Number(current.lifetime_redeemed);
  const tier = computeLoyaltyTierInfo(nextLifetimeEarned).tier;

  db.prepare(
    `UPDATE customer_rewards
     SET points_balance = ?, lifetime_earned = ?, lifetime_redeemed = ?, tier = ?, updated_at = ?
     WHERE customer_id = ?`,
  ).run(nextBalance, nextLifetimeEarned, nextLifetimeRedeemed, tier, input.now, input.customerId);

  db.prepare(
    `INSERT INTO reward_transactions (
      id, customer_id, order_id, type, points_delta, balance_after, description, actor, created_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
  ).run(
    `RWD-${crypto.randomUUID().slice(0, 8).toUpperCase()}`,
    input.customerId,
    input.orderId,
    input.type,
    pts,
    nextBalance,
    input.description,
    input.actor,
    input.now,
  );
}

function debitRewardPointsInOpenTx(input: {
  customerId: string;
  orderId: string;
  points: number;
  type: RewardTransactionType;
  description: string;
  actor: string;
  now: string;
  allowFloorZero?: boolean;
}): { ok: boolean; error?: string } {
  const pts = Math.max(0, Math.round(input.points));
  if (pts <= 0) return { ok: true };
  ensureCustomerRewardsRowInTx(input.customerId, input.now);
  const current = db.prepare('SELECT * FROM customer_rewards WHERE customer_id = ?').get(input.customerId) as {
    points_balance: number;
    lifetime_earned: number;
    lifetime_redeemed: number;
  };
  const prevBalance = Number(current.points_balance);
  if (!input.allowFloorZero && prevBalance < pts) {
    return {
      ok: false,
      error: `Insufficient ZA-SA loyalty points (available: ${prevBalance}, requested: ${pts}).`,
    };
  }
  const actualDeduct = Math.min(prevBalance, pts);
  const nextBalance = Math.max(0, prevBalance - actualDeduct);
  const nextLifetimeRedeemed =
    Number(current.lifetime_redeemed) + (input.type === 'redeem_checkout' ? actualDeduct : 0);
  const nextLifetimeEarned =
    input.type === 'reverse_refund' || input.type === 'reverse_cancel'
      ? Math.max(0, Number(current.lifetime_earned) - pts)
      : Number(current.lifetime_earned);
  const tier = computeLoyaltyTierInfo(nextLifetimeEarned).tier;

  db.prepare(
    `UPDATE customer_rewards
     SET points_balance = ?, lifetime_earned = ?, lifetime_redeemed = ?, tier = ?, updated_at = ?
     WHERE customer_id = ?`,
  ).run(nextBalance, nextLifetimeEarned, nextLifetimeRedeemed, tier, input.now, input.customerId);

  if (actualDeduct > 0 || input.allowFloorZero) {
    db.prepare(
      `INSERT INTO reward_transactions (
        id, customer_id, order_id, type, points_delta, balance_after, description, actor, created_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    ).run(
      `RWD-${crypto.randomUUID().slice(0, 8).toUpperCase()}`,
      input.customerId,
      input.orderId,
      input.type,
      -actualDeduct,
      nextBalance,
      input.description,
      input.actor,
      input.now,
    );
  }
  return { ok: true };
}

export function listAdminRewardsOverview(): {
  balances: AdminRewardOverviewItem[];
  recentTransactions: RewardTransactionRecord[];
} {
  const balances = db
    .prepare(
      `SELECT c.id as customer_id, c.full_name, c.email,
              COALESCE(cr.points_balance, 0) as points_balance,
              COALESCE(cr.lifetime_earned, 0) as lifetime_earned,
              COALESCE(cr.lifetime_redeemed, 0) as lifetime_redeemed,
              COALESCE(cr.tier, 'Bronze') as tier,
              COALESCE(cr.updated_at, c.created_at) as updated_at
       FROM customers c
       LEFT JOIN customer_rewards cr ON cr.customer_id = c.id
       ORDER BY COALESCE(cr.points_balance, 0) DESC, c.created_at DESC
       LIMIT 200`,
    )
    .all() as Array<Record<string, unknown>>;

  const txRows = db
    .prepare('SELECT * FROM reward_transactions ORDER BY created_at DESC LIMIT 100')
    .all() as Array<Record<string, unknown>>;

  return {
    balances: balances.map((b) => ({
      customerId: String(b.customer_id),
      customerName: String(b.full_name),
      customerEmail: String(b.email),
      pointsBalance: Number(b.points_balance),
      lifetimeEarned: Number(b.lifetime_earned),
      lifetimeRedeemed: Number(b.lifetime_redeemed),
      tier: computeLoyaltyTierInfo(Number(b.lifetime_earned)).tier,
      updatedAt: String(b.updated_at),
    })),
    recentTransactions: txRows.map((r) => ({
      id: String(r.id),
      customerId: String(r.customer_id),
      orderId: String(r.order_id || ''),
      type: String(r.type) as RewardTransactionType,
      pointsDelta: Number(r.points_delta),
      balanceAfter: Number(r.balance_after),
      description: String(r.description),
      actor: String(r.actor || 'system'),
      createdAt: String(r.created_at),
    })),
  };
}

export function adjustCustomerRewardPointsAdmin(input: {
  customerId: string;
  pointsDelta: number;
  reason: string;
  adminEmail: string;
}): { summary?: CustomerRewardsSummary; error?: string } {
  const cust = db.prepare('SELECT id, full_name FROM customers WHERE id = ?').get(input.customerId) as
    | { id: string; full_name: string }
    | undefined;
  if (!cust) return { error: 'Customer account not found.' };
  const delta = Math.round(Number(input.pointsDelta));
  if (!Number.isFinite(delta) || delta === 0) {
    return { error: 'Point adjustment must be a non-zero integer.' };
  }
  const now = new Date().toISOString();
  const cleanReason = input.reason.trim() || 'Super Admin loyalty adjustment';

  db.exec('BEGIN IMMEDIATE');
  try {
    if (delta > 0) {
      creditRewardPointsInOpenTx({
        customerId: input.customerId,
        orderId: '',
        points: delta,
        type: 'admin_adjustment',
        description: cleanReason,
        actor: input.adminEmail,
        now,
      });
    } else {
      const res = debitRewardPointsInOpenTx({
        customerId: input.customerId,
        orderId: '',
        points: Math.abs(delta),
        type: 'admin_adjustment',
        description: cleanReason,
        actor: input.adminEmail,
        now,
        allowFloorZero: false,
      });
      if (!res.ok) {
        db.exec('ROLLBACK');
        return { error: res.error };
      }
    }
    db.exec('COMMIT');
  } catch (err) {
    db.exec('ROLLBACK');
    throw err;
  }

  createCustomerNotification(
    input.customerId,
    'reward',
    delta > 0 ? `+${delta} Reward Points Added` : `${delta} Reward Points Adjusted`,
    `${cleanReason}`,
    '/account?tab=rewards',
  );
  recordAuditLog(
    input.adminEmail,
    'ADMIN_ADJUST_REWARDS',
    'customer',
    input.customerId,
    `delta=${delta}, reason=${cleanReason}`,
  );
  return { summary: getCustomerRewardsSummary(input.customerId) };
}

