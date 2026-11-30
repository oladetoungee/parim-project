"use client";

import { useRef } from "react";
import { gsap, useGsap } from "./gsap";
import { claudeMark, phosphorHandshake } from "./hands";
import { Dot, Title } from "./ui";

/**
 * AI coding assistance: a line handshake opens out from the middle, then
 * my name and Claude Code's slide in from either side and meet under it,
 * with a × between them. Pinned and scrubbed.
 */
export function Claude() {
  const ref = useRef<HTMLElement>(null);

  useGsap(ref, (el, reduced) => {
    const q = gsap.utils.selector(el);
    const tl = gsap.timeline({
      scrollTrigger: { trigger: el, start: "top top", end: "+=200%", pin: true, scrub: 0.6 },
    });
    tl.from(q(".c-head"), { y: reduced ? 0 : 50, opacity: 0, duration: 0.4, ease: "power3.out" }, 0);
    // The handshake opens out from the middle, like two hands meeting.
    tl.fromTo(
      q(".l-art"),
      reduced ? { autoAlpha: 0 } : { clipPath: "inset(0% 50% 0% 50%)", scale: 0.92 },
      { autoAlpha: 1, clipPath: "inset(0% 0% 0% 0%)", scale: 1, duration: 0.7, ease: "power3.inOut" },
      0.2,
    );
    // Then the two names come in from opposite sides and meet under it.
    tl.fromTo(q(".o-me"), { autoAlpha: 0, x: reduced ? 0 : "-40vw" }, { autoAlpha: 1, x: 0, duration: 0.6, ease: "power3.out" }, 0.55)
      .fromTo(q(".o-cl"), { autoAlpha: 0, x: reduced ? 0 : "40vw" }, { autoAlpha: 1, x: 0, duration: 0.6, ease: "power3.out" }, 0.55)
      .fromTo(
        q(".o-x"),
        reduced ? { autoAlpha: 0 } : { autoAlpha: 0, rotate: -180, scale: 0 },
        { autoAlpha: 1, rotate: 0, scale: 1, duration: 0.35, ease: "back.out(2)" },
        1.0,
      );
    if (!reduced) {
      tl.fromTo(q(".o-mark"), { rotate: 0 }, { rotate: 360, duration: 0.6, ease: "power2.inOut" }, 1.0);
      // The squeeze, once they've met.
      tl.fromTo(q(".l-art"), { scale: 1 }, { keyframes: { scale: [1, 1.07, 0.98, 1] }, duration: 0.3, ease: "none" }, 1.05);
    }
    tl.to({}, { duration: 0.6 });
  });

  return (
    <section ref={ref} data-palette="paper" aria-labelledby="s6-claude" className="relative h-dvh overflow-hidden">
      <div className="flex h-full flex-col pt-24 pb-16">
        <div className="c-head px-5 md:px-8 lg:px-16">
          <Title className="text-[clamp(2.8rem,6.5vw,6.5rem)] font-medium">
            <span id="s6-claude">
              <span className="font-extrabold text-[var(--key)]">AI</span> coding assistance
              <Dot />
            </span>
          </Title>
        </div>
        <div
          className="flex min-h-0 flex-1 flex-col items-center justify-center gap-[4vh] px-5"
          role="img"
          aria-label="A handshake between Gbemi and Claude Code."
        >
          <svg viewBox="0 0 256 256" aria-hidden="true" className="l-art w-[min(52vw,32vh,340px)] text-[var(--ink)]">
            <path d={phosphorHandshake} fill="currentColor" />
          </svg>
          <div
            aria-hidden="true"
            className="flex flex-col items-center gap-[1.5vh] font-display text-[clamp(2.4rem,6vw,6rem)] leading-none font-bold tracking-[-0.05em] md:flex-row md:gap-[0.4em]"
          >
            <span className="o-me">Gbemi</span>
            <span className="o-x font-light text-[var(--story-muted)]">×</span>
            <span className="o-cl inline-flex items-center gap-[0.25em]">
              <ClaudeMark className="o-mark size-[0.85em] text-[#d97757]" />
              Claude Code
            </span>
          </div>
        </div>
      </div>
    </section>
  );
}

function ClaudeMark({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 100 100" aria-hidden="true" className={className}>
      <path d={claudeMark} fill="currentColor" />
    </svg>
  );
}

