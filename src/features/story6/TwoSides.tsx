"use client";

import { useRef, useState } from "react";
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
  arrive: 0.95,
  point: 1.35,
  press: 1.75,
  release: 1.95,
  home: 2.25,
  end: 3.1,
};

function sidesAt(t: number): Sides {
  return {
    phone: t >= T.home ? 2 : t >= T.tap ? 1 : 0,
    finger: t < T.hover ? "off" : t < T.tap ? "hover" : t < T.lift ? "tap" : "off",
    manager: t >= T.press ? 2 : t >= T.arrive ? 1 : 0,
    pointer: t < T.point ? "off" : t < T.press ? "hover" : t < T.release ? "press" : "off",
  };
}

/** The two frames: drawn bigger on a phone so the list still reads. */
const wide = { w: 720, h: 470 };
const narrow = { w: 600, h: 400 };

/**
 * Two sides, both on screen. The worker taps Request on the phone and the
 * request slides into the manager's list; the manager approves and the
 * phone updates. Nothing flies between them: the two screens answer each
 * other, as they would in the product.
 */
export function TwoSides() {
  const ref = useRef<HTMLElement>(null);
  const [sides, setSides] = useState<Sides>(() => sidesAt(0));
  const last = useRef(JSON.stringify(sides));

  useGsap(ref, (el) => {
    const q = gsap.utils.selector(el);
    const phoneWide = window.innerWidth >= 768;

    // The phone is drawn at 300 by 600 and scaled to fit the screen's height.
    const s = phoneWide
      ? Math.min(1, Math.max(0.6, (window.innerHeight - 180) / 600))
      : Math.min(0.62, Math.max(0.4, (window.innerHeight - 440) / 600));
    gsap.set(q(".ts-phone-box"), { width: 300 * s, height: 600 * s });
    gsap.set(q(".ts-phone"), { scale: s, transformOrigin: "0 0" });

    const tl = gsap.timeline({
      defaults: { ease: "power2.inOut" },
      scrollTrigger: {
        trigger: el,
        start: "top top",
        end: "+=190%",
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

    tl.to({}, { duration: T.end }, 0);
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

    </section>
  );
}
