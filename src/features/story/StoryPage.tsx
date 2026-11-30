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
  ErdTogetherScene,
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

/** `cover`: slides over the section before, so its colour takes over only once it has nearly covered it. */
/** `tail`: one extra screen at the end for the next section to slide over; not part of its steps. */
type Section = { palette: Palette; steps: number; cover?: boolean; tail?: boolean };

/** The opening, the chapters, then the finale. Each entry is one section on the page. */
function sectionsOf(list: Chapter[], book: boolean): Section[] {
  return [
    { palette: "blue", steps: 1 },
    ...(book ? [{ palette: "white" as const, steps: 1 }] : []),
    ...list.map((c, i) => ({
      palette: c.palette,
      steps: c.steps.length,
      cover: book && c.palette === "ink",
      tail: book && (list[i + 1]?.palette ?? "ink") === "ink",
    })),
    { palette: "ink", steps: 1, cover: book },
  ];
}

/** /v3 tells `chapters`; /v5 tells `bookChapters`. */
const STORIES = {
  plain: { chapters, sections: sectionsOf(chapters, false), first: 1 },
  book: { chapters: bookChapters, sections: sectionsOf(bookChapters, true), first: 2 },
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
        if (rect.top <= vh * (sections[i].cover ? 0.08 : 0.5)) current = i;
        const travel = rect.height - vh - (sections[i].tail ? vh : 0);
        const p = travel > 0 ? Math.min(1, Math.max(0, -rect.top / travel)) : rect.top <= 0 ? 1 : 0;
        // Effects that follow the scroll exactly (the growing screen, the filling sentence) read --p.
        el.style.setProperty("--p", p.toFixed(4));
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
  const { chapters, sections, first } = book ? STORIES.book : STORIES.plain;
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
        <Opening ref={register(0)} grow={book} />
        {book ? <IntroFill ref={register(1)} /> : null}
        {chapters.map((chapter, i) => (
          <ChapterSection
            key={chapter.id}
            ref={register(i + first)}
            chapter={chapter}
            step={steps[i + first]}
            on={active === i + first}
            reached={active >= i + first}
            cover={book && chapter.palette === "ink"}
            tail={book && (chapters[i + 1]?.palette ?? "ink") === "ink"}
            onTurn={book ? flip : undefined}
          />
        ))}
        <Finale
          ref={register(sections.length - 1)}
          cover={book}
          auto={book && active === sections.length - 1}
          onLeave={stopSound}
        />
      </main>
    </div>
  );
}

/* ---------- The bar along the top ---------- */

const pill =
  "inline-flex h-9 items-center rounded-full px-4 text-14 font-medium transition-[background-color,color,opacity,border-color] duration-base focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--story-fg)]";
const outline = "border border-[color-mix(in_srgb,var(--story-fg)_35%,transparent)] hover:border-[var(--story-fg)]";

