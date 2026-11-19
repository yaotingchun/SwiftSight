import { ArrowLeft, Printer } from "lucide-react";
import { useEffect, useLayoutEffect, useRef, type ReactNode } from "react";
import { Link } from "react-router-dom";
import logo from "../../assets/swift-logo.png";
import { COPYRIGHT, NAV_ITEMS, type NavEntry } from "../../config/navigation";
import { PAGE_COMPONENTS, REPORT_PARTS } from "../registry";
import styles from "./ReportPage.module.css";

/** Every sheet registers its fit function here, so printing can refit them all first. */
const fitters = new Set<() => void>();
const fitAll = () => fitters.forEach((fit) => fit());

/**
 * Print view: every tab on its own A3 sheet, shrunk to fit when needed,
 * so "Save as PDF" gives one PDF page per feature group (long tabs listed in REPORT_PARTS get several).
 */
export function ReportPage() {
  useEffect(() => {
    window.addEventListener("beforeprint", fitAll);
    return () => window.removeEventListener("beforeprint", fitAll);
  }, []);

  const print = () => {
    fitAll();
    window.print();
  };

  // Long tabs are printed over several sheets; each sheet renders one part of the page.
  const sheets = NAV_ITEMS.filter((item) => PAGE_COMPONENTS[item.path]).flatMap((item) => {
    const parts = REPORT_PARTS[item.path] ?? 1;
    return Array.from({ length: parts }, (_, i) => ({ item, part: parts > 1 ? i + 1 : undefined, parts }));
  });

  return (
    <div className={styles.report}>
      {/* Page size lives here, not in a global stylesheet, so it cannot clash with the 16:9 slide deck. */}
      <style>{"@page { size: A3 portrait; margin: 0; }"}</style>
      <div className={styles.toolbar}>
        <Link to="/" className={styles.back}>
          <ArrowLeft size={16} aria-hidden /> Back to dashboard
        </Link>
        <div className={styles.toolbarText}>
          <strong>SwiftSight report · {sheets.length} pages</strong>
          <span>In the print window choose "Save as PDF" and tick "Background graphics".</span>
        </div>
        <button type="button" className={styles.print} onClick={print}>
          <Printer size={16} aria-hidden /> Save as PDF
        </button>
      </div>
      {sheets.map(({ item, part, parts }, i) => {
        const Page = PAGE_COMPONENTS[item.path];
        return (
          <Sheet key={`${item.path}-${part ?? 0}`} item={item} part={part} parts={parts} number={i + 1} total={sheets.length}>
            <Page part={part} />
          </Sheet>
        );
      })}
    </div>
  );
}

interface SheetProps {
  item: NavEntry;
  part?: number;
  parts: number;
  number: number;
  total: number;
  children: ReactNode;
}

function Sheet({ item, part, parts, number, total, children }: SheetProps) {
  const bodyRef = useRef<HTMLDivElement>(null);
  const innerRef = useRef<HTMLDivElement>(null);

  useLayoutEffect(() => {
    const body = bodyRef.current;
    const inner = innerRef.current;
    if (!body || !inner) return;

    // Lay the page out wider until its height fits the sheet, then scale it back down to the sheet width.
    // Wider layouts are never taller, so the loop only grows and always settles.
    const fit = () => {
      const W = body.clientWidth;
      const H = body.clientHeight;
      if (!W || !H) return;
      const fits = (w: number) => {
        inner.style.width = `${w}px`;
        return inner.offsetHeight * W <= H * w;
      };
      // Charts re-render after the width changes, which re-triggers this fit. Keep the current width while it
      // still fits without much wasted space, so those re-renders settle instead of bouncing between layouts.
      const current = parseFloat(inner.style.width) || 0;
      if (current >= W && fits(current) && (current === W || !fits(Math.max(W, Math.round(current * 0.95))))) {
        fits(current);
        inner.style.transform = `scale(${W / current})`;
        return;
      }
      let lo = W;
      let width = W;
      for (let i = 0; i < 6 && !fits(width); i++) {
        lo = width;
        width = Math.ceil((inner.offsetHeight * W) / H);
      }
      // The chart grid can switch to more columns as the layout widens, so the first fitting width may be far too wide:
      // narrow it back down to the smallest width that still fits (largest text on the sheet).
      for (let i = 0; i < 10 && width - lo > 8; i++) {
        const mid = Math.round((lo + width) / 2);
        if (fits(mid)) width = mid;
        else lo = mid;
      }
      fits(width);
      inner.style.transform = `scale(${W / width})`;
    };

    fitters.add(fit);
    // Safety net: never refit endlessly from resize notifications (printing always refits through fitAll).
    let runs = 0;
    const observer = new ResizeObserver(() => {
      if (++runs <= 40) fit();
    });
    observer.observe(inner);
    fit();
    return () => {
      fitters.delete(fit);
      observer.disconnect();
    };
  }, []);

  return (
    <section className={styles.sheet}>
      <header className={styles.sheetHeader}>
        <img src={logo} alt="" className={styles.logo} />
        <span className={styles.brand}>SwiftSight</span>
        <span className={styles.crumb}>
          {item.section} · {item.label}
          {part ? ` (${part} of ${parts})` : ""}
        </span>
        <span className={styles.pageNo}>
          {number} / {total}
        </span>
      </header>
      <div ref={bodyRef} className={styles.body}>
        <div ref={innerRef} className={styles.inner}>
          {children}
        </div>
      </div>
      <footer className={styles.sheetFooter}>{COPYRIGHT}</footer>
    </section>
  );
}
