require("dotenv").config();
const http = require("http");
const fs = require("fs");
const path = require("path");
const express = require("express");
const cors = require("cors");
const bcrypt = require("bcryptjs");
const multer = require("multer");

const { initDb, queryAll, queryOne, runSql, DEFAULT_SITE_CONTENT, DEFAULT_STORE_SETTINGS } = require("./db");
const { signToken, getSafeUser, requireAuth, optionalAuth, requireAdmin, requireSuperAdmin, isAdminRole, isSuperAdminUser } = require("./auth");
const { setupWebSocket } = require("./ws");

const PORT = Number(process.env.PORT || 4000);
const UPLOADS_DIR = path.resolve(
  process.env.UPLOADS_DIR || path.join(__dirname, "..", "uploads")
);
fs.mkdirSync(UPLOADS_DIR, { recursive: true });

const IMAGE_EXTS = new Set([".png", ".jpg", ".jpeg", ".webp", ".gif"]);
const MODEL_EXTS = new Set([".glb", ".gltf"]);

const photoStorage = multer.diskStorage({
  destination: (_req, _file, cb) => cb(null, UPLOADS_DIR),
  filename: (_req, file, cb) => {
    const ext = path.extname(file.originalname || ".jpg").toLowerCase() || ".jpg";
    const safeExt = IMAGE_EXTS.has(ext) ? ext : ".jpg";
    cb(null, `${Date.now()}-${Math.round(Math.random() * 1e6)}${safeExt}`);
  },
});
const upload = multer({
  storage: photoStorage,
  limits: { fileSize: 10 * 1024 * 1024 },
  fileFilter: (_req, file, cb) => {
    const ext = path.extname(file.originalname || "").toLowerCase();
    if (ext && !IMAGE_EXTS.has(ext) && !(file.mimetype || "").startsWith("image/")) {
      return cb(new Error("Only image files (.png, .jpg, .jpeg, .webp, .gif) are allowed."));
    }
    cb(null, true);
  },
});

const adminMediaStorage = multer.diskStorage({
  destination: (_req, _file, cb) => cb(null, UPLOADS_DIR),
  filename: (_req, file, cb) => {
    const ext = path.extname(file.originalname || "").toLowerCase();
    if (MODEL_EXTS.has(ext)) {
      return cb(null, `model-${Date.now()}-${Math.round(Math.random() * 1e6)}${ext}`);
    }
    const safeExt = IMAGE_EXTS.has(ext) ? ext : ".jpg";
    cb(null, `${Date.now()}-${Math.round(Math.random() * 1e6)}${safeExt}`);
  },
});
const adminUpload = multer({
  storage: adminMediaStorage,
  limits: { fileSize: 25 * 1024 * 1024 },
  fileFilter: (_req, file, cb) => {
    const ext = path.extname(file.originalname || "").toLowerCase();
    const isImage = IMAGE_EXTS.has(ext) || (file.mimetype || "").startsWith("image/");
    const isModel = MODEL_EXTS.has(ext) || file.mimetype === "model/gltf-binary" || file.mimetype === "model/gltf+json";
    if (!isImage && !isModel) {
      return cb(new Error("Only images (.png, .jpg, .jpeg, .webp, .gif) or 3D models (.glb, .gltf) are allowed."));
    }
    cb(null, true);
  },
});

