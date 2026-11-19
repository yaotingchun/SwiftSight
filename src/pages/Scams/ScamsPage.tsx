import { Area, Bar, BarChart, CartesianGrid, ComposedChart, LabelList, Line, ResponsiveContainer, Scatter, Tooltip, XAxis, YAxis } from "recharts";
import { HeatTable } from "../../components/charts/HeatTable";
import { axis, grid, ruleLine, tooltip } from "../../components/charts/chartTheme";
import { Callout, ChartCard, ChartGrid, KpiStrip, Legend, Loading, PageHeader, RuleList, Sources, SOURCES } from "../../components/ui";
import { COLORS, TYPE_COLORS } from "../../lib/colors";
import { fmtInt, fmtPct, fmtTimes, fmtUsd } from "../../lib/format";

const fmtRate = (v: number) => (v >= 10 ? v.toFixed(0) : v >= 1 ? v.toFixed(1) : v.toFixed(2));
import { useData } from "../../lib/useData";

interface ScamsData {
  romanceSteps: { steps: { step: number; scams: number; median: number; p25: number; p75: number }[]; scams: number; medianGap: number; stepGrowth: number };
  timeline: { id: number; points: { minute: number; usd: number }[] }[];
  sizes: { payments: number; relationships: number }[];
  steps: { step: number; medianUsd: number }[];
  dna: Record<string, string | number>[];
  poverty: { code: string; name: string; gdp: number; lift: number; fit: number; label: boolean }[];
  povertyFit: { slope: number; corr: number; countries: number };
  flows: { group: string; richToRich: number; richToPoorer: number; other: number }[];
  ceoByActivity: { group: number; ceo: number; invoice: number; typicalPayments: number }[];
  fatfVsIncome: { income: string; listed: number; unlisted: number; nListed: number; nUnlisted: number }[];
  fatfShare: { scam: number; normal: number };
  kpis: { romance: number; romanceRelationships: number; ceo: number; invoice: number; stepRatio: number; gapMinutes: number; ceoValue: number; invoiceValue: number; romanceValue: number; victimsNoHistory: number; receiverCcyScam: number; receiverCcyNormal: number };
}
const DNA_COLS = ["Romance scam", "CEO scam", "Invoice fraud", "Fat finger", "Duplicate", "Customer recall"];
/** "$1", "$10", "$1.5K", "$100K" for log and linear money axes. */
/** A few well-spread countries to name on the poverty chart (the poor corner is too crowded to label every dot). */
const POVERTY_LABELS: Record<string, string> = { MG: "Madagascar", EG: "Egypt", CN: "China", GB: "UK", US: "USA" };

