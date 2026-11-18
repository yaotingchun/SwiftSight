import { CartesianGrid, Line, LineChart, ReferenceLine, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { DotPlot } from "../../components/charts/DotPlot";
import { MeterList } from "../../components/charts/MeterList";
import { axis, grid, tooltip } from "../../components/charts/chartTheme";
import { SegmentedBar } from "../../components/charts/SegmentedBar";
import { Callout, ChartCard, ChartGrid, KpiStrip, Legend, Loading, PageHeader, RuleList } from "../../components/ui";
import { COLORS, TYPE_COLORS } from "../../lib/colors";
import { fmtPct, fmtUsd } from "../../lib/format";
import { useData } from "../../lib/useData";

interface SettlementData {
  gross: number;
  bilateral: number;
  multilateral: number;
  twoWayPairs: number;
  liquidityNeed: number;
  outflow: number;
  typoShock: { bucket: string; typos: number; money: number }[];
  typoOverDay: number;
  typoMoneyOverDay: number;
  timeZones: { gap: string; share: number; closed: number }[];
  closedAll: number;
  usdJpyClosed: number;
}

const SHOCK_COLORS: [string, boolean][] = [["#dde3e3", false], ["#f5b083", false], ["#eb6834", true], ["#9a3a10", true]];

const SERIES_KEYS = ["Normal", "Romance scam", "CEO scam", "Invoice fraud"] as const;
const lineColor = (k: string) => (k === "Normal" ? COLORS.muted : TYPE_COLORS[k]);

export function SettlementPage() {
  const { data: d, error } = useData<SettlementData>("settlement");
  const { data: act, error: actError } = useData<{ inflight: Record<string, number>[]; at15: Record<string, number> }>("action");
  if (!d || !act) return <Loading error={error ?? actError} />;
  const pct = (v: number) => (v / d.gross) * 100;
  const multiSave = 100 - pct(d.multilateral);
  const biSave = 100 - pct(d.bilateral);
  const prefund = (d.liquidityNeed / d.outflow) * 100;
  const bucket = (b: string) => d.typoShock.find((x) => x.bucket === b)!;
  return (
    <>
      <PageHeader eyebrow="Payment features · how money settles between banks" title="Settlement & Liquidity"
        takeaway="Settling one by one is final but needs cash up front; central netting halves the money that moves. Huge typos and time-zone gaps are the weak points." />
      <KpiStrip items={[
        { value: fmtPct(multiSave, 0), label: "less money to move with central netting", note: `pair-by-pair netting saves only ${fmtPct(biSave, 0)}` },
        { value: fmtUsd(d.liquidityNeed, 0), label: "cash banks need up front to settle one by one", note: `${fmtPct(prefund, 0)} of everything they send` },
        { value: fmtPct(d.typoOverDay, 0), label: "of typos exceed the paying bank's whole day of payments", note: `they hold ${fmtPct(d.typoMoneyOverDay, 0)} of typo money` },
        { value: fmtPct(d.usdJpyClosed, 0), label: "of dollar-to-yen payments land after Japan has closed", note: `${fmtPct(d.closedAll, 0)} for all cross-currency payments` },
      ]} />
      <RuleList rules={[
        { id: "SL1", confidence: "Strong", limit: "Computed on synthetic flows, so the exact size of the saving reflects how the data was made.", title: "Netting through a central hub halves the money that has to move", detail: "A clearing house settles only the net difference; pair-by-pair netting barely helps.", evidence: `Gross $${(d.gross / 1e9).toFixed(0)}B → ${fmtUsd(d.multilateral, 0)} netted centrally (${fmtPct(multiSave, 0)} less); only ${fmtPct(d.twoWayPairs, 0)} of bank pairs pay both ways in a day` },
        { id: "SL2", confidence: "Strong", title: "Real-time settlement is final, but needs cash up front", detail: "Each payment settles alone and is final, so banks need cash first.", evidence: `Banks would need ${fmtUsd(d.liquidityNeed, 0)} ready in advance, ${fmtPct(prefund, 0)} of what they send` },
        { id: "SL3", confidence: "Likely", limit: "A what-if: the data has no account balances, so no payment is actually rejected.", title: "Huge typos would be rejected by a real-time system", detail: "A slip worth weeks of payments would exceed the bank's balance.", evidence: `${fmtPct(bucket("Over 100 days").typos, 1)} of typos are worth more than 100 days of the bank's payments and hold ${fmtPct(bucket("Over 100 days").money, 0)} of typo money` },
        { id: "SL4", confidence: "Strong", limit: "Business day taken as 09:00–17:00 local time, Monday to Friday.", title: "The farther apart the time zones, the more payments land after the receiver has closed", detail: "After hours the money waits: the risk CLS removes for currency trades.", evidence: `Receiver closed: ${d.timeZones.map((t) => `${fmtPct(t.closed, 0)} at ${t.gap}`).join(", ")}` },
        { id: "SL5", confidence: "Strong", title: "Scam money is slow, because mules sit at slow banks", detail: "Mules sit at slow banks, so scam money is often still in flight when an alarm could be raised.", evidence: `About half of scam payments are still in flight after 15 minutes vs ${fmtPct(act.at15.Normal, 0)} of normal payments` },
      ]} />
      <ChartGrid>
        <ChartCard rules={["SL1", "SL2"]} title="Central netting halves the money that has to move; settling one by one needs cash up front" howToRead="All normal payments over the quarter, settled three ways; last row: cash needed up front.">
          <MeterList rows={[
            { label: "Gross: every payment on its own", value: 100, color: COLORS.muted, display: `$${(d.gross / 1e9).toFixed(0)}B` },
            { label: "Pair-by-pair netting", value: pct(d.bilateral), color: COLORS.rule, display: `$${(d.bilateral / 1e9).toFixed(0)}B`, note: `${fmtPct(biSave, 0)} less` },
            { label: "Central netting (clearing house)", value: pct(d.multilateral), color: COLORS.data, display: `$${(d.multilateral / 1e9).toFixed(0)}B`, note: `${fmtPct(multiSave, 0)} less` },
            { label: "Cash needed up front, one by one", value: prefund, color: "#eda100", display: `$${(d.liquidityNeed / 1e9).toFixed(0)}B`, note: `${fmtPct(prefund, 0)} of what is sent` },
          ]} />
        </ChartCard>
        <ChartCard rules={["SL4"]} title="The wider the time-zone gap, the more payments land after the receiver has closed" howToRead="Cross-currency payments arriving outside the receiver's business day, by time difference.">
          <DotPlot rows={d.timeZones.map((t) => ({ label: `${t.gap} apart · ${fmtPct(t.share, 0)} of payments`, value: t.closed, color: COLORS.rule, valueLabel: fmtPct(t.closed, 0) }))}
            domain={[50, 100]} ticks={[50, 60, 70, 80, 90, 100]} format={(v) => fmtPct(v, 0)} stem={50} labelWidth={170} rowHeight={34} />
        </ChartCard>
        <ChartCard wide rules={["SL3"]} title={`${fmtPct(bucket("Over 100 days").typos, 1)} of typos exceed 100 days of their bank's payments and hold ${fmtPct(bucket("Over 100 days").money, 0)} of typo money`} howToRead="Each typo vs its bank's normal day. Top: share of typos; bottom: share of typo money.">
          <p style={{ margin: "4px 0 6px", fontSize: 13, fontWeight: 700 }}>By number of typos</p>
          <SegmentedBar parts={d.typoShock.map((b, i) => ({ label: b.bucket, value: b.typos, color: SHOCK_COLORS[i][0], light: SHOCK_COLORS[i][1] }))} format={(v) => fmtPct(v, 0)} height={36} />
          <p style={{ margin: "14px 0 6px", fontSize: 13, fontWeight: 700 }}>By typo money</p>
          <SegmentedBar parts={d.typoShock.map((b, i) => ({ label: b.bucket, value: b.money, color: SHOCK_COLORS[i][0], light: SHOCK_COLORS[i][1] }))} format={(v) => fmtPct(v, 0)} height={36} />
        </ChartCard>
        <ChartCard wide rules={["SL5"]} title="Scam money is still on its way long after normal money has arrived" howToRead="Share of money not yet arrived, by minutes since sending. Grey = normal.">
          <Legend items={SERIES_KEYS.map((k) => ({ label: k === "Normal" ? "Normal payments" : k, color: lineColor(k), shape: "line" as const }))} />
          <ResponsiveContainer width="100%" height={260}>
            <LineChart data={act.inflight} margin={{ top: 16, right: 24, bottom: 14 }}>
              <CartesianGrid {...grid} vertical />
              <XAxis dataKey="minutes" type="number" scale="log" domain={[0.5, 60]} ticks={[0.5, 1, 2, 5, 10, 15, 30, 60]} tickFormatter={(v) => (v < 1 ? "30 s" : `${v} min`)} {...axis}
                label={{ value: "time since the payment was sent", position: "insideBottom", offset: -10, fontSize: 11, fill: COLORS.inkMuted }} />
              <YAxis {...axis} domain={[0, 80]} ticks={[0, 20, 40, 60, 80]} tickFormatter={(v) => `${v}%`} width={40} />
              <Tooltip {...tooltip} labelFormatter={(v) => `${Number(v) < 1 ? "30 seconds" : `${v} minutes`} after sending`} formatter={(v) => `${fmtPct(Number(v), 0)} of the money still in flight`} />
              <ReferenceLine x={15} stroke={COLORS.rule} strokeDasharray="5 4" label={{ value: "15 min", position: "top", fontSize: 11, fontWeight: 700, fill: COLORS.rule }} />
              {SERIES_KEYS.map((k) => (
                <Line key={k} dataKey={k} stroke={lineColor(k)} strokeWidth={k === "Normal" ? 2 : 2.5} dot={{ r: 3.5, fill: lineColor(k), stroke: "#fff", strokeWidth: 1.5 }} isAnimationActive={false} />
              ))}
            </LineChart>
          </ResponsiveContainer>
        </ChartCard>
      </ChartGrid>
      <Callout>
        <p><strong>Settlement turns fraud and errors into liquidity problems.</strong> Settled money is final, so scams must be caught before then (see Stop the Money). Central netting halves what moves. <span style={{ color: TYPE_COLORS.Normal }}>All flows here are synthetic, so the size of the savings reflects how the data was generated.</span></p>
      </Callout>
    </>
  );
}
