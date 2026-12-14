import type { Argomento } from '../../types/antenna';

export const VB_W = 640;
export const VB_H = 280;

export interface SchematicCtx {
  mId: string;
  hatchId: string;
  activeParamKey: string | null;
  phase: number;
  isAnimating: boolean;
}

export function clamp(v: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, v));
}

export function val(
  params: Record<string, number>,
  arg: Argomento,
  name: string,
  fallback: number
): number {
  if (typeof params[name] === 'number' && !Number.isNaN(params[name])) {
    return params[name];
  }
  const found = arg.parametri?.find((p) => p.nome === name);
  return found ? found.default : fallback;
}

export function isActive(
  ctx: SchematicCtx,
  keys: string | string[]
): boolean {
  if (!ctx.activeParamKey) return false;
  if (Array.isArray(keys)) {
    return keys.includes(ctx.activeParamKey);
  }
  return ctx.activeParamKey === keys;
}

export interface DimLineProps {
  x1: number;
  y1: number;
  x2: number;
  y2: number;
  label: string;
  offset?: number;
  ext?: number;
  color?: string;
  markerId: string;
  highlighted?: boolean;
}

/**
 * CAD-style dimension line with extension lines, double arrowheads, and centered label.
 * Offset shifts perpendicular to (x1,y1)->(x2,y2) to the left-hand normal.
 */
export function DimensionLine({
  x1,
  y1,
  x2,
  y2,
  label,
  offset = 0,
  ext = 6,
  color = '#334155',
  markerId,
  highlighted = false,
}: DimLineProps) {
  const dx = x2 - x1;
  const dy = y2 - y1;
  const len = Math.hypot(dx, dy) || 1;
  const nx = -dy / len;
  const ny = dx / len;

  const ox1 = x1 + nx * offset;
  const oy1 = y1 + ny * offset;
  const ox2 = x2 + nx * offset;
  const oy2 = y2 + ny * offset;

  const sign = offset >= 0 ? 1 : -1;
  const ex1 = ox1 + nx * ext * sign;
  const ey1 = oy1 + ny * ext * sign;
  const ex2 = ox2 + nx * ext * sign;
  const ey2 = oy2 + ny * ext * sign;

  const mx = (ox1 + ox2) / 2;
  const my = (oy1 + oy2) / 2;
  const strokeColor = highlighted ? '#4f46e5' : color;
  const pillW = highlighted
    ? Math.max(44, label.length * 7.2 + 16)
    : Math.max(36, label.length * 6.4 + 12);
  const pillH = highlighted ? 22 : 18;
  const mStart = highlighted ? `${markerId}-active-start` : `${markerId}-start`;
  const mEnd = highlighted ? `${markerId}-active-end` : `${markerId}-end`;

  return (
    <g className="select-none">
      {offset !== 0 && (
        <>
          <line
            x1={x1}
            y1={y1}
            x2={ex1}
            y2={ey1}
            stroke={highlighted ? '#6366f1' : '#94a3b8'}
            strokeWidth={highlighted ? 1.25 : 0.85}
            strokeDasharray="2 2"
          />
          <line
            x1={x2}
            y1={y2}
            x2={ex2}
            y2={ey2}
            stroke={highlighted ? '#6366f1' : '#94a3b8'}
            strokeWidth={highlighted ? 1.25 : 0.85}
            strokeDasharray="2 2"
          />
        </>
      )}
      {highlighted && (
        <line
          x1={ox1}
          y1={oy1}
          x2={ox2}
          y2={oy2}
          stroke="#818cf8"
          strokeWidth={5.5}
          strokeOpacity={0.28}
          strokeLinecap="round"
        />
      )}
      <line
        x1={ox1}
        y1={oy1}
        x2={ox2}
        y2={oy2}
        stroke={strokeColor}
        strokeWidth={highlighted ? 2.2 : 1.15}
        markerStart={`url(#${mStart})`}
        markerEnd={`url(#${mEnd})`}
      />
      <rect
        x={mx - pillW / 2}
        y={my - pillH / 2}
        width={pillW}
        height={pillH}
        rx={highlighted ? 5 : 3}
        fill={highlighted ? '#4f46e5' : '#ffffff'}
        fillOpacity={highlighted ? 1 : 0.94}
        stroke={highlighted ? '#c4b5fd' : '#e2e8f0'}
        strokeWidth={highlighted ? 1.4 : 0.75}
      />
      <text
        x={mx}
        y={my + (highlighted ? 4 : 3.5)}
        textAnchor="middle"
        fontSize={highlighted ? 11.5 : 10.5}
        fontWeight={highlighted ? 700 : 600}
        fontFamily="ui-monospace, SFMono-Regular, Menlo, monospace"
        fill={highlighted ? '#ffffff' : strokeColor}
      >
        {label}
      </text>
    </g>
  );
}

