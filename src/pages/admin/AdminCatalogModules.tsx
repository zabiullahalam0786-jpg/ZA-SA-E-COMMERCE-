import React, { useMemo, useState } from 'react';
import {
  AlertCircle,
  Check,
  CheckCircle2,
  Clock,
  Download,
  Edit3,
  FolderPlus,
  ImagePlus,
  Megaphone,
  Plus,
  Search,
  ShieldAlert,
  Store,
  Trash2,
  Upload,
  X,
  XCircle,
} from 'lucide-react';
import {
  AdminAuditLog,
  AdminCategoryRecord,
  AdminDashboardStats,
  AdminOrderRecord,
  AdminProductRecord,
  AdminSellerRecord,
  BulkValidationPreviewResponse,
  formatINR,
  FulfillmentMode,
  InventoryMovementRecord,
  ListingSource,
  LowStockProductItem,
  ProductApprovalStatus,
  PromotionalBanner,
  SellerApprovalStatus,
  WebsiteSettings,
} from '../../shared/marketplace.ts';
import {
  downloadCsvTemplateHeader,
  downloadExcelTemplate,
  parseSpreadsheetFile,
} from '../../utils/bulkSpreadsheet.ts';

function StatusText({ status }: { status: string }) {
  if (status === 'approved' || status === 'active' || status === 'delivered' || status === 'settled_to_seller') {
    return (
      <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#090909]">
        <CheckCircle2 className="w-3.5 h-3.5 text-[#66512D]" />
        <span className="capitalize">{status.replace(/_/g, ' ')}</span>
      </span>
    );
  }
  if (status === 'pending_approval' || status === 'pending_gateway' || status === 'awaiting_dispatch' || status === 'processing') {
    return (
      <span className="inline-flex items-center gap-1 text-xs font-semibold text-amber-800">
        <Clock className="w-3.5 h-3.5 text-amber-700" />
        <span className="capitalize">{status.replace(/_/g, ' ')}</span>
      </span>
    );
  }
  if (status === 'rejected' || status === 'suspended' || status === 'cancelled' || status === 'exception') {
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
  const results = await Promise.all(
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
  return results;
}

export function AdminOverviewTab({
  stats,
  settings,
  pendingSellers,
  pendingProducts,
  recentOrders,
  auditLogs,
  onNavigateTab,
  onQuickSellerDecision,
  onQuickProductDecision,
}: {
  stats: AdminDashboardStats;
  settings: WebsiteSettings;
  pendingSellers: AdminSellerRecord[];
  pendingProducts: AdminProductRecord[];
  recentOrders: AdminOrderRecord[];
  auditLogs: AdminAuditLog[];
  onNavigateTab: (tab: string) => void;
  onQuickSellerDecision: (sellerId: string, status: SellerApprovalStatus) => Promise<void>;
  onQuickProductDecision: (productId: string, status: ProductApprovalStatus) => Promise<void>;
}) {
  return (
    <div className="space-y-6">
      {/* KPI Metrics Row */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white border border-[#090909]/10 p-5">
          <p className="text-[11px] font-semibold uppercase tracking-wider text-[#66512D]">
            Gross Merchandise Volume
          </p>
          <p className="font-mono text-2xl font-bold text-[#090909] mt-1.5 tabular-nums">
            {formatINR(stats.grossMerchandiseValue)}
          </p>
          <p className="text-xs text-[#171717]/65 mt-1.5 tabular-nums">
            {stats.totalOrders} orders · {stats.totalSubOrders} sub-orders
          </p>
        </div>

        <div className="bg-white border border-[#090909]/10 p-5">
          <p className="text-[11px] font-semibold uppercase tracking-wider text-[#66512D]">
            Platform Commission ({Math.round(settings.defaultCommissionRate * 100)}% Default)
          </p>
          <p className="font-mono text-2xl font-bold text-[#090909] mt-1.5 tabular-nums">
            {formatINR(stats.totalPlatformCommission)}
          </p>
          <p className="text-xs text-[#66512D] mt-1.5 tabular-nums">
            Seller Net: {formatINR(stats.totalNetSellerPayout)}
          </p>
        </div>

        <div className="bg-white border border-[#090909]/10 p-5">
          <p className="text-[11px] font-semibold uppercase tracking-wider text-[#66512D]">
            Approved Catalog &amp; Provenance
          </p>
          <p className="font-mono text-2xl font-bold text-[#090909] mt-1.5 tabular-nums">
            {stats.approvedProducts} / {stats.totalProducts}
          </p>
          <p className="text-xs text-[#171717]/70 mt-1.5 tabular-nums">
            Demo: {stats.demoCatalogProducts} · Verified Seller: {stats.verifiedSellerProducts}
          </p>
        </div>

        <div className="bg-[#090909] text-[#F7F5F0] border border-[#D4AF67]/40 p-5">
          <p className="text-[11px] font-semibold uppercase tracking-wider text-[#D4AF67]">
            Network &amp; Engagement
          </p>
          <p className="font-mono text-2xl font-bold text-[#F7F5F0] mt-1.5 tabular-nums">
            {stats.approvedSellers} Sellers · {stats.totalCustomers} Clients
          </p>
          <p className="text-xs text-[#F5F5F5]/75 mt-1.5 tabular-nums">
            {stats.activeBanners} active banners · {stats.newsletterSubscribers} newsletter subs
          </p>
        </div>
      </div>

      {/* Phase 4 Inventory, Returns & Cancellation Pulse */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <button
          type="button"
          onClick={() => onNavigateTab('products')}
          className="text-left bg-white border border-[#090909]/10 hover:border-[#D4AF67] p-4 transition-colors cursor-pointer"
        >
          <p className="text-[11px] font-semibold uppercase tracking-wider text-[#66512D]">
            Low-Stock Inventory (&lt; 10 units)
          </p>
          <p className="font-mono text-xl font-bold text-[#090909] mt-1 tabular-nums">
            {stats.lowStockProducts} SKU{stats.lowStockProducts === 1 ? '' : 's'} Requiring Restock
          </p>
          <p className="text-xs text-[#66512D] mt-1 underline">Inspect Low-Stock Queue →</p>
        </button>

        <button
          type="button"
          onClick={() => onNavigateTab('returns')}
          className="text-left bg-white border border-[#090909]/10 hover:border-[#D4AF67] p-4 transition-colors cursor-pointer"
        >
          <p className="text-[11px] font-semibold uppercase tracking-wider text-[#66512D]">
            Returns &amp; Refund Settlement Queue
          </p>
          <p className="font-mono text-xl font-bold text-[#090909] mt-1 tabular-nums">
            {stats.pendingReturns} Open Return{stats.pendingReturns === 1 ? '' : 's'} · {stats.pendingRefunds} Pending Refund
          </p>
          <p className="text-xs text-[#66512D] mt-1 underline">Moderate Returns &amp; Refunds →</p>
        </button>

        <button
          type="button"
          onClick={() => onNavigateTab('orders')}
          className="text-left bg-white border border-[#090909]/10 hover:border-[#D4AF67] p-4 transition-colors cursor-pointer"
        >
          <p className="text-[11px] font-semibold uppercase tracking-wider text-[#66512D]">
            Cancellations &amp; Refunded Value
          </p>
          <p className="font-mono text-xl font-bold text-[#090909] mt-1 tabular-nums">
            {stats.cancelledOrders} Cancelled · {formatINR(stats.totalRefundedAmount)}
          </p>
          <p className="text-xs text-[#66512D] mt-1 underline">Review Order Lifecycle →</p>
        </button>
      </div>

      {/* Action Queues: Pending Sellers & Pending Products */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <section className="bg-white border border-[#090909]/10 overflow-hidden">
          <div className="px-5 py-4 border-b border-[#090909]/10 flex items-center justify-between">
            <div>
              <h2 className="font-display text-lg font-semibold text-[#090909]">
                Pending Seller Approvals ({pendingSellers.length})
              </h2>
              <p className="text-xs text-[#66512D]">Manual Super Admin approval required before listings go live</p>
            </div>
            <button
              type="button"
              onClick={() => onNavigateTab('sellers')}
              className="text-xs font-semibold text-[#090909] hover:text-[#66512D] underline cursor-pointer"
            >
              Manage All
            </button>
          </div>

          {pendingSellers.length === 0 ? (
            <div className="p-6 text-center text-xs text-[#66512D]">
              All seller applications have been reviewed.
            </div>
          ) : (
            <div className="divide-y divide-[#090909]/10">
              {pendingSellers.slice(0, 4).map((s) => (
                <div key={s.id} className="p-4 flex items-center justify-between gap-3">
                  <div className="min-w-0">
                    <p className="text-sm font-bold text-[#090909] truncate">{s.storeName}</p>
                    <p className="text-xs text-[#66512D] truncate">
                      {s.ownerName} · {s.city} · {s.primaryFulfillment === 'zasa_managed' ? 'ZA-SA Managed' : 'Seller Managed'}
                    </p>
                  </div>
                  <div className="flex items-center gap-1.5 shrink-0">
                    <button
                      type="button"
                      onClick={() => onQuickSellerDecision(s.id, 'approved')}
                      className="px-2.5 py-1.5 bg-[#090909] hover:bg-[#171717] text-[#D4AF67] text-xs font-semibold cursor-pointer"
                    >
                      Approve
                    </button>
                    <button
                      type="button"
                      onClick={() => onQuickSellerDecision(s.id, 'rejected')}
                      className="px-2.5 py-1.5 bg-red-50 hover:bg-red-100 text-red-800 text-xs font-semibold cursor-pointer"
                    >
                      Reject
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>

        <section className="bg-white border border-[#090909]/10 overflow-hidden">
          <div className="px-5 py-4 border-b border-[#090909]/10 flex items-center justify-between">
            <div>
              <h2 className="font-display text-lg font-semibold text-[#090909]">
                Pending Product Moderation ({pendingProducts.length})
              </h2>
              <p className="text-xs text-[#66512D]">Admin approval gate prior to public storefront visibility</p>
            </div>
            <button
              type="button"
              onClick={() => onNavigateTab('products')}
              className="text-xs font-semibold text-[#090909] hover:text-[#66512D] underline cursor-pointer"
            >
              Moderate All
            </button>
          </div>

          {pendingProducts.length === 0 ? (
            <div className="p-6 text-center text-xs text-[#66512D]">
              No pending product submissions in queue.
            </div>
          ) : (
            <div className="divide-y divide-[#090909]/10">
              {pendingProducts.slice(0, 4).map((p) => (
                <div key={p.id} className="p-4 flex items-center justify-between gap-3">
                  <div className="min-w-0">
                    <p className="text-sm font-bold text-[#090909] truncate">{p.title}</p>
                    <p className="text-xs text-[#66512D] truncate tabular-nums">
                      {p.sellerName} · {p.category} · {formatINR(p.price)}
                    </p>
                  </div>
                  <div className="flex items-center gap-1.5 shrink-0">
                    <button
                      type="button"
                      onClick={() => onQuickProductDecision(p.id, 'approved')}
                      className="px-2.5 py-1.5 bg-[#090909] hover:bg-[#171717] text-[#D4AF67] text-xs font-semibold cursor-pointer"
                    >
                      Approve
                    </button>
                    <button
                      type="button"
                      onClick={() => onQuickProductDecision(p.id, 'rejected')}
                      className="px-2.5 py-1.5 bg-red-50 hover:bg-red-100 text-red-800 text-xs font-semibold cursor-pointer"
                    >
                      Reject
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>

      {/* Recent Orders & Audit Logs */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <section className="lg:col-span-7 bg-white border border-[#090909]/10 overflow-hidden">
          <div className="px-5 py-4 border-b border-[#090909]/10 flex items-center justify-between">
            <h2 className="font-display text-lg font-semibold text-[#090909]">
              Recent Multi-Seller Orders
            </h2>
            <button
              type="button"
              onClick={() => onNavigateTab('orders')}
              className="text-xs font-semibold text-[#090909] hover:text-[#66512D] underline cursor-pointer"
            >
              View Orders
            </button>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-[#F7F5F0] text-[#66512D] uppercase border-b border-[#090909]/10">
                <tr>
                  <th className="py-2.5 px-4 font-semibold">Order ID</th>
                  <th className="py-2.5 px-4 font-semibold">Customer</th>
                  <th className="py-2.5 px-4 font-semibold text-right">Sub-Orders</th>
                  <th className="py-2.5 px-4 font-semibold text-right">Total</th>
                  <th className="py-2.5 px-4 font-semibold">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#090909]/10 tabular-nums">
                {recentOrders.map((ord) => (
                  <tr key={ord.orderId} className="hover:bg-[#F7F5F0]/50">
                    <td className="py-2.5 px-4 font-mono font-bold text-[#090909]">{ord.orderId}</td>
                    <td className="py-2.5 px-4 text-[#171717]">{ord.customerName}</td>
                    <td className="py-2.5 px-4 text-right font-mono">{ord.subOrders.length}</td>
                    <td className="py-2.5 px-4 text-right font-mono font-semibold">{formatINR(ord.grandTotal)}</td>
                    <td className="py-2.5 px-4">
                      <StatusText status={ord.orderStatus} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        <section className="lg:col-span-5 bg-white border border-[#090909]/10 overflow-hidden">
          <div className="px-5 py-4 border-b border-[#090909]/10">
            <h2 className="font-display text-lg font-semibold text-[#090909]">
              Governance Audit Trail
            </h2>
          </div>
          {auditLogs.length === 0 ? (
            <div className="p-6 text-xs text-[#66512D] text-center">No administrative actions logged yet.</div>
          ) : (
            <div className="divide-y divide-[#090909]/10 max-h-72 overflow-y-auto">
              {auditLogs.map((log) => (
                <div key={log.id} className="px-4 py-3 text-xs">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono font-bold text-[#090909]">{log.action}</span>
                    <span className="font-mono text-[11px] text-[#66512D]">
                      {new Date(log.createdAt).toLocaleTimeString()}
                    </span>
                  </div>
                  <p className="text-[#171717]/75 mt-0.5 truncate">
                    {log.targetType}: {log.targetId} · {log.details}
                  </p>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}

export function AdminSellersTab({
  sellers,
  defaultCommissionRate,
  onUpdateSeller,
}: {
  sellers: AdminSellerRecord[];
  defaultCommissionRate: number;
  onUpdateSeller: (
    sellerId: string,
    patch: {
      approvalStatus?: SellerApprovalStatus;
      primaryFulfillment?: FulfillmentMode;
      commissionRate?: number | null;
      notes?: string;
    },
  ) => Promise<void>;
}) {
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [search, setSearch] = useState('');
  const [editingCommission, setEditingCommission] = useState<Record<string, string>>({});

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return sellers.filter((s) => {
      if (statusFilter !== 'all' && s.approvalStatus !== statusFilter) return false;
      if (q) {
        const hay = `${s.storeName} ${s.ownerName} ${s.email} ${s.city} ${s.id}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [sellers, statusFilter, search]);

  return (
    <div className="space-y-4">
      <div className="bg-white border border-[#090909]/10 p-4 flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar">
          {[
            { id: 'all', label: `All (${sellers.length})` },
            { id: 'pending_approval', label: `Pending (${sellers.filter((s) => s.approvalStatus === 'pending_approval').length})` },
            { id: 'approved', label: `Approved (${sellers.filter((s) => s.approvalStatus === 'approved').length})` },
            { id: 'suspended', label: `Suspended (${sellers.filter((s) => s.approvalStatus === 'suspended').length})` },
            { id: 'rejected', label: `Rejected (${sellers.filter((s) => s.approvalStatus === 'rejected').length})` },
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

        <div className="relative w-full md:w-72">
          <Search className="w-4 h-4 text-[#66512D] absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search maison, owner, city..."
            className="w-full h-9 pl-9 pr-3 bg-[#F7F5F0] border border-[#090909]/15 text-xs"
          />
        </div>
      </div>

      <div className="bg-white border border-[#090909]/10 overflow-hidden">
        {filtered.length === 0 ? (
          <div className="p-10 text-center text-sm text-[#66512D]">No sellers match the current filter.</div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-[#F7F5F0] text-[#66512D] uppercase border-b border-[#090909]/10">
                <tr>
                  <th className="py-3 px-4 font-semibold">Seller &amp; Owner</th>
                  <th className="py-3 px-4 font-semibold">Delivery Mode</th>
                  <th className="py-3 px-4 font-semibold">Commission %</th>
                  <th className="py-3 px-4 font-semibold text-right">SKUs / Orders</th>
                  <th className="py-3 px-4 font-semibold text-right">GMV &amp; Net Payout</th>
                  <th className="py-3 px-4 font-semibold">Status</th>
                  <th className="py-3 px-4 font-semibold text-right">Moderation</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#090909]/10 tabular-nums">
                {filtered.map((s) => {
                  const pctValue =
                    editingCommission[s.id] ??
                    String(Math.round((s.commissionRate ?? defaultCommissionRate) * 100));
                  return (
                    <tr key={s.id} className="hover:bg-[#F7F5F0]/50">
                      <td className="py-3 px-4">
                        <p className="font-bold text-[#090909] flex items-center gap-1.5">
                          <Store className="w-3.5 h-3.5 text-[#66512D]" />
                          {s.storeName}
                        </p>
                        <p className="text-[#66512D] mt-0.5">
                          {s.ownerName} · {s.city} · {s.taxId}
                        </p>
                        <p className="font-mono text-[11px] text-[#171717]/65 mt-0.5">
                          {s.email} · {s.hasCredentials ? 'Portal Account Active' : 'Seeded Demo Store'}
                        </p>
                      </td>
                      <td className="py-3 px-4">
                        <select
                          aria-label={`Delivery mode for ${s.storeName}`}
                          value={s.primaryFulfillment}
                          onChange={(e) =>
                            onUpdateSeller(s.id, { primaryFulfillment: e.target.value as FulfillmentMode })
                          }
                          className="h-8 px-2 border border-[#090909]/15 bg-white text-xs font-medium"
                        >
                          <option value="zasa_managed">ZA-SA Managed</option>
                          <option value="seller_managed">Seller Managed</option>
                        </select>
                      </td>
                      <td className="py-3 px-4">
                        <div className="flex items-center gap-1.5">
                          <input
                            type="number"
                            min={0}
                            max={50}
                            value={pctValue}
                            onChange={(e) =>
                              setEditingCommission((prev) => ({ ...prev, [s.id]: e.target.value }))
                            }
                            className="w-14 h-8 px-2 border border-[#090909]/15 font-mono text-xs"
                          />
                          <button
                            type="button"
                            onClick={() => {
                              const num = Number(pctValue);
                              if (Number.isFinite(num)) {
                                onUpdateSeller(s.id, { commissionRate: num / 100 });
                              }
                            }}
                            className="px-2.5 h-8 bg-[#090909] text-[#D4AF67] font-semibold cursor-pointer"
                          >
                            Save
                          </button>
                          {s.commissionRate !== null && (
                            <button
                              type="button"
                              onClick={() => onUpdateSeller(s.id, { commissionRate: null })}
                              className="text-[11px] text-[#66512D] hover:text-[#090909] underline cursor-pointer"
                            >
                              Default
                            </button>
                          )}
                        </div>
                      </td>
                      <td className="py-3 px-4 text-right font-mono">
                        <p>{s.approvedSkuCount}/{s.skuCount} SKUs</p>
                        <p className="text-[11px] text-[#66512D]">{s.orderCount ?? 0} orders</p>
                      </td>
                      <td className="py-3 px-4 text-right font-mono">
                        <p className="font-semibold text-[#090909]">{formatINR(s.totalRevenue)}</p>
                        <p className="text-[11px] text-[#66512D]">
                          Net {formatINR(s.totalNetPayout ?? Math.round(s.totalRevenue * (1 - s.effectiveCommissionRate)))}
                        </p>
                      </td>
                      <td className="py-3 px-4">
                        <StatusText status={s.approvalStatus} />
                      </td>
                      <td className="py-3 px-4 text-right">
                        <div className="inline-flex items-center gap-1.5">
                          {s.approvalStatus === 'pending_approval' && (
                            <button
                              type="button"
                              onClick={() => onUpdateSeller(s.id, { approvalStatus: 'approved' })}
                              className="px-2.5 py-1.5 bg-[#090909] text-[#D4AF67] font-semibold cursor-pointer"
                            >
                              Approve
                            </button>
                          )}
                          {(s.approvalStatus === 'suspended' || s.approvalStatus === 'rejected') && (
                            <button
                              type="button"
                              onClick={() => onUpdateSeller(s.id, { approvalStatus: 'approved' })}
                              className="px-2.5 py-1.5 bg-[#090909] text-[#D4AF67] font-semibold cursor-pointer"
                            >
                              Reactivate
                            </button>
                          )}
                          {s.approvalStatus === 'approved' && (
                            <button
                              type="button"
                              onClick={() => onUpdateSeller(s.id, { approvalStatus: 'suspended' })}
                              className="px-2.5 py-1.5 bg-amber-50 hover:bg-amber-100 text-amber-800 font-semibold cursor-pointer"
                            >
                              Suspend
                            </button>
                          )}
                          {s.approvalStatus !== 'rejected' && (
                            <button
                              type="button"
                              onClick={() => onUpdateSeller(s.id, { approvalStatus: 'rejected' })}
                              className="px-2.5 py-1.5 bg-red-50 hover:bg-red-100 text-red-800 font-semibold cursor-pointer"
                            >
                              Reject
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
      </div>
    </div>
  );
}

const BLANK_ADMIN_CSV_HEADER =
  'sku,title,brand,category,subcategory,price,mrp,stock,sizes,colors,variants,fulfillment_mode,listing_source,approval_status,seller_id,is_daily_deal,is_trending,is_best_seller,is_new_arrival,is_exclusive_deal,style_group_key,short_description,image_url,images';

export function AdminProductsTab({
  categories,
  sellers,
  lowStockItems = [],
  inventoryMovements = [],
  onFetchProductsPage,
  onCreateProduct,
  onUpdateProduct,
  onBulkModerate,
  onUploadMedia,
  onPreviewBulkImport,
  onImportCsv,
  onImportBulkRows,
  onExportCsv,
}: {
  categories: AdminCategoryRecord[];
  sellers: AdminSellerRecord[];
  lowStockItems?: LowStockProductItem[];
  inventoryMovements?: InventoryMovementRecord[];
  onFetchProductsPage: (params: {
    approvalStatus: string;
    category: string;
    listingSource: string;
    search: string;
    page: number;
  }) => Promise<{ products: AdminProductRecord[]; total: number; page: number; totalPages: number }>;
  onCreateProduct: (payload: Record<string, unknown>) => Promise<void>;
  onUpdateProduct: (productId: string, patch: Record<string, unknown>) => Promise<void>;
  onBulkModerate?: (
    productIds: string[],
    approvalStatus: ProductApprovalStatus,
    moderationNote: string,
  ) => Promise<void>;
  onUploadMedia: (files: Array<{ name: string; dataUrl: string }>) => Promise<string[]>;
  onPreviewBulkImport?: (payload: {
    rows?: Array<Record<string, unknown>>;
    csv?: string;
  }) => Promise<BulkValidationPreviewResponse>;
  onImportCsv: (
    csv: string,
    onDuplicate?: 'update' | 'skip',
  ) => Promise<{
    inserted: number;
    updated: number;
    skipped?: number;
    errors: string[];
    rowErrors?: Array<{ row: number; sku: string; title: string; reason: string }>;
  }>;
  onImportBulkRows?: (
    rows: Array<Record<string, unknown>>,
    onDuplicate?: 'update' | 'skip',
  ) => Promise<{
    inserted: number;
    updated: number;
    skipped?: number;
    errors: string[];
    rowErrors?: Array<{ row: number; sku: string; title: string; reason: string }>;
  }>;
  onExportCsv: (category: string) => Promise<void>;
}) {
  const [viewMode, setViewMode] = useState<'catalog' | 'low_stock' | 'movements'>('catalog');
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [catFilter, setCatFilter] = useState<string>('all');
  const [sourceFilter, setSourceFilter] = useState<string>('all');
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);

  const [rows, setRows] = useState<AdminProductRecord[]>([]);
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [loadingPage, setLoadingPage] = useState(true);

  const [edits, setEdits] = useState<Record<string, { price: string; stock: string }>>({});
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [bulkModerating, setBulkModerating] = useState(false);

  // Create / Edit Product Modal State
  const [modalOpen, setModalOpen] = useState(false);
  const [editingProduct, setEditingProduct] = useState<AdminProductRecord | null>(null);
  const [formState, setFormState] = useState({
    sku: '',
    title: '',
    brand: 'ZA-SA Atelier',
    category: categories[0]?.slug || 'mens-clothing',
    subcategory: 'Curated Selection',
    price: '499',
    mrp: '999',
    stock: '25',
    sellerId: sellers[0]?.id || 'seller-zasa-direct',
    fulfillmentMode: 'zasa_managed' as FulfillmentMode,
    listingSource: 'verified_seller' as ListingSource,
    approvalStatus: 'approved' as ProductApprovalStatus,
    shortDescription: '',
    sizesText: '',
    colorsText: '',
    variantsText: '',
    styleGroupKey: '',
    images: [] as string[],
    imageUrlInput: '',
    isTrending: false,
    isBestSeller: false,
    isNewArrival: true,
    isExclusiveDeal: false,
    isDailyDeal: false,
  });
  const [uploadingMedia, setUploadingMedia] = useState(false);
  const [savingModal, setSavingModal] = useState(false);

  // Excel / CSV Bulk Modal State
  const [csvModalOpen, setCsvModalOpen] = useState(false);
  const [csvText, setCsvText] = useState(BLANK_ADMIN_CSV_HEADER);
  const [parsedExcelRows, setParsedExcelRows] = useState<Array<Record<string, unknown>>>([]);
  const [uploadedSheetMeta, setUploadedSheetMeta] = useState<{ fileName: string; sheetName: string; count: number } | null>(null);
  const [onDuplicateMode, setOnDuplicateMode] = useState<'update' | 'skip'>('update');
  const [previewingBulk, setPreviewingBulk] = useState(false);
  const [bulkPreview, setBulkPreview] = useState<BulkValidationPreviewResponse | null>(null);
  const [importingCsv, setImportingCsv] = useState(false);
  const [csvResult, setCsvResult] = useState<{
    inserted: number;
    updated: number;
    skipped?: number;
    errors: string[];
    rowErrors?: Array<{ row: number; sku: string; title: string; reason: string }>;
  } | null>(null);

  const reloadCurrentPage = React.useCallback(async () => {
    setLoadingPage(true);
    try {
      const res = await onFetchProductsPage({
        approvalStatus: statusFilter,
        category: catFilter,
        listingSource: sourceFilter,
        search,
        page,
      });
      setRows(res.products);
      setTotal(res.total);
      setTotalPages(res.totalPages);
      setSelectedIds([]);
    } finally {
      setLoadingPage(false);
    }
  }, [onFetchProductsPage, statusFilter, catFilter, sourceFilter, search, page]);

  React.useEffect(() => {
    reloadCurrentPage();
  }, [reloadCurrentPage]);

  const openCreateModal = () => {
    setEditingProduct(null);
    setFormState({
      sku: '',
      title: '',
      brand: 'ZA-SA Atelier',
      category: categories[0]?.slug || 'mens-clothing',
      subcategory: 'Curated Selection',
      price: '499',
      mrp: '999',
      stock: '25',
      sellerId: sellers[0]?.id || 'seller-zasa-direct',
      fulfillmentMode: 'zasa_managed',
      listingSource: 'verified_seller',
      approvalStatus: 'approved',
      shortDescription: '',
      sizesText: '',
      colorsText: '',
      variantsText: '',
      styleGroupKey: '',
      images: ['/src/assets/images/lux_hero_atelier_1796524132640.jpg'],
      imageUrlInput: '',
      isTrending: false,
      isBestSeller: false,
      isNewArrival: true,
      isExclusiveDeal: false,
      isDailyDeal: false,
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
      sellerId: p.sellerId,
      fulfillmentMode: p.fulfillmentMode,
      listingSource: p.listingSource,
      approvalStatus: p.approvalStatus,
      shortDescription: p.shortDescription,
      sizesText: (p.sizes || []).join(', '),
      colorsText: (p.colors || []).join(', '),
      variantsText: (p.variants || []).join(', '),
      styleGroupKey: p.styleGroupKey || '',
      images: p.images && p.images.length > 0 ? p.images : [p.image],
      imageUrlInput: '',
      isTrending: p.isTrending,
      isBestSeller: p.isBestSeller,
      isNewArrival: p.isNewArrival,
      isExclusiveDeal: p.isExclusiveDeal,
      isDailyDeal: Boolean(p.isDailyDeal),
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

  const handleSaveProductModal = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingModal(true);
    try {
      const splitComma = (s: string) =>
        s
          .split(/[|,]+/)
          .map((v) => v.trim())
          .filter(Boolean);
      const payload = {
        sku: formState.sku || undefined,
        title: formState.title,
        brand: formState.brand,
        category: formState.category,
        subcategory: formState.subcategory,
        price: Number(formState.price),
        mrp: Number(formState.mrp),
        stock: Number(formState.stock),
        sellerId: formState.sellerId,
        fulfillmentMode: formState.fulfillmentMode,
        listingSource: formState.listingSource,
        approvalStatus: formState.approvalStatus,
        shortDescription: formState.shortDescription,
        sizes: splitComma(formState.sizesText),
        colors: splitComma(formState.colorsText),
        variants: splitComma(formState.variantsText),
        styleGroupKey: formState.styleGroupKey.trim().toLowerCase(),
        images: formState.images,
        isTrending: formState.isTrending,
        isBestSeller: formState.isBestSeller,
        isNewArrival: formState.isNewArrival,
        isExclusiveDeal: formState.isExclusiveDeal,
        isDailyDeal: formState.isDailyDeal,
      };
      if (editingProduct) {
        await onUpdateProduct(editingProduct.id, payload);
      } else {
        await onCreateProduct(payload);
      }
      setModalOpen(false);
      await reloadCurrentPage();
    } finally {
      setSavingModal(false);
    }
  };

  const handleRunBulkPreview = async (
    rowsOverride?: Array<Record<string, unknown>>,
    csvOverride?: string,
  ) => {
    if (!onPreviewBulkImport) return;
    const targetRows = rowsOverride ?? parsedExcelRows;
    const targetCsv = csvOverride ?? csvText;
    if (targetRows.length === 0 && !targetCsv.includes('\n')) return;

    setPreviewingBulk(true);
    try {
      const preview =
        targetRows.length > 0
          ? await onPreviewBulkImport({ rows: targetRows.slice(0, 5000) })
          : await onPreviewBulkImport({ csv: targetCsv });
      setBulkPreview(preview);
    } finally {
      setPreviewingBulk(false);
    }
  };

  const handleSpreadsheetFileLoad = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setCsvResult(null);
    setBulkPreview(null);
    try {
      const parsed = await parseSpreadsheetFile(file);
      setParsedExcelRows(parsed.rows);
      setUploadedSheetMeta({ fileName: parsed.fileName, sheetName: parsed.sheetName, count: parsed.rows.length });
      if (file.name.toLowerCase().endsWith('.csv')) {
        const text = await file.text();
        setCsvText(text);
      }
      if (parsed.rows.length > 0 && onPreviewBulkImport) {
        await handleRunBulkPreview(parsed.rows);
      }
    } finally {
      e.target.value = '';
    }
  };

  const downloadRowErrorsCsv = (
    items: Array<{ row: number; sku: string; title: string; reason: string }>,
    filename: string,
  ) => {
    const esc = (v: string | number) => `"${String(v ?? '').replace(/"/g, '""')}"`;
    const lines = [
      'row,sku,title,reason',
      ...items.map((item) => [item.row, item.sku, item.title, item.reason].map(esc).join(',')),
    ];
    const blob = new Blob([lines.join('\n')], { type: 'text/csv;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  };

  const handleRunBulkImport = async () => {
    setImportingCsv(true);
    setCsvResult(null);
    try {
      if (parsedExcelRows.length > 0 && onImportBulkRows) {
        const summary = await onImportBulkRows(parsedExcelRows, onDuplicateMode);
        setCsvResult(summary);
      } else if (csvText.trim()) {
        const summary = await onImportCsv(csvText, onDuplicateMode);
        setCsvResult(summary);
      }
      await reloadCurrentPage();
    } finally {
      setImportingCsv(false);
    }
  };

  const toggleSelectAllOnPage = () => {
    if (selectedIds.length === rows.length && rows.length > 0) {
      setSelectedIds([]);
    } else {
      setSelectedIds(rows.map((r) => r.id));
    }
  };

  const handleBulkDecision = async (approvalStatus: ProductApprovalStatus) => {
    if (!onBulkModerate || selectedIds.length === 0) return;
    setBulkModerating(true);
    try {
      await onBulkModerate(
        selectedIds,
        approvalStatus,
        approvalStatus === 'approved' ? 'Bulk Approved by Super Admin' : 'Bulk Rejected by Super Admin',
      );
      await reloadCurrentPage();
    } finally {
      setBulkModerating(false);
    }
  };

  return (
    <div className="space-y-4">
      {/* Phase 4 Inventory & Catalog View Switcher */}
      <div className="flex flex-wrap items-center gap-2 bg-white border border-[#090909]/10 p-3">
        <button
          type="button"
          onClick={() => setViewMode('catalog')}
          className={`px-3.5 py-2 text-xs font-semibold cursor-pointer ${
            viewMode === 'catalog' ? 'bg-[#090909] text-[#D4AF67]' : 'bg-[#F7F5F0] text-[#090909]'
          }`}
        >
          Catalog &amp; Moderation ({total.toLocaleString('en-IN')})
        </button>
        <button
          type="button"
          onClick={() => setViewMode('low_stock')}
          className={`px-3.5 py-2 text-xs font-semibold cursor-pointer ${
            viewMode === 'low_stock' ? 'bg-[#090909] text-[#D4AF67]' : 'bg-[#F7F5F0] text-[#090909]'
          }`}
        >
          Low-Stock Alerts &lt; 10 ({lowStockItems.length})
        </button>
        <button
          type="button"
          onClick={() => setViewMode('movements')}
          className={`px-3.5 py-2 text-xs font-semibold cursor-pointer ${
            viewMode === 'movements' ? 'bg-[#090909] text-[#D4AF67]' : 'bg-[#F7F5F0] text-[#090909]'
          }`}
        >
          Inventory Movements ({inventoryMovements.length})
        </button>
      </div>

      {viewMode === 'low_stock' && (
        <div className="bg-white border border-[#090909]/10 overflow-hidden">
          <div className="px-5 py-4 border-b border-[#090909]/10 flex items-center justify-between">
            <div>
              <h2 className="font-display text-lg font-semibold text-[#090909]">
                Marketplace Low-Stock Alerts (&lt; 10 units)
              </h2>
              <p className="text-xs text-[#66512D]">
                Every restock adjusts SQLite stock atomically and writes an inventory movement record.
              </p>
            </div>
          </div>
          {lowStockItems.length === 0 ? (
            <div className="p-8 text-center text-xs text-[#66512D]">
              All marketplace SKUs are currently stocked at 10 or more units.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-[#F7F5F0] text-[#66512D] uppercase border-b border-[#090909]/10">
                  <tr>
                    <th className="py-3 px-4 font-semibold">SKU &amp; Product</th>
                    <th className="py-3 px-4 font-semibold">Seller</th>
                    <th className="py-3 px-4 font-semibold text-right">Price</th>
                    <th className="py-3 px-4 font-semibold text-right">Stock</th>
                    <th className="py-3 px-4 font-semibold">Approval</th>
                    <th className="py-3 px-4 font-semibold text-right">Quick Restock</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#090909]/10 tabular-nums">
                  {lowStockItems.map((item) => (
                    <tr key={item.id} className="hover:bg-[#F7F5F0]/50">
                      <td className="py-3 px-4">
                        <p className="font-mono text-[11px] text-[#66512D]">{item.sku} · {item.category}</p>
                        <p className="font-semibold text-[#090909]">{item.title}</p>
                      </td>
                      <td className="py-3 px-4 text-[#171717]">{item.sellerName}</td>
                      <td className="py-3 px-4 text-right font-mono">{formatINR(item.price)}</td>
                      <td className="py-3 px-4 text-right font-mono font-bold text-red-700">{item.stock}</td>
                      <td className="py-3 px-4">
                        <StatusText status={item.approvalStatus} />
                      </td>
                      <td className="py-3 px-4 text-right">
                        <button
                          type="button"
                          onClick={async () => {
                            await onUpdateProduct(item.id, { stock: item.stock + 20 });
                            await reloadCurrentPage();
                          }}
                          className="px-3 py-1.5 bg-[#090909] text-[#D4AF67] font-semibold cursor-pointer"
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
      )}

      {viewMode === 'movements' && (
        <div className="bg-white border border-[#090909]/10 overflow-hidden">
          <div className="px-5 py-4 border-b border-[#090909]/10">
            <h2 className="font-display text-lg font-semibold text-[#090909]">
              Global Inventory Movement Audit Ledger ({inventoryMovements.length})
            </h2>
          </div>
          {inventoryMovements.length === 0 ? (
            <div className="p-8 text-center text-xs text-[#66512D]">
              No inventory movements logged yet. Checkouts, cancellations, returns, and restocks appear here.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-[#F7F5F0] text-[#66512D] uppercase border-b border-[#090909]/10">
                  <tr>
                    <th className="py-3 px-4 font-semibold">Timestamp</th>
                    <th className="py-3 px-4 font-semibold">SKU &amp; Product</th>
                    <th className="py-3 px-4 font-semibold">Reason &amp; Ref</th>
                    <th className="py-3 px-4 font-semibold text-right">Delta</th>
                    <th className="py-3 px-4 font-semibold text-right">Stock Flow</th>
                    <th className="py-3 px-4 font-semibold">Actor</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#090909]/10 tabular-nums">
                  {inventoryMovements.map((m) => (
                    <tr key={m.id} className="hover:bg-[#F7F5F0]/50">
                      <td className="py-2.5 px-4 font-mono text-[11px] text-[#66512D]">
                        {new Date(m.createdAt).toLocaleString()}
                      </td>
                      <td className="py-2.5 px-4">
                        <p className="font-mono font-semibold text-[#090909]">{m.sku}</p>
                        {m.productTitle && <p className="text-[11px] text-[#66512D] truncate max-w-xs">{m.productTitle}</p>}
                      </td>
                      <td className="py-2.5 px-4">
                        <p className="font-semibold capitalize text-[#090909]">{m.reason.replace(/_/g, ' ')}</p>
                        <p className="font-mono text-[11px] text-[#66512D]">{m.referenceId}</p>
                      </td>
                      <td className={`py-2.5 px-4 text-right font-mono font-bold ${m.delta >= 0 ? 'text-emerald-800' : 'text-red-700'}`}>
                        {m.delta > 0 ? `+${m.delta}` : m.delta}
                      </td>
                      <td className="py-2.5 px-4 text-right font-mono text-[#090909]">
                        {m.previousStock} → {m.newStock}
                      </td>
                      <td className="py-2.5 px-4 font-mono text-[11px] text-[#66512D]">{m.actor}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {viewMode === 'catalog' && (
        <>
      {/* Toolbar: Action Buttons + Status/Source/Category Filters */}
      <div className="bg-white border border-[#090909]/10 p-4 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar">
            {[
              { id: 'all', label: 'All Statuses' },
              { id: 'pending_approval', label: 'Pending Approval' },
              { id: 'approved', label: 'Approved' },
              { id: 'rejected', label: 'Rejected' },
            ].map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => {
                  setStatusFilter(tab.id);
                  setPage(1);
                }}
                className={`px-3 py-1.5 text-xs font-semibold whitespace-nowrap cursor-pointer ${
                  statusFilter === tab.id ? 'bg-[#090909] text-[#D4AF67]' : 'bg-[#F7F5F0] text-[#090909]'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={openCreateModal}
              className="h-9 px-3.5 bg-[#090909] hover:bg-[#171717] text-[#D4AF67] text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Add Product &amp; Images</span>
            </button>

            <button
              type="button"
              onClick={() => {
                setCsvResult(null);
                setBulkPreview(null);
                setParsedExcelRows([]);
                setUploadedSheetMeta(null);
                setCsvModalOpen(true);
              }}
              className="h-9 px-3.5 bg-[#F7F5F0] hover:bg-[#090909] hover:text-[#F7F5F0] border border-[#090909]/20 text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer transition-colors"
            >
              <Upload className="w-3.5 h-3.5" />
              <span>Bulk Excel / CSV</span>
            </button>

            <button
              type="button"
              onClick={() => onExportCsv(catFilter)}
              className="h-9 px-3.5 bg-[#F7F5F0] hover:bg-[#090909] hover:text-[#F7F5F0] border border-[#090909]/20 text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer transition-colors"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Export CSV</span>
            </button>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 pt-3 border-t border-[#090909]/10">
          <select
            aria-label="Filter products by category"
            value={catFilter}
            onChange={(e) => {
              setCatFilter(e.target.value);
              setPage(1);
            }}
            className="h-9 px-3 bg-[#F7F5F0] border border-[#090909]/15 text-xs font-medium"
          >
            <option value="all">All Categories</option>
            {categories.map((c) => (
              <option key={c.slug} value={c.slug}>
                {c.name} ({c.productCount})
              </option>
            ))}
          </select>

          <select
            aria-label="Filter products by provenance source"
            value={sourceFilter}
            onChange={(e) => {
              setSourceFilter(e.target.value);
              setPage(1);
            }}
            className="h-9 px-3 bg-[#F7F5F0] border border-[#090909]/15 text-xs font-medium"
          >
            <option value="all">All Sources (Demo + Verified)</option>
            <option value="verified_seller">Verified Seller Inventory Only</option>
            <option value="demo_catalog">Demo Products Only</option>
          </select>

          <div className="relative flex-1 min-w-[200px] max-w-sm">
            <Search className="w-4 h-4 text-[#66512D] absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="search"
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
              placeholder="Search SKU, title, brand, seller..."
              className="w-full h-9 pl-9 pr-3 bg-[#F7F5F0] border border-[#090909]/15 text-xs"
            />
          </div>

          <span className="ml-auto text-xs font-mono text-[#66512D] tabular-nums">
            {loadingPage ? 'Loading...' : `${total.toLocaleString('en-IN')} matching SKUs`}
          </span>
        </div>
      </div>

      {/* Bulk Moderation Action Bar */}
      {selectedIds.length > 0 && onBulkModerate && (
        <div className="bg-[#090909] text-[#F7F5F0] border border-[#D4AF67]/50 px-4 py-3 flex flex-wrap items-center justify-between gap-3 text-xs">
          <span className="font-mono font-semibold text-[#D4AF67] tabular-nums">
            {selectedIds.length} product{selectedIds.length === 1 ? '' : 's'} selected
          </span>
          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled={bulkModerating}
              onClick={() => handleBulkDecision('approved')}
              className="px-3.5 py-1.5 bg-[#D4AF67] hover:bg-[#E8D2A1] text-[#090909] font-semibold cursor-pointer"
            >
              Approve Selected
            </button>
            <button
              type="button"
              disabled={bulkModerating}
              onClick={() => handleBulkDecision('rejected')}
              className="px-3.5 py-1.5 bg-red-900/70 hover:bg-red-800 text-white font-semibold cursor-pointer"
            >
              Reject Selected
            </button>
            <button
              type="button"
              onClick={() => setSelectedIds([])}
              className="px-2.5 py-1.5 text-[#F5F5F5]/75 hover:text-white underline cursor-pointer"
            >
              Clear
            </button>
          </div>
        </div>
      )}

      {/* Product Moderation Table */}
      <div className="bg-white border border-[#090909]/10 overflow-hidden">
        {loadingPage && rows.length === 0 ? (
          <div className="p-10 text-center text-sm text-[#66512D]">Querying catalog database...</div>
        ) : rows.length === 0 ? (
          <div className="p-10 text-center text-sm text-[#66512D]">No products match the selected filters.</div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-[#F7F5F0] text-[#66512D] uppercase border-b border-[#090909]/10">
                <tr>
                  <th className="py-3 pl-4 pr-2 w-8">
                    <input
                      type="checkbox"
                      aria-label="Select all products on page"
                      checked={rows.length > 0 && selectedIds.length === rows.length}
                      onChange={toggleSelectAllOnPage}
                      className="accent-[#090909] cursor-pointer"
                    />
                  </th>
                  <th className="py-3 px-4 font-semibold">SKU &amp; Product</th>
                  <th className="py-3 px-4 font-semibold">Provenance &amp; Delivery</th>
                  <th className="py-3 px-4 font-semibold">Price (INR)</th>
                  <th className="py-3 px-4 font-semibold">Stock</th>
                  <th className="py-3 px-4 font-semibold">Approval</th>
                  <th className="py-3 px-4 font-semibold text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#090909]/10 tabular-nums">
                {rows.map((p) => {
                  const rowEdit = edits[p.id] ?? { price: String(p.price), stock: String(p.stock) };
                  const isChecked = selectedIds.includes(p.id);
                  return (
                    <tr key={p.id} className={`hover:bg-[#F7F5F0]/40 ${isChecked ? 'bg-[#D4AF67]/10' : ''}`}>
                      <td className="py-3 pl-4 pr-2 align-middle">
                        <input
                          type="checkbox"
                          aria-label={`Select ${p.sku}`}
                          checked={isChecked}
                          onChange={() =>
                            setSelectedIds((prev) =>
                              prev.includes(p.id) ? prev.filter((id) => id !== p.id) : [...prev, p.id],
                            )
                          }
                          className="accent-[#090909] cursor-pointer"
                        />
                      </td>
                      <td className="py-3 px-4 max-w-xs">
                        <div className="flex items-center gap-3">
                          <img
                            src={p.image}
                            alt={p.title}
                            referrerPolicy="no-referrer"
                            className="w-10 h-10 object-cover border border-[#090909]/10 shrink-0"
                          />
                          <div className="min-w-0">
                            <p className="font-mono text-[11px] text-[#66512D] font-semibold">
                              {p.sku} · {p.category} ({p.images?.length || 1} img)
                            </p>
                            <p className="font-semibold text-[#090909] truncate">{p.title}</p>
                            {((p.sizes && p.sizes.length > 0) || (p.colors && p.colors.length > 0)) && (
                              <p className="text-[10px] text-[#66512D] truncate">
                                {[
                                  p.sizes && p.sizes.length > 0 ? `Sizes: ${p.sizes.join(', ')}` : '',
                                  p.colors && p.colors.length > 0 ? `Colors: ${p.colors.join(', ')}` : '',
                                ]
                                  .filter(Boolean)
                                  .join(' · ')}
                              </p>
                            )}
                          </div>
                        </div>
                      </td>
                      <td className="py-3 px-4">
                        <p className="font-medium text-[#090909]">
                          {p.sellerName}{' '}
                          <span className="font-mono text-[10px] text-[#66512D]">
                            [{p.listingSource === 'verified_seller' ? 'VERIFIED' : 'DEMO'}]
                          </span>
                        </p>
                        <select
                          aria-label={`Fulfillment mode for ${p.sku}`}
                          value={p.fulfillmentMode}
                          onChange={async (e) => {
                            await onUpdateProduct(p.id, { fulfillmentMode: e.target.value as FulfillmentMode });
                            await reloadCurrentPage();
                          }}
                          className="mt-1 h-7 px-2 border border-[#090909]/15 bg-white text-[11px]"
                        >
                          <option value="zasa_managed">ZA-SA Managed</option>
                          <option value="seller_managed">Seller Managed</option>
                        </select>
                      </td>
                      <td className="py-3 px-4">
                        <input
                          type="number"
                          value={rowEdit.price}
                          onChange={(e) =>
                            setEdits((prev) => ({
                              ...prev,
                              [p.id]: { ...rowEdit, price: e.target.value },
                            }))
                          }
                          className="w-20 h-8 px-2 border border-[#090909]/15 font-mono text-xs"
                        />
                      </td>
                      <td className="py-3 px-4">
                        <div className="flex items-center gap-1.5">
                          <input
                            type="number"
                            value={rowEdit.stock}
                            onChange={(e) =>
                              setEdits((prev) => ({
                                ...prev,
                                [p.id]: { ...rowEdit, stock: e.target.value },
                              }))
                            }
                            className="w-16 h-8 px-2 border border-[#090909]/15 font-mono text-xs"
                          />
                          <button
                            type="button"
                            onClick={async () => {
                              await onUpdateProduct(p.id, {
                                price: Number(rowEdit.price),
                                stock: Number(rowEdit.stock),
                              });
                              await reloadCurrentPage();
                            }}
                            className="px-2 h-8 bg-[#090909] text-[#D4AF67] font-semibold cursor-pointer"
                          >
                            Save
                          </button>
                        </div>
                      </td>
                      <td className="py-3 px-4">
                        <StatusText status={p.approvalStatus} />
                      </td>
                      <td className="py-3 px-4 text-right">
                        <div className="inline-flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => openEditModal(p)}
                            title="Edit details & gallery"
                            className="px-2 py-1.5 border border-[#090909]/20 bg-[#F7F5F0] hover:bg-[#090909] hover:text-[#D4AF67] font-semibold inline-flex items-center gap-1 cursor-pointer"
                          >
                            <Edit3 className="w-3 h-3" />
                            <span>Edit</span>
                          </button>
                          {p.approvalStatus !== 'approved' && (
                            <button
                              type="button"
                              onClick={async () => {
                                await onUpdateProduct(p.id, {
                                  approvalStatus: 'approved',
                                  moderationNote: 'Approved by Super Admin',
                                });
                                await reloadCurrentPage();
                              }}
                              className="px-2.5 py-1.5 bg-[#090909] text-[#D4AF67] font-semibold cursor-pointer"
                            >
                              Approve
                            </button>
                          )}
                          {p.approvalStatus !== 'rejected' && (
                            <button
                              type="button"
                              onClick={async () => {
                                await onUpdateProduct(p.id, {
                                  approvalStatus: 'rejected',
                                  moderationNote: 'Rejected during catalog quality check',
                                });
                                await reloadCurrentPage();
                              }}
                              className="px-2.5 py-1.5 bg-red-50 hover:bg-red-100 text-red-800 font-semibold cursor-pointer"
                            >
                              Reject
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
          <div className="px-4 py-3 border-t border-[#090909]/10 bg-[#F7F5F0] flex items-center justify-between text-xs">
            <span className="text-[#66512D] tabular-nums">
              Page {page} of {totalPages} · {total.toLocaleString('en-IN')} records
            </span>
            <div className="flex items-center gap-2">
              <button
                type="button"
                disabled={page <= 1}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                className="px-3 py-1.5 border border-[#090909]/15 bg-white disabled:opacity-40 font-semibold cursor-pointer"
              >
                Previous
              </button>
              <button
                type="button"
                disabled={page >= totalPages}
                onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                className="px-3 py-1.5 border border-[#090909]/15 bg-white disabled:opacity-40 font-semibold cursor-pointer"
              >
                Next
              </button>
            </div>
          </div>
        )}
      </div>
        </>
      )}

      {/* Create / Edit Product Modal with Multiple Image Uploads */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 bg-[#090909]/75 flex items-center justify-center p-4 overflow-y-auto">
          <form
            onSubmit={handleSaveProductModal}
            className="bg-white border border-[#D4AF67]/50 max-w-2xl w-full p-6 space-y-4 max-h-[92vh] overflow-y-auto"
          >
            <div className="flex items-center justify-between border-b border-[#090909]/10 pb-3">
              <h3 className="font-display text-xl font-semibold text-[#090909]">
                {editingProduct ? `Edit Product · ${editingProduct.sku}` : 'Create New Marketplace Product'}
              </h3>
              <button type="button" onClick={() => setModalOpen(false)} className="p-1.5 text-[#66512D] hover:text-[#090909] cursor-pointer">
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
              <div className="sm:col-span-2">
                <label className="block font-semibold text-[#090909] mb-1">Product Title</label>
                <input
                  type="text"
                  required
                  value={formState.title}
                  onChange={(e) => setFormState((f) => ({ ...f, title: e.target.value }))}
                  className="w-full h-10 px-3 bg-[#F7F5F0] border border-[#090909]/15 text-sm"
                />
              </div>

              <div>
                <label className="block font-semibold text-[#090909] mb-1">Brand / Maison</label>
                <input
                  type="text"
                  required
                  value={formState.brand}
                  onChange={(e) => setFormState((f) => ({ ...f, brand: e.target.value }))}
                  className="w-full h-10 px-3 bg-[#F7F5F0] border border-[#090909]/15"
                />
              </div>

              <div>
                <label className="block font-semibold text-[#090909] mb-1">SKU (Auto if empty)</label>
                <input
                  type="text"
                  disabled={Boolean(editingProduct)}
                  value={formState.sku}
                  onChange={(e) => setFormState((f) => ({ ...f, sku: e.target.value }))}
                  placeholder="ZASA-VER-9001"
                  className="w-full h-10 px-3 bg-[#F7F5F0] border border-[#090909]/15 font-mono disabled:opacity-60"
                />
              </div>

              <div>
                <label className="block font-semibold text-[#090909] mb-1">Department / Category</label>
                <select
                  value={formState.category}
                  onChange={(e) => setFormState((f) => ({ ...f, category: e.target.value }))}
                  className="w-full h-10 px-3 bg-[#F7F5F0] border border-[#090909]/15"
                >
                  {categories.map((c) => (
                    <option key={c.slug} value={c.slug}>{c.name}</option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block font-semibold text-[#090909] mb-1">Subcategory</label>
                <input
                  type="text"
                  value={formState.subcategory}
                  onChange={(e) => setFormState((f) => ({ ...f, subcategory: e.target.value }))}
                  className="w-full h-10 px-3 bg-[#F7F5F0] border border-[#090909]/15"
                />
              </div>

              <div>
                <label className="block font-semibold text-[#090909] mb-1">Selling Price (INR)</label>
                <input
                  type="number"
                  required
                  min={1}
                  value={formState.price}
                  onChange={(e) => setFormState((f) => ({ ...f, price: e.target.value }))}
                  className="w-full h-10 px-3 bg-[#F7F5F0] border border-[#090909]/15 font-mono"
                />
              </div>

              <div>
                <label className="block font-semibold text-[#090909] mb-1">MRP (INR)</label>
                <input
                  type="number"
                  required
                  min={1}
                  value={formState.mrp}
                  onChange={(e) => setFormState((f) => ({ ...f, mrp: e.target.value }))}
                  className="w-full h-10 px-3 bg-[#F7F5F0] border border-[#090909]/15 font-mono"
                />
              </div>

              <div>
                <label className="block font-semibold text-[#090909] mb-1">Stock Units</label>
                <input
                  type="number"
                  required
                  min={0}
                  value={formState.stock}
                  onChange={(e) => setFormState((f) => ({ ...f, stock: e.target.value }))}
                  className="w-full h-10 px-3 bg-[#F7F5F0] border border-[#090909]/15 font-mono"
                />
              </div>

              <div>
                <label className="block font-semibold text-[#090909] mb-1">Seller</label>
                <select
                  value={formState.sellerId}
                  onChange={(e) => setFormState((f) => ({ ...f, sellerId: e.target.value }))}
                  className="w-full h-10 px-3 bg-[#F7F5F0] border border-[#090909]/15"
                >
                  {sellers.map((s) => (
                    <option key={s.id} value={s.id}>{s.storeName} ({s.approvalStatus})</option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block font-semibold text-[#090909] mb-1">Inventory Source</label>
                <select
                  value={formState.listingSource}
                  onChange={(e) => setFormState((f) => ({ ...f, listingSource: e.target.value as ListingSource }))}
                  className="w-full h-10 px-3 bg-[#F7F5F0] border border-[#090909]/15"
                >
                  <option value="verified_seller">Verified Seller Inventory</option>
                  <option value="demo_catalog">Demo Product</option>
                </select>
              </div>

              <div>
                <label className="block font-semibold text-[#090909] mb-1">Fulfillment Mode</label>
                <select
                  value={formState.fulfillmentMode}
                  onChange={(e) => setFormState((f) => ({ ...f, fulfillmentMode: e.target.value as FulfillmentMode }))}
                  className="w-full h-10 px-3 bg-[#F7F5F0] border border-[#090909]/15"
                >
                  <option value="zasa_managed">ZA-SA Managed</option>
                  <option value="seller_managed">Seller Managed</option>
                </select>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
              <div>
                <label className="block font-semibold text-[#090909] mb-1">Available Sizes (Comma / Pipe)</label>
                <input
                  type="text"
                  value={formState.sizesText}
                  onChange={(e) => setFormState((f) => ({ ...f, sizesText: e.target.value }))}
                  placeholder="S, M, L, XL  or  6, 7, 8, 9, 10"
                  className="w-full h-10 px-3 bg-[#F7F5F0] border border-[#090909]/15"
                />
              </div>
              <div>
                <label className="block font-semibold text-[#090909] mb-1">Colours (Comma / Pipe)</label>
                <input
                  type="text"
                  value={formState.colorsText}
                  onChange={(e) => setFormState((f) => ({ ...f, colorsText: e.target.value }))}
                  placeholder="Black, Ivory, Navy, Gold"
                  className="w-full h-10 px-3 bg-[#F7F5F0] border border-[#090909]/15"
                />
              </div>
              <div>
                <label className="block font-semibold text-[#090909] mb-1">Explicit Variants (Optional)</label>
                <input
                  type="text"
                  value={formState.variantsText}
                  onChange={(e) => setFormState((f) => ({ ...f, variantsText: e.target.value }))}
                  placeholder="Auto-built from Sizes & Colours if empty"
                  className="w-full h-10 px-3 bg-[#F7F5F0] border border-[#090909]/15"
                />
              </div>
              <div>
                <label className="block font-semibold text-[#090909] mb-1">Style Group Key (Seller Compare)</label>
                <input
                  type="text"
                  value={formState.styleGroupKey}
                  onChange={(e) => setFormState((f) => ({ ...f, styleGroupKey: e.target.value }))}
                  placeholder="e.g. mens-oxford-shirt-classic"
                  className="w-full h-10 px-3 bg-[#F7F5F0] border border-[#090909]/15 font-mono"
                />
              </div>
            </div>

            <div className="text-xs">
              <label className="block font-semibold text-[#090909] mb-1">Editorial Description</label>
              <textarea
                rows={2}
                value={formState.shortDescription}
                onChange={(e) => setFormState((f) => ({ ...f, shortDescription: e.target.value }))}
                className="w-full p-3 bg-[#F7F5F0] border border-[#090909]/15"
              />
            </div>

            {/* Multiple Image Uploads & Gallery Manager */}
            <div className="bg-[#F7F5F0] border border-[#090909]/15 p-4 space-y-3 text-xs">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="font-semibold text-[#090909] inline-flex items-center gap-1.5">
                  <ImagePlus className="w-4 h-4 text-[#66512D]" />
                  <span>Product Gallery Images ({formState.images.length})</span>
                </p>
                <label className="px-3 py-1.5 bg-[#090909] text-[#D4AF67] font-semibold cursor-pointer inline-flex items-center gap-1.5">
                  <Upload className="w-3.5 h-3.5" />
                  <span>{uploadingMedia ? 'Uploading...' : 'Upload Multi-Images (JPG/PNG/WEBP)'}</span>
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
                  onChange={(e) => setFormState((f) => ({ ...f, imageUrlInput: e.target.value }))}
                  placeholder="Or paste /src/assets/images/... or https://... image URL"
                  className="flex-1 h-9 px-3 bg-white border border-[#090909]/15 text-xs"
                />
                <button
                  type="button"
                  onClick={() => {
                    const url = formState.imageUrlInput.trim();
                    if (url) {
                      setFormState((f) => ({ ...f, images: [...f.images, url], imageUrlInput: '' }));
                    }
                  }}
                  className="px-3 h-9 bg-[#090909] text-[#F7F5F0] font-semibold cursor-pointer"
                >
                  Add URL
                </button>
              </div>

              {formState.images.length > 0 && (
                <div className="grid grid-cols-4 sm:grid-cols-6 gap-2 pt-1">
                  {formState.images.map((imgUrl, idx) => (
                    <div key={`${imgUrl}-${idx}`} className="relative group aspect-square border border-[#090909]/15 bg-white">
                      <img src={imgUrl} alt={`Gallery ${idx + 1}`} className="w-full h-full object-cover" />
                      <button
                        type="button"
                        aria-label="Remove image"
                        onClick={() =>
                          setFormState((f) => ({
                            ...f,
                            images: f.images.filter((_, i) => i !== idx),
                          }))
                        }
                        className="absolute top-1 right-1 w-5 h-5 bg-[#090909]/85 text-white flex items-center justify-center text-[10px] cursor-pointer"
                      >
                        ×
                      </button>
                      {idx === 0 && (
                        <span className="absolute bottom-0 inset-x-0 bg-[#090909]/80 text-[#D4AF67] text-[9px] text-center py-0.5">
                          Primary
                        </span>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="flex flex-wrap gap-4 text-xs pt-1">
              {[
                { key: 'isDailyDeal', label: 'Daily Deal' },
                { key: 'isTrending', label: 'Trending' },
                { key: 'isBestSeller', label: 'Best Seller' },
                { key: 'isNewArrival', label: 'New Arrival' },
                { key: 'isExclusiveDeal', label: 'Exclusive Deal' },
              ].map((flag) => (
                <label key={flag.key} className="inline-flex items-center gap-1.5 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={Boolean(formState[flag.key as keyof typeof formState])}
                    onChange={(e) =>
                      setFormState((f) => ({ ...f, [flag.key]: e.target.checked }))
                    }
                    className="accent-[#090909]"
                  />
                  <span>{flag.label}</span>
                </label>
              ))}
            </div>

            <div className="flex justify-end gap-2 pt-3 border-t border-[#090909]/10">
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="px-4 py-2 border border-[#090909]/20 text-xs font-semibold cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={savingModal}
                className="px-5 py-2 bg-[#090909] text-[#D4AF67] text-xs font-semibold uppercase tracking-wider cursor-pointer"
              >
                {savingModal ? 'Saving...' : editingProduct ? 'Save Changes' : 'Create Product'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Excel (.xlsx/.xls) & CSV Bulk Import Modal with Validation Preview & Duplicate SKU Detection */}
      {csvModalOpen && (
        <div className="fixed inset-0 z-50 bg-[#090909]/75 flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-white border border-[#D4AF67]/50 max-w-3xl w-full p-6 space-y-4 max-h-[92vh] overflow-y-auto">
            <div className="flex items-center justify-between border-b border-[#090909]/10 pb-3">
              <div>
                <h3 className="font-display text-xl font-semibold text-[#090909]">
                  Bulk Excel &amp; CSV Catalog Upload
                </h3>
                <p className="text-xs text-[#66512D]">
                  Validate SKUs, detect in-file or catalog duplicates, inspect row errors, and import real items from{' '}
                  <span className="font-mono">.xlsx</span>, <span className="font-mono">.xls</span>, or{' '}
                  <span className="font-mono">.csv</span>.
                </p>
              </div>
              <button type="button" onClick={() => setCsvModalOpen(false)} className="p-1.5 text-[#66512D] cursor-pointer">
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
              <div className="flex flex-wrap items-center gap-2">
                <label className="px-3.5 py-2 bg-[#090909] text-[#D4AF67] font-semibold cursor-pointer inline-flex items-center gap-1.5">
                  <Upload className="w-3.5 h-3.5" />
                  <span>Upload .XLSX / .XLS / .CSV</span>
                  <input
                    type="file"
                    accept=".xlsx,.xls,.csv,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet,application/vnd.ms-excel,text/csv"
                    onChange={handleSpreadsheetFileLoad}
                    className="hidden"
                  />
                </label>

                <select
                  aria-label="Duplicate SKU handling"
                  value={onDuplicateMode}
                  onChange={(e) => setOnDuplicateMode(e.target.value as 'update' | 'skip')}
                  className="h-9 px-3 bg-[#F7F5F0] border border-[#090909]/15 text-xs font-medium text-[#090909]"
                >
                  <option value="update">Existing Catalog SKU: Update Product</option>
                  <option value="skip">Existing Catalog SKU: Skip Row</option>
                </select>
              </div>

              <div className="flex flex-wrap items-center gap-3">
                <button
                  type="button"
                  onClick={() =>
                    downloadExcelTemplate(
                      'zasa-admin-catalog-template.xlsx',
                      'admin',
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
                  onClick={() => downloadCsvTemplateHeader('zasa-admin-catalog-template.csv', 'admin')}
                  className="text-xs font-semibold text-[#66512D] underline cursor-pointer"
                >
                  Download .CSV Template
                </button>
              </div>
            </div>

            {uploadedSheetMeta ? (
              <div className="p-3.5 bg-[#F7F5F0] border border-[#D4AF67]/60 text-xs flex items-center justify-between gap-2">
                <div>
                  <p className="font-semibold text-[#090909]">
                    Loaded <span className="font-mono">{uploadedSheetMeta.count.toLocaleString('en-IN')}</span> rows from{' '}
                    <span className="font-mono">{uploadedSheetMeta.fileName}</span>
                  </p>
                  <p className="text-[#66512D]">Worksheet: {uploadedSheetMeta.sheetName} · Auto-chunked in batches of 2,000 rows</p>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setParsedExcelRows([]);
                    setUploadedSheetMeta(null);
                    setBulkPreview(null);
                  }}
                  className="text-xs text-red-700 underline cursor-pointer"
                >
                  Clear File
                </button>
              </div>
            ) : (
              <div>
                <p className="text-[11px] font-semibold text-[#66512D] mb-1">
                  Or paste raw CSV rows directly below (header line pre-loaded):
                </p>
                <textarea
                  rows={6}
                  value={csvText}
                  onChange={(e) => {
                    setCsvText(e.target.value);
                    setBulkPreview(null);
                  }}
                  className="w-full p-3 bg-[#F7F5F0] border border-[#090909]/15 font-mono text-[11px] leading-relaxed"
                />
              </div>
            )}

            {/* Pre-Import Validation & Duplicate Detection Summary */}
            {bulkPreview && (
              <div className="border border-[#090909]/15 bg-[#F7F5F0]/70 p-3.5 space-y-3 text-xs tabular-nums">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-3 text-[#090909]">
                    <span className="font-semibold">
                      Validation Summary ({bulkPreview.totalRows} rows)
                    </span>
                    <span className="font-mono text-emerald-800">{bulkPreview.validNewCount} new</span>
                    <span aria-hidden="true">·</span>
                    <span className="font-mono text-[#66512D]">{bulkPreview.validUpdateCount} existing SKU</span>
                    <span aria-hidden="true">·</span>
                    <span className="font-mono text-amber-800">{bulkPreview.duplicateInFileCount} duplicate in file</span>
                    <span aria-hidden="true">·</span>
                    <span className="font-mono text-red-700">{bulkPreview.errorCount} error(s)</span>
                  </div>
                  {bulkPreview.rowErrors.length > 0 && (
                    <button
                      type="button"
                      onClick={() =>
                        downloadRowErrorsCsv(bulkPreview.rowErrors, 'zasa-bulk-validation-errors.csv')
                      }
                      className="text-xs font-semibold text-red-800 underline inline-flex items-center gap-1 cursor-pointer"
                    >
                      <Download className="w-3.5 h-3.5" />
                      Download Error Report ({bulkPreview.rowErrors.length})
                    </button>
                  )}
                </div>

                {bulkPreview.rows.length > 0 && (
                  <div className="max-h-44 overflow-y-auto border border-[#090909]/10 bg-white">
                    <table className="w-full text-left text-[11px]">
                      <thead className="bg-[#F7F5F0] text-[#66512D] uppercase sticky top-0 border-b border-[#090909]/10">
                        <tr>
                          <th className="py-1.5 px-2.5 font-semibold">Row</th>
                          <th className="py-1.5 px-2.5 font-semibold">SKU</th>
                          <th className="py-1.5 px-2.5 font-semibold">Title</th>
                          <th className="py-1.5 px-2.5 font-semibold">Category</th>
                          <th className="py-1.5 px-2.5 font-semibold">Validation Status</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[#090909]/10">
                        {bulkPreview.rows.slice(0, 60).map((row) => (
                          <tr key={`${row.row}-${row.sku}`}>
                            <td className="py-1.5 px-2.5 font-mono text-[#66512D]">{row.row}</td>
                            <td className="py-1.5 px-2.5 font-mono font-semibold text-[#090909]">{row.sku || '—'}</td>
                            <td className="py-1.5 px-2.5 truncate max-w-[160px]">{row.title || '—'}</td>
                            <td className="py-1.5 px-2.5 font-mono">{row.category || '—'}</td>
                            <td className="py-1.5 px-2.5">
                              <span
                                className={
                                  row.status === 'valid_new'
                                    ? 'text-emerald-800 font-medium'
                                    : row.status === 'valid_update'
                                      ? 'text-[#66512D] font-medium'
                                      : row.status === 'duplicate_in_file'
                                        ? 'text-amber-800 font-medium'
                                        : 'text-red-700 font-semibold'
                                }
                              >
                                {row.reason}
                              </span>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            )}

            {csvResult && (
              <div className="p-3 bg-[#F7F5F0] border border-[#D4AF67] text-xs space-y-2 tabular-nums">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="font-semibold text-[#090909]">
                    Bulk Import Complete: <span className="font-mono">{csvResult.inserted}</span> inserted ·{' '}
                    <span className="font-mono">{csvResult.updated}</span> updated
                    {typeof csvResult.skipped === 'number' && csvResult.skipped > 0 && (
                      <>
                        {' '}
                        · <span className="font-mono">{csvResult.skipped}</span> skipped
                      </>
                    )}
                  </p>
                  {csvResult.rowErrors && csvResult.rowErrors.length > 0 && (
                    <button
                      type="button"
                      onClick={() =>
                        downloadRowErrorsCsv(csvResult.rowErrors || [], 'zasa-bulk-import-errors.csv')
                      }
                      className="text-xs font-semibold text-red-800 underline inline-flex items-center gap-1 cursor-pointer"
                    >
                      <Download className="w-3.5 h-3.5" />
                      Download Error CSV ({csvResult.rowErrors.length})
                    </button>
                  )}
                </div>
                {csvResult.errors.length > 0 && (
                  <p className="text-red-700">
                    {csvResult.errors.length} row issue(s): {csvResult.errors.slice(0, 3).join('; ')}
                  </p>
                )}
              </div>
            )}

            <div className="flex flex-wrap justify-end gap-2">
              <button
                type="button"
                onClick={() => setCsvModalOpen(false)}
                className="px-4 py-2 border border-[#090909]/20 text-xs font-semibold cursor-pointer"
              >
                Close
              </button>
              {onPreviewBulkImport && (
                <button
                  type="button"
                  disabled={previewingBulk || (parsedExcelRows.length === 0 && !csvText.includes('\n'))}
                  onClick={() => handleRunBulkPreview()}
                  className="px-4 py-2 border border-[#090909] bg-[#F7F5F0] hover:bg-[#090909]/5 text-[#090909] text-xs font-semibold uppercase tracking-wider cursor-pointer disabled:opacity-50"
                >
                  {previewingBulk ? 'Validating...' : 'Validate & Preview'}
                </button>
              )}
              <button
                type="button"
                disabled={importingCsv}
                onClick={handleRunBulkImport}
                className="px-5 py-2 bg-[#090909] text-[#D4AF67] text-xs font-semibold uppercase tracking-wider cursor-pointer disabled:opacity-50"
              >
                {importingCsv
                  ? 'Importing Batch...'
                  : parsedExcelRows.length > 0
                    ? `Import ${parsedExcelRows.length.toLocaleString('en-IN')} Rows`
                    : 'Execute CSV Import'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export function AdminBannersTab({
  banners,
  onSaveBanner,
  onDeleteBanner,
  onUploadMedia,
}: {
  banners: PromotionalBanner[];
  onSaveBanner: (payload: {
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
  }) => Promise<void>;
  onDeleteBanner: (id: string) => Promise<void>;
  onUploadMedia: (files: Array<{ name: string; dataUrl: string }>) => Promise<string[]>;
}) {
  const [form, setForm] = useState({
    id: '',
    slot: 'hero' as 'hero' | 'announcement' | 'editorial',
    kicker: 'PRIVATE RELEASE',
    title: '',
    subtitle: '',
    ctaLabel: 'Explore Collection',
    ctaPath: '/products',
    image: '/src/assets/images/lux_hero_atelier_1796524132640.jpg',
    discountText: 'UP TO 30% OFF',
    isActive: true,
    displayOrder: '1',
  });
  const [saving, setSaving] = useState(false);

  const handleUploadBannerImage = async (e: React.ChangeEvent<HTMLInputElement>) => {
    if (!e.target.files || e.target.files.length === 0) return;
    const encoded = await fileListToDataUrls(e.target.files);
    const urls = await onUploadMedia(encoded);
    if (urls[0]) setForm((f) => ({ ...f, image: urls[0] }));
    e.target.value = '';
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.title.trim()) return;
    setSaving(true);
    try {
      await onSaveBanner({
        id: form.id || undefined,
        slot: form.slot,
        kicker: form.kicker,
        title: form.title,
        subtitle: form.subtitle,
        ctaLabel: form.ctaLabel,
        ctaPath: form.ctaPath,
        image: form.image,
        discountText: form.discountText,
        isActive: form.isActive,
        displayOrder: Number(form.displayOrder) || 1,
      });
      setForm({
        id: '',
        slot: 'hero',
        kicker: 'PRIVATE RELEASE',
        title: '',
        subtitle: '',
        ctaLabel: 'Explore Collection',
        ctaPath: '/products',
        image: '/src/assets/images/lux_hero_atelier_1796524132640.jpg',
        discountText: 'UP TO 30% OFF',
        isActive: true,
        displayOrder: '1',
      });
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="bg-white border border-[#090909]/10 overflow-hidden">
        <div className="px-5 py-4 border-b border-[#090909]/10 flex items-center justify-between">
          <div>
            <h2 className="font-display text-lg font-semibold text-[#090909]">
              Promotional Banners &amp; Editorial Campaigns ({banners.length})
            </h2>
            <p className="text-xs text-[#66512D]">
              Controls the live Storefront Hero Carousel, Top Announcement Ribbon, and Editorial Spotlights.
            </p>
          </div>
        </div>

        <div className="divide-y divide-[#090909]/10">
          {banners.map((b) => (
            <div key={b.id} className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="flex items-center gap-4 min-w-0">
                <img
                  src={b.image}
                  alt={b.title}
                  className="w-20 h-14 object-cover border border-[#090909]/15 shrink-0"
                />
                <div className="min-w-0">
                  <p className="text-[11px] font-mono uppercase text-[#66512D]">
                    Slot: {b.slot} · Order {b.displayOrder} · {b.discountText || 'Editorial'}
                  </p>
                  <p className="font-display text-base font-semibold text-[#090909] truncate">{b.title}</p>
                  <p className="text-xs text-[#171717]/70 truncate">
                    CTA: {b.ctaLabel} ({b.ctaPath})
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2 shrink-0 text-xs">
                <button
                  type="button"
                  onClick={() =>
                    onSaveBanner({
                      id: b.id,
                      slot: b.slot,
                      kicker: b.kicker,
                      title: b.title,
                      subtitle: b.subtitle,
                      ctaLabel: b.ctaLabel,
                      ctaPath: b.ctaPath,
                      image: b.image,
                      discountText: b.discountText,
                      isActive: !b.isActive,
                      displayOrder: b.displayOrder,
                    })
                  }
                  className={`px-3 py-1.5 border font-semibold cursor-pointer ${
                    b.isActive
                      ? 'bg-[#090909] text-[#D4AF67] border-[#090909]'
                      : 'bg-[#F7F5F0] text-[#66512D] border-[#090909]/20'
                  }`}
                >
                  {b.isActive ? 'Active' : 'Paused'}
                </button>
                <button
                  type="button"
                  onClick={() =>
                    setForm({
                      id: b.id,
                      slot: b.slot,
                      kicker: b.kicker,
                      title: b.title,
                      subtitle: b.subtitle,
                      ctaLabel: b.ctaLabel,
                      ctaPath: b.ctaPath,
                      image: b.image,
                      discountText: b.discountText,
                      isActive: b.isActive,
                      displayOrder: String(b.displayOrder),
                    })
                  }
                  className="px-3 py-1.5 border border-[#090909]/20 bg-white font-semibold cursor-pointer"
                >
                  Edit
                </button>
                <button
                  type="button"
                  onClick={() => onDeleteBanner(b.id)}
                  className="p-1.5 text-red-700 hover:bg-red-50 cursor-pointer"
                  aria-label="Delete banner"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>

      <form onSubmit={handleSubmit} className="bg-white border border-[#090909]/10 p-6 space-y-4 text-xs">
        <div className="flex items-center justify-between">
          <h3 className="font-display text-lg font-semibold text-[#090909] inline-flex items-center gap-2">
            <Megaphone className="w-4 h-4 text-[#66512D]" />
            <span>{form.id ? 'Update Campaign Banner' : 'Create Promotional Banner'}</span>
          </h3>
          {form.id && (
            <button
              type="button"
              onClick={() => setForm((f) => ({ ...f, id: '', title: '', subtitle: '' }))}
              className="text-xs text-[#66512D] underline cursor-pointer"
            >
              Clear Selection
            </button>
          )}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div>
            <label className="block font-semibold text-[#090909] mb-1">Placement Slot</label>
            <select
              value={form.slot}
              onChange={(e) => setForm((f) => ({ ...f, slot: e.target.value as typeof form.slot }))}
              className="w-full h-10 px-3 bg-[#F7F5F0] border border-[#090909]/15"
            >
              <option value="hero">Hero Carousel</option>
              <option value="announcement">Top Announcement Bar</option>
              <option value="editorial">Editorial Feature</option>
            </select>
          </div>
          <div>
            <label className="block font-semibold text-[#090909] mb-1">Kicker Label</label>
            <input
              type="text"
              value={form.kicker}
              onChange={(e) => setForm((f) => ({ ...f, kicker: e.target.value }))}
              className="w-full h-10 px-3 bg-[#F7F5F0] border border-[#090909]/15"
            />
          </div>
          <div>
            <label className="block font-semibold text-[#090909] mb-1">Badge / Offer Text</label>
            <input
              type="text"
              value={form.discountText}
              onChange={(e) => setForm((f) => ({ ...f, discountText: e.target.value }))}
              className="w-full h-10 px-3 bg-[#F7F5F0] border border-[#090909]/15"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label className="block font-semibold text-[#090909] mb-1">Banner Headline</label>
            <input
              type="text"
              required
              value={form.title}
              onChange={(e) => setForm((f) => ({ ...f, title: e.target.value }))}
              placeholder="Autumn-Winter Private Atelier"
              className="w-full h-10 px-3 bg-[#F7F5F0] border border-[#090909]/15"
            />
          </div>
          <div>
            <label className="block font-semibold text-[#090909] mb-1">Target Route / URL</label>
            <input
              type="text"
              value={form.ctaPath}
              onChange={(e) => setForm((f) => ({ ...f, ctaPath: e.target.value }))}
              placeholder="/products?collection=exclusive_deal"
              className="w-full h-10 px-3 bg-[#F7F5F0] border border-[#090909]/15 font-mono"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div className="sm:col-span-2">
            <label className="block font-semibold text-[#090909] mb-1">Subtitle</label>
            <input
              type="text"
              value={form.subtitle}
              onChange={(e) => setForm((f) => ({ ...f, subtitle: e.target.value }))}
              className="w-full h-10 px-3 bg-[#F7F5F0] border border-[#090909]/15"
            />
          </div>
          <div>
            <label className="block font-semibold text-[#090909] mb-1">CTA Button Label</label>
            <input
              type="text"
              value={form.ctaLabel}
              onChange={(e) => setForm((f) => ({ ...f, ctaLabel: e.target.value }))}
              className="w-full h-10 px-3 bg-[#F7F5F0] border border-[#090909]/15"
            />
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <input
            type="text"
            value={form.image}
            onChange={(e) => setForm((f) => ({ ...f, image: e.target.value }))}
            placeholder="Banner image URL"
            className="flex-1 min-w-[220px] h-10 px-3 bg-[#F7F5F0] border border-[#090909]/15"
          />
          <label className="h-10 px-4 bg-[#090909] text-[#D4AF67] font-semibold inline-flex items-center gap-1.5 cursor-pointer">
            <Upload className="w-3.5 h-3.5" />
            <span>Upload Image</span>
            <input type="file" accept="image/jpeg,image/png,image/webp" onChange={handleUploadBannerImage} className="hidden" />
          </label>
          <input
            type="number"
            min={1}
            value={form.displayOrder}
            onChange={(e) => setForm((f) => ({ ...f, displayOrder: e.target.value }))}
            aria-label="Display order"
            className="w-20 h-10 px-3 bg-[#F7F5F0] border border-[#090909]/15 font-mono"
          />
        </div>

        <button
          type="submit"
          disabled={saving}
          className="min-h-[42px] px-6 bg-[#090909] text-[#D4AF67] text-xs font-semibold uppercase tracking-wider cursor-pointer"
        >
          {saving ? 'Saving Banner...' : form.id ? 'Update Banner' : 'Publish Promotional Banner'}
        </button>
      </form>
    </div>
  );
}

export function AdminCategoriesTab({
  categories,
  defaultCommissionRate,
  onSaveCategory,
}: {
  categories: AdminCategoryRecord[];
  defaultCommissionRate: number;
  onSaveCategory: (payload: {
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
  }) => Promise<void>;
}) {
  const [newSlug, setNewSlug] = useState('');
  const [newName, setNewName] = useState('');
  const [newShortName, setNewShortName] = useState('');
  const [newTagline, setNewTagline] = useState('');
  const [newImage, setNewImage] = useState('');
  const [newSubcategories, setNewSubcategories] = useState('');
  const [commEdits, setCommEdits] = useState<Record<string, string>>({});
  const [editingCat, setEditingCat] = useState<AdminCategoryRecord | null>(null);
  const [editName, setEditName] = useState('');
  const [editShortName, setEditShortName] = useState('');
  const [editTagline, setEditTagline] = useState('');
  const [editDescription, setEditDescription] = useState('');
  const [editImage, setEditImage] = useState('');
  const [editSubcategoriesText, setEditSubcategoriesText] = useState('');
  const [quickSubInput, setQuickSubInput] = useState<Record<string, string>>({});

  const parseSubList = (raw: string): string[] =>
    Array.from(
      new Set(
        raw
          .split(',')
          .map((s) => s.trim())
          .filter(Boolean),
      ),
    );

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newSlug.trim() || !newName.trim()) return;
    await onSaveCategory({
      slug: newSlug.trim().toLowerCase().replace(/[^a-z0-9-]+/g, '-').replace(/^-+|-+$/g, ''),
      name: newName.trim(),
      shortName: newShortName.trim() || newName.trim().split(' ')[0],
      tagline: newTagline.trim() || 'Curated marketplace department',
      description: newTagline.trim() || 'Managed department on ZA-SA E-COMMERCE.',
      image: newImage.trim() || undefined,
      featuredSubcategories: parseSubList(newSubcategories),
      commissionRate: null,
      isActive: true,
      displayOrder: categories.length + 1,
    });
    setNewSlug('');
    setNewName('');
    setNewShortName('');
    setNewTagline('');
    setNewImage('');
    setNewSubcategories('');
  };

  const openEditor = (cat: AdminCategoryRecord) => {
    setEditingCat(cat);
    setEditName(cat.name);
    setEditShortName(cat.shortName);
    setEditTagline(cat.tagline);
    setEditDescription(cat.description);
    setEditImage(cat.image);
    setEditSubcategoriesText((cat.featuredSubcategories || []).join(', '));
  };

  const handleSaveEditor = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingCat) return;
    await onSaveCategory({
      slug: editingCat.slug,
      name: editName.trim() || editingCat.name,
      shortName: editShortName.trim() || editingCat.shortName,
      tagline: editTagline.trim(),
      description: editDescription.trim(),
      image: editImage.trim() || undefined,
      featuredSubcategories: parseSubList(editSubcategoriesText),
      commissionRate: editingCat.commissionRate,
      isActive: editingCat.isActive,
      displayOrder: editingCat.displayOrder,
    });
    setEditingCat(null);
  };

  const handleQuickAddSubcategory = async (cat: AdminCategoryRecord) => {
    const candidate = (quickSubInput[cat.slug] || '').trim();
    if (!candidate) return;
    const nextSubs = Array.from(new Set([...(cat.featuredSubcategories || []), candidate]));
    await onSaveCategory({
      slug: cat.slug,
      name: cat.name,
      shortName: cat.shortName,
      tagline: cat.tagline,
      description: cat.description,
      image: cat.image,
      featuredSubcategories: nextSubs,
      commissionRate: cat.commissionRate,
      isActive: cat.isActive,
      displayOrder: cat.displayOrder,
    });
    setQuickSubInput((prev) => ({ ...prev, [cat.slug]: '' }));
  };

  return (
    <div className="space-y-6">
      <div className="bg-white border border-[#090909]/10 overflow-hidden">
        <div className="px-5 py-4 border-b border-[#090909]/10 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="font-display text-lg font-semibold text-[#090909]">
              Unlimited Departments &amp; Subcategories ({categories.length})
            </h2>
            <p className="text-xs text-[#66512D]">
              Create unlimited categories, add/edit unlimited subcategories per department, and set per-category commission overrides (default {Math.round(defaultCommissionRate * 100)}%).
            </p>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-[#F7F5F0] text-[#66512D] uppercase border-b border-[#090909]/10">
              <tr>
                <th className="py-3 px-4 font-semibold">Department &amp; Subcategories</th>
                <th className="py-3 px-4 font-semibold text-right">SKUs</th>
                <th className="py-3 px-4 font-semibold">Commission %</th>
                <th className="py-3 px-4 font-semibold">Visibility</th>
                <th className="py-3 px-4 font-semibold text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#090909]/10 tabular-nums">
              {categories.map((cat) => {
                const pct =
                  commEdits[cat.slug] ??
                  String(Math.round((cat.commissionRate ?? defaultCommissionRate) * 100));
                return (
                  <tr key={cat.slug} className="hover:bg-[#F7F5F0]/50 align-top">
                    <td className="py-3 px-4 space-y-2 max-w-md">
                      <div>
                        <p className="font-bold text-[#090909]">{cat.name}</p>
                        <p className="text-[#66512D] font-mono text-[11px]">
                          /{cat.slug} · {cat.tagline}
                        </p>
                      </div>
                      <p className="text-[11px] text-[#171717]/75 leading-relaxed">
                        <span className="font-semibold text-[#66512D]">
                          Subcategories ({cat.featuredSubcategories.length}):
                        </span>{' '}
                        {cat.featuredSubcategories.length > 0
                          ? cat.featuredSubcategories.join(' · ')
                          : 'None yet'}
                      </p>
                      <div className="flex items-center gap-1.5">
                        <input
                          type="text"
                          value={quickSubInput[cat.slug] || ''}
                          onChange={(e) =>
                            setQuickSubInput((prev) => ({ ...prev, [cat.slug]: e.target.value }))
                          }
                          placeholder="Quick add subcategory..."
                          className="h-7 px-2.5 bg-[#F7F5F0] border border-[#090909]/15 text-[11px] flex-1 max-w-[200px]"
                        />
                        <button
                          type="button"
                          onClick={() => handleQuickAddSubcategory(cat)}
                          className="h-7 px-2.5 bg-[#090909] text-[#D4AF67] text-[11px] font-semibold cursor-pointer whitespace-nowrap"
                        >
                          + Add Sub
                        </button>
                      </div>
                    </td>
                    <td className="py-3 px-4 text-right font-mono font-semibold">{cat.productCount}</td>
                    <td className="py-3 px-4">
                      <div className="flex items-center gap-1.5">
                        <input
                          type="number"
                          min={0}
                          max={50}
                          value={pct}
                          onChange={(e) =>
                            setCommEdits((prev) => ({ ...prev, [cat.slug]: e.target.value }))
                          }
                          className="w-14 h-8 px-2 border border-[#090909]/15 font-mono text-xs"
                        />
                        <button
                          type="button"
                          onClick={() =>
                            onSaveCategory({
                              slug: cat.slug,
                              name: cat.name,
                              shortName: cat.shortName,
                              tagline: cat.tagline,
                              description: cat.description,
                              image: cat.image,
                              featuredSubcategories: cat.featuredSubcategories,
                              commissionRate: Number(pct) / 100,
                              isActive: cat.isActive,
                              displayOrder: cat.displayOrder,
                            })
                          }
                          className="px-2.5 h-8 bg-[#090909] text-[#D4AF67] font-semibold cursor-pointer"
                        >
                          Save
                        </button>
                      </div>
                    </td>
                    <td className="py-3 px-4">
                      {cat.isActive ? (
                        <span className="inline-flex items-center gap-1 text-[#090909] font-semibold">
                          <Check className="w-3.5 h-3.5 text-[#66512D]" /> Active
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 text-[#66512D] font-semibold">
                          <ShieldAlert className="w-3.5 h-3.5" /> Hidden
                        </span>
                      )}
                    </td>
                    <td className="py-3 px-4 text-right space-x-1.5 whitespace-nowrap">
                      <button
                        type="button"
                        onClick={() => openEditor(cat)}
                        className="px-3 py-1.5 border border-[#D4AF67]/60 bg-[#090909] text-[#D4AF67] hover:bg-[#171717] font-semibold cursor-pointer"
                      >
                        Edit &amp; Subs
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          onSaveCategory({
                            slug: cat.slug,
                            name: cat.name,
                            shortName: cat.shortName,
                            tagline: cat.tagline,
                            description: cat.description,
                            image: cat.image,
                            featuredSubcategories: cat.featuredSubcategories,
                            commissionRate: cat.commissionRate,
                            isActive: !cat.isActive,
                            displayOrder: cat.displayOrder,
                          })
                        }
                        className="px-3 py-1.5 border border-[#090909]/20 bg-white hover:bg-[#090909] hover:text-[#D4AF67] font-semibold cursor-pointer"
                      >
                        {cat.isActive ? 'Hide' : 'Activate'}
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* Category & Subcategory Editor Panel */}
      {editingCat && (
        <form
          onSubmit={handleSaveEditor}
          className="bg-[#090909] text-[#F7F5F0] border border-[#D4AF67]/50 p-6 space-y-4"
        >
          <div className="flex items-center justify-between gap-3">
            <div>
              <p className="text-[11px] uppercase tracking-[0.2em] text-[#D4AF67] font-semibold">
                Editing Department /{editingCat.slug}
              </p>
              <h3 className="font-display text-lg font-semibold">{editingCat.name}</h3>
            </div>
            <button
              type="button"
              onClick={() => setEditingCat(null)}
              className="px-3 py-1.5 border border-white/20 text-xs hover:border-[#D4AF67] cursor-pointer"
            >
              Close
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
            <div>
              <label className="block text-[#D4AF67] mb-1">Display Name</label>
              <input
                type="text"
                required
                value={editName}
                onChange={(e) => setEditName(e.target.value)}
                className="w-full h-10 px-3 bg-[#171717] border border-white/20 text-[#F7F5F0]"
              />
            </div>
            <div>
              <label className="block text-[#D4AF67] mb-1">Short Label</label>
              <input
                type="text"
                value={editShortName}
                onChange={(e) => setEditShortName(e.target.value)}
                className="w-full h-10 px-3 bg-[#171717] border border-white/20 text-[#F7F5F0]"
              />
            </div>
            <div>
              <label className="block text-[#D4AF67] mb-1">Banner / Card Image URL</label>
              <input
                type="text"
                value={editImage}
                onChange={(e) => setEditImage(e.target.value)}
                placeholder="/src/assets/images/..."
                className="w-full h-10 px-3 bg-[#171717] border border-white/20 text-[#F7F5F0]"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
            <div>
              <label className="block text-[#D4AF67] mb-1">Tagline</label>
              <input
                type="text"
                value={editTagline}
                onChange={(e) => setEditTagline(e.target.value)}
                className="w-full h-10 px-3 bg-[#171717] border border-white/20 text-[#F7F5F0]"
              />
            </div>
            <div>
              <label className="block text-[#D4AF67] mb-1">
                Unlimited Subcategories (comma-separated)
              </label>
              <input
                type="text"
                value={editSubcategoriesText}
                onChange={(e) => setEditSubcategoriesText(e.target.value)}
                placeholder="Mobiles, Laptops, PCs, Tablets, Monitors..."
                className="w-full h-10 px-3 bg-[#171717] border border-white/20 text-[#F7F5F0]"
              />
            </div>
          </div>

          <div className="text-xs">
            <label className="block text-[#D4AF67] mb-1">Department Description</label>
            <textarea
              rows={2}
              value={editDescription}
              onChange={(e) => setEditDescription(e.target.value)}
              className="w-full p-3 bg-[#171717] border border-white/20 text-[#F7F5F0]"
            />
          </div>

          <button
            type="submit"
            className="min-h-[40px] px-6 bg-[#D4AF67] hover:bg-[#B8944F] text-[#090909] text-xs font-bold uppercase tracking-wider cursor-pointer"
          >
            Save Category &amp; Subcategories
          </button>
        </form>
      )}

      {/* Add Unlimited Category Form */}
      <form onSubmit={handleCreate} className="bg-white border border-[#090909]/10 p-5 space-y-4">
        <div className="flex items-center gap-2">
          <FolderPlus className="w-4 h-4 text-[#66512D]" />
          <h3 className="font-display text-base font-semibold text-[#090909]">
            Create Unlimited New Department &amp; Subcategories
          </h3>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <input
            type="text"
            required
            value={newSlug}
            onChange={(e) => setNewSlug(e.target.value)}
            placeholder="URL Slug (e.g. desktop-pcs)"
            className="h-10 px-3 bg-[#F7F5F0] border border-[#090909]/15 text-xs font-mono"
          />
          <input
            type="text"
            required
            value={newName}
            onChange={(e) => setNewName(e.target.value)}
            placeholder="Display Name (e.g. Desktop PCs)"
            className="h-10 px-3 bg-[#F7F5F0] border border-[#090909]/15 text-xs"
          />
          <input
            type="text"
            value={newShortName}
            onChange={(e) => setNewShortName(e.target.value)}
            placeholder="Short Nav Name (optional)"
            className="h-10 px-3 bg-[#F7F5F0] border border-[#090909]/15 text-xs"
          />
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <input
            type="text"
            value={newTagline}
            onChange={(e) => setNewTagline(e.target.value)}
            placeholder="Short Tagline"
            className="h-10 px-3 bg-[#F7F5F0] border border-[#090909]/15 text-xs"
          />
          <input
            type="text"
            value={newImage}
            onChange={(e) => setNewImage(e.target.value)}
            placeholder="Image URL (optional)"
            className="h-10 px-3 bg-[#F7F5F0] border border-[#090909]/15 text-xs"
          />
          <input
            type="text"
            value={newSubcategories}
            onChange={(e) => setNewSubcategories(e.target.value)}
            placeholder="Subcategories (comma-separated)"
            className="h-10 px-3 bg-[#F7F5F0] border border-[#090909]/15 text-xs"
          />
        </div>
        <button
          type="submit"
          className="min-h-[40px] px-5 bg-[#090909] text-[#D4AF67] text-xs font-semibold uppercase tracking-wider cursor-pointer"
        >
          Create Category
        </button>
      </form>
    </div>
  );
}
