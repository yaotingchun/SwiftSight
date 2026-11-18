import { DotPlot } from "../../components/charts/DotPlot";
import { Pipeline } from "../../components/charts/Pipeline";
import { Callout, ChartCard, ChartGrid, KpiStrip, Loading, PageHeader, RuleList } from "../../components/ui";
import { COLORS, TYPE_COLORS } from "../../lib/colors";
import { fmtPct, fmtTimes } from "../../lib/format";
import { useData } from "../../lib/useData";
import styles from "./CorrespondentPage.module.css";

interface RoutingLite {
  jurisdiction: { currency: string; paidIn: number; otherCurrency: number; routes: number }[];
  thirdCurrency: { share: number; direct: number };
  nesting: { observed: number; chance: number };
  coverByCurrency: { same: number; cross: number };
}
interface CorrData {
  concentration: { currency: string; banks: number; top1: number; top1Bank: string; top5: number }[];
  deriskIncome: { group: string; avgBanks: number; withMiddle: number }[];
  deriskSize: { group: string; avgBanks: number }[];
}

const CORNERS = [
  { title: "Sender's bank (Europe)", text: "debits the customer, sends the payment message" },
  { title: "Its correspondent (USA)", text: "holds the sender bank's dollar account" },
  { title: "Receiver's correspondent (USA)", text: "the money moves here, over the US payment system" },
  { title: "Receiver's bank (Japan)", text: "is told the dollars arrived and credits the customer" },
];
const COLUMN_MAP = [
  { col: "BIC8_PATH", text: "the chain of banks, corner to corner" },
  { col: "TRANSACTION_TYPE_CODE", text: "Direct (banks hold accounts with each other), Indirect (serial), Covered (message sent ahead, money follows)" },
  { col: "CURRENCY_CONVERSION_COUNT", text: "how often the money crosses into another currency's home" },
  { col: "TOTAL_DURATION", text: "time for the money to reach the receiving bank" },
];
const CITY: Record<string, string> = { "0033US30": "New York", "0085BEB0": "Brussels", "0004IMD0": "Isle of Man", "0309CHZ0": "Zurich", "0047JPJ0": "Tokyo" };

const SCAM_TYPES = ["Romance scam", "CEO scam", "Invoice fraud"];

