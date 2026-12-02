import { NextResponse } from "next/server";
import { createSeedDatabase, readStoreDb, writeStoreDb } from "@/lib/store-db";

export async function GET() {
  const db = await readStoreDb();
  return NextResponse.json(db);
}

export async function PATCH(req: Request) {
  const body = await req.json();
  if (body?.reset === true) {
    const seed = createSeedDatabase();
    const current = await readStoreDb();
    seed.orders = current.orders;
    seed.waitlist = current.waitlist;
    await writeStoreDb(seed);
    return NextResponse.json(seed);
  }

  const db = await readStoreDb();
  if (Array.isArray(body.products)) {
    db.products = body.products;
  }
  if (body.soldCounts && typeof body.soldCounts === "object") {
    db.soldCounts = body.soldCounts;
  }
  if (Array.isArray(body.quotes)) {
    db.quotes = body.quotes;
  }
  await writeStoreDb(db);
  return NextResponse.json(db);
}
