import { COLORS } from "../../lib/colors";
import styles from "./MeterList.module.css";

export interface Meter {
  label: string;
  value: number;
  max?: number;
  color?: string;
  display: string;
  note?: string;
}

/** Several ratios, one per row, each against its own whole. */
export function MeterList({ rows }: { rows: Meter[] }) {
  return (
    <ul className={styles.list}>
      {rows.map((r) => (
        <li key={r.label} className={styles.row} title={`${r.label}: ${r.display}`}>
          <span className={styles.label}>
            {r.label}
            {r.note && <span className={styles.note}>{r.note}</span>}
          </span>
          <span className={styles.track}>
            <span className={styles.fill} style={{ width: `${Math.max((r.value / (r.max ?? 100)) * 100, 0.6)}%`, background: r.color ?? COLORS.data }} />
          </span>
          <span className={styles.figure}>{r.display}</span>
        </li>
      ))}
    </ul>
  );
}
