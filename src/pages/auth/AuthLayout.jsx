import { Link } from 'react-router-dom'
import { LogoMark } from '../../components/icons.jsx'
import { useAuth } from '../../auth/AuthProvider.jsx'

// Two-column page used by Log in, Sign up and password screens.
export default function AuthLayout({ title, subtitle, children }) {
  const { cloudEnabled } = useAuth()
  return (
    <div className="auth-page">
      <aside className="auth-brand" aria-hidden="true">
        <Link to="/" className="brand"><LogoMark /><span>LifeBudget</span></Link>
        <div>
          <h2>Plan your student life with confidence.</h2>
          <p>Calculate living costs, compare places to live and save your plans across devices.</p>
        </div>
        <svg viewBox="0 0 420 200" className="auth-art">
          <rect x="0" y="90" width="90" height="110" fill="#9DB9E3" /><rect x="100" y="40" width="100" height="160" fill="#F3DDBF" />
          <rect x="210" y="70" width="80" height="130" fill="#C4D8F0" /><rect x="300" y="10" width="110" height="190" fill="#EFD2AA" />
          <g fill="#5B86D6" opacity=".75">
            <rect x="16" y="108" width="14" height="16" /><rect x="46" y="108" width="14" height="16" /><rect x="116" y="58" width="14" height="16" /><rect x="146" y="58" width="14" height="16" />
            <rect x="116" y="92" width="14" height="16" /><rect x="146" y="92" width="14" height="16" /><rect x="316" y="28" width="14" height="16" /><rect x="346" y="28" width="14" height="16" />
            <rect x="316" y="62" width="14" height="16" /><rect x="346" y="62" width="14" height="16" /><rect x="226" y="88" width="14" height="16" /><rect x="256" y="88" width="14" height="16" />
          </g>
        </svg>
      </aside>
      <main className="auth-main">
        <div className="auth-card">
          <Link to="/" className="brand auth-mobile-brand"><LogoMark /><span>LifeBudget</span></Link>
          <h1>{title}</h1>
          {subtitle && <p className="muted">{subtitle}</p>}
          {cloudEnabled ? children : (
            <div className="note note-info"><p>Accounts are not set up in this version of LifeBudget, so everything is saved in this browser. <Link to="/" className="link-button">Go to the app</Link></p></div>
          )}
        </div>
        <p className="auth-legal"><Link to="/privacy">Privacy Policy</Link> · <Link to="/terms">Terms of Use</Link></p>
      </main>
    </div>
  )
}
