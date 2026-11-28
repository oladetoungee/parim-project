"use client";

import { useEffect, useState, type CSSProperties, type ReactNode } from "react";
import { Avatar } from "@/components/ui/Avatar";
import { ShiftCard } from "@/components/ui/ShiftCard";
import { tables } from "@/features/decisions/DataModel";
import { cn } from "@/lib/cn";

/*
 * The non-product pictures: the design system, the motion, the data and the
 * build. Each plays a short sequence when its step comes up, so a change of
 * step is something you see happen, not a quiet swap.
 */

/**
 * Steps through `count` phases, one every `every` ms, from the moment the
 * scene mounts. With `loop` it starts again. Reduced motion jumps to the end.
 */
export function usePhases(count: number, every = 1100, loop = false) {
  const [phase, setPhase] = useState(0);
  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      const t = window.setTimeout(() => setPhase(count - 1), 0);
      return () => window.clearTimeout(t);
    }
    let i = 0;
    const id = window.setInterval(() => {
      i = loop ? (i + 1) % count : Math.min(i + 1, count - 1);
      setPhase(i);
      if (!loop && i === count - 1) window.clearInterval(id);
    }, every);
    return () => window.clearInterval(id);
  }, [count, every, loop]);
  return phase;
}

/** Fades and lifts in after `delay` ms. For things that arrive one after another. */
function Arrive({
  delay = 0,
  className,
  children,
  style,
}: {
  delay?: number;
  className?: string;
  children: ReactNode;
  style?: CSSProperties;
}) {
  return (
    <div className={cn("story-rise", className)} style={{ animationDelay: `${delay}ms`, ...style }}>
      {children}
    </div>
  );
}

const mart = { id: "mart", name: "Mart Saar" };
const two = [
  { id: "a", name: "Liis Sepp" },
  { id: "b", name: "Oliver Hughes" },
];

/** A person being carried by the pointer. */
function Carried({ name, className, style }: { name: string; className?: string; style?: CSSProperties }) {
  return (
    <div
      className={cn(
        "absolute z-10 flex h-14 w-[240px] items-center gap-3 rounded-4 border border-hairline bg-raised px-4 shadow-lifted",
        "transition-[translate,opacity,rotate] duration-[650ms] ease-standard",
        className,
      )}
      style={style}
    >
      <Avatar name={name} decorative />
      <span className="text-16 font-semibold">{name}</span>
    </div>
  );
}

function Caption({ children, className }: { children: ReactNode; className?: string }) {
  return <p className={cn("text-14 text-muted", className)}>{children}</p>;
}

/* ---------- Design came first ---------- */

export function TypeScene() {
  return (
    <div className="flex h-full flex-col justify-center gap-10 px-16">
      <Arrive>
        <p className="font-display text-[11rem] leading-none tracking-[-0.04em]">
          <span className="font-bold">Aa</span>
          <span className="font-light">Aa</span>
        </p>
      </Arrive>
      <Arrive delay={400}>
        <p className="font-display text-48 leading-[3.25rem] tracking-[-0.03em]">
          <span className="font-bold">Autumn</span> <span className="font-light">race day</span>
        </p>
        <Caption className="mt-3">Inter Tight, bold and light in one headline. Inter for everything else.</Caption>
      </Arrive>
      <Arrive delay={800} className="flex items-end gap-6 border-t border-hairline pt-6">
        {[12, 14, 16, 20, 24, 32, 48].map((size) => (
          <span key={size} className="flex flex-col gap-2">
            <span className="font-display leading-none font-semibold" style={{ fontSize: size }}>
              Ag
            </span>
            <span className="text-12 text-muted tabular">{size}</span>
          </span>
        ))}
      </Arrive>
    </div>
  );
}

const tokenRows = [
  { figma: "status/covered", css: "--status-covered", swatch: "bg-covered" },
  { figma: "status/short", css: "--status-short", swatch: "bg-short" },
  { figma: "status/conflict", css: "--status-conflict", swatch: "bg-conflict" },
  { figma: "accent/default", css: "--accent-default", swatch: "bg-accent" },
  { figma: "text/primary", css: "--text-primary", swatch: "bg-ink" },
  { figma: "duration/base", css: "--duration-base: 220ms", swatch: "" },
];

