"use client";

import { useCallback, useLayoutEffect, useRef, useState, type CSSProperties } from "react";
import { FilmSound } from "@/features/film/sound";
import { StoryBar } from "@/features/story/StoryPage";
import { Claude } from "./Claude";
import { Design } from "./Design";
import { Ending } from "./Ending";
import { Errors } from "./Errors";
import { gsap, ScrollTrigger, useWidth } from "./gsap";
import { Hood } from "./Hood";
import { Intro } from "./Intro";
import "./story6.css";
import { StrategicMotion } from "./StrategicMotion";
import { TwoSides } from "./TwoSides";

type Palette = "blue" | "white" | "paper" | "ink";

const palettes: Record<Palette, Record<string, string>> = {
  blue: { "--story-bg": "#006fa8", "--story-fg": "#ffffff", "--story-muted": "rgb(255 255 255 / 0.84)", "--key": "#ffffff" },
  white: { "--story-bg": "#ffffff", "--story-fg": "#111114", "--story-muted": "#5c5b57", "--key": "#006fa8" },
  paper: { "--story-bg": "#f4f2ee", "--story-fg": "#111114", "--story-muted": "#5c5b57", "--key": "#006fa8" },
  ink: { "--story-bg": "#111114", "--story-fg": "#ede9e2", "--story-muted": "#a3a09a", "--key": "#33baff" },
};

/**
 * /v6: the story with a different scroll device in every chapter, so the
 * next screen is never the same shape as the last. Built on GSAP
 * ScrollTrigger. The page colour changes to each chapter's colour as it
 * takes over the screen.
 */
export function Story6() {
  const root = useRef<HTMLDivElement>(null);
  const sound = useRef<FilmSound | null>(null);
  const [soundOn, setSoundOn] = useState(false);

  const toggleSound = () => {
    sound.current ??= new FilmSound();
    sound.current.setOn(!soundOn);
    setSoundOn(!soundOn);
  };
  const stopSound = useCallback(() => sound.current?.stop(), []);
  const width = useWidth();

  // Runs after every chapter has built its own ScrollTriggers, so it sees the final pinned layout.
  useLayoutEffect(() => {
    const el = root.current;
    if (!el) return;
    const ctx = gsap.context(() => {
      let current: Palette | null = null;
      // `solid`: the bar along the top gets the chapter's own colour behind it, for chapters
      // whose content runs under the bar (the Design strip's stripes).
      const paint = (p: Palette, instant = false, solid = false) => {
        el.toggleAttribute("data-bar-solid", solid);
        if (p === current) return;
        const turned = current !== null;
        current = p;
        gsap.to(el, { ...palettes[p], duration: instant ? 0 : 0.6, ease: "power2.out", overwrite: true });
        if (turned) sound.current?.flip(false);
      };
      // A section can change its own colour while it has the screen (the opening turns from ink
      // to blue), so the colour is read from the section each time, not fixed when this is built.
      let active: HTMLElement | null = null;
      const paintFrom = (section: HTMLElement, instant = false) =>
        paint(section.dataset.palette as Palette, instant, section.dataset.bar === "solid");
      const first = el.querySelector<HTMLElement>("[data-palette]");
      if (first) paintFrom(first, true);
      el.querySelectorAll<HTMLElement>("[data-palette]").forEach((section) => {
        // A pinned chapter lives inside its pin spacer, which spans the whole pinned stretch.
        const spacer = section.parentElement?.classList.contains("pin-spacer") ? section.parentElement : section;
        ScrollTrigger.create({
          trigger: spacer,
          start: "top 32px", // the middle of the bar, where its text sits
          end: "bottom 32px",
          onToggle: (self) => {
            if (!self.isActive) return;
            active = section;
            paintFrom(section);
          },
        });
      });
      const repaint = (e: Event) => {
        if (active && e.target === active) paintFrom(active);
      };
      el.addEventListener("s6:palette", repaint);
      return () => el.removeEventListener("s6:palette", repaint);
    }, el);
    ScrollTrigger.refresh();
    void document.fonts?.ready.then(() => ScrollTrigger.refresh());
    return () => ctx.revert();
    // Rebuilt after a resize too, since the chapters' pin spacers are new elements then.
  }, [width]);

  return (
    <div
      ref={root}
      className="story6 relative isolate min-h-dvh overflow-x-clip bg-[var(--story-bg)] text-[var(--story-fg)]"
      style={palettes.ink as CSSProperties}
    >
      <StoryBar sound={{ on: soundOn, toggle: toggleSound }} />
      <main>
        <Intro />
        <Design />
        <StrategicMotion />
        <TwoSides />
        <Errors />
        <Hood />
        <Claude />
        <Ending onLeave={stopSound} />
      </main>
    </div>
  );
}