export function CorrespondentPage() {
  const { data, error } = useData<CorrData>("correspondent");
  const { data: rt, error: rtError } = useData<RoutingLite>("routing");
  const { data: risk, error: riskError } = useData<{ newRoute: { learnDays: number; rows: { type: string; share: number; payments: number }[] } }>("risk");
  if (!data || !rt || !risk) return <Loading error={error ?? rtError ?? riskError} />;
  const route = (type: string) => risk.newRoute.rows.find((x) => x.type === type)!.share;
  const jur = (c: string) => rt.jurisdiction.find((j) => j.currency === c)!;
  const con = (c: string) => data.concentration.find((x) => x.currency === c)!;
  return (
    <>
      <PageHeader eyebrow="Payment features · how banks hold each other's currencies" title="Correspondent Banking"
        takeaway="A currency never leaves home: dollars sit at US banks. The data follows this and concentrates smaller currencies at a few banks." />
      <KpiStrip items={[
        { value: fmtTimes(jur("USD").paidIn / jur("USD").otherCurrency, 0), label: "more dollar payments pass through the US", note: `when neither end bank uses dollars (${fmtPct(jur("USD").otherCurrency, 0)} → ${fmtPct(jur("USD").paidIn, 0)})` },
        { value: fmtPct(rt.thirdCurrency.direct, 0), label: "of third-currency payments skip correspondents", note: "impossible in real life" },
        { value: fmtPct(con("CHF").top1, 0), label: "of Swiss-franc correspondent traffic at one Zurich bank", note: `pounds: ${fmtPct(con("GBP").top1, 0)} at one Isle of Man bank` },
        { value: fmtPct(con("JPY").top5, 0), label: "of yen correspondent traffic at five banks", note: `euros: ${fmtPct(con("EUR").top5, 0)} at the top five` },
      ]} />
      <RuleList rules={[
        { id: "CB1", confidence: "Strong", limit: "About half of these payments still go direct with no correspondent, which real banks could not do.", title: "A currency never leaves home: third-currency payments detour through its home zone", detail: "A dollar payment between non-US banks passes through US banks.", evidence: `Dollar routes pass a US-zone bank ${fmtPct(jur("USD").paidIn, 0)} of the time vs ${fmtPct(jur("USD").otherCurrency, 0)} otherwise; yen ${fmtPct(jur("JPY").paidIn, 0)} vs ${fmtPct(jur("JPY").otherCurrency, 1)}` },
        { id: "CB2", confidence: "Strong", title: "A few banks carry each smaller currency's correspondent traffic", detail: "Pounds, francs and yen run through a handful of banks.", evidence: `Top 5 banks: CHF ${fmtPct(con("CHF").top5, 0)}, JPY ${fmtPct(con("JPY").top5, 0)}, GBP ${fmtPct(con("GBP").top5, 0)} of hops vs USD ${fmtPct(con("USD").top5, 0)}` },
        { id: "CB3", confidence: "Strong", limit: "A feature, not a rule on its own: it also flags about one normal payment in eight.", title: "Scam money travels on brand-new bank-to-bank routes", detail: "A route the network has not carried before is a warning sign that needs only bank codes, no customer data.", evidence: `Bank pair unseen in the first ${risk.newRoute.learnDays} days: ${risk.newRoute.rows.filter((x) => ["Romance scam", "CEO scam", "Invoice fraud"].includes(x.type)).map((x) => `${x.type.toLowerCase()} ${fmtPct(x.share, 0)}`).join(", ")} vs ${fmtPct(route("Normal"), 0)} of normal payments` },
      ]} />
      <ChartGrid>
        <ChartCard wide rules={["CB1"]} title="A cross-border payment needs a bank that holds the currency: the four corners" howToRead="Dollars from Europe to Japan move between two US banks; only messages cross the ocean. Under each box: the dataset column.">
          <Pipeline steps={CORNERS} />
          <div className={styles.columns}>
            {COLUMN_MAP.map((c) => <span key={c.col}><code>{c.col}</code>{c.text}</span>)}
          </div>
        </ChartCard>
        <ChartCard wide rules={["CB1"]} title="Third-currency payments detour through that currency's home" howToRead="One-middle-bank routes where neither end uses the currency. Middle bank in the currency's home zone: open = other currency, filled = that currency.">
          <DotPlot rows={rt.jurisdiction.map((j) => ({ label: j.currency, from: j.otherCurrency, value: j.paidIn, color: COLORS.rule, valueLabel: `${fmtPct(j.otherCurrency, 0)} → ${fmtPct(j.paidIn, 0)} (${fmtTimes(j.paidIn / j.otherCurrency, 0)})` }))}
            domain={[0, 80]} ticks={[0, 20, 40, 60, 80]} format={(v) => fmtPct(v, 0)} fromLabel="Paid in another currency" toLabel="Paid in this currency" labelWidth={60} rowHeight={30} width={900} />
        </ChartCard>
        <ChartCard rules={["CB2"]} title="Smaller currencies rely on a handful of correspondent banks" howToRead="Share of correspondent hops: busiest bank (open) and top five (filled).">
          <DotPlot rows={data.concentration.map((c) => ({ label: `${c.currency} (${CITY[c.top1Bank] ?? c.top1Bank})`, from: c.top1, value: c.top5, color: c.top5 > 50 ? "#eb6834" : COLORS.rule, valueLabel: `${fmtPct(c.top1, 0)} · ${fmtPct(c.top5, 0)}` }))}
            domain={[0, 100]} ticks={[0, 25, 50, 75, 100]} format={(v) => fmtPct(v, 0)} fromLabel="Busiest bank" toLabel="Five busiest" labelWidth={120} rowHeight={32} />
        </ChartCard>
        <ChartCard rules={["CB3"]} title={`${fmtPct(Math.min(...SCAM_TYPES.map(route)), 0)}–${fmtPct(Math.max(...SCAM_TYPES.map(route)), 0)} of scam payments use a bank-to-bank route never seen before`} howToRead={`Share of payments after day ${risk.newRoute.learnDays} whose sending and receiving banks had not paid each other in the first ${risk.newRoute.learnDays} days. Dashed = normal payments.`}>
          <DotPlot rows={risk.newRoute.rows.filter((x) => x.type !== "Normal").map((x) => ({ label: x.type, value: x.share, color: TYPE_COLORS[x.type], valueLabel: fmtPct(x.share, 0) }))}
            domain={[0, 100]} ticks={[0, 25, 50, 75, 100]} format={(v) => fmtPct(v, 0)} stem={0}
            references={[{ value: route("Normal"), label: "normal payments" }]} labelWidth={110} rowHeight={32} />
        </ChartCard>
      </ChartGrid>
      <Callout>
        <p><strong>The plumbing is realistic; the people are not.</strong> Currencies stay home and a few banks carry the small ones.</p>
      </Callout>
    </>
  );
}
