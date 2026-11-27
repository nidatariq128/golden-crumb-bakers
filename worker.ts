import { GoogleGenAI, ThinkingLevel } from '@google/genai/web';
import { BAKERY_PRODUCTS, DAILY_OVEN_SCHEDULE } from './src/data/products.ts';
import { DEFAULT_SITE_SETTINGS } from './src/data/business.ts';
import type {
  BakeryProduct,
  BakerySiteSettings,
  CakeConfigSummary,
  ContactInquiryRecord,
  ContactTopic,
  InquiryStatus,
  NewsletterSubscriber,
  OrderInquiryPayload,
  OrderLineSummary,
  OrderStatus,
  ProductCategory,
  ProductOverride,
} from './src/types/bakery.ts';

interface D1PreparedStatement {
  bind(...values: unknown[]): D1PreparedStatement;
  first<T = Record<string, unknown>>(colName?: string): Promise<T | null>;
  run<T = Record<string, unknown>>(): Promise<{
    success: boolean;
    results?: T[];
    meta?: { changes?: number };
  }>;
  all<T = Record<string, unknown>>(): Promise<{
    success: boolean;
    results: T[];
  }>;
}

interface D1Database {
  prepare(query: string): D1PreparedStatement;
  batch<T = Record<string, unknown>>(
    statements: D1PreparedStatement[]
  ): Promise<Array<{ success: boolean; results?: T[] }>>;
}

interface Fetcher {
  fetch(input: Request | string, init?: RequestInit): Promise<Response>;
}

export interface Env {
  ASSETS: Fetcher;
  DB: D1Database;
  GEMINI_API_KEY?: string;
  GEMINI_MODEL?: string;
  BAKERY_ADMIN_PASSCODE?: string;
  SESSION_SECRET?: string;
}

interface AdminCredentialRecord {
  scheme?: 'pbkdf2_sha256';
  salt: string;
  hash: string;
  createdAt: string;
}

const TOKEN_TTL_MS = 1000 * 60 * 60 * 8; // 8 hours
const PBKDF2_ITERATIONS = 100_000;

const ALLOWED_ORDER_STATUSES: ReadonlyArray<OrderStatus> = [
  'Pending Confirmation',
  'Confirmed',
  'Ready for Pickup',
  'Delivered',
  'Completed',
  'Cancelled',
];

const ALLOWED_INQUIRY_STATUSES: ReadonlyArray<InquiryStatus> = [
  'New',
  'Reviewed',
  'Scheduled',
  'Closed',
];

const ALLOWED_TOPICS: ReadonlyArray<ContactTopic> = [
  'Custom Celebration Cake',
  'Morning Catering & Pastry Trays',
  'General Bakery Question',
  'Allergens & Ingredients',
];

const CANONICAL_CAKE_SIZES: Record<
  CakeConfigSummary['sizeId'],
  { label: string; serves: string; price: number }
> = {
  '6-inch': { label: '6" Petite', serves: '8–10 guests', price: 68 },
  '8-inch': { label: '8" Classic', serves: '14–18 guests', price: 96 },
  'two-tier': { label: 'Two-Tier', serves: '30–40 guests', price: 165 },
};

const ALLOWED_PRODUCT_CATEGORIES: ReadonlyArray<
  Exclude<ProductCategory, 'All'>
> = [
  'Artisan Breads',
  'Croissants & Pastries',
  'Custom Cakes',
  'Cookies & Desserts',
];

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const DEFAULT_CUSTOM_IMAGE =
  '/src/assets/images/hero_croissant_plate_1795693779083.jpg';

const CHAT_RATE_WINDOW_MS = 5 * 60 * 1000;
const CHAT_RATE_MAX = 30;
const chatRateBuckets = new Map<string, { count: number; resetAt: number }>();

let schemaInitialized = false;

async function ensureSchema(db: D1Database): Promise<void> {
  if (schemaInitialized) return;
  await db.batch([
    db.prepare(
      `CREATE TABLE IF NOT EXISTS counters (name TEXT PRIMARY KEY, val INTEGER NOT NULL)`
    ),
    db.prepare(
      `INSERT OR IGNORE INTO counters (name, val) VALUES ('nextOrderNum', 1001)`
    ),
    db.prepare(
      `INSERT OR IGNORE INTO counters (name, val) VALUES ('nextInquiryNum', 201)`
    ),
    db.prepare(
      `CREATE TABLE IF NOT EXISTS orders (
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
      )`
    ),
    db.prepare(
      `CREATE INDEX IF NOT EXISTS idx_orders_created_at ON orders (created_at DESC)`
    ),
    db.prepare(
      `CREATE TABLE IF NOT EXISTS inquiries (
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
      )`
    ),
    db.prepare(
      `CREATE INDEX IF NOT EXISTS idx_inquiries_created_at ON inquiries (created_at DESC)`
    ),
    db.prepare(
      `CREATE TABLE IF NOT EXISTS newsletter (
        email TEXT PRIMARY KEY,
        subscribed_at TEXT NOT NULL
      )`
    ),
    db.prepare(
      `CREATE TABLE IF NOT EXISTS custom_products (
        id TEXT PRIMARY KEY,
        data_json TEXT NOT NULL,
        created_at TEXT NOT NULL
      )`
    ),
    db.prepare(
      `CREATE INDEX IF NOT EXISTS idx_custom_products_created_at ON custom_products (created_at DESC)`
    ),
    db.prepare(
      `CREATE TABLE IF NOT EXISTS product_overrides (
        product_id TEXT PRIMARY KEY,
        data_json TEXT NOT NULL
      )`
    ),
    db.prepare(
      `CREATE TABLE IF NOT EXISTS kv_config (
        key TEXT PRIMARY KEY,
        value_json TEXT NOT NULL
      )`
    ),
    db.prepare(
      `CREATE TABLE IF NOT EXISTS bakery_uploads (
        filename TEXT PRIMARY KEY,
        content_type TEXT NOT NULL,
        data_base64 TEXT NOT NULL,
        created_at TEXT NOT NULL
      )`
    ),
  ]);
  schemaInitialized = true;
}

function jsonResponse(data: unknown, status = 200): Response {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': 'no-store',
    },
  });
}

function sanitizeString(value: unknown, maxLen: number): string {
  if (typeof value !== 'string') return '';
  return value.trim().slice(0, maxLen);
}

async function readJsonBody(
  request: Request,
  maxBytes: number
): Promise<
  { ok: true; data: Record<string, unknown> } | { ok: false; status: number; error: string }
> {
  const lenHeader = request.headers.get('content-length');
  if (lenHeader) {
    const parsedLen = Number(lenHeader);
    if (Number.isFinite(parsedLen) && parsedLen > maxBytes) {
      return { ok: false, status: 413, error: 'Request payload too large.' };
    }
  }
  try {
    const text = await request.text();
    const byteLen = new TextEncoder().encode(text).byteLength;
    if (byteLen > maxBytes) {
      return { ok: false, status: 413, error: 'Request payload too large.' };
    }
    if (!text.trim()) {
      return { ok: true, data: {} };
    }
    const parsed = JSON.parse(text) as unknown;
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
      return { ok: false, status: 400, error: 'Invalid JSON request body.' };
    }
    return { ok: true, data: parsed as Record<string, unknown> };
  } catch {
    return { ok: false, status: 400, error: 'Malformed JSON request body.' };
  }
}

