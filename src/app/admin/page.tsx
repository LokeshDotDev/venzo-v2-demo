"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { Icon } from "@/components/Icons";
import { formatPrice, slugOf, type OverheardQuote, type Product } from "@/lib/holler-data";
import type { FittingOrder, StoreDatabase, WaitlistEntry } from "@/lib/store-db";
import "./admin.css";

type Tab = "pieces" | "orders" | "waitlist" | "quotes";

export default function AdminPage() {
  const [db, setDb] = useState<StoreDatabase | null>(null);
  const [tab, setTab] = useState<Tab>("pieces");
  const [saving, setSaving] = useState(false);
  const [notice, setNotice] = useState("");
  const [newQuote, setNewQuote] = useState<OverheardQuote>({
    q: "",
    who: "",
    no: "01",
    db: 40,
  });

  const loadDb = useCallback(async () => {
    const res = await fetch("/api/store", { cache: "no-store" });
    if (res.ok) {
      setDb(await res.json());
    }
  }, []);

  useEffect(() => {
    loadDb();
  }, [loadDb]);

  const flash = (msg: string) => {
    setNotice(msg);
    setTimeout(() => setNotice(""), 3200);
  };

  const saveAll = async (next: StoreDatabase, msg = "Saved to Venzo Drop 04 ledger") => {
    setSaving(true);
    try {
      const res = await fetch("/api/store", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          products: next.products,
          soldCounts: next.soldCounts,
          quotes: next.quotes,
        }),
      });
      if (res.ok) {
        setDb(await res.json());
        flash(msg);
      }
    } finally {
      setSaving(false);
    }
  };

  const resetDefaults = async () => {
    setSaving(true);
    try {
      const res = await fetch("/api/store", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ reset: true }),
      });
      if (res.ok) {
        setDb(await res.json());
        flash("Restored original Venzo Drop 04 stock, prices & quotes");
      }
    } finally {
      setSaving(false);
    }
  };

  const updateProduct = (id: string, patch: Partial<Product>) => {
    if (!db) return;
    setDb({
      ...db,
      products: db.products.map((p) => (p.id === id ? { ...p, ...patch } : p)),
    });
  };

  const updateSold = (id: string, sold: number) => {
    if (!db) return;
    const clamped = Math.max(0, Math.min(300, Math.round(sold)));
    setDb({
      ...db,
      soldCounts: { ...db.soldCounts, [id]: clamped },
    });
  };

  const updateOrderStatus = async (
    id: string,
    status: FittingOrder["status"]
  ) => {
    const res = await fetch("/api/orders", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id, status }),
    });
    if (res.ok && db) {
      const data = await res.json();
      setDb({ ...db, orders: data.orders });
      flash(`Order ${id} marked ${status}`);
    }
  };

  const deleteOrder = async (id: string) => {
    const res = await fetch(`/api/orders?id=${encodeURIComponent(id)}`, {
      method: "DELETE",
    });
    if (res.ok && db) {
      const data = await res.json();
      setDb({ ...db, orders: data.orders });
      flash(`Removed ${id}`);
    }
  };

  const deleteWaitlist = async (email: string) => {
    const res = await fetch(
      `/api/waitlist?email=${encodeURIComponent(email)}`,
      { method: "DELETE" }
    );
    if (res.ok && db) {
      const data = await res.json();
      setDb({ ...db, waitlist: data.waitlist });
      flash(`Removed ${email}`);
    }
  };

  const addQuote = async (ev: React.FormEvent) => {
    ev.preventDefault();
    if (!db || !newQuote.q.trim() || !newQuote.who.trim()) return;
    const next = { ...db, quotes: [...db.quotes, { ...newQuote }] };
    setNewQuote({ q: "", who: "", no: "01", db: 40 });
    await saveAll(next, "Added new Overheard quote");
  };

  const removeQuote = async (idx: number) => {
    if (!db || db.quotes.length <= 1) return;
    const next = { ...db, quotes: db.quotes.filter((_, i) => i !== idx) };
    await saveAll(next, "Removed quote");
  };

  if (!db) {
    return (
      <div className="adm-shell">
        <div className="adm-inner">
          <p className="m">Counting the rail...</p>
        </div>
      </div>
    );
  }

  const totalRun = db.products.length * 300;
  const totalSold = db.products.reduce(
    (sum, p) => sum + (db.soldCounts[p.id] ?? 0),
    0
  );
  const totalLeft = totalRun - totalSold;
  const estRevenue = db.products.reduce(
    (sum, p) => sum + (db.soldCounts[p.id] ?? 0) * p.price,
    0
  );

  return (
    <div className="adm-shell">
      <div className="adm-inner">
        <header className="adm-top">
          <div>
            <p className="kicker m">
              <b>Admin</b> @venzo_officiall · Surat Atelier · Drop 04
            </p>
            <h1 className="d adm-title">
              Venzo <span className="s">ledger</span>
            </h1>
          </div>

          <div className="adm-actions">
            <Link className="adm-btn m" href="/">
              <Icon name="left" size={16} sw={2.4} />
              View live rail
            </Link>
            <button
              className="adm-btn m"
              onClick={resetDefaults}
              disabled={saving}
            >
              Reset defaults
            </button>
            <button
              className="adm-btn adm-btn-hot m"
              onClick={() => saveAll(db)}
              disabled={saving}
            >
              {saving ? "Saving..." : "Save changes"}
              <Icon name="tick" size={16} sw={2.4} />
            </button>
          </div>
        </header>

        <section className="adm-kpis">
          <div className="adm-kpi adm-kpi-lime">
            <span className="m">Still hanging</span>
            <strong className="d">{totalLeft} / {totalRun}</strong>
          </div>
          <div className="adm-kpi adm-kpi-butter">
            <span className="m">Gone from rail</span>
            <strong className="d">{totalSold}</strong>
          </div>
          <div className="adm-kpi adm-kpi-lilac">
            <span className="m">Gross drop value</span>
            <strong className="d">{formatPrice(estRevenue)}</strong>
          </div>
          <div className="adm-kpi adm-kpi-sky">
            <span className="m">Fitting room / Waitlist</span>
            <strong className="d">
              {db.orders.length} / {db.waitlist.length}
            </strong>
          </div>
        </section>

        {notice && (
          <div className="adm-toast m" role="status">
            <span>{notice}</span>
            <span>OK</span>
          </div>
        )}

        <div className="adm-tabs" role="tablist">
          <button
            className={"adm-tab m" + (tab === "pieces" ? " on" : "")}
            onClick={() => setTab("pieces")}
          >
            01 Pieces &amp; Stock ({db.products.length})
          </button>
          <button
            className={"adm-tab m" + (tab === "orders" ? " on" : "")}
            onClick={() => setTab("orders")}
          >
            02 Fitting Room ({db.orders.length})
          </button>
          <button
            className={"adm-tab m" + (tab === "waitlist" ? " on" : "")}
            onClick={() => setTab("waitlist")}
          >
            03 Drop 05 Waitlist ({db.waitlist.length})
          </button>
          <button
            className={"adm-tab m" + (tab === "quotes" ? " on" : "")}
            onClick={() => setTab("quotes")}
          >
            04 Overheard ({db.quotes.length})
          </button>
        </div>

        {tab === "pieces" && (
          <div className="adm-grid">
            {db.products.map((prod) => {
              const sold = db.soldCounts[prod.id] ?? 0;
              const left = Math.max(0, 300 - sold);
              return (
                <article
                  key={prod.id}
                  className="adm-card"
                  style={
                    { "--room": prod.tile || prod.room } as React.CSSProperties
                  }
                >
                  <div className="adm-card-head">
                    <div className="adm-thumb">
                      <img src={`/img/${prod.id}-front.webp`} alt={prod.name} />
                    </div>
                    <div>
                      <span className="m">
                        No. {prod.no} · {prod.kind}
                      </span>
                      <h2 className="d" style={{ fontSize: 28, marginTop: 4 }}>
                        {prod.name}
                      </h2>
                      <span className="m" style={{ opacity: 0.7 }}>
                        {left} left of 300
                      </span>
                    </div>
                    <Link
                      className="adm-btn m"
                      href={`/p/${slugOf(prod.id)}`}
                      style={{ padding: "8px 10px" }}
                    >
                      <Icon name="out" size={14} />
                    </Link>
                  </div>

                  <div className="adm-fields">
                    <div className="adm-field">
                      <label className="m">Price (₹)</label>
                      <input
                        type="number"
                        value={prod.price}
                        onChange={(e) =>
                          updateProduct(prod.id, {
                            price: Number(e.target.value) || 0,
                          })
                        }
                      />
                    </div>
                    <div className="adm-field">
                      <label className="m">Loudness (dB)</label>
                      <input
                        type="number"
                        value={prod.db}
                        onChange={(e) =>
                          updateProduct(prod.id, {
                            db: Number(e.target.value) || 0,
                          })
                        }
                      />
                    </div>
                    <div className="adm-field">
                      <label className="m">Gone (/300)</label>
                      <input
                        type="number"
                        min={0}
                        max={300}
                        value={sold}
                        onChange={(e) =>
                          updateSold(prod.id, Number(e.target.value) || 0)
                        }
                      />
                    </div>
                  </div>

                  <div className="adm-field">
                    <label className="m">Cloth</label>
                    <input
                      type="text"
                      value={prod.fabric}
                      onChange={(e) =>
                        updateProduct(prod.id, { fabric: e.target.value })
                      }
                    />
                  </div>

                  <div className="adm-field">
                    <label className="m">Blurb</label>
                    <textarea
                      value={prod.blurb}
                      onChange={(e) =>
                        updateProduct(prod.id, { blurb: e.target.value })
                      }
                    />
                  </div>
                </article>
              );
            })}
          </div>
        )}

        {tab === "orders" && (
          <div className="adm-table-wrap">
            {db.orders.length === 0 ? (
              <div style={{ padding: 28 }}>
                <p className="m">
                  No fitting room checkouts yet. Take a piece off the rail and
                  click &quot;Take them home&quot; in the Fitting Room drawer to
                  log one here.
                </p>
              </div>
            ) : (
              <table className="adm-table">
                <thead>
                  <tr>
                    <th className="m">Order</th>
                    <th className="m">Pieces</th>
                    <th className="m">Total</th>
                    <th className="m">Status</th>
                    <th className="m">Action</th>
                  </tr>
                </thead>
                <tbody>
                  {db.orders.map((ord) => (
                    <tr key={ord.id}>
                      <td>
                        <strong className="m">{ord.id}</strong>
                        <div className="m" style={{ opacity: 0.6 }}>
                          {new Date(ord.createdAt).toLocaleString()}
                        </div>
                      </td>
                      <td>
                        {ord.items.map((it, i) => (
                          <div key={i}>
                            {it.qty}× No. {it.no} {it.name} ({it.size})
                          </div>
                        ))}
                      </td>
                      <td className="d" style={{ fontSize: 24 }}>
                        {formatPrice(ord.total)}
                      </td>
                      <td>
                        <select
                          className={`adm-pill m ${ord.status}`}
                          value={ord.status}
                          onChange={(e) =>
                            updateOrderStatus(
                              ord.id,
                              e.target.value as FittingOrder["status"]
                            )
                          }
                        >
                          <option value="new">New</option>
                          <option value="packed">Packed</option>
                          <option value="collected">Collected</option>
                        </select>
                      </td>
                      <td>
                        <button
                          className="adm-btn m"
                          onClick={() => deleteOrder(ord.id)}
                        >
                          Remove
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        )}

        {tab === "waitlist" && (
          <div className="adm-table-wrap">
            {db.waitlist.length === 0 ? (
              <div style={{ padding: 28 }}>
                <p className="m">
                  Nobody on the Drop 05 list yet. Submit an email in the footer
                  &quot;Drop 05 is on the machines&quot; form to see it here.
                </p>
              </div>
            ) : (
              <table className="adm-table">
                <thead>
                  <tr>
                    <th className="m">Email</th>
                    <th className="m">Signed up</th>
                    <th className="m">Action</th>
                  </tr>
                </thead>
                <tbody>
                  {db.waitlist.map((w: WaitlistEntry) => (
                    <tr key={w.email}>
                      <td className="m">{w.email}</td>
                      <td className="m" style={{ opacity: 0.7 }}>
                        {new Date(w.createdAt).toLocaleString()}
                      </td>
                      <td>
                        <button
                          className="adm-btn m"
                          onClick={() => deleteWaitlist(w.email)}
                        >
                          Remove
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        )}

        {tab === "quotes" && (
          <div style={{ display: "grid", gap: 20 }}>
            <form className="adm-card" onSubmit={addQuote}>
              <h2 className="d" style={{ fontSize: 28 }}>
                Add an Overheard quote
              </h2>
              <div className="adm-fields">
                <div className="adm-field">
                  <label className="m">Speaker</label>
                  <input
                    type="text"
                    placeholder="e.g. Maya"
                    value={newQuote.who}
                    onChange={(e) =>
                      setNewQuote({ ...newQuote, who: e.target.value })
                    }
                  />
                </div>
                <div className="adm-field">
                  <label className="m">Piece No.</label>
                  <input
                    type="text"
                    placeholder="01"
                    value={newQuote.no}
                    onChange={(e) =>
                      setNewQuote({ ...newQuote, no: e.target.value })
                    }
                  />
                </div>
                <div className="adm-field">
                  <label className="m">Baseline dB</label>
                  <input
                    type="number"
                    value={newQuote.db}
                    onChange={(e) =>
                      setNewQuote({
                        ...newQuote,
                        db: Number(e.target.value) || 30,
                      })
                    }
                  />
                </div>
              </div>
              <div className="adm-field">
                <label className="m">Quote</label>
                <textarea
                  placeholder="What did they whisper?"
                  value={newQuote.q}
                  onChange={(e) =>
                    setNewQuote({ ...newQuote, q: e.target.value })
                  }
                />
              </div>
              <div>
                <button className="adm-btn adm-btn-hot m" type="submit">
                  Add to Overheard
                  <Icon name="plus" size={16} />
                </button>
              </div>
            </form>

            <div className="adm-table-wrap">
              <table className="adm-table">
                <thead>
                  <tr>
                    <th className="m">Speaker</th>
                    <th className="m">dB</th>
                    <th className="m">Quote</th>
                    <th className="m">Action</th>
                  </tr>
                </thead>
                <tbody>
                  {db.quotes.map((qt, i) => (
                    <tr key={qt.who + i}>
                      <td className="m">
                        {qt.who} · No. {qt.no}
                      </td>
                      <td className="d" style={{ fontSize: 24 }}>
                        {qt.db} dB
                      </td>
                      <td>{qt.q}</td>
                      <td>
                        <button
                          className="adm-btn m"
                          onClick={() => removeQuote(i)}
                          disabled={db.quotes.length <= 1}
                        >
                          Remove
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
