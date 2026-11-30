"use client";

import { useRef, useState } from "react";
import { opening } from "@/features/story/content";
import { BrowserFrame } from "@/features/story/Device";
import { BoardScene } from "@/features/story/scenes";
import { gsap, useGsap } from "./gsap";
import { HELLO, Opening, WHY } from "./openings";
import { makeDrive, Screens, screensSummary } from "./Screens";

const W = 1040;
const H = 660;

/** The one line under the name. */
const UNDER = "A shift board for a race day.";

/*
 * Where each part sits on the section's scroll timeline. The sentence fills
 * in and holds, then gives way to the name and the screens, then the board
 * rises over everything. The page turns from ink to blue as the name comes in.
 */
const T = {
  fill: 0.7,
  out: 0.95,
  turn: 1.05,
  turnFor: 0.45,
  name: 1.3,
  screens: 1.4,
  screensFor: 2.3,
  clear: 3.75,
  board: 3.75,
  /** From here the board runs up under the bar along the top, so the bar gets a colour of its own. */
  barSolid: 4.35,
  end: 4.85,
};

/** The section's colours, read from the tokens. */
function colours(el: HTMLElement) {
  const css = getComputedStyle(el);
  const v = (name: string) => css.getPropertyValue(name).trim();
  return {
    ink: {
      "--story-bg": v("--ink"),
      "--story-fg": v("--ink-text"),
      "--story-muted": v("--ink-muted"),
      "--key": v("--blue-400"),
    },
    blue: {
      "--story-bg": v("--blue-600"),
      "--story-fg": v("--white"),
      "--story-muted": "rgb(255 255 255 / 0.84)",
      "--key": v("--white"),
    },
  };
}

/**
 * The opening section. The statement has the screen first (openings.tsx);
 * scrolling brings in the name and the screens (Screens.tsx), then lifts one
 * board up until it nearly fills the screen. It starts on ink and turns blue
 * with the name; `data-palette` and `data-bar` follow the timeline, and a
 * `s6:palette` event tells Story6 to repaint the bar along the top.
 */
