import type { ReactNode } from "react";
import styles from "./DataTable.module.css";

export interface Column<T> {
  key: keyof T & string;
  label: string;
  align?: "left" | "right";
  render?: (row: T) => ReactNode;
}

export function DataTable<T extends object>({ columns, rows }: { columns: Column<T>[]; rows: T[] }) {
  return (
    <div className={styles.wrap}>
      <table className={styles.table}>
        <thead>
          <tr>
            {columns.map((c) => (
              <th key={c.key} className={c.align === "right" ? styles.right : undefined}>{c.label}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((r, i) => (
            <tr key={i}>
              {columns.map((c) => (
                <td key={c.key} className={c.align === "right" ? styles.right : undefined}>
                  {c.render ? c.render(r) : String((r as Record<string, unknown>)[c.key] ?? "")}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
