import { Area, AreaChart, CartesianGrid, LabelList, Line, LineChart, ReferenceLine, ResponsiveContainer, Scatter, ScatterChart, Tooltip, XAxis, YAxis } from "recharts";
import { Pipeline } from "../../components/charts/Pipeline";
import { RingChart } from "../../components/charts/RingChart";
import { axis, grid, ruleLine, tooltip } from "../../components/charts/chartTheme";
import { Callout, ChartCard, ChartGrid, KpiStrip, Legend, Loading, PageHeader, RuleList } from "../../components/ui";
import { COLORS } from "../../lib/colors";
import { fmtInt, fmtPct, fmtTimes } from "../../lib/format";
import { useData } from "../../lib/useData";
import type { MLData } from "../../lib/mlTypes";

interface RoutingData {
  length: { banks: number; observed: number; rule: number }[];
  hidden: { banks: number; observed: number; rule: number }[];
  hubs: { bank: string; city: string; ratio: number; visits: number }[];
  hubTypical: number;
  intermediaryOnly: number;
  delayHist: { seconds: number; banks: number }[];
  additive: Record<string, number | null>[];
  factors: { factor: string; seconds: number }[];
  coveredPairs: { range: string; pairs: number; share: number }[];
  jurisdiction: { currency: string; paidIn: number; otherCurrency: number; routes: number }[];
  thirdCurrency: { share: number; direct: number };
  coverByCurrency: { same: number; cross: number };
  bankScatter: { bank: string; sizeShare: number; midShare: number; hub: boolean; label: string | null }[];
  kpis: { direct: number; conversionMatch: number; slowBankShare: number; covered: number; hiddenShare: number };
}
/** Powers of ten between two bounds, for log axes. */
const logTicks = (lo: number, hi: number) => Array.from({ length: Math.round(Math.log10(hi / lo)) + 1 }, (_, i) => Number((lo * 10 ** i).toPrecision(1)));
const BUILD_STEPS = [
  { title: "Pick sender & receiver", text: "and the payment currency and amount" },
  { title: "Draw the route", text: "correspondent banks, often in the currency's home country" },
  { title: "Add noise", text: "5% of routes get a wrong first or last bank" },
  { title: "Insert scams", text: "the receiver's bank is replaced by a mule's bank" },
  { title: "Work out time & FX", text: "from the route: speed and currency changes" },
  { title: "Decorate", text: "hidden '...' parts that hide nothing" },
];
const secs = (v: number | null | undefined) => (v == null ? "–" : v >= 120 ? `${Math.round(v / 60)} min` : `${Math.round(v)} s`);

