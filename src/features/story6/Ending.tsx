"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { APP_URL, FIGMA_URL, PORTFOLIO_URL, REPO_URL } from "@/features/story/content";
import { BrowserFrame } from "@/features/story/Device";
import { gsap, ScrollTrigger, useGsap } from "./gsap";

const COUNTDOWN = 6;

const links = [
  { label: "Decisions", href: "/" },
  { label: "Figma", href: FIGMA_URL },
  { label: "Code on GitHub", href: REPO_URL },
  { label: "More about me", href: PORTFOLIO_URL },
];

/**
 * The end: the name, huge, the board rising beside it, and the button that opens ParimShift by itself once the
 * countdown ring runs out, unless you stay.
 */
export function Ending({ onLeave }: { onLeave?: () => void }) {
  const ref = useRef<HTMLElement>(null);
  const router = useRouter();
  const [here, setHere] = useState(false);
  const [left, setLeft] = useState<number | null>(null);
  const [stayed, setStayed] = useState(false);

  useGsap(ref, (el, reduced) => {
    const q = gsap.utils.selector(el);
    // Counting starts once the ending has most of the screen, and stops if you scroll back up.
    ScrollTrigger.create({ trigger: el, start: "top 35%", end: "bottom top", onToggle: (self) => setHere(self.isActive) });
    if (reduced) return;
    gsap
      .timeline({ scrollTrigger: { trigger: el, start: "top 70%", toggleActions: "play none none reverse" } })
      .from(q(".n-line"), { yPercent: 60, opacity: 0, duration: 0.7, stagger: 0.08, ease: "power3.out" })
      .from(q(".n-board"), { x: 200, y: 120, rotate: 6, opacity: 0, duration: 1, ease: "power3.out" }, 0.1)
      .from(q(".n-act > *, .n-links > *"), { y: 20, opacity: 0, duration: 0.4, stagger: 0.05, ease: "power2.out" }, 0.35);
  });

  // Once the reader is here, count down and open ParimShift, unless they stay.
  useEffect(() => {
    if (!here || stayed) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let remaining = COUNTDOWN;
    const kick = window.setTimeout(() => setLeft(remaining), 0);
    const id = window.setInterval(() => {
      if (document.hidden) return;
      remaining -= 1;
      setLeft(remaining);
      if (remaining <= 0) {
        window.clearInterval(id);
        onLeave?.();
        router.push(APP_URL);
      }
    }, 1000);
    return () => {
      window.clearTimeout(kick);
      window.clearInterval(id);
      setLeft(null);
    };
  }, [here, stayed, router, onLeave]);
  const counting = here && !stayed && left !== null;

  return (
    <section
      ref={ref}
      data-palette="ink"
      aria-labelledby="s6-end"
      className="relative flex min-h-dvh flex-col overflow-hidden px-5 pt-20 pb-8 sm:pt-24 md:px-8 lg:px-16"
    >
      <div className="relative z-10 flex flex-col gap-[4vh] lg:gap-[5vh]">
        <h2 id="s6-end" className="font-display text-[clamp(4rem,13vw,13rem)] leading-[0.95] font-light tracking-[-0.05em]">
          <span className="n-line block">
            <span className="font-bold">Parim</span>Shift<span className="text-[var(--key)]">.</span>
          </span>
        </h2>

        <div className="n-act flex flex-wrap items-center gap-x-5 gap-y-4">
          <Link
            href={APP_URL}
            onClick={() => onLeave?.()}
            className="group inline-flex h-16 items-center gap-4 rounded-full bg-[var(--blue-600)] pr-6 pl-8 text-20 font-semibold text-[var(--white)] transition-[background-color] duration-base hover:bg-[var(--blue-700)] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[var(--blue-400)]"
          >
            Open ParimShift
            {counting ? (
              <CountdownRing left={Math.max(0, left)} total={COUNTDOWN} />
            ) : (
              <span aria-hidden="true" className="transition-transform duration-base ease-standard group-hover:translate-x-1.5">
                →
              </span>
            )}
          </Link>
          {counting ? (
            <>
              <span aria-live="polite" className="sr-only">
                Opening ParimShift in {Math.max(0, left)}.
              </span>
              <button
                type="button"
                onClick={() => setStayed(true)}
                className="h-12 rounded-full border border-[color-mix(in_srgb,var(--story-fg)_35%,transparent)] px-6 text-16 font-medium hover:border-[var(--story-fg)] focus-visible:outline-2 focus-visible:outline-offset-2"
              >
                Stay here
              </button>
            </>
          ) : null}
        </div>
      </div>

      {/* The board itself, big, running off the edge. */}
      <div className="n-board relative mt-8 w-[115vw] max-w-none sm:w-[110vw] lg:absolute lg:right-[-8vw] lg:bottom-[-14vh] lg:mt-0 lg:w-[58vw]">
        <Link
          href={APP_URL}
          onClick={() => onLeave?.()}
          tabIndex={-1}
          aria-hidden="true"
          className="block transition-[translate] duration-slow ease-standard hover:-translate-y-2"
        >
          <BrowserFrame path="/schedule" width={1200} height={750}>
            {/* The board as it is today, not a drawing of it. */}
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/story/shots/schedule-light.jpg" alt="" width={1200} height={750} className="block size-full" />
          </BrowserFrame>
        </Link>
      </div>

      <nav aria-label="More" className="n-links relative z-10 mt-auto flex pt-8 lg:pt-10 flex-wrap gap-x-8 gap-y-3 text-16">
        {links.map((l) =>
          l.href.startsWith("http") ? (
            <a key={l.label} href={l.href} target="_blank" rel="noreferrer" className={linkClass}>
              {l.label}
              <span aria-hidden="true"> ↗</span>
            </a>
          ) : (
            <Link key={l.label} href={l.href} className={linkClass}>
              {l.label}
            </Link>
          ),
        )}
      </nav>
    </section>
  );
}

const linkClass =
  "font-medium text-[var(--story-muted)] underline-offset-4 hover:text-[var(--story-fg)] hover:underline focus-visible:outline-2 focus-visible:outline-offset-2";

/** The ring that empties as ParimShift is about to open, with the seconds in the middle. */
function CountdownRing({ left, total }: { left: number; total: number }) {
  const r = 34;
  const c = 2 * Math.PI * r;
  return (
    <span className="relative -mr-3 inline-flex size-12 items-center justify-center" aria-hidden="true">
      <svg viewBox="0 0 80 80" className="absolute inset-0 -rotate-90">
        <circle cx="40" cy="40" r={r} fill="none" stroke="rgb(255 255 255 / 0.3)" strokeWidth="6" />
        <circle
          cx="40"
          cy="40"
          r={r}
          fill="none"
          stroke="var(--white)"
          strokeWidth="6"
          strokeDasharray={c}
          strokeDashoffset={c * (1 - left / total)}
          style={{ transition: "stroke-dashoffset 1s linear" }}
        />
      </svg>
      {/* The seconds roll up like an odometer instead of swapping. */}
      <span className="relative h-5 overflow-hidden text-16 leading-5 tabular">
        <span
          className="flex flex-col transition-transform duration-[450ms] ease-spring"
          style={{ transform: `translateY(${-(total - left) * 1.25}rem)` }}
        >
          {Array.from({ length: total + 1 }, (_, i) => (
            <span key={i} className="h-5">
              {total - i}
            </span>
          ))}
        </span>
      </span>
    </span>
  );
}
