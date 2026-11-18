import { COLORS } from "../../lib/colors";
import styles from "./Waffle.module.css";

export interface WafflePart {
  value: number;
  color: string;
  label?: string;
}

export interface WaffleItem {
  title: string;
  /** Shares out of 100, filled in order; the rest of the 100 squares stay grey. */
  parts: WafflePart[];
  headline?: string;
  caption?: string;
}

/** Rounds shares to whole squares that add up to at most 100 (largest remainder). */
function toCells(parts: WafflePart[]) {
  const raw = parts.map((p) => Math.max(p.value, 0));
  const floor = raw.map(Math.floor);
  let left = Math.min(100, Math.round(raw.reduce((a, b) => a + b, 0))) - floor.reduce((a, b) => a + b, 0);
  const order = raw.map((v, i) => [v - Math.floor(v), i] as const).sort((a, b) => b[0] - a[0]);
  for (const [, i] of order) {
    if (left <= 0) break;
    floor[i] += 1;
    left -= 1;
  }
  return floor;
}

const CELL = 13;
const GAP = 3;

/** 10 × 10 grid of squares: one square = 1% of the whole. Small multiples side by side. */
export function Waffle({ items }: { items: WaffleItem[] }) {
  return (
    <div className={styles.row}>
      {items.map((item) => {
        const counts = toCells(item.parts);
        const colors: string[] = [];
        item.parts.forEach((p, i) => colors.push(...Array(counts[i]).fill(p.color)));
        const size = 10 * CELL + 9 * GAP;
        return (
          <figure key={item.title} className={styles.item}>
            <figcaption className={styles.title}>{item.title}</figcaption>
            {item.headline && <div className={styles.headline}>{item.headline}</div>}
            <svg viewBox={`0 0 ${size} ${size}`} className={styles.grid} role="img" aria-label={`${item.title}: ${item.headline ?? ""}`}>
              {Array.from({ length: 100 }, (_, n) => {
                // fill from the bottom-left corner, row by row, so the share "rises"
                const row = 9 - Math.floor(n / 10);
                const col = n % 10;
                return <rect key={n} x={col * (CELL + GAP)} y={row * (CELL + GAP)} width={CELL} height={CELL} rx={3} fill={colors[n] ?? "#e7ecec"} />;
              })}
            </svg>
            {item.caption && <p className={styles.caption}>{item.caption}</p>}
          </figure>
        );
      })}
    </div>
  );
}

/** Legend for multi-part waffles. */
/** `rest` names the grey squares; leave it out when the parts fill all 100. */
export function WaffleLegend({ parts, rest }: { parts: { label: string; color: string }[]; rest?: string }) {
  return (
    <div className={styles.legend}>
      {parts.map((p) => (
        <span key={p.label} className={styles.key}>
          <span className={styles.swatch} style={{ background: p.color }} />
          {p.label}
        </span>
      ))}
      {rest && (
        <span className={styles.key}>
          <span className={styles.swatch} style={{ background: "#e7ecec" }} />
          {rest}
        </span>
      )}
      <span className={styles.note} style={{ color: COLORS.inkMuted }}>1 square = 1%</span>
    </div>
  );
}
