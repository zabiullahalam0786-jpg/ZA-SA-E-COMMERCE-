import React, { useEffect, useState } from 'react';
import { Heart, Scale, ShoppingBag, Star, Trash2, X } from 'lucide-react';
import { useStore } from '../context/StoreContext.tsx';
import { formatINR, Product } from '../shared/marketplace.ts';
import { ProductVisual } from './ProductVisual.tsx';

export function CompareModal() {
  const {
    compareIds,
    compareModalOpen,
    setCompareModalOpen,
    toggleCompare,
    clearCompare,
    hydrateProductIds,
    addToCart,
    toggleWishlist,
    isWishlisted,
    navigate,
  } = useStore();

  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!compareModalOpen) return;
    let cancelled = false;
    setLoading(true);
    hydrateProductIds(compareIds)
      .then((list) => {
        if (!cancelled) setProducts(list);
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [compareModalOpen, compareIds, hydrateProductIds]);

  if (!compareModalOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#090909]/80 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-label="Product Comparison"
    >
      <div className="bg-[#F7F5F0] border border-[#D4AF67]/40 rounded-xl w-full max-w-6xl max-h-[90vh] flex flex-col overflow-hidden shadow-2xl animate-lux-enter">
        <div className="bg-[#090909] text-[#F7F5F0] px-6 py-4 flex items-center justify-between border-b border-[#D4AF67]/30">
          <div className="flex items-center gap-3">
            <Scale className="w-5 h-5 text-[#D4AF67]" />
            <div>
              <h2 className="font-serif text-xl font-semibold tracking-tight text-[#F7F5F0]">
                Side-by-Side Specification Comparison
              </h2>
              <p className="text-xs text-[#D4AF67]">
                Comparing {compareIds.length} of 4 selected items
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3">
            {compareIds.length > 0 && (
              <button
                type="button"
                onClick={clearCompare}
                className="text-xs text-[#F5F5F5]/80 hover:text-[#D4AF67] transition-colors cursor-pointer"
              >
                Clear All
              </button>
            )}
            <button
              type="button"
              onClick={() => setCompareModalOpen(false)}
              aria-label="Close comparison"
              className="w-9 h-9 rounded-lg bg-[#171717] hover:bg-[#D4AF67] hover:text-[#090909] text-white flex items-center justify-center transition-colors cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        <div className="flex-1 overflow-auto p-6">
          {loading ? (
            <div className="py-16 text-center text-sm text-[#66512D]">
              Loading product specifications...
            </div>
          ) : products.length === 0 ? (
            <div className="py-16 text-center space-y-3">
              <p className="font-serif text-2xl text-[#090909]">No items selected for comparison</p>
              <p className="text-sm text-[#171717]/70 max-w-md mx-auto">
                Click the compare button on any product card across the catalog to evaluate specifications, delivery modes, and pricing side by side.
              </p>
              <button
                type="button"
                onClick={() => {
                  setCompareModalOpen(false);
                  navigate('/products');
                }}
                className="px-5 py-2.5 rounded-lg bg-[#090909] text-[#F7F5F0] hover:bg-[#D4AF67] hover:text-[#090909] text-xs font-semibold transition-colors cursor-pointer"
              >
                Browse Catalog
              </button>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[680px] border-collapse text-left bg-white border border-[#E5DEC9] rounded-lg overflow-hidden">
                <thead>
                  <tr className="border-b border-[#E5DEC9]">
                    <th className="w-44 p-4 text-xs uppercase tracking-widest font-semibold text-[#66512D] bg-[#F7F5F0]/70 align-top">
                      Attribute
                    </th>
                    {products.map((p) => (
                      <th key={p.id} className="p-4 align-top border-l border-[#E5DEC9] min-w-[200px]">
                        <div className="flex items-start justify-between gap-2 mb-3">
                          <span className="text-[11px] font-mono text-[#66512D]">{p.sku}</span>
                          <button
                            type="button"
                            onClick={() => toggleCompare(p)}
                            aria-label={`Remove ${p.title} from comparison`}
                            className="text-xs text-[#171717]/60 hover:text-[#090909] p-1 cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                        <div className="aspect-[4/3] w-full rounded-lg overflow-hidden border border-[#E5DEC9] mb-3">
                          <ProductVisual product={p} mode="card" preferPhoto />
                        </div>
                        <button
                          type="button"
                          onClick={() => {
                            setCompareModalOpen(false);
                            navigate(`/product/${p.id}`);
                          }}
                          className="text-sm font-semibold text-[#090909] hover:text-[#66512D] text-left line-clamp-2 cursor-pointer"
                        >
                          {p.title}
                        </button>
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E5DEC9] text-xs text-[#171717]">
                  <tr>
                    <td className="p-3.5 font-semibold text-[#66512D] bg-[#F7F5F0]/50">Price &amp; Savings</td>
                    {products.map((p) => (
                      <td key={p.id} className="p-3.5 border-l border-[#E5DEC9] tabular-nums">
                        <div className="font-mono text-base font-bold text-[#090909]">{formatINR(p.price)}</div>
                        <div className="text-[11px] text-[#66512D] mt-0.5">
                          <span className="line-through text-neutral-400 mr-1.5">{formatINR(p.mrp)}</span>
                          {p.discountPercent}% privilege savings
                        </div>
                      </td>
                    ))}
                  </tr>
                  <tr>
                    <td className="p-3.5 font-semibold text-[#66512D] bg-[#F7F5F0]/50">Listing Origin</td>
                    {products.map((p) => (
                      <td key={p.id} className="p-3.5 border-l border-[#E5DEC9] font-medium">
                        {p.listingSource === 'verified_seller'
                          ? 'Verified Seller Inventory'
                          : 'Demo Catalog Listing'}
                      </td>
                    ))}
                  </tr>
                  <tr>
                    <td className="p-3.5 font-semibold text-[#66512D] bg-[#F7F5F0]/50">Brand &amp; Department</td>
                    {products.map((p) => (
                      <td key={p.id} className="p-3.5 border-l border-[#E5DEC9]">
                        <p className="font-semibold text-[#090909]">{p.brand}</p>
                        <p className="text-neutral-500 mt-0.5">{p.subcategory}</p>
                      </td>
                    ))}
                  </tr>
                  <tr>
                    <td className="p-3.5 font-semibold text-[#66512D] bg-[#F7F5F0]/50">Client Rating</td>
                    {products.map((p) => (
                      <td key={p.id} className="p-3.5 border-l border-[#E5DEC9] tabular-nums">
                        <span className="inline-flex items-center gap-1 font-semibold text-[#090909]">
                          <Star className="w-3.5 h-3.5 fill-[#D4AF67] text-[#D4AF67]" />
                          {p.rating.toFixed(1)}
                        </span>
                        <span className="text-neutral-500 ml-1">
                          ({p.reviewCount} {p.isDemo ? 'demo reviews' : 'reviews'})
                        </span>
                      </td>
                    ))}
                  </tr>
                  <tr>
                    <td className="p-3.5 font-semibold text-[#66512D] bg-[#F7F5F0]/50">Delivery &amp; Partner</td>
                    {products.map((p) => (
                      <td key={p.id} className="p-3.5 border-l border-[#E5DEC9]">
                        <p className="font-medium text-[#090909]">
                          {p.fulfillmentMode === 'zasa_managed' ? 'ZA-SA Managed Hub' : 'Seller Managed Dispatch'}
                        </p>
                        <p className="text-neutral-500 mt-0.5">{p.sellerName}</p>
                        <p className="text-[11px] text-[#66512D] mt-0.5">{p.deliveryEstimate}</p>
                      </td>
                    ))}
                  </tr>
                  <tr>
                    <td className="p-3.5 font-semibold text-[#66512D] bg-[#F7F5F0]/50">Availability</td>
                    {products.map((p) => (
                      <td key={p.id} className="p-3.5 border-l border-[#E5DEC9] tabular-nums">
                        {p.stock > 0 ? `${p.stock} units (${p.isDemo ? 'Demo Stock' : 'Live Stock'})` : 'Out of Stock'}
                      </td>
                    ))}
                  </tr>
                  <tr>
                    <td className="p-3.5 font-semibold text-[#66512D] bg-[#F7F5F0]/50">Highlights</td>
                    {products.map((p) => (
                      <td key={p.id} className="p-3.5 border-l border-[#E5DEC9] align-top">
                        <ul className="space-y-1 text-neutral-700 list-disc pl-4">
                          {p.highlights.slice(0, 3).map((h, i) => (
                            <li key={i}>{h}</li>
                          ))}
                        </ul>
                      </td>
                    ))}
                  </tr>
                  <tr>
                    <td className="p-3.5 font-semibold text-[#66512D] bg-[#F7F5F0]/50">Action</td>
                    {products.map((p) => {
                      const saved = isWishlisted(p.id);
                      return (
                        <td key={p.id} className="p-3.5 border-l border-[#E5DEC9] space-y-2">
                          <button
                            type="button"
                            disabled={p.stock <= 0}
                            onClick={() => addToCart(p)}
                            className="w-full py-2.5 px-3 rounded-lg bg-[#090909] hover:bg-[#D4AF67] hover:text-[#090909] disabled:opacity-45 text-white font-semibold inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
                          >
                            <ShoppingBag className="w-3.5 h-3.5" />
                            <span>{p.stock > 0 ? 'Add to Bag' : 'Out of Stock'}</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => toggleWishlist(p)}
                            className={`w-full py-2 px-3 rounded-lg border font-semibold inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer ${
                              saved
                                ? 'bg-[#D4AF67] text-[#090909] border-[#D4AF67]'
                                : 'bg-[#F7F5F0] text-[#090909] border-[#090909]/15 hover:border-[#D4AF67]'
                            }`}
                          >
                            <Heart className={`w-3.5 h-3.5 ${saved ? 'fill-current' : ''}`} />
                            <span>{saved ? 'Saved' : 'Save to Wishlist'}</span>
                          </button>
                        </td>
                      );
                    })}
                  </tr>
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
