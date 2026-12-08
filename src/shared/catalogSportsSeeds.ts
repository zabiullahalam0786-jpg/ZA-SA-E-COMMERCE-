import { CategorySlug, DEFAULT_COMMISSION_RATE, DemoSeller, FulfillmentMode, ListingSource, Product } from './marketplace.ts';

export interface SeedItem {
  title: string;
  brand: string;
  subcategory: string;
  visualType: string;
  price: number;
  mrp: number;
  rating: number;
  reviewCount: number;
  stock: number;
  sellerId: string;
  fulfillmentMode: FulfillmentMode;
  isTrending?: boolean;
  isFeatured?: boolean;
  isBestSeller?: boolean;
  isNewArrival?: boolean;
  isExclusiveDeal?: boolean;
  salesCount?: number;
  listingSource?: ListingSource;
  shortDescription: string;
  variants: string[];
  highlights: string[];
}

export const EXTRA_LUXURY_SELLERS: DemoSeller[] = [
  {
    id: 'seller-apex-athletics',
    storeName: 'Apex Atelier Athletics',
    legalName: 'Apex Performance Gear Pvt Ltd (Demo)',
    city: 'Bengaluru',
    rating: 4.9,
    approvalStatus: 'approved',
    primaryFulfillment: 'zasa_managed',
    commissionRate: DEFAULT_COMMISSION_RATE,
    joinedYear: 2026,
  },
];