export function TokensScene() {
  return (
    <div className="flex h-full flex-col justify-center px-16">
      <div className="grid grid-cols-[1fr_80px_1fr] border-b border-hairline pb-3 text-14 font-medium text-muted">
        <span>In Figma</span>
        <span />
        <span>In the CSS</span>
      </div>
      {tokenRows.map((t, i) => (
        <Arrive
          key={t.figma}
          delay={150 + i * 220}
          className="grid grid-cols-[1fr_80px_1fr] items-center border-b border-hairline py-4"
        >
          <span className="flex items-center gap-3 text-20 font-semibold">
            {t.swatch ? (
              <span className={cn("size-5 rounded-full", t.swatch)} />
            ) : (
              <span className="size-5 rounded-full border border-strong" />
            )}
            {t.figma}
          </span>
          <span className="h-px w-12 bg-strong" />
          <span className="text-20 text-muted tabular">{t.css}</span>
        </Arrive>
      ))}
    </div>
  );
}

function ThemeCard({ theme }: { theme: "light" | "dark" }) {
  return (
    <div data-theme={theme} data-quiet-covered className="flex flex-1 flex-col gap-5 rounded-8 bg-canvas p-8 text-ink">
      <p className="text-14 font-medium text-muted">{theme === "light" ? "Light" : "Dark"}</p>
      <ShiftCard
        className="w-full"
        role="Steward"
        location="Gate A"
        start="14:00"
        end="16:00"
        filled={1}
        needed={3}
        status="partly-filled"
        people={two.slice(0, 1)}
        tabIndex={-1}
      />
      <ShiftCard
        className="w-full"
        role="Security"
        location="Security"
        start="12:00"
        end="16:00"
        filled={2}
        needed={2}
        status="filled"
        people={two}
        tabIndex={-1}
      />
      <ShiftCard
        className="w-full"
        role="Bar staff"
        location="Bar 1"
        start="14:00"
        end="16:00"
        filled={2}
        needed={2}
        status="conflict"
        people={two}
        clashStaffIds={["b"]}
        tabIndex={-1}
      />
    </div>
  );
}

export function ThemesScene() {
  const phase = usePhases(2, 700);
  return (
    <div className="flex h-full items-stretch gap-6 p-10">
      <ThemeCard theme="light" />
      <div
        className={cn(
          "flex flex-1 transition-[opacity,translate] duration-[700ms] ease-enter",
          phase ? "translate-x-0 opacity-100" : "translate-x-10 opacity-0",
        )}
      >
        <ThemeCard theme="dark" />
      </div>
    </div>
  );
}

/* ---------- Motion ---------- */

/** One big card, scaled up so the motion reads from across the room. */
function Stage({ children, className }: { children: ReactNode; className?: string }) {
  return <div className={cn("relative flex h-full items-center justify-center", className)}>{children}</div>;
}

function BigCard(props: Omit<Parameters<typeof ShiftCard>[0], "role" | "start" | "end" | "needed"> & { needed?: number }) {
  return (
    <div className="w-[300px] origin-center scale-[1.7]" data-quiet-covered>
      <ShiftCard
        className="w-full"
        role="Steward"
        location="Gate A"
        start="14:00"
        end="16:00"
        needed={3}
        tabIndex={-1}
        {...props}
      />
    </div>
  );
}

export function MotionDropScene() {
  const phase = usePhases(4, 1000, true);
  const filled = phase >= 2;
  return (
    <Stage>
      <BigCard
        filled={filled ? 3 : 2}
        status={filled ? "filled" : "partly-filled"}
        people={filled ? [...two, mart] : two}
        drop={phase === 1 ? "valid" : undefined}
      />
      <Carried
        name="Mart Saar"
        className={cn(filled && "opacity-0")}
        style={{
          left: 0,
          top: 0,
          translate: phase === 0 ? "720px 420px" : "560px 330px",
          rotate: phase === 1 ? "-3deg" : "0deg",
        }}
      />
    </Stage>
  );
}

