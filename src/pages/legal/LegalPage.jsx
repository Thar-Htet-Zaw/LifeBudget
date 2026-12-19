import { Link } from 'react-router-dom'

export const UPDATED = '19 December 2026'
export const TEAM = 'Team Capy'
const REPO = 'https://github.com/Thar-Htet-Zaw/LifeBudget'

// Set VITE_CONTACT_EMAIL in Vercel to show an email address. Until then people are
// pointed to the project's GitHub page (they can open an issue there).
export function Contact() {
  const email = import.meta.env.VITE_CONTACT_EMAIL
  if (email) return <a href={`mailto:${email}`}>{email}</a>
  return <>the project page on <a href={`${REPO}/issues`} target="_blank" rel="noreferrer">GitHub</a> (open an issue)</>
}

export default function LegalPage({ title, intro, children }) {
  return (
    <div className="page legal">
      <header className="page-head">
        <h1>{title}</h1>
        <p className="muted">Last updated: {UPDATED}</p>
      </header>
      <article className="card legal-body">
        {intro && <div className="legal-summary">{intro}</div>}
        {children}
        <p className="legal-links muted small">
          See also: <Link to="/privacy">Privacy Policy</Link> · <Link to="/terms">Terms of Use</Link>
        </p>
      </article>
    </div>
  )
}
