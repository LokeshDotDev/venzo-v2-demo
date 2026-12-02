"use client";

import React, { useEffect, useRef, useState } from "react";
import { gsap, scrollToTarget } from "@/lib/scroll";
import { CurvedHem } from "./CurvedHem";
import { useHoller } from "./HollerContext";
import { Icon, ShoutMarks } from "./Icons";

const CARE_PATHS = [
  "M4 9l3 16h18l3-16M4 9c3 3 6-3 9 0s6-3 9 0 3 0 6 0M12 17h8",
  "M16 5 4 26h24zM9 9l14 14M23 9 9 23",
  "M5 5h22v22H5zM16 9a7 7 0 1 0 0 14 7 7 0 0 0 0-14",
  "M5 22h22l-3-10H12c-4 0-6 3-7 10zM14 17h.01",
];

function CareSymbol({ d }: { d: string }) {
  return (
    <svg
      viewBox="0 0 32 32"
      width="30"
      height="30"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d={d} />
    </svg>
  );
}

export function FooterLining() {
  const footerRef = useRef<HTMLElement | null>(null);
  const [email, setEmail] = useState("");
  const [sent, setSent] = useState(false);

  useEffect(() => {
    const root = footerRef.current;
    if (!root) return;
    const ctx = gsap.context(() => {
      gsap.from(".neck", {
        y: -120,
        rotate: -9,
        opacity: 0,
        duration: 1.2,
        ease: "back.out(1.4)",
        scrollTrigger: { trigger: root, start: "top 62%" },
      });
      gsap.from(".pocket", {
        y: 70,
        opacity: 0,
        stagger: 0.12,
        duration: 1,
        ease: "expo.out",
        scrollTrigger: { trigger: ".pockets", start: "top 88%" },
      });
      gsap.from(".care", {
        xPercent: 12,
        opacity: 0,
        duration: 1,
        ease: "expo.out",
        scrollTrigger: { trigger: ".care", start: "top 98%" },
      });
    }, root);
    return () => ctx.revert();
  }, []);

  const { pid, go } = useHoller();

  const jumpTo = (target: string | number) => (ev: React.MouseEvent) => {
    ev.preventDefault();
    if (pid) go(null, { to: target });
    else scrollToTarget(target);
  };

  const handleSubmit = (ev: React.FormEvent) => {
    ev.preventDefault();
    if (/.+@.+\..+/.test(email)) {
      setSent(true);
      fetch("/api/waitlist", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email }),
      }).catch(() => {});
    }
  };

  return (
    <footer
      className="lining panel"
      ref={footerRef}
      style={{ "--bg": "var(--tang)" } as React.CSSProperties}
    >
      <CurvedHem color="#f25408" stitch="rgba(255,243,223,.6)" />
      <div className="lining-in">
        <div className="neck">
          <i className="neck-st" />
          <p className="s neck-name">
            Venzo
            <ShoutMarks size={30} />
          </p>
          <p className="m">Dress sharp · Stay unforgettable</p>
          <p className="m neck-sm">Drop 04 · No. ___ of 300 · Size M</p>
        </div>

        <form className="list" onSubmit={handleSubmit}>
          <h2 className="d">Drop 05 is on the machines.</h2>
          <p>
            One ping when Surat ships the next capsule. No spam, no countdown clutter, just
            the drop date.
          </p>
          <label className={"list-field" + (sent ? " is-sent" : "")}>
            <span className="sr">Email address</span>
            <input
              type="email"
              placeholder="you@somewhere.sharp"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              disabled={sent}
              autoComplete="email"
            />
            <button type="submit" disabled={sent}>
              <span className="d">{sent ? "You are on the list" : "Notify me"}</span>
              <Icon name={sent ? "tick" : "right"} size={20} sw={2.4} />
            </button>
          </label>
        </form>

        <div className="pockets">
          <nav className="pocket" aria-label="Shop">
            <h3 className="m">Left pocket</h3>
            <a className="d" href="#rail" onClick={jumpTo(0)}>
              The rail
            </a>
            <a className="d" href="#lookbook" onClick={jumpTo("#lookbook")}>
              Lookbook
            </a>
            <a className="d" href="#cloth" onClick={jumpTo("#cloth")}>
              Cloth
            </a>
            <a className="d" href="#sizing" onClick={jumpTo("#sizing")}>
              Sizing
            </a>
          </nav>

          <nav className="pocket" aria-label="Elsewhere">
            <h3 className="m">Right pocket</h3>
            <a
              className="d"
              href="https://www.instagram.com/venzo_officiall/"
              target="_blank"
              rel="noreferrer"
            >
              Instagram
            </a>
            <a className="d" href="#heard" onClick={jumpTo("#heard")}>
              Surat Atelier
            </a>
            <a className="d" href="#made" onClick={jumpTo("#made")}>
              The workshop
            </a>
            <a className="d" href="/admin">
              Admin
            </a>
          </nav>
        </div>

        <div className="care">
          <span className="care-icons">
            {CARE_PATHS.map((d) => (
              <CareSymbol key={d} d={d} />
            ))}
          </span>
          <span className="m">
            Wash cool, inside out. Do not tumble the knit. Parvat Patiya, Surat.
          </span>
          <span className="m">© 2026 VENZO (@venzo_officiall)</span>
          <a
            className="m care-credit"
            href="https://www.instagram.com/venzo_officiall/"
            target="_blank"
            rel="noreferrer"
          >
            @venzo_officiall · Surat Atelier <Icon name="out" size={12} sw={2.4} />
          </a>
        </div>
      </div>
    </footer>
  );
}
