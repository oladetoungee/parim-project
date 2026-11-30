"use client";

import { useRef, useState } from "react";
import { initials } from "@/components/ui/Avatar";
import { CheckIcon } from "@/components/ui/icons";
import { BrowserFrame } from "@/features/story/Device";
import { RequestsPhone, RequestsScene } from "@/features/story/scenes";
import { gsap, useGsap } from "./gsap";

type Finger = "off" | "hover" | "tap";
type Pointer = "off" | "hover" | "press";
type Sides = { phone: number; finger: Finger; manager: number; pointer: Pointer };

/** Seconds on the chapter's timeline. The screens' state is read off it, never off raw scroll. */
const T = {
  hover: 0.2,
  tap: 0.5,
  lift: 0.75,
  send: 0.6,
  arrive: 1.6,
  point: 1.95,
  press: 2.3,
  release: 2.5,
  back: 2.4,
  home: 3.4,
  end: 4.3,
};

function sidesAt(t: number): Sides {
  return {
    phone: t >= T.home ? 2 : t >= T.tap ? 1 : 0,
    finger: t < T.hover ? "off" : t < T.tap ? "hover" : t < T.lift ? "tap" : "off",
    manager: t >= T.press ? 2 : t >= T.arrive ? 1 : 0,
    pointer: t < T.point ? "off" : t < T.press ? "hover" : t < T.release ? "press" : "off",
  };
}

/*
 * Where things are inside the manager's screen (RequestsScene, AppChrome
 * bare), in the scene's own pixels: Mari's row is the first in the list.
 * The browser frame scales the scene to its width under a 32px bar.
 */
const ROW_Y = 137;
const AVATAR_X = 158;
const APPROVE_FROM_RIGHT = 50;

/** The two frames: drawn bigger on a phone so the list still reads. */
const wide = { w: 720, h: 470 };
const narrow = { w: 600, h: 400 };

/**
 * Two sides, both on screen. The worker taps Request on the phone, the
 * request flies across to the manager's list, the manager approves, and the
 * approval flies back to the phone.
 */
