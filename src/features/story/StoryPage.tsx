"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { FilmSound } from "@/features/film/sound";
import { cn } from "@/lib/cn";
import { APP_URL, FIGMA_URL, bookChapters, chapters, finale, opening, type Chapter, type Palette, type SceneId } from "./content";
import { BrowserFrame, Scaled } from "./Device";
import {
  AiCallsScene,
  AiCriticsScene,
  AiTeamScene,
  DataScene,
  MotionDropScene,
  MotionRollbackScene,
  MotionShakeScene,
  MotionTokensScene,
  RaceScene,
  StackScene,
  ThemesScene,
  TokensScene,
  TypeScene,
  usePhases,
} from "./panels";
import { BoardScene, DragScene, GapsScene, RequestsPhone, RequestsScene, RulesScene, SystemScene } from "./scenes";

/** The data model from Figma, drawn in from the left: the part of /v4 worth keeping. */
function ErdScene() {
  return (
    <div className="flex h-full flex-col justify-center gap-6 px-12">
      <p className="font-display text-24 tracking-[-0.02em]">
        <span className="font-bold">ParimShift</span> <span className="font-light">data model</span>
      </p>
      {/* eslint-disable-next-line @next/next/no-img-element -- the core of the data model frame from Figma */}
      <img src="/story/datamodel-core.png" alt="" width={1090} className="film-wipe block h-auto w-full" draggable={false} />
      <p className="text-16 text-muted">
        From the Figma file. The full model has nine tables; these are the three a drop writes to.
      </p>
    </div>
  );
}

const palettes: Record<Palette, CSSProperties> = {
  blue: {
    "--story-bg": "var(--blue-600)",
    "--story-fg": "var(--white)",
    "--story-muted": "rgb(255 255 255 / 0.84)",
  } as CSSProperties,
  white: { "--story-bg": "var(--white)", "--story-fg": "var(--ink)", "--story-muted": "var(--stone-700)" } as CSSProperties,
  paper: { "--story-bg": "var(--paper)", "--story-fg": "var(--ink)", "--story-muted": "var(--stone-700)" } as CSSProperties,
  ink: { "--story-bg": "var(--ink)", "--story-fg": "var(--ink-text)", "--story-muted": "var(--ink-muted)" } as CSSProperties,
};

type Section = { palette: Palette; steps: number };

/** The opening, the chapters, then the finale. Each entry is one section on the page. */
function sectionsOf(list: Chapter[]): Section[] {
  return [
    { palette: "blue", steps: 1 },
    ...list.map((c) => ({ palette: c.palette, steps: c.steps.length })),
    { palette: "ink", steps: 1 },
  ];
}

/** /v3 tells `chapters`; /v5 tells `bookChapters`. */
const STORIES = {
  plain: { chapters, sections: sectionsOf(chapters) },
  book: { chapters: bookChapters, sections: sectionsOf(bookChapters) },
};

/** How far you scroll for one step, in vh. */
const STEP_VH = 85;

/**
 * Tracks which section is on screen and which step of it the reader is on.
 * Only whole numbers go in state, so scrolling re-renders only when a step
 * or the section changes.
 */
function useScrollStory(sections: Section[]) {
  const refs = useRef<(HTMLElement | null)[]>([]);
  const [active, setActive] = useState(0);
  const [steps, setSteps] = useState<number[]>(() => sections.map(() => 0));

  useEffect(() => {
    let frame = 0;
    const update = () => {
      frame = 0;
      const vh = window.innerHeight;
      let current = 0;
      const next = refs.current.map((el, i) => {
        if (!el) return 0;
        const rect = el.getBoundingClientRect();
        if (rect.top <= vh * 0.5) current = i;
        const travel = rect.height - vh;
        const p = travel > 0 ? Math.min(1, Math.max(0, -rect.top / travel)) : rect.top <= 0 ? 1 : 0;
        return Math.min(sections[i].steps - 1, Math.floor(p * sections[i].steps));
      });
      setActive((a) => (a === current ? a : current));
      setSteps((s) => (s.every((v, i) => v === next[i]) ? s : next));
    };
    const schedule = () => {
      if (!frame) frame = requestAnimationFrame(update);
    };
    schedule();
    window.addEventListener("scroll", schedule, { passive: true });
    window.addEventListener("resize", schedule);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("scroll", schedule);
      window.removeEventListener("resize", schedule);
    };
  }, [sections]);

  return { refs, active, steps };
}

