import { NextResponse } from "next/server";
import { readStoreDb, writeStoreDb, type FittingOrder } from "@/lib/store-db";

export async function POST(req: Request) {
  const body = await req.json();
  const db = await readStoreDb();
  const order: FittingOrder = {
    id: "ORD-" + Date.now().toString(36).toUpperCase(),
    createdAt: new Date().toISOString(),
    status: "new",
    items: Array.isArray(body.items) ? body.items : [],
    total: Number(body.total) || 0,
  };
  db.orders.unshift(order);
  await writeStoreDb(db);
  return NextResponse.json(order, { status: 201 });
}

export async function PATCH(req: Request) {
  const body = await req.json();
  const db = await readStoreDb();
  db.orders = db.orders.map((o) =>
    o.id === body.id && ["new", "packed", "collected"].includes(body.status)
      ? { ...o, status: body.status }
      : o
  );
  await writeStoreDb(db);
  return NextResponse.json({ orders: db.orders });
}

export async function DELETE(req: Request) {
  const { searchParams } = new URL(req.url);
  const id = searchParams.get("id");
  const db = await readStoreDb();
  db.orders = id ? db.orders.filter((o) => o.id !== id) : [];
  await writeStoreDb(db);
  return NextResponse.json({ orders: db.orders });
}