export function MotionRollbackScene() {
  const phase = usePhases(4, 1000, true);
  return (
    <Stage className="flex-col gap-24">
      <BigCard
        filled={phase >= 2 ? 2 : 3}
        status={phase >= 2 ? "partly-filled" : "filled"}
        people={phase === 0 ? [...two, mart] : phase === 1 ? [...two, { ...mart, leaving: true }] : two}
      />
      <div
        className={cn(
          "flex items-center gap-3 rounded-8 bg-ink px-5 py-3 text-16 text-canvas shadow-lifted transition-[opacity,translate] duration-slow ease-enter",
          phase >= 1 && phase <= 2 ? "translate-y-0 opacity-100" : "translate-y-3 opacity-0",
        )}
      >
        Couldn&apos;t save. Mart Saar is back in the staff list.
      </div>
    </Stage>
  );
}

export function MotionShakeScene() {
  const phase = usePhases(3, 1200, true);
  return (
    <Stage className="flex-col gap-24">
      <div key={phase === 1 ? "shake" : "still"}>
        <BigCard
          filled={1}
          needed={2}
          status="partly-filled"
          people={two.slice(0, 1)}
          drop={phase === 0 ? "invalid" : undefined}
          dropReason="Siim Mägi's SIA licence expired on 20 Nov."
          shake={phase === 1}
        />
      </div>
      <Carried
        name="Siim Mägi"
        className={cn(phase === 2 && "opacity-0")}
        style={{ left: 0, top: 0, translate: phase === 0 ? "560px 200px" : "760px 120px" }}
      />
    </Stage>
  );
}

const durations = [
  { name: "duration/instant", ms: 100 },
  { name: "duration/quick", ms: 150 },
  { name: "duration/base", ms: 220 },
  { name: "duration/slow", ms: 320 },
];

const easings = [
  { name: "easing/standard", curve: [0.2, 0, 0, 1] },
  { name: "easing/enter", curve: [0, 0, 0, 1] },
  { name: "easing/exit", curve: [0.3, 0, 1, 1] },
];

export function MotionTokensScene() {
  return (
    <div className="flex h-full flex-col justify-center gap-12 px-16">
      <div className="flex flex-col gap-4">
        {durations.map((d, i) => (
          <Arrive key={d.name} delay={i * 180} className="grid grid-cols-[200px_1fr_80px] items-center gap-6">
            <span className="text-16 font-semibold">{d.name}</span>
            <span className="h-3 overflow-hidden rounded-full bg-paper">
              <span
                className="story-grow block h-full rounded-full bg-accent"
                style={{ width: `${(d.ms / 320) * 100}%`, animationDelay: `${300 + i * 180}ms` }}
              />
            </span>
            <span className="text-16 text-muted tabular">{d.ms}ms</span>
          </Arrive>
        ))}
      </div>
      <div className="grid grid-cols-3 gap-6">
        {easings.map((e, i) => {
          const [x1, y1, x2, y2] = e.curve;
          return (
            <Arrive key={e.name} delay={900 + i * 180} className="flex flex-col gap-3 rounded-8 border border-hairline p-5">
              <svg viewBox="-4 -4 108 108" className="h-28 w-full" aria-hidden="true">
                <path d="M0 100 L100 0" stroke="var(--border-hairline)" strokeWidth="1" fill="none" />
                <path
                  d={`M0 100 C${x1 * 100} ${100 - y1 * 100} ${x2 * 100} ${100 - y2 * 100} 100 0`}
                  stroke="var(--accent-default)"
                  strokeWidth="3"
                  fill="none"
                />
              </svg>
              <span className="text-14 font-semibold">{e.name}</span>
              <span className="text-12 text-muted tabular">cubic-bezier({e.curve.join(", ")})</span>
            </Arrive>
          );
        })}
      </div>
    </div>
  );
}

/* ---------- Under the hood ---------- */

export function DataScene() {
  return (
    <div className="grid h-full grid-cols-3 content-center gap-4 px-12">
      {tables.map((t, i) => (
        <Arrive key={t.name} delay={i * 120} className="flex flex-col gap-2 rounded-8 border border-hairline bg-canvas p-4">
          <span className="text-20 font-bold">{t.name}</span>
          <span className="text-14 text-muted tabular">
            {t.columns
              .slice(0, 4)
              .map((c) => c.name)
              .join(", ")}
          </span>
          <span className="text-14">{t.links}</span>
        </Arrive>
      ))}
    </div>
  );
}

