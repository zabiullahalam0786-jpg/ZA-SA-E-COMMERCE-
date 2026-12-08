import React, { useState } from 'react';
import {
  Award,
  Camera,
  Coffee,
  Cpu,
  Dumbbell,
  Headphones,
  Home,
  Laptop,
  Package,
  Shirt,
  ShoppingBag,
  Sparkles,
  Utensils,
  Watch,
} from 'lucide-react';
import { CategorySlug, Product } from '../shared/marketplace.ts';

interface ProductVisualProps {
  product: Product;
  mode?: 'card' | 'detail';
  preferPhoto?: boolean;
  overrideSrc?: string;
}

const CATEGORY_STUDIO_META: Record<
  string,
  { surface: string; accent: string; secondary: string }
> = {
  grocery: {
    surface: 'from-[#F7F5F0] via-[#FBF9F5] to-[#EFEAE0]',
    accent: '#66512D',
    secondary: '#D4AF67',
  },
  fashion: {
    surface: 'from-[#171717] via-[#121212] to-[#090909]',
    accent: '#D4AF67',
    secondary: '#F7F5F0',
  },
  'mens-clothing': {
    surface: 'from-[#171717] via-[#121212] to-[#090909]',
    accent: '#D4AF67',
    secondary: '#F7F5F0',
  },
  'womens-clothing': {
    surface: 'from-[#F5F2EB] via-[#FBF9F4] to-[#EDE6D6]',
    accent: '#66512D',
    secondary: '#D4AF67',
  },
  'kids-clothing': {
    surface: 'from-[#F7F5F0] via-[#FBF9F5] to-[#EFEAE0]',
    accent: '#66512D',
    secondary: '#D4AF67',
  },
  footwear: {
    surface: 'from-[#181818] via-[#111111] to-[#090909]',
    accent: '#D4AF67',
    secondary: '#F5F5F5',
  },
  'bags-accessories': {
    surface: 'from-[#171717] via-[#121212] to-[#090909]',
    accent: '#D4AF67',
    secondary: '#F7F5F0',
  },
  'watches-jewellery': {
    surface: 'from-[#141414] via-[#090909] to-[#1B1A17]',
    accent: '#D4AF67',
    secondary: '#F7F5F0',
  },
  electronics: {
    surface: 'from-[#141414] via-[#090909] to-[#1B1A17]',
    accent: '#D4AF67',
    secondary: '#9E8550',
  },
  'home-kitchen': {
    surface: 'from-[#F7F5F0] via-[#F5F5F5] to-[#EAE4D7]',
    accent: '#66512D',
    secondary: '#090909',
  },
  beauty: {
    surface: 'from-[#F5F2EB] via-[#FBF9F4] to-[#EDE6D6]',
    accent: '#66512D',
    secondary: '#D4AF67',
  },
  'sports-fitness': {
    surface: 'from-[#181818] via-[#111111] to-[#090909]',
    accent: '#D4AF67',
    secondary: '#F5F5F5',
  },
  'books-stationery': {
    surface: 'from-[#F7F5F0] via-[#FBF9F5] to-[#EFEAE0]',
    accent: '#66512D',
    secondary: '#D4AF67',
  },
  'toys-games': {
    surface: 'from-[#F5F2EB] via-[#FBF9F4] to-[#EDE6D6]',
    accent: '#66512D',
    secondary: '#D4AF67',
  },
  accessories: {
    surface: 'from-[#171717] via-[#121212] to-[#090909]',
    accent: '#D4AF67',
    secondary: '#F7F5F0',
  },
  'winter-wear': {
    surface: 'from-[#181818] via-[#111111] to-[#090909]',
    accent: '#D4AF67',
    secondary: '#F5F5F5',
  },
  'home-cleaning': {
    surface: 'from-[#F7F5F0] via-[#FBF9F5] to-[#EFEAE0]',
    accent: '#66512D',
    secondary: '#D4AF67',
  },
  kitchen: {
    surface: 'from-[#F7F5F0] via-[#F5F5F5] to-[#EAE4D7]',
    accent: '#66512D',
    secondary: '#090909',
  },
  'personal-care': {
    surface: 'from-[#F5F2EB] via-[#FBF9F4] to-[#EDE6D6]',
    accent: '#66512D',
    secondary: '#D4AF67',
  },
  'home-living': {
    surface: 'from-[#F7F5F0] via-[#FBF9F5] to-[#EFEAE0]',
    accent: '#66512D',
    secondary: '#D4AF67',
  },
  'mobile-accessories': {
    surface: 'from-[#141414] via-[#090909] to-[#1B1A17]',
    accent: '#D4AF67',
    secondary: '#9E8550',
  },
};

