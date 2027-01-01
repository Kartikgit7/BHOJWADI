const fs = require("fs");
const path = require("path");
const bcrypt = require("bcryptjs");
const initSqlJs = require("sql.js");

const DATA_DIR = path.resolve(
  process.env.DATA_DIR || path.join(__dirname, "..", "data")
);
const DB_PATH = path.join(DATA_DIR, "bhojwadi.sqlite");

let dbInstance = null;

function persistDb() {
  if (!dbInstance) return;
  fs.mkdirSync(DATA_DIR, { recursive: true });
  const data = dbInstance.export();
  fs.writeFileSync(DB_PATH, Buffer.from(data));
}

function queryAll(sql, params = []) {
  const stmt = dbInstance.prepare(sql);
  stmt.bind(params);
  const rows = [];
  while (stmt.step()) {
    rows.push(stmt.getAsObject());
  }
  stmt.free();
  return rows;
}

function queryOne(sql, params = []) {
  const rows = queryAll(sql, params);
  return rows[0] || null;
}

function runSql(sql, params = []) {
  dbInstance.run(sql, params);
  const idRow = queryOne("SELECT last_insert_rowid() AS id");
  persistDb();
  return idRow ? Number(idRow.id) : 0;
}

const DEFAULT_SITE_CONTENT = {
  brand: {
    name: "Bhojwadi Masale",
    tagline: "Explore Plus Pure",
    shortStory:
      "Stone-ground Indian spices crafted in small batches since 1984.",
    iconName: "Flame",
    logoUrl: "",
    officeTitle: "Registered Office",
    officeAddress: "14, Spice Market Road, Unjha, Gujarat 384170",
    copyright: "© 2026 Bhojwadi Masale. All rights reserved.",
  },
  theme: {
    preset: "heritage",
    primaryColor: "#962305",
    primaryHover: "#7A1C03",
    secondaryColor: "#8C5000",
    accentColor: "#D98218",
    canvasColor: "#FBF9F5",
    headerStyle: "light",
    headerBg: "#FFFFFF",
    headerText: "#1B1C1A",
    buttonRadius: "6px",
  },
  header: {
    searchPlaceholder:
      "Search for Shahi Garam Masala, Kashmiri Mirch, Haldi, Combo Packs & More…",
    catalogLabel: "All Masale",
    accountLabel: "Account",
    signInLabel: "Login",
    cartLabel: "Cart",
    wishlistLabel: "Wishlist",
    adminLinkLabel: "Seller / Admin",
    showLocationBar: true,
    showAnnouncementBar: true,
  },
  hero: {
    badgeText: "Fresh Winter Harvest • 100% Pure",
    headline: "Stone-Ground Masale, Straight From Origin",
    subtitle:
      "Cold-milled in small batches using sun-dried Kashmiri chillies, Lakadong turmeric, and Malabar black pepper. Flat 25% off on Kitchen Starter Combos.",
    primaryCta: "Shop Bestsellers",
    secondaryCta: "Build Masala Dabba",
    imageUrl: "/images/image_8.png",
  },
  heroSlides: [
    {
      id: "slide-1",
      badge: "Mega Harvest Sale • Flat 25% Off",
      title: "Stone-Ground Masale, Straight From Origin",
      subtitle:
        "Cold-milled below 38°C using Kashmiri chillies, Lakadong turmeric & Malabar black pepper.",
      ctaText: "Shop Now",
      ctaLink: "/catalog",
      secondaryCtaText: "Build Masala Dabba",
      secondaryCtaLink: "/product/royal-brass-masala-dabba",
      imageUrl: "/images/image_8.png",
      bgColor: "#2A1D18",
      accentColor: "#D98218",
      isActive: true,
    },
    {
      id: "slide-2",
      badge: "7%+ Curcumin Lab Verified",
      title: "Lakadong Haldi Gold — Jaintia Hills Harvest",
      subtitle:
        "Direct farm sourcing from Meghalaya. Zero artificial colour, pure immunity & golden aroma.",
      ctaText: "Explore Haldi Gold",
      ctaLink: "/catalog?category=haldi-gold",
      secondaryCtaText: "View 3D Pack",
      secondaryCtaLink: "/product/lakadong-haldi-gold",
      imageUrl: "/images/image_3.png",
      bgColor: "#5A3300",
      accentColor: "#F59E0B",
      isActive: true,
    },
    {
      id: "slide-3",
      badge: "Limited Festive Edition",
      title: "Royal Brass Masala Dabba — 7 Signature Spices",
      subtitle:
        "Hand-engraved Moradabad brass spice box with airtight refills. Up to 28% off combo price.",
      ctaText: "Grab Combo Deal",
      ctaLink: "/product/royal-brass-masala-dabba",
      secondaryCtaText: "All Combos",
      secondaryCtaLink: "/catalog?category=masala-dabba",
      imageUrl: "/images/image_7.png",
      bgColor: "#3D1508",
      accentColor: "#FFA038",
      isActive: true,
    },
  ],
  dealsSection: {
    enabled: true,
    title: "Deals of the Day",
    subtitle: "Grab fresh winter harvest packs before the timer runs out",
    endsAt: new Date(Date.now() + 18 * 3600 * 1000).toISOString(),
    badgeText: "LIVE SALE",
    viewAllLink: "/catalog?sort=discount",
    bgColor: "#FFFFFF",
  },
  bankOffers: [
    {
      id: "offer-1",
      icon: "Percent",
      title: "Flat 25% Off Combos",
      subtitle: "Use code BHOJWADI25 on ₹499+",
      code: "BHOJWADI25",
    },
    {
      id: "offer-2",
      icon: "Zap",
      title: "10% Instant Welcome Off",
      subtitle: "No minimum order with WELCOME10",
      code: "WELCOME10",
    },
    {
      id: "offer-3",
      icon: "Gift",
      title: "Flat ₹150 Festive Cashback",
      subtitle: "Orders ₹799+ via FESTIVE150",
      code: "FESTIVE150",
    },
    {
      id: "offer-4",
      icon: "Truck",
      title: "Free Express Delivery",
      subtitle: "Same-day dispatch on prepaid ₹499+",
      code: "",
    },
  ],
  promoBanners: [
    {
      id: "promo-1",
      title: "Shahi Blends Fest",
      discountText: "Up to 26% Off",
      subtitle: "Cold-ground garam masala & royal curries",
      imageUrl: "/images/image_1.png",
      link: "/catalog?category=shahi-blends",
      bgTone: "#FFF1EC",
    },
    {
      id: "promo-2",
      title: "Pure Kashmiri Mirch",
      discountText: "Min. 20% Off",
      subtitle: "Vibrant natural crimson, zero artificial dye",
      imageUrl: "/images/image_2.png",
      link: "/catalog?category=chilli-mirch",
      bgTone: "#FEF3C7",
    },
    {
      id: "promo-3",
      title: "Kadak Chai Tins",
      discountText: "Starting ₹165",
      subtitle: "Aroma-lock tins with ginger & elaichi",
      imageUrl: "/images/image_4.png",
      link: "/catalog?category=chai-masala",
      bgTone: "#E6F4F1",
    },
  ],
  layoutVisibility: {
    showCategoryStrip: true,
    showHeroCarousel: true,
    showBankOffers: true,
    showDealsSection: true,
    showPromoGrid: true,
    showTrustStrip: true,
    showBestsellers: true,
    showCategoryShelves: true,
    show3dShowcase: true,
    showNotices: true,
    showHeritageStory: true,
  },
  trustStrip: [
    {
      icon: "ShieldCheck",
      title: "FSSAI & Lab Tested",
      subtitle: "Zero fillers or artificial dye",
    },
    {
      icon: "Truck",
      title: "Free Delivery ₹499+",
      subtitle: "Same-day dispatch across India",
    },
    {
      icon: "Sparkles",
      title: "Cold-Milled Aroma",
      subtitle: "Retains natural essential oils",
    },
    {
      icon: "IndianRupee",
      title: "COD & Instant UPI",
      subtitle: "7-day freshness guarantee",
    },
  ],
  sections: {
    bestsellersTitle: "Bhojwadi Bestsellers",
    bestsellersSubtitle: "Most ordered blends across 48,000+ Indian kitchens",
    viewAllLabel: "View All Spices",
    catalogTitle: "Pure Indian Masale",
    catalogSubtitle:
      "Filter by origin blend, pack size, heat level, and verified customer rating",
    heritageTitle: "Crafted Like Grandmother's Sil-Batta",
    heritageBody:
      "Every batch of Bhojwadi Masale is slow-roasted over gentle heat and cold-ground below 38°C to lock in volatile essential oils, natural crimson pigments, and unmistakable aroma — packed in airtight aroma-lock pouches within 24 hours of milling.",
    heritageStats: [
      { value: "42+", label: "Years of Spice Craft" },
      { value: "48,000+", label: "Happy Indian Kitchens" },
      { value: "100%", label: "Single-Origin Purity" },
      { value: "0%", label: "Fillers or Colours" },
    ],
    featured3dTitle: "Inspect Every Pack in Interactive 3D",
    featured3dSubtitle:
      "Drag to rotate 360°, zoom into the label, and preview authentic pouches, tins, and our royal brass Masala Dabba before ordering.",
    noticesTitle: "Store Bulletins & Fresh Harvest Alerts",
  },
  footer: {
    shopHeading: "Shop",
    shopLinks: [
      { label: "Garam & Shahi Blends", to: "/catalog?category=shahi-blends" },
      { label: "Single-Origin Spices", to: "/catalog?category=chilli-mirch" },
      { label: "Festive Masala Dabbas", to: "/catalog?category=masala-dabba" },
      { label: "Kadak Chai Masala", to: "/catalog?category=chai-masala" },
    ],
    careHeading: "Customer Care",
    careLinks: [
      { label: "Track Your Order", to: "/account" },
      { label: "7-Day Freshness Return", to: "/account" },
      { label: "Live Support & Chat", to: "/account?tab=chat" },
      { label: "FSSAI Lab Reports", to: "/catalog" },
    ],
  },
};

