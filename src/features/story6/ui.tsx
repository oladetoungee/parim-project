import type { CSSProperties, ReactNode } from "react";
import { cn } from "@/lib/cn";

/** The one bold keyword in a line, in the section's key colour (Parim blue on light pages). */
export function Key({ children }: { children: ReactNode }) {
  return <span className="font-bold text-[var(--key)]">{children}</span>;
}

/** The full stop in the key colour, as in the demo video. */
export function Dot() {
  return <span className="text-[var(--key)]">.</span>;
}

/** A big two-weight title: light words, then the keyword, then the blue full stop. */
export function Title({
  children,
  className,
  style,
}: {
  children: ReactNode;
  className?: string;
  style?: CSSProperties;
}) {
  return (
    <h2
      className={cn(
        "font-display text-[clamp(2.5rem,7vw,7rem)] leading-[0.95] font-light tracking-[-0.045em] text-balance",
        className,
      )}
      style={style}
    >
      {children}
    </h2>
  );
}

/** A plain sentence under a title. */
export function Say({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <p className={cn("max-w-[34ch] text-[clamp(1.05rem,1.6vw,1.5rem)] leading-[1.35] text-[var(--story-muted)]", className)}>
      {children}
    </p>
  );
}

/** A person being carried across the screen, drawn like the board's drag ghost but bigger. */
export function Chip({ name, className, style }: { name: string; className?: string; style?: CSSProperties }) {
  const initials = name
    .split(" ")
    .map((p) => p[0])
    .join("");
  return (
    <span
      className={cn(
        "inline-flex items-center gap-3 rounded-full bg-[var(--white)] py-2 pr-5 pl-2 text-[var(--ink)] whitespace-nowrap",
        className,
      )}
      style={{ boxShadow: "0 18px 40px -12px rgb(0 0 0 / 0.45)", ...style }}
    >
      <span className="grid size-9 place-items-center rounded-full bg-[var(--blue-600)] text-14 font-semibold text-[var(--white)]">
        {initials}
      </span>
      <span className="text-16 font-semibold">{name}</span>
    </span>
  );
}
