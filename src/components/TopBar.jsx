import { Link } from 'react-router-dom'
import { LogoMark } from './icons.jsx'

export default function TopBar() {
  return (
    <header className="topbar">
      <Link to="/" className="brand">
        <LogoMark />
        <span>LifeBudget</span>
      </Link>
    </header>
  )
}
