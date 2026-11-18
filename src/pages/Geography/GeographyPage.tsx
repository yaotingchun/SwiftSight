import { CartesianGrid, ComposedChart, LabelList, Line, ResponsiveContainer, Scatter, Tooltip, XAxis, YAxis } from "recharts";
import { DotPlot } from "../../components/charts/DotPlot";
import { axis, grid, ruleLine, tooltip } from "../../components/charts/chartTheme";
import { Callout, ChartCard, ChartGrid, DataTable, KpiStrip, Legend, Loading, PageHeader, RuleList, Sources, SOURCES } from "../../components/ui";
import { COLORS, TYPE_COLORS } from "../../lib/colors";
import { fmtCompact, fmtInt, fmtPct, fmtTimes } from "../../lib/format";
import { useData } from "../../lib/useData";
import styles from "./GeographyPage.module.css";

interface GeoData {
  volumeModel: { code: string; name: string; actual: number; predicted: number; label: boolean }[];
  volumeFit: { popExp: number; gdpExp: number; r2: number };
  outliers: { name: string; code: string; ratio: number }[];
  independence: { code: string; receiveShare: number; domestic: number }[];
  independenceCorr: number;
  corridors: { corridor: string; ratio: number; payments: number }[];
  corridorSpread: { median: number; p5: number; p95: number; n: number };
  homePull: { observed: number; chance: number; ratio: number };
  domesticRisk: { type: string; domestic: number; crossBorder: number }[];
  domesticShare: number;
  cities: { country: string; letter: string; city: string; banks: number }[];
  kpis: { banks: number; countries: number; allTestCodes: boolean; top10Share: number; isleOfMan: number; iran: number };
}

/** Rich-country labels that sit on top of each other next to the USA. */
const CROWDED = new Set(["CH", "GB", "SG", "CN"]);

