import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import {
  AdminProfile,
  AdminSellerRecord,
  BRAND_INFO,
  CartItem,
  CATEGORIES,
  CategoryMeta,
  CategorySlug,
  CustomerAddress,
  CustomerProfile,
  CustomerRewardsSummary,
  DEFAULT_COMMISSION_RATE,
  PlatformReadiness,
  Product,
  PromotionalBanner,
  SellerAuthProfile,
  StorefrontHighlights,
  UserRole,
  WebsiteSettings,
} from '../shared/marketplace.ts';

export interface CustomerUser {
  id: string;
  fullName: string;
  email: string;
  phone: string;
  role: UserRole;
  emailVerified?: boolean;
  phoneVerified?: boolean;
  profile?: CustomerProfile;
  unreadNotifications?: number;
  rewards?: CustomerRewardsSummary;
  addresses: CustomerAddress[];
  createdAt: string;
}

interface ToastMessage {
  id: number;
  text: string;
  tone: 'info' | 'success' | 'error';
}

interface StoreContextValue {
  currentPath: string;
  currentSearch: string;
  navigate: (path: string) => void;
  searchQuery: string;
  setSearchQuery: (q: string) => void;
  submitSearch: (q: string) => void;
  highlights: StorefrontHighlights;
  totalApprovedProducts: number;
  banners: PromotionalBanner[];
  categories: CategoryMeta[];
  approvedSellers: AdminSellerRecord[];
  siteSettings: WebsiteSettings;
  refreshStorefrontData: () => Promise<void>;
  cacheProducts: (items: Product[]) => void;
  findProductById: (id: string) => Product | undefined;
  hydrateProductIds: (ids: string[]) => Promise<Product[]>;
  cart: CartItem[];
  cartCount: number;
  addToCart: (product: Product, variant?: string, qty?: number) => void;
  updateCartQuantity: (productId: string, variant: string, delta: number) => void;
  removeFromCart: (productId: string, variant: string) => void;
  clearCart: () => void;
  wishlistIds: string[];
  toggleWishlist: (product: Product) => void;
  moveWishlistItemToCart: (product: Product, variant?: string) => Promise<void>;
  isWishlisted: (productId: string) => boolean;
  compareIds: string[];
  toggleCompare: (product: Product) => void;
  isCompared: (productId: string) => boolean;
  clearCompare: () => void;
  compareModalOpen: boolean;
  setCompareModalOpen: (open: boolean) => void;
  recentlyViewedIds: string[];
  recordProductView: (product: Product) => void;
  removeRecentlyViewed: (productId: string) => void;
  user: CustomerUser | null;
  authToken: string | null;
  setSession: (token: string, user: CustomerUser) => void;
  logout: () => void;
  refreshUser: () => Promise<void>;
  adminUser: AdminProfile | null;
  adminToken: string | null;
  setAdminSession: (token: string, admin: AdminProfile) => void;
  adminLogout: () => void;
  sellerUser: SellerAuthProfile | null;
  sellerToken: string | null;
  setSellerSession: (token: string, seller: SellerAuthProfile) => void;
  sellerLogout: () => void;
  refreshSeller: () => Promise<void>;
  readiness: PlatformReadiness;
  defaultCommissionRate: number;
  toast: ToastMessage | null;
  showToast: (text: string, tone?: 'info' | 'success' | 'error') => void;
}

const StoreContext = createContext<StoreContextValue | null>(null);

const CART_STORAGE_KEY = 'zasa_demo_cart_v1';
const WISHLIST_STORAGE_KEY = 'zasa_demo_wishlist_v1';
const RECENT_STORAGE_KEY = 'zasa_recent_views_v1';
const COMPARE_STORAGE_KEY = 'zasa_compare_v1';

const DEFAULT_SETTINGS: WebsiteSettings = {
  siteName: BRAND_INFO.name,
  ownerName: BRAND_INFO.owner,
  footerCredit: BRAND_INFO.footerCredit,
  supportEmail: BRAND_INFO.supportEmail,
  defaultCommissionRate: DEFAULT_COMMISSION_RATE,
  zasaFreeShippingThreshold: 999,
  zasaShippingFee: 49,
  sellerFreeShippingThreshold: 1499,
  sellerShippingFee: 79,
  requireSellerApproval: true,
  requireProductApproval: true,
  maintenanceMode: false,
  updatedAt: new Date().toISOString(),
};

