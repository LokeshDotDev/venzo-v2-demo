"use client";

import React, { useEffect, useRef } from "react";
import { IMG_DIMS } from "@/lib/holler-data";
import { gsap } from "@/lib/scroll";
import { CurvedHem } from "./CurvedHem";
import { useHoller } from "./HollerContext";

function Chip({ name, alt }: { name: string; alt: string }) {
  return (
    <span className="chip" data-chip="true">
      <img
        src={`/img/chip-${name}.webp`}
        alt={alt}
        width={IMG_DIMS["chip-" + name]?.w}
        height={IMG_DIMS["chip-" + name]?.h}
        loading="lazy"
      />
    </span>
  );
}

function ManifestoWord({
  children,
  c = "",
}: {
  children: React.ReactNode;
  c?: string;
}) {
  return (
    <span className={"mw " + c} data-w="true">
      {children}{" "}
    </span>
  );
}

export function ManifestoStock() {
  const { products, soldCounts } = useHoller();
  const sectionRef = useRef<HTMLElement | null>(null);

  useEffect(() => {
    const root = sectionRef.current;
    if (!root) return;
    const stock = root.querySelector<HTMLElement>(".stock");
    const cell = stock?.querySelector<HTMLElement>(".ticks-cell");
    if (!stock || !cell) return;

    const updatePitch = () => {
      const w = cell.clientWidth;
      const n = w >= 560 ? 150 : 50;
      stock.style.setProperty("--n", String(n));
      stock.style.setProperty("--pitch", Math.max(3, Math.floor(w / n)) + "px");
    };
    updatePitch();
    const ro = new ResizeObserver(updatePitch);
    ro.observe(stock);

    const ctx = gsap.context(() => {
      const words = gsap.utils.toArray<HTMLElement>("[data-w]");
      const chips = gsap.utils.toArray<HTMLElement>("[data-chip]");
      gsap.set(words, { opacity: 0.13 });
      gsap.set(chips, { scale: 0, rotate: -40 });

      const tl = gsap.timeline({
        scrollTrigger: {
          trigger: ".mani-text",
          start: "top 82%",
          end: "bottom 48%",
          scrub: 0.6,
        },
      });
      tl.to(words, { opacity: 1, stagger: 0.05, duration: 0.2, ease: "none" }, 0);
      chips.forEach((chip) => {
        const parent = chip.parentNode as HTMLElement;
        const idx = Array.from(parent.children).indexOf(chip) / parent.children.length;
        tl.to(
          chip,
          {
            scale: 1,
            rotate: gsap.utils.random(-9, 9),
            duration: 0.5,
            ease: "back.out(2.4)",
          },
          idx * tl.duration() * 0.9
        );
      });

      gsap.fromTo(
        ".stock",
        { "--p": 0 },
        {
          "--p": 1,
          ease: "none",
          scrollTrigger: {
            trigger: ".stock",
            start: "top 82%",
            end: "top 22%",
            scrub: 0.8,
          },
        }
      );

      gsap.from(".stock-row", {
        opacity: 0,
        x: -40,
        stagger: 0.06,
        duration: 0.8,
        ease: "expo.out",
        scrollTrigger: { trigger: ".stock", start: "top 84%" },
      });
    }, root);

    return () => {
      ro.disconnect();
      ctx.revert();
    };
  }, []);

  return (
    <section
      className="mani panel"
      id="about"
      ref={sectionRef}
      style={{ "--bg": "var(--cream)" } as React.CSSProperties}
    >
      <CurvedHem color="var(--cream)" />
      <div className="mani-in">
        <p className="kicker m">
          <b>01</b> The short version
        </p>
        <h2 className="mani-text d">
          <ManifestoWord>We</ManifestoWord>
          <ManifestoWord>cut</ManifestoWord>
          <ManifestoWord c="hot">sharp</ManifestoWord>
          <Chip name="tiger" alt="Embroidered crest from the souvenir bomber" />
          <ManifestoWord c="hot">streetwear</ManifestoWord>
          <ManifestoWord>for</ManifestoWord>
          <ManifestoWord c="hush s">quiet</ManifestoWord>
          <ManifestoWord>rooms.</ManifestoWord>
          <Chip name="daisy" alt="Knitted detail from the atelier cardigan" />
          <ManifestoWord>The</ManifestoWord>
          <ManifestoWord>ones</ManifestoWord>
          <ManifestoWord>who</ManifestoWord>
          <ManifestoWord>walk</ManifestoWord>
          <ManifestoWord>in,</ManifestoWord>
          <ManifestoWord>say</ManifestoWord>
          <ManifestoWord>very</ManifestoWord>
          <ManifestoWord>little,</ManifestoWord>
          <ManifestoWord>and</ManifestoWord>
          <ManifestoWord>let</ManifestoWord>
          <ManifestoWord>a</ManifestoWord>
          <Chip name="letter" alt="Chenille crest from the atelier varsity" />
          <ManifestoWord>boxy</ManifestoWord>
          <ManifestoWord>silhouette</ManifestoWord>
          <ManifestoWord>stay</ManifestoWord>
          <ManifestoWord c="hot">unforgettable.</ManifestoWord>
        </h2>

        <div className="stock" style={{ "--p": 1 } as React.CSSProperties}>
          <header className="stock-head">
            <h3 className="d">
              Every mark is <span className="s">one</span> garment.
            </h3>
            <p>
              Eight pieces, three hundred of each, 2,400 in all. That is Drop 04 from our
              Surat atelier, drawn to scale. Dark marks have gone. Orange ones are still on
              the rail. Nothing gets restocked twice.
            </p>
          </header>

          <ol className="stock-rows">
            {products.map((prod) => {
              const sold = soldCounts[prod.id] ?? 0;
              const left = Math.max(0, 300 - sold);
              return (
                <li
                  key={prod.id}
                  className="stock-row"
                  style={
                    {
                      "--sa": Math.min(1, sold / 150),
                      "--sb": Math.max(0, (sold - 150) / 150),
                    } as React.CSSProperties
                  }
                >
                  <span className="m stock-no">{prod.no}</span>
                  <span className="d stock-name">{prod.name}</span>
                  <span className="ticks-cell" aria-hidden="true">
                    <span className="ticks ticks-a">
                      <i />
                    </span>
                    <span className="ticks ticks-b">
                      <i />
                    </span>
                  </span>
                  <span className="stock-left">
                    <b className="d">{left}</b>
                    <em className="m">left</em>
                  </span>
                </li>
              );
            })}
          </ol>

          <p className="stock-foot m">
            <span>
              <i className="k k-gone" />
              Gone
            </span>
            <span>
              <i className="k k-left" />
              Still hanging
            </span>
            <span>Counted by hand in Surat</span>
          </p>
        </div>
      </div>
    </section>
  );
}
