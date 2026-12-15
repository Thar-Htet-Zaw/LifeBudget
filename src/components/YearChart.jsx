import { formatShort, formatBaht } from '../lib/format.js'
import { useShowValues, useIsPhone, useWidth, valueLabel, textWidth } from '../lib/chartValues.js'

const FS = 11 // value label font size

// Grouped bars per year: original (navy) vs with scenarios (blue).
export default function YearChart({ years , valuesId }) {
  // Draw at the real width so labels keep a readable size on phones and desktops.
  const [box, W] = useWidth(720)
  const [show] = useShowValues(valuesId)
  const phone = useIsPhone()
  const H = W < 500 ? 220 : 280, L = 52, B = 30
  const max = Math.max(...years.map((y) => Math.max(y.originalTotal, y.simulatedTotal)), 1)
  const power = Math.pow(10, Math.floor(Math.log10(max / 4)))
  const step = [1, 2, 2.5, 5, 10].map((x) => x * power).find((x) => x * 4 >= max)
  const slot = (W - L) / years.length

  // Value labels sit above each bar. When two labels side by side don't fit
  // (narrow screens, 5 years), they turn sideways and sit inside the bar.
  const labels = years.flatMap((y) => [valueLabel(y.originalTotal, phone), valueLabel(y.simulatedTotal, phone)])
  const widest = Math.max(...labels.map((t) => textWidth(t, FS)))
  const flat = widest <= slot / 2 - 6
  // Bars are made wide enough for their labels to sit centred above them without
  // touching. Width depends only on the screen, so turning values on/off doesn't move bars.
  const bw = flat ? Math.min(slot / 2 - 6, Math.max(Math.min(34, slot / 3), widest + 4)) : Math.min(34, slot / 3)
  const T = show && flat ? 26 : 12
  const top = step * 4, ph = H - B - T
  const y = (v) => T + ph - (v / top) * ph

  function value(x, v, color) {
    const text = valueLabel(v, phone)
    const barTop = y(v), barH = T + ph - barTop
    if (flat) return <text x={x} y={barTop - 6} textAnchor="middle" className="bar-value" fill={color}>{text}</text>
    const w = textWidth(text, FS)
    const inside = barH >= w + 10
    // Rotated -90°: text reads bottom-to-top, anchored near the bar's top.
    const ty = inside ? barTop + 6 + w : barTop - 4
    return (
      <text x={x + 4} y={ty} transform={`rotate(-90 ${x + 4} ${ty})`} className="bar-value"
        fill={inside ? '#fff' : color}>{text}</text>
    )
  }

  return (
    <div ref={box} className="year-chart-box">
    <svg viewBox={`0 0 ${W} ${H}`} width={W} height={H} className="year-chart" role="img" aria-label="Yearly cost, original and with scenarios">
      {[0, 1, 2, 3, 4].map((i) => (
        <g key={i}>
          <line x1={L} x2={W} y1={y(i * step)} y2={y(i * step)} stroke="#e8eefa" />
          <text x={L - 8} y={y(i * step) + 4} textAnchor="end" className="axis">{formatShort(i * step)}</text>
        </g>
      ))}
      {years.map((yr, i) => {
        const cx = L + slot * i + slot / 2
        const ox = cx - bw / 2 - 2, sx = cx + bw / 2 + 2
        return (
          <g key={yr.year}>
            <rect x={cx - bw - 2} y={y(yr.originalTotal)} width={bw} height={T + ph - y(yr.originalTotal)} rx="4" fill="#14264F"><title>{`Year ${yr.year} without changes: ${formatBaht(yr.originalTotal)}`}</title></rect>
            <rect x={cx + 2} y={y(yr.simulatedTotal)} width={bw} height={T + ph - y(yr.simulatedTotal)} rx="4" fill="#3B6FE0"><title>{`Year ${yr.year} with scenarios: ${formatBaht(yr.simulatedTotal)}`}</title></rect>
            {show && value(ox, yr.originalTotal, '#14264F')}
            {show && value(sx, yr.simulatedTotal, '#3B6FE0')}
            <text x={cx} y={H - 10} textAnchor="middle" className="axis">Year {yr.year}</text>
          </g>
        )
      })}
    </svg>
    </div>
  )
}

export function YearLegend() {
  return (
    <span className="legend-inline">
      <span className="legend-item"><span className="dot" style={{ background: '#14264F' }} /> Without changes</span>
      <span className="legend-item"><span className="dot" style={{ background: '#3B6FE0' }} /> With scenarios</span>
    </span>
  )
}
