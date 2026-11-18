import type { ReactNode } from "react";
import styles from "./ChartCard.module.css";

interface ChartCardProps {
  /** Which rule(s) this chart proves, e.g. ["V2"]. */
  rules?: string[];
  title: string;
  /** One sentence on how to read the chart. */
  howToRead?: string;
  footnote?: string;
  /** Span both columns of the chart grid. */
  /** true = always full width; "two-column" = full width only while the grid has two columns (normal view). */
  wide?: boolean | "two-column";
  children: ReactNode;
}

export function ChartCard({ rules, title, howToRead, footnote, wide, children }: ChartCardProps) {
  return (
    <article className={`${styles.card} ${wide === "two-column" ? styles.wideTwo : wide ? styles.wide : ""}`}>
      <header className={styles.header}>
        {rules && rules.length > 0 && (
          <span className={styles.proves}>Proves {rules.join(" + ")}</span>
        )}
        <h3 className={styles.title}>{title}</h3>
        {howToRead && <p className={styles.how}>{howToRead}</p>}
      </header>
      <div className={styles.body}>{children}</div>
      {footnote && <p className={styles.footnote}>{footnote}</p>}
    </article>
  );
}

export function ChartGrid({ children }: { children: ReactNode }) {
  return <section className={styles.grid}>{children}</section>;
}
