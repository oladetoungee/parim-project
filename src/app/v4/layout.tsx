import "@/features/film/film.css";

/** The film's page turns and word reveals live in film.css, loaded only on /v4. */
export default function FilmLayout({ children }: LayoutProps<"/v4">) {
  return children;
}
