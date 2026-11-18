import { COLORS } from "../../lib/colors";

/** Shared Recharts styling so every chart looks the same. */
export const axis = {
  tick: { fontSize: 11, fill: COLORS.inkMuted },
  axisLine: { stroke: "#d8d8d8" },
  tickLine: false,
} as const;

export const grid = { stroke: COLORS.grid, strokeDasharray: "0", vertical: false } as const;

export const tooltip = {
  contentStyle: { borderRadius: 10, border: "1px solid #ececec", fontSize: 12, boxShadow: "0 4px 16px rgb(51 61 62 / 8%)" },
  labelStyle: { color: COLORS.ink, fontWeight: 700 },
  itemStyle: { padding: 0 },
} as const;

/** Data = solid teal; the rule's prediction = dashed navy. */
export const ruleLine = { stroke: COLORS.rule, strokeWidth: 2, strokeDasharray: "6 4", dot: false } as const;

export const CHART_HEIGHT = 260;
