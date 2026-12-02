"use client";

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { usePathname, useRouter } from "next/navigation";
import {
  findBySlug,
  OVERHEARD_QUOTES,
  PRODUCTS,
  slugOf,
  SOLD_COUNTS,
  type OverheardQuote,
  type Product,
  type SizeCode,
} from "@/lib/holler-data";
import type { RailController } from "@/lib/gl-rail";
import { scrollState, ScrollTrigger, scrollToTarget } from "@/lib/scroll";

export interface CartLine {
  id: string;
  size: SizeCode;
  qty: number;
  product: Product;
}

export interface WipeController {
  run: (product: Product | null, onMid: () => void, onDone: () => void) => void;
}

interface HollerContextValue {
  products: Product[];
  soldCounts: Record<string, number>;
  quotes: OverheardQuote[];
  lines: CartLine[];
  count: number;
  total: number;
  add: (id: string, size: SizeCode) => void;
  remove: (id: string, size: SizeCode) => void;
  bump: (id: string, size: SizeCode, delta: number) => void;
  roomOpen: boolean;
  setRoomOpen: (open: boolean) => void;
  picked: Product | null;
  setPicked: (p: Product | null) => void;
  railRef: React.MutableRefObject<RailController | null>;
  wipeRef: React.MutableRefObject<WipeController | null>;
  pid: string | null;
  go: (
    id: string | null,
    opts?: { push?: boolean; to?: string | number | null }
  ) => void;
  refreshStore: () => Promise<void>;
}

const HollerContext = createContext<HollerContextValue | null>(null);

export const useHoller = () => {
  const ctx = useContext(HollerContext);
  if (!ctx) throw new Error("useHoller must be used inside HollerProvider");
  return ctx;
};

const instantScroll = (y: number) => {
  scrollState.lenis?.scrollTo(y, { immediate: true, force: true });
  window.scrollTo(0, y);
};

export function HollerProvider({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();

  const [products, setProducts] = useState<Product[]>(PRODUCTS);
  const [soldCounts, setSoldCounts] = useState<Record<string, number>>(SOLD_COUNTS);
  const [quotes, setQuotes] = useState<OverheardQuote[]>(OVERHEARD_QUOTES);

  const [rawLines, setRawLines] = useState<
    { id: string; size: SizeCode; qty: number }[]
  >([]);
  const [roomOpen, setRoomOpen] = useState(false);
  const [picked, setPicked] = useState<Product | null>(null);

  const pidFromPath = useMemo(() => {
    const m = pathname?.match(/^\/p\/([\w-]+)\/?$/);
    return (m && findBySlug(m[1], products)?.id) || null;
  }, [pathname, products]);

  const railRef = useRef<RailController | null>(null);
  const wipeRef = useRef<WipeController | null>(null);
  const savedYRef = useRef(0);
  const busyRef = useRef(false);
  const pidRef = useRef<string | null>(pidFromPath);
  pidRef.current = pidFromPath;

  const refreshStore = useCallback(async () => {
    try {
      const res = await fetch("/api/store", { cache: "no-store" });
      if (!res.ok) return;
      const data = await res.json();
      if (Array.isArray(data.products) && data.products.length > 0) {
        setProducts(data.products);
      }
      if (data.soldCounts && typeof data.soldCounts === "object") {
        setSoldCounts(data.soldCounts);
      }
      if (Array.isArray(data.quotes) && data.quotes.length > 0) {
        setQuotes(data.quotes);
      }
    } catch {
      // Keep static fallback data
    }
  }, []);

  useEffect(() => {
    refreshStore();
  }, [refreshStore]);

  const add = useCallback((id: string, size: SizeCode) => {
    setRawLines((prev) => {
      const idx = prev.findIndex((x) => x.id === id && x.size === size);
      if (idx >= 0) {
        return prev.map((x, i) => (i === idx ? { ...x, qty: x.qty + 1 } : x));
      }
      return [...prev, { id, size, qty: 1 }];
    });
  }, []);

  const remove = useCallback((id: string, size: SizeCode) => {
    setRawLines((prev) => prev.filter((x) => x.id !== id || x.size !== size));
  }, []);

  const bump = useCallback((id: string, size: SizeCode, delta: number) => {
    setRawLines((prev) =>
      prev.flatMap((x) =>
        x.id === id && x.size === size
          ? x.qty + delta > 0
            ? [{ ...x, qty: x.qty + delta }]
            : []
          : [x]
      )
    );
  }, []);

  const navigate = useCallback(
    (
      nextId: string | null,
      { push = true, to = null }: { push?: boolean; to?: string | number | null } = {}
    ) => {
      if (busyRef.current) return;
      const curId = pidRef.current;
      if (nextId === curId) {
        if (to != null) scrollToTarget(to, { duration: 1.4 });
        return;
      }
      busyRef.current = true;
      if (!curId) savedYRef.current = window.scrollY;

      const onMid = () => {
        if (push) {
          router.push(nextId ? `/p/${slugOf(nextId)}` : "/", { scroll: false });
        }
        setPicked(null);
        setRoomOpen(false);
        pidRef.current = nextId;
        instantScroll(0);
        setTimeout(() => {
          ScrollTrigger.refresh();
          scrollState.lenis?.resize();
          if (!nextId) {
            const targetY =
              typeof to === "string"
                ? (document.querySelector(to)?.getBoundingClientRect().top ?? 0) +
                  window.scrollY
                : to ?? (push ? 0 : savedYRef.current);
            instantScroll(targetY);
          }
          ScrollTrigger.update();
        }, 120);
      };

      const onDone = () => {
        busyRef.current = false;
      };

      const targetProd = nextId ? products.find((p) => p.id === nextId) || null : null;
      if (wipeRef.current) {
        wipeRef.current.run(targetProd, onMid, onDone);
      } else {
        onMid();
        onDone();
      }
    },
    [products, router]
  );

  const go = useCallback(
    (id: string | null, opts?: { push?: boolean; to?: string | number | null }) =>
      navigate(id, { push: true, ...opts }),
    [navigate]
  );

  const value = useMemo<HollerContextValue>(() => {
    const lines: CartLine[] = rawLines
      .map((l) => ({
        ...l,
        product: products.find((p) => p.id === l.id)!,
      }))
      .filter((l) => Boolean(l.product));

    return {
      products,
      soldCounts,
      quotes,
      lines,
      count: lines.reduce((acc, l) => acc + l.qty, 0),
      total: lines.reduce((acc, l) => acc + l.qty * l.product.price, 0),
      add,
      remove,
      bump,
      roomOpen,
      setRoomOpen,
      picked,
      setPicked,
      railRef,
      wipeRef,
      pid: pidFromPath,
      go,
      refreshStore,
    };
  }, [
    products,
    soldCounts,
    quotes,
    rawLines,
    roomOpen,
    picked,
    pidFromPath,
    add,
    remove,
    bump,
    go,
    refreshStore,
  ]);

  return <HollerContext.Provider value={value}>{children}</HollerContext.Provider>;
}
