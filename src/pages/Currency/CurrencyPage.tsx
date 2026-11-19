import { Area, AreaChart, CartesianGrid, Line, LineChart, ReferenceArea, ReferenceLine, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { DotPlot } from "../../components/charts/DotPlot";
import { RingChart } from "../../components/charts/RingChart";
import { axis, grid, ruleLine, tooltip } from "../../components/charts/chartTheme";
import { Callout, ChartCard, ChartGrid, DataTable, KpiStrip, Legend, Loading, PageHeader, RuleList } from "../../components/ui";
import { COLORS, SERIES, TYPE_COLORS } from "../../lib/colors";
import { fmtInt, fmtPct } from "../../lib/format";
import { useData } from "../../lib/useData";

interface CurrencyData {
  homeDist: { share: number; observed: number; coinFlip: number }[];
  nonHome: { label: string; share: number }[];
  byLabel: { type: string; share: number }[];
  fxIndex: Record<string, number | string>[];
  moves: { move: number; days: number }[];
  family: { usd: number; times: number; local: number }[];
  familyRate: number;
  kpis: { currencies: number; homeShare: number; maxDailyMove: number; hkdDrift: number; eurStart: number; eurEnd: number };
}
const FX = [
  { key: "EUR", label: "Euro" },
  { key: "GBP", label: "British pound" },
  { key: "JPY", label: "Japanese yen" },
  { key: "HKD", label: "Hong Kong dollar" },
];

export function CurrencyPage() {
  const { data, error } = useData<CurrencyData>("currency");
  if (!data) return <Loading error={error} />;
  const k = data.kpis;
  const normalRecv = data.byLabel.find((b) => b.type === "Normal")?.share ?? 0;
  const flat = data.moves.filter((m) => Math.abs(m.move) < 1.4).reduce((a, m, _, arr) => a + m.days / arr.length, 0);
  const rest = (100 - k.homeShare) / 100;
  const shades: Record<string, [string, boolean]> = { EUR: ["#46708d", true], USD: ["#7f9db3", false], GBP: ["#b3c6d3", false], CHF: ["#cfdbe3", false], Other: ["#e3e8e8", false] };
  const currencyParts = [
    { label: "Sender's home currency", value: k.homeShare, color: COLORS.rule, light: true },
    ...data.nonHome.map((n, i) => (i === 0 ? { label: n.label, value: n.share * rest, color: COLORS.data, light: true }
      : { label: n.label === "Other" ? "Other currencies" : n.label, value: n.share * rest, color: (shades[n.label] ?? shades.Other)[0], light: (shades[n.label] ?? shades.Other)[1] })),
  ];
  const scamRecvAll = data.byLabel.filter((b) => ["Romance scam", "CEO scam", "Invoice fraud"].includes(b.type));
  const scamRecvAvg = scamRecvAll.reduce((a, b) => a + b.share, 0) / scamRecvAll.length;
  const scamRecv = data.byLabel.filter((b) => ["Romance scam", "CEO scam", "Invoice fraud"].includes(b.type));
  return (
    <>
      <PageHeader eyebrow="Payment features · CURRENCY_CODE" title="Currencies & Exchange Rates"
        takeaway="We rebuilt the hidden exchange rates from amounts alone: one rate per currency per day, moving randomly by at most ±1.5%." />
      <KpiStrip items={[
        { value: fmtPct(scamRecvAvg, 0), label: "of scam payments use the receiver's currency", note: `vs ${fmtPct(normalRecv, 0)} of normal payments: the mule was swapped in later` },
        { value: fmtPct(k.homeShare, 0), label: "paid in the sender's home currency", note: "decided fresh for every payment" },
        { value: `±${k.maxDailyMove.toFixed(1)}%`, label: "largest daily rate move", note: "the same cap for every currency" },
        { value: `+${fmtPct(k.hkdDrift, 0)}`, label: "drift of the Hong Kong dollar", note: "in reality it is fixed to the US dollar" },
      ]} />
      <RuleList rules={[
        { id: "C1", confidence: "Strong", title: "Most payments use the sender's home currency, chosen fresh each time", detail: "The sender's home currency 9 times in 10, whatever the amount or customer.", evidence: `${fmtPct(k.homeShare, 1)} of payments use the home currency` },
        { id: "C2", confidence: "Strong", title: "Otherwise: the receiver's currency or a big world currency", detail: "Of the rest, 4 in 10 use the receiver's currency.", evidence: `${fmtPct(data.nonHome[0].share, 0)} of non-home payments use the receiver's currency` },
        { id: "C3", confidence: "Strong", limit: "The rates are invented: they do not follow real market rates. (e.g. HKD which supposed to be pegged with USD) ", title: "One exchange rate per currency per day, moving randomly by up to ±1.5%", detail: "Rates start near real 2023 levels, then wander, weekends included.", evidence: `No day moves more than ${k.maxDailyMove.toFixed(2)}% · euro ${k.eurStart.toFixed(3)} → ${k.eurEnd.toFixed(3)}` },
        { id: "C4", confidence: "Strong", title: "People pay round amounts in their own currency", detail: "Repeated odd dollar amounts on one day reveal that day's rate.", evidence: "11–19% of euro, pound, franc and yuan payments are exact multiples of 100" },
        { id: "C5", confidence: "Strong", title: "Scams rarely use the receiver's currency", detail: "The mule is swapped in after the currency is chosen.", evidence: `Scams ${scamRecv.map((s) => fmtPct(s.share, 0)).join(" / ")} vs normal ${fmtPct(normalRecv, 0)}` },
      ]} />
      <ChartGrid>
        <ChartCard rules={["C3"]} title="The rebuilt rates wander at random, even for currencies that are fixed in real life" howToRead="Each line is a rebuilt rate. Dashed: the real, flat Hong Kong dollar.">
          <Legend items={[...FX.map((f, i) => ({ label: f.label, color: SERIES[i], shape: "line" as const })), { label: "Real HKD (fixed)", color: COLORS.rule, shape: "dash" as const }]} />
          <ResponsiveContainer width="100%" height={240}>
            <LineChart data={data.fxIndex}>
              <CartesianGrid {...grid} />
              <XAxis dataKey="date" {...axis} interval={14} />
              <YAxis {...axis} domain={[85, 115]} ticks={[85, 90, 95, 100, 105, 110, 115]} width={36} />
              <Tooltip {...tooltip} formatter={(v) => Number(v).toFixed(1)} />
              {FX.map((f, i) => <Line key={f.key} dataKey={f.key} name={f.label} stroke={SERIES[i]} strokeWidth={2} dot={false} />)}
              <Line dataKey="hkdRealPeg" name="Real HKD (fixed)" {...ruleLine} />
            </LineChart>
          </ResponsiveContainer>
        </ChartCard>
        <ChartCard rules={["C3"]} title="Every daily move stays inside ±1.5%" howToRead="How often each size of daily move happens, 12 major currencies. Dashed: equally likely inside ±1.5%.">
          <ResponsiveContainer width="100%" height={262}>
            <AreaChart data={data.moves} margin={{ top: 22, right: 8 }}>
              <CartesianGrid {...grid} />
              <XAxis dataKey="move" type="number" domain={[-2, 2]} ticks={[-2, -1.5, -1, -0.5, 0, 0.5, 1, 1.5, 2]} {...axis} tickFormatter={(v) => `${v > 0 ? "+" : ""}${v}%`} />
              <YAxis {...axis} width={44} label={{ value: "currency-days", angle: -90, position: "insideLeft", offset: 6, fontSize: 11, fill: COLORS.inkMuted, style: { textAnchor: "middle" } }} />
              <Tooltip {...tooltip} labelFormatter={(v) => `Daily move about ${v}%`} formatter={(v) => `${fmtInt(Number(v))} currency-days`} />
              <ReferenceArea x1={-2} x2={-1.5} fill={COLORS.muted} fillOpacity={0.25} label={{ value: "never", position: "insideTop", fontSize: 11, fill: COLORS.inkMuted }} />
              <ReferenceArea x1={1.5} x2={2} fill={COLORS.muted} fillOpacity={0.25} label={{ value: "never", position: "insideTop", fontSize: 11, fill: COLORS.inkMuted }} />
              <ReferenceLine y={flat} stroke={COLORS.rule} strokeWidth={2} strokeDasharray="6 4" />
              <Area dataKey="days" type="step" stroke={COLORS.data} strokeWidth={2} fill={COLORS.data} fillOpacity={0.25} isAnimationActive={false} />
            </AreaChart>
          </ResponsiveContainer>
        </ChartCard>
        <ChartCard rules={["C4"]} title="Repeated odd dollar amounts are round euro amounts, which reveals the day's rate" howToRead={`Dollar amounts repeated on one day; divide by ${data.familyRate.toFixed(4)} to get round euros.`}>
          <DataTable rows={data.family} columns={[
            { key: "usd", label: "Amount in the data (USD)", align: "right", render: (r) => `$${r.usd.toLocaleString("en-US", { minimumFractionDigits: 2 })}` },
            { key: "times", label: "Times seen that day", align: "right", render: (r) => fmtInt(r.times) },
            { key: "local", label: "= Round euro amount", align: "right", render: (r) => `€${fmtInt(r.local)}` },
          ]} />
        </ChartCard>
        <ChartCard rules={["C1", "C2"]} title="Nine in ten payments use the sender's home currency" howToRead="All 10 million payments, by the currency they are paid in; each slice is its share.">
          <RingChart parts={currencyParts} centerValue={fmtPct(currencyParts[0].value, 0)} centerLabel="home currency" format={(v) => fmtPct(v, v < 10 ? 1 : 0)} />
        </ChartCard>
        <ChartCard wide rules={["C5"]} title="Scams almost never pay in the receiver's own currency" howToRead="Share paid in the receiver's currency, by payment type. Dashed: normal payments (19%).">
          <DotPlot rows={data.byLabel.map((b) => ({ label: b.type, value: b.share, color: TYPE_COLORS[b.type] }))} domain={[0, 25]} ticks={[0, 5, 10, 15, 20, 25]}
            format={(v) => fmtPct(v, 0)} stem={0} references={[{ value: normalRecv, label: "normal payments" }]} labelWidth={120} rowHeight={28} />
        </ChartCard>
      </ChartGrid>
      <Callout>
        <p>The rebuilt rates turn every payment back into its original currency. For fraud, one trace matters: scams are almost never in the receiver's currency.</p>
      </Callout>
    </>
  );
}
