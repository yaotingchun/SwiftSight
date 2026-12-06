/** Grand Finale pitch: a copy of the preliminary deck without the three methodology slides, edited separately. */
import { ArrowLeft, Printer } from "lucide-react";
import { useLayoutEffect, useRef, useState, type ReactNode } from "react";
import { Link } from "react-router-dom";
import { Area, Bar, BarChart, CartesianGrid, ComposedChart, LabelList, Line, LineChart, ReferenceLine, ResponsiveContainer, Scatter, ScatterChart, Tooltip, XAxis, YAxis } from "recharts";
import { BlockStrip, type Block } from "../../components/charts/BlockStrip";
import { DotPlot } from "../../components/charts/DotPlot";
import { HeatTable } from "../../components/charts/HeatTable";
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
import styles from "../Deck/DeckPage.module.css";

/* ------------------------------------------------------------------ data the slide charts read */
interface DeckData {
  goals: { launchMarkets: { name: string; lift: number }[]; speed: { curve: { minutes: number; all: number; b2: number; b5: number }[] }; address: Record<"receiver" | "sender", { label: string; share: number }[]> };
  time: { curves: { country: string; utc: number[]; local: number[] }[] };
  correspondent: { concentration: { currency: string; top1: number; top1Bank: string; top5: number }[] };
  accounts: { concentration: { topShare: number; paymentShare: number }[]; blocks: Block[]; examples: { account: string; number: number }[] };
  currency: { byLabel: { type: string; share: number }[]; fxIndex: Record<string, number | string>[] };
  values: { hist: Record<string, number>[]; fits: Record<string, { name: string; median: number }>; gdp: { code: string; gdp: number; times: number; fit: number }[] };
  geo: { volumeModel: { code: string; actual: number; predicted: number; label: boolean }[]; corridors: { corridor: string; ratio: number }[]; domesticRisk: { type: string; domestic: number; crossBorder: number }[] };
  routing: { length: { banks: number; observed: number; rule: number }[]; delayHist: { seconds: number; banks: number }[]; bankScatter: { bank: string; sizeShare: number; midShare: number; hub: boolean; label: string | null }[]; jurisdiction: { currency: string; paidIn: number; otherCurrency: number }[] };
  risk: { newRoute: { rows: { type: string; share: number }[] }; world: { code: string; name: string; lift: number; scams: number }[] };
  settlement: { gross: number; bilateral: number; multilateral: number; liquidityNeed: number; outflow: number };
  scams: { romanceSteps: { steps: { step: number; scams: number; median: number; p25: number; p75: number }[] }; poverty: { code: string; gdp: number; lift: number; fit: number }[]; dna: Record<string, string | number>[]; ceoByActivity: { typicalPayments: number; ceo: number; invoice: number }[]; fatfVsIncome: { income: string; listed: number; unlisted: number }[] };
  errors: { shiftMoney: { k: number; paymentShare: number; moneyShare: number }[]; dupSizes: { copies: number; clusters: number }[]; benford: { digits: Record<string, number>[] } };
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
  /** Heading of the insights box; the box only shows when a heading is given. */
  insightsLabel?: string;
  /** A second chart that backs up the claim; `split` sets the column widths. */
  second?: ChartSpec;
  split?: string;
  /** Stack the two charts instead of placing them side by side. */
  stack?: boolean;
  /** Show the second chart first. */
  flip?: boolean;
  /** A third chart, full width under the other two. */
  third?: ChartSpec;
  /** Put the third chart on top instead of underneath. */
  thirdFirst?: boolean;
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

function TabSlide({ no, eyebrow, title, rules, how, meaning, chartTitle, chartNote, page, chart, insights, insightsLabel, second, split, stack, flip, third, thirdFirst }: TabSlideProps) {
  return (
    <Frame>
      <section className={styles.slide}>
        <div className={styles.head}><span className={styles.eyebrow}>{eyebrow}</span></div>
        <img src={swiftLogo} alt="Swift" className={styles.logo} />
        <h2 className={styles.title}>{title}</h2>
        <div className={styles.body}>
          <div className={`${styles.left} ${insightsLabel ? "" : styles.leftRoomy}`}>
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
            {/* The generator lines are kept in the code but only slides with a heading show this box. */}
            {insightsLabel && (
              <div className={styles.insights}>
                <strong>{insightsLabel}</strong>
                <ul>{insights.map((x) => <li key={x}>{x}</li>)}</ul>
              </div>
            )}
            <div className={`${styles.box} ${styles.meaning}`}>
              <strong>What it means in the real world</strong>
              <ul className={styles.meaningList}>{meaning.split(/(?<=\.)\s+(?=[A-Z“"])/).map((x) => <li key={x}>{x}</li>)}</ul>
            </div>
          </div>
          {second && third ? (
            <div className={styles.pair} style={{ gridTemplateRows: thirdFirst ? "auto minmax(0, 1fr)" : "minmax(0, 1fr) auto" }}>
              {thirdFirst && <Panel small {...third} />}
              <div className={styles.pair} style={{ gridTemplateColumns: split ?? "1fr 1fr" }}>
                {flip && <Panel small {...second} />}
                <Panel small title={chartTitle} note={chartNote} chart={chart} />
                {!flip && <Panel small {...second} />}
              </div>
              {!thirdFirst && <Panel small {...third} />}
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

const TOTAL = 23;
const COUNTRY = { US: "USA", GB: "UK", DE: "Germany", IN: "India", CN: "China", JP: "Japan", AU: "Australia", BR: "Brazil" } as Record<string, string>;
const COUNTRY_COLORS = ["#2a78d6", "#eb6834", "#1baf7a", "#eda100", "#e87ba4", "#6250d6", "#27455c", "#8a5a00"];
const ADDRESS_COLORS: Record<string, [string, boolean]> = {
  "Town and country": [COLORS.data, true],
  "Country, no town": ["#f5b083", false],
  "Address, no country": ["#eb6834", true],
  "Name only": ["#9a3a10", true],
};
/** Gap to the original vs the noise floor, per feature group: the final output.csv against the scorer's 1M original sample,
 * and two disjoint random 1M samples of the original against each other (same Jensen–Shannon distance as the scorer). */
const NOISE_FLOOR = [
  { group: "Bank pairs", gap: 0.030, floor: 0.001 },
  { group: "Banks & countries", gap: 0.029, floor: 0.032 },
  { group: "Amounts", gap: 0.010, floor: 0.004 },
  { group: "Currency", gap: 0.007, floor: 0.005 },
  { group: "Receiver activity", gap: 0.006, floor: 0.002 },
];
/** Fingerprint traces shown on the Stop the Money slide, each matched to the control that uses it. */
const FP_TRAITS: [string, string][] = [
  ["Copied payments", "Is an exact copy"],
  ["First ever payment to this receiver", "Goes to a first-time receiver"],
  ["Amount over 10x normal", "Is over 10× normal size"],
  ["Paid in the receiver's own currency", "Is in the receiver's currency"],
];
const FP_COLS = ["Romance scam", "CEO scam", "Invoice fraud", "Fat finger", "Duplicate"];
/** Benford chart lines: the wide typo line first so the thin normal line stays visible on top. */
const BENFORD_LINES = [
  { key: "Fat finger", label: "Fat finger", color: TYPE_COLORS["Fat finger"], dash: false, width: 5 },
  { key: "Duplicate", label: "Duplicate", color: TYPE_COLORS.Duplicate, dash: false, width: 2.5 },
  { key: "Normal", label: "Normal", color: "#555f60", dash: false, width: 1.8 },
  { key: "Benford", label: "Benford's law", color: COLORS.rule, dash: true, width: 2 },
];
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
export function FinalPage() {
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
  const romanceRows = d.scams.romanceSteps.steps.map((x) => ({ label: ["1st", "2nd", "3rd", "4th", "5th", "6th", "7th", "8th"][x.step - 1], median: x.median, band: [x.p25, x.p75] as [number, number] }));
  const fingerprintRows = FP_TRAITS.map(([key, label]) => ({ ...d.scams.dna.find((x) => String(x.trait).startsWith(key))!, trait: label }));
  const pov = [...d.scams.poverty].sort((a, b) => a.gdp - b.gdp);
  const bankPts = d.routing.bankScatter.map((b) => ({ ...b, ratio: b.midShare / b.sizeShare }));
  const plainBanks = bankPts.filter((b) => !b.hub);
  const hubPts = bankPts.filter((b) => b.hub).sort((a, b) => a.sizeShare - b.sizeShare);
  const namedHubs = [...hubPts].sort((a, b) => b.ratio - a.ratio).slice(0, 3).map((h) => h.bank);
  const hubOrder = hubPts.filter((h) => namedHubs.includes(h.bank)).map((h) => h.bank);
  const sizes = bankPts.map((b) => b.sizeShare);
  const sx0 = 10 ** Math.floor(Math.log10(Math.min(...sizes))), sx1 = 10 ** Math.ceil(Math.log10(Math.max(...sizes)));
  const sizeTicks = Array.from({ length: Math.round(Math.log10(sx1 / sx0)) + 1 }, (_, i) => Number((sx0 * 10 ** i).toPrecision(1)));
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

  const watchCurve = d.network.watchlist.curve.filter((c) => c.traffic > 0).map((c) => ({ ...c, random: c.traffic }));

  return (
    <div className={styles.deck}>
      {/* Page size lives here, not in a global stylesheet, so it cannot clash with the A3 report. */}
      <style>{"@page { size: 16in 9in; margin: 0; }"}</style>
      <div className={styles.toolbar}>
        <Link to="/" className={styles.back}><ArrowLeft size={16} aria-hidden /> Back to dashboard</Link>
        <div className={styles.toolbarText}>
          <strong>SwiftSight final pitch · {TOTAL} slides (16:9)</strong>
          <span>In the print window choose "Save as PDF" and tick "Background graphics".</span>
        </div>
        <button type="button" className={styles.print} onClick={() => window.print()}><Printer size={16} aria-hidden /> Save as PDF</button>
      </div>

      {/* 1 · cover */}
      <Frame>
        <section className={`${styles.slide} ${styles.cover}`} style={{ backgroundImage: "url(/deck/cover.png)" }} aria-label="Cover" />
      </Frame>

      {/* 2 · hook: why synthetic payments matter */}
      <Frame>
        <section className={`${styles.slide} ${styles.hook}`} aria-label="Why this matters">
          <span className={styles.hookEyebrow}>Why this matters</span>
          <div className={styles.hookBody}>
            <p className={styles.hookLead}>Today, Swift moves payments for over</p>
            <p className={styles.hookNumber}>11,000<span>institutions</span></p>
            <p className={styles.hookLead}>but the payment data is <strong>confidential</strong>.</p>
            <p className={styles.hookQuestion}>What if banks could test their fraud checks on payments that behave like real ones, without being real?</p>
          </div>
          <div className={styles.hookFoot}><span>SwiftSight · Swift × UMDAC Datathon 2026</span><span>2 / {TOTAL}</span></div>
        </section>
      </Frame>

      {/* 3 · generator workflow: the map for the rule walkthrough */}
      <PlainSlide no={3} eyebrow="Our generator · how one payment is made" title="Six steps turn the rules we found into 1 million new payments">
        <p style={{ margin: "-10px 0 18px", fontSize: 21, color: "var(--color-ink-muted)" }}>Banks cannot share real payment data, so Swift needs synthetic payments that behave exactly like the real ones.</p>
        <div className={styles.flow} style={{ gridTemplateColumns: "repeat(6, 1fr)", flex: 1 }}>
          {[
            ["Who pays whom", "Pick sender and receiver from the customer list, their banks and account formats."],
            ["How much", "Size from who pays whom and the sender's country, rounded the way people pay."],
            ["Which currency", "Home currency first, then a daily exchange rate."],
            ["When", "A time in office hours on the sender's local clock, on the week's volume level."],
            ["Which route", "Direct or via a hub, along the bank's own partners; each bank adds its own delay."],
            ["What goes wrong", "Typos, duplicates, and scams that swap the receiver for a shared mule."],
          ].map(([t, x], i) => (
            <div key={t} className={`${styles.step} ${i === 5 ? styles.stepHot : ""}`}>
              <span className={styles.cardNum}>{i + 1}</span>
              <p className={styles.cardTitle}>{t}</p>
              <p className={styles.cardText}>{x}</p>
            </div>
          ))}
        </div>
        <div className={styles.columns} style={{ gridTemplateColumns: "1fr 1fr", marginTop: 22 }}>
          <div className={`${styles.box} ${styles.how}`}>
            <strong>Built from the data</strong>Reference tables rebuilt from the 10 million rows: banks, partner banks, Covered bank pairs and text layouts. No original record is copied.
          </div>
          <div className={`${styles.box} ${styles.meaning}`} style={{ marginTop: 0 }}>
            <strong>Checked against the original</strong>A local scorer with the leaderboard's measures (distributions, relationships, network and text) told us which step to fix next.
          </div>
        </div>
        <div className={styles.banner} style={{ marginTop: 22, marginBottom: 0 }}>
          <strong>Next:</strong> the rules behind each step, following one payment from sender to receiver.
        </div>
      </PlainSlide>

      {/* 4 · Accounts */}
      <TabSlide no={4} page={1} insights={["Senders come from a rebuilt list of about 1M customers in country blocks, each booked at one bank", "Each bank keeps its own account format; a receiver's country comes from its account number"]} eyebrow="Who pays whom · Accounts & Names" title="One hidden customer list, and small firms are scam targets"
        rules={[
          { id: "A1", text: "Every sender comes from one list of about 1M customers, sorted A to Z by country", conf: "Strong" },
          { id: "A2", text: "A few very large senders make most payments: the top 1% make 46%", conf: "Strong" },
          { id: "A4", text: "Small firms carry 6× more CEO-scam risk per payment than big ones", conf: "Strong" },
        ]}
        how="We decoded a hidden customer number inside every account number, and grouped companies by how active they are."
        meaning="Like a real bank's customer file, every sender is an onboarded customer, while most receivers are paid once. Scammers target companies, and small firms often have one person approving payments, so a fake CEO email works more often there."
        chartTitle="Small firms: 6× more CEO-scam risk" chartNote="Scams per 100,000 payments; least active firms on the left."
        chart={<><Legend items={[{ label: "CEO scam", color: TYPE_COLORS["CEO scam"], shape: "line" }, { label: "Invoice fraud", color: TYPE_COLORS["Invoice fraud"], shape: "line" }]} />
          <ResponsiveContainer width="100%" height={222}>
            <LineChart data={d.scams.ceoByActivity} margin={{ top: 20, right: 24, bottom: 18 }}>
              <CartesianGrid {...grid} />
              <XAxis dataKey="typicalPayments" {...axis} tickFormatter={(v) => fmtInt(Number(v))} />
              <YAxis {...axis} width={36} />
              <Line dataKey="ceo" stroke={TYPE_COLORS["CEO scam"]} strokeWidth={3} dot={{ r: 5, fill: TYPE_COLORS["CEO scam"] }} isAnimationActive={false} />
              <Line dataKey="invoice" stroke={TYPE_COLORS["Invoice fraud"]} strokeWidth={2.5} dot={false} isAnimationActive={false} />
            </LineChart>
          </ResponsiveContainer></>}
        flip
        thirdFirst
        second={{ title: "Top senders make most payments", note: "Share of all payments made by the busiest senders.",
          chart: <ResponsiveContainer width="100%" height={248}>
            <BarChart data={topSenders} margin={{ top: 22, right: 10 }}>
              <CartesianGrid {...grid} />
              <XAxis dataKey="label" {...axis} interval={0} />
              <YAxis {...axis} width={40} domain={[0, 100]} ticks={[0, 50, 100]} tickFormatter={(v) => `${v}%`} />
              <Bar dataKey="share" fill={COLORS.rule} radius={[4, 4, 0, 0]} isAnimationActive={false}>
                <LabelList dataKey="share" position="top" formatter={(v) => fmtPct(Number(v), 0)} style={{ fontSize: 13, fontWeight: 700, fill: "#333d3e" }} />
              </Bar>
            </BarChart>
          </ResponsiveContainer> }}
        third={{ title: "The hidden customer list: one numbered line, split into country blocks A to Z", note: "One block per country. Teal = IBAN countries, dark = national formats.",
          chart: <><Legend items={[{ label: "IBAN countries", color: COLORS.data }, { label: "National-format countries", color: COLORS.rule }]} />
            <BlockStrip blocks={d.accounts.blocks} highlight={["AE", "BD", "CH", "CN", "DE", "FR", "GB", "IN", "US"]} />
            <p className={styles.panelNote} style={{ margin: "2px 0 0" }}>Example: account <strong>DE13001700000000291498</strong> hides customer number <strong>291,498</strong>.</p></> }} />

      {/* 5 · Banks & Countries */}
      <TabSlide no={5} page={2} insights={["Banks and countries are drawn with the original's volumes, which follow population and wealth", "Each bank pays along its own partner list, so famous corridors get no extra pull"]} eyebrow="Who pays whom · Banks & Countries" title="Countries behave mechanically, and scams are cross-border"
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

      {/* 6 · Values */}
      <TabSlide no={6} page={3} insights={["Amount = a bell curve for who pays whom, scaled by the sender's country and bank", "The top 1% of amounts follows the original's largest values"]} eyebrow="How much · Payment Values" title="Payment size = who pays whom × how rich the sender's country is"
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

      {/* 7 · Currency */}
      <TabSlide no={7} page={4} insights={["Home currency first; otherwise the receiver's or a big world currency, at set rates per currency", "One exchange rate per day, and amounts rounded to nice local values"]} eyebrow="Which currency · Currencies & Exchange Rates" title="We rebuilt the hidden exchange rates, and found a scam trace"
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

      {/* 8 · Time */}
      <TabSlide no={8} page={5} insights={["Every timestamp follows one office-hours curve on the sender's local clock", "Each week takes one of 6 fixed volume levels; weekends get about a third"]} eyebrow="When · Time & Calendar" title="Payments keep office hours in every country"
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

      {/* 9 · Routing */}
      <TabSlide no={9} page={6} insights={["Route length follows the 1/e decay; middle banks come from partner lists, hubs weighted up", "Each bank adds its own fixed delay; Covered is set per bank pair; '…' is added at random"]} eyebrow="Which route · Routing & Speed" title="Routes are simple: most go direct, and hubs sit in the middle"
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

      {/* 10 · Correspondent */}
      <TabSlide no={10} page={7} insights={["Third-currency routes pass a middle bank in that currency's home zone", "Scam payments go to bank pairs the sender's bank has not used before"]} eyebrow="Which route · Correspondent Banking" title="A currency never leaves home, and scams use new bank routes"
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

      {/* 11 · Mistakes */}
      <TabSlide no={11} page={8} insights={["A typo moves the decimal point of a normal amount, sized like the original's typos", "Duplicates are 2–5 exact copies within 2 hours; recalls are a random label"]} eyebrow="What goes wrong · Mistakes & Recalls" title="Typos are rare but carry 18% of all money"
        rules={[
          { id: "E1", text: "A typo is a normal amount with the decimal point in the wrong place", conf: "Strong" },
          { id: "E3", text: "Duplicates are 2–5 exact copies of one payment, sent within 2 hours", conf: "Exact" },
          { id: "E5", text: "The first-digit (Benford) test catches duplicates, not typos", conf: "Strong" },
        ]}
        how="We compared each typo with the sender's usual amount, grouped exact copies, and tested first digits."
        meaning="Most typos are small, but a few move billions: one “10,000× your usual” check catches 93% of typo money. Duplicates are copies minutes apart, so a 2-hour copy check stops them. The auditor's first-digit test misses typos, because moving a decimal never changes the first digit."
        chartTitle="Most typos are small; the money is in the few huge ones" chartNote="Size of slip vs the sender's usual. Up: share of typos. Down: share of typo money."
        chart={<><Legend items={[{ label: "Share of typos (up)", color: TYPE_COLORS["Fat finger"] }, { label: "Share of typo money (down)", color: COLORS.rule }]} />
            <ResponsiveContainer width="100%" height={175}>
              <BarChart data={mirror} stackOffset="sign" margin={{ top: 6, right: 10, bottom: 0 }}>
                <CartesianGrid {...grid} />
                <XAxis dataKey="slip" {...axis} interval={0} />
                <YAxis {...axis} width={44} tickFormatter={(v) => `${Math.abs(v)}%`} />
                <ReferenceLine y={0} stroke="#999" />
                <Bar dataKey="count" stackId="a" fill={TYPE_COLORS["Fat finger"]} isAnimationActive={false} />
                <Bar dataKey="money" stackId="a" fill={COLORS.rule} isAnimationActive={false} />
              </BarChart>
            </ResponsiveContainer></>}
        stack
        second={{ title: "Only duplicates break Benford's law", note: "Share of amounts starting with each digit. Dashed = Benford's law.",
          chart: <><Legend items={BENFORD_LINES.map((l) => ({ label: l.label, color: l.color, shape: l.dash ? ("dash" as const) : ("line" as const) }))} />
            <ResponsiveContainer width="100%" height={175}>
              <LineChart data={d.errors.benford.digits} margin={{ top: 6, right: 12, bottom: 0 }}>
                <CartesianGrid {...grid} />
                <XAxis dataKey="digit" {...axis} />
                <YAxis {...axis} domain={[0, 40]} ticks={[0, 20, 40]} tickFormatter={(v) => `${v}%`} width={36} />
                {BENFORD_LINES.map((l) => <Line key={l.key} dataKey={l.key} stroke={l.color} strokeWidth={l.width} strokeOpacity={l.key === "Fat finger" ? 0.55 : 1} strokeDasharray={l.dash ? "6 4" : undefined} dot={false} isAnimationActive={false} />)}
              </LineChart>
            </ResponsiveContainer></> }} />

      {/* 12 · Scams */}
      <TabSlide no={12} page={9} insights={["Scams are inserted after the payment is built: the receiver is swapped for a mule", "Romance: 2–8 payments, each about 1.5× the last; every scam type gets the original's delays"]} eyebrow="What goes wrong · Scams" title="Romance scams escalate, and scam money flows to poorer countries"
        rules={[
          { id: "S1", text: "Romance: a new person pays 2–8 times, about 4 minutes apart, each about 1.5× bigger", conf: "Strong" },
          { id: "S3", text: "All three scams carry the same traces of the mule swap", conf: "Strong" },
          { id: "S4", text: "Each 10× poorer country gets about 16× more scam money", conf: "Likely" },
        ]}
        how="We followed each romance victim's payments in order, and matched scam money to each receiving country's income."
        meaning="Each scam tells a different story but ends the same way: the money goes to a mule the victim never paid before. Romance victims are groomed into growing repeat payments, so stop the 2nd one; business scams copy normal invoices, so only the receiving account gives them away."
        chartTitle="Romance: each payment is about 1.5× the last" chartNote="All 500 romance scams, each payment vs the victim's first (1×). Line = typical scam; band = middle half."
        stack
        chart={<><Legend items={[{ label: "Typical scam (median)", color: TYPE_COLORS["Romance scam"], shape: "line" }, { label: "Middle half of scams", color: "#c7dcf5", shape: "box" }]} />
          <ResponsiveContainer width="100%" height={170}>
            <ComposedChart data={romanceRows} margin={{ top: 20, right: 30, left: 4, bottom: 0 }}>
              <CartesianGrid {...grid} />
              <XAxis dataKey="label" {...axis} interval={0} />
              <YAxis {...axis} scale="log" domain={[1, 30]} ticks={[1, 2, 5, 10, 20]} tickFormatter={(v) => `${v}×`} width={36} allowDataOverflow />
              <Area dataKey="band" stroke="none" fill="#c7dcf5" fillOpacity={0.8} isAnimationActive={false} />
              <Line dataKey="median" stroke={TYPE_COLORS["Romance scam"]} strokeWidth={3} dot={{ r: 4, fill: TYPE_COLORS["Romance scam"], stroke: "#fff", strokeWidth: 2 }} isAnimationActive={false}>
                <LabelList dataKey="median" position="top" offset={8} formatter={(v) => `${Number(v).toFixed(1)}×`} style={{ fontSize: 11, fontWeight: 700, fill: "#333d3e" }} />
              </Line>
            </ComposedChart>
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

      {/* 13 · Mules */}
      <TabSlide no={13} page={10} insights={["One shared pool of mules, taken from the customer list, serves all three scam types", "CEO and invoice scams go to new countries and new bank pairs"]} eyebrow="What goes wrong · Mule Network" title="One shared pool of mules, visible only to the network"
        rules={[
          { id: "N1", text: "1,068 mule accounts take all three scam types", conf: "Strong" },
          { id: "N2", text: "Mules are recruited from existing customers (109× more likely if on the customer list)", conf: "Strong" },
          { id: "N3", text: "Business-fraud victims sit in the busy centre (83–92%); romance victims at the edge (6%)", conf: "Likely" },
        ]}
        how="We linked victims and mules into one network and measured who sits in its busy core."
        meaning="Romance scams sit at the edge: one-to-one, with isolated people (79% had never paid anyone before). CEO and invoice fraud sit at the centre: busy firms, where one fake invoice hides among real ones. Both end at the same shared mules, which only the network can see."
        chartTitle={`The biggest ring: ${d.network.ring.victims} victims, ${d.network.ring.mules} mules`} chartNote="Circles = victims; squares = mules; lines = scam payments."
        chart={<><Legend items={[{ label: "Romance victim", color: TYPE_COLORS["Romance scam"], shape: "dot" }, { label: "CEO-scam victim", color: TYPE_COLORS["CEO scam"], shape: "dot" }, { label: "Invoice-fraud victim", color: TYPE_COLORS["Invoice fraud"], shape: "dot" }, { label: "Mule account", color: COLORS.rule }]} />
          <RingGraph nodes={d.network.ring.nodes} edges={d.network.ring.edges} height={345} /></>}
        stack
        second={{ title: "Mules come from the customer list", note: "Accounts whose number is on the hidden customer list.",
          chart: <div style={{ fontSize: 16 }}><MeterList rows={[
            { label: "Mule accounts", value: d.network.kpis.muleInList, color: COLORS.rule, display: fmtPct(d.network.kpis.muleInList, 0) },
            { label: "Ordinary receivers", value: d.network.kpis.receiverInList, color: COLORS.muted, display: fmtPct(d.network.kpis.receiverInList, 0) },
          ]} /></div> }} />

      {/* 14 · design choices: the fine-tuning that took the generator from rules to a close copy */}
      <PlainSlide no={14} eyebrow="Our generator · fine-tuning" title="Every fine-tuning step started from a gap we measured">
        <div className={styles.card} style={{ flex: 1, minHeight: 0, padding: "10px 20px" }}>
          <table className={`${styles.scoreTable} ${styles.tuneTable}`}>
            <thead><tr><th>Gap we measured</th><th>How we tuned it</th><th>Result</th></tr></thead>
            <tbody>
              {[
                ["Free text is scored on length, words and digits, and ours missed", "Rebuilt text from the original's layouts, filled with words of exactly the same length", "Text score 95.0 → 99.8"],
                ["One typo was worth $690B, making the typo mean 8.7× the original's", "Chose each decimal shift so typo amounts follow the original's, capped at $15.7B", "Typo mean $65M vs $90M (was 8.7×)"],
                ["Too many huge ordinary payments: 89 above $100M per 1M rows vs 13", "Mapped the top 1% of amounts onto the original's top-1% values, by rank", "Mean $97.0K vs $97.2K"],
                ["Busy and quiet senders spread differently from the original", "Thinned each customer's activity at random, then calibrated per bank", "Sender gap 0.019 → 0.005 (noise floor 0.002)"],
                ["Bank network too loose: clustering 0.34 vs 0.47", "Kept every bank pair with 2+ payments, plus one-off links by sender size", "Clustering 0.44"],
                ["Our 1M sample had no domestic scams, but the full 10M does", "Tuned scam rates on all 10M rows, not the 1M sample", "Domestic CEO 2.2% vs 1.3%, romance 3.8% vs 3.0%"],
                ["Scam money arrived as fast as normal money", "Gave each scam type the original's delays", "Median CEO 747 s vs 741 s, romance 1,272 s vs 1,148 s"],
              ].map(([g, t, r]) => <tr key={g}><td>{g}</td><td>{t}</td><td>{r}</td></tr>)}
            </tbody>
          </table>
        </div>
        <div className={`${styles.box} ${styles.how}`} style={{ marginTop: 14 }}>
          <strong>Tried and dropped</strong>Reusing each sender's own text (the original does this 72% of the time) added spikes to the text scores, so we kept fresh text per payment.
        </div>
      </PlainSlide>

      {/* 15 · results */}
      <PlainSlide no={15} eyebrow="Our generator · evaluation and results" title="95.93 on the leaderboard, and every round fixed a rule we could name">
        <div className={`${styles.cards} ${styles.statRow} ${styles.statSmall}`} style={{ gridTemplateColumns: "repeat(4, minmax(0, 1fr))", marginBottom: 14 }}>
          {[
            ["0.0095", "mean Jensen–Shannon distance, 51 column measures"],
            ["0.001", "mean Theil's U gap between column pairs"],
            ["0.005 · 0.006", "sender and receiver activity distance"],
            ["148K vs 150K", "distinct senders, generated vs original"],
          ].map(([v, l]) => (
            <div key={l} className={styles.stat}><span className={styles.statValue}>{v}</span><span className={styles.statLabel}>{l}</span></div>
          ))}
        </div>
        <div className={styles.columns} style={{ gridTemplateColumns: "1fr 1fr", flex: 1, minHeight: 0 }}>
          <div className={styles.card} style={{ display: "flex", flexDirection: "column", gap: 10 }}>
            <p className={styles.cardTitle}>Leaderboard, submission by submission</p>
            <table className={styles.scoreTable}>
              <thead><tr><th>Submission</th><th>Network<small>20%</small></th><th>Distrib.<small>64%</small></th><th>Text<small>16%</small></th><th>Total</th></tr></thead>
              <tbody>
                <tr><td>1 · rules from the preliminary round</td><td>89.4</td><td>96.0</td><td>95.0</td><td>94.52</td></tr>
                <tr><td>2 · text scored as numbers</td><td>88.6</td><td>96.4</td><td>99.8</td><td>95.39</td></tr>
                <tr className={styles.scoreFinal}><td>3 · final: amounts, banks, Covered pairs</td><td>88.3</td><td>97.4</td><td>99.7</td><td>95.93</td></tr>
              </tbody>
            </table>
            <ul className={styles.list} style={{ fontSize: 17, marginTop: 4 }}>
              <li><strong>Round 2:</strong> text rebuilt from the original's layouts. Text 95.0 → 99.8.</li>
              <li><strong>Round 3:</strong> amounts, banks, Covered pairs and scam delays. Distributions 96.4 → 97.4.</li>
            </ul>
          </div>
          <div className={styles.card} style={{ display: "flex", flexDirection: "column", minHeight: 0 }}>
            <p className={styles.cardTitle} style={{ marginBottom: 2 }}>Our five largest gaps vs chance</p>
            <p className={styles.panelNote} style={{ margin: "0 0 2px" }}>Jensen–Shannon distance (0 = identical). Grey = two random 1M samples of the original compared with each other: the noise floor.</p>
            <ResponsiveContainer width="100%" height={258}>
              <BarChart data={NOISE_FLOOR} layout="vertical" margin={{ top: 0, right: 38, bottom: 0, left: 0 }} barGap={2} barCategoryGap={14}>
                <CartesianGrid {...grid} horizontal={false} vertical />
                <XAxis type="number" {...axis} domain={[0, 0.035]} ticks={[0, 0.01, 0.02, 0.03]} tickFormatter={(v) => Number(v).toFixed(2)} />
                <YAxis type="category" dataKey="group" {...axis} width={140} interval={0} tick={{ fontSize: 14, fill: COLORS.inkMuted }} />
                <Bar dataKey="gap" fill={COLORS.rule} barSize={16} isAnimationActive={false}>
                  <LabelList dataKey="gap" position="right" formatter={(v) => Number(v).toFixed(3)} style={{ fontSize: 13, fontWeight: 700, fill: "#333d3e" }} />
                </Bar>
                <Bar dataKey="floor" fill="#b9c4c6" barSize={16} isAnimationActive={false} />
              </BarChart>
            </ResponsiveContainer>
            <p className={styles.panelNote} style={{ margin: "6px 0 0", fontSize: 14, color: "var(--color-ink)" }}>Banks & countries sit at the noise floor, and the groups not shown have gaps of 0.006 or less. The one clear gap is how bank pairs repeat (0.030 vs 0.001).</p>
          </div>
        </div>
        <div className={`${styles.box} ${styles.meaning}`} style={{ marginTop: 14 }}>
          <strong>What this gives Swift</strong>A synthetic dataset that keeps the rules and the fraud fingerprints, scored 95.93, with 0 records copied. Swift and banks can test fraud detection and new products without touching real customer data.
        </div>
      </PlainSlide>

      {/* 16 · Conclusion */}
      <PlainSlide no={16} eyebrow="Final takeaway" title="Fraud ends at the receiving side, and only the network can see it">
        <div className={styles.takeawayGrid}>
          <div className={`${styles.card} ${styles.takeaway} ${styles.takeawayHero}`}>
            <span className={styles.takeawayValue}>49% vs 0.3%</span>
            <p className={styles.cardTitle}>Only the network sees the mule</p>
            <p className={styles.cardText}>Every scam ends at a mule on the receiving side. For CEO scams, the network knows the receiver is a mule 49% of the time; one bank alone, 0.3%.</p>
          </div>
          {[
            ["68–84%", "Scams use bank routes never seen before", "vs 13% of normal payments; bank codes alone reveal it."],
            ["109×", "Mules are existing customers", "Onboarding checks can't stop them; only their behaviour gives them away."],
            ["15 min", "Half of scam payments are still in flight", "53% after 15 minutes vs 28% normally: time to stop them before the money is final."],
            ["4% vs 19%", "Scams almost never pay in the receiver's currency", "A free check on every payment."],
            ["211×", "Swift's first faster markets are scam hotspots", "Pakistan receives 211× its fair share of scams."],
          ].map(([v, t, x]) => (
            <div key={t} className={`${styles.card} ${styles.takeaway}`}>
              <span className={styles.takeawayValue}>{v}</span>
              <p className={styles.cardTitle}>{t}</p>
              <p className={styles.cardText}>{x}</p>
            </div>
          ))}
        </div>
        <div className={styles.refs}>
          <strong>References</strong>
          <ol>{REFS.map((r) => <li key={r.url}>{r.apa} <a href={r.url}>{r.url}</a></li>)}</ol>
        </div>
      </PlainSlide>

      {/* 17 · actions: how the network catches fraud */}
      <PlainSlide no={17} eyebrow="Actions" title="Five ways Swift's network can stop fraud">
        <div className={styles.actionList}>
          {[
            ["Flag receivers that already took scam money", "When any bank confirms a scam, the receiving account is flagged for everyone; the next payment to it raises an alert, at whichever bank sends it. 36–57× more precise than textbook laundering alerts (0.2% real).", "49% vs 0.3%", "CEO scams where the network vs one bank knows the receiver is a mule (invoice fraud: 54%)"],
            ["Spot brand-new bank-to-bank routes", "Swift sees every bank pair and needs bank codes only, no customer data. On its own it flags about 1 normal payment in 8, so combine it with the other signals.", "68–84%", "of scam payments use a bank pair never seen before, vs 13% of normal payments"],
            ["Rank receiving banks by past scam rate", "Mules cluster at a few banks. Ranked on the first 58 days, tested on the last 34.", "1% → 49%", "watching banks with 1% of traffic catches 49% of later scams"],
            ["Link mules across banks", "Each victim's bank sees one odd payment; the network sees one account collecting from many unrelated payers.", "22 victims", "paid one mule; the biggest ring ties 34 victims to 13 mules"],
            ["Act inside the in-flight window", "Mules sit at slower banks, so Swift can alert the receiving bank to hold the payment before settlement makes it final.", "53% vs 28%", "of scam vs normal payments still in flight after 15 minutes"],
          ].map(([t, x, v, l], i) => (
            <div key={t} className={styles.actionRow}>
              <span className={styles.cardNum}>{i + 1}</span>
              <div><p className={styles.actionTitle}>{t}</p><p className={styles.actionText}>{x}</p></div>
              <div className={styles.actionStat}><span className={styles.actionValue}>{v}</span><span className={styles.actionLabel}>{l}</span></div>
            </div>
          ))}
        </div>
      </PlainSlide>
      {/* 18 · thank you: dark closing slide with the team's picture */}
      <Frame>
        <section className={`${styles.slide} ${styles.thanks}`}>
          <div className={styles.thanksText}>
            <span className={styles.thanksTeam}>Amaze Amaze Amaze</span>
            <p className={styles.thanksTitle}>Thank you</p>
            <p className={styles.thanksLine}>One bank sees a victim.<br /><strong>Swift sees the mule.</strong></p>
            <span className={styles.thanksPill}>Questions welcome</span>
          </div>
          <div className={styles.thanksArt}><img src="/deck/thanks.png" alt="" /></div>
          <div className={styles.thanksFoot}><span>SwiftSight · Swift × UMDAC Datathon 2026</span><span>18 / {TOTAL}</span></div>
        </section>
      </Frame>

      {/* 19 · Risk */}
      <TabSlide no={19} page={11} insights={["Mules are picked from customers in every country: Egypt most, the UK and Germany too", "Scam money lands by country with the original's shares, so poorer countries get most"]} eyebrow="Where the money lands · Country & Bank Risk" title="Scam risk is concentrated on the receiving side"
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

      {/* 20 · Settlement */}
      <TabSlide no={20} page={12} insights={["Each payment's time is the sum of its banks' fixed delays plus a small random draw", "Scam payments wait longer, because mules sit at slower banks"]} eyebrow="After it is sent · Settlement & Liquidity" title="Moving the money costs cash, and scam money moves slowly"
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

      {/* 21 · Cost */}
      <TabSlide no={21} page={13} insights={["Conversion counts follow from the currencies of the banks on each route", "Middle banks, high-risk ones included, come from the partner lists"]} eyebrow="What it costs · Cost & Risk" title="In money terms, the route drives cost and hides risk"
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

      {/* 22 · Swift Goals */}
      <TabSlide no={22} page={14} insights={["Direct payments: 97% arrive within 1 hour; 5-bank routes: 91%", "Only 67% arrive within 10 minutes, so that faster bar is not met yet", "Pakistan gets 211× its fair share of scams; the USA only 0.03×"]} insightsLabel="Key insights" eyebrow="Why it matters to Swift · Swift Goals Scorecard" title="Payments are fast enough; the risk is where they go"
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

      {/* 23 · Action */}
      <TabSlide no={23} page={15} insights={["All five controls together raise about 116 alerts a day across the network", "The habit-break check needs no shared data, only the bank's own customer", "About half of scam payments are still in flight after 15 minutes"]} insightsLabel="Key insights" eyebrow="How to stop it · Stop the Money" title="Five controls stop most problem money for about 116 alerts a day"
        rules={[
          { id: "P2", text: "Sending bank: amount, copy and romance checks (stopping at payment 2 saves 95%)", conf: "Strong" },
          { id: "P3", text: "Network: the receiver already took scam money (49% of CEO scams vs 0.3% for one bank)", conf: "Strong" },
          { id: "P4", text: "Habit break: a new country plus a record amount appear in 11% of CEO scams vs 0.5% normally", conf: "Strong" },
        ]}
        how="We tested each control on the labelled data, matched it to the fingerprint it relies on, and counted its alerts."
        meaning="Act within minutes, before the money settles and becomes final. Sending banks stop typos, copies and romance alone; CEO and invoice fraud need shared intelligence."
        chartTitle="Only the network sees CEO and invoice fraud" chartNote="Share caught. Open = one bank alone; filled = whole network."
        chart={<DotPlot rows={catchRows} domain={[0, 100]} ticks={[0, 25, 50, 75, 100]} format={(v) => fmtPct(v, v < 1 && v > 0 ? 1 : 0)} fromLabel="One bank alone" toLabel="Whole network" labelWidth={180} rowHeight={25} width={760} />}
        stack
        second={{ title: "Each problem leaves its own fingerprint, so each gets its own control", note: "% of payments with each trace. Teal = more than normal, pink = less.",
          chart: <div className={styles.fingerprint}><HeatTable rows={fingerprintRows} rowKey="trait" baseline="Normal" columns={FP_COLS} /></div> }} />

    </div>
  );
}
