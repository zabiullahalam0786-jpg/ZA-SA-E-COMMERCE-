import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import dotenv from 'dotenv';
import express, { NextFunction, Request, Response } from 'express';
import { createServer as createViteServer } from 'vite';
import {
  addOrUpdateCustomerAddress,
  addWishlistItem,
  adjustCustomerRewardPointsAdmin,
  appendCustomerSupportReply,
  attachRazorpayOrderToPayment,
  bulkImportProductsCsv,
  bulkImportSellerProducts,
  bulkModerateProducts,
  BulkProductImportRow,
  bumpCustomerTokenVersion,
  cancelCustomerOrder,
  claimInitialSuperAdmin,
  clearCustomerCart,
  computeOrderPreviewServer,
  consumeVerificationTokenRecord,
  createAdminProduct,
  createCustomerNotification,
  createDirectPaymentRefund,
  createMultiSellerOrderTransactional,
  createOtpChallengeRecord,
  createReturnRequest,
  createSellerApplication,
  createSellerProduct,
  createSupportTicket,
  createVerificationTokenRecord,
  db,
  DB_PATH,
  deleteAdminCoupon,
  deleteCustomerAddress,
  deleteCustomerOwnReview,
  deletePromotionalBanner,
  deleteSellerOwnProduct,
  exportProductsForCsv,
  getAdminAccountCount,
  getAdminByEmail,
  getAdminCustomerDetail,
  getAdminDashboardStats,
  getAdminSellerById,
  getAuditLogs,
  getCustomerAddressesList,
  getCustomerCart,
  getCustomerOrderDetail,
  getCustomerRewardsSummary,
  getCustomerSupportTicketById,
  getCustomerWishlistIds,
  getOrderAndPaymentByOrderId,
  getOrInitCustomerProfile,
  getPaymentById,
  getRecentlyViewedIds,
  getReportsAnalytics,
  getReturnRefundContext,
  getSearchSuggestions,
  getSellerDashboardData,
  getSellerProfileById,
  getSellerRowByEmail,
  getSellerRowById,
  getCompetingSellerOffers,
  getStorefrontHighlights,
  getStorefrontProductById,
  getStorefrontProductsByIds,
  getWebsiteSettings,
  hashPassword,
  listAdminCoupons,
  listAdminCustomers,
  listAdminOrders,
  listAdminPayments,
  listAdminProducts,
  listAdminProductsPaginated,
  listAdminRefunds,
  listAdminReturns,
  listAdminReviews,
  listAdminRewardsOverview,
  listAdminSellers,
  listAdminSupportTickets,
  listAvailableCouponsPublic,
  listCategories,
  listCodCollections,
  listCommissionRecords,
  listCustomerNotifications,
  listCustomerOrders,
  listCustomerOwnReviews,
  listCustomerPayments,
  listCustomerReturns,
  listCustomerSupportTickets,
  listInventoryMovements,
  listLowStockProducts,
  listPaymentAttempts,
  listProductReviewsPublic,
  listPromotionalBanners,
  listRewardTransactions,
  listSellerProductsPaginated,
  listSellerReturns,
  listSellerSubOrders,
  listWebhookEvents,
  markAllCustomerNotificationsRead,
  markCustomerEmailVerified,
  markCustomerNotificationRead,
  markPaymentFailedOrCancelledTx,
  mergeCustomerCart,
  moderateReviewAdmin,
  moveWishlistItemToCartTx,
  processRazorpayWebhookEventTx,
  processReturnAction,
  queryPaginatedStorefrontProducts,
  recordAuditLog,
  recordRecentlyViewedItem,
  removeRecentlyViewedItem,
  removeWishlistItem,
  setDefaultCustomerAddress,
  subscribeNewsletter,
  syncCustomerWishlist,
  syncRecentlyViewed,
  toSellerAuthProfile,
  updateAdminPaymentStatus,
  updateAdminProfileRecord,
  updateAdminRefundStatus,
  updateAdminSupportTicket,
  updateCodCollectionStatus,
  updateCustomerOwnReview,
  updateCustomerProfileAndDetails,
  updateCustomerStatusAdmin,
  updateOrderStatusAdmin,
  updateProductModeration,
  updateSellerAdminStatus,
  updateSellerOwnProduct,
  updateSellerOwnProfile,
  updateSellerSubOrder,
  updateSubOrderAdmin,
  updateWebsiteSettings,
  UPLOADS_DIR,
  upsertAdminCoupon,
  upsertCategory,
  upsertCustomerCartItem,
  upsertCustomerProductReview,
  upsertPromotionalBanner,
  validateBulkImportPreview,
  verifyAndCaptureRazorpayPaymentTx,
  verifyOtpChallengeRecord,
  verifyPassword,
} from './server/db.ts';
import {
  AdminProfile,
  BRAND_INFO,
  CodCollectionStatus,
  CouponDiscountType,
  CustomerAccountStatus,
  DeliveryStatus,
  FulfillmentMode,
  OrderStatus,
  PaymentMethodOption,
  PaymentSettlementStatus,
  PlatformReadiness,
  ProductApprovalStatus,
  RazorpayMode,
  RefundRecord,
  RefundStatus,
  ReviewModerationStatus,
  ROLE_ARCHITECTURE,
  SellerApprovalStatus,
  SellerAuthProfile,
  SupportTicketCategory,
  SupportTicketPriority,
  SupportTicketStatus,
  UserRole,
} from './src/shared/marketplace.ts';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT || 3000);
const SESSION_SECRET = process.env.SESSION_SECRET || crypto.randomBytes(32).toString('hex');

function getEnvAdminPasscode(): string {
  return (process.env.ADMIN_PASSCODE || '').trim();
}

function getEnvAdminEmail(): string {
  return (process.env.ADMIN_EMAIL || '').trim().toLowerCase();
}

function timingSafeTextEqual(a: string, b: string): boolean {
  const hashA = crypto.createHash('sha256').update(a).digest();
  const hashB = crypto.createHash('sha256').update(b).digest();
  return crypto.timingSafeEqual(hashA, hashB);
}

interface TokenPayload {
  sub: string;
  email: string;
  role: UserRole;
  authSource?: 'database' | 'env_passcode';
  ver?: string;
  exp: number;
}

function signSessionToken(payload: TokenPayload): string {
  const encoded = Buffer.from(JSON.stringify(payload)).toString('base64url');
  const sig = crypto.createHmac('sha256', SESSION_SECRET).update(encoded).digest('base64url');
  return `${encoded}.${sig}`;
}

function verifySessionToken(token: string): TokenPayload | null {
  const parts = token.split('.');
  if (parts.length !== 2) return null;
  const [encoded, sig] = parts;
  const expectedSig = crypto.createHmac('sha256', SESSION_SECRET).update(encoded).digest('base64url');
  const sigBuf = Buffer.from(sig);
  const expBuf = Buffer.from(expectedSig);
  if (sigBuf.length !== expBuf.length || !crypto.timingSafeEqual(sigBuf, expBuf)) {
    return null;
  }
  try {
    const parsed = JSON.parse(Buffer.from(encoded, 'base64url').toString('utf8')) as TokenPayload;
    if (!parsed || typeof parsed.exp !== 'number' || Date.now() > parsed.exp) {
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
}

function sanitizeString(value: unknown, maxLen = 200): string {
  if (typeof value !== 'string') return '';
  return value.trim().slice(0, maxLen);
}

function sanitizeImageUrl(url: unknown): string | null {
  const s = sanitizeString(url, 500);
  if (!s) return null;
  if (s.startsWith('/src/assets/') || s.startsWith('/uploads/') || s.startsWith('https://') || s.startsWith('http://')) {
    return s;
  }
  return null;
}

function isValidEmail(email: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) && email.length <= 160;
}

function parseCsvRows(csvText: string): string[][] {
  const rows: string[][] = [];
  let row: string[] = [];
  let field = '';
  let inQuotes = false;

  for (let i = 0; i < csvText.length; i++) {
    const ch = csvText[i];
    if (inQuotes) {
      if (ch === '"' && csvText[i + 1] === '"') {
        field += '"';
        i++;
      } else if (ch === '"') {
        inQuotes = false;
      } else {
        field += ch;
      }
    } else if (ch === '"') {
      inQuotes = true;
    } else if (ch === ',') {
      row.push(field.trim());
      field = '';
    } else if (ch === '\n' || ch === '\r') {
      if (ch === '\r' && csvText[i + 1] === '\n') i++;
      row.push(field.trim());
      if (row.some((cell) => cell.length > 0)) {
        rows.push(row);
      }
      row = [];
      field = '';
    } else {
      field += ch;
    }
  }
  if (field.length > 0 || row.length > 0) {
    row.push(field.trim());
    if (row.some((cell) => cell.length > 0)) rows.push(row);
  }
  return rows;
}

function neutralizeCsvCell(val: unknown): string {
  const raw = String(val ?? '').replace(/\r?\n/g, ' ');
  const safe = /^[=+\-@\t\r]/.test(raw) ? `'${raw}` : raw;
  return `"${safe.replace(/"/g, '""')}"`;
}

function parseBulkListField(val: unknown): string[] {
  if (Array.isArray(val)) {
    return val.map((v) => sanitizeString(v, 50)).filter(Boolean);
  }
  const s = typeof val === 'string' ? val : String(val ?? '');
  if (!s.trim()) return [];
  return s
    .split(/[|,;]+/)
    .map((v) => sanitizeString(v, 50))
    .filter(Boolean);
}

function parseBooleanCell(val: unknown, fallback = false): boolean {
  if (typeof val === 'boolean') return val;
  if (typeof val === 'number') return val !== 0;
  const s = String(val ?? '')
    .trim()
    .toLowerCase();
  if (!s) return fallback;
  return ['1', 'true', 'yes', 'y', 'on'].includes(s);
}

function mapRawBulkRecord(obj: Record<string, unknown>, isAdminActor: boolean): BulkProductImportRow {
  const getAny = (...keys: string[]): unknown => {
    for (const k of keys) {
      if (obj[k] !== undefined && obj[k] !== null && String(obj[k]).trim() !== '') return obj[k];
      const lower = k.toLowerCase();
      for (const existingKey of Object.keys(obj)) {
        if (existingKey.trim().toLowerCase() === lower && obj[existingKey] !== undefined && String(obj[existingKey]).trim() !== '') {
          return obj[existingKey];
        }
      }
    }
    return '';
  };

  const priceNum = Number(getAny('price', 'selling_price', 'sellingprice'));
  const mrpRaw = Number(getAny('mrp', 'list_price', 'original_price'));
  const stockRaw = Number(getAny('stock', 'qty', 'quantity', 'inventory'));
  const modeRaw = String(getAny('fulfillment_mode', 'fulfillmentmode', 'delivery_mode') || '').trim().toLowerCase();
  const sourceRaw = String(getAny('listing_source', 'listingsource') || '').trim().toLowerCase();
  const statusRaw = String(getAny('approval_status', 'approvalstatus', 'status') || '').trim().toLowerCase();

  const rawImageList = String(getAny('images', 'image_urls', 'images_list') || '')
    .split(/[\|\n,]+/)
    .map((u) => sanitizeImageUrl(u))
    .filter((u): u is string => Boolean(u));
  const primaryImageUrl = sanitizeImageUrl(getAny('image_url', 'image', 'imageurl')) || undefined;
  const combinedImages = Array.from(new Set([...(primaryImageUrl ? [primaryImageUrl] : []), ...rawImageList])).slice(0, 6);

  return {
    sku: sanitizeString(getAny('sku', 'sku_code', 'product_sku'), 48).toUpperCase(),
    title: sanitizeString(getAny('title', 'product_title', 'name', 'product_name'), 140),
    brand: sanitizeString(getAny('brand', 'brand_name'), 80) || 'ZA-SA Atelier',
    category: sanitizeString(getAny('category', 'department', 'category_slug'), 50).toLowerCase() || 'mens-clothing',
    subcategory: sanitizeString(getAny('subcategory', 'sub_category'), 80) || 'Curated Selection',
    price: Number.isFinite(priceNum) ? priceNum : NaN,
    mrp: Number.isFinite(mrpRaw) && mrpRaw > 0 ? mrpRaw : undefined,
    stock: Number.isFinite(stockRaw) ? stockRaw : NaN,
    fulfillmentMode: (modeRaw === 'seller_managed' ? 'seller_managed' : 'zasa_managed') as FulfillmentMode,
    listingSource: (isAdminActor
      ? sourceRaw === 'verified_seller'
        ? 'verified_seller'
        : 'demo_catalog'
      : 'verified_seller') as 'demo_catalog' | 'verified_seller',
    approvalStatus: (isAdminActor
      ? statusRaw === 'pending_approval' || statusRaw === 'rejected'
        ? statusRaw
        : 'approved'
      : 'pending_approval') as ProductApprovalStatus,
    shortDescription: sanitizeString(getAny('short_description', 'description', 'details'), 600),
    imageUrl: combinedImages[0],
    images: combinedImages,
    sizes: parseBulkListField(getAny('sizes', 'size', 'available_sizes')),
    colors: parseBulkListField(getAny('colors', 'colours', 'color', 'colour')),
    variants: parseBulkListField(getAny('variants', 'variant_options')),
    sellerId: isAdminActor ? sanitizeString(getAny('seller_id', 'sellerid'), 60) || undefined : undefined,
    isTrending: parseBooleanCell(getAny('is_trending', 'trending'), false),
    isBestSeller: parseBooleanCell(getAny('is_best_seller', 'bestseller', 'best_seller'), false),
    isNewArrival: parseBooleanCell(getAny('is_new_arrival', 'new_arrival'), true),
    isExclusiveDeal: parseBooleanCell(getAny('is_exclusive_deal', 'exclusive_deal'), false),
    isDailyDeal: parseBooleanCell(getAny('is_daily_deal', 'daily_deal'), false),
    styleGroupKey: sanitizeString(getAny('style_group_key', 'style_group', 'group_key'), 80).toLowerCase(),
  };
}

function verifyImageMagicBytes(buf: Buffer, mime: string): boolean {
  if (buf.length < 12) return false;
  if (mime === 'image/jpeg') {
    return buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff;
  }
  if (mime === 'image/png') {
    return buf[0] === 0x89 && buf[1] === 0x50 && buf[2] === 0x4e && buf[3] === 0x47;
  }
  if (mime === 'image/webp') {
    return buf.subarray(0, 4).toString('ascii') === 'RIFF' && buf.subarray(8, 12).toString('ascii') === 'WEBP';
  }
  return false;
}

const RAZORPAY_API_BASE = 'https://api.razorpay.com/v1';

function getRazorpayConfig() {
  const keyId = (process.env.RAZORPAY_KEY_ID || '').trim();
  const keySecret = (process.env.RAZORPAY_KEY_SECRET || '').trim();
  const webhookSecret = (process.env.RAZORPAY_WEBHOOK_SECRET || '').trim();
  const liveEnabled = (process.env.RAZORPAY_LIVE_ENABLED || 'false').trim().toLowerCase() === 'true';

  const razorpayConfigured = Boolean(keyId && keySecret);
  const razorpayWebhookConfigured = Boolean(webhookSecret);
  let razorpayMode: RazorpayMode = 'unconfigured';
  if (razorpayConfigured) {
    if (keyId.startsWith('rzp_live_')) {
      razorpayMode = liveEnabled ? 'live' : 'live_locked';
    } else {
      razorpayMode = 'test';
    }
  }

  return {
    keyId,
    keySecret,
    webhookSecret,
    liveEnabled,
    razorpayConfigured,
    razorpayWebhookConfigured,
    razorpayMode,
  };
}

async function razorpayApiRequest<T = Record<string, unknown>>(
  method: 'GET' | 'POST',
  apiPath: string,
  body?: Record<string, unknown>,
): Promise<{ ok: true; data: T } | { ok: false; status: number; error: string }> {
  const cfg = getRazorpayConfig();
  if (!cfg.razorpayConfigured) {
    return {
      ok: false,
      status: 503,
      error: 'Razorpay credentials (RAZORPAY_KEY_ID and RAZORPAY_KEY_SECRET) are not configured on the server.',
    };
  }
  const authHeader = `Basic ${Buffer.from(`${cfg.keyId}:${cfg.keySecret}`).toString('base64')}`;
  try {
    const resp = await fetch(`${RAZORPAY_API_BASE}${apiPath}`, {
      method,
      headers: {
        Authorization: authHeader,
        'Content-Type': 'application/json',
      },
      body: body ? JSON.stringify(body) : undefined,
    });
    const text = await resp.text();
    let parsed: Record<string, unknown> = {};
    try {
      parsed = text ? (JSON.parse(text) as Record<string, unknown>) : {};
    } catch {
      parsed = {};
    }
    if (!resp.ok) {
      const rzpErr = parsed?.error as { description?: string; reason?: string } | undefined;
      return {
        ok: false,
        status: resp.status,
        error: rzpErr?.description || rzpErr?.reason || `Razorpay API error (${resp.status})`,
      };
    }
    return { ok: true, data: parsed as T };
  } catch (err) {
    return {
      ok: false,
      status: 502,
      error: err instanceof Error ? `Razorpay network error: ${err.message}` : 'Razorpay network failure.',
    };
  }
}

function verifyRazorpayPaymentSignature(razorpayOrderId: string, razorpayPaymentId: string, signature: string): boolean {
  const cfg = getRazorpayConfig();
  if (!cfg.keySecret || !signature) return false;
  const expected = crypto
    .createHmac('sha256', cfg.keySecret)
    .update(`${razorpayOrderId}|${razorpayPaymentId}`)
    .digest('hex');
  return timingSafeTextEqual(expected, signature);
}

function verifyRazorpayWebhookSignature(rawBody: Buffer, signature: string): boolean {
  const cfg = getRazorpayConfig();
  if (!cfg.webhookSecret || !signature) return false;
  const expected = crypto.createHmac('sha256', cfg.webhookSecret).update(rawBody).digest('hex');
  return timingSafeTextEqual(expected, signature);
}

function getEmailDeliveryConfig() {
  const webhookUrl = (process.env.EMAIL_WEBHOOK_URL || '').trim();
  const from = (process.env.EMAIL_FROM || 'ZA-SA E-COMMERCE <concierge@zasa-ecommerce.example>').trim();
  return {
    configured: Boolean(webhookUrl),
    webhookUrl,
    from,
  };
}

function getSmsDeliveryConfig() {
  const webhookUrl = (process.env.SMS_WEBHOOK_URL || '').trim();
  const apiKey = (process.env.SMS_API_KEY || '').trim();
  return {
    configured: Boolean(webhookUrl),
    webhookUrl,
    apiKey,
  };
}

async function sendTransactionalEmail(payload: {
  to: string;
  subject: string;
  text: string;
  purpose: 'email_verify' | 'password_reset';
  actionUrl: string;
  token: string;
}): Promise<{ ok: true } | { ok: false; configured: boolean; error: string }> {
  const cfg = getEmailDeliveryConfig();
  if (!cfg.configured) {
    return {
      ok: false,
      configured: false,
      error: 'Email delivery provider (EMAIL_WEBHOOK_URL) is not configured on the server.',
    };
  }
  try {
    const resp = await fetch(cfg.webhookUrl, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ from: cfg.from, ...payload }),
    });
    if (!resp.ok) {
      return { ok: false, configured: true, error: `Email delivery gateway responded with HTTP ${resp.status}.` };
    }
    return { ok: true };
  } catch (err) {
    return {
      ok: false,
      configured: true,
      error: err instanceof Error ? `Email relay error: ${err.message}` : 'Email relay request failed.',
    };
  }
}

async function sendTransactionalSmsOtp(payload: {
  to: string;
  message: string;
  otpCode: string;
  purpose: 'phone_verify';
}): Promise<{ ok: true } | { ok: false; configured: boolean; error: string }> {
  const cfg = getSmsDeliveryConfig();
  if (!cfg.configured) {
    return {
      ok: false,
      configured: false,
      error: 'Optional Mobile OTP gateway (SMS_WEBHOOK_URL) is not configured on the server.',
    };
  }
  try {
    const headers: Record<string, string> = { 'Content-Type': 'application/json' };
    if (cfg.apiKey) headers.Authorization = `Bearer ${cfg.apiKey}`;
    const resp = await fetch(cfg.webhookUrl, {
      method: 'POST',
      headers,
      body: JSON.stringify(payload),
    });
    if (!resp.ok) {
      return { ok: false, configured: true, error: `SMS gateway responded with HTTP ${resp.status}.` };
    }
    return { ok: true };
  } catch (err) {
    return {
      ok: false,
      configured: true,
      error: err instanceof Error ? `SMS relay error: ${err.message}` : 'SMS relay request failed.',
    };
  }
}

function getPlatformReadiness(): PlatformReadiness {
  const settings = getWebsiteSettings();
  const envPasscodeSet = getEnvAdminPasscode().length > 0;
  const claimedAdminExists = getAdminAccountCount() > 0;
  const rzp = getRazorpayConfig();
  const emailCfg = getEmailDeliveryConfig();
  const smsCfg = getSmsDeliveryConfig();

  return {
    backendRuntime: 'express',
    firebaseConnected: Boolean(
      process.env.FIREBASE_PROJECT_ID || fs.existsSync(path.join(__dirname, 'firebase-applet-config.json')),
    ),
    databaseConnected: fs.existsSync(DB_PATH),
    databaseEngine: 'sqlite',
    paymentGatewayConnected: rzp.razorpayConfigured && rzp.razorpayMode !== 'live_locked',
    razorpayConfigured: rzp.razorpayConfigured,
    razorpayWebhookConfigured: rzp.razorpayWebhookConfigured,
    razorpayMode: rzp.razorpayMode,
    razorpayLiveEnabled: rzp.liveEnabled,
    codEnabled: true,
    adminAuthConfigured: envPasscodeSet || claimedAdminExists,
    adminBootstrapRequired: !envPasscodeSet && !claimedAdminExists,
    adminEnvPasscodeActive: envPasscodeSet,
    emailVerificationConfigured: emailCfg.configured,
    mobileOtpConfigured: smsCfg.configured,
    sessionMode: 'sqlite-persistent',
    defaultCommissionRate: settings.defaultCommissionRate,
  };
}

interface CustomerRow {
  id: string;
  full_name: string;
  email: string;
  phone: string;
  password_salt: string;
  password_hash: string;
  status: string;
  email_verified?: number;
  phone_verified?: number;
  token_version?: number;
  created_at: string;
  updated_at?: string;
}

interface AuthenticatedRequest extends Request {
  customerUser?: CustomerRow;
  adminUser?: AdminProfile;
  sellerUser?: SellerAuthProfile;
}

function toCustomerUserDto(user: CustomerRow) {
  const notifState = listCustomerNotifications(user.id);
  const rewards = getCustomerRewardsSummary(user.id);
  return {
    id: user.id,
    fullName: user.full_name,
    email: user.email,
    phone: user.phone,
    role: 'customer' as const,
    emailVerified: Number(user.email_verified ?? 0) === 1,
    phoneVerified: Number(user.phone_verified ?? 0) === 1,
    profile: getOrInitCustomerProfile(user.id),
    addresses: getCustomerAddressesList(user.id),
    unreadNotifications: notifState.unreadCount,
    rewards,
    createdAt: user.created_at,
  };
}

function requireCustomerSession(req: AuthenticatedRequest, res: Response, next: NextFunction) {
  const header = req.headers.authorization;
  if (!header || !header.startsWith('Bearer ')) {
    res.status(401).json({ error: 'Authentication token required.' });
    return;
  }
  const token = header.slice('Bearer '.length).trim();
  const payload = verifySessionToken(token);
  if (!payload || payload.role !== 'customer') {
    res.status(401).json({ error: 'Session is invalid or expired.' });
    return;
  }
  const user = db.prepare('SELECT * FROM customers WHERE email = ?').get(payload.email) as
    | CustomerRow
    | undefined;
  if (!user) {
    res.status(401).json({ error: 'Customer account not found.' });
    return;
  }
  if (user.status === 'suspended') {
    res.status(403).json({ error: 'This customer account is currently suspended.' });
    return;
  }
  const expectedVer = String(user.token_version ?? 1);
  if (!payload.ver || !timingSafeTextEqual(payload.ver, expectedVer)) {
    res.status(401).json({ error: 'Session has been revoked or signed out. Please sign in again.' });
    return;
  }
  req.customerUser = user;
  next();
}

