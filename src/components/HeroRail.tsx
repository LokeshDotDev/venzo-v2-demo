"use client";

import React, { useEffect, useRef, useState } from "react";
import { createRailScene } from "@/lib/gl-rail";
import { formatPrice, GL_MANIFEST, SIZES, type Product, type SizeCode } from "@/lib/holler-data";
import { scrollState, ScrollTrigger } from "@/lib/scroll";
import { useHoller } from "./HollerContext";
import { Icon, ShoutMarks } from "./Icons";

let introPlayed = false;

export function DecibelMeter({ db }: { db: number }) {
  const activeCount = Math.round(((db - 80) / 34) * 12);
  return (
    <span className="meter" aria-label={`${db} decibels`}>
      {Array.from({ length: 12 }, (_, i) => (
        <i
          key={i}
          className={i < activeCount ? "on" : ""}
          style={{ "--i": i } as React.CSSProperties}
        />
      ))}
    </span>
  );
}

function RailTicket({
  product,
  onClose,
  onStep,
  onFlip,
  back,
}: {
  product: Product;
  onClose: () => void;
  onStep: (delta: number) => void;
  onFlip: () => void;
  back: boolean;
}) {
  const { add, setRoomOpen, go } = useHoller();
  const [size, setSize] = useState<SizeCode>("M");
  const [added, setAdded] = useState(false);

  useEffect(() => {
    setAdded(false);
  }, [product.id, size]);

  return (
    <aside className="ticket" aria-label={product.name}>
      <i className="ticket-cord" />
      <div
        className="ticket-card"
        key={product.id}
        style={{ "--room": product.room } as React.CSSProperties}
      >
        <i className="ticket-hole" />
        <header className="ticket-top">
          <span className="m">
            No. {product.no} / {product.kind}
          </span>
          <span className="m">Drop 04 · 1 of 300</span>
        </header>
        <h2 className="d ticket-name">{product.name}</h2>
        <div className="ticket-row">
          <strong className="d ticket-price">{formatPrice(product.price)}</strong>
          <span className="ticket-db">
            <DecibelMeter db={product.db} />
            <b className="m">{product.db} dB</b>
          </span>
        </div>
        <p className="ticket-blurb">{product.blurb}</p>
        <ul className="ticket-notes">
          <li className="m">
            <i />
            {product.fabric}
          </li>
          {product.notes.map((n) => (
            <li className="m" key={n}>
              <i />
              {n}
            </li>
          ))}
        </ul>
        <div className="ticket-sizes" role="radiogroup" aria-label="Size">
          {SIZES.map((s) => (
            <button
              key={s}
              role="radio"
              aria-checked={s === size}
              className={"size m" + (s === size ? " on" : "")}
              onClick={() => setSize(s)}
            >
              {s}
            </button>
          ))}
        </div>
        <div className="ticket-actions">
          <button
            className={"btn btn-add" + (added ? " is-added" : "")}
            onClick={() => {
              if (added) {
                setRoomOpen(true);
                return;
              }
              add(product.id, size);
              setAdded(true);
              window.dispatchEvent(new Event("holler:added"));
            }}
          >
            <span className="d">
              {added ? "In the fitting room" : "Take it to the fitting room"}
            </span>
            <Icon name={added ? "tick" : "hanger"} size={20} sw={2.2} />
          </button>
        </div>
        <button className="ticket-more m" onClick={() => go(product.id)}>
          The full story on this piece <Icon name="right" size={14} sw={2.4} />
        </button>
        <footer className="ticket-foot">
          <button className="flip m" onClick={onFlip} aria-pressed={back}>
            <Icon name="flip" size={15} />{" "}
            <span className={back ? "" : "on"}>Front</span>
            <em>/</em>
            <span className={back ? "on" : ""}>Back</span>
          </button>
          <span className="m ticket-hint">Drag to spin · tap to flip</span>
          <span className="ticket-steps">
            <button aria-label="Previous piece" onClick={() => onStep(-1)}>
              <Icon name="left" size={18} />
            </button>
            <button aria-label="Next piece" onClick={() => onStep(1)}>
              <Icon name="right" size={18} />
            </button>
          </span>
        </footer>
      </div>
      <button
        className="ticket-close"
        onClick={onClose}
        aria-label="Put it back on the rail"
      >
        <Icon name="x" size={18} sw={2.6} />
        <span className="m">Back on the rail</span>
      </button>
    </aside>
  );
}

