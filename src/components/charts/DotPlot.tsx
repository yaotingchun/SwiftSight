import { COLORS } from "../../lib/colors";
import { useElementWidth } from "../../lib/useElementWidth";

export interface DotRow {
  label: string;
  value: number;
  /** Starting value: draws a dumbbell from `from` to `value`. */
  from?: number;
  color?: string;
  /** Text shown beside the dot; defaults to `format(value)`. */
  valueLabel?: string;
}

interface DotPlotProps {
  rows: DotRow[];
  domain: [number, number];
  log?: boolean;
  ticks?: number[];
  tickFormat?: (v: number) => string;
  format?: (v: number) => string;
  /** Draw a lollipop stem from this value to each dot (e.g. 0, or 1 for ratios). */
  stem?: number;
  references?: { value: number; label: string }[];
  /** A shaded range, e.g. "normal spread". */
  band?: { from: number; to: number; label: string };
  labelWidth?: number;
  rowHeight?: number;
  /** Legend text for the two ends of a dumbbell. */
  fromLabel?: string;
  toLabel?: string;
  /** Fallback drawing width before the chart has measured its container. */
  width?: number;
}

/** Dot plot: lollipops, dumbbells and plain dots on one shared axis (linear or log). */
export function DotPlot({ rows, domain, log, ticks, tickFormat, format = (v) => String(v), stem, references = [], band, labelWidth = 150, rowHeight = 30, fromLabel, toLabel, width = 460 }: DotPlotProps) {
  // Draw at the real container width so text stays the same size in narrow, wide and printed cards.
  const [boxRef, measured] = useElementWidth<HTMLDivElement>();
  const W = measured || width;
  const legend = fromLabel && toLabel ? 22 : 0;
  const both = Boolean(band && references.length);
  const top = legend + (both ? 40 : references.length || band ? 26 : 10);
  const x0 = labelWidth + 12;
  const x1 = W - 64;
  const H = top + rows.length * rowHeight + 24;
  const t = (v: number) => (log ? Math.log10(Math.max(v, 1e-9)) : v);
  const [d0, d1] = [t(domain[0]), t(domain[1])];
  const sx = (v: number) => x0 + ((Math.min(Math.max(t(v), d0), d1) - d0) / (d1 - d0)) * (x1 - x0);
  const cy = (i: number) => top + i * rowHeight + rowHeight / 2;
  const fmtTick = tickFormat ?? format;
  const plotBottom = top + rows.length * rowHeight;
  return (
    <div ref={boxRef}>
    <svg viewBox={`0 0 ${W} ${H}`} width="100%" role="img" aria-label="Dot plot">
      {legend > 0 && (
        <g fontSize={11} fill={COLORS.inkMuted}>
          <circle cx={x0 + 6} cy={10} r={5} fill="#fff" stroke={COLORS.inkMuted} strokeWidth={2} />
          <text x={x0 + 16} y={14}>{fromLabel}</text>
          <circle cx={x0 + 26 + fromLabel!.length * 6} cy={10} r={5.5} fill={COLORS.ink} />
          <text x={x0 + 36 + fromLabel!.length * 6} y={14}>{toLabel}</text>
        </g>
      )}
      {band && (
        <g>
          <rect x={sx(band.from)} y={top - 4} width={sx(band.to) - sx(band.from)} height={plotBottom - top + 8} rx={4} fill={COLORS.mint} opacity={0.4} />
          <text x={(sx(band.from) + sx(band.to)) / 2} y={both ? top - 26 : top - 9} textAnchor="middle" fontSize={10.5} fill={COLORS.inkMuted}>{band.label}</text>
        </g>
      )}
      {(ticks ?? []).map((tk) => (
        <g key={tk}>
          <line x1={sx(tk)} x2={sx(tk)} y1={top - 4} y2={plotBottom + 4} stroke={COLORS.grid} />
          <text x={sx(tk)} y={plotBottom + 18} textAnchor="middle" fontSize={10.5} fill={COLORS.inkMuted}>{fmtTick(tk)}</text>
        </g>
      ))}
      {references.map((r) => (
        <g key={r.label}>
          <line x1={sx(r.value)} x2={sx(r.value)} y1={top - 6} y2={plotBottom + 4} stroke={COLORS.rule} strokeWidth={1.5} strokeDasharray="5 4" />
          <text x={sx(r.value)} y={top - 10} textAnchor="middle" fontSize={10.5} fontWeight={700} fill={COLORS.rule}>{r.label}</text>
        </g>
      ))}
      {rows.map((r, i) => {
        const color = r.color ?? COLORS.data;
        const end = Math.max(sx(r.value), r.from !== undefined ? sx(r.from) : -Infinity);
        const text = r.valueLabel ?? format(r.value);
        // A dot left of its stem would put the label on top of the stem and reference line: write it left of the dot,
        // or past the stem's end when there is no room on the left.
        const pivot = stem ?? (references.length === 1 ? references[0].value : undefined);
        const belowStem = pivot !== undefined && r.from === undefined && sx(r.value) < sx(pivot) - 1;
        const roomLeft = sx(r.value) - x0 >= text.length * 6.5 + 14;
        let labelX = !belowStem ? end + 11 : roomLeft ? sx(r.value) - 11 : sx(pivot!) + 11;
        let anchor: "start" | "end" = belowStem && roomLeft ? "end" : "start";
        // A label written to the right must not run across a dashed reference line: jump past the line instead.
        if (anchor === "start") {
          const width = text.length * 6.5;
          const hit = references.find((ref) => sx(ref.value) > labelX - 4 && sx(ref.value) < labelX + width);
          if (hit) labelX = sx(hit.value) + 8;
        }
        return (
          <g key={r.label}>
            <title>{`${r.label}: ${r.from !== undefined ? `${format(r.from)} → ` : ""}${r.valueLabel ?? format(r.value)}`}</title>
            <text x={x0 - 12} y={cy(i) + 4} textAnchor="end" fontSize={11.5} fill={COLORS.ink}>{r.label}</text>
            {stem !== undefined && <line x1={sx(stem)} x2={sx(r.value)} y1={cy(i)} y2={cy(i)} stroke={color} strokeWidth={2} opacity={0.45} />}
            {r.from !== undefined && (
              <>
                <line x1={sx(r.from)} x2={sx(r.value)} y1={cy(i)} y2={cy(i)} stroke={color} strokeWidth={2.5} opacity={0.5} />
                <circle cx={sx(r.from)} cy={cy(i)} r={5} fill="#fff" stroke={COLORS.inkMuted} strokeWidth={2} />
              </>
            )}
            <circle cx={sx(r.value)} cy={cy(i)} r={6.5} fill={color} stroke="#fff" strokeWidth={2} />
            <text x={labelX} y={cy(i) + 4} textAnchor={anchor} fontSize={11.5} fontWeight={700} fill={COLORS.ink}>{text}</text>
          </g>
        );
      })}
    </svg>
    </div>
  );
}
