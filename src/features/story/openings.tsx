"use client";

import { useRef } from "react";
import { gsap, useGsap } from "./gsap";

/*
 * The opening. "Hi Parim, I'm Gbemi" plays by itself in big type: each line
 * fills the screen, then takes its place. The second sentence is smaller and
 * sits there faint; scrolling fills it in word by word (Intro's scroll
 * timeline moves --p on the stage from 0 to 1). The name and the screens
 * come after, on scroll, in Intro.tsx.
 */

export const HELLO = ["Hi Parim,", "I'm Gbemi."];
export const WHY = [
  "I'd love to work at Parim,",
  "so I built a little something.",
];

/** The sentence, word by word, numbered through so each word knows when to fill. */
let count = 0;
const whyWords = WHY.map((line, l) =>
  line.split(" ").map((text) => ({
    text,
    at: count++,
    bold: l === 0,
    key: text === "Parim,",
  })),
);
const total = count;

/**
 * The statement, played by itself, then a small "Scroll" at the end. It owns
 * no ScrollTriggers, so the section's pin is left alone.
 */
export function Opening() {
  const ref = useRef<HTMLDivElement>(null);

  useGsap(ref, (el, reduced, rebuilt) => {
    const q = gsap.utils.selector(el);
    gsap.set(q(".o-cue"), { autoAlpha: 0 });
    gsap.set(q(".o-why"), { autoAlpha: 0 });

    const tl = gsap.timeline({ delay: 0.3 });
    const vw = window.innerWidth;
    const vh = window.innerHeight;
    q(".o-line").forEach((line: HTMLElement, i: number) => {
      // The words' own width, not the paragraph box, which spans the column.
      const range = document.createRange();
      range.selectNodeContents(line);
      const text = range.getBoundingClientRect();
      const r = line.getBoundingClientRect();
      const s = reduced ? 1 : Math.min(3, (vw * 0.9) / text.width);
      // Scaled from its left edge, so its centre lands in the middle of the screen.
      const x = reduced ? 0 : vw / 2 - text.left - (text.width * s) / 2;
      const y = reduced ? 0 : vh / 2 - (r.top + r.height / 2);
      const drift = reduced ? 0 : (i % 2 ? 1 : -1) * vw * 0.03;
      tl.fromTo(
        line,
        { x: x - drift, y, scale: s, opacity: 0, transformOrigin: "0% 50%" },
        { x, opacity: 1, duration: 0.5, ease: "power3.out" },
        i === 0 ? 0 : ">-0.1",
      ).to(
        line,
        { x: 0, y: 0, scale: 1, duration: 0.75, ease: "power3.inOut" },
        "+=0.3",
      );
    });
    // The sentence arrives faint and waits for the scroll to fill it.
    tl.fromTo(
      q(".o-why"),
      { autoAlpha: 0, y: reduced ? 0 : 24 },
      { autoAlpha: 1, y: 0, duration: 0.6, ease: "power3.out" },
      "-=0.2",
    );
    tl.to(q(".o-cue"), { autoAlpha: 1, duration: 0.5 }, "+=0.2");

    if (reduced || rebuilt) tl.progress(1);
    // Hidden in the HTML until every line is in its starting place, so the finished hello never flashes first.
    gsap.set(el, { visibility: "visible" });

    // Anyone who starts scrolling early gets the rest fast, not cut off.
    const hurry = () => {
      if (tl.progress() < 1) tl.timeScale(5);
    };
    window.addEventListener("wheel", hurry, { passive: true, once: true });
    window.addEventListener("touchstart", hurry, { passive: true, once: true });
    window.addEventListener("keydown", hurry, { once: true });
    return () => {
      window.removeEventListener("wheel", hurry);
      window.removeEventListener("touchstart", hurry);
      window.removeEventListener("keydown", hurry);
    };
  });

  return (
    <div
      ref={ref}
      className="invisible absolute inset-0 flex flex-col justify-center px-5 pt-16 pb-10 md:px-8 lg:px-16"
    >
      <div className="font-display text-[clamp(4.5rem,11vw,11.5rem)] leading-[0.98] tracking-[-0.05em]">
        <p className="o-line font-bold">{HELLO[0]}</p>
        <p className="o-line font-light">{HELLO[1]}</p>
      </div>
      <div className="o-why mt-[6vh] max-w-[20ch] font-display text-[clamp(1.6rem,3.4vw,3.5rem)] leading-[1.08] tracking-[-0.035em] md:ml-[34%]">
        {whyWords.map((words, l) => (
          <p key={l} className={words[0].bold ? "font-bold" : "font-light"}>
            {words.map((w, i) => {
              const mark = w.text.match(/[,.]$/)?.[0] ?? "";
              const bare = mark ? w.text.slice(0, -1) : w.text;
              return (
                <span key={i}>
                  <span
                    style={{
                      opacity: `clamp(0.2, calc(var(--p, 0) * ${total * 1.3} - ${w.at}), 1)`,
                    }}
                  >
                    {w.key ? (
                      <span className="rounded-[0.08em] bg-[var(--key)] px-[0.1em] text-[var(--story-bg)]">
                        {bare}
                      </span>
                    ) : (
                      bare
                    )}
                    {mark}
                  </span>{" "}
                </span>
              );
            })}
          </p>
        ))}
      </div>
      <span className="o-cue mt-[6vh] flex items-center gap-3 text-12 font-medium text-[var(--story-muted)] md:ml-[34%]">
        <span className="relative h-8 w-px overflow-hidden bg-[color-mix(in_srgb,var(--story-fg)_30%,transparent)]">
          <span className="story-cue absolute inset-x-0 top-0 h-3 bg-[var(--story-fg)]" />
        </span>
        Scroll
      </span>
    </div>
  );
}
