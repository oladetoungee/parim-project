"use client";

import { useRef } from "react";
import { tables } from "@/features/decisions/DataModel";
import { Scaled } from "@/features/story/Device";
import { gsap, useGsap } from "./gsap";
import { Dot, Key, Title } from "./ui";

/** Where each table sits, following the Figma data model frame, in a 1040 by 660 box. */
const place: Record<string, [x: number, y: number]> = {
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
const TW = 190;
const ROW = 18;
const th = (cols: number) => 30 + Math.min(cols, 5) * ROW + 6;
const hot = new Set(["shift", "assignment", "staff"]);

function links() {
  const h = (name: string) =>
    th(tables.find((t) => t.name === name)!.columns.length);
  const [ex, ey] = place.event;
  const [lx, ly] = place.location;
  const [rx, ry] = place.role;
  const [sx, sy] = place.shift;
  const [ax, ay] = place.assignment;
  const [tx, ty] = place.staff;
  const [qx, qy] = place.shift_request;
  const cy = place.licence[1];
  const [ux, uy] = place.audit_log;
  return [
    `M${ex + TW} ${ey + 20} H${lx}`,
    `M${ex + TW} ${ey + 46} H${ex + TW + 34} V${sy + 20} H${sx}`,
    `M${ex + 95} ${ey + h("event")} V${uy}`,
    `M${lx + 95} ${ly + h("location")} V${sy}`,
    `M${rx} ${ry + 20} H${ax - 40} V${sy - 24} H${sx + 140} V${sy}`,
    `M${rx + 95} ${ry + h("role")} V${ty}`,
    `M${sx + TW} ${sy + 20} H${ax}`,
    `M${ax + TW} ${ay + 20} H${tx}`,
    `M${sx + TW} ${sy + 80} H${sx + TW + 34} V${qy + 20} H${qx}`,
    `M${tx} ${ty + 80} H${tx - 30} V${qy + 46} H${qx + TW}`,
    `M${tx + 95} ${ty + h("staff")} V${cy}`,
    `M${ux + TW} ${uy + 20} H${ux + TW + 20}`,
  ];
}

const rowA = ["Next.js", "TypeScript", "TanStack Query", "dnd-kit", "Tailwind"];
const rowB = ["MySQL", "Drizzle", "Redis", "Zod", "Vitest", "Playwright"];

/**
 * Under the hood, in two moves. The data model builds itself as you scroll.
 * Then the stack rolls past in two huge rows going opposite ways, driven by
 * the scroll, and the pin holds until every word has crossed the screen.
 */
export function Hood() {
  const ref = useRef<HTMLElement>(null);

  useGsap(ref, (el, reduced) => {
    const q = gsap.utils.selector(el);
    const vw = () => el.clientWidth;
    const rowW = (sel: string) => q(sel)[0].scrollWidth;
    // A word's width without the gap after it.
    const word = (sel: string, at: "first" | "last") => {
      const w = q(`${sel} > span:${at}-child`)[0];
      return w.offsetWidth - parseFloat(getComputedStyle(w).paddingRight);
    };
    const edge = 20;
    // Each row starts with its first word whole on screen and ends with its last word whole on
    // screen, so every word comes all the way in and the row never stops on a cut word.
    const startA = () =>
      Math.min(vw() * 0.3, vw() - edge - word(".h-row-a", "first"));
    const endA = () =>
      Math.max(vw() * 0.7, edge + word(".h-row-a", "last")) - rowW(".h-row-a");
    const startB = () =>
      Math.max(vw() * 0.7, edge + word(".h-row-b", "last")) - rowW(".h-row-b");
    const endB = () =>
      Math.min(vw() * 0.3, vw() - edge - word(".h-row-b", "first"));
    const pan = () => Math.max(startA() - endA(), endB() - startB());

    // Scroll for the data model, then scroll in step with how far the rows travel.
    const erd = () => window.innerHeight * 2;
    const stack = () => pan() * 0.75;

    const tl = gsap.timeline({
      defaults: { ease: "power2.inOut" },
      scrollTrigger: {
        trigger: el,
        start: "top top",
        end: () => `+=${erd() + stack()}`,
        scrub: 0.7,
        pin: true,
        invalidateOnRefresh: true,
      },
    });

    // The tables fly in from all sides and settle into the Figma layout.
    tl.from(
      q(".h-table"),
      {
        x: () => (reduced ? 0 : gsap.utils.random(-700, 700)),
        y: () => (reduced ? 0 : gsap.utils.random(-500, 500)),
        rotate: () => (reduced ? 0 : gsap.utils.random(-40, 40)),
        opacity: 0,
        duration: 1.2,
        stagger: 0.05,
        ease: "power3.out",
      },
      0.1,
    )
      .from(q(".h-link"), {
        drawSVG: 0,
        duration: 0.8,
        stagger: 0.05,
        ease: "none",
      })
      .to(q(".h-table.is-hot"), {
        backgroundColor: "var(--ink)",
        color: "var(--white)",
        duration: 0.3,
        stagger: 0.1,
      })
      .to({}, { duration: 0.5 })
      .to([q(".h-erd"), q(".h-title")], {
        scale: 0.85,
        opacity: 0,
        duration: 0.6,
        ease: "power2.in",
      })
      .fromTo(
        q(".h-stack"),
        { opacity: 0, y: reduced ? 0 : 80 },
        { opacity: 1, y: 0, duration: 0.4, ease: "power3.out" },
      );

    // The rows move with the scroll, given as much of it as their length needs.
    const run = (stack() / erd()) * tl.duration();
    if (reduced) {
      // No travel: the words wrap and simply fade in with the stack.
      gsap.set([q(".h-row-a"), q(".h-row-b")], {
        flexWrap: "wrap",
        width: "100%",
        whiteSpace: "normal",
        paddingInline: 20,
        fontSize: "clamp(2.5rem,6vw,6rem)",
      });
      tl.to({}, { duration: run });
      return;
    }
    tl.fromTo(
      q(".h-row-a"),
      { x: startA },
      { x: endA, duration: run, ease: "none" },
    )
      .fromTo(
        q(".h-row-b"),
        { x: startB },
        { x: endB, duration: run, ease: "none" },
        "<",
      )
      .to({}, { duration: 0.3 });
  });

  const ln = links();

  return (
    <section
      ref={ref}
      data-palette="blue"
      aria-labelledby="s6-hood"
      className="relative h-dvh overflow-hidden"
    >
      {/* 1. The data model. */}
      <div className="h-title absolute top-[10vh] left-5 z-10 flex flex-col gap-3 md:left-8 lg:left-16">
        <Title className="text-[clamp(2.6rem,6vw,6rem)]">
          <span id="s6-hood">
            The data <Key>model</Key>
            <Dot />
          </span>
        </Title>
      </div>
      <div className="h-erd absolute inset-x-0 top-[22vh] mx-auto w-[min(92vw,90vh,1100px)]">
        <Scaled width={1040} height={660} className="overflow-visible">
          <svg
            aria-hidden="true"
            viewBox="0 0 1040 660"
            className="absolute inset-0 h-full w-full overflow-visible"
          >
            {ln.map((d, i) => (
              <path
                key={i}
                className="h-link"
                d={d}
                fill="none"
                stroke="var(--white)"
                strokeWidth="2"
              />
            ))}
          </svg>
          {tables.map((t) => {
            const [x, y] = place[t.name];
            return (
              <div
                key={t.name}
                className={`h-table absolute overflow-hidden rounded-[6px] bg-[var(--white)] text-[var(--ink)] ${hot.has(t.name) ? "is-hot" : ""}`}
                style={{
                  left: x,
                  top: y,
                  width: TW,
                  boxShadow: "0 8px 24px -12px rgb(0 0 0 / 0.2)",
                }}
              >
                <p className="border-b border-[color-mix(in_srgb,currentColor_15%,transparent)] px-3 py-1.5 text-14 font-bold">
                  {t.name}
                </p>
                <ul className="px-3 py-1">
                  {t.columns.slice(0, 5).map((c) => (
                    <li
                      key={c.name}
                      className="flex h-[18px] items-center justify-between text-12"
                    >
                      <span>{c.name}</span>
                      <span className="opacity-55">{c.type}</span>
                    </li>
                  ))}
                </ul>
              </div>
            );
          })}
        </Scaled>
      </div>

      {/* 2. The stack. */}
      <div
        aria-hidden="true"
        className="h-stack pointer-events-none absolute inset-0 flex flex-col justify-center gap-[3vh] opacity-0"
      >
        {[rowA, rowB].map((row, n) => (
          <p
            key={n}
            className={`${n ? "h-row-b font-light" : "h-row-a font-bold"} flex w-max font-display text-[clamp(3rem,11vw,11rem)] leading-none tracking-[-0.05em] whitespace-nowrap`}
          >
            {row.map((w, i) => (
              <span key={i} className="pr-[0.5em] last:pr-0">
                {w}
              </span>
            ))}
          </p>
        ))}
      </div>
      <p className="sr-only">Built with {[...rowA, ...rowB].join(", ")}.</p>
    </section>
  );
}