function renderStudioIllustration(product: Product) {
  const isDarkStage =
    product.category === 'electronics' ||
    product.category === 'fashion' ||
    product.category === 'sports-fitness';
  const strokeMain = isDarkStage ? '#F7F5F0' : '#090909';
  const fillBody = isDarkStage ? '#222222' : '#171717';
  const gold = '#D4AF67';
  const mutedGold = '#66512D';

  switch (product.visualType) {
    case 'headphones':
    case 'earbuds':
      return (
        <svg viewBox="0 0 160 120" className="w-3/4 h-3/4 drop-shadow-sm" aria-hidden="true">
          <path d="M40 66 C40 34, 120 34, 120 66" fill="none" stroke={strokeMain} strokeWidth="7" strokeLinecap="round" />
          <rect x="28" y="58" width="18" height="36" rx="9" fill={fillBody} stroke={gold} strokeWidth="1.5" />
          <rect x="114" y="58" width="18" height="36" rx="9" fill={fillBody} stroke={gold} strokeWidth="1.5" />
          <rect x="31" y="65" width="3" height="22" rx="1.5" fill={gold} />
          <rect x="126" y="65" width="3" height="22" rx="1.5" fill={gold} />
        </svg>
      );
    case 'laptop':
    case 'monitor':
    case 'tablet':
      return (
        <svg viewBox="0 0 160 120" className="w-3/4 h-3/4 drop-shadow-sm" aria-hidden="true">
          <rect x="28" y="24" width="104" height="64" rx="5" fill="#171717" stroke={gold} strokeWidth="1.5" />
          <rect x="34" y="30" width="92" height="52" rx="2" fill="#090909" stroke={mutedGold} strokeWidth="1" />
          <line x1="48" y1="56" x2="112" y2="56" stroke={gold} strokeWidth="1.5" strokeOpacity="0.5" />
          <path d="M18 92 H142 L134 100 H26 Z" fill={strokeMain} fillOpacity="0.85" />
        </svg>
      );
    case 'smartwatch':
    case 'watch':
    case 'smart-watch-sport':
      return (
        <svg viewBox="0 0 160 120" className="w-3/4 h-3/4 drop-shadow-sm" aria-hidden="true">
          <rect x="66" y="12" width="28" height="96" rx="5" fill="#262626" />
          <rect x="54" y="34" width="52" height="52" rx="14" fill="#090909" stroke={gold} strokeWidth="2.2" />
          <circle cx="80" cy="60" r="15" fill="none" stroke={gold} strokeWidth="1.5" strokeOpacity="0.7" />
          <path d="M80 49 V60 L88 64" fill="none" stroke="#F7F5F0" strokeWidth="2" strokeLinecap="round" />
        </svg>
      );
    case 'kettlebell':
      return (
        <svg viewBox="0 0 160 120" className="w-3/4 h-3/4 drop-shadow-sm" aria-hidden="true">
          <path d="M62 42 C62 24, 98 24, 98 42" fill="none" stroke={strokeMain} strokeWidth="8" strokeLinecap="round" />
          <path d="M68 27 H92" stroke={gold} strokeWidth="6" strokeLinecap="round" />
          <ellipse cx="80" cy="70" rx="30" ry="28" fill="#171717" stroke={gold} strokeWidth="1.5" />
          <line x1="60" y1="96" x2="100" y2="96" stroke={gold} strokeWidth="3" strokeLinecap="round" />
        </svg>
      );
    case 'tennis-racket':
      return (
        <svg viewBox="0 0 160 120" className="w-3/4 h-3/4 drop-shadow-sm" aria-hidden="true">
          <ellipse cx="80" cy="46" rx="24" ry="30" fill="none" stroke={strokeMain} strokeWidth="4.5" />
          <line x1="64" y1="30" x2="96" y2="30" stroke={gold} strokeWidth="0.9" strokeOpacity="0.55" />
          <line x1="59" y1="45" x2="101" y2="45" stroke={gold} strokeWidth="0.9" strokeOpacity="0.55" />
          <line x1="64" y1="60" x2="96" y2="60" stroke={gold} strokeWidth="0.9" strokeOpacity="0.55" />
          <line x1="80" y1="18" x2="80" y2="74" stroke={gold} strokeWidth="0.9" strokeOpacity="0.55" />
          <path d="M68 72 L77 88 H83 L92 72" fill="none" stroke={strokeMain} strokeWidth="3" />
          <rect x="76" y="88" width="8" height="22" rx="2" fill={gold} />
        </svg>
      );
    case 'yoga-mat':
      return (
        <svg viewBox="0 0 160 120" className="w-3/4 h-3/4 drop-shadow-sm" aria-hidden="true">
          <rect x="34" y="42" width="92" height="36" rx="18" fill="#171717" stroke={gold} strokeWidth="2" />
          <ellipse cx="110" cy="60" rx="14" ry="18" fill="#090909" stroke={gold} strokeWidth="1.5" />
          <ellipse cx="110" cy="60" rx="6" ry="8" fill={mutedGold} />
        </svg>
      );
    case 'dumbbell-set':
    case 'recovery-gun':
    case 'protein-shaker':
    case 'cycling-helmet':
      return (
        <svg viewBox="0 0 160 120" className="w-3/4 h-3/4 drop-shadow-sm" aria-hidden="true">
          <rect x="44" y="56" width="72" height="8" rx="3" fill={gold} />
          <rect x="32" y="38" width="14" height="44" rx="4" fill="#171717" stroke={strokeMain} strokeWidth="1.5" />
          <rect x="24" y="44" width="8" height="32" rx="3" fill="#2A2A2A" stroke={gold} strokeWidth="1" />
          <rect x="114" y="38" width="14" height="44" rx="4" fill="#171717" stroke={strokeMain} strokeWidth="1.5" />
          <rect x="128" y="44" width="8" height="32" rx="3" fill="#2A2A2A" stroke={gold} strokeWidth="1" />
        </svg>
      );
    case 'serum-dropper':
    case 'olive-oil':
    case 'perfume':
    case 'mist-spray':
      return (
        <svg viewBox="0 0 160 120" className="w-3/4 h-3/4 drop-shadow-sm" aria-hidden="true">
          <rect x="68" y="18" width="24" height="16" rx="4" fill="#090909" />
          <rect x="64" y="34" width="32" height="10" rx="2" fill={gold} />
          <rect x="54" y="44" width="52" height="58" rx="8" fill="#171717" stroke={mutedGold} strokeWidth="1.5" />
          <rect x="62" y="56" width="36" height="30" rx="2" fill="#F7F5F0" />
          <line x1="68" y1="67" x2="92" y2="67" stroke={mutedGold} strokeWidth="2.2" />
          <line x1="71" y1="75" x2="89" y2="75" stroke={gold} strokeWidth="1.8" />
        </svg>
      );
    case 'cream-jar':
    case 'honey-jar':
    case 'ghee-jar':
    case 'spice-jar':
    case 'storage-jars':
      return (
        <svg viewBox="0 0 160 120" className="w-3/4 h-3/4 drop-shadow-sm" aria-hidden="true">
          <rect x="46" y="32" width="68" height="14" rx="4" fill={gold} />
          <rect x="42" y="46" width="76" height="52" rx="10" fill="#171717" stroke="#090909" strokeWidth="2" />
          <rect x="54" y="60" width="52" height="24" rx="3" fill="#F7F5F0" />
          <line x1="62" y1="72" x2="98" y2="72" stroke={mutedGold} strokeWidth="2.2" />
        </svg>
      );
    case 'kettle':
    case 'espresso':
    case 'french-press':
    case 'air-fryer':
      return (
        <svg viewBox="0 0 160 120" className="w-3/4 h-3/4 drop-shadow-sm" aria-hidden="true">
          <path d="M54 34 H106 L114 96 H46 Z" fill="#171717" stroke="#090909" strokeWidth="1.5" />
          <path d="M48 76 C32 76, 32 42, 24 38" fill="none" stroke="#171717" strokeWidth="5" strokeLinecap="round" />
          <path d="M108 44 H124 V78 H111" fill="none" stroke="#171717" strokeWidth="5" strokeLinecap="round" />
          <rect x="42" y="96" width="76" height="7" rx="2" fill={gold} />
        </svg>
      );
    case 'blazer':
    case 'shirt':
    case 'kurta':
    case 'coat':
    case 'hoodie':
    case 'polo':
    case 'sweater':
      return (
        <svg viewBox="0 0 160 120" className="w-3/4 h-3/4 drop-shadow-sm" aria-hidden="true">
          <path
            d="M52 24 L30 42 L40 58 L50 50 V98 H110 V50 L120 58 L130 42 L108 24 L92 32 C85 38, 75 38, 68 32 Z"
            fill="#1D1D1D"
            stroke={gold}
            strokeWidth="1.4"
          />
          <path d="M68 32 L80 56 L92 32" fill="none" stroke="#F7F5F0" strokeWidth="1.8" />
          <circle cx="80" cy="68" r="2.3" fill={gold} />
          <circle cx="80" cy="80" r="2.3" fill={gold} />
        </svg>
      );
    case 'sneakers':
    case 'boots':
    case 'running-shoe':
      return (
        <svg viewBox="0 0 160 120" className="w-3/4 h-3/4 drop-shadow-sm" aria-hidden="true">
          <path d="M32 74 C38 56, 56 44, 72 44 L96 66 L126 70 C134 72, 134 86, 124 88 H34 C28 88, 28 80, 32 74 Z" fill="#171717" stroke={strokeMain} strokeWidth="2.5" />
          <path d="M32 84 H130" stroke={gold} strokeWidth="4" strokeLinecap="round" />
          <line x1="74" y1="54" x2="86" y2="52" stroke={gold} strokeWidth="2.2" />
          <line x1="80" y1="60" x2="92" y2="58" stroke={gold} strokeWidth="2.2" />
        </svg>
      );
    default:
      return (
        <svg viewBox="0 0 160 120" className="w-3/4 h-3/4 drop-shadow-sm" aria-hidden="true">
          <rect x="44" y="26" width="72" height="72" rx="12" fill="#171717" stroke={gold} strokeWidth="1.8" />
          <rect x="56" y="42" width="48" height="26" rx="4" fill={gold} fillOpacity="0.18" />
          <circle cx="80" cy="82" r="4.5" fill={gold} />
        </svg>
      );
  }
}

