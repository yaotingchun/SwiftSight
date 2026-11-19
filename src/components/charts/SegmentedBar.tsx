import styles from "./SegmentedBar.module.css";

export interface Segment {
  label: string;
  value: number;
  color: string;
  /** Dark segments need white text. */
  light?: boolean;
}

interface SegmentedBarProps {
  parts: Segment[];
  format?: (v: number) => string;
  height?: number;
  /** Hide the legend when several bars share one. */
  legend?: boolean;
}

/** One whole split into parts, read at a glance. Values print inside a part only when they fit. */
export function SegmentedBar({ parts, format = (v) => `${Math.round(v)}%`, height = 44, legend = true }: SegmentedBarProps) {
  const total = parts.reduce((a, p) => a + p.value, 0);
  return (
    <div className={styles.wrap}>
      <div className={styles.bar} style={{ height }} role="img" aria-label={parts.map((p) => `${p.label} ${format(p.value)}`).join(", ")}>
        {parts.map((p) => {
          const share = (p.value / total) * 100;
          return (
            <div key={p.label} className={styles.part} style={{ flexGrow: p.value, background: p.color, color: p.light ? "#fff" : "var(--color-ink)" }} title={`${p.label}: ${format(p.value)}`}>
              {share >= 8 && <span className={styles.value}>{format(p.value)}</span>}
            </div>
          );
        })}
      </div>
      {legend && <ul className={styles.legend}>
        {parts.map((p) => (
          <li key={p.label}>
            <span className={styles.swatch} style={{ background: p.color }} />
            <span className={styles.name}>{p.label}</span>
            <span className={styles.figure}>{format(p.value)}</span>
          </li>
        ))}
      </ul>}
    </div>
  );
}
