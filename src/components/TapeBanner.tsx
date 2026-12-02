"use client";

import React, { useEffect, useRef } from "react";
import { scrollState, subscribeFrame } from "@/lib/scroll";

const TAPE_WORDS: Record<number, string> = {
  4: "Dress sharp",
  11: "Drop 04",
  18: "Stay unforgettable",
  25: "300 of each",
  32: "Surat Atelier",
};

export function TapeBanner({
  tilt = -3.2,
  speed = 0.42,
  tone = "butter",
}: {
  tilt?: number;
  speed?: number;
  tone?: string;
}) {
  const ref = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const strip = el.firstElementChild as HTMLElement | null;
    if (!strip) return;
    let visible = false;
    const io = new IntersectionObserver(
      ([entry]) => {
        visible = entry.isIntersecting;
      },
      { rootMargin: "100px" }
    );
    io.observe(el);
    const unsub = subscribeFrame(() => {
      if (visible) {
        strip.style.transform = `translate3d(${-((scrollState.y * speed) % 4600) - 200}px,0,0)`;
      }
    });
    return () => {
      unsub();
      io.disconnect();
    };
  }, [speed]);

  return (
    <div
      className={"tape tape-" + tone}
      ref={ref}
      style={{ "--tilt": tilt + "deg" } as React.CSSProperties}
      aria-hidden="true"
    >
      <div className="tape-strip">
        {Array.from({ length: 72 }, (_, i) => {
          const k = i % 36;
          return TAPE_WORDS[k] ? (
            <span className="tape-word d" key={i}>
              {TAPE_WORDS[k]}
            </span>
          ) : (
            <span className="tape-n m" key={i}>
              {k + 1}
            </span>
          );
        })}
      </div>
    </div>
  );
}
