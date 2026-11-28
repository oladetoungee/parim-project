import type { Metadata } from "next";
import { Film } from "@/features/film/Film";

export const metadata: Metadata = {
  title: "ParimShift, a short film",
  description: "How Gbemisola Oladetoun built ParimShift for Parim, in about 90 seconds.",
};

export default function FilmPage() {
  return <Film mode="scroll" />;
}
