import React, { useCallback, useEffect, useState } from 'react';
import {
  BarChart3,
  ExternalLink,
  FolderTree,
  LayoutDashboard,
  Lock,
  LogOut,
  Megaphone,
  Menu,
  PackageCheck,
  RefreshCw,
  RotateCcw,
  Settings,
  ShieldCheck,
  ShoppingBag,
  Store,
  Tag,
  Truck,
  UserCheck,
  Users,
  Wallet,
  X,
} from 'lucide-react';
import { useStore } from '../../context/StoreContext.tsx';
import {
  AdminAuditLog,
  AdminCategoryRecord,
  AdminCustomerRecord,
  AdminDashboardStats,
  AdminOrderRecord,
  AdminProductRecord,
  AdminRewardOverviewItem,
  AdminSellerRecord,
  BulkValidationPreviewResponse,
  CodCollectionRecord,
  CodCollectionStatus,
  CommissionRecord,
  CouponDiscountType,
  CouponRecord,
  CustomerAccountStatus,
  CustomerAddress,
  CustomerProfile,
  CustomerRewardsSummary,
  DeliveryStatus,
  FulfillmentMode,
  InventoryMovementRecord,
  LowStockProductItem,
  NewsletterSubscriber,
  OrderStatus,
  PaymentAttemptRecord,
  PaymentRecord,
  PaymentSettlementStatus,
  ProductApprovalStatus,
  ProductReviewRecord,
  PromotionalBanner,
  RefundRecord,
  RefundStatus,
  ReturnRequestRecord,
  ReturnStatus,
  ReviewModerationStatus,
  RewardTransactionRecord,
  SellerApprovalStatus,
  SupportTicketRecord,
  SupportTicketStatus,
  WebhookEventRecord,
  WebsiteSettings,
} from '../../shared/marketplace.ts';
import {
  AdminBannersTab,
  AdminCategoriesTab,
  AdminOverviewTab,
  AdminProductsTab,
  AdminSellersTab,
} from './AdminCatalogModules.tsx';
import {
  AdminCommissionsTab,
  AdminCouponsRewardsTab,
  AdminCustomersTab,
  AdminDeliveryTab,
  AdminOrdersTab,
  AdminProfileTab,
  AdminReportsTab,
  AdminReturnsTab,
  AdminSettingsTab,
} from './AdminOperationsModules.tsx';

type AdminTab =
  | 'overview'
  | 'sellers'
  | 'products'
  | 'categories'
  | 'banners'
  | 'orders'
  | 'returns'
  | 'customers'
  | 'coupons'
  | 'commissions'
  | 'delivery'
  | 'reports'
  | 'settings'
  | 'profile';

interface InquiryRecord {
  id: string;
  name: string;
  email: string;
  topic: string;
  message: string;
  status: string;
  submittedAt: string;
}

interface ReportsAnalytics {
  byCategory: Array<{
    category: string;
    skuCount: number;
    demoCount?: number;
    verifiedCount?: number;
    totalStock: number;
    avgPrice: number;
  }>;
  bySeller: Array<{
    sellerId: string;
    sellerName: string;
    subOrderCount: number;
    grossSales: number;
    commissionEarned: number;
    netPayout: number;
  }>;
  byDeliveryMode: Array<{ mode: FulfillmentMode; count: number; gmv: number }>;
  orderStatusBreakdown?: Array<{ status: OrderStatus; count: number; gmv: number }>;
  returnsSummary?: Array<{ status: ReturnStatus; count: number; amount: number }>;
  auditLogs: AdminAuditLog[];
  newsletterSubscribers?: NewsletterSubscriber[];
}

const NAV_ITEMS: Array<{ id: AdminTab; label: string; icon: React.ComponentType<{ className?: string }> }> = [
  { id: 'overview', label: 'Overview', icon: LayoutDashboard },
  { id: 'sellers', label: 'Sellers', icon: Store },
  { id: 'products', label: 'Catalog & CSV', icon: PackageCheck },
  { id: 'categories', label: 'Categories', icon: FolderTree },
  { id: 'banners', label: 'Banners', icon: Megaphone },
  { id: 'orders', label: 'Orders', icon: ShoppingBag },
  { id: 'returns', label: 'Returns & Refunds', icon: RotateCcw },
  { id: 'customers', label: 'Customers', icon: Users },
  { id: 'coupons', label: 'Coupons & Rewards', icon: Tag },
  { id: 'commissions', label: 'Payments & Commission', icon: Wallet },
  { id: 'delivery', label: 'Delivery', icon: Truck },
  { id: 'reports', label: 'Reports & Inquiries', icon: BarChart3 },
  { id: 'settings', label: 'Website Settings', icon: Settings },
  { id: 'profile', label: 'Admin Profile', icon: UserCheck },
];