function getCategoryIcon(category: CategorySlug) {
  switch (category) {
    case 'grocery':
      return <Coffee className="w-3.5 h-3.5 text-[#66512D]" />;
    case 'fashion':
      return <Shirt className="w-3.5 h-3.5 text-[#D4AF67]" />;
    case 'electronics':
      return <Cpu className="w-3.5 h-3.5 text-[#D4AF67]" />;
    case 'home-kitchen':
      return <Home className="w-3.5 h-3.5 text-[#66512D]" />;
    case 'beauty':
      return <Sparkles className="w-3.5 h-3.5 text-[#66512D]" />;
    case 'sports-fitness':
      return <Dumbbell className="w-3.5 h-3.5 text-[#D4AF67]" />;
    default:
      return <Package className="w-3.5 h-3.5 text-[#D4AF67]" />;
  }
}

export function ProductVisual({
  product,
  mode = 'card',
  preferPhoto = false,
  overrideSrc,
}: ProductVisualProps) {
  const [imgError, setImgError] = useState(false);
  const palette = CATEGORY_STUDIO_META[product.category] ?? CATEGORY_STUDIO_META.electronics;
  const activeSrc = overrideSrc || product.image;
  const hasUploadedPhoto =
    activeSrc.startsWith('/uploads/') ||
    activeSrc.startsWith('http') ||
    Boolean(overrideSrc);
  const isDarkStage =
    product.category === 'electronics' ||
    product.category === 'fashion' ||
    product.category === 'sports-fitness';
  const showPhoto =
    !imgError &&
    (preferPhoto ||
      hasUploadedPhoto ||
      product.isFeatured ||
      product.listingSource === 'verified_seller');

  return (
    <div
      className={`relative w-full h-full overflow-hidden bg-gradient-to-br ${palette.surface} flex items-center justify-center`}
    >
      {showPhoto ? (
        <img
          src={activeSrc}
          alt={`${product.title} — ${product.brand}`}
          loading="lazy"
          decoding="async"
          referrerPolicy="no-referrer"
          onError={() => setImgError(true)}
          className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-[1.04]"
        />
      ) : (
        <div className="w-full h-full flex flex-col items-center justify-center p-4">
          <div className="w-full h-full flex items-center justify-center">
            {renderStudioIllustration(product)}
          </div>
          <div
            className={`absolute bottom-2.5 left-3 right-3 flex items-center justify-between text-[10px] font-mono ${
              isDarkStage ? 'text-[#D4AF67]/90' : 'text-[#66512D]'
            }`}
          >
            <span className="inline-flex items-center gap-1.5 truncate">
              {getCategoryIcon(product.category)}
              <span className="truncate">{product.subcategory}</span>
            </span>
            <span className="shrink-0">{product.sku}</span>
          </div>
        </div>
      )}

      {mode === 'card' && showPhoto && (
        <div className="absolute bottom-0 inset-x-0 bg-gradient-to-t from-[#090909]/85 via-[#090909]/35 to-transparent px-3 py-2 flex items-center justify-between text-[10px] text-[#F7F5F0]">
          <span className="font-medium truncate">{product.subcategory}</span>
          <span className="font-mono text-[#D4AF67] shrink-0">{product.sku}</span>
        </div>
      )}

      <span className="sr-only">
        <Headphones />
        <Laptop />
        <Watch />
        <Camera />
        <Utensils />
        <ShoppingBag />
        <Award />
      </span>
    </div>
  );
}
