"use client";

import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { Avatar } from "@/components/ui/Avatar";
import { CoverageStrip, type HourCoverage } from "@/components/ui/CoverageStrip";
import { CloseIcon } from "@/components/ui/icons";
import { ShiftCard, ShiftCardSkeleton } from "@/components/ui/ShiftCard";
import { cn } from "@/lib/cn";
import { gsap, SplitText, useGsap } from "./gsap";
import { Dot, Key, Title } from "./ui";

/*
 * Every motion the product has, as a book. Each motion gets a spread: its
 * name on the left page, the real UI kit doing it on the right, with the
 * product's own CSS classes, so the timing is the tokens' timing
 * (tokens.css). Scrolling turns the page over the spine. On a phone it's
 * one page at a time, lifting off from the right edge.
 */

/* ---------- The loop every demo runs. ---------- */

/**
 * Steps through phases, `steps[i]` ms each, then starts again with `cycle`
 * one higher (key a component on it to replay from a clean mount). It only
 * runs while its page is open, and starts from the top each time the page
 * opens. Reduced motion holds `still`.
 */
function useLoop(on: boolean, steps: readonly number[], still = steps.length - 1) {
  const [state, setState] = useState({ phase: 0, cycle: 0 });
  const cycles = useRef(0);
  useEffect(() => {
    if (!on) return;
    let phase = 0;
    let cycle = cycles.current + 1;
    let timer = 0;
    const show = () => {
      cycles.current = cycle;
      setState({ phase, cycle });
    };
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      timer = window.setTimeout(() => {
        phase = still;
        show();
      }, 0);
      return () => window.clearTimeout(timer);
    }
    const tick = () => {
      phase += 1;
      if (phase >= steps.length) {
        phase = 0;
        cycle += 1;
      }
      show();
      timer = window.setTimeout(tick, steps[phase]);
    };
    timer = window.setTimeout(() => {
      show();
      timer = window.setTimeout(tick, steps[0]);
    }, 0);
    return () => window.clearTimeout(timer);
  }, [on, steps, still]);
  return state;
}

/* ---------- Pieces. ---------- */

/** Draws its children at a fixed size and scales them to fit the box it's given, centred. */
function Fit({ w, h, children }: { w: number; h: number; children: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  const [scale, setScale] = useState(0);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const ro = new ResizeObserver(([e]) => setScale(Math.min(e.contentRect.width / w, e.contentRect.height / h)));
    ro.observe(el);
    return () => ro.disconnect();
  }, [w, h]);
  return (
    <div ref={ref} className="relative h-full w-full">
      <div
        className="absolute top-1/2 left-1/2 flex items-center justify-center"
        style={{
          width: w,
          height: h,
          marginLeft: -w / 2,
          marginTop: -h / 2,
          transform: `scale(${scale})`,
          visibility: scale ? undefined : "hidden",
        }}
      >
        {children}
      </div>
    </div>
  );
}

/** A shift card at a size that reads from across the room. */
function Big({ zoom, children }: { zoom: number; children: ReactNode }) {
  return (
    <div className="w-60 shrink-0" style={{ transform: `scale(${zoom})` }}>
      {children}
    </div>
  );
}

/** The person under the pointer while they're dragged, drawn like the board's drag ghost. */
function Ghost({ name, className, style }: { name: string; className?: string; style?: CSSProperties }) {
  return (
    <span
      className={cn("flex h-11 items-center gap-3 rounded-4 border border-hairline bg-raised pr-4 pl-2 whitespace-nowrap shadow-lifted", className)}
      style={style}
    >
      <Avatar name={name} decorative />
      <span className="text-14 font-semibold">{name}</span>
    </span>
  );
}

const kadri = { id: "k", name: "Kadri Tamm" };
const liis = { id: "l", name: "Liis Sepp" };
const mart = { id: "m", name: "Mart Saar" };

/* ---------- The specimens. ---------- */

type Demo = { on: boolean; phone: boolean };

const dropSteps = [900, 750, 2200] as const;

