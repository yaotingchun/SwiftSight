import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { DotPlot } from "../../components/charts/DotPlot";
import { MeterList } from "../../components/charts/MeterList";
import { SegmentedBar } from "../../components/charts/SegmentedBar";
import { axis, grid, tooltip } from "../../components/charts/chartTheme";
import { Callout, ChartCard, ChartGrid, KpiStrip, Legend, Loading, PageHeader, RuleList, Sources, SOURCES } from "../../components/ui";
import { COLORS, TYPE_COLORS } from "../../lib/colors";
import { fmtCompact, fmtInt, fmtPct, fmtUsd } from "../../lib/format";
import { useData } from "../../lib/useData";

type Level = "low" | "mid" | "high";
interface Sim { perYear: number; expected: number; p999: number; largest: number }
interface CostData {
  days: number;
  cost: {
    assumptions: Record<Level, { fee: number; spread: number }>;
    bands: ({ band: string; share: number } & Record<string, number | string>)[];
    flows: { flow: string; share: number; medianAmount: number; over1: number; over3: number }[];
    over1: Record<Level, number>;
    over3: Record<Level, number>;
    totalUsd: number;
    totalBps: number;
  };
  conversions: {
    neededShare: number; avg: number; extraShare: number; paymentsWithExtra: number; sameCcyConverted: number; perMiddle: number;
    byMiddle: { middle: string; needed: number; extra: number; share: number }[];
    extraUsd: number; extraBps: number;
  };
  loss: {
    bps: number; scamUsd: number; normalUsd: number; perYear: number;
    flows: { flow: string; bps: number; valueShare: number; scamShare: number }[];
    countries: { code: string; name: string; bps: number; scamUsd: number }[];
    lorenz: { value: number; scam: number }[];
    top1: number; top5: number; top10: number;
  };
  perAlert: { type: string; control: string; alerts: number; alertsPerDay: number; perAlert: number; perDay: number; real: number }[];
  typoRisk: { before: Sim; after: Sim; scamPerYear: number; typos: number; withExcess: number; top1Share: number; perDay: number };
  hidden: {
    endsShare: number; hiddenShare: number; hiddenPayments: number; hiddenUsd: number; hiddenOfExposure: number;
    byCountry: { code: string; name: string; payments: number }[];
    sanctioned: { code: string; name: string; asEnd: number; asMiddle: number }[];
    sanctionedHidden: number; sanctionedHiddenOfExposure: number;
  };
}

const shortName = (n: string) => n.replace("Korea, Dem. People's Rep.", "North Korea").replace(/,.*$/, "");
const bpsText = (v: number) => `${fmtInt(v)} bps`;

