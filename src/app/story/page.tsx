import type { Metadata } from "next";
import { Story6 } from "@/features/story6/Story6";

export const metadata: Metadata = {
  title: "ParimShift, by Gbemisola Oladetoun",
  description: "A race day staffing board built for Parim, told in one scroll.",
};

export default function Story6Route() {
  return <Story6 />;
}