export function GroundPlane({
  x1,
  y1,
  x2,
  y2,
  hatchId,
  thickness = 12,
}: {
  x1: number;
  y1: number;
  x2: number;
  y2: number;
  hatchId: string;
  thickness?: number;
}) {
  const w = Math.abs(x2 - x1);
  const x = Math.min(x1, x2);
  return (
    <g>
      <rect x={x} y={y1} width={w} height={thickness} fill={`url(#${hatchId})`} />
      <line x1={x1} y1={y1} x2={x2} y2={y2} stroke="#0f172a" strokeWidth={2.2} />
    </g>
  );
}

export function FeedTerminals({ x, y }: { x: number; y: number }) {
  return (
    <g>
      <circle cx={x} cy={y - 4} r={3} fill="#ffffff" stroke="#dc2626" strokeWidth={1.5} />
      <circle cx={x} cy={y + 4} r={3} fill="#ffffff" stroke="#dc2626" strokeWidth={1.5} />
    </g>
  );
}

export function CalloutBadge({
  x,
  y,
  text,
  tone = 'slate',
  highlighted = false,
}: {
  x: number;
  y: number;
  text: string;
  tone?: 'slate' | 'indigo' | 'amber';
  highlighted?: boolean;
}) {
  const palette = highlighted
    ? { bg: '#4f46e5', border: '#c4b5fd', fg: '#ffffff' }
    : {
        slate: { bg: '#f8fafc', border: '#cbd5e1', fg: '#334155' },
        indigo: { bg: '#eef2ff', border: '#c7d2fe', fg: '#3730a3' },
        amber: { bg: '#fffbeb', border: '#fde68a', fg: '#92400e' },
      }[tone];

  const h = highlighted ? 23 : 20;
  const w = highlighted
    ? Math.max(60, text.length * 6.9 + 18)
    : Math.max(54, text.length * 6.2 + 14);
  const dx = highlighted ? -2 : 0;
  const dy = highlighted ? -1.5 : 0;

  return (
    <g className="select-none">
      {highlighted && (
        <rect
          x={x + dx - 2.5}
          y={y + dy - 2.5}
          width={w + 5}
          height={h + 5}
          rx={6.5}
          fill="#818cf8"
          fillOpacity={0.28}
        />
      )}
      <rect
        x={x + dx}
        y={y + dy}
        width={w}
        height={h}
        rx={highlighted ? 5 : 4}
        fill={palette.bg}
        stroke={palette.border}
        strokeWidth={highlighted ? 1.5 : 1}
      />
      <text
        x={x + dx + w / 2}
        y={y + dy + (highlighted ? 15 : 13.5)}
        textAnchor="middle"
        fontSize={highlighted ? 10.8 : 10}
        fontWeight={highlighted ? 700 : 600}
        fontFamily="ui-monospace, SFMono-Regular, Menlo, monospace"
        fill={palette.fg}
      >
        {text}
      </text>
    </g>
  );
}
