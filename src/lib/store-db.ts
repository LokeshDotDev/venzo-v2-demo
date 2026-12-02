import fs from "node:fs/promises";
import path from "node:path";
import {
  OVERHEARD_QUOTES,
  PRODUCTS,
  SOLD_COUNTS,
  type OverheardQuote,
  type Product,
} from "./holler-data";

export interface FittingOrderItem {
  id: string;
  name: string;
  no: string;
  size: string;
  qty: number;
  price: number;
}

export interface FittingOrder {
  id: string;
  createdAt: string;
  status: "new" | "packed" | "collected";
  items: FittingOrderItem[];
  total: number;
}

export interface WaitlistEntry {
  email: string;
  createdAt: string;
}

export interface StoreDatabase {
  products: Product[];
  soldCounts: Record<string, number>;
  quotes: OverheardQuote[];
  orders: FittingOrder[];
  waitlist: WaitlistEntry[];
}

const DATA_DIR = path.join(process.cwd(), "data");
const DB_PATH = path.join(DATA_DIR, "store.json");

export function createSeedDatabase(): StoreDatabase {
  return {
    products: structuredClone(PRODUCTS),
    soldCounts: { ...SOLD_COUNTS },
    quotes: structuredClone(OVERHEARD_QUOTES),
    orders: [],
    waitlist: [],
  };
}

export async function readStoreDb(): Promise<StoreDatabase> {
  try {
    const raw = await fs.readFile(DB_PATH, "utf-8");
    const parsed = JSON.parse(raw) as Partial<StoreDatabase>;
    const seed = createSeedDatabase();
    return {
      products: Array.isArray(parsed.products) && parsed.products.length ? parsed.products : seed.products,
      soldCounts: parsed.soldCounts && typeof parsed.soldCounts === "object" ? parsed.soldCounts : seed.soldCounts,
      quotes: Array.isArray(parsed.quotes) && parsed.quotes.length ? parsed.quotes : seed.quotes,
      orders: Array.isArray(parsed.orders) ? parsed.orders : [],
      waitlist: Array.isArray(parsed.waitlist) ? parsed.waitlist : [],
    };
  } catch {
    const seed = createSeedDatabase();
    await writeStoreDb(seed);
    return seed;
  }
}

export async function writeStoreDb(db: StoreDatabase): Promise<void> {
  await fs.mkdir(DATA_DIR, { recursive: true });
  await fs.writeFile(DB_PATH, JSON.stringify(db, null, 2), "utf-8");
}