const DEFAULT_STORE_SETTINGS = {
  freeDeliveryMin: 499,
  shippingFee: 49,
  gstPercent: 5,
  codFee: 0,
  codEnabled: true,
  announcementEnabled: true,
  announcementText:
    "Fresh December Harvest Live! Use code BHOJWADI25 for 25% off combos & free shipping above ₹499.",
  deliveryPromiseDays: 3,
  supportPhone: "+91 98250 48170",
  supportEmail: "care@bhojwadi.com",
  whatsappNumber: "+919825048170",
  fssaiNumber: "10724031000482",
};

const SEED_CATEGORIES = [
  {
    slug: "shahi-blends",
    name: "Shahi Blends",
    icon: "Crown",
    imageUrl: "/images/image_1.png",
    sortOrder: 1,
  },
  {
    slug: "chilli-mirch",
    name: "Chilli & Mirch",
    icon: "Flame",
    imageUrl: "/images/image_2.png",
    sortOrder: 2,
  },
  {
    slug: "haldi-gold",
    name: "Haldi Gold",
    icon: "Sun",
    imageUrl: "/images/image_3.png",
    sortOrder: 3,
  },
  {
    slug: "chai-masala",
    name: "Chai Masala",
    icon: "Coffee",
    imageUrl: "/images/image_4.png",
    sortOrder: 4,
  },
  {
    slug: "curry-specials",
    name: "Curry Specials",
    icon: "ChefHat",
    imageUrl: "/images/image_5.png",
    sortOrder: 5,
  },
  {
    slug: "daily-staples",
    name: "Daily Staples",
    icon: "Leaf",
    imageUrl: "/images/image_6.png",
    sortOrder: 6,
  },
  {
    slug: "masala-dabba",
    name: "Masala Dabba",
    icon: "Package",
    imageUrl: "/images/image_7.png",
    sortOrder: 7,
  },
];