export const SPORTS_FITNESS_SEEDS: SeedItem[] = [
  {
    title: 'Obsidian Forged Cast-Iron & Brass Competition Kettlebell 12kg',
    brand: 'Apex Athletics',
    subcategory: 'Strength & Conditioning',
    visualType: 'kettlebell',
    price: 4499,
    mrp: 5999,
    rating: 4.9,
    reviewCount: 318,
    stock: 42,
    sellerId: 'seller-apex-athletics',
    fulfillmentMode: 'zasa_managed',
    isTrending: true,
    isFeatured: true,
    isBestSeller: true,
    shortDescription: 'Single-cast matte charcoal kettlebell featuring CNC-knurled brushed brass collars.',
    variants: ['12kg', '16kg', '20kg', '24kg'],
    highlights: ['Single-mold gravity cast', 'Champagne brass weight collars', 'Flat anti-wobble base'],
  },
  {
    title: 'AeroWeave Carbon-Graphite Pro Court Tennis Racquet',
    brand: 'Veloce Court',
    subcategory: 'Court & Racquet Sports',
    visualType: 'tennis-racket',
    price: 12999,
    mrp: 16999,
    rating: 4.8,
    reviewCount: 204,
    stock: 28,
    sellerId: 'seller-apex-athletics',
    fulfillmentMode: 'zasa_managed',
    isTrending: true,
    isFeatured: true,
    isNewArrival: true,
    shortDescription: 'Torayca 3K woven carbon frame tuned for torsional stability and crisp net touch.',
    variants: ['Grip G2 (4 1/4")', 'Grip G3 (4 3/8")'],
    highlights: ['305g unstrung balance', 'Perimeter vibration dampener', 'Full-grain calfskin grip'],
  },
  {
    title: 'Natural Cork & Vulcanized Obsidian Grip Studio Yoga Mat 5mm',
    brand: 'Kora Movement',
    subcategory: 'Yoga & Mobility',
    visualType: 'yoga-mat',
    price: 3899,
    mrp: 4999,
    rating: 4.9,
    reviewCount: 412,
    stock: 74,
    sellerId: 'seller-zasa-direct',
    fulfillmentMode: 'zasa_managed',
    isBestSeller: true,
    shortDescription: 'Dual-density Portuguese dark cork and tree-rubber studio mat that grips tighter with heat.',
    variants: ['185x68cm Obsidian', '185x68cm Travertine'],
    highlights: ['Antimicrobial dense cork', 'Zero PVC or latex odor', 'Canvas carry sling included'],
  },
  {
    title: 'CarbonPlate Stride Endurance Marathon Running Shoes',
    brand: 'Strata Footwear',
    subcategory: 'Running & Endurance',
    visualType: 'running-shoe',
    price: 9499,
    mrp: 12499,
    rating: 4.8,
    reviewCount: 367,
    stock: 46,
    sellerId: 'seller-apex-athletics',
    fulfillmentMode: 'zasa_managed',
    isTrending: true,
    isExclusiveDeal: true,
    shortDescription: 'Nitrogen-infused PEBA midsole paired with a spooned carbon propulsion plate.',
    variants: ['UK 7 Obsidian/Gold', 'UK 8 Obsidian/Gold', 'UK 9 Slate'],
    highlights: ['198g race weight', 'Full carbon propulsion plate', 'Micro-perforated engineered mono-mesh'],
  },
  {
    title: 'Brushed Steel Double-Wall Vacuum Atelier Hydration Flask 750ml',
    brand: 'Apex Athletics',
    subcategory: 'Recovery & Hydration',
    visualType: 'protein-shaker',
    price: 1899,
    mrp: 2499,
    rating: 4.7,
    reviewCount: 529,
    stock: 112,
    sellerId: 'seller-zasa-direct',
    fulfillmentMode: 'zasa_managed',
    isBestSeller: true,
    shortDescription: 'Copper-lined 18/8 surgical steel bottle with brushed champagne brass leak-proof cap.',
    variants: ['750ml Matte Onyx', '1000ml Matte Onyx'],
    highlights: ['24-hour cold retention', 'Zero metallic taste', 'Laser-knurled collar grip'],
  },
  {
    title: 'WhisperDrive Brushless Deep-Tissue Percussive Recovery Massager',
    brand: 'VoltCore',
    subcategory: 'Recovery & Hydration',
    visualType: 'recovery-gun',
    price: 7999,
    mrp: 11499,
    rating: 4.8,
    reviewCount: 286,
    stock: 39,
    sellerId: 'seller-volt-labs',
    fulfillmentMode: 'zasa_managed',
    isExclusiveDeal: true,
    isNewArrival: true,
    shortDescription: '42dB anodized aluminum percussive therapy device with 12mm amplitude and 5 titanium-plated tips.',
    variants: ['Obsidian Alloy Kit'],
    highlights: ['5-speed OLED display', '2,800 RPM high torque', 'Hardshell travel case'],
  },
  {
    title: 'Hex-Knurled Adjustable Chrome-Steel Dumbbell Pair (24kg Each)',
    brand: 'Apex Athletics',
    subcategory: 'Strength & Conditioning',
    visualType: 'dumbbell-set',
    price: 16999,
    mrp: 21999,
    rating: 4.9,
    reviewCount: 192,
    stock: 21,
    sellerId: 'seller-apex-athletics',
    fulfillmentMode: 'seller_managed',
    isFeatured: true,
    shortDescription: 'One-hand twist dial rapid-select dumbbells spanning 2.5kg to 24kg increments.',
    variants: ['Single 24kg', 'Matched Pair (48kg Total)'],
    highlights: ['15 incremental settings', 'Solid cast-iron docking tray', 'Chrome anti-rust shaft'],
  },
  {
    title: 'AeroShell MIPS Carbon Road & Gravel Cycling Helmet',
    brand: 'Veloce Court',
    subcategory: 'Running & Endurance',
    visualType: 'cycling-helmet',
    price: 6999,
    mrp: 9499,
    rating: 4.7,
    reviewCount: 148,
    stock: 35,
    sellerId: 'seller-apex-athletics',
    fulfillmentMode: 'zasa_managed',
    isNewArrival: true,
    shortDescription: 'Wind-tunnel sculpted polycarbonate shell with MIPS brain-protection liner and Fidlock clasp.',
    variants: ['M (55-58cm) Onyx', 'L (59-62cm) Matte Bronze'],
    highlights: ['230g featherweight airflow', 'Fidlock magnetic chin buckle', '360° micro-dial fit'],
  },
  {
    title: 'Endurance Titanium Tri-Sport Sapphire Smartwatch 47mm',
    brand: 'VoltCore',
    subcategory: 'Running & Endurance',
    visualType: 'smart-watch-sport',
    price: 14999,
    mrp: 19999,
    rating: 4.9,
    reviewCount: 274,
    stock: 33,
    sellerId: 'seller-volt-labs',
    fulfillmentMode: 'zasa_managed',
    isBestSeller: true,
    isExclusiveDeal: true,
    shortDescription: 'Grade-5 titanium GPS multisport instrument offering 18-day battery and offline contour maps.',
    variants: ['47mm Brushed Titanium', '47mm DLC Black'],
    highlights: ['Dual-frequency L1+L5 GPS', '10 ATM dive depth', 'Training readiness telemetry'],
  },
  {
    title: 'Waxed Ballistic Cordura Ventilated Locker & Travel Gym Bag 38L',
    brand: 'Strata Carry',
    subcategory: 'Recovery & Hydration',
    visualType: 'gym-duffel',
    price: 5499,
    mrp: 7299,
    rating: 4.8,
    reviewCount: 221,
    stock: 54,
    sellerId: 'seller-zasa-direct',
    fulfillmentMode: 'zasa_managed',
    isNewArrival: true,
    shortDescription: '1680D ballistic nylon club duffel with antimicrobial ventilated shoe vault and brass zippers.',
    variants: ['38L Black/Brass', '38L Charcoal'],
    highlights: ['16" padded laptop bay', 'Leak-proof wet pocket', 'Luggage pass-through strap'],
  },
];

interface ExpansionSpec {
  category: CategorySlug;
  targetCount: number;
  skuPrefix: string;
  sellerIds: string[];
  visualTypes: string[];
  subcategories: string[];
  brands: string[];
  adjectives: string[];
  nouns: string[];
  editions: string[];
  priceRange: [number, number];
  variantsList: string[][];
}

