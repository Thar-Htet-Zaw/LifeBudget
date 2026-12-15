import { Toggle } from './forms.jsx'
import { useShowValues } from '../lib/chartValues.js'

export default function ShowValuesToggle() {
  const [on, setOn] = useShowValues()
  return (
    <div className="show-values">
      <span onClick={() => setOn(!on)}>Show values</span>
      <Toggle checked={on} onChange={setOn} label="Show values on chart" />
    </div>
  )
}

// Chart title with the switch on the right. Pass `as="h3"` for smaller titles.
export function ChartHead({ title, as: Tag = 'h2', children }) {
  return (
    <div className="chart-head">
      <Tag>{title}</Tag>
      <div className="chart-head-tools">
        {children}
        <ShowValuesToggle />
      </div>
    </div>
  )
}
