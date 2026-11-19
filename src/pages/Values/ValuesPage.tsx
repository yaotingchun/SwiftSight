import { Area, CartesianGrid, ComposedChart, LabelList, Line, ResponsiveContainer, Scatter, Tooltip, XAxis, YAxis } from "recharts";
import { axis, grid, ruleLine, tooltip } from "../../components/charts/chartTheme";
import { Callout, ChartCard, ChartGrid, KpiStrip, Legend, Loading, PageHeader, RuleList, Sources, SOURCES } from "../../components/ui";
import { COLORS, SERIES, TYPE_COLORS } from "../../lib/colors";
import { fmtPct, fmtUsd } from "../../lib/format";
import { useData } from "../../lib/useData";

interface CostLite {
  cost: {
    assumptions: Record<"low" | "mid" | "high", { fee: number; spread: number }>;
    bands: ({ band: string; share: number } & Record<string, number | string>)[];
    flows: { flow: string; medianAmount: number; over3: number }[];
  };
}
interface ValuesData {
  thresholds: { threshold: number; normal: number; scams: number }[];
  hist: Record<string, number>[];
  fits: Record<string, { name: string; mu: number; sd: number; median: number }>;
  gdp: { code: string; name: string; gdp: number; times: number; fit: number; label: boolean }[];
  gdpFit: { slope: number; corr: number; countries: number };
  rounding: { kind: string; share: number }[];
  topRound: { amount: number; times: number }[];
  drivers: { driver: string; share: number }[];
  kpis: { medianPP: number; medianBB: number; floorRows: number; maxNormal: number; gdpSlope: number; gdpCorr: number };
}
const FLOWS = ["CC", "CB", "BC", "BB"];
const dollars = (x: number) => fmtUsd(10 ** x, 0);

/** Labels that would overlap their neighbours in the crowded rich-country corner. */
const CROWDED = new Set(["CH", "SG", "BD"]);

