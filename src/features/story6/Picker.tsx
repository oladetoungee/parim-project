"use client";

import { useEffect, useLayoutEffect, useState, type RefObject } from "react";
import { cn } from "@/lib/cn";

/**
 * Picks one of several versions of a chapter, remembered in the URL
 * (?opening=2&screens=3), so a link can point at a choice. `take` changes
 * on every pick, so keying a component on it replays it.
 */
export function useVariant(key: string, count: number) {
  const [index, setIndex] = useState(0);
  const [take, setTake] = useState(0);
  useLayoutEffect(() => {
    const n = Number(new URLSearchParams(window.location.search).get(key));
    // Read after hydration on purpose: the server can't see the query, and a mismatch would be worse.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    if (n >= 1 && n <= count) setIndex(n - 1);
  }, [key, count]);
  const choose = (i: number) => {
    setIndex(i);
    setTake((t) => t + 1);
    const url = new URL(window.location.href);
    url.searchParams.set(key, String(i + 1));
    window.history.replaceState(null, "", url);
  };
  return { index, take, choose };
}

/**
 * The bar for choosing between versions of a chapter. It sits at the bottom
 * of the screen only while that chapter is on screen. Picking the current
 * version again replays it.
 */
export function Picker({
  label,
  names,
  index,
  onChoose,
  target,
}: {
  label: string;
  names: string[];
  index: number;
  onChoose: (i: number) => void;
  /** The chapter (or its pin spacer's child) this picker belongs to. */
  target: RefObject<HTMLElement | null>;
}) {
  const [shown, setShown] = useState(false);
  useEffect(() => {
    const check = () => {
      const el = target.current;
      if (!el) return;
      // A pinned chapter's own box stays put while pinned, so measure its spacer when it has one.
      const box = (el.parentElement?.classList.contains("pin-spacer") ? el.parentElement : el).getBoundingClientRect();
      const vh = window.innerHeight;
      setShown(box.top < vh * 0.5 && box.bottom > vh * 0.5);
    };
    check();
    window.addEventListener("scroll", check, { passive: true });
    window.addEventListener("resize", check);
    return () => {
      window.removeEventListener("scroll", check);
      window.removeEventListener("resize", check);
    };
  }, [target]);
  return (
    <nav
      aria-label={`Choose ${label.toLowerCase()}`}
      className={cn(
        "fixed bottom-4 left-1/2 z-40 flex max-w-[calc(100vw-2rem)] -translate-x-1/2 items-center gap-1 overflow-x-auto rounded-full bg-[var(--ink)] p-1 text-14 text-[var(--white)] ring-1 ring-[rgb(255_255_255/0.14)] transition-[opacity,translate] duration-base",
        shown ? "opacity-100" : "pointer-events-none translate-y-4 opacity-0",
      )}
      style={{ boxShadow: "0 12px 30px -10px rgb(0 0 0 / 0.5)" }}
    >
      <span className="hidden px-3 whitespace-nowrap text-[var(--ink-muted)] sm:inline">{label}</span>
      {names.map((n, i) => (
        <button
          key={n}
          type="button"
          onClick={() => onChoose(i)}
          aria-pressed={i === index}
          title={i === index ? `Replay ${n}` : n}
          className={cn(
            "h-8 shrink-0 rounded-full px-3 font-medium whitespace-nowrap transition-colors duration-base",
            i === index ? "bg-[var(--white)] text-[var(--ink)]" : "hover:bg-[var(--ink-raised)]",
          )}
        >
          <span className="tabular">{i + 1}</span>
          <span className="ml-1.5 hidden md:inline">{n}</span>
        </button>
      ))}
    </nav>
  );
}
