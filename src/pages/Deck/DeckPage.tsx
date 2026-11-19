import { ArrowLeft, Printer } from "lucide-react";
import { useLayoutEffect, useRef, useState, type ReactNode } from "react";
import { Link } from "react-router-dom";
import { Bar, BarChart, CartesianGrid, ComposedChart, LabelList, Line, LineChart, ReferenceLine, ResponsiveContainer, Scatter, ScatterChart, Tooltip, XAxis, YAxis } from "recharts";
import { DotPlot } from "../../components/charts/DotPlot";
import { MeterList } from "../../components/charts/MeterList";
import { SegmentedBar } from "../../components/charts/SegmentedBar";
import { RingGraph, type RingEdge, type RingNode } from "../../components/charts/RingGraph";
import { WorldMap, type MapBin } from "../../components/charts/WorldMap";
import { axis, grid, ruleLine, tooltip } from "../../components/charts/chartTheme";
import { Legend, Loading } from "../../components/ui";
import { COLORS, SERIES, TYPE_COLORS } from "../../lib/colors";
import { fmtCompact, fmtInt, fmtPct, fmtTimes, fmtUsd } from "../../lib/format";
import { SOURCES } from "../../lib/sources";
import { useData } from "../../lib/useData";
import swiftLogo from "../../assets/swift-logo-full.png";
import styles from "./DeckPage.module.css";

/* ------------------------------------------------------------------ data the slide charts read */
interface DeckData {
  goals: { launchMarkets: { name: string; lift: number }[]; speed: { curve: { minutes: number; all: number; b2: number; b5: number }[] }; address: Record<"receiver" | "sender", { label: string; share: number }[]> };
  time: { curves: { country: string; utc: number[]; local: number[] }[] };
  correspondent: { concentration: { currency: string; top1: number; top1Bank: string; top5: number }[] };
  accounts: { concentration: { topShare: number; paymentShare: number }[] };
  currency: { byLabel: { type: string; share: number }[]; fxIndex: Record<string, number | string>[] };
  values: { hist: Record<string, number>[]; fits: Record<string, { name: string; median: number }>; gdp: { code: string; gdp: number; times: number; fit: number }[] };
  geo: { volumeModel: { code: string; actual: number; predicted: number; label: boolean }[]; corridors: { corridor: string; ratio: number }[]; domesticRisk: { type: string; domestic: number; crossBorder: number }[] };
  routing: { length: { banks: number; observed: number; rule: number }[]; delayHist: { seconds: number; banks: number }[]; bankScatter: { bank: string; sizeShare: number; midShare: number; hub: boolean; label: string | null }[]; jurisdiction: { currency: string; paidIn: number; otherCurrency: number }[] };
  risk: { newRoute: { rows: { type: string; share: number }[] }; world: { code: string; name: string; lift: number; scams: number }[] };
  settlement: { gross: number; bilateral: number; multilateral: number; liquidityNeed: number; outflow: number };
  scams: { poverty: { code: string; gdp: number; lift: number; fit: number }[]; dna: Record<string, string | number>[]; ceoByActivity: { typicalPayments: number; ceo: number; invoice: number }[]; fatfVsIncome: { income: string; listed: number; unlisted: number }[] };
  errors: { shiftMoney: { k: number; paymentShare: number; moneyShare: number }[]; dupSizes: { copies: number; clusters: number }[] };
  network: { ring: { nodes: RingNode[]; edges: RingEdge[]; victims: number; mules: number }; kpis: { muleInList: number; receiverInList: number }; watchlist: { curve: { traffic: number; scams: number }[] } };
  cost: { loss: { bps: number; countries: { name: string; bps: number }[] }; conversions: { byMiddle: { middle: string; needed: number; extra: number }[] }; typoRisk: { before: TypoYear; after: TypoYear; scamPerYear: number } };
  action: { inflight: Record<string, number>[]; romanceStop: { stopAt: number; saved: number }[] };
  detection: { rules: { anomaly: string; rule: string; caught: number; money: number }[]; evidence: { type: string; ownBank: number; network: number }[] };
}
interface TypoYear { expected: number; p999: number; largest: number }
/** Loads every data file the slides read; the deck renders once all have arrived. */
function useDeckData(): { data: DeckData | null; error: string | null } {
  const goals = useData<DeckData["goals"]>("goals");
  const time = useData<DeckData["time"]>("time");
  const currency = useData<DeckData["currency"]>("currency");
  const values = useData<DeckData["values"]>("values");
  const geo = useData<DeckData["geo"]>("geo");
  const routing = useData<DeckData["routing"]>("routing");
  const risk = useData<DeckData["risk"]>("risk");
  const settlement = useData<DeckData["settlement"]>("settlement");
  const scams = useData<DeckData["scams"]>("scams");
  const errors = useData<DeckData["errors"]>("errors");
  const network = useData<DeckData["network"]>("network");
  const cost = useData<DeckData["cost"]>("cost");
  const detection = useData<DeckData["detection"]>("detection");
  const action = useData<DeckData["action"]>("action");
  const accounts = useData<DeckData["accounts"]>("accounts");
  const correspondent = useData<DeckData["correspondent"]>("correspondent");
  const all = [goals, time, currency, values, geo, routing, risk, settlement, scams, errors, network, cost, detection, action, accounts, correspondent];
  const error = all.find((l) => l.error)?.error ?? null;
  if (!goals.data || !time.data || !currency.data || !values.data || !geo.data || !routing.data || !risk.data || !settlement.data
    || !scams.data || !errors.data || !network.data || !cost.data || !detection.data || !action.data || !accounts.data || !correspondent.data) return { data: null, error };
  return {
    data: { goals: goals.data, time: time.data, currency: currency.data, values: values.data, geo: geo.data, routing: routing.data, risk: risk.data,
      settlement: settlement.data, scams: scams.data, errors: errors.data, network: network.data, cost: cost.data, detection: detection.data, action: action.data, accounts: accounts.data, correspondent: correspondent.data },
    error,
  };
}

/* ------------------------------------------------------------------ slide building blocks */
type Conf = "Exact" | "Strong" | "Likely";
interface SlideRule { id: string; text: string; conf: Conf }

