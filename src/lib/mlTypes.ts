/** Shape of public/data/ml.json (written by analysis/ml_insights.py). */
type TypeShares = Record<"Romance scam" | "CEO scam" | "Invoice fraud" | "Fat finger" | "Duplicate" | "Customer recall", number>;
export interface Segment extends TypeShares {
  segment: string;
  senders: number;
  payments: number;
  typicalUsd: number | null;
  medPayments: number;
  currencies: number | null;
  business: number | null;
}
export interface MLData {
  volume: {
    weekly: { week: string; payments: number; level: number }[];
    levels: number[];
    offLevelMax: number;
    models: { model: string; all: number; mondays: number; tueFri: number }[];
    backtest: { date: string; actual: number; best: number; xgb: number; naive: number }[];
  };
  anomalies: { dispersion: { type: string; dispersion: number; inside: number; unit: string }[]; maeRate: number; maeFlat: number; errorCut: number };
  fx: { models: { model: string; error: number }[]; direction: number; autocorr: number; kurtosis: number; currencies: number };
  segments: { segments: Segment[]; senders: number };
  banks: { fastSeconds: number; slowSeconds: number; slowShare: number; slowTraffic: number; confident: number; banks: number; bySize: { size: string; slow: number }[] };
  isolation: { types: { type: string; top1: number; money: number; lift: number }[]; gains: ({ budget: number } & Record<string, number>)[] };
  graph: { gain: { checked: number; found: number }[]; auc: number; top1: number; newMules: number; knownMules: number; seenAsSender: number; reusedShare: number };
}