const SEED_PRODUCTS = [
  {
    slug: "shahi-garam-masala",
    name: "Shahi Garam Masala",
    fullTitle: "Bhojwadi Shahi Garam Masala — Cold-Ground Heritage Blend",
    subtitle: "100g Aroma Lock Pouch",
    categorySlug: "shahi-blends",
    badge: "Bestseller",
    badgeTone: "primary",
    spiceLevel: "Medium Everyday",
    rating: 4.9,
    reviewCount: 3840,
    verifiedReviewsCount: 642,
    imageUrl: "/images/image_1.png",
    gallery: ["/images/image_1.png", "/images/image_5.png", "/images/image_8.png"],
    description:
      "Slow-roasted and cold-milled from 14 whole spices: Idukki Green Cardamom, Malabar Black Pepper, Guntur Cloves, Ceylon Cinnamon, Star Anise, Nutmeg, Mace, and Bay Leaf.",
    origin: "Idukki & Malabar, Kerala",
    shelfLife: "12 months in resealable aroma-lock zip pouch",
    fssaiBadge: "FSSAI Certified",
    packedDate: "22 Dec 2026",
    isBestseller: 1,
    isFeatured3d: 1,
    isActive: 1,
    variants: [
      { label: "100g Pouch", weight: "100g", price: 149, mrp: 195, stock: 85 },
      { label: "250g Pouch", weight: "250g", price: 329, mrp: 440, stock: 42 },
      { label: "500g Family Tin", weight: "500g", price: 599, mrp: 820, stock: 24 },
    ],
    model3d: {
      shape: "pouch",
      primaryColor: "#962305",
      accentColor: "#D98218",
      bodyColor: "#F4EADF",
      powderColor: "#6B381B",
      labelTitle: "SHAHI GARAM MASALA",
      labelSubtitle: "HERITAGE BLEND • 100G",
      finish: "matte",
      autoRotate: true,
      rotationSpeed: 0.55,
    },
  },
  {
    slug: "kashmiri-lal-mirch",
    name: "Kashmiri Lal Mirch",
    fullTitle: "Bhojwadi Kashmiri Lal Mirch — Stemless Cold-Ground",
    subtitle: "200g Rich Crimson Color",
    categorySlug: "chilli-mirch",
    badge: "Top Rated",
    badgeTone: "amber",
    spiceLevel: "Mild & Aromatic",
    rating: 4.8,
    reviewCount: 2190,
    verifiedReviewsCount: 388,
    imageUrl: "/images/image_2.png",
    gallery: ["/images/image_2.png", "/images/image_8.png"],
    description:
      "Hand-sorted stemless Kashmiri red chillies ground slowly without heat to deliver vibrant ruby colour and gentle fruity aroma without overpowering spice.",
    origin: "Pulwama & Pampore, Kashmir",
    shelfLife: "12 months in airtight pouch",
    fssaiBadge: "Lab Tested — Zero Dye",
    packedDate: "20 Dec 2026",
    isBestseller: 1,
    isFeatured3d: 1,
    isActive: 1,
    variants: [
      { label: "100g Pouch", weight: "100g", price: 125, mrp: 160, stock: 60 },
      { label: "200g Pouch", weight: "200g", price: 215, mrp: 270, stock: 54 },
      { label: "500g Jar", weight: "500g", price: 499, mrp: 650, stock: 18 },
    ],
    model3d: {
      shape: "pouch",
      primaryColor: "#A61C0A",
      accentColor: "#E09A3A",
      bodyColor: "#F2EAE0",
      powderColor: "#B31B0E",
      labelTitle: "KASHMIRI LAL MIRCH",
      labelSubtitle: "SINGLE-ORIGIN • 200G",
      finish: "matte",
      autoRotate: true,
      rotationSpeed: 0.5,
    },
  },
  {
    slug: "lakadong-haldi-gold",
    name: "Lakadong Haldi Gold",
    fullTitle: "Bhojwadi Lakadong Haldi — 7%+ Curcumin Meghalaya Harvest",
    subtitle: "250g Meghalaya Single-Origin",
    categorySlug: "haldi-gold",
    badge: "7% Curcumin",
    badgeTone: "green",
    spiceLevel: "Mild & Aromatic",
    rating: 4.9,
    reviewCount: 1645,
    verifiedReviewsCount: 294,
    imageUrl: "/images/image_3.png",
    gallery: ["/images/image_3.png", "/images/image_8.png"],
    description:
      "GI-heritage Lakadong turmeric sourced directly from Jaintia Hills farmers. Lab-verified 7%+ curcumin for deep golden colour, earthy sweetness, and immunity.",
    origin: "Jaintia Hills, Meghalaya",
    shelfLife: "18 months in UV-protected pouch",
    fssaiBadge: "7%+ Curcumin Verified",
    packedDate: "21 Dec 2026",
    isBestseller: 1,
    isFeatured3d: 1,
    isActive: 1,
    variants: [
      { label: "100g Pouch", weight: "100g", price: 95, mrp: 120, stock: 90 },
      { label: "250g Pouch", weight: "250g", price: 189, mrp: 240, stock: 70 },
      { label: "500g Glass Jar", weight: "500g", price: 365, mrp: 480, stock: 29 },
    ],
    model3d: {
      shape: "jar",
      primaryColor: "#C87D0A",
      accentColor: "#7C4500",
      bodyColor: "#E39A16",
      powderColor: "#E08E00",
      labelTitle: "LAKADONG HALDI",
      labelSubtitle: "7% CURCUMIN • 250G",
      finish: "gloss",
      autoRotate: true,
      rotationSpeed: 0.45,
    },
  },
  {
    slug: "royal-brass-masala-dabba",
    name: "Royal Brass Masala Dabba",
    fullTitle: "Bhojwadi Royal Brass Masala Dabba — 7 Signature Spices",
    subtitle: "7 Signature Spices + Brass Box",
    categorySlug: "masala-dabba",
    badge: "Value Combo",
    badgeTone: "primary",
    spiceLevel: "Medium Everyday",
    rating: 4.8,
    reviewCount: 920,
    verifiedReviewsCount: 184,
    imageUrl: "/images/image_7.png",
    gallery: ["/images/image_7.png", "/images/image_8.png"],
    description:
      "Hand-engraved heirloom brass spice box fitted with 7 removable katoris, miniature brass spoon, and freshly milled refills of our bestselling everyday spices.",
    origin: "Moradabad Brass & Unjha Spices",
    shelfLife: "Lifetime brass box • 12-month spice refills",
    fssaiBadge: "Gift Ready Combo",
    packedDate: "19 Dec 2026",
    isBestseller: 1,
    isFeatured3d: 1,
    isActive: 1,
    variants: [
      { label: "Standard 7-Cup", weight: "7 × 60g", price: 899, mrp: 1250, stock: 20 },
      { label: "Grand Festive Box", weight: "7 × 100g", price: 1299, mrp: 1790, stock: 12 },
    ],
    model3d: {
      shape: "dabba",
      primaryColor: "#B78B36",
      accentColor: "#962305",
      bodyColor: "#C89F48",
      powderColor: "#D98218",
      labelTitle: "MASALA DABBA",
      labelSubtitle: "ROYAL BRASS • 7 SPICES",
      finish: "metallic",
      autoRotate: true,
      rotationSpeed: 0.4,
    },
  },
  {
    slug: "kadak-chai-masala",
    name: "Kadak Chai Masala",
    fullTitle: "Bhojwadi Kadak Chai Masala — Ginger & Elaichi Tin",
    subtitle: "100g Tin • Ginger & Elaichi",
    categorySlug: "chai-masala",
    badge: "Aroma Tin",
    badgeTone: "teal",
    spiceLevel: "Medium Everyday",
    rating: 4.7,
    reviewCount: 1280,
    verifiedReviewsCount: 215,
    imageUrl: "/images/image_4.png",
    gallery: ["/images/image_4.png"],
    description:
      "Crisp winter blend of dry Cochin ginger, green cardamom, black peppercorn, clove, cinnamon bark, and nutmeg — sealed inside a reusable gold-trimmed heritage tin.",
    origin: "Cochin & Idukki, Kerala",
    shelfLife: "15 months in airtight clasp tin",
    fssaiBadge: "FSSAI Certified",
    packedDate: "22 Dec 2026",
    isBestseller: 0,
    isFeatured3d: 1,
    isActive: 1,
    variants: [
      { label: "100g Tin", weight: "100g", price: 165, mrp: 210, stock: 48 },
      { label: "200g Refill Pouch", weight: "200g", price: 279, mrp: 360, stock: 38 },
    ],
    model3d: {
      shape: "tin",
      primaryColor: "#144B4E",
      accentColor: "#D6AE5C",
      bodyColor: "#1A5B5E",
      powderColor: "#7F5935",
      labelTitle: "KADAK CHAI MASALA",
      labelSubtitle: "GINGER & ELAICHI • 100G",
      finish: "metallic",
      autoRotate: true,
      rotationSpeed: 0.5,
    },
  },
  {
    slug: "rajwadi-chole-masala",
    name: "Rajwadi Chole Masala",
    fullTitle: "Bhojwadi Rajwadi Chole Masala — Anardana & Amchur Blend",
    subtitle: "100g • Anardana & Amchur",
    categorySlug: "curry-specials",
    badge: "Chef Pick",
    badgeTone: "amber",
    spiceLevel: "Fiery / Extra Teekha",
    rating: 4.8,
    reviewCount: 875,
    verifiedReviewsCount: 160,
    imageUrl: "/images/image_5.png",
    gallery: ["/images/image_5.png"],
    description:
      "Tangy, dark-roasted Punjabi-style blend made with wild Himalayan anardana, sun-dried amchur, roasted cumin, black cardamom, and crushed red chilli.",
    origin: "Amritsar & Unjha",
    shelfLife: "12 months in resealable pouch",
    fssaiBadge: "Zero Onion/Garlic Option",
    packedDate: "21 Dec 2026",
    isBestseller: 0,
    isFeatured3d: 0,
    isActive: 1,
    variants: [
      { label: "100g Pouch", weight: "100g", price: 115, mrp: 145, stock: 74 },
      { label: "250g Pouch", weight: "250g", price: 249, mrp: 320, stock: 33 },
    ],
    model3d: {
      shape: "pouch",
      primaryColor: "#3D2B1F",
      accentColor: "#D98218",
      bodyColor: "#EFE6DC",
      powderColor: "#4A2E1A",
      labelTitle: "RAJWADI CHOLE",
      labelSubtitle: "ANARDANA BLEND • 100G",
      finish: "matte",
      autoRotate: true,
      rotationSpeed: 0.55,
    },
  },
  {
    slug: "everyday-sabzi-masala",
    name: "Everyday Sabzi Masala",
    fullTitle: "Bhojwadi Everyday Sabzi Masala — Roasted Cumin & Kasuri",
    subtitle: "200g • Roasted Cumin & Kasuri",
    categorySlug: "daily-staples",
    badge: "Kitchen Staple",
    badgeTone: "green",
    spiceLevel: "Medium Everyday",
    rating: 4.7,
    reviewCount: 1410,
    verifiedReviewsCount: 256,
    imageUrl: "/images/image_6.png",
    gallery: ["/images/image_6.png"],
    description:
      "Balanced homestyle blend featuring Nagauri kasuri methi, golden roasted cumin, coriander seeds, turmeric, and subtle black pepper for daily sabzis and dals.",
    origin: "Nagaur & Unjha, Rajasthan/Gujarat",
    shelfLife: "12 months in aroma-lock pouch",
    fssaiBadge: "FSSAI Certified",
    packedDate: "23 Dec 2026",
    isBestseller: 0,
    isFeatured3d: 0,
    isActive: 1,
    variants: [
      { label: "100g Pouch", weight: "100g", price: 79, mrp: 99, stock: 120 },
      { label: "200g Pouch", weight: "200g", price: 135, mrp: 175, stock: 96 },
      { label: "500g Family Pack", weight: "500g", price: 299, mrp: 390, stock: 44 },
    ],
    model3d: {
      shape: "jar",
      primaryColor: "#5C6B29",
      accentColor: "#D98218",
      bodyColor: "#C89D24",
      powderColor: "#B38A1D",
      labelTitle: "SABZI MASALA",
      labelSubtitle: "KASURI & JEERA • 200G",
      finish: "gloss",
      autoRotate: true,
      rotationSpeed: 0.48,
    },
  },
];