/** Length of a page turn between steps. Matches the film-turn keyframes in film.css. */
const TURN_MS = 950;
/** Seconds on the last screen before ParimShift opens by itself. */
const COUNTDOWN = 6;

/**
 * `book` (used by /v5): inside a chapter, each step turns over like a book
 * page, with a paper sound when sound is on, and ParimShift opens by itself
 * at the end. Without it this is /v3, unchanged.
 */
export function StoryPage({ book = false }: { book?: boolean }) {
  const { chapters, sections } = book ? STORIES.book : STORIES.plain;
  const { refs, active, steps } = useScrollStory(sections);
  const sound = useRef<FilmSound | null>(null);
  const [soundOn, setSoundOn] = useState(false);
  const toggleSound = () => {
    sound.current ??= new FilmSound();
    sound.current.setOn(!soundOn);
    setSoundOn(!soundOn);
  };
  const flip = useCallback((back: boolean) => sound.current?.flip(back), []);
  // Stable, so the countdown on the last screen isn't restarted by an unrelated re-render.
  const stopSound = useCallback(() => sound.current?.stop(), []);
  const register = (i: number) => (el: HTMLElement | null) => {
    refs.current[i] = el;
  };

  return (
    <div
      className="story relative isolate min-h-dvh bg-[var(--story-bg)] text-[var(--story-fg)] transition-[background-color,color] duration-[700ms] ease-standard"
      style={palettes[sections[active].palette]}
    >
      <StoryBar sound={book ? { on: soundOn, toggle: toggleSound } : undefined} />
      <main>
        <Opening ref={register(0)} />
        {chapters.map((chapter, i) => (
          <ChapterSection
            key={chapter.id}
            ref={register(i + 1)}
            chapter={chapter}
            step={steps[i + 1]}
            on={active === i + 1}
            reached={active >= i + 1}
            onTurn={book ? flip : undefined}
          />
        ))}
        <Finale ref={register(sections.length - 1)} auto={book && active === sections.length - 1} onLeave={stopSound} />
      </main>
    </div>
  );
}

/* ---------- The bar along the top ---------- */

const pill =
  "inline-flex h-9 items-center rounded-full px-4 text-14 font-medium transition-[background-color,color,opacity,border-color] duration-base focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--story-fg)]";
const outline = "border border-[color-mix(in_srgb,var(--story-fg)_35%,transparent)] hover:border-[var(--story-fg)]";

function StoryBar({ sound }: { sound?: { on: boolean; toggle: () => void } }) {
  return (
    <header className="fixed inset-x-0 top-0 z-30 flex h-16 items-center justify-between px-5 md:px-8">
      <Link
        href="/v3"
        className="font-display text-20 leading-7 tracking-[-0.02em] focus-visible:outline-2 focus-visible:outline-offset-2"
      >
        <span className="font-bold">Parim</span>
        <span className="font-light">Shift</span>
      </Link>
      <nav aria-label="Main" className="flex items-center gap-2">
        {sound ? (
          <button type="button" onClick={sound.toggle} aria-pressed={sound.on} className={cn(pill, outline)}>
            {sound.on ? "Sound on" : "Turn on sound"}
          </button>
        ) : null}
        <a href={FIGMA_URL} target="_blank" rel="noreferrer" className={cn(pill, outline, "hidden sm:inline-flex")}>
          Figma
        </a>
        <Link href={APP_URL} className={cn(pill, "bg-[var(--story-fg)] text-[var(--story-bg)] hover:opacity-85")}>
          Open the app
        </Link>
      </nav>
    </header>
  );
}

