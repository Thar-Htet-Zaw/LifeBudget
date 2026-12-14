import Stepper from '../../components/Stepper.jsx'

export default function ComparisonSteps({ current, canCompare, onSelect }) {
  return <Stepper steps={['Add accommodations', 'Compare results']} current={current} onSelect={onSelect} canOpen={(i) => i === 0 || canCompare} />
}
