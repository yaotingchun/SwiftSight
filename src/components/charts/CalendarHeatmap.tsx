import { COLORS } from "../../lib/colors";
import { fmtCompact, fmtInt } from "../../lib/format";

interface CalendarHeatmapProps {
  /** ISO dates (yyyy-mm-dd) with a value; only complete Monday-to-Sunday weeks are drawn. */
  days: { date: string; value: number }[];
  /** Days to outline and name, e.g. a public holiday. */
  marks?: { date: string; label: string }[];
  /** Drawing width; use ~900 in wide cards so text keeps its size. */
  width?: number;
}

const LIGHT = [235, 248, 244];
const DARK = [1, 95, 81];
const shade = (t: number) => `rgb(${LIGHT.map((l, i) => Math.round(l + (DARK[i] - l) * t)).join(",")})`;
const WEEKDAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

/** Weeks across, weekdays down: weekly steps show as column bands, weekends as pale bottom rows. */
export function CalendarHeatmap({ days, marks = [], width: W = 560 }: CalendarHeatmapProps) {
  const byDate = new Map(days.map((d) => [d.date, d.value]));
  const parsed = days.map((d) => new Date(`${d.date}T00:00:00Z`));
  const firstMonday = parsed.find((d) => d.getUTCDay() === 1)!;
  const weeks: { start: Date; values: (number | undefined)[] }[] = [];
  for (let s = new Date(firstMonday); ; s = new Date(s.getTime() + 7 * 864e5)) {
    const values = Array.from({ length: 7 }, (_, i) => byDate.get(new Date(s.getTime() + i * 864e5).toISOString().slice(0, 10)));
    if (values.some((v) => v === undefined)) break;
    weeks.push({ start: s, values });
  }
  const max = Math.max(...weeks.flatMap((w) => w.values as number[]));
  const min = Math.min(...weeks.flatMap((w) => w.values as number[]));
  const left = 38, top = 22, gap = 3;
  const cw = (W - left - 4) / weeks.length - gap;
  const ch = Math.round(Math.min(30, Math.max(22, cw * 0.45)));
  const gridH = 7 * (ch + gap);
  const H = top + gridH + 22 + 40;
  const markBy = new Map(marks.map((m) => [m.date, m.label]));
  return (
    <svg viewBox={`0 0 ${W} ${H}`} width="100%" role="img" aria-label="Payments per day as a calendar">
      <defs>
        <linearGradient id="cal-ramp" x1="0" x2="1" y1="0" y2="0">
          <stop offset="0" stopColor={shade(0)} />
          <stop offset="1" stopColor={shade(1)} />
        </linearGradient>
      </defs>
      {WEEKDAYS.map((d, r) => (
        <text key={d} x={left - 8} y={top + r * (ch + gap) + ch / 2 + 4} textAnchor="end" fontSize={10.5} fill={COLORS.inkMuted}>{d}</text>
      ))}
      {weeks.map((w, c) => {
        const x = left + c * (cw + gap);
        const total = (w.values as number[]).reduce((a, b) => a + b, 0);
        return (
          <g key={c}>
            <text x={x + cw / 2} y={top - 8} textAnchor="middle" fontSize={10} fill={COLORS.inkMuted}>{`${w.start.getUTCDate()} ${MONTHS[w.start.getUTCMonth()]}`}</text>
            {(w.values as number[]).map((v, r) => {
              const date = new Date(w.start.getTime() + r * 864e5).toISOString().slice(0, 10);
              const t = (v - min) / (max - min);
              const mark = markBy.get(date);
              return (
                <g key={r}>
                  <rect x={x} y={top + r * (ch + gap)} width={cw} height={ch} rx={3} fill={shade(t)} stroke={mark ? COLORS.ink : "none"} strokeWidth={mark ? 2 : 0}>
                    <title>{`${date}: ${fmtInt(v)} payments`}</title>
                  </rect>
                  {mark && <text x={x + cw / 2} y={top + r * (ch + gap) + ch / 2 + 3.5} textAnchor="middle" fontSize={9} fontWeight={700} fill={t > 0.55 ? "#fff" : COLORS.ink}>{mark}</text>}
                </g>
              );
            })}
            <text x={x + cw / 2} y={top + gridH + 12} textAnchor="middle" fontSize={10} fontWeight={700} fill={COLORS.ink}>{fmtCompact(total, total >= 1e6 ? 1 : 0)}</text>
          </g>
        );
      })}
      <text x={left - 8} y={top + gridH + 12} textAnchor="end" fontSize={9.5} fill={COLORS.inkMuted}>week</text>
      <g transform={`translate(${left}, ${top + gridH + 26})`}>
        <text x={0} y={10} fontSize={10.5} fill={COLORS.inkMuted}>{`Fewer (${fmtCompact(min, 0)})`}</text>
        <rect x={92} y={1} width={160} height={11} rx={3} fill="url(#cal-ramp)" />
        <text x={260} y={10} fontSize={10.5} fill={COLORS.inkMuted}>{`More payments a day (${fmtCompact(max, 0)})`}</text>
      </g>
    </svg>
  );
}
