import styles from "./Loading.module.css";

export function Loading({ error }: { error?: string | null }) {
  return <div className={styles.box}>{error ? `Data not available: ${error}` : "Loading…"}</div>;
}
