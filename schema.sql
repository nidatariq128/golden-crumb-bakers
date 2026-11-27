-- Cloudflare D1 schema for The Golden Crumb
-- Run remotely via: npx wrangler d1 execute the-golden-crumb-db --remote --file=./schema.sql

CREATE TABLE IF NOT EXISTS counters (
  name TEXT PRIMARY KEY,
  val INTEGER NOT NULL
);

INSERT OR IGNORE INTO counters (name, val) VALUES ('nextOrderNum', 1001);
INSERT OR IGNORE INTO counters (name, val) VALUES ('nextInquiryNum', 201);

CREATE TABLE IF NOT EXISTS orders (
  inquiry_ref TEXT PRIMARY KEY,
  customer_name TEXT NOT NULL,
  email TEXT NOT NULL,
  phone TEXT NOT NULL,
  fulfillment_type TEXT NOT NULL DEFAULT 'pickup',
  delivery_address TEXT,
  pickup_date TEXT NOT NULL,
  pickup_window TEXT NOT NULL,
  notes TEXT NOT NULL DEFAULT '',
  items_json TEXT NOT NULL,
  estimated_total REAL NOT NULL,
  status TEXT NOT NULL,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_orders_created_at ON orders (created_at DESC);

CREATE TABLE IF NOT EXISTS inquiries (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  email TEXT NOT NULL,
  phone TEXT NOT NULL DEFAULT '',
  topic TEXT NOT NULL,
  event_date TEXT NOT NULL DEFAULT '',
  message TEXT NOT NULL DEFAULT '',
  cake_config_json TEXT,
  status TEXT NOT NULL,
  created_at TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_inquiries_created_at ON inquiries (created_at DESC);

CREATE TABLE IF NOT EXISTS newsletter (
  email TEXT PRIMARY KEY,
  subscribed_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS custom_products (
  id TEXT PRIMARY KEY,
  data_json TEXT NOT NULL,
  created_at TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_custom_products_created_at ON custom_products (created_at DESC);

CREATE TABLE IF NOT EXISTS product_overrides (
  product_id TEXT PRIMARY KEY,
  data_json TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS kv_config (
  key TEXT PRIMARY KEY,
  value_json TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS bakery_uploads (
  filename TEXT PRIMARY KEY,
  content_type TEXT NOT NULL,
  data_base64 TEXT NOT NULL,
  created_at TEXT NOT NULL
);