export function HeroRail({
  open,
  onProgress,
}: {
  open: boolean;
  onProgress: (p: number) => void;
}) {
  const { products, railRef, picked, setPicked } = useHoller();
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const heroRef = useRef<HTMLElement | null>(null);
  const labelRef = useRef<HTMLDivElement | null>(null);

  const [focused, setFocused] = useState<Product | null>(null);
  const [phase, setPhase] = useState("wait");
  const [isFlat, setIsFlat] = useState(false);
  const [isBack, setIsBack] = useState(false);
  const [sceneReady, setSceneReady] = useState(false);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    let disposed = false;
    let ctrl: Awaited<ReturnType<typeof createRailScene>> | undefined;

    createRailScene(canvas, {
      products,
      manifest: GL_MANIFEST,
      onProgress,
      onFocus: (p) => setFocused(p),
      onSelect: (p) => {
        setPicked(p);
        setIsBack(false);
      },
      onBack: (b) => setIsBack(b),
      onAnchor: (x, y) => {
        if (labelRef.current) {
          labelRef.current.style.transform = `translate3d(${x.toFixed(1)}px, ${y.toFixed(1)}px, 0)`;
        }
      },
    })
      .then((c) => {
        if (disposed) {
          c.dispose();
          return;
        }
        ctrl = c;
        railRef.current = c;
        c.start();
        onProgress(1);
        setSceneReady(true);
      })
      .catch((err) => {
        console.warn("[holler] 3D rail unavailable, using flat rail", err);
        setIsFlat(true);
        onProgress(1);
        setSceneReady(true);
      });

    return () => {
      disposed = true;
      railRef.current = null;
      setPicked(null);
      ctrl?.dispose();
    };
  }, [products, onProgress, railRef, setPicked]);

  useEffect(() => {
    if (!open || !sceneReady) return;
    const ctrl = railRef.current;
    if (ctrl) {
      if (introPlayed) {
        ctrl.showClothes();
        setPhase("clothes");
      } else {
        introPlayed = true;
        setPhase("letters");
        ctrl.intro({
          hold: 1300,
          onClothes: () => setPhase("clothes"),
        });
      }
    } else {
      setPhase("clothes");
    }
  }, [open, sceneReady, railRef]);

  useEffect(() => {
    if (!heroRef.current) return;
    const st = ScrollTrigger.create({
      trigger: heroRef.current,
      start: "top top",
      end: "bottom top",
      onUpdate: (self) => {
        const ctrl = railRef.current;
        if (!ctrl) return;
        ctrl.scroll(self.progress, scrollState.v * 0.012);
        if (self.progress > 0.14 && ctrl.state.sel >= 0) {
          ctrl.select(-1);
        }
      },
      onToggle: (self) => {
        const ctrl = railRef.current;
        if (!ctrl) return;
        if (self.isActive) ctrl.start();
        else ctrl.stop();
      },
    });
    return () => st.kill();
  }, [railRef]);

  useEffect(() => {
    if (!picked) return;
    const onKey = (ev: KeyboardEvent) => {
      if (ev.key === "Escape") railRef.current?.select(-1);
      if (ev.key === "ArrowRight") railRef.current?.step(1);
      if (ev.key === "ArrowLeft") railRef.current?.step(-1);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [picked, railRef]);

  return (
    <section
      className={
        `hero is-${phase}` + (picked ? " is-picked" : "") + (isFlat ? " is-flat" : "")
      }
      id="rail"
      ref={heroRef}
    >
      <canvas
        className="hero-gl"
        ref={canvasRef}
        aria-label="A clothes rail with the eight pieces of Venzo Drop 04. Hover a hanger to turn it, click to take it off the rail."
      />

      {isFlat && (
        <div className="flat-rail">
          {products.map((p) => (
            <button key={p.id} className="flat-piece" onClick={() => setPicked(p)}>
              <img
                src={`/img/${p.id}-front.webp`}
                alt={p.name}
                width={GL_MANIFEST[p.id]?.front.w}
                height={GL_MANIFEST[p.id]?.front.h}
              />
            </button>
          ))}
        </div>
      )}

      <div className="hero-shade" aria-hidden="true" />

      <div className="hero-copy">
        <p className="hero-drop m">
          <b>Drop 04</b>
          <span>Eight pieces</span>
          <span>300 of each</span>
          <span>Surat Atelier</span>
        </p>
        <h1 className="hero-h1">
          <span className="d loud">
            <span className="wwrap">
              <span className="w">Dress</span>
            </span>{" "}
            <span className="wwrap">
              <span className="w">sharp.</span>
            </span>
          </span>
          <span className="s quiet">
            <span className="wwrap">
              <span className="w">stay unforgettable.</span>
            </span>
          </span>
        </h1>
        <p className="hero-hint m">
          <ShoutMarks size={14} />
          {phase === "letters"
            ? "The rail is on its way"
            : "Hover a hanger · click to take it down · drag the rail"}
        </p>
      </div>

      <div
        className={"focus-label" + (focused && !picked ? " on" : "")}
        ref={labelRef}
        aria-hidden="true"
      >
        {focused && (
          <span key={focused.id}>
            <b className="m">{focused.no}</b>
            <em className="d">{focused.name}</em>
            <i className="m">{formatPrice(focused.price)}</i>
          </span>
        )}
      </div>

      {picked && (
        <RailTicket
          product={picked}
          back={isBack}
          onFlip={() => railRef.current?.flip()}
          onStep={(d) => railRef.current?.step(d)}
          onClose={() => (railRef.current ? railRef.current.select(-1) : setPicked(null))}
        />
      )}
    </section>
  );
}
