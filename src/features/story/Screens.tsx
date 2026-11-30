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
      // How open the sheet is, as a share of its flat width. Animating the width rather than the
      // fold angle makes it open at a steady pace: near edge-on, a small turn of the angle is a
      // big jump in width, which read as a snap.
      const fold = { open: 0.4 };
      // A zigzag: even panels lean back from their left edge, odd ones come forward again.
      const draw = () => {
        const cos = fold.open;
        const a = (Math.acos(Math.min(1, cos)) * 180) / Math.PI;
        const sin = Math.sqrt(1 - cos * cos);
        const ox = (width - width * cos) / 2;
        let z = 0;
        found.forEach((f, i) => {
          const even = i % 2 === 0;
          gsap.set(f.el, {
            x: ox + f.left * cos - f.left,
            z,
            rotateY: even ? a : -a,
            transformOrigin: "0% 50%",
          });
          z += even ? -f.w * sin : f.w * sin;
          gsap.set(shades[i], { opacity: (even ? 0.12 : 0.45) * sin });
        });
      };
      draw();
      // Folded, it comes in a little close to the screen and turned slightly, then settles
      // flat as it opens: one movement from start to end, no pause in it.
      gsap.set(sheet, {
        opacity: 0,
        y: "16vh",
        scale: narrow ? 1.08 : 1.15,
        rotateX: 10,
        rotateY: -12,
      });
      tl.to(sheet, { opacity: 1, duration: 0.35, ease: "none" }, 0)
        .to(fold, { open: 1, duration: 2, ease: "sine.inOut", onUpdate: draw }, 0)
        .to(sheet, { y: 0, scale: 1, rotateX: 0, rotateY: 0, duration: 2, ease: "sine.inOut" }, 0);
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
