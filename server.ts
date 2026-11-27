import 'dotenv/config';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import express, {
  type NextFunction,
  type Request,
  type Response,
} from 'express';
import { GoogleGenAI, ThinkingLevel } from '@google/genai';
import { BAKERY_PRODUCTS, DAILY_OVEN_SCHEDULE } from './src/data/products.ts';
import { DEFAULT_SITE_SETTINGS } from './src/data/business.ts';
import type {
  BakeryProduct,
  BakerySiteSettings,
  CakeConfigSummary,
  ContactTopic,
  InquiryStatus,
  OrderLineSummary,
  OrderStatus,
  ProductCategory,
} from './src/types/bakery.ts';
import {
  mutateDatabase,
  readDatabase,
  type BakeryDatabase,
} from './server/store.ts';

const PORT = Number(process.env.PORT) || 3000;
const IS_PRODUCTION = process.env.NODE_ENV === 'production';
const TOKEN_TTL_MS = 1000 * 60 * 60 * 8; // 8 hours

const EPHEMERAL_SECRET = crypto.randomBytes(32);
function getSigningKey(): Buffer {
  const configured = process.env.SESSION_SECRET?.trim();
  if (configured && configured.length >= 16) {
    return crypto.createHash('sha256').update(configured).digest();
  }
  return EPHEMERAL_SECRET;
}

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

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const ALLOWED_PRODUCT_CATEGORIES: ReadonlyArray<
  Exclude<ProductCategory, 'All'>
> = [
  'Artisan Breads',
  'Croissants & Pastries',
  'Custom Cakes',
  'Cookies & Desserts',
];

const DEFAULT_CUSTOM_IMAGE =
  '/src/assets/images/hero_croissant_plate_1795693779083.jpg';

function sanitizeString(value: unknown, maxLen: number): string {
  if (typeof value !== 'string') return '';
  return value.trim().slice(0, maxLen);
}

const UPLOADS_DIR = path.resolve(process.cwd(), 'data', 'uploads');

