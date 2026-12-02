"use client";

import React, { useEffect, useRef } from "react";
import { scrollState, subscribeFrame } from "@/lib/scroll";

interface HemItem {
  fill: SVGPathElement;
  stitch: SVGPathElement;
  rest: number;
  last: number;
  live: boolean;
}

const activeHems = new Set<HemItem>();
const hemMotion = { a: 0, v: 0 };
let unsubHems: (() => void) | null = null;

function hemPath(a: number, offset = 0) {
  const cy = 100 - a * 2;
  return `M0,${100 + offset} Q500,${cy + offset} 1000,${100 + offset}`;
}

function startHemsLoop() {
  unsubHems = subscribeFrame((dt) => {
    const target = Math.max(-34, Math.min(40, scrollState.v * 0.55));
    hemMotion.v += (130 * (target - hemMotion.a) - 9 * hemMotion.v) * dt;
    hemMotion.a += hemMotion.v * dt;
    for (const h of activeHems) {
      if (!h.live) continue;
      const val = Math.max(4, Math.min(49, h.rest + hemMotion.a));
      if (Math.abs(val - h.last) >= 0.05) {
        h.last = val;
        h.fill.setAttribute("d", hemPath(val) + " L1000,101 L0,101 Z");
        h.stitch.setAttribute("d", hemPath(val, 13));
      }
    }
  });
}

export function CurvedHem({
  color,
  stitch = "rgba(26,15,46,.55)",
  rest = 30,
}: {
  color: string;
  stitch?: string;
  rest?: number;
}) {
  const ref = useRef<SVGSVGElement | null>(null);

  useEffect(() => {
    const svg = ref.current;
    if (!svg) return;
    const fill = svg.querySelector<SVGPathElement>(".hem-fill");
    const stitchPath = svg.querySelector<SVGPathElement>(".hem-stitch");
    if (!fill || !stitchPath) return;

    const item: HemItem = { fill, stitch: stitchPath, rest, last: -1, live: false };
    activeHems.add(item);
    if (!unsubHems) startHemsLoop();

    const io = new IntersectionObserver(
      ([entry]) => {
        item.live = entry.isIntersecting;
      },
      { rootMargin: "200px" }
    );
    io.observe(svg);

    return () => {
      activeHems.delete(item);
      io.disconnect();
      if (!activeHems.size && unsubHems) {
        unsubHems();
        unsubHems = null;
      }
    };
  }, [rest]);

  return (
    <svg
      className="hem"
      ref={ref}
      viewBox="0 0 1000 100"
      preserveAspectRatio="none"
      aria-hidden="true"
    >
      <path className="hem-fill" d={hemPath(rest) + " L1000,101 L0,101 Z"} fill={color} />
      <path
        className="hem-stitch"
        d={hemPath(rest, 13)}
        fill="none"
        stroke={stitch}
        strokeWidth="2.5"
        strokeDasharray="11 8"
        strokeLinecap="round"
        vectorEffect="non-scaling-stroke"
      />
    </svg>
  );
}

interface PendulumItem {
  el: HTMLElement;
  a: number;
  v: number;
  shown: number;
  push: number;
  stiff: number;
  damp: number;
  max: number;
  dir: number;
  live: boolean;
}

const activePendulums = new Set<PendulumItem>();
let unsubPendulums: (() => void) | null = null;

function startPendulumsLoop() {
  unsubPendulums = subscribeFrame((dt) => {
    for (const p of activePendulums) {
      if (!p.live) continue;
      p.v += (-p.stiff * p.a - p.damp * p.v + scrollState.v * p.push * p.dir) * dt;
      p.a = Math.max(-p.max, Math.min(p.max, p.a + p.v * dt));
      if (Math.abs(p.a - p.shown) > 0.01) {
        p.shown = p.a;
        p.el.style.transform = `rotate(${p.a.toFixed(2)}deg)`;
      }
    }
  });
}

export function attachPendulum(
  el: HTMLElement,
  {
    push = 7,
    stiff = 170,
    damp = 5.5,
    max = 26,
    dir = 1,
    kick = 70,
    hit = el.parentElement,
  }: {
    push?: number;
    stiff?: number;
    damp?: number;
    max?: number;
    dir?: number;
    kick?: number;
    hit?: HTMLElement | null;
  } = {}
) {
  const item: PendulumItem = {
    el,
    a: 0,
    v: 0,
    shown: 0,
    push,
    stiff,
    damp,
    max,
    dir,
    live: true,
  };
  activePendulums.add(item);
  if (!unsubPendulums) startPendulumsLoop();

  const io = new IntersectionObserver(
    ([entry]) => {
      item.live = entry.isIntersecting;
    },
    { rootMargin: "120px" }
  );
  io.observe(el);

  const onEnter = (ev: PointerEvent) => {
    item.v += (ev.movementX || Math.random() - 0.5) >= 0 ? kick : -kick;
  };
  hit?.addEventListener("pointerenter", onEnter);

  return {
    kick: (dv: number) => {
      item.v += dv;
    },
    stop: () => {
      activePendulums.delete(item);
      io.disconnect();
      hit?.removeEventListener("pointerenter", onEnter);
      if (!activePendulums.size && unsubPendulums) {
        unsubPendulums();
        unsubPendulums = null;
      }
    },
  };
}
