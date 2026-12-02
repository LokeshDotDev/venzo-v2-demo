"use client";

import React, { useEffect, useRef, useState } from "react";
import { createProductStageScene, type StageController } from "@/lib/gl-stage";
import {
  formatPrice,
  GL_MANIFEST,
  IMG_DIMS,
  LOOKBOOK,
  SIZE_MEASUREMENTS,
  SIZES,
  type SizeCode,
} from "@/lib/holler-data";
import { gsap, ScrollTrigger } from "@/lib/scroll";
import { CurvedHem } from "./CurvedHem";
import { useHoller } from "./HollerContext";
import { Icon, ShoutMarks } from "./Icons";

const INK_DEFAULT = "#1a0f2e";

function DecibelDial({ db }: { db: number }) {
  const angle = -90 + ((db - 60) / 60) * 180;
  const ticks = Array.from({ length: 25 }, (_, i) => -90 + i * 7.5);
  return (
    <svg className="dial" viewBox="0 0 400 236" aria-label={`${db} decibels`}>
      <path
        d="M40 210a160 160 0 0 1 320 0"
        fill="none"
        stroke="rgba(255,243,223,.16)"
        strokeWidth="30"
      />
      <path
        className="dial-arc"
        d="M40 210a160 160 0 0 1 320 0"
        fill="none"
        stroke="var(--tang)"
        strokeWidth="30"
        pathLength="100"
        strokeDasharray="100"
        style={{ "--to": 100 - ((db - 60) / 60) * 100 } as React.CSSProperties}
      />
      {ticks.map((deg, i) => (
        <path
          key={deg}
          d="M200 26v12"
          stroke="var(--cream)"
          strokeWidth={i % 4 ? 2 : 5}
          transform={`rotate(${deg} 200 210)`}
        />
      ))}
      <g className="dial-needle" style={{ "--a": angle + "deg" } as React.CSSProperties}>
        <path
          d="M200 210 194 70l6-20 6 20z"
          fill="var(--lime)"
          stroke={INK_DEFAULT}
          strokeWidth="3"
          strokeLinejoin="round"
        />
      </g>
      <circle
        cx="200"
        cy="210"
        r="17"
        fill="var(--cream)"
        stroke={INK_DEFAULT}
        strokeWidth="4"
      />
      <text x="34" y="234" className="dial-t">
        60
      </text>
      <text x="366" y="234" className="dial-t" textAnchor="end">
        120
      </text>
    </svg>
  );
}

