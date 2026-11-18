import { CheckCircle2 } from "lucide-react";
import styles from "./RuleList.module.css";

export interface Rule {
  id: string;
  /** The rule in plain words. */
  title: string;
  /** Formula or parameters, in simple terms. */
  detail?: string;
  /** The number that proves it. */
  evidence: string;
  /** How sure we are: Exact = true on every record tested; Strong = clear and measured; Likely = fits, but the size or cause is less certain. */
  confidence?: Confidence;
  /** Where the rule stops applying, or what it depends on. */
  limit?: string;
}

export type Confidence = "Exact" | "Strong" | "Likely";

const CONFIDENCE_NOTE: Record<Confidence, string> = {
  Exact: "true on every record tested",
  Strong: "clear and measured",
  Likely: "fits the data, but the size or cause is less certain",
};

export function RuleList({ rules, heading = "The rules we found" }: { rules: Rule[]; heading?: string }) {
  return (
    <section className={styles.wrap} aria-label={heading}>
      <div className={styles.headRow}>
        <h2 className={styles.heading}>{heading}</h2>
        {rules.some((r) => r.confidence) && (
          <p className={styles.key}>
            How sure we are:
            {(Object.keys(CONFIDENCE_NOTE) as Confidence[]).map((c) => (
              <span key={c}>
                <span className={styles.conf} data-level={c}>{c}</span> {CONFIDENCE_NOTE[c]}
              </span>
            ))}
          </p>
        )}
      </div>
      <ol className={styles.list}>
        <li className={`${styles.row} ${styles.head}`} aria-hidden>
          <span />
          <span>Rule</span>
          <span>Evidence in the data</span>
          <span>How sure</span>
        </li>
        {rules.map((r) => (
          <li key={r.id} className={styles.row}>
            <span className={styles.badge}>{r.id}</span>
            <div className={styles.body}>
              <h3 className={styles.title}>{r.title}</h3>
              {r.detail && <p className={styles.detail}>{r.detail}</p>}
              {r.limit && <p className={styles.limit}><strong>Limit:</strong> {r.limit}</p>}
            </div>
            <p className={styles.evidence}>
              <CheckCircle2 size={14} strokeWidth={2} aria-hidden />
              <span>{r.evidence}</span>
            </p>
            <span className={styles.confCell}>
              {r.confidence && <span className={styles.conf} data-level={r.confidence} title={CONFIDENCE_NOTE[r.confidence]}>{r.confidence}</span>}
            </span>
          </li>
        ))}
      </ol>
    </section>
  );
}
