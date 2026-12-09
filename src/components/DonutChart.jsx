// Donut chart drawn with plain SVG circles (no chart library needed).
// segments: [{ key, color, share }]  where share is 0..1
export default function DonutChart({ segments, centerTop, centerBottom }) {
  const size = 180
  const stroke = 26
  const r = (size - stroke) / 2
  const circumference = 2 * Math.PI * r
  let offset = 0

  return (
    <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} role="img" aria-label="Expense breakdown by category">
      <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="#E8EEFA" strokeWidth={stroke} />
      <g transform={`rotate(-90 ${size / 2} ${size / 2})`}>
        {segments.map((s) => {
          const length = s.share * circumference
          const circle = (
            <circle
              key={s.key}
              cx={size / 2}
              cy={size / 2}
              r={r}
              fill="none"
              stroke={s.color}
              strokeWidth={stroke}
              strokeDasharray={`${length} ${circumference - length}`}
              strokeDashoffset={-offset}
            />
          )
          offset += length
          return circle
        })}
      </g>
      <text x="50%" y="46%" textAnchor="middle" className="donut-top">{centerTop}</text>
      <text x="50%" y="60%" textAnchor="middle" className="donut-bottom">{centerBottom}</text>
    </svg>
  )
}
