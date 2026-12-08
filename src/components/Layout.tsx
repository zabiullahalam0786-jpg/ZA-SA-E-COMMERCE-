import React, { useEffect, useRef, useState } from 'react';
import {
  Bell,
  Grid2x2,
  Heart,
  Home,
  Menu,
  Scale,
  Search,
  ShoppingCart,
  Store,
  User,
  X,
} from 'lucide-react';
import { useStore } from '../context/StoreContext.tsx';
import { formatINR, SearchSuggestionResponse } from '../shared/marketplace.ts';
import { CompareModal } from './CompareModal.tsx';

export function Layout({ children }: { children: React.ReactNode }) {
  const {
    currentPath,
    navigate,
    searchQuery,
    submitSearch,
    cartCount,
    wishlistIds,
    compareIds,
    setCompareModalOpen,
    banners,
    totalApprovedProducts,
    user,
    adminUser,
    sellerUser,
    categories,
    siteSettings,
    toast,
  } = useStore();

  const [localSearch, setLocalSearch] = useState(searchQuery);
  const [suggestions, setSuggestions] = useState<SearchSuggestionResponse | null>(null);
  const [suggestOpen, setSuggestOpen] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [mobileSearchOpen, setMobileSearchOpen] = useState(false);
  const [announceDismissed, setAnnounceDismissed] = useState(false);

  const searchBoxRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    setLocalSearch(searchQuery);
  }, [searchQuery]);

  useEffect(() => {
    const q = localSearch.trim();
    if (q.length < 2) {
      setSuggestions(null);
      return;
    }
    const timer = window.setTimeout(async () => {
      try {
        const res = await fetch(`/api/products/suggestions?q=${encodeURIComponent(q)}`);
        if (res.ok) {
          const data = (await res.json()) as SearchSuggestionResponse;
          setSuggestions(data);
        }
      } catch {
        // ignore transient errors
      }
    }, 180);
    return () => window.clearTimeout(timer);
  }, [localSearch]);

  useEffect(() => {
    const onDocClick = (e: MouseEvent) => {
      if (searchBoxRef.current && !searchBoxRef.current.contains(e.target as Node)) {
        setSuggestOpen(false);
      }
    };
    document.addEventListener('mousedown', onDocClick);
    return () => document.removeEventListener('mousedown', onDocClick);
  }, []);

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setSuggestOpen(false);
    submitSearch(localSearch);
    setMobileSearchOpen(false);
  };

  const announcementBanner = banners.find((b) => b.slot === 'announcement' && b.isActive);

  const navLinkClass = (target: string) =>
    `whitespace-nowrap shrink-0 text-sm font-medium transition-colors pb-1 border-b ${
      currentPath === target
        ? 'text-[#D4AF67] border-[#D4AF67]'
        : 'text-[#F5F5F5]/85 border-transparent hover:text-[#F7F5F0] hover:border-[#D4AF67]/60'
    }`;

  return (
    <div className="min-h-screen flex flex-col bg-[#F7F5F0] text-[#090909]">
      {/* Slim Announcement Bar (<=36px) */}
      {!announceDismissed && (
        <div className="bg-[#171717] text-[#F7F5F0] border-b border-[#D4AF67]/25 px-4 py-1.5 text-[11px] flex items-center justify-center gap-3 relative">
          <span className="uppercase tracking-[0.18em] text-[#D4AF67] font-semibold hidden sm:inline">
            {announcementBanner?.kicker || 'ZA-SA ATELIER'}
          </span>
          <span className="truncate text-center text-[#F5F5F5]/90">
            {announcementBanner?.title ||
              `Curated Luxury Marketplace · ${totalApprovedProducts.toLocaleString('en-IN')}+ Approved Listings · Configurable 10% Commission`}
          </span>
          <button
            type="button"
            onClick={() => navigate(announcementBanner?.ctaPath || '/products')}
            className="text-[#D4AF67] hover:underline font-semibold whitespace-nowrap shrink-0 cursor-pointer"
          >
            {announcementBanner?.ctaLabel || 'Explore'} →
          </button>
          <button
            type="button"
            onClick={() => setAnnounceDismissed(true)}
            aria-label="Dismiss announcement"
            className="absolute right-3 text-[#F5F5F5]/60 hover:text-white p-0.5 cursor-pointer"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {/* Desktop Top Bar: Midnight Black 3-zone header */}
      <header className="hidden md:block bg-[#090909] text-[#F7F5F0] border-b border-[#D4AF67]/20">
        <div className="max-w-7xl mx-auto px-6 h-16 flex items-center justify-between gap-8">
          <button
            type="button"
            onClick={() => navigate('/')}
            className="font-serif text-xl font-bold tracking-[0.06em] text-[#F7F5F0] whitespace-nowrap shrink-0 cursor-pointer flex items-center gap-2"
          >
            <span>ZA-SA</span>
            <span className="text-[#D4AF67] font-sans text-[11px] uppercase tracking-[0.22em] font-semibold">
              E-COMMERCE
            </span>
          </button>

          <nav className="flex items-center gap-6" aria-label="Primary navigation">
            <button type="button" onClick={() => navigate('/products')} className={navLinkClass('/products')}>
              Catalog
            </button>
            <button type="button" onClick={() => navigate('/categories')} className={navLinkClass('/categories')}>
              Departments
            </button>
            <button type="button" onClick={() => navigate('/mens-clothing')} className={navLinkClass('/mens-clothing')}>
              Fashion
            </button>
            <button type="button" onClick={() => navigate('/electronics')} className={navLinkClass('/electronics')}>
              Electronics
            </button>
            <button type="button" onClick={() => navigate('/products?maxPrice=199&sort=price-asc')} className={navLinkClass('/budget')}>
              Under ₹199
            </button>
            <button type="button" onClick={() => navigate('/products?collection=daily_deal&sort=price-asc')} className={navLinkClass('/daily-deals')}>
              Daily Deals
            </button>
          </nav>

          <div className="shrink-0 flex items-center gap-2.5">
            {user && (
              <button
                type="button"
                onClick={() => navigate('/account?tab=notifications')}
                aria-label="Client notifications"
                className="px-3 py-2 rounded-lg bg-[#171717] hover:border-[#D4AF67] border border-[#D4AF67]/30 text-[#F7F5F0] text-xs font-semibold inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer tabular-nums"
              >
                <Bell className="w-3.5 h-3.5 text-[#D4AF67]" />
                <span>Alerts ({user.unreadNotifications ?? 0})</span>
              </button>
            )}
            <button
              type="button"
              onClick={() => navigate(user ? '/account' : '/login')}
              className="px-4 py-2 rounded-lg bg-[#D4AF67] hover:bg-[#B8944F] text-[#090909] text-xs font-bold tracking-wide transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              {user ? user.fullName.split(' ')[0] : 'Client Sign In'}
            </button>
          </div>
        </div>
      </header>

      {/* Desktop Luxury Search & Department Sub-Bar */}
      <div className="hidden md:block bg-[#171717] text-[#F5F5F5] border-b border-white/10">
        <div className="max-w-7xl mx-auto px-6 py-2.5 flex items-center justify-between gap-6">
          <div ref={searchBoxRef} className="flex-1 max-w-2xl relative">
            <form onSubmit={handleSearchSubmit} className="relative flex items-center">
              <Search className="w-4 h-4 text-[#D4AF67] absolute left-3.5 pointer-events-none" />
              <input
                type="search"
                value={localSearch}
                onFocus={() => setSuggestOpen(true)}
                onChange={(e) => {
                  setLocalSearch(e.target.value);
                  setSuggestOpen(true);
                }}
                onKeyDown={(e) => {
                  if (e.key === 'Escape') setSuggestOpen(false);
                }}
                placeholder={`Search ${totalApprovedProducts.toLocaleString('en-IN')}+ products, SKUs, luxury houses, or categories...`}
                className="w-full h-10 pl-10 pr-24 rounded-lg bg-[#090909] border border-[#D4AF67]/30 text-sm text-[#F7F5F0] placeholder:text-neutral-400 focus:outline-none focus:border-[#D4AF67]"
              />
              <button
                type="submit"
                className="absolute right-1.5 h-7 px-3.5 rounded-md bg-[#D4AF67] hover:bg-[#F7F5F0] text-[#090909] text-xs font-bold transition-colors cursor-pointer"
              >
                Search
              </button>
            </form>

            {/* Intelligent Search Suggestions Dropdown */}
            {suggestOpen &&
              suggestions &&
              (suggestions.products.length > 0 ||
                suggestions.brands.length > 0 ||
                suggestions.categories.length > 0) && (
                <div className="absolute top-full left-0 right-0 mt-1.5 bg-[#FFFFFF] text-[#090909] rounded-xl border border-[#D4AF67]/50 shadow-2xl z-40 overflow-hidden">
                  {suggestions.categories.length > 0 && (
                    <div className="px-4 py-2 bg-[#F7F5F0] border-b border-[#E6E1D6] flex flex-wrap items-center gap-2 text-xs">
                      <span className="text-[10px] uppercase tracking-widest font-semibold text-[#66512D]">
                        Departments:
                      </span>
                      {suggestions.categories.map((c) => (
                        <button
                          key={c.slug}
                          type="button"
                          onClick={() => {
                            setSuggestOpen(false);
                            navigate(`/${c.slug}`);
                          }}
                          className="font-semibold text-[#090909] hover:text-[#66512D] underline cursor-pointer"
                        >
                          {c.name}
                        </button>
                      ))}
                    </div>
                  )}

                  {suggestions.brands.length > 0 && (
                    <div className="px-4 py-2 border-b border-[#E6E1D6] flex flex-wrap items-center gap-3 text-xs">
                      <span className="text-[10px] uppercase tracking-widest font-semibold text-[#66512D]">
                        Houses:
                      </span>
                      {suggestions.brands.map((brand) => (
                        <button
                          key={brand}
                          type="button"
                          onClick={() => {
                            setSuggestOpen(false);
                            navigate(`/products?brand=${encodeURIComponent(brand)}`);
                          }}
                          className="font-medium text-[#171717] hover:text-[#66512D] cursor-pointer"
                        >
                          {brand}
                        </button>
                      ))}
                    </div>
                  )}

                  {suggestions.products.length > 0 && (
                    <div className="divide-y divide-[#E6E1D6]/70 max-h-80 overflow-y-auto">
                      {suggestions.products.map((item) => (
                        <button
                          key={item.id}
                          type="button"
                          onClick={() => {
                            setSuggestOpen(false);
                            navigate(`/product/${item.id}`);
                          }}
                          className="w-full px-4 py-2.5 flex items-center justify-between gap-3 hover:bg-[#F7F5F0] text-left transition-colors cursor-pointer"
                        >
                          <div className="flex items-center gap-3 min-w-0">
                            <img
                              src={item.image}
                              alt={item.title}
                              className="w-10 h-10 rounded object-cover border border-[#E6E1D6] shrink-0"
                            />
                            <div className="min-w-0">
                              <p className="text-xs font-semibold text-[#090909] truncate">{item.title}</p>
                              <p className="text-[11px] text-[#66512D] font-mono">
                                {item.brand} · {item.sku} ·{' '}
                                {item.listingSource === 'verified_seller' ? 'Verified Seller' : 'Demo'}
                              </p>
                            </div>
                          </div>
                          <span className="text-xs font-mono font-bold text-[#090909] shrink-0">
                            {formatINR(item.price)}
                          </span>
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              )}
          </div>

          <div className="flex items-center gap-4 text-xs font-medium text-[#F5F5F5]/85 shrink-0">
            <button type="button" onClick={() => navigate('/footwear')} className="hover:text-[#D4AF67] whitespace-nowrap cursor-pointer">
              Footwear
            </button>
            <button type="button" onClick={() => navigate('/home-kitchen')} className="hover:text-[#D4AF67] whitespace-nowrap cursor-pointer">
              Home &amp; Kitchen
            </button>
            <button type="button" onClick={() => navigate('/books-stationery')} className="hover:text-[#D4AF67] whitespace-nowrap cursor-pointer">
              Books
            </button>
            <button type="button" onClick={() => navigate('/grocery')} className="hover:text-[#D4AF67] whitespace-nowrap cursor-pointer">
              Grocery
            </button>
            <button
              type="button"
              onClick={() => navigate('/seller-register')}
              className="inline-flex items-center gap-1.5 text-[#D4AF67] hover:text-[#F7F5F0] whitespace-nowrap cursor-pointer font-semibold"
            >
              <Store className="w-3.5 h-3.5" />
              <span>Partner</span>
            </button>
            <button
              type="button"
              onClick={() => navigate(sellerUser ? '/seller' : '/seller/login')}
              className="hover:text-[#D4AF67] whitespace-nowrap cursor-pointer font-medium"
            >
              {sellerUser ? 'Seller Console' : 'Seller Portal'}
            </button>
            <button
              type="button"
              onClick={() => setCompareModalOpen(true)}
              className="inline-flex items-center gap-1.5 hover:text-[#D4AF67] whitespace-nowrap cursor-pointer tabular-nums"
            >
              <Scale className="w-3.5 h-3.5 text-[#D4AF67]" />
              <span>Compare ({compareIds.length})</span>
            </button>
            <button
              type="button"
              onClick={() => navigate('/wishlist')}
              className="inline-flex items-center gap-1.5 hover:text-[#D4AF67] whitespace-nowrap cursor-pointer tabular-nums"
            >
              <Heart className="w-3.5 h-3.5 text-[#D4AF67]" />
              <span>Saved ({wishlistIds.length})</span>
            </button>
            <button
              type="button"
              onClick={() => navigate('/cart')}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#090909] border border-[#D4AF67]/40 text-[#F7F5F0] hover:bg-[#D4AF67] hover:text-[#090909] whitespace-nowrap cursor-pointer tabular-nums transition-colors font-semibold"
            >
              <ShoppingCart className="w-3.5 h-3.5" />
              <span>Bag ({cartCount})</span>
            </button>
          </div>
        </div>
      </div>

      {/* Mobile Compact Sticky Top Bar */}
      <header className="md:hidden sticky top-0 z-30 h-[52px] bg-[#090909] text-[#F7F5F0] px-3 flex items-center justify-between gap-2 border-b border-[#D4AF67]/25">
        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={() => setMobileMenuOpen(true)}
            aria-label="Open navigation menu"
            className="min-w-[44px] min-h-[44px] flex items-center justify-center text-[#F7F5F0]"
          >
            <Menu className="w-5 h-5" />
          </button>
          <button
            type="button"
            onClick={() => navigate('/')}
            className="font-serif text-base font-bold tracking-wider text-[#F7F5F0] whitespace-nowrap"
          >
            ZA-SA <span className="text-[#D4AF67] text-[10px] font-sans">ATELIER</span>
          </button>
        </div>

        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={() => setCompareModalOpen(true)}
            aria-label="Compare items"
            className="min-w-[40px] min-h-[40px] flex items-center justify-center text-[#D4AF67]"
          >
            <Scale className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => setMobileSearchOpen((v) => !v)}
            aria-label="Toggle product search"
            className="min-w-[40px] min-h-[40px] flex items-center justify-center text-[#F5F5F5] hover:text-[#D4AF67]"
          >
            <Search className="w-5 h-5" />
          </button>
          <button
            type="button"
            onClick={() => navigate(user ? '/account' : '/login')}
            aria-label="Account"
            className="min-w-[40px] min-h-[40px] flex items-center justify-center text-[#F5F5F5] hover:text-[#D4AF67]"
          >
            <User className="w-5 h-5" />
          </button>
        </div>
      </header>

      {/* Mobile Expandable Search */}
      {mobileSearchOpen && (
        <div className="md:hidden bg-[#171717] border-b border-[#D4AF67]/25 px-3 py-2.5">
          <form onSubmit={handleSearchSubmit} className="flex items-center gap-2">
            <input
              type="search"
              autoFocus
              value={localSearch}
              onChange={(e) => setLocalSearch(e.target.value)}
              placeholder="Search 1,000+ luxury products..."
              className="flex-1 h-10 px-3 rounded-lg bg-[#090909] border border-[#D4AF67]/30 text-sm text-[#F7F5F0]"
            />
            <button
              type="submit"
              className="h-10 px-4 rounded-lg bg-[#D4AF67] text-[#090909] text-xs font-bold shrink-0"
            >
              Go
            </button>
          </form>
        </div>
      )}

      {/* Mobile Full Slide-Over Navigation Drawer */}
      {mobileMenuOpen && (
        <div className="md:hidden fixed inset-0 z-50 flex">
          <div
            className="fixed inset-0 bg-[#090909]/70 backdrop-blur-xs"
            onClick={() => setMobileMenuOpen(false)}
          />
          <aside className="relative w-72 max-w-[85vw] bg-[#090909] text-[#F7F5F0] h-full overflow-y-auto p-5 flex flex-col justify-between border-r border-[#D4AF67]/30">
            <div>
              <div className="flex items-center justify-between pb-4 border-b border-white/10">
                <span className="font-serif text-lg font-bold tracking-wider">ZA-SA E-COMMERCE</span>
                <button
                  type="button"
                  onClick={() => setMobileMenuOpen(false)}
                  aria-label="Close menu"
                  className="min-w-[44px] min-h-[44px] flex items-center justify-center text-[#D4AF67]"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <div className="mt-4 space-y-1">
                {[
                  { label: 'Home Atelier', path: '/' },
                  { label: `All Products (${totalApprovedProducts.toLocaleString('en-IN')}+)`, path: '/products' },
                  { label: 'Daily Deals & Price Drops', path: '/products?collection=daily_deal&sort=price-asc' },
                  { label: 'Budget Store · Under ₹99', path: '/products?maxPrice=99&sort=price-asc' },
                  { label: 'Budget Store · Under ₹499', path: '/products?maxPrice=499&sort=price-asc' },
                  { label: 'All Departments', path: '/categories' },
                  ...categories.map((c) => ({ label: c.name, path: `/${c.slug}` })),
                ].map((item) => (
                  <button
                    key={item.path}
                    type="button"
                    onClick={() => {
                      navigate(item.path);
                      setMobileMenuOpen(false);
                    }}
                    className={`w-full text-left px-3 py-2.5 rounded-lg text-sm font-medium ${
                      currentPath === item.path
                        ? 'bg-[#171717] text-[#D4AF67] border border-[#D4AF67]/40'
                        : 'text-[#F5F5F5]/85 hover:bg-[#171717]'
                    }`}
                  >
                    {item.label}
                  </button>
                ))}
              </div>

              <div className="mt-5 pt-4 border-t border-white/10 space-y-1">
                {[
                  { label: user ? 'Client Account' : 'Client Sign In', path: user ? '/account' : '/login' },
                  { label: 'Orders & Tracking', path: '/orders' },
                  { label: `Saved Wishlist (${wishlistIds.length})`, path: '/account?tab=wishlist' },
                  { label: 'Coupons & Privé Rewards', path: '/account?tab=rewards' },
                  { label: 'Notifications & Alerts', path: '/account?tab=notifications' },
                  { label: 'Create Client Account', path: '/register' },
                  { label: 'Seller Registration', path: '/seller-register' },
                  { label: sellerUser ? 'Seller Dashboard' : 'Seller Console Sign In', path: sellerUser ? '/seller' : '/seller/login' },
                  { label: adminUser ? 'Super Admin Console' : 'Super Admin Portal', path: adminUser ? '/admin' : '/admin/login' },
                  { label: 'About ZA-SA', path: '/about' },
                  { label: 'Concierge Contact', path: '/contact' },
                ].map((item) => (
                  <button
                    key={item.path}
                    type="button"
                    onClick={() => {
                      navigate(item.path);
                      setMobileMenuOpen(false);
                    }}
                    className="w-full text-left px-3 py-2 rounded-lg text-sm text-[#F5F5F5]/75 hover:text-[#D4AF67] hover:bg-[#171717]"
                  >
                    {item.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="pt-4 border-t border-white/10 text-xs text-neutral-400">
              <p className="font-semibold text-[#D4AF67]">Owner: {siteSettings.ownerName}</p>
              <p className="mt-0.5">{siteSettings.footerCredit}</p>
            </div>
          </aside>
        </div>
      )}

      {/* Main Content */}
      <main className="flex-1 pb-20 md:pb-12">{children}</main>

      {/* Global Side-by-Side Comparison Modal */}
      <CompareModal />

      {/* Toast Notification */}
      {toast && (
        <div
          role="status"
          className="fixed bottom-18 md:bottom-6 right-4 left-4 md:left-auto md:w-96 z-50 px-4 py-3 rounded-xl bg-[#090909] text-[#F7F5F0] text-sm font-medium shadow-2xl border border-[#D4AF67]/40 flex items-center justify-between gap-3"
        >
          <span className="truncate">{toast.text}</span>
          <button
            type="button"
            onClick={() => navigate('/cart')}
            className="text-xs font-semibold text-[#D4AF67] hover:underline whitespace-nowrap shrink-0 cursor-pointer"
          >
            View Bag
          </button>
        </div>
      )}

      {/* Mobile Fixed Bottom Bar */}
      <nav
        aria-label="Mobile bottom navigation"
        className="md:hidden fixed bottom-0 left-0 right-0 z-40 h-14 bg-[#090909]/95 backdrop-blur-md border-t border-[#D4AF67]/25 grid grid-cols-5 items-center text-[#F5F5F5]"
      >
        <button
          type="button"
          onClick={() => navigate('/')}
          className={`h-full flex flex-col items-center justify-center gap-0.5 text-[10px] font-medium ${
            currentPath === '/' ? 'text-[#D4AF67]' : 'text-neutral-300'
          }`}
        >
          <Home className="w-5 h-5" />
          <span>Home</span>
        </button>
        <button
          type="button"
          onClick={() => navigate('/categories')}
          className={`h-full flex flex-col items-center justify-center gap-0.5 text-[10px] font-medium ${
            currentPath === '/categories' ? 'text-[#D4AF67]' : 'text-neutral-300'
          }`}
        >
          <Grid2x2 className="w-5 h-5" />
          <span>Departments</span>
        </button>
        <button
          type="button"
          onClick={() => navigate('/products')}
          className={`h-full flex flex-col items-center justify-center gap-0.5 text-[10px] font-medium ${
            currentPath === '/products' ? 'text-[#D4AF67]' : 'text-neutral-300'
          }`}
        >
          <Search className="w-5 h-5" />
          <span>Catalog</span>
        </button>
        <button
          type="button"
          onClick={() => navigate('/wishlist')}
          className={`h-full flex flex-col items-center justify-center gap-0.5 text-[10px] font-medium ${
            currentPath === '/wishlist' ? 'text-[#D4AF67]' : 'text-neutral-300'
          }`}
        >
          <Heart className="w-5 h-5" />
          <span>Saved ({wishlistIds.length})</span>
        </button>
        <button
          type="button"
          onClick={() => navigate('/cart')}
          className={`h-full flex flex-col items-center justify-center gap-0.5 text-[10px] font-medium ${
            currentPath === '/cart' ? 'text-[#D4AF67]' : 'text-neutral-300'
          }`}
        >
          <ShoppingCart className="w-5 h-5" />
          <span>Bag ({cartCount})</span>
        </button>
      </nav>

      {/* Luxury Midnight Black Footer */}
      <footer className="bg-[#090909] text-[#F5F5F5]/80 border-t border-[#D4AF67]/25 mb-14 md:mb-0">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-14 grid grid-cols-2 md:grid-cols-4 gap-10">
          <div className="col-span-2 md:col-span-1">
            <p className="font-serif text-xl font-bold text-[#F7F5F0] tracking-wider">
              {siteSettings.siteName}
            </p>
            <p className="mt-3 text-xs text-neutral-400 leading-relaxed">
              International luxury multi-vendor marketplace unifying curated flagship demo showcases and verified independent maisons under dual-logistics fulfillment.
            </p>
            <p className="mt-4 text-xs text-[#D4AF67] font-semibold">
              Owner: {siteSettings.ownerName}
            </p>
          </div>

          <div>
            <h3 className="text-[11px] font-semibold uppercase tracking-[0.18em] text-[#D4AF67] mb-3.5">
              Departments
            </h3>
            <ul className="space-y-2 text-xs">
              {categories.map((cat) => (
                <li key={cat.slug}>
                  <button
                    type="button"
                    onClick={() => navigate(`/${cat.slug}`)}
                    className="hover:text-[#D4AF67] transition-colors cursor-pointer"
                  >
                    {cat.name}
                  </button>
                </li>
              ))}
            </ul>
          </div>

          <div>
            <h3 className="text-[11px] font-semibold uppercase tracking-[0.18em] text-[#D4AF67] mb-3.5">
              Marketplace &amp; Governance
            </h3>
            <ul className="space-y-2 text-xs">
              <li>
                <button type="button" onClick={() => navigate('/products')} className="hover:text-[#D4AF67] cursor-pointer">
                  Complete Catalog ({totalApprovedProducts.toLocaleString('en-IN')}+ SKUs)
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => navigate('/products?listingSource=verified_seller')}
                  className="hover:text-[#D4AF67] cursor-pointer"
                >
                  Verified Seller Inventory
                </button>
              </li>
              <li>
                <button type="button" onClick={() => navigate('/account')} className="hover:text-[#D4AF67] cursor-pointer">
                  Client Account
                </button>
              </li>
              <li>
                <button type="button" onClick={() => navigate('/orders')} className="hover:text-[#D4AF67] cursor-pointer">
                  Orders &amp; Tracking
                </button>
              </li>
              <li>
                <button type="button" onClick={() => navigate('/seller-register')} className="hover:text-[#D4AF67] cursor-pointer">
                  Seller Onboarding
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => navigate(sellerUser ? '/seller' : '/seller/login')}
                  className="hover:text-[#D4AF67] cursor-pointer"
                >
                  {sellerUser ? 'Seller Dashboard' : 'Seller Portal Sign In'}
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => navigate(adminUser ? '/admin' : '/admin/login')}
                  className="text-[#D4AF67] hover:underline font-semibold cursor-pointer"
                >
                  {adminUser ? 'Super Admin Console' : 'Super Admin Portal'}
                </button>
              </li>
            </ul>
          </div>

          <div>
            <h3 className="text-[11px] font-semibold uppercase tracking-[0.18em] text-[#D4AF67] mb-3.5">
              House Policies
            </h3>
            <ul className="space-y-2 text-xs">
              <li>
                <button type="button" onClick={() => navigate('/about')} className="hover:text-[#D4AF67] cursor-pointer">
                  About ZA-SA
                </button>
              </li>
              <li>
                <button type="button" onClick={() => navigate('/contact')} className="hover:text-[#D4AF67] cursor-pointer">
                  Concierge Support
                </button>
              </li>
              <li>
                <button type="button" onClick={() => navigate('/privacy-policy')} className="hover:text-[#D4AF67] cursor-pointer">
                  Privacy Policy
                </button>
              </li>
              <li>
                <button type="button" onClick={() => navigate('/terms-of-service')} className="hover:text-[#D4AF67] cursor-pointer">
                  Terms of Service
                </button>
              </li>
              <li>
                <button type="button" onClick={() => navigate('/seller-policy')} className="hover:text-[#D4AF67] cursor-pointer">
                  Seller &amp; 10% Commission Policy
                </button>
              </li>
            </ul>
          </div>
        </div>

        <div className="border-t border-white/10">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 py-4 flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-neutral-400">
            <p>© {new Date().getFullYear()} {siteSettings.siteName}. All rights reserved.</p>
            <p className="font-semibold text-[#D4AF67]">{siteSettings.footerCredit}</p>
          </div>
        </div>
      </footer>
    </div>
  );
}
