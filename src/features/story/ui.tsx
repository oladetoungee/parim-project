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

