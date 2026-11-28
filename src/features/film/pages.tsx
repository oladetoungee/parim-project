"use client";

import type { CSSProperties, ReactNode } from "react";
import { Button } from "@/components/ui/Button";
import { ShiftCard } from "@/components/ui/ShiftCard";
import { cn } from "@/lib/cn";
import { BrowserFrame, Scaled } from "@/features/story/Device";
import { MotionDropScene, RaceScene, usePhases } from "@/features/story/panels";
import { BoardScene, DragScene, GapsScene, RequestsPhone } from "@/features/story/scenes";
import { words, type Ground, type Page, type PageId } from "./script";

/*
 * Every page of the film. Each one owns its whole screen and picks its own
 * layout: big words alone, words over a picture, words beside one, a single
 * object in the middle. Everything sits inside a safe area clear of the bar
 * at the top and the controls at the bottom, so nothing a page is about ever
 * hides under them. A page mounts as it turns into view, so whatever it
 * plays starts from the top.
 */

const grounds: Record<Ground, string> = {
  white: "bg-[var(--white)] text-[var(--ink)]",
  paper: "bg-[var(--paper)] text-[var(--ink)]",
  ink: "bg-[var(--ink)] text-[var(--ink-text)]",
  blue: "bg-[var(--blue-600)] text-[var(--white)]",
};

/** The blue that reads on each ground. On Parim blue the key word goes white and bold. */
const keyColour: Record<Ground, string> = {
  white: "text-[var(--blue-600)]",
  paper: "text-[var(--blue-600)]",
  ink: "text-[var(--blue-400)]",
  blue: "text-[var(--white)]",
};

/** One size for every page that is only words, one for words that share the page. */
const DISPLAY = "text-[clamp(2.75rem,8vw,8rem)] leading-[1] tracking-[-0.045em]";
const HEAD = "text-[clamp(1.75rem,3.6vw,3.5rem)] leading-[1.06] tracking-[-0.035em]";

/**
 * A line, word by word, each one coming out of a blur like the demo video.
 * The key word is bold and blue. If the line opens with its key words it's a
 * title: those stay in the text colour and only the full stop is blue.
 */
export function Say({ line, ground, delay = 300, className }: { line: string; ground: Ground; delay?: number; className?: string }) {
  const list = words(line);
  const lead = list.findIndex((w) => !w.blue);
  const titleEnd = lead === -1 ? list.length : lead;
  return (
    <p aria-hidden="true" className={cn("font-display text-balance", className)}>
      {list.map((w, i) => {
        const title = w.blue && i < titleEnd;
        const stop = i === titleEnd - 1 ? (w.text.match(/[.,]$/)?.[0] ?? "") : "";
        const body = stop ? w.text.slice(0, -1) : w.text;
        return (
          <span key={i}>
            <span className="film-word inline-block" style={{ animationDelay: `${delay + i * 95}ms` }}>
              {title ? (
                <span className="font-bold">
                  {body}
                  <span className={keyColour[ground]}>{stop}</span>
                </span>
              ) : w.blue ? (
                <span className={cn("font-bold", keyColour[ground])}>{w.text}</span>
              ) : (
                <span className="font-light">{w.text}</span>
              )}
            </span>
            {i < list.length - 1 ? " " : null}
          </span>
        );
      })}
    </p>
  );
}

const sidePad = "px-6 md:px-14 lg:px-20";

/** The page: its ground, and a safe area between the top bar and the controls. */
function Sheet({ ground, className, children }: { ground: Ground; className?: string; children: ReactNode }) {
  return (
    <div className={cn("absolute inset-0 overflow-hidden", grounds[ground])}>
      <div className={cn("absolute inset-x-0 top-16 bottom-20", sidePad, className)}>{children}</div>
    </div>
  );
}

/**
 * A box that fits its child at a fixed aspect ratio into whatever room is
 * left, so a screenshot is never cut by the edge of the page.
 */
