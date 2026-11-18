import { COLORS } from "../../lib/colors";

export interface Block {
  country: string;
  lo: number;
  hi: number;
  accounts: number;
  format: "IBAN" | "National";
}

/** The hidden customer list: one bar from 0 to ~1M, split into country blocks in A-Z order. */
export function BlockStrip({ blocks, highlight }: { blocks: Block[]; highlight: string[] }) {
  const W = 760, H = 132, top = 46, h = 40, pad = 14;
  const max = Math.max(...blocks.map((b) => b.hi));
  const sx = (v: number) => pad + (v / max) * (W - 2 * pad);
  const ticks = [0, 250000, 500000, 750000, 1000000].filter((t) => t <= max * 1.02);
  // Labels that would touch their left neighbour move up one row.
  const marks = blocks
    .filter((b) => highlight.includes(b.country))
    .map((b) => ({ country: b.country, cx: (sx(b.lo) + sx(b.hi)) / 2 }))
    .sort((a, b) => a.cx - b.cx)
    .reduce<{ country: string; cx: number; raised: boolean }[]>((acc, m) => {
      const prev = acc[acc.length - 1];
      return [...acc, { ...m, raised: !!prev && !prev.raised && m.cx - prev.cx < 24 }];
    }, []);
  return (
    <svg viewBox={`0 0 ${W} ${H}`} width="100%" role="img" aria-label="Customer number blocks by country">
      {blocks.map((b, i) => (
        <rect key={b.country} x={sx(b.lo)} y={top} width={Math.max(sx(b.hi) - sx(b.lo), 0.8)} height={h}
          fill={b.format === "IBAN" ? (i % 2 ? "#0b8f7c" : COLORS.data) : (i % 2 ? "#3a5a72" : COLORS.rule)} />
      ))}
      {marks.map((m) => {
        const y2 = m.raised ? top - 30 : top - 12;
        return (
          <g key={m.country}>
            <line x1={m.cx} x2={m.cx} y1={top - 4} y2={y2} stroke={COLORS.ink} strokeWidth={1} />
            <text x={m.cx} y={y2 - 4} textAnchor="middle" fontSize={11} fontWeight={700} fill={COLORS.ink}>{m.country}</text>
          </g>
        );
      })}
      {ticks.map((t, i) => (
        <text key={t} x={sx(t)} y={top + h + 18} textAnchor={i === 0 ? "start" : i === ticks.length - 1 ? "end" : "middle"} fontSize={10} fill={COLORS.inkMuted}>
          {t === 0 ? "0" : t >= 1e6 ? "1M" : `${t / 1000}K`}
        </text>
      ))}
    </svg>
  );
}
