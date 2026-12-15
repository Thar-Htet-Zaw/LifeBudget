import { formatShort, formatBaht } from '../lib/format.js'
import { useShowValues, useIsPhone, useWidth, valueLabel } from '../lib/chartValues.js'

// Stacked bar chart of the total cost over time, drawn with plain SVG.
// bars: [{ label, total, segments: [{ key, color, value }] }]
// Picks a round step (1, 2, 2.5, 5 x 10^n) so the axis shows tidy numbers.
function niceStep(rawStep) {
  if (rawStep <= 0) return 1
  const power = Math.pow(10, Math.floor(Math.log10(rawStep)))
  for (const m of [1, 2, 2.5, 5, 10]) if (rawStep <= m * power) return m * power
  return 10 * power
}

export default function ProjectionChart({ bars , valuesId }) {
  const [show] = useShowValues(valuesId)
  const phone = useIsPhone()
  const [box, measured] = useWidth(420)
  // Drawn at the real width (at most 640 wide) so text stays readable on phones.
  const width = Math.min(measured, 640), height = width < 380 ? 200 : 220
  const left = 46, right = 10, top = show ? 26 : 12, bottom = 34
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
    <div ref={box} className="chart-box-svg">
    <svg viewBox={`0 0 ${width} ${height}`} width={width} height={height} className="chart-svg" role="img" aria-label="Projected total cost over time">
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
              const rect = <rect key={s.key} x={x} y={y(acc + s.value)} width={barW} height={h} fill={s.color}><title>{`${b.label}, ${s.label || s.key}: ${formatBaht(Math.round(s.value))}`}</title></rect>
              acc += s.value
              return rect
            })}
            {show && <text x={x + barW / 2} y={y(b.total) - 6} textAnchor="middle" className="bar-value" fill="#14264F">{valueLabel(b.total, phone)}</text>}
            <text x={x + barW / 2} y={height - 12} textAnchor="middle" className="axis-text">{b.label}</text>
          </g>
        )
      })}
    </svg>
    </div>
  )
}
