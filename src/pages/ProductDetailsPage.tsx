import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  ArrowLeftRight,
  Check,
  Edit3,
  Heart,
  ShieldCheck,
  ShoppingBag,
  Star,
  Store,
  Trash2,
  Truck,
} from 'lucide-react';
import { ProductCard } from '../components/ProductCard.tsx';
import { ProductVisual } from '../components/ProductVisual.tsx';
import { useStore } from '../context/StoreContext.tsx';
import {
  AdminSellerRecord,
  calculateCommissionSplit,
  formatINR,
  Product,
  ProductListResponse,
  ProductReviewRecord,
  SellerOfferComparisonItem,
} from '../shared/marketplace.ts';

export function ProductDetailsPage({ productId }: { productId: string }) {
  const {
    navigate,
    addToCart,
    toggleWishlist,
    isWishlisted,
    toggleCompare,
    isCompared,
    findProductById,
    cacheProducts,
    approvedSellers,
    defaultCommissionRate,
    recordProductView,
    recentlyViewedIds,
    hydrateProductIds,
    user,
    authToken,
    showToast,
  } = useStore();

  const cached = findProductById(productId);
  const [product, setProduct] = useState<Product | null>(cached ?? null);
  const [fetchedSeller, setFetchedSeller] = useState<AdminSellerRecord | null>(null);
  const [competingOffers, setCompetingOffers] = useState<SellerOfferComparisonItem[]>([]);
  const [loading, setLoading] = useState<boolean>(!cached);
  const [notFound, setNotFound] = useState<boolean>(false);

  const [selectedVariant, setSelectedVariant] = useState<string>(
    cached?.variants?.[0] ?? 'Standard',
  );
  const [selectedSize, setSelectedSize] = useState<string>(cached?.sizes?.[0] ?? '');
  const [selectedColor, setSelectedColor] = useState<string>(cached?.colors?.[0] ?? '');
  const [activeImageIndex, setActiveImageIndex] = useState<number>(0);
  const [viewMode, setViewMode] = useState<'photo' | 'illustration'>('photo');
  const [qty, setQty] = useState(1);
  const [related, setRelated] = useState<Product[]>([]);
  const [recentProducts, setRecentProducts] = useState<Product[]>([]);

  const [reviews, setReviews] = useState<ProductReviewRecord[]>([]);
  const [reviewSummary, setReviewSummary] = useState<{
    average: number;
    totalApproved: number;
    verifiedCount: number;
    distribution: Record<number, number>;
  }>({ average: 0, totalApproved: 0, verifiedCount: 0, distribution: { 5: 0, 4: 0, 3: 0, 2: 0, 1: 0 } });
  const [loadingReviews, setLoadingReviews] = useState(false);
  const [reviewRating, setReviewRating] = useState(5);
  const [reviewTitle, setReviewTitle] = useState('');
  const [reviewComment, setReviewComment] = useState('');
  const [editingReviewId, setEditingReviewId] = useState<string | null>(null);
  const [submittingReview, setSubmittingReview] = useState(false);

  const loadReviews = useCallback(async () => {
    setLoadingReviews(true);
    try {
      const headers: Record<string, string> = {};
      if (authToken) headers.Authorization = `Bearer ${authToken}`;
      const res = await fetch(`/api/products/${encodeURIComponent(productId)}/reviews`, { headers });
      if (!res.ok) return;
      const data = await res.json();
      setReviews(data.reviews || []);
      if (data.summary) setReviewSummary(data.summary);
    } catch {
      // ignore transient error
    } finally {
      setLoadingReviews(false);
    }
  }, [productId, authToken]);

  useEffect(() => {
    void loadReviews();
  }, [loadReviews]);

  useEffect(() => {
    let cancelled = false;
    setNotFound(false);
    setActiveImageIndex(0);

    fetch(`/api/products/${encodeURIComponent(productId)}`)
      .then(async (res) => {
        if (res.status === 404) return null;
        if (!res.ok) throw new Error('Failed to load product');
        return (await res.json()) as {
          product: Product;
          seller: AdminSellerRecord;
          competingOffers?: SellerOfferComparisonItem[];
        };
      })
      .then((resData) => {
        if (cancelled) return;
        if (!resData) {
          setProduct(null);
          setNotFound(true);
          return;
        }
        setProduct(resData.product);
        setFetchedSeller(resData.seller);
        setCompetingOffers(resData.competingOffers || []);
        cacheProducts([resData.product]);
        recordProductView(resData.product);
        setSelectedVariant(resData.product.variants?.[0] ?? 'Standard');
        setSelectedSize(resData.product.sizes?.[0] ?? '');
        setSelectedColor(resData.product.colors?.[0] ?? '');
      })
      .catch(() => {
        if (!cancelled && !cached) setNotFound(true);
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [productId, cacheProducts, recordProductView]);

  // Fetch Related Products from SQLite API
  useEffect(() => {
    if (!product?.category) return;
    let cancelled = false;
    fetch(`/api/products?category=${encodeURIComponent(product.category)}&limit=6`)
      .then((res) => (res.ok ? res.json() : null))
      .then((resData: ProductListResponse | null) => {
        if (cancelled || !resData?.products) return;
        cacheProducts(resData.products);
        setRelated(resData.products.filter((p) => p.id !== product.id).slice(0, 4));
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [product?.category, product?.id, cacheProducts]);

  // Hydrate Recently Viewed
  useEffect(() => {
    const others = recentlyViewedIds.filter((id) => id !== productId).slice(0, 4);
    if (others.length === 0) {
      setRecentProducts([]);
      return;
    }
    let cancelled = false;
    hydrateProductIds(others).then((list) => {
      if (!cancelled) setRecentProducts(list);
    });
    return () => {
      cancelled = true;
    };
  }, [recentlyViewedIds, productId, hydrateProductIds]);

  const seller = useMemo(
    () => fetchedSeller ?? approvedSellers.find((s) => s.id === product?.sellerId) ?? null,
    [fetchedSeller, approvedSellers, product?.sellerId],
  );

  if (loading && !product) {
    return (
      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-10 animate-pulse grid grid-cols-1 lg:grid-cols-12 gap-8">
        <div className="lg:col-span-6 aspect-[4/3] bg-white border border-[#090909]/10" />
        <div className="lg:col-span-6 h-96 bg-white border border-[#090909]/10" />
      </div>
    );
  }

  if (notFound || !product) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-20 text-center space-y-5">
        <h1 className="font-display text-3xl font-semibold text-[#090909]">Offering Unavailable</h1>
        <p className="text-sm text-[#171717]/75">
          The requested SKU could not be found in the ZA-SA E-COMMERCE approved catalog.
        </p>
        <button
          type="button"
          onClick={() => navigate('/products')}
          className="min-h-[44px] px-6 bg-[#090909] text-[#F7F5F0] text-xs font-semibold uppercase tracking-wider cursor-pointer"
        >
          Return to Catalog
        </button>
      </div>
    );
  }

  const gallery =
    product.images && product.images.length > 0 ? product.images : [product.image];
  const displayProduct: Product = {
    ...product,
    image: gallery[activeImageIndex] || product.image,
  };
  const wishlisted = isWishlisted(product.id);
  const compared = isCompared(product.id);
  const effectiveCommissionRate = seller?.effectiveCommissionRate ?? defaultCommissionRate;
  const split = calculateCommissionSplit(product.price * qty, effectiveCommissionRate, 0);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-6 sm:py-10 space-y-12">
      {/* Breadcrumb */}
      <div className="flex items-center gap-2 text-xs text-[#66512D] flex-wrap">
        <button
          type="button"
          onClick={() => navigate('/products')}
          className="inline-flex items-center gap-1 text-[#090909] font-semibold hover:text-[#D4AF67] cursor-pointer"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          <span>Catalog</span>
        </button>
        <span aria-hidden="true">/</span>
        <button
          type="button"
          onClick={() => navigate(`/${product.category}`)}
          className="capitalize hover:text-[#090909] cursor-pointer"
        >
          {product.category.replace('-', ' & ')}
        </button>
        <span aria-hidden="true">/</span>
        <span className="text-[#171717]/75 font-medium truncate max-w-sm">{product.title}</span>
      </div>

      {/* Contiguous Purchase & Media Module */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Left: Sticky Multi-Image Gallery */}
        <div className="lg:col-span-6 lg:sticky lg:top-6 space-y-3">
          <div className="aspect-[4/3] w-full bg-white border border-[#090909]/10 overflow-hidden">
            <ProductVisual
              product={displayProduct}
              mode="detail"
              preferPhoto={viewMode === 'photo'}
            />
          </div>

          {gallery.length > 1 && (
            <div className="grid grid-cols-5 gap-2">
              {gallery.map((imgUrl, idx) => (
                <button
                  key={`${imgUrl}-${idx}`}
                  type="button"
                  onClick={() => {
                    setActiveImageIndex(idx);
                    setViewMode('photo');
                  }}
                  className={`aspect-square border overflow-hidden cursor-pointer ${
                    activeImageIndex === idx && viewMode === 'photo'
                      ? 'border-[#D4AF67] ring-1 ring-[#D4AF67]'
                      : 'border-[#090909]/10 opacity-75 hover:opacity-100'
                  }`}
                >
                  <img
                    src={imgUrl}
                    alt={`${product.title} angle ${idx + 1}`}
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover"
                  />
                </button>
              ))}
            </div>
          )}

          <div className="flex items-center justify-between gap-3 pt-1">
            <div className="flex items-center gap-1 p-1 bg-white border border-[#090909]/10">
              <button
                type="button"
                onClick={() => setViewMode('photo')}
                className={`px-3 py-1.5 text-xs font-semibold cursor-pointer transition-colors ${
                  viewMode === 'photo' ? 'bg-[#090909] text-[#D4AF67]' : 'text-[#171717]/70'
                }`}
              >
                Editorial Photo
              </button>
              <button
                type="button"
                onClick={() => setViewMode('illustration')}
                className={`px-3 py-1.5 text-xs font-semibold cursor-pointer transition-colors ${
                  viewMode === 'illustration' ? 'bg-[#090909] text-[#D4AF67]' : 'text-[#171717]/70'
                }`}
              >
                Studio Spec View
              </button>
            </div>

            <span className="text-xs font-mono text-[#66512D]">
              {product.sku} ·{' '}
              <span
                className={
                  product.listingSource === 'verified_seller' ? 'text-[#090909] font-semibold' : ''
                }
              >
                {product.demoLabel}
              </span>
            </span>
          </div>
        </div>

        {/* Right: Purchase, Provenance & Commission Breakdown */}
        <div className="lg:col-span-6 bg-white border border-[#090909]/10 p-6 sm:p-8 space-y-6">
          <div>
            <div className="flex flex-wrap items-center gap-2 text-xs">
              <span className="font-semibold uppercase tracking-[0.16em] text-[#66512D]">
                {product.brand}
              </span>
              <span aria-hidden="true" className="text-[#090909]/30">·</span>
              <span className="text-[#171717]/70">{product.subcategory}</span>
              <span aria-hidden="true" className="text-[#090909]/30">·</span>
              <span
                className={`font-semibold px-2 py-0.5 border text-[11px] ${
                  product.listingSource === 'verified_seller'
                    ? 'bg-[#090909] text-[#D4AF67] border-[#D4AF67]/50'
                    : 'bg-[#F7F5F0] text-[#66512D] border-[#66512D]/25'
                }`}
              >
                {product.demoLabel}
              </span>
            </div>

            <h1 className="font-display text-2xl sm:text-3xl font-semibold text-[#090909] mt-2 leading-snug">
              {product.title}
            </h1>

            <div className="mt-3 flex flex-wrap items-center gap-3 text-xs tabular-nums">
              {product.reviewCount > 0 ? (
                <>
                  <span className="inline-flex items-center gap-1 font-bold text-[#090909]">
                    <Star className="w-4 h-4 fill-[#D4AF67] text-[#D4AF67]" />
                    {product.rating.toFixed(1)}
                  </span>
                  <span className="text-[#171717]/65">
                    {product.reviewCount} {product.listingSource === 'verified_seller' ? 'verified ratings' : 'demo reviews'}
                  </span>
                </>
              ) : (
                <span className="text-[#66512D] font-semibold">New Listing · No customer reviews yet</span>
              )}
              <span aria-hidden="true" className="text-[#090909]/25">·</span>
              <span className="text-[#090909] font-semibold">
                {product.stock > 0 ? `${product.stock} in stock` : 'Out of Stock'}
              </span>
            </div>
          </div>

          {/* Pricing Block */}
          <div className="pt-4 border-t border-[#090909]/10">
            <div className="flex items-baseline gap-3 tabular-nums">
              <span className="font-mono text-3xl font-bold text-[#090909]">
                {formatINR(product.price)}
              </span>
              {product.mrp > product.price && (
                <span className="font-mono text-base text-[#171717]/40 line-through">
                  {formatINR(product.mrp)}
                </span>
              )}
              {product.discountPercent > 0 && (
                <span className="text-xs font-mono font-bold uppercase tracking-wider text-[#66512D]">
                  Save {product.discountPercent}%
                </span>
              )}
            </div>
            <p className="mt-1 text-xs text-[#171717]/65">
              {product.listingSource === 'verified_seller'
                ? 'Live Verified Seller pricing · Gateway connection pending before live payment.'
                : 'Demo catalog pricing for multi-seller checkout & split simulation.'}
            </p>
          </div>

          <p className="text-sm text-[#171717]/80 leading-relaxed">{product.shortDescription}</p>

          {/* Size Selector */}
          {product.sizes && product.sizes.length > 0 && (
            <div className="space-y-2.5">
              <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-[#66512D]">
                Select Size ({selectedSize || product.sizes[0]})
              </p>
              <div className="flex flex-wrap gap-2">
                {product.sizes.map((sz) => (
                  <button
                    key={sz}
                    type="button"
                    onClick={() => setSelectedSize(sz)}
                    className={`min-h-[38px] min-w-[44px] px-3 py-1.5 text-xs font-mono font-semibold border transition-colors cursor-pointer ${
                      selectedSize === sz
                        ? 'bg-[#090909] text-[#D4AF67] border-[#090909]'
                        : 'bg-[#F7F5F0] text-[#090909] border-[#090909]/15 hover:border-[#D4AF67]'
                    }`}
                  >
                    {sz}
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Colour Selector */}
          {product.colors && product.colors.length > 0 && (
            <div className="space-y-2.5">
              <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-[#66512D]">
                Select Colour ({selectedColor || product.colors[0]})
              </p>
              <div className="flex flex-wrap gap-2">
                {product.colors.map((clr) => (
                  <button
                    key={clr}
                    type="button"
                    onClick={() => setSelectedColor(clr)}
                    className={`min-h-[38px] px-3.5 py-1.5 text-xs font-semibold border transition-colors cursor-pointer ${
                      selectedColor === clr
                        ? 'bg-[#090909] text-[#D4AF67] border-[#090909]'
                        : 'bg-[#F7F5F0] text-[#090909] border-[#090909]/15 hover:border-[#D4AF67]'
                    }`}
                  >
                    {clr}
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Variant Selector */}
          {(!product.sizes?.length && !product.colors?.length) || (product.variants.length > 1 && product.variants[0] !== 'Standard') ? (
            <div className="space-y-2.5">
              <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-[#66512D]">
                Select Edition / Variant
              </p>
              <div className="flex flex-wrap gap-2">
                {product.variants.map((variant) => (
                  <button
                    key={variant}
                    type="button"
                    onClick={() => setSelectedVariant(variant)}
                    className={`min-h-[40px] px-4 py-2 text-xs font-semibold border transition-colors cursor-pointer ${
                      selectedVariant === variant
                        ? 'bg-[#090909] text-[#D4AF67] border-[#090909]'
                        : 'bg-[#F7F5F0] text-[#090909] border-[#090909]/15 hover:border-[#D4AF67]'
                    }`}
                  >
                    {variant}
                  </button>
                ))}
              </div>
            </div>
          ) : null}

          {/* Quantity & Actions */}
          <div className="flex flex-wrap items-center gap-3 pt-2">
            <div className="flex items-center border border-[#090909]/20 h-12 bg-[#F7F5F0]">
              <button
                type="button"
                disabled={product.stock <= 0 || qty <= 1}
                onClick={() => setQty((q) => Math.max(1, q - 1))}
                aria-label="Decrease quantity"
                className="w-11 h-full flex items-center justify-center text-lg font-semibold text-[#090909] disabled:opacity-40 cursor-pointer"
              >
                -
              </button>
              <span className="w-9 text-center font-mono text-sm font-bold tabular-nums">
                {product.stock <= 0 ? 0 : Math.min(qty, product.stock)}
              </span>
              <button
                type="button"
                disabled={product.stock <= 0 || qty >= Math.min(20, product.stock)}
                onClick={() => setQty((q) => Math.min(20, Math.min(product.stock, q + 1)))}
                aria-label="Increase quantity"
                className="w-11 h-full flex items-center justify-center text-lg font-semibold text-[#090909] disabled:opacity-40 cursor-pointer"
              >
                +
              </button>
            </div>

            <button
              type="button"
              disabled={product.stock <= 0}
              onClick={() => {
                const variantChoice =
                  [selectedSize, selectedColor].filter(Boolean).join(' · ') || selectedVariant;
                addToCart(product, variantChoice, Math.min(qty, product.stock));
              }}
              className="flex-1 min-w-[170px] h-12 px-5 bg-[#090909] hover:bg-[#171717] text-[#F7F5F0] disabled:opacity-45 disabled:pointer-events-none border border-[#D4AF67]/40 text-xs font-semibold uppercase tracking-[0.16em] inline-flex items-center justify-center gap-2 transition-colors cursor-pointer"
            >
              <ShoppingBag className="w-4 h-4 text-[#D4AF67]" />
              <span>{product.stock <= 0 ? 'Out of Stock' : 'Add to Bag'}</span>
            </button>

            <button
              type="button"
              onClick={() => toggleWishlist(product)}
              aria-label="Toggle wishlist"
              className={`h-12 px-4 border text-xs font-semibold inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer ${
                wishlisted
                  ? 'bg-[#D4AF67] text-[#090909] border-[#D4AF67]'
                  : 'bg-white text-[#090909] border-[#090909]/20 hover:border-[#D4AF67]'
              }`}
            >
              <Heart className={`w-4 h-4 ${wishlisted ? 'fill-current' : ''}`} />
              <span className="hidden sm:inline">{wishlisted ? 'Saved' : 'Save'}</span>
            </button>

            <button
              type="button"
              onClick={() => toggleCompare(product)}
              aria-label="Toggle product comparison"
              className={`h-12 px-4 border text-xs font-semibold inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer ${
                compared
                  ? 'bg-[#090909] text-[#D4AF67] border-[#090909]'
                  : 'bg-white text-[#090909] border-[#090909]/20 hover:border-[#D4AF67]'
              }`}
            >
              <ArrowLeftRight className="w-4 h-4" />
              <span className="hidden sm:inline">{compared ? 'Compared' : 'Compare'}</span>
            </button>
          </div>

          {/* Seller & Dual Delivery Attribution */}
          <div className="bg-[#F7F5F0] border border-[#090909]/10 p-4 space-y-3">
            <div className="flex items-start gap-3">
              <Truck className="w-4 h-4 text-[#66512D] mt-0.5 shrink-0" />
              <div className="text-sm">
                <p className="font-semibold text-[#090909]">{product.deliveryEstimate}</p>
                <p className="text-xs text-[#171717]/70 mt-0.5">
                  {product.fulfillmentMode === 'zasa_managed'
                    ? 'Dispatched from climate-controlled ZA-SA Managed Fulfillment Hubs.'
                    : 'Packed and shipped directly from the approved merchant warehouse.'}
                </p>
              </div>
            </div>

            <div className="flex items-start gap-3 pt-3 border-t border-[#090909]/10">
              <Store className="w-4 h-4 text-[#66512D] mt-0.5 shrink-0" />
              <div className="text-sm flex-1">
                <p className="font-semibold text-[#090909]">
                  Maison / Merchant: {product.sellerName}
                </p>
                <p className="text-xs text-[#171717]/70 mt-0.5 tabular-nums">
                  {seller?.city ?? 'India'} · Rating {seller?.rating?.toFixed(1) ?? '4.8'} ·{' '}
                  {seller?.approvalStatus === 'approved' ? 'Admin Approved Partner' : 'Pending Approval'}
                </p>
              </div>
            </div>
          </div>

          {/* Highlights */}
          <div className="space-y-2">
            <h2 className="text-[11px] font-semibold uppercase tracking-[0.16em] text-[#66512D]">
              Key Highlights
            </h2>
            <ul className="space-y-1.5 text-sm text-[#171717]/85">
              {product.highlights.map((h) => (
                <li key={h} className="flex items-center gap-2">
                  <Check className="w-4 h-4 text-[#66512D] shrink-0" />
                  <span>{h}</span>
                </li>
              ))}
            </ul>
          </div>

          {/* Transparent 10% Commission Preview */}
          <div className="pt-4 border-t border-[#090909]/10 space-y-2.5">
            <div className="flex items-center gap-2 text-xs font-semibold text-[#090909]">
              <ShieldCheck className="w-4 h-4 text-[#66512D]" />
              <span>
                Marketplace Commission Split ({Math.round(effectiveCommissionRate * 100)}% Platform Rate · Qty {qty})
              </span>
            </div>
            <div className="grid grid-cols-3 gap-2 text-xs bg-[#F7F5F0] p-3.5 border border-[#090909]/10 tabular-nums font-mono">
              <div>
                <p className="text-[#66512D] font-sans text-[11px]">Gross Line</p>
                <p className="font-bold text-[#090909] mt-0.5">{formatINR(product.price * qty)}</p>
              </div>
              <div>
                <p className="text-[#66512D] font-sans text-[11px]">ZA-SA Fee</p>
                <p className="font-bold text-[#66512D] mt-0.5">{formatINR(split.platformCommission)}</p>
              </div>
              <div>
                <p className="text-[#66512D] font-sans text-[11px]">Seller Net</p>
                <p className="font-bold text-[#090909] mt-0.5">{formatINR(split.netSellerPayout)}</p>
              </div>
            </div>
          </div>

          {/* Specifications Table */}
          <div className="pt-2">
            <h2 className="text-[11px] font-semibold uppercase tracking-[0.16em] text-[#66512D] mb-2.5">
              Technical Specifications
            </h2>
            <dl className="divide-y divide-[#090909]/10 border border-[#090909]/10 text-xs sm:text-sm">
              {product.specs.map((spec) => (
                <div key={spec.label} className="grid grid-cols-3 px-4 py-2.5 bg-white">
                  <dt className="text-[#66512D] font-medium">{spec.label}</dt>
                  <dd className="col-span-2 text-[#090909] font-medium">{spec.value}</dd>
                </div>
              ))}
            </dl>
          </div>

          {/* Multi-Seller Comparison Table */}
          {competingOffers.length > 0 && (
            <div className="pt-4 border-t border-[#090909]/10 space-y-2.5">
              <div className="flex items-center justify-between">
                <h2 className="text-[11px] font-semibold uppercase tracking-[0.16em] text-[#66512D]">
                  Seller Price &amp; Delivery Comparison ({competingOffers.length} Other Offer{competingOffers.length > 1 ? 's' : ''})
                </h2>
              </div>
              <div className="divide-y divide-[#090909]/10 border border-[#090909]/10 text-xs bg-[#F7F5F0]/50">
                {competingOffers.map((offer) => (
                  <div key={offer.productId} className="p-3 flex items-center justify-between gap-3">
                    <div className="min-w-0">
                      <p className="font-semibold text-[#090909] truncate">
                        {offer.sellerName} · {offer.sellerCity}
                      </p>
                      <p className="text-[11px] text-[#66512D] tabular-nums">
                        {offer.fulfillmentMode === 'zasa_managed' ? 'ZA-SA Managed' : 'Seller Direct'} ·{' '}
                        {offer.deliveryEstimate} · {offer.stock} left
                      </p>
                    </div>
                    <div className="text-right shrink-0 flex items-center gap-3">
                      <span className="font-mono font-bold text-[#090909] tabular-nums">
                        {formatINR(offer.price)}
                      </span>
                      <button
                        type="button"
                        onClick={() => navigate(`/product/${offer.productId}`)}
                        className="px-2.5 py-1.5 bg-[#090909] text-[#D4AF67] text-[11px] font-semibold cursor-pointer"
                      >
                        View Offer
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Verified Customer Reviews & Ratings */}
      <section className="space-y-6 pt-6 border-t border-[#090909]/10">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-[#66512D]">
              Client Feedback &amp; Provenance
            </p>
            <h2 className="font-display text-2xl sm:text-3xl font-semibold text-[#090909] mt-0.5">
              Customer Reviews &amp; Verified Ratings
            </h2>
          </div>
          <span className="text-xs text-[#66512D] tabular-nums">
            {reviewSummary.totalApproved > 0
              ? `${reviewSummary.average.toFixed(1)} / 5.0 · ${reviewSummary.totalApproved} published · ${reviewSummary.verifiedCount} verified purchase(s)`
              : `${product.rating.toFixed(1)} catalog baseline · Be the first to publish a review`}
          </span>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Summary & Composer */}
          <div className="lg:col-span-5 space-y-5">
            <div className="bg-white border border-[#090909]/10 p-6 space-y-4">
              <div className="flex items-baseline gap-3 tabular-nums">
                <span className="font-mono text-4xl font-bold text-[#090909]">
                  {reviewSummary.totalApproved > 0 ? reviewSummary.average.toFixed(1) : product.rating.toFixed(1)}
                </span>
                <div className="text-xs text-[#66512D]">
                  <p className="font-semibold text-[#090909] inline-flex items-center gap-1">
                    <Star className="w-3.5 h-3.5 fill-[#D4AF67] text-[#D4AF67]" />
                    <span>{reviewSummary.totalApproved} Client Reviews</span>
                  </p>
                  <p>{reviewSummary.verifiedCount} verified from recorded orders</p>
                </div>
              </div>

              <div className="space-y-2 text-xs tabular-nums pt-2 border-t border-[#090909]/10">
                {[5, 4, 3, 2, 1].map((starVal) => {
                  const count = reviewSummary.distribution?.[starVal] ?? 0;
                  const pct =
                    reviewSummary.totalApproved > 0
                      ? Math.round((count / reviewSummary.totalApproved) * 100)
                      : 0;
                  return (
                    <div key={starVal} className="flex items-center gap-2.5">
                      <span className="w-10 font-mono font-semibold text-[#090909]">{starVal} ★</span>
                      <div className="flex-1 h-2 bg-[#F7F5F0] border border-[#090909]/10 overflow-hidden">
                        <div className="h-full bg-[#090909]" style={{ width: `${pct}%` }} />
                      </div>
                      <span className="w-8 text-right font-mono text-[#66512D]">{count}</span>
                    </div>
                  );
                })}
              </div>
            </div>

            {user && authToken ? (
              <form
                onSubmit={async (e) => {
                  e.preventDefault();
                  setSubmittingReview(true);
                  try {
                    const url = editingReviewId
                      ? `/api/reviews/${encodeURIComponent(editingReviewId)}`
                      : `/api/products/${encodeURIComponent(product.id)}/reviews`;
                    const res = await fetch(url, {
                      method: editingReviewId ? 'PATCH' : 'POST',
                      headers: {
                        'Content-Type': 'application/json',
                        Authorization: `Bearer ${authToken}`,
                      },
                      body: JSON.stringify({
                        rating: reviewRating,
                        title: reviewTitle.trim(),
                        comment: reviewComment.trim(),
                      }),
                    });
                    const data = await res.json();
                    if (!res.ok) throw new Error(data?.error || 'Could not submit review.');
                    setReviewTitle('');
                    setReviewComment('');
                    setReviewRating(5);
                    setEditingReviewId(null);
                    await loadReviews();
                    showToast(
                      data?.review?.moderationStatus === 'pending'
                        ? 'Review submitted and queued for Super Admin moderation.'
                        : editingReviewId
                          ? 'Review updated.'
                          : 'Thank you — your review is live.',
                      'success',
                    );
                  } catch (err) {
                    showToast(err instanceof Error ? err.message : 'Review submission failed', 'error');
                  } finally {
                    setSubmittingReview(false);
                  }
                }}
                className="bg-white border border-[#090909]/10 p-6 space-y-4 text-xs"
              >
                <div className="flex items-center justify-between gap-2">
                  <h3 className="font-display text-lg font-semibold text-[#090909]">
                    {editingReviewId ? 'Edit Your Review' : 'Write a Client Review'}
                  </h3>
                  {editingReviewId && (
                    <button
                      type="button"
                      onClick={() => {
                        setEditingReviewId(null);
                        setReviewTitle('');
                        setReviewComment('');
                        setReviewRating(5);
                      }}
                      className="text-xs font-semibold text-[#66512D] underline cursor-pointer"
                    >
                      Cancel Edit
                    </button>
                  )}
                </div>

                <div>
                  <span className="block font-semibold text-[#090909] mb-1.5">Your Rating</span>
                  <div className="flex items-center gap-1.5">
                    {[1, 2, 3, 4, 5].map((s) => (
                      <button
                        key={s}
                        type="button"
                        onClick={() => setReviewRating(s)}
                        aria-label={`Rate ${s} stars`}
                        className={`w-9 h-9 border flex items-center justify-center cursor-pointer ${
                          s <= reviewRating
                            ? 'bg-[#090909] text-[#D4AF67] border-[#090909]'
                            : 'bg-[#F7F5F0] text-[#66512D] border-[#090909]/15'
                        }`}
                      >
                        <Star className={`w-4 h-4 ${s <= reviewRating ? 'fill-current' : ''}`} />
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <label className="block font-semibold text-[#090909] mb-1">Review Headline</label>
                  <input
                    type="text"
                    required
                    minLength={3}
                    maxLength={120}
                    value={reviewTitle}
                    onChange={(e) => setReviewTitle(e.target.value)}
                    placeholder="Craftsmanship, finish & delivery experience"
                    className="w-full h-10 px-3 bg-[#F7F5F0] border border-[#090909]/15 text-sm text-[#090909]"
                  />
                </div>

                <div>
                  <label className="block font-semibold text-[#090909] mb-1">Detailed Review</label>
                  <textarea
                    rows={3}
                    required
                    minLength={5}
                    maxLength={1500}
                    value={reviewComment}
                    onChange={(e) => setReviewComment(e.target.value)}
                    placeholder="Share material quality, sizing accuracy, packaging, or delivery notes..."
                    className="w-full p-3 bg-[#F7F5F0] border border-[#090909]/15 text-sm text-[#090909]"
                  />
                </div>

                <p className="text-[11px] text-[#66512D]">
                  Verified Purchase status is computed strictly server-side from your recorded orders. Only your first name and last initial appear publicly.
                </p>

                <button
                  type="submit"
                  disabled={submittingReview}
                  className="w-full min-h-[42px] bg-[#090909] hover:bg-[#171717] disabled:opacity-50 text-[#D4AF67] text-xs font-semibold uppercase tracking-[0.14em] cursor-pointer"
                >
                  {submittingReview
                    ? 'Saving Review...'
                    : editingReviewId
                      ? 'Save Updated Review'
                      : 'Publish Client Review'}
                </button>
              </form>
            ) : (
              <div className="bg-[#090909] text-[#F7F5F0] border border-[#D4AF67]/35 p-6 space-y-3 text-xs">
                <p className="font-display text-lg font-semibold text-[#D4AF67]">
                  Share Your Experience
                </p>
                <p className="text-[#F5F5F5]/80 leading-relaxed">
                  Sign in with your client account to publish a review. Confirmed buyers automatically receive a server-verified Verified Purchase designation.
                </p>
                <button
                  type="button"
                  onClick={() => navigate('/login')}
                  className="min-h-[40px] px-5 bg-[#D4AF67] hover:bg-[#F7F5F0] text-[#090909] font-semibold uppercase tracking-wider cursor-pointer"
                >
                  Sign In to Write a Review
                </button>
              </div>
            )}
          </div>

          {/* Reviews Feed */}
          <div className="lg:col-span-7 bg-white border border-[#090909]/10 divide-y divide-[#090909]/10">
            {loadingReviews ? (
              <div className="p-8 text-center text-xs text-[#66512D]">Loading verified customer reviews...</div>
            ) : reviews.length === 0 ? (
              <div className="p-10 text-center space-y-2">
                <p className="font-display text-lg font-semibold text-[#090909]">No Client Reviews Yet</p>
                <p className="text-xs text-[#66512D]">
                  Be the first verified client to review this piece.
                </p>
              </div>
            ) : (
              reviews.map((rev) => (
                <article key={rev.id} className="p-5 space-y-2.5 text-xs">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-2 text-[#66512D]">
                      <span className="font-mono font-bold text-[#090909] inline-flex items-center gap-1">
                        <Star className="w-3.5 h-3.5 fill-[#D4AF67] text-[#D4AF67]" />
                        {rev.rating}.0
                      </span>
                      <span aria-hidden="true">·</span>
                      <span className="font-semibold text-[#090909]">{rev.authorName}</span>
                      {rev.verifiedPurchase && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span className="font-semibold text-[#090909] inline-flex items-center gap-1">
                            <ShieldCheck className="w-3.5 h-3.5 text-[#66512D]" />
                            Verified Purchase
                          </span>
                        </>
                      )}
                      {rev.moderationStatus !== 'approved' && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span className="font-semibold text-amber-800 capitalize">
                            Moderation: {rev.moderationStatus}
                          </span>
                        </>
                      )}
                    </div>

                    <span className="font-mono text-[11px] text-[#66512D]">
                      {new Date(rev.createdAt).toLocaleDateString()}
                    </span>
                  </div>

                  <h3 className="text-sm font-semibold text-[#090909]">{rev.title}</h3>
                  <p className="text-[#171717]/80 leading-relaxed text-sm">{rev.comment}</p>

                  {rev.moderationNote && rev.isOwnReview && (
                    <p className="text-[11px] text-[#66512D]">Moderator Note: {rev.moderationNote}</p>
                  )}

                  {rev.isOwnReview && (
                    <div className="pt-1 flex items-center gap-3">
                      <button
                        type="button"
                        onClick={() => {
                          setEditingReviewId(rev.id);
                          setReviewRating(rev.rating);
                          setReviewTitle(rev.title);
                          setReviewComment(rev.comment);
                        }}
                        className="inline-flex items-center gap-1 text-xs font-semibold text-[#090909] hover:text-[#66512D] cursor-pointer"
                      >
                        <Edit3 className="w-3.5 h-3.5" />
                        <span>Edit</span>
                      </button>
                      <button
                        type="button"
                        onClick={async () => {
                          if (!authToken) return;
                          const res = await fetch(`/api/reviews/${encodeURIComponent(rev.id)}`, {
                            method: 'DELETE',
                            headers: { Authorization: `Bearer ${authToken}` },
                          });
                          if (res.ok) {
                            showToast('Review deleted', 'info');
                            if (editingReviewId === rev.id) setEditingReviewId(null);
                            await loadReviews();
                          }
                        }}
                        className="inline-flex items-center gap-1 text-xs font-semibold text-red-700 hover:text-red-900 cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                        <span>Delete</span>
                      </button>
                    </div>
                  )}
                </article>
              ))
            )}
          </div>
        </div>
      </section>

      {/* Related Products */}
      {related.length > 0 && (
        <section className="space-y-5 pt-4 border-t border-[#090909]/10">
          <div className="flex items-end justify-between">
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-[#66512D]">
                Complementary Selections
              </p>
              <h2 className="font-display text-2xl sm:text-3xl font-semibold text-[#090909] mt-0.5">
                More in {product.category.replace('-', ' & ')}
              </h2>
            </div>
            <button
              type="button"
              onClick={() => navigate(`/${product.category}`)}
              className="text-xs font-semibold uppercase tracking-wider text-[#090909] hover:text-[#66512D] cursor-pointer"
            >
              View All →
            </button>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {related.map((item) => (
              <ProductCard key={item.id} product={item} preferPhoto />
            ))}
          </div>
        </section>
      )}

      {/* Recently Viewed Strip */}
      {recentProducts.length > 0 && (
        <section className="space-y-5 pt-4 border-t border-[#090909]/10">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-[#66512D]">
              Personal Archive
            </p>
            <h2 className="font-display text-2xl font-semibold text-[#090909] mt-0.5">
              Recently Viewed Pieces
            </h2>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {recentProducts.map((item) => (
              <ProductCard key={item.id} product={item} />
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
