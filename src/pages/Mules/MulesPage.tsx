import { DotPlot } from "../../components/charts/DotPlot";
import { Waffle, WaffleLegend } from "../../components/charts/Waffle";
import { RingGraph, type RingEdge, type RingNode } from "../../components/charts/RingGraph";
import { Callout, ChartCard, ChartGrid, KpiStrip, Legend, Loading, PageHeader, RuleList } from "../../components/ui";
import { COLORS, TYPE_COLORS } from "../../lib/colors";
import { fmtInt, fmtPct, fmtTimes, fmtUsd } from "../../lib/format";
import { useData } from "../../lib/useData";

interface AmlRule { rule: string; unit: string; flagged?: number; hits?: number; real: number; found: number; foundOf: string }
interface MulesData {
  aml: {
    passThrough: { under: number; over: number; onMules: number };
    cashOut: { mulesCompared: number; rateRatio: number; amtBefore: number; amtAfter: number; lagDays: number };
    loops: { mules: number; control: number; group: number };
    twoWay: { observed: number; baseline: number; anomalyRate: number; anomalyRateAll: number };
    payback: { relationships: number; paidBack: number };
    oneBank: { mulesMultiBank: number; allMultiBank: number };
    rules: AmlRule[];
  };
  ring: { nodes: RingNode[]; edges: RingEdge[]; victims: number; mules: number; payments: number; usd: number; types: number };
  position: { group: string; core: number }[];
  muleTypes: { types: number; mules: number }[];
  kpis: { mules: number; rings: number; ringsMixed: number; multiMule: number; maxVictimsPerMule: number; muleInList: number; receiverInList: number; listLift: number; spanObserved: number; spanRandom: number; multiType: number; multiVictimMules: number; payBacks: number; scamRelationships: number };
}

const RULE_NAMES = ["Funnel: 10+ senders", "Smurfing: 5+ senders a day", "Shared reports (CEO)", "Shared reports (invoice)"];

