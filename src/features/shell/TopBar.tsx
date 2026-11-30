import Link from "next/link";
import { APP_URL } from "@/lib/links";
import { ThemeToggle } from "./ThemeToggle";

const focus = "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring";

/** The decisions page's bar: the name home, the board, and the theme. */
export function TopBar() {
  return (
    <header className="flex h-14 shrink-0 items-center gap-8 border-b border-hairline bg-canvas px-4 md:px-8">
      <Link href="/" className={`font-display text-20 leading-7 tracking-[-0.02em] text-ink ${focus}`}>
        <span className="font-bold">Parim</span>
        <span className="font-light">Shift</span>
      </Link>
      <nav aria-label="Main">
        <Link href={APP_URL} className={`text-14 font-medium text-muted hover:text-ink ${focus}`}>
          Board
        </Link>
      </nav>
      <ThemeToggle className="ml-auto" />
    </header>
  );
}
