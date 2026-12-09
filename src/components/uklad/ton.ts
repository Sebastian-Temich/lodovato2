/** Tony kart i kafli v2 (TONE_V2 z ShellV2.jsx) jako klasy tokenów stanów. */
export type Ton = "amber" | "red" | "blue" | "peach" | "green";

export const TON_TLA: Record<Ton, string> = {
  amber: "bg-status-amber-100",
  red: "bg-brand-red/10",
  blue: "bg-status-blue-100",
  peach: "bg-brand-peach",
  green: "bg-emerald-100",
};

export const TON_TEKSTU: Record<Ton, string> = {
  amber: "text-status-amber-700",
  red: "text-brand-red",
  blue: "text-status-blue-700",
  peach: "text-brand-black",
  green: "text-emerald-700",
};
