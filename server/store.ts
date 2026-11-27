import fs from 'node:fs/promises';
import path from 'node:path';
import type {
  BakeryProduct,
  BakerySiteSettings,
  ContactInquiryRecord,
  NewsletterSubscriber,
  OrderInquiryPayload,
  ProductOverride,
} from '../src/types/bakery.ts';

export interface AdminCredentialRecord {
  salt: string;
  hash: string;
  createdAt: string;
}

export interface BakeryDatabase {
  nextOrderNum: number;
  nextInquiryNum: number;
  orders: OrderInquiryPayload[];
  inquiries: ContactInquiryRecord[];
  newsletter: NewsletterSubscriber[];
  customProducts: BakeryProduct[];
  productOverrides: Record<string, ProductOverride>;
  siteSettings: Partial<BakerySiteSettings>;
  adminCredential: AdminCredentialRecord | null;
}

const DATA_DIR = path.resolve(process.cwd(), 'data');
const STORE_PATH = path.resolve(DATA_DIR, 'bakery-store.json');

const DEFAULT_DB: BakeryDatabase = {
  nextOrderNum: 1001,
  nextInquiryNum: 201,
  orders: [],
  inquiries: [],
  newsletter: [],
  customProducts: [],
  productOverrides: {},
  siteSettings: {},
  adminCredential: null,
};

let writeQueue: Promise<unknown> = Promise.resolve();

async function ensureStoreFile(): Promise<void> {
  if (!STORE_PATH.startsWith(DATA_DIR + path.sep)) {
    throw new Error('Invalid store path configuration');
  }
  await fs.mkdir(DATA_DIR, { recursive: true });
  try {
    await fs.access(STORE_PATH);
  } catch {
    await fs.writeFile(STORE_PATH, JSON.stringify(DEFAULT_DB, null, 2), 'utf8');
  }
}

export async function readDatabase(): Promise<BakeryDatabase> {
  await ensureStoreFile();
  const raw = await fs.readFile(STORE_PATH, 'utf8');
  try {
    const parsed = JSON.parse(raw) as Partial<BakeryDatabase>;
    return {
      nextOrderNum:
        typeof parsed.nextOrderNum === 'number' ? parsed.nextOrderNum : 1001,
      nextInquiryNum:
        typeof parsed.nextInquiryNum === 'number' ? parsed.nextInquiryNum : 201,
      orders: Array.isArray(parsed.orders) ? parsed.orders : [],
      inquiries: Array.isArray(parsed.inquiries) ? parsed.inquiries : [],
      newsletter: Array.isArray(parsed.newsletter) ? parsed.newsletter : [],
      customProducts: Array.isArray(parsed.customProducts)
        ? parsed.customProducts
        : [],
      productOverrides:
        parsed.productOverrides && typeof parsed.productOverrides === 'object'
          ? parsed.productOverrides
          : {},
      siteSettings:
        parsed.siteSettings && typeof parsed.siteSettings === 'object'
          ? parsed.siteSettings
          : {},
      adminCredential: parsed.adminCredential ?? null,
    };
  } catch {
    return { ...DEFAULT_DB };
  }
}

export function mutateDatabase<T>(
  mutator: (db: BakeryDatabase) => Promise<T> | T
): Promise<T> {
  const run = writeQueue.then(async () => {
    const db = await readDatabase();
    const result = await mutator(db);
    const tempPath = `${STORE_PATH}.${process.pid}.${Date.now()}.tmp`;
    await fs.writeFile(tempPath, JSON.stringify(db, null, 2), 'utf8');
    await fs.rename(tempPath, STORE_PATH);
    return result;
  });

  writeQueue = run.catch(() => undefined);
  return run;
}