export function Intro() {
  const ref = useRef<HTMLElement>(null);
  const [drive] = useState(makeDrive);

  useGsap(ref, (el, reduced) => {
    const q = gsap.utils.selector(el);
    const stage = q(".i-stage");
    const proxy = { p: 0 };
    const tl = gsap.timeline({
      scrollTrigger: {
        trigger: el,
        start: "top top",
        end: `+=${Math.round(T.end * 95)}%`,
        scrub: 1, // a touch more smoothing, so the unfolding glides
        pin: true,
      },
    });
    // The bar along the top follows the timeline, both ways.
    tl.eventCallback("onUpdate", () => {
      const t = tl.time();
      const palette = t >= T.turn + T.turnFor / 2 ? "blue" : "ink";
      const bar = t >= T.barSolid ? "solid" : "";
      if (el.dataset.palette === palette && (el.dataset.bar ?? "") === bar)
        return;
      el.dataset.palette = palette;
      if (bar) el.dataset.bar = bar;
      else delete el.dataset.bar;
      el.dispatchEvent(new CustomEvent("s6:palette", { bubbles: true }));
    });

    // The sentence fills in word by word on --p, then holds until the next scroll.
    tl.fromTo(
      stage,
      { "--p": 0 },
      { "--p": 1, ease: "none", duration: T.fill },
      0,
    );
    if (!reduced)
      tl.to(
        stage,
        {
          scale: 0.97,
          transformOrigin: "0% 50%",
          ease: "none",
          duration: T.out,
        },
        0,
      );
    tl.to(
      stage,
      { opacity: 0, y: reduced ? 0 : -120, ease: "power2.in", duration: 0.4 },
      T.out,
    );

    // Ink to blue as the name comes in.
    const c = colours(el);
    tl.fromTo(
      el,
      c.ink,
      { ...c.blue, ease: "none", duration: T.turnFor },
      T.turn,
    );

    // The name and its one line.
    tl.fromTo(
      q(".i-char"),
      reduced ? { opacity: 0 } : { yPercent: 110 },
      {
        opacity: 1,
        yPercent: 0,
        duration: 0.5,
        ease: "power4.out",
        stagger: 0.03,
      },
      T.name,
    ).fromTo(
      q(".i-under"),
      { opacity: 0, y: reduced ? 0 : 16 },
      { opacity: 1, y: 0, duration: 0.4, ease: "power3.out" },
      T.name + 0.25,
    );

    // The screens follow this proxy.
    tl.fromTo(
      proxy,
      { p: 0 },
      {
        p: 1,
        ease: "none",
        duration: T.screensFor,
        onUpdate: () => drive.push(proxy.p),
      },
      T.screens,
    );

    // Out of the way for the board.
    tl.to(
      q(".i-after"),
      { opacity: 0, y: reduced ? 0 : -80, ease: "power2.in", duration: 0.35 },
      T.clear,
    );

    // The board rises from below and grows to nearly full width.
    tl.fromTo(
      q(".i-board"),
      reduced
        ? { opacity: 0 }
        : {
            y: "62vh",
            scale: 0.5,
            rotateX: 28,
            opacity: 0,
            transformPerspective: 1400,
          },
      {
        y: 0,
        scale: 1,
        rotateX: 0,
        opacity: 1,
        ease: "power2.out",
        duration: 1,
      },
      T.board,
    );
    tl.to({}, { duration: T.end - tl.duration() });

    // The name and the screens start hidden in the HTML, so the page never flashes every layer
    // at once before this script has put each one in its starting place. Now it has.
    gsap.set(q(".i-after"), { autoAlpha: 1 });

    return () => {
      el.dataset.palette = "ink";
      delete el.dataset.bar;
    };
  });

  return (
    <section
      ref={ref}
      data-palette="ink"
      aria-labelledby="s6-opening"
      className="relative h-dvh overflow-hidden"
    >
      <h1 id="s6-opening" className="sr-only">
        {HELLO.join(" ")} {WHY.join(" ")}
      </h1>
      <div className="i-stage absolute inset-0 [--p:0]" aria-hidden="true">
        <Opening />
      </div>

      <div className="i-after invisible absolute inset-0 opacity-0">
        <div className="absolute inset-x-0 top-[11vh] px-5 md:px-8 lg:top-[12vh] lg:px-16">
          <p className="font-display text-[clamp(3rem,10vw,10rem)] leading-[0.9] tracking-[-0.055em]">
            <span className="sr-only">ParimShift.</span>
            <span aria-hidden="true">
              {opening.name.map((part, n) => (
                <span key={n} className={n === 0 ? "font-bold" : "font-light"}>
                  {part.split("").map((c, i) => (
                    <span
                      key={i}
                      className="inline-block overflow-hidden pb-[0.06em] align-bottom"
                    >
                      <span className="i-char inline-block">{c}</span>
                    </span>
                  ))}
                </span>
              ))}
            </span>
          </p>
          <p className="i-under mt-2 text-16 leading-6 text-[var(--story-muted)] md:mt-3 md:text-[1.25rem] md:leading-7">
            {UNDER}
          </p>
        </div>
        <div
          className="absolute inset-x-0 top-[27vh] bottom-[5vh] mx-4 md:top-[33vh] md:mx-8 lg:top-[35vh] lg:bottom-[4vh] lg:mx-10"
          role="img"
          aria-label={screensSummary}
        >
          <Screens drive={drive} />
        </div>
      </div>

      <div
        aria-hidden="true"
        className="i-board pointer-events-none absolute inset-x-0 bottom-[4vh] mx-auto w-[min(92vw,1240px)] origin-bottom opacity-0 [transform-style:preserve-3d]"
      >
        <div
          style={{ boxShadow: "0 40px 120px -30px rgb(0 0 0 / 0.5)" }}
          className="rounded-[14px]"
        >
          <BrowserFrame path="/schedule" width={W} height={H}>
            <BoardScene bare />
          </BrowserFrame>
        </div>
      </div>
    </section>
  );
}