function getOptionalCustomerUser(req: Request): CustomerRow | null {
  const header = req.headers.authorization;
  if (!header || !header.startsWith('Bearer ')) return null;
  const token = header.slice('Bearer '.length).trim();
  const payload = verifySessionToken(token);
  if (!payload || payload.role !== 'customer') return null;
  const user = db.prepare('SELECT * FROM customers WHERE email = ?').get(payload.email) as CustomerRow | undefined;
  if (!user || user.status === 'suspended') return null;
  if (!payload.ver || !timingSafeTextEqual(payload.ver, String(user.token_version ?? 1))) return null;
  return user;
}

function containsProhibitedPaymentFields(body: unknown): boolean {
  if (!body || typeof body !== 'object') return false;
  const prohibited = new Set([
    'cardnumber',
    'card_number',
    'cvv',
    'cvc',
    'securitycode',
    'security_code',
    'pan',
    'expiry',
    'expirymonth',
    'expiryyear',
    'card',
  ]);
  for (const key of Object.keys(body as Record<string, unknown>)) {
    if (prohibited.has(key.toLowerCase())) {
      return true;
    }
  }
  return false;
}

function requireSuperAdmin(req: AuthenticatedRequest, res: Response, next: NextFunction) {
  const header = req.headers.authorization;
  if (!header || !header.startsWith('Bearer ')) {
    res.status(401).json({ error: 'Super Admin authentication token required.' });
    return;
  }
  const token = header.slice('Bearer '.length).trim();
  const payload = verifySessionToken(token);
  if (!payload || payload.role !== 'super_admin') {
    res.status(403).json({ error: 'Forbidden: Super Admin privileges required.' });
    return;
  }

  if (payload.authSource === 'env_passcode') {
    if (!getEnvAdminPasscode()) {
      res.status(401).json({ error: 'Environment admin passcode is no longer active.' });
      return;
    }
    const settings = getWebsiteSettings();
    req.adminUser = {
      id: 'env-super-admin',
      fullName: settings.ownerName,
      email: getEnvAdminEmail() || payload.email,
      phone: '',
      title: 'Owner & Super Admin (Server Env)',
      role: 'super_admin',
      authSource: 'env_passcode',
      createdAt: new Date().toISOString(),
      updatedAt: settings.updatedAt,
    };
    next();
    return;
  }

  if (getEnvAdminPasscode().length > 0) {
    res.status(401).json({ error: 'Server ADMIN_PASSCODE enforcement active. Please sign in again.' });
    return;
  }

  const dbAdmin = getAdminByEmail(payload.email);
  if (!dbAdmin) {
    res.status(401).json({ error: 'Super Admin account not found.' });
    return;
  }
  if (!payload.ver || !timingSafeTextEqual(payload.ver, dbAdmin.password_hash.slice(0, 16))) {
    res.status(401).json({ error: 'Super Admin session invalidated. Please sign in again.' });
    return;
  }
  req.adminUser = {
    id: dbAdmin.id,
    fullName: dbAdmin.full_name,
    email: dbAdmin.email,
    phone: dbAdmin.phone,
    title: dbAdmin.title,
    role: 'super_admin',
    authSource: 'database',
    createdAt: dbAdmin.created_at,
    updatedAt: dbAdmin.updated_at,
  };
  next();
}

function requireSellerSession(req: AuthenticatedRequest, res: Response, next: NextFunction) {
  const header = req.headers.authorization;
  if (!header || !header.startsWith('Bearer ')) {
    res.status(401).json({ error: 'Seller authentication token required.' });
    return;
  }
  const token = header.slice('Bearer '.length).trim();
  const payload = verifySessionToken(token);
  if (!payload) {
    res.status(401).json({ error: 'Seller session is invalid or expired.' });
    return;
  }
  if (payload.role !== 'seller') {
    res.status(403).json({ error: 'Forbidden: Seller Portal privileges required.' });
    return;
  }

  const sellerRow = getSellerRowById(payload.sub);
  if (!sellerRow || !sellerRow.password_hash) {
    res.status(401).json({ error: 'Seller account credentials not found.' });
    return;
  }
  if (!payload.ver || !timingSafeTextEqual(payload.ver, sellerRow.password_hash.slice(0, 16))) {
    res.status(401).json({ error: 'Seller session invalidated. Please sign in again.' });
    return;
  }
  if (sellerRow.approval_status === 'suspended') {
    res.status(403).json({ error: 'Your seller store is currently suspended by Super Admin.' });
    return;
  }

  req.sellerUser = toSellerAuthProfile(sellerRow);
  next();
}

function requireApprovedSeller(req: AuthenticatedRequest, res: Response, next: NextFunction) {
  if (!req.sellerUser || req.sellerUser.approvalStatus !== 'approved') {
    res.status(403).json({
      error:
        'Only Super Admin approved sellers can publish or modify products, upload media, or update dispatch status.',
    });
    return;
  }
  next();
}

function computeOrderPreview(
  rawItems: Array<{ productId?: unknown; quantity?: unknown; selectedVariant?: unknown }>,
  commissionRateOverride?: number,
  options?: {
    couponCode?: string;
    redeemPoints?: number;
    customerId?: string | null;
    customerEmail?: string;
  },
) {
  return computeOrderPreviewServer(rawItems, commissionRateOverride, options);
}

