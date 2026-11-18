import styles from "./Sources.module.css";

import type { Source } from "../../lib/sources";


interface SourcesProps {
  items: Source[];
  /** What the outside figures were used for on this page. */
  use: string;
}

export function Sources({ items, use }: SourcesProps) {
  return (
    <footer className={styles.wrap}>
      <p className={styles.use}>
        <strong>Outside references</strong> (not payment data): {use}
      </p>
      <ol className={styles.list}>
        {items.map((s) => (
          <li key={s.url}>
            {s.apa} <a href={s.url}>{s.url}</a>
          </li>
        ))}
      </ol>
    </footer>
  );
}