export function AdminDashboardPage() {
  const {
    adminUser,
    adminToken,
    setAdminSession,
    adminLogout,
    navigate,
    siteSettings,
    readiness,
    refreshStorefrontData,
    showToast,
    toast,
  } = useStore();

  const [activeTab, setActiveTab] = useState<AdminTab>('overview');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [stats, setStats] = useState<AdminDashboardStats | null>(null);
  const [dashboardSettings, setDashboardSettings] = useState<WebsiteSettings>(siteSettings);
  const [pendingSellers, setPendingSellers] = useState<AdminSellerRecord[]>([]);
  const [pendingProducts, setPendingProducts] = useState<AdminProductRecord[]>([]);
  const [recentOrders, setRecentOrders] = useState<AdminOrderRecord[]>([]);
  const [auditLogs, setAuditLogs] = useState<AdminAuditLog[]>([]);

  const [sellers, setSellers] = useState<AdminSellerRecord[]>([]);
  const [categories, setCategories] = useState<AdminCategoryRecord[]>([]);
  const [banners, setBanners] = useState<PromotionalBanner[]>([]);
  const [orders, setOrders] = useState<AdminOrderRecord[]>([]);
  const [customers, setCustomers] = useState<AdminCustomerRecord[]>([]);
  const [analytics, setAnalytics] = useState<ReportsAnalytics>({
    byCategory: [],
    bySeller: [],
    byDeliveryMode: [],
    auditLogs: [],
    newsletterSubscribers: [],
  });
  const [inquiries, setInquiries] = useState<InquiryRecord[]>([]);
  const [commissions, setCommissions] = useState<CommissionRecord[]>([]);
  const [lowStockItems, setLowStockItems] = useState<LowStockProductItem[]>([]);
  const [inventoryMovements, setInventoryMovements] = useState<InventoryMovementRecord[]>([]);
  const [payments, setPayments] = useState<PaymentRecord[]>([]);
  const [codCollections, setCodCollections] = useState<CodCollectionRecord[]>([]);
  const [paymentAttempts, setPaymentAttempts] = useState<PaymentAttemptRecord[]>([]);
  const [webhookEvents, setWebhookEvents] = useState<WebhookEventRecord[]>([]);
  const [returnsList, setReturnsList] = useState<ReturnRequestRecord[]>([]);
  const [refundsList, setRefundsList] = useState<RefundRecord[]>([]);
  const [reviewsList, setReviewsList] = useState<ProductReviewRecord[]>([]);
  const [supportTickets, setSupportTickets] = useState<SupportTicketRecord[]>([]);
  const [coupons, setCoupons] = useState<CouponRecord[]>([]);
  const [rewardBalances, setRewardBalances] = useState<AdminRewardOverviewItem[]>([]);
  const [rewardTransactions, setRewardTransactions] = useState<RewardTransactionRecord[]>([]);

  const adminFetch = useCallback(
    async (url: string, init?: RequestInit) => {
      if (!adminToken) {
        throw new Error('Super Admin authentication token required.');
      }
      const res = await fetch(url, {
        ...init,
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${adminToken}`,
          ...(init?.headers || {}),
        },
      });
      const data = await res.json().catch(() => ({}));
      if (res.status === 401) {
        adminLogout();
        navigate('/admin/login');
        throw new Error(data?.error || 'Super Admin session expired. Please sign in again.');
      }
      if (!res.ok) {
        throw new Error(data?.error || `Request failed (${res.status})`);
      }
      return data;
    },
    [adminToken, adminLogout, navigate],
  );

  const loadAllAdminData = useCallback(
    async (silent = false) => {
      if (!adminToken) return;
      if (silent) setRefreshing(true);
      else setLoading(true);
      setError(null);

      try {
        const [
          dash,
          sellersRes,
          catsRes,
          bannersRes,
          ordersRes,
          custsRes,
          reportsRes,
          inqRes,
          commRes,
          lowStockRes,
          movementsRes,
          paymentsRes,
          codRes,
          attemptsRes,
          webhooksRes,
          returnsRes,
          refundsRes,
          reviewsRes,
          ticketsRes,
          couponsRes,
          rewardsRes,
        ] = await Promise.all([
          adminFetch('/api/admin/dashboard'),
          adminFetch('/api/admin/sellers'),
          adminFetch('/api/admin/categories'),
          adminFetch('/api/admin/banners'),
          adminFetch('/api/admin/orders'),
          adminFetch('/api/admin/customers'),
          adminFetch('/api/admin/reports'),
          adminFetch('/api/admin/inquiries'),
          adminFetch('/api/admin/commissions'),
          adminFetch('/api/admin/inventory/low-stock?threshold=10'),
          adminFetch('/api/admin/inventory/movements?limit=100'),
          adminFetch('/api/admin/payments'),
          adminFetch('/api/admin/cod'),
          adminFetch('/api/admin/payment-attempts'),
          adminFetch('/api/admin/webhooks'),
          adminFetch('/api/admin/returns'),
          adminFetch('/api/admin/refunds'),
          adminFetch('/api/admin/reviews'),
          adminFetch('/api/admin/support/tickets'),
          adminFetch('/api/admin/coupons'),
          adminFetch('/api/admin/rewards'),
        ]);

        setStats(dash.stats);
        if (dash.settings) setDashboardSettings(dash.settings);
        setPendingSellers(dash.pendingSellers || []);
        setPendingProducts(dash.pendingProducts || []);
        setRecentOrders(dash.recentOrders || []);
        setAuditLogs(dash.auditLogs || []);

        setSellers(sellersRes.sellers || []);
        setCategories(catsRes.categories || []);
        setBanners(bannersRes.banners || []);
        setOrders(ordersRes.orders || []);
        setCustomers(custsRes.customers || []);
        if (reportsRes.analytics) setAnalytics(reportsRes.analytics);
        setInquiries(inqRes.inquiries || []);
        setCommissions(commRes.commissions || []);
        setLowStockItems(lowStockRes.items || []);
        setInventoryMovements(movementsRes.movements || []);
        setPayments(paymentsRes.payments || []);
        setCodCollections(codRes.codCollections || []);
        setPaymentAttempts(attemptsRes.attempts || []);
        setWebhookEvents(webhooksRes.webhookEvents || []);
        setReturnsList(returnsRes.returns || []);
        setRefundsList(refundsRes.refunds || []);
        setReviewsList(reviewsRes.reviews || []);
        setSupportTickets(ticketsRes.tickets || []);
        setCoupons(couponsRes.coupons || []);
        setRewardBalances(rewardsRes.balances || []);
        setRewardTransactions(rewardsRes.recentTransactions || []);
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Unable to load Super Admin data.');
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [adminToken, adminFetch],
  );

  useEffect(() => {
    if (adminToken && adminUser) {
      loadAllAdminData(false);
    } else {
      setLoading(false);
    }
  }, [adminToken, adminUser, loadAllAdminData]);

  // Protected Route Guard
  if (!adminToken || !adminUser) {
    return (
      <div className="min-h-screen bg-[#090909] text-[#F7F5F0] flex items-center justify-center p-4">
        <div className="max-w-md w-full bg-[#171717] border border-[#D4AF67]/40 p-8 text-center space-y-4">
          <div className="w-12 h-12 bg-[#090909] border border-[#D4AF67]/50 text-[#D4AF67] flex items-center justify-center mx-auto">
            <Lock className="w-6 h-6" />
          </div>
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-[#D4AF67]">
              Protected Executive Route
            </p>
            <h1 className="font-display text-2xl font-semibold text-[#F7F5F0] mt-1">
              Super Admin Authorization Required
            </h1>
            <p className="text-sm text-[#F5F5F5]/75 mt-2">
              Sign in with server-verified Super Admin credentials to manage sellers, catalog SKUs, CSV imports, banners, and commissions.
            </p>
          </div>
          <div className="flex flex-col sm:flex-row gap-2.5 pt-2">
            <button
              type="button"
              onClick={() => navigate('/admin/login')}
              className="flex-1 min-h-[44px] bg-[#D4AF67] hover:bg-[#F7F5F0] text-[#090909] text-xs font-semibold uppercase tracking-wider cursor-pointer"
            >
              Super Admin Login
            </button>
            <button
              type="button"
              onClick={() => navigate('/')}
              className="flex-1 min-h-[44px] border border-[#F7F5F0]/25 hover:border-[#D4AF67] text-[#F7F5F0] text-xs font-semibold uppercase tracking-wider cursor-pointer"
            >
              View Storefront
            </button>
          </div>
        </div>
      </div>
    );
  }

  const handleUpdateSeller = async (
    sellerId: string,
    patch: {
      approvalStatus?: SellerApprovalStatus;
      primaryFulfillment?: FulfillmentMode;
      commissionRate?: number | null;
      notes?: string;
    },
  ) => {
    try {
      await adminFetch(`/api/admin/sellers/${encodeURIComponent(sellerId)}`, {
        method: 'PATCH',
        body: JSON.stringify(patch),
      });
      await Promise.all([loadAllAdminData(true), refreshStorefrontData()]);
      showToast('Seller record updated in SQLite', 'success');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Seller update failed', 'error');
    }
  };

  const handleFetchProductsPage = async (params: {
    approvalStatus: string;
    category: string;
    listingSource: string;
    search: string;
    page: number;
  }) => {
    const qs = new URLSearchParams({
      approvalStatus: params.approvalStatus,
      category: params.category,
      listingSource: params.listingSource,
      search: params.search,
      page: String(params.page),
      limit: '25',
    });
    return (await adminFetch(`/api/admin/products?${qs.toString()}`)) as {
      products: AdminProductRecord[];
      total: number;
      page: number;
      totalPages: number;
    };
  };

  const handleCreateProduct = async (payload: Record<string, unknown>) => {
    try {
      await adminFetch('/api/admin/products', {
        method: 'POST',
        body: JSON.stringify(payload),
      });
      await Promise.all([loadAllAdminData(true), refreshStorefrontData()]);
      showToast('Product created & saved to SQLite', 'success');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Product creation failed', 'error');
      throw err;
    }
  };

  const handleUpdateProduct = async (productId: string, patch: Record<string, unknown>) => {
    try {
      await adminFetch(`/api/admin/products/${encodeURIComponent(productId)}`, {
        method: 'PATCH',
        body: JSON.stringify(patch),
      });
      await Promise.all([loadAllAdminData(true), refreshStorefrontData()]);
      showToast('Product updated & synced to storefront', 'success');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Product update failed', 'error');
    }
  };

  const handleUploadMedia = async (files: Array<{ name: string; dataUrl: string }>) => {
    try {
      const data = await adminFetch('/api/admin/uploads', {
        method: 'POST',
        body: JSON.stringify({ files }),
      });
      showToast(`Uploaded ${data.urls.length} image(s)`, 'success');
      return data.urls as string[];
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Image upload failed', 'error');
      return [];
    }
  };

  const handlePreviewBulkImport = async (payload: {
    rows?: Array<Record<string, unknown>>;
    csv?: string;
  }): Promise<BulkValidationPreviewResponse> => {
    const res = await adminFetch('/api/admin/products/preview-bulk', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
    return res as BulkValidationPreviewResponse;
  };

  const handleImportCsv = async (csv: string, onDuplicate: 'update' | 'skip' = 'update') => {
    try {
      const data = await adminFetch('/api/admin/products/import-csv', {
        method: 'POST',
        body: JSON.stringify({ csv, onDuplicate }),
      });
      await Promise.all([loadAllAdminData(true), refreshStorefrontData()]);
      showToast(
        `CSV imported: ${data.inserted} inserted, ${data.updated} updated${data.skipped ? `, ${data.skipped} skipped` : ''}`,
        'success',
      );
      return data as {
        inserted: number;
        updated: number;
        skipped?: number;
        errors: string[];
        rowErrors?: Array<{ row: number; sku: string; title: string; reason: string }>;
      };
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'CSV import failed', 'error');
      throw err;
    }
  };

  const handleImportBulkRows = async (
    rows: Array<Record<string, unknown>>,
    onDuplicate: 'update' | 'skip' = 'update',
  ) => {
    try {
      let totalInserted = 0;
      let totalUpdated = 0;
      let totalSkipped = 0;
      const allErrors: string[] = [];
      const allRowErrors: Array<{ row: number; sku: string; title: string; reason: string }> = [];
      const CHUNK_SIZE = 2000;
      for (let i = 0; i < rows.length; i += CHUNK_SIZE) {
        const chunk = rows.slice(i, i + CHUNK_SIZE);
        const data = await adminFetch('/api/admin/products/import-bulk', {
          method: 'POST',
          body: JSON.stringify({ rows: chunk, onDuplicate }),
        });
        totalInserted += Number(data.inserted || 0);
        totalUpdated += Number(data.updated || 0);
        totalSkipped += Number(data.skipped || 0);
        if (Array.isArray(data.errors)) {
          allErrors.push(...data.errors.map(String));
        }
        if (Array.isArray(data.rowErrors)) {
          for (const errItem of data.rowErrors as Array<{ row: number; sku: string; title: string; reason: string }>) {
            allRowErrors.push({
              row: i + Number(errItem.row || 0),
              sku: String(errItem.sku || ''),
              title: String(errItem.title || ''),
              reason: String(errItem.reason || ''),
            });
          }
        }
      }
      await Promise.all([loadAllAdminData(true), refreshStorefrontData()]);
      showToast(
        `Bulk upload complete: ${totalInserted} inserted, ${totalUpdated} updated${totalSkipped ? `, ${totalSkipped} skipped` : ''}`,
        allErrors.length > 0 && totalInserted + totalUpdated === 0 ? 'error' : 'success',
      );
      return {
        inserted: totalInserted,
        updated: totalUpdated,
        skipped: totalSkipped,
        errors: allErrors,
        rowErrors: allRowErrors,
      };
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Bulk spreadsheet import failed', 'error');
      throw err;
    }
  };

  const handleBulkModerateProducts = async (
    productIds: string[],
    approvalStatus: ProductApprovalStatus,
    moderationNote: string,
  ) => {
    try {
      const data = await adminFetch('/api/admin/products/bulk-moderate', {
        method: 'POST',
        body: JSON.stringify({ productIds, approvalStatus, moderationNote }),
      });
      await Promise.all([loadAllAdminData(true), refreshStorefrontData()]);
      showToast(`${data.updated} product(s) marked ${approvalStatus.replace(/_/g, ' ')}`, 'success');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Bulk moderation failed', 'error');
    }
  };

  const handleExportCsv = async (category: string) => {
    try {
      const res = await fetch(`/api/admin/products/export-csv?category=${encodeURIComponent(category)}`, {
        headers: { Authorization: `Bearer ${adminToken}` },
      });
      if (!res.ok) throw new Error('Could not export CSV');
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `zasa-catalog-${category}.csv`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
      showToast('Catalog CSV exported', 'success');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'CSV export failed', 'error');
    }
  };

  const handleSaveBanner = async (payload: {
    id?: string;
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
  }) => {
    try {
      await adminFetch(
        payload.id ? `/api/admin/banners/${encodeURIComponent(payload.id)}` : '/api/admin/banners',
        {
          method: payload.id ? 'PATCH' : 'POST',
          body: JSON.stringify(payload),
        },
      );
      await Promise.all([loadAllAdminData(true), refreshStorefrontData()]);
      showToast('Promotional banner saved', 'success');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Banner save failed', 'error');
    }
  };

  const handleDeleteBanner = async (id: string) => {
    try {
      await adminFetch(`/api/admin/banners/${encodeURIComponent(id)}`, { method: 'DELETE' });
      await Promise.all([loadAllAdminData(true), refreshStorefrontData()]);
      showToast('Banner deleted', 'info');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Delete failed', 'error');
    }
  };

  const handleSaveCategory = async (payload: {
    slug: string;
    name: string;
    shortName: string;
    tagline: string;
    description: string;
    image?: string;
    featuredSubcategories?: string[];
    commissionRate: number | null;
    isActive: boolean;
    displayOrder: number;
  }) => {
    try {
      const exists = categories.some((c) => c.slug === payload.slug);
      await adminFetch(
        exists
          ? `/api/admin/categories/${encodeURIComponent(payload.slug)}`
          : '/api/admin/categories',
        {
          method: exists ? 'PATCH' : 'POST',
          body: JSON.stringify(payload),
        },
      );
      await Promise.all([loadAllAdminData(true), refreshStorefrontData()]);
      showToast(`Category "${payload.name}" saved`, 'success');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Category save failed', 'error');
    }
  };

  const handleUpdateOrder = async (
    orderId: string,
    patch: { orderStatus?: OrderStatus; paymentState?: string },
  ) => {
    try {
      await adminFetch(`/api/admin/orders/${encodeURIComponent(orderId)}`, {
        method: 'PATCH',
        body: JSON.stringify(patch),
      });
      await loadAllAdminData(true);
      showToast(`Order ${orderId} updated`, 'success');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Order update failed', 'error');
    }
  };

  const handleUpdateSubOrder = async (
    subOrderId: string,
    patch: {
      deliveryStatus?: DeliveryStatus;
      settlementStatus?: PaymentSettlementStatus;
      fulfillmentMode?: FulfillmentMode;
      trackingCode?: string;
      courierPartner?: string;
    },
  ) => {
    try {
      await adminFetch(`/api/admin/sub-orders/${encodeURIComponent(subOrderId)}`, {
        method: 'PATCH',
        body: JSON.stringify(patch),
      });
      await loadAllAdminData(true);
      showToast(`Sub-order ${subOrderId} updated`, 'success');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Sub-order update failed', 'error');
    }
  };

  const handleInspectCustomer = async (customerId: string) => {
    return (await adminFetch(`/api/admin/customers/${encodeURIComponent(customerId)}`)) as {
      customer: AdminCustomerRecord;
      profile: CustomerProfile;
      addresses: CustomerAddress[];
      orders: AdminOrderRecord[];
      tickets: SupportTicketRecord[];
      reviews: ProductReviewRecord[];
      rewards?: CustomerRewardsSummary;
    };
  };

  const handleUpdateCustomer = async (
    customerId: string,
    patch: { status?: CustomerAccountStatus; emailVerified?: boolean; phoneVerified?: boolean },
  ) => {
    try {
      await adminFetch(`/api/admin/customers/${encodeURIComponent(customerId)}`, {
        method: 'PATCH',
        body: JSON.stringify(patch),
      });
      await loadAllAdminData(true);
      showToast('Customer account updated', 'success');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Customer update failed', 'error');
    }
  };

  const handleModerateReview = async (
    reviewId: string,
    moderationStatus: ReviewModerationStatus,
    moderationNote: string,
  ) => {
    try {
      await adminFetch(`/api/admin/reviews/${encodeURIComponent(reviewId)}`, {
        method: 'PATCH',
        body: JSON.stringify({ moderationStatus, moderationNote }),
      });
      await Promise.all([loadAllAdminData(true), refreshStorefrontData()]);
      showToast(`Review marked ${moderationStatus}`, 'success');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Review moderation failed', 'error');
    }
  };

  const handleUpdateSupportTicket = async (
    ticketId: string,
    patch: { status?: SupportTicketStatus; replyMessage?: string },
  ) => {
    try {
      await adminFetch(`/api/admin/support/tickets/${encodeURIComponent(ticketId)}`, {
        method: 'PATCH',
        body: JSON.stringify(patch),
      });
      await loadAllAdminData(true);
      showToast('Support ticket updated & customer notified', 'success');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Support ticket update failed', 'error');
    }
  };

  const handleCreateCoupon = async (payload: {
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
    expiresAt: string;
  }) => {
    try {
      await adminFetch('/api/admin/coupons', {
        method: 'POST',
        body: JSON.stringify(payload),
      });
      await loadAllAdminData(true);
      showToast(`Coupon ${payload.code} published`, 'success');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Could not publish coupon', 'error');
      throw err;
    }
  };

  const handleToggleCoupon = async (id: string, isActive: boolean) => {
    try {
      await adminFetch(`/api/admin/coupons/${encodeURIComponent(id)}`, {
        method: 'PATCH',
        body: JSON.stringify({ isActive }),
      });
      await loadAllAdminData(true);
      showToast(isActive ? 'Coupon activated' : 'Coupon paused', 'success');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Could not update coupon', 'error');
    }
  };

  const handleDeleteCoupon = async (id: string) => {
    try {
      await adminFetch(`/api/admin/coupons/${encodeURIComponent(id)}`, {
        method: 'DELETE',
      });
      await loadAllAdminData(true);
      showToast('Coupon deleted', 'info');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Could not delete coupon', 'error');
    }
  };

  const handleAdjustRewards = async (customerId: string, pointsDelta: number, reason: string) => {
    try {
      await adminFetch(`/api/admin/rewards/${encodeURIComponent(customerId)}/adjust`, {
        method: 'POST',
        body: JSON.stringify({ pointsDelta, reason }),
      });
      await loadAllAdminData(true);
      showToast('Customer loyalty points adjusted', 'success');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Could not adjust customer points', 'error');
      throw err;
    }
  };

  const handleToggleInquiry = async (id: string, nextStatus: 'open' | 'resolved') => {
    try {
      await adminFetch(`/api/admin/inquiries/${encodeURIComponent(id)}`, {
        method: 'PATCH',
        body: JSON.stringify({ status: nextStatus }),
      });
      await loadAllAdminData(true);
      showToast(`Inquiry marked ${nextStatus}`, 'success');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Inquiry update failed', 'error');
    }
  };

  const handleSaveSettings = async (patch: Partial<WebsiteSettings>) => {
    try {
      await adminFetch('/api/admin/settings', {
        method: 'PATCH',
        body: JSON.stringify(patch),
      });
      await Promise.all([loadAllAdminData(true), refreshStorefrontData()]);
      showToast('Website settings persisted to SQLite', 'success');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Settings update failed', 'error');
    }
  };

  const handleSaveProfile = async (patch: {
    fullName?: string;
    email?: string;
    phone?: string;
    title?: string;
    currentPassword?: string;
    newPassword?: string;
  }) => {
    try {
      const data = await adminFetch('/api/admin/profile', {
        method: 'PATCH',
        body: JSON.stringify(patch),
      });
      if (data.token && data.admin) {
        setAdminSession(data.token, data.admin);
      }
      await loadAllAdminData(true);
      showToast('Super Admin profile updated', 'success');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Profile update failed', 'error');
    }
  };

  const handleAdminReturnAction = async (
    returnId: string,
    action: 'approve' | 'reject' | 'mark_received' | 'issue_refund',
    resolutionNote: string,
    restock: boolean,
  ) => {
    try {
      await adminFetch(`/api/admin/returns/${encodeURIComponent(returnId)}`, {
        method: 'PATCH',
        body: JSON.stringify({ action, resolutionNote, restock }),
      });
      await Promise.all([loadAllAdminData(true), refreshStorefrontData()]);
      showToast(`Return ${returnId} updated (${action.replace(/_/g, ' ')})`, 'success');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Return moderation failed', 'error');
    }
  };

  const handleUpdateRefundStatus = async (
    refundId: string,
    status: RefundStatus,
    methodNote: string,
  ) => {
    try {
      await adminFetch(`/api/admin/refunds/${encodeURIComponent(refundId)}`, {
        method: 'PATCH',
        body: JSON.stringify({ status, methodNote }),
      });
      await loadAllAdminData(true);
      showToast(`Refund ${refundId} marked ${status}`, 'success');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Refund update failed', 'error');
    }
  };

  const handleUpdatePaymentStatus = async (
    paymentId: string,
    status: string,
    providerReference: string,
  ) => {
    try {
      await adminFetch(`/api/admin/payments/${encodeURIComponent(paymentId)}`, {
        method: 'PATCH',
        body: JSON.stringify({ status, providerReference }),
      });
      await loadAllAdminData(true);
      showToast(`Payment ${paymentId} updated`, 'success');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Payment update failed', 'error');
    }
  };

  const handleUpdateCodCollection = async (
    subOrderId: string,
    patch: {
      collectionStatus: CodCollectionStatus;
      collectionReference?: string;
      collectedBy?: string;
      notes?: string;
    },
  ) => {
    try {
      await adminFetch(`/api/admin/cod/${encodeURIComponent(subOrderId)}`, {
        method: 'PATCH',
        body: JSON.stringify(patch),
      });
      await loadAllAdminData(true);
      showToast(`COD collection for ${subOrderId} marked ${patch.collectionStatus.replace(/_/g, ' ')}`, 'success');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'COD collection update failed', 'error');
    }
  };

  const handleDirectPaymentRefund = async (
    paymentId: string,
    amount?: number,
    methodNote?: string,
  ) => {
    try {
      const data = await adminFetch(`/api/admin/payments/${encodeURIComponent(paymentId)}/refund`, {
        method: 'POST',
        body: JSON.stringify({ amount, methodNote }),
      });
      await loadAllAdminData(true);
      showToast(
        data?.refund?.razorpayRefundId
          ? `Razorpay refund ${data.refund.razorpayRefundId} processed`
          : `Refund processed for ${paymentId}`,
        'success',
      );
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Refund failed', 'error');
    }
  };

  const currentNav = NAV_ITEMS.find((n) => n.id === activeTab) ?? NAV_ITEMS[0];

  const badgeCount = (tab: AdminTab): number => {
    if (tab === 'sellers') return pendingSellers.length;
    if (tab === 'products') return pendingProducts.length + lowStockItems.length;
    if (tab === 'returns') {
      return returnsList.filter((r) => r.status === 'requested' || r.status === 'approved' || r.status === 'received').length;
    }
    if (tab === 'customers') {
      return (stats?.pendingReviews || 0) + (stats?.openSupportTickets || 0);
    }
    if (tab === 'reports') return inquiries.filter((i) => i.status === 'open').length;
    return 0;
  };

  const SidebarContent = (
    <div className="flex flex-col h-full bg-[#090909] text-[#F5F5F5]">
      <div className="px-5 py-5 border-b border-[#D4AF67]/20">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 bg-[#171717] border border-[#D4AF67] flex items-center justify-center font-display font-bold text-sm text-[#D4AF67] shrink-0">
            ZA
          </div>
          <div className="min-w-0">
            <p className="font-display text-base font-semibold text-[#F7F5F0] truncate">ZA-SA Admin</p>
            <p className="text-[11px] text-[#D4AF67] uppercase tracking-wider truncate">
              Super Admin Console
            </p>
          </div>
        </div>
      </div>

      <nav className="flex-1 px-3 py-4 space-y-1 overflow-y-auto" aria-label="Admin sections">
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          const active = activeTab === item.id;
          const count = badgeCount(item.id);
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => {
                setActiveTab(item.id);
                setMobileMenuOpen(false);
              }}
              className={`w-full flex items-center justify-between gap-2 px-3 py-2.5 text-xs font-semibold transition-colors cursor-pointer ${
                active
                  ? 'bg-[#D4AF67] text-[#090909]'
                  : 'text-[#F5F5F5]/80 hover:bg-[#171717] hover:text-[#D4AF67]'
              }`}
            >
              <span className="flex items-center gap-2.5 min-w-0">
                <Icon className="w-4 h-4 shrink-0" />
                <span className="truncate">{item.label}</span>
              </span>
              {count > 0 && (
                <span
                  className={`font-mono text-[11px] px-1.5 py-0.5 ${
                    active ? 'bg-[#090909] text-[#D4AF67]' : 'bg-[#D4AF67]/20 text-[#D4AF67]'
                  }`}
                >
                  {count}
                </span>
              )}
            </button>
          );
        })}
      </nav>

      <div className="p-4 border-t border-[#D4AF67]/20 space-y-2.5 text-xs">
        <div className="bg-[#171717] border border-[#D4AF67]/20 p-3">
          <p className="font-semibold text-[#F7F5F0] truncate">{adminUser.fullName}</p>
          <p className="text-[11px] text-[#D4AF67] truncate">{adminUser.email}</p>
        </div>
        <button
          type="button"
          onClick={() => {
            adminLogout();
            navigate('/admin/login');
          }}
          className="w-full min-h-[38px] bg-[#171717] hover:bg-red-950/60 hover:text-red-200 border border-[#F7F5F0]/15 text-[#F5F5F5] font-semibold flex items-center justify-center gap-1.5 cursor-pointer"
        >
          <LogOut className="w-3.5 h-3.5" />
          <span>Sign Out</span>
        </button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-[#F7F5F0] text-[#090909] flex">
      <aside className="hidden lg:block w-64 shrink-0 border-r border-[#090909]/10 sticky top-0 h-screen">
        {SidebarContent}
      </aside>

      {mobileMenuOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div className="fixed inset-0 bg-[#090909]/70" onClick={() => setMobileMenuOpen(false)} />
          <aside className="relative z-10 w-64 max-w-[80vw] h-full shadow-2xl">
            <button
              type="button"
              aria-label="Close admin sidebar"
              onClick={() => setMobileMenuOpen(false)}
              className="absolute top-4 right-3 w-8 h-8 bg-white/10 text-white flex items-center justify-center"
            >
              <X className="w-4 h-4" />
            </button>
            {SidebarContent}
          </aside>
        </div>
      )}

      <div className="flex-1 min-w-0 flex flex-col">
        <header className="sticky top-0 z-30 h-16 bg-white border-b border-[#090909]/10 px-4 sm:px-6 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              aria-label="Open admin menu"
              onClick={() => setMobileMenuOpen(true)}
              className="lg:hidden w-9 h-9 border border-[#090909]/20 flex items-center justify-center text-[#090909]"
            >
              <Menu className="w-4 h-4" />
            </button>
            <div className="min-w-0">
              <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-[#66512D]">
                ZA-SA Executive Governance / {currentNav.label}
              </p>
              <h1 className="font-display text-xl font-semibold text-[#090909] truncate">
                {currentNav.label}
              </h1>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <span className="hidden md:inline-flex items-center gap-1.5 text-xs font-medium text-[#090909] px-2.5 py-1 bg-[#F7F5F0] border border-[#090909]/15">
              <ShieldCheck className="w-3.5 h-3.5 text-[#66512D]" />
              SQLite Persistent
            </span>

            <button
              type="button"
              onClick={() => loadAllAdminData(true)}
              disabled={refreshing}
              className="h-9 px-3 border border-[#090909]/20 bg-white hover:border-[#D4AF67] text-xs font-semibold text-[#090909] inline-flex items-center gap-1.5 cursor-pointer"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${refreshing ? 'animate-spin' : ''}`} />
              <span className="hidden sm:inline">Refresh</span>
            </button>

            <button
              type="button"
              onClick={() => navigate('/')}
              className="h-9 px-3 bg-[#090909] hover:bg-[#171717] text-[#D4AF67] text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
            >
              <ExternalLink className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">View Storefront</span>
            </button>
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-6 max-w-7xl w-full mx-auto space-y-6">
          {error && (
            <div className="bg-red-50 border border-red-200 p-4 text-xs text-red-800 flex items-center justify-between gap-3">
              <span>{error}</span>
              <button
                type="button"
                onClick={() => loadAllAdminData(false)}
                className="px-3 py-1.5 bg-white border border-red-200 font-semibold cursor-pointer"
              >
                Retry
              </button>
            </div>
          )}

          {loading || !stats ? (
            <div className="space-y-4 animate-pulse">
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                {[1, 2, 3, 4].map((i) => (
                  <div key={i} className="h-28 bg-white border border-[#090909]/10" />
                ))}
              </div>
              <div className="h-72 bg-white border border-[#090909]/10" />
            </div>
          ) : (
            <>
              {activeTab === 'overview' && (
                <AdminOverviewTab
                  stats={stats}
                  settings={dashboardSettings}
                  pendingSellers={pendingSellers}
                  pendingProducts={pendingProducts}
                  recentOrders={recentOrders}
                  auditLogs={auditLogs}
                  onNavigateTab={(tab) => setActiveTab(tab as AdminTab)}
                  onQuickSellerDecision={(sellerId, status) =>
                    handleUpdateSeller(sellerId, { approvalStatus: status })
                  }
                  onQuickProductDecision={(productId, status) =>
                    handleUpdateProduct(productId, {
                      approvalStatus: status,
                      moderationNote:
                        status === 'approved'
                          ? 'Approved via Quick Moderation'
                          : 'Rejected via Quick Moderation',
                    })
                  }
                />
              )}

              {activeTab === 'sellers' && (
                <AdminSellersTab
                  sellers={sellers}
                  defaultCommissionRate={dashboardSettings.defaultCommissionRate}
                  onUpdateSeller={handleUpdateSeller}
                />
              )}

              {activeTab === 'products' && (
                <AdminProductsTab
                  categories={categories}
                  sellers={sellers}
                  lowStockItems={lowStockItems}
                  inventoryMovements={inventoryMovements}
                  onFetchProductsPage={handleFetchProductsPage}
                  onCreateProduct={handleCreateProduct}
                  onUpdateProduct={handleUpdateProduct}
                  onBulkModerate={handleBulkModerateProducts}
                  onUploadMedia={handleUploadMedia}
                  onPreviewBulkImport={handlePreviewBulkImport}
                  onImportCsv={handleImportCsv}
                  onImportBulkRows={handleImportBulkRows}
                  onExportCsv={handleExportCsv}
                />
              )}

              {activeTab === 'categories' && (
                <AdminCategoriesTab
                  categories={categories}
                  defaultCommissionRate={dashboardSettings.defaultCommissionRate}
                  onSaveCategory={handleSaveCategory}
                />
              )}

              {activeTab === 'banners' && (
                <AdminBannersTab
                  banners={banners}
                  onSaveBanner={handleSaveBanner}
                  onDeleteBanner={handleDeleteBanner}
                  onUploadMedia={handleUploadMedia}
                />
              )}

              {activeTab === 'orders' && (
                <AdminOrdersTab orders={orders} onUpdateOrder={handleUpdateOrder} />
              )}

              {activeTab === 'returns' && (
                <AdminReturnsTab
                  returns={returnsList}
                  refunds={refundsList}
                  onReturnAction={handleAdminReturnAction}
                  onUpdateRefundStatus={handleUpdateRefundStatus}
                />
              )}

              {activeTab === 'customers' && (
                <AdminCustomersTab
                  customers={customers}
                  reviews={reviewsList}
                  supportTickets={supportTickets}
                  onInspectCustomer={handleInspectCustomer}
                  onUpdateCustomer={handleUpdateCustomer}
                  onModerateReview={handleModerateReview}
                  onUpdateSupportTicket={handleUpdateSupportTicket}
                />
              )}

              {activeTab === 'coupons' && (
                <AdminCouponsRewardsTab
                  coupons={coupons}
                  rewardBalances={rewardBalances}
                  rewardTransactions={rewardTransactions}
                  stats={stats}
                  onCreateCoupon={handleCreateCoupon}
                  onToggleCoupon={handleToggleCoupon}
                  onDeleteCoupon={handleDeleteCoupon}
                  onAdjustRewards={handleAdjustRewards}
                />
              )}

              {activeTab === 'commissions' && (
                <AdminCommissionsTab
                  orders={orders}
                  commissions={commissions}
                  payments={payments}
                  codCollections={codCollections}
                  paymentAttempts={paymentAttempts}
                  webhookEvents={webhookEvents}
                  stats={stats}
                  defaultCommissionRate={dashboardSettings.defaultCommissionRate}
                  paymentGatewayConnected={readiness.paymentGatewayConnected}
                  readiness={readiness}
                  onUpdateSubOrder={handleUpdateSubOrder}
                  onUpdatePayment={handleUpdatePaymentStatus}
                  onUpdateCodCollection={handleUpdateCodCollection}
                  onDirectPaymentRefund={handleDirectPaymentRefund}
                />
              )}

              {activeTab === 'delivery' && (
                <AdminDeliveryTab orders={orders} onUpdateSubOrder={handleUpdateSubOrder} />
              )}

              {activeTab === 'reports' && (
                <AdminReportsTab
                  analytics={analytics}
                  inquiries={inquiries}
                  onToggleInquiry={handleToggleInquiry}
                />
              )}

              {activeTab === 'settings' && (
                <AdminSettingsTab
                  key={dashboardSettings.updatedAt}
                  settings={dashboardSettings}
                  onSaveSettings={handleSaveSettings}
                />
              )}

              {activeTab === 'profile' && (
                <AdminProfileTab
                  key={`${adminUser.id}-${adminUser.updatedAt}`}
                  admin={adminUser}
                  onSaveProfile={handleSaveProfile}
                />
              )}
            </>
          )}
        </main>

        <footer className="border-t border-[#090909]/10 bg-white px-4 sm:px-6 py-3 text-xs text-[#66512D] flex flex-col sm:flex-row items-center justify-between gap-2">
          <span>{dashboardSettings.siteName} · Super Admin Governance Console</span>
          <span className="font-semibold text-[#090909]">{dashboardSettings.footerCredit}</span>
        </footer>
      </div>

      {toast && (
        <div
          role="status"
          className={`fixed bottom-5 right-5 z-50 px-4 py-3 text-sm font-medium shadow-xl border flex items-center gap-2 ${
            toast.tone === 'error'
              ? 'bg-red-950 text-white border-red-700'
              : 'bg-[#090909] text-[#F7F5F0] border-[#D4AF67]/50'
          }`}
        >
          <span>{toast.text}</span>
        </div>
      )}
    </div>
  );
}
