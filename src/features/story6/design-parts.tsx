"use client";

import { Badge, type BadgeStatus } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { CoverageStrip, type HourCoverage } from "@/components/ui/CoverageStrip";
import { ShiftCard } from "@/components/ui/ShiftCard";

/** The space scale, 4px base. Drawn larger than life so the steps read from across the room. */
export const spaceSteps = [
  { n: 1, px: 4 },
  { n: 2, px: 8 },
  { n: 3, px: 12 },
  { n: 4, px: 16 },
  { n: 6, px: 24 },
  { n: 8, px: 32 },
  { n: 12, px: 48 },
  { n: 16, px: 64 },
];

/** The radii. Shapes are drawn big, so each radius is drawn at the same 5x. */
export const radii = [
  { token: "xs", px: 2 },
  { token: "sm", px: 4 },
  { token: "md", px: 8 },
  { token: "full", px: 999 },
];

/** Space, as bars that grow to their step. */
export function SpacePanel() {
  return (
    <div className="d-space flex w-[max(100vw,820px)] shrink-0 flex-col justify-center gap-[3vh] px-[8vw] pt-16">
      <p className="font-display text-[clamp(2.4rem,min(9vh,7vw),6rem)] leading-none font-bold tracking-[-0.05em]">Space</p>
      <ul className="flex flex-col gap-[1.4vh]">
        {spaceSteps.map((s) => (
          <li key={s.n} className="flex items-center gap-4">
            <span className="w-[clamp(84px,9vw,140px)] shrink-0 text-[clamp(0.85rem,1.2vw,1.1rem)] font-medium">space/{s.n}</span>
            <span className="w-[clamp(44px,4vw,64px)] shrink-0 text-[clamp(0.85rem,1.2vw,1.1rem)] text-[var(--story-muted)] tabular">
              {s.px}px
            </span>
            <span
              className="d-bar block h-[clamp(10px,2.2vh,20px)] origin-left rounded-2 bg-[var(--ink)]"
              style={{ width: `calc(${s.px} * clamp(3px, 0.75vw, 9px))` }}
            />
          </li>
        ))}
      </ul>
    </div>
  );
}

/** Radius, as squares that soften into their corner. */
export function RadiusPanel() {
  return (
    <div className="d-radius flex w-[max(100vw,760px)] shrink-0 flex-col justify-center gap-[5vh] px-[8vw] pt-16">
      <p className="font-display text-[clamp(2.4rem,min(9vh,7vw),6rem)] leading-none font-bold tracking-[-0.05em]">Radius</p>
      <div className="grid grid-cols-2 gap-x-[4vw] gap-y-[4vh] md:flex md:gap-[3vw]">
        {radii.map((r) => (
          <div key={r.token} className="flex flex-col gap-3">
            <span
              data-r={r.px === 999 ? "50%" : `${r.px * 5}px`}
              className="d-shape block size-[clamp(96px,min(22vh,15vw),200px)] border-[3px] border-[var(--ink)]"
              style={{ borderRadius: r.px === 999 ? "50%" : r.px * 5 }}
            />
            <span className="text-[clamp(0.85rem,1.2vw,1.1rem)] font-medium">
              radius/{r.token}
              <span className="ml-2 text-[var(--story-muted)] tabular">{r.px === 999 ? "" : `${r.px}px`}</span>
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}

const people = [
  { id: "1", name: "Ana Tamm" },
  { id: "2", name: "Kofi Mensah" },
  { id: "3", name: "Mari Kask" },
  { id: "4", name: "Joel Price" },
];

const needed = [6, 10, 14, 18, 22, 24, 24, 24, 22, 20, 18, 16, 12, 10, 8, 4];
const assigned = [6, 10, 14, 18, 22, 24, 24, 14, 13, 20, 18, 16, 12, 10, 8, 4];
const hours: HourCoverage[] = needed.map((n, i) => ({ hour: 7 + i, needed: n, assigned: assigned[i] }));
const badges: BadgeStatus[] = ["covered", "short", "conflict", "open", "draft"];

/** The real components from the app, live. Each one pops in as the strip slides past. */
export function ComponentsPanel() {
  return (
    <div className="d-comps flex w-[max(110vw,900px)] shrink-0 flex-col justify-center gap-[3vh] px-[8vw] pt-16">
      <p className="font-display text-[clamp(2.4rem,min(9vh,7vw),6rem)] leading-none font-bold tracking-[-0.05em]">Components</p>
      <div className="flex flex-col gap-[3vh] text-[var(--ink)] lg:[zoom:1.3]" inert>
        <div className="flex flex-wrap items-center gap-5">
          {badges.map((b) => (
            <span key={b} className="d-pop inline-block">
              <Badge status={b} />
            </span>
          ))}
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <span className="d-pop inline-block">
            <Button variant="primary">Assign</Button>
          </span>
          <span className="d-pop inline-block">
            <Button variant="secondary">Remove</Button>
          </span>
          <span className="d-pop inline-block">
            <Button variant="ghost">Clear filters</Button>
          </span>
        </div>
        <div className="flex flex-wrap gap-3">
          <div className="d-pop w-52">
            <ShiftCard role="Steward" start="13:00" end="19:00" filled={2} needed={4} status="partly-filled" people={people.slice(0, 2)} className="w-full" />
          </div>
          <div className="d-pop w-52">
            <ShiftCard role="Steward" start="07:00" end="13:00" filled={4} needed={4} status="filled" people={people} className="w-full" />
          </div>
          <div className="d-pop w-52">
            <ShiftCard
              role="Bar staff"
              start="12:00"
              end="18:00"
              filled={2}
              needed={3}
              status="conflict"
              people={people.slice(2, 4)}
              clashStaffIds={["4"]}
              className="w-full"
            />
          </div>
        </div>
        <div className="d-pop w-[min(80vw,660px)]">
          <CoverageStrip hours={hours} barHeight={56} />
        </div>
      </div>
    </div>
  );
}
