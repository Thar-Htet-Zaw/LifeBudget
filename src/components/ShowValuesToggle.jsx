import { Toggle } from './forms.jsx'
import { useShowValues } from '../lib/chartValues.js'

export default function ShowValuesToggle({ id }) {
  const [on, setOn] = useShowValues(id)
  return (
    <div className="show-values">
      <span onClick={() => setOn(!on)}>Show values</span>
      <Toggle checked={on} onChange={setOn} label="Show values on chart" />
    </div>
  )
}

// Chart title with the switch on the right. `id` must match the chart's valuesId.
export function ChartHead({ id, title, as: Tag = 'h2', children }) {
  return (
    <div className="chart-head">
      <Tag>{title}</Tag>
      <div className="chart-head-tools">
        {children}
        <ShowValuesToggle id={id} />
      </div>
    </div>
  )
}
