"use client";

import Link from "next/link";
import { cn } from "@/lib/cn";
import { APP_URL, FIGMA_URL } from "@/lib/links";

const pill =
  "inline-flex h-9 items-center rounded-full px-4 text-14 font-medium transition-[background-color,color,opacity,border-color] duration-base focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--story-fg)]";
const outline = "border border-[color-mix(in_srgb,var(--story-fg)_35%,transparent)] hover:border-[var(--story-fg)]";

export function StoryBar({ sound }: { sound?: { on: boolean; toggle: () => void } }) {
  return (
    <header className="fixed inset-x-0 top-0 z-30 flex h-16 items-center justify-between px-5 md:px-8">
      <Link
        href="/"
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
