import type { Metadata } from "next";
import { Story } from "@/features/story/Story";

export const metadata: Metadata = {
  title: "ParimShift, by Gbemisola Oladetoun",
  description: "A race day staffing board built for Parim, told in one scroll.",
};

export default function Home() {
  return <Story />;
}
