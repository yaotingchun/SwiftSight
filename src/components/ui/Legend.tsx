import type { CSSProperties } from "react";
import styles from "./Legend.module.css";

export interface LegendItem {
  label: string;
  color: string;
  /** "dash" draws a dashed line (used for 'what the rule predicts'). */
  shape?: "box" | "line" | "dash" | "dot";
}

export function Legend({ items }: { items: LegendItem[] }) {
  return (
    <ul className={styles.legend}>
      {items.map((i) => (
        <li key={i.label} className={styles.item}>
          <span className={`${styles.swatch} ${styles[i.shape ?? "box"]}`} style={{ "--c": i.color } as CSSProperties} aria-hidden />
          {i.label}
        </li>
      ))}
    </ul>
  );
}
