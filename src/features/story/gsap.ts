"use client";

import gsap from "gsap";
import { DrawSVGPlugin } from "gsap/DrawSVGPlugin";
import { MotionPathPlugin } from "gsap/MotionPathPlugin";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { SplitText } from "gsap/SplitText";
import { useEffect, useLayoutEffect, useState, type DependencyList, type RefObject } from "react";

if (typeof window !== "undefined") {
  gsap.registerPlugin(ScrollTrigger, SplitText, MotionPathPlugin, DrawSVGPlugin);
}

export { gsap, ScrollTrigger, SplitText };

/** The window width, updated a moment after a resize ends. Height is ignored so a phone's URL bar doesn't rebuild everything. */
export function useWidth() {
  const [w, setW] = useState(0);
  useEffect(() => {
    let t = 0;
    let last = window.innerWidth;
    const on = () => {
      window.clearTimeout(t);
      t = window.setTimeout(() => {
        if (window.innerWidth !== last) setW((last = window.innerWidth));
      }, 250);
    };
    window.addEventListener("resize", on);
    return () => {
      window.clearTimeout(t);
      window.removeEventListener("resize", on);
    };
  }, []);
  return w;
}

let refreshQueued = 0;
/** After a rebuild, the pins below it need new positions. */
function queueRefresh() {
  cancelAnimationFrame(refreshQueued);
  refreshQueued = requestAnimationFrame(() => {
    ScrollTrigger.sort();
    ScrollTrigger.refresh();
  });
}

/**
 * Builds a section's GSAP work inside a context scoped to its element, and
 * reverts all of it (tweens, ScrollTriggers, pins, split text) on unmount.
 * It rebuilds when the window width changes, so every measured path is
 * measured again on clean layout.
 */
export function useGsap(
  scope: RefObject<HTMLElement | null>,
  /** `rebuilt` is true when this run follows a resize rather than the first visit. */
  build: (el: HTMLElement, reduced: boolean, rebuilt: boolean) => void | (() => void),
  deps: DependencyList = [],
) {
  const width = useWidth();
  useLayoutEffect(() => {
    const el = scope.current;
    if (!el) return;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let cleanup: void | (() => void);
    const ctx = gsap.context(() => {
      cleanup = build(el, reduced, width > 0);
    }, el);
    if (width) queueRefresh();
    return () => {
      cleanup?.();
      ctx.revert();
    };
    // The build function is recreated each render; deps decide when it reruns.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [width, ...deps]);
}
