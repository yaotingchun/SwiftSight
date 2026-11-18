import { COLORS, TYPE_COLORS } from "../../lib/colors";

export interface RingNode {
  id: string;
  role: "mule" | "victim";
  x: number;
  y: number;
  kind: string | null;
  degree: number;
}
export interface RingEdge {
  source: string;
  target: string;
  kind: string;
}

/** Static drawing of one scam ring: victims (circles, coloured by scam type) paying mule accounts (dark squares). */
export function RingGraph({ nodes, edges, height = 380 }: { nodes: RingNode[]; edges: RingEdge[]; height?: number }) {
  const W = 760, H = height, pad = 24;
  const xs = nodes.map((n) => n.x), ys = nodes.map((n) => n.y);
  const [x0, x1, y0, y1] = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)];
  const sx = (x: number) => pad + ((x - x0) / (x1 - x0 || 1)) * (W - 2 * pad);
  const sy = (y: number) => pad + ((y - y0) / (y1 - y0 || 1)) * (H - 2 * pad);
  const pos = new Map(nodes.map((n) => [n.id, { x: sx(n.x), y: sy(n.y) }]));
  return (
    <svg viewBox={`0 0 ${W} ${H}`} width="100%" role="img" aria-label="Scam ring network">
      {edges.map((e, i) => {
        const a = pos.get(e.source)!, b = pos.get(e.target)!;
        return <line key={i} x1={a.x} y1={a.y} x2={b.x} y2={b.y} stroke={TYPE_COLORS[e.kind] ?? COLORS.muted} strokeOpacity={0.55} strokeWidth={1.6} />;
      })}
      {nodes.map((n) => {
        const p = pos.get(n.id)!;
        if (n.role === "mule") {
          const s = 9 + Math.min(n.degree, 12);
          return <rect key={n.id} x={p.x - s / 2} y={p.y - s / 2} width={s} height={s} rx={3} fill={COLORS.rule} stroke="#fff" strokeWidth={2} />;
        }
        return <circle key={n.id} cx={p.x} cy={p.y} r={6} fill={TYPE_COLORS[n.kind ?? ""] ?? COLORS.muted} stroke="#fff" strokeWidth={2} />;
      })}
    </svg>
  );
}
