"use client";

import { useRef } from "react";
import { gsap, useGsap } from "./gsap";

/*
 * The product screens after the statement: one folded sheet opens out into
 * the app, panel by panel. It builds one paused timeline that Intro's scroll
 * timeline moves through `drive`, so scrolling back folds it up again.
 * The pictures are real screenshots of the app, in public/story/shots.
 */

/** Intro's scroll progress through the screens part, 0 to 1. */
export type Drive = {
  push: (p: number) => void;
  listen: (fn: (p: number) => void) => () => void;
};

export function makeDrive(): Drive {
  let p = 0;
  let fn: ((p: number) => void) | null = null;
  return {
    push(next) {
      p = next;
      fn?.(p);
    },
    listen(next) {
      fn = next;
      next(p);
      return () => {
        if (fn === next) fn = null;
      };
    },
  };
}

const shots = {
  "schedule-light": { phone: false },
  "people-dark": { phone: false },
  "phone-schedule": { phone: true },
  "phone-requests": { phone: true },
} as const;

type Name = keyof typeof shots;
const src = (n: Name) => `/story/shots/${n}.jpg`;
/** Height over width of each kind of screenshot. */
const ratio = (n: Name) => (shots[n].phone ? 1038 / 480 : 750 / 1200);

/* Every panel is the same height, so a phone panel is narrower than a laptop one. */
const PANELS: Name[] = ["schedule-light", "phone-requests", "people-dark"];
const PANELS_NARROW: Name[] = ["phone-schedule", "phone-requests"];

/** Where the panels sit, flat, at the biggest size that fits the box. */
function place(el: HTMLElement, names: Name[]) {
  const box = el.getBoundingClientRect();
  // In units of panel height.
  const widths = names.map((n) => 1 / ratio(n));
  const total = widths.reduce((a, b) => a + b, 0);
  const h = Math.min(box.height, box.width / total);
  const ox = (box.width - total * h) / 2;
  const oy = (box.height - h) / 2;
  const found: { el: HTMLElement; left: number; w: number }[] = [];
  let left = 0;
  el.querySelectorAll<HTMLElement>("[data-n]").forEach((node) => {
    const i = names.indexOf(node.dataset.n as Name);
    if (i < 0) {
      gsap.set(node, { display: "none" });
      return;
    }
    found[i] = { el: node, left: 0, w: widths[i] * h };
  });
  found.forEach((f) => {
    f.left = left;
    left += f.w;
    gsap.set(f.el, {
      display: "block",
      left: ox + f.left,
      top: oy,
      width: f.w,
      height: h,
    });
  });
  return { found, width: left };
}

/** One folded sheet that opens out into the app. */
export function Screens({ drive }: { drive: Drive }) {
  const ref = useRef<HTMLDivElement>(null);
  useGsap(ref, (el, reduced) => {
    const narrow = window.innerWidth < 768;
    const { found, width } = place(el, narrow ? PANELS_NARROW : PANELS);
    const panels = found.map((f) => f.el);
    const shades = panels.map((p) => p.querySelector<HTMLElement>(".uf-shade"));
    const sheet = el.querySelector<HTMLElement>(".uf-sheet");

    const tl = gsap.timeline({ paused: true });
    if (reduced) {
      // No movement at all: the screens just fade in where they land.
      gsap.set(shades, { opacity: 0 });
      gsap.set(panels, { opacity: 0 });
      tl.to(panels, { opacity: 1, duration: 0.3, stagger: 0.12, ease: "none" });
    } else {
      const fold = { a: 78 };
      // A zigzag: even panels lean back from their left edge, odd ones come forward again.
      const draw = () => {
        const t = (fold.a * Math.PI) / 180;
        const cos = Math.cos(t);
        const sin = Math.sin(t);
        const ox = (width - width * cos) / 2;
        let z = 0;
        found.forEach((f, i) => {
          const even = i % 2 === 0;
          gsap.set(f.el, {
            x: ox + f.left * cos - f.left,
            z,
            rotateY: even ? fold.a : -fold.a,
            transformOrigin: "0% 50%",
          });
          z += even ? -f.w * sin : f.w * sin;
          gsap.set(shades[i], { opacity: (even ? 0.12 : 0.45) * sin });
        });
      };
      draw();
      // Folded, it comes in close to the screen, so it reads big even before it opens.
      gsap.set(sheet, {
        opacity: 0,
        y: "30vh",
        scale: narrow ? 1.15 : 1.35,
        rotateX: 22,
        rotateY: -28,
      });
      tl.to(sheet, { opacity: 1, y: 0, duration: 0.5, ease: "power3.out" }, 0)
        .to(
          fold,
          { a: 0, duration: 2, ease: "power2.inOut", onUpdate: draw },
          0.35,
        )
        .to(
          sheet,
          {
            scale: 1,
            rotateX: 0,
            rotateY: 0,
            duration: 2,
            ease: "power2.inOut",
          },
          0.35,
        );
    }
    return drive.listen((p) => {
      tl.progress(p);
    });
  });

  return (
    <div ref={ref} className="absolute inset-0 [perspective:1600px]">
      <div className="uf-sheet absolute inset-0 [transform-style:preserve-3d]">
        {(Object.keys(shots) as Name[]).map((n) => (
          <div
            key={n}
            data-n={n}
            className="absolute hidden overflow-hidden [backface-visibility:visible]"
          >
            {/* eslint-disable-next-line @next/next/no-img-element -- a plain screenshot panel */}
            <img src={src(n)} alt="" className="size-full object-cover" />
            <span className="uf-shade absolute inset-0 bg-[var(--ink)]" />
            <span className="absolute inset-y-0 left-0 w-px bg-[rgb(0_0_0/0.18)]" />
          </div>
        ))}
      </div>
    </div>
  );
}

/** For screen readers: what the screens show. */
export const screensSummary =
  "Screens from the app: the schedule board, requests on a phone and the people list.";
