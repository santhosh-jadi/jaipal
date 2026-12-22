import { DatabaseSync } from 'node:sqlite';
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { config } from '../config.js';

export const JSON_COLUMNS = new Set([
  'tags',
  'address_snapshot',
  'status_history',
  'meta',
  'details',
]);

export const BOOL_COLUMNS = new Set([
  'email_verified',
  'is_active',
  'is_veg',
  'is_eggless',
  'is_available',
  'is_featured',
  'is_today_special',
  'is_bestseller',
  'is_trending',
  'is_combo',
  'is_default',
  'is_online',
  'first_order_only',
  'otp_verified',
  'is_hidden',
  'is_read',
]);

let sqliteDb = null;

const SCHEMA_SQL = `
CREATE TABLE IF NOT EXISTS users (
  id TEXT PRIMARY KEY,
  email TEXT UNIQUE NOT NULL,
  password_hash TEXT NOT NULL,
  full_name TEXT NOT NULL,
  phone TEXT,
  role TEXT NOT NULL DEFAULT 'customer',
  avatar_url TEXT,
  date_of_birth TEXT,
  referral_code TEXT UNIQUE,
  referred_by TEXT,
  email_verified INTEGER NOT NULL DEFAULT 0,
  is_active INTEGER NOT NULL DEFAULT 1,
  loyalty_points INTEGER NOT NULL DEFAULT 0,
  last_login_at TEXT,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS auth_tokens (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL,
  token_hash TEXT NOT NULL,
  type TEXT NOT NULL,
  expires_at TEXT NOT NULL,
  used_at TEXT,
  created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS categories (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  slug TEXT UNIQUE NOT NULL,
  time_slot TEXT NOT NULL,
  start_time TEXT NOT NULL DEFAULT '06:00',
  end_time TEXT NOT NULL DEFAULT '22:00',
  description TEXT,
  image_url TEXT,
  sort_order INTEGER NOT NULL DEFAULT 0,
  is_active INTEGER NOT NULL DEFAULT 1,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS products (
  id TEXT PRIMARY KEY,
  category_id TEXT,
  name TEXT NOT NULL,
  slug TEXT UNIQUE NOT NULL,
  description TEXT,
  price REAL NOT NULL,
  discount_price REAL,
  image_url TEXT,
  time_slot TEXT NOT NULL DEFAULT 'all_day',
  is_veg INTEGER NOT NULL DEFAULT 1,
  is_eggless INTEGER NOT NULL DEFAULT 1,
  is_available INTEGER NOT NULL DEFAULT 1,
  is_featured INTEGER NOT NULL DEFAULT 0,
  is_today_special INTEGER NOT NULL DEFAULT 0,
  is_bestseller INTEGER NOT NULL DEFAULT 0,
  is_trending INTEGER NOT NULL DEFAULT 0,
  is_combo INTEGER NOT NULL DEFAULT 0,
  stock_qty INTEGER NOT NULL DEFAULT 50,
  low_stock_threshold INTEGER NOT NULL DEFAULT 10,
  unit TEXT NOT NULL DEFAULT 'piece',
  prep_time_mins INTEGER NOT NULL DEFAULT 15,
  rating_avg REAL NOT NULL DEFAULT 4.5,
  rating_count INTEGER NOT NULL DEFAULT 0,
  expiry_date TEXT,
  tags TEXT NOT NULL DEFAULT '[]',
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS inventory (
  id TEXT PRIMARY KEY,
  product_id TEXT NOT NULL,
  change_qty INTEGER NOT NULL,
  stock_after INTEGER NOT NULL,
  reason TEXT NOT NULL,
  batch_code TEXT,
  expiry_date TEXT,
  updated_by TEXT,
  created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS addresses (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL,
  label TEXT NOT NULL DEFAULT 'Home',
  recipient_name TEXT,
  phone TEXT,
  line1 TEXT NOT NULL,
  line2 TEXT,
  landmark TEXT,
  city TEXT NOT NULL DEFAULT 'Hyderabad',
  state TEXT NOT NULL DEFAULT 'Telangana',
  pincode TEXT NOT NULL,
  lat REAL,
  lng REAL,
  is_default INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS delivery_personnel (
  id TEXT PRIMARY KEY,
  user_id TEXT UNIQUE NOT NULL,
  vehicle_type TEXT NOT NULL DEFAULT 'Bike',
  vehicle_number TEXT,
  license_number TEXT,
  current_lat REAL DEFAULT 17.4326,
  current_lng REAL DEFAULT 78.4071,
  is_available INTEGER NOT NULL DEFAULT 1,
  is_online INTEGER NOT NULL DEFAULT 1,
  rating_avg REAL NOT NULL DEFAULT 4.8,
  total_deliveries INTEGER NOT NULL DEFAULT 0,
  zone TEXT DEFAULT 'Central',
  updated_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS coupons (
  id TEXT PRIMARY KEY,
  code TEXT UNIQUE NOT NULL,
  title TEXT NOT NULL,
  description TEXT,
  discount_type TEXT NOT NULL,
  discount_value REAL NOT NULL DEFAULT 0,
  min_order_amount REAL NOT NULL DEFAULT 0,
  max_discount REAL,
  usage_limit INTEGER,
  used_count INTEGER NOT NULL DEFAULT 0,
  first_order_only INTEGER NOT NULL DEFAULT 0,
  is_active INTEGER NOT NULL DEFAULT 1,
  valid_from TEXT NOT NULL,
  valid_until TEXT,
  created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS offers (
  id TEXT PRIMARY KEY,
  title TEXT NOT NULL,
  subtitle TEXT,
  offer_type TEXT NOT NULL,
  badge_text TEXT,
  coupon_code TEXT,
  discount_text TEXT,
  image_url TEXT,
  time_slot TEXT DEFAULT 'all_day',
  is_active INTEGER NOT NULL DEFAULT 1,
  valid_until TEXT,
  created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS orders (
  id TEXT PRIMARY KEY,
  order_number TEXT UNIQUE NOT NULL,
  user_id TEXT NOT NULL,
  address_id TEXT,
  address_snapshot TEXT,
  fulfillment_type TEXT NOT NULL DEFAULT 'delivery',
  scheduled_time TEXT,
  status TEXT NOT NULL DEFAULT 'order_placed',
  subtotal REAL NOT NULL DEFAULT 0,
  discount_amount REAL NOT NULL DEFAULT 0,
  loyalty_discount REAL NOT NULL DEFAULT 0,
  loyalty_points_used INTEGER NOT NULL DEFAULT 0,
  loyalty_points_earned INTEGER NOT NULL DEFAULT 0,
  delivery_fee REAL NOT NULL DEFAULT 0,
  tax_amount REAL NOT NULL DEFAULT 0,
  total_amount REAL NOT NULL DEFAULT 0,
  coupon_code TEXT,
  payment_method TEXT NOT NULL,
  payment_status TEXT NOT NULL DEFAULT 'pending',
  delivery_otp TEXT,
  special_instructions TEXT,
  cancellation_reason TEXT,
  estimated_delivery_at TEXT,
  delivered_at TEXT,
  status_history TEXT NOT NULL DEFAULT '[]',
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS order_items (
  id TEXT PRIMARY KEY,
  order_id TEXT NOT NULL,
  product_id TEXT,
  product_name TEXT NOT NULL,
  product_image TEXT,
  unit_price REAL NOT NULL,
  quantity INTEGER NOT NULL,
  line_total REAL NOT NULL
);

CREATE TABLE IF NOT EXISTS payments (
  id TEXT PRIMARY KEY,
  order_id TEXT NOT NULL,
  user_id TEXT NOT NULL,
  method TEXT NOT NULL,
  amount REAL NOT NULL,
  currency TEXT NOT NULL DEFAULT 'INR',
  status TEXT NOT NULL DEFAULT 'pending',
  provider_order_id TEXT,
  provider_payment_id TEXT,
  provider_signature TEXT,
  upi_ref TEXT,
  receipt_number TEXT UNIQUE,
  verified_at TEXT,
  meta TEXT NOT NULL DEFAULT '{}',
  created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS delivery_assignments (
  id TEXT PRIMARY KEY,
  order_id TEXT UNIQUE NOT NULL,
  delivery_person_id TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'assigned',
  distance_km REAL DEFAULT 0,
  eta_minutes INTEGER DEFAULT 25,
  otp_verified INTEGER NOT NULL DEFAULT 0,
  rejection_reason TEXT,
  assigned_at TEXT NOT NULL,
  accepted_at TEXT,
  picked_up_at TEXT,
  delivered_at TEXT
);

CREATE TABLE IF NOT EXISTS cake_bookings (
  id TEXT PRIMARY KEY,
  booking_number TEXT UNIQUE NOT NULL,
  user_id TEXT NOT NULL,
  occasion TEXT NOT NULL DEFAULT 'Birthday',
  flavour TEXT NOT NULL,
  weight_kg REAL NOT NULL DEFAULT 1,
  design_style TEXT NOT NULL,
  is_eggless INTEGER NOT NULL DEFAULT 1,
  custom_message TEXT,
  reference_image_url TEXT,
  delivery_date TEXT NOT NULL,
  delivery_time TEXT NOT NULL,
  fulfillment_type TEXT NOT NULL DEFAULT 'delivery',
  address_text TEXT,
  contact_phone TEXT,
  estimated_price REAL NOT NULL,
  status TEXT NOT NULL DEFAULT 'pending',
  notes TEXT,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS reviews (
  id TEXT PRIMARY KEY,
  product_id TEXT NOT NULL,
  user_id TEXT NOT NULL,
  order_id TEXT,
  rating INTEGER NOT NULL,
  comment TEXT,
  is_hidden INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS feedback (
  id TEXT PRIMARY KEY,
  order_id TEXT,
  user_id TEXT NOT NULL,
  delivery_person_id TEXT,
  rating INTEGER NOT NULL,
  category TEXT NOT NULL DEFAULT 'delivery',
  message TEXT,
  created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS complaints (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL,
  order_id TEXT,
  subject TEXT NOT NULL,
  description TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'open',
  admin_response TEXT,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS notifications (
  id TEXT PRIMARY KEY,
  user_id TEXT,
  title TEXT NOT NULL,
  message TEXT NOT NULL,
  type TEXT NOT NULL DEFAULT 'system',
  channel TEXT NOT NULL DEFAULT 'in_app',
  delivery_status TEXT NOT NULL DEFAULT 'sent',
  is_read INTEGER NOT NULL DEFAULT 0,
  meta TEXT NOT NULL DEFAULT '{}',
  created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS loyalty_points (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL,
  order_id TEXT,
  points INTEGER NOT NULL,
  type TEXT NOT NULL,
  description TEXT NOT NULL,
  created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS wishlists (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL,
  product_id TEXT NOT NULL,
  created_at TEXT NOT NULL,
  UNIQUE(user_id, product_id)
);

CREATE TABLE IF NOT EXISTS recently_viewed (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL,
  product_id TEXT NOT NULL,
  viewed_at TEXT NOT NULL,
  UNIQUE(user_id, product_id)
);

CREATE TABLE IF NOT EXISTS activity_logs (
  id TEXT PRIMARY KEY,
  user_id TEXT,
  user_email TEXT,
  role TEXT,
  action TEXT NOT NULL,
  entity_type TEXT,
  entity_id TEXT,
  details TEXT NOT NULL DEFAULT '{}',
  created_at TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_products_category ON products(category_id);
CREATE INDEX IF NOT EXISTS idx_products_slot ON products(time_slot);
CREATE INDEX IF NOT EXISTS idx_orders_user ON orders(user_id);
CREATE INDEX IF NOT EXISTS idx_orders_status ON orders(status);
CREATE INDEX IF NOT EXISTS idx_order_items_order ON order_items(order_id);
CREATE INDEX IF NOT EXISTS idx_reviews_product ON reviews(product_id);
CREATE INDEX IF NOT EXISTS idx_notifications_user ON notifications(user_id);
CREATE INDEX IF NOT EXISTS idx_loyalty_user ON loyalty_points(user_id);
`;