export function RaceScene() {
  const phase = usePhases(4, 1000);
  const won = phase >= 2;
  return (
    <Stage>
      <span className="absolute top-16 left-16 text-16 font-semibold">Manager A</span>
      <span className="absolute top-16 right-16 text-16 font-semibold">Manager B</span>
      <div className="w-[300px] scale-[1.5]" data-quiet-covered>
        <ShiftCard
          className="w-full"
          role="Steward"
          location="Gate A"
          start="14:00"
          end="16:00"
          filled={won ? 3 : 2}
          needed={3}
          status={won ? "filled" : "partly-filled"}
          people={won ? [...two, mart] : two}
          tabIndex={-1}
        />
      </div>
      <Carried
        name="Mart Saar"
        className={cn(won && "opacity-0")}
        style={{ left: 0, top: 0, translate: phase === 0 ? "64px 120px" : "300px 300px" }}
      />
      <Carried
        name="Isla Walsh"
        className={cn(phase >= 3 && "opacity-0")}
        style={{ left: 0, top: 0, translate: phase === 0 || phase >= 2 ? "736px 120px" : "500px 330px" }}
      />
      <div
        className={cn(
          "absolute right-16 bottom-14 w-[400px] rounded-8 bg-ink px-5 py-4 text-14 text-canvas shadow-lifted transition-[opacity,translate] duration-slow ease-enter",
          phase >= 2 ? "translate-y-0 opacity-100" : "translate-y-3 opacity-0",
        )}
      >
        <span className="block font-semibold">Gate A just filled</span>
        Mart Saar took the last place. Isla Walsh is still free.
      </div>
    </Stage>
  );
}

const layers = [
  {
    title: "In the browser",
    items: [
      "Next.js App Router",
      "React and strict TypeScript",
      "TanStack Query",
      "dnd-kit, with a keyboard path",
      "Tailwind that only knows the tokens",
    ],
  },
  {
    title: "On the server",
    items: ["REST route handlers", "Zod on every body and query", "Signed session cookie", "Rate limits and security headers"],
  },
  { title: "Where data lives", items: ["MySQL 8 on Railway, Amsterdam", "Redis on Upstash, Frankfurt", "Vercel, Frankfurt"] },
];

export function StackScene() {
  return (
    <div className="flex h-full flex-col justify-center gap-6 px-12">
      <div className="grid grid-cols-3 gap-4">
        {layers.map((l, i) => (
          <Arrive key={l.title} delay={i * 300} className="flex flex-col gap-3 rounded-8 border border-hairline bg-canvas p-5">
            <span className="text-24 font-bold">{l.title}</span>
            <ul className="flex flex-col gap-2">
              {l.items.map((it) => (
                <li key={it} className="text-16 text-muted">
                  {it}
                </li>
              ))}
            </ul>
          </Arrive>
        ))}
      </div>
      <Arrive delay={1100} className="grid grid-cols-3 gap-4">
        <div className="col-span-2 rounded-8 bg-accent px-5 py-4 text-20 font-semibold text-accent-on">
          One rules module: instant feedback in the browser, the final say on the server
        </div>
        <div className="rounded-8 bg-paper px-5 py-4 text-14 text-muted">Idempotency keys in Redis</div>
      </Arrive>
    </div>
  );
}

/* ---------- Claude ---------- */

const parts = ["Design system", "Data model", "API", "The board", "Tests", "This story"];

export function AiTeamScene() {
  const phase = usePhases(parts.length + 1, 450);
  return (
    <div className="flex h-full flex-col justify-center gap-12 px-16">
      <Arrive>
        <p className="font-display text-[5.5rem] leading-[5.5rem] tracking-[-0.04em]">
          <span className="font-bold">Gbemisola</span>
          <br />
          <span className="font-light">and Claude</span>
        </p>
      </Arrive>
      <ul className="flex flex-wrap gap-3">
        {parts.map((p, i) => (
          <li
            key={p}
            className={cn(
              "rounded-full border px-4 py-2 text-16 font-medium transition-[background-color,color,border-color] duration-slow",
              phase > i ? "border-transparent bg-ink text-canvas" : "border-hairline text-muted",
            )}
          >
            {p}
          </li>
        ))}
      </ul>
      <Caption className="text-16">About 24 hours, start to finish.</Caption>
    </div>
  );
}

