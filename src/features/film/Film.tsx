"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import { cn } from "@/lib/cn";
import { Gate, PageView, type EndControls } from "./pages";
import { APP_URL, COUNTDOWN, pages, plain, type Ground } from "./script";
import { FilmSound } from "./sound";

/**
 * The film. Three ways to watch it, one per route, so they can be compared:
 *
 * - "auto": plays itself, each page holding for its own time, like a video.
 *   Pause any time; arrows, wheel or a swipe still turn pages.
 * - "turn": nothing moves until the reader turns the page (wheel, swipe,
 *   arrow keys, or Next).
 * - "scroll": the page scrolls normally and every screen-height scrolled is
 *   one page turn.
 *
 * Every change of page is a page turn with a paper sound, so it never reads
 * as the screen lagging.
 */

export type Mode = "auto" | "turn" | "scroll";

/** Length of the page turn. Matches the film-turn keyframes in globals.css. */
const TURN_MS = 950;
const GATE = -1;
/** Past the last page: the film is over and ParimShift is opening. */
const OUT = pages.length;

const chromeOn: Record<Ground, string> = {
  white: "text-[var(--ink)] [--film-ground:var(--white)]",
  paper: "text-[var(--ink)] [--film-ground:var(--paper)]",
  ink: "text-[var(--ink-text)] [--film-ground:var(--ink)]",
  blue: "text-[var(--white)] [--film-ground:var(--blue-600)]",
};