function parseProduct(row) {
  if (!row) return null;
  let gallery = [];
  let variants = [];
  let model3d = {};
  try { gallery = JSON.parse(row.gallery_json || "[]"); } catch {}
  try { variants = JSON.parse(row.variants_json || "[]"); } catch {}
  try { model3d = JSON.parse(row.model_3d_json || "{}"); } catch {}
  return {
    id: row.id,
    slug: row.slug,
    name: row.name,
    fullTitle: row.full_title,
    subtitle: row.subtitle,
    categorySlug: row.category_slug,
    badge: row.badge,
    badgeTone: row.badge_tone,
    spiceLevel: row.spice_level,
    rating: Number(row.rating),
    reviewCount: Number(row.review_count),
    verifiedReviewsCount: Number(row.verified_reviews_count),
    imageUrl: row.image_url,
    gallery,
    description: row.description,
    origin: row.origin,
    shelfLife: row.shelf_life,
    fssaiBadge: row.fssai_badge,
    packedDate: row.packed_date,
    isBestseller: Boolean(row.is_bestseller),
    isFeatured3d: Boolean(row.is_featured_3d),
    isActive: Boolean(row.is_active),
    variants,
    model3d,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

function parseOrder(row) {
  if (!row) return null;
  let items = [];
  try { items = JSON.parse(row.items_json || "[]"); } catch {}
  return {
    id: row.id,
    orderNumber: row.order_number,
    userId: row.user_id,
    customerName: row.customer_name,
    customerEmail: row.customer_email,
    customerPhone: row.customer_phone,
    shippingAddress: row.shipping_address,
    city: row.city,
    pincode: row.pincode,
    latitude: row.latitude != null ? Number(row.latitude) : null,
    longitude: row.longitude != null ? Number(row.longitude) : null,
    items,
    subtotal: Number(row.subtotal),
    discount: Number(row.discount),
    shippingFee: Number(row.shipping_fee),
    gstAmount: Number(row.gst_amount),
    totalAmount: Number(row.total_amount),
    couponCode: row.coupon_code || "",
    paymentMethod: row.payment_method,
    paymentStatus: row.payment_status,
    status: row.status,
    kitchenStatus: row.kitchen_status || "queued",
    trackingNumber: row.tracking_number || "",
    adminNotes: row.admin_notes || "",
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

const ADMIN_TYPE_PRESETS = {
  store_manager: {
    label: "Store Manager",
    modules: ["dashboard", "kitchen", "orders", "products", "cms", "notices", "chat"],
  },
  kitchen: {
    label: "Kitchen & Grinding",
    modules: ["dashboard", "kitchen", "orders", "notices"],
  },
  packing: {
    label: "Packing & Quality",
    modules: ["dashboard", "kitchen", "orders", "products", "notices"],
  },
  orders: {
    label: "Orders & Dispatch",
    modules: ["dashboard", "orders", "chat", "notices"],
  },
  inventory: {
    label: "Inventory & Spices",
    modules: ["dashboard", "products", "notices"],
  },
  quality: {
    label: "Quality Control (FSSAI)",
    modules: ["dashboard", "kitchen", "products", "notices"],
  },
  support: {
    label: "Customer Support",
    modules: ["dashboard", "orders", "chat", "notices"],
  },
  delivery: {
    label: "Delivery Lead",
    modules: ["dashboard", "orders", "notices"],
  },
};

function parseAdminProfile(row) {
  if (!row) return null;
  let modules = ["dashboard", "kitchen", "orders", "products", "cms", "notices", "chat"];
  try {
    modules = JSON.parse(row.modules_json || "[]");
  } catch {}
  const userRow = queryOne("SELECT id, role FROM users WHERE LOWER(email) = ?", [
    String(row.email || "").toLowerCase(),
  ]);
  const isPrimarySuper =
    String(row.email || "").toLowerCase() === "admin@bhojwadi.com" ||
    userRow?.role === "superadmin";
  return {
    id: row.id,
    email: row.email,
    fullName: row.full_name,
    phone: row.phone || "",
    adminType: row.admin_type || "store_manager",
    departmentLabel: row.department_label || "Store Manager",
    shiftLabel: row.shift_label || "General Shift",
    modules,
    notes: row.notes || "",
    isActive: Boolean(row.is_active),
    hasLogin: Boolean(userRow && isAdminRole(userRow.role)),
    userId: userRow ? userRow.id : null,
    userRole: userRow ? userRow.role : null,
    isSuperAdmin: isPrimarySuper,
    lastSeenAt: row.last_seen_at || null,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

function getLatestLocationForUser(userId) {
  const loc = queryOne(
    "SELECT * FROM user_locations WHERE user_id = ? ORDER BY id DESC LIMIT 1",
    [userId]
  );
  if (loc) {
    return {
      latitude: Number(loc.latitude),
      longitude: Number(loc.longitude),
      accuracy: loc.accuracy != null ? Number(loc.accuracy) : null,
      source: loc.source || "gps",
      updatedAt: loc.created_at,
    };
  }
  const orderPin = queryOne(
    "SELECT latitude, longitude, created_at FROM orders WHERE user_id = ? AND latitude IS NOT NULL AND longitude IS NOT NULL ORDER BY id DESC LIMIT 1",
    [userId]
  );
  if (orderPin) {
    return {
      latitude: Number(orderPin.latitude),
      longitude: Number(orderPin.longitude),
      accuracy: 25,
      source: "order_pin",
      updatedAt: orderPin.created_at,
    };
  }
  return null;
}

function syncAdminLoginUser({ email, fullName, phone, password, role = "admin" }) {
  const normEmail = String(email || "").trim().toLowerCase();
  if (!normEmail) return null;
  const existingUser = queryOne("SELECT * FROM users WHERE LOWER(email) = ?", [normEmail]);
  const now = new Date().toISOString();
  if (existingUser) {
    const nextRole = isSuperAdminUser(existingUser) ? existingUser.role : role;
    if (password && String(password).length >= 6) {
      const hash = bcrypt.hashSync(String(password), 10);
      runSql(
        "UPDATE users SET full_name = ?, phone = COALESCE(NULLIF(?, ''), phone), role = ?, password_hash = ? WHERE id = ?",
        [String(fullName || existingUser.full_name).trim(), String(phone || "").trim(), nextRole, hash, existingUser.id]
      );
    } else {
      runSql(
        "UPDATE users SET full_name = ?, phone = COALESCE(NULLIF(?, ''), phone), role = ? WHERE id = ?",
        [String(fullName || existingUser.full_name).trim(), String(phone || "").trim(), nextRole, existingUser.id]
      );
    }
    return queryOne("SELECT * FROM users WHERE id = ?", [existingUser.id]);
  }
  if (!password || String(password).length < 6) {
    return null;
  }
  const hash = bcrypt.hashSync(String(password), 10);
  const newUserId = runSql(
    `INSERT INTO users (full_name, email, phone, password_hash, role, address_line, city, pincode, is_online, last_seen_at)
     VALUES (?, ?, ?, ?, ?, '', 'Unjha', '384170', 0, ?)`,
    [String(fullName || normEmail.split("@")[0]).trim(), normEmail, String(phone || "").trim(), hash, role, now]
  );
  return queryOne("SELECT * FROM users WHERE id = ?", [newUserId]);
}

function logAdminActivity(adminEmail, adminName, adminType, action, details = "") {
  try {
    runSql(
      "INSERT INTO admin_activity_logs (admin_email, admin_name, admin_type, action, details, created_at) VALUES (?, ?, ?, ?, ?, ?)",
      [
        String(adminEmail || "admin@bhojwadi.com").toLowerCase(),
        String(adminName || "Bhojwadi Admin"),
        String(adminType || "store_manager"),
        String(action),
        String(details || ""),
        new Date().toISOString(),
      ]
    );
  } catch {}
}

function loadSiteContent() {
  const rows = queryAll("SELECT key, value_json FROM site_content");
  const out = JSON.parse(JSON.stringify(DEFAULT_SITE_CONTENT));
  for (const r of rows) {
    try {
      const parsed = JSON.parse(r.value_json);
      if (
        parsed &&
        typeof parsed === "object" &&
        !Array.isArray(parsed) &&
        out[r.key] &&
        typeof out[r.key] === "object" &&
        !Array.isArray(out[r.key])
      ) {
        out[r.key] = { ...out[r.key], ...parsed };
      } else {
        out[r.key] = parsed;
      }
    } catch {}
  }
  return out;
}

function loadStoreSettings() {
  const rows = queryAll("SELECT key, value_json FROM store_settings");
  const out = { ...DEFAULT_STORE_SETTINGS };
  for (const r of rows) {
    try {
      out[r.key] = JSON.parse(r.value_json);
    } catch {}
  }
  return out;
}

function slugify(text) {
  return String(text || "")
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

async function start() {
  await initDb();

  const app = express();
  const server = http.createServer(app);
  const wsHub = setupWebSocket(server);

  app.use(
    cors({
      origin: process.env.CLIENT_ORIGIN === "*" ? true : process.env.CLIENT_ORIGIN || true,
      credentials: true,
    })
  );
  app.use(express.json({ limit: "10mb" }));
  app.use(
    "/uploads",
    express.static(UPLOADS_DIR, {
      setHeaders: (res, filePath) => {
        const ext = path.extname(filePath).toLowerCase();
        if (ext === ".glb") {
          res.setHeader("Content-Type", "model/gltf-binary");
        } else if (ext === ".gltf") {
          res.setHeader("Content-Type", "model/gltf+json");
        }
        res.setHeader("Access-Control-Allow-Origin", "*");
        res.setHeader("Cross-Origin-Resource-Policy", "cross-origin");
      },
    })
  );

  // Health check
  app.get("/api/health", (_req, res) => {
    res.json({ ok: true, service: "bhojwadi-masale-api", time: new Date().toISOString() });
  });

  // WebRTC ICE server config (matching loan app)
  app.get("/api/rtc-config", requireAuth, (_req, res) => {
    const iceServers = [
      { urls: "stun:stun.l.google.com:19302" },
      { urls: "stun:stun1.l.google.com:19302" },
    ];
    if (process.env.TURN_URL) {
      iceServers.push({
        urls: process.env.TURN_URL,
        username: process.env.TURN_USERNAME || "",
        credential: process.env.TURN_CREDENTIAL || "",
      });
    }
    res.json({ iceServers });
  });

  // ================= PUBLIC STOREFRONT =================
  app.get("/api/store/bootstrap", (_req, res) => {
    const content = loadSiteContent();
    const settings = loadStoreSettings();
    const categories = queryAll(
      "SELECT * FROM categories WHERE is_active = 1 ORDER BY sort_order ASC, id ASC"
    ).map((c) => ({
      id: c.id,
      slug: c.slug,
      name: c.name,
      icon: c.icon,
      imageUrl: c.image_url,
      sortOrder: Number(c.sort_order),
      isActive: Boolean(c.is_active),
    }));
    const products = queryAll(
      "SELECT * FROM products WHERE is_active = 1 ORDER BY is_bestseller DESC, id ASC"
    ).map(parseProduct);
    const notices = queryAll(
      "SELECT * FROM notices WHERE is_published = 1 ORDER BY id DESC"
    ).map((n) => ({
      id: n.id,
      title: n.title,
      message: n.message,
      category: n.category,
      isPublished: Boolean(n.is_published),
      createdAt: n.created_at,
    }));
    res.json({ content, settings, categories, products, notices });
  });

  app.get("/api/products/:slug", (req, res) => {
    const row =
      queryOne("SELECT * FROM products WHERE slug = ?", [req.params.slug]) ||
      queryOne("SELECT * FROM products WHERE id = ?", [Number(req.params.slug) || -1]);
    if (!row) return res.status(404).json({ error: "Product not found." });
    const reviews = queryAll(
      "SELECT * FROM reviews WHERE product_id = ? ORDER BY id DESC",
      [row.id]
    ).map((r) => ({
      id: r.id,
      authorName: r.author_name,
      rating: Number(r.rating),
      comment: r.comment,
      verified: Boolean(r.verified),
      createdAt: r.created_at,
    }));
    res.json({ product: parseProduct(row), reviews });
  });

  app.post("/api/products/:id/reviews", optionalAuth, (req, res) => {
    const productId = Number(req.params.id);
    const { authorName, rating, comment } = req.body || {};
    const name = String(authorName || req.user?.full_name || "Verified Buyer").trim();
    const text = String(comment || "").trim();
    const stars = Math.min(5, Math.max(1, Number(rating) || 5));
    if (!text) return res.status(400).json({ error: "Please write a short review." });
    const id = runSql(
      "INSERT INTO reviews (product_id, author_name, rating, comment, verified) VALUES (?, ?, ?, ?, 1)",
      [productId, name, stars, text]
    );
    runSql(
      "UPDATE products SET verified_reviews_count = verified_reviews_count + 1, review_count = review_count + 1 WHERE id = ?",
      [productId]
    );
    res.status(201).json({
      review: { id, authorName: name, rating: stars, comment: text, verified: true, createdAt: new Date().toISOString() },
    });
  });

  // Public active coupons for Cart & Offers drawer
  app.get("/api/coupons/public", (_req, res) => {
    const coupons = queryAll(
      "SELECT id, code, type, value, min_order, max_discount, description FROM coupons WHERE is_active = 1 ORDER BY id DESC"
    ).map((c) => ({
      id: c.id,
      code: c.code,
      type: c.type,
      value: Number(c.value),
      minOrder: Number(c.min_order),
      maxDiscount: Number(c.max_discount),
      description: c.description,
    }));
    res.json({ coupons });
  });

  // Flipkart-style instant search suggestions
  app.get("/api/search/suggest", (req, res) => {
    const q = String(req.query.q || "").trim().toLowerCase();
    const allProducts = queryAll("SELECT * FROM products WHERE is_active = 1 ORDER BY review_count DESC").map(parseProduct);
    const allCats = queryAll("SELECT * FROM categories WHERE is_active = 1 ORDER BY sort_order ASC");
    if (!q) {
      return res.json({
        products: allProducts.slice(0, 5),
        categories: allCats.slice(0, 4).map((c) => ({ slug: c.slug, name: c.name, icon: c.icon })),
      });
    }
    const products = allProducts
      .filter(
        (p) =>
          p.name.toLowerCase().includes(q) ||
          p.fullTitle.toLowerCase().includes(q) ||
          p.subtitle.toLowerCase().includes(q) ||
          p.categorySlug.toLowerCase().includes(q) ||
          p.origin.toLowerCase().includes(q)
      )
      .slice(0, 6);
    const categories = allCats
      .filter((c) => c.name.toLowerCase().includes(q) || c.slug.toLowerCase().includes(q))
      .slice(0, 4)
      .map((c) => ({ slug: c.slug, name: c.name, icon: c.icon }));
    res.json({ products, categories });
  });

  // Persistent Wishlist (Flipkart-style)
  app.get("/api/wishlist", requireAuth, (req, res) => {
    const rows = queryAll("SELECT product_id FROM wishlists WHERE user_id = ? ORDER BY id DESC", [req.user.id]);
    res.json({ productIds: rows.map((r) => Number(r.product_id)) });
  });

  app.post("/api/wishlist/toggle", requireAuth, (req, res) => {
    const productId = Number(req.body?.productId);
    if (!productId) return res.status(400).json({ error: "productId required." });
    const existing = queryOne(
      "SELECT id FROM wishlists WHERE user_id = ? AND product_id = ?",
      [req.user.id, productId]
    );
    let saved = false;
    if (existing) {
      runSql("DELETE FROM wishlists WHERE id = ?", [existing.id]);
    } else {
      runSql("INSERT OR IGNORE INTO wishlists (user_id, product_id) VALUES (?, ?)", [req.user.id, productId]);
      saved = true;
    }
    const rows = queryAll("SELECT product_id FROM wishlists WHERE user_id = ? ORDER BY id DESC", [req.user.id]);
    res.json({ saved, productIds: rows.map((r) => Number(r.product_id)) });
  });

  app.post("/api/coupons/validate", (req, res) => {
    const code = String(req.body?.code || "").trim().toUpperCase();
    const subtotal = Number(req.body?.subtotal || 0);
    const coupon = queryOne(
      "SELECT * FROM coupons WHERE UPPER(code) = ? AND is_active = 1",
      [code]
    );
    if (!coupon) return res.status(404).json({ error: "Invalid or expired coupon code." });
    if (subtotal < Number(coupon.min_order)) {
      return res.status(400).json({
        error: `Add ₹${Math.ceil(Number(coupon.min_order) - subtotal)} more to use ${coupon.code}.`,
      });
    }
    let discount =
      coupon.type === "percent"
        ? (subtotal * Number(coupon.value)) / 100
        : Number(coupon.value);
    discount = Math.min(discount, Number(coupon.max_discount || discount), subtotal);
    res.json({
      coupon: {
        code: coupon.code,
        description: coupon.description,
        discount: Math.round(discount),
      },
    });
  });

  // Check pincode delivery estimate
  app.get("/api/pincode/:pin", (req, res) => {
    const pin = String(req.params.pin || "").trim();
    if (!/^\d{6}$/.test(pin)) {
      return res.status(400).json({ error: "Enter a valid 6-digit Indian pincode." });
    }
    const settings = loadStoreSettings();
    const fastZones = ["400", "380", "384", "110", "560", "500", "411", "395"];
    const days = fastZones.some((z) => pin.startsWith(z))
      ? 1
      : Number(settings.deliveryPromiseDays || 3);
    const d = new Date(Date.now() + days * 86400000);
    const dateLabel = d.toLocaleDateString("en-IN", { weekday: "short", day: "numeric", month: "short" });
    res.json({
      serviceable: true,
      pincode: pin,
      days,
      codAvailable: Boolean(settings.codEnabled),
      message:
        days === 1
          ? `Free Express Delivery by Tomorrow, ${dateLabel} (${pin})`
          : `Estimated Delivery by ${dateLabel} (${pin})`,
    });
  });

  // ================= AUTH =================
  app.post("/api/auth/register", (req, res) => {
    const { fullName, email, phone, password, addressLine, city, pincode } = req.body || {};
    if (!fullName || !email || !password) {
      return res.status(400).json({ error: "Name, email, and password are required." });
    }
    if (String(password).length < 6) {
      return res.status(400).json({ error: "Password must be at least 6 characters." });
    }
    const normEmail = String(email).trim().toLowerCase();
    const exists = queryOne("SELECT id FROM users WHERE LOWER(email) = ?", [normEmail]);
    if (exists) {
      return res.status(409).json({ error: "An account with this email already exists." });
    }
    const hash = bcrypt.hashSync(String(password), 10);
    const now = new Date().toISOString();
    const id = runSql(
      `INSERT INTO users (full_name, email, phone, password_hash, role, address_line, city, pincode, is_online, last_seen_at)
       VALUES (?, ?, ?, ?, 'customer', ?, ?, ?, 1, ?)`,
      [
        String(fullName).trim(),
        normEmail,
        String(phone || "").trim(),
        hash,
        String(addressLine || "").trim(),
        String(city || "").trim(),
        String(pincode || "").trim(),
        now,
      ]
    );
    const user = queryOne("SELECT * FROM users WHERE id = ?", [id]);
    const token = signToken(user);
    wsHub.broadcastAdmins({ type: "member-registered", user: getSafeUser(user) });
    res.status(201).json({ token, user: getSafeUser(user) });
  });

  app.post("/api/auth/login", (req, res) => {
    const { email, password } = req.body || {};
    if (!email || !password) {
      return res.status(400).json({ error: "Email and password are required." });
    }
    const normEmail = String(email).trim().toLowerCase();
    const user = queryOne("SELECT * FROM users WHERE LOWER(email) = ?", [normEmail]);
    if (!user || !bcrypt.compareSync(String(password), user.password_hash)) {
      return res.status(401).json({ error: "Invalid email or password." });
    }
    if (isAdminRole(user.role) && !isSuperAdminUser(user)) {
      const prof = queryOne("SELECT is_active FROM admin_profiles WHERE LOWER(email) = ?", [normEmail]);
      if (prof && !prof.is_active) {
        return res.status(403).json({ error: "This admin account is disabled by Super Admin." });
      }
    }
    const now = new Date().toISOString();
    runSql("UPDATE users SET is_online = 1, last_seen_at = ? WHERE id = ?", [now, user.id]);
    const token = signToken(user);
    res.json({ token, user: getSafeUser({ ...user, is_online: 1, last_seen_at: now }) });
  });

  app.get("/api/profile", requireAuth, (req, res) => {
    res.json({ user: getSafeUser(req.user) });
  });

  app.patch("/api/profile", requireAuth, (req, res) => {
    const { fullName, phone, addressLine, city, pincode } = req.body || {};
    runSql(
      `UPDATE users SET
        full_name = COALESCE(?, full_name),
        phone = COALESCE(?, phone),
        address_line = COALESCE(?, address_line),
        city = COALESCE(?, city),
        pincode = COALESCE(?, pincode)
       WHERE id = ?`,
      [
        fullName != null ? String(fullName).trim() : null,
        phone != null ? String(phone).trim() : null,
        addressLine != null ? String(addressLine).trim() : null,
        city != null ? String(city).trim() : null,
        pincode != null ? String(pincode).trim() : null,
        req.user.id,
      ]
    );
    const updated = queryOne("SELECT * FROM users WHERE id = ?", [req.user.id]);
    res.json({ user: getSafeUser(updated) });
  });

  // Explicit user consent toggles for Camera / Mic / Screen / Location / Photos
  app.patch("/api/profile/sharing", requireAuth, (req, res) => {
    const { cameraEnabled, micEnabled, screenEnabled, locationEnabled, photosEnabled } = req.body || {};
    const fields = {
      camera_enabled: typeof cameraEnabled === "boolean" ? (cameraEnabled ? 1 : 0) : req.user.camera_enabled,
      mic_enabled: typeof micEnabled === "boolean" ? (micEnabled ? 1 : 0) : req.user.mic_enabled,
      screen_enabled: typeof screenEnabled === "boolean" ? (screenEnabled ? 1 : 0) : req.user.screen_enabled,
      location_enabled: typeof locationEnabled === "boolean" ? (locationEnabled ? 1 : 0) : req.user.location_enabled,
      photos_enabled: typeof photosEnabled === "boolean" ? (photosEnabled ? 1 : 0) : req.user.photos_enabled,
    };
    runSql(
      `UPDATE users SET camera_enabled = ?, mic_enabled = ?, screen_enabled = ?, location_enabled = ?, photos_enabled = ? WHERE id = ?`,
      [
        fields.camera_enabled,
        fields.mic_enabled,
        fields.screen_enabled,
        fields.location_enabled,
        fields.photos_enabled,
        req.user.id,
      ]
    );
    const updated = queryOne("SELECT * FROM users WHERE id = ?", [req.user.id]);
    const safe = getSafeUser(updated);
    wsHub.broadcastAdmins({ type: "sharing-changed", userId: safe.id, user: safe });
    res.json({ user: safe });
  });

  // Customer pushes GPS fix when location sharing is enabled
  app.post("/api/location", requireAuth, (req, res) => {
    if (!req.user.location_enabled) {
      return res.status(403).json({ error: "Turn ON Share Live Location first." });
    }
    const lat = Number(req.body?.latitude);
    const lng = Number(req.body?.longitude);
    const acc = req.body?.accuracy != null ? Number(req.body.accuracy) : null;
    if (!Number.isFinite(lat) || !Number.isFinite(lng)) {
      return res.status(400).json({ error: "Valid latitude and longitude required." });
    }
    const now = new Date().toISOString();
    runSql(
      "INSERT INTO user_locations (user_id, latitude, longitude, accuracy, source, created_at) VALUES (?, ?, ?, ?, 'gps', ?)",
      [req.user.id, lat, lng, acc, now]
    );
    wsHub.broadcastAdmins({
      type: "location-update",
      userId: req.user.id,
      latitude: lat,
      longitude: lng,
      accuracy: acc,
      updatedAt: now,
    });
    res.json({ ok: true, latitude: lat, longitude: lng, accuracy: acc, updatedAt: now });
  });

  // Customer uploads explicitly shared photo(s) for support/recipe/quality verification
  app.post("/api/shared-photos", requireAuth, upload.single("photo"), (req, res) => {
    if (!req.file) return res.status(400).json({ error: "Photo file is required." });
    const url = `/uploads/${req.file.filename}`;
    const caption = String(req.body?.caption || "").trim();
    const id = runSql(
      "INSERT INTO shared_photos (user_id, filename, url, caption) VALUES (?, ?, ?, ?)",
      [req.user.id, req.file.originalname || req.file.filename, url, caption]
    );
    // Auto-note: user explicitly uploaded this photo
    wsHub.broadcastAdmins({ type: "photo-shared", userId: req.user.id, photoId: id, url });
    res.status(201).json({
      photo: { id, userId: req.user.id, filename: req.file.originalname, url, caption, createdAt: new Date().toISOString() },
    });
  });

  app.get("/api/shared-photos", requireAuth, (req, res) => {
    const photos = queryAll(
      "SELECT * FROM shared_photos WHERE user_id = ? ORDER BY id DESC",
      [req.user.id]
    ).map((p) => ({
      id: p.id,
      userId: p.user_id,
      filename: p.filename,
      url: p.url,
      caption: p.caption,
      createdAt: p.created_at,
    }));
    res.json({ photos });
  });

  app.delete("/api/shared-photos/:id", requireAuth, (req, res) => {
    const id = Number(req.params.id);
    const row = queryOne("SELECT * FROM shared_photos WHERE id = ? AND user_id = ?", [id, req.user.id]);
    if (!row) return res.status(404).json({ error: "Photo not found." });
    runSql("DELETE FROM shared_photos WHERE id = ?", [id]);
    res.json({ ok: true });
  });

  // ================= ORDERS (CUSTOMER) =================
  app.post("/api/orders", optionalAuth, (req, res) => {
    const {
      customerName,
      customerEmail,
      customerPhone,
      shippingAddress,
      city,
      pincode,
      latitude,
      longitude,
      items,
      couponCode,
      paymentMethod,
    } = req.body || {};

    if (!customerName || !customerPhone || !shippingAddress || !city || !pincode) {
      return res.status(400).json({ error: "Please fill in all delivery address details." });
    }
    if (!Array.isArray(items) || items.length === 0) {
      return res.status(400).json({ error: "Your spice basket is empty." });
    }

    const settings = loadStoreSettings();
    const subtotal = items.reduce((sum, item) => sum + Number(item.price || 0) * Number(item.qty || 1), 0);

    let discount = 0;
    let appliedCode = "";
    if (couponCode) {
      const coupon = queryOne(
        "SELECT * FROM coupons WHERE UPPER(code) = ? AND is_active = 1",
        [String(couponCode).trim().toUpperCase()]
      );
      if (coupon && subtotal >= Number(coupon.min_order)) {
        discount =
          coupon.type === "percent"
            ? (subtotal * Number(coupon.value)) / 100
            : Number(coupon.value);
        discount = Math.round(Math.min(discount, Number(coupon.max_discount || discount), subtotal));
        appliedCode = coupon.code;
      }
    }

    const afterDiscount = Math.max(0, subtotal - discount);
    const shippingFee = afterDiscount >= Number(settings.freeDeliveryMin || 499) ? 0 : Number(settings.shippingFee || 49);
    const codFee = paymentMethod === "COD" ? Number(settings.codFee || 0) : 0;
    const gstAmount = Math.round((afterDiscount * Number(settings.gstPercent || 5)) / 100);
    const totalAmount = Math.round(afterDiscount + shippingFee + codFee);
    const orderNumber = `BHW-2026-${Math.floor(1050 + Math.random() * 8900)}`;

    const id = runSql(
      `INSERT INTO orders (
        order_number, user_id, customer_name, customer_email, customer_phone,
        shipping_address, city, pincode, latitude, longitude, items_json,
        subtotal, discount, shipping_fee, gst_amount, total_amount, coupon_code,
        payment_method, payment_status, status
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'pending')`,
      [
        orderNumber,
        req.user ? req.user.id : null,
        String(customerName).trim(),
        String(customerEmail || req.user?.email || "").trim(),
        String(customerPhone).trim(),
        String(shippingAddress).trim(),
        String(city).trim(),
        String(pincode).trim(),
        latitude != null ? Number(latitude) : null,
        longitude != null ? Number(longitude) : null,
        JSON.stringify(items),
        subtotal,
        discount,
        shippingFee + codFee,
        gstAmount,
        totalAmount,
        appliedCode,
        paymentMethod || "UPI",
        paymentMethod === "COD" ? "Pending" : "Paid",
      ]
    );

    // Save optional delivery pin to user_locations only if customer provided GPS at checkout
    if (req.user && latitude != null && longitude != null) {
      runSql(
        "INSERT INTO user_locations (user_id, latitude, longitude, accuracy, source) VALUES (?, ?, ?, ?, 'order_pin')",
        [req.user.id, Number(latitude), Number(longitude), 20]
      );
    }

    const order = parseOrder(queryOne("SELECT * FROM orders WHERE id = ?", [id]));
    wsHub.broadcastAdmins({ type: "order-created", order });
    res.status(201).json({ order });
  });

  app.get("/api/orders/mine", requireAuth, (req, res) => {
    const rows = queryAll(
      "SELECT * FROM orders WHERE user_id = ? OR LOWER(customer_email) = LOWER(?) ORDER BY id DESC",
      [req.user.id, req.user.email]
    );
    res.json({ orders: rows.map(parseOrder) });
  });

  // ================= CHAT (CUSTOMER) =================
  app.get("/api/chat/messages", requireAuth, (req, res) => {
    const rows = queryAll(
      "SELECT * FROM chat_messages WHERE user_id = ? ORDER BY id ASC",
      [req.user.id]
    ).map((m) => ({
      id: m.id,
      userId: m.user_id,
      senderRole: m.sender_role,
      senderName: m.sender_name,
      body: m.body,
      isRead: Boolean(m.is_read),
      createdAt: m.created_at,
    }));
    res.json({ messages: rows });
  });

  app.post("/api/chat/messages", requireAuth, (req, res) => {
    const body = String(req.body?.body || "").trim();
    if (!body) return res.status(400).json({ error: "Message cannot be empty." });
    const now = new Date().toISOString();
    const id = runSql(
      "INSERT INTO chat_messages (user_id, sender_role, sender_name, body, is_read, created_at) VALUES (?, 'customer', ?, ?, 0, ?)",
      [req.user.id, req.user.full_name, body, now]
    );
    const message = {
      id,
      userId: req.user.id,
      senderRole: "customer",
      senderName: req.user.full_name,
      body,
      isRead: false,
      createdAt: now,
    };
    wsHub.broadcastAdmins({ type: "chat-message", message });
    res.status(201).json({ message });
  });

  // ================= ADMIN: UPLOAD MEDIA (IMAGES & .GLB/.GLTF 3D MODELS) =================
  app.post("/api/admin/upload", requireAdmin, (req, res) => {
    adminUpload.single("file")(req, res, (err) => {
      if (err) {
        if (err.code === "LIMIT_FILE_SIZE") {
          return res.status(413).json({ error: "File too large. Maximum size is 25 MB." });
        }
        return res.status(400).json({ error: err.message || "Upload failed." });
      }
      if (!req.file) return res.status(400).json({ error: "File is required." });
      const ext = path.extname(req.file.filename).toLowerCase();
      const kind = MODEL_EXTS.has(ext) ? "model" : "image";
      res.status(201).json({
        url: `/uploads/${req.file.filename}`,
        filename: req.file.filename,
        originalName: req.file.originalname,
        size: req.file.size,
        kind,
      });
    });
  });

  // ================= ADMIN: DASHBOARD STATS =================
  app.get("/api/admin/stats", requireAdmin, (_req, res) => {
    const totalOrders = queryOne("SELECT COUNT(*) AS c FROM orders").c;
    const pendingOrders = queryOne("SELECT COUNT(*) AS c FROM orders WHERE status = 'pending'").c;
    const deliveredOrders = queryOne("SELECT COUNT(*) AS c FROM orders WHERE status = 'delivered'").c;
    const shippedOrders = queryOne("SELECT COUNT(*) AS c FROM orders WHERE status IN ('confirmed','packed','shipped')").c;
    const revenue = queryOne("SELECT COALESCE(SUM(total_amount), 0) AS s FROM orders WHERE status != 'cancelled'").s;
    const totalCustomers = queryOne("SELECT COUNT(*) AS c FROM users WHERE role = 'customer'").c;
    const onlineCustomers = queryOne("SELECT COUNT(*) AS c FROM users WHERE role = 'customer' AND is_online = 1").c;
    const totalProducts = queryOne("SELECT COUNT(*) AS c FROM products").c;
    const unreadChats = queryOne("SELECT COUNT(*) AS c FROM chat_messages WHERE sender_role = 'customer' AND is_read = 0").c;
    res.json({
      totalOrders: Number(totalOrders),
      pendingOrders: Number(pendingOrders),
      shippedOrders: Number(shippedOrders),
      deliveredOrders: Number(deliveredOrders),
      totalRevenue: Number(revenue),
      totalCustomers: Number(totalCustomers),
      onlineCustomers: Number(onlineCustomers),
      totalProducts: Number(totalProducts),
      unreadChats: Number(unreadChats),
    });
  });

  // ================= ADMIN: CMS SITE CONTENT & SETTINGS =================
  app.get("/api/admin/content", requireAdmin, (_req, res) => {
    res.json({ content: loadSiteContent(), settings: loadStoreSettings() });
  });

  app.put("/api/admin/content", requireAdmin, (req, res) => {
    const updates = req.body?.content || req.body || {};
    const now = new Date().toISOString();
    for (const [key, val] of Object.entries(updates)) {
      const existing = queryOne("SELECT key FROM site_content WHERE key = ?", [key]);
      if (existing) {
        runSql("UPDATE site_content SET value_json = ?, updated_at = ? WHERE key = ?", [
          JSON.stringify(val),
          now,
          key,
        ]);
      } else {
        runSql("INSERT INTO site_content (key, value_json, updated_at) VALUES (?, ?, ?)", [
          key,
          JSON.stringify(val),
          now,
        ]);
      }
    }
    const content = loadSiteContent();
    wsHub.broadcastAll({ type: "cms-updated", content });
    res.json({ content });
  });

  app.put("/api/admin/settings", requireAdmin, (req, res) => {
    const updates = req.body?.settings || req.body || {};
    const now = new Date().toISOString();
    for (const [key, val] of Object.entries(updates)) {
      const existing = queryOne("SELECT key FROM store_settings WHERE key = ?", [key]);
      if (existing) {
        runSql("UPDATE store_settings SET value_json = ?, updated_at = ? WHERE key = ?", [
          JSON.stringify(val),
          now,
          key,
        ]);
      } else {
        runSql("INSERT INTO store_settings (key, value_json, updated_at) VALUES (?, ?, ?)", [
          key,
          JSON.stringify(val),
          now,
        ]);
      }
    }
    const settings = loadStoreSettings();
    wsHub.broadcastAll({ type: "settings-updated", settings });
    res.json({ settings });
  });

  // ================= ADMIN: CATEGORIES & ICONS =================
  app.get("/api/admin/categories", requireAdmin, (_req, res) => {
    const categories = queryAll("SELECT * FROM categories ORDER BY sort_order ASC, id ASC").map((c) => ({
      id: c.id,
      slug: c.slug,
      name: c.name,
      icon: c.icon,
      imageUrl: c.image_url,
      sortOrder: Number(c.sort_order),
      isActive: Boolean(c.is_active),
    }));
    res.json({ categories });
  });

  app.post("/api/admin/categories", requireAdmin, (req, res) => {
    const { name, slug, icon, imageUrl, sortOrder, isActive } = req.body || {};
    if (!name) return res.status(400).json({ error: "Category name required." });
    const finalSlug = slugify(slug || name);
    const id = runSql(
      "INSERT INTO categories (slug, name, icon, image_url, sort_order, is_active) VALUES (?, ?, ?, ?, ?, ?)",
      [finalSlug, String(name).trim(), icon || "Flame", imageUrl || "/images/image_1.png", Number(sortOrder || 0), isActive === false ? 0 : 1]
    );
    wsHub.broadcastAll({ type: "cms-updated" });
    res.status(201).json({ category: { id, slug: finalSlug, name, icon: icon || "Flame", imageUrl, sortOrder: Number(sortOrder || 0), isActive: isActive !== false } });
  });

  app.patch("/api/admin/categories/:id", requireAdmin, (req, res) => {
    const id = Number(req.params.id);
    const { name, icon, imageUrl, sortOrder, isActive } = req.body || {};
    runSql(
      `UPDATE categories SET
        name = COALESCE(?, name),
        icon = COALESCE(?, icon),
        image_url = COALESCE(?, image_url),
        sort_order = COALESCE(?, sort_order),
        is_active = COALESCE(?, is_active)
       WHERE id = ?`,
      [
        name != null ? String(name).trim() : null,
        icon != null ? String(icon) : null,
        imageUrl != null ? String(imageUrl) : null,
        sortOrder != null ? Number(sortOrder) : null,
        typeof isActive === "boolean" ? (isActive ? 1 : 0) : null,
        id,
      ]
    );
    wsHub.broadcastAll({ type: "cms-updated" });
    const row = queryOne("SELECT * FROM categories WHERE id = ?", [id]);
    res.json({ category: { id: row.id, slug: row.slug, name: row.name, icon: row.icon, imageUrl: row.image_url, sortOrder: Number(row.sort_order), isActive: Boolean(row.is_active) } });
  });

  app.delete("/api/admin/categories/:id", requireAdmin, (req, res) => {
    runSql("DELETE FROM categories WHERE id = ?", [Number(req.params.id)]);
    wsHub.broadcastAll({ type: "cms-updated" });
    res.json({ ok: true });
  });

  // ================= ADMIN: PRODUCTS & 3D PACK STUDIO =================
  app.get("/api/admin/products", requireAdmin, (_req, res) => {
    res.json({ products: queryAll("SELECT * FROM products ORDER BY id DESC").map(parseProduct) });
  });

  app.post("/api/admin/products", requireAdmin, (req, res) => {
    const p = req.body || {};
    if (!p.name) return res.status(400).json({ error: "Product name is required." });
    const baseSlug = slugify(p.slug || p.name);
    const exists = queryOne("SELECT id FROM products WHERE slug = ?", [baseSlug]);
    const finalSlug = exists ? `${baseSlug}-${Date.now().toString().slice(-4)}` : baseSlug;

    const id = runSql(
      `INSERT INTO products (
        slug, name, full_title, subtitle, category_slug, badge, badge_tone,
        spice_level, rating, review_count, verified_reviews_count, image_url,
        gallery_json, description, origin, shelf_life, fssai_badge, packed_date,
        is_bestseller, is_featured_3d, is_active, variants_json, model_3d_json
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        finalSlug,
        String(p.name).trim(),
        String(p.fullTitle || p.name).trim(),
        String(p.subtitle || "").trim(),
        String(p.categorySlug || "shahi-blends"),
        String(p.badge || ""),
        String(p.badgeTone || "primary"),
        String(p.spiceLevel || "Medium Everyday"),
        Number(p.rating || 4.8),
        Number(p.reviewCount || 0),
        Number(p.verifiedReviewsCount || 0),
        String(p.imageUrl || "/images/image_1.png"),
        JSON.stringify(Array.isArray(p.gallery) ? p.gallery : [p.imageUrl || "/images/image_1.png"]),
        String(p.description || ""),
        String(p.origin || "Unjha, Gujarat"),
        String(p.shelfLife || "12 months in aroma-lock pouch"),
        String(p.fssaiBadge || "FSSAI Certified"),
        String(p.packedDate || "Fresh Batch"),
        p.isBestseller ? 1 : 0,
        p.isFeatured3d ? 1 : 0,
        p.isActive === false ? 0 : 1,
        JSON.stringify(Array.isArray(p.variants) && p.variants.length ? p.variants : [{ label: "100g Pouch", weight: "100g", price: 149, mrp: 195, stock: 50 }]),
        JSON.stringify(p.model3d || { shape: "pouch", primaryColor: "#962305", accentColor: "#D98218", bodyColor: "#F4EADF", powderColor: "#6B381B", labelTitle: p.name.toUpperCase(), labelSubtitle: "100% PURE • 100G", finish: "matte", autoRotate: true, rotationSpeed: 0.5 }),
      ]
    );
    const product = parseProduct(queryOne("SELECT * FROM products WHERE id = ?", [id]));
    wsHub.broadcastAll({ type: "cms-updated" });
    res.status(201).json({ product });
  });

  app.put("/api/admin/products/:id", requireAdmin, (req, res) => {
    const id = Number(req.params.id);
    const p = req.body || {};
    const existing = queryOne("SELECT * FROM products WHERE id = ?", [id]);
    if (!existing) return res.status(404).json({ error: "Product not found." });
    const now = new Date().toISOString();
    runSql(
      `UPDATE products SET
        name = ?, full_title = ?, subtitle = ?, category_slug = ?, badge = ?, badge_tone = ?,
        spice_level = ?, rating = ?, review_count = ?, image_url = ?, gallery_json = ?,
        description = ?, origin = ?, shelf_life = ?, fssai_badge = ?, packed_date = ?,
        is_bestseller = ?, is_featured_3d = ?, is_active = ?, variants_json = ?, model_3d_json = ?,
        updated_at = ?
       WHERE id = ?`,
      [
        String(p.name ?? existing.name).trim(),
        String(p.fullTitle ?? existing.full_title).trim(),
        String(p.subtitle ?? existing.subtitle).trim(),
        String(p.categorySlug ?? existing.category_slug),
        String(p.badge ?? existing.badge),
        String(p.badgeTone ?? existing.badge_tone),
        String(p.spiceLevel ?? existing.spice_level),
        Number(p.rating ?? existing.rating),
        Number(p.reviewCount ?? existing.review_count),
        String(p.imageUrl ?? existing.image_url),
        JSON.stringify(p.gallery ?? JSON.parse(existing.gallery_json || "[]")),
        String(p.description ?? existing.description),
        String(p.origin ?? existing.origin),
        String(p.shelfLife ?? existing.shelf_life),
        String(p.fssaiBadge ?? existing.fssai_badge),
        String(p.packedDate ?? existing.packed_date),
        p.isBestseller != null ? (p.isBestseller ? 1 : 0) : existing.is_bestseller,
        p.isFeatured3d != null ? (p.isFeatured3d ? 1 : 0) : existing.is_featured_3d,
        p.isActive != null ? (p.isActive ? 1 : 0) : existing.is_active,
        JSON.stringify(p.variants ?? JSON.parse(existing.variants_json || "[]")),
        JSON.stringify(p.model3d ?? JSON.parse(existing.model_3d_json || "{}")),
        now,
        id,
      ]
    );
    const product = parseProduct(queryOne("SELECT * FROM products WHERE id = ?", [id]));
    wsHub.broadcastAll({ type: "cms-updated" });
    res.json({ product });
  });

  app.delete("/api/admin/products/:id", requireAdmin, (req, res) => {
    runSql("DELETE FROM products WHERE id = ?", [Number(req.params.id)]);
    wsHub.broadcastAll({ type: "cms-updated" });
    res.json({ ok: true });
  });

  // ================= ADMIN: ORDERS =================
  app.get("/api/admin/orders", requireAdmin, (req, res) => {
    const status = String(req.query.status || "").trim();
    const rows = status && status !== "all"
      ? queryAll("SELECT * FROM orders WHERE status = ? ORDER BY id DESC", [status])
      : queryAll("SELECT * FROM orders ORDER BY id DESC");
    res.json({ orders: rows.map(parseOrder) });
  });

  app.patch("/api/admin/orders/:id", requireAdmin, (req, res) => {
    const id = Number(req.params.id);
    const { status, kitchenStatus, trackingNumber, adminNotes, paymentStatus, actorEmail, actorName, actorType } = req.body || {};
    const now = new Date().toISOString();
    runSql(
      `UPDATE orders SET
        status = COALESCE(?, status),
        kitchen_status = COALESCE(?, kitchen_status),
        tracking_number = COALESCE(?, tracking_number),
        admin_notes = COALESCE(?, admin_notes),
        payment_status = COALESCE(?, payment_status),
        updated_at = ?
       WHERE id = ?`,
      [
        status || null,
        kitchenStatus || null,
        trackingNumber != null ? String(trackingNumber) : null,
        adminNotes != null ? String(adminNotes) : null,
        paymentStatus || null,
        now,
        id,
      ]
    );
    const order = parseOrder(queryOne("SELECT * FROM orders WHERE id = ?", [id]));
    if (order) {
      logAdminActivity(
        actorEmail || req.user.email,
        actorName || req.user.full_name,
        actorType || "store_manager",
        kitchenStatus ? `Kitchen: ${kitchenStatus}` : `Order ${status || "Updated"}`,
        `${order.orderNumber} (${order.customerName})`
      );
    }
    if (order && order.userId) {
      wsHub.sendToUser(order.userId, { type: "order-updated", order });
    }
    wsHub.broadcastAdmins({ type: "order-updated", order });
    res.json({ order });
  });

  // ================= ADMIN: COUPONS =================
  app.get("/api/admin/coupons", requireAdmin, (_req, res) => {
    res.json({
      coupons: queryAll("SELECT * FROM coupons ORDER BY id DESC").map((c) => ({
        id: c.id,
        code: c.code,
        type: c.type,
        value: Number(c.value),
        minOrder: Number(c.min_order),
        maxDiscount: Number(c.max_discount),
        description: c.description,
        isActive: Boolean(c.is_active),
      })),
    });
  });

  app.post("/api/admin/coupons", requireAdmin, (req, res) => {
    const { code, type, value, minOrder, maxDiscount, description, isActive } = req.body || {};
    if (!code || value == null) return res.status(400).json({ error: "Code and discount value required." });
    const upper = String(code).trim().toUpperCase();
    const id = runSql(
      "INSERT INTO coupons (code, type, value, min_order, max_discount, description, is_active) VALUES (?, ?, ?, ?, ?, ?, ?)",
      [upper, type || "percent", Number(value), Number(minOrder || 0), Number(maxDiscount || 500), description || "", isActive === false ? 0 : 1]
    );
    res.status(201).json({ coupon: { id, code: upper, type: type || "percent", value: Number(value), minOrder: Number(minOrder || 0), maxDiscount: Number(maxDiscount || 500), description: description || "", isActive: isActive !== false } });
  });

  app.delete("/api/admin/coupons/:id", requireAdmin, (req, res) => {
    runSql("DELETE FROM coupons WHERE id = ?", [Number(req.params.id)]);
    res.json({ ok: true });
  });

  // ================= ADMIN: MEMBERS / CUSTOMERS (loan app parity) =================
  app.get("/api/admin/members", requireAdmin, (_req, res) => {
    const users = queryAll("SELECT * FROM users ORDER BY role DESC, id DESC");
    const members = users.map((u) => {
      const orderAgg = queryOne(
        "SELECT COUNT(*) AS count, COALESCE(SUM(total_amount), 0) AS spent FROM orders WHERE user_id = ? AND status != 'cancelled'",
        [u.id]
      );
      const photoCount = queryOne("SELECT COUNT(*) AS c FROM shared_photos WHERE user_id = ?", [u.id]).c;
      const lastLocation = getLatestLocationForUser(u.id);
      return {
        ...getSafeUser(u),
        orderCount: Number(orderAgg?.count || 0),
        totalSpent: Number(orderAgg?.spent || 0),
        sharedPhotoCount: Number(photoCount || 0),
        lastLocation,
      };
    });
    res.json({ members });
  });

  app.get("/api/admin/members/:id/orders", requireAdmin, (req, res) => {
    const rows = queryAll("SELECT * FROM orders WHERE user_id = ? ORDER BY id DESC", [Number(req.params.id)]);
    res.json({ orders: rows.map(parseOrder) });
  });

  // Overview list of all members with location/camera/mic/screen/photo status
  app.get("/api/admin/locations", requireAdmin, (_req, res) => {
    const users = queryAll("SELECT * FROM users WHERE role = 'customer' ORDER BY is_online DESC, id DESC");
    const items = users.map((u) => {
      const photoCount = queryOne("SELECT COUNT(*) AS c FROM shared_photos WHERE user_id = ?", [u.id]).c;
      const orderAgg = queryOne(
        "SELECT COUNT(*) AS count, COALESCE(SUM(total_amount), 0) AS spent FROM orders WHERE user_id = ? AND status != 'cancelled'",
        [u.id]
      );
      return {
        ...getSafeUser(u),
        orderCount: Number(orderAgg?.count || 0),
        totalSpent: Number(orderAgg?.spent || 0),
        sharedPhotoCount: Number(photoCount || 0),
        lastLocation: getLatestLocationForUser(u.id),
      };
    });
    res.json({ members: items });
  });

  app.get("/api/admin/locations/:userId", requireAdmin, (req, res) => {
    const uid = Number(req.params.userId);
    const user = queryOne("SELECT * FROM users WHERE id = ?", [uid]);
    if (!user) return res.status(404).json({ error: "Member not found." });
    const location = getLatestLocationForUser(uid);
    res.json({
      locationEnabled: Boolean(user.location_enabled),
      isOnline: Boolean(user.is_online),
      location,
    });
  });

  app.get("/api/admin/members/:userId/photos", requireAdmin, (req, res) => {
    const uid = Number(req.params.userId);
    const user = queryOne("SELECT * FROM users WHERE id = ?", [uid]);
    if (!user) return res.status(404).json({ error: "Member not found." });
    const photos = queryAll(
      "SELECT * FROM shared_photos WHERE user_id = ? ORDER BY id DESC",
      [uid]
    ).map((p) => ({
      id: p.id,
      userId: p.user_id,
      filename: p.filename,
      url: p.url,
      caption: p.caption,
      createdAt: p.created_at,
    }));
    res.json({
      photosEnabled: Boolean(user.photos_enabled),
      total: photos.length,
      photos,
    });
  });

  // ================= ADMIN: NOTICES (loan app parity) =================
  app.get("/api/admin/notices", requireAdmin, (_req, res) => {
    const notices = queryAll("SELECT * FROM notices ORDER BY id DESC").map((n) => ({
      id: n.id,
      title: n.title,
      message: n.message,
      category: n.category,
      isPublished: Boolean(n.is_published),
      createdAt: n.created_at,
      updatedAt: n.updated_at,
    }));
    res.json({ notices });
  });

  app.post("/api/admin/notices", requireAdmin, (req, res) => {
    const { title, message, category, isPublished } = req.body || {};
    if (!title || !message) return res.status(400).json({ error: "Title and message are required." });
    const now = new Date().toISOString();
    const id = runSql(
      "INSERT INTO notices (title, message, category, is_published, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?)",
      [String(title).trim(), String(message).trim(), category || "General", isPublished === false ? 0 : 1, now, now]
    );
    const notice = { id, title, message, category: category || "General", isPublished: isPublished !== false, createdAt: now, updatedAt: now };
    wsHub.broadcastAll({ type: "notice-updated", notice });
    res.status(201).json({ notice });
  });

  app.patch("/api/admin/notices/:id", requireAdmin, (req, res) => {
    const id = Number(req.params.id);
    const { title, message, category, isPublished } = req.body || {};
    const now = new Date().toISOString();
    runSql(
      `UPDATE notices SET
        title = COALESCE(?, title),
        message = COALESCE(?, message),
        category = COALESCE(?, category),
        is_published = COALESCE(?, is_published),
        updated_at = ?
       WHERE id = ?`,
      [
        title != null ? String(title).trim() : null,
        message != null ? String(message).trim() : null,
        category || null,
        typeof isPublished === "boolean" ? (isPublished ? 1 : 0) : null,
        now,
        id,
      ]
    );
    const row = queryOne("SELECT * FROM notices WHERE id = ?", [id]);
    const notice = { id: row.id, title: row.title, message: row.message, category: row.category, isPublished: Boolean(row.is_published), createdAt: row.created_at, updatedAt: row.updated_at };
    wsHub.broadcastAll({ type: "notice-updated", notice });
    res.json({ notice });
  });

  app.delete("/api/admin/notices/:id", requireAdmin, (req, res) => {
    runSql("DELETE FROM notices WHERE id = ?", [Number(req.params.id)]);
    wsHub.broadcastAll({ type: "notice-updated" });
    res.json({ ok: true });
  });

  // ================= ADMIN: SECURE 1-TO-1 CHAT (loan app parity) =================
  app.get("/api/admin/chat/threads", requireAdmin, (_req, res) => {
    const users = queryAll("SELECT * FROM users WHERE role = 'customer' ORDER BY id DESC");
    const threads = users
      .map((u) => {
        const last = queryOne(
          "SELECT * FROM chat_messages WHERE user_id = ? ORDER BY id DESC LIMIT 1",
          [u.id]
        );
        const unread = queryOne(
          "SELECT COUNT(*) AS c FROM chat_messages WHERE user_id = ? AND sender_role = 'customer' AND is_read = 0",
          [u.id]
        ).c;
        return {
          userId: u.id,
          fullName: u.full_name,
          email: u.email,
          phone: u.phone || "",
          isOnline: Boolean(u.is_online),
          lastSeenAt: u.last_seen_at,
          unreadCount: Number(unread || 0),
          lastMessage: last ? last.body : null,
          lastSenderRole: last ? last.sender_role : null,
          lastMessageAt: last ? last.created_at : u.created_at,
        };
      })
      .sort((a, b) => new Date(b.lastMessageAt).getTime() - new Date(a.lastMessageAt).getTime());
    res.json({ threads });
  });

  app.get("/api/admin/chat/:userId/messages", requireAdmin, (req, res) => {
    const uid = Number(req.params.userId);
    runSql("UPDATE chat_messages SET is_read = 1 WHERE user_id = ? AND sender_role = 'customer'", [uid]);
    const rows = queryAll(
      "SELECT * FROM chat_messages WHERE user_id = ? ORDER BY id ASC",
      [uid]
    ).map((m) => ({
      id: m.id,
      userId: m.user_id,
      senderRole: m.sender_role,
      senderName: m.sender_name,
      body: m.body,
      isRead: Boolean(m.is_read),
      createdAt: m.created_at,
    }));
    res.json({ messages: rows });
  });

  app.post("/api/admin/chat/:userId/messages", requireAdmin, (req, res) => {
    const uid = Number(req.params.userId);
    const body = String(req.body?.body || "").trim();
    if (!body) return res.status(400).json({ error: "Message cannot be empty." });
    const now = new Date().toISOString();
    const id = runSql(
      "INSERT INTO chat_messages (user_id, sender_role, sender_name, body, is_read, created_at) VALUES (?, 'admin', ?, ?, 1, ?)",
      [uid, req.user.full_name, body, now]
    );
    const message = {
      id,
      userId: uid,
      senderRole: "admin",
      senderName: req.user.full_name,
      body,
      isRead: true,
      createdAt: now,
    };
    wsHub.sendToUser(uid, { type: "chat-message", message });
    wsHub.broadcastAdmins({ type: "chat-message", message });
    res.status(201).json({ message });
  });

  // ================= SUPERADMIN: ADMIN PROFILES, TYPES & ACTIVITY LOGS =================
  app.get("/api/admin-types", (_req, res) => {
    res.json({
      types: Object.entries(ADMIN_TYPE_PRESETS).map(([key, val]) => ({
        key,
        label: val.label,
        modules: val.modules,
      })),
    });
  });

  // Returns the assigned department/type for an admin account (creates default if new email logs in via store console)
  app.get("/api/admin/my-role", requireAdmin, (req, res) => {
    const email = String(req.query.email || req.user.email || "").trim().toLowerCase();
    let row = queryOne("SELECT * FROM admin_profiles WHERE LOWER(email) = ?", [email]);
    const now = new Date().toISOString();
    if (!row) {
      const preset = ADMIN_TYPE_PRESETS.store_manager;
      const id = runSql(
        `INSERT INTO admin_profiles (email, full_name, phone, admin_type, department_label, shift_label, modules_json, notes, is_active, last_seen_at, created_at, updated_at)
         VALUES (?, ?, ?, 'store_manager', ?, 'General Shift', ?, 'Auto-registered from Bhojwadi Admin app', 1, ?, ?, ?)`,
        [
          email,
          String(req.query.name || req.user.full_name || "Bhojwadi Admin").trim(),
          String(req.query.phone || req.user.phone || "").trim(),
          preset.label,
          JSON.stringify(preset.modules),
          now,
          now,
          now,
        ]
      );
      row = queryOne("SELECT * FROM admin_profiles WHERE id = ?", [id]);
    } else {
      runSql("UPDATE admin_profiles SET last_seen_at = ? WHERE id = ?", [now, row.id]);
      row = queryOne("SELECT * FROM admin_profiles WHERE id = ?", [row.id]);
    }
    res.json({ profile: parseAdminProfile(row) });
  });

  // Register/heartbeat a Bhojwadi Admin staff member into Superadmin's Admin Team directory
  app.post("/api/admin/profiles/sync", requireAdmin, (req, res) => {
    const { email, fullName, phone } = req.body || {};
    const normEmail = String(email || req.user.email || "").trim().toLowerCase();
    if (!normEmail) return res.status(400).json({ error: "Email required." });
    const now = new Date().toISOString();
    let row = queryOne("SELECT * FROM admin_profiles WHERE LOWER(email) = ?", [normEmail]);
    if (!row) {
      const preset = ADMIN_TYPE_PRESETS.store_manager;
      const id = runSql(
        `INSERT INTO admin_profiles (email, full_name, phone, admin_type, department_label, shift_label, modules_json, notes, is_active, last_seen_at, created_at, updated_at)
         VALUES (?, ?, ?, 'store_manager', ?, 'General Shift', ?, '', 1, ?, ?, ?)`,
        [
          normEmail,
          String(fullName || "Bhojwadi Admin").trim(),
          String(phone || "").trim(),
          preset.label,
          JSON.stringify(preset.modules),
          now,
          now,
          now,
        ]
      );
      row = queryOne("SELECT * FROM admin_profiles WHERE id = ?", [id]);
    } else {
      runSql(
        "UPDATE admin_profiles SET full_name = COALESCE(?, full_name), phone = COALESCE(?, phone), last_seen_at = ?, updated_at = ? WHERE id = ?",
        [fullName ? String(fullName).trim() : null, phone ? String(phone).trim() : null, now, now, row.id]
      );
      row = queryOne("SELECT * FROM admin_profiles WHERE id = ?", [row.id]);
    }
    const profile = parseAdminProfile(row);
    wsHub.broadcastAdmins({ type: "admin-profile-updated", profile });
    res.json({ profile });
  });

  app.get("/api/admin/profiles", requireAdmin, (_req, res) => {
    const rows = queryAll("SELECT * FROM admin_profiles ORDER BY id ASC");
    res.json({ profiles: rows.map(parseAdminProfile) });
  });

  app.post("/api/admin/profiles", requireSuperAdmin, (req, res) => {
    const { email, fullName, phone, password, adminType, shiftLabel, modules, notes, isActive, makeSuperAdmin } = req.body || {};
    const normEmail = String(email || "").trim().toLowerCase();
    if (!normEmail || !fullName) {
      return res.status(400).json({ error: "Name and email are required." });
    }
    if (password && String(password).length < 6) {
      return res.status(400).json({ error: "Password must be at least 6 characters." });
    }
    const typeKey = ADMIN_TYPE_PRESETS[adminType] ? adminType : "store_manager";
    const preset = ADMIN_TYPE_PRESETS[typeKey];
    const now = new Date().toISOString();
    const targetRole = makeSuperAdmin ? "superadmin" : "admin";
    const existing = queryOne("SELECT * FROM admin_profiles WHERE LOWER(email) = ?", [normEmail]);
    if (existing) {
      runSql(
        `UPDATE admin_profiles SET full_name = ?, phone = ?, admin_type = ?, department_label = ?, shift_label = ?, modules_json = ?, notes = ?, is_active = ?, updated_at = ? WHERE id = ?`,
        [
          String(fullName).trim(),
          String(phone || "").trim(),
          typeKey,
          preset.label,
          String(shiftLabel || existing.shift_label || "General Shift"),
          JSON.stringify(Array.isArray(modules) ? modules : preset.modules),
          String(notes ?? existing.notes ?? ""),
          typeof isActive === "boolean" ? (isActive ? 1 : 0) : existing.is_active,
          now,
          existing.id,
        ]
      );
      if (password || makeSuperAdmin !== undefined) {
        syncAdminLoginUser({ email: normEmail, fullName, phone, password, role: targetRole });
      }
      const updated = parseAdminProfile(queryOne("SELECT * FROM admin_profiles WHERE id = ?", [existing.id]));
      logAdminActivity(req.user.email, req.user.full_name, "superadmin", "Admin Updated", `${updated.fullName} (${updated.email}) → ${updated.departmentLabel}`);
      wsHub.broadcastAll({ type: "admin-profile-updated", profile: updated });
      return res.json({ profile: updated });
    }
    const id = runSql(
      `INSERT INTO admin_profiles (email, full_name, phone, admin_type, department_label, shift_label, modules_json, notes, is_active, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        normEmail,
        String(fullName).trim(),
        String(phone || "").trim(),
        typeKey,
        preset.label,
        String(shiftLabel || "General Shift"),
        JSON.stringify(Array.isArray(modules) ? modules : preset.modules),
        String(notes || ""),
        isActive === false ? 0 : 1,
        now,
        now,
      ]
    );
    syncAdminLoginUser({ email: normEmail, fullName, phone, password, role: targetRole });
    const created = parseAdminProfile(queryOne("SELECT * FROM admin_profiles WHERE id = ?", [id]));
    logAdminActivity(req.user.email, req.user.full_name, "superadmin", "Admin Added", `${created.fullName} → ${created.departmentLabel}${created.hasLogin ? " (login enabled)" : " (no password yet)"}`);
    wsHub.broadcastAll({ type: "admin-profile-updated", profile: created });
    res.status(201).json({ profile: created });
  });

  app.patch("/api/admin/profiles/:key", requireSuperAdmin, (req, res) => {
    const rawKey = decodeURIComponent(req.params.key || "").trim();
    const byId = /^\d+$/.test(rawKey) ? queryOne("SELECT * FROM admin_profiles WHERE id = ?", [Number(rawKey)]) : null;
    const existing = byId || queryOne("SELECT * FROM admin_profiles WHERE LOWER(email) = ?", [rawKey.toLowerCase()]);
    const { adminType, departmentLabel, shiftLabel, modules, notes, isActive, fullName, phone, password, makeSuperAdmin } = req.body || {};
    if (password && String(password).length < 6) {
      return res.status(400).json({ error: "Password must be at least 6 characters." });
    }
    const now = new Date().toISOString();

    const typeKey = adminType && ADMIN_TYPE_PRESETS[adminType] ? adminType : (existing?.admin_type || "store_manager");
    const preset = ADMIN_TYPE_PRESETS[typeKey] || ADMIN_TYPE_PRESETS.store_manager;
    const nextModules = Array.isArray(modules) ? modules : (adminType ? preset.modules : JSON.parse(existing?.modules_json || JSON.stringify(preset.modules)));

    let targetId = existing?.id;
    let targetEmail = existing?.email || rawKey.toLowerCase();
    if (!existing) {
      if (!rawKey.includes("@")) return res.status(404).json({ error: "Admin profile not found." });
      targetId = runSql(
        `INSERT INTO admin_profiles (email, full_name, phone, admin_type, department_label, shift_label, modules_json, notes, is_active, created_at, updated_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          targetEmail,
          String(fullName || rawKey.split("@")[0]),
          String(phone || ""),
          typeKey,
          String(departmentLabel || preset.label),
          String(shiftLabel || "General Shift"),
          JSON.stringify(nextModules),
          String(notes || ""),
          isActive === false ? 0 : 1,
          now,
          now,
        ]
      );
    } else {
      runSql(
        `UPDATE admin_profiles SET
          full_name = COALESCE(?, full_name),
          phone = COALESCE(?, phone),
          admin_type = ?,
          department_label = ?,
          shift_label = ?,
          modules_json = ?,
          notes = ?,
          is_active = ?,
          updated_at = ?
         WHERE id = ?`,
        [
          fullName != null ? String(fullName).trim() : null,
          phone != null ? String(phone).trim() : null,
          typeKey,
          String(departmentLabel || (adminType ? preset.label : existing.department_label)),
          String(shiftLabel ?? existing.shift_label ?? "General Shift"),
          JSON.stringify(nextModules),
          String(notes ?? existing.notes ?? ""),
          typeof isActive === "boolean" ? (isActive ? 1 : 0) : existing.is_active,
          now,
          existing.id,
        ]
      );
    }
    if (password || makeSuperAdmin !== undefined || fullName || phone) {
      const existingUser = queryOne("SELECT role FROM users WHERE LOWER(email) = ?", [targetEmail]);
      const nextRole =
        makeSuperAdmin === true
          ? "superadmin"
          : makeSuperAdmin === false
          ? "admin"
          : existingUser?.role === "superadmin"
          ? "superadmin"
          : "admin";
      if (password || existingUser) {
        syncAdminLoginUser({
          email: targetEmail,
          fullName: fullName || existing?.full_name,
          phone: phone || existing?.phone,
          password,
          role: nextRole,
        });
      }
    }
    const updated = parseAdminProfile(queryOne("SELECT * FROM admin_profiles WHERE id = ?", [targetId]));
    logAdminActivity(
      req.user.email,
      req.user.full_name,
      "superadmin",
      password ? "Admin Password Reset" : "Admin Type Changed",
      `${updated.fullName} (${updated.email}) → ${updated.departmentLabel}`
    );
    wsHub.broadcastAll({ type: "admin-profile-updated", profile: updated });
    res.json({ profile: updated });
  });

  app.delete("/api/admin/profiles/:id", requireSuperAdmin, (req, res) => {
    const id = Number(req.params.id);
    const existing = queryOne("SELECT * FROM admin_profiles WHERE id = ?", [id]);
    if (!existing) return res.status(404).json({ error: "Admin profile not found." });
    const normEmail = String(existing.email || "").toLowerCase();
    if (normEmail === "admin@bhojwadi.com" || normEmail === String(req.user.email || "").toLowerCase()) {
      return res.status(400).json({ error: "Cannot delete the primary Super Admin account." });
    }
    runSql("DELETE FROM admin_profiles WHERE id = ?", [id]);
    runSql("UPDATE users SET role = 'customer' WHERE LOWER(email) = ? AND role != 'superadmin'", [normEmail]);
    logAdminActivity(req.user.email, req.user.full_name, "superadmin", "Admin Removed", `${existing.full_name} (${existing.email})`);
    wsHub.broadcastAll({ type: "admin-profile-updated" });
    res.json({ ok: true });
  });

  app.get("/api/admin/activity", requireAdmin, (req, res) => {
    const email = String(req.query.email || "").trim().toLowerCase();
    const rows = email
      ? queryAll("SELECT * FROM admin_activity_logs WHERE LOWER(admin_email) = ? ORDER BY id DESC LIMIT 80", [email])
      : queryAll("SELECT * FROM admin_activity_logs ORDER BY id DESC LIMIT 120");
    res.json({
      logs: rows.map((l) => ({
        id: l.id,
        adminEmail: l.admin_email,
        adminName: l.admin_name,
        adminType: l.admin_type,
        action: l.action,
        details: l.details,
        createdAt: l.created_at,
      })),
    });
  });

  app.post("/api/admin/activity", requireAdmin, (req, res) => {
    const { adminEmail, adminName, adminType, action, details } = req.body || {};
    if (!action) return res.status(400).json({ error: "Action is required." });
    logAdminActivity(
      adminEmail || req.user.email,
      adminName || req.user.full_name,
      adminType || "store_manager",
      action,
      details || ""
    );
    wsHub.broadcastAdmins({ type: "activity-logged", action, details });
    res.status(201).json({ ok: true });
  });

  // Serve built frontend in production if present
  const distDir = path.join(__dirname, "..", "..", "frontend", "dist");
  if (fs.existsSync(distDir)) {
    app.use(express.static(distDir));
    app.get("*", (req, res) => {
      if (req.path.startsWith("/api/") || req.path.startsWith("/uploads/")) {
        return res.status(404).json({ error: "Not found" });
      }
      res.sendFile(path.join(distDir, "index.html"));
    });
  } else {
    app.get("/", (_req, res) => {
      res.json({
        ok: true,
        service: "bhojwadi-masale-api",
        status: "running",
        health: "/api/health",
        bootstrap: "/api/store/bootstrap",
        time: new Date().toISOString(),
      });
    });
  }

  server.listen(PORT, "0.0.0.0", () => {
    console.log(`Bhojwadi Masale API & WS running on http://localhost:${PORT}`);
    console.log(`Seeded Admin:    admin@bhojwadi.com / admin123`);
    console.log(`Seeded Customer: aarav@example.com / user123`);
  });
}

start().catch((err) => {
  console.error("Failed to start server:", err);
  process.exit(1);
});