/** A face springs onto the card, the count rolls and the word crossfades. */
function Drop({ on, phone }: Demo) {
  const { phase, cycle } = useLoop(on, dropSteps);
  const dropped = phase === 2;
  const travel = phone ? [60, 130] : [110, 140];
  return (
    <div className="relative">
      <Big zoom={phone ? 1.45 : 1.8}>
        <ShiftCard
          key={cycle}
          className="w-full"
          role="Steward"
          location="Gate A"
          start="14:00"
          end="16:00"
          filled={dropped ? 3 : 2}
          needed={3}
          status={dropped ? "filled" : "partly-filled"}
          people={dropped ? [kadri, liis, mart] : [kadri, liis]}
          drop={phase === 1 ? "valid" : undefined}
          tabIndex={-1}
        />
      </Big>
      <div className="pointer-events-none absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2" style={{ marginTop: -40 }}>
        <Ghost
          key={cycle}
          name="Mart Saar"
          className={cn(
            "transition-[translate,rotate,opacity] ease-standard motion-reduce:hidden",
            dropped ? "opacity-0 duration-instant" : "duration-[650ms]",
          )}
          style={{
            translate: phase === 0 ? `${travel[0]}px ${travel[1]}px` : "0 0",
            rotate: phase === 1 ? "-2deg" : "0deg",
            scale: phone ? 1.2 : 1.5,
            animation: "fade-in var(--duration-base) var(--easing-enter) both",
          }}
        />
      </div>
    </div>
  );
}

const countSteps = [1100, 1100, 1600] as const;

/** The count's number rolls up into place. */
function Count({ on, phone }: Demo) {
  const { phase, cycle } = useLoop(on, countSteps);
  const n = phase + 1;
  return (
    <p
      key={cycle}
      className={cn("font-display leading-none tracking-[-0.05em] whitespace-nowrap tabular", n < 3 ? "text-short" : "text-ink")}
      style={{ fontSize: phone ? 140 : 200 }}
    >
      <span className="inline-flex overflow-hidden font-bold">
        <span key={n} className={n > 1 ? "motion-tick" : undefined}>
          {n}
        </span>
      </span>
      <span className="font-light"> of 3</span>
    </p>
  );
}

const shakeSteps = [1000, 2000, 400] as const;

/** A refused drop: two small shakes and the red outline. */
function Shake({ on, phone }: Demo) {
  const { phase, cycle } = useLoop(on, shakeSteps, 1);
  const refused = phase === 1;
  return (
    <Big zoom={phone ? 1.45 : 1.8}>
      <ShiftCard
        key={`${cycle}-${refused}`}
        className="w-full"
        role="Security"
        location="Gate B"
        start="12:00"
        end="18:00"
        filled={1}
        needed={2}
        status={refused ? "conflict" : "partly-filled"}
        people={[kadri]}
        shake={refused}
        tabIndex={-1}
      />
    </Big>
  );
}

const rollbackSteps = [1400, 260, 2200] as const;

/** A save fails: the face leaves the card and the person is back in the staff list. */
function Rollback({ on, phone }: Demo) {
  const { phase, cycle } = useLoop(on, rollbackSteps);
  const back = phase === 2;
  const zoom = phone ? 1.2 : 1.55;
  return (
    <div key={cycle} className="flex flex-col items-center" style={{ gap: phone ? 72 : 120 }}>
      <Big zoom={zoom}>
        <ShiftCard
          className="w-full"
          role="Steward"
          location="Gate A"
          start="14:00"
          end="16:00"
          filled={back ? 2 : 3}
          needed={3}
          status={back ? "partly-filled" : "filled"}
          people={phase === 0 ? [kadri, liis, mart] : phase === 1 ? [kadri, liis, { ...mart, leaving: true }] : [kadri, liis]}
          tabIndex={-1}
        />
      </Big>
      <ul className="flex w-[240px] flex-col gap-1" style={{ transform: `scale(${zoom})` }}>
        {["Ella Reid", "Jack Turner"].map((n) => (
          <li key={n} className="flex h-10 items-center gap-3 border-b border-hairline text-14 text-muted">
            <Avatar name={n} decorative />
            {n}
          </li>
        ))}
        <li className="relative h-10">
          <span className="absolute inset-y-1 inset-x-0 rounded-4 border border-dashed border-hairline" />
          <span
            className={cn(
              "relative flex h-10 items-center gap-3 text-14 font-semibold transition-[opacity,translate] duration-base ease-enter motion-reduce:transition-none",
              back ? "translate-x-0 opacity-100" : "-translate-x-3 opacity-0",
            )}
          >
            <Avatar name="Mart Saar" decorative />
            Mart Saar
          </span>
        </li>
      </ul>
    </div>
  );
}