function Fit({ ratio, children, className, align = "center" }: { ratio: number; children: ReactNode; className?: string; align?: "center" | "end" | "start" }) {
  return (
    <div
      className={cn(
        "flex min-h-0 flex-1 [container-type:size]",
        align === "center" ? "items-center justify-center" : align === "end" ? "items-end justify-end" : "items-start justify-start",
        className,
      )}
    >
      <div style={{ width: `min(100cqw, calc(100cqh * ${ratio}))` }}>{children}</div>
    </div>
  );
}

/** Browser window ratio: 1040 by 660 of app plus the 32px title bar, roughly. */
const WINDOW = 1.5;

function Window({ children, theme = "light", path = "/schedule", delay = 450 }: { children: ReactNode; theme?: "light" | "dark"; path?: string; delay?: number }) {
  return (
    <div className="film-rise" style={{ animationDelay: `${delay}ms` }}>
      <div style={{ boxShadow: "0 30px 80px -30px rgb(0 0 0 / 0.4)" }} className="rounded-[14px]">
        <BrowserFrame path={path} theme={theme} width={1040} height={660}>
          {children}
        </BrowserFrame>
      </div>
    </div>
  );
}

/** A Figma crop at its real size or smaller, never larger, so its text stays sharp. */
function Figma({ src, alt, width, className, delay = 450 }: { src: string; alt: string; width: number; className?: string; delay?: number }) {
  return (
    <div className={cn("film-rise", className)} style={{ animationDelay: `${delay}ms`, maxWidth: width, width: "100%" }}>
      {/* eslint-disable-next-line @next/next/no-img-element -- a crop of a Figma frame, shown at its own size */}
      <img src={src} alt={alt} width={width} className="block h-auto w-full rounded-[12px]" draggable={false} />
    </div>
  );
}

/* ---------- Words alone ---------- */

function Words({ page, align = "start" }: { page: Page; align?: "start" | "center" }) {
  return (
    <Sheet ground={page.ground} className={cn("flex flex-col justify-center", align === "center" && "items-center text-center")}>
      <Say line={page.line} ground={page.ground} className={cn(DISPLAY, "max-w-[14ch]")} />
    </Sheet>
  );
}

function Hello({ page }: { page: Page }) {
  return (
    <Sheet ground={page.ground} className="flex flex-col justify-center">
      <Say line="Hi **Parim.**" ground={page.ground} className={DISPLAY} />
      <Say line="I'm Gbemisola." ground={page.ground} delay={1500} className={DISPLAY} />
    </Sheet>
  );
}

function Title({ page }: { page: Page }) {
  return (
    <Sheet ground={page.ground} className="flex items-center">
      <Say line={page.line} ground={page.ground} delay={200} className="text-[clamp(3.5rem,14vw,14rem)] leading-none tracking-[-0.045em]" />
    </Sheet>
  );
}

/* ---------- The name ---------- */

function Reveal({ page }: { page: Page }) {
  return (
    <Sheet ground={page.ground} className="flex flex-col gap-6 pt-6 md:gap-10">
      <div>
        <p className="font-display text-[clamp(3.5rem,10vw,9.5rem)] leading-none tracking-[-0.05em]">
          <span className="film-focus inline-block font-bold" style={{ animationDelay: "150ms" }}>
            Parim
          </span>
          <span className="film-word inline-block font-light" style={{ animationDelay: "1100ms" }}>
            Shift
          </span>
        </p>
        <p className="film-word mt-3 text-[clamp(1rem,1.5vw,1.375rem)] opacity-90" style={{ animationDelay: "1600ms" }}>
          A shift board for one race day.
        </p>
      </div>
      {/* The product laid out flat, like prints on a table. */}
      <Fit ratio={3.4} align="start" className="hidden md:flex">
        <div className="flex items-end gap-[3%]">
          <div className="film-fly w-[44%]" style={{ animationDelay: "1900ms" }}>
            <BrowserFrame path="/schedule" width={1040} height={660}>
              <BoardScene bare />
            </BrowserFrame>
          </div>
          <div className="film-fly w-[40%]" style={{ animationDelay: "2100ms" }}>
            <BrowserFrame path="/schedule" width={1040} height={660}>
              <GapsScene step={1} />
            </BrowserFrame>
          </div>
          <div className="film-fly w-[13%]" data-theme="light" style={{ animationDelay: "2300ms", color: "var(--text-primary)" }}>
            <Scaled width={300} height={600} className="overflow-visible">
              <RequestsPhone step={0} />
            </Scaled>
          </div>
        </div>
      </Fit>
      <Fit ratio={WINDOW} align="start" className="md:hidden">
        <div className="film-fly" style={{ animationDelay: "1900ms" }}>
          <BrowserFrame path="/schedule" width={1040} height={660}>
            <BoardScene bare />
          </BrowserFrame>
        </div>
      </Fit>
    </Sheet>
  );
}

