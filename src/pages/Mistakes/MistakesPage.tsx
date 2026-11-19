import { Bar, BarChart, CartesianGrid, Line, LineChart, ReferenceArea, ReferenceLine, ResponsiveContainer, Scatter, ScatterChart, Tooltip, XAxis, YAxis } from "recharts";
import { DotPlot } from "../../components/charts/DotPlot";
import { axis, grid, tooltip } from "../../components/charts/chartTheme";
import { Callout, ChartCard, ChartGrid, KpiStrip, Legend, Loading, PageHeader, RuleList } from "../../components/ui";
import { COLORS, TYPE_COLORS } from "../../lib/colors";
import { fmtInt, fmtPct, fmtUsd } from "../../lib/format";
import { useData } from "../../lib/useData";

interface TypoYear { expected: number; p999: number; largest: number }
interface MistakesData {
  benford: { digits: ({ digit: number } & Record<string, number>)[]; mad: Record<string, number> };
  shift: { k: number; label: string; payments: number; hidden: boolean }[];
  hiddenShare: number;
  thresholds: { check: string; alertsPerDay: number; rowsCaught: number; alertsReal: number; moneyCaught: number }[];
  dupSizes: { copies: number; clusters: number }[];
  dupSpans: { minutes: string; clusters: number }[];
  recall: { metric: string; recall: number; normal: number }[];
  shiftMoney: { k: number; payments: number; usd: number; paymentShare: number; moneyShare: number }[];
  dupGroups: { copies: number; minutes: number }[];
  largestPayments: { checked: number; fatFinger: number; smallestOfThem: number };
  kpis: { ffRows: number; ffValue: number; ffValueShare: number; dupRows: number; dupClusters: number; dupMaxSpan: number; recallRows: number; recallLinks: number };
}
const SHIFT_SIZES = ["1", "10", "100", "1,000", "10K", "100K", "1M", "10M"];
/** -3 -> "÷1,000", 0 -> "same", 5 -> "×100K" */
const shiftLabel = (k: number) => (k === 0 ? "same" : `${k > 0 ? "×" : "÷"}${SHIFT_SIZES[Math.abs(k)]}`);

const BENFORD_LINES = [
  // The wide fat-finger line is drawn first so the thin normal line on top stays visible where they match.
  { key: "Fat finger", label: "Fat finger", color: TYPE_COLORS["Fat finger"], dash: false, width: 5 },
  { key: "Duplicate", label: "Duplicate", color: TYPE_COLORS.Duplicate, dash: false, width: 2.5 },
  { key: "Normal", label: "Normal", color: "#555f60", dash: false, width: 1.8 },
  { key: "Benford", label: "Benford's law", color: COLORS.rule, dash: true, width: 2 },
];