export function ValuesPage() {
  const { data, error } = useData<ValuesData>("values");
  const { data: cost, error: costError } = useData<CostLite>("cost");
  if (!data || !cost) return <Loading error={error ?? costError} />;
  const c = cost.cost;
  const mid = c.assumptions.mid, lo = c.assumptions.low, hi = c.assumptions.high;
  const bands = c.bands.map((b) => ({ band: b.band, mid: b.over3_mid as number, range: [b.over3_low as number, b.over3_high as number] as [number, number] }));
  const small = c.bands.slice(0, 2), big = c.bands.slice(-3);
  const avg = (rows: typeof c.bands) => rows.reduce((a, r) => a + (r.over3_mid as number) * r.share, 0) / rows.reduce((a, r) => a + r.share, 0);
  const p2p = c.flows.find((f) => f.flow === "Person → person")!;
  const k = data.kpis;
  const gdpSorted = [...data.gdp].sort((a, b) => a.gdp - b.gdp);
  const chance = data.drivers[data.drivers.length - 1].share;
  return (
    <>
      <PageHeader eyebrow="Payment features · USD_AMOUNT" title="Payment Values"
        takeaway="Payment size depends on who pays whom and the sender country's wealth, almost exactly 1-to-1." />
      <KpiStrip items={[
        { value: fmtUsd(k.medianPP, 0), label: "typical person-to-person payment" },
        { value: fmtUsd(k.medianBB, 0), label: "typical business-to-business payment", note: "about 50× bigger" },
        { value: `${k.gdpSlope.toFixed(2)}`, label: "size grows with wealth", note: `10× richer country → 10× bigger payments (match ${k.gdpCorr.toFixed(2)})` },
        { value: fmtPct(chance, 0), label: "of a payment's size is pure chance", note: "judge amounts against the sender's own normal" },
      ]} />
      <RuleList rules={[
        { id: "V1", confidence: "Strong", limit: "Excludes typos, whose amounts are shifted by whole powers of 10.", title: "Amounts follow a bell curve on a ×10 scale; each business involved makes payments about 7× bigger", detail: "Person → person smallest, business → business biggest; B2C and C2B have almost same spread.", evidence: `Spread is the same (±10×) for all four groups` },
        { id: "V2", confidence: "Likely", limit: "Wealth comes from outside World Bank figures; the generator may use its own country number that tracks it.", title: "Richer sender country → proportionally bigger payments", detail: "Typical payment rises with the sender country's income per person.", evidence: `${data.gdpFit.countries} countries, match ${data.gdpFit.corr.toFixed(2)}, slope ${data.gdpFit.slope.toFixed(2)}` },
        { id: "V3", confidence: "Likely", limit: "Fees and currency margins are assumptions; the data holds no prices.", title: "Small payments break the G20 cost target; big ones only when the route is long", detail: `At $${mid.fee} per middle bank and ${mid.spread}% per conversion, a fixed fee swamps a small payment.`, evidence: `Over 3%: ${fmtPct(avg(small), 0)} of payments under $500 vs ${fmtPct(avg(big), 0)} over $10k; person-to-person ${fmtPct(p2p.over3, 0)} (median payment $${Math.round(p2p.medianAmount)})` },
      ]} />
      <ChartGrid>
        <ChartCard rules={["V1"]} title="Each business on a payment makes it about 7× bigger" howToRead="Solid = data; dashed = the rule. Each step right is 10× more money.">
          <Legend items={[...FLOWS.map((f, i) => ({ label: data.fits[f].name, color: SERIES[i], shape: "line" as const })), { label: "Rule (bell curve)", color: COLORS.rule, shape: "dash" as const }]} />
          <ResponsiveContainer width="100%" height={250}>
            <ComposedChart data={data.hist}>
              <CartesianGrid {...grid} />
              <XAxis dataKey="x" type="number" domain={[-1, 8]} ticks={[0, 2, 4, 6, 8]} tickFormatter={dollars} {...axis} />
              <YAxis {...axis} width={32} tick={false} label={{ value: "share of payments", angle: -90, position: "insideLeft", offset: 10, fontSize: 11, fill: COLORS.inkMuted, style: { textAnchor: "middle" } }} />
              <Tooltip {...tooltip} labelFormatter={(x) => `around ${dollars(Number(x))}`} formatter={(v) => Number(v).toFixed(3)} />
              {FLOWS.map((f, i) => <Line key={f} dataKey={f} name={data.fits[f].name} stroke={SERIES[i]} strokeWidth={2.2} dot={false} />)}
              {FLOWS.map((f) => <Line key={f + "fit"} dataKey={`${f}_fit`} name="Rule" {...ruleLine} strokeWidth={1.3} legendType="none" />)}
            </ComposedChart>
          </ResponsiveContainer>
        </ChartCard>
        <ChartCard rules={["V2"]} title="Richer country, bigger payments" howToRead="One dot per sending country: its typical payment compared with the typical payment worldwide (1×). Dashed: 10× richer, 10× bigger.">
          <Legend items={[{ label: "Country", color: COLORS.data, shape: "dot" }, { label: "Rule", color: COLORS.rule, shape: "dash" }]} />
          <ResponsiveContainer width="100%" height={250}>
            <ComposedChart data={gdpSorted} margin={{ top: 10, right: 16, bottom: 16, left: 6 }}>
              <CartesianGrid {...grid} vertical />
              <XAxis dataKey="gdp" type="number" scale="log" domain={[500, 300000]} ticks={[1000, 10000, 100000]} tickFormatter={(v) => fmtUsd(v, 0)} {...axis}
                label={{ value: "sender country's income per person", position: "insideBottom", offset: -10, fontSize: 11, fill: COLORS.inkMuted }} />
              <YAxis type="number" scale="log" domain={[0.01, 20]} ticks={[0.01, 0.1, 1, 10]} tickFormatter={(v) => `${v}×`} {...axis} width={50}
                label={{ value: "typical payment vs world", angle: -90, position: "insideLeft", offset: 4, fontSize: 11, fill: COLORS.inkMuted, style: { textAnchor: "middle" } }} />
              <Tooltip {...tooltip} formatter={(v, n) => (n === "gdp" ? fmtUsd(Number(v), 0) : `${Number(v).toFixed(2)}×`)} labelFormatter={() => ""} />
              <Scatter dataKey="times" name="Typical payment vs world" fill={COLORS.data} fillOpacity={0.7}>
                <LabelList dataKey="code" content={(p) => {
                  const { x, y, index } = p as { x: number; y: number; index: number };
                  return gdpSorted[index]?.label && !CROWDED.has(gdpSorted[index].code) ? <text x={x + 6} y={y - 4} fontSize={10} fill="#333d3e">{gdpSorted[index].code}</text> : null;
                }} />
              </Scatter>
              <Line dataKey="fit" name="Rule" {...ruleLine} />
            </ComposedChart>
          </ResponsiveContainer>
        </ChartCard>
        <ChartCard wide rules={["V3"]} title={`Small payments break the 3% cost ceiling ${(avg(small) / avg(big)).toFixed(1)}× as often as large ones`} howToRead={`Share costing over 3% (the G20 ceiling). Line: $${mid.fee} per middle bank, ${mid.spread}% per conversion; band: cheap ($${lo.fee}, ${lo.spread}%) to expensive ($${hi.fee}, ${hi.spread}%).`}>
          <Legend items={[{ label: `Middle assumption ($${mid.fee}, ${mid.spread}%)`, color: TYPE_COLORS["CEO scam"], shape: "line" }, { label: "Range: cheap to expensive charges", color: "#f5c3a6", shape: "box" }]} />
          <ResponsiveContainer width="100%" height={190}>
            <ComposedChart data={bands} margin={{ top: 10, right: 44, bottom: 4 }}>
              <CartesianGrid {...grid} />
              <XAxis dataKey="band" {...axis} interval={0} />
              <YAxis {...axis} domain={[0, 50]} ticks={[0, 10, 20, 30, 40, 50]} tickFormatter={(v) => `${v}%`} width={40} />
              <Tooltip {...tooltip} formatter={(v, name) => (Array.isArray(v) ? `${fmtPct(Number(v[0]), 0)} – ${fmtPct(Number(v[1]), 0)}` : fmtPct(Number(v), 0)) + (name === "range" ? " (cheap – expensive)" : " over 3%")} />
              <Area dataKey="range" stroke="none" fill="#f5c3a6" fillOpacity={0.6} isAnimationActive={false} />
              <Line dataKey="mid" stroke={TYPE_COLORS["CEO scam"]} strokeWidth={2.5} dot={{ r: 4, fill: TYPE_COLORS["CEO scam"] }} isAnimationActive={false} />
            </ComposedChart>
          </ResponsiveContainer>
        </ChartCard>
      </ChartGrid>
      <Callout>
        <p>A "normal amount" depends on who pays: checks against the sender's own history beat one fixed limit.</p>
      </Callout>
      <Sources items={[SOURCES.wbGdp, SOURCES.fsb]} use="income per person, used only to explain amounts, and the G20 cost target, used as a threshold. Fees are assumptions." />
    </>
  );
}
