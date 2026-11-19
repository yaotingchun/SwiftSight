import { CartesianGrid, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { MeterList } from "../../components/charts/MeterList";
import { WorldMap, type MapBin } from "../../components/charts/WorldMap";
import { axis, grid, ruleLine, tooltip } from "../../components/charts/chartTheme";
import { Callout, ChartCard, ChartGrid, KpiStrip, Legend, Loading, PageHeader, RuleList, Sources, SOURCES } from "../../components/ui";
import { COLORS } from "../../lib/colors";
import { fmtInt, fmtPct, fmtTimes } from "../../lib/format";
import { useData } from "../../lib/useData";

interface RiskData {
  newRoute: { learnDays: number; rows: { type: string; share: number; payments: number }[] };
  liability: { banks: number; top1Banks: number; top1Share: number; top10Share: number; banksHit: number };
  receiving: { code: string; name: string; income: string; scams: number; lift: number; scamShare: number; recruit: number | null }[];
  recruitment: { code: string; name: string; recruit: number; customers: number; income: string }[];
  victims: { code: string; name: string; lostUsd: number; per100k: number }[];
  victimRateSpread: { min: number; max: number };
  world: { code: string; name: string; lift: number; scams: number }[];
}
interface Watchlist {
  watchlist: {
    curve: { traffic: number; scams: number }[];
    topBanks: { bank: string; country: string; incoming: number; scamShare: number }[];
    banks1pct: number; banksShare1pct: number; scams1pct: number; traffic1pct: number; testAt1pct: number; testAt5pct: number;
  };
}

/** Short names for World Bank country names that are long or inverted ("Egypt, Arab Rep."). */
const shortName = (n: string) => n.replace("Korea, Dem. People's Rep.", "North Korea").replace(/,.*$/, "").replace("United Kingdom", "UK").replace("United States", "USA");
const INCOME_COLORS: Record<string, string> = { "Low income": "#eb6834", "Lower middle income": "#eda100", "Upper middle income": "#7f9db3", "High income": COLORS.rule };

const MAP_BINS: MapBin[] = [
  { label: "Less than its share (under 1×)", from: 1e-9, color: "#fbe3d3" },
  { label: "1–10×", from: 1, color: "#f5b083" },
  { label: "10–100×", from: 10, color: "#eb6834" },
  { label: "100× or more", from: 100, color: "#9a3a10" },
];


export function RiskPage() {
  const { data, error } = useData<RiskData>("risk");
  const { data: net, error: netError } = useData<Watchlist>("network");
  if (!data || !net) return <Loading error={error ?? netError} />;
  const w = net.watchlist;
  const mapValues = Object.fromEntries(data.world.map((c) => [c.code, {
    value: c.scams > 0 ? c.lift : 0, name: shortName(c.name),
    note: c.scams > 0 ? `${fmtTimes(c.lift, c.lift < 10 ? 1 : 0)} its share (${fmtInt(c.scams)} scam payment${c.scams > 1 ? "s" : ""})` : "no scam payments",
  }]));
  const top = data.receiving[0];
  const topRecruit = data.recruitment[0];
  const richRecruit = data.recruitment.filter((r) => r.income === "High income");
  const watchCurve = w.curve.filter((c) => c.traffic > 0).map((c) => ({ ...c, random: c.traffic }));
  return (
    <>
      <PageHeader eyebrow="What goes wrong · where the risk sits" title="Country & Bank Risk"
        takeaway="Scam money lands in a few poor countries, a few hundred receiving banks and recruited mule accounts." />
      <KpiStrip items={[
        { value: fmtTimes(top.lift, 0), label: `more scam money than its share: ${shortName(top.name)}`, note: "the most targeted receiving country" },
        { value: fmtPct(w.scams1pct, 0), label: `of scam payments land at ${w.banks1pct} banks`, note: `${fmtPct(w.banksShare1pct, 0)} of banks, handling ${fmtPct(w.traffic1pct, 1)} of traffic` },
        { value: fmtPct(topRecruit.recruit, 1), label: `of ${shortName(topRecruit.name)}'s customers are mules`, note: richRecruit.length ? `also ${richRecruit.map((r) => `${shortName(r.name)} ${fmtPct(r.recruit, 1)}`).join(", ")}` : undefined },
        { value: `${data.victimRateSpread.min.toFixed(0)}–${data.victimRateSpread.max.toFixed(0)}`, label: "business-fraud cases per 100,000 payments", note: "in almost every sending country" },
      ]} />
      <RuleList rules={[
        { id: "K1", confidence: "Strong", title: "Scam money lands in a few poor countries", detail: "The poorest countries get hundreds of times their share.", evidence: `${data.receiving.slice(0, 4).map((r) => `${shortName(r.name)} ${fmtTimes(r.lift, 0)}`).join(", ")}` },
        { id: "K2", confidence: "Strong", limit: "Learned on earlier weeks and tested on later ones. Refund rules such as the UK's 50:50 split cover domestic payments; applying one here is an illustration.", title: "A few hundred receiving banks take most of the scam money", detail: "Mules cluster at a few banks; past scam rate ranks them.", evidence: `Learned on 58 days, the riskiest banks carrying 1% of later traffic receive ${fmtPct(w.testAt1pct, 0)} of later scam payments; ${data.liability.top1Banks} receiving banks (1%) hold ${fmtPct(data.liability.top1Share, 0)} of scam money, so a 50:50 refund rule would land mostly on them` },
        { id: "K3", confidence: "Strong", title: "Mules are recruited from ordinary customers, in rich countries too", detail: "Highest in Egypt and Iraq; the UK and Germany make the top ten.", evidence: `${data.recruitment.slice(0, 3).map((r) => `${shortName(r.name)} ${fmtPct(r.recruit, 1)}`).join(", ")} of customers are mules` },
      ]} />
      <ChartGrid>
        <ChartCard wide rules={["K1"]} title="Scam money skips the rich world and lands in Africa, South Asia and parts of Latin America" howToRead="Scam payments received vs the country's share of normal payments. Countries with one or two scams can look extreme.">
          <div style={{ maxWidth: 1000, margin: "0 auto", width: "100%" }}>
            <WorldMap values={mapValues} bins={MAP_BINS} />
          </div>
        </ChartCard>
        <ChartCard rules={["K3"]} title="Egypt has the most mules per customer, but the UK and Germany make the top ten" howToRead="Share of each country's customers who become mules (2,000+ customers).">
          <Legend items={Object.entries(INCOME_COLORS).map(([label, color]) => ({ label, color }))} />
          <MeterList rows={data.recruitment.slice(0, 8).map((r) => ({ label: shortName(r.name), value: r.recruit, max: 2, color: INCOME_COLORS[r.income] ?? COLORS.muted, display: fmtPct(r.recruit, 2), note: `${fmtInt(r.customers)} customers` }))} />
        </ChartCard>
        <ChartCard rules={["K2"]} title={`Watching banks with 1% of later traffic catches ${fmtPct(w.testAt1pct, 0)} of later scams`} howToRead={`Banks ranked on the first 58 days, tested on the last 34: share of later payments flagged vs later scams caught. Dashed = random.`}>
          <div>
            <ResponsiveContainer width="100%" height={260}>
              <LineChart data={watchCurve} margin={{ top: 12, right: 24, bottom: 14 }}>
                <CartesianGrid {...grid} vertical />
                <XAxis dataKey="traffic" type="number" scale="log" domain={[0.1, 100]} ticks={[0.1, 1, 10, 100]} tickFormatter={(v) => `${v}%`} {...axis}
                  label={{ value: "share of later payments flagged (riskiest banks first)", position: "insideBottom", offset: -8, fontSize: 11, fill: COLORS.inkMuted }} />
                <YAxis {...axis} domain={[0, 100]} ticks={[0, 25, 50, 75, 100]} tickFormatter={(v) => `${v}%`} width={44} />
                <Tooltip {...tooltip} labelFormatter={(v) => `${v}% of payments flagged`} formatter={(v) => fmtPct(Number(v), 0)} />
                <Line dataKey="random" name="Random banks" {...ruleLine} />
                <Line dataKey="scams" name="Scam payments caught" stroke={COLORS.rule} strokeWidth={2.5} dot={{ r: 4, fill: COLORS.rule, stroke: "#fff", strokeWidth: 1.5 }} isAnimationActive={false} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </ChartCard>
      </ChartGrid>
      <Callout>
        <p>Risk is spread on the paying side and concentrated on the receiving side: a few countries, banks and accounts that a network can watch.</p>
      </Callout>
      <Sources items={[SOURCES.wbIncome, SOURCES.psrApp]} use="income groups, used only to colour countries, and the UK refund rule, used only as an example." />
    </>
  );
}