export function MulesPage() {
  const { data, error } = useData<MulesData>("network");
  if (!data) return <Loading error={error} />;
  const k = data.kpis, r = data.ring, aml = data.aml;
  const [funnel, smurf, shared] = aml.rules;
  // Highest first; drop the bracketed detail from labels so they fit on one line.
  const position = [...data.position].map((p) => ({ ...p, group: p.group.replace(/\s*\(.*\)/, "") })).sort((a, b) => b.core - a.core);
  const groupColor = (g: string) => (g.startsWith("Invoice") ? TYPE_COLORS["Invoice fraud"] : g.startsWith("CEO") ? TYPE_COLORS["CEO scam"] : g.startsWith("Romance") ? TYPE_COLORS["Romance scam"] : g.startsWith("Mule") ? COLORS.rule : COLORS.muted);
  return (
    <>
      <PageHeader eyebrow="What goes wrong · scam receivers" title="Mule Network"
        takeaway="One shared pool of mules, picked from existing customers, receives all three scam types and links victims into rings only the network can see." />
      <KpiStrip items={[
        { value: fmtInt(k.mules), label: "mule accounts", note: "shared by all three scams" },
        { value: fmtInt(k.rings), label: "scam rings", note: `${fmtInt(k.ringsMixed)} mix different scam types` },
        { value: fmtTimes(k.listLift, 0), label: "more likely to be a mule", note: "if a receiver is on the hidden customer list" },
        { value: String(k.payBacks), label: "payments from a mule back to its victim", note: `out of ${fmtInt(k.scamRelationships)} scam relationships` },
      ]} />
      <RuleList rules={[
        { id: "N1", confidence: "Strong", title: "One shared pool of mules serves all three scams", detail: "The same mules take all three scams; one had 22 victims.", evidence: `${fmtInt(k.multiType)} of ${fmtInt(k.multiVictimMules)} busy mules serve 2 or 3 scam types` },
        { id: "N2", confidence: "Strong", title: "Mules are picked from existing customers", detail: "Mule numbers sit in the hidden customer list; most receivers' do not.", evidence: `${fmtPct(k.muleInList, 0)} of mules vs ${fmtPct(k.receiverInList, 0)} of ordinary receivers` },
        { id: "N3", confidence: "Likely", title: "Business fraud hits the busy centre; romance hits the edge", detail: "Business-fraud victims are well connected; romance victims isolated.", evidence: "92% of invoice-fraud victims sit in the busy core vs 6% of romance victims" },
        { id: "N4", confidence: "Strong", title: "Textbook laundering alerts drown in false alarms; shared fraud reports do not", detail: "Rules that look for many senders into one account flag busy ordinary receivers, not mules.", evidence: `Funnel rule: ${fmtInt(funnel.flagged ?? 0)} accounts flagged, ${fmtPct(funnel.real, 1)} are mules; smurfing rule: ${fmtPct(smurf.real, 1)}; shared reports: ${fmtPct(shared.real, 0)} of alerts real` },
      ]} />
      <ChartGrid>
        <ChartCard wide rules={["N1"]} title={`The biggest scam ring: ${r.victims} victims, ${r.mules} mules, ${fmtUsd(r.usd)}`} howToRead="Circles = victims by scam type; squares = mules; lines = scam payments.">
          <Legend items={[
            { label: "Romance victim", color: TYPE_COLORS["Romance scam"], shape: "dot" },
            { label: "CEO-scam victim", color: TYPE_COLORS["CEO scam"], shape: "dot" },
            { label: "Invoice-fraud victim", color: TYPE_COLORS["Invoice fraud"], shape: "dot" },
            { label: "Mule account", color: COLORS.rule, shape: "box" },
          ]} />
          <div style={{ maxWidth: 900, margin: "0 auto", width: "100%" }}>
            <RingGraph nodes={r.nodes} edges={r.edges} />
          </div>
        </ChartCard>
        <ChartCard rules={["N2"]} title="Mules come from the customer list; ordinary receivers mostly do not" howToRead="Of every 100 accounts, navy = number in the customer list.">
          <Waffle items={[
            { title: "Mule accounts", headline: fmtPct(k.muleInList, 0), parts: [{ value: k.muleInList, color: COLORS.rule }] },
            { title: "Ordinary receivers", headline: fmtPct(k.receiverInList, 0), parts: [{ value: k.receiverInList, color: COLORS.rule }] },
          ]} />
          <WaffleLegend parts={[{ label: "Number is on the customer list", color: COLORS.rule }]} rest="Random number" />
        </ChartCard>
        <ChartCard rules={["N3"]} title="Business-fraud victims sit in the busy centre of the network; romance victims at the edge" howToRead="Share of each group in the network's tightly connected core.">
          <DotPlot rows={position.map((p) => ({ label: p.group, value: p.core, color: groupColor(p.group) }))} domain={[0, 100]} ticks={[0, 25, 50, 75, 100]}
            format={(v) => fmtPct(v, 0)} stem={0} labelWidth={150} rowHeight={30} />
        </ChartCard>
        <ChartCard wide rules={["N4"]} title={`Classic laundering alerts are almost all false; shared fraud reports are ${Math.round(Math.min(...aml.rules.slice(2).map((x) => x.real)) / funnel.real)}–${Math.round(Math.max(...aml.rules.slice(2).map((x) => x.real)) / funnel.real)}× more precise`} howToRead="Share of each rule's alerts that are real (each step right is 10×). The label adds how much of the target each rule finds.">
          <DotPlot rows={aml.rules.map((x, idx) => ({ label: RULE_NAMES[idx], value: x.real, color: idx < 2 ? COLORS.muted : TYPE_COLORS[idx === 2 ? "CEO scam" : "Invoice fraud"],
            valueLabel: `${fmtPct(x.real, x.real < 1 ? 2 : 0)} real · finds ${fmtPct(x.found, 0)}` }))}
            domain={[0.05, 100]} log ticks={[0.1, 1, 10, 100]} tickFormat={(v) => `${v}%`} format={(v) => fmtPct(v, 1)} stem={0.05} labelWidth={170} rowHeight={34} />
        </ChartCard>
      </ChartGrid>
      <Callout>
        <p>One bank sees one victim; the network sees the mule. The strongest signal is <strong>knowing that a receiving account has already taken scam money elsewhere</strong>, and that only exists across banks.</p>
      </Callout>
    </>
  );
}
