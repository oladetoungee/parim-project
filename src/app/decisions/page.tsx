import Link from "next/link";
import { existsSync } from "node:fs";
import path from "node:path";
import { TopBar } from "@/features/shell/TopBar";
import { chapters, closing, intro } from "@/features/decisions/content";
import { PORTFOLIO_URL, REPO_URL } from "@/lib/links";

const VIDEO = "/parimshift-demo.mp4";
const POSTER = "/parimshift-demo-poster.jpg";
const hasVideo = existsSync(path.join(process.cwd(), "public", VIDEO));

const ends = [
  { href: "/", label: "Back to home" },
  { href: "/schedule", label: "The board" },
  { href: REPO_URL, label: "Code on GitHub" },
  { href: PORTFOLIO_URL, label: "More about me" },
];

const linkStyle =
  "underline decoration-hairline underline-offset-4 hover:text-accent hover:decoration-accent focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring";

/** Marks the product name like a highlighter stroke. */
function highlightName(text: string) {
  const parts = text.split("ParimShift");
  return parts.flatMap((part, i) =>
    i === 0
      ? [part]
      : [
          <mark
            key={i}
            className="rounded-2 bg-accent px-1.5 py-0.5 font-semibold text-accent-on [box-decoration-break:clone]"
          >
            ParimShift
          </mark>,
          part,
        ],
  );
}

function isExternal(href: string) {
  return href.startsWith("http");
}

function SmartLink({ href, children, className }: { href: string; children: React.ReactNode; className?: string }) {
  return isExternal(href) ? (
    <a href={href} className={className} target="_blank" rel="noreferrer">
      {children}
    </a>
  ) : (
    <Link href={href} className={className}>
      {children}
    </Link>
  );
}

export default function Decisions() {
  return (
    <div className="flex min-h-full flex-1 flex-col bg-canvas">
      <TopBar />
      <main className="mx-auto w-full max-w-[1120px] px-4 pt-16 pb-12 md:px-8 md:pt-24">
        <header className="max-w-[760px]">
          <h1 className="font-display text-48 leading-[3.125rem] tracking-[-0.03em] text-ink md:text-72 md:leading-[4.5rem]">
            <span className="font-bold">Hi Parim,</span>{" "}
            <span className="font-light">I&apos;m Gbemisola.</span>
          </h1>
          <div className="mt-8 space-y-4 text-16 text-ink md:text-20 md:leading-8">
            {intro.map((p) => (
              <p key={p}>{highlightName(p)}</p>
            ))}
          </div>
        </header>

        {hasVideo ? (
          <section aria-labelledby="film-heading" className="mt-10">
            <h2 id="film-heading" className="text-14 font-medium text-muted">
              A two minute demo, with jazz in the background because I like jazz 🎷
            </h2>
            <video
              className="mt-3 w-full rounded-8 border border-hairline bg-paper"
              src={VIDEO}
              poster={POSTER}
              controls
              preload="none"
              playsInline
            >
              <track kind="captions" />
            </video>
          </section>
        ) : null}

        <div className="mt-16">
          {chapters.map((c) => (
            <section
              key={c.id}
              id={c.id}
              aria-labelledby={`${c.id}-heading`}
              className="grid gap-6 border-t border-hairline py-12 md:grid-cols-[minmax(0,4fr)_minmax(0,8fr)] md:gap-12"
            >
              <h2
                id={`${c.id}-heading`}
                className="font-display text-24 leading-8 font-bold tracking-[-0.02em] text-ink md:text-32 md:leading-10"
              >
                {c.title}
              </h2>
              <div className="max-w-[64ch] space-y-4 text-16 leading-7 text-ink">
                {c.paragraphs.map((p) => (
                  <p key={p}>{p}</p>
                ))}
                {c.points ? (
                  <ul className="space-y-2 border-l border-hairline pl-4 text-muted">
                    {c.points.map((pt) => (
                      <li key={pt}>{pt}</li>
                    ))}
                  </ul>
                ) : null}
                {c.see ? (
                  <p className="flex flex-wrap gap-x-6 gap-y-2 pt-1 text-14 font-medium">
                    {c.see.map((l) => (
                      <SmartLink key={l.href} href={l.href} className={linkStyle}>
                        {l.label}
                      </SmartLink>
                    ))}
                  </p>
                ) : null}
              </div>
            </section>
          ))}
        </div>

        <section className="border-t border-ink pt-12 pb-8">
          <p className="max-w-[760px] font-display text-32 leading-10 tracking-[-0.02em] text-ink">
            <span className="font-light">{closing}</span>
          </p>
          <nav aria-label="Where next" className="mt-6 flex flex-wrap gap-x-6 gap-y-2 text-14 font-medium">
            {ends.map((l) => (
              <SmartLink key={l.href} href={l.href} className={linkStyle}>
                {l.label}
              </SmartLink>
            ))}
          </nav>
        </section>
      </main>
      <footer className="mx-auto w-full max-w-[1120px] px-4 pb-8 text-14 text-muted md:px-8">
        By Gbemisola Oladetoun for Parim
      </footer>
    </div>
  );
}
