"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import { SIZE_MEASUREMENTS, SIZES } from "@/lib/holler-data";
import { gsap } from "@/lib/scroll";
import { CurvedHem } from "./CurvedHem";

const FIT_OPTIONS = ["Closer", "As we cut it", "Enormous"];

function TapeSlider({
  label,
  unit,
  min,
  max,
  value,
  onChange,
}: {
  label: string;
  unit: string;
  min: number;
  max: number;
  value: number;
  onChange: (val: number) => void;
}) {
  const winRef = useRef<HTMLDivElement | null>(null);
  const dragRef = useRef<{ x: number; v: number } | null>(null);

  const clampVal = (v: number) => Math.max(min, Math.min(max, Math.round(v)));

  const onDown = (ev: React.PointerEvent<HTMLDivElement>) => {
    dragRef.current = { x: ev.clientX, v: value };
    winRef.current?.setPointerCapture(ev.pointerId);
    winRef.current?.classList.add("is-drag");
  };

  const onMove = (ev: React.PointerEvent<HTMLDivElement>) => {
    if (!dragRef.current) return;
    onChange(clampVal(dragRef.current.v - (ev.clientX - dragRef.current.x) / 9));
  };

  const onUp = () => {
    dragRef.current = null;
    winRef.current?.classList.remove("is-drag");
  };

  const onKey = (ev: React.KeyboardEvent<HTMLDivElement>) => {
    if (ev.key === "ArrowLeft" || ev.key === "ArrowDown") onChange(clampVal(value - 1));
    if (ev.key === "ArrowRight" || ev.key === "ArrowUp") onChange(clampVal(value + 1));
  };

  const ticks = useMemo(
    () => Array.from({ length: max - min + 1 }, (_, i) => min + i),
    [min, max]
  );

  return (
    <div className="ts">
      <div className="ts-top">
        <span className="m">{label}</span>
        <strong className="d">
          {value}
          <i className="m">{unit}</i>
        </strong>
      </div>
      <div
        className="ts-win"
        ref={winRef}
        role="slider"
        tabIndex={0}
        aria-label={label}
        aria-valuemin={min}
        aria-valuemax={max}
        aria-valuenow={value}
        onPointerDown={onDown}
        onPointerMove={onMove}
        onPointerUp={onUp}
        onPointerCancel={onUp}
        onKeyDown={onKey}
      >
        <div
          className="ts-tape"
          style={{ transform: `translate3d(${-(value - min) * 9}px,0,0)` }}
        >
          {ticks.map((t) => (
            <i key={t} className={t % 10 === 0 ? "big" : t % 5 === 0 ? "mid" : ""}>
              {t % 10 === 0 && <b className="m">{t}</b>}
            </i>
          ))}
        </div>
        <span className="ts-mark" />
      </div>
    </div>
  );
}

export function SizeFinder() {
  const sectionRef = useRef<HTMLElement | null>(null);
  const [height, setHeight] = useState(174);
  const [chest, setChest] = useState(98);
  const [fit, setFit] = useState(1);

  const sizeIdx = useMemo(() => {
    let idx =
      chest < 86
        ? 0
        : chest < 94
        ? 1
        : chest < 102
        ? 2
        : chest < 110
        ? 3
        : chest < 118
        ? 4
        : 5;
    if (height > 190) idx += 1;
    if (height < 160) idx -= 1;
    return Math.max(0, Math.min(5, idx + (fit - 1)));
  }, [height, chest, fit]);

  const size = SIZES[sizeIdx];
  const [across, length, sleeve] = SIZE_MEASUREMENTS[size];

  useEffect(() => {
    const root = sectionRef.current;
    if (!root) return;
    const ctx = gsap.context(() => {
      gsap.from(".sz-flat", {
        scale: 0.7,
        rotate: -8,
        opacity: 0,
        duration: 1.1,
        ease: "back.out(1.4)",
        scrollTrigger: { trigger: ".sz-flat", start: "top 80%" },
      });
      gsap.from(".ts", {
        x: -60,
        opacity: 0,
        stagger: 0.1,
        duration: 0.9,
        ease: "expo.out",
        scrollTrigger: { trigger: ".sz-controls", start: "top 82%" },
      });
    }, root);
    return () => ctx.revert();
  }, []);

  const flatScale = 0.82 + sizeIdx * 0.045;

  return (
    <section
      className="sz panel"
      id="sizing"
      ref={sectionRef}
      style={{ "--bg": "var(--sky)" } as React.CSSProperties}
    >
      <CurvedHem color="var(--sky)" />
      <div className="sz-in">
        <div className="sz-controls">
          <p className="kicker m">
            <b>05</b> Size finder
          </p>
          <h2 className="d">
            Find your size without <span className="s">talking</span> to anyone
          </h2>
          <TapeSlider
            label="Your height"
            unit="cm"
            min={148}
            max={206}
            value={height}
            onChange={setHeight}
          />
          <TapeSlider
            label="Around your chest"
            unit="cm"
            min={76}
            max={128}
            value={chest}
            onChange={setChest}
          />
          <div className="sz-fit" role="radiogroup" aria-label="How you like it to fit">
            {FIT_OPTIONS.map((opt, i) => (
              <button
                key={opt}
                role="radio"
                aria-checked={fit === i}
                className={"m" + (fit === i ? " on" : "")}
                onClick={() => setFit(i)}
              >
                {opt}
              </button>
            ))}
          </div>
        </div>

        <div className="sz-out">
          <div className="sz-flat">
            <svg viewBox="0 0 520 470" aria-hidden="true">
              <g
                style={{
                  transform: `scale(${flatScale})`,
                  transformOrigin: "260px 250px",
                  transition: "transform .7s cubic-bezier(.2,.9,.2,1)",
                }}
              >
                <path
                  className="flat-body"
                  d="M196 72c16 22 112 22 128 0l72 30 62 196-58 22-36-104v168H156V216l-36 104-58-22 62-196z"
                />
                <path
                  className="flat-st"
                  d="M196 72c16 30 112 30 128 0M260 96v288M156 356h208M88 300l44 18M432 300l-44 18"
                />
                <path className="flat-pk" d="M178 268h56v60h-56zM286 268h56v60h-56z" />
              </g>
              <g className="dim">
                <path d="M110 428h300M110 420v16M410 420v16" />
                <text x="260" y="458" textAnchor="middle">
                  {across} cm across
                </text>
                <path d="M486 80v310M478 80h16M478 390h16" />
                <text
                  x="500"
                  y="240"
                  textAnchor="middle"
                  transform="rotate(90 500 240)"
                >
                  {length} cm long
                </text>
                <path d="M36 110 20 300M28 108l16 4M12 298l16 4" />
                <text
                  x="14"
                  y="200"
                  textAnchor="middle"
                  transform="rotate(-84 14 200)"
                >
                  {sleeve} cm sleeve
                </text>
              </g>
            </svg>

            <div className="sz-badge" key={size}>
              <span className="m">You are a</span>
              <strong className="d">{size}</strong>
            </div>
          </div>

          <ol className="sz-row" aria-label="All sizes">
            {SIZES.map((s, i) => (
              <li key={s} className={"d" + (i === sizeIdx ? " on" : "")}>
                {s}
              </li>
            ))}
          </ol>

          <p className="sz-note">
            Everything is cut boxy and a touch short, the way a jacket hangs when it has had a
            good life. If you are between two sizes, the larger one is the more forgiving
            friend.
          </p>
        </div>
      </div>
    </section>
  );
}
