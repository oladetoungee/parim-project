/**
 * The film, one page at a time. Copy follows the demo video's voice: short
 * lines, one **blue** word, a blue full stop. `**word**` marks the blue part.
 */

export const APP_URL = "/v3/schedule";
export const FIGMA_URL = "https://www.figma.com/design/SV8LCoOm5W4SmQft8zky23/PARIM";

export type Ground = "white" | "paper" | "ink" | "blue";

export type PageId =
  | "hello"
  | "love"
  | "built"
  | "reveal"
  | "raceday"
  | "foundations"
  | "colour"
  | "switch"
  | "components"
  | "working"
  | "hover"
  | "drag"
  | "rules"
  | "phone"
  | "motion"
  | "data"
  | "race"
  | "claude"
  | "end";

export type Page = {
  id: PageId;
  ground: Ground;
  /** What the page says. Screen readers get this as the page's text. */
  line: string;
  /** How long the page holds when the film plays itself, in ms: its last beat plus time to read. */
  hold: number;
};

export const pages: Page[] = [
  { id: "hello", ground: "white", line: "Hi **Parim.** I'm Gbemisola.", hold: 3200 },
  { id: "love", ground: "white", line: "I'd love to work at **Parim.**", hold: 2600 },
  { id: "built", ground: "white", line: "So I built a little **something.**", hold: 2800 },
  { id: "reveal", ground: "blue", line: "ParimShift. A shift board for one race day.", hold: 4400 },
  { id: "raceday", ground: "white", line: "Race day. 42 shifts. Four shifts still **short.**", hold: 5000 },
  { id: "foundations", ground: "white", line: "**Foundations.**", hold: 2400 },
  { id: "colour", ground: "paper", line: "Every colour, size and timing is a Figma **variable.**", hold: 4400 },
  { id: "switch", ground: "ink", line: "Light and dark are one **switch.**", hold: 4400 },
  { id: "components", ground: "white", line: "**Components.** Every state, designed first.", hold: 4400 },
  { id: "working", ground: "ink", line: "Then the **working** version.", hold: 2600 },
  { id: "hover", ground: "white", line: "Hover an hour. Its shifts **light up.**", hold: 4500 },
  { id: "drag", ground: "paper", line: "Drag someone in. The\u00a0card fills **straight away.**", hold: 4500 },
  { id: "rules", ground: "ink", line: "Break a rule and it tells you **why.**", hold: 5200 },
  { id: "phone", ground: "blue", line: "Staff ask for shifts on their **phone.**", hold: 4200 },
  { id: "motion", ground: "ink", line: "**Motion.** Only when something changes.", hold: 4400 },
  { id: "data", ground: "white", line: "**Data model.** Nine tables, times in UTC.", hold: 4200 },
  { id: "race", ground: "paper", line: "Two managers. One last place. Only one **wins.**", hold: 5000 },
  { id: "claude", ground: "white", line: "Built in 24 hours with my buddy **Claude.**", hold: 5400 },
  { id: "end", ground: "blue", line: "Have a look for **yourself.**", hold: 0 },
];

/** Splits "Hi **Parim.** I'm" into words, each marked blue or not. */
export function words(line: string): { text: string; blue: boolean }[] {
  const out: { text: string; blue: boolean }[] = [];
  line.split(/(\*\*[^*]+\*\*)/).forEach((part) => {
    if (!part) return;
    const blue = part.startsWith("**");
    part
      .replace(/\*\*/g, "")
      .split(/ +/)
      .filter(Boolean)
      .forEach((text) => out.push({ text, blue }));
  });
  return out;
}

export function plain(line: string) {
  return line.replace(/\*\*/g, "");
}

/** Countdown on the last page before ParimShift opens, in seconds. */
export const COUNTDOWN = 6;