export function CostPage() {
  const { data: d, error } = useData<CostData>("cost");
  if (!d) return <Loading error={error} />;
  const c = d.cost, cv = d.conversions, l = d.loss, h = d.hidden;
  const mid = c.assumptions.mid;
  const small = c.bands.slice(0, 2);
  const avg = (rows: typeof c.bands) => rows.reduce((a, r) => a + (r.over3_mid as number) * r.share, 0) / rows.reduce((a, r) => a + r.share, 0);
  const b2p = l.flows.find((f) => f.flow === "Business → person")!;
  return (
    <>
      <PageHeader eyebrow="Money & impact · the data in money terms: cost, loss and exposure" title="Cost & Risk"
        takeaway="In money terms, the route drives cost and hides risk, scam losses sit in a few corridors, and high-risk countries hide in the middle of routes." />
      <KpiStrip items={[
        { value: fmtPct(c.over3.mid, 0), label: "of payments would cost the sender more than 3%", note: `${fmtPct(avg(small), 0)} of payments under $500` },
        { value: fmtPct(cv.extraShare, 0), label: "of currency conversions are added by the route", note: `${fmtPct(cv.paymentsWithExtra, 0)} of payments carry at least one` },
        { value: `${l.bps.toFixed(0)} bps`, label: "scam loss per dollar sent (0.17%)", note: `${fmtPct(l.top1, 0)} of it sits in the riskiest 1% of payment value` },
        { value: fmtPct(h.hiddenOfExposure, 0), label: "of high-risk-country exposure sits only in the middle of routes", note: `${fmtCompact(h.hiddenPayments, 0)} payments, ${fmtUsd(h.hiddenUsd, 0)}` },
      ]} />
      <RuleList heading="The financial rules we found" rules={[
        { id: "CR1", confidence: "Strong", title: "More than a third of currency conversions are caused by the route, not the payment", detail: "Each middle bank in a third currency area adds a conversion.", evidence: `${fmtPct(cv.extraShare, 0)} of all conversions are extra; each middle bank adds ${cv.perMiddle.toFixed(2)} conversions on average; worth ${fmtUsd(cv.extraUsd, 1)} (${cv.extraBps.toFixed(0)} bps) at a ${mid.spread}% margin` },
        { id: "CR2", confidence: "Strong", title: "Scam losses are tiny on average and huge in a few places", detail: "Basis points (bps) = scam money per $10,000 sent; most countries lose nothing.", evidence: `Overall ${l.bps.toFixed(0)} bps; ${l.countries.slice(0, 3).map((x) => `${shortName(x.name)} ${bpsText(x.bps)}`).join(", ")}; business → person ${b2p.bps.toFixed(0)} bps (${fmtPct(b2p.scamShare, 0)} of scam money)` },
        { id: "CR3", confidence: "Strong", title: "Screening only the two ends of a payment misses high-risk countries in the middle", detail: "A high-risk middle bank can sit between two safe ends.", evidence: `${fmtPct(h.hiddenOfExposure, 0)} of payments touching a FATF-listed country do so only through a middle bank; Iran, North Korea, Syria and Cuba are middle banks on ${fmtInt(h.sanctionedHidden)} payments` },
      ]} />
      <ChartGrid>
        <ChartCard rules={["CR1"]} title="Each middle bank adds almost one extra currency conversion" howToRead="Average conversions per payment by middle banks. Navy = needed, orange = added by the route.">
          <Legend items={[{ label: "Needed by the payment", color: COLORS.rule }, { label: "Added by the route", color: TYPE_COLORS["CEO scam"] }]} />
          <ResponsiveContainer width="100%" height={230}>
            <BarChart data={cv.byMiddle.map((b) => ({ ...b, label: `${b.middle} · ${fmtPct(b.share, b.share < 2 ? 1 : 0)}` }))} margin={{ top: 10, right: 10, bottom: 18 }}>
              <CartesianGrid {...grid} />
              <XAxis dataKey="label" {...axis} interval={0} label={{ value: "middle banks · share of payments", position: "insideBottom", offset: -12, fontSize: 11, fill: COLORS.inkMuted }} />
              <YAxis {...axis} width={30} domain={[0, 5]} ticks={[0, 1, 2, 3, 4, 5]} />
              <Tooltip {...tooltip} formatter={(v) => `${Number(v).toFixed(2)} conversions`} />
              <Bar dataKey="needed" name="Needed" stackId="c" fill={COLORS.rule} isAnimationActive={false} />
              <Bar dataKey="extra" name="Added by route" stackId="c" fill={TYPE_COLORS["CEO scam"]} radius={[4, 4, 0, 0]} isAnimationActive={false} />
            </BarChart>
          </ResponsiveContainer>
        </ChartCard>
        <ChartCard rules={["CR2"]} title={`${shortName(l.countries[0].name)} loses ${bpsText(l.countries[0].bps)}, ${Math.round(l.countries[0].bps / l.bps)}× the ${l.bps.toFixed(0)} bps average`} howToRead={`Scam money per $10,000 received (100 bps = 1%), countries with $100M+. Dashed = ${l.bps.toFixed(0)} bps average.`}>
          <DotPlot rows={l.countries.map((x) => ({ label: shortName(x.name), value: x.bps, color: TYPE_COLORS["CEO scam"], valueLabel: bpsText(x.bps) }))}
            domain={[10, 10000]} log ticks={[10, 100, 1000, 10000]} tickFormat={(v) => fmtInt(v)} format={bpsText} stem={10}
            references={[{ value: l.bps, label: "average" }]} labelWidth={95} rowHeight={24} />
        </ChartCard>
        <ChartCard wide rules={["CR3"]} title={`${fmtPct(h.hiddenOfExposure, 0)} of high-risk-country exposure sits only in the middle of the route`} howToRead={`Payments touching a FATF-listed country: at an end or only in the middle (most often ${h.byCountry.slice(0, 3).map((x) => shortName(x.name)).join(", ")}). Below: fully sanctioned countries.`}>
          <SegmentedBar parts={[
            { label: "Sender or receiver", value: 100 - h.hiddenOfExposure, color: COLORS.rule, light: true },
            { label: "Only a middle bank", value: h.hiddenOfExposure, color: TYPE_COLORS["CEO scam"], light: true },
          ]} format={(v) => fmtPct(v, 0)} height={34} />
          <p style={{ margin: "14px 0 4px", fontSize: 13, fontWeight: 700 }}>Countries under full sanctions: share of their payments where they are only a middle bank</p>
          <MeterList rows={h.sanctioned.map((x) => ({ label: shortName(x.name), value: (x.asMiddle / (x.asEnd + x.asMiddle)) * 100, max: 25, color: COLORS.rule, display: fmtPct((x.asMiddle / (x.asEnd + x.asMiddle)) * 100, 0), note: `${fmtInt(x.asMiddle)} of ${fmtInt(x.asEnd + x.asMiddle)} payments` }))} />
        </ChartCard>
      </ChartGrid>
      <Callout>
        <p><strong>In money terms, the route is where cost and risk hide.</strong> Middle banks add cost and carry hidden risk; scam loss sits in a few corridors, so price and check by corridor. <span style={{ color: TYPE_COLORS.Normal }}>Fees are stated assumptions; every other number is counted from the data.</span></p>
      </Callout>
      <Sources items={[SOURCES.fsb, SOURCES.fatfGrey, SOURCES.fatfBlack, SOURCES.ofac]} use="G20 targets, FATF and sanctions lists, used only as thresholds. Fees are assumptions." />
    </>
  );
}
