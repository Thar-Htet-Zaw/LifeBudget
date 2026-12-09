import { NavLink } from 'react-router-dom'
import { HomeIcon, CalculatorIcon, CompareIcon, SlidersIcon, FileIcon, GearIcon } from './icons.jsx'

const MAIN = [
  { to: '/', label: 'Home', Icon: HomeIcon, end: true },
  { to: '/calculator', label: 'Expense Calculator', Icon: CalculatorIcon },
  { to: '/comparison', label: 'Comparison', Icon: CompareIcon },
  { to: '/simulation', label: 'Simulation', Icon: SlidersIcon },
]
const MORE = [
  { to: '/plans', label: 'Saved Plans', Icon: FileIcon },
  { to: '/settings', label: 'Settings', Icon: GearIcon },
]

function Item({ to, label, Icon, end }) {
  return (
    <NavLink to={to} end={end} className={({ isActive }) => 'nav-link' + (isActive ? ' active' : '')}>
      <Icon />
      <span>{label}</span>
    </NavLink>
  )
}

export default function Sidebar() {
  return (
    <nav className="sidebar" aria-label="Main navigation">
      {MAIN.map((l) => <Item key={l.to} {...l} />)}
      <hr className="nav-divider" />
      {MORE.map((l) => <Item key={l.to} {...l} />)}
      <p className="sidebar-note">Smarter choices today, a better tomorrow.</p>
    </nav>
  )
}
