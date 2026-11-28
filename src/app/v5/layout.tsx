import "@/features/film/film.css";

/** /v5 is the /v3 story with book page turns between steps, so it borrows the film's turn styles. */
export default function BookLayout({ children }: LayoutProps<"/v5">) {
  return children;
}
