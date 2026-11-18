const nf = (digits: number) => new Intl.NumberFormat("en-US", { maximumFractionDigits: digits, minimumFractionDigits: digits });

/** 1234567 -> "1,234,567" */
export const fmtInt = (v: number) => nf(0).format(Math.round(v));

/** 12.345 -> "12.3%" */
export const fmtPct = (v: number, digits = 1) => `${nf(digits).format(v)}%`;

/** 1.5e11 -> "$150B", 2.3e6 -> "$2.3M" */
export function fmtUsd(v: number, digits = 1): string {
  const abs = Math.abs(v);
  if (abs >= 1e9) return `$${nf(abs >= 1e11 ? 0 : digits).format(v / 1e9)}B`;
  if (abs >= 1e6) return `$${nf(digits).format(v / 1e6)}M`;
  if (abs >= 1e3) return `$${nf(abs >= 1e5 ? 0 : digits).format(v / 1e3)}K`;
  return `$${nf(abs < 10 ? 2 : 0).format(v)}`;
}

/** 1.5e6 -> "1.5M" */
export function fmtCompact(v: number, digits = 1): string {
  const abs = Math.abs(v);
  // Switch unit just below the boundary so 999,998 reads "1M", not "1,000K".
  if (abs >= 9.995e8) return `${nf(digits).format(v / 1e9)}B`;
  if (abs >= 9.995e5) return `${nf(digits).format(v / 1e6)}M`;
  if (abs >= 1e3) return `${nf(abs >= 1e4 ? 0 : digits).format(v / 1e3)}K`;
  return nf(0).format(v);
}

/** 3.21 -> "3.2x" */
export const fmtTimes = (v: number, digits = 1) => `${nf(digits).format(v)}×`;