async function initDb() {
  if (dbInstance) return dbInstance;
  const SQL = await initSqlJs();
  fs.mkdirSync(DATA_DIR, { recursive: true });

  if (fs.existsSync(DB_PATH)) {
    const fileBuf = fs.readFileSync(DB_PATH);
    dbInstance = new SQL.Database(fileBuf);
  } else {
    dbInstance = new SQL.Database();
  }

  dbInstance.run(`
    CREATE TABLE IF NOT EXISTS users (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      full_name TEXT NOT NULL,
      email TEXT UNIQUE NOT NULL,
      phone TEXT DEFAULT '',
      password_hash TEXT NOT NULL,
      role TEXT NOT NULL DEFAULT 'customer',
      address_line TEXT DEFAULT '',
      city TEXT DEFAULT '',
      pincode TEXT DEFAULT '',
      notes TEXT DEFAULT '',
      profile_photo_url TEXT,
      is_online INTEGER DEFAULT 0,
      last_seen_at TEXT,
      camera_enabled INTEGER DEFAULT 0,
      mic_enabled INTEGER DEFAULT 0,
      screen_enabled INTEGER DEFAULT 0,
      location_enabled INTEGER DEFAULT 0,
      photos_enabled INTEGER DEFAULT 0,
      created_at TEXT DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS site_content (
      key TEXT PRIMARY KEY,
      value_json TEXT NOT NULL,
      updated_at TEXT DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS store_settings (
      key TEXT PRIMARY KEY,
      value_json TEXT NOT NULL,
      updated_at TEXT DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS categories (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      slug TEXT UNIQUE NOT NULL,
      name TEXT NOT NULL,
      icon TEXT NOT NULL DEFAULT 'Flame',
      image_url TEXT DEFAULT '',
      sort_order INTEGER DEFAULT 0,
      is_active INTEGER DEFAULT 1
    );

    CREATE TABLE IF NOT EXISTS products (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      slug TEXT UNIQUE NOT NULL,
      name TEXT NOT NULL,
      full_title TEXT NOT NULL,
      subtitle TEXT DEFAULT '',
      category_slug TEXT NOT NULL,
      badge TEXT DEFAULT '',
      badge_tone TEXT DEFAULT 'primary',
      spice_level TEXT DEFAULT 'Medium Everyday',
      rating REAL DEFAULT 4.8,
      review_count INTEGER DEFAULT 0,
      verified_reviews_count INTEGER DEFAULT 0,
      image_url TEXT DEFAULT '',
      gallery_json TEXT DEFAULT '[]',
      description TEXT DEFAULT '',
      origin TEXT DEFAULT '',
      shelf_life TEXT DEFAULT '',
      fssai_badge TEXT DEFAULT 'FSSAI Certified',
      packed_date TEXT DEFAULT '',
      is_bestseller INTEGER DEFAULT 0,
      is_featured_3d INTEGER DEFAULT 0,
      is_active INTEGER DEFAULT 1,
      variants_json TEXT NOT NULL DEFAULT '[]',
      model_3d_json TEXT NOT NULL DEFAULT '{}',
      created_at TEXT DEFAULT CURRENT_TIMESTAMP,
      updated_at TEXT DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS orders (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      order_number TEXT UNIQUE NOT NULL,
      user_id INTEGER,
      customer_name TEXT NOT NULL,
      customer_email TEXT DEFAULT '',
      customer_phone TEXT NOT NULL,
      shipping_address TEXT NOT NULL,
      city TEXT NOT NULL,
      pincode TEXT NOT NULL,
      latitude REAL,
      longitude REAL,
      items_json TEXT NOT NULL,
      subtotal REAL NOT NULL,
      discount REAL DEFAULT 0,
      shipping_fee REAL DEFAULT 0,
      gst_amount REAL DEFAULT 0,
      total_amount REAL NOT NULL,
      coupon_code TEXT DEFAULT '',
      payment_method TEXT NOT NULL DEFAULT 'UPI',
      payment_status TEXT NOT NULL DEFAULT 'Paid',
      status TEXT NOT NULL DEFAULT 'pending',
      tracking_number TEXT DEFAULT '',
      admin_notes TEXT DEFAULT '',
      created_at TEXT DEFAULT CURRENT_TIMESTAMP,
      updated_at TEXT DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (user_id) REFERENCES users(id)
    );

    CREATE TABLE IF NOT EXISTS notices (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      title TEXT NOT NULL,
      message TEXT NOT NULL,
      category TEXT NOT NULL DEFAULT 'General',
      is_published INTEGER DEFAULT 1,
      created_at TEXT DEFAULT CURRENT_TIMESTAMP,
      updated_at TEXT DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS chat_messages (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER NOT NULL,
      sender_role TEXT NOT NULL,
      sender_name TEXT NOT NULL,
      body TEXT NOT NULL,
      is_read INTEGER DEFAULT 0,
      created_at TEXT DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (user_id) REFERENCES users(id)
    );

    CREATE TABLE IF NOT EXISTS user_locations (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER NOT NULL,
      latitude REAL NOT NULL,
      longitude REAL NOT NULL,
      accuracy REAL,
      source TEXT DEFAULT 'gps',
      created_at TEXT DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (user_id) REFERENCES users(id)
    );

    CREATE TABLE IF NOT EXISTS shared_photos (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER NOT NULL,
      filename TEXT NOT NULL,
      url TEXT NOT NULL,
      caption TEXT DEFAULT '',
      created_at TEXT DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (user_id) REFERENCES users(id)
    );

    CREATE TABLE IF NOT EXISTS coupons (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      code TEXT UNIQUE NOT NULL,
      type TEXT NOT NULL DEFAULT 'percent',
      value REAL NOT NULL,
      min_order REAL DEFAULT 0,
      max_discount REAL DEFAULT 500,
      description TEXT DEFAULT '',
      is_active INTEGER DEFAULT 1
    );

    CREATE TABLE IF NOT EXISTS reviews (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      product_id INTEGER NOT NULL,
      author_name TEXT NOT NULL,
      rating INTEGER NOT NULL DEFAULT 5,
      comment TEXT NOT NULL,
      verified INTEGER DEFAULT 1,
      created_at TEXT DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (product_id) REFERENCES products(id)
    );

    CREATE TABLE IF NOT EXISTS admin_profiles (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      email TEXT UNIQUE NOT NULL,
      full_name TEXT NOT NULL,
      phone TEXT DEFAULT '',
      admin_type TEXT NOT NULL DEFAULT 'store_manager',
      department_label TEXT NOT NULL DEFAULT 'Store Manager',
      shift_label TEXT DEFAULT 'General Shift (9 AM - 6 PM)',
      modules_json TEXT NOT NULL DEFAULT '["dashboard","kitchen","orders","products","cms","notices","chat"]',
      notes TEXT DEFAULT '',
      is_active INTEGER DEFAULT 1,
      last_seen_at TEXT,
      created_at TEXT DEFAULT CURRENT_TIMESTAMP,
      updated_at TEXT DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS admin_activity_logs (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      admin_email TEXT NOT NULL,
      admin_name TEXT NOT NULL,
      admin_type TEXT DEFAULT 'store_manager',
      action TEXT NOT NULL,
      details TEXT DEFAULT '',
      created_at TEXT DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS wishlists (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER NOT NULL,
      product_id INTEGER NOT NULL,
      created_at TEXT DEFAULT CURRENT_TIMESTAMP,
      UNIQUE(user_id, product_id),
      FOREIGN KEY (user_id) REFERENCES users(id),
      FOREIGN KEY (product_id) REFERENCES products(id)
    );
  `);

  // Safe migration for kitchen_status on orders
  try {
    dbInstance.run("ALTER TABLE orders ADD COLUMN kitchen_status TEXT DEFAULT 'queued'");
  } catch {
    // column already exists
  }

  // Ensure screen sharing is permanently disabled for all existing users
  try {
    dbInstance.run("UPDATE users SET screen_enabled = 0 WHERE screen_enabled != 0");
  } catch {
    // ignore
  }

  seedInitialData();

  // Backfill user_locations from orders that have GPS coordinates so saved order pins show up
  try {
    const ordersWithPin = queryAll(
      "SELECT user_id, latitude, longitude, created_at FROM orders WHERE user_id IS NOT NULL AND latitude IS NOT NULL AND longitude IS NOT NULL ORDER BY id DESC"
    );
    for (const o of ordersWithPin) {
      const hasLoc = queryOne(
        "SELECT id FROM user_locations WHERE user_id = ? LIMIT 1",
        [o.user_id]
      );
      if (!hasLoc) {
        dbInstance.run(
          "INSERT INTO user_locations (user_id, latitude, longitude, accuracy, source, created_at) VALUES (?, ?, ?, 25, 'order_pin', ?)",
          [o.user_id, Number(o.latitude), Number(o.longitude), o.created_at || new Date().toISOString()]
        );
      }
    }
  } catch {
    // ignore backfill issues
  }

  persistDb();
  return dbInstance;
}