export function ProductDetailView({
  id,
  open,
  onProgress,
}: {
  id: string;
  open: boolean;
  onProgress?: (p: number) => void;
}) {
  const { products, add, setRoomOpen, go } = useHoller();
  const product = products.find((p) => p.id === id) || products[0];

  const mainRef = useRef<HTMLElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const stageRef = useRef<StageController | null>(null);

  const [size, setSize] = useState<SizeCode>("M");
  const [added, setAdded] = useState(false);
  const [back, setBack] = useState(false);
  const [isFlat, setIsFlat] = useState(false);

  const look = LOOKBOOK.find((l) => l.id === id);
  const others = products.filter((p) => p.id !== id);
  const isDark = product.ink !== INK_DEFAULT;

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    let disposed = false;
    let ctrl: StageController | undefined;

    createProductStageScene(canvas, {
      product,
      manifest: GL_MANIFEST,
      onBack: setBack,
    })
      .then((c) => {
        if (disposed) {
          c.dispose();
          return;
        }
        ctrl = c;
        stageRef.current = c;
        c.start();
        onProgress?.(1);
      })
      .catch((err) => {
        console.warn("[holler] 3D stage unavailable", err);
        setIsFlat(true);
        onProgress?.(1);
      });

    return () => {
      disposed = true;
      stageRef.current = null;
      ctrl?.dispose();
    };
  }, [id, product, onProgress]);

  useEffect(() => {
    const root = mainRef.current;
    if (!root) return;
    const ctx = gsap.context(() => {
      ScrollTrigger.create({
        trigger: ".pp-stage",
        start: "top top",
        end: "bottom top",
        onUpdate: (self) => stageRef.current?.scroll(self.progress),
        onToggle: (self) => {
          const s = stageRef.current;
          if (!s) return;
          if (self.isActive) s.start();
          else s.stop();
        },
      });

      gsap.from(".side", {
        y: 120,
        rotate: (i: number) => (i ? 5 : -5),
        opacity: 0,
        stagger: 0.12,
        duration: 1.1,
        ease: "expo.out",
        scrollTrigger: { trigger: ".sides", start: "top 82%" },
      });

      gsap.fromTo(
        ".dial-needle",
        { "--k": 0 },
        {
          "--k": 1,
          duration: 1.6,
          ease: "elastic.out(1, 0.55)",
          scrollTrigger: { trigger: ".dial", start: "top 80%" },
        }
      );

      gsap.fromTo(
        ".dial-arc",
        { "--k": 0 },
        {
          "--k": 1,
          duration: 1.2,
          ease: "power3.out",
          scrollTrigger: { trigger: ".dial", start: "top 80%" },
        }
      );

      gsap.from(".pp-notes li", {
        x: 60,
        opacity: 0,
        stagger: 0.07,
        duration: 0.8,
        ease: "expo.out",
        scrollTrigger: { trigger: ".pp-notes", start: "top 86%" },
      });

      gsap.from(".fit-table tr", {
        opacity: 0,
        x: -40,
        stagger: 0.05,
        duration: 0.7,
        ease: "expo.out",
        scrollTrigger: { trigger: ".fit-table", start: "top 86%" },
      });

      if (look) {
        gsap.from(".worn-img", {
          yPercent: 14,
          opacity: 0,
          duration: 1.2,
          ease: "expo.out",
          scrollTrigger: { trigger: ".pp-worn", start: "top 70%" },
        });
      }

      gsap.from(".rest-item", {
        y: -160,
        opacity: 0,
        rotate: (i: number) => (i % 2 ? 14 : -14),
        stagger: 0.06,
        duration: 1.1,
        ease: "bounce.out",
        scrollTrigger: { trigger: ".rest-row", start: "top 86%" },
      });
    }, root);

    return () => ctx.revert();
  }, [id, look]);

  useEffect(() => {
    setAdded(false);
  }, [size]);

  const handleAdd = () => {
    if (added) {
      setRoomOpen(true);
      return;
    }
    add(product.id, size);
    setAdded(true);
    window.dispatchEvent(new Event("holler:added"));
  };

  const [across] = SIZE_MEASUREMENTS[size];

  return (
    <main
      className={"pp" + (open ? " is-in" : "") + (isDark ? " is-dark" : "")}
      ref={mainRef}
      style={
        {
          "--room": product.room,
          "--rink": product.ink,
        } as React.CSSProperties
      }
    >
      <section className="pp-stage">
        <canvas
          className="pp-gl"
          ref={canvasRef}
          aria-label={`${product.name}, hanging. Drag to spin it, tap to turn it round.`}
        />
        {isFlat && (
          <img
            className="pp-flat"
            src={`/img/${product.id}-${back ? "back" : "front"}.webp`}
            alt={product.name}
            width={GL_MANIFEST[product.id][back ? "back" : "front"].w}
            height={GL_MANIFEST[product.id][back ? "back" : "front"].h}
          />
        )}
        <div className="pp-shade" aria-hidden="true" />
        <button
          className="pp-back"
          onClick={() => go(null, { push: true, to: "#drop" })}
        >
          <Icon name="left" size={16} sw={2.4} />
          <span className="m">All eight pieces</span>
        </button>

        <div className="pp-title">
          <p className="pp-kick m">
            <b>No. {product.no}</b>
            <span>{product.kind}</span>
            <span>Drop 04</span>
            <span>1 of 300</span>
          </p>
          <h1 className="d">
            {product.name.split(" ").map((word, i) => (
              <React.Fragment key={i}>
                <span className="wwrap">
                  <span className="w" style={{ transitionDelay: i * 0.07 + "s" }}>
                    {word}
                  </span>
                </span>{" "}
              </React.Fragment>
            ))}
          </h1>
        </div>

        <aside className="pp-buy">
          <div className="buy-top">
            <strong className="d">{formatPrice(product.price)}</strong>
            <span className="m">
              {product.db} dB · {product.fabric.split(" · ")[0]}
            </span>
          </div>
          <p className="buy-blurb">{product.blurb}</p>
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
          <button
            className={"btn btn-add" + (added ? " is-added" : "")}
            onClick={handleAdd}
          >
            <span className="d">
              {added ? "In the fitting room" : "Take it to the fitting room"}
            </span>
            <Icon name={added ? "tick" : "hanger"} size={20} sw={2.2} />
          </button>
          <div className="buy-foot">
            <button
              className="flip m"
              onClick={() =>
                stageRef.current ? stageRef.current.flip() : setBack((b) => !b)
              }
              aria-pressed={back}
            >
              <Icon name="flip" size={15} />{" "}
              <span className={back ? "" : "on"}>Front</span>
              <em>/</em>
              <span className={back ? "on" : ""}>Back</span>
            </button>
            <span className="m buy-hint">Drag the piece to spin it</span>
          </div>
        </aside>
      </section>

      <section
        className="pp-sides panel"
        style={{ "--bg": "var(--cream)" } as React.CSSProperties}
      >
        <CurvedHem color="var(--cream)" />
        <div className="pp-in">
          <header className="pp-head">
            <p className="kicker m">
              <b>A</b> Both sides of it
            </p>
            <h2 className="d">
              Front for you.
              <br />
              <span className="s">Back for everyone else.</span>
            </h2>
          </header>
          <div className="sides">
            {(["front", "back"] as const).map((side, i) => (
              <figure className="side" key={side}>
                <span className="side-tile">
                  <img
                    src={`/img/${product.id}-${side}.webp`}
                    alt={`${product.name}, ${side}`}
                    width={GL_MANIFEST[product.id][side].w}
                    height={GL_MANIFEST[product.id][side].h}
                    loading="lazy"
                  />
                </span>
                <figcaption>
                  <b className="d">{side}</b>
                  <span>{product.notes[i]}</span>
                </figcaption>
              </figure>
            ))}
          </div>
        </div>
      </section>

      <section
        className="pp-loud panel"
        style={{ "--bg": "var(--plum)" } as React.CSSProperties}
      >
        <CurvedHem color="var(--plum)" stitch="rgba(255,243,223,.5)" />
        <div className="pp-in loud-in">
          <div className="loud-dial">
            <DecibelDial db={product.db} />
            <p className="loud-n d">
              {product.db}
              <i className="m">dB</i>
            </p>
            <p className="loud-like">Roughly {product.like}.</p>
          </div>
          <div className="loud-copy">
            <p className="kicker m">
              <b>B</b> How loud, exactly
            </p>
            <h2 className="d">
              {product.db > 100 ? "Very." : product.db > 93 ? "Quite." : "Enough."}{" "}
              <span className="s">We measured.</span>
            </h2>
            <ul className="pp-notes">
              <li>
                <span className="m">Cloth</span>
                <strong>{product.fabric}</strong>
              </li>
              {product.notes.map((note, i) => (
                <li key={note}>
                  <span className="m">{["Made", "Inside", "Detail"][i]}</span>
                  <strong>{note}</strong>
                </li>
              ))}
              <li>
                <span className="m">Run</span>
                <strong>300 pieces, numbered on the neck label. No restock.</strong>
              </li>
            </ul>
          </div>
        </div>
      </section>

      <section
        className="pp-fit panel"
        style={{ "--bg": "var(--sky)" } as React.CSSProperties}
      >
        <CurvedHem color="var(--sky)" />
        <div className="pp-in fit-in">
          <div>
            <p className="kicker m">
              <b>C</b> Measurements, laid flat
            </p>
            <h2 className="d">
              Size {size} is
              <br />
              {across} <span className="s">across</span>
            </h2>
            <p className="fit-note">
              Cut boxy and a touch short. Measured in centimetres with the piece lying flat on
              a table, by someone patient. Pick a row and the buy panel follows.
            </p>
          </div>
          <table className="fit-table">
            <thead>
              <tr>
                <th className="m">Size</th>
                <th className="m">Across</th>
                <th className="m">Length</th>
                <th className="m">Sleeve</th>
              </tr>
            </thead>
            <tbody>
              {SIZES.map((s) => (
                <tr key={s} className={s === size ? "on" : ""} onClick={() => setSize(s)}>
                  <td className="d">{s}</td>
                  {SIZE_MEASUREMENTS[s].map((val, idx) => (
                    <td className="d" key={idx}>
                      {val}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {look && (
        <section
          className="pp-worn panel"
          style={{ "--bg": look.bg } as React.CSSProperties}
        >
          <CurvedHem color={look.bg} />
          <div className="pp-in worn-in">
            <figure className="worn-img">
              <img
                src={look.src}
                alt={`${look.who} wearing the ${product.name}`}
                width={IMG_DIMS[look.img]?.w}
                height={IMG_DIMS[look.img]?.h}
                loading="lazy"
              />
            </figure>
            <div className="worn-copy">
              <p className="kicker m">
                <b>D</b> As worn by {look.who}
              </p>
              <blockquote className="d">{look.line}</blockquote>
              <p className="m worn-sm">
                <ShoutMarks size={14} /> Shot in Surat for @venzo_officiall.
              </p>
            </div>
          </div>
        </section>
      )}

      <section
        className="pp-rest panel"
        style={{ "--bg": "var(--lilac)" } as React.CSSProperties}
      >
        <CurvedHem color="var(--lilac)" />
        <div className="pp-in">
          <header className="pp-head">
            <p className="kicker m">
              <b>{look ? "E" : "D"}</b> Still on the rail
            </p>
            <h2 className="d">
              Seven more <span className="s">where that came from</span>
            </h2>
          </header>
          <ul className="rest-row">
            {others.map((other) => (
              <li key={other.id}>
                <button
                  className="rest-item"
                  onClick={() => go(other.id)}
                  aria-label={`${other.name}, ${formatPrice(other.price)}`}
                >
                  <span className="rest-hook" />
                  <span className="rest-img">
                    <img
                      src={`/img/${other.id}-front.webp`}
                      alt=""
                      width={GL_MANIFEST[other.id].front.w}
                      height={GL_MANIFEST[other.id].front.h}
                      loading="lazy"
                    />
                  </span>
                  <span className="rest-txt">
                    <b className="m">No. {other.no}</b>
                    <em className="d">{other.name}</em>
                    <i className="m">{formatPrice(other.price)}</i>
                  </span>
                </button>
              </li>
            ))}
          </ul>
        </div>
      </section>
    </main>
  );
}
