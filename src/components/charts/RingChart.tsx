import { Cell, Pie, PieChart, ResponsiveContainer, Tooltip } from "recharts";
import { COLORS } from "../../lib/colors";
import { tooltip } from "./chartTheme";

export interface RingPart {
  label: string;
  value: number;
  color: string;
}

interface RingChartProps {
  parts: RingPart[];
  /** Big number in the centre, and the short caption under it. */
  centerValue: string;
  centerLabel: string;
  format?: (v: number) => string;
}

/** Ring (donut) chart with the key share in the centre and a legend with exact values beside it. */
export function RingChart({ parts, centerValue, centerLabel, format = (v) => `${Math.round(v)}%` }: RingChartProps) {
  return (
    <div style={{ display: "flex", alignItems: "center", gap: 20, flexWrap: "wrap" }}>
      <div style={{ position: "relative", width: 210, height: 210, flexShrink: 0 }}>
        <ResponsiveContainer width="100%" height="100%">
          <PieChart>
            <Pie data={parts} dataKey="value" nameKey="label" innerRadius={66} outerRadius={100} startAngle={90} endAngle={-270} stroke="#fff" strokeWidth={2} isAnimationActive={false}>
              {parts.map((p) => <Cell key={p.label} fill={p.color} />)}
            </Pie>
            <Tooltip {...tooltip} formatter={(v) => format(Number(v))} />
          </PieChart>
        </ResponsiveContainer>
        <div style={{ position: "absolute", inset: 0, display: "grid", placeItems: "center", textAlign: "center", pointerEvents: "none" }}>
          <div>
            <div style={{ fontSize: 28, fontWeight: 700, color: COLORS.ink }}>{centerValue}</div>
            <div style={{ fontSize: 12, color: COLORS.inkMuted }}>{centerLabel}</div>
          </div>
        </div>
      </div>
      <ul style={{ listStyle: "none", margin: 0, padding: 0, flex: 1, minWidth: 180, display: "grid", gap: 6 }}>
        {parts.map((p) => (
          <li key={p.label} style={{ display: "flex", alignItems: "center", gap: 8, fontSize: 13 }}>
            <span style={{ width: 12, height: 12, borderRadius: 3, background: p.color, flexShrink: 0 }} />
            <span style={{ flex: 1, color: COLORS.inkMuted }}>{p.label}</span>
            <strong style={{ color: COLORS.ink }}>{format(p.value)}</strong>
          </li>
        ))}
      </ul>
    </div>
  );
}