function bytesToHex(bytes: Uint8Array): string {
  return Array.from(bytes)
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

function hexToBytes(hex: string): Uint8Array<ArrayBuffer> {
  const clean = hex.trim();
  const len = Math.floor(clean.length / 2);
  const buf = new ArrayBuffer(len);
  const out = new Uint8Array(buf);
  for (let i = 0; i < len; i++) {
    out[i] = parseInt(clean.slice(i * 2, i * 2 + 2), 16);
  }
  return out;
}

function base64ToBytes(b64: string): Uint8Array<ArrayBuffer> {
  const binary = atob(b64);
  const buf = new ArrayBuffer(binary.length);
  const out = new Uint8Array(buf);
  for (let i = 0; i < binary.length; i++) {
    out[i] = binary.charCodeAt(i);
  }
  return out;
}

function bytesToBase64Url(bytes: Uint8Array): string {
  let binary = '';
  for (let i = 0; i < bytes.length; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

function base64UrlToBytes(input: string): Uint8Array<ArrayBuffer> {
  const padded = input.replace(/-/g, '+').replace(/_/g, '/');
  const padLen = (4 - (padded.length % 4)) % 4;
  return base64ToBytes(padded + '='.repeat(padLen));
}

function constantTimeEqual(a: Uint8Array, b: Uint8Array): boolean {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) {
    diff |= a[i] ^ b[i];
  }
  return diff === 0;
}

function detectImageType(
  buf: Uint8Array
): { ext: 'jpg' | 'png' | 'webp'; mime: string } | null {
  if (buf.length < 12) return null;
  if (buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff) {
    return { ext: 'jpg', mime: 'image/jpeg' };
  }
  if (
    buf[0] === 0x89 &&
    buf[1] === 0x50 &&
    buf[2] === 0x4e &&
    buf[3] === 0x47 &&
    buf[4] === 0x0d &&
    buf[5] === 0x0a &&
    buf[6] === 0x1a &&
    buf[7] === 0x0a
  ) {
    return { ext: 'png', mime: 'image/png' };
  }
  if (
    buf[0] === 0x52 &&
    buf[1] === 0x49 &&
    buf[2] === 0x46 &&
    buf[3] === 0x46 &&
    buf[8] === 0x57 &&
    buf[9] === 0x45 &&
    buf[10] === 0x42 &&
    buf[11] === 0x50
  ) {
    return { ext: 'webp', mime: 'image/webp' };
  }
  return null;
}

function resolveSafeProductImage(raw: unknown): string | null {
  const value = sanitizeString(raw, 400);
  if (!value) return DEFAULT_CUSTOM_IMAGE;
  if (/^\/src\/assets\/images\/[a-zA-Z0-9._-]+$/.test(value)) {
    return value;
  }
  if (/^\/uploads\/img-[a-f0-9]{16}\.(jpg|png|webp)$/.test(value)) {
    return value;
  }
  try {
    const parsed = new URL(value);
    if (parsed.protocol === 'https:') {
      return parsed.toString();
    }
  } catch {
    return null;
  }
  return null;
}

async function hashPassword(passcode: string): Promise<AdminCredentialRecord> {
  const saltBytes = crypto.getRandomValues(new Uint8Array(16));
  const enc = new TextEncoder();
  const baseKey = await crypto.subtle.importKey(
    'raw',
    enc.encode(passcode),
    'PBKDF2',
    false,
    ['deriveBits']
  );
  const derived = await crypto.subtle.deriveBits(
    {
      name: 'PBKDF2',
      salt: saltBytes,
      iterations: PBKDF2_ITERATIONS,
      hash: 'SHA-256',
    },
    baseKey,
    256
  );
  return {
    scheme: 'pbkdf2_sha256',
    salt: bytesToHex(saltBytes),
    hash: bytesToHex(new Uint8Array(derived)),
    createdAt: new Date().toISOString(),
  };
}

async function verifyPassword(
  passcode: string,
  cred: AdminCredentialRecord
): Promise<boolean> {
  const saltBytes = hexToBytes(cred.salt);
  const expectedBytes = hexToBytes(cred.hash);
  if (saltBytes.length === 0 || expectedBytes.length === 0) return false;
  const enc = new TextEncoder();
  const baseKey = await crypto.subtle.importKey(
    'raw',
    enc.encode(passcode),
    'PBKDF2',
    false,
    ['deriveBits']
  );
  const derived = await crypto.subtle.deriveBits(
    {
      name: 'PBKDF2',
      salt: saltBytes,
      iterations: PBKDF2_ITERATIONS,
      hash: 'SHA-256',
    },
    baseKey,
    expectedBytes.length * 8
  );
  return constantTimeEqual(new Uint8Array(derived), expectedBytes);
}

async function verifyEnvPasscode(
  candidate: string,
  configured: string
): Promise<boolean> {
  const enc = new TextEncoder();
  const [a, b] = await Promise.all([
    crypto.subtle.digest('SHA-256', enc.encode(candidate)),
    crypto.subtle.digest('SHA-256', enc.encode(configured)),
  ]);
  return constantTimeEqual(new Uint8Array(a), new Uint8Array(b));
}

async function getSigningSecretBytes(env: Env): Promise<Uint8Array<ArrayBuffer>> {
  const configured = env.SESSION_SECRET?.trim();
  if (configured && configured.length >= 16) {
    const digest = await crypto.subtle.digest(
      'SHA-256',
      new TextEncoder().encode(configured)
    );
    return new Uint8Array(digest);
  }
  const existing = await env.DB.prepare(
    `SELECT value_json FROM kv_config WHERE key = 'session_secret'`
  ).first<{ value_json: string }>();
  if (existing?.value_json) {
    try {
      const hex = JSON.parse(existing.value_json) as string;
      if (typeof hex === 'string' && hex.length >= 32) {
        return hexToBytes(hex);
      }
    } catch {
      // ignore malformed
    }
  }
  const freshHex = bytesToHex(crypto.getRandomValues(new Uint8Array(32)));
  await env.DB.prepare(
    `INSERT OR IGNORE INTO kv_config (key, value_json) VALUES ('session_secret', ?)`
  )
    .bind(JSON.stringify(freshHex))
    .run();
  const row = await env.DB.prepare(
    `SELECT value_json FROM kv_config WHERE key = 'session_secret'`
  ).first<{ value_json: string }>();
  const finalHex = row?.value_json ? (JSON.parse(row.value_json) as string) : freshHex;
  return hexToBytes(finalHex);
}

async function issueAdminToken(
  env: Env
): Promise<{ token: string; expiresAt: number }> {
  const expiresAt = Date.now() + TOKEN_TTL_MS;
  const payload = bytesToBase64Url(
    new TextEncoder().encode(
      JSON.stringify({ role: 'bakery-admin', exp: expiresAt })
    )
  );
  const secretBytes = await getSigningSecretBytes(env);
  const key = await crypto.subtle.importKey(
    'raw',
    secretBytes,
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign']
  );
  const sig = await crypto.subtle.sign(
    'HMAC',
    key,
    new TextEncoder().encode(payload)
  );
  return {
    token: `${payload}.${bytesToBase64Url(new Uint8Array(sig))}`,
    expiresAt,
  };
}

async function verifyAdminToken(token: string, env: Env): Promise<boolean> {
  const parts = token.split('.');
  if (parts.length !== 2) return false;
  const [payload, providedSig] = parts;
  if (!payload || !providedSig) return false;

  try {
    const secretBytes = await getSigningSecretBytes(env);
    const key = await crypto.subtle.importKey(
      'raw',
      secretBytes,
      { name: 'HMAC', hash: 'SHA-256' },
      false,
      ['verify']
    );
    const sigBytes = base64UrlToBytes(providedSig);
    const ok = await crypto.subtle.verify(
      'HMAC',
      key,
      sigBytes,
      new TextEncoder().encode(payload)
    );
    if (!ok) return false;

    const decoded = JSON.parse(
      new TextDecoder().decode(base64UrlToBytes(payload))
    ) as { role?: string; exp?: number };
    return (
      decoded.role === 'bakery-admin' &&
      typeof decoded.exp === 'number' &&
      decoded.exp > Date.now()
    );
  } catch {
    return false;
  }
}

async function authenticateAdmin(
  request: Request,
  env: Env
): Promise<Response | null> {
  const authHeader = request.headers.get('authorization');
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return jsonResponse({ error: 'Bakery Desk authentication required.' }, 401);
  }
  const token = authHeader.slice('Bearer '.length).trim();
  if (!(await verifyAdminToken(token, env))) {
    return jsonResponse(
      { error: 'Session expired or invalid. Please sign in again.' },
      401
    );
  }
  return null;
}

async function readKv<T>(db: D1Database, key: string): Promise<T | null> {
  const row = await db
    .prepare(`SELECT value_json FROM kv_config WHERE key = ?`)
    .bind(key)
    .first<{ value_json: string }>();
  if (!row?.value_json) return null;
  try {
    return JSON.parse(row.value_json) as T;
  } catch {
    return null;
  }
}

async function writeKv(
  db: D1Database,
  key: string,
  value: unknown
): Promise<void> {
  await db
    .prepare(
      `INSERT INTO kv_config (key, value_json) VALUES (?, ?)
       ON CONFLICT(key) DO UPDATE SET value_json = excluded.value_json`
    )
    .bind(key, JSON.stringify(value))
    .run();
}

async function getCustomProducts(db: D1Database): Promise<BakeryProduct[]> {
  const { results } = await db
    .prepare(`SELECT data_json FROM custom_products ORDER BY created_at DESC`)
    .all<{ data_json: string }>();
  const list: BakeryProduct[] = [];
  for (const row of results) {
    try {
      list.push(JSON.parse(row.data_json) as BakeryProduct);
    } catch {
      // skip malformed
    }
  }
  return list;
}

async function getProductOverrides(
  db: D1Database
): Promise<Record<string, ProductOverride>> {
  const { results } = await db
    .prepare(`SELECT product_id, data_json FROM product_overrides`)
    .all<{ product_id: string; data_json: string }>();
  const map: Record<string, ProductOverride> = {};
  for (const row of results) {
    try {
      map[row.product_id] = JSON.parse(row.data_json) as ProductOverride;
    } catch {
      // skip malformed
    }
  }
  return map;
}

async function getAllProducts(db: D1Database): Promise<BakeryProduct[]> {
  const [customProducts, overrides] = await Promise.all([
    getCustomProducts(db),
    getProductOverrides(db),
  ]);
  return [...customProducts, ...BAKERY_PRODUCTS].map((product) => {
    const override = overrides[product.id];
    if (!override) return product;
    return {
      ...product,
      price:
        typeof override.price === 'number' ? override.price : product.price,
      soldOut:
        typeof override.soldOut === 'boolean'
          ? override.soldOut
          : Boolean(product.soldOut),
      ovenTime:
        typeof override.ovenTime === 'string' && override.ovenTime
          ? override.ovenTime
          : product.ovenTime,
      featuredNote:
        override.featuredNote !== undefined
          ? override.featuredNote || undefined
          : product.featuredNote,
    };
  });
}

async function getResolvedSiteSettings(
  db: D1Database
): Promise<BakerySiteSettings> {
  const saved = (await readKv<Partial<BakerySiteSettings>>(db, 'site_settings')) || {};
  return {
    announcement:
      typeof saved.announcement === 'string' && saved.announcement.trim()
        ? saved.announcement
        : DEFAULT_SITE_SETTINGS.announcement,
    hoursShort:
      typeof saved.hoursShort === 'string' && saved.hoursShort.trim()
        ? saved.hoursShort
        : DEFAULT_SITE_SETTINGS.hoursShort,
    phoneDisplay:
      typeof saved.phoneDisplay === 'string' && saved.phoneDisplay.trim()
        ? saved.phoneDisplay
        : DEFAULT_SITE_SETTINGS.phoneDisplay,
    email:
      typeof saved.email === 'string' && saved.email.trim()
        ? saved.email
        : DEFAULT_SITE_SETTINGS.email,
    addressLine1:
      typeof saved.addressLine1 === 'string' && saved.addressLine1.trim()
        ? saved.addressLine1
        : DEFAULT_SITE_SETTINGS.addressLine1,
    addressLine2:
      typeof saved.addressLine2 === 'string' && saved.addressLine2.trim()
        ? saved.addressLine2
        : DEFAULT_SITE_SETTINGS.addressLine2,
    acceptingOrders:
      typeof saved.acceptingOrders === 'boolean'
        ? saved.acceptingOrders
        : DEFAULT_SITE_SETTINGS.acceptingOrders,
  };
}

interface OrderRow {
  inquiry_ref: string;
  customer_name: string;
  email: string;
  phone: string;
  fulfillment_type: string;
  delivery_address: string | null;
  pickup_date: string;
  pickup_window: string;
  notes: string;
  items_json: string;
  estimated_total: number;
  status: string;
  created_at: string;
  updated_at: string;
}

function mapOrderRow(row: OrderRow): OrderInquiryPayload {
  let items: OrderLineSummary[] = [];
  try {
    items = JSON.parse(row.items_json) as OrderLineSummary[];
  } catch {
    items = [];
  }
  return {
    inquiryRef: row.inquiry_ref,
    customerName: row.customer_name,
    email: row.email,
    phone: row.phone,
    fulfillmentType: row.fulfillment_type === 'delivery' ? 'delivery' : 'pickup',
    ...(row.delivery_address ? { deliveryAddress: row.delivery_address } : {}),
    pickupDate: row.pickup_date,
    pickupWindow: row.pickup_window,
    notes: row.notes || '',
    items,
    estimatedTotal: Number(row.estimated_total),
    status: row.status as OrderStatus,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

interface InquiryRow {
  id: string;
  name: string;
  email: string;
  phone: string;
  topic: string;
  event_date: string;
  message: string;
  cake_config_json: string | null;
  status: string;
  created_at: string;
}

function mapInquiryRow(row: InquiryRow): ContactInquiryRecord {
  let cakeConfig: CakeConfigSummary | undefined;
  if (row.cake_config_json) {
    try {
      cakeConfig = JSON.parse(row.cake_config_json) as CakeConfigSummary;
    } catch {
      cakeConfig = undefined;
    }
  }
  return {
    id: row.id,
    name: row.name,
    email: row.email,
    phone: row.phone,
    topic: row.topic as ContactTopic,
    eventDate: row.event_date,
    message: row.message,
    cakeConfig,
    status: row.status as InquiryStatus,
    createdAt: row.created_at,
  };
}

async function nextCounter(
  db: D1Database,
  name: 'nextOrderNum' | 'nextInquiryNum'
): Promise<number> {
  const row = await db
    .prepare(
      `UPDATE counters SET val = val + 1 WHERE name = ? RETURNING val - 1 AS current_val`
    )
    .bind(name)
    .first<{ current_val: number }>();
  if (row && typeof row.current_val === 'number') {
    return row.current_val;
  }
  return Date.now() % 100000;
}

function checkChatRateLimit(ip: string): boolean {
  const now = Date.now();
  const key = ip || 'unknown';
  const entry = chatRateBuckets.get(key);
  if (!entry || entry.resetAt <= now) {
    chatRateBuckets.set(key, { count: 1, resetAt: now + CHAT_RATE_WINDOW_MS });
    return true;
  }
  if (entry.count >= CHAT_RATE_MAX) {
    return false;
  }
  entry.count += 1;
  return true;
}

function buildBakeryConciergeInstruction(
  products: BakeryProduct[],
  settings: BakerySiteSettings
): string {
  const catalogLines = products
    .map((p) => {
      const status = p.soldOut ? 'SOLD OUT TODAY' : 'Available today';
      const diet = p.nutFree ? 'Nut-Free' : 'Contains/May contain nuts';
      return `- ${p.name} (${p.category}): $${p.price.toFixed(2)} per ${p.unit} | Oven batch: ${p.ovenTime} | ${status} | ${diet} | Allergens: ${p.allergens} | ${p.description}`;
    })
    .join('\n');

  const scheduleLines = DAILY_OVEN_SCHEDULE.map(
    (s) => `- ${s.time}: ${s.title} (${s.detail})`
  ).join('\n');

  return `You are the warm, knowledgeable bakery concierge for THE GOLDEN CRUMB (Artisan Bakery & Patisserie).
Help guests with menu recommendations, dietary & nut-free options, oven bake timings, custom celebration cakes, pickup or local delivery scheduling, and store hours/location.

COMMUNICATION RULES:
- Reply naturally in the same language the guest uses (e.g., English or Roman Urdu/Urdu if they write in it).
- Keep answers crisp, helpful, and easy to skim (2 to 4 concise sentences, or short plain-text bullet lines when listing 2–4 items).
- Use ONLY the live bakery facts provided below. Never invent menu items, prices, or discounts.
- If an item is marked "SOLD OUT TODAY", proactively inform the guest and suggest an available alternative from the menu.
- If online pickup/delivery orders are currently PAUSED, let the guest know clearly and share our bakery phone number for urgent inquiries.
- For checking an existing order's live status, tell the guest to click the "Bag" icon at the top right and open the "Track Order" tab with their #GC-XXXX reference code.

LIVE STOREFRONT DETAILS:
- Address: ${settings.addressLine1}, ${settings.addressLine2}
- Phone: ${settings.phoneDisplay}
- Email: ${settings.email}
- Hours: ${settings.hoursShort} (Monday: Closed for starter rest)
- Fulfillment: Bakery Pickup & Local Delivery available at checkout
- Online Orders Intake: ${settings.acceptingOrders ? 'OPEN' : 'CURRENTLY PAUSED'}
- Current Announcement: ${settings.announcement}

DAILY OVEN SCHEDULE:
${scheduleLines}

CUSTOM CELEBRATION CAKES (48-hour minimum advance notice required):
- 6" Petite (serves 8–10): $68
- 8" Classic (serves 14–18): $96
- Two-Tier (serves 30–40): $165
- Flavors: Vanilla Bean & Fresh Raspberry, Almond Olive Oil & Lemon Curd, Dark Chocolate & Roasted Hazelnut
- Finishes: Ivory Swiss Meringue Buttercream, Whipped Chantilly & Seasonal Berries
- Direct guests to the Contact page ("Order Custom Cake") to submit their cake configuration.

LIVE BAKERY MENU CATALOG:
${catalogLines}`;
}

async function handleApiRequest(
  request: Request,
  env: Env,
  pathname: string
): Promise<Response> {
  const method = request.method.toUpperCase();

  // Serve validated uploaded images stored in D1
  if (method === 'GET' && pathname.startsWith('/uploads/')) {
    const filename = sanitizeString(
      decodeURIComponent(pathname.slice('/uploads/'.length)),
      64
    );
    if (!/^img-[a-f0-9]{16}\.(jpg|png|webp)$/.test(filename)) {
      return new Response(null, { status: 404 });
    }
    const row = await env.DB.prepare(
      `SELECT content_type, data_base64 FROM bakery_uploads WHERE filename = ?`
    )
      .bind(filename)
      .first<{ content_type: string; data_base64: string }>();
    if (!row) {
      return new Response(null, { status: 404 });
    }
    const binary = base64ToBytes(row.data_base64);
    return new Response(binary, {
      status: 200,
      headers: {
        'Content-Type': row.content_type,
        'Cache-Control': 'public, max-age=31536000, immutable',
      },
    });
  }

  if (method === 'GET' && pathname === '/api/health') {
    return jsonResponse({
      ok: true,
      service: 'the-golden-crumb',
      runtime: 'cloudflare-workers',
    });
  }

  if (method === 'GET' && pathname === '/api/products') {
    const [products, settings] = await Promise.all([
      getAllProducts(env.DB),
      getResolvedSiteSettings(env.DB),
    ]);
    return jsonResponse({
      products,
      ovenSchedule: DAILY_OVEN_SCHEDULE,
      settings,
    });
  }

  if (method === 'POST' && pathname === '/api/orders') {
    const parsedBody = await readJsonBody(request, 100_000);
    if (!parsedBody.ok) {
      return jsonResponse({ error: parsedBody.error }, parsedBody.status);
    }
    const body = parsedBody.data;
    const customerName = sanitizeString(body.customerName, 100);
    const email = sanitizeString(body.email, 140);
    const phone = sanitizeString(body.phone, 40);
    const fulfillmentType =
      body.fulfillmentType === 'delivery' ? 'delivery' : 'pickup';
    const deliveryAddress =
      fulfillmentType === 'delivery'
        ? sanitizeString(body.deliveryAddress, 240)
        : '';
    const pickupDate = sanitizeString(body.pickupDate, 20);
    const pickupWindow = sanitizeString(body.pickupWindow, 60);
    const notes = sanitizeString(body.notes, 500);
    const rawItems = Array.isArray(body.items) ? body.items : [];

    if (
      !customerName ||
      !EMAIL_PATTERN.test(email) ||
      !phone ||
      !/^\d{4}-\d{2}-\d{2}$/.test(pickupDate) ||
      !pickupWindow
    ) {
      return jsonResponse(
        {
          error:
            'Please provide a valid name, email, phone number, date, and time window.',
        },
        400
      );
    }

    if (fulfillmentType === 'delivery' && deliveryAddress.length < 8) {
      return jsonResponse(
        { error: 'Please enter a complete street delivery address.' },
        400
      );
    }

    if (rawItems.length === 0 || rawItems.length > 40) {
      return jsonResponse(
        { error: 'Your order must include at least one item.' },
        400
      );
    }

    const [settings, catalogSnapshot] = await Promise.all([
      getResolvedSiteSettings(env.DB),
      getAllProducts(env.DB),
    ]);

    if (!settings.acceptingOrders) {
      return jsonResponse(
        {
          error:
            'Online order requests are temporarily paused while the counter catches up. Please call the bakery desk directly.',
        },
        503
      );
    }

    const lineItems: OrderLineSummary[] = [];
    const unavailableIds: string[] = [];

    for (const entry of rawItems) {
      if (!entry || typeof entry !== 'object') {
        return jsonResponse({ error: 'Invalid item format in order request.' }, 400);
      }
      const record = entry as Record<string, unknown>;
      const productId = sanitizeString(record.productId, 80);
      const qty = Number(record.quantity);
      const product = catalogSnapshot.find((p) => p.id === productId);
      if (!product) {
        if (productId) unavailableIds.push(productId);
        continue;
      }
      if (!Number.isInteger(qty) || qty < 1 || qty > 48) {
        return jsonResponse(
          { error: `Quantity for ${product.name} must be between 1 and 48.` },
          400
        );
      }
      if (product.soldOut) {
        return jsonResponse(
          {
            error: `${product.name} is currently marked sold out for today.`,
            unavailableProductIds: [product.id],
          },
          400
        );
      }
      const lineTotal = Number((product.price * qty).toFixed(2));
      lineItems.push({
        productId: product.id,
        name: product.name,
        unit: product.unit,
        unitPrice: product.price,
        quantity: qty,
        lineTotal,
      });
    }

    if (unavailableIds.length > 0 || lineItems.length === 0) {
      return jsonResponse(
        {
          error:
            'Some items in your bag were updated or removed from the menu. They have been cleared — please review your bag and try again.',
          unavailableProductIds: unavailableIds,
        },
        400
      );
    }

    const estimatedTotal = Number(
      lineItems.reduce((sum, item) => sum + item.lineTotal, 0).toFixed(2)
    );
    const num = await nextCounter(env.DB, 'nextOrderNum');
    const ref = `GC-${num}`;
    const now = new Date().toISOString();

    await env.DB.prepare(
      `INSERT INTO orders (
        inquiry_ref, customer_name, email, phone, fulfillment_type, delivery_address,
        pickup_date, pickup_window, notes, items_json, estimated_total, status, created_at, updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
    )
      .bind(
        ref,
        customerName,
        email,
        phone,
        fulfillmentType,
        deliveryAddress || null,
        pickupDate,
        pickupWindow,
        notes,
        JSON.stringify(lineItems),
        estimatedTotal,
        'Pending Confirmation',
        now,
        now
      )
      .run();

    return jsonResponse(
      {
        order: {
          inquiryRef: ref,
          customerName,
          fulfillmentType,
          pickupDate,
          pickupWindow,
          notes,
          items: lineItems,
          estimatedTotal,
          status: 'Pending Confirmation',
          createdAt: now,
        },
      },
      201
    );
  }

  if (method === 'GET' && pathname.startsWith('/api/orders/')) {
    const rawRef = decodeURIComponent(pathname.slice('/api/orders/'.length));
    const ref = sanitizeString(rawRef, 24).toUpperCase();
    if (!/^GC-\d{4,8}$/.test(ref)) {
      return jsonResponse(
        { error: 'Enter a valid reference like GC-1001.' },
        400
      );
    }
    const row = await env.DB.prepare(
      `SELECT * FROM orders WHERE inquiry_ref = ?`
    )
      .bind(ref)
      .first<OrderRow>();
    if (!row) {
      return jsonResponse({ error: `No order found for ${ref}.` }, 404);
    }
    const match = mapOrderRow(row);
    return jsonResponse({
      order: {
        inquiryRef: match.inquiryRef,
        firstName: match.customerName.split(/\s+/)[0] || 'Guest',
        fulfillmentType: match.fulfillmentType || 'pickup',
        pickupDate: match.pickupDate,
        pickupWindow: match.pickupWindow,
        items: match.items,
        estimatedTotal: match.estimatedTotal,
        status: match.status,
        createdAt: match.createdAt,
        updatedAt: match.updatedAt,
      },
    });
  }

  if (method === 'POST' && pathname === '/api/inquiries') {
    const parsedBody = await readJsonBody(request, 100_000);
    if (!parsedBody.ok) {
      return jsonResponse({ error: parsedBody.error }, parsedBody.status);
    }
    const body = parsedBody.data;
    const name = sanitizeString(body.name, 100);
    const email = sanitizeString(body.email, 140);
    const phone = sanitizeString(body.phone, 40);
    const topicRaw = sanitizeString(body.topic, 80);
    const eventDate = sanitizeString(body.eventDate, 20);
    const message = sanitizeString(body.message, 1500);

    if (!name || !EMAIL_PATTERN.test(email)) {
      return jsonResponse(
        { error: 'Please provide your name and a valid email address.' },
        400
      );
    }
    if (!ALLOWED_TOPICS.includes(topicRaw as ContactTopic)) {
      return jsonResponse({ error: 'Please choose a valid inquiry topic.' }, 400);
    }
    const topic = topicRaw as ContactTopic;

    let cakeConfig: CakeConfigSummary | undefined;
    if (topic === 'Custom Celebration Cake') {
      if (!/^\d{4}-\d{2}-\d{2}$/.test(eventDate)) {
        return jsonResponse(
          { error: 'Please select a valid celebration pickup date.' },
          400
        );
      }
      const rawCake =
        body.cakeConfig && typeof body.cakeConfig === 'object'
          ? (body.cakeConfig as Record<string, unknown>)
          : null;
      const sizeId = sanitizeString(
        rawCake?.sizeId,
        20
      ) as CakeConfigSummary['sizeId'];
      const sizeSpec = CANONICAL_CAKE_SIZES[sizeId];
      if (!sizeSpec) {
        return jsonResponse({ error: 'Invalid cake size selected.' }, 400);
      }
      cakeConfig = {
        sizeId,
        sizeLabel: sizeSpec.label,
        serves: sizeSpec.serves,
        estimatedPrice: sizeSpec.price,
        flavor:
          sanitizeString(rawCake?.flavor, 80) ||
          'Vanilla Bean & Fresh Raspberry',
        finish:
          sanitizeString(rawCake?.finish, 80) ||
          'Ivory Swiss Meringue Buttercream',
        inscription: sanitizeString(rawCake?.inscription, 60),
      };
    } else if (!message) {
      return jsonResponse(
        { error: 'Please include details for your inquiry.' },
        400
      );
    }

    const num = await nextCounter(env.DB, 'nextInquiryNum');
    const id = `INQ-${num}`;
    const now = new Date().toISOString();

    await env.DB.prepare(
      `INSERT INTO inquiries (
        id, name, email, phone, topic, event_date, message, cake_config_json, status, created_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
    )
      .bind(
        id,
        name,
        email,
        phone,
        topic,
        eventDate,
        message,
        cakeConfig ? JSON.stringify(cakeConfig) : null,
        'New',
        now
      )
      .run();

    return jsonResponse(
      {
        inquiry: {
          id,
          topic,
          status: 'New',
          cakeConfig,
          createdAt: now,
        },
      },
      201
    );
  }

  if (method === 'POST' && pathname === '/api/newsletter') {
    const parsedBody = await readJsonBody(request, 100_000);
    if (!parsedBody.ok) {
      return jsonResponse({ error: parsedBody.error }, parsedBody.status);
    }
    const email = sanitizeString(parsedBody.data.email, 140).toLowerCase();
    if (!EMAIL_PATTERN.test(email)) {
      return jsonResponse({ error: 'Please enter a valid email address.' }, 400);
    }
    const existing = await env.DB.prepare(
      `SELECT email FROM newsletter WHERE email = ?`
    )
      .bind(email)
      .first<{ email: string }>();
    if (existing) {
      return jsonResponse({ subscribed: true, alreadySubscribed: true }, 201);
    }
    await env.DB.prepare(
      `INSERT OR IGNORE INTO newsletter (email, subscribed_at) VALUES (?, ?)`
    )
      .bind(email, new Date().toISOString())
      .run();
    return jsonResponse({ subscribed: true, alreadySubscribed: false }, 201);
  }

  if (method === 'POST' && pathname === '/api/chat') {
    const clientIp =
      request.headers.get('cf-connecting-ip') ||
      request.headers.get('x-forwarded-for')?.split(',')[0]?.trim() ||
      'unknown';

    if (!checkChatRateLimit(clientIp)) {
      return jsonResponse(
        {
          error:
            'You have sent quite a few messages quickly. Please wait a couple of minutes before asking again.',
        },
        429
      );
    }

    const apiKey = env.GEMINI_API_KEY?.trim();
    if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
      return jsonResponse(
        {
          error:
            'Bakery chat is currently unavailable because the Gemini API key is not configured on the server.',
        },
        503
      );
    }

    const parsedBody = await readJsonBody(request, 100_000);
    if (!parsedBody.ok) {
      return jsonResponse({ error: parsedBody.error }, parsedBody.status);
    }
    const body = parsedBody.data;
    const message = sanitizeString(body.message, 800);
    if (!message) {
      return jsonResponse({ error: 'Please type a question before sending.' }, 400);
    }

    const rawHistory = Array.isArray(body.history) ? body.history : [];
    const safeHistory = rawHistory
      .slice(-12)
      .filter((entry): entry is { role: 'user' | 'model'; text: string } => {
        if (!entry || typeof entry !== 'object') return false;
        const rec = entry as Record<string, unknown>;
        return (
          (rec.role === 'user' || rec.role === 'model') &&
          typeof rec.text === 'string' &&
          rec.text.trim().length > 0
        );
      })
      .map((entry) => ({
        role: entry.role,
        parts: [{ text: sanitizeString(entry.text, 800) }],
      }));

    try {
      const [products, settings] = await Promise.all([
        getAllProducts(env.DB),
        getResolvedSiteSettings(env.DB),
      ]);
      const ai = new GoogleGenAI({ apiKey });
      const model = env.GEMINI_MODEL?.trim() || 'gemini-4-hydrogen';
      const chat = ai.chats.create({
        model,
        config: {
          systemInstruction: buildBakeryConciergeInstruction(products, settings),
          thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
        },
        history: safeHistory,
      });

      let reply = '';
      let lastErr: unknown;
      for (let attempt = 0; attempt < 3; attempt++) {
        try {
          const response = await chat.sendMessage({ message });
          reply = response.text?.trim() || '';
          lastErr = undefined;
          break;
        } catch (err: unknown) {
          lastErr = err;
          const msg = err instanceof Error ? err.message : String(err);
          const status =
            err && typeof err === 'object' && 'status' in err
              ? Number((err as { status?: unknown }).status)
              : undefined;
          const isTransient =
            status === 503 ||
            status === 429 ||
            msg.includes('"code":503') ||
            msg.includes('UNAVAILABLE');
          if (!isTransient || attempt === 2) {
            throw err;
          }
          await new Promise((r) => setTimeout(r, 450 * (attempt + 1)));
        }
      }
      if (lastErr) throw lastErr;
      if (!reply) {
        return jsonResponse(
          {
            error:
              'Our baker assistant did not return a reply. Please try asking again.',
          },
          502
        );
      }
      return jsonResponse({ reply });
    } catch (err: unknown) {
      const errMsg = err instanceof Error ? err.message : String(err);
      const errStatus =
        err && typeof err === 'object' && 'status' in err
          ? Number((err as { status?: unknown }).status)
          : undefined;
      const lower = errMsg.toLowerCase();
      if (
        errStatus === 400 ||
        errStatus === 403 ||
        lower.includes('api_key_invalid') ||
        lower.includes('permission_denied') ||
        lower.includes('api key')
      ) {
        return jsonResponse(
          {
            code: 'API_KEY_ERROR',
            error:
              'Please verify your server Gemini API key configuration so the bakery assistant can reply.',
          },
          502
        );
      }
      if (
        errStatus === 429 ||
        errStatus === 503 ||
        lower.includes('resource_exhausted') ||
        lower.includes('unavailable') ||
        lower.includes('429')
      ) {
        return jsonResponse(
          {
            code: 'TEMPORARILY_BUSY',
            error:
              'Our bakery assistant is experiencing brief high demand right now. Please try again in a few seconds.',
          },
          503
        );
      }
      return jsonResponse(
        {
          code: 'UPSTREAM_ERROR',
          error:
            'Unable to reach the bakery assistant right now. Please try again in a moment.',
        },
        502
      );
    }
  }

  // Admin Status & Auth
  if (method === 'GET' && pathname === '/api/admin/status') {
    const envPasscode = env.BAKERY_ADMIN_PASSCODE?.trim() ?? '';
    const cred = await readKv<AdminCredentialRecord>(env.DB, 'admin_credential');
    return jsonResponse({
      envManaged: envPasscode.length > 0,
      configured: envPasscode.length > 0 || cred !== null,
    });
  }

  if (method === 'POST' && pathname === '/api/admin/bootstrap') {
    const envPasscode = env.BAKERY_ADMIN_PASSCODE?.trim() ?? '';
    if (envPasscode.length > 0) {
      return jsonResponse(
        { error: 'Bakery Desk passcode is already configured via server environment.' },
        403
      );
    }
    const parsedBody = await readJsonBody(request, 100_000);
    if (!parsedBody.ok) {
      return jsonResponse({ error: parsedBody.error }, parsedBody.status);
    }
    const passcode = sanitizeString(parsedBody.data.passcode, 128);
    if (passcode.length < 8) {
      return jsonResponse(
        { error: 'Choose a Bakery Desk passcode with at least 8 characters.' },
        400
      );
    }

    const cred = await hashPassword(passcode);
    const inserted = await env.DB.prepare(
      `INSERT OR IGNORE INTO kv_config (key, value_json) VALUES ('admin_credential', ?) RETURNING key`
    )
      .bind(JSON.stringify(cred))
      .first<{ key: string }>();

    if (!inserted) {
      return jsonResponse(
        {
          error:
            'Bakery Desk passcode has already been claimed. Please sign in.',
        },
        409
      );
    }

    return jsonResponse(await issueAdminToken(env), 201);
  }

  if (method === 'POST' && pathname === '/api/admin/login') {
    const parsedBody = await readJsonBody(request, 100_000);
    if (!parsedBody.ok) {
      return jsonResponse({ error: parsedBody.error }, parsedBody.status);
    }
    const passcode = sanitizeString(parsedBody.data.passcode, 128);
    if (!passcode) {
      return jsonResponse(
        { error: 'Please enter your Bakery Desk passcode.' },
        400
      );
    }

    const envPasscode = env.BAKERY_ADMIN_PASSCODE?.trim() ?? '';
    if (envPasscode.length > 0) {
      if (!(await verifyEnvPasscode(passcode, envPasscode))) {
        return jsonResponse({ error: 'Invalid Bakery Desk passcode.' }, 401);
      }
      return jsonResponse(await issueAdminToken(env));
    }

    const cred = await readKv<AdminCredentialRecord>(env.DB, 'admin_credential');
    if (!cred) {
      return jsonResponse(
        { error: 'No Bakery Desk passcode set yet. Complete initial setup first.' },
        400
      );
    }
    if (!(await verifyPassword(passcode, cred))) {
      return jsonResponse({ error: 'Invalid Bakery Desk passcode.' }, 401);
    }
    return jsonResponse(await issueAdminToken(env));
  }

  if (method === 'POST' && pathname === '/api/admin/passcode-change') {
    const envPasscode = env.BAKERY_ADMIN_PASSCODE?.trim() ?? '';
    if (envPasscode.length > 0) {
      return jsonResponse(
        {
          envManaged: true,
          error:
            'Your portal uses BAKERY_ADMIN_PASSCODE from Cloudflare Secrets. Update that secret to change your passcode.',
        },
        409
      );
    }
    const parsedBody = await readJsonBody(request, 100_000);
    if (!parsedBody.ok) {
      return jsonResponse({ error: parsedBody.error }, parsedBody.status);
    }
    const currentPasscode = sanitizeString(parsedBody.data.currentPasscode, 128);
    const newPasscode = sanitizeString(parsedBody.data.newPasscode, 128);
    if (!currentPasscode) {
      return jsonResponse({ error: 'Please enter your current passcode.' }, 400);
    }
    if (newPasscode.length < 8) {
      return jsonResponse(
        { error: 'New passcode must be at least 8 characters long.' },
        400
      );
    }

    const cred = await readKv<AdminCredentialRecord>(env.DB, 'admin_credential');
    if (!cred) {
      return jsonResponse(
        { error: 'No in-app passcode configured yet. Complete initial setup first.' },
        400
      );
    }
    if (!(await verifyPassword(currentPasscode, cred))) {
      return jsonResponse({ error: 'Current passcode is incorrect.' }, 401);
    }

    await writeKv(env.DB, 'admin_credential', await hashPassword(newPasscode));
    return jsonResponse(await issueAdminToken(env));
  }

  if (method === 'POST' && pathname === '/api/admin/passcode') {
    const authErr = await authenticateAdmin(request, env);
    if (authErr) return authErr;

    const envPasscode = env.BAKERY_ADMIN_PASSCODE?.trim() ?? '';
    if (envPasscode.length > 0) {
      return jsonResponse(
        {
          envManaged: true,
          error: 'Passcode is managed via BAKERY_ADMIN_PASSCODE in Cloudflare Secrets.',
        },
        409
      );
    }
    const parsedBody = await readJsonBody(request, 100_000);
    if (!parsedBody.ok) {
      return jsonResponse({ error: parsedBody.error }, parsedBody.status);
    }
    const currentPasscode = sanitizeString(parsedBody.data.currentPasscode, 128);
    const newPasscode = sanitizeString(parsedBody.data.newPasscode, 128);
    if (!currentPasscode || newPasscode.length < 8) {
      return jsonResponse(
        {
          error:
            'Enter your current passcode and a new passcode of at least 8 characters.',
        },
        400
      );
    }

    const cred = await readKv<AdminCredentialRecord>(env.DB, 'admin_credential');
    if (!cred || !(await verifyPassword(currentPasscode, cred))) {
      return jsonResponse({ error: 'Current passcode is incorrect.' }, 401);
    }

    await writeKv(env.DB, 'admin_credential', await hashPassword(newPasscode));
    return jsonResponse({ updated: true, ...(await issueAdminToken(env)) });
  }

  // Protected Admin Routes
  if (method === 'POST' && pathname === '/api/admin/upload-image') {
    const authErr = await authenticateAdmin(request, env);
    if (authErr) return authErr;

    const parsedBody = await readJsonBody(request, 4_200_000);
    if (!parsedBody.ok) {
      return jsonResponse({ error: parsedBody.error }, parsedBody.status);
    }
    const dataUrl =
      typeof parsedBody.data.dataUrl === 'string'
        ? parsedBody.data.dataUrl.trim()
        : '';
    const match = /^data:image\/(jpeg|jpg|png|webp);base64,([A-Za-z0-9+/=]+)$/.exec(
      dataUrl
    );
    if (!match) {
      return jsonResponse(
        { error: 'Please upload a valid JPG, PNG, or WebP image file.' },
        400
      );
    }
    const bytes = base64ToBytes(match[2]);
    if (bytes.length === 0 || bytes.length > 3 * 1024 * 1024) {
      return jsonResponse({ error: 'Uploaded image must be under 3 MB.' }, 400);
    }
    const detected = detectImageType(bytes);
    if (!detected) {
      return jsonResponse(
        {
          error:
            'Unsupported image format. Please choose a JPG, PNG, or WebP file.',
        },
        400
      );
    }
    const filename = `img-${bytesToHex(crypto.getRandomValues(new Uint8Array(8)))}.${detected.ext}`;
    await env.DB.prepare(
      `INSERT INTO bakery_uploads (filename, content_type, data_base64, created_at) VALUES (?, ?, ?, ?)`
    )
      .bind(filename, detected.mime, match[2], new Date().toISOString())
      .run();

    return jsonResponse({ imageUrl: `/uploads/${filename}` }, 201);
  }

  if (method === 'GET' && pathname === '/api/admin/dashboard') {
    const authErr = await authenticateAdmin(request, env);
    if (authErr) return authErr;

    const [ordersRes, inquiriesRes, newsletterRes, customProducts, products, settings] =
      await Promise.all([
        env.DB.prepare(`SELECT * FROM orders ORDER BY created_at DESC`).all<OrderRow>(),
        env.DB.prepare(
          `SELECT * FROM inquiries ORDER BY created_at DESC`
        ).all<InquiryRow>(),
        env.DB.prepare(
          `SELECT email, subscribed_at FROM newsletter ORDER BY subscribed_at DESC`
        ).all<{ email: string; subscribed_at: string }>(),
        getCustomProducts(env.DB),
        getAllProducts(env.DB),
        getResolvedSiteSettings(env.DB),
      ]);

    const orders: OrderInquiryPayload[] = ordersRes.results.map(mapOrderRow);
    const inquiries: ContactInquiryRecord[] =
      inquiriesRes.results.map(mapInquiryRow);
    const newsletter: NewsletterSubscriber[] = newsletterRes.results.map((r) => ({
      email: r.email,
      subscribedAt: r.subscribed_at,
    }));

    return jsonResponse({
      orders,
      inquiries,
      newsletter,
      customProducts,
      products,
      settings,
    });
  }

  if (method === 'POST' && pathname === '/api/admin/products') {
    const authErr = await authenticateAdmin(request, env);
    if (authErr) return authErr;

    const parsedBody = await readJsonBody(request, 100_000);
    if (!parsedBody.ok) {
      return jsonResponse({ error: parsedBody.error }, parsedBody.status);
    }
    const body = parsedBody.data;
    const name = sanitizeString(body.name, 90);
    const categoryRaw = sanitizeString(body.category, 60);
    const priceNum = Number(body.price);
    const unit = sanitizeString(body.unit, 50) || 'Single item';
    const description = sanitizeString(body.description, 400);
    const tastingNotes =
      sanitizeString(body.tastingNotes, 300) ||
      description ||
      'Handcrafted fresh in small morning batches.';
    const ovenTime = sanitizeString(body.ovenTime, 40) || '8:30 AM';
    const allergens = sanitizeString(body.allergens, 120) || 'Wheat, Dairy';
    const featuredNote = sanitizeString(body.featuredNote, 40);
    const nutFree = Boolean(body.nutFree);
    const isSignature = Boolean(body.isSignature);
    const safeImage = resolveSafeProductImage(body.image);

    if (!name || name.length < 2) {
      return jsonResponse({ error: 'Please enter a valid item name.' }, 400);
    }
    if (
      !ALLOWED_PRODUCT_CATEGORIES.includes(
        categoryRaw as Exclude<ProductCategory, 'All'>
      )
    ) {
      return jsonResponse(
        { error: 'Please choose a valid bakery category.' },
        400
      );
    }
    if (!Number.isFinite(priceNum) || priceNum < 0.5 || priceNum > 2500) {
      return jsonResponse(
        { error: 'Please enter a valid price between $0.50 and $2,500.' },
        400
      );
    }
    if (!description || description.length < 8) {
      return jsonResponse(
        { error: 'Please provide a brief description for this menu item.' },
        400
      );
    }
    if (!safeImage) {
      return jsonResponse(
        {
          error:
            'Image must be selected from the gallery or use a valid https:// URL.',
        },
        400
      );
    }

    const slugBase = name
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/(^-|-$)/g, '')
      .slice(0, 40);
    const uniqueSuffix = bytesToHex(crypto.getRandomValues(new Uint8Array(3)));
    const id = `custom-${slugBase || 'item'}-${uniqueSuffix}`;

    const newProduct: BakeryProduct = {
      id,
      name,
      category: categoryRaw as Exclude<ProductCategory, 'All'>,
      price: Number(priceNum.toFixed(2)),
      unit,
      description,
      tastingNotes,
      ovenTime,
      allergens,
      nutFree,
      isSignature,
      isCustom: true,
      image: safeImage,
      imageAlt: `${name} freshly baked at The Golden Crumb`,
      featuredNote: featuredNote || undefined,
    };

    await env.DB.prepare(
      `INSERT INTO custom_products (id, data_json, created_at) VALUES (?, ?, ?)`
    )
      .bind(id, JSON.stringify(newProduct), new Date().toISOString())
      .run();

    const customProducts = await getCustomProducts(env.DB);
    return jsonResponse({ product: newProduct, customProducts }, 201);
  }

  if (method === 'DELETE' && pathname.startsWith('/api/admin/products/')) {
    const authErr = await authenticateAdmin(request, env);
    if (authErr) return authErr;

    const id = sanitizeString(
      decodeURIComponent(pathname.slice('/api/admin/products/'.length)),
      90
    );
    if (!id.startsWith('custom-')) {
      return jsonResponse(
        { error: 'Only custom added items can be removed.' },
        400
      );
    }
    const del = await env.DB.prepare(
      `DELETE FROM custom_products WHERE id = ?`
    )
      .bind(id)
      .run();
    if (!del.meta?.changes) {
      return jsonResponse({ error: 'Custom menu item not found.' }, 404);
    }
    const customProducts = await getCustomProducts(env.DB);
    return jsonResponse({ customProducts });
  }

  if (method === 'PATCH' && pathname.startsWith('/api/admin/products/')) {
    const authErr = await authenticateAdmin(request, env);
    if (authErr) return authErr;

    const id = sanitizeString(
      decodeURIComponent(pathname.slice('/api/admin/products/'.length)),
      90
    );
    const parsedBody = await readJsonBody(request, 100_000);
    if (!parsedBody.ok) {
      return jsonResponse({ error: parsedBody.error }, parsedBody.status);
    }
    const body = parsedBody.data;

    const priceNum = body.price !== undefined ? Number(body.price) : undefined;
    if (
      priceNum !== undefined &&
      (!Number.isFinite(priceNum) || priceNum < 0.5 || priceNum > 2500)
    ) {
      return jsonResponse(
        { error: 'Please enter a valid price between $0.50 and $2,500.' },
        400
      );
    }

    const safeImage =
      body.image !== undefined ? resolveSafeProductImage(body.image) : undefined;
    if (body.image !== undefined && !safeImage) {
      return jsonResponse(
        {
          error:
            'Image must be uploaded, selected from the gallery, or use a valid https:// URL.',
        },
        400
      );
    }

    const categoryRaw =
      body.category !== undefined ? sanitizeString(body.category, 60) : undefined;
    if (
      categoryRaw !== undefined &&
      !ALLOWED_PRODUCT_CATEGORIES.includes(
        categoryRaw as Exclude<ProductCategory, 'All'>
      )
    ) {
      return jsonResponse(
        { error: 'Please choose a valid bakery category.' },
        400
      );
    }

    const existingCustom = await env.DB.prepare(
      `SELECT data_json FROM custom_products WHERE id = ?`
    )
      .bind(id)
      .first<{ data_json: string }>();

    if (existingCustom?.data_json) {
      const current = JSON.parse(existingCustom.data_json) as BakeryProduct;
      const updatedName =
        body.name !== undefined
          ? sanitizeString(body.name, 90) || current.name
          : current.name;
      const updatedDesc =
        body.description !== undefined
          ? sanitizeString(body.description, 400) || current.description
          : current.description;
      const updated: BakeryProduct = {
        ...current,
        name: updatedName,
        category:
          (categoryRaw as Exclude<ProductCategory, 'All'>) ?? current.category,
        price:
          priceNum !== undefined ? Number(priceNum.toFixed(2)) : current.price,
        unit:
          body.unit !== undefined
            ? sanitizeString(body.unit, 50) || current.unit
            : current.unit,
        ovenTime:
          body.ovenTime !== undefined
            ? sanitizeString(body.ovenTime, 40) || current.ovenTime
            : current.ovenTime,
        featuredNote:
          body.featuredNote !== undefined
            ? sanitizeString(body.featuredNote, 40) || undefined
            : current.featuredNote,
        allergens:
          body.allergens !== undefined
            ? sanitizeString(body.allergens, 120) || current.allergens
            : current.allergens,
        nutFree:
          body.nutFree !== undefined ? Boolean(body.nutFree) : current.nutFree,
        isSignature:
          body.isSignature !== undefined
            ? Boolean(body.isSignature)
            : current.isSignature,
        soldOut:
          body.soldOut !== undefined
            ? Boolean(body.soldOut)
            : Boolean(current.soldOut),
        description: updatedDesc,
        tastingNotes:
          body.tastingNotes !== undefined
            ? sanitizeString(body.tastingNotes, 300) || updatedDesc
            : current.tastingNotes,
        image: safeImage ?? current.image,
        imageAlt: `${updatedName} freshly baked at The Golden Crumb`,
      };
      await env.DB.prepare(
        `UPDATE custom_products SET data_json = ? WHERE id = ?`
      )
        .bind(JSON.stringify(updated), id)
        .run();

      const [products, customProducts] = await Promise.all([
        getAllProducts(env.DB),
        getCustomProducts(env.DB),
      ]);
      return jsonResponse({ products, customProducts });
    }

    const coreMatch = BAKERY_PRODUCTS.find((p) => p.id === id);
    if (!coreMatch) {
      return jsonResponse({ error: 'Menu item not found.' }, 404);
    }

    const existingOverrideRow = await env.DB.prepare(
      `SELECT data_json FROM product_overrides WHERE product_id = ?`
    )
      .bind(id)
      .first<{ data_json: string }>();
    const prevOverride = existingOverrideRow?.data_json
      ? (JSON.parse(existingOverrideRow.data_json) as ProductOverride)
      : {};

    const nextOverride: ProductOverride = {
      ...prevOverride,
      ...(priceNum !== undefined ? { price: Number(priceNum.toFixed(2)) } : {}),
      ...(body.soldOut !== undefined ? { soldOut: Boolean(body.soldOut) } : {}),
      ...(body.ovenTime !== undefined
        ? { ovenTime: sanitizeString(body.ovenTime, 40) }
        : {}),
      ...(body.featuredNote !== undefined
        ? { featuredNote: sanitizeString(body.featuredNote, 40) }
        : {}),
    };

    await env.DB.prepare(
      `INSERT INTO product_overrides (product_id, data_json) VALUES (?, ?)
       ON CONFLICT(product_id) DO UPDATE SET data_json = excluded.data_json`
    )
      .bind(id, JSON.stringify(nextOverride))
      .run();

    const [products, customProducts] = await Promise.all([
      getAllProducts(env.DB),
      getCustomProducts(env.DB),
    ]);
    return jsonResponse({ products, customProducts });
  }

  if (method === 'PATCH' && pathname === '/api/admin/settings') {
    const authErr = await authenticateAdmin(request, env);
    if (authErr) return authErr;

    const parsedBody = await readJsonBody(request, 100_000);
    if (!parsedBody.ok) {
      return jsonResponse({ error: parsedBody.error }, parsedBody.status);
    }
    const body = parsedBody.data;
    const announcement = sanitizeString(body.announcement, 140);
    const hoursShort = sanitizeString(body.hoursShort, 80);
    const phoneDisplay = sanitizeString(body.phoneDisplay, 40);
    const email = sanitizeString(body.email, 120);
    const addressLine1 = sanitizeString(body.addressLine1, 100);
    const addressLine2 = sanitizeString(body.addressLine2, 100);

    if (email && !EMAIL_PATTERN.test(email)) {
      return jsonResponse({ error: 'Please enter a valid bakery email.' }, 400);
    }

    const prev = (await readKv<Partial<BakerySiteSettings>>(env.DB, 'site_settings')) || {};
    const nextSettings: Partial<BakerySiteSettings> = {
      ...prev,
      ...(announcement ? { announcement } : {}),
      ...(hoursShort ? { hoursShort } : {}),
      ...(phoneDisplay ? { phoneDisplay } : {}),
      ...(email ? { email } : {}),
      ...(addressLine1 ? { addressLine1 } : {}),
      ...(addressLine2 ? { addressLine2 } : {}),
      ...(body.acceptingOrders !== undefined
        ? { acceptingOrders: Boolean(body.acceptingOrders) }
        : {}),
    };
    await writeKv(env.DB, 'site_settings', nextSettings);

    return jsonResponse({ settings: await getResolvedSiteSettings(env.DB) });
  }

  if (method === 'PATCH' && pathname.startsWith('/api/admin/orders/')) {
    const authErr = await authenticateAdmin(request, env);
    if (authErr) return authErr;

    const ref = sanitizeString(
      decodeURIComponent(pathname.slice('/api/admin/orders/'.length)),
      24
    ).toUpperCase();
    const parsedBody = await readJsonBody(request, 100_000);
    if (!parsedBody.ok) {
      return jsonResponse({ error: parsedBody.error }, parsedBody.status);
    }
    const status = sanitizeString(parsedBody.data.status, 40) as OrderStatus;
    if (!ALLOWED_ORDER_STATUSES.includes(status)) {
      return jsonResponse({ error: 'Invalid order status.' }, 400);
    }

    const updatedAt = new Date().toISOString();
    const row = await env.DB.prepare(
      `UPDATE orders SET status = ?, updated_at = ? WHERE inquiry_ref = ? RETURNING *`
    )
      .bind(status, updatedAt, ref)
      .first<OrderRow>();
    if (!row) {
      return jsonResponse({ error: 'Order not found.' }, 404);
    }
    return jsonResponse({ order: mapOrderRow(row) });
  }

  if (method === 'PATCH' && pathname.startsWith('/api/admin/inquiries/')) {
    const authErr = await authenticateAdmin(request, env);
    if (authErr) return authErr;

    const id = sanitizeString(
      decodeURIComponent(pathname.slice('/api/admin/inquiries/'.length)),
      24
    ).toUpperCase();
    const parsedBody = await readJsonBody(request, 100_000);
    if (!parsedBody.ok) {
      return jsonResponse({ error: parsedBody.error }, parsedBody.status);
    }
    const status = sanitizeString(parsedBody.data.status, 40) as InquiryStatus;
    if (!ALLOWED_INQUIRY_STATUSES.includes(status)) {
      return jsonResponse({ error: 'Invalid inquiry status.' }, 400);
    }

    const row = await env.DB.prepare(
      `UPDATE inquiries SET status = ? WHERE id = ? RETURNING *`
    )
      .bind(status, id)
      .first<InquiryRow>();
    if (!row) {
      return jsonResponse({ error: 'Inquiry not found.' }, 404);
    }
    return jsonResponse({ inquiry: mapInquiryRow(row) });
  }

  if (method === 'POST' && pathname === '/api/admin/seed-demo') {
    const authErr = await authenticateAdmin(request, env);
    if (authErr) return authErr;

    const [existingOrders, existingInquiries] = await Promise.all([
      env.DB.prepare(`SELECT inquiry_ref FROM orders LIMIT 1`).first(),
      env.DB.prepare(`SELECT id FROM inquiries LIMIT 1`).first(),
    ]);

    if (!existingOrders && !existingInquiries) {
      const today = new Date().toISOString().slice(0, 10);
      const now = new Date().toISOString();
      const sampleSpecs: Array<{
        customerName: string;
        email: string;
        phone: string;
        pickupWindow: string;
        status: OrderStatus;
        notes: string;
        items: Array<{ productId: string; quantity: number }>;
      }> = [
        {
          customerName: 'Claire Moreau',
          email: 'claire.m@example.com',
          phone: '(555) 018-4412',
          pickupWindow: '8:00 AM – 10:00 AM',
          status: 'Confirmed',
          notes: 'Please slice the sourdough loaf.',
          items: [
            { productId: 'country-sourdough-boule', quantity: 2 },
            { productId: 'cultured-butter-croissant', quantity: 4 },
          ],
        },
        {
          customerName: 'Marcus Vance',
          email: 'marcus.v@example.com',
          phone: '(555) 012-7731',
          pickupWindow: '10:00 AM – 1:00 PM',
          status: 'Ready for Pickup',
          notes: 'Office morning pastry box.',
          items: [
            { productId: 'honeycomb-croissant-six', quantity: 1 },
            { productId: 'valrhona-pain-au-chocolat', quantity: 4 },
            { productId: 'pistachio-raspberry-danish', quantity: 2 },
          ],
        },
        {
          customerName: 'Nadia Al-Mansoor',
          email: 'nadia.a@example.com',
          phone: '(555) 019-2048',
          pickupWindow: '1:00 PM – 4:00 PM',
          status: 'Pending Confirmation',
          notes: 'Gift ribbon on cake box if available.',
          items: [
            { productId: 'raspberry-meringue-cake', quantity: 1 },
            { productId: 'meyer-lemon-meringue-tartlets', quantity: 2 },
          ],
        },
        {
          customerName: 'Julian Brooks',
          email: 'julian.b@example.com',
          phone: '(555) 016-5590',
          pickupWindow: '8:00 AM – 10:00 AM',
          status: 'Completed',
          notes: '',
          items: [
            { productId: 'rosemary-sea-salt-focaccia', quantity: 2 },
            { productId: 'brown-butter-cookie-assortment', quantity: 1 },
          ],
        },
      ];

      for (const spec of sampleSpecs) {
        const num = await nextCounter(env.DB, 'nextOrderNum');
        const ref = `GC-${num}`;
        const lineItems: OrderLineSummary[] = [];
        for (const reqItem of spec.items) {
          const p = BAKERY_PRODUCTS.find((prod) => prod.id === reqItem.productId);
          if (!p) continue;
          lineItems.push({
            productId: p.id,
            name: p.name,
            unit: p.unit,
            unitPrice: p.price,
            quantity: reqItem.quantity,
            lineTotal: Number((p.price * reqItem.quantity).toFixed(2)),
          });
        }
        const estimatedTotal = Number(
          lineItems.reduce((s, l) => s + l.lineTotal, 0).toFixed(2)
        );
        await env.DB.prepare(
          `INSERT INTO orders (
            inquiry_ref, customer_name, email, phone, fulfillment_type, delivery_address,
            pickup_date, pickup_window, notes, items_json, estimated_total, status, created_at, updated_at
          ) VALUES (?, ?, ?, ?, 'pickup', NULL, ?, ?, ?, ?, ?, ?, ?, ?)`
        )
          .bind(
            ref,
            spec.customerName,
            spec.email,
            spec.phone,
            today,
            spec.pickupWindow,
            spec.notes,
            JSON.stringify(lineItems),
            estimatedTotal,
            spec.status,
            now,
            now
          )
          .run();
      }

      const inq1Num = await nextCounter(env.DB, 'nextInquiryNum');
      const inq2Num = await nextCounter(env.DB, 'nextInquiryNum');

      await env.DB.batch([
        env.DB.prepare(
          `INSERT INTO inquiries (id, name, email, phone, topic, event_date, message, cake_config_json, status, created_at)
           VALUES (?, 'Sophia & Liam Bennett', 'sophia.bennett@example.com', '(555) 014-6621', 'Custom Celebration Cake', ?, 'Fresh rosemary and white floral accents preferred.', ?, 'Scheduled', ?)`
        ).bind(
          `INQ-${inq1Num}`,
          today,
          JSON.stringify({
            sizeId: 'two-tier',
            sizeLabel: 'Two-Tier',
            serves: '30–40 guests',
            estimatedPrice: 165,
            flavor: 'Vanilla Bean & Fresh Raspberry',
            finish: 'Whipped Chantilly & Seasonal Berries',
            inscription: 'Happy Anniversary',
          }),
          now
        ),
        env.DB.prepare(
          `INSERT INTO inquiries (id, name, email, phone, topic, event_date, message, cake_config_json, status, created_at)
           VALUES (?, 'Studio North Architects', 'events@studionorth.example', '(555) 017-9083', 'Morning Catering & Pastry Trays', ?, 'Looking for 24 assorted croissants and 2 focaccia slabs for Friday 9 AM.', NULL, 'New', ?)`
        ).bind(`INQ-${inq2Num}`, today, now),
        env.DB.prepare(
          `INSERT OR IGNORE INTO newsletter (email, subscribed_at) VALUES ('claire.m@example.com', ?)`
        ).bind(now),
        env.DB.prepare(
          `INSERT OR IGNORE INTO newsletter (email, subscribed_at) VALUES ('hannah.l@example.com', ?)`
        ).bind(now),
      ]);
    }

    const [ordersRes, inquiriesRes, newsletterRes] = await Promise.all([
      env.DB.prepare(`SELECT * FROM orders ORDER BY created_at DESC`).all<OrderRow>(),
      env.DB.prepare(
        `SELECT * FROM inquiries ORDER BY created_at DESC`
      ).all<InquiryRow>(),
      env.DB.prepare(
        `SELECT email, subscribed_at FROM newsletter ORDER BY subscribed_at DESC`
      ).all<{ email: string; subscribed_at: string }>(),
    ]);

    return jsonResponse({
      orders: ordersRes.results.map(mapOrderRow),
      inquiries: inquiriesRes.results.map(mapInquiryRow),
      newsletter: newsletterRes.results.map((r) => ({
        email: r.email,
        subscribedAt: r.subscribed_at,
      })),
    });
  }

  return jsonResponse({ error: 'API route not found.' }, 404);
}

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    const url = new URL(request.url);
    const { pathname } = url;

    if (pathname.startsWith('/api/') || pathname.startsWith('/uploads/')) {
      try {
        await ensureSchema(env.DB);
        return await handleApiRequest(request, env, pathname);
      } catch (err) {
        console.error('Worker API error:', err);
        return jsonResponse({ error: 'Internal server error.' }, 500);
      }
    }

    return env.ASSETS.fetch(request);
  },
};
