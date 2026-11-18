import type { NavEntry } from "../../config/navigation";
import styles from "./PlaceholderPage.module.css";

interface PlaceholderPageProps {
  item: NavEntry;
}

/** Temporary page shell until each feature tab is implemented. */
export function PlaceholderPage({ item }: PlaceholderPageProps) {
  return (
    <>
      <header className={styles.header}>
        <span className={styles.eyebrow}>{item.section}</span>
        <h1 className={styles.title}>{item.label}</h1>
        <p className={styles.description}>{item.description}</p>
      </header>
      <section className={styles.empty}>Content coming soon</section>
    </>
  );
}
