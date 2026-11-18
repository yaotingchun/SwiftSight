import styles from "./PageHeader.module.css";

interface PageHeaderProps {
  eyebrow: string;
  title: string;
  /** The single sentence the judges should remember from this page. */
  takeaway: string;
}

export function PageHeader({ eyebrow, title, takeaway }: PageHeaderProps) {
  return (
    <header className={styles.header}>
      <span className={styles.eyebrow}>{eyebrow}</span>
      <h1 className={styles.title}>{title}</h1>
      <p className={styles.takeaway}>{takeaway}</p>
    </header>
  );
}
