import React, { useCallback, useEffect, useState } from 'react';
import {
  BarChart3,
  ExternalLink,
  LayoutDashboard,
  Lock,
  LogOut,
  Menu,
  Package,
  RefreshCw,
  RotateCcw,
  ShieldCheck,
  ShoppingBag,
  Store,
  X,
} from 'lucide-react';
import { useStore } from '../../context/StoreContext.tsx';
import {
  AdminProductRecord,
  CodCollectionRecord,
  CommissionRecord,
  DeliveryStatus,
  FulfillmentMode,
  InventoryMovementRecord,
  LowStockProductItem,
  ReturnRequestRecord,
  SellerDashboardAnalytics,
  WebsiteSettings,
} from '../../shared/marketplace.ts';
import {
  SellerAnalyticsTab,
  SellerOrderItem,
  SellerOrdersTab,
  SellerOverviewTab,
  SellerProductsTab,
  SellerProfileTab,
  SellerReturnsTab,
} from './SellerModules.tsx';

type SellerTab = 'overview' | 'products' | 'orders' | 'returns' | 'analytics' | 'profile';

const NAV_ITEMS: Array<{ id: SellerTab; label: string; icon: React.ComponentType<{ className?: string }> }> = [
  { id: 'overview', label: 'Overview', icon: LayoutDashboard },
  { id: 'products', label: 'Products & Inventory', icon: Package },
  { id: 'orders', label: 'Orders & Dispatch', icon: ShoppingBag },
  { id: 'returns', label: 'Returns', icon: RotateCcw },
  { id: 'analytics', label: 'Sales & Earnings', icon: BarChart3 },
  { id: 'profile', label: 'Store Profile', icon: Store },
];

