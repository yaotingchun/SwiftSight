import styles from "./HeatTable.module.css";

interface HeatTableProps {
  rows: Record<string, string | number>[];
  rowKey: string;
  baseline: string;
  columns: string[];
}

/** Table of % values; each cell is coloured by how it compares with the baseline column (Normal). */
export function HeatTable({ rows, rowKey, baseline, columns }: HeatTableProps) {
  const tone = (v: number, b: number) => {
    if (b <= 0.05 && v >= 5) return styles.high;
    const r = (v + 0.05) / (b + 0.05);
    if (r >= 3) return styles.high;
    if (r >= 1.6) return styles.mid;
    if (r <= 0.34) return styles.low;
    return "";
  };
  return (
    <div className={styles.wrap}>
      <table className={styles.table}>
        <thead>
          <tr>
            <th className={styles.rowHead}>% of payments that…</th>
            <th>{baseline}</th>
            {columns.map((c) => (
              <th key={c}>{c}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((r) => {
            const b = Number(r[baseline]);
            return (
              <tr key={String(r[rowKey])}>
                <td className={styles.rowHead}>{r[rowKey]}</td>
                <td className={styles.base}>{fmt(b)}</td>
                {columns.map((c) => {
                  const v = Number(r[c]);
                  return (
                    <td key={c} className={tone(v, b)}>
                      {fmt(v)}
                    </td>
                  );
                })}
              </tr>
            );
          })}
        </tbody>
      </table>
      <div className={styles.key}>
        <span className={`${styles.chip} ${styles.high}`} /> much more than normal
        <span className={`${styles.chip} ${styles.mid}`} /> more than normal
        <span className={`${styles.chip} ${styles.low}`} /> much less than normal
      </div>
    </div>
  );
}

const fmt = (v: number) => (v >= 10 ? v.toFixed(0) : v >= 1 ? v.toFixed(1) : v.toFixed(2));