function Frame({ children }: { children: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  const [scale, setScale] = useState(1);
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    const fit = () => setScale(Math.min(1, el.clientWidth / 1536));
    fit();
    const ro = new ResizeObserver(fit);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  return (
    <div ref={ref} className={styles.frame} style={{ height: 864 * scale }}>
      <div className={styles.scaler} style={{ transform: `scale(${scale})` }}>{children}</div>
    </div>
  );
}

interface TabSlideProps {
  no: number;
  eyebrow: string;
  title: string;
  rules: SlideRule[];
  how: string;
  meaning: string;
  chartTitle: string;
  chartNote: string;
  page: number;
  chart: ReactNode;
  /** Short extra findings, shown as bullet points. */
  insights: string[];
  /** A second chart that backs up the claim; `split` sets the column widths. */
  second?: ChartSpec;
  split?: string;
  /** Stack the two charts instead of placing them side by side. */
  stack?: boolean;
  /** Show the second chart first. */
  flip?: boolean;
  /** A third chart, full width under the other two. */
  third?: ChartSpec;
}

interface ChartSpec { title: string; note: string; chart: ReactNode }

function Panel({ title, note, chart, small }: ChartSpec & { small?: boolean }) {
  return (
    <div className={`${styles.panel} ${small ? styles.panelSmall : ""}`}>
      <h3 className={styles.panelTitle}>{title}</h3>
      <p className={styles.panelNote}>{note}</p>
      <div className={small ? styles.chartSmall : styles.chart}>{chart}</div>
    </div>
  );
}

function Foot({ no, page }: { no: number; page?: number }) {
  return (
    <div className={styles.foot}>
      <span>SwiftSight · Swift × UMDAC Datathon 2026</span>
      <span>{page ? `Full detail: dashboard page ${page}` : ""}</span>
      <span>{no} / {TOTAL}</span>
    </div>
  );
}

function TabSlide({ no, eyebrow, title, rules, how, meaning, chartTitle, chartNote, page, chart, insights, second, split, stack, flip, third }: TabSlideProps) {
  return (
    <Frame>
      <section className={styles.slide}>
        <div className={styles.head}><span className={styles.eyebrow}>{eyebrow}</span></div>
        <img src={swiftLogo} alt="Swift" className={styles.logo} />
        <h2 className={styles.title}>{title}</h2>
        <div className={styles.body}>
          <div className={styles.left}>
            <ul className={styles.rules}>
              {rules.map((r) => (
                <li key={r.id} className={styles.rule}>
                  <span className={styles.ruleId}>{r.id}</span>
                  <span className={styles.ruleText}>{r.text}</span>
                  <span className={styles.conf} data-level={r.conf}>{r.conf}</span>
                </li>
              ))}
            </ul>
            <div className={`${styles.box} ${styles.how}`}><strong>How we found it</strong>{how}</div>
            <div className={styles.insights}>
              <strong>Key insights</strong>
              <ul>{insights.map((x) => <li key={x}>{x}</li>)}</ul>
            </div>
            <div className={`${styles.box} ${styles.meaning}`}><strong>What it means in the real world</strong>{meaning}</div>
          </div>
          {second && third ? (
            <div className={styles.pair} style={{ gridTemplateRows: "minmax(0, 1fr) auto" }}>
              <div className={styles.pair} style={{ gridTemplateColumns: split ?? "1fr 1fr" }}>
                <Panel small title={chartTitle} note={chartNote} chart={chart} />
                <Panel small {...second} />
              </div>
              <Panel small {...third} />
            </div>
          ) : second ? (
            <div className={styles.pair} style={stack ? { gridTemplateRows: "auto minmax(0, 1fr)" } : { gridTemplateColumns: split ?? "1fr 1fr" }}>
              {flip && <Panel small {...second} />}
              <Panel small title={chartTitle} note={chartNote} chart={chart} />
              {!flip && <Panel small {...second} />}
            </div>
          ) : (
            <Panel title={chartTitle} note={chartNote} chart={chart} />
          )}
        </div>
        <Foot no={no} page={page} />
      </section>
    </Frame>
  );
}

function PlainSlide({ no, eyebrow, title, children }: { no: number; eyebrow: string; title: string; children: ReactNode }) {
  return (
    <Frame>
      <section className={styles.slide}>
        <div className={styles.head}><span className={styles.eyebrow}>{eyebrow}</span></div>
        <img src={swiftLogo} alt="Swift" className={styles.logo} />
        <h2 className={styles.title}>{title}</h2>
        <div className={styles.plain}>{children}</div>
        <Foot no={no} />
      </section>
    </Frame>
  );
}

const TOTAL = 20;
const COUNTRY = { US: "USA", GB: "UK", DE: "Germany", IN: "India", CN: "China", JP: "Japan", AU: "Australia", BR: "Brazil" } as Record<string, string>;
const COUNTRY_COLORS = ["#2a78d6", "#eb6834", "#1baf7a", "#eda100", "#e87ba4", "#6250d6", "#27455c", "#8a5a00"];
const ADDRESS_COLORS: Record<string, [string, boolean]> = {
  "Town and country": [COLORS.data, true],
  "Country, no town": ["#f5b083", false],
  "Address, no country": ["#eb6834", true],
  "Name only": ["#9a3a10", true],
};
const FLOWS = ["CC", "CB", "BC", "BB"];
/** Every outside source cited in the deck (APA, with links as rule 2.5 asks). */
const REFS = [SOURCES.fsb, SOURCES.swiftRetail, SOURCES.swiftFraud, SOURCES.swiftAddress, SOURCES.wbGdp, SOURCES.wbPop, SOURCES.wbIncome, SOURCES.fatfGrey, SOURCES.fatfBlack, SOURCES.ofac, SOURCES.psrApp];
const CORR_CITY: Record<string, string> = { "0033US30": "New York", "0085BEB0": "Brussels", "0004IMD0": "Isle of Man", "0309CHZ0": "Zurich", "0047JPJ0": "Tokyo" };
const POVERTY_LABELS: Record<string, string> = { MG: "Madagascar", EG: "Egypt", CN: "China", GB: "UK", US: "USA" };
const FX_LINES = [["EUR", "#01a990"], ["GBP", "#27455c"], ["JPY", "#eda100"], ["HKD", "#eb6834"]] as const;
const MAP_BINS: MapBin[] = [
  { label: "Less than its share", from: 1e-9, color: "#fbe3d3" },
  { label: "1–10×", from: 1, color: "#f5b083" },
  { label: "10–100×", from: 10, color: "#eb6834" },
  { label: "100× or more", from: 100, color: "#9a3a10" },
];
const shortName = (n: string) => n.replace(/,.*$/, "");
const FP_KEYS = ["Normal", "Romance scam", "CEO scam", "Invoice fraud"] as const;
const fpColor = (k: string) => (k === "Normal" ? COLORS.muted : TYPE_COLORS[k]);
const minutesTick = (v: number) => (v >= 60 ? `${v / 60} h` : v < 1 ? "30 s" : `${v} min`);
const slip = (k: number) => (k === 0 ? "same" : `${k < 0 ? "÷" : "×"}${["", "10", "100", "1K", "10K", "100K", "1M", "10M"][Math.abs(k)]}`);

/* ------------------------------------------------------------------ the deck */
export function DeckPage() {
  const { data: d, error } = useDeckData();
  if (!d) return <Loading error={error} />;

  const hours = (field: "utc" | "local") =>
    Array.from({ length: 24 }, (_, h) => Object.fromEntries([["hour", h], ...d.time.curves.map((c) => [c.country, c[field][h]])]));
  const hourLines = (field: "utc" | "local", height: number) => (
    <ResponsiveContainer width="100%" height={height}>
      <LineChart data={hours(field)} margin={{ right: 8, top: 6 }}>
        <CartesianGrid {...grid} />
        <XAxis dataKey="hour" {...axis} ticks={[0, 6, 12, 18, 23]} tickFormatter={(h) => `${h}:00`} />
        <YAxis {...axis} width={34} tickFormatter={(v) => `${v}%`} />
        {d.time.curves.map((c, i) => <Line key={c.country} dataKey={c.country} stroke={COUNTRY_COLORS[i % 8]} strokeWidth={1.8} dot={false} isAnimationActive={false} />)}
      </LineChart>
    </ResponsiveContainer>
  );
  const topSenders = d.accounts.concentration.filter((c) => c.topShare < 100).map((c) => ({ label: `Top ${c.topShare}%`, share: c.paymentShare }));
  const volume = [...d.geo.volumeModel].sort((a, b) => a.predicted - b.predicted);
  const pov = [...d.scams.poverty].sort((a, b) => a.gdp - b.gdp);
  const bankPts = d.routing.bankScatter.map((b) => ({ ...b, ratio: b.midShare / b.sizeShare }));
  const plainBanks = bankPts.filter((b) => !b.hub);
  const hubPts = bankPts.filter((b) => b.hub).sort((a, b) => a.sizeShare - b.sizeShare);
  const namedHubs = [...hubPts].sort((a, b) => b.ratio - a.ratio).slice(0, 3).map((h) => h.bank);
  const hubOrder = hubPts.filter((h) => namedHubs.includes(h.bank)).map((h) => h.bank);
  const sizes = bankPts.map((b) => b.sizeShare);
  const sx0 = 10 ** Math.floor(Math.log10(Math.min(...sizes))), sx1 = 10 ** Math.ceil(Math.log10(Math.max(...sizes)));
  const sizeTicks = Array.from({ length: Math.round(Math.log10(sx1 / sx0)) + 1 }, (_, i) => Number((sx0 * 10 ** i).toPrecision(1)));
  const tr = d.cost.typoRisk;
  const markets = [...d.goals.launchMarkets].sort((a, b) => b.lift - a.lift);
  const gdp = [...d.values.gdp].sort((a, b) => a.gdp - b.gdp);
  const routeLen = d.routing.length.filter((x) => x.banks <= 8);
  const normalRoute = d.risk.newRoute.rows.find((r) => r.type === "Normal")!.share;
  const s = d.settlement;
  const pct = (v: number) => (v / s.gross) * 100;
  const mirror = [...d.errors.shiftMoney].sort((a, b) => a.k - b.k).map((m) => ({ slip: slip(m.k), count: m.paymentShare, money: -m.moneyShare }));
  const mapValues = Object.fromEntries(d.risk.world.map((c) => [c.code, { value: c.scams > 0 ? c.lift : 0, name: shortName(c.name), note: c.scams > 0 ? `${fmtTimes(c.lift, 1)} its share` : "no scam payments" }]));
  const rule = (a: string, contains: string) => d.detection.rules.find((r) => r.anomaly === a && r.rule.includes(contains))!;
  const ev = (t: string) => d.detection.evidence.find((e) => e.type === t)!;
  const catchRows = [
    { label: "Duplicate (copy check)", from: rule("Duplicate", "copied").caught, value: rule("Duplicate", "copied").caught, color: TYPE_COLORS.Duplicate },
    { label: "Romance (repeat check)", from: rule("Romance scam", "Copied").caught, value: rule("Romance scam", "Copied").caught, color: TYPE_COLORS["Romance scam"] },
    { label: "Fat finger (money)", from: rule("Fat finger", "10,000").money, value: rule("Fat finger", "10,000").money, color: TYPE_COLORS["Fat finger"] },
    { label: "CEO scam", from: ev("CEO scam").ownBank, value: ev("CEO scam").network, color: TYPE_COLORS["CEO scam"] },
    { label: "Invoice fraud", from: ev("Invoice fraud").ownBank, value: ev("Invoice fraud").network, color: TYPE_COLORS["Invoice fraud"] },
  ];

  const fingerprint = ([["Paid in the receiver's own currency", "Receiver's currency"], ["'Covered' route", "'Covered' route"], ["Receiving bank in the route was swapped", "Noisy receiving bank"]] as const).map(([key, label]) => {
    const row = d.scams.dna.find((x) => String(x.trait).startsWith(key))!;
    return { trait: label, ...Object.fromEntries(FP_KEYS.map((k) => [k, Number(row[k])])) };
  });
  const watchCurve = d.network.watchlist.curve.filter((c) => c.traffic > 0).map((c) => ({ ...c, random: c.traffic }));

  return (
    <div className={styles.deck}>
      {/* Page size lives here, not in a global stylesheet, so it cannot clash with the A3 report. */}
      <style>{"@page { size: 16in 9in; margin: 0; }"}</style>
      <div className={styles.toolbar}>
        <Link to="/" className={styles.back}><ArrowLeft size={16} aria-hidden /> Back to dashboard</Link>
        <div className={styles.toolbarText}>
          <strong>SwiftSight slide deck · {TOTAL} slides (16:9)</strong>
          <span>In the print window choose "Save as PDF" and tick "Background graphics".</span>
        </div>
        <button type="button" className={styles.print} onClick={() => window.print()}><Printer size={16} aria-hidden /> Save as PDF</button>
      </div>

      {/* 1 · cover */}
      <Frame>
        <section className={`${styles.slide} ${styles.cover}`} style={{ backgroundImage: "url(/deck/cover.png)" }} aria-label="Cover" />
      </Frame>

      {/* 2 · methodology: question, headline, data preparation */}
      <PlainSlide no={2} eyebrow="Methodology 1 of 3 · the question and the data" title="We set out to rebuild how 10 million payments were made">
        <div className={styles.banner}>
          <strong>Our headline:</strong> the data follows a small set of exact rules, and they point to one place to stop fraud: <strong>the receiving side</strong>, where 1,068 mule accounts (0.04% of 2.6 million receivers) collect all scam money.
        </div>
        <div className={styles.cards} style={{ gridTemplateColumns: "repeat(5, minmax(0, 1fr))", flex: 1 }}>
          {[
            ["10 million rows", "Too big for a spreadsheet: converted once to a fast format. Every result uses all rows."],
            ["Labels", "Blank means \"Normal\". ACCOUNT_ REPLACEMENT_SCAM is called \"invoice fraud\" here."],
            ["Noisy route ends", "5% of routes show a wrong end bank, so we trusted the bank columns."],
            ["Typos skew totals", "1,940 typos move 18% of all money, so they stay out of \"normal\" baselines."],
            ["Country facts", "Income and population are not in the data: cited World Bank figures only explain."],
          ].map(([t, x], i) => (
            <div key={t} className={styles.card}><span className={styles.cardNum}>{i + 1}</span><p className={styles.cardTitle}>{t}</p><p className={styles.cardText}>{x}</p></div>
          ))}
        </div>
        <div className={styles.columns} style={{ gridTemplateColumns: "1fr 1fr", marginTop: 22 }}>
          <div className={`${styles.box} ${styles.meaning}`}>
            <strong>Why it matters</strong>Each check was decided before the analysis, so no finding comes from a data error. Outside figures explain patterns but are never treated as payment data.
          </div>
          <div className={`${styles.box} ${styles.how}`}>
            <strong>Tools and code</strong>Python 3 (pandas, NumPy, PyArrow, SciPy, scikit-learn): 4 notebooks and 6 scripts. Dashboard and slides: React, Recharts, D3. An AI assistant helped with code; every rule was checked on the data.
          </div>
        </div>
      </PlainSlide>

      {/* 3 · methodology: the process */}
      <PlainSlide no={3} eyebrow="Methodology 2 of 3 · how we found each rule" title="Every column went through the same four steps">
        <div className={styles.flow} style={{ gridTemplateColumns: "repeat(4, 1fr)", flex: 1 }}>
          {[
            ["Look", "Explore each column and how it moves with the others."],
            ["Guess the rule", "Write a simple rule, e.g. \"each extra bank on a route is 3× less likely\"."],
            ["Test on the data", "Compare the rule's prediction with all 10 million payments."],
            ["Rule out alternatives", "Compare like with like (e.g. within income groups) and test on later weeks."],
          ].map(([t, x], i) => (
            <div key={t} className={styles.step}><span className={styles.cardNum}>{i + 1}</span><p className={styles.cardTitle}>{t}</p><p className={styles.cardText}>{x}</p></div>
          ))}
        </div>
        <div className={styles.columns} style={{ gridTemplateColumns: "1fr 1fr", marginTop: 22 }}>
          <div className={styles.card}>
            <p className={styles.cardTitle}>We say how sure we are about every rule</p>
            <div className={styles.confKey}>
              <span><span className={styles.conf} data-level="Exact">Exact</span>true on every record tested<em>e.g. duplicates are exact copies within 2 hours</em></span>
              <span><span className={styles.conf} data-level="Strong">Strong</span>clear and measured<em>e.g. 63% of payments go direct</em></span>
              <span><span className={styles.conf} data-level="Likely">Likely</span>fits the data, but the cause is less certain<em>e.g. 10× richer country, 10× bigger payments</em></span>
            </div>
          </div>
          <div className={styles.card}>
            <p className={styles.cardTitle}>Our first guesses that turned out wrong</p>
            <ul className={styles.list}>
              <li>Scams target FATF high-risk countries → <strong>no, poorer countries</strong></li>
              <li>"…" in routes hides banks → <strong>no, random decoration</strong></li>
              <li>Scam money is laundered onward → <strong>no, it stops at the mule</strong></li>
            </ul>
          </div>
        </div>
      </PlainSlide>

      {/* 4 · methodology: the build model */}
      <PlainSlide no={4} eyebrow="Methodology 3 of 3 · cause, not just correlation" title="Every payment is built in the same 6 steps, in this order">
        <div className={styles.flow} style={{ gridTemplateColumns: "repeat(6, 1fr)", flex: 1 }}>
          {[
            ["Pick the parties", "sender, receiver, currency and amount"],
            ["Draw the route", "middle banks chosen by size and currency"],
            ["Add noise", "5% of routes get a wrong first or last bank"],
            ["Insert scams", "the receiver is swapped for a mule"],
            ["Work out time & FX", "from the banks on the route"],
            ["Decorate", "add \"…\" to some routes"],
          ].map(([t, x], i) => (
            <div key={t} className={`${styles.step} ${i === 3 ? styles.stepHot : ""}`}><span className={styles.cardNum}>{i + 1}</span><p className={styles.cardTitle}>{t}</p><p className={styles.cardText}>{x}</p></div>
          ))}
        </div>
        <div className={styles.columns} style={{ gridTemplateColumns: "1fr 1fr", marginTop: 24 }}>
          <div className={`${styles.box} ${styles.how}`}>
            <strong>How we know the order</strong>
            Each step leaves traces on the later steps, never the earlier ones. Example: scams carry a currency that does not fit the receiver, because the mule is swapped in (step 4) after the currency was chosen (step 1).
          </div>
          <div className={`${styles.box} ${styles.meaning}`} style={{ marginTop: 0 }}>
            <strong>Why it matters</strong>
            One mechanism, the mule swap, explains why all three scam types share the same fingerprint. That is the causal model the case study asks for.
          </div>
        </div>
        <div className={styles.cards} style={{ gridTemplateColumns: "repeat(3, 1fr)", marginTop: 20 }}>
          {[
            ["Scams pay in the wrong currency", "Step 4 comes after step 1: the currency was chosen for the original receiver."],
            ["The receiving bank is never noisy", "Step 4 comes after step 3: the mule's bank replaces the noisy one."],
            ["\u201c\u2026\u201d changes nothing", "Step 6 comes last: time and currency changes ignore it."],
          ].map(([t, x]) => (
            <div key={t} className={styles.card}><p className={styles.cardTitle}>{t}</p><p className={styles.cardText}>{x}</p></div>
          ))}
        </div>
      </PlainSlide>

      {/* 5 · Accounts */}
      <TabSlide no={5} page={1} insights={["391K senders but 2.6M receivers: most receivers are paid only once", "Names stay the same per person; only the way they are written changes", "IBAN and national account formats share one list of 223 country blocks"]} eyebrow="Tab 1 · Accounts & Names" title="One hidden customer list, and small firms are scam targets"
        rules={[
          { id: "A1", text: "Every sender comes from one list of about 1M customers, sorted A to Z by country", conf: "Strong" },
          { id: "A2", text: "A few very large senders make most payments: the top 1% make 46%", conf: "Strong" },
          { id: "A4", text: "Small firms carry 6× more CEO-scam risk per payment than big ones", conf: "Strong" },
        ]}
        how="We decoded a hidden customer number inside every account number, and grouped companies by how active they are."
        meaning="Like a real bank's customer file, every sender is an onboarded customer, while most receivers are paid once. Scammers target companies, and small firms often have one person approving payments, so a fake CEO email works more often there."
        chartTitle="The smallest businesses carry 6× more CEO-scam risk" chartNote="Scams per 100,000 payments, companies from least to most active."
        chart={<><Legend items={[{ label: "CEO scam", color: TYPE_COLORS["CEO scam"], shape: "line" }, { label: "Invoice fraud", color: TYPE_COLORS["Invoice fraud"], shape: "line" }]} />
          <ResponsiveContainer width="100%" height={212}>
            <LineChart data={d.scams.ceoByActivity} margin={{ top: 20, right: 24, bottom: 18 }}>
              <CartesianGrid {...grid} />
              <XAxis dataKey="typicalPayments" {...axis} tickFormatter={(v) => fmtInt(Number(v))} label={{ value: "typical payments per company (least → most active)", position: "insideBottom", offset: -12, fontSize: 12, fill: COLORS.inkMuted }} />
              <YAxis {...axis} width={36} />
              <Line dataKey="ceo" stroke={TYPE_COLORS["CEO scam"]} strokeWidth={3} dot={{ r: 5, fill: TYPE_COLORS["CEO scam"] }} isAnimationActive={false} />
              <Line dataKey="invoice" stroke={TYPE_COLORS["Invoice fraud"]} strokeWidth={2.5} dot={false} isAnimationActive={false} />
            </LineChart>
          </ResponsiveContainer></>}
        stack
        flip
        second={{ title: "A few very large senders make most payments", note: "Share of all payments made by the busiest senders.",
          chart: <ResponsiveContainer width="100%" height={175}>
            <BarChart data={topSenders} margin={{ top: 22, right: 10 }}>
              <CartesianGrid {...grid} />
              <XAxis dataKey="label" {...axis} interval={0} />
              <YAxis {...axis} width={40} domain={[0, 100]} ticks={[0, 50, 100]} tickFormatter={(v) => `${v}%`} />
              <Bar dataKey="share" fill={COLORS.rule} radius={[4, 4, 0, 0]} isAnimationActive={false}>
                <LabelList dataKey="share" position="top" formatter={(v) => fmtPct(Number(v), 0)} style={{ fontSize: 13, fontWeight: 700, fill: "#333d3e" }} />
              </Bar>
            </BarChart>
          </ResponsiveContainer> }} />

      {/* 6 · Banks & Countries */}
      <TabSlide no={6} page={2} insights={["Senders choose their own country only 1.27× more often than chance", "Famous corridors such as USA → Mexico get no extra traffic: real trade routes are missing", "Typos and duplicates are as common at home as abroad; only scams cross borders"]} eyebrow="Tab 2 · Banks & Countries" title="Countries behave mechanically, and scams are cross-border"
        rules={[
          { id: "G2", text: "A country's payment volume follows its population and wealth (explains 71%)", conf: "Likely" },
          { id: "G3", text: "Financial centres stand out (Isle of Man 13× its size); Iran is cut off (0.1×)", conf: "Strong" },
          { id: "G5", text: "CEO scams are 6× more common cross-border than at home", conf: "Strong" },
        ]}
        how="We matched each country's volume to its population and wealth, and compared every route with what pure chance predicts."
        meaning="Bigger, richer countries simply send more, and real trade routes are missing. Mules sit abroad, so cross-border payments need the most checking."
        chartTitle="Population and wealth predict how busy each country is" chartNote="One dot per country; dashed = what population and wealth predict."
        chart={<ResponsiveContainer width="100%" height={175}>
          <ComposedChart data={volume} margin={{ top: 8, right: 20, bottom: 14 }}>
            <CartesianGrid {...grid} vertical />
            <XAxis dataKey="predicted" type="number" scale="log" domain={[50, 2e6]} ticks={[100, 1e3, 1e4, 1e5, 1e6]} tickFormatter={(v) => fmtCompact(v)} {...axis}
              label={{ value: "payments predicted", position: "insideBottom", offset: -10, fontSize: 11, fill: COLORS.inkMuted }} />
            <YAxis type="number" scale="log" domain={[50, 2e6]} ticks={[100, 1e4, 1e6]} tickFormatter={(v) => fmtCompact(v)} {...axis} width={44} />
            <Scatter dataKey="actual" fill={COLORS.data} fillOpacity={0.65} isAnimationActive={false} />
            <Line dataKey="predicted" {...ruleLine} isAnimationActive={false} />
          </ComposedChart>
        </ResponsiveContainer>}
        stack
        second={{ title: "Scams cross borders; mistakes do not", note: "Per 100,000 payments: open = domestic, filled = cross-border.",
          chart: <DotPlot rows={d.geo.domesticRisk.map((x) => ({ label: x.type, from: x.domestic, value: x.crossBorder, color: TYPE_COLORS[x.type], valueLabel: x.crossBorder.toFixed(0) }))}
            domain={[0, 30]} ticks={[0, 10, 20, 30]} format={(v) => v.toFixed(1)} fromLabel="Domestic" toLabel="Cross-border" labelWidth={110} rowHeight={36} width={760} /> }} />

      {/* 7 · Values */}
      <TabSlide no={7} page={3} insights={["All four payer groups have the same spread (±10×); only the centre moves", "Typos are left out: their amounts jump by whole powers of 10", "A fixed fee per middle bank swamps a small payment, not a large one"]} eyebrow="Tab 3 · Payment Values" title="Payment size = who pays whom × how rich the sender's country is"
        rules={[
          { id: "V1", text: "Each business involved makes a payment about 7× bigger (typical C2C $464, B2B $23K)", conf: "Strong" },
          { id: "V2", text: "A 10× richer country sends 10× bigger payments", conf: "Likely" },
          { id: "V3", text: "Small payments break the G20 3% cost limit 3.7× as often as large ones", conf: "Likely" },
        ]}
        how="We compared typical amounts across payer types and 148 countries, and priced every route with stated fees."
        meaning="Firms pay invoices and payroll while people send family support, so each business on a payment makes it bigger, and richer senders spend more. A flat fee per bank is a bigger share of a small remittance, so the G20 3% cost target is hardest there."
        chartTitle="Richer country, bigger payments" chartNote="One dot per sending country. Dashed = the rule: 10× richer, 10× bigger."
        chart={<ResponsiveContainer width="100%" height={228}>
          <ComposedChart data={gdp} margin={{ top: 10, right: 16, bottom: 18, left: 8 }}>
            <CartesianGrid {...grid} vertical />
            <XAxis dataKey="gdp" type="number" scale="log" domain={[500, 300000]} ticks={[1000, 10000, 100000]} tickFormatter={(v) => `$${fmtInt(v / 1000)}K`} {...axis}
              label={{ value: "sender country's income per person", position: "insideBottom", offset: -12, fontSize: 12, fill: COLORS.inkMuted }} />
            <YAxis type="number" scale="log" domain={[0.01, 20]} ticks={[0.01, 0.1, 1, 10]} tickFormatter={(v) => `${v}×`} {...axis} width={52}
              label={{ value: "typical payment vs world", angle: -90, position: "insideLeft", offset: 6, fontSize: 12, fill: COLORS.inkMuted, style: { textAnchor: "middle" } }} />
            <Scatter dataKey="times" fill={COLORS.data} fillOpacity={0.7} isAnimationActive={false} />
            <Line dataKey="fit" {...ruleLine} isAnimationActive={false} />
          </ComposedChart>
        </ResponsiveContainer>}
        stack
        flip
        second={{ title: "Each business on a payment makes it about 7× bigger", note: "Payment sizes as bell curves on a ×10 scale. Solid = data; dashed = the rule.",
          chart: <><Legend items={FLOWS.map((f, i) => ({ label: d.values.fits[f].name, color: SERIES[i], shape: "line" as const }))} />
            <ResponsiveContainer width="100%" height={160}>
              <ComposedChart data={d.values.hist} margin={{ top: 6, right: 14 }}>
                <CartesianGrid {...grid} />
                <XAxis dataKey="x" type="number" domain={[-1, 8]} ticks={[0, 2, 4, 6, 8]} tickFormatter={(x) => fmtUsd(10 ** x, 0)} {...axis} />
                <YAxis {...axis} width={20} tick={false} />
                {FLOWS.map((f, i) => <Line key={f} dataKey={f} stroke={SERIES[i]} strokeWidth={2.2} dot={false} isAnimationActive={false} />)}
                {FLOWS.map((f) => <Line key={f + "fit"} dataKey={`${f}_fit`} {...ruleLine} strokeWidth={1.2} isAnimationActive={false} />)}
              </ComposedChart>
            </ResponsiveContainer></> }} />

      {/* 8 · Currency */}
      <TabSlide no={8} page={4} insights={["Without the home currency: 40% use the receiver's, then euro (20%) and dollar (12%)", "The euro rose from $1.114 to $1.204; no single day moved more than 1.51%", "Rates are invented: the Hong Kong dollar, pegged in real life, drifts 10%"]} eyebrow="Tab 4 · Currencies & Exchange Rates" title="We rebuilt the hidden exchange rates, and found a scam trace"
        rules={[
          { id: "C1", text: "89% of payments use the sender's home currency", conf: "Strong" },
          { id: "C3", text: "Each currency has one rate per day, moving randomly by at most ±1.5%", conf: "Strong" },
          { id: "C5", text: "Scams use the receiver's currency only 4% of the time, vs 19% normally", conf: "Strong" },
        ]}
        how="The same odd dollar amount repeated hundreds of times in a day is a round euro amount. Dividing reveals that day's rate."
        meaning="People think in their home currency, so they pay round amounts in it. In a scam the payee is swapped after the currency is set, so the currency fits the intended receiver, not the mule: a free check on every payment."
        chartTitle="Scams almost never pay in the receiver's own currency" chartNote="Share of each payment type paid in the receiver's currency. Dashed = normal payments."
        chart={<DotPlot rows={d.currency.byLabel.map((b) => ({ label: b.type, value: b.share, color: TYPE_COLORS[b.type] }))} domain={[0, 25]} ticks={[0, 5, 10, 15, 20, 25]} format={(v) => fmtPct(v, 0)} stem={0}
          references={[{ value: d.currency.byLabel[0].share, label: "normal payments" }]} labelWidth={130} rowHeight={27} width={860} />}
        stack
        flip
        second={{ title: "The rebuilt rates wander at random, even pegged ones", note: "Each currency's daily rate vs 1 May (= 100). Dashed = the real Hong Kong dollar peg.",
          chart: <><Legend items={FX_LINES.map(([k, c]) => ({ label: k, color: c, shape: "line" as const }))} />
            <ResponsiveContainer width="100%" height={150}>
              <LineChart data={d.currency.fxIndex} margin={{ top: 6, right: 14 }}>
                <CartesianGrid {...grid} />
                <XAxis dataKey="date" {...axis} interval={14} />
                <YAxis {...axis} width={34} domain={[85, 115]} ticks={[90, 100, 110]} />
                <Line dataKey="hkdRealPeg" {...ruleLine} isAnimationActive={false} />
                {FX_LINES.map(([k, c]) => <Line key={k} dataKey={k} stroke={c} strokeWidth={2} dot={false} isAnimationActive={false} />)}
              </LineChart>
            </ResponsiveContainer></> }} />

      {/* 9 · Time */}
      <TabSlide no={9} page={5} insights={["Daily volume grew from about 111K to 151K payments, in weekly steps", "Australia fits UTC+11: clocks use January time, with no summer-time switch", "Scam rates stay flat week after week: no seasonal wave"]} eyebrow="Tab 5 · Time & Calendar" title="Payments keep office hours in every country"
        rules={[
          { id: "T1", text: "Every country follows the same daily curve, shifted to its own time zone", conf: "Strong" },
          { id: "T2", text: "Weekends get 31% of a weekday's payments, and there are no holidays", conf: "Strong" },
          { id: "T4", text: "Weekly volume is one of 6 fixed levels, set every Monday", conf: "Strong" },
        ]}
        how="On the world clock the countries look messy. Shifted to local time, all eight curves land on top of each other."
        meaning="Payments are made when customers and finance teams are at work, so volume follows local office hours and drops to a third at weekends. Any timing check must use the sender's local time, not world time."
        chartTitle="Before: everyone on one world clock (messy)" chartNote="Share of weekday payments in each hour (UTC), one line per country."
        chart={<><Legend items={d.time.curves.map((c, i) => ({ label: COUNTRY[c.country], color: COUNTRY_COLORS[i % 8], shape: "line" as const }))} />{hourLines("utc", 150)}</>}
        stack
        second={{ title: "After: each country on its own clock (one curve)", note: "The same payments, shifted to local time: all eight lines land on top of each other.", chart: hourLines("local", 236) }} />

      {/* 10 · Routing */}
      <TabSlide no={10} page={6} insights={["Frankfurt, London and Zurich hubs are used 2–3× their size", "About 1 bank in 5 is slow, taking minutes instead of seconds", "Only 4% of routes are 'Covered', fixed for each pair of banks"]} eyebrow="Tab 6 · Routing & Speed" title="Routes are simple: most go direct, and hubs sit in the middle"
        rules={[
          { id: "R1", text: "63% go direct; each extra bank is about 3× less likely (an exact 1/e ratio)", conf: "Strong" },
          { id: "R2", text: "Big banks are picked as middle banks; hubs in Frankfurt, London and Zurich even more", conf: "Strong" },
          { id: "R3", text: "Each bank has a fixed speed, and a payment's time is the sum of its banks' times", conf: "Strong" },
        ]}
        how="The real route lengths sit exactly on the 1/e line, and we compared each bank's size with how often it is used in the middle."
        meaning="Banks pay directly when they hold accounts with each other, and use a big bank as go-between when they don't; financial-centre hubs specialise in that role. Every hop adds time, and a few slow banks (likely manual checks or batch runs) cause most delays."
        chartTitle="Each extra bank on a route is about 3× less likely" chartNote="Share of payments by number of banks (each step down is 10× fewer). Dashed = the 1/e rule."
        chart={<ResponsiveContainer width="100%" height={170}>
          <LineChart data={routeLen} margin={{ top: 10, right: 20, bottom: 6 }}>
            <CartesianGrid {...grid} />
            <XAxis dataKey="banks" {...axis} tickFormatter={(v) => `${v} banks`} />
            <YAxis scale="log" domain={[0.1, 100]} ticks={[0.1, 1, 10, 100]} tickFormatter={(v) => `${v}%`} {...axis} width={48} allowDataOverflow />
            <Tooltip {...tooltip} formatter={(v) => fmtPct(Number(v), 2)} />
            <Line dataKey="rule" {...ruleLine} isAnimationActive={false} />
            <Line dataKey="observed" stroke={COLORS.data} strokeWidth={0} dot={{ r: 7, fill: COLORS.data }} isAnimationActive={false} />
          </LineChart>
        </ResponsiveContainer>}
        stack
        second={{ title: "Hub banks: used in the middle far more than their size predicts", note: "700 busiest banks: own payments vs use as a middle bank (1× = as its size suggests).",
          chart: <ResponsiveContainer width="100%" height={242}>
            <ScatterChart margin={{ top: 40, right: 24, bottom: 14 }}>
              <CartesianGrid {...grid} vertical />
              <XAxis dataKey="sizeShare" type="number" scale="log" domain={[sx0, sx1]} ticks={sizeTicks} tickFormatter={(v) => `${v}%`} {...axis} allowDataOverflow
                label={{ value: "share of all payments the bank sends or receives", position: "insideBottom", offset: -10, fontSize: 11, fill: COLORS.inkMuted }} />
              <YAxis dataKey="ratio" type="number" scale="log" domain={[0.01, 10]} ticks={[0.01, 0.1, 1, 10]} tickFormatter={(v) => `${v}×`} {...axis} width={44} allowDataOverflow />
              <ReferenceLine y={1} stroke={COLORS.rule} strokeWidth={2} strokeDasharray="6 4" />
              <Scatter data={plainBanks} shape={(pt: { cx?: number; cy?: number }) => <circle cx={pt.cx} cy={pt.cy} r={2.5} fill={COLORS.data} fillOpacity={0.3} />} isAnimationActive={false} />
              <Scatter data={hubPts} fill={COLORS.rule} stroke="#fff" strokeWidth={2} isAnimationActive={false}>
                <LabelList dataKey="label" content={(props) => {
                  const { x, y, value, index } = props as { x: number; y: number; value: string; index: number };
                  const slot = hubOrder.indexOf(hubPts[index]?.bank);
                  if (!value || slot < 0) return null;
                  const ly = y - 14 - slot * 14;
                  return <g><line x1={x} x2={x} y1={y - 5} y2={ly + 3} stroke="#333d3e" strokeWidth={0.8} opacity={0.5} /><text x={x} y={ly} textAnchor="middle" fontSize={11} fontWeight={700} fill="#333d3e">{value}</text></g>;
                }} />
              </Scatter>
            </ScatterChart>
          </ResponsiveContainer> }} />

      {/* 11 · Correspondent */}
      <TabSlide no={11} page={7} insights={["Rich and poor countries get the same routes: no de-risking", "One Isle of Man bank carries 25% of pound hops; dollars use 659 banks", "The new-route sign also flags 1 normal payment in 8"]} eyebrow="Tab 7 · Correspondent Banking" title="A currency never leaves home, and scams use new bank routes"
        rules={[
          { id: "CB1", text: "Dollar payments between non-US banks pass through US banks 3× more often", conf: "Strong" },
          { id: "CB2", text: "Smaller currencies rely on a few banks: the top 5 carry 53–59% (dollars: 22%)", conf: "Strong" },
          { id: "CB3", text: "68–84% of scam payments use a bank-to-bank route never seen before", conf: "Strong" },
        ]}
        how="We checked each currency's middle banks, and learned normal bank pairs from the first 30 days."
        meaning="Few banks per small currency is concentration risk: if one failed or stopped serving a currency, a large share of payments would have nowhere to go. A new bank route is a warning a network like Swift can spot with bank codes alone, no customer data needed."
        chartTitle="A currency never leaves home" chartNote="Neither end uses the currency: share with a middle bank in its home zone."
        chart={<DotPlot rows={d.routing.jurisdiction.map((j) => ({ label: j.currency, from: j.otherCurrency, value: j.paidIn, color: COLORS.rule, valueLabel: `${fmtPct(j.otherCurrency, 0)} → ${fmtPct(j.paidIn, 0)}` }))}
          domain={[0, 80]} ticks={[0, 40, 80]} format={(v) => fmtPct(v, 0)} fromLabel="Other currency" toLabel="This currency" labelWidth={44} rowHeight={30} width={340} />}
        second={{ title: "Smaller currencies rely on a few banks", note: "Share of correspondent hops: busiest bank (open) and top five (filled).",
          chart: <DotPlot rows={d.correspondent.concentration.map((c) => ({ label: `${c.currency} (${CORR_CITY[c.top1Bank] ?? c.top1Bank})`, from: c.top1, value: c.top5, color: c.top5 > 50 ? "#eb6834" : COLORS.rule, valueLabel: fmtPct(c.top5, 0) }))}
            domain={[0, 100]} ticks={[0, 50, 100]} format={(v) => fmtPct(v, 0)} fromLabel="Busiest bank" toLabel="Top five" labelWidth={118} rowHeight={30} width={340} /> }}
        third={{ title: "Scam payments travel on brand-new bank routes", note: "Share of payments on a bank pair unseen in the first 30 days. Dashed = normal payments.",
          chart: <DotPlot rows={d.risk.newRoute.rows.filter((x) => x.type !== "Normal").map((x) => ({ label: x.type, value: x.share, color: TYPE_COLORS[x.type], valueLabel: fmtPct(x.share, 0) }))}
            domain={[0, 100]} ticks={[0, 25, 50, 75, 100]} format={(v) => fmtPct(v, 0)} stem={0} references={[{ value: normalRoute, label: "normal payments" }]} labelWidth={130} rowHeight={25} width={760} /> }} />

      {/* 12 · Mistakes */}
      <TabSlide no={12} page={8} insights={["56% of typos hide: they look like normal amounts", "Duplicates are 2–5 exact copies within 2 hours (185 groups); recalls are random", "Typos keep Benford's first-digit pattern; only duplicates break it"]} eyebrow="Tab 8 · Mistakes & Recalls" title="Typos are rare but carry 18% of all money"
        rules={[
          { id: "E1", text: "A typo is a normal amount with the decimal point in the wrong place", conf: "Strong" },
          { id: "E2", text: "One \"10,000× your usual\" check catches 93% of typo money", conf: "Strong" },
          { id: "E6", text: "One amount check cuts a 1-in-1,000 bad typo year from $901B to $15B", conf: "Likely" },
        ]}
        how="We measured how far each typo is from the sender's usual amount, in steps of 10×."
        meaning="Most typos are small and harmless, but a few misplaced decimals move billions. That is why banks set “are you sure?” limits: one check on huge amounts removes most of the exposure for a few alerts a day."
        chartTitle="Most typos are small; the money is in the few huge ones" chartNote="Size of slip vs the sender's usual. Up: share of typos. Down: share of typo money."
        chart={<><Legend items={[{ label: "Share of typos (up)", color: TYPE_COLORS["Fat finger"] }, { label: "Share of typo money (down)", color: COLORS.rule }]} />
          <ResponsiveContainer width="100%" height={150}>
            <BarChart data={mirror} stackOffset="sign" margin={{ top: 10, right: 10, bottom: 4 }}>
              <CartesianGrid {...grid} />
              <XAxis dataKey="slip" {...axis} interval={0} />
              <YAxis {...axis} width={44} tickFormatter={(v) => `${Math.abs(v)}%`} />
              <ReferenceLine y={0} stroke="#999" />
              <Bar dataKey="count" stackId="a" fill={TYPE_COLORS["Fat finger"]} isAnimationActive={false} />
              <Bar dataKey="money" stackId="a" fill={COLORS.rule} isAnimationActive={false} />
            </BarChart>
          </ResponsiveContainer></>}
        stack
        second={{ title: `The amount check cuts a bad typo year from ${fmtUsd(tr.before.p999, 0)} to ${fmtUsd(tr.after.p999, 0)}`, note: "Money sent by mistake per year. Open = no checks, filled = with the amount check; dashed = a year of scam losses.",
          chart: <DotPlot rows={[
            { label: "Typical year", from: tr.before.expected, value: tr.after.expected, color: TYPE_COLORS["Fat finger"], valueLabel: `${fmtUsd(tr.before.expected, 0)} → ${fmtUsd(tr.after.expected, 0)}` },
            { label: "1-in-1,000 bad year", from: tr.before.p999, value: tr.after.p999, color: TYPE_COLORS["Fat finger"], valueLabel: `${fmtUsd(tr.before.p999, 0)} → ${fmtUsd(tr.after.p999, 0)}` },
            { label: "Largest single typo", from: tr.before.largest, value: tr.after.largest, color: TYPE_COLORS["Fat finger"], valueLabel: `${fmtUsd(tr.before.largest, 1)} → ${fmtUsd(tr.after.largest, 0)}` },
          ]} domain={[1e7, 1e13]} log ticks={[1e7, 1e9, 1e11, 1e13]} tickFormat={(v) => fmtUsd(v, 0)} format={(v) => fmtUsd(v, 0)}
            references={[{ value: tr.scamPerYear, label: "scam losses / year" }]} fromLabel="No checks" toLabel="With amount check" labelWidth={150} rowHeight={55} width={760} /> }} />

      {/* 13 · Scams */}
      <TabSlide no={13} page={9} insights={["CEO scams cost the most: 945 cases took $1.3B; romance took $4.8M", "79% of romance victims had never paid anyone before", "FATF-listed countries look riskier only because they are poorer"]} eyebrow="Tab 9 · Scams" title="Three scams, one fingerprint, aimed at poorer countries"
        rules={[
          { id: "S1", text: "Romance: a new person pays 2–8 times, about 4 minutes apart, each about 1.5× bigger", conf: "Strong" },
          { id: "S3", text: "All three scams carry the same traces of the mule swap", conf: "Strong" },
          { id: "S4", text: "Each 10× poorer country gets about 16× more scam money", conf: "Likely" },
        ]}
        how="We compared each scam's traces with normal payments, and matched scam money to each receiving country's income."
        meaning="Each scam tells a different story but ends the same way: the money goes to a mule the victim never paid before. Romance victims are groomed into growing repeat payments, so stop the 2nd one; business scams copy normal invoices, so only the receiving account gives them away."
        chartTitle="One fingerprint: the mule swap" chartNote="Share of payments with each trace (%). Scams are near zero on all three."
        stack
        chart={<><Legend items={FP_KEYS.map((k) => ({ label: k, color: fpColor(k) }))} />
          <ResponsiveContainer width="100%" height={165}>
            <BarChart data={fingerprint} margin={{ top: 20, right: 6, bottom: 4 }} barGap={2}>
              <CartesianGrid {...grid} />
              <XAxis dataKey="trait" {...axis} interval={0} />
              <YAxis {...axis} width={36} tickFormatter={(v) => `${v}%`} />
              {FP_KEYS.map((k) => (
                <Bar key={k} dataKey={k} fill={fpColor(k)} radius={[3, 3, 0, 0]} isAnimationActive={false}>
                  <LabelList dataKey={k} position="top" formatter={(v) => Number(v).toFixed(0)} style={{ fontSize: 11, fill: "#333d3e" }} />
                </Bar>
              ))}
            </BarChart>
          </ResponsiveContainer></>}
        second={{ title: "The poorer the country, the more scam money it receives", note: "One dot per receiving country: income per person vs scams received compared with its share. Dashed = the rule.",
          chart: <ResponsiveContainer width="100%" height={222}>
            <ComposedChart data={pov} margin={{ top: 8, right: 20, bottom: 4 }}>
              <CartesianGrid {...grid} vertical />
              <XAxis dataKey="gdp" type="number" scale="log" domain={[300, 200000]} ticks={[1000, 10000, 100000]} tickFormatter={(v) => fmtUsd(v, 0)} {...axis} />
              <YAxis type="number" scale="log" domain={[0.01, 1000]} ticks={[0.1, 1, 10, 100, 1000]} tickFormatter={(v) => `${v}×`} {...axis} width={48} allowDataOverflow />
              <Scatter dataKey="lift" fill={TYPE_COLORS["CEO scam"]} fillOpacity={0.75} isAnimationActive={false}>
                <LabelList dataKey="code" content={(pt) => {
                  const { x, y, index } = pt as { x: number; y: number; index: number };
                  const name = POVERTY_LABELS[pov[index]?.code];
                  return name ? <text x={x + 6} y={y - 4} fontSize={11} fill="#333d3e">{name}</text> : null;
                }} />
              </Scatter>
              <Line dataKey="fit" {...ruleLine} isAnimationActive={false} />
            </ComposedChart>
          </ResponsiveContainer> }} />

      {/* 14 · Mules */}
      <TabSlide no={14} page={10} insights={["206 of 222 busy mules take two or three scam types", "One mule collected money from 22 victims", "CEO and invoice victims sit in the busy core (83–92%); romance victims at the edge (6%)"]} eyebrow="Tab 10 · Mule Network" title="One shared pool of mules, visible only to the network"
        rules={[
          { id: "N1", text: "1,068 mule accounts take all three scam types", conf: "Strong" },
          { id: "N2", text: "Mules are recruited from existing customers (109× more likely if on the customer list)", conf: "Strong" },
          { id: "N4", text: "Classic laundering alerts are almost all false; shared fraud reports are 36–57× more precise", conf: "Strong" },
        ]}
        how="We linked victims and mules into a network, and tested laundering patterns (passing money on, loops) against chance: none found."
        meaning="Mules are real customers recruited to receive stolen funds. One mule serves many victims at many banks, so one bank sees one victim while the network sees the mule. The money stops there, so freezing that account is the best chance to get it back."
        chartTitle={`The biggest ring: ${d.network.ring.victims} victims, ${d.network.ring.mules} mules`} chartNote="Circles = victims; squares = mules; lines = scam payments."
        chart={<><Legend items={[{ label: "Romance victim", color: TYPE_COLORS["Romance scam"], shape: "dot" }, { label: "CEO-scam victim", color: TYPE_COLORS["CEO scam"], shape: "dot" }, { label: "Invoice-fraud victim", color: TYPE_COLORS["Invoice fraud"], shape: "dot" }, { label: "Mule account", color: COLORS.rule }]} />
          <RingGraph nodes={d.network.ring.nodes} edges={d.network.ring.edges} height={345} /></>}
        stack
        second={{ title: "Mules come from the customer list", note: "Accounts whose number is on the hidden customer list.",
          chart: <div style={{ fontSize: 16 }}><MeterList rows={[
            { label: "Mule accounts", value: d.network.kpis.muleInList, color: COLORS.rule, display: fmtPct(d.network.kpis.muleInList, 0) },
            { label: "Ordinary receivers", value: d.network.kpis.receiverInList, color: COLORS.muted, display: fmtPct(d.network.kpis.receiverInList, 0) },
          ]} /></div> }} />

      {/* 15 · Risk */}
      <TabSlide no={15} page={11} insights={["Top destinations: Chad 435×, Madagascar 371×, Nepal 249× their share", "Egypt has the most mules per customer (1.5%), then Iraq (0.7%)", "Watching banks with 10% of traffic catches 72% of later scams"]} eyebrow="Tab 11 · Country & Bank Risk" title="Scam risk is concentrated on the receiving side"
        rules={[
          { id: "K1", text: "The poorest countries get hundreds of times their share (Chad 435×)", conf: "Strong" },
          { id: "K2", text: "Watching banks with 1% of traffic catches 49% of later scams", conf: "Strong" },
          { id: "K3", text: "Mules are recruited in rich countries too (UK 0.6%, Germany 0.4%)", conf: "Strong" },
        ]}
        how="We ranked receiving banks using the first 58 days, then tested the ranking on the last 34 days."
        meaning="Fraudsters cash out where accounts are easy to open and money is hard to recover, so risk piles up at a few receiving banks. Watching them catches half the scams; under UK-style refund rules they would share most of the losses."
        chartTitle="Scam money skips the rich world" chartNote="Scams received vs the country's share of normal payments."
        chart={<div style={{ maxWidth: 520, margin: "0 auto" }}><WorldMap values={mapValues} bins={MAP_BINS} /></div>}
        stack
        second={{ title: "A few receiving banks hold the risk", note: "Banks ranked on the first 58 days, tested on the last 34. Dashed = random.",
          chart: <ResponsiveContainer width="100%" height={150}>
            <LineChart data={watchCurve} margin={{ top: 12, right: 16, bottom: 14 }}>
              <CartesianGrid {...grid} vertical />
              <XAxis dataKey="traffic" type="number" scale="log" domain={[0.1, 100]} ticks={[0.1, 1, 10, 100]} tickFormatter={(v) => `${v}%`} {...axis}
                label={{ value: "share of traffic watched", position: "insideBottom", offset: -8, fontSize: 11, fill: COLORS.inkMuted }} />
              <YAxis {...axis} domain={[0, 100]} ticks={[0, 25, 50, 75, 100]} tickFormatter={(v) => `${v}%`} width={42} />
              <ReferenceLine x={1} stroke={COLORS.inkMuted} strokeDasharray="3 3" label={{ value: "1% → 49%", position: "insideTopLeft", fontSize: 11, fontWeight: 700, fill: COLORS.rule }} />
              <Line dataKey="random" {...ruleLine} isAnimationActive={false} />
              <Line dataKey="scams" stroke={COLORS.rule} strokeWidth={2.5} dot={{ r: 4, fill: COLORS.rule, stroke: "#fff", strokeWidth: 1.5 }} isAnimationActive={false} />
            </LineChart>
          </ResponsiveContainer> }} />

      {/* 16 · Settlement */}
      <TabSlide no={16} page={12} insights={["Pair-by-pair netting saves only 3%; a central hub saves 49%", "Time zones 9–15 h apart: 86% of payments land after the receiver has closed", "7% of typos are worth over 100 days of their bank's payments (72% of typo money)"]} eyebrow="Tab 12 · Settlement & Liquidity" title="Moving the money costs cash, and scam money moves slowly"
        rules={[
          { id: "SL1", text: "Netting through a central hub halves the money that has to move", conf: "Strong" },
          { id: "SL2", text: "Settling payments one by one needs $472B of cash up front", conf: "Strong" },
          { id: "SL5", text: "53% of scam payments are still in flight after 15 minutes, vs 28% normally", conf: "Strong" },
        ]}
        how="We replayed every bank's payments day by day to see how they would settle, and how much cash each needed."
        meaning="Clearing houses exist to save cash. Once money settles it is final, so scams must be stopped in the minutes before."
        chartTitle="How much money has to move" chartNote="All normal payments over the quarter, settled three ways, and the cash needed up front."
        stack
        chart={<div style={{ fontSize: 16 }}><MeterList rows={[
          { label: "Every payment on its own", value: 100, color: COLORS.muted, display: `$${(s.gross / 1e9).toFixed(0)}B` },
          { label: "Pair-by-pair netting", value: pct(s.bilateral), color: COLORS.rule, display: `$${(s.bilateral / 1e9).toFixed(0)}B`, note: `${fmtPct(100 - pct(s.bilateral), 0)} less` },
          { label: "Central netting (clearing house)", value: pct(s.multilateral), color: COLORS.data, display: `$${(s.multilateral / 1e9).toFixed(0)}B`, note: `${fmtPct(100 - pct(s.multilateral), 0)} less` },
          { label: "Cash needed up front, one by one", value: (s.liquidityNeed / s.outflow) * 100, color: "#eda100", display: `$${(s.liquidityNeed / 1e9).toFixed(0)}B`, note: `${fmtPct((s.liquidityNeed / s.outflow) * 100, 0)} of what is sent` },
        ]} /></div>}
        second={{ title: "Scam money is still on its way when normal money has arrived", note: "Share of money not yet arrived, by time since sending. Grey = normal.",
          chart: <><Legend items={FP_KEYS.map((k) => ({ label: k === "Normal" ? "Normal" : k, color: fpColor(k), shape: "line" as const }))} />
            <ResponsiveContainer width="100%" height={212}>
              <LineChart data={d.action.inflight} margin={{ top: 14, right: 20, bottom: 4 }}>
                <CartesianGrid {...grid} vertical />
                <XAxis dataKey="minutes" type="number" scale="log" domain={[0.5, 60]} ticks={[0.5, 1, 5, 15, 60]} tickFormatter={minutesTick} {...axis} />
                <YAxis {...axis} domain={[0, 80]} ticks={[0, 40, 80]} tickFormatter={(v) => `${v}%`} width={40} />
                <ReferenceLine x={15} stroke={COLORS.rule} strokeDasharray="5 4" label={{ value: "15 min", position: "insideTopRight", fontSize: 11, fontWeight: 700, fill: COLORS.rule }} />
                {FP_KEYS.map((k) => <Line key={k} dataKey={k} stroke={fpColor(k)} strokeWidth={k === "Normal" ? 2 : 2.5} dot={false} isAnimationActive={false} />)}
              </LineChart>
            </ResponsiveContainer></> }} />

      {/* 17 · Cost */}
      <TabSlide no={17} page={13} insights={["Extra conversions cost about $4.0B (51 bps) at our assumed margin", "Business-to-person payments carry 71% of all scam money", "Iran, North Korea, Syria and Cuba sit mid-route on 2,346 payments"]} eyebrow="Tab 13 · Cost & Risk" title="In money terms, the route drives cost and hides risk"
        rules={[
          { id: "CR1", text: "38% of currency conversions are added by the route, not needed by the payment", conf: "Strong" },
          { id: "CR2", text: "Scam loss is 0.17% overall, but 24% of payment value into Egypt", conf: "Strong" },
          { id: "CR3", text: "17% of exposure to high-risk countries sits only in the middle of routes", conf: "Strong" },
        ]}
        how="We counted needed vs actual conversions, and checked every middle bank against the FATF and sanctions lists."
        meaning="Every extra hop adds a currency conversion and a fee, so long routes quietly raise the price of a payment. Screening only the sender and receiver misses a high-risk or sanctioned country in the middle, which regulators still expect banks to catch."
        chartTitle={`Scam loss: ${d.cost.loss.bps.toFixed(0)} bps on average, huge in a few places`} chartNote="Scam money per $10,000 received (100 bps = 1%)."
        chart={<DotPlot rows={d.cost.loss.countries.slice(0, 6).map((x) => ({ label: shortName(x.name), value: x.bps, color: TYPE_COLORS["CEO scam"], valueLabel: `${fmtInt(x.bps)} bps` }))}
          domain={[10, 10000]} log ticks={[10, 100, 1000, 10000]} tickFormat={(v) => fmtInt(v)} format={(v) => `${fmtInt(v)} bps`} stem={10} references={[{ value: d.cost.loss.bps, label: "average" }]} labelWidth={100} rowHeight={25} width={760} />}
        stack
        second={{ title: "Each middle bank adds a conversion", note: "Conversions per payment. Navy = needed; orange = added by the route.",
          chart: <><Legend items={[{ label: "Needed", color: COLORS.rule }, { label: "Added by the route", color: TYPE_COLORS["CEO scam"] }]} />
            <ResponsiveContainer width="100%" height={182}>
              <BarChart data={d.cost.conversions.byMiddle} margin={{ top: 6, right: 8, bottom: 14 }}>
                <CartesianGrid {...grid} />
                <XAxis dataKey="middle" {...axis} interval={0} label={{ value: "number of middle banks", position: "insideBottom", offset: -10, fontSize: 11, fill: COLORS.inkMuted }} />
                <YAxis {...axis} width={28} domain={[0, 5]} ticks={[0, 1, 2, 3, 4, 5]} />
                <Bar dataKey="needed" stackId="c" fill={COLORS.rule} isAnimationActive={false} />
                <Bar dataKey="extra" stackId="c" fill={TYPE_COLORS["CEO scam"]} radius={[4, 4, 0, 0]} isAnimationActive={false} />
              </BarChart>
            </ResponsiveContainer></> }} />

      {/* 18 · Swift Goals */}
      <TabSlide no={18} page={14} insights={["Direct payments: 97% arrive within 1 hour; 5-bank routes: 91%", "Only 67% arrive within 10 minutes, so that faster bar is not met yet", "Pakistan gets 211× its fair share of scams; the USA only 0.03×"]} eyebrow="Tab 14 · Swift Goals Scorecard" title="Payments are fast enough; the risk is where they go"
        rules={[
          { id: "SG1", text: "96% of payments arrive within 1 hour, beating the G20 target of 75%", conf: "Strong" },
          { id: "SG2", text: "5 of the 11 markets Swift speeds up first get far more scams than their share", conf: "Strong" },
          { id: "SG3", text: "About 37% of names and addresses lack the town and country ISO 20022 needs", conf: "Likely" },
        ]}
        how="We measured the data against the G20 targets and Swift's own plans."
        meaning="Payments are fast enough, but the markets Swift speeds up first are where scam money lands, so faster payments need fraud checks built in. Swift postponed its address deadline because banks are not ready, as we found."
        chartTitle="Fast: 96% arrive within an hour" chartNote="Share arrived, by time since sending. Dashed: the G20 goal."
        chart={<><Legend items={[{ label: "All", color: COLORS.rule, shape: "line" }, { label: "Direct", color: COLORS.data, shape: "line" }, { label: "5 banks", color: TYPE_COLORS["CEO scam"], shape: "line" }]} />
          <ResponsiveContainer width="100%" height={242}>
            <LineChart data={d.goals.speed.curve} margin={{ top: 16, right: 14, bottom: 4 }}>
              <CartesianGrid {...grid} vertical />
              <XAxis dataKey="minutes" type="number" scale="log" domain={[0.5, 120]} ticks={[1, 10, 60]} tickFormatter={minutesTick} {...axis} />
              <YAxis {...axis} domain={[0, 100]} ticks={[0, 25, 50, 75, 100]} tickFormatter={(v) => `${v}%`} width={40} />
              <ReferenceLine y={75} stroke={COLORS.inkMuted} strokeDasharray="5 4" label={{ value: "G20: 75%", position: "insideBottomRight", fontSize: 11, fill: COLORS.inkMuted }} />
              <ReferenceLine x={60} stroke={COLORS.inkMuted} strokeDasharray="5 4" />
              <Line dataKey="all" stroke={COLORS.rule} strokeWidth={2.5} dot={false} isAnimationActive={false} />
              <Line dataKey="b2" stroke={COLORS.data} strokeWidth={2.5} dot={false} isAnimationActive={false} />
              <Line dataKey="b5" stroke={TYPE_COLORS["CEO scam"]} strokeWidth={2.5} dot={false} isAnimationActive={false} />
            </LineChart>
          </ResponsiveContainer></>}
        second={{ title: "Risky: scams hit 5 of the first markets", note: "Scams received vs the market's normal share (1× = fair share).",
          chart: <DotPlot rows={markets.map((m) => ({ label: m.name, value: m.lift, color: m.lift > 1 ? TYPE_COLORS["CEO scam"] : COLORS.rule, valueLabel: fmtTimes(m.lift, m.lift < 1 ? 2 : 0) }))}
            domain={[0.01, 1000]} log ticks={[0.01, 1, 100]} tickFormat={(v) => `${v}×`} format={(v) => fmtTimes(v, 1)} stem={1} references={[{ value: 1, label: "fair share" }]} labelWidth={84} rowHeight={20} width={360} /> }}
        third={{ title: "Not ready: about a third of names and addresses lack a town and country", note: "What can be recognised in each party's name-and-address text. Only teal meets the ISO 20022 minimum.",
          chart: <div style={{ display: "grid", gap: 6 }}>
            {(["receiver", "sender"] as const).map((side) => (
              <div key={side}>
                <p style={{ margin: "0 0 2px", fontSize: 13, fontWeight: 700 }}>{side === "receiver" ? "Receiver details" : "Sender details"}</p>
                <SegmentedBar legend={false} parts={d.goals.address[side].map((x) => ({ label: x.label, value: x.share, color: ADDRESS_COLORS[x.label]?.[0] ?? COLORS.muted, light: ADDRESS_COLORS[x.label]?.[1] ?? false }))} format={(v) => fmtPct(v, 0)} height={24} />
              </div>
            ))}
            <Legend items={d.goals.address.receiver.map((x) => {
              // Parts too narrow to print their share inside the bar get it in the legend instead.
              const sender = d.goals.address.sender.find((y) => y.label === x.label)?.share ?? 0;
              const r = fmtPct(x.share, 0), snd = fmtPct(sender, 0);
              const small = x.share < 8 || sender < 8;
              return { label: small ? `${x.label} (${r === snd ? r : `${r} / ${snd}`})` : x.label, color: ADDRESS_COLORS[x.label]?.[0] ?? COLORS.muted };
            })} />
          </div> }} />

      {/* 19 · Action */}
      <TabSlide no={19} page={15} insights={["Laundering-style rules flag 72,291 accounts; only 0.2% are mules", "The habit-break check needs no shared data, only the bank's own customer", "About half of scam payments are still in flight after 15 minutes"]} eyebrow="Tab 15 · Stop the Money" title="Five controls stop most problem money for about 116 alerts a day"
        rules={[
          { id: "P2", text: "Sending bank: amount, copy and romance checks (stopping at payment 2 saves 95%)", conf: "Strong" },
          { id: "P3", text: "Network: the receiver already took scam money (49% of CEO scams vs 0.3% for one bank)", conf: "Strong" },
          { id: "P4", text: "Habit break: a new country plus a record amount appear in 11% of CEO scams vs 0.5% normally", conf: "Strong" },
        ]}
        how="We tested each control on the labelled data: what it catches and how many alerts it raises."
        meaning="Money is final once it settles, so controls must act within minutes. Sending banks can stop typos, copies and romance repeats alone; CEO and invoice fraud need shared intelligence, as in Swift's 2025 trial with 13 banks."
        chartTitle="Only the network sees CEO and invoice fraud" chartNote="Share caught. Open = one bank alone; filled = whole network."
        chart={<DotPlot rows={catchRows} domain={[0, 100]} ticks={[0, 25, 50, 75, 100]} format={(v) => fmtPct(v, v < 1 && v > 0 ? 1 : 0)} fromLabel="One bank alone" toLabel="Whole network" labelWidth={180} rowHeight={30} width={760} />}
        stack
        second={{ title: "Stop a romance scam early", note: "Romance money saved by stopping at each payment.",
          chart: <ResponsiveContainer width="100%" height={202}>
            <LineChart data={d.action.romanceStop} margin={{ top: 26, right: 28, bottom: 0, left: 8 }}>
              <CartesianGrid {...grid} />
              <XAxis dataKey="stopAt" {...axis} tickFormatter={(v) => `#${v}`} padding={{ left: 18, right: 6 }} />
              <YAxis {...axis} domain={[0, 100]} ticks={[0, 25, 50, 75, 100]} tickFormatter={(v) => `${v}%`} width={40} />
              <Line dataKey="saved" stroke={TYPE_COLORS["Romance scam"]} strokeWidth={2.5} dot={{ r: 5, fill: TYPE_COLORS["Romance scam"], stroke: "#fff", strokeWidth: 2 }} isAnimationActive={false}>
                <LabelList dataKey="saved" position="top" offset={10} formatter={(v) => fmtPct(Number(v), 0)} style={{ fontSize: 12, fontWeight: 700, fill: "#333d3e" }} />
              </Line>
            </LineChart>
          </ResponsiveContainer> }} />

      {/* 20 · Conclusion */}
      <PlainSlide no={20} eyebrow="Conclusion" title="Stop the money at the receiving side, together">
        <div className={`${styles.cards} ${styles.statRow}`} style={{ gridTemplateColumns: "repeat(4, 1fr)", marginBottom: 14 }}>
          {[["1,068", "mule accounts collect all scam money"], ["49%", "of scams caught by watching 1% of receiving banks"], ["18%", "of all money moved by typos"], ["116", "alerts a day stop most problem money"]].map(([v, l]) => (
            <div key={v} className={styles.stat}><span className={styles.statValue}>{v}</span><span className={styles.statLabel}>{l}</span></div>
          ))}
        </div>
        <div className={`${styles.columns} ${styles.closing}`} style={{ gridTemplateColumns: "repeat(3, 1fr)", flex: 1, marginBottom: 12 }}>
          <div className={styles.card}>
            <p className={styles.cardTitle}>What we found</p>
            <ul className={styles.list}>
              <li>The data is built by a simple, consistent machine, and we rebuilt its rules.</li>
              <li>Typos are the biggest money risk: 18% of all money.</li>
              <li>Scam money concentrates in 1,068 mules and a few receiving banks.</li>
            </ul>
          </div>
          <div className={styles.card} style={{ borderColor: "var(--color-mint)", background: "var(--color-mint-wash)" }}>
            <p className={styles.cardTitle}>What we recommend</p>
            <ul className={styles.list}>
              <li>Simple checks at the sending bank: amount, copy, romance, habit breaks.</li>
              <li>Shared fraud reports across the Swift network.</li>
              <li>Act before settlement makes the money final.</li>
            </ul>
          </div>
          <div className={styles.card}>
            <p className={styles.cardTitle}>Limits</p>
            <ul className={styles.list}>
              <li>The data is synthetic: real holidays, trade routes and laundering chains are missing.</li>
              <li>Fees are stated assumptions.</li>
              <li>Not explained: 60% of a payment's size is pure chance, and customer recalls look like a random label.</li>
              <li>Outside figures explain patterns; they are never payment data.</li>
            </ul>
          </div>
        </div>
        <div className={styles.refs}>
          <strong>References</strong>
          <ol>{REFS.map((r) => <li key={r.url}>{r.apa} <a href={r.url}>{r.url}</a></li>)}</ol>
        </div>
      </PlainSlide>
    </div>
  );
}