/* ---------- Words over a picture ---------- */

/** Words on top, the screen below, fitted into what's left. `flip` puts the words underneath. */
function Stacked({ page, flip = false, children }: { page: Page; flip?: boolean; children: ReactNode }) {
  return (
    <Sheet ground={page.ground} className={cn("flex gap-6 md:gap-8", flip ? "flex-col-reverse" : "flex-col")}>
      <Say line={page.line} ground={page.ground} className={cn(HEAD, "max-w-[26ch] shrink-0")} />
      <Fit ratio={WINDOW} align={flip ? "start" : "end"}>
        {children}
      </Fit>
    </Sheet>
  );
}

function RaceDay({ page }: { page: Page }) {
  const gaps = usePhases(2, 1700) === 1;
  return (
    <Stacked page={page}>
      <Window>
        <BoardScene bare focus={gaps ? "gaps" : "none"} />
      </Window>
    </Stacked>
  );
}

function Switch({ page }: { page: Page }) {
  const dark = usePhases(2, 1700) === 1;
  return (
    <Stacked page={page} flip>
      <Window theme={dark ? "dark" : "light"}>
        <BoardScene bare />
      </Window>
    </Stacked>
  );
}

function Hover({ page }: { page: Page }) {
  const phase = usePhases(2, 1500);
  return (
    <Stacked page={page} flip>
      <Window>
        <GapsScene step={phase} />
      </Window>
    </Stacked>
  );
}

/* ---------- Words beside a picture ---------- */

function Beside({ page, children, wide = false }: { page: Page; children: ReactNode; wide?: boolean }) {
  return (
    <Sheet
      ground={page.ground}
      className={cn(
        "flex flex-col justify-center gap-8 lg:grid lg:items-center lg:gap-14",
        wide ? "lg:grid-cols-[minmax(0,0.7fr)_minmax(0,1.3fr)]" : "lg:grid-cols-[minmax(0,0.85fr)_minmax(0,1.15fr)]",
      )}
    >
      <Say line={page.line} ground={page.ground} className={cn(HEAD, "max-w-[16ch]")} />
      <div className="flex min-h-0 flex-col items-center gap-5 lg:items-end">{children}</div>
    </Sheet>
  );
}

function Colour({ page }: { page: Page }) {
  return (
    <Beside page={page} wide>
      <Figma src="/story/colour.png" alt="The colour tokens in the ParimShift Figma file, light and dark side by side" width={1040} className="film-drift" />
    </Beside>
  );
}

function Components({ page }: { page: Page }) {
  return (
    <Beside page={page} wide>
      <Figma src="/story/cards-light.png" alt="Shift card states in Figma, light" width={870} />
      <Figma src="/story/cards-dark.png" alt="The same shift card states in dark" width={870} delay={1300} />
    </Beside>
  );
}

function Data({ page }: { page: Page }) {
  return (
    <Beside page={page} wide>
      <div className="w-full max-w-[1090px]">
        {/* eslint-disable-next-line @next/next/no-img-element -- the core of the data model frame from Figma */}
        <img
          src="/story/datamodel-core.png"
          alt="The shift, assignment and staff tables from the ParimShift data model in Figma"
          width={1090}
          className="film-wipe block h-auto w-full"
          draggable={false}
        />
      </div>
    </Beside>
  );
}

