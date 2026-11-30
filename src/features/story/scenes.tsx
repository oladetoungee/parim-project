"use client";

import type { CSSProperties, ReactNode } from "react";
import { Avatar } from "@/components/ui/Avatar";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { CoverageStrip, type HourCoverage } from "@/components/ui/CoverageStrip";
import { ShiftCard, type ShiftStatus } from "@/components/ui/ShiftCard";
import { cn } from "@/lib/cn";

/*
 * The screens inside the story's browser frame. Each is drawn at 1200 by 720
 * with the real UI kit (shift cards, coverage strip, badges, buttons), so the
 * motion you see is the product's own: a face springing onto a card, the
 * count rolling, the conflict shake. `step` is how far the reader has
 * scrolled through the chapter.
 */

const people = [
  "Kadri Tamm",
  "Mart Saar",
  "Liis Sepp",
  "Oliver Hughes",
  "Priya Shah",
  "Siim Mägi",
  "Amelia Clarke",
  "Rasmus Kask",
  "Isla Walsh",
  "Chidi Okafor",
  "Triin Kukk",
  "Jack Turner",
  "Helen Rebane",
  "Femi Adeyemi",
  "Karl Ilves",
  "Sophie Bennett",
  "Jaan Pärn",
  "Grace Murray",
  "Toomas Lepik",
  "Ella Reid",
].map((name, i) => ({ id: `p${i}`, name }));

function crew(from: number, count: number) {
  return Array.from({ length: count }, (_, i) => people[(from + i) % people.length]);
}

function statusOf(filled: number, needed: number): ShiftStatus {
  if (filled >= needed) return "filled";
  return filled === 0 ? "open" : "partly-filled";
}

/* ---------- The product's frame: the sidebar and the page around a scene. ---------- */

const nav = ["Schedule", "People", "Requests"] as const;

export function AppChrome({
  page = "Schedule",
  requests = 1,
  bare = false,
  children,
}: {
  page?: (typeof nav)[number];
  requests?: number;
  /** No sidebar: the chapters zoom in on one part of the page so it reads at full size. */
  bare?: boolean;
  children: ReactNode;
}) {
  return (
    <div className="flex h-full bg-canvas text-ink">
      <aside hidden={bare} className="flex w-[208px] shrink-0 flex-col border-r border-hairline px-4 py-5">
        <span className="px-2 font-display text-20 leading-7 tracking-[-0.02em]">
          <span className="font-bold">Parim</span>
          <span className="font-light">Shift</span>
        </span>
        <ul className="mt-8 flex flex-col gap-1">
          {nav.map((item) => (
            <li
              key={item}
              className={cn(
                "flex h-9 items-center justify-between rounded-4 px-2 text-14",
                item === page ? "bg-hover font-semibold text-ink" : "font-medium text-muted",
              )}
            >
              {item}
              {item === "Requests" && requests > 0 ? (
                <span className="inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-short-tint px-1.5 text-12 font-semibold tabular">
                  {requests}
                </span>
              ) : null}
            </li>
          ))}
        </ul>
        <div className="mt-auto border-t border-hairline px-2 pt-4">
          <p className="text-14 font-semibold">Autumn race day</p>
          <p className="text-12 text-muted">Sat 5 Dec, Riverbank</p>
        </div>
      </aside>
      <main className="flex min-w-0 flex-1 flex-col px-8 pt-6">{children}</main>
    </div>
  );
}

function Toolbar({ covered = 38 }: { covered?: number }) {
  return (
    <div className="flex items-end justify-between">
      <div>
        <h3 className="font-display text-24 leading-8 tracking-[-0.02em]">
          <span className="font-bold">Autumn</span> <span className="font-light">race day</span>
        </h3>
        <p className="text-12 text-muted">Saturday 5 December, Riverbank Racecourse</p>
      </div>
      <p className="text-14 text-muted">
        <span className="font-display text-24 leading-8 font-bold tracking-[-0.02em] text-ink tabular">{covered} of 42</span>{" "}
        shifts covered
      </p>
    </div>
  );
}

