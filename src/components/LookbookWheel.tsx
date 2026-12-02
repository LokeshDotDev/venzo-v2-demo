"use client";

import React, { useEffect, useRef, useState } from "react";
import { formatPrice, IMG_DIMS, LOOKBOOK } from "@/lib/holler-data";
import { gsap, ScrollTrigger } from "@/lib/scroll";
import { CurvedHem } from "./CurvedHem";
import { useHoller } from "./HollerContext";
import { Icon } from "./Icons";
import { TapeBanner } from "./TapeBanner";

const SPOKE_ANGLE = 31;

export function LookbookWheel() {
  const sectionRef = useRef<HTMLElement | null>(null);
  const wheelRef = useRef<HTMLDivElement | null>(null);
  const [active, setActive] = useState(0);
  const { products, go } = useHoller();

  useEffect(() => {
    const root = sectionRef.current;
    if (!root) return;
    const ctx = gsap.context(() => {
      const st = ScrollTrigger.create({
        trigger: root,
        start: "top top",
        end: () => "+=" + window.innerHeight * (LOOKBOOK.length - 1) * 0.95,
        pin: ".look-pin",
        scrub: 0.5,
        anticipatePin: 1,
        onUpdate: (self) => {
          const raw = self.progress * (LOOKBOOK.length - 1);
          const idx = Math.min(LOOKBOOK.length - 2, Math.floor(raw));
          const t = Math.min(1, Math.max(0, (raw - idx - 0.22) / 0.56));
          const smooth = idx + t * t * (3 - 2 * t);
          if (wheelRef.current) {
            wheelRef.current.style.transform = `rotate(${(-smooth * SPOKE_ANGLE).toFixed(3)}deg)`;
          }
          const rounded = Math.round(smooth);
          root.style.setProperty("--bg", LOOKBOOK[rounded].bg);
          setActive(rounded);
        },
      });
      return () => st.kill();
    }, root);
    return () => ctx.revert();
  }, []);

  const entry = LOOKBOOK[active];
  const prod = products.find((p) => p.id === entry.id) || products[0];

  return (
    <section
      className="look panel"
      id="lookbook"
      ref={sectionRef}
      style={{ "--bg": LOOKBOOK[0].bg } as React.CSSProperties}
    >
      <CurvedHem color="var(--bg)" />
      <TapeBanner />

      <div className="look-pin">
        <header className="look-head">
          <p className="kicker m">
            <b>02</b> Lookbook · shot in Surat
          </p>
          <h2 className="d">
            Worn
            <br />
            <span className="s">very sharply</span>
          </h2>
        </header>

        <div className="look-num d" aria-hidden="true">
          <span
            className="look-digits"
            style={{ transform: `translateY(${-active * (100 / LOOKBOOK.length)}%)` }}
          >
            {LOOKBOOK.map((_, i) => (
              <b key={i}>0{i + 1}</b>
            ))}
          </span>
        </div>

        <div className="wheel" ref={wheelRef}>
          {LOOKBOOK.map((item, i) => {
            const p = products.find((x) => x.id === item.id);
            return (
              <figure
                key={item.img}
                className={"spoke" + (i === active ? " on" : "")}
                style={{ "--a": i * SPOKE_ANGLE + "deg" } as React.CSSProperties}
              >
                <img
                  src={item.src}
                  alt={`${item.who} wearing the ${p?.name ?? ""}`}
                  width={IMG_DIMS[item.img]?.w}
                  height={IMG_DIMS[item.img]?.h}
                  loading="lazy"
                />
              </figure>
            );
          })}
        </div>

        <div className="look-cap" key={active}>
          <p className="m look-who">
            <b>Look 0{active + 1}</b>
            {entry.who}
          </p>
          <p className="look-line">{entry.line}</p>
          <button className="look-take" onClick={() => go(entry.id)}>
            <span>
              <em className="d">{prod.name}</em>
              <i className="m">{formatPrice(prod.price)} · see the piece</i>
            </span>
            <Icon name="right" size={22} sw={2.4} />
          </button>
        </div>

        <ol className="look-dots" aria-hidden="true">
          {LOOKBOOK.map((_, i) => (
            <li key={i} className={i === active ? "on" : ""} />
          ))}
        </ol>
      </div>
    </section>
  );
}