export function getSqliteDb() {
  if (!sqliteDb) {
    fs.mkdirSync(config.dataDir, { recursive: true });
    const dbPath = path.join(config.dataDir, 'shivam-bakery.sqlite');
    sqliteDb = new DatabaseSync(dbPath);
    sqliteDb.exec('PRAGMA journal_mode = WAL;');
    sqliteDb.exec('PRAGMA foreign_keys = OFF;');
    sqliteDb.exec(SCHEMA_SQL);
  }
  return sqliteDb;
}

export function serializeValue(key, val) {
  if (val === undefined) return null;
  if (val === null) return null;
  if (JSON_COLUMNS.has(key)) return typeof val === 'string' ? val : JSON.stringify(val);
  if (BOOL_COLUMNS.has(key)) return val ? 1 : 0;
  return val;
}

export function deserializeRow(row) {
  if (!row) return null;
  const out = {};
  for (const [k, v] of Object.entries(row)) {
    if (v !== null && JSON_COLUMNS.has(k) && typeof v === 'string') {
      try {
        out[k] = JSON.parse(v);
      } catch {
        out[k] = k === 'tags' || k === 'status_history' ? [] : {};
      }
    } else if (BOOL_COLUMNS.has(k)) {
      out[k] = Boolean(v);
    } else {
      out[k] = v;
    }
  }
  return out;
}