export const EXPANSION_SPECS: ExpansionSpec[] = [
  {
    category: 'grocery',
    targetCount: 200,
    skuPrefix: 'GRO',
    sellerIds: ['seller-harvest-pantry', 'seller-deccan-spices', 'seller-zasa-direct'],
    visualTypes: ['olive-oil', 'coffee-bag', 'honey-jar', 'rice-pack', 'nuts-pack', 'tea-tin', 'ghee-jar', 'grain-bag', 'spice-jar', 'chocolate-bar', 'beverage-pack'],
    subcategories: ['Oils & Condiments', 'Coffee & Tea', 'Dry Fruits & Grains', 'Honey & Sweeteners', 'Spices & Seasoning', 'Snacks & Pantry', 'Beverages'],
    brands: ['Valle Del Sol', 'Highland Harvest', 'Deccan Heritage', 'Kyoto Leaf', 'Northwood Pantry', 'Cacao Craft', 'Nature’s Gold', 'Alpine Fizz'],
    adjectives: ['Reserve', 'Estate', 'Single-Origin', 'Heirloom', 'Artisanal', 'Cold-Pressed', 'Grand Cru', 'Wild-Harvested', 'Small-Batch', 'Aged'],
    nouns: ['Truffle Olive Oil', 'Arabica Peaberry Roast', 'Oolong Loose Leaf', 'Saffron Reserve', 'Acacia Raw Honey', 'Valencia Almonds', 'Black Quinoa Blend', 'Balsamic Vinegar 12Yr', 'Single-Estate Cacao', 'Cardamom Pods', 'Matcha Ceremony Tin', 'Walnut Halves', 'Pink Sea Salt', 'Cold-Brew Concentrate'],
    editions: ['250g', '500g', '750ml', '340g', '1kg Pack', 'Glass Vault', 'Tin Collector', 'Culinary Grade', 'No. 1 Harvest', 'Amber Edition'],
    priceRange: [249, 2890],
    variantsList: [
      ['250ml Glass', '500ml Glass', '750ml Reserve'],
      ['340g Whole', '500g Tin', '1kg Vault'],
      ['Single Jar', 'Gift Duo'],
    ],
  },
  {
    category: 'fashion',
    targetCount: 200,
    skuPrefix: 'FAS',
    sellerIds: ['seller-atelier-loom', 'seller-zasa-direct'],
    visualTypes: ['blazer', 'shirt', 'sneakers', 'tote-bag', 'denim', 'sweater', 'kurta', 'sunglasses', 'tie-set', 'scarf', 'trousers', 'coat', 'duffel-bag', 'boots', 'polo', 'belt', 'hoodie', 'watch'],
    subcategories: ['Tailoring & Shirts', 'Footwear', 'Bags & Accessories', 'Ethnic & Casual', 'Outerwear', 'Denim & Trousers', 'Knitwear'],
    brands: ['Atelier & Loom', 'Strata Footwear', 'Indigo Loom', 'Sutra Heritage', 'Optica Studio', 'Chrono Craft', 'Strata Carry', 'Savile House'],
    adjectives: ['Tailored', 'Obsidian', 'Architectural', 'Double-Faced', 'Brushed', 'Goodyear-Welted', 'Hand-Burnished', 'Belgian-Flax', 'Selvedge', 'Cashmere'],
    nouns: ['Merino Overcoat', 'Oxford Dress Shirt', 'Nappa Court Sneaker', 'Calfskin Attaché Tote', 'Pleated Wool Trouser', 'Linen Band-Collar Kurta', 'Titanium Navigator Frame', 'Mulberry Silk Scarf', 'Derby Dress Shoe', 'French Terry Cardigan', 'Chronograph Dress Watch', 'Bridle Leather Belt', 'Suede Loafer', 'Weekender Holdall'],
    editions: ['Midnight Black', 'Champagne Ivory', 'Deep Charcoal', 'Slate Onyx', 'Atelier Cut', 'Milanese Series', 'Heritage Fit', 'Capsule No. 4', 'Signature Edition', 'Monochrome'],
    priceRange: [1199, 14999],
    variantsList: [
      ['S / 38', 'M / 40', 'L / 42', 'XL / 44'],
      ['Obsidian Black', 'Warm Ivory', 'Graphite'],
      ['UK 7', 'UK 8', 'UK 9', 'UK 10'],
    ],
  },
  {
    category: 'electronics',
    targetCount: 200,
    skuPrefix: 'ELE',
    sellerIds: ['seller-volt-labs', 'seller-metro-gadgets', 'seller-zasa-direct'],
    visualTypes: ['headphones', 'laptop', 'smartwatch', 'charger', 'keyboard', 'ssd-drive', 'speaker', 'camera', 'earbuds', 'monitor', 'tablet', 'router', 'mouse', 'stylus', 'powerbank', 'hub'],
    subcategories: ['Audio & Headphones', 'Computing & Monitors', 'Wearables & Mobile', 'Smart Home & Power'],
    brands: ['VoltCore', 'AeroCompute', 'Metro Tech', 'Optica Studio', 'Klang Atelier', 'Chronos Tech'],
    adjectives: ['Reference', 'Planar', 'Anodized', 'Titanium', 'Lossless', 'Calibrated', 'Precision', 'Maglev', 'Optical', 'Studio'],
    nouns: ['ANC Over-Ear Monitor', 'Class-A Balanced DAC', 'OLED Ultrabook 14', 'Titanium Chronograph', 'GaN 140W Power Station', 'Gasket Aluminum Keyboard', 'NVMe Thunderbolt SSD', '360° Acoustic Tower', '4K HDR Mirrorless Cam', 'QHD 144Hz Reference Display', 'Wifi 7 Tri-Band Mesh', 'LDAC Wireless Earbuds', 'Vertical Precision Mouse', 'Smart E-Ink Folio'],
    editions: ['Mk II', 'Obsidian Pro', 'Studio 2TB', 'Series S', 'Founders Edition', '4K OLED', 'DLC Titanium', 'Graphite', 'Ultra', 'Core X'],
    priceRange: [1799, 78990],
    variantsList: [
      ['Obsidian Black', 'Titanium Silver'],
      ['512GB / 16GB', '1TB / 32GB'],
      ['Standard Kit', 'Studio Bundle'],
    ],
  },
  {
    category: 'home-kitchen',
    targetCount: 150,
    skuPrefix: 'HOM',
    sellerIds: ['seller-nordic-hearth', 'seller-zasa-direct'],
    visualTypes: ['kettle', 'espresso', 'mug-set', 'dutch-oven', 'bedding', 'knife-set', 'air-fryer', 'dinnerware', 'vacuum', 'linen-set', 'cookware', 'diffuser', 'storage-jars', 'pillow', 'french-press', 'lamp', 'purifier', 'towels', 'shelf'],
    subcategories: ['Coffee & Appliances', 'Cookware & Dining', 'Bedding & Bath', 'Lighting & Air', 'Storage & Organization'],
    brands: ['Hearth & Oak', 'Linen & Loom', 'VoltHome', 'Monolith Ceramic', 'Nordic Forge'],
    adjectives: ['PID-Controlled', 'Vitrified', 'Hand-Glazed', 'Cast-Iron', 'Brushed-Brass', 'Japanese-Steel', 'Triple-Ply', '600TC Egyptian', 'HEPA-14', 'Architectural'],
    nouns: ['Gooseneck Kettle', 'Dual-Boiler Espresso', 'French Dutch Oven', 'Damascus Chef Knife', 'Opal Globe Table Lamp', 'Stoneware Dinner Set', 'Percale Sheet Set', 'Ultrasonic Brass Diffuser', 'Smart HEPA Purifier', 'Thermal Carafe Brewer', 'Flax Table Runner', 'Borosilicate Vault Jars', 'Turkish Spa Towel Set', 'Cordless Stick Vacuum'],
    editions: ['Matte Onyx', 'Champagne Brass', 'Travertine Glaze', '4.5 Quart', 'King Atelier', '6-Piece Block', 'Noir Matte', 'Warm Ivory', 'Studio Series', 'Pro Model'],
    priceRange: [999, 28990],
    variantsList: [
      ['Matte Black', 'Brushed Brass', 'Warm Ivory'],
      ['Standard Set', 'Collector Suite'],
      ['Queen', 'King'],
    ],
  },
  {
    category: 'beauty',
    targetCount: 150,
    skuPrefix: 'BEA',
    sellerIds: ['seller-aura-botanics', 'seller-zasa-direct'],
    visualTypes: ['serum-dropper', 'cream-jar', 'mist-spray', 'sunscreen-tube', 'cleanser-pump', 'eye-roller', 'perfume', 'pillow', 'brush-set'],
    subcategories: ['Serums & Actives', 'Moisturizers & SPF', 'Cleansers & Toners', 'Hair & Body', 'Fragrance & Tools'],
    brands: ['Aura Botanics', 'DermaShield', 'Atelier Scent', 'Velvet Care', 'Kansa Rituals'],
    adjectives: ['Bio-Ferment', '5-Ceramide', 'Encapsulated', 'Botanical', 'Cold-Distilled', 'Peptide-Infused', 'Smoked-Amber', 'Clinical', 'Squalane', 'Phyto-Retinol'],
    nouns: ['Radiance Cellular Elixir', 'Barrier Repair Cream', 'Centella Hydro Mist', 'Invisible Fluid SPF 50+', 'Amino Enzyme Cleanser', 'Smoked Cedar Extrait', 'Peptide Eye Treatment', 'Mulberry Silk Pillowcase', 'Rosemary Density Oil', 'Kaolin Clay Soufflé', 'Taklon Artist Brush Roll', 'Kokum Intensive Balm', 'Clarifying BHA Drops', 'Obsidian Gua Sha Kit'],
    editions: ['30ml Amber', '50ml Porcelain', '100ml Extrait', 'Airless Pump', 'Night Formula', 'Reserve Batch', 'Sensitive Shield', 'Glass Vault', 'Noir Bottle', 'Limited Edition'],
    priceRange: [449, 4990],
    variantsList: [
      ['30ml Travel', '50ml Studio', '100ml Vault'],
      ['Porcelain Jar', 'Refill Pod'],
      ['Standard', 'Luxury Gift Box'],
    ],
  },
  {
    category: 'sports-fitness',
    targetCount: 100,
    skuPrefix: 'SPO',
    sellerIds: ['seller-apex-athletics', 'seller-volt-labs', 'seller-zasa-direct'],
    visualTypes: ['kettlebell', 'tennis-racket', 'yoga-mat', 'running-shoe', 'cycling-helmet', 'smart-watch-sport', 'dumbbell-set', 'protein-shaker', 'recovery-gun', 'gym-duffel'],
    subcategories: ['Strength & Conditioning', 'Court & Racquet Sports', 'Running & Endurance', 'Yoga & Mobility', 'Recovery & Hydration'],
    brands: ['Apex Athletics', 'Veloce Court', 'Kora Movement', 'Strata Footwear', 'VoltCore', 'Strata Carry'],
    adjectives: ['Carbon-Forged', 'Competition', 'Titanium-Plated', 'Vulcanized', 'Aerodynamic', 'Knurled-Brass', 'Tri-Sport', 'Dual-Density', 'Ballistic', 'Endurance'],
    nouns: ['Olympic Kettlebell', 'Graphite Court Frame', 'Portuguese Cork Mat', 'Carbon-Plate Trainer', 'Insulated Steel Flask', 'Percussive Therapy Gun', 'Quick-Select Dumbbell', 'MIPS Gravel Helmet', 'Sapphire GPS Watch', 'Ventilated Club Duffel', 'Weighted Jump Rope', 'Compression Calf Sleeve', 'Foam Trigger Roller', 'Resistance Band System'],
    editions: ['12kg Onyx', '16kg Brass', 'Pro Spec', 'Race Cut', 'Obsidian Series', 'Elite 2.0', 'Studio Thick', 'DLC Titanium', 'Club 38L', 'Matched Pair'],
    priceRange: [999, 24999],
    variantsList: [
      ['Obsidian Black', 'Matte Brass'],
      ['S / M', 'L / XL'],
      ['Standard', 'Competition Spec'],
    ],
  },
];

