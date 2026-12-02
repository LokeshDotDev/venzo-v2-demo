"use client";

import React, { useEffect, useState } from "react";
import { formatPrice, GL_MANIFEST } from "@/lib/holler-data";
import { scrollToTarget, setScrollLocked } from "@/lib/scroll";
import { useHoller } from "./HollerContext";
import { Icon } from "./Icons";

export function FittingRoomDrawer() {
  const { roomOpen, setRoomOpen, lines, count, total, bump, remove, go, pid } = useHoller();
  const [checkedOut, setCheckedOut] = useState(false);

  useEffect(() => {
    setScrollLocked(roomOpen);
  }, [roomOpen]);

  useEffect(() => {
    if (!roomOpen) {
      setCheckedOut(false);
      return;
    }
    const onKey = (ev: KeyboardEvent) => {
      if (ev.key === "Escape") setRoomOpen(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [roomOpen, setRoomOpen]);

  const handleCheckout = () => {
    setCheckedOut(true);
    if (lines.length > 0) {
      fetch("/api/orders", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          items: lines.map((l) => ({
            id: l.id,
            name: l.product.name,
            no: l.product.no,
            size: l.size,
            qty: l.qty,
            price: l.product.price,
          })),
          total,
        }),
      }).catch(() => {});
    }
  };

  return (
    <div className={"room" + (roomOpen ? " is-open" : "")} aria-hidden={!roomOpen}>
      <div className="room-veil" onClick={() => setRoomOpen(false)} />
      <div className="curtain" aria-hidden="true">
        <div className="curtain-rail">
          {Array.from({ length: 12 }, (_, i) => (
            <i key={i} style={{ "--i": i } as React.CSSProperties} />
          ))}
        </div>
        {Array.from({ length: 12 }, (_, i) => (
          <span key={i} className="pleat" style={{ "--i": i } as React.CSSProperties} />
        ))}
      </div>

      <aside
        className="room-in"
        role="dialog"
        aria-modal="true"
        aria-label="Fitting room"
        data-lenis-prevent="true"
      >
        <header className="room-head">
          <div>
            <p className="m">Fitting room · Parvat Patiya</p>
            <h2 className="d">
              {count ? (
                <>
                  You took <span className="s">{count}</span> in
                </>
              ) : (
                <>
                  Nothing <span className="s">yet</span>
                </>
              )}
            </h2>
          </div>
          <button
            className="room-close"
            onClick={() => setRoomOpen(false)}
            aria-label="Close the fitting room"
          >
            <Icon name="x" size={20} sw={2.6} />
          </button>
        </header>

        {count === 0 ? (
          <div className="room-empty">
            <svg viewBox="0 0 200 120" aria-hidden="true">
              <path
                d="M100 46c0-14 17-13 17-27a17 17 0 0 0-34-2M100 46 20 96c-7 5-4 15 5 15h150c9 0 12-10 5-15z"
                fill="none"
                stroke="currentColor"
                strokeWidth="6"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
            <p>
              Three empty hooks and a mirror that is kinder than most. Take something off the
              rail and it will be waiting in here.
            </p>
            <button
              className="room-go"
              onClick={() => {
                setRoomOpen(false);
                if (pid) go(null, { to: 0 });
                else scrollToTarget(0);
              }}
            >
              <span className="d">Back to the rail</span>
              <Icon name="right" size={20} sw={2.4} />
            </button>
          </div>
        ) : (
          <>
            <ul className="hooks">
              {lines.map((line, i) => (
                <li
                  key={line.id + line.size}
                  className="hook"
                  style={
                    {
                      "--room": line.product.tile || line.product.room,
                      "--i": i,
                    } as React.CSSProperties
                  }
                >
                  <span className="hook-img">
                    <img
                      src={`/img/${line.id}-front.webp`}
                      alt=""
                      width={GL_MANIFEST[line.id]?.front.w}
                      height={GL_MANIFEST[line.id]?.front.h}
                    />
                  </span>
                  <span className="hook-txt">
                    <span className="m">
                      No. {line.product.no} · size {line.size}
                    </span>
                    <button className="hook-name d" onClick={() => go(line.id)}>
                      {line.product.name}
                    </button>
                    <span className="hook-qty">
                      <button
                        onClick={() => bump(line.id, line.size, -1)}
                        aria-label="One fewer"
                      >
                        <Icon name="minus" size={14} sw={2.8} />
                      </button>
                      <b className="m">{line.qty}</b>
                      <button onClick={() => bump(line.id, line.size, 1)} aria-label="One more">
                        <Icon name="plus" size={14} sw={2.8} />
                      </button>
                      <button
                        className="hook-rm m"
                        onClick={() => remove(line.id, line.size)}
                      >
                        Hang it back
                      </button>
                    </span>
                  </span>
                  <strong className="d hook-price">
                    {formatPrice(line.product.price * line.qty)}
                  </strong>
                </li>
              ))}
            </ul>

            <footer className="room-foot">
              <p className="room-total">
                <span className="m">All of it, shipping included</span>
                <strong className="d">{formatPrice(total)}</strong>
              </p>
              <button className="room-pay" onClick={handleCheckout}>
                <span className="d">Take them home</span>
                <Icon name="right" size={22} sw={2.4} />
              </button>
              <p className={"room-note m" + (checkedOut ? " on" : "")}>
                Saved to Venzo Drop 04 orders. Complete UPI or pick up in person at our
                Parvat Patiya, Surat studio.
              </p>
            </footer>
          </>
        )}
      </aside>
    </div>
  );
}
