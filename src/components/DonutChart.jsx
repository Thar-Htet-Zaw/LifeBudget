import { useShowValues, useIsPhone, valueLabel, textWidth } from '../lib/chartValues.js'
import { formatBaht } from '../lib/format.js'

// Donut chart drawn with plain SVG circles (no chart library needed).
// segments: [{ key, color, share, amount?, label? }]  where share is 0..1
// With "Show values" on, each slice gets a small badge with its amount.
// Slices too thin for a badge are skipped; the legend beside the chart lists every amount.
const FS = 10.5

export default function DonutChart({ segments, centerTop, centerBottom , valuesId }) {
  const [show] = useShowValues(valuesId)
  const phone = useIsPhone()
  const size = 180
  const stroke = 26
  const r = (size - stroke) / 2
  const c = size / 2
  const circumference = 2 * Math.PI * r
  const pad = show ? 22 : 0
  let offset = 0

  const badges = []
  let start = 0
  for (const s of segments) {
    const len = s.share * circumference
    if (show && s.amount != null && s.share > 0) {
      const text = valueLabel(s.amount, phone)
      const w = textWidth(text, FS) + 10
      if (len >= w + 4) {
        const mid = ((start + len / 2) / circumference) * 2 * Math.PI - Math.PI / 2
        badges.push({ key: s.key, text, w, x: c + r * Math.cos(mid), y: c + r * Math.sin(mid), color: s.color })
      }
    }
    start += len
  }

  return (
    <svg width={size + pad * 2} height={size + pad * 2} viewBox={`${-pad} ${-pad} ${size + pad * 2} ${size + pad * 2}`}
      role="img" aria-label="Expense breakdown by category">
      <circle cx={c} cy={c} r={r} fill="none" stroke="#E8EEFA" strokeWidth={stroke} />
      <g transform={`rotate(-90 ${c} ${c})`}>
        {segments.map((s) => {
          const length = s.share * circumference
          const circle = (
            <circle
              key={s.key}
              cx={c}
              cy={c}
              r={r}
              fill="none"
              stroke={s.color}
              strokeWidth={stroke}
              strokeDasharray={`${length} ${circumference - length}`}
              strokeDashoffset={-offset}
            >
              {s.amount != null && <title>{`${s.label || s.key}: ${formatBaht(Math.round(s.amount))}`}</title>}
            </circle>
          )
          offset += length
          return circle
        })}
      </g>
      {badges.map((b) => (
        <g key={b.key} className="donut-badge">
          <rect x={b.x - b.w / 2} y={b.y - 9} width={b.w} height={18} rx="9" fill="#fff" stroke={b.color} strokeWidth="1.5" />
          <text x={b.x} y={b.y + 3.8} textAnchor="middle" className="bar-value" fill="#14264F">{b.text}</text>
        </g>
      ))}
      <text x={c} y={size * 0.46} textAnchor="middle" className="donut-top">{centerTop}</text>
      <text x={c} y={size * 0.60} textAnchor="middle" className="donut-bottom">{centerBottom}</text>
    </svg>
  )
}
