import { COLORS } from "../../lib/colors";

interface TreeCellProps {
  x?: number;
  y?: number;
  width?: number;
  height?: number;
  name?: string;
  colors: Record<string, string>;
  /** Text under the name, keyed by name (e.g. "1,940 payments"). */
  notes: Record<string, string>;
}

/** Cell renderer for Recharts' Treemap: coloured block, name and figure when the block is big enough. */
export function TreeCell({ x = 0, y = 0, width = 0, height = 0, name = "", colors, notes }: TreeCellProps) {
  if (width <= 0 || height <= 0 || !colors[name]) return null;
  const big = width > 80 && height > 40;
  return (
    <g>
      <rect x={x} y={y} width={width} height={height} rx={4} fill={colors[name]} stroke="#fff" strokeWidth={2}>
        <title>{`${name}: ${notes[name]}`}</title>
      </rect>
      {big && (
        <>
          <text x={x + 10} y={y + 20} fontSize={12.5} fontWeight={700} fill="#fff">{name}</text>
          <text x={x + 10} y={y + 37} fontSize={11.5} fill="#fff" opacity={0.92}>{notes[name]}</text>
        </>
      )}
      {!big && width > 34 && height > 16 && (
        <text x={x + 5} y={y + 13} fontSize={9.5} fontWeight={700} fill={COLORS.ink}>{name.split(" ")[0]}</text>
      )}
    </g>
  );
}
