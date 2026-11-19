import { CartesianGrid, Line, LineChart, ReferenceLine, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { DotPlot } from "../../components/charts/DotPlot";
import { SegmentedBar } from "../../components/charts/SegmentedBar";
import { axis, grid, tooltip } from "../../components/charts/chartTheme";
import { Callout, ChartCard, ChartGrid, KpiStrip, Legend, Loading, PageHeader, RuleList, Sources, SOURCES } from "../../components/ui";
import { COLORS, TYPE_COLORS } from "../../lib/colors";
import { fmtCompact, fmtPct, fmtTimes } from "../../lib/format";
import { useData } from "../../lib/useData";

interface GoalsData {
  speed: {
    curve: ({ minutes: number; all: number } & Record<string, number>)[];
    byLength: { banks: number; share: number; in10: number; in60: number }[];
    in1: number; in10: number; in60: number; p95min: number; maxHours: number; over24h: number;
  };
  launchMarkets: { code: string; name: string; paymentShare: number; scamShare: number; lift: number }[];
  remittance: { paymentShare: number; scamShare: number };
  fees: { conv1: number; conv2: number; intermediary: number; hiddenHop: number };
  retail: { flow: string; payments: number; value: number; scams: number }[];
  romanceConsumer: number;
  address: { sample: number; receiver: { label: string; share: number }[]; sender: { label: string; share: number }[]; byType: { type: string; ready: number }[] };
}

/** Address readiness for Swift's structured-address rule: only "town and country" meets the minimum. */
const ADDRESS_COLORS: Record<string, [string, boolean]> = {
  "Town and country": [COLORS.data, true],
  "Country, no town": ["#f5b083", false],
  "Address, no country": ["#eb6834", true],
  "Name only": ["#9a3a10", true],
};

const SPEED_LINES = [
  { key: "all", label: "All payments", color: COLORS.rule },
  { key: "b2", label: "Direct (2 banks)", color: COLORS.data },
  { key: "b5", label: "5 banks", color: TYPE_COLORS["CEO scam"] },
];

export function GoalsPage() {
  const { data, error } = useData<GoalsData>("goals");
  if (!data) return <Loading error={error} />;
  const s = data.speed, f = data.fees, r = data.remittance;
  const markets = [...data.launchMarkets].sort((a, b) => b.lift - a.lift);
  const hot = markets.filter((m) => m.lift > 1);
  const addrReady = (side: "receiver" | "sender") => data.address[side].find((x) => x.label === "Town and country")!.share;
  const len5 = s.byLength.find((b) => b.banks === 5)!;
  return (
    <>
      <PageHeader eyebrow="Swift goals · the data measured against Swift's own targets" title="Swift Goals Scorecard"
        takeaway="Payments already meet the G20 one-hour target, but the markets Swift speeds up first are where scam money lands, and account pre-checks will not stop it." />
      <KpiStrip items={[
        { value: fmtPct(s.in60, 0), label: "of payments arrive within 1 hour", note: "G20 target: 75%" },
        { value: fmtPct(s.in10, 0), label: "arrive within 10 minutes", note: `only ${fmtPct(len5.in10, 0)} on 5-bank routes` },
        { value: `${fmtPct(r.scamShare, 0)}`, label: "of scam payments go to 8 big remittance markets", note: `which receive only ${fmtPct(r.paymentShare, 1)} of all payments` },
        { value: fmtPct(f.conv1, 0), label: "of payments involve a currency conversion", note: `${fmtPct(f.intermediary, 0)} pass through a middle bank` },
      ]} />
      <RuleList heading="How the data measures up to Swift's goals" rules={[
        { id: "SG1", confidence: "Strong", title: "Speed: the G20 one-hour target is met; the 10-minute bar is not", detail: "Slow banks on long routes create the slow tail.", evidence: `${fmtPct(s.in60, 0)} within 1 hour and ${fmtPct(s.in10, 0)} within 10 minutes; the slowest 5% take over ${Math.round(s.p95min)} minutes; none takes more than ${Math.ceil(s.maxHours)} hours, so the G20 one-business-day target is met in full` },
        { id: "SG2", confidence: "Strong", title: "The retail scheme's first markets are also scam destinations", detail: "Five of the 11 first markets of Swift's retail scheme (March 2026) receive far more scams than their share.", evidence: `${hot.map((m) => `${m.name} ${fmtTimes(m.lift, 0)}`).join(", ")} their normal share` },
        { id: "SG3", confidence: "Likely", limit: "Town and country are read from the dataset's own address tokens, which may miss some towns.", title: "Over a third of party details would miss Swift's structured-address minimum", detail: "ISO 20022 needs at least a town and country; Swift postponed the November 2026 deadline because readiness is uneven.", evidence: `${fmtPct(100 - addrReady("receiver"), 0)} of receivers and ${fmtPct(100 - addrReady("sender"), 0)} of senders lack a recognisable town and country; the same for scams and normal payments (${fmtPct(Math.min(...data.address.byType.map((b) => b.ready)), 0)}–${fmtPct(Math.max(...data.address.byType.map((b) => b.ready)), 0)} ready)` },
      ]} />
      <ChartGrid>
        <ChartCard wide rules={["SG2"]} title={`${hot.length} of the retail scheme's 11 first markets receive more scams than their share`} howToRead="Scam payments received vs the market's share of normal payments (1× = fair share; each step right is 10×).">
          <DotPlot rows={markets.map((m) => ({ label: m.name, value: m.lift, color: m.lift > 1 ? TYPE_COLORS["CEO scam"] : COLORS.rule, valueLabel: fmtTimes(m.lift, m.lift < 1 ? 2 : 0) }))}
            domain={[0.01, 1000]} log ticks={[0.01, 0.1, 1, 10, 100, 1000]} tickFormat={(v) => `${v}×`} format={(v) => fmtTimes(v, 1)} stem={1}
            references={[{ value: 1, label: "fair share" }]} labelWidth={110} rowHeight={26} width={900} />
        </ChartCard>
        <ChartCard wide rules={["SG1"]} title={`${fmtPct(s.in60, 0)} of payments arrive within an hour, beating the G20 target of 75%`} howToRead="Share of payments arrived, by minutes since sending. Dashed lines: the G20 goal of 75% within one hour.">
          <Legend items={SPEED_LINES.map((l) => ({ label: l.label, color: l.color, shape: "line" as const }))} />
          <ResponsiveContainer width="100%" height={250}>
            <LineChart data={s.curve} margin={{ top: 16, right: 20, bottom: 14 }}>
              <CartesianGrid {...grid} vertical />
              <XAxis dataKey="minutes" type="number" scale="log" domain={[0.5, 120]} ticks={[1, 10, 60, 120]} tickFormatter={(v) => (v >= 60 ? `${v / 60} h` : `${v} min`)} {...axis}
                label={{ value: "time since sending", position: "insideBottom", offset: -10, fontSize: 11, fill: COLORS.inkMuted }} />
              <YAxis {...axis} domain={[0, 100]} ticks={[0, 25, 50, 75, 100]} tickFormatter={(v) => `${v}%`} width={40} />
              <Tooltip {...tooltip} labelFormatter={(v) => `${v} minutes after sending`} formatter={(v) => `${fmtPct(Number(v), 0)} arrived`} />
              <ReferenceLine y={75} stroke={COLORS.inkMuted} strokeDasharray="5 4" label={{ value: "G20: 75%", position: "insideBottomLeft", fontSize: 11, fill: COLORS.inkMuted }} />
              <ReferenceLine x={60} stroke={COLORS.inkMuted} strokeDasharray="5 4" label={{ value: "1 hour", position: "top", fontSize: 11, fill: COLORS.inkMuted }} />
              {SPEED_LINES.map((l) => <Line key={l.key} dataKey={l.key} name={l.label} stroke={l.color} strokeWidth={2.5} dot={false} isAnimationActive={false} />)}
            </LineChart>
          </ResponsiveContainer>
        </ChartCard>
        <ChartCard wide rules={["SG3"]} title={`${fmtPct(100 - addrReady("receiver"), 0)} of receiver details lack the town and country that ISO 20022 addresses need`} howToRead={`Party name-and-address text of all ${fmtCompact(data.address.sample, 0)} payments, by what can be recognised in it. Only teal meets the minimum.`}>
          {(["receiver", "sender"] as const).map((side) => (
            <div key={side} style={{ marginBottom: 10 }}>
              <p style={{ margin: "2px 0 4px", fontSize: 13, fontWeight: 700 }}>{side === "receiver" ? "Receiver details" : "Sender details"}</p>
              <SegmentedBar parts={data.address[side].map((x) => ({ label: x.label, value: x.share, color: ADDRESS_COLORS[x.label][0], light: ADDRESS_COLORS[x.label][1] }))} format={(v) => fmtPct(v, 0)} height={28} />
            </div>
          ))}
        </ChartCard>
      </ChartGrid>
      <Callout>
        <p><strong>Faster payments need smarter checks.</strong> The corridors Swift speeds up first are where scam money lands. Shared fraud reports, as in Swift's 2025 trial with 13 banks, keep faster payments safe.</p>
      </Callout>
      <Callout title="Tools and code">
        <p>Python 3 (pandas, NumPy, PyArrow/Parquet, SciPy, scikit-learn) in 4 Jupyter notebooks and 6 Python scripts (analysis/export_*.py, ml_insights.py); dashboard and slides built in React with Recharts and D3-geo. An AI assistant helped with coding; every rule was checked against the data.</p>
      </Callout>
      <Sources items={[SOURCES.fsb, SOURCES.swiftRetail, SOURCES.swiftFraud, SOURCES.swiftAddress]} use="the G20 targets and Swift's own announcements, used only as targets." />
    </>
  );
}
