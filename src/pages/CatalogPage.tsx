import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ArrowLeftRight,
  ArrowRight,
  Check,
  Filter,
  RotateCcw,
  Search,
  SlidersHorizontal,
  Sparkles,
  Store,
  X,
} from 'lucide-react';
import { ProductCard } from '../components/ProductCard.tsx';
import { useStore } from '../context/StoreContext.tsx';
import {
  BUDGET_PRICE_TIERS,
  CategorySlug,
  formatINR,
  FulfillmentMode,
  ListingSource,
  ProductListResponse,
} from '../shared/marketplace.ts';

interface CatalogPageProps {
  fixedCategory?: CategorySlug | string;
  directoryMode?: boolean;
}

type CollectionFilter = 'all' | 'trending' | 'best_seller' | 'new_arrival' | 'exclusive_deal' | 'daily_deal';
type SortOption =
  | 'featured'
  | 'bestselling'
  | 'price-asc'
  | 'price-desc'
  | 'rating'
  | 'discount'
  | 'newest';

function readSearchParams(searchStr: string) {
  const sp = new URLSearchParams(searchStr);
  const rawCollection = sp.get('collection');
  const dailyDeal = sp.get('dailyDeal') === 'true' || sp.get('dailyDeal') === '1';
  return {
    search: sp.get('search') || '',
    brand: sp.get('brand') || 'all',
    subcategory: sp.get('subcategory') || 'all',
    size: sp.get('size') || 'all',
    color: sp.get('color') || 'all',
    listingSource: (sp.get('listingSource') as ListingSource | 'all') || 'all',
    fulfillmentMode: (sp.get('fulfillmentMode') as FulfillmentMode | 'all') || 'all',
    collection: ((dailyDeal ? 'daily_deal' : rawCollection) as CollectionFilter) || 'all',
    minRating: Number(sp.get('minRating')) || 0,
    maxPrice: Number(sp.get('maxPrice')) || 0,
    inStockOnly: sp.get('inStock') === 'true' || sp.get('inStock') === '1',
    sort: (sp.get('sort') as SortOption) || 'featured',
    page: Math.max(1, Number(sp.get('page')) || 1),
  };
}