function detectImageExtension(buf: Buffer): 'jpg' | 'png' | 'webp' | null {
  if (buf.length < 12) return null;
  if (buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff) {
    return 'jpg';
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
    return 'png';
  }
  if (
    buf.subarray(0, 4).toString('ascii') === 'RIFF' &&
    buf.subarray(8, 12).toString('ascii') === 'WEBP'
  ) {
    return 'webp';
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

function getAllProducts(db: BakeryDatabase): BakeryProduct[] {
  return [...db.customProducts, ...BAKERY_PRODUCTS].map((product) => {
    const override = db.productOverrides?.[product.id];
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

function getResolvedSiteSettings(db: BakeryDatabase): BakerySiteSettings {
  const saved = db.siteSettings || {};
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

const CHAT_RATE_WINDOW_MS = 5 * 60 * 1000;
const CHAT_RATE_MAX = 30;
const chatRateBuckets = new Map<string, { count: number; resetAt: number }>();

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

function getGeminiClient(): GoogleGenAI | null {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
    return null;
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

function buildBakeryConciergeInstruction(db: BakeryDatabase): string {
  const products = getAllProducts(db);
  const settings = getResolvedSiteSettings(db);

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
Help guests with menu recommendations, dietary & nut-free options, oven bake timings, custom celebration cakes, pickup scheduling, and store hours/location.

COMMUNICATION RULES:
- Reply naturally in the same language the guest uses (e.g., English or Roman Urdu/Urdu if they write in it).
- Keep answers crisp, helpful, and easy to skim (2 to 4 concise sentences, or short plain-text bullet lines when listing 2–4 items).
- Use ONLY the live bakery facts provided below. Never invent menu items, prices, discounts, or delivery services (we offer in-bakery pickup only).
- If an item is marked "SOLD OUT TODAY", proactively inform the guest and suggest an available alternative from the menu.
- If online pickup orders are currently PAUSED, let the guest know clearly and share our bakery phone number for urgent inquiries.
- For checking an existing pickup order's live status, tell the guest to click the "Bag" icon at the top right and open the "Track Order" tab with their #GC-XXXX reference code.

LIVE STOREFRONT DETAILS:
- Address: ${settings.addressLine1}, ${settings.addressLine2}
- Phone: ${settings.phoneDisplay}
- Email: ${settings.email}
- Hours: ${settings.hoursShort} (Monday: Closed for starter rest)
- Online Pickup Orders Intake: ${settings.acceptingOrders ? 'OPEN' : 'CURRENTLY PAUSED'}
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

function hashPassword(passcode: string): { salt: string; hash: string } {
  const salt = crypto.randomBytes(16).toString('hex');
  const hash = crypto.scryptSync(passcode, salt, 64).toString('hex');
  return { salt, hash };
}

function verifyScryptPassword(
  passcode: string,
  salt: string,
  expectedHashHex: string
): boolean {
  const derived = crypto.scryptSync(passcode, salt, 64);
  const expected = Buffer.from(expectedHashHex, 'hex');
  if (derived.length !== expected.length) return false;
  return crypto.timingSafeEqual(derived, expected);
}

function verifyEnvPasscode(candidate: string, configured: string): boolean {
  const candidateDigest = crypto.createHash('sha256').update(candidate).digest();
  const configuredDigest = crypto
    .createHash('sha256')
    .update(configured)
    .digest();
  return crypto.timingSafeEqual(candidateDigest, configuredDigest);
}

function issueAdminToken(): { token: string; expiresAt: number } {
  const expiresAt = Date.now() + TOKEN_TTL_MS;
  const payload = Buffer.from(
    JSON.stringify({ role: 'bakery-admin', exp: expiresAt }),
    'utf8'
  ).toString('base64url');
  const signature = crypto
    .createHmac('sha256', getSigningKey())
    .update(payload)
    .digest('base64url');
  return { token: `${payload}.${signature}`, expiresAt };
}

function verifyAdminToken(token: string): boolean {
  const parts = token.split('.');
  if (parts.length !== 2) return false;
  const [payload, providedSig] = parts;
  if (!payload || !providedSig) return false;

  const expectedSig = crypto
    .createHmac('sha256', getSigningKey())
    .update(payload)
    .digest('base64url');

  const providedBuf = Buffer.from(providedSig, 'utf8');
  const expectedBuf = Buffer.from(expectedSig, 'utf8');
  if (providedBuf.length !== expectedBuf.length) return false;
  if (!crypto.timingSafeEqual(providedBuf, expectedBuf)) return false;

  try {
    const decoded = JSON.parse(
      Buffer.from(payload, 'base64url').toString('utf8')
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

function requireAdmin(req: Request, res: Response, next: NextFunction): void {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    res.status(401).json({ error: 'Bakery Desk authentication required.' });
    return;
  }
  const token = authHeader.slice('Bearer '.length).trim();
  if (!verifyAdminToken(token)) {
    res.status(401).json({ error: 'Session expired or invalid. Please sign in again.' });
    return;
  }
  next();
}

async function startServer(): Promise<void> {
  fs.mkdirSync(UPLOADS_DIR, { recursive: true });
  const app = express();
  app.disable('x-powered-by');

  // Admin Image Upload (4MB limit scoped strictly to authenticated upload route)
  app.post(
    '/api/admin/upload-image',
    requireAdmin,
    express.json({ limit: '4mb' }),
    async (req: Request, res: Response) => {
      try {
        const body = req.body as Record<string, unknown>;
        const dataUrl =
          typeof body.dataUrl === 'string' ? body.dataUrl.trim() : '';
        const match = /^data:image\/(jpeg|jpg|png|webp);base64,([A-Za-z0-9+/=]+)$/.exec(
          dataUrl
        );
        if (!match) {
          res.status(400).json({
            error: 'Please upload a valid JPG, PNG, or WebP image file.',
          });
          return;
        }

        const buffer = Buffer.from(match[2], 'base64');
        if (buffer.length === 0 || buffer.length > 3 * 1024 * 1024) {
          res.status(400).json({
            error: 'Uploaded image must be under 3 MB.',
          });
          return;
        }

        const ext = detectImageExtension(buffer);
        if (!ext) {
          res.status(400).json({
            error: 'Unsupported image format. Please choose a JPG, PNG, or WebP file.',
          });
          return;
        }

        const filename = `img-${crypto.randomBytes(8).toString('hex')}.${ext}`;
        const targetPath = path.resolve(UPLOADS_DIR, filename);
        if (!targetPath.startsWith(UPLOADS_DIR + path.sep)) {
          res.status(500).json({ error: 'Invalid upload destination.' });
          return;
        }

        await fs.promises.writeFile(targetPath, buffer);
        res.status(201).json({ imageUrl: `/uploads/${filename}` });
      } catch {
        res.status(500).json({ error: 'Unable to save uploaded image.' });
      }
    }
  );

  // Serve Validated Uploaded Bakery Images
  app.get('/uploads/:filename', (req: Request, res: Response) => {
    const rawName = Array.isArray(req.params.filename)
      ? req.params.filename[0]
      : req.params.filename;
    const filename = sanitizeString(rawName, 64);
    if (!/^img-[a-f0-9]{16}\.(jpg|png|webp)$/.test(filename)) {
      res.status(404).end();
      return;
    }
    const targetPath = path.resolve(UPLOADS_DIR, filename);
    if (
      !targetPath.startsWith(UPLOADS_DIR + path.sep) ||
      !fs.existsSync(targetPath)
    ) {
      res.status(404).end();
      return;
    }
    res.setHeader('Cache-Control', 'public, max-age=31536000, immutable');
    res.sendFile(targetPath);
  });

  app.use(express.json({ limit: '100kb' }));

  // Public Health & Catalog Routes
  app.get('/api/health', (_req: Request, res: Response) => {
    res.json({ ok: true, service: 'the-golden-crumb' });
  });

  app.get('/api/products', async (_req: Request, res: Response) => {
    const db = await readDatabase();
    res.json({
      products: getAllProducts(db),
      ovenSchedule: DAILY_OVEN_SCHEDULE,
      settings: getResolvedSiteSettings(db),
    });
  });

  // Public Pickup & Delivery Order Submission
  app.post('/api/orders', async (req: Request, res: Response) => {
    try {
      const body = req.body as Record<string, unknown>;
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
        res.status(400).json({
          error:
            'Please provide a valid name, email, phone number, date, and time window.',
        });
        return;
      }

      if (fulfillmentType === 'delivery' && deliveryAddress.length < 8) {
        res.status(400).json({
          error: 'Please enter a complete street delivery address.',
        });
        return;
      }

      if (rawItems.length === 0 || rawItems.length > 40) {
        res
          .status(400)
          .json({ error: 'Your order must include at least one item.' });
        return;
      }

      const dbSnapshot = await readDatabase();
      if (!getResolvedSiteSettings(dbSnapshot).acceptingOrders) {
        res.status(503).json({
          error:
            'Online order requests are temporarily paused while the counter catches up. Please call the bakery desk directly.',
        });
        return;
      }

      const catalogSnapshot = getAllProducts(dbSnapshot);
      const lineItems: OrderLineSummary[] = [];
      const unavailableIds: string[] = [];

      for (const entry of rawItems) {
        if (!entry || typeof entry !== 'object') {
          res.status(400).json({ error: 'Invalid item format in order request.' });
          return;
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
          res.status(400).json({
            error: `Quantity for ${product.name} must be between 1 and 48.`,
          });
          return;
        }
        if (product.soldOut) {
          res.status(400).json({
            error: `${product.name} is currently marked sold out for today.`,
            unavailableProductIds: [product.id],
          });
          return;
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
        res.status(400).json({
          error:
            'Some items in your bag were updated or removed from the menu. They have been cleared — please review your bag and try again.',
          unavailableProductIds: unavailableIds,
        });
        return;
      }

      const estimatedTotal = Number(
        lineItems.reduce((sum, item) => sum + item.lineTotal, 0).toFixed(2)
      );

      const createdOrder = await mutateDatabase((db) => {
        const ref = `GC-${db.nextOrderNum}`;
        db.nextOrderNum += 1;
        const now = new Date().toISOString();
        const order = {
          inquiryRef: ref,
          customerName,
          email,
          phone,
          fulfillmentType: fulfillmentType as 'pickup' | 'delivery',
          ...(deliveryAddress ? { deliveryAddress } : {}),
          pickupDate,
          pickupWindow,
          notes,
          items: lineItems,
          estimatedTotal,
          status: 'Pending Confirmation' as OrderStatus,
          createdAt: now,
          updatedAt: now,
        };
        db.orders.unshift(order);
        return order;
      });

      res.status(201).json({
        order: {
          inquiryRef: createdOrder.inquiryRef,
          customerName: createdOrder.customerName,
          fulfillmentType: createdOrder.fulfillmentType,
          pickupDate: createdOrder.pickupDate,
          pickupWindow: createdOrder.pickupWindow,
          notes: createdOrder.notes,
          items: createdOrder.items,
          estimatedTotal: createdOrder.estimatedTotal,
          status: createdOrder.status,
          createdAt: createdOrder.createdAt,
        },
      });
    } catch {
      res
        .status(500)
        .json({ error: 'Unable to save order right now.' });
    }
  });

  // Public Non-PII Order Status Lookup
  app.get('/api/orders/:ref', async (req: Request, res: Response) => {
    const rawRef = Array.isArray(req.params.ref)
      ? req.params.ref[0]
      : req.params.ref;
    const ref = sanitizeString(rawRef, 24).toUpperCase();
    if (!/^GC-\d{4,8}$/.test(ref)) {
      res.status(400).json({ error: 'Enter a valid reference like GC-1001.' });
      return;
    }

    const db = await readDatabase();
    const match = db.orders.find((o) => o.inquiryRef === ref);
    if (!match) {
      res.status(404).json({ error: `No order found for ${ref}.` });
      return;
    }

    // Return status summary without exposing customer email/phone/address publicly
    res.json({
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
  });

  // Public Contact & Custom Celebration Cake Inquiry Submission
  app.post('/api/inquiries', async (req: Request, res: Response) => {
    try {
      const body = req.body as Record<string, unknown>;
      const name = sanitizeString(body.name, 100);
      const email = sanitizeString(body.email, 140);
      const phone = sanitizeString(body.phone, 40);
      const topicRaw = sanitizeString(body.topic, 80);
      const eventDate = sanitizeString(body.eventDate, 20);
      const message = sanitizeString(body.message, 1500);

      if (!name || !EMAIL_PATTERN.test(email)) {
        res
          .status(400)
          .json({ error: 'Please provide your name and a valid email address.' });
        return;
      }

      if (!ALLOWED_TOPICS.includes(topicRaw as ContactTopic)) {
        res.status(400).json({ error: 'Please choose a valid inquiry topic.' });
        return;
      }
      const topic = topicRaw as ContactTopic;

      let cakeConfig: CakeConfigSummary | undefined;
      if (topic === 'Custom Celebration Cake') {
        if (!/^\d{4}-\d{2}-\d{2}$/.test(eventDate)) {
          res.status(400).json({
            error: 'Please select a valid celebration pickup date.',
          });
          return;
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
          res.status(400).json({ error: 'Invalid cake size selected.' });
          return;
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
        res
          .status(400)
          .json({ error: 'Please include details for your inquiry.' });
        return;
      }

      const created = await mutateDatabase((db) => {
        const id = `INQ-${db.nextInquiryNum}`;
        db.nextInquiryNum += 1;
        const record = {
          id,
          name,
          email,
          phone,
          topic,
          eventDate,
          message,
          cakeConfig,
          status: 'New' as InquiryStatus,
          createdAt: new Date().toISOString(),
        };
        db.inquiries.unshift(record);
        return record;
      });

      res.status(201).json({
        inquiry: {
          id: created.id,
          topic: created.topic,
          status: created.status,
          cakeConfig: created.cakeConfig,
          createdAt: created.createdAt,
        },
      });
    } catch {
      res.status(500).json({ error: 'Unable to submit inquiry right now.' });
    }
  });

  // Public Newsletter Subscription
  app.post('/api/newsletter', async (req: Request, res: Response) => {
    try {
      const body = req.body as Record<string, unknown>;
      const email = sanitizeString(body.email, 140).toLowerCase();
      if (!EMAIL_PATTERN.test(email)) {
        res.status(400).json({ error: 'Please enter a valid email address.' });
        return;
      }

      const result = await mutateDatabase((db) => {
        const existing = db.newsletter.find((sub) => sub.email === email);
        if (existing) {
          return { alreadySubscribed: true };
        }
        db.newsletter.unshift({
          email,
          subscribedAt: new Date().toISOString(),
        });
        return { alreadySubscribed: false };
      });

      res.status(201).json({
        subscribed: true,
        alreadySubscribed: result.alreadySubscribed,
      });
    } catch {
      res
        .status(500)
        .json({ error: 'Unable to complete subscription right now.' });
    }
  });

  // Bakery Concierge Chatbot Endpoint (Server-Side Gemini API)
  app.post('/api/chat', async (req: Request, res: Response) => {
    const clientIp =
      (req.headers['x-forwarded-for'] as string | undefined)
        ?.split(',')[0]
        ?.trim() ||
      req.ip ||
      'unknown';

    if (!checkChatRateLimit(clientIp)) {
      res.status(429).json({
        error:
          'You have sent quite a few messages quickly. Please wait a couple of minutes before asking again.',
      });
      return;
    }

    const ai = getGeminiClient();
    if (!ai) {
      res.status(503).json({
        error:
          'Bakery chat is currently unavailable because the Gemini API key is not configured on the server.',
      });
      return;
    }

    const body = req.body as Record<string, unknown>;
    const message = sanitizeString(body.message, 800);
    if (!message) {
      res.status(400).json({ error: 'Please type a question before sending.' });
      return;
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
      const db = await readDatabase();
      const systemInstruction = buildBakeryConciergeInstruction(db);

      const chat = ai.chats.create({
        model: 'gemini-4-hydrogen',
        config: {
          systemInstruction,
          thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
        },
        history: safeHistory,
      });

      const maxAttempts = 3;
      let reply = '';
      let lastErr: unknown;

      for (let attempt = 0; attempt < maxAttempts; attempt++) {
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
          if (!isTransient || attempt === maxAttempts - 1) {
            throw err;
          }
          await new Promise((r) => setTimeout(r, 450 * (attempt + 1)));
        }
      }

      if (lastErr) {
        throw lastErr;
      }

      if (!reply) {
        res.status(502).json({
          error:
            'Our baker assistant did not return a reply. Please try asking again.',
        });
        return;
      }

      res.json({ reply });
    } catch (err: unknown) {
      const errMsg = err instanceof Error ? err.message : String(err);
      const errStatus =
        err && typeof err === 'object' && 'status' in err
          ? Number((err as { status?: unknown }).status)
          : undefined;
      console.error('Bakery chat Gemini error:', errStatus || '', errMsg);
      const lower = errMsg.toLowerCase();
      if (
        errStatus === 400 ||
        errStatus === 403 ||
        lower.includes('api_key_invalid') ||
        lower.includes('permission_denied') ||
        lower.includes('api key')
      ) {
        res.status(502).json({
          code: 'API_KEY_ERROR',
          error:
            'Please verify your server Gemini API key configuration so the bakery assistant can reply.',
        });
        return;
      }
      if (
        errStatus === 404 ||
        lower.includes('not_found') ||
        lower.includes('404')
      ) {
        res.status(502).json({
          code: 'MODEL_NOT_FOUND',
          error:
            'The bakery assistant model is currently unavailable. Please try again shortly.',
        });
        return;
      }
      if (
        errStatus === 429 ||
        errStatus === 503 ||
        lower.includes('resource_exhausted') ||
        lower.includes('unavailable') ||
        lower.includes('429')
      ) {
        res.status(503).json({
          code: 'TEMPORARILY_BUSY',
          error:
            'Our bakery assistant is experiencing brief high demand right now. Please try again in a few seconds.',
        });
        return;
      }
      res.status(502).json({
        code: 'UPSTREAM_ERROR',
        error:
          'Unable to reach the bakery assistant right now. Please try again in a moment.',
      });
    }
  });

  // Bakery Desk Admin Auth & Setup Status
  app.get('/api/admin/status', async (_req: Request, res: Response) => {
    const envPasscode = process.env.BAKERY_ADMIN_PASSCODE?.trim() ?? '';
    const db = await readDatabase();
    res.json({
      envManaged: envPasscode.length > 0,
      configured: envPasscode.length > 0 || db.adminCredential !== null,
    });
  });

  // One-Time First-Run Admin Setup (locked once claimed or when env passcode is set)
  app.post('/api/admin/bootstrap', async (req: Request, res: Response) => {
    const envPasscode = process.env.BAKERY_ADMIN_PASSCODE?.trim() ?? '';
    if (envPasscode.length > 0) {
      res.status(403).json({
        error:
          'Bakery Desk passcode is already configured via server environment.',
      });
      return;
    }

    const body = req.body as Record<string, unknown>;
    const passcode = sanitizeString(body.passcode, 128);
    if (passcode.length < 8) {
      res.status(400).json({
        error: 'Choose a Bakery Desk passcode with at least 8 characters.',
      });
      return;
    }

    const claimed = await mutateDatabase((db) => {
      if (db.adminCredential !== null) {
        return false;
      }
      const { salt, hash } = hashPassword(passcode);
      db.adminCredential = {
        salt,
        hash,
        createdAt: new Date().toISOString(),
      };
      return true;
    });

    if (!claimed) {
      res.status(409).json({
        error: 'Bakery Desk passcode has already been claimed. Please sign in.',
      });
      return;
    }

    const session = issueAdminToken();
    res.status(201).json(session);
  });

  // Bakery Desk Sign-In
  app.post('/api/admin/login', async (req: Request, res: Response) => {
    const body = req.body as Record<string, unknown>;
    const passcode = sanitizeString(body.passcode, 128);
    if (!passcode) {
      res.status(400).json({ error: 'Please enter your Bakery Desk passcode.' });
      return;
    }

    const envPasscode = process.env.BAKERY_ADMIN_PASSCODE?.trim() ?? '';
    if (envPasscode.length > 0) {
      if (!verifyEnvPasscode(passcode, envPasscode)) {
        res.status(401).json({ error: 'Invalid Bakery Desk passcode.' });
        return;
      }
      res.json(issueAdminToken());
      return;
    }

    const db = await readDatabase();
    if (!db.adminCredential) {
      res.status(400).json({
        error: 'No Bakery Desk passcode set yet. Complete initial setup first.',
      });
      return;
    }

    const ok = verifyScryptPassword(
      passcode,
      db.adminCredential.salt,
      db.adminCredential.hash
    );
    if (!ok) {
      res.status(401).json({ error: 'Invalid Bakery Desk passcode.' });
      return;
    }

    res.json(issueAdminToken());
  });

  // Change in-app manager passcode (verifies current passcode server-side; disabled when env secret overrides)
  app.post(
    '/api/admin/passcode-change',
    async (req: Request, res: Response) => {
      const envPasscode = process.env.BAKERY_ADMIN_PASSCODE?.trim() ?? '';
      if (envPasscode.length > 0) {
        res.status(409).json({
          envManaged: true,
          error:
            'Your portal uses BAKERY_ADMIN_PASSCODE from server Settings > Secrets. Update that secret to change your passcode.',
        });
        return;
      }

      const body = req.body as Record<string, unknown>;
      const currentPasscode = sanitizeString(body.currentPasscode, 128);
      const newPasscode = sanitizeString(body.newPasscode, 128);

      if (!currentPasscode) {
        res.status(400).json({ error: 'Please enter your current passcode.' });
        return;
      }
      if (newPasscode.length < 8) {
        res.status(400).json({
          error: 'New passcode must be at least 8 characters long.',
        });
        return;
      }

      const updated = await mutateDatabase((db) => {
        if (!db.adminCredential) {
          return { status: 'not_configured' as const };
        }
        const ok = verifyScryptPassword(
          currentPasscode,
          db.adminCredential.salt,
          db.adminCredential.hash
        );
        if (!ok) {
          return { status: 'invalid_current' as const };
        }
        const { salt, hash } = hashPassword(newPasscode);
        db.adminCredential = {
          salt,
          hash,
          createdAt: new Date().toISOString(),
        };
        return { status: 'ok' as const };
      });

      if (updated.status === 'not_configured') {
        res.status(400).json({
          error: 'No in-app passcode configured yet. Complete initial setup first.',
        });
        return;
      }
      if (updated.status === 'invalid_current') {
        res.status(401).json({ error: 'Current passcode is incorrect.' });
        return;
      }

      res.json(issueAdminToken());
    }
  );

  // Authenticated manager passcode change from Dashboard Settings
  app.post(
    '/api/admin/passcode',
    requireAdmin,
    async (req: Request, res: Response) => {
      const envPasscode = process.env.BAKERY_ADMIN_PASSCODE?.trim() ?? '';
      if (envPasscode.length > 0) {
        res.status(409).json({
          envManaged: true,
          error:
            'Passcode is managed via BAKERY_ADMIN_PASSCODE in server Settings > Secrets.',
        });
        return;
      }

      const body = req.body as Record<string, unknown>;
      const currentPasscode = sanitizeString(body.currentPasscode, 128);
      const newPasscode = sanitizeString(body.newPasscode, 128);

      if (!currentPasscode || newPasscode.length < 8) {
        res.status(400).json({
          error:
            'Enter your current passcode and a new passcode of at least 8 characters.',
        });
        return;
      }

      const updated = await mutateDatabase((db) => {
        if (!db.adminCredential) {
          return { status: 'not_configured' as const };
        }
        const ok = verifyScryptPassword(
          currentPasscode,
          db.adminCredential.salt,
          db.adminCredential.hash
        );
        if (!ok) {
          return { status: 'invalid_current' as const };
        }
        const { salt, hash } = hashPassword(newPasscode);
        db.adminCredential = {
          salt,
          hash,
          createdAt: new Date().toISOString(),
        };
        return { status: 'ok' as const };
      });

      if (updated.status !== 'ok') {
        res.status(401).json({ error: 'Current passcode is incorrect.' });
        return;
      }

      res.json({ updated: true, ...issueAdminToken() });
    }
  );

  // Protected Bakery Desk Routes
  app.get(
    '/api/admin/dashboard',
    requireAdmin,
    async (_req: Request, res: Response) => {
      const db = await readDatabase();
      res.json({
        orders: db.orders,
        inquiries: db.inquiries,
        newsletter: db.newsletter,
        customProducts: db.customProducts,
        products: getAllProducts(db),
        settings: getResolvedSiteSettings(db),
      });
    }
  );

  app.post(
    '/api/admin/products',
    requireAdmin,
    async (req: Request, res: Response) => {
      try {
        const body = req.body as Record<string, unknown>;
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
          res.status(400).json({ error: 'Please enter a valid item name.' });
          return;
        }

        if (
          !ALLOWED_PRODUCT_CATEGORIES.includes(
            categoryRaw as Exclude<ProductCategory, 'All'>
          )
        ) {
          res
            .status(400)
            .json({ error: 'Please choose a valid bakery category.' });
          return;
        }

        if (!Number.isFinite(priceNum) || priceNum < 0.5 || priceNum > 2500) {
          res.status(400).json({
            error: 'Please enter a valid price between $0.50 and $2,500.',
          });
          return;
        }

        if (!description || description.length < 8) {
          res.status(400).json({
            error: 'Please provide a brief description for this menu item.',
          });
          return;
        }

        if (!safeImage) {
          res.status(400).json({
            error:
              'Image must be selected from the gallery or use a valid https:// URL.',
          });
          return;
        }

        const slugBase = name
          .toLowerCase()
          .replace(/[^a-z0-9]+/g, '-')
          .replace(/(^-|-$)/g, '')
          .slice(0, 40);
        const uniqueSuffix = crypto.randomBytes(3).toString('hex');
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

        const updatedList = await mutateDatabase((db) => {
          db.customProducts.unshift(newProduct);
          return db.customProducts;
        });

        res.status(201).json({
          product: newProduct,
          customProducts: updatedList,
        });
      } catch {
        res.status(500).json({ error: 'Unable to save new menu item.' });
      }
    }
  );

  app.delete(
    '/api/admin/products/:id',
    requireAdmin,
    async (req: Request, res: Response) => {
      const rawId = Array.isArray(req.params.id)
        ? req.params.id[0]
        : req.params.id;
      const id = sanitizeString(rawId, 90);
      if (!id.startsWith('custom-')) {
        res
          .status(400)
          .json({ error: 'Only custom added items can be removed.' });
        return;
      }

      const result = await mutateDatabase((db) => {
        const before = db.customProducts.length;
        db.customProducts = db.customProducts.filter((p) => p.id !== id);
        return {
          removed: db.customProducts.length < before,
          customProducts: db.customProducts,
        };
      });

      if (!result.removed) {
        res.status(404).json({ error: 'Custom menu item not found.' });
        return;
      }

      res.json({ customProducts: result.customProducts });
    }
  );

  app.patch(
    '/api/admin/products/:id',
    requireAdmin,
    async (req: Request, res: Response) => {
      const rawId = Array.isArray(req.params.id)
        ? req.params.id[0]
        : req.params.id;
      const id = sanitizeString(rawId, 90);
      const body = req.body as Record<string, unknown>;

      const priceNum =
        body.price !== undefined ? Number(body.price) : undefined;
      if (
        priceNum !== undefined &&
        (!Number.isFinite(priceNum) || priceNum < 0.5 || priceNum > 2500)
      ) {
        res.status(400).json({
          error: 'Please enter a valid price between $0.50 and $2,500.',
        });
        return;
      }

      const safeImage =
        body.image !== undefined ? resolveSafeProductImage(body.image) : undefined;
      if (body.image !== undefined && !safeImage) {
        res.status(400).json({
          error:
            'Image must be uploaded, selected from the gallery, or use a valid https:// URL.',
        });
        return;
      }

      const categoryRaw =
        body.category !== undefined ? sanitizeString(body.category, 60) : undefined;
      if (
        categoryRaw !== undefined &&
        !ALLOWED_PRODUCT_CATEGORIES.includes(
          categoryRaw as Exclude<ProductCategory, 'All'>
        )
      ) {
        res.status(400).json({ error: 'Please choose a valid bakery category.' });
        return;
      }

      const result = await mutateDatabase((db) => {
        const customIdx = db.customProducts.findIndex((p) => p.id === id);
        if (customIdx !== -1) {
          const current = db.customProducts[customIdx];
          const updatedName =
            body.name !== undefined
              ? sanitizeString(body.name, 90) || current.name
              : current.name;
          const updatedDesc =
            body.description !== undefined
              ? sanitizeString(body.description, 400) || current.description
              : current.description;
          db.customProducts[customIdx] = {
            ...current,
            name: updatedName,
            category:
              (categoryRaw as Exclude<ProductCategory, 'All'>) ??
              current.category,
            price:
              priceNum !== undefined
                ? Number(priceNum.toFixed(2))
                : current.price,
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
              body.nutFree !== undefined
                ? Boolean(body.nutFree)
                : current.nutFree,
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
          return {
            found: true,
            products: getAllProducts(db),
            customProducts: db.customProducts,
          };
        }

        const coreMatch = BAKERY_PRODUCTS.find((p) => p.id === id);
        if (!coreMatch) {
          return { found: false, products: [], customProducts: [] };
        }

        const prevOverride = db.productOverrides[id] || {};
        db.productOverrides[id] = {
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

        return {
          found: true,
          products: getAllProducts(db),
          customProducts: db.customProducts,
        };
      });

      if (!result.found) {
        res.status(404).json({ error: 'Menu item not found.' });
        return;
      }

      res.json({
        products: result.products,
        customProducts: result.customProducts,
      });
    }
  );

  app.patch(
    '/api/admin/settings',
    requireAdmin,
    async (req: Request, res: Response) => {
      const body = req.body as Record<string, unknown>;
      const announcement = sanitizeString(body.announcement, 140);
      const hoursShort = sanitizeString(body.hoursShort, 80);
      const phoneDisplay = sanitizeString(body.phoneDisplay, 40);
      const email = sanitizeString(body.email, 120);
      const addressLine1 = sanitizeString(body.addressLine1, 100);
      const addressLine2 = sanitizeString(body.addressLine2, 100);

      if (email && !EMAIL_PATTERN.test(email)) {
        res.status(400).json({ error: 'Please enter a valid bakery email.' });
        return;
      }

      const resolved = await mutateDatabase((db) => {
        db.siteSettings = {
          ...db.siteSettings,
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
        return getResolvedSiteSettings(db);
      });

      res.json({ settings: resolved });
    }
  );

  app.patch(
    '/api/admin/orders/:ref',
    requireAdmin,
    async (req: Request, res: Response) => {
      const rawRef = Array.isArray(req.params.ref)
        ? req.params.ref[0]
        : req.params.ref;
      const ref = sanitizeString(rawRef, 24).toUpperCase();
      const body = req.body as Record<string, unknown>;
      const status = sanitizeString(body.status, 40) as OrderStatus;

      if (!ALLOWED_ORDER_STATUSES.includes(status)) {
        res.status(400).json({ error: 'Invalid order status.' });
        return;
      }

      const updated = await mutateDatabase((db) => {
        const order = db.orders.find((o) => o.inquiryRef === ref);
        if (!order) return null;
        order.status = status;
        order.updatedAt = new Date().toISOString();
        return order;
      });

      if (!updated) {
        res.status(404).json({ error: 'Order not found.' });
        return;
      }
      res.json({ order: updated });
    }
  );

  app.patch(
    '/api/admin/inquiries/:id',
    requireAdmin,
    async (req: Request, res: Response) => {
      const rawId = Array.isArray(req.params.id)
        ? req.params.id[0]
        : req.params.id;
      const id = sanitizeString(rawId, 24).toUpperCase();
      const body = req.body as Record<string, unknown>;
      const status = sanitizeString(body.status, 40) as InquiryStatus;

      if (!ALLOWED_INQUIRY_STATUSES.includes(status)) {
        res.status(400).json({ error: 'Invalid inquiry status.' });
        return;
      }

      const updated = await mutateDatabase((db) => {
        const inquiry = db.inquiries.find((i) => i.id === id);
        if (!inquiry) return null;
        inquiry.status = status;
        return inquiry;
      });

      if (!updated) {
        res.status(404).json({ error: 'Inquiry not found.' });
        return;
      }
      res.json({ inquiry: updated });
    }
  );

  app.post(
    '/api/admin/seed-demo',
    requireAdmin,
    async (_req: Request, res: Response) => {
      const today = new Date().toISOString().slice(0, 10);
      const now = new Date().toISOString();

      const seeded = await mutateDatabase((db) => {
        if (db.orders.length > 0 || db.inquiries.length > 0) {
          return {
            orders: db.orders,
            inquiries: db.inquiries,
            newsletter: db.newsletter,
          };
        }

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
          const ref = `GC-${db.nextOrderNum}`;
          db.nextOrderNum += 1;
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
          db.orders.push({
            inquiryRef: ref,
            customerName: spec.customerName,
            email: spec.email,
            phone: spec.phone,
            pickupDate: today,
            pickupWindow: spec.pickupWindow,
            notes: spec.notes,
            items: lineItems,
            estimatedTotal,
            status: spec.status,
            createdAt: now,
            updatedAt: now,
          });
        }

        const inq1 = `INQ-${db.nextInquiryNum}`;
        db.nextInquiryNum += 1;
        const inq2 = `INQ-${db.nextInquiryNum}`;
        db.nextInquiryNum += 1;

        db.inquiries.push(
          {
            id: inq1,
            name: 'Sophia & Liam Bennett',
            email: 'sophia.bennett@example.com',
            phone: '(555) 014-6621',
            topic: 'Custom Celebration Cake',
            eventDate: today,
            message: 'Fresh rosemary and white floral accents preferred.',
            cakeConfig: {
              sizeId: 'two-tier',
              sizeLabel: 'Two-Tier',
              serves: '30–40 guests',
              estimatedPrice: 165,
              flavor: 'Vanilla Bean & Fresh Raspberry',
              finish: 'Whipped Chantilly & Seasonal Berries',
              inscription: 'Happy Anniversary',
            },
            status: 'Scheduled',
            createdAt: now,
          },
          {
            id: inq2,
            name: 'Studio North Architects',
            email: 'events@studionorth.example',
            phone: '(555) 017-9083',
            topic: 'Morning Catering & Pastry Trays',
            eventDate: today,
            message: 'Looking for 24 assorted croissants and 2 focaccia slabs for Friday 9 AM.',
            status: 'New',
            createdAt: now,
          }
        );

        if (db.newsletter.length === 0) {
          db.newsletter.push(
            { email: 'claire.m@example.com', subscribedAt: now },
            { email: 'hannah.l@example.com', subscribedAt: now }
          );
        }

        return {
          orders: db.orders,
          inquiries: db.inquiries,
          newsletter: db.newsletter,
        };
      });

      res.json(seeded);
    }
  );

  // Vite Middleware in Development / Static Dist in Production
  if (!IS_PRODUCTION) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req: Request, res: Response) => {
      const indexFile = path.resolve(distDir, 'index.html');
      if (fs.existsSync(indexFile)) {
        res.sendFile(indexFile);
      } else {
        res.status(404).send('Build not found. Run npm run build first.');
      }
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`The Golden Crumb server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
