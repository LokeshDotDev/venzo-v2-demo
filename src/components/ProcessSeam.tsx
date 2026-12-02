"use client";

import React, { useEffect, useRef } from "react";
import { IMG_DIMS, PROCESS_STEPS } from "@/lib/holler-data";
import { gsap, ScrollTrigger } from "@/lib/scroll";
import { CurvedHem } from "./CurvedHem";

const SEAM_D =
  "M500,0 C500,120 180,160 180,330 C180,520 820,560 820,790 C820,1020 180,1060 180,1290 C180,1500 820,1540 820,1750 C820,1880 500,1900 500,2000";

export function ProcessSeam() {
  const sectionRef = useRef<HTMLElement | null>(null);

  useEffect(() => {
    const root = sectionRef.current;
    if (!root) return;

    const ctx = gsap.context(() => {
      const seamLine = root.querySelector<SVGPathElement>(".seam-line");
      const needle = root.querySelector<HTMLElement>(".needle");
      const seamSvg = root.querySelector<SVGSVGElement>(".seam");
      const seamMask = root.querySelector<SVGPathElement>(".seam-mask");
      if (!seamLine || !needle || !seamSvg || !seamMask) return;

      const totalLen = seamLine.getTotalLength();
      seamMask.style.strokeDasharray = String(totalLen);
      seamMask.style.strokeDashoffset = String(totalLen);

      ScrollTrigger.create({
        trigger: ".steps",
        start: "top 70%",
        end: "bottom 62%",
        scrub: 0.5,
        onUpdate: (self) => {
          const dist = self.progress * totalLen;
          seamMask.style.strokeDashoffset = String(totalLen - dist);
          const pt = seamLine.getPointAtLength(dist);
          const pt2 = seamLine.getPointAtLength(Math.min(totalLen, dist + 2));
          const rect = seamSvg.getBoundingClientRect();
          const vb = seamSvg.viewBox.baseVal;
          const px = (pt.x / vb.width) * rect.width;
          const py = (pt.y / vb.height) * rect.height;
          const deg =
            Math.atan2(
              ((pt2.y - pt.y) / vb.height) * rect.height,
              ((pt2.x - pt.x) / vb.width) * rect.width
            ) * 57.3;
          needle.style.transform = `translate(${px.toFixed(1)}px, ${py.toFixed(1)}px) rotate(${(deg - 90).toFixed(1)}deg)`;
          needle.style.opacity =
            self.progress > 0.003 && self.progress < 0.997 ? "1" : "0";
        },
      });

      gsap.utils.toArray<HTMLElement>(".step").forEach((el, i) => {
        const img = el.querySelector(".step-img");
        gsap.from(img, {
          scale: 0.4,
          rotate: i % 2 ? 50 : -50,
          opacity: 0,
          duration: 1.1,
          ease: "back.out(1.5)",
          scrollTrigger: { trigger: el, start: "top 78%" },
        });
        gsap.from(el.querySelectorAll(".step-txt > *"), {
          y: 50,
          opacity: 0,
          stagger: 0.07,
          duration: 0.8,
          ease: "expo.out",
          scrollTrigger: { trigger: el, start: "top 76%" },
        });
        gsap.to(img, {
          yPercent: -16,
          rotate: i % 2 ? -8 : 8,
          ease: "none",
          scrollTrigger: {
            trigger: el,
            start: "top bottom",
            end: "bottom top",
            scrub: true,
          },
        });
      });
    }, root);

    return () => ctx.revert();
  }, []);

  return (
    <section
      className="proc panel"
      id="made"
      ref={sectionRef}
      style={{ "--bg": "var(--lime)" } as React.CSSProperties}
    >
      <CurvedHem color="var(--lime)" />
      <div className="proc-in">
        <header className="proc-head">
          <p className="kicker m">
            <b>04</b> How a piece gets made
          </p>
          <h2 className="d">
            Four steps.
            <br />
            Three of them <span className="s">quiet.</span>
          </h2>
        </header>

        <div className="steps">
          <svg
            className="seam"
            viewBox="0 0 1000 2000"
            preserveAspectRatio="none"
            aria-hidden="true"
          >
            <defs>
              <mask id="seam-m" maskUnits="userSpaceOnUse">
                <path
                  className="seam-mask"
                  d={SEAM_D}
                  fill="none"
                  stroke="#fff"
                  strokeWidth="26"
                  vectorEffect="non-scaling-stroke"
                />
              </mask>
            </defs>
            <path
              d={SEAM_D}
              fill="none"
              stroke="rgba(26,15,46,.16)"
              strokeWidth="2"
              strokeDasharray="2 10"
              vectorEffect="non-scaling-stroke"
            />
            <path
              className="seam-line"
              mask="url(#seam-m)"
              d={SEAM_D}
              fill="none"
              stroke="#ff5a12"
              strokeWidth="5"
              strokeDasharray="16 11"
              strokeLinecap="round"
              vectorEffect="non-scaling-stroke"
            />
          </svg>

          <i className="needle" aria-hidden="true">
            <svg viewBox="0 0 20 90" width="20" height="90">
              <path
                d="M10 88 6 30C5 12 7 2 10 2s5 10 4 28z"
                fill="#e9e6f2"
                stroke="#1a0f2e"
                strokeWidth="2"
                strokeLinejoin="round"
              />
              <ellipse cx="10" cy="14" rx="1.6" ry="5" fill="#1a0f2e" />
            </svg>
          </i>

          {PROCESS_STEPS.map((step, i) => (
            <article key={step.t} className={"step step-" + (i % 2 ? "r" : "l")}>
              <figure className="step-img">
                <img
                  src={`/img/${step.img}.webp`}
                  alt=""
                  width={IMG_DIMS[step.img]?.w}
                  height={IMG_DIMS[step.img]?.h}
                  loading="lazy"
                />
              </figure>
              <div className="step-txt">
                <span className="step-no d">{i + 1}</span>
                <h3 className="d">{step.t}</h3>
                <p>{step.s}</p>
              </div>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}
