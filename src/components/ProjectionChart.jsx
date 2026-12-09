import { formatShort } from '../lib/format.js'

// Stacked bar chart of the total cost over time, drawn with plain SVG.
// bars: [{ label, total, segments: [{ key, color, value }] }]
// Picks a round step (1, 2, 2.5, 5 x 10^n) so the axis shows tidy numbers.
function niceStep(rawStep) {
  if (rawStep <= 0) return 1
  const power = Math.pow(10, Math.floor(Math.log10(rawStep)))
  for (const m of [1, 2, 2.5, 5, 10]) if (rawStep <= m * power) return m * power
  return 10 * power
}

export default function ProjectionChart({ bars }) {
  const width = 420, height = 220
  const left = 46, right = 10, top = 12, bottom = 34
  const plotW = width - left - right
  const plotH = height - top - bottom
  const highest = Math.max(...bars.map((b) => b.total))
  const step = niceStep(highest / 4)
  const max = step * Math.max(1, Math.ceil(highest / step))
  const ticks = []
  for (let t = 0; t <= max + 1e-9; t += step) ticks.push(t)
  const slot = plotW / bars.length
  const barW = slot * 0.55
  const y = (v) => top + plotH - (v / max) * plotH

  return (
    <svg viewBox={`0 0 ${width} ${height}`} className="chart-svg" role="img" aria-label="Projected total cost over time">
      {ticks.map((t) => (
        <g key={t}>
          <line x1={left} x2={width - right} y1={y(t)} y2={y(t)} stroke="#E8EEFA" />
          <text x={left - 8} y={y(t) + 4} textAnchor="end" className="axis-text">{formatShort(Math.round(t))}</text>
        </g>
      ))}
      {bars.map((b, i) => {
        const x = left + slot * i + (slot - barW) / 2
        let acc = 0
        return (
          <g key={b.label}>
            {b.segments.map((s) => {
              const h = (s.value / max) * plotH
              const rect = <rect key={s.key} x={x} y={y(acc + s.value)} width={barW} height={h} fill={s.color} />
              acc += s.value
              return rect
            })}
            <text x={x + barW / 2} y={height - 12} textAnchor="middle" className="axis-text">{b.label}</text>
          </g>
        )
      })}
    </svg>
  )
}
