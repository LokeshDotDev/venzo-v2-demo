import { NextResponse } from "next/server";
import { readStoreDb, writeStoreDb } from "@/lib/store-db";

export async function POST(req: Request) {
  const body = await req.json();
  const email = String(body?.email || "").trim().toLowerCase();
  if (!/.+@.+\..+/.test(email)) {
    return NextResponse.json({ error: "Invalid email" }, { status: 400 });
  }
  const db = await readStoreDb();
  if (!db.waitlist.some((w) => w.email === email)) {
    db.waitlist.unshift({ email, createdAt: new Date().toISOString() });
    await writeStoreDb(db);
  }
  return NextResponse.json({ ok: true, waitlist: db.waitlist });
}

export async function DELETE(req: Request) {
  const { searchParams } = new URL(req.url);
  const email = searchParams.get("email");
  const db = await readStoreDb();
  db.waitlist = email ? db.waitlist.filter((w) => w.email !== email) : [];
  await writeStoreDb(db);
  return NextResponse.json({ waitlist: db.waitlist });
}