const DEFAULT_READINESS: PlatformReadiness = {
  backendRuntime: 'express',
  firebaseConnected: false,
  databaseConnected: true,
  databaseEngine: 'sqlite',
  paymentGatewayConnected: false,
  razorpayConfigured: false,
  razorpayWebhookConfigured: false,
  razorpayMode: 'unconfigured',
  razorpayLiveEnabled: false,
  codEnabled: true,
  adminAuthConfigured: false,
  adminBootstrapRequired: true,
  adminEnvPasscodeActive: false,
  sessionMode: 'sqlite-persistent',
  defaultCommissionRate: DEFAULT_COMMISSION_RATE,
};

const EMPTY_HIGHLIGHTS: StorefrontHighlights = {
  trending: [],
  bestSellers: [],
  newArrivals: [],
  exclusiveDeals: [],
  dailyDeals: [],
  dailyEssentials: [],
  verifiedSellerItems: [],
  featuredBrands: [],
  budgetCounts: {
    under49: 0,
    under99: 0,
    under199: 0,
    under299: 0,
    under499: 0,
    under999: 0,
  },
};

function readInitialCart(): CartItem[] {
  try {
    const raw = localStorage.getItem(CART_STORAGE_KEY);
    if (!raw) {
      return [
        {
          productId: 'zasa-electronics-01',
          quantity: 1,
          selectedVariant: 'Midnight Navy',
        },
        {
          productId: 'zasa-fashion-01',
          quantity: 1,
          selectedVariant: '40 Navy',
        },
      ];
    }
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function readInitialIds(key: string, fallback: string[]): string[] {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.map(String) : fallback;
  } catch {
    return fallback;
  }
}

export function StoreProvider({ children }: { children: React.ReactNode }) {
  const [currentPath, setCurrentPath] = useState<string>(() => window.location.pathname || '/');
  const [currentSearch, setCurrentSearch] = useState<string>(() => window.location.search || '');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [highlights, setHighlights] = useState<StorefrontHighlights>(EMPTY_HIGHLIGHTS);
  const [totalApprovedProducts, setTotalApprovedProducts] = useState<number>(1012);
  const [banners, setBanners] = useState<PromotionalBanner[]>([]);
  const [categories, setCategories] = useState<CategoryMeta[]>(CATEGORIES);
  const [approvedSellers, setApprovedSellers] = useState<AdminSellerRecord[]>([]);
  const [siteSettings, setSiteSettings] = useState<WebsiteSettings>(DEFAULT_SETTINGS);

  const [productCache, setProductCache] = useState<Record<string, Product>>({});
  const productCacheRef = useRef<Record<string, Product>>({});

  const [cart, setCart] = useState<CartItem[]>(readInitialCart);
  const cartRef = useRef<CartItem[]>(cart);
  useEffect(() => {
    cartRef.current = cart;
  }, [cart]);
  const [wishlistIds, setWishlistIds] = useState<string[]>(() =>
    readInitialIds(WISHLIST_STORAGE_KEY, ['zasa-beauty-01', 'zasa-home-kitchen-01']),
  );
  const wishlistRef = useRef<string[]>(wishlistIds);
  useEffect(() => {
    wishlistRef.current = wishlistIds;
  }, [wishlistIds]);
  const [compareIds, setCompareIds] = useState<string[]>(() => readInitialIds(COMPARE_STORAGE_KEY, []));
  const [recentlyViewedIds, setRecentlyViewedIds] = useState<string[]>(() =>
    readInitialIds(RECENT_STORAGE_KEY, []),
  );
  const recentRef = useRef<string[]>(recentlyViewedIds);
  useEffect(() => {
    recentRef.current = recentlyViewedIds;
  }, [recentlyViewedIds]);
  const [compareModalOpen, setCompareModalOpen] = useState<boolean>(false);

  // Keep customer, super_admin, and seller Bearer tokens strictly in React memory
  const [authToken, setAuthToken] = useState<string | null>(null);
  const [user, setUser] = useState<CustomerUser | null>(null);
  const [adminToken, setAdminToken] = useState<string | null>(null);
  const [adminUser, setAdminUser] = useState<AdminProfile | null>(null);
  const [sellerToken, setSellerToken] = useState<string | null>(null);
  const [sellerUser, setSellerUser] = useState<SellerAuthProfile | null>(null);
  const [readiness, setReadiness] = useState<PlatformReadiness>(DEFAULT_READINESS);
  const [toast, setToast] = useState<ToastMessage | null>(null);

  const showToast = useCallback((text: string, tone: 'info' | 'success' | 'error' = 'info') => {
    const id = Date.now();
    setToast({ id, text, tone });
    window.setTimeout(() => {
      setToast((prev) => (prev && prev.id === id ? null : prev));
    }, 3200);
  }, []);

  const cacheProducts = useCallback((items: Product[]) => {
    if (!Array.isArray(items) || items.length === 0) return;
    let changed = false;
    const nextMap = { ...productCacheRef.current };
    for (const p of items) {
      if (p?.id) {
        nextMap[p.id] = p;
        changed = true;
      }
    }
    if (changed) {
      productCacheRef.current = nextMap;
      setProductCache(nextMap);
    }
  }, []);

  const hydrateProductIds = useCallback(
    async (ids: string[]): Promise<Product[]> => {
      const cleanIds = Array.from(new Set(ids.filter(Boolean)));
      if (cleanIds.length === 0) return [];
      const missing = cleanIds.filter((id) => !productCacheRef.current[id]);
      if (missing.length > 0) {
        try {
          const res = await fetch('/api/products/batch', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ ids: missing }),
          });
          if (res.ok) {
            const data = await res.json();
            if (Array.isArray(data?.products)) {
              cacheProducts(data.products);
            }
          }
        } catch {
          // ignore network errors
        }
      }
      return cleanIds
        .map((id) => productCacheRef.current[id])
        .filter((p): p is Product => Boolean(p));
    },
    [cacheProducts],
  );

  const refreshStorefrontData = useCallback(async () => {
    try {
      const [cfgRes, hlRes] = await Promise.all([
        fetch('/api/platform/config'),
        fetch('/api/products/highlights'),
      ]);
      if (cfgRes.ok) {
        const cfg = await cfgRes.json();
        if (cfg?.readiness) setReadiness(cfg.readiness);
        if (cfg?.settings) setSiteSettings(cfg.settings);
        if (typeof cfg?.totalApprovedProducts === 'number') {
          setTotalApprovedProducts(cfg.totalApprovedProducts);
        }
        if (Array.isArray(cfg?.banners)) {
          setBanners(cfg.banners);
        }
        if (Array.isArray(cfg?.categories) && cfg.categories.length > 0) {
          setCategories(cfg.categories);
        }
        if (Array.isArray(cfg?.sellers)) {
          setApprovedSellers(cfg.sellers);
        }
      }
      if (hlRes.ok) {
        const hl = (await hlRes.json()) as StorefrontHighlights;
        setHighlights(hl);
        cacheProducts([
          ...(hl.trending || []),
          ...(hl.bestSellers || []),
          ...(hl.newArrivals || []),
          ...(hl.exclusiveDeals || []),
          ...(hl.dailyDeals || []),
          ...(hl.verifiedSellerItems || []),
        ]);
      }
    } catch {
      // keep existing UI state if transient network failure
    }
  }, [cacheProducts]);

  useEffect(() => {
    refreshStorefrontData();
  }, [refreshStorefrontData]);

  // Hydrate initial cart, wishlist, compare, and recently viewed items from backend SQLite
  useEffect(() => {
    const needed = Array.from(
      new Set([
        ...cart.map((c) => c.productId),
        ...wishlistIds,
        ...compareIds,
        ...recentlyViewedIds,
      ]),
    );
    if (needed.length > 0) {
      hydrateProductIds(needed);
    }
  }, [cart, wishlistIds, compareIds, recentlyViewedIds, hydrateProductIds]);

  useEffect(() => {
    const onPopState = () => {
      setCurrentPath(window.location.pathname || '/');
      setCurrentSearch(window.location.search || '');
      window.scrollTo({ top: 0, behavior: 'auto' });
    };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  useEffect(() => {
    try {
      localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(cart));
    } catch {
      // ignore quota
    }
  }, [cart]);

  useEffect(() => {
    try {
      localStorage.setItem(WISHLIST_STORAGE_KEY, JSON.stringify(wishlistIds));
    } catch {
      // ignore quota
    }
  }, [wishlistIds]);

  useEffect(() => {
    try {
      localStorage.setItem(COMPARE_STORAGE_KEY, JSON.stringify(compareIds));
    } catch {
      // ignore quota
    }
  }, [compareIds]);

  useEffect(() => {
    try {
      localStorage.setItem(RECENT_STORAGE_KEY, JSON.stringify(recentlyViewedIds));
    } catch {
      // ignore quota
    }
  }, [recentlyViewedIds]);

  const navigate = useCallback((path: string) => {
    const normalized = path.startsWith('/') ? path : `/${path}`;
    const qIdx = normalized.indexOf('?');
    const targetPath = qIdx >= 0 ? normalized.slice(0, qIdx) || '/' : normalized;
    const targetSearch = qIdx >= 0 ? normalized.slice(qIdx) : '';

    if (window.location.pathname + window.location.search !== normalized) {
      window.history.pushState({}, '', normalized);
    }
    setCurrentPath(targetPath);
    setCurrentSearch(targetSearch);
    window.scrollTo({ top: 0, behavior: 'auto' });
  }, []);

  const submitSearch = useCallback(
    (q: string) => {
      setSearchQuery(q);
      const trimmed = q.trim();
      navigate(trimmed ? `/products?search=${encodeURIComponent(trimmed)}` : '/products');
    },
    [navigate],
  );

  const findProductById = useCallback(
    (id: string) => productCache[id],
    [productCache],
  );

  const addToCart = useCallback(
    (product: Product, variant?: string, qty = 1) => {
      cacheProducts([product]);
      const chosenVariant = variant || product.variants[0] || 'Standard';
      if (product.stock <= 0) {
        showToast(`"${product.title.slice(0, 30)}..." is currently out of stock.`, 'error');
        return;
      }

      const prev = cartRef.current;
      const existingIndex = prev.findIndex(
        (item) => item.productId === product.id && item.selectedVariant === chosenVariant,
      );
      let computedNextQty = Math.min(20, Math.min(product.stock, Math.max(1, qty)));
      if (existingIndex >= 0) {
        computedNextQty = Math.min(20, Math.min(product.stock, prev[existingIndex].quantity + qty));
        const updated = [...prev];
        updated[existingIndex] = {
          ...updated[existingIndex],
          quantity: computedNextQty,
        };
        setCart(updated);
      } else {
        setCart([...prev, { productId: product.id, quantity: computedNextQty, selectedVariant: chosenVariant }]);
      }

      if (authToken) {
        void fetch('/api/cart/items', {
          method: 'PUT',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${authToken}`,
          },
          body: JSON.stringify({
            productId: product.id,
            selectedVariant: chosenVariant,
            quantity: computedNextQty,
          }),
        }).catch(() => {});
      }
      showToast(`Added "${product.title.slice(0, 34)}..." to Bag`, 'success');
    },
    [authToken, cacheProducts, showToast],
  );

  const updateCartQuantity = useCallback(
    (productId: string, variant: string, delta: number) => {
      const current = cartRef.current;
      const target = current.find(
        (item) => item.productId === productId && item.selectedVariant === variant,
      );
      if (!target) return;
      const maxStock = productCacheRef.current[productId]?.stock ?? 20;
      const nextQty = Math.min(20, Math.min(maxStock, target.quantity + delta));

      setCart((prev) =>
        prev
          .map((item) => {
            if (item.productId === productId && item.selectedVariant === variant) {
              return { ...item, quantity: nextQty };
            }
            return item;
          })
          .filter((item) => item.quantity > 0),
      );

      if (authToken) {
        void fetch('/api/cart/items', {
          method: 'PUT',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${authToken}`,
          },
          body: JSON.stringify({
            productId,
            selectedVariant: variant,
            quantity: Math.max(0, nextQty),
          }),
        }).catch(() => {});
      }
    },
    [authToken],
  );

  const removeFromCart = useCallback(
    (productId: string, variant: string) => {
      setCart((prev) =>
        prev.filter((item) => !(item.productId === productId && item.selectedVariant === variant)),
      );
      if (authToken) {
        void fetch(`/api/cart/items/${encodeURIComponent(productId)}?variant=${encodeURIComponent(variant)}`, {
          method: 'DELETE',
          headers: { Authorization: `Bearer ${authToken}` },
        }).catch(() => {});
      }
    },
    [authToken],
  );

  const clearCart = useCallback(() => {
    setCart([]);
    if (authToken) {
      void fetch('/api/cart', {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${authToken}` },
      }).catch(() => {});
    }
  }, [authToken]);

  const toggleWishlist = useCallback(
    (product: Product) => {
      cacheProducts([product]);
      const currentlySaved = wishlistRef.current.includes(product.id);
      setWishlistIds((prev) => {
        if (prev.includes(product.id)) {
          showToast('Removed from Saved Wishlist', 'info');
          return prev.filter((id) => id !== product.id);
        }
        showToast('Saved to Private Wishlist', 'success');
        return [product.id, ...prev];
      });

      if (authToken) {
        void fetch(`/api/wishlist/${encodeURIComponent(product.id)}`, {
          method: currentlySaved ? 'DELETE' : 'PUT',
          headers: { Authorization: `Bearer ${authToken}` },
        })
          .then((res) => (res.ok ? res.json() : null))
          .then((data) => {
            if (data && Array.isArray(data.productIds)) {
              setWishlistIds(data.productIds);
            }
          })
          .catch(() => {});
      }
    },
    [authToken, cacheProducts, showToast],
  );

  const moveWishlistItemToCart = useCallback(
    async (product: Product, variant?: string) => {
      cacheProducts([product]);
      const chosenVariant = variant || product.variants[0] || 'Standard';
      if (product.stock <= 0) {
        showToast(`"${product.title.slice(0, 30)}..." is currently out of stock.`, 'error');
        return;
      }

      if (authToken) {
        try {
          const res = await fetch(`/api/wishlist/${encodeURIComponent(product.id)}/move-to-cart`, {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              Authorization: `Bearer ${authToken}`,
            },
            body: JSON.stringify({ selectedVariant: chosenVariant }),
          });
          const data = await res.json();
          if (!res.ok) {
            showToast(data?.error || 'Could not move item to bag', 'error');
            return;
          }
          if (Array.isArray(data.items)) setCart(data.items);
          if (Array.isArray(data.productIds)) setWishlistIds(data.productIds);
          showToast(`Moved "${product.title.slice(0, 30)}..." to Bag`, 'success');
          return;
        } catch {
          showToast('Could not move wishlist item to bag', 'error');
          return;
        }
      }

      addToCart(product, chosenVariant, 1);
      setWishlistIds((prev) => prev.filter((id) => id !== product.id));
    },
    [authToken, addToCart, cacheProducts, showToast],
  );

  const isWishlisted = useCallback((productId: string) => wishlistIds.includes(productId), [wishlistIds]);

  const toggleCompare = useCallback(
    (product: Product) => {
      cacheProducts([product]);
      setCompareIds((prev) => {
        if (prev.includes(product.id)) {
          showToast('Removed from comparison', 'info');
          return prev.filter((id) => id !== product.id);
        }
        if (prev.length >= 4) {
          showToast('Compare up to 4 products at a time', 'error');
          return prev;
        }
        showToast(`Added to compare (${prev.length + 1}/4)`, 'success');
        return [...prev, product.id];
      });
    },
    [cacheProducts, showToast],
  );

  const isCompared = useCallback((productId: string) => compareIds.includes(productId), [compareIds]);

  const clearCompare = useCallback(() => {
    setCompareIds([]);
    setCompareModalOpen(false);
  }, []);

  const recordProductView = useCallback(
    (product: Product) => {
      cacheProducts([product]);
      setRecentlyViewedIds((prev) => [product.id, ...prev.filter((id) => id !== product.id)].slice(0, 12));
      if (authToken) {
        void fetch(`/api/recently-viewed/${encodeURIComponent(product.id)}`, {
          method: 'PUT',
          headers: { Authorization: `Bearer ${authToken}` },
        }).catch(() => {});
      }
    },
    [authToken, cacheProducts],
  );

  const removeRecentlyViewed = useCallback(
    (productId: string) => {
      setRecentlyViewedIds((prev) => prev.filter((id) => id !== productId));
      if (authToken) {
        void fetch(`/api/recently-viewed/${encodeURIComponent(productId)}`, {
          method: 'DELETE',
          headers: { Authorization: `Bearer ${authToken}` },
        }).catch(() => {});
      }
    },
    [authToken],
  );

  const setSession = useCallback((token: string, nextUser: CustomerUser) => {
    setAuthToken(token);
    setUser(nextUser);
    const guestItems = cartRef.current;
    const guestWishlist = wishlistRef.current;
    const guestRecent = recentRef.current;

    void fetch('/api/cart/sync', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({ items: guestItems }),
    })
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (data && Array.isArray(data.items)) {
          setCart(data.items);
        }
      })
      .catch(() => {});

    void fetch('/api/wishlist/sync', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({ productIds: guestWishlist }),
    })
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (data && Array.isArray(data.productIds)) {
          setWishlistIds(data.productIds);
        }
      })
      .catch(() => {});

    void fetch('/api/recently-viewed/sync', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({ productIds: guestRecent }),
    })
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (data && Array.isArray(data.productIds)) {
          setRecentlyViewedIds(data.productIds);
        }
      })
      .catch(() => {});
  }, []);

  const logout = useCallback(() => {
    const activeTok = authToken;
    if (activeTok) {
      void fetch('/api/auth/logout', {
        method: 'POST',
        headers: { Authorization: `Bearer ${activeTok}` },
      }).catch(() => {});
    }
    setAuthToken(null);
    setUser(null);
    setCart([]);
    showToast('Signed out & session revoked', 'info');
  }, [authToken, showToast]);

  const setAdminSession = useCallback((token: string, nextAdmin: AdminProfile) => {
    setAdminToken(token);
    setAdminUser(nextAdmin);
  }, []);

  const adminLogout = useCallback(() => {
    setAdminToken(null);
    setAdminUser(null);
    showToast('Signed out of Super Admin console', 'info');
  }, [showToast]);

  const setSellerSession = useCallback((token: string, nextSeller: SellerAuthProfile) => {
    setSellerToken(token);
    setSellerUser(nextSeller);
  }, []);

  const sellerLogout = useCallback(() => {
    setSellerToken(null);
    setSellerUser(null);
    showToast('Signed out of Seller Portal', 'info');
  }, [showToast]);

  const refreshSeller = useCallback(async () => {
    if (!sellerToken) return;
    const res = await fetch('/api/seller/me', {
      headers: { Authorization: `Bearer ${sellerToken}` },
    });
    if (res.ok) {
      const data = await res.json();
      if (data?.seller) setSellerUser(data.seller);
    } else if (res.status === 401 || res.status === 403) {
      setSellerToken(null);
      setSellerUser(null);
    }
  }, [sellerToken]);

  const refreshUser = useCallback(async () => {
    if (!authToken) return;
    const res = await fetch('/api/auth/me', {
      headers: { Authorization: `Bearer ${authToken}` },
    });
    if (res.ok) {
      const data = await res.json();
      if (data?.user) setUser(data.user);
    }
  }, [authToken]);

  const cartCount = useMemo(
    () => cart.reduce((acc, item) => acc + item.quantity, 0),
    [cart],
  );

  const value: StoreContextValue = {
    currentPath,
    currentSearch,
    navigate,
    searchQuery,
    setSearchQuery,
    submitSearch,
    highlights,
    totalApprovedProducts,
    banners,
    categories,
    approvedSellers,
    siteSettings,
    refreshStorefrontData,
    cacheProducts,
    findProductById,
    hydrateProductIds,
    cart,
    cartCount,
    addToCart,
    updateCartQuantity,
    removeFromCart,
    clearCart,
    wishlistIds,
    toggleWishlist,
    moveWishlistItemToCart,
    isWishlisted,
    compareIds,
    toggleCompare,
    isCompared,
    clearCompare,
    compareModalOpen,
    setCompareModalOpen,
    recentlyViewedIds,
    recordProductView,
    removeRecentlyViewed,
    user,
    authToken,
    setSession,
    logout,
    refreshUser,
    adminUser,
    adminToken,
    setAdminSession,
    adminLogout,
    sellerUser,
    sellerToken,
    setSellerSession,
    sellerLogout,
    refreshSeller,
    readiness,
    defaultCommissionRate: siteSettings.defaultCommissionRate ?? DEFAULT_COMMISSION_RATE,
    toast,
    showToast,
  };

  return <StoreContext.Provider value={value}>{children}</StoreContext.Provider>;
}

export function useStore(): StoreContextValue {
  const ctx = useContext(StoreContext);
  if (!ctx) throw new Error('useStore must be used inside StoreProvider');
  return ctx;
}

export function getCategoryRouteSlug(path: string): CategorySlug | null {
  const clean = path.replace(/^\/category\//, '/').replace(/\/+$/, '');
  const slug = clean.startsWith('/') ? clean.slice(1) : clean;
  const known = new Set<string>([
    'grocery',
    'fashion',
    'mens-clothing',
    'womens-clothing',
    'kids-clothing',
    'footwear',
    'accessories',
    'winter-wear',
    'home-cleaning',
    'kitchen',
    'personal-care',
    'home-living',
    'bags-accessories',
    'watches-jewellery',
    'electronics',
    'home-kitchen',
    'beauty',
    'sports-fitness',
    'books-stationery',
    'mobile-accessories',
    'toys-games',
  ]);
  return known.has(slug) ? slug : null;
}