/** Drag, close up: the card and the staff list, at half again their size. */
function Drag({ page }: { page: Page }) {
  const phase = usePhases(3, 1300);
  return (
    <Beside page={page} wide>
      <div className="film-rise w-full max-w-[760px]" style={{ animationDelay: "400ms" }}>
        <div className="overflow-hidden rounded-[16px] bg-[var(--white)]" style={{ boxShadow: "0 30px 80px -30px rgb(0 0 0 / 0.35)" }} data-theme="light">
          {/*
            Zoom 2x on the region x 400-920, y 140-470 of the 1040 by 660
            scene: the Gate A card and the staff list. Scaling about point O
            keeps O still, so O = edge * s / (s - 1): 800 (77%) and 280 (42%).
          */}
          <div className="relative w-full" style={{ aspectRatio: "1040 / 660" }}>
            <div className="absolute inset-0 origin-[77%_42%] scale-[2]">
              <Scaled width={1040} height={660}>
                <div className="h-full text-ink">
                  <DragScene step={Math.min(phase, 2)} />
                </div>
              </Scaled>
            </div>
          </div>
        </div>
      </div>
    </Beside>
  );
}

function Phone({ page }: { page: Page }) {
  const phase = usePhases(2, 1500);
  return (
    <Sheet ground={page.ground} className="flex flex-col items-center justify-center gap-8 md:flex-row md:justify-between">
      <Say line={page.line} ground={page.ground} className={cn(DISPLAY, "max-w-[12ch] text-[clamp(2.5rem,6.5vw,6.5rem)]")} />
      <div className="film-rise w-[min(52vw,30vh)] md:mr-[4vw] md:w-[min(26vw,36vh)]" data-theme="light" style={{ animationDelay: "450ms", color: "var(--text-primary)" }}>
        <div style={{ filter: "drop-shadow(0 40px 60px rgb(0 0 0 / 0.35))" }}>
          <Scaled width={300} height={600} className="overflow-visible">
            <RequestsPhone step={phase} />
          </Scaled>
        </div>
      </div>
    </Sheet>
  );
}

/* ---------- One object in the middle ---------- */

/** The refusal, close up: the card says why, shakes, then a softer rule asks for a reason. */
function Rules({ page }: { page: Page }) {
  const phase = usePhases(3, 1500);
  return (
    <Sheet ground={page.ground} className="flex flex-col items-center gap-10 text-center">
      <Say line={page.line} ground={page.ground} className={cn(HEAD, "max-w-[24ch]")} />
      <div className="relative flex w-full flex-1 items-center justify-center" data-theme="light">
        {phase < 2 ? (
          <div key={phase} className="film-rise w-[min(80vw,340px)] text-left md:w-[400px]" style={{ animationDelay: phase ? "0ms" : "400ms" }} data-quiet-covered>
            <div className="text-ink">
              <ShiftCard
                className="w-full"
                role="Security"
                location="Security"
                start="12:00"
                end="16:00"
                filled={1}
                needed={2}
                status="partly-filled"
                people={[{ id: "a", name: "Liis Sepp" }]}
                drop={phase === 0 ? "invalid" : undefined}
                dropReason="Siim Mägi's SIA licence expired on 20 Nov."
                shake={phase === 1}
                tabIndex={-1}
              />
            </div>
            <p className="mt-4 text-[clamp(1rem,1.4vw,1.25rem)] text-[var(--red-400)]">Siim Mägi&apos;s SIA licence expired on 20 Nov.</p>
          </div>
        ) : (
          <div className="film-rise w-[min(88vw,520px)] rounded-[12px] bg-[var(--white)] p-7 text-left text-[var(--ink)]" style={{ boxShadow: "0 30px 80px -20px rgb(0 0 0 / 0.6)" }}>
            <p className="text-24 leading-8 font-semibold">Assign with a short rest?</p>
            <p className="mt-2 text-16 leading-6 text-[var(--stone-700)]">
              Ella Reid finished at 02:00 and would start at 12:00, leaving 10 hours of rest. The minimum is 11.
            </p>
            <p className="mt-5 text-14 font-medium">Reason</p>
            <div className="mt-1 h-11 rounded-4 border border-[var(--stone-400)] px-3 text-16 leading-[2.75rem]">Security is one short from 12:00</div>
            <div className="mt-6 flex justify-end gap-2">
              <Button tabIndex={-1}>Cancel</Button>
              <Button tabIndex={-1} variant="primary">
                Assign anyway
              </Button>
            </div>
          </div>
        )}
      </div>
    </Sheet>
  );
}

