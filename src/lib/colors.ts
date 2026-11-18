/** Chart colours. Mirrors styles/tokens.css (Recharts needs literal values for SVG attributes). */
export const COLORS = {
  data: "#01a990",
  rule: "#27455c",
  muted: "#b9c4c6",
  grid: "#ececec",
  ink: "#333d3e",
  inkMuted: "#698287",
  mint: "#acf9e9",
} as const;

/** One colour per anomaly type, always in the same order. */
export const TYPE_COLORS: Record<string, string> = {
  Normal: "#9a9893",
  "Romance scam": "#2a78d6",
  "CEO scam": "#eb6834",
  "Invoice fraud": "#1baf7a",
  "Fat finger": "#eda100",
  Duplicate: "#e87ba4",
  "Customer recall": "#6250d6",
};

export const SERIES = ["#2a78d6", "#eb6834", "#1baf7a", "#eda100", "#e87ba4", "#008300", "#6250d6", "#e34948"];
