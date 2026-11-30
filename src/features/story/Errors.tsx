"use client";

import { useRef, useState } from "react";
import { StatusDot } from "@/components/ui/Badge";
import { CloseIcon } from "@/components/ui/icons";
import { ShiftCard } from "@/components/ui/ShiftCard";
import { StaffRow } from "@/components/ui/StaffRow";
import { cn } from "@/lib/cn";
import { gsap, SplitText, useGsap } from "./gsap";
import { Dot, Key, Title } from "./ui";

/** The board's own words for this drop (src/features/board/dnd.ts and src/lib/rules.ts). */
const why = "Siim Mägi's SIA licence expired on 20 Nov.";

/** Where the drag is, read from the timeline: 0 idle, 1 carrying, 2 over the card, 3 refused. */
type Phase = 0 | 1 | 2 | 3;

/**
 * User experience, told in two rules. First the soft one: a dialog asks for
 * a reason, one is typed, and it's kept with the shift. Then the hard one,
 * on the board itself: Siim is dragged onto a Security shift, the card says
 * why not while he hovers, refuses the drop with the product's shake, and
 * he rolls back to the staff list.
 */
export function Errors() {
  const ref = useRef<HTMLElement>(null);
  const [phase, setPhase] = useState<Phase>(0);

  useGsap(ref, (el, reduced) => {
    const q = gsap.utils.selector(el);
    const typed = SplitText.create(q(".e-typed"), { type: "words,chars", aria: "hidden" });

    // Where the lifted row starts (on Siim's row) and where it is let go (over the card),
    // measured against the board so the board's own entrance doesn't move them.
    // The board is zoomed on large screens, and the ghost moves in the board's own pixels.
    const at = (sel: string) => {
      const board = q(".e-board")[0];
      const b = board.getBoundingClientRect();
      const z = b.width / board.offsetWidth || 1;
      const r = q(sel)[0].getBoundingClientRect();
      return {
        x: (r.left - b.left) / z,
        y: (r.top - b.top) / z,
        w: r.width / z,
        h: r.height / z,
      };
    };
    const home = { x: () => at(".e-src").x, y: () => at(".e-src").y };
    const over = {
      x: () => {
        const r = at(".e-target");
        return r.x + r.w * 0.42;
      },
      y: () => {
        const r = at(".e-target");
        return r.y + r.h * 0.5;
      },
    };
    let was: Phase = 0;
    const tl = gsap.timeline({
      defaults: { ease: "power2.inOut" },
      onUpdate: () => {
        const t = tl.time();
        const p: Phase =
          t >= tl.labels.refused
            ? 3
            : t >= tl.labels.over
              ? 2
              : t >= tl.labels.lift
                ? 1
                : 0;
        if (p !== was) setPhase((was = p));
      },
      scrollTrigger: {
        trigger: el,
        start: "top top",
        end: "+=320%",
        scrub: 0.6,
        pin: true,
        invalidateOnRefresh: true,
      },
    });

    // The soft rule asks for a reason, and keeps it.
    tl.from(
      q(".e-title"),
      { y: 50, opacity: 0, duration: 0.4, ease: "power3.out" },
      0,
    )
      .fromTo(
        q(".e-dialog"),
        {
          y: reduced ? 0 : "90vh",
          rotate: reduced ? 0 : 6,
          opacity: reduced ? 0 : 1,
        },
        { y: 0, rotate: 0, opacity: 1, duration: 0.8, ease: "power3.out" },
        0.1,
      )
      .from(q(".e-tag-soft"), { y: 20, opacity: 0, duration: 0.3 }, "<0.4")
      .from(typed.chars, {
        opacity: 0,
        duration: 0.01,
        stagger: 0.02,
        ease: "none",
      })
      .to(q(".e-anyway"), { scale: 0.94, duration: 0.1 }, "+=0.2")
      .to(q(".e-anyway"), { scale: 1, duration: 0.15 })
      .to(q(".e-kept"), { opacity: 1, y: 0, duration: 0.3 }, "<")
      .to({}, { duration: 0.5 })
      .to([q(".e-tag-soft"), q(".e-dialog")], {
        y: "-40vh",
        opacity: 0,
        duration: 0.5,
        ease: "power2.in",
        stagger: 0.04,
      })

      // The hard rule, on the board: carried over, told why, refused, sent back.
      .fromTo(
        q(".e-hard"),
        { y: reduced ? 0 : "30vh", opacity: 0 },
        { y: 0, opacity: 1, duration: 0.6, ease: "power3.out" },
      )
      .to({}, { duration: 0.2 })
      .addLabel("lift")
      .fromTo(
        q(".e-ghost"),
        { width: () => at(".e-src").w, x: home.x, y: home.y },
        { opacity: 1, duration: reduced ? 0.2 : 0.01 },
        "lift",
      )
      .to(q(".e-src"), { opacity: 0.3, duration: 0.2 }, "lift")
      .to(
        q(".e-ghost"),
        { x: over.x, duration: reduced ? 0.01 : 1, ease: "power1.inOut" },
        "lift+=0.1",
      )
      .to(
        q(".e-ghost"),
        { y: over.y, duration: reduced ? 0.01 : 1, ease: "power2.in" },
        "<",
      )
      .addLabel("over")
      .to({}, { duration: 0.9 })
      .addLabel("refused")
      .to(
        q(".e-ghost"),
        {
          x: home.x,
          y: home.y,
          duration: reduced ? 0.01 : 0.8,
          ease: "power3.inOut",
        },
        "refused+=0.25",
      )
      .to(q(".e-ghost"), { opacity: 0, duration: 0.15 })
      .to(q(".e-src"), { opacity: 1, duration: 0.15 }, "<")
      .fromTo(
        q(".e-toast"),
        { y: reduced ? 0 : 24, opacity: 0 },
        { y: 0, opacity: 1, duration: 0.35, ease: "power3.out" },
        "refused+=0.2",
      )
      .to({}, { duration: 1 });
  });

  const tag =
    "text-14 font-semibold tracking-[0.08em] uppercase text-[var(--story-muted)]";
  const dragging = phase === 1 || phase === 2;

  return (
    <section
      ref={ref}
      data-palette="ink"
      aria-labelledby="s6-errors"
      className="relative h-dvh overflow-hidden"
    >
      <div className="absolute inset-0 flex flex-col px-5 pt-24 pb-8 md:px-8 lg:px-16">
        <Title className="e-title max-w-[16ch] text-[clamp(2.4rem,5vw,5rem)]">
          <span id="s6-errors">
            User <Key>experience</Key>
            <Dot />
          </span>
        </Title>

        <div className="relative grid min-h-0 flex-1 items-center">
          {/* The soft rule: a reason instead of a wall. */}
          <div className="flex flex-col items-center gap-4 [grid-area:1/1]">
            <span className={`e-tag-soft ${tag}`}>Soft rule</span>
            <div
              className="e-dialog w-[min(100%,520px)] rounded-[16px] lg:[zoom:1.35] bg-[var(--ink-raised)] p-6 text-[var(--ink-text)] ring-1 ring-[var(--ink-hairline)] sm:p-7"
              style={{ boxShadow: "0 40px 100px -20px rgb(0 0 0 / 0.7)" }}
            >
              <p className="text-20 leading-7 font-semibold sm:text-24 sm:leading-8">
                Assign with a short rest?
              </p>
              <p className="mt-2 text-16 leading-6 text-[var(--ink-muted)]">
                Ella Reid finished at 02:00 and would start at 12:00, leaving 10
                hours of rest. The minimum is 11.
              </p>
              <p className="mt-5 text-14 font-medium">Reason</p>
              <p className="mt-1 h-12 overflow-hidden rounded-[6px] border border-[var(--ink-outline)] px-4 text-16 leading-[3rem] whitespace-nowrap">
                <span className="sr-only">Security is one short from 12:00</span>
                <span className="e-typed">
                  Security is one short from 12:00
                </span>
              </p>
              <div className="mt-6 flex items-center justify-end gap-3">
                <span className="e-kept mr-auto translate-y-2 text-14 text-[var(--green-400)] opacity-0">
                  Kept with the shift
                </span>
                <span className="h-10 rounded-[6px] px-3 text-14 leading-10 text-[var(--ink-muted)]">
                  Cancel
                </span>
                <span className="e-anyway h-10 rounded-[6px] bg-[var(--white)] px-4 text-14 leading-10 font-semibold whitespace-nowrap text-[var(--ink)]">
                  Assign anyway
                </span>
              </div>
            </div>
          </div>

          {/* The hard rule: the board refuses the drop and says why. */}
          <div
            className="e-hard flex flex-col items-center gap-4 opacity-0 [grid-area:1/1] max-md:self-start max-md:pt-4"
            aria-hidden="true"
          >
            <span className={tag}>Hard rule</span>
            <div
              data-theme="light"
              className="e-board relative flex w-[min(100%,820px)] lg:[zoom:1.25] flex-col gap-5 rounded-8 bg-canvas p-4 text-ink sm:p-6 md:flex-row md:gap-8"
              style={{ boxShadow: "0 40px 100px -20px rgb(0 0 0 / 0.7)" }}
            >
              <div className="flex min-w-0 flex-1 flex-col">
                <p className="text-16 leading-6 font-semibold">Security</p>
                <p className="text-12 leading-4 text-muted max-md:hidden">
                  1 of 3 shifts covered
                </p>
                <div className="mt-3 flex flex-col gap-3">
                  <div
                    className={cn(
                      "e-target relative",
                      phase === 3 &&
                        "[&_.shift-card]:outline-2 [&_.shift-card]:outline-offset-2 [&_.shift-card]:outline-conflict [&_.shift-card]:outline-solid",
                    )}
                    data-drop={dragging ? "invalid" : undefined}
                    data-drop-over={phase === 2 ? "" : undefined}
                  >
                    {phase === 2 ? (
                      <span
                        className="motion-popover pointer-events-none absolute bottom-full left-0 z-30 mb-2 w-max max-w-72 rounded-2 bg-ink px-2 py-1 text-12 font-medium text-canvas shadow-lifted"
                        data-state="open"
                      >
                        Can&apos;t assign: {why}
                      </span>
                    ) : null}
                    <ShiftCard
                      className="w-full"
                      role="Security"
                      location="Security"
                      start="14:00"
                      end="16:00"
                      filled={1}
                      needed={2}
                      status={phase === 3 ? "conflict" : "partly-filled"}
                      people={[{ id: "isla", name: "Isla Walsh" }]}
                      shake={phase === 3}
                      tabIndex={-1}
                    />
                  </div>
                  <div data-drop={dragging ? "invalid" : undefined}>
                    <ShiftCard
                      className="w-full"
                      role="Security"
                      start="16:00"
                      end="19:00"
                      filled={3}
                      needed={3}
                      status="filled"
                      people={[
                        { id: "chidi", name: "Chidi Okafor" },
                        { id: "triin", name: "Triin Kukk" },
                        { id: "jack", name: "Jack Turner" },
                      ]}
                      tabIndex={-1}
                    />
                  </div>
                  <div
                    className="max-md:hidden"
                    data-drop={dragging ? "invalid" : undefined}
                  >
                    <ShiftCard
                      className="w-full"
                      role="Security"
                      start="07:00"
                      end="13:00"
                      filled={3}
                      needed={3}
                      status="filled"
                      people={[
                        { id: "helen", name: "Helen Rebane" },
                        { id: "femi", name: "Femi Adeyemi" },
                        { id: "karl", name: "Karl Ilves" },
                      ]}
                      tabIndex={-1}
                    />
                  </div>
                </div>
              </div>

              <div className="flex flex-col md:w-[300px] md:border-l md:border-hairline md:pl-8">
                <p className="text-16 leading-6 font-semibold">Staff</p>
                <p className="text-12 leading-4 text-muted max-md:hidden">
                  Drag a person onto a shift
                </p>
                <div className="mt-3 flex flex-col">
                  <div className="e-src">
                    <StaffRow
                      name="Siim Mägi"
                      role="Security"
                      licence={{ status: "expired" }}
                      hoursThisWeek={12}
                      tabIndex={-1}
                    />
                  </div>
                  <StaffRow
                    name="Ella Reid"
                    role="Security"
                    licence={{ status: "valid" }}
                    hoursThisWeek={20}
                    tabIndex={-1}
                  />
                  <StaffRow
                    name="Kwame Mensah"
                    role="Security"
                    licence={{ status: "valid" }}
                    hoursThisWeek={8}
                    tabIndex={-1}
                    className="max-md:hidden"
                  />
                </div>
              </div>

              {/* The row under the pointer, as the board lifts it. */}
              <div className="e-ghost pointer-events-none absolute top-0 left-0 z-20 opacity-0">
                <StaffRow
                  name="Siim Mägi"
                  role="Security"
                  licence={{ status: "expired" }}
                  hoursThisWeek={12}
                  state="picked-up"
                  tabIndex={-1}
                />
              </div>
            </div>
          </div>
          <p className="sr-only">
            A hard rule can&apos;t be overridden. Dragging Siim Mägi onto a
            Security shift is refused: {why}
          </p>
        </div>
      </div>

      {/* The toast the board raises after a refused drop. */}
      <div
        data-theme="light"
        aria-hidden="true"
        className="e-toast absolute right-5 bottom-8 z-10 flex w-[min(calc(100%-40px),380px)] items-start gap-3 rounded-8 border border-hairline bg-raised py-3 pr-2 pl-4 text-ink opacity-0 shadow-lifted md:right-8 lg:right-16"
      >
        <div className="flex min-w-0 flex-1 flex-col gap-0.5 py-1.5">
          <p className="flex items-center gap-2 text-14 leading-5 font-medium">
            <StatusDot status="conflict" />
            Can&apos;t assign Siim Mägi
          </p>
          <p className="pl-4 text-14 text-muted">{why}</p>
        </div>
        <span className="inline-flex size-8 shrink-0 items-center justify-center rounded-4 text-muted">
          <CloseIcon />
        </span>
      </div>
    </section>
  );
}
