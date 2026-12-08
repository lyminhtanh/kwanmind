// The closed set of topic marks (Biểu tượng, ADR 0010): one stroke-based
// path source shared by the canvas, the outline, PNG and PDF export.
// ViewBox 24, round caps/joins, currentColor-driven (no per-icon color).

export const TOPIC_ICON_IDS = [
  "star",
  "flag",
  "lightbulb",
  "question",
  "book",
  "target",
  "heart",
  "people",
] as const;

export type TopicIconId = (typeof TOPIC_ICON_IDS)[number];

export interface IconSegment {
  /** SVG path data (absolute M/L/C/Z only). */
  d: string;
  /** Solid dot: filled with the ink color instead of stroked. */
  filled?: boolean;
}

function circlePath(cx: number, cy: number, r: number): string {
  const k = 0.5523 * r;
  const f = (n: number) => Math.round(n * 10) / 10;
  return [
    `M ${f(cx - r)} ${f(cy)}`,
    `C ${f(cx - r)} ${f(cy + k)}, ${f(cx - k)} ${f(cy + r)}, ${f(cx)} ${f(cy + r)}`,
    `C ${f(cx + k)} ${f(cy + r)}, ${f(cx + r)} ${f(cy + k)}, ${f(cx + r)} ${f(cy)}`,
    `C ${f(cx + r)} ${f(cy - k)}, ${f(cx + k)} ${f(cy - r)}, ${f(cx)} ${f(cy - r)}`,
    `C ${f(cx - k)} ${f(cy - r)}, ${f(cx - r)} ${f(cy - k)}, ${f(cx - r)} ${f(cy)}`,
    "Z",
  ].join(" ");
}

export const TOPIC_ICON_PATHS: Record<TopicIconId, IconSegment[]> = {
  star: [
    {
      d: "M 12 3.2 L 14.6 8.6 L 20.5 9.4 L 16.2 13.6 L 17.3 19.5 L 12 16.8 L 6.7 19.5 L 7.8 13.6 L 3.5 9.4 L 9.4 8.6 Z",
    },
  ],
  flag: [
    { d: "M 6 21 L 6 4 M 6 4.5 L 17 4.5 L 14.6 8 L 17 11.5 L 6 11.5" },
  ],
  lightbulb: [
    {
      d: "M 12 3 C 15.9 3 19 6 19 9.7 C 19 12.2 17.8 13.9 16.4 15.1 C 15.9 15.5 15.7 16 15.7 16.6 L 15.7 17 L 8.3 17 L 8.3 16.6 C 8.3 16 8.1 15.5 7.6 15.1 C 6.2 13.9 5 12.2 5 9.7 C 5 6 8.1 3 12 3 Z",
    },
    { d: "M 9.3 19.8 L 14.7 19.8 M 10.6 21.5 L 13.4 21.5" },
  ],
  question: [
    { d: circlePath(12, 12, 8.5) },
    { d: "M 9.6 9.4 C 9.9 8.1 11 7.4 12.2 7.4 C 13.7 7.4 14.9 8.5 14.9 10 C 14.9 11.8 12.9 12.1 12.3 13.4 L 12.2 14.2" },
    { d: circlePath(12, 16.8, 0.9), filled: true },
  ],
  book: [
    {
      d: "M 12 5.8 C 10.6 4.6 8.7 4 5 4 L 5 19 C 8.7 19 10.6 19.6 12 20.8 C 13.4 19.6 15.3 19 19 19 L 19 4 C 15.3 4 13.4 4.6 12 5.8 Z M 12 5.8 L 12 20.8",
    },
  ],
  target: [
    { d: circlePath(12, 12, 8.5) },
    { d: circlePath(12, 12, 4.5) },
    { d: circlePath(12, 12, 1.1), filled: true },
  ],
  heart: [
    {
      d: "M 12 20.2 C 6.8 16.4 3.8 13.2 3.8 9.4 C 3.8 6.9 5.6 5 8 5 C 9.6 5 11.1 5.8 12 7.2 C 12.9 5.8 14.4 5 16 5 C 18.4 5 20.2 6.9 20.2 9.4 C 20.2 13.2 17.2 16.4 12 20.2 Z",
    },
  ],
  people: [
    { d: circlePath(9, 8.2, 3.1) },
    { d: "M 3.8 19.2 C 4.6 16.2 6.6 14.8 9 14.8 C 11.4 14.8 13.4 16.2 14.2 19.2" },
    { d: circlePath(16.9, 9.3, 2.3) },
    { d: "M 15.9 14.9 C 17.9 15.4 19.4 16.9 20.1 19.4" },
  ],
};

/** External-link chain mark (two interlocking rings), drawn wherever a
 *  topic carries a Liên kết ngoài — canvas, outline and exports share it. */
export const LINK_ICON_PATHS: IconSegment[] = [
  { d: circlePath(9, 15, 4.3) },
  { d: circlePath(15, 9, 4.3) },
];