function buildWhere(eq = {}) {
  const keys = Object.keys(eq).filter((k) => eq[k] !== undefined);
  if (!keys.length) return { sql: '', params: [] };
  const clauses = [];
  const params = [];
  for (const k of keys) {
    if (eq[k] === null) {
      clauses.push(`"${k}" IS NULL`);
    } else {
      clauses.push(`"${k}" = ?`);
      params.push(serializeValue(k, eq[k]));
    }
  }
  return { sql: ` WHERE ${clauses.join(' AND ')}`, params };
}

export const sqliteAdapter = {
  mode: 'sqlite',
  async list(table, { eq, order, limit, search, searchColumns } = {}) {
    const db = getSqliteDb();
    let where = buildWhere(eq);
    if (search && searchColumns?.length) {
      const term = `%${String(search).toLowerCase()}%`;
      const sClause = searchColumns.map((c) => `LOWER(COALESCE("${c}", '')) LIKE ?`).join(' OR ');
      where = {
        sql: where.sql ? `${where.sql} AND (${sClause})` : ` WHERE (${sClause})`,
        params: [...where.params, ...searchColumns.map(() => term)],
      };
    }
    let sql = `SELECT * FROM "${table}"${where.sql}`;
    if (order?.column) {
      sql += ` ORDER BY "${order.column}" ${order.ascending ? 'ASC' : 'DESC'}`;
    }
    if (limit) {
      sql += ` LIMIT ${Number(limit)}`;
    }
    const rows = db.prepare(sql).all(...where.params);
    return rows.map(deserializeRow);
  },

  async findOne(table, eq) {
    const rows = await this.list(table, { eq, limit: 1 });
    return rows[0] || null;
  },

  async insert(table, data) {
    const db = getSqliteDb();
    const row = { ...data };
    if (!row.id) row.id = crypto.randomUUID();
    const keys = Object.keys(row);
    const cols = keys.map((k) => `"${k}"`).join(', ');
    const placeholders = keys.map(() => '?').join(', ');
    const vals = keys.map((k) => serializeValue(k, row[k]));
    db.prepare(`INSERT INTO "${table}" (${cols}) VALUES (${placeholders})`).run(...vals);
    return this.findOne(table, { id: row.id });
  },

  async update(table, eq, patch) {
    const db = getSqliteDb();
    const keys = Object.keys(patch).filter((k) => patch[k] !== undefined);
    if (!keys.length) return this.findOne(table, eq);
    const setSql = keys.map((k) => `"${k}" = ?`).join(', ');
    const setVals = keys.map((k) => serializeValue(k, patch[k]));
    const where = buildWhere(eq);
    db.prepare(`UPDATE "${table}" SET ${setSql}${where.sql}`).run(...setVals, ...where.params);
    return this.findOne(table, eq);
  },

  async updateMany(table, eq, patch) {
    const db = getSqliteDb();
    const keys = Object.keys(patch).filter((k) => patch[k] !== undefined);
    if (!keys.length) return 0;
    const setSql = keys.map((k) => `"${k}" = ?`).join(', ');
    const setVals = keys.map((k) => serializeValue(k, patch[k]));
    const where = buildWhere(eq);
    const res = db.prepare(`UPDATE "${table}" SET ${setSql}${where.sql}`).run(...setVals, ...where.params);
    return Number(res.changes || 0);
  },

  async remove(table, eq) {
    const db = getSqliteDb();
    const where = buildWhere(eq);
    const res = db.prepare(`DELETE FROM "${table}"${where.sql}`).run(...where.params);
    return Number(res.changes || 0);
  },

  async count(table, eq) {
    const db = getSqliteDb();
    const where = buildWhere(eq);
    const row = db.prepare(`SELECT COUNT(*) AS cnt FROM "${table}"${where.sql}`).get(...where.params);
    return Number(row?.cnt || 0);
  },
};