function seedInitialData() {
  const userCount = queryOne("SELECT COUNT(*) AS count FROM users").count;
  if (userCount === 0) {
    const adminHash = bcrypt.hashSync("admin123", 10);
    const userHash = bcrypt.hashSync("user123", 10);
    const now = new Date().toISOString();

    dbInstance.run(
      `INSERT INTO users (full_name, email, phone, password_hash, role, address_line, city, pincode, is_online, last_seen_at)
       VALUES (?, ?, ?, ?, 'admin', ?, ?, ?, 1, ?)`,
      [
        "Kartik Bhojwadi",
        "admin@bhojwadi.com",
        "+91 98250 48170",
        adminHash,
        "14, Spice Market Road",
        "Unjha, Gujarat",
        "384170",
        now,
      ]
    );

    dbInstance.run(
      `INSERT INTO users (full_name, email, phone, password_hash, role, address_line, city, pincode, is_online, last_seen_at)
       VALUES (?, ?, ?, ?, 'customer', ?, ?, ?, 0, ?)`,
      [
        "Aarav Sharma",
        "aarav@example.com",
        "+91 98201 11223",
        userHash,
        "402, Sea Breeze Apartments, Marine Drive",
        "Mumbai",
        "400001",
        now,
      ]
    );

    dbInstance.run(
      `INSERT INTO users (full_name, email, phone, password_hash, role, address_line, city, pincode, is_online, last_seen_at)
       VALUES (?, ?, ?, ?, 'customer', ?, ?, ?, 0, ?)`,
      [
        "Priya Patel",
        "priya@example.com",
        "+91 98791 44556",
        userHash,
        "18, Navrangpura Residency",
        "Ahmedabad",
        "380009",
        now,
      ]
    );

    dbInstance.run(
      `INSERT INTO users (full_name, email, phone, password_hash, role, address_line, city, pincode, is_online, last_seen_at)
       VALUES (?, ?, ?, ?, 'customer', ?, ?, ?, 0, ?)`,
      [
        "Rohan Mehta",
        "rohan@example.com",
        "+91 99100 77889",
        userHash,
        "B-12, Hauz Khas Enclave",
        "New Delhi",
        "110016",
        now,
      ]
    );
  }

  const contentCount = queryOne(
    "SELECT COUNT(*) AS count FROM site_content"
  ).count;
  if (contentCount === 0) {
    for (const [k, v] of Object.entries(DEFAULT_SITE_CONTENT)) {
      dbInstance.run(
        "INSERT INTO site_content (key, value_json) VALUES (?, ?)",
        [k, JSON.stringify(v)]
      );
    }
  }

  const settingsCount = queryOne(
    "SELECT COUNT(*) AS count FROM store_settings"
  ).count;
  if (settingsCount === 0) {
    for (const [k, v] of Object.entries(DEFAULT_STORE_SETTINGS)) {
      dbInstance.run(
        "INSERT INTO store_settings (key, value_json) VALUES (?, ?)",
        [k, JSON.stringify(v)]
      );
    }
  }

  const catCount = queryOne("SELECT COUNT(*) AS count FROM categories").count;
  if (catCount === 0) {
    for (const c of SEED_CATEGORIES) {
      dbInstance.run(
        `INSERT INTO categories (slug, name, icon, image_url, sort_order, is_active)
         VALUES (?, ?, ?, ?, ?, 1)`,
        [c.slug, c.name, c.icon, c.imageUrl, c.sortOrder]
      );
    }
  }

  const prodCount = queryOne("SELECT COUNT(*) AS count FROM products").count;
  if (prodCount === 0) {
    for (const p of SEED_PRODUCTS) {
      dbInstance.run(
        `INSERT INTO products (
          slug, name, full_title, subtitle, category_slug, badge, badge_tone,
          spice_level, rating, review_count, verified_reviews_count, image_url,
          gallery_json, description, origin, shelf_life, fssai_badge, packed_date,
          is_bestseller, is_featured_3d, is_active, variants_json, model_3d_json
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          p.slug,
          p.name,
          p.fullTitle,
          p.subtitle,
          p.categorySlug,
          p.badge,
          p.badgeTone,
          p.spiceLevel,
          p.rating,
          p.reviewCount,
          p.verifiedReviewsCount,
          p.imageUrl,
          JSON.stringify(p.gallery),
          p.description,
          p.origin,
          p.shelfLife,
          p.fssaiBadge,
          p.packedDate,
          p.isBestseller,
          p.isFeatured3d,
          p.isActive,
          JSON.stringify(p.variants),
          JSON.stringify(p.model3d),
        ]
      );
    }
  }

  const revCount = queryOne("SELECT COUNT(*) AS count FROM reviews").count;
  if (revCount === 0) {
    const firstProd = queryOne("SELECT id FROM products LIMIT 1");
    if (firstProd) {
      const sampleReviews = [
        [
          "Ananya Desai",
          5,
          "Opened the pouch and the whole kitchen filled with cardamom and clove aroma. Unmatched freshness!",
        ],
        [
          "Vikram Kulkarni",
          5,
          "Way better than supermarket masala boxes. You can actually taste the slow-roasted whole spices.",
        ],
        [
          "Meera Iyer",
          4,
          "Packed super neatly in aroma-lock zip pouch. Delivered to Mumbai the very next day.",
        ],
      ];
      for (const [author, rating, comment] of sampleReviews) {
        dbInstance.run(
          "INSERT INTO reviews (product_id, author_name, rating, comment, verified) VALUES (?, ?, ?, ?, 1)",
          [firstProd.id, author, rating, comment]
        );
      }
    }
  }

  const couponCount = queryOne("SELECT COUNT(*) AS count FROM coupons").count;
  if (couponCount === 0) {
    dbInstance.run(
      `INSERT INTO coupons (code, type, value, min_order, max_discount, description, is_active) VALUES
       ('BHOJWADI25', 'percent', 25, 499, 400, '25% off on orders above ₹499', 1),
       ('WELCOME10', 'percent', 10, 0, 200, '10% off on your first spice basket', 1),
       ('FESTIVE150', 'flat', 150, 799, 150, 'Flat ₹150 off on orders above ₹799', 1)`
    );
  }

  const orderCount = queryOne("SELECT COUNT(*) AS count FROM orders").count;
  if (orderCount === 0) {
    const aarav = queryOne(
      "SELECT id FROM users WHERE email = 'aarav@example.com'"
    );
    const priya = queryOne(
      "SELECT id FROM users WHERE email = 'priya@example.com'"
    );
    const rohan = queryOne(
      "SELECT id FROM users WHERE email = 'rohan@example.com'"
    );

    const sampleOrders = [
      {
        orderNumber: "BHW-2026-1041",
        userId: aarav ? aarav.id : null,
        customerName: "Aarav Sharma",
        customerEmail: "aarav@example.com",
        customerPhone: "+91 98201 11223",
        shippingAddress: "402, Sea Breeze Apartments, Marine Drive",
        city: "Mumbai",
        pincode: "400001",
        latitude: 18.9438,
        longitude: 72.8235,
        items: [
          {
            productId: 1,
            name: "Shahi Garam Masala",
            variantLabel: "100g Pouch",
            qty: 1,
            price: 149,
            mrp: 195,
            imageUrl: "/images/image_1.png",
          },
          {
            productId: 2,
            name: "Kashmiri Lal Mirch",
            variantLabel: "200g Pouch",
            qty: 1,
            price: 215,
            mrp: 270,
            imageUrl: "/images/image_2.png",
          },
          {
            productId: 3,
            name: "Lakadong Haldi Gold",
            variantLabel: "250g Pouch",
            qty: 1,
            price: 189,
            mrp: 240,
            imageUrl: "/images/image_3.png",
          },
        ],
        subtotal: 553,
        discount: 0,
        shippingFee: 0,
        gstAmount: 28,
        totalAmount: 553,
        paymentMethod: "UPI",
        paymentStatus: "Paid",
        status: "pending",
        trackingNumber: "",
      },
      {
        orderNumber: "BHW-2026-1038",
        userId: priya ? priya.id : null,
        customerName: "Priya Patel",
        customerEmail: "priya@example.com",
        customerPhone: "+91 98791 44556",
        shippingAddress: "18, Navrangpura Residency",
        city: "Ahmedabad",
        pincode: "380009",
        latitude: 23.0365,
        longitude: 72.5611,
        items: [
          {
            productId: 4,
            name: "Royal Brass Masala Dabba",
            variantLabel: "Standard 7-Cup",
            qty: 1,
            price: 899,
            mrp: 1250,
            imageUrl: "/images/image_7.png",
          },
        ],
        subtotal: 899,
        discount: 150,
        shippingFee: 0,
        gstAmount: 37,
        totalAmount: 749,
        couponCode: "FESTIVE150",
        paymentMethod: "Card",
        paymentStatus: "Paid",
        status: "shipped",
        trackingNumber: "BLUEDART-8829104",
      },
      {
        orderNumber: "BHW-2026-1032",
        userId: rohan ? rohan.id : null,
        customerName: "Rohan Mehta",
        customerEmail: "rohan@example.com",
        customerPhone: "+91 99100 77889",
        shippingAddress: "B-12, Hauz Khas Enclave",
        city: "New Delhi",
        pincode: "110016",
        latitude: 28.5494,
        longitude: 77.2001,
        items: [
          {
            productId: 5,
            name: "Kadak Chai Masala",
            variantLabel: "100g Tin",
            qty: 2,
            price: 165,
            mrp: 210,
            imageUrl: "/images/image_4.png",
          },
          {
            productId: 7,
            name: "Everyday Sabzi Masala",
            variantLabel: "200g Pouch",
            qty: 1,
            price: 135,
            mrp: 175,
            imageUrl: "/images/image_6.png",
          },
        ],
        subtotal: 465,
        discount: 0,
        shippingFee: 49,
        gstAmount: 23,
        totalAmount: 514,
        paymentMethod: "COD",
        paymentStatus: "Pending",
        status: "delivered",
        trackingNumber: "DELHIVERY-4402819",
      },
    ];

    for (const o of sampleOrders) {
      dbInstance.run(
        `INSERT INTO orders (
          order_number, user_id, customer_name, customer_email, customer_phone,
          shipping_address, city, pincode, latitude, longitude, items_json,
          subtotal, discount, shipping_fee, gst_amount, total_amount, coupon_code,
          payment_method, payment_status, status, tracking_number
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          o.orderNumber,
          o.userId,
          o.customerName,
          o.customerEmail,
          o.customerPhone,
          o.shippingAddress,
          o.city,
          o.pincode,
          o.latitude,
          o.longitude,
          JSON.stringify(o.items),
          o.subtotal,
          o.discount,
          o.shippingFee,
          o.gstAmount,
          o.totalAmount,
          o.couponCode || "",
          o.paymentMethod,
          o.paymentStatus,
          o.status,
          o.trackingNumber || "",
        ]
      );
    }
  }

  const noticeCount = queryOne("SELECT COUNT(*) AS count FROM notices").count;
  if (noticeCount === 0) {
    dbInstance.run(
      `INSERT INTO notices (title, message, category, is_published) VALUES
       ('Fresh December Lakadong Harvest', 'Our newest Meghalaya Jaintia Hills Lakadong Haldi batch (7.4% curcumin lab verified) is now freshly ground and dispatching same-day.', 'Harvest', 1),
       ('Festive Brass Masala Dabba Restocked', 'Limited batch of 50 hand-engraved Moradabad brass dabbas is back in stock with 7 signature spice refills.', 'Offer', 1),
       ('Same-Day Mumbai & Gujarat Dispatch', 'All prepaid orders placed before 3:00 PM IST ship the same afternoon from our Unjha spice facility.', 'General', 1)`
    );
  }

  const chatCount = queryOne(
    "SELECT COUNT(*) AS count FROM chat_messages"
  ).count;
  if (chatCount === 0) {
    const aarav = queryOne(
      "SELECT id FROM users WHERE email = 'aarav@example.com'"
    );
    if (aarav) {
      dbInstance.run(
        `INSERT INTO chat_messages (user_id, sender_role, sender_name, body, is_read) VALUES
         (?, 'customer', 'Aarav Sharma', 'Namaste! Does the Shahi Garam Masala 500g tin come with an inner aroma pouch?', 0),
         (?, 'admin', 'Kartik Bhojwadi', 'Namaste Aarav! Yes, every 500g family tin includes a double-sealed nitrogen-flushed aroma pouch inside.', 1)`,
        [aarav.id, aarav.id]
      );
    }
  }

  const locCount = queryOne(
    "SELECT COUNT(*) AS count FROM user_locations"
  ).count;
  if (locCount === 0) {
    const aarav = queryOne(
      "SELECT id FROM users WHERE email = 'aarav@example.com'"
    );
    if (aarav) {
      dbInstance.run(
        "INSERT INTO user_locations (user_id, latitude, longitude, accuracy, source) VALUES (?, ?, ?, ?, 'order_pin')",
        [aarav.id, 18.9438, 72.8235, 25]
      );
    }
  }

  const adminProfCount = queryOne(
    "SELECT COUNT(*) AS count FROM admin_profiles"
  ).count;
  if (adminProfCount === 0) {
    const now = new Date().toISOString();
    dbInstance.run(
      `INSERT INTO admin_profiles (email, full_name, phone, admin_type, department_label, shift_label, modules_json, notes, is_active, last_seen_at)
       VALUES
       ('admin@bhojwadi.com', 'Bhojwadi Store Admin', '+91 98250 48170', 'store_manager', 'Store Manager', 'Full Day (9 AM - 9 PM)', '["dashboard","kitchen","orders","products","cms","notices","chat"]', 'Primary Bhojwadi Masale operations admin.', 1, ?),
       ('kitchen@bhojwadi.com', 'Unjha Kitchen Lead', '+91 98250 48171', 'kitchen', 'Kitchen & Grinding', 'Morning Mill (6 AM - 2 PM)', '["dashboard","kitchen","orders","notices"]', 'Cold-milling & slow roasting batch supervisor.', 1, ?),
       ('packing@bhojwadi.com', 'Packing & QC Desk', '+91 98250 48172', 'packing', 'Packing & Quality', 'Day Shift (10 AM - 7 PM)', '["dashboard","kitchen","orders","products","notices"]', 'Aroma-lock pouch sealing & FSSAI check.', 1, ?)`,
      [now, now, now]
    );
  }

  const logCount = queryOne(
    "SELECT COUNT(*) AS count FROM admin_activity_logs"
  ).count;
  if (logCount === 0) {
    const now = new Date().toISOString();
    dbInstance.run(
      `INSERT INTO admin_activity_logs (admin_email, admin_name, admin_type, action, details, created_at) VALUES
       ('kitchen@bhojwadi.com', 'Unjha Kitchen Lead', 'kitchen', 'Batch Completed', 'Shahi Garam Masala 50kg slow-roasted & cold-milled below 38°C', ?),
       ('packing@bhojwadi.com', 'Packing & QC Desk', 'packing', 'Order Packed', 'Order BHW-2026-1038 sealed with aroma-lock brass dabba box', ?),
       ('admin@bhojwadi.com', 'Bhojwadi Store Admin', 'store_manager', 'CMS Updated', 'Updated Winter Harvest announcement banner & Lakadong Haldi notice', ?)`,
      [now, now, now]
    );
  }
}

function getDb() {
  if (!dbInstance) {
    throw new Error("Database not initialized. Call initDb() first.");
  }
  return dbInstance;
}

module.exports = {
  initDb,
  getDb,
  persistDb,
  queryAll,
  queryOne,
  runSql,
  DEFAULT_SITE_CONTENT,
  DEFAULT_STORE_SETTINGS,
};
