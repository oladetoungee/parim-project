"use client";

import { useRef } from "react";
import { cn } from "@/lib/cn";
import { FIGMA_URL } from "@/features/story/content";
import { BrowserFrame } from "@/features/story/Device";
import { BoardScene } from "@/features/story/scenes";
import { gsap, useGsap } from "./gsap";
import { ComponentsPanel, RadiusPanel, SpacePanel } from "./design-parts";
import { Dot, Key, Say, Title } from "./ui";

const stripes = [
  { token: "accent", bg: "var(--blue-600)", fg: "var(--white)" },
  { token: "covered", bg: "var(--green-700)", fg: "var(--white)" },
  { token: "short", bg: "var(--amber-400)", fg: "var(--ink)" },
  { token: "conflict", bg: "var(--red-700)", fg: "var(--white)" },
  { token: "ink", bg: "var(--ink)", fg: "var(--ink-text)" },
];

const scale = [12, 14, 16, 20, 24, 32, 48, 72];

/**
 * Design, as one long strip of the Figma file that slides sideways while you
 * scroll down: the title, the typeface, space and radius, the colours rising
 * as full-height stripes, a board whose dark mode wipes across it with your
 * scroll, then the real components popping in.
 */
export function Design() {
  const ref = useRef<HTMLElement>(null);

  useGsap(ref, (el, reduced) => {
    const q = gsap.utils.selector(el);
    const track = q(".d-track")[0];
    const distance = () => track.scrollWidth - window.innerWidth;

    const move = gsap.to(track, {
      x: () => -distance(),
      ease: "none",
      scrollTrigger: {
        trigger: el,
        start: "top top",
        end: () => `+=${distance()}`,
        scrub: 0.7,
        pin: true,
        invalidateOnRefresh: true,
      },
    });
    const inStrip = (trigger: Element, start: string, end: string) => ({
      trigger,
      containerAnimation: move,
      start,
      end,
      scrub: true,
    });

    if (!reduced) {
      gsap.fromTo(q(".d-aa"), { xPercent: 30 }, { xPercent: -20, ease: "none", scrollTrigger: inStrip(q(".d-type")[0], "left right", "right left") });
    }
    gsap.from(q(".d-step"), {
      yPercent: reduced ? 0 : 100,
      opacity: 0,
      stagger: 0.08,
      ease: "power3.out",
      scrollTrigger: inStrip(q(".d-type")[0], "left 70%", "center 60%"),
    });

    // Space: each bar grows out to its step.
    gsap.from(q(".d-bar"), {
      scaleX: reduced ? 1 : 0,
      opacity: reduced ? 0 : 1,
      stagger: 0.1,
      ease: "power3.out",
      scrollTrigger: inStrip(q(".d-space")[0], "left 75%", "left 10%"),
    });

    // Radius: sharp squares soften into their corner, the last into a circle.
    q(".d-shape").forEach((shape, i) => {
      const r = (shape as HTMLElement).dataset.r ?? "0px";
      const unit = r.endsWith("%") ? "%" : "px";
      const st = inStrip(q(".d-radius")[0], `left ${80 - i * 8}%`, `left ${30 - i * 8}%`);
      if (reduced) gsap.from(shape, { opacity: 0, scrollTrigger: st });
      else gsap.fromTo(shape, { borderRadius: `0${unit}`, scale: 0.6, opacity: 0 }, { borderRadius: r, scale: 1, opacity: 1, ease: "power2.out", scrollTrigger: st });
    });

    // Components: pop in one by one.
    gsap.from(q(".d-pop"), {
      y: reduced ? 0 : 36,
      scale: reduced ? 1 : 0.85,
      opacity: 0,
      stagger: 0.06,
      ease: "back.out(1.6)",
      scrollTrigger: inStrip(q(".d-comps")[0], "left 80%", "left 5%"),
    });
    gsap.from(q(".d-stripe"), {
      scaleY: reduced ? 1 : 0,
      opacity: reduced ? 0 : 1,
      transformOrigin: "bottom",
      stagger: 0.12,
      ease: "power3.out",
      scrollTrigger: inStrip(q(".d-stripes")[0], "left 85%", "left 5%"),
    });
    gsap.from(q(".d-stripe-label"), {
      y: reduced ? 0 : 40,
      opacity: 0,
      stagger: 0.12,
      scrollTrigger: inStrip(q(".d-stripes")[0], "left 60%", "left -10%"),
    });
    const wipe = inStrip(q(".d-theme")[0], "left 40%", "right 95%");
    gsap.fromTo(q(".d-dark"), { clipPath: "inset(0 0 0 100%)" }, { clipPath: "inset(0 0 0 0%)", ease: "none", scrollTrigger: wipe });
    gsap.fromTo(q(".d-divwrap"), { xPercent: 100 }, { xPercent: 0, ease: "none", scrollTrigger: { ...wipe } });
  });

  return (
    <section ref={ref} data-palette="paper" data-bar="solid" aria-labelledby="s6-design" className="relative h-dvh overflow-hidden">
      <div className="d-track flex h-full w-max items-stretch will-change-transform">
        {/* The title. */}
        <div className="flex w-[100vw] shrink-0 flex-col justify-center px-5 pb-[6vh] md:px-8 lg:px-16">
          <Title className="max-w-[12ch] text-[clamp(3.5rem,10.5vw,11rem)]">
            <span id="s6-design">
              I set up a design system in <Key>Figma</Key>
              <Dot />
            </span>
          </Title>
        </div>

        {/* The typeface. */}
        <div className="d-type relative flex w-[max(100vw,820px)] shrink-0 items-center overflow-hidden px-[6vw]">
          <p className="d-aa pointer-events-none font-display text-[clamp(16rem,58vh,40rem)] leading-none tracking-[-0.07em] whitespace-nowrap">
            <span className="font-bold">A</span>
            <span className="font-light">a</span>
          </p>
          <div className="absolute right-[8vw] bottom-[12vh] flex items-end gap-[1.6vw]">
            {scale.map((s) => (
              <span key={s} className="d-step flex flex-col items-center gap-2">
                <span className="font-display leading-none font-bold tracking-[-0.03em]" style={{ fontSize: s * 1.6 }}>
                  Ag
                </span>
                <span className="text-12 text-[var(--story-muted)] tabular">{s}</span>
              </span>
            ))}
          </div>
          <Say className="absolute top-[16vh] right-[8vw] text-right">Inter Tight</Say>
        </div>

        <SpacePanel />
        <RadiusPanel />

        {/* The colours, as stripes. */}
        <div className="d-stripes flex w-[max(110vw,820px)] shrink-0">
          {stripes.map((s) => (
            <div key={s.token} className="relative flex-1">
              <div className="d-stripe absolute inset-0" style={{ background: s.bg }} />
              <span
                className="d-stripe-label absolute inset-x-[1.4vw] bottom-[8vh] font-display text-[clamp(1.4rem,2.6vw,2.6rem)] leading-none font-bold tracking-[-0.03em]"
                style={{ color: s.fg }}
              >
                {s.token}
              </span>
            </div>
          ))}
        </div>

        {/* Light into dark, following the scroll. The words go dark with the board. */}
        <div className="d-theme flex w-[max(105vw,900px)] shrink-0 items-center justify-center px-[6vw] pt-16">
          <div className="relative">
            <ThemeLayer theme="light" />
            <div className="d-dark absolute inset-0 bg-[var(--ink)]">
              <ThemeLayer theme="dark" />
            </div>
            <span className="d-divwrap pointer-events-none absolute -inset-y-6 inset-x-0">
              <span className="absolute inset-y-0 -left-[1.5px] w-[3px] rounded-full bg-[var(--blue-600)]" />
            </span>
          </div>
        </div>

        <ComponentsPanel />

        {/* The handover to code. */}
        <div className="flex w-[90vw] shrink-0 flex-col justify-center gap-8 px-[8vw]">
          <Title className="max-w-[15ch] text-[clamp(2.2rem,5vw,5rem)]">
            Every colour, size and timing is a Figma variable, with the same name in the <Key>CSS</Key>
            <Dot />
          </Title>
          <a
            href={FIGMA_URL}
            target="_blank"
            rel="noreferrer"
            className="inline-flex h-12 items-center self-start rounded-full bg-[var(--ink)] px-6 text-16 font-medium text-[var(--white)] hover:opacity-85"
          >
            Open the Figma file
          </a>
        </div>
      </div>
    </section>
  );
}

