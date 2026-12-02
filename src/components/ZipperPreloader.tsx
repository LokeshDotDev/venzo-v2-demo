"use client";

import React, { useEffect, useRef } from "react";
import { gsap } from "@/lib/scroll";
import { Icon } from "./Icons";

export function ZipperPreloader({
  progress,
  onOpen,
  onDone,
}: {
  progress: number;
  onOpen: () => void;
  onDone: () => void;
}) {
  const rootRef = useRef<HTMLDivElement | null>(null);
  const numRef = useRef<HTMLSpanElement | null>(null);
  const stateRef = useRef({
    v: 0,
    real: 0,
    t0: performance.now(),
    done: false,
  });

  useEffect(() => {
    stateRef.current.real = progress;
  }, [progress]);

  useEffect(() => {
    const el = rootRef.current;
    const st = stateRef.current;
    if (!el) return;

    const tick = () => {
      if (st.done) return;
      const elapsed = Math.min(1, (performance.now() - st.t0) / 2600);
      const target = Math.min(st.real, elapsed);
      st.v += (target - st.v) * 0.09;
      if (target >= 1 && st.v > 0.992) st.v = 1;
      const s = st.v * st.v * (3 - 2 * st.v);
      el.style.setProperty("--y", (0.085 + 0.83 * s).toFixed(4));
      el.style.setProperty("--a", (1.5 + 12.5 * s).toFixed(3) + "deg");
      if (numRef.current) {
        numRef.current.textContent = String(Math.round(st.v * 100)).padStart(3, "0");
      }

      if (st.v >= 1) {
        st.done = true;
        const anim = { y: 0.915, a: 14, x: 0 };
        const apply = () => {
          el.style.setProperty("--y", String(anim.y));
          el.style.setProperty("--a", anim.a + "deg");
          el.style.setProperty("--x", String(anim.x));
        };
        gsap
          .timeline({ onComplete: onDone })
          .to(el.querySelectorAll(".zip-copy > *"), {
            opacity: 0,
            y: 14,
            duration: 0.3,
            stagger: 0.03,
            ease: "power2.in",
          })
          .to(
            anim,
            {
              y: 1.02,
              a: 17,
              duration: 0.28,
              ease: "power2.in",
              onUpdate: apply,
            },
            0.1
          )
          .add(() => onOpen?.(), 0.36)
          .to(
            anim,
            {
              a: 58,
              x: 1,
              y: 1.5,
              duration: 1.15,
              ease: "expo.inOut",
              onUpdate: apply,
            },
            0.36
          );
      }
    };

    gsap.ticker.add(tick);
    return () => {
      gsap.ticker.remove(tick);
    };
  }, [onDone, onOpen]);

  const half = (side: "l" | "r") => (
    <div className={"zip-half zip-" + side}>
      <div className="zip-flap">
        <i className="zip-teeth" />
      </div>
      <div className="zip-shut">
        <i className="zip-teeth" />
      </div>
    </div>
  );

  return (
    <div className="zip" ref={rootRef} role="status" aria-label="Loading Venzo">
      {half("l")}
      {half("r")}
      <div className="zip-pull" aria-hidden="true">
        <svg viewBox="0 0 60 150" width="60" height="150">
          <path
            d="M14 4h32l6 30-10 22H18L8 34z"
            fill="#fff3df"
            stroke="#1a0f2e"
            strokeWidth="3"
            strokeLinejoin="round"
          />
          <rect
            x="24"
            y="14"
            width="12"
            height="26"
            rx="6"
            fill="none"
            stroke="#1a0f2e"
            strokeWidth="3"
          />
          <path d="M30 34v18" stroke="#1a0f2e" strokeWidth="5" strokeLinecap="round" />
          <rect
            x="15"
            y="50"
            width="30"
            height="94"
            rx="15"
            fill="#d6f73a"
            stroke="#1a0f2e"
            strokeWidth="3"
          />
          <circle cx="30" cy="66" r="6" fill="#ff5a12" stroke="#1a0f2e" strokeWidth="3" />
          <path
            d="M30 86v42"
            stroke="#1a0f2e"
            strokeWidth="3"
            strokeLinecap="round"
            strokeDasharray="1 7"
          />
        </svg>
      </div>
      <div className="zip-copy">
        <p className="zip-mark s">Venzo</p>
        <p className="zip-num d">
          <span ref={numRef}>000</span>
          <i>%</i>
        </p>
        <p className="zip-note m">
          Unzipping Drop 04 · Surat Atelier
          <br />
          Eight pieces · three hundred of each
        </p>
        <a
          className="zip-credit m"
          href="https://www.instagram.com/venzo_officiall/"
          target="_blank"
          rel="noreferrer"
        >
          @venzo_officiall · Dress Sharp <Icon name="out" size={12} sw={2.4} />
        </a>
      </div>
    </div>
  );
}