/* ---------- The board, as the hero shows it. ---------- */

const FIRST_HOUR = 7;
const HOURS = 12;
const GUTTER = 88;
const HOUR_W = 70;

type Spec = [start: number, end: number, role: string, filled: number, needed: number];

const rows: { location: string; shifts: Spec[] }[] = [
  {
    location: "Gate A",
    shifts: [
      [7, 13, "Steward", 4, 4],
      [14, 16, "Steward", 1, 3],
      [16, 19, "Steward", 3, 3],
    ],
  },
  {
    location: "Gate B",
    shifts: [
      [7, 13, "Steward", 3, 3],
      [13, 19, "Steward", 3, 3],
    ],
  },
  {
    location: "Bar 1",
    shifts: [
      [8, 14, "Bar staff", 3, 3],
      [14, 16, "Bar staff", 0, 2],
      [16, 19, "Bar staff", 4, 4],
    ],
  },
  {
    location: "Bar 2",
    shifts: [
      [9, 13, "Bar staff", 2, 2],
      [14, 16, "Bar staff", 1, 3],
      [16, 19, "Bar staff", 3, 3],
    ],
  },
  {
    location: "Security",
    shifts: [
      [7, 13, "Security", 3, 3],
      [14, 16, "Security", 1, 2],
      [16, 19, "Security", 3, 3],
    ],
  },
];

const hh = (h: number) => `${String(h).padStart(2, "0")}:00`;

/** Hours 07:00 to 18:00, with the gap at the feature race. */
const dayHours: HourCoverage[] = [
  [7, 22, 22],
  [8, 28, 28],
  [9, 36, 36],
  [10, 42, 42],
  [11, 48, 48],
  [12, 52, 52],
  [13, 52, 52],
  [14, 55, 48],
  [15, 55, 48],
  [16, 50, 50],
  [17, 46, 46],
  [18, 40, 40],
].map(([hour, needed, assigned]) => ({ hour, needed, assigned }));

/**
 * The whole race day. `focus` dims what the step isn't about: "places" lights
 * the six locations, "gaps" leaves only the four short shifts at full strength.
 */
export function BoardScene({ focus = "none", bare = false }: { focus?: "none" | "places" | "gaps"; bare?: boolean }) {
  let n = 0;
  return (
    <AppChrome bare={bare}>
      <Toolbar />
      <div className="mt-5 flex">
        <span className="shrink-0 pt-6 text-12 text-muted" style={{ width: GUTTER }}>
          By hour
        </span>
        <div style={{ width: HOURS * HOUR_W - 4 }}>
          <StripOnly hours={dayHours} barHeight={28} />
        </div>
      </div>
      <div className="mt-2 border-b border-hairline" />
      {rows.map((row, r) => (
        <div key={row.location} className="relative flex h-[92px] items-center border-b border-hairline">
          <span
            className={cn(
              "shrink-0 text-14 font-semibold transition-[color,font-size] duration-slow",
              focus === "places" && "text-20 text-accent",
            )}
            style={{ width: GUTTER }}
          >
            {row.location}
          </span>
          {row.shifts.map(([start, end, role, filled, needed]) => {
            const delay = 300 + (n++ % 14) * 50;
            const short = filled < needed;
            const dim = (focus === "gaps" && !short) || focus === "places";
            return (
              <div
                key={start}
                className={cn("story-pop absolute transition-opacity duration-slow", dim && "opacity-25")}
                style={
                  {
                    left: GUTTER + (start - FIRST_HOUR) * HOUR_W,
                    width: (end - start) * HOUR_W - 4,
                    animationDelay: `${delay}ms`,
                  } as CSSProperties
                }
              >
                <ShiftCard
                  className="w-full"
                  role={role}
                  start={hh(start)}
                  end={hh(end)}
                  filled={filled}
                  needed={needed}
                  status={statusOf(filled, needed)}
                  people={crew(r * 3 + start, filled)}
                  selected={focus === "gaps" && short}
                  tabIndex={-1}
                />
              </div>
            );
          })}
        </div>
      ))}
    </AppChrome>
  );
}

