import { geoNaturalEarth1, geoPath } from "d3-geo";
import countries from "i18n-iso-countries";
import { useMemo } from "react";
import { feature } from "topojson-client";
import type { GeometryCollection, Topology } from "topojson-specification";
import world from "world-atlas/countries-110m.json";
import { COLORS } from "../../lib/colors";
import { useElementWidth } from "../../lib/useElementWidth";
import styles from "./WorldMap.module.css";

export interface MapBin {
  label: string;
  /** Lower bound (inclusive) of the value for this bin. */
  from: number;
  color: string;
}

interface WorldMapProps {
  /** Values keyed by ISO alpha-2 country code. */
  values: Record<string, { value: number; note: string; name: string }>;
  bins: MapBin[];
  /** Colour for countries with data but a value below the first bin. */
  zeroColor?: string;
  zeroLabel?: string;
}

const NO_DATA = "#f5f7f7";

/** Choropleth world map: each country coloured by the bin its value falls in. */
export function WorldMap({ values, bins, zeroColor = "#a9b6b9", zeroLabel = "No scam payments" }: WorldMapProps) {
  const [ref, measured] = useElementWidth<HTMLDivElement>();
  const width = measured || 900;
  const height = Math.round(width * 0.42);
  const shapes = useMemo(() => {
    const topo = world as unknown as Topology<{ countries: GeometryCollection<{ name: string }> }>;
    return feature(topo, topo.objects.countries).features.filter((f) => f.properties?.name !== "Antarctica");
  }, []);
  const path = useMemo(() => {
    const projection = geoNaturalEarth1().fitSize([width, height], { type: "FeatureCollection", features: shapes });
    return geoPath(projection);
  }, [width, height, shapes]);
  const colorFor = (v: number | undefined) => {
    if (v === undefined) return NO_DATA;
    const bin = [...bins].reverse().find((b) => v >= b.from);
    return bin ? bin.color : zeroColor;
  };
  return (
    <div ref={ref}>
      <svg viewBox={`0 0 ${width} ${height}`} width="100%" role="img" aria-label="World map">
        {shapes.map((f, i) => {
          const code = countries.numericToAlpha2(String(f.id ?? "")) ?? "";
          const d = values[code];
          return (
            <path key={`${f.id}-${i}`} d={path(f) ?? ""} fill={colorFor(d?.value)} stroke="#fff" strokeWidth={0.6}>
              <title>{d ? `${d.name}: ${d.note}` : `${f.properties?.name ?? code}: no payments in the data`}</title>
            </path>
          );
        })}
      </svg>
      <div className={styles.legend}>
        <span className={styles.key}><i style={{ background: zeroColor }} />{zeroLabel}</span>
        {bins.map((b) => <span key={b.label} className={styles.key}><i style={{ background: b.color }} />{b.label}</span>)}
        <span className={styles.key} style={{ color: COLORS.inkMuted }}><i style={{ background: NO_DATA, border: "1px solid #dde3e3" }} />Not in the data</span>
      </div>
    </div>
  );
}