const crew = [
  { side: "Builders", names: ["Design system", "API and data", "The board"] },
  { side: "Critics", names: ["Design", "Motion", "API and tests", "Copy"] },
];

export function AiCriticsScene() {
  const phase = usePhases(3, 1300);
  return (
    <div className="grid h-full grid-cols-[1fr_1fr_1.1fr] items-center gap-6 px-12">
      {crew.map((c, i) => (
        <Arrive key={c.side} delay={i * 250} className="flex flex-col gap-3">
          <span className="text-14 font-medium text-muted">{c.side}</span>
          {c.names.map((n) => (
            <span key={n} className="rounded-8 border border-hairline bg-canvas px-4 py-3 text-20 font-semibold">
              {n}
            </span>
          ))}
        </Arrive>
      ))}
      <div className="flex flex-col gap-3 rounded-8 border border-hairline bg-canvas p-6">
        <span className="text-14 font-medium text-muted">Design critic, one round</span>
        <span className="font-display text-[5rem] leading-none font-bold tracking-[-0.04em] tabular">
          {phase >= 2 ? "8" : "6"}/10
        </span>
        <span className={cn("text-16 font-semibold", phase >= 2 ? "text-covered" : "text-conflict")}>
          {phase >= 2 ? "Ship it" : "Sent back"}
        </span>
        <span className="text-14 text-muted">
          {phase >= 1 ? "Back to the builder with fixes it can measure." : "It rejects by default."}
        </span>
      </div>
    </div>
  );
}

const caught = [
  "A coverage bar that disagreed with the shifts under it",
  "A worker who could see who took a place",
  "A shift edit that could double-book someone",
];

export function AiCallsScene() {
  return (
    <div className="flex h-full flex-col justify-center gap-10 px-16">
      <div className="flex flex-col">
        <span className="text-14 font-medium text-muted">Bugs the critics caught</span>
        {caught.map((c, i) => (
          <Arrive key={c} delay={200 + i * 300} className="flex items-center gap-4 border-b border-hairline py-5">
            <span className="size-2.5 rounded-full bg-conflict" />
            <span className="text-24 leading-8 font-semibold">{c}</span>
          </Arrive>
        ))}
      </div>
      <Arrive delay={1400}>
        <p className="font-display text-32 leading-10 tracking-[-0.02em]">
          <span className="font-bold">Me:</span> <span className="font-light">scope, design and every trade-off.</span>
        </p>
      </Arrive>
    </div>
  );
}

/* ---------- The data model, coming together ---------- */

/** Where each table sits, following the Figma data model frame, in a 1040 by 660 panel. */
const erdPlace: Record<string, [x: number, y: number]> = {
  event: [40, 36],
  location: [300, 36],
  role: [810, 36],
  audit_log: [40, 330],
  shift: [300, 250],
  assignment: [560, 250],
  staff: [810, 250],
  shift_request: [560, 470],
  licence: [810, 470],
};

/** Where each starts, thrown loosely across the panel: offset and tilt. */
const erdScatter: [dx: number, dy: number, deg: number][] = [
  [160, 120, -9],
  [-120, 220, 7],
  [-260, 160, 12],
  [240, -140, -6],
  [180, -60, 10],
  [-220, -110, -12],
  [-380, 90, 8],
  [-140, -230, -7],
  [-420, -170, 11],
];

const ERD_W = 190;
const ROW = 18;
const erdHeight = (cols: number) => 30 + Math.min(cols, 5) * ROW + 6;

