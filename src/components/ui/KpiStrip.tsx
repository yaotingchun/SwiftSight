import styles from "./KpiStrip.module.css";

export interface Kpi {
  value: string;
  label: string;
  note?: string;
}

export function KpiStrip({ items }: { items: Kpi[] }) {
  return (
    <section className={styles.strip} aria-label="Key numbers">
      {items.map((k) => (
        <div key={k.label} className={styles.tile}>
          <span className={styles.value}>{k.value}</span>
          <span className={styles.label}>{k.label}</span>
          {k.note && <span className={styles.note}>{k.note}</span>}
        </div>
      ))}
    </section>
  );
}
