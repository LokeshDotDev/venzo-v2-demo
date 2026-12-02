"use client";

import React, { useEffect, useRef, useState } from "react";
import { IMG_DIMS } from "@/lib/holler-data";
import { gsap } from "@/lib/scroll";
import { CurvedHem } from "./CurvedHem";
import { useHoller } from "./HollerContext";

export function OverheardQuotes() {
  const { quotes } = useHoller();
  const sectionRef = useRef<HTMLElement | null>(null);
  const dbNumRef = useRef<HTMLElement | null>(null);
  const [active, setActive] = useState(0);

  useEffect(() => {
    const root = sectionRef.current;
    if (!root) return;
    const ctx = gsap.context(() => {
      gsap.from(".said", {
        x: -70,
        opacity: 0,
        stagger: 0.07,
        duration: 0.9,
        ease: "expo.out",
        scrollTrigger: { trigger: ".saids", start: "top 84%" },
      });
      gsap.from(".amp", {
        scale: 0.86,
        rotate: 3,
        opacity: 0,
        duration: 1.1,
        ease: "back.out(1.5)",
        scrollTrigger: { trigger: ".amp", start: "top 84%" },
      });
      gsap.to(".amp-horn", {
        rotate: -10,
        yPercent: -8,
        ease: "none",
        scrollTrigger: {
          trigger: ".amp",
          start: "top bottom",
          end: "bottom top",
          scrub: true,
        },
      });
    }, root);
    return () => ctx.revert();
  }, []);

  useEffect(() => {
    const cur = quotes[active] || quotes[0];
    if (!cur) return;
    const obj = { v: cur.db };
    const tween = gsap.to(obj, {
      v: cur.db + 68,
      duration: 0.9,
      ease: "power3.out",
      onUpdate: () => {
        if (dbNumRef.current) {
          dbNumRef.current.textContent = String(Math.round(obj.v));
        }
      },
    });
    return () => {
      tween.kill();
    };
  }, [active, quotes]);

  const current = quotes[active] || quotes[0];

  return (
    <section
      className="shout-s panel"
      id="heard"
      ref={sectionRef}
      style={{ "--bg": "var(--pink)" } as React.CSSProperties}
    >
      <CurvedHem color="var(--pink)" />
      <div className="shout-in">
        <header>
          <p className="kicker m">
            <b>07</b> Overheard, barely
          </p>
          <h2 className="d">
            Sharp dressers,
            <br />
            <span className="s">speaking softly</span>
          </h2>
        </header>

        <div className="shout-grid">
          <ul className="saids">
            {quotes.map((item, i) => (
              <li key={item.who + i}>
                <button
                  className={"said" + (active === i ? " on" : "")}
                  onPointerMove={() => setActive(i)}
                  onFocus={() => setActive(i)}
                  onClick={() => setActive(i)}
                >
                  <span className="said-db m">
                    <b>{item.db}</b> dB
                  </span>
                  <span className="said-q">{item.q}</span>
                  <span className="said-who m">
                    {item.who} · No. {item.no}
                  </span>
                </button>
              </li>
            ))}
          </ul>

          <figure className="amp">
            <img
              className="amp-horn"
              src="/img/prop-4.webp"
              alt=""
              width={IMG_DIMS["prop-4"]?.w}
              height={IMG_DIMS["prop-4"]?.h}
              loading="lazy"
            />
            <figcaption className="m amp-top">
              <span>Now at</span>
              <b className="d">
                <i ref={dbNumRef}>{current.db + 68}</i> dB
              </b>
            </figcaption>
            <blockquote className="d amp-q" key={active}>
              {current.q.split(" ").map((word, i) => (
                <span key={i} style={{ "--i": i } as React.CSSProperties}>
                  {word}{" "}
                </span>
              ))}
            </blockquote>
            <p className="m amp-who">
              {current.who}, who bought No. {current.no} and would rather not discuss it
            </p>
          </figure>
        </div>
      </div>
    </section>
  );
}