function Motion({ page }: { page: Page }) {
  return (
    <Sheet ground={page.ground} className="flex flex-col gap-4">
      <Say line={page.line} ground={page.ground} className={cn(HEAD, "max-w-[24ch]")} />
      <Fit ratio={1040 / 660}>
        <div className="film-rise" data-theme="dark" style={{ animationDelay: "400ms" }}>
          <Scaled width={1040} height={660}>
            <div className="h-full text-ink">
              <MotionDropScene />
            </div>
          </Scaled>
        </div>
      </Fit>
    </Sheet>
  );
}

function Race({ page }: { page: Page }) {
  return (
    <Sheet ground={page.ground} className="flex flex-col gap-4">
      <Say line={page.line} ground={page.ground} className={cn(HEAD, "max-w-[26ch]")} />
      <Fit ratio={1040 / 660}>
        <div className="film-rise" data-theme="light" style={{ animationDelay: "400ms" }}>
          <Scaled width={1040} height={660}>
            <div className="h-full text-ink">
              <RaceScene />
            </div>
          </Scaled>
        </div>
      </Fit>
    </Sheet>
  );
}

const built = ["Design system", "Data model", "API", "The board", "Tests", "This film"];

function Claude({ page }: { page: Page }) {
  const lit = usePhases(built.length + 1, 380);
  return (
    <Sheet ground={page.ground} className="flex flex-col justify-center gap-10">
      <Say line={page.line} ground={page.ground} className={cn(DISPLAY, "max-w-[15ch] text-[clamp(2.5rem,6.5vw,6.5rem)]")} />
      <p aria-hidden="true" className="max-w-4xl text-[clamp(1.05rem,1.6vw,1.5rem)] leading-relaxed">
        {built.map((b, i) => (
          <span key={b} className={cn("transition-opacity duration-slow", lit > i ? "opacity-100" : "opacity-25")}>
            {b}
            {i < built.length - 1 ? <span className="px-3 opacity-40">·</span> : null}
          </span>
        ))}
      </p>
      <Say line="The critics sent work back until it scored **8.**" ground={page.ground} delay={2900} className={cn(HEAD, "text-[clamp(1.5rem,2.6vw,2.5rem)]")} />
    </Sheet>
  );
}

/* ---------- The end ---------- */

export type EndControls = {
  countdown: { left: number; total: number } | null;
  stayed: boolean;
  onOpen: () => void;
  onStay: () => void;
};