export function TwoSides() {
  const ref = useRef<HTMLElement>(null);
  const [sides, setSides] = useState<Sides>(() => sidesAt(0));
  const last = useRef(JSON.stringify(sides));

  useGsap(ref, (el, reduced) => {
    const q = gsap.utils.selector(el);
    const phoneWide = window.innerWidth >= 768;

    // The phone is drawn at 300 by 600 and scaled to fit the screen's height.
    const s = phoneWide
      ? Math.min(1, Math.max(0.6, (window.innerHeight - 180) / 600))
      : Math.min(0.62, Math.max(0.4, (window.innerHeight - 440) / 600));
    gsap.set(q(".ts-phone-box"), { width: 300 * s, height: 600 * s });
    gsap.set(q(".ts-phone"), { scale: s, transformOrigin: "0 0" });

    // Measured on clean layout: the Request button on the phone and Mari's row on the manager's screen.
    const sec = el.getBoundingClientRect();
    const button = [...q(".ts-phone button")].find((b) => /Request/.test(b.textContent ?? "")) ?? q(".ts-phone")[0];
    const br = button.getBoundingClientRect();
    const frame = q(".ts-frame").find((f) => f.offsetParent !== null) ?? q(".ts-frame")[0];
    const fr = frame.getBoundingClientRect();
    const scene = phoneWide ? wide : narrow;
    const k = fr.width / scene.w;
    const tap = { x: br.left + br.width / 2 - sec.left, y: br.top + br.height / 2 - sec.top };
    const row = { x: fr.left + AVATAR_X * k - sec.left, y: fr.top + 32 + ROW_Y * k - sec.top };
    const approve = { x: fr.right - APPROVE_FROM_RIGHT * k - sec.left, y: row.y };
    const arc = (a: { x: number; y: number }, b: { x: number; y: number }) => [
      a,
      phoneWide ? { x: (a.x + b.x) / 2, y: Math.min(a.y, b.y) - window.innerHeight * 0.14 } : { x: Math.max(a.x, b.x) + 60, y: (a.y + b.y) / 2 },
      b,
    ];

    const tl = gsap.timeline({
      defaults: { ease: "power2.inOut" },
      scrollTrigger: {
        trigger: el,
        start: "top top",
        end: "+=260%",
        scrub: 0.6,
        pin: true,
        onUpdate: () => {
          const next = sidesAt(tl.time());
          const key = JSON.stringify(next);
          if (key !== last.current) {
            last.current = key;
            setSides(next);
          }
        },
      },
    });

    const ask = q(".ts-ask")[0];
    const yes = q(".ts-yes")[0];
    // Centred on their point; xPercent keeps them centred whatever their size.
    gsap.set([ask, yes], { xPercent: -50, yPercent: -50, opacity: 0 });
    gsap.set(ask, { x: reduced ? row.x : tap.x, y: reduced ? row.y : tap.y });
    gsap.set(yes, { x: reduced ? tap.x : approve.x, y: reduced ? tap.y : approve.y });

    if (reduced) {
      tl.to(ask, { opacity: 1, duration: 0.2 }, T.arrive - 0.3)
        .to(ask, { opacity: 0, duration: 0.2 }, T.arrive)
        .to(yes, { opacity: 1, duration: 0.2 }, T.home - 0.3)
        .to(yes, { opacity: 0, duration: 0.2 }, T.home);
    } else {
      tl.fromTo(ask, { scale: 0.5 }, { opacity: 1, scale: 1, duration: 0.15, ease: "back.out(2)" }, T.send)
        .to(ask, { motionPath: { path: arc(tap, row), curviness: 1.2 }, duration: T.arrive - T.send - 0.1 }, T.send + 0.05)
        .to(ask, { opacity: 0, scale: 0.4, duration: 0.12, ease: "power2.in" }, T.arrive - 0.08)
        .fromTo(yes, { scale: 0.5 }, { opacity: 1, scale: 1, duration: 0.15, ease: "back.out(2)" }, T.back)
        .to(yes, { motionPath: { path: arc(approve, tap), curviness: 1.2 }, duration: T.home - T.back - 0.1 }, T.back + 0.05)
        .to(yes, { opacity: 0, scale: 0.4, duration: 0.12, ease: "power2.in" }, T.home - 0.08);
    }
    tl.to({}, { duration: T.end - T.home }, T.home);
  });

  const finger = sides.finger;
  const pointer = sides.pointer;

  return (
    <section ref={ref} data-palette="white" aria-labelledby="s6-sides" className="relative h-dvh overflow-hidden">
      <h2 id="s6-sides" className="sr-only">
        One shift, two sides: the worker asks on the phone and the manager approves.
      </h2>

      <div className="absolute inset-x-0 top-[76px] bottom-4 flex flex-col items-center justify-center gap-5 px-5 md:top-[96px] md:bottom-[3vh] md:flex-row md:items-start md:gap-[7vw] md:px-8 lg:px-16">
        <figure className="flex flex-col items-center gap-3 md:gap-4">
          <figcaption className="font-display text-[clamp(1rem,1.5vw,1.4rem)] font-bold tracking-[-0.02em]">Worker</figcaption>
          <div className="ts-phone-box relative" aria-hidden="true" inert>
            <div className="ts-phone absolute top-0 left-0">
              <RequestsPhone step={sides.phone} finger={finger} />
            </div>
          </div>
        </figure>

        <figure className="flex w-full flex-col items-center gap-3 md:w-[min(56vw,880px)] md:gap-4">
          <figcaption className="font-display text-[clamp(1rem,1.5vw,1.4rem)] font-bold tracking-[-0.02em]">Manager</figcaption>
          <div className="ts-frame w-full md:hidden">
            <BrowserFrame path="/requests" width={narrow.w} height={narrow.h}>
              <RequestsScene step={sides.manager} pointer={pointer} />
            </BrowserFrame>
          </div>
          <div className="ts-frame hidden w-full md:block">
            <BrowserFrame path="/requests" width={wide.w} height={wide.h}>
              <RequestsScene step={sides.manager} pointer={pointer} />
            </BrowserFrame>
          </div>
        </figure>
      </div>

      {/* What travels between the two screens. */}
      <span
        aria-hidden="true"
        className="ts-ask pointer-events-none absolute top-0 left-0 z-10 inline-flex items-center gap-2.5 rounded-full bg-[var(--blue-600)] py-1.5 pr-4 pl-1.5 text-[var(--white)] opacity-0"
        style={{ boxShadow: "0 14px 30px -10px rgb(0 0 0 / 0.4)" }}
      >
        <span className="grid size-8 place-items-center rounded-full bg-[var(--white)] text-12 font-semibold text-[var(--blue-600)]">
          {initials("Mari Kask")}
        </span>
        <span className="text-14 font-semibold whitespace-nowrap">Request</span>
      </span>
      <span
        aria-hidden="true"
        className="ts-yes pointer-events-none absolute top-0 left-0 z-10 grid size-12 place-items-center rounded-full bg-[var(--green-700)] text-[var(--white)] opacity-0"
        style={{ boxShadow: "0 14px 30px -10px rgb(0 0 0 / 0.4)" }}
      >
        <CheckIcon width={24} height={24} strokeWidth={2.2} />
      </span>
    </section>
  );
}
