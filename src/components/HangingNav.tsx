"use client";

import React, { useEffect, useRef } from "react";
import { scrollState, scrollToTarget, subscribeFrame } from "@/lib/scroll";
import { useHoller } from "./HollerContext";
import { Wordmark } from "./Icons";

const NAV_LINKS: [string, string][] = [
  ["The rail", "#rail"],
  ["Lookbook", "#lookbook"],
  ["Cloth", "#cloth"],
  ["Sizing", "#sizing"],
];

interface NavTagPhysics {
  el: HTMLElement;
  a: number;
  v: number;
  k: number;
  dir: number;
}

export function HangingNav({ ready }: { ready: boolean }) {
  const { count, setRoomOpen, picked, pid, go } = useHoller();
  const navRef = useRef<HTMLElement | null>(null);
  const tagsRef = useRef<NavTagPhysics[]>([]);

  useEffect(() => {
    const nav = navRef.current;
    if (!nav) return;
    const anchors = Array.from(nav.querySelectorAll<HTMLElement>(".hang"));
    tagsRef.current = anchors.map((el, i) => ({
      el: el.querySelector<HTMLElement>(".hang-sw")!,
      a: 0,
      v: 0,
      k: 0.8 + (i % 3) * 0.18,
      dir: i % 2 ? 1 : -1,
    }));

    const kick = (idx: number, dv: number) => {
      const t = tagsRef.current[idx];
      if (t) t.v += dv;
    };

    const cleanups = anchors.map((el, i) => {
      const onEnter = (ev: PointerEvent) => kick(i, (ev.movementX || 6) > 0 ? 70 : -70);
      el.addEventListener("pointerenter", onEnter);
      return () => el.removeEventListener("pointerenter", onEnter);
    });

    const onAdded = () => kick(anchors.length - 1, 170);
    window.addEventListener("holler:added", onAdded);

    const unsub = subscribeFrame((dt) => {
      for (const t of tagsRef.current) {
        t.v += (-170 * t.a - 5.5 * t.v + scrollState.v * 9 * t.k * t.dir) * dt;
        t.a = Math.max(-28, Math.min(28, t.a + t.v * dt));
        t.el.style.transform = `rotate(${t.a.toFixed(2)}deg)`;
      }
    });

    return () => {
      unsub();
      cleanups.forEach((c) => c());
      window.removeEventListener("holler:added", onAdded);
    };
  }, []);

  useEffect(() => {
    if (!ready) return;
    tagsRef.current.forEach((t, i) => {
      setTimeout(() => {
        t.v += 90 * t.dir;
      }, 200 + i * 70);
    });
  }, [ready]);

  const handleLink = (href: string) => (ev: React.MouseEvent) => {
    ev.preventDefault();
    if (pid) {
      go(null, { to: href === "#rail" ? 0 : href });
    } else {
      scrollToTarget(href === "#rail" ? 0 : href, { offset: 0 });
    }
  };

  return (
    <nav
      className={"nav" + (ready ? " is-in" : "") + (picked ? " is-picked" : "")}
      ref={navRef}
      aria-label="Main"
    >
      <a
        className="hang hang-logo"
        href="#rail"
        onClick={handleLink("#rail")}
        style={{ "--i": 0 } as React.CSSProperties}
      >
        <span className="hang-sw">
          <i className="cord" />
          <span className="tag tag-logo">
            <Wordmark />
          </span>
        </span>
      </a>

      <div className="nav-links">
        {NAV_LINKS.map(([label, href], i) => (
          <a
            key={href}
            className="hang"
            href={href}
            onClick={handleLink(href)}
            style={{ "--i": i + 1 } as React.CSSProperties}
          >
            <span className="hang-sw">
              <i className="cord" />
              <span className="tag">
                <b className="m">{label}</b>
              </span>
            </span>
          </a>
        ))}
      </div>

      <button
        className="hang hang-room"
        onClick={() => setRoomOpen(true)}
        style={{ "--i": 5 } as React.CSSProperties}
        aria-label={`Fitting room, ${count} pieces`}
      >
        <span className="hang-sw">
          <i className="cord" />
          <span className="tag tag-room">
            <b className="m">Fitting room</b>
            <em className="d">{String(count).padStart(2, "0")}</em>
          </span>
        </span>
      </button>
    </nav>
  );
}