/* ---------- The opening: plays on its own ---------- */

function Opening({ ref }: { ref: (el: HTMLElement | null) => void }) {
  return (
    <section ref={ref} aria-labelledby="story-opening" className="story-snap relative h-dvh overflow-hidden">
      <h1 id="story-opening" className="sr-only">
        {opening.hello.join(" ")} {opening.why.join(" ")} {opening.name.join("")}.
      </h1>
      <div aria-hidden="true" className="absolute inset-0 grid items-center px-5 md:px-8 lg:px-16">
        <p
          className="story-say font-display text-[clamp(3.25rem,9vw,8.5rem)] leading-[0.98] tracking-[-0.045em] [grid-area:1/1]"
          style={{ animationDelay: "200ms" }}
        >
          <span className="block font-bold">{opening.hello[0]}</span>
          <span className="block font-light">{opening.hello[1]}</span>
        </p>
        <p
          className="story-say font-display text-[clamp(2.25rem,5.6vw,5.5rem)] leading-[1.02] tracking-[-0.04em] [grid-area:1/1]"
          style={{ animationDelay: "2700ms" }}
        >
          <span className="block font-bold">{opening.why[0]}</span>
          <span className="block font-light">{opening.why[1]}</span>
        </p>
        <div className="flex flex-col self-start pt-28 [grid-area:1/1] lg:max-w-[42%] lg:self-center lg:pt-0">
          <p
            className="story-rise font-display text-[clamp(3.5rem,8vw,8rem)] leading-none tracking-[-0.05em]"
            style={{ animationDelay: "5200ms" }}
          >
            <span className="font-bold">{opening.name[0]}</span>
            <span className="font-light">{opening.name[1]}</span>
          </p>
          <p
            className="story-rise mt-6 max-w-sm text-16 leading-6 text-[var(--story-muted)] md:text-[1.125rem] md:leading-7"
            style={{ animationDelay: "5700ms" }}
          >
            {opening.under}
          </p>
          <ScrollCue delay={6300} />
        </div>
      </div>
      <Montage />
    </section>
  );
}

/** The product, thrown on the table: three screens that fly in and drift. */
function Montage() {
  const shadow = { boxShadow: "0 30px 80px -20px rgb(0 0 0 / 0.45)" };
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none absolute right-[-6%] bottom-[-8%] h-[52%] w-[112%] sm:w-[90%] lg:top-[14%] lg:right-[-4%] lg:bottom-auto lg:h-[76%] lg:w-[58%]"
    >
      <div className="story-fly absolute top-[2%] left-[2%] w-[64%] rotate-[-5deg]" style={{ animationDelay: "5300ms" }}>
        <div className="story-float" style={{ animationDelay: "0ms" }}>
          <BrowserFrame path="/schedule" width={1040} height={660} className="opacity-95">
            <GapsScene step={1} />
          </BrowserFrame>
        </div>
      </div>
      <div
        className="story-fly absolute top-[26%] left-[22%] w-[74%] rotate-[2deg]"
        style={{ animationDelay: "5500ms", ...shadow }}
      >
        <div className="story-float" style={{ animationDelay: "1200ms" }}>
          <BrowserFrame path="/schedule" width={1040} height={660}>
            <BoardScene bare />
          </BrowserFrame>
        </div>
      </div>
      <div
        className="story-fly absolute top-[8%] right-[4%] w-[20%] rotate-[6deg]"
        data-theme="light"
        style={{ animationDelay: "5750ms", color: "var(--text-primary)" }}
      >
        <div className="story-float" style={{ animationDelay: "600ms" }}>
          <Scaled width={300} height={600} className="overflow-visible">
            <RequestsPhone step={0} />
          </Scaled>
        </div>
      </div>
    </div>
  );
}

