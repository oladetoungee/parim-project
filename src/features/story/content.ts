import { FIGMA_URL, PORTFOLIO_URL, REPO_URL } from "@/features/landing/story";

export { FIGMA_URL, PORTFOLIO_URL, REPO_URL };

/** Where the story sends people into the product. */
export const APP_URL = "/v3/schedule";

export type Palette = "blue" | "white" | "paper" | "ink";

/** Every picture the story can show. Each step names one; StoryScenes.tsx draws it. */
export type SceneId =
  | "board-calm"
  | "board-places"
  | "board-gaps"
  | "type"
  | "tokens"
  | "themes"
  | "components"
  | "gaps"
  | "drag"
  | "rules"
  | "rules-refuse"
  | "rules-override"
  | "requests"
  | "motion-drop"
  | "motion-rollback"
  | "motion-shake"
  | "motion-tokens"
  | "data"
  | "erd"
  | "race"
  | "stack"
  | "ai-team"
  | "ai-critics"
  | "ai-calls";

/** `frame` lets one step use a different frame from the rest of its chapter. */
export type Step = { line: string; scene: SceneId; frame?: "browser" | "panel" };

export type Chapter = {
  id: string;
  palette: Palette;
  /** One headline in two weights: the heavy part, then the light part. */
  heavy: string;
  light: string;
  /** Product screens sit in a browser window; everything else on a plain panel. */
  frame: "browser" | "panel";
  steps: Step[];
  link?: { label: string; href: string };
};

/** The opening plays on its own: three lines, then the name. */
export const opening = {
  hello: ["Hi Parim,", "I'm Gbemisola."],
  why: ["I'd really love to work at Parim,", "so I built a little something."],
  name: ["Parim", "Shift"],
  under: "A shift board for one race day. Scroll and I'll walk you through it.",
};

export const chapters: Chapter[] = [
  {
    id: "what",
    palette: "white",
    heavy: "This is",
    light: "ParimShift",
    frame: "browser",
    steps: [
      {
        line: "It's a shift board for one race day. I took the idea from how your customers talk about staffing events.",
        scene: "board-calm",
      },
      { line: "Picture the manager that morning: 42 shifts, six locations and 120 people on the books.", scene: "board-places" },
      { line: "They need to see what's still uncovered, fill it fast, and never break a rule.", scene: "board-gaps" },
    ],
  },
  {
    id: "design",
    palette: "paper",
    heavy: "Design",
    light: "came first",
    frame: "panel",
    steps: [
      {
        line: "Before any code, I set up a design system in Figma. Calm and typographic, because a schedule gets stared at for hours.",
        scene: "type",
      },
      { line: "Every colour, size, space and timing is a Figma variable, with the same name in the CSS.", scene: "tokens" },
      { line: "Light and dark are two modes of the same variables. One switch flips the file and the app.", scene: "themes" },
      {
        line: "Then the components, in every state. Parim's blue is the only accent, and red only ever means a conflict.",
        scene: "components",
      },
    ],
    link: { label: "Open the Figma file", href: FIGMA_URL },
  },
  {
    id: "board",
    palette: "white",
    heavy: "Then",
    light: "the board",
    frame: "browser",
    steps: [
      { line: "Every hour gets a bar. The amber ones are short of people, right when the feature race starts.", scene: "gaps" },
      { line: "Drag someone onto a shift and the card fills straight away, before the server even answers.", scene: "drag" },
      { line: "Try to put someone where they can't go and it tells you why, in plain words.", scene: "rules" },
      { line: "Workers get their own view. They ask for an open shift and you approve it in one click.", scene: "requests" },
    ],
    link: { label: "Open the schedule", href: APP_URL },
  },
  {
    id: "motion",
    palette: "ink",
    heavy: "Motion,",
    light: "only when something changes",
    frame: "panel",
    steps: [
      { line: "Drop someone on a shift and their face springs into place. The count rolls from 2 to 3.", scene: "motion-drop" },
      { line: "If the save fails, they slide back towards the staff list.", scene: "motion-rollback" },
      { line: "A refused drop gets a small shake. Hover never moves anything.", scene: "motion-shake" },
      { line: "Every timing is a token too, the same in Figma and in the code.", scene: "motion-tokens" },
    ],
  },
  {
    id: "build",
    palette: "blue",
    heavy: "Under",
    light: "the hood",
    frame: "panel",
    steps: [
      { line: "Nine tables underneath. Times are stored in UTC and shown in the event's timezone.", scene: "data" },
      {
        line: "The fun part is the last free place. Two managers drop at once and only one can win, so the shift locks for a moment, checks the rules, then saves.",
        scene: "race",
      },
      {
        line: "Next.js and strict TypeScript up front, MySQL and Redis behind. One rules module runs in the browser and on the server.",
        scene: "stack",
      },
    ],
    link: { label: "Read the decisions", href: "/decisions" },
  },
  {
    id: "ai",
    palette: "paper",
    heavy: "Shout out",
    light: "to my buddy Claude",
    frame: "panel",
    steps: [
      { line: "Claude and I built all of this together in about 24 hours.", scene: "ai-team" },
      {
        line: "I set it up like a small team: builders for the design system, the API and the board, and critics that scored every piece out of 10.",
        scene: "ai-critics",
      },
      {
        line: "Anything under 8 went back. The critics caught real bugs, and I made the calls on scope, design and every trade-off.",
        scene: "ai-calls",
      },
    ],
  },
];

export const finale = {
  heavy: "Have a look",
  light: "for yourself.",
  line: "Thanks for scrolling this far. I'd love to talk about what you're building at Parim, and see if we're a match.",
  cta: "Open ParimShift",
  links: [
    { label: "Decisions", href: "/decisions" },
    { label: "Design system", href: "/system" },
    { label: "Figma", href: FIGMA_URL },
    { label: "Code on GitHub", href: REPO_URL },
    { label: "More about me", href: PORTFOLIO_URL },
  ],
};

/**
 * The /v5 story: the /v3 chapters, with errors given their own chapter, the
 * data model building up from the Figma frame, and motion trimmed so it
 * doesn't repeat the errors. /v3 keeps `chapters` as it was.
 */
export const bookChapters: Chapter[] = chapters.flatMap((c): Chapter[] => {
  if (c.id === "board") {
    const board = { ...c, steps: c.steps.filter((s) => s.scene !== "rules") };
    const errors: Chapter = {
      id: "errors",
      palette: "ink",
      heavy: "When it says no,",
      light: "it says why",
      frame: "browser",
      steps: [
        {
          line: "Drop someone where they can't go and the card says why, in plain words, before anything is saved.",
          scene: "rules-refuse",
        },
        {
          line: "If the server can't save, the person slides back to the staff list and you're told what happened.",
          scene: "motion-rollback",
          frame: "panel",
        },
        {
          line: "A softer rule doesn't block you. It asks for a reason, and the reason is kept with the shift.",
          scene: "rules-override",
        },
      ],
      link: { label: "How the rules work", href: "/decisions" },
    };
    return [board, errors];
  }
  if (c.id === "motion") {
    return [{ ...c, palette: "white", steps: c.steps.filter((s) => s.scene !== "motion-rollback") }];
  }
  if (c.id === "build") {
    return [
      {
        ...c,
        steps: c.steps.map((s) =>
          s.scene === "data"
            ? {
                ...s,
                scene: "erd" as const,
                line: "Nine tables underneath. Every drop touches three of them: shift, assignment and staff.",
              }
            : s,
        ),
      },
    ];
  }
  return [c];
});