/** The relationships, as right-angled lines between the tables. */
function erdLinks() {
  const h = (name: string) => erdHeight(tables.find((t) => t.name === name)!.columns.length);
  const [ex, ey] = erdPlace.event;
  const [lx, ly] = erdPlace.location;
  const [rx, ry] = erdPlace.role;
  const [sx, sy] = erdPlace.shift;
  const [ax, ay] = erdPlace.assignment;
  const [tx, ty] = erdPlace.staff;
  const [qx, qy] = erdPlace.shift_request;
  const cy = erdPlace.licence[1];
  const [ux, uy] = erdPlace.audit_log;
  return [
    `M${ex + ERD_W} ${ey + 20} H${lx}`,
    `M${ex + ERD_W} ${ey + 46} H${ex + ERD_W + 34} V${sy + 20} H${sx}`,
    `M${ex + 95} ${ey + h("event")} V${uy}`,
    `M${lx + 95} ${ly + h("location")} V${sy}`,
    `M${rx} ${ry + 20} H${ax - 40} V${sy - 24} H${sx + 140} V${sy}`,
    `M${rx + 95} ${ry + h("role")} V${ty}`,
    `M${sx + ERD_W} ${sy + 20} H${ax}`,
    `M${ax + ERD_W} ${ay + 20} H${tx}`,
    `M${sx + ERD_W} ${sy + 80} H${sx + ERD_W + 34} V${qy + 20} H${qx}`,
    `M${tx} ${ty + 80} H${tx - 30} V${qy + 46} H${qx + ERD_W}`,
    `M${tx + 95} ${ty + h("staff")} V${cy}`,
    `M${ux + ERD_W} ${uy + 20} H${ux + ERD_W + 20}`,
  ];
}

/**
 * The nine tables start scattered, glide into the layout from the Figma
 * data model, the relationship lines draw in, then the three tables every
 * drop writes to light up.
 */
export function ErdTogetherScene() {
  const phase = usePhases(4, 1100);
  const links = erdLinks();
  const hot = new Set(["shift", "assignment", "staff"]);
  return (
    <div className="relative h-full">
      <svg aria-hidden="true" viewBox="0 0 1040 660" className="absolute inset-0 h-full w-full">
        {links.map((d, i) => (
          <path
            key={i}
            d={d}
            pathLength={1}
            fill="none"
            stroke="var(--border-strong)"
            strokeWidth="1.5"
            strokeDasharray="1"
            style={{
              strokeDashoffset: phase >= 2 ? 0 : 1,
              transition: `stroke-dashoffset 800ms var(--easing-standard) ${i * 70}ms`,
            }}
          />
        ))}
      </svg>
      {tables.map((t, i) => {
        const [x, y] = erdPlace[t.name];
        const [dx, dy, deg] = erdScatter[i % erdScatter.length];
        const placed = phase >= 1;
        const lit = phase >= 3 && hot.has(t.name);
        return (
          <div
            key={t.name}
            className={cn(
              "absolute overflow-hidden rounded-4 border bg-canvas transition-[transform,border-color,box-shadow] ease-spring",
              lit ? "border-accent" : "border-ink",
            )}
            style={{
              left: x,
              top: y,
              width: ERD_W,
              transform: placed ? "translate(0, 0) rotate(0deg)" : `translate(${dx}px, ${dy}px) rotate(${deg}deg)`,
              transitionDuration: "900ms",
              transitionDelay: placed && phase === 1 ? `${i * 60}ms` : "0ms",
              boxShadow: lit ? "0 0 0 2px var(--accent-default)" : placed ? "none" : "0 12px 30px -10px rgb(0 0 0 / 0.3)",
            }}
          >
            <p className="border-b border-hairline px-3 py-1.5 text-14 font-bold">{t.name}</p>
            <ul className="px-3 py-1">
              {t.columns.slice(0, 5).map((c) => (
                <li key={c.name} className="flex h-[18px] items-center justify-between text-12">
                  <span>{c.name}</span>
                  <span className="text-muted">
                    {c.key ? <span className="mr-1 font-medium text-accent">{c.key}</span> : null}
                    {c.type}
                  </span>
                </li>
              ))}
            </ul>
          </div>
        );
      })}
      <p
        className={cn(
          "absolute right-10 bottom-5 left-10 text-16 text-muted transition-opacity duration-slow",
          phase >= 3 ? "opacity-100" : "opacity-0",
        )}
      >
        From the Figma data model. A drop writes to <span className="font-semibold text-ink">shift</span>,{" "}
        <span className="font-semibold text-ink">assignment</span> and <span className="font-semibold text-ink">staff</span>.
      </p>
    </div>
  );
}