function ScrollCue({ delay }: { delay: number }) {
  return (
    <span
      className="story-rise mt-10 hidden items-center gap-3 text-12 font-medium text-[var(--story-muted)] lg:flex"
      style={{ animationDelay: `${delay}ms` }}
    >
      <span
        aria-hidden="true"
        className="relative h-10 w-px overflow-hidden bg-[color-mix(in_srgb,var(--story-fg)_30%,transparent)]"
      >
        <span className="story-cue absolute inset-x-0 top-0 h-4 bg-[var(--story-fg)]" />
      </span>
      Scroll
    </span>
  );
}

/* ---------- A chapter: holds still while you step through it ---------- */

function ChapterSection({
  ref,
  chapter,
  step,
  on,
  reached,
  onTurn,
}: {
  ref: (el: HTMLElement | null) => void;
  chapter: Chapter;
  step: number;
  /** Set in book mode: steps turn like pages, and this plays the sound. */
  onTurn?: (back: boolean) => void;
  /** The chapter is the one on screen. Scenes only play then. */
  on: boolean;
  /** The reader has got this far. The words rise in once and stay. */
  reached: boolean;
}) {
  const headingId = `story-${chapter.id}`;
  const n = chapter.steps.length;
  const enter = cn(
    "transition-[opacity,translate] duration-[800ms] ease-enter",
    reached ? "translate-y-0 opacity-100" : "translate-y-6 opacity-0",
  );
  const current = chapter.steps[step];
  const book = Boolean(onTurn);

  // Book mode remembers the page being turned away, so it can stay on screen while it turns.
  const [leaf, setLeaf] = useState<{ step: number; from: number | null; back: boolean; turns: number }>({
    step,
    from: null,
    back: false,
    turns: 0,
  });
  if (leaf.step !== step) {
    setLeaf(
      book && on
        ? { step, from: leaf.step, back: step < leaf.step, turns: leaf.turns + 1 }
        : { step, from: null, back: false, turns: leaf.turns },
    );
  }
  useEffect(() => {
    if (!leaf.turns || leaf.from === null) return;
    onTurn?.(leaf.back);
    const t = window.setTimeout(() => setLeaf((l) => ({ ...l, from: null })), TURN_MS);
    return () => window.clearTimeout(t);
    // Only a new turn should play the sound.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [leaf.turns]);

  return (
    <section ref={ref} aria-labelledby={headingId} className="relative" style={{ height: `${n * STEP_VH + 100}vh` }}>
      {/* One snap point per step, so a flick of the wheel lands on the next one. */}
      {chapter.steps.map((_, i) => (
        <span
          key={i}
          aria-hidden="true"
          className="story-snap absolute inset-x-0 h-px"
          style={{ top: `${(i + 0.5) * STEP_VH}vh` }}
        />
      ))}
      <div className="sticky top-0 flex h-dvh flex-col justify-center gap-5 px-5 pt-16 pb-6 md:px-8 lg:grid lg:grid-cols-[minmax(0,1fr)_minmax(0,min(54vw,800px))_minmax(0,0.9fr)] lg:items-center lg:gap-10 lg:pt-0 lg:pb-0">
        <div id={headingId} className={cn("max-w-md", enter)}>
          <h2 className="font-display text-32 leading-9 tracking-[-0.03em] md:text-[2.75rem] md:leading-[3rem] xl:text-[3.5rem] xl:leading-[3.5rem]">
            <span className="font-bold">{chapter.heavy}</span> <span className="font-light">{chapter.light}</span>
          </h2>
        </div>

        <div className="w-full">
          {book ? (
            <Leaves chapter={chapter} leaf={leaf} on={on} />
          ) : (
            <div key={on ? step : "idle"} className="story-scene-in">
              <Visual chapter={chapter} step={current} on={on} />
            </div>
          )}
        </div>

        <div className={cn("flex max-w-sm flex-col delay-150", enter)}>
          <Progress n={n} step={step} />
          <div className="mt-5 grid">
            {chapter.steps.map((s, i) => (
              <p
                key={s.scene}
                aria-hidden={i !== step}
                className={cn(
                  "text-16 leading-6 [grid-area:1/1] md:text-20 md:leading-7",
                  "transition-[opacity,translate] duration-[550ms] ease-enter",
                  i === step ? "translate-y-0 opacity-100" : i < step ? "-translate-y-5 opacity-0" : "translate-y-5 opacity-0",
                )}
              >
                {s.line}
              </p>
            ))}
          </div>
          {chapter.link ? <PillLink href={chapter.link.href}>{chapter.link.label}</PillLink> : null}
        </div>
      </div>
    </section>
  );
}

/**
 * The pages of a chapter, as a little book. Turning forward, the old page
 * lifts off its left edge and swings away over the new one; turning back,
 * the earlier page swings in over the current one. Each page is keyed by its
 * step, so the one being turned keeps playing while it moves.
 */
function Leaves({
  chapter,
  leaf,
  on,
}: {
  chapter: Chapter;
  leaf: { step: number; from: number | null; back: boolean };
  on: boolean;
}) {
  const layers: { step: number; cls: string }[] =
    leaf.from === null
      ? [{ step: leaf.step, cls: "" }]
      : leaf.back
        ? [
            { step: leaf.from, cls: "" },
            { step: leaf.step, cls: "film-turn-in absolute inset-0" },
          ]
        : [
            { step: leaf.step, cls: "film-under" },
            { step: leaf.from, cls: "film-turn-out absolute inset-0" },
          ];
  return (
    <div className="film-stage relative">
      {layers.map((l) => (
        <div key={`leaf-${l.step}`} className={cn("film-page relative rounded-[20px]", l.cls)}>
          <Visual chapter={chapter} step={chapter.steps[l.step]} on={on} />
        </div>
      ))}
    </div>
  );
}

/** "2 of 4" and a bar per step. Big enough to notice that something moved on. */
function Progress({ n, step }: { n: number; step: number }) {
  return (
    <div className="flex items-center gap-3">
      <span className="flex gap-1.5" aria-hidden="true">
        {Array.from({ length: n }, (_, i) => (
          <span
            key={i}
            className={cn(
              "h-1.5 rounded-full bg-[var(--story-fg)] transition-[width,opacity] duration-slow ease-standard",
              i === step ? "w-10 opacity-100" : i < step ? "w-4 opacity-60" : "w-4 opacity-20",
            )}
          />
        ))}
      </span>
      <span className="text-14 font-medium text-[var(--story-muted)] tabular">
        {step + 1} of {n}
      </span>
    </div>
  );
}

function PillLink({ href, children }: { href: string; children: ReactNode }) {
  const className = cn(pill, outline, "mt-6 self-start");
  return href.startsWith("http") ? (
    <a href={href} target="_blank" rel="noreferrer" className={className}>
      {children}
    </a>
  ) : (
    <Link href={href} className={className}>
      {children}
    </Link>
  );
}

const W = 1040;
const H = 660;

/** A plain panel for everything that isn't a product screen. */
function Panel({ theme, children }: { theme: "light" | "dark"; children: ReactNode }) {
  return (
    <div
      data-theme={theme}
      aria-hidden="true"
      inert
      className={cn(
        "overflow-hidden rounded-[20px] bg-canvas text-ink select-none",
        theme === "dark" && "bg-raised ring-1 ring-[rgb(255_255_255/0.18)]",
      )}
      style={{ boxShadow: "0 24px 64px -16px rgb(0 0 0 / 0.3)" }}
    >
      <Scaled width={W} height={H}>
        {children}
      </Scaled>
    </div>
  );
}

function Visual({ chapter, step, on }: { chapter: Chapter; step: Chapter["steps"][number]; on: boolean }) {
  const scene = step.scene;
  if ((step.frame ?? chapter.frame) === "browser") {
    const path = scene === "requests" ? "/requests" : "/schedule";
    const dark = scene === "rules" || scene === "rules-refuse" || scene === "rules-override";
    const frame = (
      <BrowserFrame path={path} theme={dark ? "dark" : "light"} width={W} height={H}>
        {on ? <ProductScene scene={scene} /> : <ProductScene scene={scene} still />}
      </BrowserFrame>
    );
    if (scene !== "requests") return frame;
    return <RequestsPair still={!on} />;
  }
  return <Panel theme={chapter.palette === "ink" ? "dark" : "light"}>{on ? <PanelScene scene={scene} /> : null}</Panel>;
}

/** Product scenes play their own three beats once they're on screen. */
function ProductScene({ scene, still = false }: { scene: SceneId; still?: boolean }) {
  const played = usePhases(3, 1100);
  const phase = still ? 0 : played;
  switch (scene) {
    case "board-calm":
      return <BoardScene bare />;
    case "board-places":
      return <BoardScene bare focus="places" />;
    case "board-gaps":
      return <BoardScene bare focus="gaps" />;
    case "gaps":
      return <GapsScene step={Math.min(phase, 1)} />;
    case "drag":
      return <DragScene step={phase} />;
    case "rules":
      return <RulesScene step={phase} />;
    case "rules-refuse":
      return <RulesScene step={Math.min(phase, 1)} />;
    case "rules-override":
      return <RulesScene step={still ? 0 : 2} />;
    default:
      return null;
  }
}

/**
 * A worker asking for a shift, played like a screen recording: a finger taps
 * Request on the phone, the request lands in the manager's list, a pointer
 * clicks Approve, and both screens show the result.
 */
function RequestsPair({ still }: { still: boolean }) {
  const played = usePhases(7, 950);
  const beat = still ? 0 : played;
  const phone = beat >= 6 ? 2 : beat >= 3 ? 1 : 0;
  const board = beat >= 6 ? 2 : beat >= 4 ? 1 : 0;
  const finger = beat === 1 ? "hover" : beat === 2 ? "tap" : "off";
  const pointer = beat === 5 ? "press" : beat >= 4 && beat < 6 ? "hover" : "off";
  return (
    <div className="relative pl-[16%]">
      <BrowserFrame path="/requests" width={W} height={H}>
        <RequestsScene step={board} pointer={pointer} />
      </BrowserFrame>
      <div
        aria-hidden="true"
        inert
        data-theme="light"
        className="absolute top-1/2 left-0 w-[24%] -translate-y-[44%] drop-shadow-2xl"
        style={{ color: "var(--text-primary)" }}
      >
        <Scaled width={300} height={600} className="overflow-visible">
          <RequestsPhone step={phone} finger={finger} />
        </Scaled>
      </div>
    </div>
  );
}

function ComponentsScene() {
  const phase = usePhases(2, 300);
  return (
    <div className="h-full" data-quiet-covered>
      <SystemScene open={phase === 1} />
    </div>
  );
}

function PanelScene({ scene }: { scene: SceneId }) {
  switch (scene) {
    case "type":
      return <TypeScene />;
    case "tokens":
      return <TokensScene />;
    case "themes":
      return <ThemesScene />;
    case "components":
      return <ComponentsScene />;
    case "motion-drop":
      return <MotionDropScene />;
    case "motion-rollback":
      return <MotionRollbackScene />;
    case "motion-shake":
      return <MotionShakeScene />;
    case "motion-tokens":
      return <MotionTokensScene />;
    case "data":
      return <DataScene />;
    case "erd":
      return <ErdScene />;
    case "race":
      return <RaceScene />;
    case "stack":
      return <StackScene />;
    case "ai-team":
      return <AiTeamScene />;
    case "ai-critics":
      return <AiCriticsScene />;
    case "ai-calls":
      return <AiCallsScene />;
    default:
      return null;
  }
}

/* ---------- Finale: straight into the product ---------- */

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
      <span className="relative text-16 tabular">{left}</span>
    </span>
  );
}