export function SellerDashboardPage() {
  const {
    sellerUser,
    sellerToken,
    setSellerSession,
    sellerLogout,
    navigate,
    categories,
    siteSettings,
    refreshStorefrontData,
    showToast,
    toast,
  } = useStore();

  const [activeTab, setActiveTab] = useState<SellerTab>('overview');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [analytics, setAnalytics] = useState<SellerDashboardAnalytics | null>(null);
  const [recentOrders, setRecentOrders] = useState<SellerOrderItem[]>([]);
  const [allOrders, setAllOrders] = useState<SellerOrderItem[]>([]);
  const [commissions, setCommissions] = useState<CommissionRecord[]>([]);
  const [codCollections, setCodCollections] = useState<CodCollectionRecord[]>([]);
  const [lowStockItems, setLowStockItems] = useState<LowStockProductItem[]>([]);
  const [inventoryMovements, setInventoryMovements] = useState<InventoryMovementRecord[]>([]);
  const [sellerReturns, setSellerReturns] = useState<ReturnRequestRecord[]>([]);
  const [dashSettings, setDashSettings] = useState<WebsiteSettings>(siteSettings);

  const sellerFetch = useCallback(
    async (url: string, init?: RequestInit) => {
      if (!sellerToken) {
        throw new Error('Seller authentication token required.');
      }
      const res = await fetch(url, {
        ...init,
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${sellerToken}`,
          ...(init?.headers || {}),
        },
      });
      const data = await res.json().catch(() => ({}));
      if (res.status === 401) {
        sellerLogout();
        navigate('/seller/login');
        throw new Error(data?.error || 'Seller session expired. Please sign in again.');
      }
      if (!res.ok) {
        throw new Error(data?.error || `Request failed (${res.status})`);
      }
      return data;
    },
    [sellerToken, sellerLogout, navigate],
  );

  const loadSellerData = useCallback(
    async (silent = false) => {
      if (!sellerToken) return;
      if (silent) setRefreshing(true);
      else setLoading(true);
      setError(null);

      try {
        const [dashRes, ordersRes, earningsRes, lowStockRes, movementsRes, returnsRes] = await Promise.all([
          sellerFetch('/api/seller/dashboard'),
          sellerFetch('/api/seller/orders'),
          sellerFetch('/api/seller/earnings'),
          sellerFetch('/api/seller/inventory/low-stock'),
          sellerFetch('/api/seller/inventory/movements'),
          sellerFetch('/api/seller/returns'),
        ]);

        if (dashRes.seller) {
          setSellerSession(sellerToken, dashRes.seller);
        }
        setAnalytics(dashRes.analytics);
        setRecentOrders(dashRes.recentOrders || []);
        if (dashRes.settings) setDashSettings(dashRes.settings);
        setAllOrders(ordersRes.orders || []);
        setCommissions(earningsRes.records || []);
        setCodCollections(earningsRes.codCollections || []);
        setLowStockItems(lowStockRes.items || []);
        setInventoryMovements(movementsRes.movements || []);
        setSellerReturns(returnsRes.returns || []);
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Unable to load Seller Dashboard data.');
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [sellerToken, sellerFetch, setSellerSession],
  );

  useEffect(() => {
    if (sellerToken && sellerUser) {
      loadSellerData(false);
    } else {
      setLoading(false);
    }
  }, [sellerToken]); // eslint-disable-line react-hooks/exhaustive-deps

  // Protected Route Guard
  if (!sellerToken || !sellerUser) {
    return (
      <div className="min-h-screen bg-[#090909] text-[#F7F5F0] flex items-center justify-center p-4">
        <div className="max-w-md w-full bg-[#171717] border border-[#D4AF67]/40 p-8 text-center space-y-4">
          <div className="w-12 h-12 bg-[#090909] border border-[#D4AF67]/50 text-[#D4AF67] flex items-center justify-center mx-auto">
            <Lock className="w-6 h-6" />
          </div>
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-[#D4AF67]">
              Protected Merchant Portal
            </p>
            <h1 className="font-display text-2xl font-semibold text-[#F7F5F0] mt-1">
              Seller Authentication Required
            </h1>
            <p className="text-sm text-[#F5F5F5]/75 mt-2">
              Sign in with your verified business account or register a new Seller Partner store to manage products, inventory, orders, and earnings.
            </p>
          </div>
          <div className="flex flex-col sm:flex-row gap-2.5 pt-2">
            <button
              type="button"
              onClick={() => navigate('/seller/login')}
              className="flex-1 min-h-[44px] bg-[#D4AF67] hover:bg-[#F7F5F0] text-[#090909] text-xs font-semibold uppercase tracking-wider cursor-pointer"
            >
              Seller Sign In
            </button>
            <button
              type="button"
              onClick={() => navigate('/seller-register')}
              className="flex-1 min-h-[44px] border border-[#F7F5F0]/25 hover:border-[#D4AF67] text-[#F7F5F0] text-xs font-semibold uppercase tracking-wider cursor-pointer"
            >
              Register Store
            </button>
          </div>
        </div>
      </div>
    );
  }

  const handleFetchProductsPage = useCallback(
    async (params: { approvalStatus: string; category: string; search: string; page: number }) => {
      const qs = new URLSearchParams({
        approvalStatus: params.approvalStatus,
        category: params.category,
        search: params.search,
        page: String(params.page),
        limit: '20',
      });
      return (await sellerFetch(`/api/seller/products?${qs.toString()}`)) as {
        products: AdminProductRecord[];
        total: number;
        page: number;
        totalPages: number;
      };
    },
    [sellerFetch],
  );

  const handleCreateProduct = async (payload: Record<string, unknown>) => {
    try {
      await sellerFetch('/api/seller/products', {
        method: 'POST',
        body: JSON.stringify(payload),
      });
      await Promise.all([loadSellerData(true), refreshStorefrontData()]);
      showToast('Product submitted for Super Admin approval', 'success');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Product submission failed', 'error');
      throw err;
    }
  };

  const handleUpdateProduct = async (productId: string, patch: Record<string, unknown>) => {
    try {
      await sellerFetch(`/api/seller/products/${encodeURIComponent(productId)}`, {
        method: 'PATCH',
        body: JSON.stringify(patch),
      });
      await Promise.all([loadSellerData(true), refreshStorefrontData()]);
      showToast('Product updated in SQLite', 'success');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Product update failed', 'error');
    }
  };

  const handleDeleteProduct = async (productId: string) => {
    try {
      await sellerFetch(`/api/seller/products/${encodeURIComponent(productId)}`, {
        method: 'DELETE',
      });
      await Promise.all([loadSellerData(true), refreshStorefrontData()]);
      showToast('Product removed from your store catalog', 'info');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Delete failed', 'error');
    }
  };

  const handleUploadMedia = async (files: Array<{ name: string; dataUrl: string }>) => {
    try {
      const data = await sellerFetch('/api/seller/uploads', {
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

  const handleImportSellerBulk = async (payload: {
    rows?: Array<Record<string, unknown>>;
    csv?: string;
  }) => {
    try {
      let totalInserted = 0;
      let totalUpdated = 0;
      const allErrors: string[] = [];

      if (payload.rows && payload.rows.length > 0) {
        const CHUNK_SIZE = 2000;
        for (let i = 0; i < payload.rows.length; i += CHUNK_SIZE) {
          const chunk = payload.rows.slice(i, i + CHUNK_SIZE);
          const data = await sellerFetch('/api/seller/products/import-bulk', {
            method: 'POST',
            body: JSON.stringify({ rows: chunk }),
          });
          totalInserted += Number(data.inserted || 0);
          totalUpdated += Number(data.updated || 0);
          if (Array.isArray(data.errors)) {
            allErrors.push(...data.errors.map(String));
          }
        }
      } else if (payload.csv) {
        const data = await sellerFetch('/api/seller/products/import-bulk', {
          method: 'POST',
          body: JSON.stringify({ csv: payload.csv }),
        });
        totalInserted = Number(data.inserted || 0);
        totalUpdated = Number(data.updated || 0);
        if (Array.isArray(data.errors)) {
          allErrors.push(...data.errors.map(String));
        }
      }

      await Promise.all([loadSellerData(true), refreshStorefrontData()]);
      showToast(
        `Catalog batch processed: ${totalInserted} inserted, ${totalUpdated} updated`,
        allErrors.length > 0 && totalInserted + totalUpdated === 0 ? 'error' : 'success',
      );
      return { inserted: totalInserted, updated: totalUpdated, errors: allErrors };
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Bulk product upload failed', 'error');
      throw err;
    }
  };

  const handleExportSellerProductsCsv = async (category: string) => {
    try {
      const res = await fetch(`/api/seller/products/export-csv?category=${encodeURIComponent(category)}`, {
        headers: { Authorization: `Bearer ${sellerToken}` },
      });
      if (!res.ok) throw new Error('Could not export seller catalog');
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `seller-catalog-${sellerUser.id}-${category}.csv`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
      showToast('Seller catalog CSV exported', 'success');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Catalog export failed', 'error');
    }
  };

  const handleUpdateSubOrder = async (
    subOrderId: string,
    patch: {
      deliveryStatus?: DeliveryStatus;
      trackingCode?: string;
      courierPartner?: string;
      fulfillmentMode?: FulfillmentMode;
    },
  ) => {
    try {
      await sellerFetch(`/api/seller/orders/${encodeURIComponent(subOrderId)}`, {
        method: 'PATCH',
        body: JSON.stringify(patch),
      });
      await loadSellerData(true);
      showToast(`Sub-order ${subOrderId} dispatch updated`, 'success');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Fulfillment update failed', 'error');
    }
  };

  const handleReturnAction = async (
    returnId: string,
    action: 'approve' | 'reject' | 'mark_received',
    resolutionNote: string,
  ) => {
    try {
      await sellerFetch(`/api/seller/returns/${encodeURIComponent(returnId)}`, {
        method: 'PATCH',
        body: JSON.stringify({ action, resolutionNote }),
      });
      await loadSellerData(true);
      showToast(`Return ${returnId} updated (${action.replace(/_/g, ' ')})`, 'success');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Return action failed', 'error');
    }
  };

  const handleUpdateSellerCod = async (
    subOrderId: string,
    patch: {
      collectionStatus: 'collected' | 'failed_delivery';
      collectionReference?: string;
      notes?: string;
    },
  ) => {
    try {
      await sellerFetch(`/api/seller/cod/${encodeURIComponent(subOrderId)}`, {
        method: 'PATCH',
        body: JSON.stringify(patch),
      });
      await loadSellerData(true);
      showToast(`COD ledger for ${subOrderId} updated`, 'success');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'COD update failed', 'error');
    }
  };

  const handleExportEarningsCsv = async () => {
    try {
      const res = await fetch('/api/seller/earnings/export-csv', {
        headers: { Authorization: `Bearer ${sellerToken}` },
      });
      if (!res.ok) throw new Error('Could not export earnings CSV');
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `zasa-seller-earnings-${sellerUser.id}.csv`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
      showToast('Earnings ledger CSV downloaded', 'success');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'CSV export failed', 'error');
    }
  };

  const handleSaveProfile = async (patch: Record<string, unknown>) => {
    try {
      const data = await sellerFetch('/api/seller/profile', {
        method: 'PATCH',
        body: JSON.stringify(patch),
      });
      if (data.seller) {
        setSellerSession(data.token || sellerToken, data.seller);
      }
      await Promise.all([loadSellerData(true), refreshStorefrontData()]);
      showToast('Seller store profile saved', 'success');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Profile update failed', 'error');
    }
  };

  const currentNav = NAV_ITEMS.find((n) => n.id === activeTab) ?? NAV_ITEMS[0];
  const openReturnsCount = sellerReturns.filter((r) => r.status === 'requested' || r.status === 'approved').length;

  const SidebarContent = (
    <div className="flex flex-col h-full bg-[#090909] text-[#F5F5F5]">
      <div className="px-5 py-5 border-b border-[#D4AF67]/20">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 bg-[#171717] border border-[#D4AF67] flex items-center justify-center font-display font-bold text-sm text-[#D4AF67] shrink-0">
            {sellerUser.storeName.slice(0, 2).toUpperCase()}
          </div>
          <div className="min-w-0">
            <p className="font-display text-base font-semibold text-[#F7F5F0] truncate">
              {sellerUser.storeName}
            </p>
            <p className="text-[11px] text-[#D4AF67] uppercase tracking-wider truncate">
              Seller Portal · {sellerUser.approvalStatus.replace(/_/g, ' ')}
            </p>
          </div>
        </div>
      </div>

      <nav className="flex-1 px-3 py-4 space-y-1 overflow-y-auto" aria-label="Seller sections">
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          const active = activeTab === item.id;
          const badge =
            item.id === 'returns'
              ? openReturnsCount
              : item.id === 'products'
                ? lowStockItems.length
                : 0;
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
              {badge > 0 && (
                <span
                  className={`font-mono text-[11px] px-1.5 py-0.5 ${
                    active ? 'bg-[#090909] text-[#D4AF67]' : 'bg-[#D4AF67]/20 text-[#D4AF67]'
                  }`}
                >
                  {badge}
                </span>
              )}
            </button>
          );
        })}
      </nav>

      <div className="p-4 border-t border-[#D4AF67]/20 space-y-2.5 text-xs">
        <div className="bg-[#171717] border border-[#D4AF67]/20 p-3">
          <p className="font-semibold text-[#F7F5F0] truncate">{sellerUser.ownerName}</p>
          <p className="text-[11px] text-[#D4AF67] truncate">{sellerUser.email}</p>
        </div>
        <button
          type="button"
          onClick={() => {
            sellerLogout();
            navigate('/seller/login');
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
              aria-label="Close seller sidebar"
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
              aria-label="Open seller menu"
              onClick={() => setMobileMenuOpen(true)}
              className="lg:hidden w-9 h-9 border border-[#090909]/20 flex items-center justify-center text-[#090909]"
            >
              <Menu className="w-4 h-4" />
            </button>
            <div className="min-w-0">
              <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-[#66512D]">
                ZA-SA Merchant Console / {currentNav.label}
              </p>
              <h1 className="font-display text-xl font-semibold text-[#090909] truncate">
                {currentNav.label}
              </h1>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <span className="hidden md:inline-flex items-center gap-1.5 text-xs font-medium text-[#090909] px-2.5 py-1 bg-[#F7F5F0] border border-[#090909]/15">
              <ShieldCheck className="w-3.5 h-3.5 text-[#66512D]" />
              {Math.round(sellerUser.effectiveCommissionRate * 100)}% Rate
            </span>

            <button
              type="button"
              onClick={() => loadSellerData(true)}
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
              <span className="hidden sm:inline">Storefront</span>
            </button>
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-6 max-w-7xl w-full mx-auto space-y-6">
          {error && (
            <div className="bg-red-50 border border-red-200 p-4 text-xs text-red-800 flex items-center justify-between gap-3">
              <span>{error}</span>
              <button
                type="button"
                onClick={() => loadSellerData(false)}
                className="px-3 py-1.5 bg-white border border-red-200 font-semibold cursor-pointer"
              >
                Retry
              </button>
            </div>
          )}

          {loading || !analytics ? (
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
                <SellerOverviewTab
                  seller={sellerUser}
                  analytics={analytics}
                  recentOrders={recentOrders}
                  lowStockCount={lowStockItems.length}
                  openReturnsCount={openReturnsCount}
                  onNavigateTab={(t) => setActiveTab(t as SellerTab)}
                />
              )}

              {activeTab === 'products' && (
                <SellerProductsTab
                  seller={sellerUser}
                  categories={categories}
                  lowStockItems={lowStockItems}
                  inventoryMovements={inventoryMovements}
                  onFetchProductsPage={handleFetchProductsPage}
                  onCreateProduct={handleCreateProduct}
                  onUpdateProduct={handleUpdateProduct}
                  onDeleteProduct={handleDeleteProduct}
                  onUploadMedia={handleUploadMedia}
                  onImportBulk={handleImportSellerBulk}
                  onExportCsv={handleExportSellerProductsCsv}
                />
              )}

              {activeTab === 'orders' && (
                <SellerOrdersTab
                  seller={sellerUser}
                  orders={allOrders}
                  codCollections={codCollections}
                  onUpdateSubOrder={handleUpdateSubOrder}
                />
              )}

              {activeTab === 'returns' && (
                <SellerReturnsTab
                  seller={sellerUser}
                  returns={sellerReturns}
                  onReturnAction={handleReturnAction}
                />
              )}

              {activeTab === 'analytics' && (
                <SellerAnalyticsTab
                  seller={sellerUser}
                  analytics={analytics}
                  records={commissions}
                  codCollections={codCollections}
                  settings={dashSettings}
                  onExportCsv={handleExportEarningsCsv}
                  onUpdateCod={handleUpdateSellerCod}
                />
              )}

              {activeTab === 'profile' && (
                <SellerProfileTab
                  key={`${sellerUser.id}-${sellerUser.updatedAt}`}
                  seller={sellerUser}
                  categories={categories}
                  onSaveProfile={handleSaveProfile}
                  onUploadMedia={handleUploadMedia}
                />
              )}
            </>
          )}
        </main>

        <footer className="border-t border-[#090909]/10 bg-white px-4 sm:px-6 py-3 text-xs text-[#66512D] flex flex-col sm:flex-row items-center justify-between gap-2">
          <span>{dashSettings.siteName} · Merchant Partner Portal</span>
          <span className="font-semibold text-[#090909]">{dashSettings.footerCredit}</span>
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
