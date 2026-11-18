import { Info } from "lucide-react";
import styles from "./SidebarFooter.module.css";

interface SidebarFooterProps {
  collapsed: boolean;
}

/** Dataset context, always visible so every number on screen has a known scope. */
export function SidebarFooter({ collapsed }: SidebarFooterProps) {
  if (collapsed) {
    return (
      <div className={styles.iconOnly} title="10M synthetic payments · 30 Apr – 31 Jul 2023">
        <Info size={16} strokeWidth={1.75} aria-hidden />
      </div>
    );
  }
  return (
    <div className={styles.card}>
      <span className={styles.heading}>Dataset</span>
      <span className={styles.value}>10,000,000 payments</span>
      <span className={styles.meta}>30 Apr – 31 Jul 2023 · synthetic</span>
    </div>
  );
}
