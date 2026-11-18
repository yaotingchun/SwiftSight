import { ChevronRight } from "lucide-react";
import styles from "./Pipeline.module.css";

export interface PipelineStep {
  title: string;
  text: string;
}

/** Steps drawn left-to-right with arrows. */
export function Pipeline({ steps }: { steps: PipelineStep[] }) {
  return (
    <ol className={styles.row} style={{ gridTemplateColumns: `repeat(${steps.length}, minmax(0, 1fr))` }}>
      {steps.map((s, i) => (
        <li key={s.title} className={styles.item}>
          <div className={styles.step}>
            <span className={styles.num}>{i + 1}</span>
            <strong className={styles.title}>{s.title}</strong>
            <span className={styles.text}>{s.text}</span>
          </div>
          {i < steps.length - 1 && <ChevronRight className={styles.arrow} size={18} aria-hidden />}
        </li>
      ))}
    </ol>
  );
}