const toastSteps = [5000, 600] as const;

/** The undo toast arrives, its 5 second bar runs out, and it leaves. */
function Toast({ on, phone }: Demo) {
  const { phase, cycle } = useLoop(on, toastSteps, 0);
  return (
    <div style={{ transform: `scale(${phone ? 1.2 : 1.75})` }}>
      <div
        key={cycle}
        data-state={phase === 0 ? "open" : "closed"}
        className="motion-toast relative flex w-[296px] items-center gap-2 overflow-hidden rounded-8 border border-hairline bg-raised py-2 pr-1 pl-4 shadow-lifted"
      >
        <span className="flex-1 text-14 leading-5 font-medium text-ink">Mart Saar is on Gate A.</span>
        <span className="inline-flex h-8 items-center px-2 text-14 font-semibold text-accent">Undo</span>
        <span className="inline-flex size-8 items-center justify-center text-muted">
          <CloseIcon />
        </span>
        <span aria-hidden="true" className="absolute inset-x-0 bottom-0 h-0.5 bg-hairline">
          <span className="motion-countdown absolute inset-0 bg-ink" style={{ ["--countdown" as string]: "5000ms" }} />
        </span>
      </div>
    </div>
  );
}

const fillSteps = [1100, 1100, 1800] as const;
const needs = [18, 26, 34, 40, 46, 55, 55, 44, 32, 24];

/** The short hours fill as people are placed. */
function Fill({ on, phone }: Demo) {
  const { phase, cycle } = useLoop(on, fillSteps);
  const hours: HourCoverage[] = needs
    .map((needed, i) => ({
      hour: 9 + i,
      needed,
      assigned: (i === 5 && phase < 1) || (i === 6 && phase < 2) ? needed - 7 : needed,
    }))
    .slice(phone ? 3 : 0, phone ? 9 : needs.length);
  return (
    <div key={cycle} style={{ width: phone ? 320 : 560 }} className="[&_ul]:hidden">
      <CoverageStrip hours={hours} barHeight={phone ? 220 : 300} />
    </div>
  );
}

const loadSteps = [1300, 2200] as const;

/** Skeletons hold the place, then the cards fade in over them. */
function Load({ on, phone }: Demo) {
  const { phase, cycle } = useLoop(on, loadSteps);
  return (
    <Big zoom={phone ? 1.45 : 1.8}>
      <div key={cycle} className="grid">
        {phase === 0 ? (
          <ShiftCardSkeleton className="w-full [grid-area:1/1]" places={3} />
        ) : (
          <div className="[grid-area:1/1]" style={{ animation: "fade-in var(--duration-quick) var(--easing-enter) both" }}>
            <ShiftCard
              className="w-full"
              role="Bar staff"
              location="Bar 2"
              start="14:00"
              end="16:00"
              filled={2}
              needed={3}
              status="partly-filled"
              people={[liis, mart]}
              tabIndex={-1}
            />
          </div>
        )}
      </div>
    </Big>
  );
}

/* ---------- The book. ---------- */

const motions: { word: string; token: string; line: string; Demo: (p: Demo) => ReactNode }[] = [
  { word: "Spring", token: "slow · spring", line: "Someone lands on a shift.", Demo: Drop },
  { word: "Roll", token: "quick · enter", line: "The count ticks up.", Demo: Count },
  { word: "Shake", token: "slow · standard", line: "That drop can't happen.", Demo: Shake },
  { word: "Rollback", token: "base · exit", line: "The save failed. Put back.", Demo: Rollback },
  { word: "Fill", token: "base · standard", line: "Short hours fill in.", Demo: Fill },
  { word: "Toast", token: "base · enter", line: "Five seconds to undo.", Demo: Toast },
  { word: "Load", token: "quick · fade", line: "Placeholders, then the real thing.", Demo: Load },
];
const N = motions.length;

