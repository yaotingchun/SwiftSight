import { Lightbulb } from "lucide-react";
import type { ReactNode } from "react";
import styles from "./Callout.module.css";

export function Callout({ title = "What this means", children }: { title?: string; children: ReactNode }) {
  return (
    <aside className={styles.callout}>
      <Lightbulb className={styles.icon} size={20} strokeWidth={1.75} aria-hidden />
      <div>
        <h2 className={styles.title}>{title}</h2>
        <div className={styles.text}>{children}</div>
      </div>
    </aside>
  );
}
