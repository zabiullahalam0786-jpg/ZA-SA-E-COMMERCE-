import React, { useCallback, useEffect, useState } from 'react';
import {
  AlertCircle,
  AlertTriangle,
  BarChart3,
  Check,
  CheckCircle2,
  Clock,
  Download,
  Edit3,
  ImagePlus,
  Package,
  Plus,
  RotateCcw,
  Search,
  ShieldAlert,
  Store,
  Trash2,
  Upload,
  Wallet,
  X,
  XCircle,
} from 'lucide-react';
import {
  AdminProductRecord,
  CategoryMeta,
  CodCollectionRecord,
  CommissionRecord,
  DeliveryStatus,
  formatINR,
  FulfillmentMode,
  InventoryMovementRecord,
  LowStockProductItem,
  OrderStatus,
  PaymentSettlementStatus,
  ReturnRequestRecord,
  SellerAuthProfile,
  SellerDashboardAnalytics,
  WebsiteSettings,
} from '../../shared/marketplace.ts';
import {
  downloadCsvTemplateHeader,
  downloadExcelTemplate,
  parseSpreadsheetFile,
} from '../../utils/bulkSpreadsheet.ts';

export interface SellerOrderItem {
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
  customerName: string;
  customerEmail: string;
  shippingCity: string;
  shippingAddress: string;
  orderStatus: OrderStatus;
  paymentState: string;
  createdAt: string;
}