export const VERIFIED_SELLER_SEEDS: Array<SeedItem & { id: string; sku: string; category: CategorySlug }> = [
  {
    id: 'zasa-verified-01',
    sku: 'VRF-GRO-001',
    category: 'grocery',
    title: 'Highland Harvest 2026 Estate-Bottled Extra Virgin Olive Oil Reserve (1L)',
    brand: 'Highland Harvest',
    subcategory: 'Oils & Condiments',
    visualType: 'olive-oil',
    price: 2150,
    mrp: 2499,
    rating: 4.9,
    reviewCount: 64,
    stock: 28,
    sellerId: 'seller-harvest-pantry',
    fulfillmentMode: 'zasa_managed',
    isFeatured: true,
    isBestSeller: true,
    listingSource: 'verified_seller',
    shortDescription: 'Live verified merchant allocation pressed from November 2026 early-harvest Arbequina groves.',
    variants: ['1L Numbered Tin', '500ml Dark Glass'],
    highlights: ['Harvest lot #HH-26-09 verified', 'Cold centrifuged at 24°C', 'Verified Seller Live Inventory'],
  },
  {
    id: 'zasa-verified-02',
    sku: 'VRF-GRO-002',
    category: 'grocery',
    title: 'Deccan Heritage Single-Garden Pampore Saffron Tin (5g Certified)',
    brand: 'Deccan Heritage',
    subcategory: 'Spices & Seasoning',
    visualType: 'spice-jar',
    price: 1699,
    mrp: 1999,
    rating: 4.9,
    reviewCount: 41,
    stock: 19,
    sellerId: 'seller-deccan-spices',
    fulfillmentMode: 'seller_managed',
    isNewArrival: true,
    listingSource: 'verified_seller',
    shortDescription: 'Verified seller batch-certified ISO Grade-1 red saffron threads packed in moisture-locked brass-lid tins.',
    variants: ['5g Collector Tin', '2g Velvet Case'],
    highlights: ['Lab-certified crocin 248+', 'Direct Kashmir grower partner', 'Verified Seller Live Inventory'],
  },
  {
    id: 'zasa-verified-03',
    sku: 'VRF-FAS-003',
    category: 'fashion',
    title: 'Atelier & Loom Full-Grain Tuscan Calfskin Briefcase (Midnight Onyx)',
    brand: 'Atelier & Loom',
    subcategory: 'Bags & Accessories',
    visualType: 'tote-bag',
    price: 14999,
    mrp: 18500,
    rating: 4.9,
    reviewCount: 52,
    stock: 14,
    sellerId: 'seller-atelier-loom',
    fulfillmentMode: 'seller_managed',
    isFeatured: true,
    isExclusiveDeal: true,
    listingSource: 'verified_seller',
    shortDescription: 'Hand-stitched vegetable-tanned full-grain calfskin briefcase fitted with solid brushed brass locks.',
    variants: ['Midnight Onyx 16"', 'Espresso Chestnut 16"'],
    highlights: ['Solid cast brass lock', 'Suede-lined laptop compartment', 'Verified Seller Live Inventory'],
  },
  {
    id: 'zasa-verified-04',
    sku: 'VRF-FAS-004',
    category: 'fashion',
    title: 'Atelier & Loom Double-Faced Cashmere & Merino Atelier Coat',
    brand: 'Atelier & Loom',
    subcategory: 'Outerwear',
    visualType: 'coat',
    price: 18499,
    mrp: 22999,
    rating: 4.8,
    reviewCount: 37,
    stock: 11,
    sellerId: 'seller-atelier-loom',
    fulfillmentMode: 'seller_managed',
    isTrending: true,
    listingSource: 'verified_seller',
    shortDescription: 'Verified Atelier Loom bespoke seasonal run milled from 70% virgin merino and 30% Mongolian cashmere.',
    variants: ['40 Midnight', '42 Midnight', '44 Charcoal'],
    highlights: ['Hand-felled blind seams', 'Genuine horn buttons', 'Verified Seller Live Inventory'],
  },
  {
    id: 'zasa-verified-05',
    sku: 'VRF-ELE-005',
    category: 'electronics',
    title: 'VoltCore Reference Open-Back Planar Magnetic Studio Headphones',
    brand: 'VoltCore',
    subcategory: 'Audio & Headphones',
    visualType: 'headphones',
    price: 24990,
    mrp: 29990,
    rating: 4.9,
    reviewCount: 83,
    stock: 16,
    sellerId: 'seller-volt-labs',
    fulfillmentMode: 'zasa_managed',
    isFeatured: true,
    isBestSeller: true,
    listingSource: 'verified_seller',
    shortDescription: 'Ultra-thin 98mm planar drivers calibrated in Hyderabad with balanced XLR and 4.4mm Pentaconn leads.',
    variants: ['Planar Reference Kit'],
    highlights: ['10Hz–55kHz frequency response', 'CNC magnesium yokes', 'Verified Seller Live Inventory'],
  },
  {
    id: 'zasa-verified-06',
    sku: 'VRF-ELE-006',
    category: 'electronics',
    title: 'Metro Tech Thunderbolt 4 Pro 14-Port Anodized Desktop Dock',
    brand: 'Metro Tech',
    subcategory: 'Computing & Monitors',
    visualType: 'hub',
    price: 13999,
    mrp: 16999,
    rating: 4.8,
    reviewCount: 59,
    stock: 25,
    sellerId: 'seller-metro-gadgets',
    fulfillmentMode: 'seller_managed',
    isNewArrival: true,
    listingSource: 'verified_seller',
    shortDescription: 'Active-cooled aluminum workstation dock supporting dual 6K displays and 96W host power delivery.',
    variants: ['Space Onyx 14-Port'],
    highlights: ['40Gbps Thunderbolt 4', '2.5GbE Ethernet + UHS-II SD', 'Verified Seller Live Inventory'],
  },
  {
    id: 'zasa-verified-07',
    sku: 'VRF-HOM-007',
    category: 'home-kitchen',
    title: 'Hearth & Oak Dual-PID Matte Obsidian Espresso Atelier Machine',
    brand: 'Hearth & Oak',
    subcategory: 'Coffee & Appliances',
    visualType: 'espresso',
    price: 38990,
    mrp: 45990,
    rating: 4.9,
    reviewCount: 44,
    stock: 9,
    sellerId: 'seller-nordic-hearth',
    fulfillmentMode: 'seller_managed',
    isFeatured: true,
    isExclusiveDeal: true,
    listingSource: 'verified_seller',
    shortDescription: 'Commercial rotary-pump dual boiler finished in matte powder coat with solid walnut paddle.',
    variants: ['Obsidian & Walnut', 'Steel & Brass'],
    highlights: ['Dedicated steam & brew PID', 'Low-flow pre-infusion', 'Verified Seller Live Inventory'],
  },
  {
    id: 'zasa-verified-08',
    sku: 'VRF-HOM-008',
    category: 'home-kitchen',
    title: 'Hearth & Oak Solid Brushed Brass & Travertine Pendant Lamp',
    brand: 'Hearth & Oak',
    subcategory: 'Lighting & Air',
    visualType: 'lamp',
    price: 8999,
    mrp: 11499,
    rating: 4.8,
    reviewCount: 31,
    stock: 18,
    sellerId: 'seller-nordic-hearth',
    fulfillmentMode: 'seller_managed',
    isNewArrival: true,
    listingSource: 'verified_seller',
    shortDescription: 'Hand-turned Roman travertine diffuser collar suspending a warm-dim 2700K–2200K LED core.',
    variants: ['Travertine / Brushed Brass'],
    highlights: ['Natural porous stone grain', 'CRI 97 gallery optics', 'Verified Seller Live Inventory'],
  },
  {
    id: 'zasa-verified-09',
    sku: 'VRF-BEA-009',
    category: 'beauty',
    title: 'Aura Botanics Black Truffle & Peptide Overnight Recovery Elixir 30ml',
    brand: 'Aura Botanics',
    subcategory: 'Serums & Actives',
    visualType: 'serum-dropper',
    price: 2699,
    mrp: 3299,
    rating: 4.9,
    reviewCount: 77,
    stock: 34,
    sellerId: 'seller-aura-botanics',
    fulfillmentMode: 'zasa_managed',
    isBestSeller: true,
    isTrending: true,
    listingSource: 'verified_seller',
    shortDescription: 'Cold-macerated black truffle ferment and copper tripeptide-1 suspended in UV smoked glass.',
    variants: ['30ml Smoked Glass'],
    highlights: ['Small-batch clinical run', 'Includes solid brass spatula', 'Verified Seller Live Inventory'],
  },
  {
    id: 'zasa-verified-10',
    sku: 'VRF-BEA-010',
    category: 'beauty',
    title: 'Aura Botanics Obsidian Sculpting Gua Sha & Velvet Cream Ritual Box',
    brand: 'Aura Botanics',
    subcategory: 'Fragrance & Tools',
    visualType: 'cream-jar',
    price: 2199,
    mrp: 2799,
    rating: 4.8,
    reviewCount: 49,
    stock: 42,
    sellerId: 'seller-aura-botanics',
    fulfillmentMode: 'zasa_managed',
    isExclusiveDeal: true,
    listingSource: 'verified_seller',
    shortDescription: 'Genuine volcanic black obsidian facial contour stone paired with 50ml porcelain ceramide cream.',
    variants: ['Porcelain + Obsidian Stone'],
    highlights: ['Hand-beveled volcanic stone', 'Refillable matte porcelain vessel', 'Verified Seller Live Inventory'],
  },
  {
    id: 'zasa-verified-11',
    sku: 'VRF-SPO-011',
    category: 'sports-fitness',
    title: 'Apex Athletics Custom Brass-Collar 16kg Forged Competition Bell',
    brand: 'Apex Athletics',
    subcategory: 'Strength & Conditioning',
    visualType: 'kettlebell',
    price: 5999,
    mrp: 7499,
    rating: 4.9,
    reviewCount: 53,
    stock: 22,
    sellerId: 'seller-apex-athletics',
    fulfillmentMode: 'zasa_managed',
    isBestSeller: true,
    isFeatured: true,
    listingSource: 'verified_seller',
    shortDescription: 'Live verified Apex Bengaluru studio allocation calibrated within ±25g competition tolerance.',
    variants: ['16kg Verified Calibrated'],
    highlights: ['Laser-serialized weight certificate', 'Hand-finished brass handle sleeve', 'Verified Seller Live Inventory'],
  },
  {
    id: 'zasa-verified-12',
    sku: 'VRF-SPO-012',
    category: 'sports-fitness',
    title: 'Apex Athletics Pro 3K Carbon Control Tennis Frame (Strung Natural Gut)',
    brand: 'Apex Athletics',
    subcategory: 'Court & Racquet Sports',
    visualType: 'tennis-racket',
    price: 16499,
    mrp: 19999,
    rating: 4.9,
    reviewCount: 38,
    stock: 15,
    sellerId: 'seller-apex-athletics',
    fulfillmentMode: 'zasa_managed',
    isNewArrival: true,
    isTrending: true,
    listingSource: 'verified_seller',
    shortDescription: 'Tournament-prepared carbon frame pre-strung to 54 lbs with calfskin base grip and gold butt cap.',
    variants: ['Grip G2 54lb Tension', 'Grip G3 54lb Tension'],
    highlights: ['Individual swingweight matched', 'Verified court atelier serial', 'Verified Seller Live Inventory'],
  },
];