/** Paper colours, so the keyword reads blue on the white page. */
const paper = { "--key": "var(--blue-600)", "--story-fg": "var(--ink)" } as CSSProperties;
const hidden: CSSProperties = { backfaceVisibility: "hidden", WebkitBackfaceVisibility: "hidden" };

/** The chapter title, on the first page. */
function Heading({ className, id }: { className?: string; id?: string }) {
  return (
    <Title className={className}>
      <span id={id} className="m-title block">
        Subtle <Key>motion</Key> design
        <Dot />
      </span>
    </Title>
  );
}

/** A left page: the motion's name, huge, and the tokens it runs on. */
function NamePage({ i }: { i: number }) {
  const m = motions[i];
  return (
    <div className="@container absolute inset-0 flex flex-col justify-between overflow-hidden rounded-l-[14px] bg-[var(--white)] p-8 text-[var(--ink)] lg:p-12" style={paper}>
      {/* The page curving into the spine. */}
      <span aria-hidden="true" className="pointer-events-none absolute inset-y-0 right-0 w-[7%] bg-[linear-gradient(to_left,rgb(0_0_0/0.08),transparent)]" />
      {i === 0 ? (
        <Heading id="s6-motion" className="text-[min(9.5cqw,9vh)]" />
      ) : (
        <p className="text-16 font-medium text-[var(--stone-700)] tabular">
          {i + 1} / {N}
        </p>
      )}
      <div>
        <p className="font-display text-[min(19cqw,17vh)] leading-[0.85] font-bold tracking-[-0.05em]">{m.word}</p>
        <p className="mt-6 flex flex-wrap items-baseline gap-x-5 gap-y-1">
          <span className="text-[clamp(1.1rem,1.7vw,1.6rem)] font-medium tabular">{m.token}</span>
          <span className="text-[clamp(1rem,1.3vw,1.25rem)] text-[var(--stone-700)]">{m.line}</span>
        </p>
      </div>
    </div>
  );
}

/** A right page: the motion itself, as big as the page allows. */
function DemoPage({ i, on }: { i: number; on: boolean }) {
  const { Demo } = motions[i];
  return (
    <div className="absolute inset-0 overflow-hidden rounded-r-[14px] bg-[var(--white)] p-10 text-[var(--ink)]" style={paper}>
      <span aria-hidden="true" className="pointer-events-none absolute inset-y-0 left-0 w-[7%] bg-[linear-gradient(to_right,rgb(0_0_0/0.09),transparent)]" />
      <Fit w={560} h={600}>
        <Demo on={on} phone={false} />
      </Fit>
    </div>
  );
}

/** A phone page: name, tokens and the motion on one sheet. */
function PhonePage({ i, on }: { i: number; on: boolean }) {
  const m = motions[i];
  return (
    <div className="@container absolute inset-0 flex flex-col overflow-hidden rounded-[14px] bg-[var(--white)] px-6 pt-6 pb-4 text-[var(--ink)]" style={paper}>
      <span aria-hidden="true" className="pointer-events-none absolute inset-y-0 left-0 w-5 bg-[linear-gradient(to_right,rgb(0_0_0/0.1),transparent)]" />
      {i === 0 ? (
        <Heading className="mb-5 text-[13cqw]" />
      ) : (
        <p className="mb-5 text-14 font-medium text-[var(--stone-700)] tabular">
          {i + 1} / {N}
        </p>
      )}
      <p className="font-display text-[22cqw] leading-[0.85] font-bold tracking-[-0.05em]">{m.word}</p>
      <p className="mt-3 text-16 font-medium tabular">{m.token}</p>
      <div className="min-h-0 flex-1">
        <Fit w={360} h={420}>
          <m.Demo on={on} phone />
        </Fit>
      </div>
    </div>
  );
}