export function GeographyPage() {
  const { data, error } = useData<GeoData>("geo");
  if (!data) return <Loading error={error} />;
  const k = data.kpis, f = data.volumeFit;
  const vm = [...data.volumeModel].sort((a, b) => a.predicted - b.predicted);
  const dRisk = (t: string) => data.domesticRisk.find((d) => d.type === t)!;
  return (
    <>
      <PageHeader eyebrow="Payment features · ORDERING_BIC8 / BENEFICIARY_BIC8" title="Banks & Countries"
        takeaway="Bank codes are built from real ones, volume follows population and wealth, and destinations ignore the sender: no trade routes." />
      <KpiStrip items={[
        { value: fmtInt(k.banks), label: "banks", note: `in ${k.countries} countries` },
        { value: "100%", label: "of bank codes are 'test' codes", note: "every code ends in 0" },
        { value: fmtPct(f.r2 * 100, 0), label: "of country volume explained", note: "by population and income per person" },
        { value: fmtTimes(k.isleOfMan, 0), label: "Isle of Man volume vs its size", note: `Iran: only ${fmtTimes(k.iran, 2)} of what its size predicts` },
      ]} />
      <RuleList rules={[
        { id: "G1", confidence: "Strong", title: "Bank codes = bank number + country + real city letter + '0'", detail: "Bank number, country, real city letter, then '0'.", evidence: "All 229 countries use exactly one city letter (e.g. F = Frankfurt)" },
        { id: "G2", confidence: "Likely", limit: "Uses outside World Bank figures and explains about 70% of the differences between countries, not all.", title: "A country's payment volume follows its population and wealth", detail: `Roughly: volume grows with the square root of population times income per person (powers ${f.popExp.toFixed(2)} and ${f.gdpExp.toFixed(2)}).`, evidence: `Explains ${fmtPct(f.r2 * 100, 0)} of the differences between countries` },
        { id: "G3", confidence: "Strong", title: "Financial centres stand out; Iran is cut off", detail: "Financial centres handle far more than their size; Iran far less.", evidence: `Isle of Man ${fmtTimes(k.isleOfMan, 0)}, Iran ${fmtTimes(k.iran, 2)}` },
        { id: "G4", confidence: "Strong", limit: "Domestic payments are the exception: senders pick their own country 1.27× more often than chance.", title: "Cross-border payments ignore where they come from: no trade routes", detail: `Once a payment leaves its country, the destination does not depend on the sender's country. The only pull is a mild one to stay at home (${fmtTimes(data.homePull.ratio, 1)} chance).`, evidence: `${data.corridorSpread.n} corridors between the 15 busiest countries: typically ${fmtTimes(data.corridorSpread.median, 2)} chance` },
        { id: "G5", confidence: "Strong", title: "Scams are cross-border by design; mistakes are not", detail: "Scams almost never stay inside one country; typos and duplicates do.", evidence: `CEO scams: ${dRisk("CEO scam").domestic.toFixed(1)} per 100,000 domestic payments vs ${dRisk("CEO scam").crossBorder.toFixed(1)} cross-border; typos ${dRisk("Fat finger").domestic.toFixed(0)} vs ${dRisk("Fat finger").crossBorder.toFixed(0)}` },
      ]} />
      <ChartGrid>
        <ChartCard rules={["G1"]} title="Every bank code follows one pattern: number, country, city letter, '0'" howToRead="Example code 0175DEF0.">
          <div className={styles.anatomy}>
            <div className={styles.part}><span className={styles.code}>0175</span><span className={styles.cap}>bank number<br />(counted per country)</span></div>
            <div className={styles.part}><span className={styles.code}>DE</span><span className={styles.cap}>country</span></div>
            <div className={styles.part}><span className={`${styles.code} ${styles.hl}`}>F</span><span className={styles.cap}>city letter<br />(F = Frankfurt)</span></div>
            <div className={styles.part}><span className={`${styles.code} ${styles.hl}`}>0</span><span className={styles.cap}>"test code"<br />marker</span></div>
          </div>
          <DataTable rows={data.cities.slice(0, 5)} columns={[
            { key: "country", label: "Country" }, { key: "letter", label: "City letter" }, { key: "city", label: "Real financial centre" },
            { key: "banks", label: "Banks", align: "right", render: (r) => fmtInt(r.banks) }]} />
        </ChartCard>
        <ChartCard rules={["G2", "G3"]} title="Population and wealth predict how busy each country is" howToRead="One dot per country; dashed = what population and wealth predict.">
          <Legend items={[{ label: "Country", color: COLORS.data, shape: "dot" }, { label: "Rule prediction", color: COLORS.rule, shape: "dash" }]} />
          <ResponsiveContainer width="100%" height={300}>
            <ComposedChart data={vm} margin={{ top: 10, right: 20, bottom: 12 }}>
              <CartesianGrid {...grid} vertical />
              <XAxis dataKey="predicted" type="number" scale="log" domain={[50, 2e6]} ticks={[100, 1e3, 1e4, 1e5, 1e6]} tickFormatter={(v) => fmtCompact(v)} {...axis} height={42} label={{ value: "payments predicted by population and wealth", position: "insideBottom", offset: 0, fontSize: 11, fill: "#698287" }} />
              <YAxis type="number" scale="log" domain={[50, 2e6]} ticks={[100, 1e3, 1e4, 1e5, 1e6]} tickFormatter={(v) => fmtCompact(v)} {...axis} width={44} />
              <Tooltip {...tooltip} formatter={(v) => fmtInt(Number(v))} labelFormatter={() => ""} />
              <Scatter dataKey="actual" name="Actual payments" fill={COLORS.data} fillOpacity={0.65}>
                <LabelList dataKey="code" content={(p) => {
                  const { x, y, index } = p as { x: number; y: number; index: number };
                  return vm[index]?.label && !CROWDED.has(vm[index].code) ? <text x={x + 6} y={y - 4} fontSize={10} fill="#333d3e">{vm[index].code}</text> : null;
                }} />
              </Scatter>
              <Line dataKey="predicted" name="Rule" {...ruleLine} />
            </ComposedChart>
          </ResponsiveContainer>
        </ChartCard>
        <ChartCard wide rules={["G4"]} title="Famous real-world corridors get no extra traffic" howToRead={`Payments vs pure chance (1×). Shaded: 90% of all ${data.corridorSpread.n} corridors between the 15 busiest countries.`}>
          <DotPlot rows={data.corridors.map((c) => ({ label: c.corridor, value: c.ratio }))} domain={[0, 2]} ticks={[0, 0.5, 1, 1.5, 2]} tickFormat={(v) => `${v}×`}
            format={(v) => fmtTimes(v, 1)} band={{ from: data.corridorSpread.p5, to: data.corridorSpread.p95, label: "normal spread" }}
            references={[{ value: 1, label: "chance" }]} labelWidth={150} rowHeight={28} />
        </ChartCard>
        <ChartCard wide rules={["G5"]} title="Domestic payments are almost never scams" howToRead={`Anomalies per 100,000 payments: open = domestic (${fmtPct(data.domesticShare, 0)} of all), filled = cross-border.`}>
          <DotPlot rows={data.domesticRisk.map((d) => ({ label: d.type, from: d.domestic, value: d.crossBorder, color: TYPE_COLORS[d.type], valueLabel: `${d.domestic.toFixed(1)} → ${d.crossBorder.toFixed(1)}` }))}
            domain={[0, 30]} ticks={[0, 10, 20, 30]} format={(v) => v.toFixed(1)} fromLabel="Domestic" toLabel="Cross-border" labelWidth={130} rowHeight={30} width={900} />
        </ChartCard>
      </ChartGrid>
      <Callout>
        <p>Countries behave mechanically, so "top corridors" mean nothing here. The country signal that matters is on Scams: scam money goes to poorer countries.</p>
      </Callout>
      <Sources items={[SOURCES.wbPop, SOURCES.wbGdp]} use="population and income per person, used only to explain volumes." />
    </>
  );
}