export function buildGalleryImages(primary: string, secondary: string): string[] {
  return [primary, secondary];
}

export function generateExpandedCategoryProducts(
  spec: ExpansionSpec,
  alreadyBuiltCount: number,
  categoryImageMap: Record<CategorySlug, [string, string]>,
  sellerLookup: Map<string, DemoSeller>,
  usedTitles: Set<string>,
  startSkuOffset: number,
): Product[] {
  const remaining = spec.targetCount - alreadyBuiltCount;
  if (remaining <= 0) return [];

  const results: Product[] = [];
  const [primaryImg, secondaryImg] = categoryImageMap[spec.category];
  const sellerCount = spec.sellerIds.length;
  const priceSpan = spec.priceRange[1] - spec.priceRange[0];

  for (let i = 0; i < remaining; i++) {
    const seqNum = alreadyBuiltCount + i + 1;
    const id = `zasa-${spec.category}-${String(seqNum).padStart(3, '0')}`;
    const skuNum = startSkuOffset + seqNum;
    const sku = `ZASA-${spec.skuPrefix}-${String(skuNum).padStart(4, '0')}`;

    const brand = spec.brands[(seqNum * 3 + i) % spec.brands.length];
    const adj = spec.adjectives[(seqNum * 5 + Math.floor(i / 3)) % spec.adjectives.length];
    const noun = spec.nouns[(seqNum * 7 + i) % spec.nouns.length];
    const edition = spec.editions[(seqNum * 11 + Math.floor(i / 5)) % spec.editions.length];

    let title = `${brand} ${adj} ${noun} (${edition})`;
    if (usedTitles.has(title.toLowerCase())) {
      title = `${brand} ${adj} ${noun} (${edition} · Lot ${seqNum})`;
    }
    usedTitles.add(title.toLowerCase());

    const subcategory = spec.subcategories[(seqNum + i * 2) % spec.subcategories.length];
    const visualType = spec.visualTypes[(seqNum + i * 3) % spec.visualTypes.length];
    const sellerId = spec.sellerIds[seqNum % sellerCount];
    const seller = sellerLookup.get(sellerId) ?? Array.from(sellerLookup.values())[0];
    const fulfillmentMode: FulfillmentMode = seller.primaryFulfillment;

    // Deterministic spread across price range & discount
    const ratio = ((seqNum * 37) % 100) / 100;
    const rawPrice = Math.round((spec.priceRange[0] + priceSpan * ratio) / 10) * 10 - 1;
    const price = Math.max(149, rawPrice);
    const discPct = 12 + ((seqNum * 7) % 24);
    const mrp = Math.round(price / (1 - discPct / 100));
    const discountPercent = Math.max(5, Math.round(((mrp - price) / mrp) * 100));

    const rating = Number((4.4 + ((seqNum * 3) % 6) * 0.1).toFixed(1));
    const reviewCount = 24 + ((seqNum * 29) % 580);
    const stock = 8 + ((seqNum * 13) % 120);
    const salesCount = 15 + ((seqNum * 43) % 940);

    const isTrending = seqNum % 11 === 0;
    const isFeatured = seqNum % 13 === 0;
    const isBestSeller = seqNum % 9 === 0;
    const isNewArrival = seqNum % 8 === 0;
    const isExclusiveDeal = discountPercent >= 26 || seqNum % 10 === 0;

    const variants = spec.variantsList[seqNum % spec.variantsList.length];
    const gallery = seqNum % 2 === 0 ? [primaryImg, secondaryImg] : [primaryImg, '/src/assets/images/lux_hero_atelier_1796524132640.jpg'];

    results.push({
      id,
      sku,
      title,
      brand,
      category: spec.category,
      subcategory,
      visualType,
      image: primaryImg,
      images: gallery,
      price,
      mrp,
      discountPercent,
      rating,
      reviewCount,
      stock,
      sellerId: seller.id,
      sellerName: seller.storeName,
      fulfillmentMode,
      deliveryEstimate:
        fulfillmentMode === 'zasa_managed'
          ? '1–2 Days · ZA-SA Express Hub'
          : `3–5 Days · Direct from ${seller.city}`,
      isTrending,
      isFeatured,
      isBestSeller,
      isNewArrival,
      isExclusiveDeal,
      salesCount,
      listingSource: 'demo_catalog',
      isDemo: true,
      demoLabel: 'Demo Product',
      shortDescription: `${adj} ${noun.toLowerCase()} crafted by ${brand} in the ${edition} finish under the ${subcategory} collection.`,
      highlights: [
        `${edition} Atelier Specification`,
        `${fulfillmentMode === 'zasa_managed' ? 'ZA-SA Climate-Managed Dispatch' : `Merchant Direct (${seller.city})`}`,
        '10% Transparent Platform Commission Policy',
      ],
      variants,
      specs: [
        { label: 'SKU Reference', value: sku },
        { label: 'Department', value: spec.category.replace('-', ' & ').toUpperCase() },
        { label: 'Collection', value: subcategory },
        { label: 'Edition / Spec', value: edition },
        { label: 'Fulfillment', value: fulfillmentMode === 'zasa_managed' ? 'ZA-SA Managed Logistics' : 'Seller Managed Dispatch' },
        { label: 'Partner House', value: `${seller.storeName} (${seller.city})` },
        { label: 'Catalog Designation', value: 'Clearly Labeled Demo Product' },
      ],
    });
  }

  return results;
}