export function ScamsPage() {
  const { data, error } = useData<ScamsData>("scams");
  if (!data) return <Loading error={error} />;
  const rs = data.romanceSteps;
  const ORD = ["1st", "2nd", "3rd", "4th", "5th", "6th", "7th", "8th"];
  const romanceRows = rs.steps.map((x) => ({ label: `${ORD[x.step - 1]} payment`, median: x.median, band: [x.p25, x.p75] as [number, number], scams: x.scams }));
  const k = data.kpis, pf = data.povertyFit;
  const pov = [...data.poverty].sort((a, b) => a.gdp - b.gdp);
  const fatfNaive = data.fatfShare.scam / data.fatfShare.normal;
  const fatfRows = data.fatfVsIncome.map((f) => ({ group: f.income.replace(" income", "").replace("Lower middle", "Lower-middle").replace("Upper middle", "Upper-middle"), listed: f.listed, unlisted: f.unlisted }));
  const per10 = 10 ** -pf.slope;
  return (
    <>
      <PageHeader eyebrow="What goes wrong · ANOMALY_TYPE (invoice fraud = ACCOUNT_REPLACEMENT_SCAM)" title="Scams: Romance, CEO and Invoice Fraud"
        takeaway="Each scam has its own recipe, but all three share the traces of the mule swap, and their money flows to poorer countries." />
      <KpiStrip items={[
        { value: fmtInt(k.romanceRelationships), label: "romance scams", note: `${fmtInt(k.romance)} payments, ${fmtUsd(k.romanceValue)}` },
        { value: fmtInt(k.ceo), label: "CEO scams", note: `${fmtUsd(k.ceoValue)} stolen, the costliest fraud` },
        { value: fmtInt(k.invoice), label: "invoice frauds", note: fmtUsd(k.invoiceValue) },
        { value: `${per10.toFixed(0)}×`, label: "more scam money per 10× poorer country", note: `match ${Math.abs(pf.corr).toFixed(2)} across ${pf.countries} countries` },
      ]} />
      <RuleList rules={[
        { id: "S1", confidence: "Strong", limit: "Romance only, always person to person; CEO and invoice fraud are single payments.", title: "Romance: a new person sends 2 to 8 copies of one payment, minutes apart, each bigger than the last", detail: `Payments come about ${k.gapMinutes.toFixed(0)} minutes apart and grow about ${k.stepRatio.toFixed(1)}× each time. ${fmtPct(k.victimsNoHistory, 0)} of victims had never paid anyone before.`, evidence: "Same route and same processing time to the second for every copy" },
        { id: "S2", confidence: "Strong", title: "Invoice fraud: a first payment to a mule, for a normal-looking amount", detail: "Looks like a usual bill, so amount checks do not help.", evidence: "100% first payment to the receiver; amount in line with the sender's norm" },
        { id: "S3", confidence: "Strong", title: "All three carry the same traces of the mule swap", detail: "Wrong currency, no route noise, rarely Covered, often a slow bank.", evidence: `Receiver's currency: ${fmtPct(k.receiverCcyScam, 0)} for scams vs ${fmtPct(k.receiverCcyNormal, 0)} normal` },
        { id: "S4", confidence: "Likely", limit: "Income comes from outside World Bank figures: the strongest explanation we found, not a proven cause.", title: "Scam money goes to poorer countries, not to 'high-risk-listed' ones", detail: "The poorer the country, the more scams; FATF listing adds nothing.", evidence: `Each 10× poorer country receives about ${per10.toFixed(0)}× more scam money (match ${Math.abs(pf.corr).toFixed(2)}); FATF adds nothing once income is known` },
      ]} />
      <ChartGrid>
        <ChartCard wide rules={["S1"]} title={`Each romance payment is about ${rs.stepGrowth.toFixed(1)}× the last, about ${Math.round(rs.medianGap)} minutes later`} howToRead={`All ${rs.scams} romance scams. Each payment compared with the victim's first (1×); line = typical scam, band = middle half. Under each step: how many scams reach it.`}>
          <Legend items={[{ label: "Typical scam (median)", color: TYPE_COLORS["Romance scam"], shape: "line" }, { label: "Middle half of scams", color: "#c7dcf5", shape: "box" }]} />
          <ResponsiveContainer width="100%" height={250}>
            <ComposedChart data={romanceRows} margin={{ top: 22, right: 44, left: 10, bottom: 8 }}>
              <CartesianGrid {...grid} />
              <XAxis dataKey="label" {...axis} interval={0} height={36} tick={(props) => {
                const { x, y, payload } = props as { x: number; y: number; payload: { value: string; index: number } };
                const row = romanceRows[payload.index];
                return (
                  <g>
                    <text x={x} y={y + 12} textAnchor="middle" fontSize={11.5} fill={COLORS.ink}>{payload.value}</text>
                    <text x={x} y={y + 26} textAnchor="middle" fontSize={10.5} fill={COLORS.inkMuted}>{fmtInt(row.scams)} scams</text>
                  </g>
                );
              }} />
              <YAxis {...axis} scale="log" domain={[1, 30]} ticks={[1, 2, 5, 10, 20]} tickFormatter={(v) => `${v}×`} width={40} allowDataOverflow />
              <Tooltip {...tooltip} formatter={(v, name) => (Array.isArray(v) ? `${Number(v[0]).toFixed(1)}× – ${Number(v[1]).toFixed(1)}×` : `${Number(v).toFixed(1)}×`) + (name === "band" ? " (middle half)" : " the first payment")} />
              <Area dataKey="band" stroke="none" fill="#c7dcf5" fillOpacity={0.8} isAnimationActive={false} />
              <Line dataKey="median" stroke={TYPE_COLORS["Romance scam"]} strokeWidth={3} dot={{ r: 5, fill: TYPE_COLORS["Romance scam"], stroke: "#fff", strokeWidth: 2 }} isAnimationActive={false}>
                <LabelList dataKey="median" position="top" offset={10} formatter={(v) => `${Number(v).toFixed(1)}×`} style={{ fontSize: 11, fontWeight: 700, fill: "#333d3e" }} />
              </Line>
            </ComposedChart>
          </ResponsiveContainer>
        </ChartCard>
        <ChartCard wide rules={["S1", "S2", "S3"]} title="Fingerprints: each anomaly type leaves its own traces" howToRead="Share with each trace. Teal = more than normal, pink = less.">
          <HeatTable rows={data.dna} rowKey="trait" baseline="Normal" columns={DNA_COLS} />
        </ChartCard>
        <ChartCard rules={["S4"]} title="The poorer the country, the more scam money it receives" howToRead="One dot per receiving country: income vs scam share. Dashed = the rule.">
          <Legend items={[{ label: "Receiving country", color: TYPE_COLORS["CEO scam"], shape: "dot" }, { label: "Rule", color: COLORS.rule, shape: "dash" }]} />
          <ResponsiveContainer width="100%" height={270}>
            <ComposedChart data={pov} margin={{ top: 10, right: 20 }}>
              <CartesianGrid {...grid} vertical />
              <XAxis dataKey="gdp" type="number" scale="log" domain={[300, 200000]} ticks={[1000, 10000, 100000]} tickFormatter={(v) => fmtUsd(v, 0)} {...axis} />
              <YAxis type="number" scale="log" domain={[0.01, 1000]} ticks={[0.1, 1, 10, 100, 1000]} tickFormatter={(v) => `${v}×`} {...axis} width={48} />
              <Tooltip {...tooltip} formatter={(v) => `${Number(v).toFixed(1)}×`} labelFormatter={() => ""} />
              <Scatter dataKey="lift" name="Scam share vs normal" fill={TYPE_COLORS["CEO scam"]} fillOpacity={0.75}>
                <LabelList dataKey="code" content={(p) => {
                  const { x, y, index } = p as { x: number; y: number; index: number };
                  const name = POVERTY_LABELS[pov[index]?.code];
                  return name ? <text x={x + 6} y={y - 4} fontSize={10} fill="#333d3e">{name}</text> : null;
                }} />
              </Scatter>
              <Line dataKey="fit" name="Rule" {...ruleLine} />
            </ComposedChart>
          </ResponsiveContainer>
        </ChartCard>
        <ChartCard rules={["S4"]} title="It looks like the FATF high-risk list, but it is really poverty" howToRead={`Scam payments per 10,000 received, by national income. In every income group, FATF-listed countries get no more scams than unlisted ones; overall they only look ${fmtTimes(fatfNaive, 1)} riskier because they are poorer.`}>
          <Legend items={[{ label: "On FATF lists", color: COLORS.rule }, { label: "Not on FATF lists", color: "#b9c4c6" }]} />
          <ResponsiveContainer width="100%" height={240}>
            <BarChart data={fatfRows} margin={{ top: 20, right: 10, bottom: 4 }} barGap={3}>
              <CartesianGrid {...grid} />
              <XAxis dataKey="group" {...axis} interval={0} />
              <YAxis {...axis} width={36} />
              <Tooltip {...tooltip} formatter={(v) => `${fmtRate(Number(v))} per 10,000`} />
              <Bar dataKey="listed" name="On FATF lists" fill={COLORS.rule} radius={[3, 3, 0, 0]} isAnimationActive={false}>
                <LabelList dataKey="listed" position="top" formatter={(v) => fmtRate(Number(v))} style={{ fontSize: 11, fontWeight: 700, fill: "#333d3e" }} />
              </Bar>
              <Bar dataKey="unlisted" name="Not on FATF lists" fill="#b9c4c6" radius={[3, 3, 0, 0]} isAnimationActive={false}>
                <LabelList dataKey="unlisted" position="top" formatter={(v) => fmtRate(Number(v))} style={{ fontSize: 11, fill: "#333d3e" }} />
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </ChartCard>
      </ChartGrid>
      <Callout>
        <p>A new person paying the same receiver twice within minutes is almost always a romance scam. CEO and invoice fraud look ordinary; what gives them away is <strong>where the money lands</strong>: a reused mule account in a poorer country.</p>
      </Callout>
      <Sources items={[SOURCES.wbIncome, SOURCES.wbGdp, SOURCES.fatfGrey, SOURCES.fatfBlack]} use="national income and the FATF lists, used only to explain where scam money lands." />
    </>
  );
}