function StatusLabel({ status }: { status: string }) {
  if (
    status === 'approved' ||
    status === 'delivered' ||
    status === 'settled_to_seller' ||
    status === 'captured' ||
    status === 'cod_collected' ||
    status === 'collected' ||
    status === 'remitted_to_seller'
  ) {
    return (
      <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#090909]">
        <CheckCircle2 className="w-3.5 h-3.5 text-[#66512D]" />
        <span className="capitalize">{status.replace(/_/g, ' ')}</span>
      </span>
    );
  }
  if (
    status === 'pending_approval' ||
    status === 'pending_gateway' ||
    status === 'awaiting_dispatch' ||
    status === 'cod_scheduled' ||
    status === 'pending_collection' ||
    status === 'refund_pending'
  ) {
    return (
      <span className="inline-flex items-center gap-1 text-xs font-semibold text-amber-800">
        <Clock className="w-3.5 h-3.5 text-amber-700" />
        <span className="capitalize">{status.replace(/_/g, ' ')}</span>
      </span>
    );
  }
  if (
    status === 'rejected' ||
    status === 'suspended' ||
    status === 'exception' ||
    status === 'held_for_review' ||
    status === 'failed' ||
    status === 'failed_delivery'
  ) {
    return (
      <span className="inline-flex items-center gap-1 text-xs font-semibold text-red-800">
        <XCircle className="w-3.5 h-3.5 text-red-700" />
        <span className="capitalize">{status.replace(/_/g, ' ')}</span>
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#66512D]">
      <AlertCircle className="w-3.5 h-3.5" />
      <span className="capitalize">{status.replace(/_/g, ' ')}</span>
    </span>
  );
}

async function fileListToDataUrls(files: FileList): Promise<Array<{ name: string; dataUrl: string }>> {
  const arr = Array.from(files).slice(0, 6);
  return Promise.all(
    arr.map(
      (file) =>
        new Promise<{ name: string; dataUrl: string }>((resolve, reject) => {
          const reader = new FileReader();
          reader.onload = () => resolve({ name: file.name, dataUrl: String(reader.result || '') });
          reader.onerror = () => reject(new Error(`Could not read ${file.name}`));
          reader.readAsDataURL(file);
        }),
    ),
  );
}

export function SellerOverviewTab({
  seller,
  analytics,
  recentOrders,
  lowStockCount = 0,
  openReturnsCount = 0,
  onNavigateTab,
}: {
  seller: SellerAuthProfile;
  analytics: SellerDashboardAnalytics;
  recentOrders: SellerOrderItem[];
  lowStockCount?: number;
  openReturnsCount?: number;
  onNavigateTab: (tab: string) => void;
}) {
  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white border border-[#090909]/10 p-5">
          <p className="text-[11px] font-semibold uppercase tracking-wider text-[#66512D]">
            Store Gross Sales
          </p>
          <p className="font-mono text-2xl font-bold text-[#090909] mt-1.5 tabular-nums">
            {formatINR(analytics.grossSales)}
          </p>
          <p className="text-xs text-[#171717]/70 mt-1.5 tabular-nums">
            {analytics.totalOrders} sub-orders · {analytics.totalUnitsSold} units sold
          </p>
        </div>

        <div className="bg-white border border-[#090909]/10 p-5">
          <p className="text-[11px] font-semibold uppercase tracking-wider text-[#66512D]">
            Platform Fee ({Math.round(seller.effectiveCommissionRate * 100)}%)
          </p>
          <p className="font-mono text-2xl font-bold text-[#090909] mt-1.5 tabular-nums">
            {formatINR(analytics.totalCommission)}
          </p>
          <p className="text-xs text-[#66512D] mt-1.5 tabular-nums">
            Server-calculated multi-seller split
          </p>
        </div>

        <div className="bg-white border border-[#090909]/10 p-5">
          <p className="text-[11px] font-semibold uppercase tracking-wider text-[#66512D]">
            Store Catalog Inventory
          </p>
          <p className="font-mono text-2xl font-bold text-[#090909] mt-1.5 tabular-nums">
            {analytics.approvedProducts} / {analytics.totalProducts}
          </p>
          <p className="text-xs text-[#171717]/70 mt-1.5 tabular-nums">
            {analytics.pendingProducts} pending · {analytics.lowStockCount} low stock (&lt;10)
          </p>
        </div>

        <div className="bg-[#090909] text-[#F7F5F0] border border-[#D4AF67]/40 p-5">
          <p className="text-[11px] font-semibold uppercase tracking-wider text-[#D4AF67]">
            Net Seller Earnings
          </p>
          <p className="font-mono text-2xl font-bold text-[#F7F5F0] mt-1.5 tabular-nums">
            {formatINR(analytics.netEarnings)}
          </p>
          <p className="text-xs text-[#F5F5F5]/75 mt-1.5 tabular-nums">
            Settled: {formatINR(analytics.settledEarnings)} · Pending: {formatINR(analytics.pendingEarnings)}
          </p>
        </div>
      </div>

      {/* Store Governance & Approval Summary */}
      <div className="bg-white border border-[#090909]/10 p-5 grid grid-cols-1 md:grid-cols-3 gap-4 text-xs">
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-wider text-[#66512D]">
            Verification &amp; Status
          </p>
          <div className="mt-1.5">
            <StatusLabel status={seller.approvalStatus} />
          </div>
          <p className="text-[#171717]/75 mt-1">
            ID: <span className="font-mono font-semibold text-[#090909]">{seller.id}</span>
          </p>
        </div>
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-wider text-[#66512D]">
            Fulfillment Architecture
          </p>
          <p className="font-semibold text-[#090909] mt-1.5">
            {seller.primaryFulfillment === 'zasa_managed' ? 'ZA-SA Managed Delivery Hubs' : 'Seller Managed Direct Dispatch'}
          </p>
          <p className="text-[#171717]/70 mt-0.5">Warehouse Hub: {seller.city}</p>
        </div>
        <div className="flex flex-wrap items-center justify-start md:justify-end gap-2">
          <button
            type="button"
            onClick={() => onNavigateTab('products')}
            className="px-3.5 py-2 bg-[#090909] text-[#D4AF67] text-xs font-semibold cursor-pointer"
          >
            Manage Products
          </button>
          <button
            type="button"
            onClick={() => onNavigateTab('orders')}
            className="px-3.5 py-2 border border-[#090909]/20 bg-[#F7F5F0] text-[#090909] text-xs font-semibold cursor-pointer"
          >
            Fulfill Orders
          </button>
        </div>
      </div>

      {(lowStockCount > 0 || openReturnsCount > 0) && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
          {lowStockCount > 0 && (
            <div className="bg-amber-50 border border-amber-200 p-4 flex items-center justify-between gap-3">
              <div className="flex items-start gap-2.5">
                <AlertTriangle className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" />
                <div>
                  <p className="font-bold text-amber-950">Low-Stock Inventory Alert</p>
                  <p className="text-amber-800 mt-0.5">
                    {lowStockCount} SKU(s) in your catalog have fewer than 10 units remaining.
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => onNavigateTab('products')}
                className="px-3 py-1.5 bg-[#090909] text-[#D4AF67] font-semibold shrink-0 cursor-pointer"
              >
                Restock Now
              </button>
            </div>
          )}

          {openReturnsCount > 0 && (
            <div className="bg-white border border-[#D4AF67]/50 p-4 flex items-center justify-between gap-3">
              <div className="flex items-start gap-2.5">
                <RotateCcw className="w-4 h-4 text-[#66512D] shrink-0 mt-0.5" />
                <div>
                  <p className="font-bold text-[#090909]">Active Customer Returns</p>
                  <p className="text-[#66512D] mt-0.5">
                    {openReturnsCount} return request(s) awaiting review or receipt confirmation.
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => onNavigateTab('returns')}
                className="px-3 py-1.5 bg-[#090909] text-[#D4AF67] font-semibold shrink-0 cursor-pointer"
              >
                Review Returns
              </button>
            </div>
          )}
        </div>
      )}

      {/* Recent Orders + Top Products */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <section className="lg:col-span-7 bg-white border border-[#090909]/10 overflow-hidden">
          <div className="px-5 py-4 border-b border-[#090909]/10 flex items-center justify-between">
            <h2 className="font-display text-lg font-semibold text-[#090909]">
              Recent Store Sub-Orders ({recentOrders.length})
            </h2>
            <button
              type="button"
              onClick={() => onNavigateTab('orders')}
              className="text-xs font-semibold text-[#090909] hover:text-[#66512D] underline cursor-pointer"
            >
              View All Orders
            </button>
          </div>
          {recentOrders.length === 0 ? (
            <div className="p-8 text-center text-xs text-[#66512D]">
              No customer sub-orders assigned to this store yet.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-[#F7F5F0] text-[#66512D] uppercase border-b border-[#090909]/10">
                  <tr>
                    <th className="py-2.5 px-4 font-semibold">Sub-Order</th>
                    <th className="py-2.5 px-4 font-semibold">Client</th>
                    <th className="py-2.5 px-4 font-semibold text-right">Net Payout</th>
                    <th className="py-2.5 px-4 font-semibold">Delivery</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#090909]/10 tabular-nums">
                  {recentOrders.map((o) => (
                    <tr key={o.subOrderId} className="hover:bg-[#F7F5F0]/50">
                      <td className="py-2.5 px-4 font-mono font-bold text-[#090909]">{o.subOrderId}</td>
                      <td className="py-2.5 px-4 text-[#171717]">
                        {o.customerName} ({o.shippingCity})
                      </td>
                      <td className="py-2.5 px-4 text-right font-mono font-semibold text-[#090909]">
                        {formatINR(o.netSellerPayout)}
                      </td>
                      <td className="py-2.5 px-4">
                        <StatusLabel status={o.deliveryStatus} />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>

        <section className="lg:col-span-5 bg-white border border-[#090909]/10 overflow-hidden">
          <div className="px-5 py-4 border-b border-[#090909]/10 flex items-center justify-between">
            <h2 className="font-display text-lg font-semibold text-[#090909]">
              Top Performing SKUs
            </h2>
            <button
              type="button"
              onClick={() => onNavigateTab('analytics')}
              className="text-xs font-semibold text-[#090909] hover:text-[#66512D] underline cursor-pointer"
            >
              Earnings Ledger
            </button>
          </div>
          {analytics.topProducts.length === 0 ? (
            <div className="p-8 text-center text-xs text-[#66512D]">
              Sales metrics will populate once customers place orders containing your SKUs.
            </div>
          ) : (
            <div className="divide-y divide-[#090909]/10">
              {analytics.topProducts.map((tp) => (
                <div key={tp.productId} className="px-4 py-3 flex items-center justify-between gap-3 text-xs">
                  <div className="min-w-0">
                    <p className="font-semibold text-[#090909] truncate">{tp.title}</p>
                    <p className="font-mono text-[11px] text-[#66512D]">
                      {tp.sku} · {tp.unitsSold} units
                    </p>
                  </div>
                  <span className="font-mono font-bold text-[#090909] shrink-0 tabular-nums">
                    {formatINR(tp.grossSales)}
                  </span>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}

const BLANK_SELLER_CSV_HEADER =
  'sku,title,brand,category,subcategory,price,mrp,stock,sizes,colors,variants,fulfillment_mode,is_daily_deal,style_group_key,short_description,image_url,images';

export function SellerProductsTab({
  seller,
  categories,
  lowStockItems = [],
  inventoryMovements = [],
  onFetchProductsPage,
  onCreateProduct,
  onUpdateProduct,
  onDeleteProduct,
  onUploadMedia,
  onImportBulk,
  onExportCsv,
}: {
  seller: SellerAuthProfile;
  categories: CategoryMeta[];
  lowStockItems?: LowStockProductItem[];
  inventoryMovements?: InventoryMovementRecord[];
  onFetchProductsPage: (params: {
    approvalStatus: string;
    category: string;
    search: string;
    page: number;
  }) => Promise<{ products: AdminProductRecord[]; total: number; page: number; totalPages: number }>;
  onCreateProduct: (payload: Record<string, unknown>) => Promise<void>;
  onUpdateProduct: (productId: string, patch: Record<string, unknown>) => Promise<void>;
  onDeleteProduct: (productId: string) => Promise<void>;
  onUploadMedia: (files: Array<{ name: string; dataUrl: string }>) => Promise<string[]>;
  onImportBulk?: (payload: {
    rows?: Array<Record<string, unknown>>;
    csv?: string;
  }) => Promise<{ inserted: number; updated: number; errors: string[] }>;
  onExportCsv?: (category: string) => Promise<void>;
}) {
  const isApproved = seller.approvalStatus === 'approved';
  const [subView, setSubView] = useState<'catalog' | 'low_stock' | 'movements'>('catalog');
  const [statusFilter, setStatusFilter] = useState('all');
  const [catFilter, setCatFilter] = useState('all');
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);

  const [rows, setRows] = useState<AdminProductRecord[]>([]);
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [loadingPage, setLoadingPage] = useState(true);
  const [quickEdits, setQuickEdits] = useState<Record<string, { price: string; stock: string }>>({});
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  const [modalOpen, setModalOpen] = useState(false);
  const [editingProduct, setEditingProduct] = useState<AdminProductRecord | null>(null);
  const [formState, setFormState] = useState({
    sku: '',
    title: '',
    brand: seller.storeName,
    category: (categories[0]?.slug || seller.primaryCategory || 'mens-clothing') as string,
    subcategory: 'Atelier Selection',
    price: '499',
    mrp: '899',
    stock: '20',
    fulfillmentMode: seller.primaryFulfillment,
    shortDescription: '',
    sizesText: '',
    colorsText: '',
    variantsText: '',
    styleGroupKey: '',
    isDailyDeal: false,
    images: [] as string[],
    imageUrlInput: '',
  });
  const [uploadingMedia, setUploadingMedia] = useState(false);
  const [savingModal, setSavingModal] = useState(false);

  const [bulkModalOpen, setBulkModalOpen] = useState(false);
  const [bulkCsvText, setBulkCsvText] = useState(BLANK_SELLER_CSV_HEADER);
  const [bulkExcelRows, setBulkExcelRows] = useState<Array<Record<string, unknown>>>([]);
  const [bulkFileMeta, setBulkFileMeta] = useState<{ fileName: string; sheetName: string; count: number } | null>(null);
  const [importingBulk, setImportingBulk] = useState(false);
  const [bulkResult, setBulkResult] = useState<{ inserted: number; updated: number; errors: string[] } | null>(null);

  const reloadPage = useCallback(async () => {
    setLoadingPage(true);
    try {
      const res = await onFetchProductsPage({
        approvalStatus: statusFilter,
        category: catFilter,
        search,
        page,
      });
      setRows(res.products);
      setTotal(res.total);
      setTotalPages(res.totalPages);
    } finally {
      setLoadingPage(false);
    }
  }, [onFetchProductsPage, statusFilter, catFilter, search, page]);

  useEffect(() => {
    reloadPage();
  }, [reloadPage]);

  const openCreateModal = () => {
    setEditingProduct(null);
    setFormState({
      sku: '',
      title: '',
      brand: seller.storeName,
      category: seller.primaryCategory || categories[0]?.slug || 'mens-clothing',
      subcategory: 'Atelier Selection',
      price: '499',
      mrp: '899',
      stock: '20',
      fulfillmentMode: seller.primaryFulfillment,
      shortDescription: '',
      sizesText: '',
      colorsText: '',
      variantsText: '',
      styleGroupKey: '',
      isDailyDeal: false,
      images: [],
      imageUrlInput: '',
    });
    setModalOpen(true);
  };

  const openEditModal = (p: AdminProductRecord) => {
    setEditingProduct(p);
    setFormState({
      sku: p.sku,
      title: p.title,
      brand: p.brand,
      category: p.category,
      subcategory: p.subcategory,
      price: String(p.price),
      mrp: String(p.mrp),
      stock: String(p.stock),
      fulfillmentMode: p.fulfillmentMode,
      shortDescription: p.shortDescription,
      sizesText: (p.sizes || []).join(', '),
      colorsText: (p.colors || []).join(', '),
      variantsText: (p.variants || ['Standard']).join(', '),
      styleGroupKey: p.styleGroupKey || '',
      isDailyDeal: Boolean(p.isDailyDeal),
      images: p.images && p.images.length > 0 ? p.images : [p.image],
      imageUrlInput: '',
    });
    setModalOpen(true);
  };

  const handleMultiFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    if (!e.target.files || e.target.files.length === 0) return;
    setUploadingMedia(true);
    try {
      const encoded = await fileListToDataUrls(e.target.files);
      const urls = await onUploadMedia(encoded);
      setFormState((prev) => ({ ...prev, images: [...prev.images, ...urls] }));
    } finally {
      setUploadingMedia(false);
      e.target.value = '';
    }
  };

  const handleSaveModal = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingModal(true);
    try {
      const splitList = (s: string) =>
        s
          .split(/[|,]+/)
          .map((v) => v.trim())
          .filter(Boolean);
      const variants = splitList(formState.variantsText);
      const payload = {
        sku: formState.sku || undefined,
        title: formState.title,
        brand: formState.brand,
        category: formState.category,
        subcategory: formState.subcategory,
        price: Number(formState.price),
        mrp: Number(formState.mrp),
        stock: Number(formState.stock),
        fulfillmentMode: formState.fulfillmentMode,
        shortDescription: formState.shortDescription,
        sizes: splitList(formState.sizesText),
        colors: splitList(formState.colorsText),
        variants,
        styleGroupKey: formState.styleGroupKey.trim().toLowerCase(),
        isDailyDeal: formState.isDailyDeal,
        images: formState.images,
      };
      if (editingProduct) {
        await onUpdateProduct(editingProduct.id, payload);
      } else {
        await onCreateProduct(payload);
      }
      setModalOpen(false);
      await reloadPage();
    } finally {
      setSavingModal(false);
    }
  };

  const handleBulkSpreadsheetLoad = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setBulkResult(null);
    try {
      const parsed = await parseSpreadsheetFile(file);
      setBulkExcelRows(parsed.rows);
      setBulkFileMeta({ fileName: parsed.fileName, sheetName: parsed.sheetName, count: parsed.rows.length });
      if (file.name.toLowerCase().endsWith('.csv')) {
        setBulkCsvText(await file.text());
      }
    } finally {
      e.target.value = '';
    }
  };

  const handleRunSellerBulkImport = async () => {
    if (!onImportBulk) return;
    setImportingBulk(true);
    setBulkResult(null);
    try {
      const summary =
        bulkExcelRows.length > 0
          ? await onImportBulk({ rows: bulkExcelRows })
          : await onImportBulk({ csv: bulkCsvText });
      setBulkResult(summary);
      await reloadPage();
    } finally {
      setImportingBulk(false);
    }
  };

  return (
    <div className="space-y-4">
      {!isApproved && (
        <div className="bg-[#090909] text-[#F7F5F0] border border-[#D4AF67] p-4 flex items-start gap-3 text-xs">
          <ShieldAlert className="w-5 h-5 text-[#D4AF67] shrink-0 mt-0.5" />
          <div>
            <p className="font-bold text-[#D4AF67] uppercase tracking-wider">
              Store Approval Required Before Publishing Products
            </p>
            <p className="text-[#F5F5F5]/80 mt-1">
              Your account status is currently <span className="font-mono font-bold">{seller.approvalStatus}</span>. Super Admin must manually approve your merchant application before you can create, edit, or upload product listings.
            </p>
          </div>
        </div>
      )}

      <div className="bg-white border border-[#090909]/10 p-4 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar">
            {[
              { id: 'all', label: 'All Listings' },
              { id: 'pending_approval', label: 'Pending Review' },
              { id: 'approved', label: 'Approved Live' },
              { id: 'rejected', label: 'Rejected' },
            ].map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => {
                  setStatusFilter(t.id);
                  setPage(1);
                }}
                className={`px-3 py-1.5 text-xs font-semibold whitespace-nowrap cursor-pointer ${
                  statusFilter === t.id ? 'bg-[#090909] text-[#D4AF67]' : 'bg-[#F7F5F0] text-[#090909]'
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              disabled={!isApproved}
              onClick={openCreateModal}
              className="h-9 px-4 bg-[#090909] hover:bg-[#171717] disabled:opacity-40 text-[#D4AF67] text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer disabled:cursor-not-allowed"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Add Product</span>
            </button>

            {onImportBulk && (
              <button
                type="button"
                disabled={!isApproved}
                onClick={() => {
                  setBulkResult(null);
                  setBulkExcelRows([]);
                  setBulkFileMeta(null);
                  setBulkModalOpen(true);
                }}
                className="h-9 px-3.5 bg-[#F7F5F0] hover:bg-[#090909] hover:text-[#F7F5F0] border border-[#090909]/20 disabled:opacity-40 text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer disabled:cursor-not-allowed transition-colors"
              >
                <Upload className="w-3.5 h-3.5" />
                <span>Bulk Excel / CSV</span>
              </button>
            )}

            {onExportCsv && (
              <button
                type="button"
                onClick={() => onExportCsv(catFilter)}
                className="h-9 px-3.5 bg-[#F7F5F0] hover:bg-[#090909] hover:text-[#F7F5F0] border border-[#090909]/20 text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer transition-colors"
              >
                <Download className="w-3.5 h-3.5" />
                <span>Export CSV</span>
              </button>
            )}
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 pt-2 border-t border-[#090909]/10">
          <select
            aria-label="Filter seller products by department"
            value={catFilter}
            onChange={(e) => {
              setCatFilter(e.target.value);
              setPage(1);
            }}
            className="h-9 px-3 bg-[#F7F5F0] border border-[#090909]/15 text-xs"
          >
            <option value="all">All Departments</option>
            {categories.map((c) => (
              <option key={c.slug} value={c.slug}>
                {c.name}
              </option>
            ))}
          </select>

          <div className="relative sm:col-span-2">
            <Search className="w-3.5 h-3.5 text-[#66512D] absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="search"
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
              placeholder="Search your products by title, SKU, or brand..."
              className="w-full h-9 pl-8 pr-3 bg-[#F7F5F0] border border-[#090909]/15 text-xs"
            />
          </div>
        </div>
      </div>

      <div className="flex flex-wrap gap-2">
        {[
          { id: 'catalog' as const, label: 'Store SKU Catalog' },
          { id: 'low_stock' as const, label: `Low-Stock Alerts (${lowStockItems.length})` },
          { id: 'movements' as const, label: `Inventory Movements (${inventoryMovements.length})` },
        ].map((v) => (
          <button
            key={v.id}
            type="button"
            onClick={() => setSubView(v.id)}
            className={`px-3.5 py-2 text-xs font-semibold border cursor-pointer ${
              subView === v.id
                ? 'bg-[#090909] text-[#D4AF67] border-[#090909]'
                : 'bg-white text-[#090909] border-[#090909]/15 hover:border-[#D4AF67]'
            }`}
          >
            {v.label}
          </button>
        ))}
      </div>

      {subView === 'low_stock' ? (
        <div className="bg-white border border-[#090909]/10 overflow-hidden">
          <div className="px-5 py-4 border-b border-[#090909]/10 flex items-center justify-between">
            <h2 className="font-display text-lg font-semibold text-[#090909]">
              Low-Stock Inventory (&lt; 10 Units Remaining)
            </h2>
          </div>
          {lowStockItems.length === 0 ? (
            <div className="p-8 text-center text-xs text-[#66512D]">
              All store SKUs have healthy stock levels (10+ units).
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-[#F7F5F0] text-[#66512D] uppercase border-b border-[#090909]/10">
                  <tr>
                    <th className="py-2.5 px-4 font-semibold">SKU &amp; Title</th>
                    <th className="py-2.5 px-4 font-semibold">Department</th>
                    <th className="py-2.5 px-4 font-semibold text-right">Stock</th>
                    <th className="py-2.5 px-4 font-semibold text-right">Quick Restock</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#090909]/10 tabular-nums">
                  {lowStockItems.map((item) => (
                    <tr key={item.id}>
                      <td className="py-3 px-4">
                        <p className="font-bold text-[#090909]">{item.title}</p>
                        <p className="font-mono text-[11px] text-[#66512D]">{item.sku}</p>
                      </td>
                      <td className="py-3 px-4 capitalize">{item.category}</td>
                      <td className="py-3 px-4 text-right font-mono font-bold text-red-700">{item.stock}</td>
                      <td className="py-3 px-4 text-right">
                        <button
                          type="button"
                          disabled={!isApproved}
                          onClick={async () => {
                            await onUpdateProduct(item.id, { stock: item.stock + 20 });
                            await reloadPage();
                          }}
                          className="px-3 py-1.5 bg-[#090909] text-[#D4AF67] text-xs font-semibold disabled:opacity-40 cursor-pointer"
                        >
                          +20 Units
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      ) : subView === 'movements' ? (
        <div className="bg-white border border-[#090909]/10 overflow-hidden">
          <div className="px-5 py-4 border-b border-[#090909]/10">
            <h2 className="font-display text-lg font-semibold text-[#090909]">
              Store Inventory Audit Ledger
            </h2>
          </div>
          {inventoryMovements.length === 0 ? (
            <div className="p-8 text-center text-xs text-[#66512D]">No stock movement logs recorded yet.</div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-[#F7F5F0] text-[#66512D] uppercase border-b border-[#090909]/10">
                  <tr>
                    <th className="py-2.5 px-4 font-semibold">Timestamp</th>
                    <th className="py-2.5 px-4 font-semibold">SKU / Product</th>
                    <th className="py-2.5 px-4 font-semibold text-right">Delta</th>
                    <th className="py-2.5 px-4 font-semibold text-right">Stock</th>
                    <th className="py-2.5 px-4 font-semibold">Reason &amp; Reference</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#090909]/10 tabular-nums">
                  {inventoryMovements.map((m) => (
                    <tr key={m.id}>
                      <td className="py-2.5 px-4 font-mono text-[11px] text-[#66512D]">
                        {new Date(m.createdAt).toLocaleString()}
                      </td>
                      <td className="py-2.5 px-4">
                        <p className="font-semibold text-[#090909]">{m.productTitle || m.sku}</p>
                        <p className="font-mono text-[11px] text-[#66512D]">{m.sku}</p>
                      </td>
                      <td className={`py-2.5 px-4 text-right font-mono font-bold ${m.delta < 0 ? 'text-red-700' : 'text-emerald-800'}`}>
                        {m.delta > 0 ? `+${m.delta}` : m.delta}
                      </td>
                      <td className="py-2.5 px-4 text-right font-mono">
                        {m.previousStock} → <strong>{m.newStock}</strong>
                      </td>
                      <td className="py-2.5 px-4 text-[#171717]">
                        <span className="font-mono text-[11px]">{m.reason}</span>
                        {m.referenceId ? ` · ${m.referenceId}` : ''}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      ) : (
        <div className="bg-white border border-[#090909]/10 overflow-hidden">
          {loadingPage ? (
            <div className="p-10 text-center text-xs text-[#66512D]">Loading seller catalog...</div>
          ) : rows.length === 0 ? (
            <div className="p-10 text-center text-sm text-[#66512D]">
              No products found in your seller store yet.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-[#F7F5F0] text-[#66512D] uppercase border-b border-[#090909]/10">
                  <tr>
                    <th className="py-3 px-4 font-semibold">Product</th>
                    <th className="py-3 px-4 font-semibold">Department</th>
                    <th className="py-3 px-4 font-semibold">Fulfillment</th>
                    <th className="py-3 px-4 font-semibold">Quick Inventory &amp; Price</th>
                    <th className="py-3 px-4 font-semibold">Moderation Status</th>
                    <th className="py-3 px-4 font-semibold text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#090909]/10 tabular-nums">
                  {rows.map((p) => {
                    const qe = quickEdits[p.id] ?? { price: String(p.price), stock: String(p.stock) };
                    return (
                      <tr key={p.id} className="hover:bg-[#F7F5F0]/50">
                        <td className="py-3 px-4">
                          <div className="flex items-center gap-3">
                            <img
                              src={p.image}
                              alt={p.title}
                              className="w-11 h-11 object-cover border border-[#090909]/15 shrink-0"
                            />
                            <div className="min-w-0">
                              <p className="font-bold text-[#090909] truncate max-w-[220px]">{p.title}</p>
                              <p className="font-mono text-[11px] text-[#66512D] truncate">
                                {p.sku} · {p.brand}
                              </p>
                            </div>
                          </div>
                        </td>
                        <td className="py-3 px-4 capitalize text-[#171717]">
                          <p>{p.category}</p>
                          <p className="text-[11px] text-[#66512D]">{p.subcategory}</p>
                        </td>
                        <td className="py-3 px-4 text-[#171717]/80">
                          {p.fulfillmentMode === 'zasa_managed' ? 'ZA-SA Managed' : 'Seller Managed'}
                        </td>
                        <td className="py-3 px-4">
                          <div className="flex items-center gap-1.5">
                            <input
                              type="number"
                              aria-label={`Price for ${p.title}`}
                              value={qe.price}
                              disabled={!isApproved}
                              onChange={(e) =>
                                setQuickEdits((prev) => ({ ...prev, [p.id]: { ...qe, price: e.target.value } }))
                              }
                              className="w-20 h-8 px-2 border border-[#090909]/15 font-mono text-xs"
                            />
                            <input
                              type="number"
                              aria-label={`Stock for ${p.title}`}
                              value={qe.stock}
                              disabled={!isApproved}
                              onChange={(e) =>
                                setQuickEdits((prev) => ({ ...prev, [p.id]: { ...qe, stock: e.target.value } }))
                              }
                              className="w-16 h-8 px-2 border border-[#090909]/15 font-mono text-xs"
                            />
                            <button
                              type="button"
                              disabled={!isApproved}
                              onClick={async () => {
                                await onUpdateProduct(p.id, {
                                  price: Number(qe.price),
                                  stock: Number(qe.stock),
                                });
                                await reloadPage();
                              }}
                              className="h-8 px-2.5 bg-[#090909] disabled:opacity-40 text-[#D4AF67] text-xs font-semibold cursor-pointer"
                            >
                              Save
                            </button>
                          </div>
                        </td>
                        <td className="py-3 px-4">
                          <StatusLabel status={p.approvalStatus} />
                          {p.moderationNote && (
                            <p className="text-[11px] text-[#66512D] mt-0.5 max-w-[200px] truncate">
                              {p.moderationNote}
                            </p>
                          )}
                        </td>
                        <td className="py-3 px-4 text-right">
                          <div className="inline-flex items-center gap-1.5">
                            <button
                              type="button"
                              disabled={!isApproved}
                              onClick={() => openEditModal(p)}
                              className="p-1.5 border border-[#090909]/15 bg-white hover:border-[#D4AF67] text-[#090909] disabled:opacity-40 cursor-pointer"
                              title="Edit product"
                            >
                              <Edit3 className="w-3.5 h-3.5" />
                            </button>
                            {confirmDeleteId === p.id ? (
                              <button
                                type="button"
                                disabled={!isApproved}
                                onClick={async () => {
                                  await onDeleteProduct(p.id);
                                  setConfirmDeleteId(null);
                                  await reloadPage();
                                }}
                                className="px-2 py-1 bg-red-700 text-white text-[11px] font-semibold cursor-pointer"
                              >
                                Confirm
                              </button>
                            ) : (
                              <button
                                type="button"
                                disabled={!isApproved}
                                onClick={() => setConfirmDeleteId(p.id)}
                                className="p-1.5 bg-red-50 hover:bg-red-100 text-red-800 disabled:opacity-40 cursor-pointer"
                                title="Delete product"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            )}
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}

          {totalPages > 1 && (
            <div className="px-4 py-3 bg-[#F7F5F0] border-t border-[#090909]/10 flex items-center justify-between text-xs">
              <span className="text-[#66512D] tabular-nums">
                Showing page {page} of {totalPages} ({total} total SKUs)
              </span>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  disabled={page <= 1}
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                  className="px-3 py-1 bg-white border border-[#090909]/15 disabled:opacity-40 cursor-pointer"
                >
                  Prev
                </button>
                <button
                  type="button"
                  disabled={page >= totalPages}
                  onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                  className="px-3 py-1 bg-white border border-[#090909]/15 disabled:opacity-40 cursor-pointer"
                >
                  Next
                </button>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Add / Edit Product Modal */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#090909]/70 backdrop-blur-xs">
          <div className="bg-white border border-[#D4AF67] max-w-2xl w-full max-h-[90vh] overflow-y-auto p-6 space-y-5">
            <div className="flex items-center justify-between border-b border-[#090909]/10 pb-3">
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-[#66512D]">
                  Verified Seller Listing
                </p>
                <h3 className="font-display text-xl font-semibold text-[#090909]">
                  {editingProduct ? `Edit ${editingProduct.title}` : 'Publish New Store Product'}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="p-2 text-[#090909] hover:text-[#66512D] cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveModal} className="space-y-4 text-xs">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-[#090909] mb-1">Product Title</label>
                  <input
                    type="text"
                    required
                    minLength={3}
                    value={formState.title}
                    onChange={(e) => setFormState((s) => ({ ...s, title: e.target.value }))}
                    placeholder="Cashmere Loom Wrap"
                    className="w-full h-10 px-3 bg-[#F7F5F0] border border-[#090909]/15 text-sm"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-[#090909] mb-1">Brand / Maison</label>
                  <input
                    type="text"
                    required
                    value={formState.brand}
                    onChange={(e) => setFormState((s) => ({ ...s, brand: e.target.value }))}
                    className="w-full h-10 px-3 bg-[#F7F5F0] border border-[#090909]/15 text-sm"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block font-semibold text-[#090909] mb-1">Department</label>
                  <select
                    value={formState.category}
                    onChange={(e) => setFormState((s) => ({ ...s, category: e.target.value }))}
                    className="w-full h-10 px-3 bg-[#F7F5F0] border border-[#090909]/15 text-sm"
                  >
                    {categories.map((c) => (
                      <option key={c.slug} value={c.slug}>
                        {c.name}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block font-semibold text-[#090909] mb-1">Subcategory</label>
                  <input
                    type="text"
                    value={formState.subcategory}
                    onChange={(e) => setFormState((s) => ({ ...s, subcategory: e.target.value }))}
                    className="w-full h-10 px-3 bg-[#F7F5F0] border border-[#090909]/15 text-sm"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-[#090909] mb-1">SKU (Auto if empty)</label>
                  <input
                    type="text"
                    disabled={Boolean(editingProduct)}
                    value={formState.sku}
                    onChange={(e) => setFormState((s) => ({ ...s, sku: e.target.value }))}
                    placeholder="Optional custom SKU"
                    className="w-full h-10 px-3 bg-[#F7F5F0] border border-[#090909]/15 font-mono text-sm disabled:opacity-60"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
                <div>
                  <label className="block font-semibold text-[#090909] mb-1">Selling Price (INR)</label>
                  <input
                    type="number"
                    required
                    min={1}
                    value={formState.price}
                    onChange={(e) => setFormState((s) => ({ ...s, price: e.target.value }))}
                    className="w-full h-10 px-3 bg-[#F7F5F0] border border-[#090909]/15 font-mono text-sm"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-[#090909] mb-1">MRP (INR)</label>
                  <input
                    type="number"
                    required
                    min={1}
                    value={formState.mrp}
                    onChange={(e) => setFormState((s) => ({ ...s, mrp: e.target.value }))}
                    className="w-full h-10 px-3 bg-[#F7F5F0] border border-[#090909]/15 font-mono text-sm"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-[#090909] mb-1">Stock Qty</label>
                  <input
                    type="number"
                    required
                    min={0}
                    value={formState.stock}
                    onChange={(e) => setFormState((s) => ({ ...s, stock: e.target.value }))}
                    className="w-full h-10 px-3 bg-[#F7F5F0] border border-[#090909]/15 font-mono text-sm"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-[#090909] mb-1">Delivery Mode</label>
                  <select
                    value={formState.fulfillmentMode}
                    onChange={(e) =>
                      setFormState((s) => ({ ...s, fulfillmentMode: e.target.value as FulfillmentMode }))
                    }
                    className="w-full h-10 px-2.5 bg-[#F7F5F0] border border-[#090909]/15 text-xs"
                  >
                    <option value="zasa_managed">ZA-SA Managed</option>
                    <option value="seller_managed">Seller Managed</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-[#090909] mb-1">
                    Sizes (Comma or Pipe Separated)
                  </label>
                  <input
                    type="text"
                    value={formState.sizesText}
                    onChange={(e) => setFormState((s) => ({ ...s, sizesText: e.target.value }))}
                    placeholder="S, M, L, XL  or  6, 7, 8, 9"
                    className="w-full h-10 px-3 bg-[#F7F5F0] border border-[#090909]/15 text-sm"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-[#090909] mb-1">
                    Colours (Comma or Pipe Separated)
                  </label>
                  <input
                    type="text"
                    value={formState.colorsText}
                    onChange={(e) => setFormState((s) => ({ ...s, colorsText: e.target.value }))}
                    placeholder="Black, Navy, Ivory"
                    className="w-full h-10 px-3 bg-[#F7F5F0] border border-[#090909]/15 text-sm"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-[#090909] mb-1">
                    Variants (Auto from Sizes/Colours if blank)
                  </label>
                  <input
                    type="text"
                    value={formState.variantsText}
                    onChange={(e) => setFormState((s) => ({ ...s, variantsText: e.target.value }))}
                    placeholder="S / Black, M / Black"
                    className="w-full h-10 px-3 bg-[#F7F5F0] border border-[#090909]/15 text-sm"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-[#090909] mb-1">
                    Style Group Key (Multi-Seller Compare)
                  </label>
                  <input
                    type="text"
                    value={formState.styleGroupKey}
                    onChange={(e) => setFormState((s) => ({ ...s, styleGroupKey: e.target.value }))}
                    placeholder="Optional shared product group key"
                    className="w-full h-10 px-3 bg-[#F7F5F0] border border-[#090909]/15 font-mono text-sm"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 items-end">
                <div>
                  <label className="block font-semibold text-[#090909] mb-1">Short Description</label>
                  <input
                    type="text"
                    required
                    value={formState.shortDescription}
                    onChange={(e) => setFormState((s) => ({ ...s, shortDescription: e.target.value }))}
                    placeholder="Concise craft & provenance overview..."
                    className="w-full h-10 px-3 bg-[#F7F5F0] border border-[#090909]/15 text-sm"
                  />
                </div>
                <label className="h-10 px-3 bg-[#F7F5F0] border border-[#090909]/15 inline-flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={formState.isDailyDeal}
                    onChange={(e) => setFormState((s) => ({ ...s, isDailyDeal: e.target.checked }))}
                    className="accent-[#090909]"
                  />
                  <span className="font-semibold text-[#090909]">Feature in Daily Deals</span>
                </label>
              </div>

              {/* Multi-image Upload + URL Management */}
              <div className="p-4 bg-[#F7F5F0] border border-[#090909]/15 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="font-semibold text-[#090909] flex items-center gap-1.5">
                    <ImagePlus className="w-4 h-4 text-[#66512D]" />
                    <span>Product Images ({formState.images.length})</span>
                  </span>
                  <label className="px-3 py-1.5 bg-[#090909] text-[#D4AF67] text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer">
                    <Upload className="w-3.5 h-3.5" />
                    <span>{uploadingMedia ? 'Uploading...' : 'Upload JPEG/PNG/WEBP'}</span>
                    <input
                      type="file"
                      multiple
                      accept="image/jpeg,image/png,image/webp"
                      onChange={handleMultiFileUpload}
                      className="hidden"
                    />
                  </label>
                </div>

                <div className="flex gap-2">
                  <input
                    type="text"
                    value={formState.imageUrlInput}
                    onChange={(e) => setFormState((s) => ({ ...s, imageUrlInput: e.target.value }))}
                    placeholder="Or paste HTTPS / /src/assets/images/... URL"
                    className="flex-1 h-9 px-3 bg-white border border-[#090909]/15 text-xs"
                  />
                  <button
                    type="button"
                    onClick={() => {
                      const val = formState.imageUrlInput.trim();
                      if (!val) return;
                      setFormState((s) => ({
                        ...s,
                        images: [...s.images, val],
                        imageUrlInput: '',
                      }));
                    }}
                    className="px-3 h-9 bg-[#090909] text-[#D4AF67] font-semibold cursor-pointer"
                  >
                    Add URL
                  </button>
                </div>

                {formState.images.length > 0 && (
                  <div className="flex flex-wrap gap-2">
                    {formState.images.map((imgUrl, idx) => (
                      <div key={`${imgUrl}-${idx}`} className="relative w-16 h-16 border border-[#090909]/20 bg-white">
                        <img src={imgUrl} alt="" className="w-full h-full object-cover" />
                        <button
                          type="button"
                          onClick={() =>
                            setFormState((s) => ({
                              ...s,
                              images: s.images.filter((_, i) => i !== idx),
                            }))
                          }
                          className="absolute -top-1.5 -right-1.5 w-5 h-5 bg-[#090909] text-white flex items-center justify-center text-[10px] cursor-pointer"
                        >
                          ×
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <p className="text-[11px] text-[#66512D]">
                New or modified listings enter Super Admin moderation queue (<span className="font-mono">pending_approval</span>) per platform governance rules.
              </p>

              <div className="flex items-center justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="h-10 px-4 border border-[#090909]/20 text-xs font-semibold cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={savingModal}
                  className="h-10 px-5 bg-[#090909] text-[#D4AF67] text-xs font-semibold uppercase tracking-wider cursor-pointer"
                >
                  {savingModal ? 'Saving SKU...' : editingProduct ? 'Update Product' : 'Submit Product'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Seller Bulk Excel / CSV Import Modal */}
      {bulkModalOpen && onImportBulk && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#090909]/70 overflow-y-auto">
          <div className="bg-white border border-[#D4AF67] max-w-2xl w-full p-6 space-y-4">
            <div className="flex items-center justify-between border-b border-[#090909]/10 pb-3">
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-[#66512D]">
                  Verified Seller Bulk Inventory Upload
                </p>
                <h3 className="font-display text-xl font-semibold text-[#090909]">
                  Bulk Excel (.XLSX/.XLS) &amp; CSV Import
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setBulkModalOpen(false)}
                className="p-2 text-[#090909] hover:text-[#66512D] cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
              <label className="px-3.5 py-2 bg-[#090909] text-[#D4AF67] font-semibold cursor-pointer inline-flex items-center gap-1.5">
                <Upload className="w-3.5 h-3.5" />
                <span>Choose .XLSX / .XLS / .CSV</span>
                <input
                  type="file"
                  accept=".xlsx,.xls,.csv,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet,application/vnd.ms-excel,text/csv"
                  onChange={handleBulkSpreadsheetLoad}
                  className="hidden"
                />
              </label>

              <div className="flex flex-wrap items-center gap-3">
                <button
                  type="button"
                  onClick={() =>
                    downloadExcelTemplate(
                      'zasa-seller-catalog-template.xlsx',
                      'seller',
                      categories.map((c) => c.slug),
                    )
                  }
                  className="text-xs font-semibold text-[#090909] underline cursor-pointer inline-flex items-center gap-1"
                >
                  <Download className="w-3.5 h-3.5" />
                  Download .XLSX Template
                </button>
                <button
                  type="button"
                  onClick={() => downloadCsvTemplateHeader('zasa-seller-catalog-template.csv', 'seller')}
                  className="text-xs font-semibold text-[#66512D] underline cursor-pointer"
                >
                  Download .CSV Template
                </button>
              </div>
            </div>

            {bulkFileMeta ? (
              <div className="p-3.5 bg-[#F7F5F0] border border-[#D4AF67]/60 text-xs flex items-center justify-between gap-2">
                <div>
                  <p className="font-semibold text-[#090909]">
                    Loaded <span className="font-mono">{bulkFileMeta.count.toLocaleString('en-IN')}</span> product rows from{' '}
                    <span className="font-mono">{bulkFileMeta.fileName}</span>
                  </p>
                  <p className="text-[#66512D]">
                    Uploaded SKUs will enter Super Admin approval queue (pending_approval).
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setBulkExcelRows([]);
                    setBulkFileMeta(null);
                  }}
                  className="text-xs text-red-700 underline cursor-pointer"
                >
                  Clear File
                </button>
              </div>
            ) : (
              <div>
                <p className="text-[11px] text-[#66512D] mb-1">
                  Or paste CSV rows below. Only your store&apos;s SKUs may be updated; listings await Super Admin approval.
                </p>
                <textarea
                  rows={7}
                  value={bulkCsvText}
                  onChange={(e) => setBulkCsvText(e.target.value)}
                  className="w-full p-3 bg-[#F7F5F0] border border-[#090909]/15 font-mono text-[11px] leading-relaxed"
                />
              </div>
            )}

            {bulkResult && (
              <div className="p-3 bg-[#F7F5F0] border border-[#D4AF67] text-xs space-y-1 tabular-nums">
                <p className="font-semibold text-[#090909]">
                  Upload Complete: <span className="font-mono">{bulkResult.inserted}</span> inserted ·{' '}
                  <span className="font-mono">{bulkResult.updated}</span> updated
                </p>
                {bulkResult.errors.length > 0 && (
                  <p className="text-red-700">
                    {bulkResult.errors.length} row issue(s): {bulkResult.errors.slice(0, 3).join('; ')}
                  </p>
                )}
              </div>
            )}

            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setBulkModalOpen(false)}
                className="h-10 px-4 border border-[#090909]/20 text-xs font-semibold cursor-pointer"
              >
                Close
              </button>
              <button
                type="button"
                disabled={importingBulk}
                onClick={handleRunSellerBulkImport}
                className="h-10 px-5 bg-[#090909] text-[#D4AF67] text-xs font-semibold uppercase tracking-wider cursor-pointer disabled:opacity-50"
              >
                {importingBulk
                  ? 'Uploading Batch...'
                  : bulkExcelRows.length > 0
                    ? `Upload ${bulkExcelRows.length.toLocaleString('en-IN')} Rows`
                    : 'Upload CSV Batch'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export function SellerOrdersTab({
  seller,
  orders,
  codCollections = [],
  onUpdateSubOrder,
}: {
  seller: SellerAuthProfile;
  orders: SellerOrderItem[];
  codCollections?: CodCollectionRecord[];
  onUpdateSubOrder: (
    subOrderId: string,
    patch: {
      deliveryStatus?: DeliveryStatus;
      trackingCode?: string;
      courierPartner?: string;
      fulfillmentMode?: FulfillmentMode;
    },
  ) => Promise<void>;
}) {
  const isApproved = seller.approvalStatus === 'approved';
  const [statusFilter, setStatusFilter] = useState('all');
  const [search, setSearch] = useState('');
  const [trackingEdits, setTrackingEdits] = useState<Record<string, { courier: string; tracking: string }>>({});
  const codBySubOrder = new Map(codCollections.map((c) => [c.subOrderId, c]));

  const filtered = orders.filter((o) => {
    if (statusFilter !== 'all' && o.deliveryStatus !== statusFilter) return false;
    if (search.trim()) {
      const q = search.trim().toLowerCase();
      return `${o.orderId} ${o.subOrderId} ${o.customerName} ${o.shippingCity}`.toLowerCase().includes(q);
    }
    return true;
  });

  return (
    <div className="space-y-4">
      <div className="bg-white border border-[#090909]/10 p-4 flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar">
          {[
            { id: 'all', label: `All (${orders.length})` },
            { id: 'awaiting_dispatch', label: 'Awaiting Dispatch' },
            { id: 'picked_up', label: 'Picked Up' },
            { id: 'in_transit', label: 'In Transit' },
            { id: 'out_for_delivery', label: 'Out for Delivery' },
            { id: 'delivered', label: 'Delivered' },
          ].map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setStatusFilter(tab.id)}
              className={`px-3 py-1.5 text-xs font-semibold whitespace-nowrap cursor-pointer ${
                statusFilter === tab.id ? 'bg-[#090909] text-[#D4AF67]' : 'bg-[#F7F5F0] text-[#090909]'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <div className="relative w-full md:w-64">
          <Search className="w-3.5 h-3.5 text-[#66512D] absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search order ID, client..."
            className="w-full h-9 pl-8 pr-3 bg-[#F7F5F0] border border-[#090909]/15 text-xs"
          />
        </div>
      </div>

      {filtered.length === 0 ? (
        <div className="bg-white border border-[#090909]/10 p-10 text-center text-sm text-[#66512D]">
          No sub-orders found matching this filter.
        </div>
      ) : (
        <div className="space-y-4">
          {filtered.map((sub) => {
            const edit = trackingEdits[sub.subOrderId] ?? {
              courier: sub.courierPartner,
              tracking: sub.trackingCode,
            };
            const codEntry = codBySubOrder.get(sub.subOrderId);
            return (
              <div key={sub.subOrderId} className="bg-white border border-[#090909]/10 overflow-hidden">
                <div className="px-5 py-3.5 bg-[#F7F5F0] border-b border-[#090909]/10 flex flex-wrap items-center justify-between gap-3 text-xs">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className="font-mono font-bold text-[#090909] text-sm">{sub.subOrderId}</span>
                    <span className="mx-1 text-[#090909]/25">·</span>
                    <span className="font-mono text-[#66512D]">Order {sub.orderId}</span>
                    <span className="mx-1 text-[#090909]/25">·</span>
                    <span className="font-semibold text-[#090909]">{sub.customerName}</span>
                    <span className="mx-1 text-[#090909]/25">·</span>
                    <span className="text-[#66512D]">{sub.shippingCity}</span>
                    {codEntry && (
                      <span className="ml-2 px-2 py-0.5 text-[10px] font-bold uppercase bg-[#090909] text-[#D4AF67]">
                        COD: {codEntry.collectionStatus.replace(/_/g, ' ')} ({formatINR(codEntry.expectedAmount)})
                      </span>
                    )}
                  </div>

                  <div className="flex flex-wrap items-center gap-3 tabular-nums">
                    <span>
                      Gross: <strong className="font-mono">{formatINR(sub.grossSubtotal)}</strong>
                    </span>
                    <span className="text-[#66512D]">
                      {Math.round(sub.commissionRate * 100)}% Fee:{' '}
                      <strong className="font-mono">{formatINR(sub.platformCommission)}</strong>
                    </span>
                    <span className="text-[#090909]">
                      Net: <strong className="font-mono">{formatINR(sub.netSellerPayout)}</strong>
                    </span>
                  </div>
                </div>

                <div className="p-5 grid grid-cols-1 lg:grid-cols-12 gap-4 items-center text-xs">
                  <div className="lg:col-span-5 space-y-1.5">
                    {sub.items.map((it) => (
                      <div key={`${it.productId}-${it.variant}`} className="flex items-center justify-between gap-2">
                        <span className="text-[#090909] font-medium truncate">
                          {it.quantity}× {it.title} ({it.variant})
                        </span>
                        <span className="font-mono text-[#66512D] shrink-0">{formatINR(it.lineTotal)}</span>
                      </div>
                    ))}
                    <p className="text-[11px] text-[#66512D] pt-1">
                      Ship to: {sub.shippingAddress}, {sub.shippingCity}
                    </p>
                  </div>

                  <div className="lg:col-span-7 flex flex-wrap items-center justify-start lg:justify-end gap-2">
                    <select
                      aria-label={`Fulfillment mode for ${sub.subOrderId}`}
                      disabled={!isApproved}
                      value={sub.fulfillmentMode}
                      onChange={(e) =>
                        onUpdateSubOrder(sub.subOrderId, {
                          fulfillmentMode: e.target.value as FulfillmentMode,
                        })
                      }
                      className="h-9 px-2.5 border border-[#090909]/15 bg-white font-medium disabled:opacity-50"
                    >
                      <option value="zasa_managed">ZA-SA Managed</option>
                      <option value="seller_managed">Seller Managed</option>
                    </select>

                    <input
                      type="text"
                      disabled={!isApproved}
                      value={edit.courier}
                      onChange={(e) =>
                        setTrackingEdits((prev) => ({
                          ...prev,
                          [sub.subOrderId]: { ...edit, courier: e.target.value },
                        }))
                      }
                      placeholder="Courier Partner"
                      className="w-36 h-9 px-2.5 border border-[#090909]/15 disabled:opacity-50"
                    />

                    <input
                      type="text"
                      disabled={!isApproved}
                      value={edit.tracking}
                      onChange={(e) =>
                        setTrackingEdits((prev) => ({
                          ...prev,
                          [sub.subOrderId]: { ...edit, tracking: e.target.value },
                        }))
                      }
                      placeholder="Tracking Code"
                      className="w-32 h-9 px-2.5 border border-[#090909]/15 font-mono disabled:opacity-50"
                    />

                    <button
                      type="button"
                      disabled={!isApproved}
                      onClick={() =>
                        onUpdateSubOrder(sub.subOrderId, {
                          courierPartner: edit.courier,
                          trackingCode: edit.tracking,
                        })
                      }
                      className="h-9 px-3 bg-[#090909] text-[#D4AF67] font-semibold disabled:opacity-40 cursor-pointer"
                    >
                      Save Tracking
                    </button>

                    <select
                      aria-label={`Delivery status for ${sub.subOrderId}`}
                      disabled={!isApproved}
                      value={sub.deliveryStatus}
                      onChange={(e) =>
                        onUpdateSubOrder(sub.subOrderId, {
                          deliveryStatus: e.target.value as DeliveryStatus,
                        })
                      }
                      className="h-9 px-2.5 border border-[#090909]/15 bg-[#F7F5F0] font-semibold disabled:opacity-50"
                    >
                      <option value="awaiting_dispatch">Awaiting Dispatch</option>
                      <option value="picked_up">Picked Up</option>
                      <option value="in_transit">In Transit</option>
                      <option value="out_for_delivery">Out for Delivery</option>
                      <option value="delivered">Delivered</option>
                      <option value="exception">Exception</option>
                    </select>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

export function SellerAnalyticsTab({
  seller,
  analytics,
  records,
  codCollections = [],
  settings,
  onExportCsv,
  onUpdateCod,
}: {
  seller: SellerAuthProfile;
  analytics: SellerDashboardAnalytics;
  records: CommissionRecord[];
  codCollections?: CodCollectionRecord[];
  settings: WebsiteSettings;
  onExportCsv: () => Promise<void>;
  onUpdateCod?: (
    subOrderId: string,
    patch: {
      collectionStatus: 'collected' | 'failed_delivery';
      collectionReference?: string;
      notes?: string;
    },
  ) => Promise<void>;
}) {
  const isApproved = seller.approvalStatus === 'approved';
  const maxMonthSales = Math.max(1, ...analytics.monthlySeries.map((m) => m.grossSales));
  const [codRefs, setCodRefs] = useState<Record<string, { ref: string; notes: string }>>({});

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white border border-[#090909]/10 p-4">
          <p className="text-xs text-[#66512D]">Cumulative Gross Sales</p>
          <p className="font-mono text-2xl font-bold text-[#090909] mt-1 tabular-nums">
            {formatINR(analytics.grossSales)}
          </p>
        </div>
        <div className="bg-white border border-[#090909]/10 p-4">
          <p className="text-xs text-[#66512D]">
            Commission ({Math.round(seller.effectiveCommissionRate * 100)}% Effective ·{' '}
            {Math.round(settings.defaultCommissionRate * 100)}% Default)
          </p>
          <p className="font-mono text-2xl font-bold text-[#66512D] mt-1 tabular-nums">
            {formatINR(analytics.totalCommission)}
          </p>
        </div>
        <div className="bg-white border border-[#090909]/10 p-4">
          <p className="text-xs text-[#66512D]">Settled to Seller</p>
          <p className="font-mono text-2xl font-bold text-[#090909] mt-1 tabular-nums">
            {formatINR(analytics.settledEarnings)}
          </p>
        </div>
        <div className="bg-[#090909] text-[#F7F5F0] border border-[#D4AF67]/40 p-4">
          <p className="text-xs text-[#D4AF67]">Captured / Pending Payout</p>
          <p className="font-mono text-2xl font-bold text-[#F7F5F0] mt-1 tabular-nums">
            {formatINR(analytics.pendingEarnings)}
          </p>
        </div>
      </div>

      {/* COD Collection Breakdown */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-white border border-[#090909]/10 p-4">
          <p className="text-xs text-[#66512D]">COD Pending Collection</p>
          <p className="font-mono text-xl font-bold text-amber-800 mt-1 tabular-nums">
            {formatINR(analytics.codPendingAmount ?? 0)}
          </p>
        </div>
        <div className="bg-white border border-[#090909]/10 p-4">
          <p className="text-xs text-[#66512D]">COD Cash Collected (Awaiting Remittance)</p>
          <p className="font-mono text-xl font-bold text-[#090909] mt-1 tabular-nums">
            {formatINR(analytics.codCollectedAmount ?? 0)}
          </p>
        </div>
        <div className="bg-white border border-[#090909]/10 p-4">
          <p className="text-xs text-[#66512D]">COD Remitted to Store</p>
          <p className="font-mono text-xl font-bold text-[#66512D] mt-1 tabular-nums">
            {formatINR(analytics.codRemittedAmount ?? 0)}
          </p>
        </div>
      </div>

      {/* Monthly Trend & Category Mix */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <section className="bg-white border border-[#090909]/10 p-5 space-y-4">
          <div className="flex items-center gap-2 border-b border-[#090909]/10 pb-3">
            <BarChart3 className="w-4 h-4 text-[#66512D]" />
            <h2 className="font-display text-lg font-semibold text-[#090909]">
              Monthly Gross &amp; Net Revenue Trend
            </h2>
          </div>
          {analytics.monthlySeries.length === 0 ? (
            <p className="text-xs text-[#66512D] py-6 text-center">No monthly sales history recorded yet.</p>
          ) : (
            <div className="space-y-3 text-xs tabular-nums">
              {analytics.monthlySeries.map((m) => (
                <div key={m.month} className="space-y-1">
                  <div className="flex items-center justify-between">
                    <span className="font-mono font-bold text-[#090909]">
                      {m.month} ({m.orders} orders)
                    </span>
                    <span className="font-mono text-[#66512D]">
                      Gross {formatINR(m.grossSales)} · Net {formatINR(m.netEarnings)}
                    </span>
                  </div>
                  <div className="h-2.5 bg-[#F7F5F0] border border-[#090909]/10 overflow-hidden">
                    <div
                      className="h-full bg-[#090909]"
                      style={{ width: `${Math.max(4, Math.round((m.grossSales / maxMonthSales) * 100))}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>

        <section className="bg-white border border-[#090909]/10 overflow-hidden">
          <div className="px-5 py-4 border-b border-[#090909]/10 flex items-center gap-2">
            <Package className="w-4 h-4 text-[#66512D]" />
            <h2 className="font-display text-lg font-semibold text-[#090909]">
              Inventory Mix by Department
            </h2>
          </div>
          {analytics.categoryBreakdown.length === 0 ? (
            <p className="text-xs text-[#66512D] p-6 text-center">No inventory listed yet.</p>
          ) : (
            <table className="w-full text-left text-xs">
              <thead className="bg-[#F7F5F0] text-[#66512D] uppercase border-b border-[#090909]/10">
                <tr>
                  <th className="py-2.5 px-4 font-semibold">Category</th>
                  <th className="py-2.5 px-4 font-semibold text-right">SKUs</th>
                  <th className="py-2.5 px-4 font-semibold text-right">Stock</th>
                  <th className="py-2.5 px-4 font-semibold text-right">Avg Price</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#090909]/10 tabular-nums">
                {analytics.categoryBreakdown.map((c) => (
                  <tr key={c.category}>
                    <td className="py-2.5 px-4 font-semibold capitalize text-[#090909]">{c.category}</td>
                    <td className="py-2.5 px-4 text-right font-mono">{c.skuCount}</td>
                    <td className="py-2.5 px-4 text-right font-mono">{c.totalStock}</td>
                    <td className="py-2.5 px-4 text-right font-mono">{formatINR(c.avgPrice)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </section>
      </div>

      {/* Itemized Persistent Commission Ledger */}
      <section className="bg-white border border-[#090909]/10 overflow-hidden">
        <div className="px-5 py-4 border-b border-[#090909]/10 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="font-display text-lg font-semibold text-[#090909] inline-flex items-center gap-2">
              <Wallet className="w-4 h-4 text-[#66512D]" />
              <span>Persistent Commission &amp; Payout Ledger ({records.length})</span>
            </h2>
            <p className="text-xs text-[#66512D] mt-0.5">
              Every multi-seller order split is calculated strictly server-side under ZA-SA governance.
            </p>
          </div>
          <button
            type="button"
            onClick={onExportCsv}
            className="h-9 px-3.5 bg-[#090909] text-[#D4AF67] text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Download Ledger CSV</span>
          </button>
        </div>

        {records.length === 0 ? (
          <div className="p-8 text-center text-xs text-[#66512D]">
            No commission ledger entries recorded for this store yet.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-[#F7F5F0] text-[#66512D] uppercase border-b border-[#090909]/10">
                <tr>
                  <th className="py-3 px-4 font-semibold">Commission ID</th>
                  <th className="py-3 px-4 font-semibold">Order / Sub-Order</th>
                  <th className="py-3 px-4 font-semibold">Client</th>
                  <th className="py-3 px-4 font-semibold text-right">Gross</th>
                  <th className="py-3 px-4 font-semibold text-right">Rate</th>
                  <th className="py-3 px-4 font-semibold text-right">Platform Fee</th>
                  <th className="py-3 px-4 font-semibold text-right">Net Payout</th>
                  <th className="py-3 px-4 font-semibold">Settlement</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#090909]/10 tabular-nums">
                {records.map((r) => (
                  <tr key={r.id} className="hover:bg-[#F7F5F0]/50">
                    <td className="py-3 px-4 font-mono font-bold text-[#090909]">{r.id}</td>
                    <td className="py-3 px-4 font-mono text-[#171717]">
                      {r.orderId} · {r.subOrderId}
                    </td>
                    <td className="py-3 px-4 text-[#171717]/80">
                      {r.customerName} ({r.shippingCity})
                    </td>
                    <td className="py-3 px-4 text-right font-mono">{formatINR(r.grossAmount)}</td>
                    <td className="py-3 px-4 text-right font-mono">{Math.round(r.commissionRate * 100)}%</td>
                    <td className="py-3 px-4 text-right font-mono font-semibold text-[#66512D]">
                      {formatINR(r.commissionAmount)}
                    </td>
                    <td className="py-3 px-4 text-right font-mono font-bold text-[#090909]">
                      {formatINR(r.netPayout)}
                    </td>
                    <td className="py-3 px-4">
                      <StatusLabel status={r.settlementStatus} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {/* Cash on Delivery (COD) Collections Ledger */}
      <section className="bg-white border border-[#090909]/10 overflow-hidden">
        <div className="px-5 py-4 border-b border-[#090909]/10">
          <h2 className="font-display text-lg font-semibold text-[#090909]">
            Cash on Delivery (COD) Collections ({codCollections.length})
          </h2>
          <p className="text-xs text-[#66512D] mt-0.5">
            Seller-managed shipments can record cash receipt here; ZA-SA Managed COD collections are reconciled by ZA-SA Logistics &amp; Admin.
          </p>
        </div>

        {codCollections.length === 0 ? (
          <div className="p-8 text-center text-xs text-[#66512D]">
            No Cash on Delivery sub-orders recorded for this store yet.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-[#F7F5F0] text-[#66512D] uppercase border-b border-[#090909]/10">
                <tr>
                  <th className="py-3 px-4 font-semibold">Sub-Order &amp; Order</th>
                  <th className="py-3 px-4 font-semibold">Client</th>
                  <th className="py-3 px-4 font-semibold">Logistics</th>
                  <th className="py-3 px-4 font-semibold text-right">COD Amount</th>
                  <th className="py-3 px-4 font-semibold">Status</th>
                  <th className="py-3 px-4 font-semibold">Collection Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#090909]/10 tabular-nums">
                {codCollections.map((cod) => {
                  const draft = codRefs[cod.subOrderId] ?? {
                    ref: cod.collectionReference || '',
                    notes: cod.notes || '',
                  };
                  const canSellerUpdate =
                    isApproved &&
                    cod.fulfillmentMode === 'seller_managed' &&
                    cod.collectionStatus === 'pending_collection';

                  return (
                    <tr key={cod.id} className="hover:bg-[#F7F5F0]/50">
                      <td className="py-3 px-4 font-mono">
                        <p className="font-bold text-[#090909]">{cod.subOrderId}</p>
                        <p className="text-[11px] text-[#66512D]">{cod.orderId}</p>
                      </td>
                      <td className="py-3 px-4">
                        <p className="font-semibold text-[#090909]">{cod.customerName}</p>
                        <p className="text-[11px] text-[#66512D]">{cod.shippingCity}</p>
                      </td>
                      <td className="py-3 px-4">
                        <span className="px-2 py-0.5 text-[10px] font-semibold bg-[#F7F5F0] border border-[#090909]/15">
                          {cod.fulfillmentMode === 'zasa_managed' ? 'ZA-SA Managed' : 'Seller Managed'}
                        </span>
                      </td>
                      <td className="py-3 px-4 text-right font-mono font-bold text-[#090909]">
                        {formatINR(cod.expectedAmount)}
                      </td>
                      <td className="py-3 px-4">
                        <StatusLabel status={cod.collectionStatus} />
                        {cod.collectionReference && (
                          <p className="font-mono text-[10px] text-[#66512D] mt-0.5">
                            Ref: {cod.collectionReference}
                          </p>
                        )}
                      </td>
                      <td className="py-3 px-4">
                        {canSellerUpdate && onUpdateCod ? (
                          <div className="flex flex-wrap items-center gap-1.5">
                            <input
                              type="text"
                              value={draft.ref}
                              onChange={(e) =>
                                setCodRefs((prev) => ({
                                  ...prev,
                                  [cod.subOrderId]: { ...draft, ref: e.target.value },
                                }))
                              }
                              placeholder="Cash receipt ref"
                              className="w-32 h-8 px-2 border border-[#090909]/15 font-mono text-xs"
                            />
                            <button
                              type="button"
                              onClick={() =>
                                void onUpdateCod(cod.subOrderId, {
                                  collectionStatus: 'collected',
                                  collectionReference: draft.ref || `SELLER-COD-${Date.now()}`,
                                  notes: draft.notes || 'Cash collected by Seller Direct courier',
                                })
                              }
                              className="h-8 px-2.5 bg-[#090909] text-[#D4AF67] font-semibold cursor-pointer"
                            >
                              Mark Collected
                            </button>
                            <button
                              type="button"
                              onClick={() =>
                                void onUpdateCod(cod.subOrderId, {
                                  collectionStatus: 'failed_delivery',
                                  collectionReference: draft.ref,
                                  notes: draft.notes || 'Customer unavailable / refused COD',
                                })
                              }
                              className="h-8 px-2.5 bg-red-50 hover:bg-red-100 text-red-800 font-semibold cursor-pointer"
                            >
                              Failed
                            </button>
                          </div>
                        ) : cod.fulfillmentMode === 'zasa_managed' ? (
                          <span className="text-[11px] text-[#66512D]">Reconciled by ZA-SA Logistics</span>
                        ) : (
                          <span className="text-[11px] text-[#66512D]">
                            {cod.collectedBy ? `By ${cod.collectedBy}` : 'Finalized'}
                          </span>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}

export function SellerProfileTab({
  seller,
  categories,
  onSaveProfile,
  onUploadMedia,
}: {
  seller: SellerAuthProfile;
  categories: CategoryMeta[];
  onSaveProfile: (patch: Record<string, unknown>) => Promise<void>;
  onUploadMedia: (files: Array<{ name: string; dataUrl: string }>) => Promise<string[]>;
}) {
  const isApproved = seller.approvalStatus === 'approved';
  const [form, setForm] = useState({
    storeName: seller.storeName,
    legalName: seller.legalName,
    ownerName: seller.ownerName,
    phone: seller.phone,
    city: seller.city,
    primaryCategory: seller.primaryCategory,
    taxId: seller.taxId,
    primaryFulfillment: seller.primaryFulfillment,
    supportEmail: seller.supportEmail,
    description: seller.description,
    returnPolicy: seller.returnPolicy,
    payoutAccountLabel: seller.payoutAccountLabel,
    logoUrl: seller.logoUrl,
    bannerUrl: seller.bannerUrl,
    currentPassword: '',
    newPassword: '',
  });
  const [saving, setSaving] = useState(false);

  const handleUploadAsset = async (field: 'logoUrl' | 'bannerUrl', files: FileList | null) => {
    if (!files || files.length === 0) return;
    const encoded = await fileListToDataUrls(files);
    const urls = await onUploadMedia(encoded.slice(0, 1));
    if (urls[0]) {
      setForm((f) => ({ ...f, [field]: urls[0] }));
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await onSaveProfile({
        storeName: form.storeName,
        legalName: form.legalName,
        ownerName: form.ownerName,
        phone: form.phone,
        city: form.city,
        primaryCategory: form.primaryCategory,
        taxId: form.taxId,
        primaryFulfillment: form.primaryFulfillment,
        supportEmail: form.supportEmail,
        description: form.description,
        returnPolicy: form.returnPolicy,
        payoutAccountLabel: form.payoutAccountLabel,
        logoUrl: form.logoUrl,
        bannerUrl: form.bannerUrl,
        currentPassword: form.currentPassword || undefined,
        newPassword: form.newPassword || undefined,
      });
      setForm((f) => ({ ...f, currentPassword: '', newPassword: '' }));
    } finally {
      setSaving(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="bg-white border border-[#090909]/10 p-6 space-y-6 max-w-4xl">
      <div className="flex items-center justify-between gap-4 border-b border-[#090909]/10 pb-4">
        <div className="flex items-center gap-3">
          <div className="w-11 h-11 bg-[#090909] text-[#D4AF67] flex items-center justify-center shrink-0">
            <Store className="w-5 h-5" />
          </div>
          <div>
            <h2 className="font-display text-xl font-semibold text-[#090909]">
              Store Identity &amp; Operational Profile
            </h2>
            <p className="text-xs text-[#66512D]">
              Seller ID <span className="font-mono font-semibold">{seller.id}</span> · Status{' '}
              <span className="font-mono font-semibold">{seller.approvalStatus}</span>
            </p>
          </div>
        </div>
        <span className="font-mono text-xs font-semibold text-[#090909] bg-[#F7F5F0] border border-[#090909]/15 px-3 py-1.5">
          Commission: {Math.round(seller.effectiveCommissionRate * 100)}%
        </span>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
        <div>
          <label className="block font-semibold text-[#090909] mb-1">Store Display Name</label>
          <input
            type="text"
            required
            value={form.storeName}
            onChange={(e) => setForm((f) => ({ ...f, storeName: e.target.value }))}
            className="w-full h-10 px-3 bg-[#F7F5F0] border border-[#090909]/15 text-sm"
          />
        </div>
        <div>
          <label className="block font-semibold text-[#090909] mb-1">Registered Legal Entity</label>
          <input
            type="text"
            value={form.legalName}
            onChange={(e) => setForm((f) => ({ ...f, legalName: e.target.value }))}
            className="w-full h-10 px-3 bg-[#F7F5F0] border border-[#090909]/15 text-sm"
          />
        </div>
        <div>
          <label className="block font-semibold text-[#090909] mb-1">Authorized Owner</label>
          <input
            type="text"
            required
            value={form.ownerName}
            onChange={(e) => setForm((f) => ({ ...f, ownerName: e.target.value }))}
            className="w-full h-10 px-3 bg-[#F7F5F0] border border-[#090909]/15 text-sm"
          />
        </div>
        <div>
          <label className="block font-semibold text-[#090909] mb-1">Contact Phone</label>
          <input
            type="tel"
            value={form.phone}
            onChange={(e) => setForm((f) => ({ ...f, phone: e.target.value }))}
            className="w-full h-10 px-3 bg-[#F7F5F0] border border-[#090909]/15 text-sm"
          />
        </div>
        <div>
          <label className="block font-semibold text-[#090909] mb-1">Warehouse City</label>
          <input
            type="text"
            required
            value={form.city}
            onChange={(e) => setForm((f) => ({ ...f, city: e.target.value }))}
            className="w-full h-10 px-3 bg-[#F7F5F0] border border-[#090909]/15 text-sm"
          />
        </div>
        <div>
          <label className="block font-semibold text-[#090909] mb-1">Primary Department</label>
          <select
            value={form.primaryCategory}
            onChange={(e) => setForm((f) => ({ ...f, primaryCategory: e.target.value }))}
            className="w-full h-10 px-3 bg-[#F7F5F0] border border-[#090909]/15 text-sm"
          >
            {categories.map((c) => (
              <option key={c.slug} value={c.slug}>
                {c.name}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label className="block font-semibold text-[#090909] mb-1">Support Email</label>
          <input
            type="email"
            value={form.supportEmail}
            onChange={(e) => setForm((f) => ({ ...f, supportEmail: e.target.value }))}
            className="w-full h-10 px-3 bg-[#F7F5F0] border border-[#090909]/15 text-sm"
          />
        </div>
        <div>
          <label className="block font-semibold text-[#090909] mb-1">Preferred Delivery Architecture</label>
          <select
            value={form.primaryFulfillment}
            onChange={(e) =>
              setForm((f) => ({ ...f, primaryFulfillment: e.target.value as FulfillmentMode }))
            }
            className="w-full h-10 px-3 bg-[#F7F5F0] border border-[#090909]/15 text-sm"
          >
            <option value="zasa_managed">ZA-SA Managed Delivery</option>
            <option value="seller_managed">Seller Managed Direct</option>
          </select>
        </div>
        <div>
          <label className="block font-semibold text-[#090909] mb-1">GSTIN / Tax Reference</label>
          <input
            type="text"
            value={form.taxId}
            onChange={(e) => setForm((f) => ({ ...f, taxId: e.target.value }))}
            className="w-full h-10 px-3 bg-[#F7F5F0] border border-[#090909]/15 font-mono text-sm"
          />
        </div>
        <div>
          <label className="block font-semibold text-[#090909] mb-1">Payout Settlement Account Label</label>
          <input
            type="text"
            value={form.payoutAccountLabel}
            onChange={(e) => setForm((f) => ({ ...f, payoutAccountLabel: e.target.value }))}
            placeholder="HDFC Current •••• 4821"
            className="w-full h-10 px-3 bg-[#F7F5F0] border border-[#090909]/15 text-sm"
          />
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
        <div>
          <label className="block font-semibold text-[#090909] mb-1">Store Biography / Description</label>
          <textarea
            rows={3}
            value={form.description}
            onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))}
            className="w-full p-3 bg-[#F7F5F0] border border-[#090909]/15 text-sm"
          />
        </div>
        <div>
          <label className="block font-semibold text-[#090909] mb-1">Store Return &amp; Care Policy</label>
          <textarea
            rows={3}
            value={form.returnPolicy}
            onChange={(e) => setForm((f) => ({ ...f, returnPolicy: e.target.value }))}
            placeholder="7-day sealed atelier return & quality inspection warranty..."
            className="w-full p-3 bg-[#F7F5F0] border border-[#090909]/15 text-sm"
          />
        </div>
      </div>

      {/* Store Branding Assets */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2 border-t border-[#090909]/10 text-xs">
        <div>
          <label className="block font-semibold text-[#090909] mb-1">Store Logo URL</label>
          <div className="flex gap-2">
            <input
              type="text"
              value={form.logoUrl}
              onChange={(e) => setForm((f) => ({ ...f, logoUrl: e.target.value }))}
              placeholder="/uploads/..."
              className="flex-1 h-9 px-3 bg-[#F7F5F0] border border-[#090909]/15 text-xs"
            />
            {isApproved && (
              <label className="px-3 h-9 bg-[#090909] text-[#D4AF67] font-semibold inline-flex items-center cursor-pointer shrink-0">
                <span>Upload</span>
                <input
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  onChange={(e) => handleUploadAsset('logoUrl', e.target.files)}
                  className="hidden"
                />
              </label>
            )}
          </div>
        </div>

        <div>
          <label className="block font-semibold text-[#090909] mb-1">Store Banner URL</label>
          <div className="flex gap-2">
            <input
              type="text"
              value={form.bannerUrl}
              onChange={(e) => setForm((f) => ({ ...f, bannerUrl: e.target.value }))}
              placeholder="/uploads/..."
              className="flex-1 h-9 px-3 bg-[#F7F5F0] border border-[#090909]/15 text-xs"
            />
            {isApproved && (
              <label className="px-3 h-9 bg-[#090909] text-[#D4AF67] font-semibold inline-flex items-center cursor-pointer shrink-0">
                <span>Upload</span>
                <input
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  onChange={(e) => handleUploadAsset('bannerUrl', e.target.files)}
                  className="hidden"
                />
              </label>
            )}
          </div>
        </div>
      </div>

      {/* Password Rotation */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2 border-t border-[#090909]/10 text-xs">
        <div>
          <label className="block font-semibold text-[#090909] mb-1">
            Current Password (to update password)
          </label>
          <input
            type="password"
            value={form.currentPassword}
            onChange={(e) => setForm((f) => ({ ...f, currentPassword: e.target.value }))}
            className="w-full h-10 px-3 bg-[#F7F5F0] border border-[#090909]/15 text-sm"
          />
        </div>
        <div>
          <label className="block font-semibold text-[#090909] mb-1">
            New Password (8+ characters)
          </label>
          <input
            type="password"
            minLength={8}
            value={form.newPassword}
            onChange={(e) => setForm((f) => ({ ...f, newPassword: e.target.value }))}
            className="w-full h-10 px-3 bg-[#F7F5F0] border border-[#090909]/15 text-sm"
          />
        </div>
      </div>

      <button
        type="submit"
        disabled={saving}
        className="min-h-[44px] px-6 bg-[#090909] text-[#D4AF67] text-xs font-semibold uppercase tracking-wider inline-flex items-center gap-2 cursor-pointer"
      >
        <Check className="w-4 h-4" />
        <span>{saving ? 'Saving Store Profile...' : 'Save Seller Store Profile'}</span>
      </button>
    </form>
  );
}

export function SellerReturnsTab({
  seller,
  returns,
  onReturnAction,
}: {
  seller: SellerAuthProfile;
  returns: ReturnRequestRecord[];
  onReturnAction: (
    returnId: string,
    action: 'approve' | 'reject' | 'mark_received',
    resolutionNote: string,
  ) => Promise<void>;
}) {
  const isApproved = seller.approvalStatus === 'approved';
  const [notes, setNotes] = useState<Record<string, string>>({});

  return (
    <div className="space-y-4">
      <div className="bg-white border border-[#090909]/10 p-4 flex flex-wrap items-center justify-between gap-2 text-xs">
        <div>
          <h2 className="font-display text-lg font-semibold text-[#090909]">
            Store Return Requests ({returns.length})
          </h2>
          <p className="text-[#66512D]">
            Review return claims and confirm goods receipt. Final refund authorization and commission reversals are executed by Super Admin.
          </p>
        </div>
      </div>

      {returns.length === 0 ? (
        <div className="bg-white border border-[#090909]/10 p-10 text-center text-sm text-[#66512D]">
          No customer return requests recorded for your store yet.
        </div>
      ) : (
        <div className="space-y-3">
          {returns.map((ret) => {
            const noteVal = notes[ret.id] ?? ret.resolutionNote ?? '';
            return (
              <div key={ret.id} className="bg-white border border-[#090909]/10 p-5 space-y-3 text-xs">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-[#090909]/10 pb-3">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-mono font-bold text-[#090909] text-sm">{ret.id}</span>
                      <StatusLabel status={ret.status} />
                      <span className="font-mono text-[#66512D]">
                        {ret.orderId} · {ret.subOrderId}
                      </span>
                    </div>
                    <p className="text-[#171717]/80 mt-1">
                      Customer: <strong>{ret.customerName || ret.customerEmail || ret.customerId}</strong>
                    </p>
                  </div>

                  <div className="text-left sm:text-right font-mono">
                    <p className="text-sm font-bold text-[#090909]">{formatINR(ret.refundAmount)}</p>
                    <p className="text-[11px] text-[#66512D]">Qty {ret.quantity}</p>
                  </div>
                </div>

                <div>
                  <p className="font-semibold text-[#090909] text-sm">{ret.productTitle}</p>
                  <p className="text-[#66512D] mt-0.5">
                    Reason: {ret.reason}
                    {ret.details ? ` — ${ret.details}` : ''}
                  </p>
                </div>

                {(ret.status === 'requested' || ret.status === 'approved') && (
                  <div className="pt-2 flex flex-col sm:flex-row items-stretch sm:items-center gap-2">
                    <input
                      type="text"
                      value={noteVal}
                      onChange={(e) => setNotes((prev) => ({ ...prev, [ret.id]: e.target.value }))}
                      placeholder="Inspection / pickup note..."
                      className="flex-1 h-9 px-3 bg-[#F7F5F0] border border-[#090909]/15"
                    />
                    {ret.status === 'requested' && (
                      <>
                        <button
                          type="button"
                          disabled={!isApproved}
                          onClick={() => void onReturnAction(ret.id, 'approve', noteVal)}
                          className="h-9 px-3.5 bg-[#090909] text-[#D4AF67] font-semibold disabled:opacity-40 cursor-pointer"
                        >
                          Approve Return
                        </button>
                        <button
                          type="button"
                          disabled={!isApproved}
                          onClick={() => void onReturnAction(ret.id, 'reject', noteVal)}
                          className="h-9 px-3.5 bg-red-50 hover:bg-red-100 text-red-800 font-semibold disabled:opacity-40 cursor-pointer"
                        >
                          Reject
                        </button>
                      </>
                    )}
                    {ret.status === 'approved' && (
                      <button
                        type="button"
                        disabled={!isApproved}
                        onClick={() => void onReturnAction(ret.id, 'mark_received', noteVal)}
                        className="h-9 px-3.5 bg-[#090909] text-[#D4AF67] font-semibold disabled:opacity-40 cursor-pointer"
                      >
                        Mark Goods Received
                      </button>
                    )}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

