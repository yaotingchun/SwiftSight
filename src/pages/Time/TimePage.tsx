import { CartesianGrid, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { CalendarHeatmap } from "../../components/charts/CalendarHeatmap";
import { axis, grid, tooltip } from "../../components/charts/chartTheme";
import { Callout, ChartCard, ChartGrid, KpiStrip, Legend, Loading, PageHeader, RuleList } from "../../components/ui";
/** Eight clearly different colours, one per country (the shared palette has two greens and two reds). */
const COUNTRY_COLORS = ["#2a78d6", "#eb6834", "#1baf7a", "#eda100", "#e87ba4", "#6250d6", "#27455c", "#8a5a00"];
import { fmtCompact, fmtPct } from "../../lib/format";
import { useData } from "../../lib/useData";
import type { MLData } from "../../lib/mlTypes";

interface TimeData {
  calendar: { monthEnd: number; payday: number; monthStart: number };
  curves: { country: string; utc: number[]; local: number[] }[];
  daily: { date: string; payments: number; weekend: boolean }[];
  anomalyRates: Record<string, number | string>[];
  kpis: { weekendRatio: number; startPerDay: number; endPerDay: number; holidays: number; first: string; last: string };
}
const COUNTRY = { US: "USA", GB: "UK", DE: "Germany", IN: "India", CN: "China", JP: "Japan", AU: "Australia", BR: "Brazil" } as Record<string, string>;

export function TimePage() {
  const { data, error } = useData<TimeData>("time");
  const { data: ml, error: mlError } = useData<MLData>("ml");
  if (!data || !ml) return <Loading error={error ?? mlError} />;
  const levels = ml.volume.levels;
  const k = data.kpis;
  const hours = (field: "utc" | "local") =>
    Array.from({ length: 24 }, (_, h) => Object.fromEntries([["hour", h], ...data.curves.map((c) => [c.country, c[field][h]])]));
  const legend = data.curves.map((c, i) => ({ label: COUNTRY[c.country], color: COUNTRY_COLORS[i % COUNTRY_COLORS.length], shape: "line" as const }));
  const hourChart = (field: "utc" | "local") => (
    <ResponsiveContainer width="100%" height={220}>
      <LineChart data={hours(field)} margin={{ right: 8 }}>
        <CartesianGrid {...grid} />
        <XAxis dataKey="hour" {...axis} ticks={[0, 6, 12, 18, 23]} tickFormatter={(h) => `${h}:00`} />
        <YAxis {...axis} unit="%" width={36} />
        <Tooltip {...tooltip} labelFormatter={(h) => `${h}:00`} formatter={(v) => fmtPct(Number(v))} />
        {data.curves.map((c, i) => <Line key={c.country} dataKey={c.country} name={COUNTRY[c.country]} stroke={COUNTRY_COLORS[i % COUNTRY_COLORS.length]} strokeWidth={1.8} dot={false} />)}
      </LineChart>
    </ResponsiveContainer>
  );
  return (
    <>
      <PageHeader eyebrow="Payment features · EPOCH_SECONDS" title="Time & Calendar"
        takeaway="Payments follow office hours in the sender's own time zone, dip at weekends, ignore holidays and move in weekly steps. Anomalies follow the same clock." />
      <KpiStrip items={[
        { value: `${k.first} – ${k.last}`, label: "period covered", note: "about 3 months" },
        { value: fmtPct(k.weekendRatio * 100, 0), label: "weekend volume vs a weekday", note: "Saturdays and Sundays are quiet" },
        { value: String(levels.length), label: "fixed weekly volume levels", note: `${fmtCompact(levels[0], 0)} to ${fmtCompact(levels[levels.length - 1], 1)} payments a week, set each Monday` },
        { value: String(k.holidays), label: "public holidays in the data", note: "every weekday looks like a normal day" },
      ]} />
      <RuleList rules={[
        { id: "T1", confidence: "Strong", limit: "Clocks are each country's January time: no summer-time switch, and Australia uses UTC+11.", title: "Payments follow office hours in the sender's own time zone", detail: "One daily curve for every country, shifted by its time zone.", evidence: "8 countries line up once we switch to local time; Australia fits +11, not +10" },
        { id: "T2", confidence: "Strong", title: "Weekends are quiet", detail: "Weekends get about a third of a weekday's payments.", evidence: `Weekend = ${fmtPct(k.weekendRatio * 100, 0)} of a weekday` },
        { id: "T3", confidence: "Strong", title: "There are no public holidays", detail: "Holidays look like any other weekday.", evidence: "No weekday is unusually quiet" },
        { id: "T4", confidence: "Strong", title: "Volume is set once a week, every Monday", detail: "Each week gets one of six fixed volume levels; no smooth growth.", evidence: `Every week sits within ${fmtPct(ml.volume.offLevelMax, 1)} of one of ${levels.length} levels (see the calendar)` },
      ]} />
      <ChartGrid>
        <ChartCard rules={["T1"]} title="Before: hour of day in world time (UTC)" howToRead="Weekday payments by hour on one world clock (UTC): every country peaks at a different time.">
          <Legend items={legend} />
          {hourChart("utc")}
        </ChartCard>
        <ChartCard rules={["T1"]} title="After: on each country's own clock, every country follows the same office-hours curve" howToRead="The same data on each country's own clock: all eight lines fall on top of each other.">
          <Legend items={legend} />
          {hourChart("local")}
        </ChartCard>
        <ChartCard wide rules={["T2", "T3", "T4"]} title="Every day of the quarter: weekly steps, quiet weekends, no holidays" howToRead="One square per day, one column per week; darker = more payments. Pale bottom rows are weekends.">
          <CalendarHeatmap width={900} days={data.daily.map((d) => ({ date: d.date, value: d.payments }))} marks={[{ date: "2023-07-04", label: "4 Jul" }]} />
        </ChartCard>
      </ChartGrid>
      <Callout>
        <p>Timing says nothing about fraud here: anomalies keep the same hours and days as normal payments, so time-of-day rules would not help.</p>
      </Callout>
    </>
  );
}