export function Film({ mode }: { mode: Mode }) {
  const router = useRouter();
  const sound = useRef<FilmSound | null>(null);
  const [index, setIndex] = useState(GATE);
  const [turning, setTurning] = useState<{ from: number; back: boolean } | null>(null);
  const [paused, setPaused] = useState(false);
  const [soundOn, setSoundOn] = useState(false);
  const busy = useRef(false);
  const indexRef = useRef(GATE);
  /** The page the controls take their colours from. It changes when the turning page is edge-on. */
  const [chromeAt, setChromeAt] = useState(GATE);

  const go = useCallback(
    (next: number) => {
      const from = indexRef.current;
      const to = Math.max(GATE, Math.min(OUT, next));
      if (to === from || busy.current) return;
      if (to === GATE) return; // The gate never comes back.
      busy.current = true;
      indexRef.current = to;
      sound.current?.flip(to < from);
      setTurning({ from, back: to < from });
      setIndex(to);
      window.setTimeout(() => setChromeAt(to), TURN_MS / 2);
      window.setTimeout(() => {
        busy.current = false;
        setTurning(null);
      }, TURN_MS);
    },
    [],
  );

  const start = (withSound: boolean) => {
    sound.current ??= new FilmSound();
    if (withSound) sound.current.start();
    setSoundOn(withSound);
    go(0);
  };

  const toggleSound = () => {
    sound.current ??= new FilmSound();
    sound.current.setOn(!soundOn);
    setSoundOn(!soundOn);
  };

  /* ----- Auto: each page holds for its own time, then turns. ----- */
  useEffect(() => {
    if (mode !== "auto" || paused || index < 0 || index >= pages.length - 1) return;
    const t = window.setTimeout(() => go(index + 1), pages[index].hold + TURN_MS);
    return () => window.clearTimeout(t);
  }, [mode, paused, index, go]);

  /* ----- Keys, wheel and swipe for auto and turn. ----- */
  useEffect(() => {
    if (mode === "scroll") return;
    const step = (d: number) => {
      if (indexRef.current < 0) return;
      go(indexRef.current + d);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLElement && e.target.closest("button, a, input")) {
        if (e.key === " " || e.key === "Enter") return;
      }
      if (["ArrowRight", "ArrowDown", "PageDown", " "].includes(e.key)) {
        e.preventDefault();
        step(1);
      } else if (["ArrowLeft", "ArrowUp", "PageUp"].includes(e.key)) {
        e.preventDefault();
        step(-1);
      }
    };
    // A trackpad fires a long tail of wheel events: one turn per gesture, then wait for it to go quiet.
    let quiet = 0;
    let spent = false;
    let sum = 0;
    const onWheel = (e: WheelEvent) => {
      e.preventDefault();
      window.clearTimeout(quiet);
      quiet = window.setTimeout(() => {
        spent = false;
        sum = 0;
      }, 220);
      if (spent) return;
      sum += e.deltaY;
      if (Math.abs(sum) > 30) {
        spent = true;
        step(sum > 0 ? 1 : -1);
      }
    };
    let touchY: number | null = null;
    let touchX: number | null = null;
    const onTouchStart = (e: TouchEvent) => {
      touchY = e.touches[0].clientY;
      touchX = e.touches[0].clientX;
    };
    const onTouchEnd = (e: TouchEvent) => {
      if (touchY === null || touchX === null) return;
      const dy = touchY - e.changedTouches[0].clientY;
      const dx = touchX - e.changedTouches[0].clientX;
      const d = Math.abs(dy) > Math.abs(dx) ? dy : dx;
      if (Math.abs(d) > 40) step(d > 0 ? 1 : -1);
      touchY = touchX = null;
    };
    window.addEventListener("keydown", onKey);
    window.addEventListener("wheel", onWheel, { passive: false });
    window.addEventListener("touchstart", onTouchStart, { passive: true });
    window.addEventListener("touchend", onTouchEnd, { passive: true });
    return () => {
      window.removeEventListener("keydown", onKey);
      window.removeEventListener("wheel", onWheel);
      window.removeEventListener("touchstart", onTouchStart);
      window.removeEventListener("touchend", onTouchEnd);
      window.clearTimeout(quiet);
    };
  }, [mode, go]);

  /* ----- Scroll: one screen of scrolling is one page. ----- */
  useEffect(() => {
    if (mode !== "scroll") return;
    const html = document.documentElement;
    html.classList.add("film-scroll");
    let frame = 0;
    const onScroll = () => {
      if (frame) return;
      frame = requestAnimationFrame(() => {
        frame = 0;
        if (indexRef.current < 0) return;
        const page = Math.round(window.scrollY / window.innerHeight);
        const target = Math.min(pages.length - 1, page);
        if (target !== indexRef.current) go(target);
      });
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      html.classList.remove("film-scroll");
      window.removeEventListener("scroll", onScroll);
      cancelAnimationFrame(frame);
    };
  }, [mode, go]);

  /* A page turn may be refused while another one is playing; in scroll mode, catch up once it lands. */
  useEffect(() => {
    if (mode !== "scroll" || turning || index < 0 || index >= OUT) return;
    const page = Math.min(pages.length - 1, Math.round(window.scrollY / window.innerHeight));
    if (page !== index) go(page);
  }, [mode, turning, index, go]);

  /* No page scroll behind the film in auto and turn, and none in scroll until it starts. */
  const started = index >= 0;
  useEffect(() => {
    if (mode === "scroll" && started) return;
    document.documentElement.classList.add("film-lock");
    return () => document.documentElement.classList.remove("film-lock");
  }, [mode, started]);

  /* ----- The end: a countdown, then ParimShift opens. ----- */
  const [left, setLeft] = useState<number | null>(null);
  const [stayed, setStayed] = useState(false);
  const onLast = index === pages.length - 1;

  const open = useCallback(() => {
    sound.current?.stop();
    go(OUT);
    window.setTimeout(() => router.push(APP_URL), TURN_MS - 100);
  }, [go, router]);

  useEffect(() => {
    if (!onLast || stayed || paused) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let remaining = COUNTDOWN;
    const kick = window.setTimeout(() => setLeft(remaining), 0);
    const id = window.setInterval(() => {
      if (document.hidden) return;
      remaining -= 1;
      setLeft(remaining);
      sound.current?.tick();
      if (remaining <= 0) {
        window.clearInterval(id);
        open();
      }
    }, 1000);
    return () => {
      window.clearTimeout(kick);
      window.clearInterval(id);
    };
  }, [onLast, stayed, paused, open]);

  const end: EndControls = {
    countdown: onLast && !stayed && left !== null ? { left: Math.max(0, left), total: COUNTDOWN } : null,
    stayed,
    onOpen: open,
    onStay: () => setStayed(true),
  };

  /* ----- Drawing the pages. ----- */
  const render = (i: number) => {
    if (i === GATE) return <Gate onStart={start} skipHref={APP_URL} />;
    if (i >= OUT) return <div className="absolute inset-0 bg-[var(--white)]" />;
    return <PageView page={pages[i]} end={end} />;
  };

  const layers: { i: number; cls: string }[] = !turning
    ? [{ i: index, cls: "" }]
    : turning.back
      ? [
          { i: turning.from, cls: "" },
          { i: index, cls: "film-turn-in" },
        ]
      : [
          { i: index, cls: "film-under" },
          { i: turning.from, cls: "film-turn-out" },
        ];

  const current = index >= 0 && index < pages.length ? pages[index] : null;
  const ground: Ground = chromeAt >= 0 && chromeAt < pages.length ? pages[chromeAt].ground : "white";
  const live = current ? plain(current.line) : "";

  return (
    <div className={cn("film", mode === "scroll" && "film-scrolling")} style={mode === "scroll" ? { height: `${pages.length * 100}vh` } : undefined}>
      {mode === "scroll"
        ? pages.map((_, i) => <span key={i} aria-hidden="true" className="film-snap absolute inset-x-0 h-px" style={{ top: `${i * 100}vh` }} />)
        : null}
      <div className="film-stage fixed inset-0 overflow-hidden bg-[var(--white)]">
        {/*
          The page underneath, then the page turning over it. Keyed by page
          number, so the page you're leaving keeps its state while it turns.
        */}
        {layers.map((l) => (
          <div key={`p${l.i}`} className={cn("film-page absolute inset-0", l.cls)}>
            {render(l.i)}
          </div>
        ))}

        <p aria-live="polite" className="sr-only">
          {live}
        </p>

        {index >= 0 && index < OUT ? (
          <Chrome
            className={chromeOn[ground]}
            mode={mode}
            index={index}
            paused={paused}
            soundOn={soundOn}
            onPause={() => setPaused((p) => !p)}
            onSound={toggleSound}
            onPrev={() => (mode === "scroll" ? window.scrollTo({ top: (index - 1) * window.innerHeight }) : go(index - 1))}
            onNext={() => (mode === "scroll" ? window.scrollTo({ top: (index + 1) * window.innerHeight }) : go(index + 1))}
          />
        ) : null}
      </div>
    </div>
  );
}

