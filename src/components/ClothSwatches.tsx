"use client";

import React, { useEffect, useRef, useState } from "react";
import { SWATCHES } from "@/lib/holler-data";
import { gsap } from "@/lib/scroll";
import { CurvedHem } from "./CurvedHem";

export function ClothSwatches() {
  const sectionRef = useRef<HTMLElement | null>(null);
  const [active, setActive] = useState(2);

  useEffect(() => {
    const root = sectionRef.current;
    if (!root) return;
    const ctx = gsap.context(() => {
      gsap.fromTo(
        ".fan",
        { "--open": 0 },
        {
          "--open": 1,
          ease: "none",
          scrollTrigger: {
            trigger: ".fan",
            start: "top 92%",
            end: "top 28%",
            scrub: 0.7,
          },
        }
      );
      gsap.from(".cloth-h .wd", {
        yPercent: 115,
        rotate: 6,
        stagger: 0.06,
        duration: 1,
        ease: "expo.out",
        scrollTrigger: { trigger: ".cloth-h", start: "top 85%" },
      });
    }, root);
    return () => ctx.revert();
  }, []);

  const onFanPointer = (ev: React.PointerEvent<HTMLDivElement>) => {
    const rect = ev.currentTarget.getBoundingClientRect();
    const dx = ev.clientX - (rect.left + rect.width * 0.5);
    const dy = ev.clientY - (rect.top + rect.height * 0.88);
    const dist = Math.hypot(dx, dy) / rect.width;
    if (dist < 0.06 || dist > 0.8) return;
    const deg = (Math.atan2(dy, dx) * 180) / Math.PI;
    if (deg >= -168 && deg <= 8) {
      setActive(Math.min(5, Math.floor((deg + 168) / 16.8)));
    }
  };

  const swatch = SWATCHES[active];

  return (
    <section
      className="cloth panel"
      id="cloth"
      ref={sectionRef}
      style={{ "--bg": "var(--plum)" } as React.CSSProperties}
    >
      <CurvedHem color="var(--plum)" stitch="rgba(255,243,223,.5)" />
      <div className="cloth-in">
        <div className="cloth-copy">
          <p className="kicker m">
            <b>03</b> What it is made of
          </p>
          <h2 className="d cloth-h">
            <span className="wl">
              <span className="wd">Good cloth</span>
            </span>
            <span className="wl">
              <span className="wd">does half</span>
            </span>
            <span className="wl">
              <span className="wd">
                the <i className="s">talking</i>
              </span>
            </span>
          </h2>

          <div className="cloth-card" key={active}>
            <p className="m cloth-no">Swatch 0{active + 1} / 06</p>
            <h3 className="d">{swatch.n}</h3>
            <dl>
              <div>
                <dt className="m">Weight</dt>
                <dd className="d">{swatch.w}</dd>
              </div>
              <div>
                <dt className="m">Origin</dt>
                <dd>{swatch.from}</dd>
              </div>
              <div>
                <dt className="m">Used in</dt>
                <dd>{swatch.used}</dd>
              </div>
            </dl>
            <p className="cloth-say">{swatch.say}</p>
          </div>
        </div>

        <div
          className="fan"
          role="list"
          onPointerMove={onFanPointer}
          onPointerDown={onFanPointer}
        >
          {SWATCHES.map((sw, i) => (
            <button
              key={sw.n}
              role="listitem"
              className={"swatch" + (i === active ? " on" : "")}
              style={{ "--i": i - 2.5 } as React.CSSProperties}
              onFocus={() => setActive(i)}
              aria-label={sw.n}
            >
              <img
                src={sw.img}
                alt=""
                width={620}
                height={620}
                loading="lazy"
                draggable={false}
              />
              <span className="m swatch-tab">0{i + 1}</span>
            </button>
          ))}
          <i className="rivet" />
        </div>
      </div>
    </section>
  );
}
