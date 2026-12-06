/* ==========================================================
   Лёгкие SVG-графики без библиотек (быстро и офлайн).
   LineChart — линии (неоновая розовая + голубая вторая, пунктир для цели).
   BarChart  — столбики.
   ========================================================== */
import { useId } from 'react'

export interface Series {
  values: (number | null)[] // null — нет данных в этой точке
  color?: string
  dashed?: boolean
  label?: string
}

const PINK = '#FF2D78'
const W = 340 // внутренняя ширина (масштабируется по ширине карточки)

function niceRange(all: number[], pad = 0.08): [number, number] {
  if (!all.length) return [0, 1]
  let lo = Math.min(...all)
  let hi = Math.max(...all)
  if (lo === hi) { lo -= 1; hi += 1 }
  const d = (hi - lo) * pad
  return [lo - d, hi + d]
}

const fmtNum = (n: number) => (Math.abs(n) >= 100 ? Math.round(n).toString() : (Math.round(n * 10) / 10).toString())

export function LineChart({ labels, series, height = 170, min, max }: {
  labels: string[]
  series: Series[]
  height?: number
  min?: number
  max?: number
}) {
  const gid = useId().replace(/:/g, '')
  const left = 34
  const top = 10
  const bottom = 22
  const h = height - top - bottom
  const all = series.flatMap((s) => s.values.filter((v): v is number => v !== null))
  let [lo, hi] = niceRange(all)
  if (min !== undefined) lo = min
  if (max !== undefined) hi = max
  const n = Math.max(labels.length, 1)
  const x = (i: number) => left + (n === 1 ? (W - left) / 2 : (i * (W - left - 8)) / (n - 1))
  const y = (v: number) => top + h - ((v - lo) / (hi - lo)) * h
  const ticks = [lo, (lo + hi) / 2, hi]
  const labelEvery = Math.ceil(n / 6)

  return (
    <svg viewBox={`0 0 ${W} ${height}`} width="100%" style={{ display: 'block', overflow: 'visible' }}>
      <defs>
        <filter id={`g${gid}`} x="-10%" y="-30%" width="120%" height="160%">
          <feGaussianBlur stdDeviation="3" result="b" />
          <feMerge><feMergeNode in="b" /><feMergeNode in="SourceGraphic" /></feMerge>
        </filter>
        <linearGradient id={`f${gid}`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={series[0]?.color ?? PINK} stopOpacity="0.25" />
          <stop offset="1" stopColor={series[0]?.color ?? PINK} stopOpacity="0" />
        </linearGradient>
      </defs>
      {ticks.map((tv, i) => (
        <g key={i}>
          <line x1={left} x2={W} y1={y(tv)} y2={y(tv)} stroke="#26262C" strokeWidth="1" />
          <text x={left - 6} y={y(tv) + 4} fill="#5C5C66" fontSize="10" textAnchor="end">{fmtNum(tv)}</text>
        </g>
      ))}
      {labels.map((l, i) => (i % labelEvery === 0 || i === n - 1) && (
        <text key={i} x={x(i)} y={height - 4} fill="#5C5C66" fontSize="10" textAnchor="middle">{l}</text>
      ))}
      {series.map((s, si) => {
        const pts = s.values.map((v, i) => (v === null ? null : [x(i), y(v)] as const)).filter(Boolean) as [number, number][]
        if (!pts.length) return null
        const d = pts.map((p, i) => `${i ? 'L' : 'M'}${p[0].toFixed(1)},${p[1].toFixed(1)}`).join(' ')
        const color = s.color ?? PINK
        const first = si === 0 && !s.dashed
        return (
          <g key={si}>
            {first && pts.length > 1 && (
              <path d={`${d} L${pts[pts.length - 1][0]},${top + h} L${pts[0][0]},${top + h} Z`} fill={`url(#f${gid})`} />
            )}
            <path d={d} fill="none" stroke={color} strokeWidth={s.dashed ? 1.5 : 2.5} strokeDasharray={s.dashed ? '5 5' : undefined}
              strokeLinecap="round" strokeLinejoin="round" filter={s.dashed ? undefined : `url(#g${gid})`} />
            {!s.dashed && pts.map((p, i) => <circle key={i} cx={p[0]} cy={p[1]} r={pts.length > 20 ? 0 : 3} fill={color} />)}
          </g>
        )
      })}
    </svg>
  )
}

export function BarChart({ labels, values, height = 140, color = PINK, highlightLast = true }: {
  labels: string[]
  values: number[]
  height?: number
  color?: string
  highlightLast?: boolean
}) {
  const top = 14
  const bottom = 20
  const h = height - top - bottom
  const maxV = Math.max(...values, 1)
  const n = Math.max(values.length, 1)
  const slot = W / n
  const bw = Math.min(28, slot * 0.6)
  return (
    <svg viewBox={`0 0 ${W} ${height}`} width="100%" style={{ display: 'block', overflow: 'visible' }}>
      {values.map((v, i) => {
        const bh = Math.max(v ? 3 : 0, (v / maxV) * h)
        const cx = slot * i + slot / 2
        const hi = highlightLast && i === n - 1
        return (
          <g key={i}>
            <rect x={cx - bw / 2} y={top + h - bh} width={bw} height={bh} rx={5} fill={color} opacity={hi ? 1 : 0.45}
              style={hi ? { filter: `drop-shadow(0 0 5px ${color})` } : undefined} />
            {v > 0 && <text x={cx} y={top + h - bh - 4} fill="#9A9AA5" fontSize="9.5" textAnchor="middle">{fmtNum(v)}</text>}
            <text x={cx} y={height - 4} fill="#5C5C66" fontSize="10" textAnchor="middle">{labels[i]}</text>
          </g>
        )
      })}
    </svg>
  )
}

/** Радар (колесо баланса): значения 0..max по осям; несколько слоёв. */
export function RadarChart({ axes, layers, max = 10, size = 300 }: {
  axes: { label: string; color?: string }[]
  layers: { values: number[]; color: string; fill?: boolean }[]
  max?: number
  size?: number
}) {
  const gid = useId().replace(/:/g, '')
  const c = size / 2
  const r = size / 2 - 44
  const n = axes.length
  const pt = (i: number, v: number) => {
    const a = (Math.PI * 2 * i) / n - Math.PI / 2
    return [c + Math.cos(a) * r * (v / max), c + Math.sin(a) * r * (v / max)] as const
  }
  const poly = (vals: number[]) => vals.map((v, i) => pt(i, v).join(',')).join(' ')
  return (
    <svg viewBox={`0 0 ${size} ${size}`} width="100%" style={{ display: 'block', maxWidth: size, margin: '0 auto', overflow: 'visible' }}>
      <defs>
        <filter id={`r${gid}`} x="-20%" y="-20%" width="140%" height="140%">
          <feGaussianBlur stdDeviation="3" result="b" /><feMerge><feMergeNode in="b" /><feMergeNode in="SourceGraphic" /></feMerge>
        </filter>
      </defs>
      {[2, 4, 6, 8, 10].map((lv) => <polygon key={lv} points={poly(axes.map(() => lv))} fill="none" stroke="#26262C" />)}
      {axes.map((_, i) => { const [x, y] = pt(i, max); return <line key={i} x1={c} y1={c} x2={x} y2={y} stroke="#26262C" /> })}
      {layers.map((l, k) => (
        <polygon key={k} points={poly(l.values)} fill={l.fill ? l.color : 'none'} fillOpacity={0.18} stroke={l.color}
          strokeWidth={2.2} strokeLinejoin="round" strokeDasharray={l.fill ? undefined : '5 4'} filter={l.fill ? `url(#r${gid})` : undefined} />
      ))}
      {axes.map((a, i) => {
        const [x, y] = pt(i, max + 2.6)
        return <text key={i} x={x} y={y + 4} fill={a.color ?? "#9A9AA5"} fontSize="17" fontWeight="600" textAnchor="middle">{a.label}</text>
      })}
    </svg>
  )
}