export function MistakesPage() {
  const { data, error } = useData<MistakesData>("errors");
  const { data: cost, error: costError } = useData<{ typoRisk: { before: TypoYear; after: TypoYear; scamPerYear: number } }>("cost");
  if (!data || !cost) return <Loading error={error ?? costError} />;
  const tr = cost.typoRisk;
  const yearsOfScams = tr.before.largest / tr.scamPerYear;
  const k = data.kpis;
  const mirror = data.shiftMoney.map((m) => ({ k: m.k, count: m.paymentShare, money: -m.moneyShare }));
  const groupsBySize: Record<number, number> = Object.fromEntries(data.dupSizes.map((d) => [d.copies, d.clusters]));
  // spread dots of the same size a little up and down so they do not hide each other
  const dupDots = data.dupGroups.map((g, i) => ({ minutes: g.minutes, y: g.copies + (((i * 37) % 11) / 10 - 0.5) * 0.5 }));
  return (
    <>
      <PageHeader eyebrow="What goes wrong · ANOMALY_TYPE" title="Mistakes & Recalls"
        takeaway="Typos are rare but move 18% of all money. Duplicates are copies within two hours. Recalls have no pattern." />
      <KpiStrip items={[
        { value: fmtUsd(k.ffValue), label: "moved by fat-finger mistakes", note: `${fmtInt(k.ffRows)} payments = ${fmtPct(k.ffValueShare, 0)} of all money` },
        { value: `${data.largestPayments.fatFinger} of ${data.largestPayments.checked}`, label: "largest payments in the data are typos", note: `every payment above ${fmtUsd(data.largestPayments.smallestOfThem, 1)}` },
        { value: fmtInt(k.dupClusters), label: "duplicate groups", note: `${fmtInt(k.dupRows)} payments, all within ${Math.round(k.dupMaxSpan)} minutes` },
        { value: String(k.recallLinks), label: "links between recalls and anything else", note: `${fmtInt(k.recallRows)} recalls, pure random label` },
      ]} />
      <RuleList rules={[
        { id: "E1", confidence: "Strong", limit: "About a quarter of typos make the amount smaller or change it by less than 10×, so they look normal.", title: "A fat finger is a normal amount with the decimal point in the wrong place", detail: "Amount × or ÷ 10, 100, 1,000…; most often ×10 to ×1,000.", evidence: "Amounts jump by whole powers of 10 from the sender's usual size" },
        { id: "E2", confidence: "Strong", title: "Small typos hide; big typos carry the money", detail: "×10 and ×100 slips look normal; huge slips hold the money.", evidence: `${fmtPct(data.hiddenShare, 0)} of typos hide · a ×10,000 check catches 93% of typo money` },
        { id: "E3", confidence: "Exact", title: "A duplicate is 2 to 5 exact copies of one payment, sent within 2 hours", detail: "Same sender, receiver, amount and route; every copy labelled.", evidence: `${fmtInt(k.dupClusters)} groups, longest ${Math.round(k.dupMaxSpan)} minutes, all members labelled` },
        { id: "E4", confidence: "Likely", limit: "A negative result: nothing we tested predicts a recall, which is the best evidence a random label can give.", title: "A customer recall is a random label", detail: "Recalls look exactly like normal payments on every feature.", evidence: `0 of ${fmtInt(k.recallRows)} recalls share a relationship with any other anomaly` },
        { id: "E5", confidence: "Strong", title: "The auditor's first-digit test catches duplicates, not typos", detail: "Moving the decimal point never changes an amount's first digit, so typos keep Benford's pattern; repeated copies do not.", evidence: `Average gap from Benford: normal ${data.benford.mad.Normal.toFixed(3)}, scams ${data.benford.mad.Scams.toFixed(3)}, typos ${data.benford.mad["Fat finger"].toFixed(3)}, duplicates ${data.benford.mad.Duplicate.toFixed(3)} (above 0.015 = does not fit)` },
        { id: "E6", confidence: "Likely", limit: "Assumes typos keep their rate from this quarter; money sent by mistake is often recovered, so this is exposure, not loss.", title: "Typos are a steady, heavy-tailed operational risk that one check removes", detail: "How often typos happen × how big they get, over 100,000 simulated years.", evidence: `Bad year (99.9%): ${fmtUsd(tr.before.p999, 0)} → ${fmtUsd(tr.after.p999, 0)} with the amount check; the largest single slip (${fmtUsd(tr.before.largest, 1)}) equals ${yearsOfScams.toFixed(1)} years of scam losses` },
      ]} />
      <ChartGrid>
        <ChartCard rules={["E1", "E2"]} title="Most typos are small; the money is in the few huge ones" howToRead="Size of slip vs the sender's usual. Up: share of typos; down: share of typo money. Shaded: hides among normal payments.">
          <Legend items={[{ label: "Share of typos (up)", color: TYPE_COLORS["Fat finger"] }, { label: "Share of typo money (down)", color: COLORS.rule }]} />
          <ResponsiveContainer width="100%" height={280}>
            <BarChart data={mirror} stackOffset="sign" margin={{ top: 18 }}>
              <CartesianGrid {...grid} />
              <XAxis dataKey="k" {...axis} tickFormatter={shiftLabel} interval={0} angle={-30} textAnchor="end" height={50} />
              <YAxis {...axis} tickFormatter={(v) => `${Math.abs(v)}%`} width={40} domain={[-50, 25]} ticks={[-50, -25, 0, 25]} />
              <Tooltip {...tooltip} labelFormatter={(v) => shiftLabel(Number(v))} formatter={(v) => fmtPct(Math.abs(Number(v)), 1)} />
              <ReferenceArea x1={-2} x2={2} fill={COLORS.muted} fillOpacity={0.18} label={{ value: "hidden among normal payments", position: "insideTop", fontSize: 11, fill: COLORS.inkMuted }} />
              <ReferenceLine y={0} stroke={COLORS.inkMuted} />
              <Bar dataKey="count" name="Share of typos" stackId="m" fill={TYPE_COLORS["Fat finger"]} radius={[3, 3, 0, 0]} />
              <Bar dataKey="money" name="Share of typo money" stackId="m" fill={COLORS.rule} radius={[0, 0, 3, 3]} />
            </BarChart>
          </ResponsiveContainer>
        </ChartCard>
        <ChartCard rules={["E4"]} title="Customer recalls look exactly like normal payments" howToRead="Share with each feature: normal (open) vs recalls (filled).">
          <DotPlot rows={data.recall.map((r) => ({ label: r.metric, from: r.normal, value: r.recall, color: TYPE_COLORS["Customer recall"] }))} domain={[0, 100]} ticks={[0, 25, 50, 75, 100]}
            format={(v) => fmtPct(v, 0)} fromLabel="Normal payments" toLabel="Customer recalls" labelWidth={200} rowHeight={30} width={900} />
        </ChartCard>
        <ChartCard rules={["E3"]} title="Every duplicate group: 2 to 5 copies, always within 2 hours" howToRead={`One dot per duplicate group (${data.dupGroups.length}): minutes from first to last copy vs copies.`}>
          <ResponsiveContainer width="100%" height={240}>
            <ScatterChart margin={{ top: 16, right: 24, bottom: 14 }}>
              <CartesianGrid {...grid} vertical />
              <XAxis dataKey="minutes" type="number" domain={[0, 150]} ticks={[0, 30, 60, 90, 120, 150]} {...axis} tickFormatter={(v) => `${v} min`}
                label={{ value: "time from first to last copy", position: "insideBottom", offset: -8, fontSize: 11, fill: COLORS.inkMuted }} />
              <YAxis dataKey="y" type="number" domain={[1.5, 5.5]} ticks={[2, 3, 4, 5]} {...axis} width={120} tickFormatter={(v) => `${v} copies (${groupsBySize[v] ?? 0} groups)`} />
              <Tooltip {...tooltip} formatter={(v, n) => (n === "y" ? `${Math.round(Number(v))} copies` : `${Number(v).toFixed(0)} min`)} labelFormatter={() => ""} />
              <ReferenceArea x1={120} x2={150} fill={COLORS.muted} fillOpacity={0.25} label={{ value: "never", position: "insideTop", fontSize: 11, fill: COLORS.inkMuted }} />
              <ReferenceLine x={120} stroke={COLORS.rule} strokeWidth={2} strokeDasharray="6 4" label={{ value: "2 hours", position: "top", fontSize: 11, fontWeight: 700, fill: COLORS.rule }} />
              <Scatter data={dupDots} fill={TYPE_COLORS.Duplicate} fillOpacity={0.8} stroke="#fff" strokeWidth={1.5} isAnimationActive={false} />
            </ScatterChart>
          </ResponsiveContainer>
        </ChartCard>
        <ChartCard rules={["E5"]} title="Typos follow Benford's first-digit pattern; only duplicates break it" howToRead="Share of amounts starting with each digit 1–9. Dashed = Benford's law, the pattern most real money amounts follow.">
          <Legend items={BENFORD_LINES.map((l) => ({ label: l.label, color: l.color, shape: l.dash ? ("dash" as const) : ("line" as const) }))} />
          <ResponsiveContainer width="100%" height={230}>
            <LineChart data={data.benford.digits} margin={{ top: 10, right: 16, bottom: 16 }}>
              <CartesianGrid {...grid} />
              <XAxis dataKey="digit" {...axis} label={{ value: "first digit of the amount", position: "insideBottom", offset: -8, fontSize: 11, fill: COLORS.inkMuted }} />
              <YAxis {...axis} domain={[0, 40]} ticks={[0, 10, 20, 30, 40]} tickFormatter={(v) => `${v}%`} width={40} />
              <Tooltip {...tooltip} labelFormatter={(v) => `First digit ${v}`} formatter={(v) => fmtPct(Number(v), 1)} />
              {BENFORD_LINES.map((l) => <Line key={l.key} dataKey={l.key} name={l.label} stroke={l.color} strokeWidth={l.width} strokeOpacity={l.key === "Fat finger" ? 0.55 : 1} strokeDasharray={l.dash ? "6 4" : undefined} dot={false} isAnimationActive={false} />)}
            </LineChart>
          </ResponsiveContainer>
        </ChartCard>
        <ChartCard wide rules={["E6"]} title={`The amount check cuts a bad typo year from ${fmtUsd(tr.before.p999, 0)} to ${fmtUsd(tr.after.p999, 0)}`} howToRead="Money sent by mistake per year. Open = no checks, filled = with the amount check; dashed = a year of scam losses.">
          <DotPlot rows={[
            { label: "Typical year", from: tr.before.expected, value: tr.after.expected, color: TYPE_COLORS["Fat finger"], valueLabel: `${fmtUsd(tr.before.expected, 0)} → ${fmtUsd(tr.after.expected, 0)}` },
            { label: "1-in-1,000 bad year", from: tr.before.p999, value: tr.after.p999, color: TYPE_COLORS["Fat finger"], valueLabel: `${fmtUsd(tr.before.p999, 0)} → ${fmtUsd(tr.after.p999, 0)}` },
            { label: "Largest single typo", from: tr.before.largest, value: tr.after.largest, color: TYPE_COLORS["Fat finger"], valueLabel: `${fmtUsd(tr.before.largest, 1)} → ${fmtUsd(tr.after.largest, 0)}` },
          ]} domain={[1e7, 1e13]} log ticks={[1e7, 1e9, 1e11, 1e13]} tickFormat={(v) => fmtUsd(v, 0)} format={(v) => fmtUsd(v, 0)}
            references={[{ value: tr.scamPerYear, label: "scam losses / year" }]} fromLabel="No checks" toLabel="With amount check" labelWidth={150} rowHeight={40} />
        </ChartCard>
      </ChartGrid>
      <Callout>
        <p>An "are you sure?" check at 10,000× the usual amount stops 93% of typo money for about 8 alerts a day. Hold exact copies for 2 hours; treat recalls as customer service.</p>
      </Callout>
    </>
  );
}
