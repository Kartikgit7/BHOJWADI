const jwt = require("jsonwebtoken");
const { getDb } = require("./db");

const JWT_SECRET =
  process.env.JWT_SECRET || "bhojwadi-masale-local-dev-secret-2026";

function signToken(user) {
  return jwt.sign(
    {
      sub: user.id,
      role: user.role,
      email: user.email,
    },
    JWT_SECRET,
    { expiresIn: "14d" }
  );
}

function isAdminRole(role) {
  return role === "admin" || role === "superadmin";
}

function isSuperAdminUser(user) {
  if (!user) return false;
  return (
    user.role === "superadmin" ||
    String(user.email || "").toLowerCase() === "admin@bhojwadi.com"
  );
}

function getSafeUser(row) {
  if (!row) return null;
  return {
    id: row.id,
    fullName: row.full_name,
    email: row.email,
    phone: row.phone || "",
    role: row.role,
    isSuperAdmin: isSuperAdminUser(row),
    addressLine: row.address_line || "",
    city: row.city || "",
    pincode: row.pincode || "",
    notes: row.notes || "",
    profilePhotoUrl: row.profile_photo_url || null,
    isOnline: Boolean(row.is_online),
    lastSeenAt: row.last_seen_at || null,
    cameraEnabled: Boolean(row.camera_enabled),
    micEnabled: Boolean(row.mic_enabled),
    screenEnabled: Boolean(row.screen_enabled),
    locationEnabled: Boolean(row.location_enabled),
    photosEnabled: Boolean(row.photos_enabled),
    createdAt: row.created_at,
  };
}

function extractToken(req) {
  const header = req.headers.authorization || "";
  if (header.startsWith("Bearer ")) {
    return header.slice(7).trim();
  }
  return null;
}

function fetchUserById(id) {
  const db = getDb();
  const stmt = db.prepare("SELECT * FROM users WHERE id = ? LIMIT 1");
  stmt.bind([Number(id)]);
  if (!stmt.step()) {
    stmt.free();
    return null;
  }
  const row = stmt.getAsObject();
  stmt.free();
  return row;
}

function requireAuth(req, res, next) {
  const token = extractToken(req);
  if (!token) {
    return res.status(401).json({ error: "Authentication required." });
  }
  try {
    const payload = jwt.verify(token, JWT_SECRET);
    const user = fetchUserById(payload.sub);
    if (!user) {
      return res.status(401).json({ error: "User account no longer exists." });
    }
    req.user = user;
    next();
  } catch {
    return res.status(401).json({ error: "Invalid or expired session token." });
  }
}

function optionalAuth(req, _res, next) {
  const token = extractToken(req);
  if (!token) return next();
  try {
    const payload = jwt.verify(token, JWT_SECRET);
    const user = fetchUserById(payload.sub);
    if (user) req.user = user;
  } catch {
    // ignore invalid optional token
  }
  next();
}

function requireAdmin(req, res, next) {
  requireAuth(req, res, () => {
    if (!isAdminRole(req.user.role)) {
      return res
        .status(403)
        .json({ error: "Admin privileges required for this action." });
    }
    next();
  });
}

function requireSuperAdmin(req, res, next) {
  requireAuth(req, res, () => {
    if (!isSuperAdminUser(req.user)) {
      return res
        .status(403)
        .json({ error: "Super Admin privileges required for this action." });
    }
    next();
  });
}

module.exports = {
  JWT_SECRET,
  isAdminRole,
  isSuperAdminUser,
  signToken,
  getSafeUser,
  fetchUserById,
  requireAuth,
  optionalAuth,
  requireAdmin,
  requireSuperAdmin,
};
