import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowRight,
  Award,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clock,
  Quote,
  ShieldCheck,
  Sparkles,
  Tag,
  TrendingUp,
} from 'lucide-react';
import { ProductCard } from '../components/ProductCard.tsx';
import { useStore } from '../context/StoreContext.tsx';
import { BUDGET_PRICE_TIERS, HERO_BANNER_IMAGE, Product } from '../shared/marketplace.ts';

const TESTIMONIALS = [
  {
    quote:
      'Mixing cold-chain pantry staples via ZA-SA Express with direct Atelier tailoring in a single checkout is seamless. Every sub-order tracking code arrives cleanly itemized.',
    author: 'Nadia Rahman',
    role: 'Private Client, Mumbai',
  },
  {
    quote:
      'The 10% flat platform commission and freedom to manage our own boutique courier for oversized fitness hardware let us scale nationwide without margin guesswork.',
    author: 'Vikramaditya Rao',
    role: 'Partner Director, Apex Atelier Athletics',
  },
  {
    quote:
      'Comparing audiophile monitors side by side before reserving them in my bag feels like browsing a private gallery rather than a crowded discount feed.',
    author: 'Kabir Sen',
    role: 'Audio Engineer & Client, Bengaluru',
  },
];

export function HomePage() {
  const {
    navigate,
    categories,
    banners,
    highlights,
    totalApprovedProducts,
    defaultCommissionRate,
    recentlyViewedIds,
    hydrateProductIds,
    showToast,
  } = useStore();

  const heroSlides = useMemo(() => {
    const dbHeroes = banners.filter((b) => b.slot === 'hero' && b.isActive);
    if (dbHeroes.length > 0) return dbHeroes;
    return [
      {
        id: 'fallback-hero',
        slot: 'hero' as const,
        kicker: 'ZA-SA ATELIER · FLAGSHIP HOUSE',
        title: 'Objects of Permanence, Fulfilled With Precision.',
        subtitle:
          'Curated international marketplace uniting 1,000+ signature demo selections and live Verified Seller Inventory across six departments.',
        ctaLabel: 'Explore Catalog',
        ctaPath: '/products',
        image: HERO_BANNER_IMAGE,
        discountText: '10% Commission Standard',
        isActive: true,
        displayOrder: 1,
        updatedAt: '',
      },
    ];
  }, [banners]);

  const [slideIdx, setSlideIdx] = useState(0);
  const [recentProducts, setRecentProducts] = useState<Product[]>([]);
  const [newsletterEmail, setNewsletterEmail] = useState('');
  const [newsletterName, setNewsletterName] = useState('');
  const [newsletterStatus, setNewsletterStatus] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);
  const [submittingNews, setSubmittingNews] = useState(false);

  const activeSlide = heroSlides[slideIdx % heroSlides.length] || heroSlides[0];

  useEffect(() => {
    if (heroSlides.length <= 1) return;
    const id = window.setInterval(() => {
      setSlideIdx((prev) => (prev + 1) % heroSlides.length);
    }, 6500);
    return () => window.clearInterval(id);
  }, [heroSlides.length]);

  useEffect(() => {
    if (recentlyViewedIds.length === 0) {
      setRecentProducts([]);
      return;
    }
    hydrateProductIds(recentlyViewedIds.slice(0, 4)).then(setRecentProducts);
  }, [recentlyViewedIds, hydrateProductIds]);

  const handleNewsletterSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmittingNews(true);
    setNewsletterStatus(null);
    try {
      const res = await fetch('/api/newsletter/subscribe', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: newsletterEmail, name: newsletterName }),
      });
      const data = await res.json();
      if (!res.ok) {
        setNewsletterStatus({ type: 'err', text: data?.error || 'Could not subscribe right now.' });
        return;
      }
      setNewsletterStatus({ type: 'ok', text: data?.message || 'Subscribed to ZA-SA Private Client dispatches.' });
      setNewsletterEmail('');
      setNewsletterName('');
      showToast('Subscribed to Private Client dispatches', 'success');
    } catch {
      setNewsletterStatus({ type: 'err', text: 'Network error submitting subscription.' });
    } finally {
      setSubmittingNews(false);
    }
  };

  return (
    <div className="animate-lux-enter">
      {/* 1. Cinematic Architectural Hero Carousel */}
      <section className="relative bg-[#090909] text-[#F7F5F0] overflow-hidden border-b border-[#D4AF67]/25">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-10 lg:py-16 grid lg:grid-cols-12 gap-8 lg:gap-12 items-center">
          <div className="lg:col-span-6 space-y-6">
            <div className="flex items-center gap-3 text-[11px] uppercase tracking-[0.22em] text-[#D4AF67] font-semibold">
              <span>{activeSlide.kicker}</span>
              {activeSlide.discountText && (
                <>
                  <span aria-hidden="true" className="text-[#66512D]">/</span>
                  <span className="text-[#F7F5F0]/80">{activeSlide.discountText}</span>
                </>
              )}
            </div>

            <h1 className="font-serif text-4xl sm:text-5xl lg:text-[56px] font-semibold tracking-tight leading-[1.06] text-[#F7F5F0]">
              {activeSlide.title}
            </h1>

            <p className="text-sm sm:text-base text-[#F5F5F5]/75 leading-relaxed max-w-xl">
              {activeSlide.subtitle}
            </p>

            <div className="flex flex-wrap items-center gap-3.5 pt-2">
              <button
                type="button"
                onClick={() => navigate(activeSlide.ctaPath || '/products')}
                className="px-6 py-3.5 rounded-lg bg-[#D4AF67] hover:bg-[#B8944F] text-[#090909] text-sm font-bold inline-flex items-center gap-2 transition-colors cursor-pointer"
              >
                <span>{activeSlide.ctaLabel || 'Explore Collection'}</span>
                <ArrowRight className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => navigate('/products?listingSource=verified_seller')}
                className="px-5 py-3.5 rounded-lg border border-[#D4AF67]/45 text-[#F7F5F0] hover:bg-[#171717] hover:border-[#D4AF67] text-sm font-semibold transition-colors cursor-pointer"
              >
                Verified Seller Inventory
              </button>
            </div>

            {/* Subtle inline gallery switcher + key counts */}
            <div className="pt-4 border-t border-white/10 flex flex-wrap items-center justify-between gap-4 text-xs">
              <div className="flex items-center gap-5 text-[#F5F5F5]/70 tabular-nums">
                <span>
                  <strong className="text-[#D4AF67] font-mono">{totalApprovedProducts.toLocaleString('en-IN')}+</strong> Approved SKUs
                </span>
                <span>
                  <strong className="text-[#D4AF67] font-mono">{categories.length}</strong> Departments
                </span>
                <span>
                  <strong className="text-[#D4AF67] font-mono">{Math.round(defaultCommissionRate * 100)}%</strong> Partner Commission
                </span>
              </div>

              {heroSlides.length > 1 && (
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    aria-label="Previous campaign slide"
                    onClick={() => setSlideIdx((prev) => (prev - 1 + heroSlides.length) % heroSlides.length)}
                    className="w-8 h-8 rounded-full border border-white/15 hover:border-[#D4AF67] flex items-center justify-center text-[#F7F5F0] cursor-pointer"
                  >
                    <ChevronLeft className="w-4 h-4" />
                  </button>
                  <span className="font-mono text-[11px] text-[#D4AF67] tabular-nums">
                    {slideIdx + 1} / {heroSlides.length}
                  </span>
                  <button
                    type="button"
                    aria-label="Next campaign slide"
                    onClick={() => setSlideIdx((prev) => (prev + 1) % heroSlides.length)}
                    className="w-8 h-8 rounded-full border border-white/15 hover:border-[#D4AF67] flex items-center justify-center text-[#F7F5F0] cursor-pointer"
                  >
                    <ChevronRight className="w-4 h-4" />
                  </button>
                </div>
              )}
            </div>
          </div>

          <div className="lg:col-span-6">
            <div className="relative rounded-2xl overflow-hidden border border-[#D4AF67]/35 bg-[#171717] aspect-[16/10] shadow-2xl">
              <img
                src={activeSlide.image || HERO_BANNER_IMAGE}
                alt={activeSlide.title}
                className="w-full h-full object-cover"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-[#090909]/70 via-transparent to-transparent" />
              <div className="absolute bottom-4 left-5 right-5 flex items-center justify-between text-xs text-[#F7F5F0]">
                <span className="uppercase tracking-[0.18em] text-[#D4AF67] font-semibold">
                  Curated Showcase
                </span>
                <span className="font-mono text-[11px] text-[#F5F5F5]/80">
                  ZA-SA Managed &amp; Merchant Direct
                </span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 2. Shop by Budget Storefront Band (Under ₹49 to Under ₹999) */}
      <section className="bg-[#090909] text-[#F7F5F0] border-b border-[#D4AF67]/25 py-10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
            <div>
              <p className="text-[11px] uppercase tracking-[0.22em] font-semibold text-[#D4AF67]">
                Everyday Value &amp; Price-First Discovery
              </p>
              <h2 className="font-serif text-2xl sm:text-3xl font-semibold text-[#F7F5F0] mt-1">
                Shop by Budget · Lowest Price First
              </h2>
            </div>
            <button
              type="button"
              onClick={() => navigate('/products?sort=price-asc')}
              className="text-xs font-semibold uppercase tracking-widest text-[#D4AF67] hover:underline inline-flex items-center gap-1.5 self-start sm:self-auto cursor-pointer"
            >
              <span>Sort Lowest Price First</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
            {BUDGET_PRICE_TIERS.map((tier) => {
              const tierKey = `under${tier.maxPrice}` as keyof NonNullable<typeof highlights.budgetCounts>;
              const tierCount = highlights.budgetCounts?.[tierKey] ?? 0;
              return (
                <button
                  key={tier.maxPrice}
                  type="button"
                  onClick={() => navigate(`/products?maxPrice=${tier.maxPrice}&sort=price-asc`)}
                  className="p-4 rounded-xl bg-[#171717] border border-[#D4AF67]/25 hover:border-[#D4AF67] text-left transition-all hover:-translate-y-0.5 cursor-pointer group"
                >
                  <p className="text-[10px] uppercase tracking-[0.18em] text-[#D4AF67] font-semibold">
                    {tier.tag}
                  </p>
                  <p className="font-mono text-xl font-bold text-[#F7F5F0] group-hover:text-[#D4AF67] mt-1 tabular-nums">
                    {tier.label}
                  </p>
                  <p className="text-[11px] text-[#F5F5F5]/65 mt-1 font-mono tabular-nums">
                    {tierCount > 0 ? `${tierCount} listings →` : 'Explore tier →'}
                  </p>
                </button>
              );
            })}
          </div>

          {/* Quick Category & Subcategory Strip */}
          <div className="pt-3 border-t border-white/10 flex flex-wrap items-center gap-2 text-xs">
            <span className="text-[10px] uppercase tracking-[0.2em] text-[#D4AF67] font-semibold mr-1">
              Quick Browse:
            </span>
            {[
              { label: "Men's Fashion", path: '/mens-clothing' },
              { label: "Women's Fashion", path: '/womens-clothing' },
              { label: 'Kids Fashion', path: '/kids-clothing' },
              { label: 'Footwear', path: '/footwear' },
              { label: 'Accessories', path: '/accessories' },
              { label: 'Winter Wear', path: '/winter-wear' },
              { label: 'Home Cleaning', path: '/home-cleaning' },
              { label: 'Kitchen Essentials', path: '/kitchen' },
              { label: 'Personal Care', path: '/personal-care' },
              { label: 'Home & Living', path: '/home-living' },
              { label: 'Stationery & Books', path: '/books-stationery' },
              { label: 'Mobile Accessories', path: '/mobile-accessories' },
              { label: 'Electronics', path: '/electronics' },
              { label: 'Grocery', path: '/grocery' },
            ].map((item) => (
              <button
                key={item.label}
                type="button"
                onClick={() => navigate(item.path)}
                className="px-2.5 py-1 rounded bg-[#171717] border border-white/15 hover:border-[#D4AF67] text-[#F5F5F5]/90 hover:text-[#D4AF67] transition-colors whitespace-nowrap cursor-pointer"
              >
                {item.label}
              </button>
            ))}
          </div>
        </div>
      </section>

      {/* Promotional Category Banners */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 pt-12">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {(banners.filter((b) => b.slot === 'editorial' && b.isActive).length >= 2
            ? banners.filter((b) => b.slot === 'editorial' && b.isActive).slice(0, 2)
            : [
                {
                  id: 'promo-apparel-season',
                  kicker: "WARDROBE & SEASONAL EDIT",
                  title: "Men's, Women's, Kids Fashion & Winter Wear",
                  subtitle: 'Explore kurtis, shirts, denim, sweaters, jackets, sneakers & daily accessories across verified sellers.',
                  ctaLabel: 'Shop Fashion & Winter',
                  ctaPath: '/winter-wear',
                  image: '/src/assets/images/cat_winter_wear_1796721200308.jpg',
                },
                {
                  id: 'promo-daily-household',
                  kicker: 'HOUSEHOLD & MOBILE ESSENTIALS',
                  title: 'Home Cleaning, Kitchen, Personal Care & Living',
                  subtitle: 'Detergents, cookware, bedsheets, bath care, stationery and GaN mobile gear organized by department.',
                  ctaLabel: 'Browse Daily Essentials',
                  ctaPath: '/home-cleaning',
                  image: '/src/assets/images/cat_home_living_1796721201732.jpg',
                },
              ]
          ).map((promo) => (
            <button
              key={promo.id}
              type="button"
              onClick={() => navigate(promo.ctaPath || '/categories')}
              className="group relative rounded-xl overflow-hidden bg-[#090909] text-[#F7F5F0] border border-[#D4AF67]/30 hover:border-[#D4AF67] text-left grid grid-cols-1 sm:grid-cols-12 items-stretch transition-all cursor-pointer"
            >
              <div className="sm:col-span-7 p-6 flex flex-col justify-between gap-4">
                <div className="space-y-2">
                  <p className="text-[10px] uppercase tracking-[0.2em] font-semibold text-[#D4AF67]">
                    {promo.kicker}
                  </p>
                  <h2 className="font-serif text-xl sm:text-2xl font-semibold leading-snug text-[#F7F5F0]">
                    {promo.title}
                  </h2>
                  <p className="text-xs text-[#F5F5F5]/75 leading-relaxed line-clamp-2">
                    {promo.subtitle}
                  </p>
                </div>
                <span className="text-xs font-semibold uppercase tracking-widest text-[#D4AF67] inline-flex items-center gap-1.5 group-hover:underline">
                  <span>{promo.ctaLabel || 'Explore'}</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </span>
              </div>
              <div className="sm:col-span-5 aspect-[4/3] sm:aspect-auto bg-[#171717] overflow-hidden">
                <img
                  src={promo.image}
                  alt={promo.title}
                  loading="lazy"
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                />
              </div>
            </button>
          ))}
        </div>
      </section>

      {/* 3. Department / Category Collections */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 py-14">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
          <div>
            <p className="text-[11px] uppercase tracking-[0.22em] font-semibold text-[#66512D]">
              Mega-Marketplace Departments
            </p>
            <h2 className="font-serif text-3xl sm:text-4xl font-semibold text-[#090909] mt-1">
              {categories.length} Curated Collections
            </h2>
          </div>
          <button
            type="button"
            onClick={() => navigate('/categories')}
            className="text-xs font-semibold uppercase tracking-widest text-[#66512D] hover:text-[#090909] inline-flex items-center gap-1.5 cursor-pointer"
          >
            <span>View All Departments</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
          {categories.map((cat) => {
            const count = (cat as { productCount?: number }).productCount;
            return (
              <button
                key={cat.slug}
                type="button"
                onClick={() => navigate(`/${cat.slug}`)}
                className="group relative rounded-xl overflow-hidden bg-[#FFFFFF] border border-[#E6E1D6] hover:border-[#D4AF67] text-left transition-all duration-200 hover:-translate-y-0.5 hover:shadow-lg cursor-pointer"
              >
                <div className="aspect-[4/3] w-full overflow-hidden bg-[#171717]">
                  <img
                    src={cat.image}
                    alt={cat.name}
                    loading="lazy"
                    decoding="async"
                    className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
                  />
                </div>
                <div className="p-4 flex items-start justify-between gap-2.5">
                  <div>
                    <h3 className="font-serif text-lg font-semibold text-[#090909] group-hover:text-[#66512D] transition-colors">
                      {cat.name}
                    </h3>
                    <p className="text-xs text-[#171717]/70 mt-1 line-clamp-2">{cat.tagline}</p>
                  </div>
                  <span className="font-mono text-xs font-semibold text-[#66512D] shrink-0 pt-1 tabular-nums">
                    {typeof count === 'number' ? `${count}` : 'View'} →
                  </span>
                </div>
              </button>
            );
          })}
        </div>
      </section>

      {/* 3. Verified Seller Live Inventory Highlight (Clear Demo vs Verified Separation) */}
      {highlights.verifiedSellerItems.length > 0 && (
        <section className="bg-[#171717] text-[#F7F5F0] py-14 border-y border-[#D4AF67]/25">
          <div className="max-w-7xl mx-auto px-4 sm:px-6">
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
              <div>
                <div className="inline-flex items-center gap-2 text-[11px] uppercase tracking-[0.22em] font-semibold text-[#D4AF67]">
                  <ShieldCheck className="w-4 h-4" />
                  <span>Authenticated Partner Houses</span>
                </div>
                <h2 className="font-serif text-3xl sm:text-4xl font-semibold text-[#F7F5F0] mt-1">
                  Verified Seller Live Inventory
                </h2>
                <p className="text-xs sm:text-sm text-[#F5F5F5]/70 mt-1.5 max-w-2xl">
                  Distinguished from clearly labeled Demo Catalog entries — audited allocations approved by Super Admin from active merchant partners.
                </p>
              </div>
              <button
                type="button"
                onClick={() => navigate('/products?listingSource=verified_seller')}
                className="text-xs font-semibold uppercase tracking-widest text-[#D4AF67] hover:text-[#F7F5F0] inline-flex items-center gap-1.5 shrink-0 cursor-pointer"
              >
                <span>All Verified Inventory</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
              {highlights.verifiedSellerItems.slice(0, 4).map((product) => (
                <ProductCard key={product.id} product={product} preferPhoto />
              ))}
            </div>
          </div>
        </section>
      )}

      {/* 4. Best Sellers Showcase */}
      {highlights.bestSellers.length > 0 && (
        <section className="max-w-7xl mx-auto px-4 sm:px-6 py-14">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
            <div>
              <div className="inline-flex items-center gap-2 text-[11px] uppercase tracking-[0.22em] font-semibold text-[#66512D]">
                <Award className="w-4 h-4 text-[#D4AF67]" />
                <span>Most Requested Releases</span>
              </div>
              <h2 className="font-serif text-3xl sm:text-4xl font-semibold text-[#090909] mt-1">
                Best Sellers
              </h2>
            </div>
            <button
              type="button"
              onClick={() => navigate('/products?collection=best_seller')}
              className="text-xs font-semibold uppercase tracking-widest text-[#66512D] hover:text-[#090909] inline-flex items-center gap-1.5 cursor-pointer"
            >
              <span>Shop Best Sellers</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {highlights.bestSellers.slice(0, 4).map((product) => (
              <ProductCard key={product.id} product={product} preferPhoto />
            ))}
          </div>
        </section>
      )}

      {/* Daily Deals Section */}
      {highlights.dailyDeals && highlights.dailyDeals.length > 0 && (
        <section className="max-w-7xl mx-auto px-4 sm:px-6 pb-14">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
            <div>
              <div className="inline-flex items-center gap-2 text-[11px] uppercase tracking-[0.22em] font-semibold text-[#66512D]">
                <Tag className="w-4 h-4 text-[#D4AF67]" />
                <span>Verified Price Drops</span>
              </div>
              <h2 className="font-serif text-3xl sm:text-4xl font-semibold text-[#090909] mt-1">
                Daily Deals &amp; Value Edits
              </h2>
            </div>
            <button
              type="button"
              onClick={() => navigate('/products?collection=daily_deal&sort=price-asc')}
              className="text-xs font-semibold uppercase tracking-widest text-[#66512D] hover:text-[#090909] inline-flex items-center gap-1.5 cursor-pointer"
            >
              <span>Shop All Daily Deals</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {highlights.dailyDeals.slice(0, 4).map((product) => (
              <ProductCard key={product.id} product={product} />
            ))}
          </div>
        </section>
      )}

      {/* Daily Essentials Section (Live Approved Inventory) */}
      {highlights.dailyEssentials && highlights.dailyEssentials.length > 0 && (
        <section className="max-w-7xl mx-auto px-4 sm:px-6 pb-14">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
            <div>
              <p className="text-[11px] uppercase tracking-[0.22em] font-semibold text-[#66512D]">
                Household, Kitchen, Personal Care &amp; Pantry
              </p>
              <h2 className="font-serif text-3xl sm:text-4xl font-semibold text-[#090909] mt-1">
                Daily Essentials
              </h2>
            </div>
            <button
              type="button"
              onClick={() => navigate('/products?inStock=true&sort=price-asc')}
              className="text-xs font-semibold uppercase tracking-widest text-[#66512D] hover:text-[#090909] inline-flex items-center gap-1.5 cursor-pointer"
            >
              <span>Shop In-Stock Essentials</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {highlights.dailyEssentials.slice(0, 4).map((product) => (
              <ProductCard key={product.id} product={product} />
            ))}
          </div>
        </section>
      )}

      {/* 5. Exclusive Deals & Privileges */}
      {highlights.exclusiveDeals.length > 0 && (
        <section className="bg-[#EFEAE0]/60 border-y border-[#E6E1D6] py-14">
          <div className="max-w-7xl mx-auto px-4 sm:px-6">
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
              <div>
                <div className="inline-flex items-center gap-2 text-[11px] uppercase tracking-[0.22em] font-semibold text-[#66512D]">
                  <Tag className="w-4 h-4 text-[#D4AF67]" />
                  <span>Private Privilege Savings</span>
                </div>
                <h2 className="font-serif text-3xl sm:text-4xl font-semibold text-[#090909] mt-1">
                  Exclusive Deals
                </h2>
              </div>
              <button
                type="button"
                onClick={() => navigate('/products?collection=exclusive_deal&sort=discount')}
                className="text-xs font-semibold uppercase tracking-widest text-[#66512D] hover:text-[#090909] inline-flex items-center gap-1.5 cursor-pointer"
              >
                <span>View All Deals</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
              {highlights.exclusiveDeals.slice(0, 4).map((product) => (
                <ProductCard key={product.id} product={product} />
              ))}
            </div>
          </div>
        </section>
      )}

      {/* 6. Trending Collections & New Arrivals */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 py-14 space-y-14">
        {highlights.trending.length > 0 && (
          <div>
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
              <div>
                <div className="inline-flex items-center gap-2 text-[11px] uppercase tracking-[0.22em] font-semibold text-[#66512D]">
                  <TrendingUp className="w-4 h-4 text-[#D4AF67]" />
                  <span>Seasonal Velocity</span>
                </div>
                <h2 className="font-serif text-3xl sm:text-4xl font-semibold text-[#090909] mt-1">
                  Trending Across the Marketplace
                </h2>
              </div>
              <button
                type="button"
                onClick={() => navigate('/products?collection=trending')}
                className="text-xs font-semibold uppercase tracking-widest text-[#66512D] hover:text-[#090909] inline-flex items-center gap-1.5 cursor-pointer"
              >
                <span>Explore Trending</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
              {highlights.trending.slice(0, 4).map((product) => (
                <ProductCard key={product.id} product={product} preferPhoto />
              ))}
            </div>
          </div>
        )}

        {highlights.newArrivals.length > 0 && (
          <div>
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
              <div>
                <div className="inline-flex items-center gap-2 text-[11px] uppercase tracking-[0.22em] font-semibold text-[#66512D]">
                  <Sparkles className="w-4 h-4 text-[#D4AF67]" />
                  <span>Latest Atelier Releases</span>
                </div>
                <h2 className="font-serif text-3xl sm:text-4xl font-semibold text-[#090909] mt-1">
                  New Arrivals
                </h2>
              </div>
              <button
                type="button"
                onClick={() => navigate('/products?collection=new_arrival&sort=newest')}
                className="text-xs font-semibold uppercase tracking-widest text-[#66512D] hover:text-[#090909] inline-flex items-center gap-1.5 cursor-pointer"
              >
                <span>See All New Arrivals</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
              {highlights.newArrivals.slice(0, 4).map((product) => (
                <ProductCard key={product.id} product={product} />
              ))}
            </div>
          </div>
        )}
      </section>

      {/* 7. Featured Partner Houses / Brands */}
      {highlights.featuredBrands.length > 0 && (
        <section className="bg-[#090909] text-[#F7F5F0] py-14 border-y border-[#D4AF67]/25">
          <div className="max-w-7xl mx-auto px-4 sm:px-6">
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
              <div>
                <p className="text-[11px] uppercase tracking-[0.22em] font-semibold text-[#D4AF67]">
                  House Directory
                </p>
                <h2 className="font-serif text-3xl sm:text-4xl font-semibold text-[#F7F5F0] mt-1">
                  Featured Brands &amp; Studios
                </h2>
              </div>
              <button
                type="button"
                onClick={() => navigate('/products')}
                className="text-xs font-semibold uppercase tracking-widest text-[#D4AF67] hover:underline cursor-pointer"
              >
                Browse Full Directory →
              </button>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3.5">
              {highlights.featuredBrands.slice(0, 12).map((b) => (
                <button
                  key={b.name}
                  type="button"
                  onClick={() => navigate(`/products?brand=${encodeURIComponent(b.name)}`)}
                  className="p-4 rounded-xl bg-[#171717] border border-white/10 hover:border-[#D4AF67] text-left transition-all cursor-pointer group"
                >
                  <p className="text-sm font-semibold text-[#F7F5F0] group-hover:text-[#D4AF67] truncate">
                    {b.name}
                  </p>
                  <p className="text-[11px] text-neutral-400 mt-1 font-mono tabular-nums">
                    {b.count} Listings
                  </p>
                </button>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* 8. Recently Viewed (renders once client explores any product) */}
      {recentProducts.length > 0 && (
        <section className="max-w-7xl mx-auto px-4 sm:px-6 pt-14">
          <div className="flex items-center justify-between gap-4 mb-6">
            <div className="flex items-center gap-2">
              <Clock className="w-4 h-4 text-[#66512D]" />
              <h2 className="font-serif text-2xl sm:text-3xl font-semibold text-[#090909]">
                Recently Viewed Pieces
              </h2>
            </div>
            <button
              type="button"
              onClick={() => navigate('/products')}
              className="text-xs font-semibold text-[#66512D] hover:underline cursor-pointer"
            >
              Continue Exploring →
            </button>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {recentProducts.map((p) => (
              <ProductCard key={p.id} product={p} />
            ))}
          </div>
        </section>
      )}

      {/* 9. Client & Partner Perspectives (Testimonials) */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 py-14">
        <div className="mb-8">
          <p className="text-[11px] uppercase tracking-[0.22em] font-semibold text-[#66512D]">
            Clientele &amp; Maison Feedback
          </p>
          <h2 className="font-serif text-3xl sm:text-4xl font-semibold text-[#090909] mt-1">
            Trusted Across Buyers &amp; Independent Sellers
          </h2>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {TESTIMONIALS.map((item) => (
            <blockquote
              key={item.author}
              className="bg-[#FFFFFF] border border-[#E6E1D6] rounded-xl p-6 flex flex-col justify-between gap-5"
            >
              <div>
                <Quote className="w-5 h-5 text-[#D4AF67] mb-3" />
                <p className="text-sm text-[#171717] leading-relaxed">
                  “{item.quote}”
                </p>
              </div>
              <footer className="pt-3 border-t border-[#E6E1D6]">
                <p className="text-sm font-semibold text-[#090909]">{item.author}</p>
                <p className="text-xs text-[#66512D]">{item.role}</p>
              </footer>
            </blockquote>
          ))}
        </div>
      </section>

      {/* 10. Private Client Newsletter Signup (SQLite Persistent) */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 pb-16">
        <div className="bg-[#090909] text-[#F7F5F0] rounded-2xl border border-[#D4AF67]/35 p-8 sm:p-12 grid lg:grid-cols-12 gap-8 items-center">
          <div className="lg:col-span-6 space-y-3">
            <p className="text-[11px] uppercase tracking-[0.22em] text-[#D4AF67] font-semibold">
              Private Client List
            </p>
            <h2 className="font-serif text-3xl sm:text-4xl font-semibold text-[#F7F5F0]">
              Receive Curated Releases &amp; Partner Launches
            </h2>
            <p className="text-sm text-[#F5F5F5]/75 leading-relaxed">
              Early previews of seasonal Verified Seller allocations, collector editions, and editorial pantry arrivals.
            </p>
          </div>

          <form onSubmit={handleNewsletterSubmit} className="lg:col-span-6 space-y-3">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <input
                type="text"
                value={newsletterName}
                onChange={(e) => setNewsletterName(e.target.value)}
                placeholder="Your Name (optional)"
                className="h-11 px-4 rounded-lg bg-[#171717] border border-white/15 text-sm text-[#F7F5F0] placeholder:text-neutral-400 focus:outline-none focus:border-[#D4AF67]"
              />
              <input
                type="email"
                required
                value={newsletterEmail}
                onChange={(e) => setNewsletterEmail(e.target.value)}
                placeholder="client@domain.com"
                className="h-11 px-4 rounded-lg bg-[#171717] border border-white/15 text-sm text-[#F7F5F0] placeholder:text-neutral-400 focus:outline-none focus:border-[#D4AF67]"
              />
            </div>
            <div className="flex flex-wrap items-center justify-between gap-3">
              <button
                type="submit"
                disabled={submittingNews}
                className="px-6 py-3 rounded-lg bg-[#D4AF67] hover:bg-[#B8944F] disabled:opacity-60 text-[#090909] text-xs font-bold uppercase tracking-widest transition-colors cursor-pointer"
              >
                {submittingNews ? 'Subscribing...' : 'Join Private Dispatch'}
              </button>
              <button
                type="button"
                onClick={() => navigate('/seller-register')}
                className="text-xs text-[#D4AF67] hover:underline font-medium cursor-pointer"
              >
                Interested in selling? Apply as a Partner →
              </button>
            </div>
            {newsletterStatus && (
              <p
                className={`text-xs flex items-center gap-1.5 pt-1 ${
                  newsletterStatus.type === 'ok' ? 'text-[#D4AF67]' : 'text-red-400'
                }`}
              >
                {newsletterStatus.type === 'ok' && <CheckCircle2 className="w-4 h-4 shrink-0" />}
                <span>{newsletterStatus.text}</span>
              </p>
            )}
          </form>
        </div>
      </section>
    </div>
  );
}