/** The shade a page carries while it turns, darkest toward the edge that lifts. */
function Shade({ className, edge = "right" }: { className: string; edge?: "left" | "right" }) {
  return (
    <span
      aria-hidden="true"
      className={cn("pointer-events-none absolute inset-0 opacity-0", className)}
      style={{ background: `linear-gradient(to ${edge}, rgb(0 0 0 / 0.04), rgb(0 0 0 / 0.42))` }}
    />
  );
}

/** A flat dim for the page underneath, lifting as the turn lets light in. */
function Dim({ className }: { className: string }) {
  return <span aria-hidden="true" className={cn("pointer-events-none absolute inset-0 bg-[var(--ink)] opacity-0", className)} />;
}

export function StrategicMotion() {
  const ref = useRef<HTMLElement>(null);
  // Which page is open, read off the timeline. `wide` picks the spread or the phone pages.
  const [view, setView] = useState<{ wide: boolean | null; open: number }>({ wide: null, open: 0 });

  useGsap(ref, (el, reduced) => {
    const q = gsap.utils.selector(el);
    const wide = window.innerWidth >= 768;
    setView({ wide, open: 0 });

    const title = q(wide ? ".m-book .m-title" : ".m-phone .m-title");
    const words = SplitText.create(title, { type: "words", aria: "none" });
    gsap.from(words.words, {
      yPercent: reduced ? 0 : 110,
      opacity: 0,
      stagger: 0.08,
      duration: 0.7,
      ease: "power3.out",
      scrollTrigger: { trigger: title[0], start: "top 85%" },
    });

    const tl = gsap.timeline({
      defaults: { ease: "none" },
      scrollTrigger: {
        trigger: el,
        start: "top top",
        end: `+=${(N - 1) * 90}%`,
        scrub: 0.5,
        pin: true,
      },
    });
    // The page opens once the turning leaf passes upright, so each demo starts as its page shows.
    const opens: number[] = [];
    let open = 0;
    tl.eventCallback("onUpdate", () => {
      const t = tl.time();
      const now = opens.filter((o) => t >= o).length;
      if (now !== open) {
        open = now;
        setView((v) => ({ ...v, open: now }));
      }
    });

    const TURN = 1;
    const HOLD = 0.55;
    tl.to({}, { duration: 0.3 });

    if (wide) {
      const leaves = q(".m-book .m-leaf");
      gsap.set(leaves, { transformPerspective: 4200 });
      leaves.forEach((leaf, i) => {
        const at = tl.duration();
        opens.push(at + TURN / 2);
        tl.addLabel(`page${i + 1}`, at + TURN / 2);
        const front = leaf.querySelector(".m-sf");
        const back = leaf.querySelector(".m-sb");
        const under = q(`.m-dim-r${i + 1}`);
        const covered = q(`.m-dim-l${i}`);
        if (reduced) {
          // No flip: the front fades out, the leaf swaps sides unseen, and the back fades in as the new left page.
          // The faces fade, not the leaf, since opacity on the leaf would flatten it and show both sides.
          const [face, rear] = Array.from(leaf.children);
          tl.to(face, { opacity: 0, duration: TURN / 2 }, at)
            .set(leaf, { rotationY: -180, zIndex: 20 + i }, at + TURN / 2)
            .fromTo(rear, { opacity: 0 }, { opacity: 1, duration: TURN / 2, immediateRender: false }, at + TURN / 2);
        } else {
          tl.to(leaf, { rotationY: -180, duration: TURN, ease: "power1.inOut" }, at)
            .set(leaf, { zIndex: 20 + i }, at + TURN / 2)
            .fromTo(front, { opacity: 0 }, { opacity: 1, duration: TURN / 2, immediateRender: false }, at)
            .fromTo(back, { opacity: 1 }, { opacity: 0, duration: TURN / 2, immediateRender: false }, at + TURN / 2)
            .fromTo(under, { opacity: 0.22 }, { opacity: 0, duration: TURN, immediateRender: false }, at)
            .fromTo(covered, { opacity: 0 }, { opacity: 0.18, duration: TURN / 2, immediateRender: false }, at + TURN / 2);
        }
        tl.to({}, { duration: HOLD });
      });
      return;
    }

    // Phone: one sheet at a time, lifting off from the right edge and swinging away over the spine.
    const sheets = q(".m-phone .m-sheet");
    gsap.set(sheets, { transformPerspective: 1400 });
    sheets.slice(0, -1).forEach((sheet, i) => {
      const at = tl.duration();
      opens.push(at + TURN * 0.6);
      tl.addLabel(`page${i + 1}`, at + TURN * 0.6);
      const under = q(`.m-dim-p${i + 1}`);
      if (reduced) {
        tl.to(sheet, { opacity: 0, duration: TURN }, at);
      } else {
        tl.to(sheet, { rotationY: -100, duration: TURN, ease: "power1.in" }, at)
          .set(sheet, { autoAlpha: 0 }, at + TURN)
          .fromTo(sheet.querySelector(".m-sf"), { opacity: 0 }, { opacity: 1, duration: TURN, immediateRender: false }, at)
          .fromTo(under, { opacity: 0.25 }, { opacity: 0, duration: TURN, immediateRender: false }, at);
      }
      tl.to({}, { duration: HOLD });
    });
  });

  const { wide, open } = view;

  return (
    <section
      ref={ref}
      data-palette="blue"
      aria-labelledby="s6-motion"
      className="relative h-dvh overflow-hidden"
    >
      {/* Wide screens: an open book, the name on the left and the motion on the right. */}
      <div aria-hidden={wide === false} className="m-book absolute inset-x-8 top-20 bottom-6 hidden md:block lg:inset-x-12">
        <div className="relative mx-auto h-full" style={{ maxWidth: "calc((100dvh - 104px) * 1.9)" }}>
          <div className="absolute inset-0 rounded-[14px] shadow-[0_40px_80px_-30px_rgb(0_0_0/0.45)]" />
          {/* What's left open underneath: the first name and the last motion. */}
          <div className="absolute inset-y-0 left-0 w-1/2">
            <NamePage i={0} />
            <Dim className="m-dim-l0 rounded-l-[14px]" />
          </div>
          <div className="absolute inset-y-0 right-0 w-1/2">
            <DemoPage i={N - 1} on={wide === true && open === N - 1} />
            <Dim className={`m-dim-r${N - 1} rounded-r-[14px]`} />
          </div>
          {/* The leaves: a motion on the front, the next one's name on the back. */}
          {motions.slice(0, -1).map((m, i) => (
            <div
              key={m.word}
              className="m-leaf absolute inset-y-0 right-0 w-1/2"
              style={{ zIndex: N - i, transformOrigin: "left center", transformStyle: "preserve-3d" }}
            >
              <div className="absolute inset-0" style={hidden}>
                <DemoPage i={i} on={wide === true && open === i} />
                {i > 0 && <Dim className={`m-dim-r${i} rounded-r-[14px]`} />}
                <Shade className="m-sf rounded-r-[14px]" />
              </div>
              <div className="absolute inset-0" style={{ ...hidden, transform: "rotateY(180deg)" }}>
                <NamePage i={i + 1} />
                <Dim className={`m-dim-l${i + 1} rounded-l-[14px]`} />
                <Shade className="m-sb rounded-l-[14px]" edge="left" />
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Phones: one sheet at a time. */}
      <div aria-hidden={wide === true} className="m-phone absolute inset-x-3 top-[72px] bottom-3 md:hidden">
        {motions.map((m, i) => (
          <div
            key={m.word}
            className="m-sheet absolute inset-0"
            style={{ zIndex: N - i, transformOrigin: "left center" }}
          >
            <PhonePage i={i} on={wide === false && open === i} />
            <Dim className={`m-dim-p${i} rounded-[14px]`} />
            <Shade className="m-sf rounded-[14px]" />
          </div>
        ))}
      </div>
    </section>
  );
}