/**
 * "Light and dark." over the board, once per mode. The dark copy sits on top
 * and is uncovered by the wipe, so the bold word moves from Light to dark as
 * the line passes through the headline.
 */
function ThemeLayer({ theme }: { theme: "light" | "dark" }) {
  const dark = theme === "dark";
  return (
    <div
      aria-hidden={dark || undefined}
      className={cn("flex flex-col gap-[3vh] p-[clamp(16px,2.2vw,36px)]", dark ? "text-[var(--ink-text)]" : "text-[var(--ink)]")}
    >
      <p className="font-display text-[clamp(2.4rem,min(11vh,10vw),8.5rem)] leading-[0.9] tracking-[-0.055em] whitespace-nowrap">
        <span className={dark ? "font-light" : "font-bold text-[var(--blue-600)]"}>Light</span>
        <span className="font-light"> and </span>
        <span className={dark ? "font-bold text-[var(--blue-400)]" : "font-light"}>dark</span>
        <span className={dark ? "text-[var(--blue-400)]" : "text-[var(--blue-600)]"}>.</span>
      </p>
      <div className="w-[min(78vw,1000px,calc((100dvh-300px)*1.5))]">
        <BrowserFrame path="/schedule" theme={theme} width={1040} height={660}>
          <BoardScene bare />
        </BrowserFrame>
      </div>
    </div>
  );
}
