import React from 'react';
import { Heart, Scale, ShieldCheck, ShoppingBag, Star } from 'lucide-react';
import { useStore } from '../context/StoreContext.tsx';
import { formatINR, Product } from '../shared/marketplace.ts';
import { ProductVisual } from './ProductVisual.tsx';

interface ProductCardProps {
  product: Product;
  preferPhoto?: boolean;
}

export function ProductCard({ product, preferPhoto = false }: ProductCardProps) {
  const {
    navigate,
    addToCart,
    toggleWishlist,
    isWishlisted,
    toggleCompare,
    isCompared,
  } = useStore();
  const wishlisted = isWishlisted(product.id);
  const compared = isCompared(product.id);
  const isVerifiedSeller = product.listingSource === 'verified_seller';

  return (
    <article className="group bg-[#FFFFFF] border border-[#E6E1D6] rounded-xl overflow-hidden flex flex-col transition-all duration-200 hover:-translate-y-0.5 hover:shadow-lg hover:border-[#D4AF67]">
      <div className="relative aspect-[4/3] w-full bg-[#F7F5F0] border-b border-[#E6E1D6]">
        <button
          type="button"
          onClick={() => navigate(`/product/${product.id}`)}
          className="w-full h-full block text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D4AF67]"
          aria-label={`View ${product.title}`}
        >
          <ProductVisual product={product} mode="card" preferPhoto={preferPhoto} />
        </button>

        <div className="absolute top-2.5 right-2.5 flex flex-col gap-1.5">
          <button
            type="button"
            onClick={() => toggleWishlist(product)}
            aria-label={wishlisted ? `Remove ${product.title} from wishlist` : `Save ${product.title} to wishlist`}
            className={`w-9 h-9 rounded-full flex items-center justify-center transition-colors border shadow-sm cursor-pointer ${
              wishlisted
                ? 'bg-[#090909] text-[#D4AF67] border-[#D4AF67]'
                : 'bg-[#F7F5F0]/95 text-[#171717] border-[#E6E1D6] hover:border-[#D4AF67] hover:text-[#66512D]'
            }`}
          >
            <Heart className={`w-4 h-4 ${wishlisted ? 'fill-current' : ''}`} />
          </button>
          <button
            type="button"
            onClick={() => toggleCompare(product)}
            aria-label={compared ? `Remove ${product.title} from comparison` : `Compare ${product.title}`}
            title={compared ? 'In comparison' : 'Compare specifications'}
            className={`w-9 h-9 rounded-full flex items-center justify-center transition-colors border shadow-sm cursor-pointer ${
              compared
                ? 'bg-[#D4AF67] text-[#090909] border-[#D4AF67]'
                : 'bg-[#F7F5F0]/95 text-[#171717] border-[#E6E1D6] hover:border-[#D4AF67] hover:text-[#66512D]'
            }`}
          >
            <Scale className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      <div className="p-4 flex flex-col flex-1 justify-between gap-3">
        <div>
          {/* Unboxed luxury metadata line */}
          <div className="flex items-center justify-between gap-2 text-[11px] font-medium mb-1.5">
            <span className="uppercase tracking-widest text-[#66512D] font-semibold truncate">
              {product.brand}
            </span>
            {isVerifiedSeller ? (
              <span className="inline-flex items-center gap-1 text-[#090909] font-semibold shrink-0">
                <ShieldCheck className="w-3.5 h-3.5 text-[#D4AF67]" />
                <span>Verified Seller</span>
              </span>
            ) : (
              <span className="text-[#171717]/60 shrink-0">{product.demoLabel}</span>
            )}
          </div>

          <button
            type="button"
            onClick={() => navigate(`/product/${product.id}`)}
            className="text-left w-full focus-visible:outline-none focus-visible:underline"
          >
            <h3 className="text-[14px] sm:text-[15px] font-semibold text-[#090909] leading-snug line-clamp-2 group-hover:text-[#66512D] transition-colors">
              {product.title}
            </h3>
          </button>

          <div className="mt-2 flex items-center gap-2 text-xs text-[#171717]/75 tabular-nums">
            {product.reviewCount > 0 ? (
              <>
                <span className="inline-flex items-center gap-1 font-semibold text-[#090909]">
                  <Star className="w-3.5 h-3.5 fill-[#D4AF67] text-[#D4AF67]" />
                  {product.rating.toFixed(1)}
                </span>
                <span className="text-[#171717]/50">({product.reviewCount})</span>
              </>
            ) : (
              <span className="text-[11px] font-medium text-[#66512D]">New Listing</span>
            )}
            <span aria-hidden="true" className="text-[#E6E1D6]">·</span>
            <span className="truncate text-[11px] text-[#66512D]">
              {product.fulfillmentMode === 'zasa_managed' ? 'ZA-SA Express' : 'Merchant Direct'}
            </span>
          </div>

          {((product.sizes && product.sizes.length > 0) || (product.colors && product.colors.length > 0)) && (
            <p className="mt-1 text-[11px] text-[#171717]/60 truncate font-mono">
              {[
                product.sizes && product.sizes.length > 0 ? `Sizes: ${product.sizes.slice(0, 4).join(', ')}` : '',
                product.colors && product.colors.length > 0 ? `${product.colors.length} Colours` : '',
              ]
                .filter(Boolean)
                .join(' · ')}
            </p>
          )}
        </div>

        <div className="pt-3 border-t border-[#E6E1D6]/80 flex items-end justify-between gap-2">
          <div className="min-w-0">
            <div className="flex items-baseline gap-1.5 tabular-nums">
              <span className="text-base sm:text-lg font-bold text-[#090909] font-mono">
                {formatINR(product.price)}
              </span>
              <span className="text-xs text-[#171717]/45 line-through font-mono">
                {formatINR(product.mrp)}
              </span>
            </div>
            <p className="text-[11px] font-medium text-[#66512D] tabular-nums truncate">
              {product.stock <= 0
                ? 'Out of Stock'
                : product.stock < 10
                  ? `Only ${product.stock} left · ${product.sellerName}`
                  : `${product.discountPercent}% off · ${product.sellerName}`}
            </p>
          </div>

          <button
            type="button"
            disabled={product.stock <= 0}
            onClick={() => addToCart(product)}
            className="min-h-[40px] px-3.5 py-2 rounded-lg bg-[#090909] hover:bg-[#D4AF67] text-[#F7F5F0] hover:text-[#090909] disabled:opacity-40 disabled:pointer-events-none text-xs font-semibold inline-flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <ShoppingBag className="w-3.5 h-3.5" />
            <span>{product.stock <= 0 ? 'Sold Out' : 'Add'}</span>
          </button>
        </div>
      </div>
    </article>
  );
}
