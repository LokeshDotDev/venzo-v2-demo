"use client";

import React, { useEffect, useRef } from "react";
import { formatPrice, GL_MANIFEST } from "@/lib/holler-data";
import { gsap } from "@/lib/scroll";
import { attachPendulum, CurvedHem } from "./CurvedHem";
import { useHoller } from "./HollerContext";
import { Icon } from "./Icons";

export function DropTickets() {
  const sectionRef = useRef<HTMLElement | null>(null);
  const { products, go } = useHoller();

  useEffect(() => {
    const root = sectionRef.current;
    if (!root) return;

    const pendulums = Array.from(root.querySelectorAll<HTMLElement>(".pt-sw")).map((el, i) =>
      attachPendulum(el, {
        push: 5 + (i % 3) * 1.5,
        dir: i % 2 ? 1 : -1,
        max: 14,
        kick: 46,
        stiff: 120,
        damp: 4.2,
      })
    );

    const ctx = gsap.context(() => {
      gsap.from(".pt-in", {
        y: -260,
        rotate: (i: number) => (i % 2 ? 22 : -22),
        opacity: 0,
        stagger: { each: 0.07, from: "start" },
        duration: 1.2,
        ease: "bounce.out",
        scrollTrigger: { trigger: ".pts", start: "top 80%" },
      });
      gsap.from(".drop-h .wd", {
        yPercent: 115,
        rotate: 6,
        stagger: 0.06,
        duration: 1,
        ease: "expo.out",
        scrollTrigger: { trigger: ".drop-h", start: "top 85%" },
      });
    }, root);

    return () => {
      pendulums.forEach((p) => p.stop());
      ctx.revert();
    };
  }, [products]);

  const sorted = [...products].sort((a, b) => a.db - b.db);

  return (
    <section
      className="drop panel"
      id="drop"
      ref={sectionRef}
      style={{ "--bg": "var(--cream)" } as React.CSSProperties}
    >
      <CurvedHem color="var(--cream)" />
      <div className="drop-in">
        <header className="drop-head">
          <p className="kicker m">
            <b>06</b> Drop 04, in full
          </p>
          <h2 className="d drop-h">
            <span className="wl">
              <span className="wd">Eight pieces.</span>
            </span>
            <span className="wl">
              <span className="wd">
                Pick a <i className="s">fit.</i>
              </span>
            </span>
          </h2>
          <p className="drop-sub">
            Sorted from quiet luxury to full street volume. Tap a ticket for the whole
            story on that piece.
          </p>
        </header>

        <ul className="pts">
          {sorted.map((prod, i) => (
            <li
              key={prod.id}
              className="pt"
              style={
                {
                  "--room": prod.tile || prod.room,
                  "--ink2": prod.ink,
                  "--pt": 26 + ((i * 37) % 46) + "px",
                } as React.CSSProperties
              }
            >
              <div className="pt-sw">
                <i className="pt-cord" />
                <button
                  className="pt-in"
                  onClick={() => go(prod.id)}
                  aria-label={`${prod.name}, ${formatPrice(prod.price)}`}
                >
                  <i className="pt-hole" />
                  <span className="pt-top m">
                    <b>No. {prod.no}</b>
                    <span>{prod.db} dB</span>
                  </span>
                  <span className="pt-img">
                    <img
                      src={`/img/${prod.id}-front.webp`}
                      alt=""
                      width={GL_MANIFEST[prod.id]?.front.w}
                      height={GL_MANIFEST[prod.id]?.front.h}
                      loading="lazy"
                    />
                  </span>
                  <span className="pt-name d">{prod.name}</span>
                  <span className="pt-foot">
                    <span className="m">{prod.kind}</span>
                    <strong className="d">{formatPrice(prod.price)}</strong>
                    <Icon name="right" size={18} sw={2.4} />
                  </span>
                </button>
              </div>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