export function StoryBar({ sound }: { sound?: { on: boolean; toggle: () => void } }) {
  return (
    <header className="fixed inset-x-0 top-0 z-30 flex h-16 items-center justify-between px-5 md:px-8">
      <Link
        href="/story"
        className="font-display text-20 leading-7 tracking-[-0.02em] focus-visible:outline-2 focus-visible:outline-offset-2"
      >
        <span className="font-bold">Parim</span>
        <span className="font-light">Shift</span>
      </Link>
      <nav aria-label="Main" className="flex items-center gap-2">
        {sound ? (
          <button type="button" onClick={sound.toggle} aria-pressed={sound.on} className={cn(pill, outline)}>
            {sound.on ? (
              "Sound on"
            ) : (
              <>
                <span className="sm:hidden">Sound</span>
                <span className="hidden sm:inline">Turn on sound</span>
              </>
            )}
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

/**
 * `grow` (/v5): the opening holds for one more screen of scrolling, and as
 * you scroll the words and the scattered screens fade while one board rises
 * from below and widens until it nearly fills the screen.
 */
function Opening({ ref, grow = false }: { ref: (el: HTMLElement | null) => void; grow?: boolean }) {
  if (grow) {
    return (
      <section ref={ref} aria-labelledby="story-opening" className="story-snap relative h-[200vh]">
        <div className="sticky top-0 h-dvh overflow-hidden">
          <div className="absolute inset-0" style={{ opacity: "clamp(0, calc(1 - var(--p, 0) * 2.2), 1)" }}>
            <OpeningWords />
            <Montage />
          </div>
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-0 bottom-[4vh] mx-auto w-[min(92vw,1240px)] origin-bottom"
            style={{
              opacity: "clamp(0, calc(var(--p, 0) * 4 - 0.2), 1)",
              transform: "translateY(calc((1 - var(--p, 0)) * 55vh)) scale(calc(0.55 + var(--p, 0) * 0.45))",
            }}
          >
            <div style={{ boxShadow: "0 40px 120px -30px rgb(0 0 0 / 0.5)" }} className="rounded-[14px]">
              <BrowserFrame path="/schedule" width={W} height={H}>
                <BoardScene bare />
              </BrowserFrame>
            </div>
          </div>
        </div>
      </section>
    );
  }
  return (
    <section ref={ref} aria-labelledby="story-opening" className="story-snap relative h-dvh overflow-hidden">
      <OpeningWords />
      <Montage />
    </section>
  );
}

function OpeningWords() {
  return (
    <>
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
    </>
  );
}

const fill: { text: string; img?: string }[] =
  "I went through Parim's event module and how your customers talk about staffing a race day, then built a slice of it: the board, the design system and the data underneath."
    .split(" ")
    .map((text) => ({
      text,
      img:
        text === "board,"
          ? "/story/cards-light.png"
          : text === "system"
            ? "/story/colour.png"
            : text === "data"
              ? "/story/datamodel-core.png"
              : undefined,
    }));

/**
 * /v5 only. One sentence that fills in word by word as you scroll, with
 * small pictures of the work sitting between the words. The reader sets
 * the pace.
 */
function IntroFill({ ref }: { ref: (el: HTMLElement | null) => void }) {
  const n = fill.length;
  return (
    <section ref={ref} aria-label="What I built" className="story-snap relative h-[180vh]">
      <div className="sticky top-0 flex h-dvh items-center px-5 md:px-8 lg:px-16">
        <p className="sr-only">{fill.map((w) => w.text).join(" ")}</p>
        <p
          aria-hidden="true"
          className="max-w-[30ch] font-display text-[clamp(1.9rem,4.2vw,4.25rem)] leading-[1.12] font-light tracking-[-0.03em]"
        >
          {fill.map((w, i) => {
            const mark = w.text.match(/[:,.]$/)?.[0] ?? "";
            return (
              <span key={i}>
                <span style={{ opacity: `clamp(0.14, calc(var(--p, 0) * ${n * 1.35} - ${i}), 1)` }}>
                  {mark ? w.text.slice(0, -1) : w.text}
                  {w.img ? (
                    <>
                      {" "}
                      {/* eslint-disable-next-line @next/next/no-img-element -- a thumbnail between the words */}
                      <img
                        src={w.img}
                        alt=""
                        className="inline-block h-[0.82em] w-[1.9em] rounded-[0.18em] object-cover object-left-top align-[-0.06em] ring-1 ring-[var(--stone-200)]"
                      />
                    </>
                  ) : null}
                  {mark}
                </span>{" "}
              </span>
            );
          })}
        </p>
      </div>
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
  cover = false,
  tail = false,
}: {
  ref: (el: HTMLElement | null) => void;
  /** /v5, black chapters: slide up over the end of the chapter before, like a page laid on top. */
  cover?: boolean;
  /** /v5: one more screen at the end, for the black chapter after this one to slide over. */
  tail?: boolean;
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
    <section
      ref={ref}
      aria-labelledby={headingId}
      className={cn("relative", cover && "z-10 -mt-[100vh] rounded-t-[36px] bg-[var(--ink)] text-[var(--ink-text)]")}
      style={{
        height: `${n * STEP_VH + 100 + (tail ? 100 : 0)}vh`,
        boxShadow: cover ? "0 -30px 80px rgb(0 0 0 / 0.25)" : undefined,
        // Its own colours, so it reads right while it is still sliding in over the page before.
        ...(cover ? palettes.ink : {}),
      }}
    >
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
        <div
          id={headingId}
          className={cn(
            "max-w-md",
            book
              ? // The title comes into focus as its chapter takes over the screen.
                cn(
                  "transition-[opacity,filter,translate] duration-[900ms] ease-enter",
                  on ? "translate-y-0 opacity-100 blur-0" : "translate-y-3 opacity-40 blur-[10px]",
                )
              : enter,
          )}
        >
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
          <RequestsPhone step={phone} finger={finger} toast={false} />
        </Scaled>
      </div>
      {/* The phone's message lifts off the screen and past its edge: the real product, not a picture of it. */}
      <div
        aria-hidden="true"
        data-theme="light"
        className={cn(
          "absolute bottom-[14%] left-[-3%] w-[33%] origin-bottom-left transition-[opacity,translate,scale] duration-[600ms] ease-spring",
          phone >= 1 ? "translate-y-0 scale-100 opacity-100" : "translate-y-6 scale-90 opacity-0",
        )}
      >
        <div
          className="rounded-[12px] bg-[var(--ink)] px-[6%] py-[5%] text-[clamp(0.6rem,0.95vw,0.95rem)] leading-snug text-[var(--white)]"
          style={{ boxShadow: "0 24px 50px -12px rgb(0 0 0 / 0.5)" }}
        >
          <span className="block font-semibold">{phone >= 2 ? "Approved" : "Request sent"}</span>
          {phone >= 2 ? "You're on Bar 2 at 14:00." : "Your manager will see it."}
        </div>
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
      return <ErdTogetherScene />;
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

const events = ["race days", "festivals", "concerts", "conferences", "stadiums"];

/** /v5: one word in a fixed sentence keeps changing, highlighted in Parim blue. */
function Swap() {
  const [i, setI] = useState(0);
  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const id = window.setInterval(() => setI((n) => (n + 1) % events.length), 1700);
    return () => window.clearInterval(id);
  }, []);
  return (
    <p className="mt-6 font-display text-[clamp(1.5rem,2.6vw,2.5rem)] leading-tight font-light tracking-[-0.02em]">
      <span className="sr-only">A shift board for race days, festivals, concerts, conferences and stadiums.</span>
      <span aria-hidden="true">
        A shift board for{" "}
        <span className="relative inline-grid overflow-hidden rounded-[0.2em] bg-[var(--blue-600)] px-[0.3em] align-bottom font-bold text-[var(--white)]">
          {events.map((e, n) => (
            <span
              key={e}
              className={cn(
                "[grid-area:1/1] transition-[opacity,translate] duration-[500ms] ease-standard",
                n === i
                  ? "translate-y-0 opacity-100"
                  : n === (i + events.length - 1) % events.length
                    ? "-translate-y-full opacity-0"
                    : "translate-y-full opacity-0",
              )}
            >
              {e}
            </span>
          ))}
        </span>
        .
      </span>
    </p>
  );
}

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

export function Finale({
  ref,
  auto = false,
  cover = false,
  onLeave,
}: {
  ref: (el: HTMLElement | null) => void;
  auto?: boolean;
  /** /v5: slides up over the last chapter, like the black chapters. */
  cover?: boolean;
  onLeave?: () => void;
}) {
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
      className={cn(
        "story-snap flex min-h-dvh flex-col justify-center px-5 pt-24 pb-10 md:px-8",
        cover && "relative z-10 -mt-[100vh] rounded-t-[36px] bg-[var(--ink)] text-[var(--ink-text)]",
      )}
      style={cover ? { boxShadow: "0 -30px 80px rgb(0 0 0 / 0.25)", ...palettes.ink } : undefined}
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
          {cover ? <Swap /> : null}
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