export function RoutingPage() {
  const { data, error } = useData<RoutingData>("routing");
  const { data: ml, error: mlError } = useData<MLData>("ml");
  if (!data || !ml) return <Loading error={error ?? mlError} />;
  const k = data.kpis;
  // Fast banks stay under ~30 s and slow ones start near 150 s (mixture model on ML Insights), so 100 s splits them.
  const slowCut = 100;
  const speed = data.delayHist.map((d) => ({ seconds: d.seconds, fast: d.seconds < slowCut ? d.banks : null, slow: d.seconds >= slowCut ? d.banks : null }));
  const withRatio = data.bankScatter.map((b) => ({ ...b, ratio: b.midShare / b.sizeShare }));
  const banks = withRatio.filter((b) => !b.hub);
  const hubs = withRatio.filter((b) => b.hub).sort((a, b) => a.sizeShare - b.sizeShare);
  // name only the three strongest hubs; the others stay as navy dots so labels do not collide
  const named = new Set([...hubs].sort((a, b) => b.ratio - a.ratio).slice(0, 3).map((h) => h.bank));
  hubs.forEach((h) => { if (!named.has(h.bank)) h.label = null; });
  const namedOrder = hubs.filter((h) => named.has(h.bank)).map((h) => h.bank);
  const xs = data.bankScatter.map((b) => b.sizeShare);
  const p10 = (v: number, up: boolean) => 10 ** (up ? Math.ceil(Math.log10(v)) : Math.floor(Math.log10(v)));
  const sx0 = p10(Math.min(...xs), false), sx1 = p10(Math.max(...xs), true);
  const never = data.coveredPairs[0].share, always = data.coveredPairs[data.coveredPairs.length - 1].share;
  const covered = [
    { label: "Never Covered", value: never, color: "#dde3e3" },
    { label: "Mixed", value: 100 - never - always, color: COLORS.mint },
    { label: "Always Covered", value: always, color: COLORS.rule, light: true },
  ];
  return (
    <>
      <PageHeader eyebrow="Payment features · BIC8_PATH, PARTICIPANT_COUNT, TRANSACTION_TYPE_CODE, CONTINUITY_QFLAG, CURRENCY_CONVERSION_COUNT, TOTAL_DURATION" title="Routing & Speed"
        takeaway="Middle banks are drawn by size, and a payment's time is the sum of each bank's own speed." />
      <KpiStrip items={[
        { value: fmtPct(k.direct, 0), label: "go straight from bank to bank", note: "no bank in between" },
        { value: fmtPct(k.conversionMatch, 1), label: "of currency-change counts match our formula", note: "an exact rule" },
        { value: fmtPct(ml.banks.slowShare, 0), label: "of banks are 'slow' banks", note: `yet they handle only ${fmtPct(ml.banks.slowTraffic, 0)} of traffic: big banks are fast` },
        { value: fmtPct(k.hiddenShare, 1), label: "of routes have a hidden '...' part", note: "it hides nothing: decoration only" },
      ]} />
      <RuleList rules={[
        { id: "R0", confidence: "Likely", limit: "The order is worked out from which steps leave traces on others; it is not seen directly.", title: "Every payment is built in the same 6 steps", detail: "Parties and amount, route, noise, scams, time and FX, decoration.", evidence: "Every step is confirmed by at least one exact test on the data" },
        { id: "R1", confidence: "Strong", title: "Each extra bank on the route is 1/e (≈ 0.37) as likely as the one before", detail: "63% direct (1 − 1/e), 23% one middle bank, 9% two; nothing changes this.", evidence: "Real shares match the rule at every route length" },
        { id: "R2", confidence: "Strong", limit: "When the currency belongs to neither end, middle banks sit in that currency's home zone 3–13× more often (see Correspondent Banking).", title: "Middle banks are drawn by size, favouring hub banks in financial centres", detail: "Frankfurt, London and Zurich hubs are used 2–3× their size.", evidence: `Hubs used up to ${fmtTimes(data.hubs[0].ratio, 1)} their size; ${data.intermediaryOnly} banks only ever appear in the middle` },
        { id: "R3", confidence: "Strong", title: "Every bank has its own fixed speed; a payment's time is the sum of its banks' times", detail: "Fast banks take seconds, slow banks 4–45 minutes each.", evidence: "Fast banks finish in seconds, slow banks take minutes, with almost nothing between (two separate hills)" },
        { id: "R4", confidence: "Strong", title: "'Covered' is a fixed setting for each pair of banks; hidden '...' parts are decoration", detail: "A bank pair always or never uses cover; '...' hits 5% of links at random.", evidence: `Most bank pairs are 0% or 100% Covered; ${fmtPct(k.covered, 1)} overall` },
      ]} />
      <ChartGrid>
        <ChartCard wide rules={["R0"]} title="Every payment is built in the same 6 steps, in this order" howToRead="Read left to right; each step leaves traces on the later ones.">
          <Pipeline steps={BUILD_STEPS} />
        </ChartCard>
        <ChartCard rules={["R1"]} title="Each extra bank on a route is 1/e (≈ 0.37) as likely as the one before" howToRead="Payments by banks on the route (each step down is 10× fewer). Dashed = the rule.">
          <Legend items={[{ label: "Real payments", color: COLORS.data, shape: "dot" }, { label: "Rule: each extra bank 1/e as likely", color: COLORS.rule, shape: "dash" }]} />
          <ResponsiveContainer width="100%" height={240}>
            <LineChart data={data.length} margin={{ top: 8, right: 16 }}>
              <CartesianGrid {...grid} />
              <XAxis dataKey="banks" {...axis} tickFormatter={(v) => `${v} banks`} />
              <YAxis {...axis} scale="log" domain={[0.1, 100]} ticks={[0.1, 1, 10, 100]} tickFormatter={(v) => `${v}%`} width={44} allowDataOverflow />
              <Tooltip {...tooltip} formatter={(v) => fmtPct(Number(v), 2)} />
              <Line dataKey="rule" name="Rule" {...ruleLine} />
              <Line dataKey="observed" name="Real payments" stroke="none" dot={{ r: 6, fill: COLORS.data, stroke: "#fff", strokeWidth: 2 }} isAnimationActive={false} />
            </LineChart>
          </ResponsiveContainer>
        </ChartCard>
        <ChartCard rules={["R2"]} title="Hub banks: used in the middle far more than their size predicts" howToRead="700 busiest banks: own payments vs use as a middle bank (1× = as its size suggests).">
          <ResponsiveContainer width="100%" height={270}>
            <ScatterChart margin={{ top: 12, right: 30, bottom: 16 }}>
              <CartesianGrid {...grid} vertical />
              <XAxis dataKey="sizeShare" type="number" scale="log" domain={[sx0, sx1]} ticks={logTicks(sx0, sx1)} tickFormatter={(v) => `${v}%`} {...axis} allowDataOverflow
                label={{ value: "share of all payments it sends or receives", position: "insideBottom", offset: -10, fontSize: 11, fill: COLORS.inkMuted }} />
              <YAxis dataKey="ratio" type="number" scale="log" domain={[0.01, 10]} ticks={[0.01, 0.1, 1, 10]} tickFormatter={(v) => `${v}×`} {...axis} width={44} allowDataOverflow />
              <Tooltip {...tooltip} formatter={(v, n) => (n === "ratio" ? fmtTimes(Number(v), 2) : fmtPct(Number(v), 3))} labelFormatter={() => ""} />
              <ReferenceLine y={1} stroke={COLORS.rule} strokeWidth={2} strokeDasharray="6 4" label={{ value: "as its size suggests", position: "insideBottomRight", fontSize: 11, fill: COLORS.rule }} />
              <Scatter data={banks} fill={COLORS.data} fillOpacity={0.25} shape={(p: { cx?: number; cy?: number }) => <circle cx={p.cx} cy={p.cy} r={2.5} fill={COLORS.data} fillOpacity={0.3} />} isAnimationActive={false} />
              <Scatter data={hubs} fill={COLORS.rule} stroke="#fff" strokeWidth={2} isAnimationActive={false}>
                <LabelList dataKey="label" content={(props) => {
                  const { x, y, value, index } = props as { x: number; y: number; value: string; index: number };
                  if (!value) return null;
                  // Named hubs sit close together: give each its own height above the dots, with a short leader line.
                  const slot = namedOrder.indexOf(hubs[index].bank);
                  const ly = y - 14 - slot * 15;
                  return (
                    <g>
                      <line x1={x} x2={x} y1={y - 5} y2={ly + 3} stroke="#333d3e" strokeWidth={0.8} opacity={0.5} />
                      <text x={x} y={ly} textAnchor="middle" fontSize={11} fontWeight={700} fill="#333d3e">{value}</text>
                    </g>
                  );
                }} />
              </Scatter>
            </ScatterChart>
          </ResponsiveContainer>
        </ChartCard>
        <ChartCard rules={["R3"]} title="Every bank has its own speed: two clear groups" howToRead="Banks by typical handling time: two separate hills.">
          <Legend items={[{ label: "Fast banks (seconds)", color: COLORS.data }, { label: "Slow banks (minutes)", color: COLORS.rule }]} />
          <ResponsiveContainer width="100%" height={300}>
            <AreaChart data={speed} margin={{ top: 8, right: 8 }}>
              <CartesianGrid {...grid} />
              <XAxis dataKey="seconds" {...axis} tickFormatter={secs} interval={1} />
              <YAxis {...axis} width={36} />
              <Tooltip {...tooltip} labelFormatter={(v) => `about ${secs(Number(v))}`} formatter={(v) => `${fmtInt(Number(v))} banks`} />
              <Area dataKey="fast" name="Fast banks" type="monotone" stroke={COLORS.data} strokeWidth={2} fill={COLORS.data} fillOpacity={0.3} connectNulls={false} isAnimationActive={false} />
              <Area dataKey="slow" name="Slow banks" type="monotone" stroke={COLORS.rule} strokeWidth={2} fill={COLORS.rule} fillOpacity={0.3} connectNulls={false} isAnimationActive={false} />
            </AreaChart>
          </ResponsiveContainer>
        </ChartCard>
        <ChartCard rules={["R4"]} title="'Covered' is all-or-nothing for each pair of banks" howToRead={`Bank pairs by how often they use 'Covered' (never < 10%, always > 90%). Same-currency pairs use it more (${fmtPct(data.coverByCurrency.same, 0)} vs ${fmtPct(data.coverByCurrency.cross, 0)}).`}>
          <RingChart parts={covered} centerValue={fmtPct(100 - (covered.find((c) => c.label === "Mixed")?.value ?? 0), 0)} centerLabel="all or nothing" format={(v) => fmtPct(v, 1)} />
        </ChartCard>
      </ChartGrid>
      <Callout>
        <p>Routes carry no fraud signal: middle banks are a random draw and "hidden" parts are decoration. Only the receiving end matters (see Scams).</p>
      </Callout>
    </>
  );
}
