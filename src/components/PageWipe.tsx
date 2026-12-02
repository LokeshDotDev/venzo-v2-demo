"use client";

import React, { useEffect, useRef, useState } from "react";
import { gsap } from "@/lib/scroll";
import type { Product } from "@/lib/holler-data";
import { useHoller } from "./HollerContext";

export function PageWipe() {
  const { wipeRef } = useHoller();
  const elRef = useRef<HTMLDivElement | null>(null);
  const [targetProd, setTargetProd] = useState<Product | null>(null);

  useEffect(() => {
    wipeRef.current = {
      run(prod, onMid, onEnd) {
        setTargetProd(prod);
        const el = elRef.current;
        if (!el) {
          onMid?.();
          onEnd?.();
          return;
        }
        gsap.killTweensOf(el);
        gsap
          .timeline({
            onComplete: () => {
              gsap.set(el, { visibility: "hidden" });
              onEnd?.();
            },
          })
          .set(el, { visibility: "visible", yPercent: 118 })
          .to(el, { yPercent: 0, duration: 0.62, ease: "power3.inOut" })
          .fromTo(
            el.querySelectorAll(".wipe-in > *"),
            { yPercent: 110, rotate: 5 },
            { yPercent: 0, rotate: 0, duration: 0.5, stagger: 0.06, ease: "expo.out" },
            0.26
          )
          .add(() => onMid?.(), 0.66)
          .to(el, { yPercent: -118, duration: 0.7, ease: "power3.inOut" }, 1.02);
      },
    };
    return () => {
      wipeRef.current = null;
    };
  }, [wipeRef]);

  return (
    <div
      className="wipe"
      ref={elRef}
      style={
        {
          "--c": targetProd ? targetProd.room : "#a895ff",
          "--k": targetProd ? targetProd.ink : "#1a0f2e",
        } as React.CSSProperties
      }
      aria-hidden="true"
    >
      <div className="wipe-in">
        <span className="wipe-line">
          <b className="m">{targetProd ? `No. ${targetProd.no} of 08` : "Drop 04"}</b>
        </span>
        <span className="wipe-line">
          <strong className="d">{targetProd ? targetProd.name : "Back to the rail"}</strong>
        </span>
      </div>
    </div>
  );
}
