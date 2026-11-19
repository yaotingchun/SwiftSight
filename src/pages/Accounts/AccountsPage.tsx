import { Area, AreaChart, CartesianGrid, LabelList, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { BlockStrip, type Block } from "../../components/charts/BlockStrip";
import { axis, grid, tooltip } from "../../components/charts/chartTheme";
import { Callout, ChartCard, ChartGrid, DataTable, KpiStrip, Legend, Loading, PageHeader, RuleList } from "../../components/ui";
import { COLORS, TYPE_COLORS } from "../../lib/colors";
import { fmtCompact, fmtInt, fmtPct } from "../../lib/format";
import { useData } from "../../lib/useData";
import styles from "./AccountsPage.module.css";

interface AccountsData {
  blocks: Block[];
  blockOverlaps: number;
  examples: { account: string; number: number }[];
  concentration: { topShare: number; paymentShare: number }[];
  address: { code: string; name: string; population: number; address: number; label: boolean }[];
  addressCorr: number;
  kpis: { senders: number; receivers: number; listSize: number; countryBlocks: number; ibanLength: number; ibanValid: number; roleMatch: number; top1Share: number };
}

const LAYOUTS = [
  "B MARGOT 1 CHEMIN BENOIT CHRETIEN 07583 GOMESVILLE NE",
  "MARGOT BENARD 1 CHEMIN BENOIT CHRETIEN 07583 GOMESVILLE NE",
  "BENARD MARGOT 1 CHEMIN BENOIT CHRETIEN GOMESVILLE NIGER",
  "1/MARGOT BENARD  3/NE/GOMESVILLE",
];


export function AccountsPage() {
  const { data, error } = useData<AccountsData>("accounts");
  const { data: sc, error: scError } = useData<{ ceoByActivity: { typicalPayments: number; ceo: number; invoice: number }[] }>("scams");
  if (!data || !sc) return <Loading error={error ?? scError} />;
  const ceoFirst = sc.ceoByActivity[0].ceo, ceoLast = sc.ceoByActivity[sc.ceoByActivity.length - 1].ceo;
  const k = data.kpis;
  const lorenz = data.concentration.map((c) => ({ x: c.topShare, y: c.paymentShare, equal: c.topShare }));
  return (
    <>
      <PageHeader eyebrow="Who & where · ORDERING_ACCOUNT, BENEFICIARY_ACCOUNT, *_TYPE, *_DETAILS, *_TOKENS" title="Accounts & Names"
        takeaway="Every sender, and every mule, comes from one hidden customer list sorted A to Z by country. Names are made up but stable; only their layout changes." />
      <KpiStrip items={[
        { value: `~${fmtCompact(k.listSize, 0)}`, label: "customers in the hidden list", note: `${k.countryBlocks} country blocks, ${data.blockOverlaps} overlaps` },
        { value: `${k.ibanLength} chars`, label: "every IBAN, in every country", note: `only ${fmtPct(k.ibanValid, 0)} pass the check digit` },
        { value: fmtPct(k.top1Share, 0), label: "of payments come from the top 1% of senders" },
        { value: fmtPct(k.roleMatch, 0), label: "same business/person type when an account both sends and receives", note: "type is set separately per role" },
      ]} />
      <RuleList rules={[
        { id: "A1", confidence: "Strong", title: "One hidden customer list, numbered A to Z by country", detail: "Each account hides a customer number in country blocks: Andorra 0–15, UAE 16–1,595, … Zimbabwe.", evidence: `${k.countryBlocks} country blocks, ${data.blockOverlaps} overlaps, IBAN and national formats in one sequence` },
        { id: "A2", confidence: "Strong", title: "A few very large senders make most payments", detail: `${fmtInt(k.senders)} senders, ${fmtCompact(k.receivers)} receivers; most receivers are paid once.`, evidence: `Top 1% of senders = ${fmtPct(k.top1Share, 0)} of all payments` },
        { id: "A3", confidence: "Strong", title: "Names are made up but stable: same person, different layouts", detail: "Capital letters, 35 characters per line, in a new layout each time.", evidence: "Each account keeps its name and address country 100% of the time" },
        { id: "A4", confidence: "Strong", title: "Fraudsters pick companies, not payments, so small firms carry far more CEO-scam risk", detail: "Targets are picked per company, so small firms are hit more often.", evidence: `100% business senders; ${ceoFirst.toFixed(0)} CEO scams per 100,000 payments at the smallest firms vs ${ceoLast.toFixed(0)} at the busiest` },
      ]} />
      <ChartGrid>
        <ChartCard wide rules={["A1"]} title="The hidden customer list: one numbered line, split into country blocks A to Z" howToRead="One block per country. Teal = IBAN countries, dark = national formats.">
          <Legend items={[{ label: "IBAN countries", color: COLORS.data }, { label: "National-format countries", color: COLORS.rule }]} />
          <BlockStrip blocks={data.blocks} highlight={["AE", "BD", "CH", "CN", "DE", "FR", "GB", "IN", "US"]} />
          <DataTable rows={data.examples} columns={[
            { key: "account", label: "Account as written in the data" },
            { key: "number", label: "Hidden customer number", align: "right", render: (r) => fmtInt(r.number) },
          ]} />
        </ChartCard>
        <ChartCard rules={["A2"]} title="A few senders make most of the payments" howToRead="Share of payments made by the biggest senders. Dashed = everyone equal.">
          <Legend items={[{ label: "Biggest senders' share of payments", color: COLORS.data, shape: "line" }, { label: "If everyone paid equally", color: COLORS.rule, shape: "dash" }]} />
          <ResponsiveContainer width="100%" height={240}>
            <AreaChart data={lorenz} margin={{ top: 22, right: 20, bottom: 14, left: 18 }}>
              <CartesianGrid {...grid} vertical />
              <XAxis dataKey="x" type="number" scale="log" domain={[0.1, 100]} ticks={[0.1, 1, 10, 100]} tickFormatter={(v) => `Top ${v}%`} {...axis}
                label={{ value: "biggest senders (share of all senders)", position: "insideBottom", offset: -10, fontSize: 11, fill: COLORS.inkMuted }} />
              <YAxis {...axis} domain={[0, 100]} ticks={[0, 25, 50, 75, 100]} tickFormatter={(v) => `${v}%`} width={40} />
              <Tooltip {...tooltip} labelFormatter={(v) => `Top ${v}% of senders`} formatter={(v, n) => [`${fmtPct(Number(v), 0)} of payments`, n === "equal" ? "If equal" : "Real"]} />
              <Area dataKey="equal" name="equal" type="monotone" stroke={COLORS.rule} strokeWidth={1.5} strokeDasharray="6 4" fill="none" isAnimationActive={false} />
              <Area dataKey="y" name="real" type="monotone" stroke={COLORS.data} strokeWidth={2.5} fill={COLORS.data} fillOpacity={0.18} isAnimationActive={false}
                dot={{ r: 4, fill: COLORS.data, stroke: "#fff", strokeWidth: 2 }}>
                <LabelList dataKey="y" content={(props) => {
                  const { x, y, value, index } = props as { x: number; y: number; value: number; index: number };
                  return [0, 1, 3].includes(index) ? <text x={x} y={y - 10} textAnchor="middle" fontSize={11.5} fontWeight={700} fill="#333d3e">{fmtPct(value, 0)}</text> : null;
                }} />
              </Area>
            </AreaChart>
          </ResponsiveContainer>
        </ChartCard>
        <ChartCard rules={["A4"]} title="The smallest businesses carry 6× more CEO-scam risk per payment" howToRead="Scams per 100,000 payments, companies from least to most active.">
          <Legend items={[{ label: "CEO scam", color: TYPE_COLORS["CEO scam"], shape: "line" }, { label: "Invoice fraud", color: TYPE_COLORS["Invoice fraud"], shape: "line" }]} />
          <ResponsiveContainer width="100%" height={250}>
            <LineChart data={sc.ceoByActivity} margin={{ top: 20, right: 20, bottom: 14 }}>
              <CartesianGrid {...grid} />
              <XAxis dataKey="typicalPayments" {...axis} tickFormatter={(v) => fmtCompact(Number(v), 0)}
                label={{ value: "typical payments per company in the quarter (least → most active)", position: "insideBottom", offset: -8, fontSize: 11, fill: COLORS.inkMuted }} />
              <YAxis {...axis} width={36} />
              <Tooltip {...tooltip} labelFormatter={(v) => `Companies with about ${fmtInt(Number(v))} payments`} formatter={(v) => `${Number(v).toFixed(1)} per 100,000 payments`} />
              <Line dataKey="ceo" name="CEO scam" stroke={TYPE_COLORS["CEO scam"]} strokeWidth={2.5} dot={{ r: 4, fill: TYPE_COLORS["CEO scam"], stroke: "#fff", strokeWidth: 1.5 }} isAnimationActive={false}>
                <LabelList dataKey="ceo" content={(props) => {
                  const { x, y, value, index } = props as { x: number; y: number; value: number; index: number };
                  return index === 0 || index === sc.ceoByActivity.length - 1 ? <text x={x + (index === 0 ? 8 : -4)} y={y - 10} textAnchor={index === 0 ? "start" : "end"} fontSize={11.5} fontWeight={700} fill="#333d3e">{value.toFixed(0)}</text> : null;
                }} />
              </Line>
              <Line dataKey="invoice" name="Invoice fraud" stroke={TYPE_COLORS["Invoice fraud"]} strokeWidth={2} dot={false} isAnimationActive={false} />
            </LineChart>
          </ResponsiveContainer>
        </ChartCard>
        <ChartCard wide rules={["A3"]} title="One receiver, four ways of writing the same name and address" howToRead="Four payments to one receiver: same person, new layout.">
          <div className={styles.layouts}>
            {LAYOUTS.map((l) => <code key={l} className={styles.layout}>{l}</code>)}
          </div>
          <p className={styles.note}>Example of letter-by-letter conversion: the Japanese surname 田中 (Tanaka) is written <strong>TIAN ZHONG</strong>, its Chinese reading, a typical sign of an automatic transliteration tool.</p>
        </ChartCard>
      </ChartGrid>
      <Callout>
        <p>Senders come from a fixed list; most receivers are invented on the spot. Mules come from the same list (see Mule Network).</p>
      </Callout>
      <Callout title="Tools and code">
        <p>Python 3 (pandas, NumPy, PyArrow/Parquet, SciPy, scikit-learn) in 4 Jupyter notebooks and 6 Python scripts (analysis/export_*.py, ml_insights.py); dashboard and slides built in React with Recharts and D3-geo. An AI assistant helped with coding; every rule was checked against the data.</p>
      </Callout>
    </>
  );
}