function End({ page, countdown, onOpen, onStay, stayed }: { page: Page } & EndControls) {
  const r = 34;
  const c = 2 * Math.PI * r;
  return (
    <Sheet ground={page.ground} className="flex flex-col justify-center gap-10">
      <Say line={page.line} ground={page.ground} className={cn(DISPLAY, "max-w-[12ch]")} />
      <div className="film-word flex flex-wrap items-center gap-4" style={{ animationDelay: "900ms" }}>
        <button
          type="button"
          onClick={onOpen}
          className="inline-flex h-16 items-center gap-4 rounded-full bg-[var(--white)] pr-3 pl-8 text-20 font-semibold text-[var(--blue-700)] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[var(--white)]"
        >
          Open ParimShift
          {stayed || countdown === null ? (
            <span className="w-3" />
          ) : (
            <span className="relative inline-flex size-12 items-center justify-center" aria-hidden="true">
              <svg viewBox="0 0 80 80" className="absolute inset-0 -rotate-90">
                <circle cx="40" cy="40" r={r} fill="none" stroke="var(--blue-50)" strokeWidth="6" />
                <circle
                  cx="40"
                  cy="40"
                  r={r}
                  fill="none"
                  stroke="var(--blue-600)"
                  strokeWidth="6"
                  strokeDasharray={c}
                  strokeDashoffset={c * (1 - countdown.left / countdown.total)}
                  style={{ transition: "stroke-dashoffset 1s linear" }}
                />
              </svg>
              <span className="relative text-16 tabular">{Math.ceil(countdown.left)}</span>
            </span>
          )}
        </button>
        {!stayed && countdown !== null ? (
          <button
            type="button"
            onClick={onStay}
            className="h-12 rounded-full border border-[rgb(255_255_255/0.5)] px-6 text-16 font-medium hover:border-[var(--white)] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[var(--white)]"
          >
            Stay here
          </button>
        ) : null}
      </div>
      <p className="film-word max-w-xl text-[clamp(1rem,1.4vw,1.25rem)] leading-7 opacity-90" style={{ animationDelay: "1300ms" }}>
        Thanks for watching. I&apos;d love to talk about what you&apos;re building at Parim.
      </p>
    </Sheet>
  );
}

export function PageView({ page, end }: { page: Page; end: EndControls }) {
  const views: Record<PageId, ReactNode> = {
    hello: <Hello page={page} />,
    love: <Words page={page} />,
    built: <Words page={page} />,
    reveal: <Reveal page={page} />,
    raceday: <RaceDay page={page} />,
    foundations: <Title page={page} />,
    colour: <Colour page={page} />,
    switch: <Switch page={page} />,
    components: <Components page={page} />,
    working: <Words page={page} align="center" />,
    hover: <Hover page={page} />,
    drag: <Drag page={page} />,
    rules: <Rules page={page} />,
    phone: <Phone page={page} />,
    motion: <Motion page={page} />,
    data: <Data page={page} />,
    race: <Race page={page} />,
    claude: <Claude page={page} />,
    end: <End page={page} {...end} />,
  };
  return views[page.id];
}

/** The first page: two equal ways in, because sound needs a click. */
export function Gate({ onStart, skipHref }: { onStart: (sound: boolean) => void; skipHref: string }) {
  const style = (ms: number): CSSProperties => ({ animationDelay: `${ms}ms` });
  return (
    <Sheet ground="white" className="flex flex-col justify-center gap-10">
      <div>
        <p className={cn("film-word font-display", DISPLAY, "text-[clamp(2.5rem,6vw,6rem)]")} style={style(100)}>
          <span className="font-light">A short film about a </span>
          <span className="font-bold text-[var(--blue-600)]">shift board.</span>
        </p>
        <p className="film-word mt-5 text-[clamp(1rem,1.4vw,1.25rem)] text-[var(--stone-700)]" style={style(400)}>
          About 90 seconds. Best with sound.
        </p>
      </div>
      <div className="film-word flex flex-wrap items-center gap-3" style={style(700)}>
        <button
          type="button"
          autoFocus
          onClick={() => onStart(true)}
          className="h-14 rounded-full bg-[var(--blue-600)] px-8 text-[1.125rem] font-semibold text-[var(--white)] hover:bg-[var(--blue-700)] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[var(--blue-600)]"
        >
          Play with sound
        </button>
        <button
          type="button"
          onClick={() => onStart(false)}
          className="h-14 rounded-full border border-[var(--stone-400)] px-8 text-[1.125rem] font-semibold text-[var(--ink)] hover:border-[var(--ink)] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[var(--blue-600)]"
        >
          Play silently
        </button>
        <a href={skipHref} className="ml-2 text-16 text-[var(--stone-700)] underline underline-offset-4 hover:text-[var(--ink)]">
          Skip to ParimShift
        </a>
      </div>
    </Sheet>
  );
}