const hints: Record<Mode, string> = {
  auto: "Plays by itself. Arrow keys turn pages.",
  turn: "Scroll, swipe or press the arrow keys to turn the page.",
  scroll: "Scroll to turn the page.",
};

function Chrome({
  className,
  mode,
  index,
  paused,
  soundOn,
  onPause,
  onSound,
  onPrev,
  onNext,
}: {
  className: string;
  mode: Mode;
  index: number;
  paused: boolean;
  soundOn: boolean;
  onPause: () => void;
  onSound: () => void;
  onPrev: () => void;
  onNext: () => void;
}) {
  // The controls carry the page's own ground behind them, so they stay readable over a product screen.
  const control =
    "h-9 rounded-full border border-current/30 bg-[var(--film-ground)] px-4 text-14 font-medium hover:border-current focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-current";
  return (
    <>
      <header className={cn("pointer-events-none fixed inset-x-0 top-0 z-30 flex h-16 items-center justify-between px-5 transition-colors duration-[600ms] md:px-8", className)}>
        <span className="font-display text-20 tracking-[-0.02em]">
          <span className="font-bold">Parim</span>
          <span className="font-light">Shift</span>
        </span>
        <nav aria-label="Film" className="pointer-events-auto flex items-center gap-2">
          <button type="button" onClick={onSound} aria-pressed={soundOn} className={control}>
            {soundOn ? "Sound on" : "Sound off"}
          </button>
          {mode === "auto" ? (
            <button type="button" onClick={onPause} aria-pressed={paused} className={control}>
              {paused ? "Play" : "Pause"}
            </button>
          ) : null}
          <Link href={APP_URL} className={cn(control, "hidden items-center sm:inline-flex")}>
            Skip to ParimShift
          </Link>
        </nav>
      </header>
      <footer className={cn("pointer-events-none fixed inset-x-0 bottom-0 z-30 flex h-16 items-center justify-between gap-4 px-5 transition-colors duration-[600ms] md:px-8", className)}>
        {/* How to move on, said once on the first page, then out of the way. */}
        <span className={cn("hidden text-14 transition-opacity duration-300 md:block", index === 0 ? "opacity-80" : "opacity-0")}>
          {hints[mode]}
        </span>
        <div className="pointer-events-auto ml-auto flex items-center gap-2">
          <button type="button" onClick={onPrev} disabled={index === 0} className={cn(control, "disabled:opacity-30")}>
            Back
          </button>
          <span className="h-9 w-16 rounded-full bg-[var(--film-ground)] text-center text-14 leading-9 tabular">
            {index + 1} / {pages.length}
          </span>
          <button type="button" onClick={onNext} disabled={index === pages.length - 1} className={cn(control, "disabled:opacity-30")}>
            Next
          </button>
        </div>
      </footer>
    </>
  );
}
