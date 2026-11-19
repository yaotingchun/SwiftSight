import { Bar, BarChart, CartesianGrid, LabelList, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { DotPlot } from "../../components/charts/DotPlot";
import { MeterList } from "../../components/charts/MeterList";
import { axis, grid, tooltip } from "../../components/charts/chartTheme";
import { Callout, ChartCard, ChartGrid, KpiStrip, Legend, Loading, PageHeader, RuleList } from "../../components/ui";
import { TYPE_COLORS } from "../../lib/colors";
import { fmtPct, fmtUsd } from "../../lib/format";
import { useData } from "../../lib/useData";

interface ActionData {
  habit: { warmDays: number; rows: { type: string; newCountry: number; newMax: number; both: number }[] };
  inflight: ({ minutes: number } & Record<string, number>)[];
  medianSecs: Record<string, number>;
  at15: Record<string, number>;
  at15Scams: number;
  romanceStop: { stopAt: number; saved: number }[];
  playbook: { control: string; who: string; type: string; alertsPerDay: number; cumAlerts: number; caught: number; real: number; moneyShare: number; moneyUsd: number }[];
}

const minutes = (s: number) => (s < 120 ? `${Math.round(s)} s` : `${Math.round(s / 60)} min`);

interface DetectionLite {
  rules: { anomaly: string; caught: number; money: number }[];
  evidence: { type: string; ownBank: number; network: number }[];
  atFifty: { type: string; singleBank: number; network: number }[];
}

/** One row per anomaly type: what one bank can catch vs what the network can catch. */
function catchRows(d: DetectionLite) {
  const caught = (a: string) => Math.max(...d.rules.filter((r) => r.anomaly === a).map((r) => r.caught));
  const typoMoney = d.rules.find((r) => r.anomaly === "Fat finger")?.money ?? 0;
  const ev = (t: string) => d.evidence.find((e) => e.type === t)!;
  return [
    { label: "Duplicate · copied", from: caught("Duplicate"), value: caught("Duplicate"), color: TYPE_COLORS.Duplicate },
    { label: "Romance scam · copied", from: caught("Romance scam"), value: caught("Romance scam"), color: TYPE_COLORS["Romance scam"] },
    { label: "Fat finger · edited (money)", from: typoMoney, value: typoMoney, color: TYPE_COLORS["Fat finger"] },
    { label: "CEO scam · injected", from: ev("CEO scam").ownBank, value: ev("CEO scam").network, color: TYPE_COLORS["CEO scam"] },
    { label: "Invoice fraud · injected", from: ev("Invoice fraud").ownBank, value: ev("Invoice fraud").network, color: TYPE_COLORS["Invoice fraud"] },
    { label: "Customer recall · relabelled", from: 0, value: 0, color: TYPE_COLORS["Customer recall"] },
  ];
}

/** Short control names for the playbook chart. */
const CONTROL_NAME: Record<string, string> = {
  "Fat finger": "Amount check (bank)",
  Duplicate: "Copy check (bank)",
  "Romance scam": "Romance warning (bank)",
  "CEO scam": "Shared reports: CEO (network)",
  "Invoice fraud": "Shared reports: invoice (network)",
};

const HABIT_BARS = [
  { key: "newCountry", label: "Country never paid before", color: "#27455c" },
  { key: "newMax", label: "50%+ above its largest payment", color: "#eda100" },
  { key: "both", label: "Both at once", color: "#eb6834" },
];

export function ActionPage() {
  const { data, error } = useData<ActionData>("action");
  const { data: det, error: detError } = useData<DetectionLite>("detection");
  if (!data || !det) return <Loading error={error ?? detError} />;
  const habit = (type: string) => data.habit.rows.find((x) => x.type === type)!;
  const ev = (t: string) => det.evidence.find((e) => e.type === t)!;
  const scamAt15 = data.at15Scams;
  const after1 = data.romanceStop.find((r) => r.stopAt === 2)?.saved ?? 0;
  const pb = data.playbook;
  const totalAlerts = pb[pb.length - 1].cumAlerts;
  const fraudUsd = pb.filter((p) => p.type !== "Fat finger").reduce((a, p) => a + p.moneyUsd, 0);
  const typoUsd = pb.find((p) => p.type === "Fat finger")?.moneyUsd ?? 0;
  const bankAlerts = pb.filter((p) => p.who === "Sending bank").reduce((a, p) => a + p.alertsPerDay, 0);
  const netAlerts = totalAlerts - bankAlerts;
  return (
    <>
      <PageHeader eyebrow="What Swift should do · from insight to action" title="Stop the Money"
        takeaway="Scam money travels slowly and romance scams come in instalments, so there is time to act. Five controls stop most of the money for about 116 alerts a day." />
      <KpiStrip items={[
        { value: minutes(data.medianSecs["CEO scam"]), label: "typical CEO-scam payment still in flight", note: `romance ${minutes(data.medianSecs["Romance scam"])}; a normal payment arrives in ${minutes(data.medianSecs.Normal)}` },
        { value: fmtPct(scamAt15, 0), label: "of scam payments still moving 15 minutes after sending", note: `vs ${fmtPct(data.at15.Normal, 0)} of normal payments` },
        { value: fmtPct(after1, 0), label: "of romance money comes after the first payment", note: "so stop it at payment 2" },
        { value: String(Math.round(totalAlerts)), label: "alerts a day, whole network", note: `stopping ${fmtUsd(typoUsd, 0)} of typos and ${fmtUsd(fraudUsd, 0)} of fraud` },
      ]} />
      <RuleList heading="What the rules mean for stopping money" rules={[
        { id: "P1", confidence: "Strong", title: "Romance money arrives in instalments: stop it at the second payment", detail: "The first payment is the smallest, so an early stop saves almost everything.", evidence: `Stopping at payment 2 saves ${fmtPct(after1, 0)} of the money; at payment 4, only ${fmtPct(data.romanceStop.find((r) => r.stopAt === 4)?.saved ?? 0, 0)}` },
        { id: "P2", confidence: "Strong", title: "Five controls make a complete playbook, split between banks and the network", detail: "Three controls at the sending bank, two from shared fraud reports.", evidence: `${Math.round(bankAlerts)} alerts a day at sending banks + ${Math.round(netAlerts)} on the network` },
        { id: "P3", confidence: "Strong", title: "One bank alone cannot see CEO and invoice fraud; the network can", detail: "The proof that a receiver is a mule sits at other banks; sharing confirmed fraud flags reveals it.", evidence: `The paying bank knows the receiver is a mule for ${fmtPct(ev("CEO scam").ownBank, 1)} of CEO scams; the network knows for ${fmtPct(ev("CEO scam").network, 0)}` },
        { id: "P4", confidence: "Strong", limit: "Overlaps the new-route sign (rule CB3, Correspondent Banking) and the typo amount check; it adds most for CEO scams.", title: "CEO scams break the victim company's own habits: a new country and a record amount", detail: "The paying bank can see both from its own customer's history, with no shared data.", evidence: `New country: CEO ${fmtPct(habit("CEO scam").newCountry, 0)}, invoice ${fmtPct(habit("Invoice fraud").newCountry, 0)} vs ${fmtPct(habit("Normal").newCountry, 0)} normal; 50%+ above the sender's largest: CEO ${fmtPct(habit("CEO scam").newMax, 0)} vs ${fmtPct(habit("Normal").newMax, 1)}; both at once: CEO ${fmtPct(habit("CEO scam").both, 0)} vs ${fmtPct(habit("Normal").both, 1)} (${Math.round(habit("CEO scam").both / habit("Normal").both)}×)` },
      ]} />
      <ChartGrid>
        <ChartCard rules={["P1"]} title="Stopping a romance scam early saves almost everything" howToRead="Romance money saved by stopping at the 1st, 2nd, 3rd… payment.">
          <ResponsiveContainer width="100%" height={240}>
            <LineChart data={data.romanceStop} margin={{ top: 24, right: 24, bottom: 6 }}>
              <CartesianGrid {...grid} />
              <XAxis dataKey="stopAt" {...axis} tickFormatter={(v) => `at #${v}`} />
              <YAxis {...axis} domain={[0, 100]} ticks={[0, 25, 50, 75, 100]} tickFormatter={(v) => `${v}%`} width={40} />
              <Tooltip {...tooltip} labelFormatter={(v) => `Stopped at payment ${v}`} formatter={(v) => `${fmtPct(Number(v), 0)} of the money saved`} />
              <Line dataKey="saved" stroke={TYPE_COLORS["Romance scam"]} strokeWidth={2.5} dot={{ r: 5, fill: TYPE_COLORS["Romance scam"], stroke: "#fff", strokeWidth: 2 }} isAnimationActive={false}>
                <LabelList dataKey="saved" position="top" offset={10} formatter={(v) => fmtPct(Number(v), 0)} style={{ fontSize: 11, fontWeight: 700, fill: "#333d3e" }} />
              </Line>
            </LineChart>
          </ResponsiveContainer>
        </ChartCard>
        <ChartCard rules={["P2"]} title={`Five controls stop most anomaly money for about ${Math.round(bankAlerts + netAlerts)} alerts a day`} howToRead={`Share of each anomaly's money stopped, with who acts, alerts a day and share real. Banks raise ${Math.round(bankAlerts)} a day, shared reports ${Math.round(netAlerts)}.`}>
          <MeterList rows={pb.map((r) => ({ label: CONTROL_NAME[r.type] ?? r.control, value: r.moneyShare, max: 100, color: TYPE_COLORS[r.type], display: fmtPct(r.moneyShare, 0),
            note: `${fmtUsd(r.moneyUsd, 1)} · ${r.alertsPerDay.toFixed(0)} alerts a day · ${fmtPct(r.real, 0)} real` }))} />
        </ChartCard>
        <ChartCard wide rules={["P3"]} title="One bank can catch copies and typos; only the network can see CEO and invoice fraud" howToRead="Open = one bank alone; filled = the whole network.">
          <DotPlot rows={catchRows(det)} domain={[0, 100]} ticks={[0, 25, 50, 75, 100]} format={(v) => fmtPct(v, v < 1 && v > 0 ? 1 : 0)}
            fromLabel="One bank alone" toLabel="Whole network" labelWidth={210} rowHeight={32} width={900} />
        </ChartCard>
        <ChartCard wide rules={["P4"]} title={`A new country and a record amount: ${fmtPct(habit("CEO scam").both, 0)} of CEO-scam payments show both, against ${fmtPct(habit("Normal").both, 1)} of normal payments`} howToRead={`Share of each payment type (after the first ${data.habit.warmDays} days) going to a country the sender never paid before, and at least 50% above the sender's largest earlier payment (senders with 5+ earlier payments).`}>
          <Legend items={HABIT_BARS.map((x) => ({ label: x.label, color: x.color }))} />
          <ResponsiveContainer width="100%" height={230}>
            <BarChart data={data.habit.rows.filter((x) => x.type !== "Duplicate")} margin={{ top: 16, right: 16, bottom: 4 }} barGap={2}>
              <CartesianGrid {...grid} />
              <XAxis dataKey="type" {...axis} interval={0} />
              <YAxis {...axis} domain={[0, 80]} ticks={[0, 20, 40, 60, 80]} tickFormatter={(v) => `${v}%`} width={40} />
              <Tooltip {...tooltip} formatter={(v) => fmtPct(Number(v), 1)} />
              {HABIT_BARS.map((x) => (
                <Bar key={x.key} dataKey={x.key} name={x.label} fill={x.color} radius={[3, 3, 0, 0]} isAnimationActive={false}>
                  <LabelList dataKey={x.key} position="top" formatter={(v) => fmtPct(Number(v), Number(v) < 1 ? 1 : 0)} style={{ fontSize: 10.5, fill: "#333d3e" }} />
                </Bar>
              ))}
            </BarChart>
          </ResponsiveContainer>
        </ChartCard>
      </ChartGrid>
      <Callout>
        <p><strong>Speed is the opportunity.</strong> Huge typos stop with an "are you sure?" check; scams land at slow mule banks, leaving minutes to act, if the network shares what it knows.</p>
      </Callout>
    </>
  );
}