export function CatalogPage({ fixedCategory, directoryMode = false }: CatalogPageProps) {
  const {
    navigate,
    currentSearch,
    setSearchQuery,
    categories,
    cacheProducts,
    compareIds,
    findProductById,
    setCompareModalOpen,
    clearCompare,
    totalApprovedProducts,
  } = useStore();

  const initialParams = useMemo(() => readSearchParams(currentSearch), [currentSearch]);

  const [selectedCategory, setSelectedCategory] = useState<string>(fixedCategory ?? 'all');
  const [selectedSubcategory, setSelectedSubcategory] = useState<string>(initialParams.subcategory);
  const [selectedBrand, setSelectedBrand] = useState<string>(initialParams.brand);
  const [selectedSize, setSelectedSize] = useState<string>(initialParams.size);
  const [selectedColor, setSelectedColor] = useState<string>(initialParams.color);
  const [listingSource, setListingSource] = useState<ListingSource | 'all'>(initialParams.listingSource);
  const [fulfillmentFilter, setFulfillmentFilter] = useState<FulfillmentMode | 'all'>(initialParams.fulfillmentMode);
  const [collection, setCollection] = useState<CollectionFilter>(initialParams.collection);
  const [minRating, setMinRating] = useState<number>(initialParams.minRating);
  const [maxPrice, setMaxPrice] = useState<number>(initialParams.maxPrice);
  const [inStockOnly, setInStockOnly] = useState<boolean>(initialParams.inStockOnly);
  const [sortBy, setSortBy] = useState<SortOption>(initialParams.sort);
  const [page, setPage] = useState<number>(initialParams.page);
  const [localSearch, setLocalSearch] = useState<string>(initialParams.search);
  const [showFiltersMobile, setShowFiltersMobile] = useState(false);

  const [data, setData] = useState<ProductListResponse | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  const [reloadNonce, setReloadNonce] = useState(0);

  // Sync URL query params when user arrives via deep link or header search
  useEffect(() => {
    const p = readSearchParams(currentSearch);
    setLocalSearch(p.search);
    setSearchQuery(p.search);
    setSelectedBrand(p.brand);
    setSelectedSubcategory(p.subcategory);
    setSelectedSize(p.size);
    setSelectedColor(p.color);
    setListingSource(p.listingSource);
    setFulfillmentFilter(p.fulfillmentMode);
    setCollection(p.collection);
    setMinRating(p.minRating);
    setMaxPrice(p.maxPrice);
    setInStockOnly(p.inStockOnly);
    setSortBy(p.sort);
    setPage(p.page);
  }, [currentSearch, setSearchQuery]);

  useEffect(() => {
    if (fixedCategory) {
      setSelectedCategory(fixedCategory);
    }
  }, [fixedCategory]);

  const activeCategory = fixedCategory ?? selectedCategory;
  const categoryMeta = useMemo(
    () => categories.find((c) => c.slug === activeCategory),
    [categories, activeCategory],
  );

  // Fetch paginated SQLite results (or directory facet counts)
  useEffect(() => {
    const controller = new AbortController();
    setLoading(true);
    setError(null);

    const qs = new URLSearchParams();
    if (!directoryMode && activeCategory && activeCategory !== 'all') qs.set('category', activeCategory);
    if (!directoryMode && selectedSubcategory !== 'all') qs.set('subcategory', selectedSubcategory);
    if (!directoryMode && selectedBrand !== 'all') qs.set('brand', selectedBrand);
    if (!directoryMode && selectedSize !== 'all') qs.set('size', selectedSize);
    if (!directoryMode && selectedColor !== 'all') qs.set('color', selectedColor);
    if (!directoryMode && listingSource !== 'all') qs.set('listingSource', listingSource);
    if (!directoryMode && fulfillmentFilter !== 'all') qs.set('fulfillmentMode', fulfillmentFilter);
    if (!directoryMode && collection !== 'all') qs.set('collection', collection);
    if (!directoryMode && minRating > 0) qs.set('minRating', String(minRating));
    if (!directoryMode && maxPrice > 0) qs.set('maxPrice', String(maxPrice));
    if (!directoryMode && inStockOnly) qs.set('inStock', 'true');
    if (!directoryMode && localSearch.trim()) qs.set('search', localSearch.trim());
    if (!directoryMode && sortBy) qs.set('sort', sortBy);
    qs.set('page', directoryMode ? '1' : String(page));
    qs.set('limit', directoryMode ? '1' : '24');

    fetch(`/api/products?${qs.toString()}`, { signal: controller.signal })
      .then(async (res) => {
        const body = await res.json();
        if (!res.ok) throw new Error(body?.error || 'Could not load luxury catalog.');
        return body as ProductListResponse;
      })
      .then((resData) => {
        setData(resData);
        if (resData.products.length > 0) {
          cacheProducts(resData.products);
        }
      })
      .catch((err) => {
        if (err instanceof DOMException && err.name === 'AbortError') return;
        setError(err instanceof Error ? err.message : 'Catalog request failed.');
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });

    return () => controller.abort();
  }, [
    directoryMode,
    activeCategory,
    selectedSubcategory,
    selectedBrand,
    selectedSize,
    selectedColor,
    listingSource,
    fulfillmentFilter,
    collection,
    minRating,
    maxPrice,
    inStockOnly,
    localSearch,
    sortBy,
    page,
    reloadNonce,
    cacheProducts,
  ]);

  const resetAllFilters = useCallback(() => {
    setLocalSearch('');
    setSearchQuery('');
    if (!fixedCategory) setSelectedCategory('all');
    setSelectedSubcategory('all');
    setSelectedBrand('all');
    setSelectedSize('all');
    setSelectedColor('all');
    setListingSource('all');
    setFulfillmentFilter('all');
    setCollection('all');
    setMinRating(0);
    setMaxPrice(0);
    setInStockOnly(false);
    setSortBy('featured');
    setPage(1);
    if (fixedCategory) navigate(`/${fixedCategory}`);
    else navigate('/products');
  }, [fixedCategory, navigate, setSearchQuery]);

  const comparedItems = useMemo(
    () => compareIds.map((id) => findProductById(id)).filter((p): p is NonNullable<typeof p> => Boolean(p)),
    [compareIds, findProductById],
  );

  // Directory View (/categories)
  if (directoryMode) {
    const counts = data?.facets?.categoryCounts ?? {};
    return (
      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-10 space-y-10">
        <div className="border-b border-[#090909]/10 pb-6 flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-[0.22em] text-[#66512D]">
              ZA-SA E-COMMERCE Directory
            </p>
            <h1 className="font-display text-3xl sm:text-5xl font-semibold text-[#090909] mt-2">
              {categories.length} Curated Departments
            </h1>
            <p className="text-sm sm:text-base text-[#171717]/75 mt-2 max-w-2xl">
              Explore {totalApprovedProducts.toLocaleString('en-IN')} approved listings spanning verified seller inventory and clearly labeled luxury demo merchandise.
            </p>
          </div>
          <button
            type="button"
            onClick={() => navigate('/products?listingSource=verified_seller')}
            className="min-h-[44px] px-5 bg-[#090909] hover:bg-[#171717] text-[#F7F5F0] border border-[#D4AF67]/40 text-xs font-semibold uppercase tracking-[0.14em] inline-flex items-center gap-2 cursor-pointer self-start"
          >
            <Store className="w-4 h-4 text-[#D4AF67]" />
            <span>Verified Seller Edit ({data?.facets?.sourceCounts?.verified_seller ?? 12})</span>
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {categories.map((cat) => {
            const catCount = counts[cat.slug] ?? 0;
            return (
              <div
                key={cat.slug}
                className="bg-white border border-[#090909]/10 flex flex-col justify-between group hover:border-[#D4AF67] transition-colors"
              >
                <div>
                  <div className="aspect-[4/3] w-full bg-[#171717] relative overflow-hidden">
                    <img
                      src={cat.image}
                      alt={cat.name}
                      loading="lazy"
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-700"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-[#090909]/85 via-[#090909]/25 to-transparent" />
                    <div className="absolute bottom-4 left-5 right-5 text-[#F7F5F0]">
                      <p className="text-[11px] font-mono tracking-wider uppercase text-[#D4AF67]">
                        {catCount > 0 ? `${catCount} Approved SKUs` : 'Curated Collection'}
                      </p>
                      <h2 className="font-display text-2xl font-semibold mt-0.5">{cat.name}</h2>
                    </div>
                  </div>
                  <div className="p-6">
                    <p className="text-sm text-[#171717]/75 leading-relaxed">{cat.description}</p>
                    <div className="mt-4 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-[#66512D]">
                      {cat.featuredSubcategories.map((sub, i) => (
                        <React.Fragment key={sub}>
                          <button
                            type="button"
                            onClick={() =>
                              navigate(`/products?category=${encodeURIComponent(cat.slug)}&subcategory=${encodeURIComponent(sub)}`)
                            }
                            className="hover:text-[#090909] hover:underline font-medium cursor-pointer"
                          >
                            {sub}
                          </button>
                          {i < cat.featuredSubcategories.length - 1 && <span aria-hidden="true">·</span>}
                        </React.Fragment>
                      ))}
                    </div>
                  </div>
                </div>

                <div className="px-6 pb-6">
                  <button
                    type="button"
                    onClick={() => navigate(`/${cat.slug}`)}
                    className="w-full min-h-[44px] bg-[#090909] hover:bg-[#171717] text-[#F7F5F0] text-xs font-semibold uppercase tracking-[0.14em] inline-flex items-center justify-center gap-2 transition-colors cursor-pointer"
                  >
                    <span>Explore {cat.shortName}</span>
                    <ArrowRight className="w-4 h-4 text-[#D4AF67]" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    );
  }

  const totalCount = data?.total ?? 0;
  const totalPages = data?.totalPages ?? 1;
  const products = data?.products ?? [];
  const facets = data?.facets;

  // Compute pagination window
  const pageNumbers = useMemo(() => {
    const pages: number[] = [];
    const start = Math.max(1, page - 2);
    const end = Math.min(totalPages, start + 4);
    for (let i = start; i <= end; i++) pages.push(i);
    return pages;
  }, [page, totalPages]);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-6 sm:py-10 space-y-8 pb-24">
      {/* Department Hero or Marketplace Catalog Header */}
      {categoryMeta ? (
        <section className="bg-[#090909] text-[#F7F5F0] border border-[#D4AF67]/25 grid grid-cols-1 md:grid-cols-12 items-stretch overflow-hidden">
          <div className="md:col-span-7 p-7 sm:p-10 flex flex-col justify-center space-y-3">
            <p className="text-[11px] font-semibold uppercase tracking-[0.22em] text-[#D4AF67]">
              ZA-SA Luxury Department ·{' '}
              {facets?.categoryCounts?.[categoryMeta.slug] ?? totalCount} Curated Listings
            </p>
            <h1 className="font-display text-3xl sm:text-5xl font-semibold leading-tight">
              {categoryMeta.name}
            </h1>
            <p className="text-sm sm:text-base text-[#F5F5F5]/80 leading-relaxed max-w-xl">
              {categoryMeta.description}
            </p>
          </div>
          <div className="md:col-span-5 relative min-h-[210px] bg-[#171717]">
            <img
              src={categoryMeta.image}
              alt={categoryMeta.name}
              referrerPolicy="no-referrer"
              className="w-full h-full object-cover"
            />
            <div className="hidden md:block absolute inset-0 bg-gradient-to-r from-[#090909] via-transparent to-transparent" />
          </div>
        </section>
      ) : (
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-[#090909]/10 pb-6">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-[0.22em] text-[#66512D]">
              International Multi-Vendor Catalog
            </p>
            <h1 className="font-display text-3xl sm:text-4xl font-semibold text-[#090909] mt-1">
              {collection === 'daily_deal'
                ? 'Daily Deals & Price Drops'
                : collection === 'best_seller'
                  ? 'Best Sellers Archive'
                  : collection === 'new_arrival'
                    ? 'New Arrivals'
                    : collection === 'exclusive_deal'
                      ? 'Private Atelier Offers'
                      : listingSource === 'verified_seller'
                        ? 'Verified Seller Inventory'
                        : maxPrice > 0
                          ? `Budget Shopping · Under ${formatINR(maxPrice)}`
                          : 'Complete Marketplace Catalog'}
            </h1>
            <p className="text-sm text-[#171717]/75 mt-1.5 tabular-nums">
              {loading
                ? 'Loading database catalog...'
                : `Showing page ${page} of ${totalPages} (${totalCount.toLocaleString('en-IN')} matching SKUs)`}
            </p>
          </div>

          <button
            type="button"
            onClick={() => setShowFiltersMobile((v) => !v)}
            className="lg:hidden min-h-[44px] px-4 bg-white border border-[#090909]/15 text-xs font-semibold uppercase tracking-wider inline-flex items-center justify-center gap-2 cursor-pointer"
          >
            <SlidersHorizontal className="w-4 h-4 text-[#66512D]" />
            <span>{showFiltersMobile ? 'Hide Filters' : 'Filters & Sort'}</span>
          </button>
        </div>
      )}

      {/* Collection & Department Quick Bar */}
      <div className="bg-white border border-[#090909]/10 p-4 space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          {/* Category Tabs */}
          {!fixedCategory ? (
            <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-1 lg:pb-0">
              <button
                type="button"
                onClick={() => {
                  setSelectedCategory('all');
                  setSelectedSubcategory('all');
                  setSelectedBrand('all');
                  setPage(1);
                }}
                className={`min-h-[38px] px-3.5 text-xs font-semibold uppercase tracking-wider whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                  activeCategory === 'all'
                    ? 'bg-[#090909] text-[#D4AF67]'
                    : 'bg-[#F7F5F0] text-[#171717] hover:bg-[#090909]/10'
                }`}
              >
                All ({totalApprovedProducts})
              </button>
              {categories.map((cat) => {
                const count = facets?.categoryCounts?.[cat.slug];
                return (
                  <button
                    key={cat.slug}
                    type="button"
                    onClick={() => {
                      setSelectedCategory(cat.slug);
                      setSelectedSubcategory('all');
                      setSelectedBrand('all');
                      setPage(1);
                    }}
                    className={`min-h-[38px] px-3.5 text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                      activeCategory === cat.slug
                        ? 'bg-[#090909] text-[#D4AF67]'
                        : 'bg-[#F7F5F0] text-[#171717] hover:bg-[#090909]/10'
                    }`}
                  >
                    {cat.shortName}
                    {typeof count === 'number' ? ` (${count})` : ''}
                  </button>
                );
              })}
            </div>
          ) : (
            <div className="flex items-center gap-2 text-xs text-[#66512D] font-medium">
              <Sparkles className="w-4 h-4 text-[#D4AF67]" />
              <span>
                {totalCount.toLocaleString('en-IN')} curated listings in {categoryMeta?.shortName}
              </span>
            </div>
          )}

          {/* Search & Sort Row */}
          <div className="flex flex-wrap items-center gap-2.5 flex-1 lg:justify-end">
            <div className="relative flex-1 min-w-[200px] max-w-xs">
              <Search className="w-4 h-4 text-[#66512D] absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="search"
                value={localSearch}
                onChange={(e) => {
                  setLocalSearch(e.target.value);
                  setSearchQuery(e.target.value);
                  setPage(1);
                }}
                placeholder="Search title, maison, SKU..."
                className="w-full h-10 pl-9 pr-8 bg-[#F7F5F0] border border-[#090909]/15 text-xs text-[#090909] focus:outline-none focus:border-[#D4AF67]"
              />
              {localSearch && (
                <button
                  type="button"
                  onClick={() => {
                    setLocalSearch('');
                    setSearchQuery('');
                    setPage(1);
                  }}
                  aria-label="Clear search"
                  className="absolute right-2 top-1/2 -translate-y-1/2 text-[#171717]/50 hover:text-[#090909] cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              )}
            </div>

            <select
              aria-label="Sort products"
              value={sortBy}
              onChange={(e) => {
                setSortBy(e.target.value as SortOption);
                setPage(1);
              }}
              className="h-10 px-3 bg-[#F7F5F0] border border-[#090909]/15 text-xs font-semibold text-[#090909]"
            >
              <option value="featured">Sort: Curated Featured</option>
              <option value="price-asc">Sort: Lowest Price First</option>
              <option value="price-desc">Price: High to Low</option>
              <option value="bestselling">Sort: Best Selling</option>
              <option value="rating">Customer Rating</option>
              <option value="discount">Highest Discount</option>
              <option value="newest">Newest Arrivals</option>
            </select>

            <button
              type="button"
              onClick={() => {
                setSortBy((s) => (s === 'price-asc' ? 'featured' : 'price-asc'));
                setPage(1);
              }}
              className={`h-10 px-3 text-xs font-semibold border whitespace-nowrap cursor-pointer ${
                sortBy === 'price-asc'
                  ? 'bg-[#090909] text-[#D4AF67] border-[#090909]'
                  : 'bg-[#F7F5F0] text-[#090909] border-[#090909]/15 hover:border-[#D4AF67]'
              }`}
            >
              Lowest Price First
            </button>

            <button
              type="button"
              onClick={() => setShowFiltersMobile((v) => !v)}
              className="lg:hidden h-10 px-3 bg-[#090909] text-[#F7F5F0] text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
            >
              <Filter className="w-3.5 h-3.5 text-[#D4AF67]" />
              <span>Refine</span>
            </button>
          </div>
        </div>

        {/* Budget Shopping Tiers Strip */}
        <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pt-3 border-t border-[#090909]/10">
          <span className="text-[11px] font-semibold uppercase tracking-wider text-[#66512D] shrink-0">
            Budget:
          </span>
          <button
            type="button"
            onClick={() => {
              setMaxPrice(0);
              setPage(1);
            }}
            className={`px-3 py-1 text-xs font-medium whitespace-nowrap cursor-pointer border ${
              maxPrice === 0
                ? 'bg-[#090909] text-[#D4AF67] border-[#090909]'
                : 'bg-[#F7F5F0] text-[#171717] border-[#090909]/10 hover:border-[#D4AF67]'
            }`}
          >
            All Prices
          </button>
          {BUDGET_PRICE_TIERS.map((tier) => {
            const tierKey = `under${tier.maxPrice}` as keyof NonNullable<NonNullable<typeof facets>['budgetCounts']>;
            const tierCount = facets?.budgetCounts?.[tierKey];
            return (
              <button
                key={tier.maxPrice}
                type="button"
                onClick={() => {
                  setMaxPrice(tier.maxPrice);
                  setSortBy('price-asc');
                  setPage(1);
                }}
                className={`px-3 py-1 text-xs font-medium whitespace-nowrap cursor-pointer border tabular-nums ${
                  maxPrice === tier.maxPrice
                    ? 'bg-[#090909] text-[#D4AF67] border-[#090909]'
                    : 'bg-[#F7F5F0] text-[#171717] border-[#090909]/10 hover:border-[#D4AF67]'
                }`}
              >
                {tier.label}
                {typeof tierCount === 'number' && tierCount > 0 ? ` (${tierCount})` : ''}
              </button>
            );
          })}
        </div>

        {/* Subcategory Bar */}
        {facets && facets.subcategories.length > 0 && (
          <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pt-3 border-t border-[#090909]/10">
            <span className="text-[11px] font-semibold uppercase tracking-wider text-[#66512D] shrink-0">
              Subcategory:
            </span>
            <button
              type="button"
              onClick={() => {
                setSelectedSubcategory('all');
                setPage(1);
              }}
              className={`px-3 py-1 text-xs font-medium whitespace-nowrap cursor-pointer border ${
                selectedSubcategory === 'all'
                  ? 'bg-[#090909] text-[#D4AF67] border-[#090909]'
                  : 'bg-[#F7F5F0] text-[#171717] border-[#090909]/10 hover:border-[#D4AF67]'
              }`}
            >
              All
            </button>
            {facets.subcategories.map((sub) => (
              <button
                key={sub}
                type="button"
                onClick={() => {
                  setSelectedSubcategory(sub);
                  setPage(1);
                }}
                className={`px-3 py-1 text-xs font-medium whitespace-nowrap cursor-pointer border ${
                  selectedSubcategory.toLowerCase() === sub.toLowerCase()
                    ? 'bg-[#090909] text-[#D4AF67] border-[#090909]'
                    : 'bg-[#F7F5F0] text-[#171717] border-[#090909]/10 hover:border-[#D4AF67]'
                }`}
              >
                {sub}
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Main Layout: Sidebar Filters + 24-Item Paginated Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Filter Sidebar */}
        <aside
          className={`lg:col-span-3 bg-white border border-[#090909]/10 p-5 space-y-6 ${
            showFiltersMobile ? 'block' : 'hidden lg:block'
          }`}
        >
          <div className="flex items-center justify-between border-b border-[#090909]/10 pb-3">
            <span className="text-xs font-semibold uppercase tracking-[0.16em] text-[#090909]">
              Refine Selection
            </span>
            <button
              type="button"
              onClick={resetAllFilters}
              className="text-xs font-medium text-[#66512D] hover:text-[#090909] inline-flex items-center gap-1 cursor-pointer"
            >
              <RotateCcw className="w-3 h-3" />
              <span>Reset</span>
            </button>
          </div>

          {/* Inventory Source: Verified Seller vs Demo Catalog */}
          <div className="space-y-2">
            <p className="text-[11px] font-semibold uppercase tracking-wider text-[#66512D]">
              Inventory Provenance
            </p>
            <div className="space-y-1.5 text-xs">
              {[
                { id: 'all', label: 'All Approved Listings', count: (facets?.sourceCounts?.verified_seller ?? 0) + (facets?.sourceCounts?.demo_catalog ?? 0) },
                { id: 'verified_seller', label: 'Verified Seller Live Stock', count: facets?.sourceCounts?.verified_seller },
                { id: 'demo_catalog', label: 'Labeled Demo Products', count: facets?.sourceCounts?.demo_catalog },
              ].map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => {
                    setListingSource(opt.id as typeof listingSource);
                    setPage(1);
                  }}
                  className={`w-full px-3 py-2 flex items-center justify-between text-left border cursor-pointer transition-colors ${
                    listingSource === opt.id
                      ? 'bg-[#090909] text-[#F7F5F0] border-[#090909]'
                      : 'bg-[#F7F5F0]/60 text-[#171717] border-[#090909]/10 hover:border-[#D4AF67]'
                  }`}
                >
                  <span>{opt.label}</span>
                  {typeof opt.count === 'number' && (
                    <span className="font-mono text-[11px] text-[#D4AF67]">{opt.count}</span>
                  )}
                </button>
              ))}
            </div>
          </div>

          {/* Editorial Collections */}
          <div className="space-y-2 pt-3 border-t border-[#090909]/10">
            <p className="text-[11px] font-semibold uppercase tracking-wider text-[#66512D]">
              Collection Edit
            </p>
            <select
              aria-label="Filter by collection"
              value={collection}
              onChange={(e) => {
                setCollection(e.target.value as CollectionFilter);
                setPage(1);
              }}
              className="w-full h-9 px-3 bg-[#F7F5F0] border border-[#090909]/15 text-xs font-medium text-[#090909]"
            >
              <option value="all">All Collections</option>
              <option value="daily_deal">Daily Deals &amp; Price Drops</option>
              <option value="trending">Trending Now</option>
              <option value="best_seller">Best Sellers</option>
              <option value="new_arrival">New Arrivals</option>
              <option value="exclusive_deal">Exclusive Deals</option>
            </select>
          </div>

          {/* Fulfillment Mode */}
          <div className="space-y-2 pt-3 border-t border-[#090909]/10">
            <p className="text-[11px] font-semibold uppercase tracking-wider text-[#66512D]">
              Fulfillment Network
            </p>
            <select
              aria-label="Filter by delivery mode"
              value={fulfillmentFilter}
              onChange={(e) => {
                setFulfillmentFilter(e.target.value as FulfillmentMode | 'all');
                setPage(1);
              }}
              className="w-full h-9 px-3 bg-[#F7F5F0] border border-[#090909]/15 text-xs font-medium text-[#090909]"
            >
              <option value="all">Both Fulfillment Networks</option>
              <option value="zasa_managed">ZA-SA Managed Delivery</option>
              <option value="seller_managed">Seller Managed Direct</option>
            </select>
          </div>

          {/* Maison / Brand */}
          <div className="space-y-2 pt-3 border-t border-[#090909]/10">
            <p className="text-[11px] font-semibold uppercase tracking-wider text-[#66512D]">
              Brand / Maison
            </p>
            <select
              aria-label="Filter by brand"
              value={selectedBrand}
              onChange={(e) => {
                setSelectedBrand(e.target.value);
                setPage(1);
              }}
              className="w-full h-9 px-3 bg-[#F7F5F0] border border-[#090909]/15 text-xs font-medium text-[#090909]"
            >
              <option value="all">All Maisons &amp; Brands</option>
              {(facets?.brands ?? []).map((b) => (
                <option key={b} value={b}>
                  {b}
                </option>
              ))}
            </select>
          </div>

          {/* Size Filter */}
          {facets?.sizes && facets.sizes.length > 0 && (
            <div className="space-y-2 pt-3 border-t border-[#090909]/10">
              <div className="flex items-center justify-between">
                <p className="text-[11px] font-semibold uppercase tracking-wider text-[#66512D]">
                  Size
                </p>
                {selectedSize !== 'all' && (
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedSize('all');
                      setPage(1);
                    }}
                    className="text-[11px] text-[#66512D] underline cursor-pointer"
                  >
                    Clear
                  </button>
                )}
              </div>
              <div className="flex flex-wrap gap-1.5 text-xs">
                {facets.sizes.slice(0, 16).map((sz) => (
                  <button
                    key={sz}
                    type="button"
                    onClick={() => {
                      setSelectedSize((prev) => (prev === sz ? 'all' : sz));
                      setPage(1);
                    }}
                    className={`px-2.5 py-1 border font-mono cursor-pointer ${
                      selectedSize.toLowerCase() === sz.toLowerCase()
                        ? 'bg-[#090909] text-[#D4AF67] border-[#090909]'
                        : 'bg-[#F7F5F0] text-[#171717] border-[#090909]/15 hover:border-[#D4AF67]'
                    }`}
                  >
                    {sz}
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Colour Filter */}
          {facets?.colors && facets.colors.length > 0 && (
            <div className="space-y-2 pt-3 border-t border-[#090909]/10">
              <div className="flex items-center justify-between">
                <p className="text-[11px] font-semibold uppercase tracking-wider text-[#66512D]">
                  Colour
                </p>
                {selectedColor !== 'all' && (
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedColor('all');
                      setPage(1);
                    }}
                    className="text-[11px] text-[#66512D] underline cursor-pointer"
                  >
                    Clear
                  </button>
                )}
              </div>
              <div className="flex flex-wrap gap-1.5 text-xs">
                {facets.colors.slice(0, 16).map((clr) => (
                  <button
                    key={clr}
                    type="button"
                    onClick={() => {
                      setSelectedColor((prev) => (prev === clr ? 'all' : clr));
                      setPage(1);
                    }}
                    className={`px-2.5 py-1 border cursor-pointer ${
                      selectedColor.toLowerCase() === clr.toLowerCase()
                        ? 'bg-[#090909] text-[#D4AF67] border-[#090909]'
                        : 'bg-[#F7F5F0] text-[#171717] border-[#090909]/15 hover:border-[#D4AF67]'
                    }`}
                  >
                    {clr}
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Maximum Price Ceiling */}
          <div className="space-y-2 pt-3 border-t border-[#090909]/10">
            <div className="flex items-center justify-between text-xs">
              <span className="text-[11px] font-semibold uppercase tracking-wider text-[#66512D]">
                Price Ceiling
              </span>
              <span className="font-mono font-semibold text-[#090909]">
                {maxPrice > 0 ? formatINR(maxPrice) : 'No Limit'}
              </span>
            </div>
            <input
              type="range"
              aria-label="Maximum price filter"
              min={facets?.minPrice ?? 1}
              max={facets?.maxPrice ?? 150000}
              step={50}
              value={maxPrice > 0 ? maxPrice : facets?.maxPrice ?? 150000}
              onChange={(e) => {
                setMaxPrice(Number(e.target.value));
                setPage(1);
              }}
              className="w-full accent-[#090909]"
            />
          </div>

          {/* Rating Threshold */}
          <div className="space-y-2 pt-3 border-t border-[#090909]/10">
            <p className="text-[11px] font-semibold uppercase tracking-wider text-[#66512D]">
              Minimum Rating
            </p>
            <div className="grid grid-cols-3 gap-1.5 text-xs">
              {[0, 4.5, 4.8].map((r) => (
                <button
                  key={r}
                  type="button"
                  onClick={() => {
                    setMinRating(r);
                    setPage(1);
                  }}
                  className={`py-1.5 border font-mono cursor-pointer ${
                    minRating === r
                      ? 'bg-[#090909] text-[#D4AF67] border-[#090909]'
                      : 'bg-[#F7F5F0] text-[#171717] border-[#090909]/10'
                  }`}
                >
                  {r === 0 ? 'Any' : `${r}+ ★`}
                </button>
              ))}
            </div>
          </div>

          {/* Stock Availability */}
          <div className="space-y-2 pt-3 border-t border-[#090909]/10">
            <p className="text-[11px] font-semibold uppercase tracking-wider text-[#66512D]">
              Stock Availability
            </p>
            <button
              type="button"
              onClick={() => {
                setInStockOnly((v) => !v);
                setPage(1);
              }}
              className={`w-full px-3 py-2 flex items-center justify-between text-xs font-medium border cursor-pointer transition-colors ${
                inStockOnly
                  ? 'bg-[#090909] text-[#D4AF67] border-[#090909]'
                  : 'bg-[#F7F5F0] text-[#171717] border-[#090909]/15 hover:border-[#D4AF67]'
              }`}
            >
              <span>In Stock Only</span>
              {inStockOnly && <Check className="w-3.5 h-3.5" />}
            </button>
          </div>
        </aside>

        {/* Product Grid Column */}
        <div className="lg:col-span-9 space-y-6">
          {error ? (
            <div className="bg-white border border-red-200 p-8 text-center space-y-3">
              <p className="font-display text-xl font-semibold text-[#090909]">Catalog Loading Error</p>
              <p className="text-sm text-[#171717]/70">{error}</p>
              <button
                type="button"
                onClick={() => setReloadNonce((n) => n + 1)}
                className="min-h-[42px] px-5 bg-[#090909] text-[#F7F5F0] text-xs font-semibold uppercase tracking-wider cursor-pointer"
              >
                Retry Request
              </button>
            </div>
          ) : loading ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-5 animate-pulse">
              {Array.from({ length: 9 }).map((_, idx) => (
                <div key={idx} className="bg-white border border-[#090909]/10 h-96" />
              ))}
            </div>
          ) : products.length === 0 ? (
            <div className="bg-white border border-[#090909]/10 p-12 text-center space-y-4">
              <p className="font-display text-2xl font-semibold text-[#090909]">
                No Matching Offerings
              </p>
              <p className="text-sm text-[#171717]/70 max-w-md mx-auto">
                Adjust your maison, inventory provenance, price ceiling, or search keywords to browse our 1,000+ SKU catalog.
              </p>
              <button
                type="button"
                onClick={resetAllFilters}
                className="min-h-[44px] px-6 bg-[#090909] hover:bg-[#171717] text-[#F7F5F0] text-xs font-semibold uppercase tracking-wider cursor-pointer"
              >
                Reset All Filters
              </button>
            </div>
          ) : (
            <>
              <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-5">
                {products.map((product) => (
                  <ProductCard key={product.id} product={product} />
                ))}
              </div>

              {/* Numbered Pagination Bar */}
              {totalPages > 1 && (
                <div className="bg-white border border-[#090909]/10 px-4 py-3.5 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs">
                  <p className="text-[#171717]/70 tabular-nums">
                    Showing{' '}
                    <span className="font-mono font-semibold text-[#090909]">
                      {(page - 1) * 24 + 1}–{Math.min(page * 24, totalCount)}
                    </span>{' '}
                    of{' '}
                    <span className="font-mono font-semibold text-[#090909]">
                      {totalCount.toLocaleString('en-IN')}
                    </span>{' '}
                    approved listings
                  </p>

                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      disabled={page <= 1}
                      onClick={() => setPage((p) => Math.max(1, p - 1))}
                      className="px-3 py-2 border border-[#090909]/15 bg-[#F7F5F0] disabled:opacity-40 font-semibold cursor-pointer"
                    >
                      Previous
                    </button>
                    {pageNumbers.map((num) => (
                      <button
                        key={num}
                        type="button"
                        onClick={() => setPage(num)}
                        className={`w-9 h-9 font-mono font-semibold border cursor-pointer ${
                          num === page
                            ? 'bg-[#090909] text-[#D4AF67] border-[#090909]'
                            : 'bg-white text-[#090909] border-[#090909]/15 hover:border-[#D4AF67]'
                        }`}
                      >
                        {num}
                      </button>
                    ))}
                    <button
                      type="button"
                      disabled={page >= totalPages}
                      onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                      className="px-3 py-2 border border-[#090909]/15 bg-[#F7F5F0] disabled:opacity-40 font-semibold cursor-pointer"
                    >
                      Next
                    </button>
                  </div>
                </div>
              )}
            </>
          )}
        </div>
      </div>

      {/* Persistent Sticky Comparison Bar when items selected */}
      {compareIds.length > 0 && (
        <div className="fixed bottom-16 lg:bottom-5 left-1/2 -translate-x-1/2 z-40 w-[calc(100%-2rem)] max-w-4xl bg-[#090909] text-[#F7F5F0] border border-[#D4AF67]/60 px-4 py-3 shadow-2xl flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <span className="w-8 h-8 bg-[#D4AF67] text-[#090909] flex items-center justify-center font-mono font-bold text-xs shrink-0">
              {compareIds.length}
            </span>
            <div className="min-w-0">
              <p className="text-xs font-semibold text-[#D4AF67] uppercase tracking-wider">
                Side-by-Side Comparison ({compareIds.length}/4)
              </p>
              <p className="text-xs text-[#F5F5F5]/75 truncate">
                {comparedItems.map((i) => i.title).join(' · ') || 'Selected products'}
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={clearCompare}
              className="px-3 py-2 text-xs text-[#F5F5F5]/70 hover:text-white cursor-pointer"
            >
              Clear
            </button>
            <button
              type="button"
              onClick={() => setCompareModalOpen(true)}
              className="px-4 py-2 bg-[#D4AF67] hover:bg-[#F7F5F0] text-[#090909] text-xs font-semibold uppercase tracking-wider inline-flex items-center gap-1.5 cursor-pointer"
            >
              <ArrowLeftRight className="w-3.5 h-3.5" />
              <span>Compare Now</span>
              <Check className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
