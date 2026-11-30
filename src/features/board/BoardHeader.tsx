"use client";

import type { Board } from "@/server/db/queries";
import { coverageSentence } from "./board-math";

/** "Autumn race day": the first word heavy, the rest light. */
export function HeavyLight({ text, className }: { text: string; className?: string }) {
  const [first, ...rest] = text.split(" ");
  return (
    <span className={className}>
      <span className="font-bold">{first}</span>
      {rest.length ? <span className="font-light"> {rest.join(" ")}</span> : null}
    </span>
  );
}

/** Mobile: the strip doesn't fit, so the same data becomes a sentence. */
export function CoverageSummary({ board }: { board: Board }) {
  return (
    <section aria-label="Coverage by hour" className="flex flex-col gap-1">
      <h2 className="text-16 leading-6 font-semibold text-ink">Coverage by hour</h2>
      <p className="text-14 text-ink">{coverageSentence(board.coverage)}</p>
    </section>
  );
}

export type Filters = { roleId: number | null; locationId: number | null; onlyShort: boolean };