async function startServer() {
  const app = express();
  app.disable('x-powered-by');

  // Razorpay Webhook MUST receive exact raw body bytes BEFORE express.json() parses JSON
  app.post('/api/webhooks/razorpay', express.raw({ type: 'application/json', limit: '512kb' }), (req, res) => {
    const cfg = getRazorpayConfig();
    if (!cfg.razorpayWebhookConfigured) {
      res.status(503).json({
        error: 'RAZORPAY_WEBHOOK_SECRET is not configured on the server. Webhook rejected.',
      });
      return;
    }

    const rawBody = Buffer.isBuffer(req.body) ? req.body : Buffer.from('');
    const sigHeader = sanitizeString(req.headers['x-razorpay-signature'], 256);
    if (!sigHeader || rawBody.length === 0 || !verifyRazorpayWebhookSignature(rawBody, sigHeader)) {
      res.status(401).json({ error: 'Invalid or missing x-razorpay-signature.' });
      return;
    }

    let payload: Record<string, unknown>;
    try {
      payload = JSON.parse(rawBody.toString('utf8')) as Record<string, unknown>;
    } catch {
      res.status(400).json({ error: 'Invalid JSON webhook payload.' });
      return;
    }

    const eventType = sanitizeString(payload.event, 80);
    if (!eventType) {
      res.status(400).json({ error: 'Webhook event type missing.' });
      return;
    }

    const headerEventId = sanitizeString(req.headers['x-razorpay-event-id'], 120);
    const payloadEventId = sanitizeString(payload.id, 120);
    const fallbackHashId = `sha256-${crypto.createHash('sha256').update(rawBody).digest('hex').slice(0, 24)}`;
    const eventId = headerEventId || payloadEventId || fallbackHashId;

    const payloadObj = (payload.payload || {}) as Record<string, unknown>;
    const payEntity = ((payloadObj.payment as Record<string, unknown> | undefined)?.entity || {}) as Record<
      string,
      unknown
    >;
    const ordEntity = ((payloadObj.order as Record<string, unknown> | undefined)?.entity || {}) as Record<
      string,
      unknown
    >;

    const razorpayPaymentId = sanitizeString(payEntity.id, 80);
    const razorpayOrderId = sanitizeString(payEntity.order_id || ordEntity.id, 80);
    const amountPaise = Number(payEntity.amount ?? ordEntity.amount_paid ?? ordEntity.amount ?? 0);
    const currency = sanitizeString(payEntity.currency || ordEntity.currency || 'INR', 10) || 'INR';
    const failureCode = sanitizeString(payEntity.error_code, 80);
    const failureDescription = sanitizeString(payEntity.error_description || payEntity.error_reason, 240);

    const result = processRazorpayWebhookEventTx({
      eventId,
      eventType,
      razorpayOrderId,
      razorpayPaymentId,
      amountPaise,
      currency,
      failureCode,
      failureDescription,
      signatureVerified: true,
      payloadJson: rawBody.toString('utf8').slice(0, 8000),
    });

    res.status(200).json({
      received: true,
      duplicate: result.duplicate,
      eventId,
      eventType,
      processingStatus: result.event.processingStatus,
      orderId: result.event.orderId || null,
    });
  });

  app.use('/api/admin/uploads', express.json({ limit: '14mb' }));
  app.use('/api/seller/uploads', express.json({ limit: '14mb' }));
  app.use('/api/admin/products/import-csv', express.json({ limit: '15mb' }));
  app.use('/api/admin/products/preview-bulk', express.json({ limit: '15mb' }));
  app.use('/api/admin/products/import-bulk', express.json({ limit: '15mb' }));
  app.use('/api/seller/products/import-bulk', express.json({ limit: '15mb' }));
  app.use(express.json({ limit: '512kb' }));

  app.use(
    '/uploads',
    (_req, res, next) => {
      res.setHeader('X-Content-Type-Options', 'nosniff');
      next();
    },
    express.static(UPLOADS_DIR, { maxAge: '30d' }),
  );

  // --- Storefront & Public Endpoints (Persistent SQLite Backed) ---

  app.get('/api/health', (_req, res) => {
    const stats = getAdminDashboardStats();
    const settings = getWebsiteSettings();
    res.json({
      status: 'ok',
      brand: settings.siteName,
      owner: settings.ownerName,
      readiness: getPlatformReadiness(),
      catalogCount: stats.approvedProducts,
      totalCatalogCount: stats.totalProducts,
      demoCatalogCount: stats.demoCatalogProducts,
      verifiedSellerCount: stats.verifiedSellerProducts,
      sellerCount: stats.approvedSellers,
      orderCount: stats.totalOrders,
    });
  });

  app.get('/api/platform/config', (_req, res) => {
    const settings = getWebsiteSettings();
    const categories = listCategories(false);
    const sellers = listAdminSellers('approved');
    const banners = listPromotionalBanners(true);
    const stats = getAdminDashboardStats();

    res.json({
      brand: {
        ...BRAND_INFO,
        name: settings.siteName,
        owner: settings.ownerName,
        footerCredit: settings.footerCredit,
        supportEmail: settings.supportEmail,
      },
      defaultCommissionRate: settings.defaultCommissionRate,
      settings,
      categories,
      sellers,
      banners,
      totalApprovedProducts: stats.approvedProducts,
      roleArchitecture: ROLE_ARCHITECTURE,
      readiness: getPlatformReadiness(),
    });
  });

  app.get('/api/banners', (_req, res) => {
    res.json({ banners: listPromotionalBanners(true) });
  });

  app.get('/api/products/highlights', (_req, res) => {
    res.json(getStorefrontHighlights());
  });

  app.get('/api/products/suggestions', (req, res) => {
    const q = sanitizeString(req.query.q, 80);
    res.json(getSearchSuggestions(q));
  });

  app.post('/api/products/batch', (req, res) => {
    const rawIds = Array.isArray(req.body?.ids) ? req.body.ids : [];
    const ids = rawIds.map((id: unknown) => sanitizeString(id, 80)).filter(Boolean);
    res.json({ products: getStorefrontProductsByIds(ids) });
  });

  app.get('/api/products', (req, res) => {
    const category = sanitizeString(req.query.category, 60).toLowerCase();
    const subcategory = sanitizeString(req.query.subcategory, 80);
    const brand = sanitizeString(req.query.brand, 80);
    const size = sanitizeString(req.query.size, 40);
    const color = sanitizeString(req.query.color, 40);
    const search = sanitizeString(req.query.search, 120);
    const fulfillmentMode = sanitizeString(req.query.fulfillmentMode, 30);
    const listingSource = sanitizeString(req.query.listingSource, 30);
    const collection = sanitizeString(req.query.collection, 30);
    const trending = req.query.trending === 'true';
    const dailyDeal = req.query.dailyDeal === 'true' || req.query.dailyDeal === '1';
    const inStock = req.query.inStock === 'true' || req.query.inStock === '1';
    const sort = sanitizeString(req.query.sort, 30);
    const minPrice = Number(req.query.minPrice);
    const maxPrice = Number(req.query.maxPrice);
    const minRating = Number(req.query.minRating);
    const page = Number(req.query.page) || 1;
    const limit = Number(req.query.limit) || 24;

    const result = queryPaginatedStorefrontProducts({
      category,
      subcategory,
      brand,
      size,
      color,
      search,
      fulfillmentMode,
      listingSource,
      collection,
      minPrice: Number.isFinite(minPrice) && minPrice > 0 ? minPrice : undefined,
      maxPrice: Number.isFinite(maxPrice) && maxPrice > 0 ? maxPrice : undefined,
      minRating: Number.isFinite(minRating) && minRating > 0 ? minRating : undefined,
      inStock,
      trending,
      dailyDeal,
      sort,
      page,
      limit,
    });

    res.json(result);
  });

  app.get('/api/products/:id', (req, res) => {
    const id = sanitizeString(req.params.id, 80);
    const settings = getWebsiteSettings();
    const activeCatSlugs = new Set(listCategories(false).map((c) => c.slug));
    const found = getStorefrontProductById(id);
    if (
      !found ||
      !activeCatSlugs.has(found.product.category) ||
      (settings.requireProductApproval && found.product.approvalStatus !== 'approved') ||
      (settings.requireSellerApproval && found.seller.approvalStatus !== 'approved')
    ) {
      res.status(404).json({ error: 'Approved product not found.' });
      return;
    }
    res.json({
      product: found.product,
      seller: found.seller,
      competingOffers: getCompetingSellerOffers(id),
    });
  });

  app.get('/api/products/:id/offers', (req, res) => {
    const id = sanitizeString(req.params.id, 80);
    const settings = getWebsiteSettings();
    const activeCatSlugs = new Set(listCategories(false).map((c) => c.slug));
    const found = getStorefrontProductById(id);
    if (
      !found ||
      !activeCatSlugs.has(found.product.category) ||
      (settings.requireProductApproval && found.product.approvalStatus !== 'approved') ||
      (settings.requireSellerApproval && found.seller.approvalStatus !== 'approved')
    ) {
      res.status(404).json({ error: 'Approved product not found.' });
      return;
    }
    res.json({ offers: getCompetingSellerOffers(id) });
  });

  app.post('/api/newsletter/subscribe', (req, res) => {
    const email = sanitizeString(req.body?.email, 160).toLowerCase();
    const name = sanitizeString(req.body?.name, 80);
    if (!isValidEmail(email)) {
      res.status(400).json({ error: 'Please enter a valid email address.' });
      return;
    }
    const result = subscribeNewsletter(email, name);
    res.status(result.alreadySubscribed ? 200 : 201).json({
      ...result,
      message: result.alreadySubscribed
        ? 'You are already subscribed to ZA-SA Private Client releases.'
        : 'Welcome to ZA-SA Private Client dispatches.',
    });
  });

  // Customer Auth & Account Experience (Persistent SQLite + Revocable Sessions)
  app.post('/api/auth/register', async (req, res) => {
    const fullName = sanitizeString(req.body?.fullName, 100);
    const email = sanitizeString(req.body?.email, 160).toLowerCase();
    const phone = sanitizeString(req.body?.phone, 24);
    const password = typeof req.body?.password === 'string' ? req.body.password : '';

    if (fullName.length < 2) {
      res.status(400).json({ error: 'Full name must be at least 2 characters.' });
      return;
    }
    if (!isValidEmail(email)) {
      res.status(400).json({ error: 'Please provide a valid email address.' });
      return;
    }
    if (password.length < 8 || password.length > 128) {
      res.status(400).json({ error: 'Password must be between 8 and 128 characters.' });
      return;
    }

    const existing = db.prepare('SELECT id FROM customers WHERE email = ?').get(email);
    if (existing) {
      res.status(409).json({ error: 'An account with this email already exists.' });
      return;
    }

    const { salt, hash } = hashPassword(password);
    const id = `cust-${crypto.randomUUID().slice(0, 8)}`;
    const now = new Date().toISOString();

    db.prepare(
      'INSERT INTO customers (id, full_name, email, phone, password_salt, password_hash, status, email_verified, phone_verified, token_version, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?, 0, 0, 1, ?, ?)',
    ).run(id, fullName, email, phone, salt, hash, 'active', now, now);

    getOrInitCustomerProfile(id);
    createCustomerNotification(
      id,
      'account',
      'Welcome to ZA-SA E-COMMERCE',
      'Your private client profile is active. Verify your email, curate your wishlist, and save delivery addresses.',
      '/account',
    );

    let emailVerificationSent = false;
    if (getEmailDeliveryConfig().configured) {
      const { rawToken } = createVerificationTokenRecord(id, email, 'email_verify', 60);
      const baseUrl = (process.env.APP_URL || `${req.protocol}://${req.get('host') || 'localhost:3000'}`).replace(/\/+$/, '');
      const actionUrl = `${baseUrl}/verify-email?token=${encodeURIComponent(rawToken)}`;
      const delivery = await sendTransactionalEmail({
        to: email,
        subject: 'Verify your ZA-SA E-COMMERCE email address',
        text: `Welcome ${fullName}. Confirm your email at ${actionUrl}`,
        purpose: 'email_verify',
        actionUrl,
        token: rawToken,
      });
      emailVerificationSent = delivery.ok;
    }

    const userRow = db.prepare('SELECT * FROM customers WHERE id = ?').get(id) as unknown as CustomerRow;
    const token = signSessionToken({
      sub: id,
      email,
      role: 'customer',
      ver: String(userRow.token_version ?? 1),
      exp: Date.now() + 1000 * 60 * 60 * 12,
    });

    res.status(201).json({
      token,
      user: toCustomerUserDto(userRow),
      emailVerificationSent,
      emailVerificationConfigured: getEmailDeliveryConfig().configured,
      notice: 'Account persisted in SQLite database.',
    });
  });

  app.post('/api/auth/login', (req, res) => {
    const email = sanitizeString(req.body?.email, 160).toLowerCase();
    const password = typeof req.body?.password === 'string' ? req.body.password : '';
    const requestedRole = sanitizeString(req.body?.requestedRole, 30);

    if (requestedRole === 'super_admin') {
      res.status(403).json({
        error: 'Use the dedicated Super Admin authentication portal at /admin/login.',
      });
      return;
    }

    if (!isValidEmail(email) || !password) {
      res.status(400).json({ error: 'Valid email and password are required.' });
      return;
    }

    const user = db.prepare('SELECT * FROM customers WHERE email = ?').get(email) as
      | CustomerRow
      | undefined;
    if (!user || !verifyPassword(password, user.password_salt, user.password_hash)) {
      res.status(401).json({ error: 'Invalid email or password.' });
      return;
    }
    if (user.status === 'suspended') {
      res.status(403).json({ error: 'This customer account has been suspended by an administrator.' });
      return;
    }

    const token = signSessionToken({
      sub: user.id,
      email: user.email,
      role: 'customer',
      ver: String(user.token_version ?? 1),
      exp: Date.now() + 1000 * 60 * 60 * 12,
    });

    res.json({
      token,
      user: toCustomerUserDto(user),
    });
  });

  app.post('/api/auth/logout', requireCustomerSession, (req: AuthenticatedRequest, res) => {
    bumpCustomerTokenVersion(req.customerUser!.id);
    res.json({ loggedOut: true });
  });

  app.get('/api/auth/me', requireCustomerSession, (req: AuthenticatedRequest, res) => {
    res.json({ user: toCustomerUserDto(req.customerUser!) });
  });

  app.patch('/api/auth/profile', requireCustomerSession, (req: AuthenticatedRequest, res) => {
    const user = req.customerUser!;
    const fullName = req.body?.fullName !== undefined ? sanitizeString(req.body.fullName, 100) : undefined;
    const phone = req.body?.phone !== undefined ? sanitizeString(req.body.phone, 24) : undefined;
    const preferredDepartment =
      req.body?.preferredDepartment !== undefined ? sanitizeString(req.body.preferredDepartment, 60) : undefined;
    const preferredFulfillment =
      req.body?.preferredFulfillment === 'zasa_managed' ||
      req.body?.preferredFulfillment === 'seller_managed' ||
      req.body?.preferredFulfillment === 'mixed'
        ? req.body.preferredFulfillment
        : undefined;
    const newsletterOptIn = typeof req.body?.newsletterOptIn === 'boolean' ? req.body.newsletterOptIn : undefined;
    const deliveryNotes =
      req.body?.deliveryNotes !== undefined ? sanitizeString(req.body.deliveryNotes, 240) : undefined;
    const bio = req.body?.bio !== undefined ? sanitizeString(req.body.bio, 300) : undefined;

    if (fullName !== undefined && fullName.length < 2) {
      res.status(400).json({ error: 'Full name must be at least 2 characters.' });
      return;
    }

    updateCustomerProfileAndDetails(user.id, {
      fullName,
      phone,
      preferredDepartment,
      preferredFulfillment,
      newsletterOptIn,
      deliveryNotes,
      bio,
    });

    const refreshed = db.prepare('SELECT * FROM customers WHERE id = ?').get(user.id) as unknown as CustomerRow;
    res.json({ user: toCustomerUserDto(refreshed) });
  });

  app.patch('/api/auth/password', requireCustomerSession, (req: AuthenticatedRequest, res) => {
    const user = req.customerUser!;
    const currentPassword = typeof req.body?.currentPassword === 'string' ? req.body.currentPassword : '';
    const newPassword = typeof req.body?.newPassword === 'string' ? req.body.newPassword : '';

    if (!verifyPassword(currentPassword, user.password_salt, user.password_hash)) {
      res.status(401).json({ error: 'Current password is incorrect.' });
      return;
    }
    if (newPassword.length < 8 || newPassword.length > 128) {
      res.status(400).json({ error: 'New password must be between 8 and 128 characters.' });
      return;
    }

    const { salt, hash } = hashPassword(newPassword);
    const now = new Date().toISOString();
    db.prepare('UPDATE customers SET password_salt = ?, password_hash = ?, updated_at = ? WHERE id = ?').run(
      salt,
      hash,
      now,
      user.id,
    );
    const nextVer = bumpCustomerTokenVersion(user.id);
    createCustomerNotification(
      user.id,
      'account',
      'Account Password Updated',
      'Your password was changed and previous sessions were revoked.',
      '/account',
    );

    const refreshed = db.prepare('SELECT * FROM customers WHERE id = ?').get(user.id) as unknown as CustomerRow;
    const nextToken = signSessionToken({
      sub: refreshed.id,
      email: refreshed.email,
      role: 'customer',
      ver: String(nextVer),
      exp: Date.now() + 1000 * 60 * 60 * 12,
    });

    res.json({ token: nextToken, user: toCustomerUserDto(refreshed), message: 'Password updated and old sessions revoked.' });
  });

  app.post('/api/auth/email/request-verification', requireCustomerSession, async (req: AuthenticatedRequest, res) => {
    const user = req.customerUser!;
    if (Number(user.email_verified ?? 0) === 1) {
      res.json({ alreadyVerified: true, message: 'Email address is already verified.' });
      return;
    }
    if (!getEmailDeliveryConfig().configured) {
      res.status(503).json({
        error: 'Email delivery gateway (EMAIL_WEBHOOK_URL) is not configured on the server.',
        emailVerificationConfigured: false,
      });
      return;
    }

    const { rawToken, expiresAt } = createVerificationTokenRecord(user.id, user.email, 'email_verify', 60);
    const baseUrl = (process.env.APP_URL || `${req.protocol}://${req.get('host') || 'localhost:3000'}`).replace(/\/+$/, '');
    const actionUrl = `${baseUrl}/verify-email?token=${encodeURIComponent(rawToken)}`;
    const sent = await sendTransactionalEmail({
      to: user.email,
      subject: 'Verify your ZA-SA E-COMMERCE email address',
      text: `Confirm your email address at ${actionUrl} (expires ${expiresAt}).`,
      purpose: 'email_verify',
      actionUrl,
      token: rawToken,
    });
    if (!sent.ok) {
      res.status(sent.configured ? 502 : 503).json({ error: sent.error, emailVerificationConfigured: sent.configured });
      return;
    }

    res.json({ sent: true, expiresAt, message: 'Verification email dispatched via configured server mail gateway.' });
  });

  app.post('/api/auth/email/verify', (req, res) => {
    const rawToken = sanitizeString(req.body?.token, 128);
    if (!rawToken) {
      res.status(400).json({ error: 'Verification token is required.' });
      return;
    }
    const consumed = consumeVerificationTokenRecord(rawToken, 'email_verify');
    if ('error' in consumed) {
      res.status(400).json({ error: consumed.error });
      return;
    }
    markCustomerEmailVerified(consumed.customerId);
    res.json({ verified: true, email: consumed.email, message: 'Email address verified successfully.' });
  });

  app.post('/api/auth/otp/request', requireCustomerSession, async (req: AuthenticatedRequest, res) => {
    const user = req.customerUser!;
    const phone = sanitizeString(req.body?.phone, 24) || user.phone;
    const digits = phone.replace(/\D/g, '');
    if (digits.length < 8 || digits.length > 15) {
      res.status(400).json({ error: 'Please provide a valid phone number (8 to 15 digits).' });
      return;
    }
    if (!getSmsDeliveryConfig().configured) {
      res.status(503).json({
        error: 'Optional Mobile OTP gateway (SMS_WEBHOOK_URL) is not configured on the server.',
        mobileOtpConfigured: false,
      });
      return;
    }

    const { otpCode, expiresAt } = createOtpChallengeRecord(user.id, phone);
    const sent = await sendTransactionalSmsOtp({
      to: phone,
      message: `Your ZA-SA E-COMMERCE verification code is ${otpCode}. Valid for 10 minutes.`,
      otpCode,
      purpose: 'phone_verify',
    });
    if (!sent.ok) {
      res.status(sent.configured ? 502 : 503).json({ error: sent.error, mobileOtpConfigured: sent.configured });
      return;
    }

    res.json({ sent: true, expiresAt, phone, message: 'Mobile OTP dispatched via configured SMS gateway.' });
  });

  app.post('/api/auth/otp/verify', requireCustomerSession, (req: AuthenticatedRequest, res) => {
    const user = req.customerUser!;
    const phone = sanitizeString(req.body?.phone, 24) || user.phone;
    const otp = sanitizeString(req.body?.otp, 12);
    if (!phone || !otp) {
      res.status(400).json({ error: 'Phone number and 6-digit OTP code are required.' });
      return;
    }
    const outcome = verifyOtpChallengeRecord(user.id, phone, otp);
    if (!outcome.ok) {
      res.status(400).json({ error: outcome.error });
      return;
    }
    const refreshed = db.prepare('SELECT * FROM customers WHERE id = ?').get(user.id) as unknown as CustomerRow;
    res.json({ verified: true, user: toCustomerUserDto(refreshed), message: 'Mobile number verified.' });
  });

  app.post('/api/auth/forgot-password', async (req, res) => {
    const email = sanitizeString(req.body?.email, 160).toLowerCase();
    if (!isValidEmail(email)) {
      res.status(400).json({ error: 'Please provide a valid email address.' });
      return;
    }
    if (!getEmailDeliveryConfig().configured) {
      res.status(503).json({
        error: 'Password reset email delivery (EMAIL_WEBHOOK_URL) is not configured on the server.',
        emailVerificationConfigured: false,
      });
      return;
    }

    const user = db.prepare('SELECT * FROM customers WHERE email = ?').get(email) as CustomerRow | undefined;
    if (user && user.status !== 'suspended') {
      const { rawToken, expiresAt } = createVerificationTokenRecord(user.id, user.email, 'password_reset', 30);
      const baseUrl = (process.env.APP_URL || `${req.protocol}://${req.get('host') || 'localhost:3000'}`).replace(/\/+$/, '');
      const actionUrl = `${baseUrl}/reset-password?token=${encodeURIComponent(rawToken)}`;
      const sent = await sendTransactionalEmail({
        to: user.email,
        subject: 'Reset your ZA-SA E-COMMERCE password',
        text: `Reset your password via ${actionUrl} (expires ${expiresAt}).`,
        purpose: 'password_reset',
        actionUrl,
        token: rawToken,
      });
      if (!sent.ok) {
        res.status(sent.configured ? 502 : 503).json({ error: sent.error, emailVerificationConfigured: sent.configured });
        return;
      }
    }

    res.json({
      sent: true,
      message: 'If an active customer account exists for this email, a password reset link has been dispatched.',
    });
  });

  app.post('/api/auth/reset-password', (req, res) => {
    const rawToken = sanitizeString(req.body?.token, 128);
    const newPassword = typeof req.body?.newPassword === 'string' ? req.body.newPassword : '';
    if (!rawToken) {
      res.status(400).json({ error: 'Password reset token is required.' });
      return;
    }
    if (newPassword.length < 8 || newPassword.length > 128) {
      res.status(400).json({ error: 'New password must be between 8 and 128 characters.' });
      return;
    }

    const consumed = consumeVerificationTokenRecord(rawToken, 'password_reset');
    if ('error' in consumed) {
      res.status(400).json({ error: consumed.error });
      return;
    }

    const { salt, hash } = hashPassword(newPassword);
    const now = new Date().toISOString();
    db.prepare('UPDATE customers SET password_salt = ?, password_hash = ?, updated_at = ? WHERE id = ?').run(
      salt,
      hash,
      now,
      consumed.customerId,
    );
    bumpCustomerTokenVersion(consumed.customerId);
    createCustomerNotification(
      consumed.customerId,
      'account',
      'Password Reset Completed',
      'Your password was reset successfully and prior sessions were revoked.',
      '/login',
    );

    res.json({ reset: true, message: 'Password updated. Sign in with your new credentials.' });
  });

  app.post('/api/auth/addresses', requireCustomerSession, (req: AuthenticatedRequest, res) => {
    const user = req.customerUser!;
    const label = sanitizeString(req.body?.label, 30) || 'Home';
    const recipient = sanitizeString(req.body?.recipient, 80) || user.full_name;
    const phone = sanitizeString(req.body?.phone, 24) || user.phone;
    const line1 = sanitizeString(req.body?.line1, 160);
    const line2 = sanitizeString(req.body?.line2, 160);
    const city = sanitizeString(req.body?.city, 60);
    const state = sanitizeString(req.body?.state, 60);
    const postalCode = sanitizeString(req.body?.postalCode, 16);
    const isDefault = req.body?.isDefault === true;

    if (!line1 || !city || !state || !postalCode) {
      res.status(400).json({ error: 'Street address, city, state, and postal code are required.' });
      return;
    }

    const result = addOrUpdateCustomerAddress(user.id, {
      label,
      recipient,
      phone,
      line1,
      line2,
      city,
      state,
      postalCode,
      isDefault,
    });
    res.status(201).json({ addresses: result.addresses });
  });

  app.patch('/api/auth/addresses/:id', requireCustomerSession, (req: AuthenticatedRequest, res) => {
    const user = req.customerUser!;
    const addrId = sanitizeString(req.params.id, 40);
    const label = sanitizeString(req.body?.label, 30) || 'Home';
    const recipient = sanitizeString(req.body?.recipient, 80) || user.full_name;
    const phone = sanitizeString(req.body?.phone, 24) || user.phone;
    const line1 = sanitizeString(req.body?.line1, 160);
    const line2 = sanitizeString(req.body?.line2, 160);
    const city = sanitizeString(req.body?.city, 60);
    const state = sanitizeString(req.body?.state, 60);
    const postalCode = sanitizeString(req.body?.postalCode, 16);
    const isDefault = req.body?.isDefault === true;

    if (!line1 || !city || !state || !postalCode) {
      res.status(400).json({ error: 'Street address, city, state, and postal code are required.' });
      return;
    }

    const result = addOrUpdateCustomerAddress(user.id, {
      id: addrId,
      label,
      recipient,
      phone,
      line1,
      line2,
      city,
      state,
      postalCode,
      isDefault,
    });
    if (result.error) {
      res.status(404).json({ error: result.error });
      return;
    }
    res.json({ addresses: result.addresses });
  });

  app.post('/api/auth/addresses/:id/default', requireCustomerSession, (req: AuthenticatedRequest, res) => {
    const user = req.customerUser!;
    const addrId = sanitizeString(req.params.id, 40);
    const ok = setDefaultCustomerAddress(user.id, addrId);
    if (!ok) {
      res.status(404).json({ error: 'Saved address not found.' });
      return;
    }
    res.json({ addresses: getCustomerAddressesList(user.id) });
  });

  app.delete('/api/auth/addresses/:id', requireCustomerSession, (req: AuthenticatedRequest, res) => {
    const user = req.customerUser!;
    const addrId = sanitizeString(req.params.id, 40);
    const removed = deleteCustomerAddress(user.id, addrId);
    if (!removed) {
      res.status(404).json({ error: 'Saved address not found.' });
      return;
    }
    res.json({ addresses: getCustomerAddressesList(user.id) });
  });

  // Persistent Wishlist & Recently Viewed APIs
  app.get('/api/wishlist', requireCustomerSession, (req: AuthenticatedRequest, res) => {
    res.json({ productIds: getCustomerWishlistIds(req.customerUser!.id) });
  });

  app.post('/api/wishlist/sync', requireCustomerSession, (req: AuthenticatedRequest, res) => {
    const rawIds = Array.isArray(req.body?.productIds) ? req.body.productIds : [];
    const cleanIds = rawIds.map((id: unknown) => sanitizeString(id, 80)).filter(Boolean);
    res.json({ productIds: syncCustomerWishlist(req.customerUser!.id, cleanIds) });
  });

  app.put('/api/wishlist/:productId', requireCustomerSession, (req: AuthenticatedRequest, res) => {
    const productId = sanitizeString(req.params.productId, 80);
    const result = addWishlistItem(req.customerUser!.id, productId);
    if (result.error) {
      res.status(404).json({ error: result.error, productIds: result.productIds });
      return;
    }
    res.json({ productIds: result.productIds });
  });

  app.delete('/api/wishlist/:productId', requireCustomerSession, (req: AuthenticatedRequest, res) => {
    const productId = sanitizeString(req.params.productId, 80);
    res.json({ productIds: removeWishlistItem(req.customerUser!.id, productId) });
  });

  app.post('/api/wishlist/:productId/move-to-cart', requireCustomerSession, (req: AuthenticatedRequest, res) => {
    const productId = sanitizeString(req.params.productId, 80);
    const selectedVariant = sanitizeString(req.body?.selectedVariant, 80);
    const result = moveWishlistItemToCartTx(req.customerUser!.id, productId, selectedVariant || undefined);
    if (result.error) {
      res.status(400).json({ error: result.error, items: result.items, productIds: result.wishlistIds });
      return;
    }
    res.json({ items: result.items, productIds: result.wishlistIds });
  });

  app.get('/api/recently-viewed', requireCustomerSession, (req: AuthenticatedRequest, res) => {
    res.json({ productIds: getRecentlyViewedIds(req.customerUser!.id) });
  });

  app.post('/api/recently-viewed/sync', requireCustomerSession, (req: AuthenticatedRequest, res) => {
    const rawIds = Array.isArray(req.body?.productIds) ? req.body.productIds : [];
    const cleanIds = rawIds.map((id: unknown) => sanitizeString(id, 80)).filter(Boolean);
    res.json({ productIds: syncRecentlyViewed(req.customerUser!.id, cleanIds) });
  });

  app.put('/api/recently-viewed/:productId', requireCustomerSession, (req: AuthenticatedRequest, res) => {
    const productId = sanitizeString(req.params.productId, 80);
    res.json({ productIds: recordRecentlyViewedItem(req.customerUser!.id, productId) });
  });

  app.delete('/api/recently-viewed/:productId', requireCustomerSession, (req: AuthenticatedRequest, res) => {
    const productId = sanitizeString(req.params.productId, 80);
    res.json({ productIds: removeRecentlyViewedItem(req.customerUser!.id, productId) });
  });

  // Product Reviews & Verified Purchase Ratings
  app.get('/api/products/:id/reviews', (req, res) => {
    const productId = sanitizeString(req.params.id, 80);
    const viewer = getOptionalCustomerUser(req);
    res.json(listProductReviewsPublic(productId, viewer?.id));
  });

  app.post('/api/products/:id/reviews', requireCustomerSession, (req: AuthenticatedRequest, res) => {
    const productId = sanitizeString(req.params.id, 80);
    const rating = Number(req.body?.rating);
    const title = sanitizeString(req.body?.title, 120);
    const comment = sanitizeString(req.body?.comment, 1500);

    if (!Number.isInteger(rating) || rating < 1 || rating > 5) {
      res.status(400).json({ error: 'Rating must be an integer between 1 and 5.' });
      return;
    }
    if (title.length < 3 || comment.length < 5) {
      res.status(400).json({ error: 'Review title (3+ chars) and detailed comment (5+ chars) are required.' });
      return;
    }

    const result = upsertCustomerProductReview({
      productId,
      customerId: req.customerUser!.id,
      customerName: req.customerUser!.full_name,
      rating,
      title,
      comment,
    });
    if (result.error) {
      res.status(404).json({ error: result.error });
      return;
    }
    res.status(201).json({
      review: result.review,
      ...listProductReviewsPublic(productId, req.customerUser!.id),
    });
  });

  app.patch('/api/reviews/:reviewId', requireCustomerSession, (req: AuthenticatedRequest, res) => {
    const reviewId = sanitizeString(req.params.reviewId, 40);
    const rating = req.body?.rating !== undefined ? Number(req.body.rating) : undefined;
    const title = req.body?.title !== undefined ? sanitizeString(req.body.title, 120) : undefined;
    const comment = req.body?.comment !== undefined ? sanitizeString(req.body.comment, 1500) : undefined;

    if (rating !== undefined && (!Number.isInteger(rating) || rating < 1 || rating > 5)) {
      res.status(400).json({ error: 'Rating must be between 1 and 5.' });
      return;
    }
    if (title !== undefined && title.length < 3) {
      res.status(400).json({ error: 'Review title must be at least 3 characters.' });
      return;
    }
    if (comment !== undefined && comment.length < 5) {
      res.status(400).json({ error: 'Review comment must be at least 5 characters.' });
      return;
    }

    const result = updateCustomerOwnReview(req.customerUser!.id, reviewId, { rating, title, comment });
    if (result.code === 'NOT_FOUND') {
      res.status(404).json({ error: result.error });
      return;
    }
    if (result.code === 'FORBIDDEN') {
      res.status(403).json({ error: result.error });
      return;
    }
    res.json({ review: result.review });
  });

  app.delete('/api/reviews/:reviewId', requireCustomerSession, (req: AuthenticatedRequest, res) => {
    const reviewId = sanitizeString(req.params.reviewId, 40);
    const outcome = deleteCustomerOwnReview(req.customerUser!.id, reviewId);
    if (outcome.code === 'NOT_FOUND') {
      res.status(404).json({ error: 'Review not found.' });
      return;
    }
    if (outcome.code === 'FORBIDDEN') {
      res.status(403).json({ error: 'Forbidden: you can only delete your own review.' });
      return;
    }
    res.json({ deleted: true });
  });

  app.get('/api/reviews/my', requireCustomerSession, (req: AuthenticatedRequest, res) => {
    res.json({ reviews: listCustomerOwnReviews(req.customerUser!.id) });
  });

  // Public & Customer Coupons and Loyalty Rewards
  app.get('/api/coupons/available', (_req, res) => {
    res.json({ coupons: listAvailableCouponsPublic() });
  });

  app.post('/api/coupons/validate', (req, res) => {
    const rawItems = Array.isArray(req.body?.items) ? req.body.items : [];
    const code = sanitizeString(req.body?.code, 32).toUpperCase();
    if (!code) {
      res.status(400).json({ error: 'Enter a promotional coupon code.' });
      return;
    }
    if (rawItems.length === 0) {
      res.status(400).json({ error: 'Add items to your bag before applying a coupon code.' });
      return;
    }
    const authCust = getOptionalCustomerUser(req);
    const customerEmail = authCust?.email || sanitizeString(req.body?.customerEmail, 160).toLowerCase();
    const result = computeOrderPreview(rawItems, undefined, {
      couponCode: code,
      customerId: authCust?.id ?? null,
      customerEmail,
    });
    if ('error' in result) {
      res.status(400).json({ valid: false, error: result.error });
      return;
    }
    if (result.couponError) {
      res.status(400).json({ valid: false, code, discountAmount: 0, error: result.couponError });
      return;
    }
    res.json({
      valid: true,
      code: result.couponCode || code,
      discountAmount: result.couponDiscount || 0,
      couponTitle: result.couponTitle || '',
      preview: result,
    });
  });

  app.get('/api/rewards/my', requireCustomerSession, (req: AuthenticatedRequest, res) => {
    const customerId = req.customerUser!.id;
    res.json({
      summary: getCustomerRewardsSummary(customerId),
      transactions: listRewardTransactions(customerId),
      availableCoupons: listAvailableCouponsPublic(),
    });
  });

  // Customer Payment History, Notifications & Support Tickets
  app.get('/api/payments/my', requireCustomerSession, (req: AuthenticatedRequest, res) => {
    res.json({ payments: listCustomerPayments(req.customerUser!.id) });
  });

  app.get('/api/notifications', requireCustomerSession, (req: AuthenticatedRequest, res) => {
    res.json(listCustomerNotifications(req.customerUser!.id));
  });

  app.patch('/api/notifications/:id/read', requireCustomerSession, (req: AuthenticatedRequest, res) => {
    const notifId = sanitizeString(req.params.id, 40);
    const updated = markCustomerNotificationRead(req.customerUser!.id, notifId);
    if (!updated) {
      res.status(404).json({ error: 'Notification not found.' });
      return;
    }
    res.json(listCustomerNotifications(req.customerUser!.id));
  });

  app.post('/api/notifications/read-all', requireCustomerSession, (req: AuthenticatedRequest, res) => {
    markAllCustomerNotificationsRead(req.customerUser!.id);
    res.json(listCustomerNotifications(req.customerUser!.id));
  });

  app.get('/api/support/tickets', requireCustomerSession, (req: AuthenticatedRequest, res) => {
    res.json({ tickets: listCustomerSupportTickets(req.customerUser!.id) });
  });

  app.post('/api/support/tickets', requireCustomerSession, (req: AuthenticatedRequest, res) => {
    const user = req.customerUser!;
    const validCategories: SupportTicketCategory[] = [
      'order',
      'payment',
      'refund',
      'product',
      'account',
      'seller',
      'other',
    ];
    const validPriorities: SupportTicketPriority[] = ['normal', 'high', 'urgent'];
    const category = validCategories.includes(req.body?.category)
      ? (req.body.category as SupportTicketCategory)
      : 'other';
    const priority = validPriorities.includes(req.body?.priority)
      ? (req.body.priority as SupportTicketPriority)
      : 'normal';
    const subject = sanitizeString(req.body?.subject, 140);
    const message = sanitizeString(req.body?.message, 2000);
    const orderId = sanitizeString(req.body?.orderId, 40);

    if (subject.length < 4 || message.length < 10) {
      res.status(400).json({ error: 'Ticket subject (4+ chars) and message details (10+ chars) are required.' });
      return;
    }

    const result = createSupportTicket({
      customerId: user.id,
      customerName: user.full_name,
      customerEmail: user.email,
      orderId,
      category,
      subject,
      priority,
      message,
    });
    if (result.error) {
      res.status(403).json({ error: result.error });
      return;
    }
    res.status(201).json({ ticket: result.ticket });
  });

  app.get('/api/support/tickets/:id', requireCustomerSession, (req: AuthenticatedRequest, res) => {
    const ticketId = sanitizeString(req.params.id, 40);
    const result = getCustomerSupportTicketById(req.customerUser!.id, ticketId);
    if (result.code === 'NOT_FOUND') {
      res.status(404).json({ error: 'Support ticket not found.' });
      return;
    }
    if (result.code === 'FORBIDDEN') {
      res.status(403).json({ error: 'Forbidden: access denied for this support ticket.' });
      return;
    }
    res.json({ ticket: result.ticket });
  });

  app.post('/api/support/tickets/:id/reply', requireCustomerSession, (req: AuthenticatedRequest, res) => {
    const ticketId = sanitizeString(req.params.id, 40);
    const message = sanitizeString(req.body?.message, 2000);
    if (message.length < 2) {
      res.status(400).json({ error: 'Reply message cannot be empty.' });
      return;
    }
    const result = appendCustomerSupportReply(
      req.customerUser!.id,
      req.customerUser!.full_name,
      ticketId,
      message,
    );
    if (result.code === 'NOT_FOUND') {
      res.status(404).json({ error: result.error });
      return;
    }
    if (result.code === 'FORBIDDEN') {
      res.status(403).json({ error: result.error });
      return;
    }
    if (result.error) {
      res.status(400).json({ error: result.error });
      return;
    }
    res.json({ ticket: result.ticket });
  });

  // Persistent Customer Cart APIs
  app.get('/api/cart', requireCustomerSession, (req: AuthenticatedRequest, res) => {
    res.json({ items: getCustomerCart(req.customerUser!.id) });
  });

  app.put('/api/cart/items', requireCustomerSession, (req: AuthenticatedRequest, res) => {
    const productId = sanitizeString(req.body?.productId, 80);
    const selectedVariant = sanitizeString(req.body?.selectedVariant, 80) || 'Standard';
    const quantity = Number(req.body?.quantity);
    if (!productId || !Number.isFinite(quantity)) {
      res.status(400).json({ error: 'productId and numeric quantity are required.' });
      return;
    }
    const result = upsertCustomerCartItem(req.customerUser!.id, productId, selectedVariant, quantity);
    if (result.error) {
      res.status(400).json({ error: result.error, items: result.items });
      return;
    }
    res.json({ items: result.items });
  });

  app.post('/api/cart/sync', requireCustomerSession, (req: AuthenticatedRequest, res) => {
    const rawItems = Array.isArray(req.body?.items) ? req.body.items : [];
    const normalized = rawItems
      .map((entry: unknown) => {
        const e = entry as Record<string, unknown>;
        return {
          productId: sanitizeString(e?.productId, 80),
          selectedVariant: sanitizeString(e?.selectedVariant, 80) || 'Standard',
          quantity: Number(e?.quantity),
        };
      })
      .filter((i: { productId: string; quantity: number }) => Boolean(i.productId) && Number.isFinite(i.quantity));

    const items = mergeCustomerCart(req.customerUser!.id, normalized);
    res.json({ items });
  });

  app.delete('/api/cart/items/:productId', requireCustomerSession, (req: AuthenticatedRequest, res) => {
    const productId = sanitizeString(req.params.productId, 80);
    const selectedVariant = sanitizeString(req.query.variant, 80);
    if (selectedVariant) {
      const result = upsertCustomerCartItem(req.customerUser!.id, productId, selectedVariant, 0);
      res.json({ items: result.items });
      return;
    }
    db.prepare('DELETE FROM cart_items WHERE customer_id = ? AND product_id = ?').run(
      req.customerUser!.id,
      productId,
    );
    res.json({ items: getCustomerCart(req.customerUser!.id) });
  });

  app.delete('/api/cart', requireCustomerSession, (req: AuthenticatedRequest, res) => {
    clearCustomerCart(req.customerUser!.id);
    res.json({ items: [] });
  });

  // Seller Registration Application & Phase 3 Seller Authentication (Persistent SQLite)
  app.post('/api/sellers/apply', (req, res) => {
    const businessName = sanitizeString(req.body?.businessName, 120);
    const legalName = sanitizeString(req.body?.legalName, 120);
    const ownerName = sanitizeString(req.body?.ownerName, 100);
    const email = sanitizeString(req.body?.email, 160).toLowerCase();
    const phone = sanitizeString(req.body?.phone, 24);
    const city = sanitizeString(req.body?.city, 80);
    const primaryCategory = sanitizeString(req.body?.primaryCategory, 40) || 'electronics';
    const preferredFulfillment: FulfillmentMode =
      req.body?.preferredFulfillment === 'seller_managed' ? 'seller_managed' : 'zasa_managed';
    const taxId = sanitizeString(req.body?.taxId, 40);
    const description = sanitizeString(req.body?.description, 600);
    const password = typeof req.body?.password === 'string' ? req.body.password : '';
    const commissionAccepted = req.body?.commissionAccepted === true;

    if (businessName.length < 2 || ownerName.length < 2 || !city) {
      res.status(400).json({ error: 'Business name, owner name, and city are required.' });
      return;
    }
    if (!isValidEmail(email)) {
      res.status(400).json({ error: 'A valid business email address is required.' });
      return;
    }
    if (password && (password.length < 8 || password.length > 128)) {
      res.status(400).json({ error: 'Seller account password must be 8 to 128 characters.' });
      return;
    }
    if (!commissionAccepted) {
      res.status(400).json({ error: 'Please acknowledge the configurable default platform commission policy.' });
      return;
    }
    if (getSellerRowByEmail(email)) {
      res.status(409).json({ error: 'A seller account or application with this email already exists.' });
      return;
    }

    const seller = createSellerApplication({
      businessName,
      legalName: legalName || businessName,
      ownerName,
      email,
      phone,
      city,
      primaryCategory,
      preferredFulfillment,
      taxId,
      description,
      password: password || undefined,
    });

    recordAuditLog(email, 'SELLER_APPLY', 'seller', seller.id, `store=${seller.storeName}`);

    const application = {
      applicationId: seller.id,
      businessName: seller.storeName,
      preferredFulfillment: seller.primaryFulfillment,
      commissionRate: seller.effectiveCommissionRate,
      status: seller.approvalStatus,
      submittedAt: seller.createdAt,
    };

    if (password) {
      const sellerRow = getSellerRowById(seller.id)!;
      const token = signSessionToken({
        sub: sellerRow.id,
        email: sellerRow.email,
        role: 'seller',
        ver: sellerRow.password_hash.slice(0, 16),
        exp: Date.now() + 1000 * 60 * 60 * 12,
      });
      res.status(201).json({
        token,
        seller: toSellerAuthProfile(sellerRow),
        application,
        message: 'Seller application registered and queued for Super Admin approval.',
      });
      return;
    }

    res.status(201).json({
      application,
      message: 'Seller application persisted and queued for Super Admin approval.',
    });
  });

  app.post('/api/sellers/register', (req, res) => {
    const businessName = sanitizeString(req.body?.businessName, 120);
    const legalName = sanitizeString(req.body?.legalName, 120);
    const ownerName = sanitizeString(req.body?.ownerName, 100);
    const email = sanitizeString(req.body?.email, 160).toLowerCase();
    const phone = sanitizeString(req.body?.phone, 24);
    const city = sanitizeString(req.body?.city, 80);
    const primaryCategory = sanitizeString(req.body?.primaryCategory, 40) || 'electronics';
    const preferredFulfillment: FulfillmentMode =
      req.body?.preferredFulfillment === 'seller_managed' ? 'seller_managed' : 'zasa_managed';
    const taxId = sanitizeString(req.body?.taxId, 40);
    const description = sanitizeString(req.body?.description, 600);
    const password = typeof req.body?.password === 'string' ? req.body.password : '';
    const commissionAccepted = req.body?.commissionAccepted === true;

    if (businessName.length < 2 || ownerName.length < 2 || !city) {
      res.status(400).json({ error: 'Business name, owner name, and city are required.' });
      return;
    }
    if (!isValidEmail(email)) {
      res.status(400).json({ error: 'A valid business email address is required.' });
      return;
    }
    if (password.length < 8 || password.length > 128) {
      res.status(400).json({ error: 'Seller password must be between 8 and 128 characters.' });
      return;
    }
    if (!commissionAccepted) {
      res.status(400).json({ error: 'Please acknowledge the configurable default platform commission policy.' });
      return;
    }
    if (getSellerRowByEmail(email)) {
      res.status(409).json({ error: 'A seller account with this business email already exists.' });
      return;
    }

    const created = createSellerApplication({
      businessName,
      legalName: legalName || businessName,
      ownerName,
      email,
      phone,
      city,
      primaryCategory,
      preferredFulfillment,
      taxId,
      description,
      password,
    });
    const sellerRow = getSellerRowById(created.id)!;
    const token = signSessionToken({
      sub: sellerRow.id,
      email: sellerRow.email,
      role: 'seller',
      ver: sellerRow.password_hash.slice(0, 16),
      exp: Date.now() + 1000 * 60 * 60 * 12,
    });

    recordAuditLog(email, 'SELLER_REGISTER', 'seller', sellerRow.id, `store=${sellerRow.store_name}`);

    res.status(201).json({
      token,
      seller: toSellerAuthProfile(sellerRow),
      application: {
        applicationId: created.id,
        businessName: created.storeName,
        preferredFulfillment: created.primaryFulfillment,
        commissionRate: created.effectiveCommissionRate,
        status: created.approvalStatus,
        submittedAt: created.createdAt,
      },
      message: 'Seller account created. Status is pending_approval until Super Admin activates your store.',
    });
  });

  app.post('/api/sellers/auth/login', (req, res) => {
    const email = sanitizeString(req.body?.email, 160).toLowerCase();
    const password = typeof req.body?.password === 'string' ? req.body.password : '';

    if (!isValidEmail(email) || !password) {
      res.status(400).json({ error: 'Valid business email and password are required.' });
      return;
    }

    const sellerRow = getSellerRowByEmail(email);
    if (!sellerRow) {
      res.status(401).json({ error: 'Invalid seller email or password.' });
      return;
    }
    if (!sellerRow.password_salt || !sellerRow.password_hash) {
      res.status(403).json({
        error:
          'This demo merchant profile has no portal password configured. Register a new Seller Partner account at /seller-register.',
      });
      return;
    }
    if (!verifyPassword(password, sellerRow.password_salt, sellerRow.password_hash)) {
      res.status(401).json({ error: 'Invalid seller email or password.' });
      return;
    }
    if (sellerRow.approval_status === 'suspended') {
      res.status(403).json({ error: 'This seller store has been suspended by Super Admin.' });
      return;
    }

    const token = signSessionToken({
      sub: sellerRow.id,
      email: sellerRow.email,
      role: 'seller',
      ver: sellerRow.password_hash.slice(0, 16),
      exp: Date.now() + 1000 * 60 * 60 * 12,
    });
    recordAuditLog(sellerRow.email, 'SELLER_LOGIN', 'seller', sellerRow.id, `status=${sellerRow.approval_status}`);

    res.json({
      token,
      seller: toSellerAuthProfile(sellerRow),
    });
  });

  app.get('/api/sellers/applications/:id', (req, res) => {
    const id = sanitizeString(req.params.id, 40);
    const seller = getAdminSellerById(id) || getAdminSellerById(id.toUpperCase());
    if (!seller) {
      res.status(404).json({ error: 'Application reference not found.' });
      return;
    }
    res.json({
      applicationId: seller.id,
      businessName: seller.storeName,
      preferredFulfillment: seller.primaryFulfillment,
      commissionRate: seller.effectiveCommissionRate,
      status: seller.approvalStatus,
      submittedAt: seller.createdAt,
    });
  });

  // Multi-Seller Order Split Preview, Transactional Checkout, Payment Gate, Orders & Returns
  app.post('/api/orders/preview', (req, res) => {
    const rawItems = Array.isArray(req.body?.items) ? req.body.items : [];
    if (rawItems.length === 0) {
      res.status(400).json({ error: 'Cart is empty.' });
      return;
    }
    const authCust = getOptionalCustomerUser(req);
    const override =
      typeof req.body?.commissionRateOverride === 'number' ? req.body.commissionRateOverride : undefined;
    const couponCode = sanitizeString(req.body?.couponCode, 32).toUpperCase();
    const redeemPoints = Math.max(0, Math.floor(Number(req.body?.redeemPoints || 0)));
    const customerEmail = authCust?.email || sanitizeString(req.body?.customerEmail, 160).toLowerCase();

    const result = computeOrderPreview(rawItems, override, {
      couponCode,
      redeemPoints: authCust ? redeemPoints : 0,
      customerId: authCust?.id ?? null,
      customerEmail,
    });
    if ('error' in result) {
      const status = result.stockErrors && result.stockErrors.length > 0 ? 409 : 400;
      res.status(status).json(result);
      return;
    }
    res.json({ preview: result });
  });

  app.post('/api/orders', (req, res) => {
    if (containsProhibitedPaymentFields(req.body)) {
      res.status(400).json({
        error:
          'Raw payment card numbers, PAN, expiry, or CVV fields are prohibited and never accepted or stored by this server.',
      });
      return;
    }

    const authCust = getOptionalCustomerUser(req);
    if (authCust && authCust.status === 'suspended') {
      res.status(403).json({ error: 'This customer account is currently suspended and cannot place orders.' });
      return;
    }

    const rawItems = Array.isArray(req.body?.items) ? req.body.items : [];
    const addressId = sanitizeString(req.body?.addressId, 40);
    const couponCode = sanitizeString(req.body?.couponCode, 32).toUpperCase();
    const redeemPoints = Math.max(0, Math.floor(Number(req.body?.redeemPoints || 0)));

    if (redeemPoints > 0 && !authCust) {
      res.status(401).json({ error: 'Please sign in to redeem ZA-SA loyalty reward points.' });
      return;
    }

    let customerName = sanitizeString(req.body?.customerName, 100);
    let customerEmail = sanitizeString(req.body?.customerEmail, 160).toLowerCase();
    let shippingCity = sanitizeString(req.body?.shippingCity, 80);
    let shippingAddress = sanitizeString(req.body?.shippingAddress, 240);
    let shippingPhone = sanitizeString(req.body?.shippingPhone, 24);
    let shippingPostalCode = sanitizeString(req.body?.shippingPostalCode, 16);

    if (authCust) {
      if (!customerName) customerName = authCust.full_name;
      if (!customerEmail) customerEmail = authCust.email;
      if (!shippingPhone) shippingPhone = authCust.phone;
      if (addressId) {
        const savedAddr = db
          .prepare('SELECT * FROM customer_addresses WHERE id = ? AND customer_id = ?')
          .get(addressId, authCust.id) as
          | {
              recipient: string;
              line1: string;
              city: string;
              state: string;
              postal_code: string;
            }
          | undefined;
        if (!savedAddr) {
          res.status(404).json({ error: 'Selected delivery address was not found for your account.' });
          return;
        }
        customerName = savedAddr.recipient || customerName;
        shippingCity = `${savedAddr.city}, ${savedAddr.state}`;
        shippingAddress = `${savedAddr.line1}, ${savedAddr.city}, ${savedAddr.state} ${savedAddr.postal_code}`;
        shippingPostalCode = savedAddr.postal_code;
      }
    }

    if (
      rawItems.length === 0 ||
      customerName.length < 2 ||
      !isValidEmail(customerEmail) ||
      !shippingCity ||
      !shippingAddress
    ) {
      res.status(400).json({ error: 'Cart items, valid customer name/email, city, and delivery address are required.' });
      return;
    }

    let resolvedCustomerId = authCust?.id ?? null;
    if (!resolvedCustomerId) {
      const matchedCust = db.prepare('SELECT id, status FROM customers WHERE email = ?').get(customerEmail) as
        | { id: string; status: string }
        | undefined;
      if (matchedCust && matchedCust.status === 'suspended') {
        res.status(403).json({ error: 'This customer account is currently suspended and cannot place orders.' });
        return;
      }
      resolvedCustomerId = matchedCust?.id ?? null;
    }

    const paymentMethodOption: PaymentMethodOption =
      req.body?.paymentMethod === 'cod_scheduled'
        ? 'cod_scheduled'
        : req.body?.paymentMethod === 'razorpay'
          ? 'razorpay'
          : 'pending_gateway';
    const idempotencyKeyRaw = sanitizeString(req.body?.idempotencyKey, 80);
    const idempotencyKey = idempotencyKeyRaw.length >= 6 ? idempotencyKeyRaw : null;

    const txResult = createMultiSellerOrderTransactional({
      items: rawItems,
      customerId: resolvedCustomerId,
      customerName,
      customerEmail,
      shippingCity,
      shippingAddress,
      shippingPhone,
      shippingPostalCode,
      paymentMethodOption,
      idempotencyKey,
      clearCartForCustomerId: authCust?.id ?? null,
      couponCode,
      redeemPoints,
    });

    if (txResult.error || !txResult.order) {
      const status =
        txResult.code === 'OUT_OF_STOCK' || txResult.code === 'IDEMPOTENCY_CONFLICT' ? 409 : 400;
      res.status(status).json({ error: txResult.error || 'Could not place order.' });
      return;
    }

    res.status(txResult.duplicate ? 200 : 201).json({
      orderId: txResult.order.orderId,
      paymentState: txResult.order.paymentState,
      duplicate: Boolean(txResult.duplicate),
      order: txResult.order,
      message:
        txResult.order.paymentState === 'cod_scheduled'
          ? 'Multi-seller Cash on Delivery order confirmed. COD collection records scheduled.'
          : 'Order persisted in SQLite awaiting Razorpay payment capture.',
    });
  });

  app.post('/api/payments/razorpay/create-order', async (req, res) => {
    if (containsProhibitedPaymentFields(req.body)) {
      res.status(400).json({
        error:
          'Raw card numbers, PAN, expiry, or CVV fields are strictly prohibited and never accepted or stored by this server.',
      });
      return;
    }

    const cfg = getRazorpayConfig();
    if (!cfg.razorpayConfigured) {
      res.status(503).json({
        error:
          'Razorpay is not configured on the server. Configure RAZORPAY_KEY_ID and RAZORPAY_KEY_SECRET (use rzp_test_ keys for sandbox testing).',
        razorpayConfigured: false,
        razorpayMode: cfg.razorpayMode,
      });
      return;
    }
    if (cfg.razorpayMode === 'live_locked') {
      res.status(503).json({
        error:
          'Live Razorpay payments are safety-locked (RAZORPAY_LIVE_ENABLED=false). Pass all security checks or use rzp_test_ keys for testing.',
        razorpayConfigured: true,
        razorpayMode: 'live_locked',
      });
      return;
    }

    const authCust = getOptionalCustomerUser(req);
    if (authCust && authCust.status === 'suspended') {
      res.status(403).json({ error: 'This customer account is currently suspended and cannot initiate payments.' });
      return;
    }

    const requestedOrderId = sanitizeString(req.body?.orderId, 40);
    let targetOrderId = '';

    if (requestedOrderId) {
      const existing = getOrderAndPaymentByOrderId(requestedOrderId);
      if (!existing) {
        res.status(404).json({ error: 'Order not found.' });
        return;
      }
      if (existing.order.customerId && authCust?.id !== existing.order.customerId) {
        res.status(authCust ? 403 : 401).json({
          error: 'Authentication required for the customer account owning this order.',
        });
        return;
      }
      if (existing.order.orderStatus === 'cancelled') {
        res.status(409).json({ error: 'Cancelled orders cannot initiate Razorpay checkout.' });
        return;
      }
      if (
        existing.payment.status === 'captured' ||
        existing.payment.status === 'settled_to_seller' ||
        existing.payment.status === 'refunded'
      ) {
        res.status(409).json({
          error: `Order ${requestedOrderId} is already paid (${existing.payment.razorpayPaymentId || existing.payment.status}).`,
        });
        return;
      }
      if (existing.payment.paymentProvider === 'cod') {
        res.status(409).json({ error: 'Cash on Delivery orders cannot be converted after dispatch scheduling.' });
        return;
      }
      targetOrderId = existing.order.orderId;
    } else {
      const rawItems = Array.isArray(req.body?.items) ? req.body.items : [];
      const addressId = sanitizeString(req.body?.addressId, 40);

      let customerName = sanitizeString(req.body?.customerName, 100);
      let customerEmail = sanitizeString(req.body?.customerEmail, 160).toLowerCase();
      let shippingCity = sanitizeString(req.body?.shippingCity, 80);
      let shippingAddress = sanitizeString(req.body?.shippingAddress, 240);
      let shippingPhone = sanitizeString(req.body?.shippingPhone, 24);
      let shippingPostalCode = sanitizeString(req.body?.shippingPostalCode, 16);

      if (authCust) {
        if (!customerName) customerName = authCust.full_name;
        if (!customerEmail) customerEmail = authCust.email;
        if (!shippingPhone) shippingPhone = authCust.phone;
        if (addressId) {
          const savedAddr = db
            .prepare('SELECT * FROM customer_addresses WHERE id = ? AND customer_id = ?')
            .get(addressId, authCust.id) as
            | {
                recipient: string;
                line1: string;
                city: string;
                state: string;
                postal_code: string;
              }
            | undefined;
          if (!savedAddr) {
            res.status(404).json({ error: 'Selected delivery address was not found for your account.' });
            return;
          }
          customerName = savedAddr.recipient || customerName;
          shippingCity = `${savedAddr.city}, ${savedAddr.state}`;
          shippingAddress = `${savedAddr.line1}, ${savedAddr.city}, ${savedAddr.state} ${savedAddr.postal_code}`;
          shippingPostalCode = savedAddr.postal_code;
        }
      }

      if (
        rawItems.length === 0 ||
        customerName.length < 2 ||
        !isValidEmail(customerEmail) ||
        !shippingCity ||
        !shippingAddress
      ) {
        res.status(400).json({ error: 'Cart items, valid customer name/email, city, and delivery address are required.' });
        return;
      }

      let resolvedCustomerId = authCust?.id ?? null;
      if (!resolvedCustomerId) {
        const matchedCust = db.prepare('SELECT id, status FROM customers WHERE email = ?').get(customerEmail) as
          | { id: string; status: string }
          | undefined;
        if (matchedCust && matchedCust.status === 'suspended') {
          res.status(403).json({ error: 'This customer account is currently suspended.' });
          return;
        }
        resolvedCustomerId = matchedCust?.id ?? null;
      }

      const idempotencyKeyRaw = sanitizeString(req.body?.idempotencyKey, 80);
      const idempotencyKey = idempotencyKeyRaw.length >= 6 ? idempotencyKeyRaw : null;
      const couponCode = sanitizeString(req.body?.couponCode, 32).toUpperCase();
      const redeemPoints = Math.max(0, Math.floor(Number(req.body?.redeemPoints || 0)));

      if (redeemPoints > 0 && !authCust) {
        res.status(401).json({ error: 'Please sign in to redeem ZA-SA loyalty reward points.' });
        return;
      }

      const txResult = createMultiSellerOrderTransactional({
        items: rawItems,
        customerId: resolvedCustomerId,
        customerName,
        customerEmail,
        shippingCity,
        shippingAddress,
        shippingPhone,
        shippingPostalCode,
        paymentMethodOption: 'razorpay',
        idempotencyKey,
        clearCartForCustomerId: authCust?.id ?? null,
        couponCode,
        redeemPoints,
      });

      if (txResult.error || !txResult.order) {
        const status =
          txResult.code === 'OUT_OF_STOCK' || txResult.code === 'IDEMPOTENCY_CONFLICT' ? 409 : 400;
        res.status(status).json({ error: txResult.error || 'Could not initialize order for Razorpay.' });
        return;
      }
      targetOrderId = txResult.order.orderId;
    }

    const pair = getOrderAndPaymentByOrderId(targetOrderId)!;
    // Server-side INR total -> paise conversion (ignores any client amount field)
    const amountPaise = Math.round(pair.order.grandTotal * 100);
    if (amountPaise < 100) {
      res.status(400).json({ error: 'Minimum INR order amount for Razorpay is ₹1 (100 paise).' });
      return;
    }

    const rzpResp = await razorpayApiRequest<{
      id: string;
      amount: number;
      currency: string;
      receipt: string;
      status: string;
    }>('POST', '/orders', {
      amount: amountPaise,
      currency: 'INR',
      receipt: pair.order.orderId,
      payment_capture: 1,
      notes: {
        zasaOrderId: pair.order.orderId,
        customerEmail: pair.order.customerEmail,
      },
    });

    if (!rzpResp.ok) {
      res.status(rzpResp.status >= 400 && rzpResp.status < 600 ? rzpResp.status : 502).json({
        error: rzpResp.error,
        orderId: pair.order.orderId,
      });
      return;
    }

    if (Number(rzpResp.data.amount) !== amountPaise || String(rzpResp.data.currency).toUpperCase() !== 'INR') {
      res.status(502).json({ error: 'Razorpay returned mismatched INR order amount.' });
      return;
    }

    attachRazorpayOrderToPayment({
      orderId: pair.order.orderId,
      razorpayOrderId: rzpResp.data.id,
      amountPaise,
      currency: 'INR',
      customerId: pair.order.customerId,
      customerEmail: pair.order.customerEmail,
    });

    const refreshed = getOrderAndPaymentByOrderId(pair.order.orderId)!;
    res.status(201).json({
      orderId: refreshed.order.orderId,
      razorpayOrderId: rzpResp.data.id,
      amount: amountPaise,
      amountINR: refreshed.order.grandTotal,
      currency: 'INR',
      keyId: cfg.keyId,
      mode: cfg.razorpayMode,
      customerName: refreshed.order.customerName,
      customerEmail: refreshed.order.customerEmail,
      customerPhone: refreshed.order.shippingPhone,
      order: refreshed.order,
    });
  });

  app.post('/api/payments/razorpay/verify', async (req, res) => {
    if (containsProhibitedPaymentFields(req.body)) {
      res.status(400).json({
        error: 'Raw card numbers and CVV are strictly rejected. Never transmit raw cardholder data to this server.',
      });
      return;
    }

    const cfg = getRazorpayConfig();
    if (!cfg.razorpayConfigured || cfg.razorpayMode === 'live_locked') {
      res.status(503).json({
        error: 'Razorpay verification is disabled or locked on the server.',
        razorpayMode: cfg.razorpayMode,
      });
      return;
    }

    const orderId = sanitizeString(req.body?.orderId, 40);
    const razorpayOrderId = sanitizeString(req.body?.razorpay_order_id, 80);
    const razorpayPaymentId = sanitizeString(req.body?.razorpay_payment_id, 80);
    const razorpaySignature = sanitizeString(req.body?.razorpay_signature, 200);

    if (!orderId || !razorpayOrderId || !razorpayPaymentId || !razorpaySignature) {
      res.status(400).json({
        error: 'orderId, razorpay_order_id, razorpay_payment_id, and razorpay_signature are all required.',
      });
      return;
    }

    const pair = getOrderAndPaymentByOrderId(orderId);
    if (!pair) {
      res.status(404).json({ error: 'Order record not found.' });
      return;
    }

    const authCust = getOptionalCustomerUser(req);
    if (pair.order.customerId && authCust?.id !== pair.order.customerId) {
      res.status(authCust ? 403 : 401).json({ error: 'Forbidden: Order belongs to another customer account.' });
      return;
    }

    if (
      pair.payment.status === 'captured' ||
      pair.payment.status === 'settled_to_seller' ||
      pair.payment.status === 'refunded'
    ) {
      if (pair.payment.razorpayPaymentId === razorpayPaymentId) {
        res.json({
          verified: true,
          alreadyVerified: true,
          order: pair.order,
          payment: pair.payment,
          message: 'Payment was already verified and captured.',
        });
        return;
      }
      res.status(409).json({
        error: `Order ${orderId} is already paid (${pair.payment.razorpayPaymentId}). Duplicate payment blocked.`,
      });
      return;
    }

    if (pair.payment.razorpayOrderId && pair.payment.razorpayOrderId !== razorpayOrderId) {
      res.status(400).json({ error: 'razorpay_order_id does not match the Razorpay order bound to this order.' });
      return;
    }

    if (!verifyRazorpayPaymentSignature(razorpayOrderId, razorpayPaymentId, razorpaySignature)) {
      markPaymentFailedOrCancelledTx({
        orderId,
        razorpayOrderId,
        razorpayPaymentId,
        attemptStatus: 'failed',
        failureCode: 'SIGNATURE_MISMATCH',
        failureDescription: 'HMAC SHA256 signature verification failed on /api/payments/razorpay/verify.',
        source: 'verify',
        actorEmail: authCust?.email || pair.order.customerEmail,
      });
      res.status(400).json({ error: 'Invalid Razorpay payment signature. Payment not confirmed.' });
      return;
    }

    // Never trust callback params alone: verify live status, order_id, currency & paise directly with Razorpay
    const payCheck = await razorpayApiRequest<{
      id: string;
      order_id: string;
      status: string;
      amount: number;
      currency: string;
      error_code?: string | null;
      error_description?: string | null;
    }>('GET', `/payments/${encodeURIComponent(razorpayPaymentId)}`);

    if (!payCheck.ok) {
      res.status(502).json({
        error: `Unable to verify payment status with Razorpay API: ${payCheck.error}`,
      });
      return;
    }

    let gatewayPayment = payCheck.data;
    const expectedPaise = Math.round(pair.order.grandTotal * 100);

    if (gatewayPayment.order_id && gatewayPayment.order_id !== razorpayOrderId) {
      res.status(400).json({ error: 'Razorpay payment order_id mismatch.' });
      return;
    }

    if (gatewayPayment.status === 'authorized') {
      const capResp = await razorpayApiRequest<typeof gatewayPayment>(
        'POST',
        `/payments/${encodeURIComponent(razorpayPaymentId)}/capture`,
        { amount: expectedPaise, currency: 'INR' },
      );
      if (!capResp.ok) {
        markPaymentFailedOrCancelledTx({
          orderId,
          razorpayOrderId,
          razorpayPaymentId,
          attemptStatus: 'failed',
          failureCode: 'CAPTURE_FAILED',
          failureDescription: capResp.error,
          source: 'verify',
          actorEmail: authCust?.email || pair.order.customerEmail,
        });
        res.status(409).json({ error: `Payment authorization capture failed: ${capResp.error}` });
        return;
      }
      gatewayPayment = capResp.data;
    }

    if (gatewayPayment.status !== 'captured') {
      markPaymentFailedOrCancelledTx({
        orderId,
        razorpayOrderId,
        razorpayPaymentId,
        attemptStatus: 'failed',
        failureCode: gatewayPayment.error_code || `STATUS_${gatewayPayment.status.toUpperCase()}`,
        failureDescription:
          gatewayPayment.error_description || `Razorpay payment status is "${gatewayPayment.status}", not captured.`,
        source: 'verify',
        actorEmail: authCust?.email || pair.order.customerEmail,
      });
      res.status(409).json({
        error: `Payment not captured by Razorpay (status: ${gatewayPayment.status}).`,
      });
      return;
    }

    const captureTx = verifyAndCaptureRazorpayPaymentTx({
      orderId,
      razorpayOrderId,
      razorpayPaymentId,
      amountPaise: Number(gatewayPayment.amount),
      currency: String(gatewayPayment.currency || 'INR'),
      signatureVerified: true,
      actorEmail: authCust?.email || pair.order.customerEmail,
    });

    if (captureTx.error || !captureTx.order) {
      const code = captureTx.code === 'CONFLICT' || captureTx.code === 'CANCELLED' ? 409 : 400;
      res.status(code).json({ error: captureTx.error || 'Could not finalize payment.' });
      return;
    }

    res.json({
      verified: true,
      alreadyVerified: Boolean(captureTx.alreadyVerified),
      order: captureTx.order,
      payment: captureTx.payment,
      message: captureTx.alreadyVerified
        ? 'Payment already verified and captured.'
        : 'Razorpay signature and capture verified server-side. Order confirmed.',
    });
  });

  app.post('/api/payments/razorpay/cancel-or-fail', (req, res) => {
    if (containsProhibitedPaymentFields(req.body)) {
      res.status(400).json({ error: 'Prohibited payment card/CVV fields detected.' });
      return;
    }
    const orderId = sanitizeString(req.body?.orderId, 40);
    const razorpayOrderId = sanitizeString(req.body?.razorpay_order_id, 80);
    const razorpayPaymentId = sanitizeString(req.body?.razorpay_payment_id, 80);
    const statusRaw = req.body?.status === 'failed' ? 'failed' : 'cancelled';
    const failureCode = sanitizeString(req.body?.failureCode, 80) || (statusRaw === 'failed' ? 'GATEWAY_FAILED' : 'CHECKOUT_DISMISSED');
    const failureDescription =
      sanitizeString(req.body?.failureDescription, 240) ||
      (statusRaw === 'failed'
        ? 'Customer payment attempt failed in Razorpay Checkout.'
        : 'Customer closed Razorpay Checkout before completing payment.');

    if (!orderId && !razorpayOrderId) {
      res.status(400).json({ error: 'orderId or razorpay_order_id is required.' });
      return;
    }

    if (orderId) {
      const pair = getOrderAndPaymentByOrderId(orderId);
      if (!pair) {
        res.status(404).json({ error: 'Order not found.' });
        return;
      }
      const authCust = getOptionalCustomerUser(req);
      if (pair.order.customerId && authCust?.id !== pair.order.customerId) {
        res.status(authCust ? 403 : 401).json({ error: 'Forbidden: Order belongs to another customer.' });
        return;
      }
    }

    const result = markPaymentFailedOrCancelledTx({
      orderId: orderId || undefined,
      razorpayOrderId: razorpayOrderId || undefined,
      razorpayPaymentId: razorpayPaymentId || undefined,
      attemptStatus: statusRaw,
      failureCode,
      failureDescription,
      source: statusRaw === 'cancelled' ? 'cancel_endpoint' : 'checkout',
      actorEmail: getOptionalCustomerUser(req)?.email || 'checkout',
    });

    if (!result.found) {
      res.status(404).json({ error: 'Matching order payment record not found.' });
      return;
    }

    res.json({
      recorded: true,
      alreadyCaptured: result.alreadyCaptured,
      order: result.order,
      payment: result.payment,
    });
  });

  app.post('/api/payments/verify', (req, res) => {
    if (containsProhibitedPaymentFields(req.body)) {
      res.status(400).json({
        error: 'Raw card numbers and CVV are strictly rejected. Never transmit raw cardholder data to this server.',
      });
      return;
    }
    res.status(400).json({
      error: 'Use POST /api/payments/razorpay/verify with HMAC SHA256 razorpay_order_id, razorpay_payment_id, and razorpay_signature.',
    });
  });

  app.get('/api/orders/my', requireCustomerSession, (req: AuthenticatedRequest, res) => {
    res.json({ orders: listCustomerOrders(req.customerUser!.id) });
  });

  app.get('/api/orders/my/:orderId', requireCustomerSession, (req: AuthenticatedRequest, res) => {
    const orderId = sanitizeString(req.params.orderId, 40);
    const order = getCustomerOrderDetail(req.customerUser!.id, orderId);
    if (!order) {
      res.status(404).json({ error: 'Order not found for your account.' });
      return;
    }
    res.json({ order });
  });

  app.post('/api/orders/my/:orderId/cancel', requireCustomerSession, (req: AuthenticatedRequest, res) => {
    const orderId = sanitizeString(req.params.orderId, 40);
    const reason = sanitizeString(req.body?.reason, 240);
    const result = cancelCustomerOrder(req.customerUser!.id, orderId, reason, req.customerUser!.email);
    if (result.code === 'NOT_FOUND') {
      res.status(404).json({ error: result.error });
      return;
    }
    if (result.code === 'CANNOT_CANCEL_SHIPPED' || result.code === 'ALREADY_FINAL') {
      res.status(409).json({ error: result.error });
      return;
    }
    res.json({
      order: result.order,
      message: 'Order cancelled and inventory quantities restored atomically.',
    });
  });

  app.get('/api/returns/my', requireCustomerSession, (req: AuthenticatedRequest, res) => {
    res.json({ returns: listCustomerReturns(req.customerUser!.id) });
  });

  app.post('/api/returns', requireCustomerSession, (req: AuthenticatedRequest, res) => {
    const orderId = sanitizeString(req.body?.orderId, 40);
    const subOrderId = sanitizeString(req.body?.subOrderId, 50);
    const productId = sanitizeString(req.body?.productId, 80);
    const quantity = Number(req.body?.quantity);
    const reason = sanitizeString(req.body?.reason, 120);
    const details = sanitizeString(req.body?.details, 500);

    if (!orderId || !subOrderId || !productId || !Number.isFinite(quantity) || reason.length < 3) {
      res.status(400).json({ error: 'orderId, subOrderId, productId, quantity, and return reason are required.' });
      return;
    }

    const result = createReturnRequest(req.customerUser!.id, {
      orderId,
      subOrderId,
      productId,
      quantity,
      reason,
      details,
    });
    if (result.code === 'NOT_FOUND') {
      res.status(404).json({ error: result.error });
      return;
    }
    if (result.code === 'NOT_ELIGIBLE' || result.code === 'INVALID_QTY') {
      res.status(400).json({ error: result.error });
      return;
    }
    res.status(201).json({ returnRequest: result.returnRequest });
  });

  app.post('/api/contact', (req, res) => {
    const name = sanitizeString(req.body?.name, 100);
    const email = sanitizeString(req.body?.email, 160).toLowerCase();
    const topic = sanitizeString(req.body?.topic, 80) || 'General Inquiry';
    const message = sanitizeString(req.body?.message, 1500);

    if (name.length < 2 || !isValidEmail(email) || message.length < 10) {
      res.status(400).json({ error: 'Please provide your name, a valid email, and a message (10+ characters).' });
      return;
    }

    const id = `INQ-${crypto.randomUUID().slice(0, 8).toUpperCase()}`;
    db.prepare(
      'INSERT INTO contact_inquiries (id, name, email, topic, message, status, submitted_at) VALUES (?, ?, ?, ?, ?, ?, ?)',
    ).run(id, name, email, topic, message, 'open', new Date().toISOString());

    res.status(201).json({
      inquiryId: id,
      message: 'Inquiry saved to ZA-SA E-COMMERCE support database.',
    });
  });

  // --- Phase 3: Protected Seller Portal Routes (Strict RBAC & Tenant Isolation) ---

  app.get('/api/seller/me', requireSellerSession, (req: AuthenticatedRequest, res) => {
    res.json({ seller: req.sellerUser });
  });

  app.patch('/api/seller/profile', requireSellerSession, (req: AuthenticatedRequest, res) => {
    const seller = req.sellerUser!;
    const currentPassword = typeof req.body?.currentPassword === 'string' ? req.body.currentPassword : '';
    const newPassword = typeof req.body?.newPassword === 'string' ? req.body.newPassword : '';

    if (newPassword) {
      if (newPassword.length < 8 || newPassword.length > 128) {
        res.status(400).json({ error: 'New password must be between 8 and 128 characters.' });
        return;
      }
      const sellerRow = getSellerRowById(seller.id);
      if (!sellerRow || !verifyPassword(currentPassword, sellerRow.password_salt, sellerRow.password_hash)) {
        res.status(401).json({ error: 'Current password verification failed.' });
        return;
      }
    }

    const supportEmailRaw =
      req.body?.supportEmail !== undefined ? sanitizeString(req.body.supportEmail, 160).toLowerCase() : undefined;
    if (supportEmailRaw !== undefined && supportEmailRaw.length > 0 && !isValidEmail(supportEmailRaw)) {
      res.status(400).json({ error: 'Support email must be a valid email address.' });
      return;
    }

    const logoUrl =
      req.body?.logoUrl === ''
        ? ''
        : req.body?.logoUrl !== undefined
          ? sanitizeImageUrl(req.body.logoUrl) ?? undefined
          : undefined;
    const bannerUrl =
      req.body?.bannerUrl === ''
        ? ''
        : req.body?.bannerUrl !== undefined
          ? sanitizeImageUrl(req.body.bannerUrl) ?? undefined
          : undefined;

    const updated = updateSellerOwnProfile(seller.id, {
      storeName: req.body?.storeName !== undefined ? sanitizeString(req.body.storeName, 120) : undefined,
      legalName: req.body?.legalName !== undefined ? sanitizeString(req.body.legalName, 120) : undefined,
      ownerName: req.body?.ownerName !== undefined ? sanitizeString(req.body.ownerName, 100) : undefined,
      phone: req.body?.phone !== undefined ? sanitizeString(req.body.phone, 24) : undefined,
      city: req.body?.city !== undefined ? sanitizeString(req.body.city, 80) : undefined,
      primaryCategory:
        req.body?.primaryCategory !== undefined ? sanitizeString(req.body.primaryCategory, 40) : undefined,
      taxId: req.body?.taxId !== undefined ? sanitizeString(req.body.taxId, 40) : undefined,
      primaryFulfillment:
        req.body?.primaryFulfillment === 'zasa_managed' || req.body?.primaryFulfillment === 'seller_managed'
          ? (req.body.primaryFulfillment as FulfillmentMode)
          : undefined,
      description: req.body?.description !== undefined ? sanitizeString(req.body.description, 800) : undefined,
      logoUrl,
      bannerUrl,
      supportEmail: supportEmailRaw,
      returnPolicy: req.body?.returnPolicy !== undefined ? sanitizeString(req.body.returnPolicy, 500) : undefined,
      payoutAccountLabel:
        req.body?.payoutAccountLabel !== undefined ? sanitizeString(req.body.payoutAccountLabel, 120) : undefined,
      newPassword: newPassword || undefined,
    });

    if (!updated) {
      res.status(404).json({ error: 'Seller store not found.' });
      return;
    }

    recordAuditLog(updated.email, 'SELLER_UPDATE_PROFILE', 'seller', updated.id, `store=${updated.storeName}`);

    if (newPassword) {
      const refreshedRow = getSellerRowById(updated.id)!;
      const token = signSessionToken({
        sub: refreshedRow.id,
        email: refreshedRow.email,
        role: 'seller',
        ver: refreshedRow.password_hash.slice(0, 16),
        exp: Date.now() + 1000 * 60 * 60 * 12,
      });
      res.json({ seller: updated, token });
      return;
    }

    res.json({ seller: updated });
  });

  app.get('/api/seller/dashboard', requireSellerSession, (req: AuthenticatedRequest, res) => {
    const seller = req.sellerUser!;
    const analytics = getSellerDashboardData(seller.id);
    const recentOrders = listSellerSubOrders(seller.id, 'all').slice(0, 8);
    const settings = getWebsiteSettings();
    res.json({
      seller,
      analytics,
      recentOrders,
      settings,
    });
  });

  app.get('/api/seller/products', requireSellerSession, (req: AuthenticatedRequest, res) => {
    const seller = req.sellerUser!;
    const approvalStatus = sanitizeString(req.query.approvalStatus, 30) || 'all';
    const category = sanitizeString(req.query.category, 40) || 'all';
    const search = sanitizeString(req.query.search, 120);
    const page = Number(req.query.page) || 1;
    const limit = Number(req.query.limit) || 20;

    const paginated = listSellerProductsPaginated(seller.id, {
      approvalStatus,
      category,
      search,
      page,
      limit,
    });
    res.json({
      products: paginated.items,
      total: paginated.total,
      page: paginated.page,
      totalPages: paginated.totalPages,
    });
  });

  app.post('/api/seller/products', requireSellerSession, requireApprovedSeller, (req: AuthenticatedRequest, res) => {
    const seller = req.sellerUser!;
    const title = sanitizeString(req.body?.title, 140);
    const brand = sanitizeString(req.body?.brand, 80) || seller.storeName;
    const category = sanitizeString(req.body?.category, 40).toLowerCase() || seller.primaryCategory || 'electronics';
    const subcategory = sanitizeString(req.body?.subcategory, 80) || 'Atelier Selection';
    const sku = sanitizeString(req.body?.sku, 40);
    const shortDescription = sanitizeString(req.body?.shortDescription, 600) || title;
    const price = Number(req.body?.price);
    const mrp = Number(req.body?.mrp) || price;
    const stock = Number(req.body?.stock ?? 10);
    const fulfillmentMode: FulfillmentMode =
      req.body?.fulfillmentMode === 'seller_managed' ? 'seller_managed' : 'zasa_managed';
    const rawImages = Array.isArray(req.body?.images) ? req.body.images : [];
    const images = rawImages.map(sanitizeImageUrl).filter((u: string | null): u is string => Boolean(u));
    const variants = Array.isArray(req.body?.variants)
      ? req.body.variants.map((v: unknown) => sanitizeString(v, 50)).filter(Boolean)
      : undefined;
    const sizes = Array.isArray(req.body?.sizes)
      ? req.body.sizes.map((s: unknown) => sanitizeString(s, 30)).filter(Boolean)
      : undefined;
    const colors = Array.isArray(req.body?.colors)
      ? req.body.colors.map((c: unknown) => sanitizeString(c, 40)).filter(Boolean)
      : undefined;
    const highlights = Array.isArray(req.body?.highlights)
      ? req.body.highlights.map((h: unknown) => sanitizeString(h, 120)).filter(Boolean)
      : undefined;
    const isDailyDeal = Boolean(req.body?.isDailyDeal);
    const styleGroupKey = sanitizeString(req.body?.styleGroupKey, 80).toLowerCase();

    if (title.length < 3 || !Number.isFinite(price) || price <= 0) {
      res.status(400).json({ error: 'Valid product title (3+ chars) and positive price are required.' });
      return;
    }

    const activeCatSlugs = new Set(listCategories(false).map((c) => c.slug));
    if (!activeCatSlugs.has(category)) {
      res.status(400).json({ error: 'Selected department category is invalid or inactive.' });
      return;
    }

    const created = createSellerProduct(seller.id, {
      sku,
      title,
      brand,
      category,
      subcategory,
      images,
      price,
      mrp,
      stock: Number.isFinite(stock) ? Math.max(0, stock) : 10,
      fulfillmentMode,
      shortDescription,
      variants,
      sizes,
      colors,
      highlights,
      isDailyDeal,
      styleGroupKey,
    });
    res.status(201).json({ product: created });
  });

  app.get('/api/seller/products/export-csv', requireSellerSession, (req: AuthenticatedRequest, res) => {
    const seller = req.sellerUser!;
    const category = sanitizeString(req.query.category, 40) || 'all';
    const products = exportProductsForCsv(category, seller.id);
    const headers = [
      'sku',
      'title',
      'brand',
      'category',
      'subcategory',
      'price',
      'mrp',
      'stock',
      'sizes',
      'colors',
      'variants',
      'fulfillment_mode',
      'approval_status',
      'is_daily_deal',
      'style_group_key',
      'short_description',
      'image_url',
      'images',
    ];
    const lines = [
      headers.join(','),
      ...products.map((p) =>
        [
          p.sku,
          p.title,
          p.brand,
          p.category,
          p.subcategory,
          p.price,
          p.mrp,
          p.stock,
          (p.sizes || []).join('|'),
          (p.colors || []).join('|'),
          (p.variants || []).join('|'),
          p.fulfillmentMode,
          p.approvalStatus,
          p.isDailyDeal ? 'true' : 'false',
          p.styleGroupKey || '',
          p.shortDescription,
          p.image,
          (p.images || []).join('|'),
        ]
          .map(neutralizeCsvCell)
          .join(','),
      ),
    ];
    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader('Content-Disposition', `attachment; filename="seller-catalog-${seller.id}-${category}.csv"`);
    res.send(lines.join('\n'));
  });

  app.post('/api/seller/products/import-bulk', requireSellerSession, requireApprovedSeller, (req: AuthenticatedRequest, res) => {
    const seller = req.sellerUser!;
    let mapped: BulkProductImportRow[] = [];

    if (Array.isArray(req.body?.rows)) {
      if (req.body.rows.length === 0) {
        res.status(400).json({ error: 'Provide at least one product row in rows[].' });
        return;
      }
      if (req.body.rows.length > 5000) {
        res.status(400).json({ error: 'Maximum 5,000 rows per bulk import batch.' });
        return;
      }
      mapped = req.body.rows.map((r: unknown) =>
        mapRawBulkRecord(typeof r === 'object' && r ? (r as Record<string, unknown>) : {}, false),
      );
    } else if (typeof req.body?.csv === 'string' && req.body.csv.trim()) {
      const parsedRows = parseCsvRows(req.body.csv);
      if (parsedRows.length < 2) {
        res.status(400).json({ error: 'CSV must include a header row and at least one product row.' });
        return;
      }
      if (parsedRows.length > 5001) {
        res.status(400).json({ error: 'Maximum 5,000 rows per CSV import batch.' });
        return;
      }
      const header = parsedRows[0].map((h) => h.trim());
      mapped = parsedRows.slice(1).map((cols) => {
        const obj: Record<string, string> = {};
        header.forEach((colName, i) => {
          obj[colName] = cols[i] || '';
        });
        return mapRawBulkRecord(obj, false);
      });
    } else {
      res.status(400).json({ error: 'Provide either rows[] JSON (from Excel/CSV) or csv text.' });
      return;
    }

    const onDuplicate = req.body?.onDuplicate === 'skip' ? 'skip' : 'update';
    const summary = bulkImportSellerProducts(seller.id, mapped, { onDuplicate });
    res.json({ ...summary, processed: mapped.length });
  });

  app.patch('/api/seller/products/:id', requireSellerSession, requireApprovedSeller, (req: AuthenticatedRequest, res) => {
    const seller = req.sellerUser!;
    const productId = sanitizeString(req.params.id, 80);

    const price =
      req.body?.price !== undefined && Number.isFinite(Number(req.body.price)) && Number(req.body.price) > 0
        ? Number(req.body.price)
        : undefined;
    const mrp =
      req.body?.mrp !== undefined && Number.isFinite(Number(req.body.mrp)) && Number(req.body.mrp) > 0
        ? Number(req.body.mrp)
        : undefined;
    const stock =
      req.body?.stock !== undefined && Number.isFinite(Number(req.body.stock)) && Number(req.body.stock) >= 0
        ? Number(req.body.stock)
        : undefined;

    const category =
      typeof req.body?.category === 'string' ? sanitizeString(req.body.category, 40).toLowerCase() : undefined;
    if (category) {
      const activeCatSlugs = new Set(listCategories(false).map((c) => c.slug));
      if (!activeCatSlugs.has(category)) {
        res.status(400).json({ error: 'Selected department category is invalid or inactive.' });
        return;
      }
    }

    const images = Array.isArray(req.body?.images)
      ? req.body.images.map(sanitizeImageUrl).filter((u: string | null): u is string => Boolean(u))
      : undefined;
    const variants = Array.isArray(req.body?.variants)
      ? req.body.variants.map((v: unknown) => sanitizeString(v, 50)).filter(Boolean)
      : undefined;
    const sizes = Array.isArray(req.body?.sizes)
      ? req.body.sizes.map((s: unknown) => sanitizeString(s, 30)).filter(Boolean)
      : undefined;
    const colors = Array.isArray(req.body?.colors)
      ? req.body.colors.map((c: unknown) => sanitizeString(c, 40)).filter(Boolean)
      : undefined;

    const result = updateSellerOwnProduct(seller.id, productId, {
      title: typeof req.body?.title === 'string' ? sanitizeString(req.body.title, 140) : undefined,
      brand: typeof req.body?.brand === 'string' ? sanitizeString(req.body.brand, 80) : undefined,
      category,
      subcategory: typeof req.body?.subcategory === 'string' ? sanitizeString(req.body.subcategory, 80) : undefined,
      shortDescription:
        typeof req.body?.shortDescription === 'string' ? sanitizeString(req.body.shortDescription, 600) : undefined,
      price,
      mrp,
      stock,
      images,
      fulfillmentMode:
        req.body?.fulfillmentMode === 'zasa_managed' || req.body?.fulfillmentMode === 'seller_managed'
          ? (req.body.fulfillmentMode as FulfillmentMode)
          : undefined,
      variants,
      sizes,
      colors,
      isDailyDeal: typeof req.body?.isDailyDeal === 'boolean' ? req.body.isDailyDeal : undefined,
      styleGroupKey:
        typeof req.body?.styleGroupKey === 'string' ? sanitizeString(req.body.styleGroupKey, 80).toLowerCase() : undefined,
    });

    if (result.error === 'NOT_FOUND') {
      res.status(404).json({ error: 'Product not found.' });
      return;
    }
    if (result.error === 'FORBIDDEN') {
      res.status(403).json({ error: 'Forbidden: You may only modify your own store products.' });
      return;
    }
    if (result.error === 'SELLER_NOT_APPROVED') {
      res.status(403).json({ error: 'Store approval required before modifying products.' });
      return;
    }
    res.json({ product: result.product });
  });

  app.delete('/api/seller/products/:id', requireSellerSession, requireApprovedSeller, (req: AuthenticatedRequest, res) => {
    const seller = req.sellerUser!;
    const productId = sanitizeString(req.params.id, 80);
    const result = deleteSellerOwnProduct(seller.id, productId);
    if (result.error === 'NOT_FOUND') {
      res.status(404).json({ error: 'Product not found.' });
      return;
    }
    if (result.error === 'FORBIDDEN') {
      res.status(403).json({ error: 'Forbidden: You may only delete products from your own store.' });
      return;
    }
    if (result.error === 'HAS_ORDERS') {
      res.status(409).json({
        error: 'Cannot delete a product linked to recorded customer orders. Set stock to 0 instead.',
      });
      return;
    }
    recordAuditLog(seller.email, 'SELLER_DELETE_PRODUCT', 'product', productId, 'Deleted by merchant');
    res.json({ deleted: true, id: productId });
  });

  app.post('/api/seller/uploads', requireSellerSession, requireApprovedSeller, (req: AuthenticatedRequest, res) => {
    const files = Array.isArray(req.body?.files) ? req.body.files.slice(0, 6) : [];
    if (files.length === 0) {
      res.status(400).json({ error: 'Provide up to 6 image files as base64 data URLs.' });
      return;
    }

    const mimeToExt: Record<string, string> = {
      'image/jpeg': 'jpg',
      'image/png': 'png',
      'image/webp': 'webp',
    };

    const uploadedUrls: string[] = [];
    for (const item of files) {
      const dataUrl = typeof item?.dataUrl === 'string' ? item.dataUrl : '';
      const match = /^data:(image\/(?:jpeg|png|webp));base64,([A-Za-z0-9+/=]+)$/.exec(dataUrl);
      if (!match) {
        res.status(400).json({ error: 'Only JPEG, PNG, and WEBP image data URLs are supported.' });
        return;
      }
      const mime = match[1];
      const buf = Buffer.from(match[2], 'base64');
      if (buf.length === 0 || buf.length > 2_500_000) {
        res.status(400).json({ error: 'Each uploaded image must be between 1 byte and 2.5 MB.' });
        return;
      }
      if (!verifyImageMagicBytes(buf, mime)) {
        res.status(400).json({ error: 'File contents do not match declared image format.' });
        return;
      }

      const ext = mimeToExt[mime];
      const safeFilename = `slr-${Date.now()}-${crypto.randomUUID().slice(0, 8)}.${ext}`;
      const targetPath = path.resolve(UPLOADS_DIR, safeFilename);
      if (!targetPath.startsWith(UPLOADS_DIR + path.sep)) {
        res.status(400).json({ error: 'Invalid upload destination path.' });
        return;
      }
      fs.writeFileSync(targetPath, buf);
      uploadedUrls.push(`/uploads/${safeFilename}`);
    }

    recordAuditLog(req.sellerUser!.email, 'SELLER_UPLOAD_MEDIA', 'uploads', req.sellerUser!.id, `count=${uploadedUrls.length}`);
    res.status(201).json({ urls: uploadedUrls });
  });

  app.get('/api/seller/orders', requireSellerSession, (req: AuthenticatedRequest, res) => {
    const seller = req.sellerUser!;
    const deliveryStatus = sanitizeString(req.query.deliveryStatus, 30) || 'all';
    res.json({
      orders: listSellerSubOrders(seller.id, deliveryStatus),
    });
  });

  app.patch('/api/seller/orders/:subOrderId', requireSellerSession, requireApprovedSeller, (req: AuthenticatedRequest, res) => {
    const seller = req.sellerUser!;
    const subOrderId = sanitizeString(req.params.subOrderId, 50);
    const validDelivery: DeliveryStatus[] = [
      'awaiting_dispatch',
      'picked_up',
      'in_transit',
      'out_for_delivery',
      'delivered',
      'exception',
    ];
    const deliveryStatus = validDelivery.includes(req.body?.deliveryStatus)
      ? (req.body.deliveryStatus as DeliveryStatus)
      : undefined;
    const fulfillmentMode =
      req.body?.fulfillmentMode === 'zasa_managed' || req.body?.fulfillmentMode === 'seller_managed'
        ? (req.body.fulfillmentMode as FulfillmentMode)
        : undefined;
    const trackingCode =
      typeof req.body?.trackingCode === 'string' ? sanitizeString(req.body.trackingCode, 60) : undefined;
    const courierPartner =
      typeof req.body?.courierPartner === 'string' ? sanitizeString(req.body.courierPartner, 80) : undefined;

    const result = updateSellerSubOrder(seller.id, subOrderId, {
      deliveryStatus,
      trackingCode,
      courierPartner,
      fulfillmentMode,
    });
    if (result.error === 'NOT_FOUND') {
      res.status(404).json({ error: 'Sub-order not found.' });
      return;
    }
    if (result.error === 'FORBIDDEN') {
      res.status(403).json({ error: 'Forbidden: You may only manage sub-orders assigned to your store.' });
      return;
    }
    if (result.error === 'SELLER_NOT_APPROVED') {
      res.status(403).json({ error: 'Approved seller status required to update fulfillment.' });
      return;
    }
    res.json({ subOrder: result.subOrder });
  });

  app.get('/api/seller/earnings', requireSellerSession, (req: AuthenticatedRequest, res) => {
    const seller = req.sellerUser!;
    res.json({
      records: listCommissionRecords(seller.id),
      analytics: getSellerDashboardData(seller.id),
      codCollections: listCodCollections(seller.id),
      settings: getWebsiteSettings(),
    });
  });

  app.get('/api/seller/cod', requireSellerSession, (req: AuthenticatedRequest, res) => {
    res.json({ codCollections: listCodCollections(req.sellerUser!.id) });
  });

  app.patch('/api/seller/cod/:subOrderId', requireSellerSession, requireApprovedSeller, (req: AuthenticatedRequest, res) => {
    const subOrderId = sanitizeString(req.params.subOrderId, 50);
    const statusRaw = req.body?.collectionStatus;
    const validStatuses: CodCollectionStatus[] = ['collected', 'failed_delivery'];
    if (!validStatuses.includes(statusRaw)) {
      res.status(400).json({ error: 'Sellers may update COD collection status to "collected" or "failed_delivery".' });
      return;
    }
    const collectedAmount =
      typeof req.body?.collectedAmount === 'number' && Number.isFinite(req.body.collectedAmount)
        ? req.body.collectedAmount
        : undefined;
    const collectionReference = sanitizeString(req.body?.collectionReference, 100);
    const notes = sanitizeString(req.body?.notes, 240);

    const result = updateCodCollectionStatus({
      subOrderId,
      status: statusRaw,
      collectedAmount,
      collectedBy: req.sellerUser!.storeName,
      collectionReference,
      notes,
      actorRole: 'seller',
      sellerId: req.sellerUser!.id,
      actorEmail: req.sellerUser!.email,
    });

    if (result.code === 'NOT_FOUND') {
      res.status(404).json({ error: result.error });
      return;
    }
    if (result.code === 'FORBIDDEN') {
      res.status(403).json({ error: result.error });
      return;
    }
    if (result.code === 'INVALID_TRANSITION') {
      res.status(409).json({ error: result.error });
      return;
    }
    res.json({ codCollection: result.codCollection });
  });

  app.get('/api/seller/inventory/low-stock', requireSellerSession, (req: AuthenticatedRequest, res) => {
    const threshold = Math.min(50, Math.max(1, Number(req.query.threshold) || 10));
    res.json({ items: listLowStockProducts(req.sellerUser!.id, threshold, 100) });
  });

  app.get('/api/seller/inventory/movements', requireSellerSession, (req: AuthenticatedRequest, res) => {
    const limit = Math.min(200, Math.max(1, Number(req.query.limit) || 60));
    res.json({ movements: listInventoryMovements(req.sellerUser!.id, limit) });
  });

  app.get('/api/seller/returns', requireSellerSession, (req: AuthenticatedRequest, res) => {
    res.json({ returns: listSellerReturns(req.sellerUser!.id) });
  });

  app.patch('/api/seller/returns/:returnId', requireSellerSession, requireApprovedSeller, (req: AuthenticatedRequest, res) => {
    const seller = req.sellerUser!;
    const returnId = sanitizeString(req.params.returnId, 40);
    const actionRaw = sanitizeString(req.body?.action, 30);
    const note = sanitizeString(req.body?.resolutionNote, 300);

    if (actionRaw !== 'approve' && actionRaw !== 'reject' && actionRaw !== 'mark_received') {
      res.status(400).json({ error: 'Valid seller action required: approve, reject, or mark_received.' });
      return;
    }

    const result = processReturnAction(
      { role: 'seller', sellerId: seller.id, email: seller.email },
      returnId,
      actionRaw,
      note,
      false,
    );
    if (result.code === 'NOT_FOUND') {
      res.status(404).json({ error: result.error });
      return;
    }
    if (result.code === 'FORBIDDEN') {
      res.status(403).json({ error: result.error });
      return;
    }
    if (result.code === 'INVALID_TRANSITION') {
      res.status(409).json({ error: result.error });
      return;
    }
    res.json({ returnRequest: result.returnRequest, refund: result.refund });
  });

  app.get('/api/seller/earnings/export-csv', requireSellerSession, (req: AuthenticatedRequest, res) => {
    const seller = req.sellerUser!;
    const records = listCommissionRecords(seller.id);
    const headers = [
      'commission_id',
      'order_id',
      'sub_order_id',
      'fulfillment_mode',
      'delivery_status',
      'gross_amount_inr',
      'commission_rate_pct',
      'platform_commission_inr',
      'net_payout_inr',
      'settlement_status',
      'created_at',
    ];
    const lines = [
      headers.join(','),
      ...records.map((r) =>
        [
          r.id,
          r.orderId,
          r.subOrderId,
          r.fulfillmentMode,
          r.deliveryStatus,
          r.grossAmount,
          Math.round(r.commissionRate * 100),
          r.commissionAmount,
          r.netPayout,
          r.settlementStatus,
          r.createdAt,
        ]
          .map(neutralizeCsvCell)
          .join(','),
      ),
    ];
    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader('Content-Disposition', `attachment; filename="zasa-seller-earnings-${seller.id}.csv"`);
    res.send(lines.join('\n'));
  });

  // --- Phase 2: Super Admin Authentication & Protected Routes ---

  app.get('/api/admin/auth/status', (_req, res) => {
    const envPasscodeSet = getEnvAdminPasscode().length > 0;
    const envEmailSet = getEnvAdminEmail().length > 0;
    const adminCount = getAdminAccountCount();

    res.json({
      bootstrapRequired: !envPasscodeSet && adminCount === 0,
      envPasscodeActive: envPasscodeSet,
      envEmailConfigured: envEmailSet,
      claimedAdminExists: adminCount > 0,
      databaseEngine: 'sqlite',
    });
  });

  // One-time atomic first-run Super Admin setup/claim route (locks automatically once claimed or when ADMIN_PASSCODE is set)
  app.post('/api/admin/auth/bootstrap', (req, res) => {
    if (getEnvAdminPasscode().length > 0) {
      res.status(403).json({
        error: 'Bootstrap disabled because ADMIN_PASSCODE is configured on the server.',
      });
      return;
    }
    if (getAdminAccountCount() > 0) {
      res.status(403).json({
        error: 'Initial Super Admin account has already been claimed. Please sign in.',
      });
      return;
    }

    const fullName = sanitizeString(req.body?.fullName, 100) || BRAND_INFO.owner;
    const email = sanitizeString(req.body?.email, 160).toLowerCase();
    const phone = sanitizeString(req.body?.phone, 24);
    const password = typeof req.body?.password === 'string' ? req.body.password : '';

    if (fullName.length < 2) {
      res.status(400).json({ error: 'Full name is required.' });
      return;
    }
    if (!isValidEmail(email)) {
      res.status(400).json({ error: 'Valid Super Admin email is required.' });
      return;
    }
    if (password.length < 10 || password.length > 128) {
      res.status(400).json({ error: 'Super Admin password must be 10–128 characters.' });
      return;
    }

    try {
      const admin = claimInitialSuperAdmin({ fullName, email, phone, password });
      const createdRow = getAdminByEmail(admin.email);
      const token = signSessionToken({
        sub: admin.id,
        email: admin.email,
        role: 'super_admin',
        authSource: 'database',
        ver: createdRow ? createdRow.password_hash.slice(0, 16) : '',
        exp: Date.now() + 1000 * 60 * 60 * 8,
      });
      res.status(201).json({ token, admin });
    } catch (err) {
      if (err instanceof Error && err.message === 'ALREADY_CLAIMED') {
        res.status(403).json({ error: 'Super Admin account already claimed.' });
        return;
      }
      throw err;
    }
  });

  app.post('/api/admin/auth/login', (req, res) => {
    const email = sanitizeString(req.body?.email, 160).toLowerCase();
    const password = typeof req.body?.password === 'string' ? req.body.password : '';
    const envPasscode = getEnvAdminPasscode();

    if (!password) {
      res.status(400).json({ error: 'Password or server passcode is required.' });
      return;
    }

    // Configured process.env ADMIN_PASSCODE (+ optional ADMIN_EMAIL) always takes precedence
    if (envPasscode.length > 0) {
      const expectedEmail = getEnvAdminEmail();
      if (!isValidEmail(email)) {
        res.status(400).json({ error: 'Valid Super Admin email is required.' });
        return;
      }
      if (expectedEmail.length > 0 && !timingSafeTextEqual(email, expectedEmail)) {
        res.status(401).json({ error: 'Invalid Super Admin credentials.' });
        return;
      }
      if (!timingSafeTextEqual(password, envPasscode)) {
        res.status(401).json({ error: 'Invalid Super Admin credentials.' });
        return;
      }
      const settings = getWebsiteSettings();
      const resolvedEmail = expectedEmail || email;
      const admin: AdminProfile = {
        id: 'env-super-admin',
        fullName: settings.ownerName,
        email: resolvedEmail,
        phone: '',
        title: 'Owner & Super Admin (Server Env)',
        role: 'super_admin',
        authSource: 'env_passcode',
        createdAt: new Date().toISOString(),
        updatedAt: settings.updatedAt,
      };
      const token = signSessionToken({
        sub: admin.id,
        email: admin.email,
        role: 'super_admin',
        authSource: 'env_passcode',
        exp: Date.now() + 1000 * 60 * 60 * 8,
      });
      recordAuditLog(admin.email, 'ADMIN_LOGIN_ENV', 'admin_session', admin.id, 'Signed in with ADMIN_PASSCODE');
      res.json({ token, admin });
      return;
    }

    if (!isValidEmail(email)) {
      res.status(400).json({ error: 'Valid Super Admin email is required.' });
      return;
    }

    const dbAdmin = getAdminByEmail(email);
    if (!dbAdmin || !verifyPassword(password, dbAdmin.password_salt, dbAdmin.password_hash)) {
      res.status(401).json({ error: 'Invalid Super Admin email or password.' });
      return;
    }

    const admin: AdminProfile = {
      id: dbAdmin.id,
      fullName: dbAdmin.full_name,
      email: dbAdmin.email,
      phone: dbAdmin.phone,
      title: dbAdmin.title,
      role: 'super_admin',
      authSource: 'database',
      createdAt: dbAdmin.created_at,
      updatedAt: dbAdmin.updated_at,
    };

    const token = signSessionToken({
      sub: admin.id,
      email: admin.email,
      role: 'super_admin',
      authSource: 'database',
      ver: dbAdmin.password_hash.slice(0, 16),
      exp: Date.now() + 1000 * 60 * 60 * 8,
    });
    recordAuditLog(admin.email, 'ADMIN_LOGIN', 'admin_session', admin.id, 'Super Admin signed in');
    res.json({ token, admin });
  });

  // Protected Admin Profile
  app.get('/api/admin/profile', requireSuperAdmin, (req: AuthenticatedRequest, res) => {
    res.json({ admin: req.adminUser });
  });

  app.patch('/api/admin/profile', requireSuperAdmin, (req: AuthenticatedRequest, res) => {
    const admin = req.adminUser!;
    if (admin.authSource === 'env_passcode') {
      res.status(400).json({
        error: 'Environment passcode admin profile is controlled by ADMIN_PASSCODE / ADMIN_EMAIL secrets.',
      });
      return;
    }

    const fullName = sanitizeString(req.body?.fullName, 100);
    const email = sanitizeString(req.body?.email, 160).toLowerCase();
    const phone = req.body?.phone !== undefined ? sanitizeString(req.body.phone, 24) : undefined;
    const title = sanitizeString(req.body?.title, 100);
    const currentPassword = typeof req.body?.currentPassword === 'string' ? req.body.currentPassword : '';
    const newPassword = typeof req.body?.newPassword === 'string' ? req.body.newPassword : '';

    if (email && !isValidEmail(email)) {
      res.status(400).json({ error: 'Invalid email format.' });
      return;
    }

    if (newPassword) {
      if (newPassword.length < 10 || newPassword.length > 128) {
        res.status(400).json({ error: 'New password must be 10–128 characters.' });
        return;
      }
      const dbRecord = getAdminByEmail(admin.email);
      if (!dbRecord || !verifyPassword(currentPassword, dbRecord.password_salt, dbRecord.password_hash)) {
        res.status(401).json({ error: 'Current password verification failed.' });
        return;
      }
    }

    const updated = updateAdminProfileRecord(admin.id, {
      fullName: fullName || undefined,
      email: email || undefined,
      phone,
      title: title || undefined,
      newPassword: newPassword || undefined,
    });

    if (!updated) {
      res.status(404).json({ error: 'Admin account not found.' });
      return;
    }

    const updatedDbRow = getAdminByEmail(updated.email);
    const token = signSessionToken({
      sub: updated.id,
      email: updated.email,
      role: 'super_admin',
      authSource: 'database',
      ver: updatedDbRow ? updatedDbRow.password_hash.slice(0, 16) : '',
      exp: Date.now() + 1000 * 60 * 60 * 8,
    });

    res.json({ admin: updated, token });
  });

  // Protected Dashboard Overview
  app.get('/api/admin/dashboard', requireSuperAdmin, (_req, res) => {
    const stats = getAdminDashboardStats();
    const settings = getWebsiteSettings();
    const recentOrders = listAdminOrders({}).slice(0, 5);
    const pendingSellers = listAdminSellers('pending_approval');
    const pendingProducts = listAdminProducts({ approvalStatus: 'pending_approval' });
    const auditLogs = getAuditLogs(12);

    res.json({
      stats,
      settings,
      readiness: getPlatformReadiness(),
      recentOrders,
      pendingSellers,
      pendingProducts,
      auditLogs,
    });
  });

  // Protected Seller Management (Approve / Reject / Suspend / Commission / Fulfillment)
  app.get('/api/admin/sellers', requireSuperAdmin, (req, res) => {
    const status = sanitizeString(req.query.status, 30) || 'all';
    const search = sanitizeString(req.query.search, 120);
    res.json({ sellers: listAdminSellers(status, search) });
  });

  app.patch('/api/admin/sellers/:id', requireSuperAdmin, (req: AuthenticatedRequest, res) => {
    const sellerId = sanitizeString(req.params.id, 60);
    const validStatuses: SellerApprovalStatus[] = ['pending_approval', 'approved', 'rejected', 'suspended'];
    const rawStatus = req.body?.approvalStatus;
    const approvalStatus = validStatuses.includes(rawStatus) ? (rawStatus as SellerApprovalStatus) : undefined;
    const primaryFulfillment =
      req.body?.primaryFulfillment === 'zasa_managed' || req.body?.primaryFulfillment === 'seller_managed'
        ? (req.body.primaryFulfillment as FulfillmentMode)
        : undefined;
    const commissionRate =
      req.body?.commissionRate === null
        ? null
        : typeof req.body?.commissionRate === 'number'
          ? req.body.commissionRate
          : undefined;
    const notes = typeof req.body?.notes === 'string' ? sanitizeString(req.body.notes, 300) : undefined;

    const updated = updateSellerAdminStatus(
      sellerId,
      { approvalStatus, primaryFulfillment, commissionRate, notes },
      req.adminUser!.email,
    );
    if (!updated) {
      res.status(404).json({ error: 'Seller not found.' });
      return;
    }
    res.json({ seller: updated });
  });

  // Protected Product Moderation, Creation, Multi-Image Upload & CSV Bulk Ops
  app.get('/api/admin/products', requireSuperAdmin, (req, res) => {
    const approvalStatus = sanitizeString(req.query.approvalStatus, 30) || 'all';
    const category = sanitizeString(req.query.category, 40) || 'all';
    const fulfillmentMode = sanitizeString(req.query.fulfillmentMode, 30) || 'all';
    const listingSource = sanitizeString(req.query.listingSource, 30) || 'all';
    const search = sanitizeString(req.query.search, 120);
    const page = Number(req.query.page) || 1;
    const limit = Number(req.query.limit) || 25;
    const paginated = listAdminProductsPaginated({
      approvalStatus,
      category,
      fulfillmentMode,
      listingSource,
      search,
      page,
      limit,
    });
    res.json({
      products: paginated.items,
      total: paginated.total,
      page: paginated.page,
      totalPages: paginated.totalPages,
    });
  });

  app.post('/api/admin/products', requireSuperAdmin, (req: AuthenticatedRequest, res) => {
    const title = sanitizeString(req.body?.title, 140);
    const brand = sanitizeString(req.body?.brand, 80) || 'ZA-SA Atelier';
    const category = sanitizeString(req.body?.category, 40) || 'electronics';
    const subcategory = sanitizeString(req.body?.subcategory, 80) || 'Curated Selection';
    const sku = sanitizeString(req.body?.sku, 40);
    const shortDescription = sanitizeString(req.body?.shortDescription, 500) || title;
    const price = Number(req.body?.price);
    const mrp = Number(req.body?.mrp) || price;
    const stock = Number(req.body?.stock ?? 20);
    const sellerId = sanitizeString(req.body?.sellerId, 60) || 'seller-zasa-direct';
    const fulfillmentMode: FulfillmentMode =
      req.body?.fulfillmentMode === 'seller_managed' ? 'seller_managed' : 'zasa_managed';
    const listingSource = req.body?.listingSource === 'verified_seller' ? 'verified_seller' : 'demo_catalog';
    const approvalStatus: ProductApprovalStatus =
      req.body?.approvalStatus === 'pending_approval' ? 'pending_approval' : 'approved';
    const rawImages = Array.isArray(req.body?.images) ? req.body.images : [];
    const images = rawImages.map(sanitizeImageUrl).filter((u: string | null): u is string => Boolean(u));
    const variants = Array.isArray(req.body?.variants)
      ? req.body.variants.map((v: unknown) => sanitizeString(v, 50)).filter(Boolean)
      : undefined;
    const sizes = Array.isArray(req.body?.sizes)
      ? req.body.sizes.map((s: unknown) => sanitizeString(s, 30)).filter(Boolean)
      : undefined;
    const colors = Array.isArray(req.body?.colors)
      ? req.body.colors.map((c: unknown) => sanitizeString(c, 40)).filter(Boolean)
      : undefined;
    const styleGroupKey = sanitizeString(req.body?.styleGroupKey, 80).toLowerCase();

    if (title.length < 3 || !Number.isFinite(price) || price <= 0) {
      res.status(400).json({ error: 'Valid product title and positive price are required.' });
      return;
    }

    const created = createAdminProduct(
      {
        sku,
        title,
        brand,
        category,
        subcategory,
        images,
        price,
        mrp,
        stock,
        sellerId,
        fulfillmentMode,
        approvalStatus,
        listingSource,
        shortDescription,
        variants,
        sizes,
        colors,
        isTrending: Boolean(req.body?.isTrending),
        isBestSeller: Boolean(req.body?.isBestSeller),
        isNewArrival: req.body?.isNewArrival !== false,
        isExclusiveDeal: Boolean(req.body?.isExclusiveDeal),
        isDailyDeal: Boolean(req.body?.isDailyDeal),
        styleGroupKey,
      },
      req.adminUser!.email,
    );
    res.status(201).json({ product: created });
  });

  app.post('/api/admin/products/bulk-moderate', requireSuperAdmin, (req: AuthenticatedRequest, res) => {
    const rawIds = Array.isArray(req.body?.productIds) ? req.body.productIds : [];
    const productIds = rawIds.map((id: unknown) => sanitizeString(id, 80)).filter(Boolean);
    const validStatuses: ProductApprovalStatus[] = ['pending_approval', 'approved', 'rejected'];
    const rawStatus = req.body?.approvalStatus;
    if (!validStatuses.includes(rawStatus)) {
      res.status(400).json({ error: 'Valid approvalStatus (approved, rejected, or pending_approval) is required.' });
      return;
    }
    if (productIds.length === 0) {
      res.status(400).json({ error: 'Select at least one product to moderate.' });
      return;
    }
    const moderationNote = sanitizeString(req.body?.moderationNote, 300);
    const result = bulkModerateProducts(productIds, rawStatus, moderationNote, req.adminUser!.email);
    res.json(result);
  });

  app.patch('/api/admin/products/:id', requireSuperAdmin, (req: AuthenticatedRequest, res) => {
    const productId = sanitizeString(req.params.id, 80);
    const validStatuses: ProductApprovalStatus[] = ['pending_approval', 'approved', 'rejected'];
    const rawStatus = req.body?.approvalStatus;
    const approvalStatus = validStatuses.includes(rawStatus) ? (rawStatus as ProductApprovalStatus) : undefined;
    const moderationNote =
      typeof req.body?.moderationNote === 'string' ? sanitizeString(req.body.moderationNote, 300) : undefined;
    const title = typeof req.body?.title === 'string' ? sanitizeString(req.body.title, 140) : undefined;
    const brand = typeof req.body?.brand === 'string' ? sanitizeString(req.body.brand, 80) : undefined;
    const category = typeof req.body?.category === 'string' ? sanitizeString(req.body.category, 40) : undefined;
    const subcategory = typeof req.body?.subcategory === 'string' ? sanitizeString(req.body.subcategory, 80) : undefined;
    const shortDescription =
      typeof req.body?.shortDescription === 'string' ? sanitizeString(req.body.shortDescription, 500) : undefined;
    const price = typeof req.body?.price === 'number' && Number.isFinite(req.body.price) ? req.body.price : undefined;
    const mrp = typeof req.body?.mrp === 'number' && Number.isFinite(req.body.mrp) ? req.body.mrp : undefined;
    const stock = typeof req.body?.stock === 'number' && Number.isFinite(req.body.stock) ? req.body.stock : undefined;
    const fulfillmentMode =
      req.body?.fulfillmentMode === 'zasa_managed' || req.body?.fulfillmentMode === 'seller_managed'
        ? (req.body.fulfillmentMode as FulfillmentMode)
        : undefined;
    const listingSource =
      req.body?.listingSource === 'demo_catalog' || req.body?.listingSource === 'verified_seller'
        ? req.body.listingSource
        : undefined;
    const images = Array.isArray(req.body?.images)
      ? req.body.images.map(sanitizeImageUrl).filter((u: string | null): u is string => Boolean(u))
      : undefined;
    const variants = Array.isArray(req.body?.variants)
      ? req.body.variants.map((v: unknown) => sanitizeString(v, 50)).filter(Boolean)
      : undefined;
    const sizes = Array.isArray(req.body?.sizes)
      ? req.body.sizes.map((s: unknown) => sanitizeString(s, 30)).filter(Boolean)
      : undefined;
    const colors = Array.isArray(req.body?.colors)
      ? req.body.colors.map((c: unknown) => sanitizeString(c, 40)).filter(Boolean)
      : undefined;
    const isTrending = typeof req.body?.isTrending === 'boolean' ? req.body.isTrending : undefined;
    const isBestSeller = typeof req.body?.isBestSeller === 'boolean' ? req.body.isBestSeller : undefined;
    const isNewArrival = typeof req.body?.isNewArrival === 'boolean' ? req.body.isNewArrival : undefined;
    const isExclusiveDeal = typeof req.body?.isExclusiveDeal === 'boolean' ? req.body.isExclusiveDeal : undefined;
    const isDailyDeal = typeof req.body?.isDailyDeal === 'boolean' ? req.body.isDailyDeal : undefined;
    const styleGroupKey =
      typeof req.body?.styleGroupKey === 'string' ? sanitizeString(req.body.styleGroupKey, 80).toLowerCase() : undefined;

    const updated = updateProductModeration(
      productId,
      {
        approvalStatus,
        moderationNote,
        title,
        brand,
        category,
        subcategory,
        shortDescription,
        price,
        mrp,
        stock,
        images,
        variants,
        sizes,
        colors,
        fulfillmentMode,
        listingSource,
        isTrending,
        isBestSeller,
        isNewArrival,
        isExclusiveDeal,
        isDailyDeal,
        styleGroupKey,
      },
      req.adminUser!.email,
    );
    if (!updated) {
      res.status(404).json({ error: 'Product not found.' });
      return;
    }
    res.json({ product: updated });
  });

  app.get('/api/admin/products/export-csv', requireSuperAdmin, (req, res) => {
    const category = sanitizeString(req.query.category, 40) || 'all';
    const products = exportProductsForCsv(category);
    const headers = [
      'sku',
      'title',
      'brand',
      'category',
      'subcategory',
      'price',
      'mrp',
      'stock',
      'sizes',
      'colors',
      'variants',
      'fulfillment_mode',
      'listing_source',
      'approval_status',
      'seller_id',
      'is_daily_deal',
      'is_trending',
      'is_best_seller',
      'is_new_arrival',
      'is_exclusive_deal',
      'style_group_key',
      'short_description',
      'image_url',
      'images',
    ];
    const lines = [
      headers.join(','),
      ...products.map((p) =>
        [
          p.sku,
          p.title,
          p.brand,
          p.category,
          p.subcategory,
          p.price,
          p.mrp,
          p.stock,
          (p.sizes || []).join('|'),
          (p.colors || []).join('|'),
          (p.variants || []).join('|'),
          p.fulfillmentMode,
          p.listingSource,
          p.approvalStatus,
          p.sellerId,
          p.isDailyDeal ? 'true' : 'false',
          p.isTrending ? 'true' : 'false',
          p.isBestSeller ? 'true' : 'false',
          p.isNewArrival ? 'true' : 'false',
          p.isExclusiveDeal ? 'true' : 'false',
          p.styleGroupKey || '',
          p.shortDescription,
          p.image,
          (p.images || []).join('|'),
        ]
          .map(neutralizeCsvCell)
          .join(','),
      ),
    ];
    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader('Content-Disposition', `attachment; filename="zasa-catalog-${category}.csv"`);
    res.send(lines.join('\n'));
  });

  app.post('/api/admin/products/preview-bulk', requireSuperAdmin, (req: AuthenticatedRequest, res) => {
    let mapped: BulkProductImportRow[] = [];

    if (Array.isArray(req.body?.rows)) {
      if (req.body.rows.length === 0) {
        res.status(400).json({ error: 'Provide at least one product row in rows[].' });
        return;
      }
      if (req.body.rows.length > 5000) {
        res.status(400).json({ error: 'Maximum 5,000 rows per bulk preview batch.' });
        return;
      }
      mapped = req.body.rows.map((r: unknown) =>
        mapRawBulkRecord(typeof r === 'object' && r ? (r as Record<string, unknown>) : {}, true),
      );
    } else if (typeof req.body?.csv === 'string' && req.body.csv.trim()) {
      const parsedRows = parseCsvRows(req.body.csv);
      if (parsedRows.length < 2) {
        res.status(400).json({ error: 'CSV must include a header row and at least one product row.' });
        return;
      }
      if (parsedRows.length > 5001) {
        res.status(400).json({ error: 'Maximum 5,000 rows per CSV preview batch.' });
        return;
      }
      const header = parsedRows[0].map((h) => h.trim());
      mapped = parsedRows.slice(1).map((cols) => {
        const obj: Record<string, string> = {};
        header.forEach((colName, i) => {
          obj[colName] = cols[i] || '';
        });
        return mapRawBulkRecord(obj, true);
      });
    } else {
      res.status(400).json({ error: 'Provide either rows[] JSON (from Excel/CSV) or csv text.' });
      return;
    }

    res.json(validateBulkImportPreview(mapped));
  });

  app.post('/api/admin/products/import-bulk', requireSuperAdmin, (req: AuthenticatedRequest, res) => {
    let mapped: BulkProductImportRow[] = [];

    if (Array.isArray(req.body?.rows)) {
      if (req.body.rows.length === 0) {
        res.status(400).json({ error: 'Provide at least one product row in rows[].' });
        return;
      }
      if (req.body.rows.length > 5000) {
        res.status(400).json({ error: 'Maximum 5,000 rows per bulk import batch.' });
        return;
      }
      mapped = req.body.rows.map((r: unknown) =>
        mapRawBulkRecord(typeof r === 'object' && r ? (r as Record<string, unknown>) : {}, true),
      );
    } else if (typeof req.body?.csv === 'string' && req.body.csv.trim()) {
      const parsedRows = parseCsvRows(req.body.csv);
      if (parsedRows.length < 2) {
        res.status(400).json({ error: 'CSV must include a header row and at least one product row.' });
        return;
      }
      if (parsedRows.length > 5001) {
        res.status(400).json({ error: 'Maximum 5,000 rows per CSV import batch.' });
        return;
      }
      const header = parsedRows[0].map((h) => h.trim());
      mapped = parsedRows.slice(1).map((cols) => {
        const obj: Record<string, string> = {};
        header.forEach((colName, i) => {
          obj[colName] = cols[i] || '';
        });
        return mapRawBulkRecord(obj, true);
      });
    } else {
      res.status(400).json({ error: 'Provide either rows[] JSON (from Excel/CSV) or csv text.' });
      return;
    }

    const onDuplicate = req.body?.onDuplicate === 'skip' ? 'skip' : 'update';
    const summary = bulkImportProductsCsv(mapped, req.adminUser!.email, { onDuplicate });
    res.json({ ...summary, processed: mapped.length });
  });

  app.post('/api/admin/products/import-csv', requireSuperAdmin, (req: AuthenticatedRequest, res) => {
    const csvText = typeof req.body?.csv === 'string' ? req.body.csv : '';
    if (!csvText.trim()) {
      res.status(400).json({ error: 'CSV content is required.' });
      return;
    }
    const parsedRows = parseCsvRows(csvText);
    if (parsedRows.length < 2) {
      res.status(400).json({ error: 'CSV must include a header row and at least one product row.' });
      return;
    }
    if (parsedRows.length > 5001) {
      res.status(400).json({ error: 'Maximum 5,000 rows per CSV import batch.' });
      return;
    }

    const header = parsedRows[0].map((h) => h.trim());
    const mapped = parsedRows.slice(1).map((cols) => {
      const obj: Record<string, string> = {};
      header.forEach((colName, i) => {
        obj[colName] = cols[i] || '';
      });
      return mapRawBulkRecord(obj, true);
    });

    const onDuplicate = req.body?.onDuplicate === 'skip' ? 'skip' : 'update';
    const summary = bulkImportProductsCsv(mapped, req.adminUser!.email, { onDuplicate });
    res.json({ ...summary, processed: mapped.length });
  });

  app.post('/api/admin/uploads', requireSuperAdmin, (req: AuthenticatedRequest, res) => {
    const files = Array.isArray(req.body?.files) ? req.body.files.slice(0, 6) : [];
    if (files.length === 0) {
      res.status(400).json({ error: 'Provide up to 6 image files as base64 data URLs.' });
      return;
    }

    const mimeToExt: Record<string, string> = {
      'image/jpeg': 'jpg',
      'image/png': 'png',
      'image/webp': 'webp',
    };

    const uploadedUrls: string[] = [];
    for (const item of files) {
      const dataUrl = typeof item?.dataUrl === 'string' ? item.dataUrl : '';
      const match = /^data:(image\/(?:jpeg|png|webp));base64,([A-Za-z0-9+/=]+)$/.exec(dataUrl);
      if (!match) {
        res.status(400).json({ error: 'Only JPEG, PNG, and WEBP image data URLs are supported.' });
        return;
      }
      const mime = match[1];
      const buf = Buffer.from(match[2], 'base64');
      if (buf.length === 0 || buf.length > 2_500_000) {
        res.status(400).json({ error: 'Each uploaded image must be between 1 byte and 2.5 MB.' });
        return;
      }
      if (!verifyImageMagicBytes(buf, mime)) {
        res.status(400).json({ error: 'File contents do not match declared image format.' });
        return;
      }

      const ext = mimeToExt[mime];
      const safeFilename = `img-${Date.now()}-${crypto.randomUUID().slice(0, 8)}.${ext}`;
      const targetPath = path.resolve(UPLOADS_DIR, safeFilename);
      if (!targetPath.startsWith(UPLOADS_DIR + path.sep)) {
        res.status(400).json({ error: 'Invalid upload destination path.' });
        return;
      }
      fs.writeFileSync(targetPath, buf);
      uploadedUrls.push(`/uploads/${safeFilename}`);
    }

    recordAuditLog(req.adminUser!.email, 'UPLOAD_MEDIA', 'uploads', 'batch', `count=${uploadedUrls.length}`);
    res.status(201).json({ urls: uploadedUrls });
  });

  // Protected Promotional Banner Management
  app.get('/api/admin/banners', requireSuperAdmin, (_req, res) => {
    res.json({ banners: listPromotionalBanners(false) });
  });

  app.post('/api/admin/banners', requireSuperAdmin, (req: AuthenticatedRequest, res) => {
    const title = sanitizeString(req.body?.title, 160);
    if (title.length < 3) {
      res.status(400).json({ error: 'Banner title is required.' });
      return;
    }
    const slot =
      req.body?.slot === 'announcement' || req.body?.slot === 'editorial' ? req.body.slot : 'hero';
    const image = sanitizeImageUrl(req.body?.image) || '/src/assets/images/lux_hero_atelier_1796524132640.jpg';
    const ctaPath = sanitizeString(req.body?.ctaPath, 120);
    const created = upsertPromotionalBanner(
      {
        id: sanitizeString(req.body?.id, 40) || undefined,
        slot,
        kicker: sanitizeString(req.body?.kicker, 80) || 'CURATED CAMPAIGN',
        title,
        subtitle: sanitizeString(req.body?.subtitle, 280),
        ctaLabel: sanitizeString(req.body?.ctaLabel, 50) || 'Explore Collection',
        ctaPath: ctaPath.startsWith('/') ? ctaPath : '/products',
        image,
        discountText: sanitizeString(req.body?.discountText, 60),
        isActive: req.body?.isActive !== false,
        displayOrder: Number(req.body?.displayOrder) || 1,
      },
      req.adminUser!.email,
    );
    res.status(201).json({ banner: created });
  });

  app.patch('/api/admin/banners/:id', requireSuperAdmin, (req: AuthenticatedRequest, res) => {
    const id = sanitizeString(req.params.id, 40);
    const existing = listPromotionalBanners(false).find((b) => b.id === id);
    if (!existing) {
      res.status(404).json({ error: 'Promotional banner not found.' });
      return;
    }
    const ctaPath = typeof req.body?.ctaPath === 'string' ? sanitizeString(req.body.ctaPath, 120) : existing.ctaPath;
    const updated = upsertPromotionalBanner(
      {
        id,
        slot:
          req.body?.slot === 'announcement' || req.body?.slot === 'editorial' || req.body?.slot === 'hero'
            ? req.body.slot
            : existing.slot,
        kicker: req.body?.kicker !== undefined ? sanitizeString(req.body.kicker, 80) : existing.kicker,
        title: req.body?.title !== undefined ? sanitizeString(req.body.title, 160) : existing.title,
        subtitle: req.body?.subtitle !== undefined ? sanitizeString(req.body.subtitle, 280) : existing.subtitle,
        ctaLabel: req.body?.ctaLabel !== undefined ? sanitizeString(req.body.ctaLabel, 50) : existing.ctaLabel,
        ctaPath: ctaPath.startsWith('/') ? ctaPath : existing.ctaPath,
        image: sanitizeImageUrl(req.body?.image) || existing.image,
        discountText:
          req.body?.discountText !== undefined ? sanitizeString(req.body.discountText, 60) : existing.discountText,
        isActive: typeof req.body?.isActive === 'boolean' ? req.body.isActive : existing.isActive,
        displayOrder: typeof req.body?.displayOrder === 'number' ? req.body.displayOrder : existing.displayOrder,
      },
      req.adminUser!.email,
    );
    res.json({ banner: updated });
  });

  app.delete('/api/admin/banners/:id', requireSuperAdmin, (req: AuthenticatedRequest, res) => {
    const id = sanitizeString(req.params.id, 40);
    const removed = deletePromotionalBanner(id, req.adminUser!.email);
    if (!removed) {
      res.status(404).json({ error: 'Promotional banner not found.' });
      return;
    }
    res.json({ deleted: true, id });
  });

  // Protected Category Management
  app.get('/api/admin/categories', requireSuperAdmin, (_req, res) => {
    res.json({ categories: listCategories(true) });
  });

  const parseCategorySubcategories = (raw: unknown): string[] => {
    const items = Array.isArray(raw)
      ? raw.map((s) => sanitizeString(s, 60))
      : typeof raw === 'string'
        ? raw.split(',').map((s) => sanitizeString(s, 60))
        : [];
    return Array.from(new Set(items.filter(Boolean))).slice(0, 500);
  };

  app.post('/api/admin/categories', requireSuperAdmin, (req: AuthenticatedRequest, res) => {
    const slug = sanitizeString(req.body?.slug, 60)
      .toLowerCase()
      .replace(/[^a-z0-9-]+/g, '-')
      .replace(/^-+|-+$/g, '');
    const name = sanitizeString(req.body?.name, 80);
    const shortName = sanitizeString(req.body?.shortName, 40) || name;
    const tagline = sanitizeString(req.body?.tagline, 160);
    const description = sanitizeString(req.body?.description, 500);
    const image = sanitizeImageUrl(req.body?.image) || undefined;
    const commissionRate =
      req.body?.commissionRate === null || req.body?.commissionRate === undefined
        ? null
        : Number(req.body.commissionRate);
    const isActive = typeof req.body?.isActive === 'boolean' ? req.body.isActive : true;
    const displayOrder = typeof req.body?.displayOrder === 'number' ? req.body.displayOrder : 10;
    const featuredSubcategories = parseCategorySubcategories(req.body?.featuredSubcategories);

    if (!slug || !name) {
      res.status(400).json({ error: 'Category slug and name are required.' });
      return;
    }

    if (listCategories(true).some((c) => c.slug === slug)) {
      res.status(409).json({ error: `Category slug "${slug}" already exists.` });
      return;
    }

    const cat = upsertCategory(
      {
        slug,
        name,
        shortName,
        tagline,
        description,
        image,
        commissionRate: Number.isFinite(commissionRate) ? commissionRate : null,
        isActive,
        displayOrder,
        featuredSubcategories,
      },
      req.adminUser!.email,
    );
    res.status(201).json({ category: cat });
  });

  app.patch('/api/admin/categories/:slug', requireSuperAdmin, (req: AuthenticatedRequest, res) => {
    const slug = sanitizeString(req.params.slug, 60);
    const existing = listCategories(true).find((c) => c.slug === slug);
    if (!existing) {
      res.status(404).json({ error: 'Category not found.' });
      return;
    }

    const updated = upsertCategory(
      {
        slug,
        name: sanitizeString(req.body?.name, 80) || existing.name,
        shortName: sanitizeString(req.body?.shortName, 40) || existing.shortName,
        tagline: req.body?.tagline !== undefined ? sanitizeString(req.body.tagline, 160) : existing.tagline,
        description: req.body?.description !== undefined ? sanitizeString(req.body.description, 500) : existing.description,
        image:
          req.body?.image !== undefined
            ? sanitizeImageUrl(req.body.image) || existing.image
            : existing.image,
        commissionRate:
          req.body?.commissionRate === undefined
            ? existing.commissionRate
            : req.body.commissionRate === null
              ? null
              : Number(req.body.commissionRate),
        isActive: typeof req.body?.isActive === 'boolean' ? req.body.isActive : existing.isActive,
        displayOrder: typeof req.body?.displayOrder === 'number' ? req.body.displayOrder : existing.displayOrder,
        featuredSubcategories:
          req.body?.featuredSubcategories !== undefined
            ? parseCategorySubcategories(req.body.featuredSubcategories)
            : existing.featuredSubcategories,
      },
      req.adminUser!.email,
    );
    res.json({ category: updated });
  });

  // Protected Order, Delivery & Payment/Commission Management
  app.get('/api/admin/orders', requireSuperAdmin, (req, res) => {
    const orderStatus = sanitizeString(req.query.orderStatus, 30) || 'all';
    const fulfillmentMode = sanitizeString(req.query.fulfillmentMode, 30) || 'all';
    const search = sanitizeString(req.query.search, 120);
    res.json({
      orders: listAdminOrders({ orderStatus, fulfillmentMode, search }),
    });
  });

  app.get('/api/admin/commissions', requireSuperAdmin, (_req, res) => {
    res.json({
      commissions: listCommissionRecords(),
    });
  });

  app.patch('/api/admin/orders/:orderId', requireSuperAdmin, (req: AuthenticatedRequest, res) => {
    const orderId = sanitizeString(req.params.orderId, 40);
    const validOrderStatuses: OrderStatus[] = ['placed', 'processing', 'shipped', 'delivered', 'cancelled'];
    const orderStatus = validOrderStatuses.includes(req.body?.orderStatus)
      ? (req.body.orderStatus as OrderStatus)
      : undefined;
    const paymentState =
      typeof req.body?.paymentState === 'string' ? sanitizeString(req.body.paymentState, 40) : undefined;

    const updated = updateOrderStatusAdmin(orderId, { orderStatus, paymentState }, req.adminUser!.email);
    if (!updated) {
      res.status(404).json({ error: 'Order not found.' });
      return;
    }
    res.json({ order: updated });
  });

  app.patch('/api/admin/sub-orders/:subOrderId', requireSuperAdmin, (req: AuthenticatedRequest, res) => {
    const subOrderId = sanitizeString(req.params.subOrderId, 50);
    const validDelivery: DeliveryStatus[] = [
      'awaiting_dispatch',
      'picked_up',
      'in_transit',
      'out_for_delivery',
      'delivered',
      'exception',
    ];
    const validSettlement: PaymentSettlementStatus[] = [
      'pending_gateway',
      'cod_scheduled',
      'settled_to_seller',
      'held_for_review',
    ];

    const deliveryStatus = validDelivery.includes(req.body?.deliveryStatus)
      ? (req.body.deliveryStatus as DeliveryStatus)
      : undefined;
    const settlementStatus = validSettlement.includes(req.body?.settlementStatus)
      ? (req.body.settlementStatus as PaymentSettlementStatus)
      : undefined;
    const fulfillmentMode =
      req.body?.fulfillmentMode === 'zasa_managed' || req.body?.fulfillmentMode === 'seller_managed'
        ? (req.body.fulfillmentMode as FulfillmentMode)
        : undefined;
    const trackingCode =
      typeof req.body?.trackingCode === 'string' ? sanitizeString(req.body.trackingCode, 60) : undefined;
    const courierPartner =
      typeof req.body?.courierPartner === 'string' ? sanitizeString(req.body.courierPartner, 80) : undefined;

    const updated = updateSubOrderAdmin(
      subOrderId,
      { deliveryStatus, settlementStatus, fulfillmentMode, trackingCode, courierPartner },
      req.adminUser!.email,
    );
    if (!updated) {
      res.status(404).json({ error: 'Sub-order not found.' });
      return;
    }
    res.json({ subOrder: updated });
  });

  // Phase 4 Super Admin Inventory, Payments, Returns & Refunds APIs
  app.get('/api/admin/inventory/low-stock', requireSuperAdmin, (req, res) => {
    const threshold = Math.min(50, Math.max(1, Number(req.query.threshold) || 10));
    res.json({ items: listLowStockProducts(undefined, threshold, 120) });
  });

  app.get('/api/admin/inventory/movements', requireSuperAdmin, (req, res) => {
    const limit = Math.min(200, Math.max(1, Number(req.query.limit) || 80));
    res.json({ movements: listInventoryMovements(undefined, limit) });
  });

  app.get('/api/admin/payments', requireSuperAdmin, (_req, res) => {
    res.json({ payments: listAdminPayments() });
  });

  app.get('/api/admin/payment-attempts', requireSuperAdmin, (req, res) => {
    const orderId = sanitizeString(req.query.orderId, 40) || undefined;
    res.json({ attempts: listPaymentAttempts(orderId) });
  });

  app.get('/api/admin/webhooks', requireSuperAdmin, (_req, res) => {
    res.json({ webhookEvents: listWebhookEvents(100) });
  });

  app.get('/api/admin/cod', requireSuperAdmin, (_req, res) => {
    res.json({ codCollections: listCodCollections() });
  });

  app.patch('/api/admin/cod/:subOrderId', requireSuperAdmin, (req: AuthenticatedRequest, res) => {
    const subOrderId = sanitizeString(req.params.subOrderId, 50);
    const validStatuses: CodCollectionStatus[] = [
      'pending_collection',
      'collected',
      'remitted_to_seller',
      'failed_delivery',
    ];
    const statusRaw = req.body?.collectionStatus;
    if (!validStatuses.includes(statusRaw)) {
      res.status(400).json({ error: 'Valid COD collection status required.' });
      return;
    }
    const collectedAmount =
      typeof req.body?.collectedAmount === 'number' && Number.isFinite(req.body.collectedAmount)
        ? req.body.collectedAmount
        : undefined;
    const collectedBy = sanitizeString(req.body?.collectedBy, 80);
    const collectionReference = sanitizeString(req.body?.collectionReference, 100);
    const notes = sanitizeString(req.body?.notes, 240);

    const result = updateCodCollectionStatus({
      subOrderId,
      status: statusRaw,
      collectedAmount,
      collectedBy,
      collectionReference,
      notes,
      actorRole: 'super_admin',
      actorEmail: req.adminUser!.email,
    });
    if (result.code === 'NOT_FOUND') {
      res.status(404).json({ error: result.error });
      return;
    }
    if (result.code === 'INVALID_TRANSITION') {
      res.status(409).json({ error: result.error });
      return;
    }
    res.json({ codCollection: result.codCollection });
  });

  app.patch('/api/admin/payments/:paymentId', requireSuperAdmin, (req: AuthenticatedRequest, res) => {
    const paymentId = sanitizeString(req.params.paymentId, 50);
    const validStates = [
      'pending_gateway',
      'captured',
      'failed',
      'cod_scheduled',
      'cod_collected',
      'settled_to_seller',
      'held_for_review',
      'voided',
      'refunded',
    ];
    const status = validStates.includes(req.body?.status) ? String(req.body.status) : '';
    const providerReference = sanitizeString(req.body?.providerReference, 100);
    if (!status) {
      res.status(400).json({ error: 'Valid payment reconciliation status is required.' });
      return;
    }
    const updated = updateAdminPaymentStatus(paymentId, status, providerReference, req.adminUser!.email);
    if (!updated) {
      res.status(404).json({ error: 'Payment record not found.' });
      return;
    }
    res.json({ payment: updated });
  });

  app.post('/api/admin/payments/:paymentId/refund', requireSuperAdmin, async (req: AuthenticatedRequest, res) => {
    const paymentId = sanitizeString(req.params.paymentId, 50);
    const payment = getPaymentById(paymentId);
    if (!payment) {
      res.status(404).json({ error: 'Payment record not found.' });
      return;
    }
    if (payment.status === 'refunded') {
      res.status(409).json({ error: 'This payment has already been refunded.' });
      return;
    }
    const payableForRefund =
      payment.status === 'captured' ||
      payment.status === 'settled_to_seller' ||
      payment.status === 'cod_collected' ||
      payment.status === 'refund_pending';
    if (!payableForRefund) {
      res.status(409).json({
        error: `Payments in "${payment.status}" state cannot be refunded. Only captured or collected payments can be refunded.`,
      });
      return;
    }

    const amount =
      typeof req.body?.amount === 'number' && Number.isFinite(req.body.amount)
        ? Math.round(req.body.amount)
        : payment.amount;
    if (amount < 1 || amount > payment.amount) {
      res.status(400).json({ error: `Refund amount must be between ₹1 and ₹${payment.amount}.` });
      return;
    }
    const note = sanitizeString(req.body?.methodNote, 240);

    let razorpayRefundId = '';
    let gatewayStatus: RefundRecord['gatewayStatus'] = 'manual_reconciled';

    if (payment.paymentProvider === 'razorpay' && payment.razorpayPaymentId) {
      const cfg = getRazorpayConfig();
      if (!cfg.razorpayConfigured || cfg.razorpayMode === 'live_locked') {
        res.status(503).json({
          error: 'Razorpay Refund API is unavailable (keys unconfigured or live mode locked).',
        });
        return;
      }
      const rzpRefund = await razorpayApiRequest<{ id: string; status: string }>(
        'POST',
        `/payments/${encodeURIComponent(payment.razorpayPaymentId)}/refund`,
        {
          amount: Math.round(amount * 100),
          notes: {
            zasaOrderId: payment.orderId,
            processedBy: req.adminUser!.email,
            note: note || 'Admin refund',
          },
        },
      );
      if (!rzpRefund.ok) {
        res.status(502).json({
          error: `Razorpay Refund API failed: ${rzpRefund.error}. Payment status unchanged.`,
        });
        return;
      }
      razorpayRefundId = rzpRefund.data.id;
      gatewayStatus = 'razorpay_processed';
    }

    const result = createDirectPaymentRefund({
      paymentId,
      amount,
      methodNote:
        note ||
        (gatewayStatus === 'razorpay_processed'
          ? `Razorpay refund ${razorpayRefundId} issued by Super Admin`
          : 'Manual / COD refund reconciled by Super Admin'),
      razorpayRefundId,
      gatewayStatus,
      adminEmail: req.adminUser!.email,
    });

    if (result.error) {
      res.status(400).json({ error: result.error });
      return;
    }

    res.json({
      refund: result.refund,
      payment: result.payment,
    });
  });

  app.get('/api/admin/returns', requireSuperAdmin, (_req, res) => {
    res.json({ returns: listAdminReturns() });
  });

  app.patch('/api/admin/returns/:returnId', requireSuperAdmin, async (req: AuthenticatedRequest, res) => {
    const returnId = sanitizeString(req.params.returnId, 40);
    const actionRaw = sanitizeString(req.body?.action, 30);
    const note = sanitizeString(req.body?.resolutionNote, 300);
    const restock = req.body?.restock !== false;

    if (
      actionRaw !== 'approve' &&
      actionRaw !== 'reject' &&
      actionRaw !== 'mark_received' &&
      actionRaw !== 'issue_refund'
    ) {
      res.status(400).json({ error: 'Valid return action required: approve, reject, mark_received, or issue_refund.' });
      return;
    }

    let gatewayRefund: { razorpayRefundId?: string; gatewayStatus: RefundRecord['gatewayStatus'] } | undefined;
    if (actionRaw === 'issue_refund') {
      const ctx = getReturnRefundContext(returnId);
      if (!ctx) {
        res.status(404).json({ error: 'Return request not found.' });
        return;
      }
      const retStatus = String(ctx.returnRow.status);
      if (retStatus !== 'approved' && retStatus !== 'received') {
        res.status(409).json({ error: 'Return must be approved or received before issuing a refund.' });
        return;
      }
      if (
        ctx.payment &&
        ctx.payment.paymentProvider === 'razorpay' &&
        ctx.payment.razorpayPaymentId &&
        (ctx.payment.status === 'captured' || ctx.payment.status === 'settled_to_seller')
      ) {
        const cfg = getRazorpayConfig();
        if (!cfg.razorpayConfigured || cfg.razorpayMode === 'live_locked') {
          res.status(503).json({
            error: 'Razorpay Refund API is unavailable (keys unconfigured or live mode locked).',
          });
          return;
        }
        const refundAmount = Number(ctx.returnRow.refund_amount);
        const rzpRefund = await razorpayApiRequest<{ id: string }>(
          'POST',
          `/payments/${encodeURIComponent(ctx.payment.razorpayPaymentId)}/refund`,
          {
            amount: Math.round(refundAmount * 100),
            notes: {
              returnId,
              orderId: String(ctx.returnRow.order_id),
              processedBy: req.adminUser!.email,
            },
          },
        );
        if (!rzpRefund.ok) {
          res.status(502).json({
            error: `Razorpay Refund API rejected refund request: ${rzpRefund.error}`,
          });
          return;
        }
        gatewayRefund = {
          razorpayRefundId: rzpRefund.data.id,
          gatewayStatus: 'razorpay_processed',
        };
      } else {
        gatewayRefund = { gatewayStatus: 'manual_reconciled' };
      }
    }

    const result = processReturnAction(
      { role: 'super_admin', email: req.adminUser!.email },
      returnId,
      actionRaw,
      note,
      restock,
      gatewayRefund,
    );
    if (result.code === 'NOT_FOUND') {
      res.status(404).json({ error: result.error });
      return;
    }
    if (result.code === 'INVALID_TRANSITION') {
      res.status(409).json({ error: result.error });
      return;
    }
    res.json({ returnRequest: result.returnRequest, refund: result.refund });
  });

  app.get('/api/admin/refunds', requireSuperAdmin, (_req, res) => {
    res.json({ refunds: listAdminRefunds() });
  });

  app.patch('/api/admin/refunds/:refundId', requireSuperAdmin, (req: AuthenticatedRequest, res) => {
    const refundId = sanitizeString(req.params.refundId, 40);
    const validStatuses: RefundStatus[] = ['pending', 'approved', 'processed_manual', 'failed'];
    const status = validStatuses.includes(req.body?.status) ? (req.body.status as RefundStatus) : null;
    const methodNote = sanitizeString(req.body?.methodNote, 240);
    if (!status) {
      res.status(400).json({ error: 'Valid refund status required.' });
      return;
    }
    const updated = updateAdminRefundStatus(refundId, status, methodNote, req.adminUser!.email);
    if (!updated) {
      res.status(404).json({ error: 'Refund record not found.' });
      return;
    }
    res.json({ refund: updated });
  });

  // Protected Customer Management, Review Moderation & Support Tickets
  app.get('/api/admin/customers', requireSuperAdmin, (req, res) => {
    const search = sanitizeString(req.query.search, 120);
    res.json({ customers: listAdminCustomers(search) });
  });

  app.get('/api/admin/customers/:id', requireSuperAdmin, (req, res) => {
    const id = sanitizeString(req.params.id, 60);
    const detail = getAdminCustomerDetail(id);
    if (!detail) {
      res.status(404).json({ error: 'Customer not found.' });
      return;
    }
    res.json(detail);
  });

  app.patch('/api/admin/customers/:id', requireSuperAdmin, (req: AuthenticatedRequest, res) => {
    const id = sanitizeString(req.params.id, 60);
    const existing = listAdminCustomers().find((c) => c.id === id);
    if (!existing) {
      res.status(404).json({ error: 'Customer not found.' });
      return;
    }
    const status =
      req.body?.status === 'suspended'
        ? 'suspended'
        : req.body?.status === 'active'
          ? 'active'
          : existing.status;
    const extra: { emailVerified?: boolean; phoneVerified?: boolean } = {};
    if (typeof req.body?.emailVerified === 'boolean') extra.emailVerified = req.body.emailVerified;
    if (typeof req.body?.phoneVerified === 'boolean') extra.phoneVerified = req.body.phoneVerified;

    const updated = updateCustomerStatusAdmin(id, status as CustomerAccountStatus, req.adminUser!.email, extra);
    if (!updated) {
      res.status(404).json({ error: 'Customer not found.' });
      return;
    }
    res.json({ customer: updated });
  });

  app.get('/api/admin/reviews', requireSuperAdmin, (req, res) => {
    const status = sanitizeString(req.query.status, 30);
    res.json({ reviews: listAdminReviews(status) });
  });

  app.patch('/api/admin/reviews/:reviewId', requireSuperAdmin, (req: AuthenticatedRequest, res) => {
    const reviewId = sanitizeString(req.params.reviewId, 40);
    const valid: ReviewModerationStatus[] = ['approved', 'pending', 'rejected'];
    const moderationStatus = valid.includes(req.body?.moderationStatus)
      ? (req.body.moderationStatus as ReviewModerationStatus)
      : null;
    const moderationNote = sanitizeString(req.body?.moderationNote, 240);
    if (!moderationStatus) {
      res.status(400).json({ error: 'Valid moderationStatus (approved, pending, rejected) required.' });
      return;
    }
    const updated = moderateReviewAdmin(reviewId, moderationStatus, moderationNote, req.adminUser!.email);
    if (!updated) {
      res.status(404).json({ error: 'Review not found.' });
      return;
    }
    res.json({ review: updated });
  });

  app.get('/api/admin/support/tickets', requireSuperAdmin, (req, res) => {
    const status = sanitizeString(req.query.status, 30);
    res.json({ tickets: listAdminSupportTickets(status) });
  });

  app.patch('/api/admin/support/tickets/:id', requireSuperAdmin, (req: AuthenticatedRequest, res) => {
    const ticketId = sanitizeString(req.params.id, 40);
    const validStatuses: SupportTicketStatus[] = ['open', 'in_progress', 'resolved', 'closed'];
    const status = validStatuses.includes(req.body?.status)
      ? (req.body.status as SupportTicketStatus)
      : undefined;
    const replyMessage = sanitizeString(req.body?.replyMessage, 2000);
    if (!status && !replyMessage) {
      res.status(400).json({ error: 'Provide a ticket status change or reply message.' });
      return;
    }
    const updated = updateAdminSupportTicket(ticketId, {
      status,
      replyMessage,
      adminEmail: req.adminUser!.email,
    });
    if (!updated) {
      res.status(404).json({ error: 'Support ticket not found.' });
      return;
    }
    res.json({ ticket: updated });
  });

  // Protected Coupons & Loyalty Rewards Governance (Super Admin)
  app.get('/api/admin/coupons', requireSuperAdmin, (_req, res) => {
    res.json({ coupons: listAdminCoupons() });
  });

  app.post('/api/admin/coupons', requireSuperAdmin, (req: AuthenticatedRequest, res) => {
    const discountType: CouponDiscountType = req.body?.discountType === 'flat' ? 'flat' : 'percent';
    const result = upsertAdminCoupon({
      code: sanitizeString(req.body?.code, 32),
      title: sanitizeString(req.body?.title, 100),
      description: sanitizeString(req.body?.description, 240),
      discountType,
      discountValue: Number(req.body?.discountValue),
      maxDiscount:
        req.body?.maxDiscount !== undefined && req.body?.maxDiscount !== null && req.body?.maxDiscount !== ''
          ? Number(req.body.maxDiscount)
          : null,
      minOrderAmount: Number(req.body?.minOrderAmount ?? 0),
      applicableCategory: sanitizeString(req.body?.applicableCategory, 40) || 'all',
      usageLimit:
        req.body?.usageLimit !== undefined && req.body?.usageLimit !== null && req.body?.usageLimit !== ''
          ? Number(req.body.usageLimit)
          : null,
      perCustomerLimit: Number(req.body?.perCustomerLimit ?? 1),
      isActive: req.body?.isActive !== false,
      startsAt: sanitizeString(req.body?.startsAt, 40),
      expiresAt: sanitizeString(req.body?.expiresAt, 40),
      adminEmail: req.adminUser!.email,
    });
    if (result.error || !result.coupon) {
      res.status(400).json({ error: result.error || 'Could not create coupon.' });
      return;
    }
    res.status(201).json({ coupon: result.coupon });
  });

  app.patch('/api/admin/coupons/:id', requireSuperAdmin, (req: AuthenticatedRequest, res) => {
    const id = sanitizeString(req.params.id, 40);
    const existing = listAdminCoupons().find((c) => c.id === id);
    if (!existing) {
      res.status(404).json({ error: 'Coupon not found.' });
      return;
    }
    const result = upsertAdminCoupon({
      id,
      code: req.body?.code !== undefined ? sanitizeString(req.body.code, 32) : existing.code,
      title: req.body?.title !== undefined ? sanitizeString(req.body.title, 100) : existing.title,
      description: req.body?.description !== undefined ? sanitizeString(req.body.description, 240) : existing.description,
      discountType:
        req.body?.discountType === 'flat' || req.body?.discountType === 'percent'
          ? (req.body.discountType as CouponDiscountType)
          : existing.discountType,
      discountValue:
        req.body?.discountValue !== undefined ? Number(req.body.discountValue) : existing.discountValue,
      maxDiscount:
        req.body?.maxDiscount !== undefined
          ? req.body.maxDiscount === null || req.body.maxDiscount === ''
            ? null
            : Number(req.body.maxDiscount)
          : existing.maxDiscount,
      minOrderAmount:
        req.body?.minOrderAmount !== undefined ? Number(req.body.minOrderAmount) : existing.minOrderAmount,
      applicableCategory:
        req.body?.applicableCategory !== undefined
          ? sanitizeString(req.body.applicableCategory, 40)
          : existing.applicableCategory,
      usageLimit:
        req.body?.usageLimit !== undefined
          ? req.body.usageLimit === null || req.body.usageLimit === ''
            ? null
            : Number(req.body.usageLimit)
          : existing.usageLimit,
      perCustomerLimit:
        req.body?.perCustomerLimit !== undefined ? Number(req.body.perCustomerLimit) : existing.perCustomerLimit,
      isActive: typeof req.body?.isActive === 'boolean' ? req.body.isActive : existing.isActive,
      startsAt: req.body?.startsAt !== undefined ? sanitizeString(req.body.startsAt, 40) : existing.startsAt,
      expiresAt: req.body?.expiresAt !== undefined ? sanitizeString(req.body.expiresAt, 40) : existing.expiresAt,
      adminEmail: req.adminUser!.email,
    });
    if (result.error || !result.coupon) {
      res.status(400).json({ error: result.error || 'Could not update coupon.' });
      return;
    }
    res.json({ coupon: result.coupon });
  });

  app.delete('/api/admin/coupons/:id', requireSuperAdmin, (req: AuthenticatedRequest, res) => {
    const id = sanitizeString(req.params.id, 40);
    const deleted = deleteAdminCoupon(id, req.adminUser!.email);
    if (!deleted) {
      res.status(404).json({ error: 'Coupon not found.' });
      return;
    }
    res.json({ deleted: true });
  });

  app.get('/api/admin/rewards', requireSuperAdmin, (_req, res) => {
    res.json(listAdminRewardsOverview());
  });

  app.post('/api/admin/rewards/:customerId/adjust', requireSuperAdmin, (req: AuthenticatedRequest, res) => {
    const customerId = sanitizeString(req.params.customerId, 60);
    const pointsDelta = Number(req.body?.pointsDelta);
    const reason = sanitizeString(req.body?.reason, 200);
    if (!Number.isFinite(pointsDelta) || pointsDelta === 0 || reason.length < 3) {
      res.status(400).json({ error: 'Non-zero pointsDelta and a clear reason (3+ chars) are required.' });
      return;
    }
    const result = adjustCustomerRewardPointsAdmin({
      customerId,
      pointsDelta,
      reason,
      adminEmail: req.adminUser!.email,
    });
    if (result.error || !result.summary) {
      res.status(400).json({ error: result.error || 'Could not adjust customer points.' });
      return;
    }
    res.json({ summary: result.summary });
  });

  // Protected Reports & Inquiries
  app.get('/api/admin/reports', requireSuperAdmin, (_req, res) => {
    res.json({
      stats: getAdminDashboardStats(),
      analytics: getReportsAnalytics(),
    });
  });

  app.get('/api/admin/inquiries', requireSuperAdmin, (_req, res) => {
    const rows = db
      .prepare('SELECT id, name, email, topic, message, status, submitted_at FROM contact_inquiries ORDER BY submitted_at DESC')
      .all() as Array<{
      id: string;
      name: string;
      email: string;
      topic: string;
      message: string;
      status: string;
      submitted_at: string;
    }>;
    res.json({
      inquiries: rows.map((r) => ({
        id: r.id,
        name: r.name,
        email: r.email,
        topic: r.topic,
        message: r.message,
        status: r.status,
        submittedAt: r.submitted_at,
      })),
    });
  });

  app.patch('/api/admin/inquiries/:id', requireSuperAdmin, (req: AuthenticatedRequest, res) => {
    const id = sanitizeString(req.params.id, 40);
    const status = req.body?.status === 'resolved' ? 'resolved' : 'open';
    const result = db.prepare('UPDATE contact_inquiries SET status = ? WHERE id = ?').run(status, id);
    if (result.changes === 0) {
      res.status(404).json({ error: 'Inquiry not found.' });
      return;
    }
    recordAuditLog(req.adminUser!.email, 'UPDATE_INQUIRY', 'inquiry', id, `status=${status}`);
    res.json({ id, status });
  });

  // Protected Website Settings
  app.get('/api/admin/settings', requireSuperAdmin, (_req, res) => {
    res.json({ settings: getWebsiteSettings() });
  });

  app.patch('/api/admin/settings', requireSuperAdmin, (req: AuthenticatedRequest, res) => {
    const body = req.body || {};
    const patch: Record<string, unknown> = {};
    if (typeof body.siteName === 'string' && body.siteName.trim()) patch.siteName = sanitizeString(body.siteName, 80);
    if (typeof body.ownerName === 'string' && body.ownerName.trim()) patch.ownerName = sanitizeString(body.ownerName, 80);
    if (typeof body.footerCredit === 'string' && body.footerCredit.trim()) patch.footerCredit = sanitizeString(body.footerCredit, 120);
    if (typeof body.supportEmail === 'string' && isValidEmail(body.supportEmail.trim())) patch.supportEmail = body.supportEmail.trim();
    if (typeof body.defaultCommissionRate === 'number' && Number.isFinite(body.defaultCommissionRate)) {
      patch.defaultCommissionRate = Math.min(0.5, Math.max(0, body.defaultCommissionRate));
    }
    if (typeof body.zasaFreeShippingThreshold === 'number' && body.zasaFreeShippingThreshold >= 0) {
      patch.zasaFreeShippingThreshold = Math.round(body.zasaFreeShippingThreshold);
    }
    if (typeof body.zasaShippingFee === 'number' && body.zasaShippingFee >= 0) {
      patch.zasaShippingFee = Math.round(body.zasaShippingFee);
    }
    if (typeof body.sellerFreeShippingThreshold === 'number' && body.sellerFreeShippingThreshold >= 0) {
      patch.sellerFreeShippingThreshold = Math.round(body.sellerFreeShippingThreshold);
    }
    if (typeof body.sellerShippingFee === 'number' && body.sellerShippingFee >= 0) {
      patch.sellerShippingFee = Math.round(body.sellerShippingFee);
    }
    if (typeof body.requireSellerApproval === 'boolean') patch.requireSellerApproval = body.requireSellerApproval;
    if (typeof body.requireProductApproval === 'boolean') patch.requireProductApproval = body.requireProductApproval;
    if (typeof body.maintenanceMode === 'boolean') patch.maintenanceMode = body.maintenanceMode;

    const updated = updateWebsiteSettings(patch, req.adminUser!.email);
    res.json({ settings: updated });
  });

  app.use((err: unknown, _req: Request, res: Response, _next: NextFunction) => {
    if (err instanceof SyntaxError && 'status' in err) {
      res.status(400).json({ error: 'Malformed JSON request payload.' });
      return;
    }
    console.error('Unhandled API error:', err);
    if (!res.headersSent) {
      res.status(500).json({ error: 'Internal server error. Please try again.' });
    }
  });

  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`ZA-SA E-COMMERCE server listening on http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start ZA-SA E-COMMERCE server:', err);
  process.exit(1);
});
