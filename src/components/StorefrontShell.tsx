"use client";

import React, { useCallback, useEffect, useState } from "react";
import { initSmoothScroll, ScrollTrigger, setScrollLocked } from "@/lib/scroll";
import { ClothSwatches } from "./ClothSwatches";
import { DropTickets } from "./DropTickets";
import { FittingRoomDrawer } from "./FittingRoomDrawer";
import { FooterLining } from "./FooterLining";
import { HangingNav } from "./HangingNav";
import { HeroRail } from "./HeroRail";
import { HollerProvider, useHoller } from "./HollerContext";
import { LookbookWheel } from "./LookbookWheel";
import { ManifestoStock } from "./ManifestoStock";
import { OverheardQuotes } from "./OverheardQuotes";
import { PageWipe } from "./PageWipe";
import { ProcessSeam } from "./ProcessSeam";
import { ProductDetailView } from "./ProductDetailView";
import { SizeFinder } from "./SizeFinder";
import { ZipperPreloader } from "./ZipperPreloader";

function StorefrontContent({
  open,
  onProgress,
}: {
  open: boolean;
  onProgress: (p: number) => void;
}) {
  const { pid } = useHoller();
  if (pid) {
    return <ProductDetailView key={pid} id={pid} open={open} onProgress={onProgress} />;
  }
  return (
    <main>
      <HeroRail open={open} onProgress={onProgress} />
      <ManifestoStock />
      <LookbookWheel />
      <ClothSwatches />
      <ProcessSeam />
      <SizeFinder />
      <DropTickets />
      <OverheardQuotes />
    </main>
  );
}

export function StorefrontShell() {
  const [progress, setProgress] = useState(0);
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const cleanupScroll = initSmoothScroll();
    setScrollLocked(true);
    window.scrollTo(0, 0);
    document.fonts?.ready?.then(() => ScrollTrigger.refresh());
    return cleanupScroll;
  }, []);

  const handleProgress = useCallback((p: number) => {
    setProgress((prev) => Math.max(prev, p));
  }, []);

  const handleOpen = useCallback(() => {
    setOpen(true);
    setScrollLocked(false);
  }, []);

  const handleDone = useCallback(() => {
    setLoading(false);
  }, []);

  return (
    <HollerProvider>
      {loading && (
        <ZipperPreloader
          progress={progress}
          onOpen={handleOpen}
          onDone={handleDone}
        />
      )}
      <HangingNav ready={open} />
      <StorefrontContent open={open} onProgress={handleProgress} />
      <FooterLining />
      <FittingRoomDrawer />
      <PageWipe />
    </HollerProvider>
  );
}