/** The strip without its legend, for small placements. */
function StripOnly({ hours, barHeight, activeHour }: { hours: HourCoverage[]; barHeight: number; activeHour?: number | null }) {
  return <CoverageStrip hours={hours} barHeight={barHeight} activeHour={activeHour ?? null} className="[&>ul]:hidden" />;
}

/* ---------- Chapter: workers ask, you approve. ---------- */

function Phone({ children }: { children: ReactNode }) {
  return (
    <div className="flex h-[600px] w-[300px] shrink-0 flex-col overflow-hidden rounded-[40px] border-[8px] border-[var(--ink)] bg-canvas">
      <div className="flex h-8 items-center justify-between px-6 text-12 font-semibold">
        <span>09:41</span>
        <span className="h-4 w-16 rounded-full bg-ink" />
        <span>5G</span>
      </div>
      {children}
    </div>
  );
}

/** The worker's phone. Sits outside the browser, over its left edge. */
/** A fingertip on a touch screen, as screen recordings show it. "tap" presses down. */
function Fingertip({ state }: { state: "off" | "hover" | "tap" }) {
  return (
    <span
      aria-hidden="true"
      className={cn(
        "pointer-events-none absolute top-1/2 left-1/2 z-20 size-11 rounded-full bg-[rgb(17_17_20/0.28)] ring-2 ring-[rgb(255_255_255/0.85)]",
        "transition-[opacity,scale,translate] duration-[450ms] ease-standard",
        state === "off"
          ? "translate-x-[30px] translate-y-[60px] scale-100 opacity-0"
          : "-translate-x-1/2 -translate-y-1/2 opacity-100",
        state === "tap" ? "scale-75" : "scale-100",
      )}
    />
  );
}

/** A mouse pointer, for the manager's side. "press" clicks. */
function Pointer({ state }: { state: "off" | "hover" | "press" }) {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 24 24"
      width="28"
      height="28"
      className={cn(
        "pointer-events-none absolute top-1/2 left-1/2 z-20 transition-[opacity,translate,scale] duration-[500ms] ease-standard",
        state === "off" ? "translate-x-[80px] translate-y-[90px] opacity-0" : "translate-x-[2px] translate-y-[2px] opacity-100",
        state === "press" ? "scale-90" : "scale-100",
      )}
    >
      <path
        d="M4 2l15 11-6.5 1.2L16 21l-3 1.3-3.4-6.9L4 20z"
        fill="var(--text-primary)"
        stroke="var(--bg-canvas)"
        strokeWidth="1.5"
      />
    </svg>
  );
}

