import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import Lenis from "lenis";

if (typeof window !== "undefined") {
  gsap.registerPlugin(ScrollTrigger);
}

export { gsap, ScrollTrigger };

type FrameFn = (dt: number, nowSec: number) => void;

export const scrollState: {
  v: number;
  y: number;
  lenis: Lenis | null;
  reduced: boolean;
} = {
  v: 0,
  y: 0,
  lenis: null,
  reduced: false,
};

const frameSubscribers = new Set<FrameFn>();

export function subscribeFrame(fn: FrameFn): () => void {
  frameSubscribers.add(fn);
  return () => {
    frameSubscribers.delete(fn);
  };
}

export function initSmoothScroll(): () => void {
  scrollState.reduced = window.matchMedia(
    "(prefers-reduced-motion: reduce)"
  ).matches;
  const lenis = new Lenis({
    lerp: 0.105,
    wheelMultiplier: 1,
    smoothWheel: !scrollState.reduced,
  });
  scrollState.lenis = lenis;
  lenis.on("scroll", (e: Lenis) => {
    scrollState.v = e.velocity;
    scrollState.y = e.scroll;
    ScrollTrigger.update();
  });

  let last = performance.now();
  const tick = (timeSec: number) => {
    lenis.raf(timeSec * 1000);
    const now = performance.now();
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    for (const fn of frameSubscribers) {
      fn(dt, now / 1000);
    }
  };

  gsap.ticker.add(tick);
  gsap.ticker.lagSmoothing(0);

  return () => {
    gsap.ticker.remove(tick);
    lenis.destroy();
    scrollState.lenis = null;
  };
}

export function scrollToTarget(
  target: string | number | HTMLElement,
  opts: { offset?: number; duration?: number; immediate?: boolean; force?: boolean } = {}
) {
  scrollState.lenis?.scrollTo(target, {
    duration: 1.4,
    easing: (t: number) => 1 - (1 - t) ** 4,
    ...opts,
  });
}

export function setScrollLocked(locked: boolean) {
  if (!scrollState.lenis) return;
  if (locked) scrollState.lenis.stop();
  else scrollState.lenis.start();
}