function Finale({ ref, auto = false, onLeave }: { ref: (el: HTMLElement | null) => void; auto?: boolean; onLeave?: () => void }) {
  const router = useRouter();
  const [left, setLeft] = useState<number | null>(null);
  const [stayed, setStayed] = useState(false);
  // Book mode: once the reader reaches the end, count down and open ParimShift, unless they stay.
  useEffect(() => {
    if (!auto || stayed) return;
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
  }, [auto, stayed, router, onLeave]);
  const counting = auto && !stayed && left !== null;
  return (
    <section
      ref={ref}
      aria-labelledby="story-finale"
      className="story-snap flex min-h-dvh flex-col justify-center px-5 pt-24 pb-10 md:px-8"
    >
      <div className="grid items-center gap-12 lg:grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)]">
        <div>
          <h2
            id="story-finale"
            className="font-display text-48 leading-[3.125rem] tracking-[-0.04em] md:text-[5rem] md:leading-[5rem]"
          >
            <span className="font-bold">{finale.heavy}</span>
            <br />
            <span className="font-light">{finale.light}</span>
          </h2>
          <p className="mt-6 max-w-md text-16 leading-6 text-[var(--story-muted)] md:text-20 md:leading-7">{finale.line}</p>
          <Link
            href={APP_URL}
            className="group mt-10 inline-flex h-16 items-center gap-4 rounded-full bg-[var(--blue-600)] pr-6 pl-8 text-20 font-semibold text-[var(--white)] transition-[background-color] duration-base hover:bg-[var(--blue-700)] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[var(--blue-400)]"
          >
            {finale.cta}
            {counting ? (
              <CountdownRing left={Math.max(0, left)} total={COUNTDOWN} />
            ) : (
              <span aria-hidden="true" className="transition-transform duration-base ease-standard group-hover:translate-x-1.5">
                →
              </span>
            )}
          </Link>
          {counting ? (
            <p aria-live="polite" className="mt-4 flex items-center gap-4 text-16 text-[var(--story-muted)]">
              Opening ParimShift in {Math.max(0, left)}.
              <button
                type="button"
                onClick={() => setStayed(true)}
                className="h-10 rounded-full border border-[color-mix(in_srgb,var(--story-fg)_35%,transparent)] px-5 text-14 font-medium text-[var(--story-fg)] hover:border-[var(--story-fg)]"
              >
                Stay here
              </button>
            </p>
          ) : null}
        </div>
        <Link
          href={APP_URL}
          tabIndex={-1}
          aria-hidden="true"
          className="block transition-[translate] duration-slow ease-standard hover:-translate-y-2"
        >
          <BrowserFrame path="/schedule" width={W} height={H}>
            <BoardScene bare />
          </BrowserFrame>
        </Link>
      </div>
      <nav aria-label="More" className="mt-16 flex flex-wrap gap-x-8 gap-y-3 border-t border-[var(--ink-hairline)] pt-6 text-14">
        {finale.links.map((l) =>
          l.href.startsWith("http") ? (
            <a
              key={l.label}
              href={l.href}
              target="_blank"
              rel="noreferrer"
              className="text-[var(--story-muted)] underline-offset-4 hover:text-[var(--story-fg)] hover:underline"
            >
              {l.label}
            </a>
          ) : (
            <Link
              key={l.label}
              href={l.href}
              className="text-[var(--story-muted)] underline-offset-4 hover:text-[var(--story-fg)] hover:underline"
            >
              {l.label}
            </Link>
          ),
        )}
        <span className="ml-auto text-[var(--story-muted)]">By Gbemisola Oladetoun, for Parim</span>
      </nav>
    </section>
  );
}