export function RequestsPhone({
  step,
  finger = "off",
  toast = true,
}: {
  step: number;
  finger?: "off" | "hover" | "tap";
  /** Off when the message is drawn outside the phone instead. */
  toast?: boolean;
}) {
  const asked = step >= 1;
  const approved = step >= 2;
  return (
    <Phone>
      <div className="relative flex flex-1 flex-col gap-4 px-4 pt-3">
        <p className="font-display text-20 leading-7 tracking-[-0.02em]">
          <span className="font-bold">My</span> <span className="font-light">shifts</span>
        </p>
        <ShiftCard
          className="w-full"
          role="Steward"
          location="Gate B"
          start="07:00"
          end="13:00"
          filled={3}
          needed={3}
          status="filled"
          people={[{ id: "me" }, { id: "x1" }, { id: "x2" }]}
          tabIndex={-1}
        />
        <p className="mt-2 text-14 font-semibold">Open shifts you can take</p>
        <div className="flex flex-col gap-3 rounded-4 border border-hairline p-3">
          <div className="flex items-center justify-between">
            <span className="text-14 font-semibold">Bar staff, Bar 2</span>
            <Badge status="short" />
          </div>
          <span className="text-14 text-muted tabular">14:00 to 16:00, {approved ? 2 : 1} of 3 filled</span>
          <div className="relative">
            <Button
              tabIndex={-1}
              variant={asked ? "secondary" : "primary"}
              size="sm"
              className={cn("w-full transition-[scale] duration-instant", finger === "tap" && "scale-[0.97]")}
            >
              {approved ? "You're on this shift" : asked ? "Requested" : "Request shift"}
            </Button>
            <Fingertip state={finger} />
          </div>
        </div>
        {/* What the worker sees after tapping, then after the manager approves. */}
        <div
          hidden={!toast}
          className={cn(
            "absolute inset-x-4 bottom-5 rounded-8 bg-ink px-4 py-3 text-14 text-canvas shadow-lifted transition-[opacity,translate] duration-slow ease-enter",
            asked ? "translate-y-0 opacity-100" : "translate-y-4 opacity-0",
          )}
        >
          {approved ? "Approved. You're on Bar 2 at 14:00." : "Request sent. Your manager will see it."}
        </div>
      </div>
    </Phone>
  );
}

/** The manager's request list, in the browser. */
export function RequestsScene({ step, pointer = "off" }: { step: number; pointer?: "off" | "hover" | "press" }) {
  const asked = step >= 1;
  const approved = step >= 2;
  return (
    <AppChrome bare>
      <div className="flex flex-1 flex-col pl-28">
        <h3 className="font-display text-32 leading-9 font-bold tracking-[-0.02em]">Requests</h3>
        <p className="text-14 text-muted">Approve a request to put that person on the shift.</p>
        <ul className="mt-6 flex flex-col border-t border-hairline">
          <RequestRow
            name="Mari Kask"
            what="Bar staff at Bar 2, 14:00 to 16:00"
            state={approved ? "approved" : "waiting"}
            pointer={pointer}
            className={cn(
              "transition-[opacity,translate] duration-slow ease-enter",
              asked ? "translate-x-0 opacity-100" : "translate-x-6 opacity-0",
            )}
          />
          <RequestRow name="Jack Turner" what="Steward at Gate A, 14:00 to 16:00" state="warn" />
        </ul>
        <div
          className={cn(
            "mt-auto mb-6 flex items-center gap-3 self-start rounded-8 bg-ink px-4 py-3 text-14 text-canvas shadow-lifted transition-[opacity,translate] duration-slow ease-enter",
            approved ? "translate-y-0 opacity-100" : "translate-y-4 opacity-0",
          )}
        >
          Mari Kask is on Bar 2, 14:00 to 16:00.
          <span className="font-semibold underline underline-offset-4">Undo</span>
        </div>
      </div>
    </AppChrome>
  );
}

function RequestRow({
  name,
  what,
  state,
  pointer = "off",
  className,
}: {
  name: string;
  what: string;
  state: "waiting" | "approved" | "warn";
  pointer?: "off" | "hover" | "press";
  className?: string;
}) {
  return (
    <li className={cn("flex items-center gap-4 border-b border-hairline py-3", className)}>
      <Avatar name={name} decorative />
      <span className="flex flex-1 flex-col">
        <span className="text-14 font-semibold">{name}</span>
        <span className="text-14 text-muted tabular">{what}</span>
        {state === "warn" ? <span className="text-12">Needs a reason: 9 hours of rest after his last shift.</span> : null}
      </span>
      {state === "approved" ? (
        <Badge status="covered" />
      ) : (
        <span className="relative">
          <Button
            tabIndex={-1}
            size="sm"
            variant="primary"
            className={cn("transition-[scale] duration-instant", pointer === "press" && "scale-95")}
          >
            Approve
          </Button>
          <Pointer state={pointer} />
        </span>
      )}
    </li>
  );
}

