import { Link } from 'react-router-dom'

// Small footer on every app page. Google requires the home page to link to the privacy policy.
export default function SiteFooter() {
  return (
    <footer className="site-footer">
      <span>© 2026 LifeBudget · a student project by Team Capy</span>
      <nav aria-label="Legal">
        <Link to="/privacy">Privacy Policy</Link>
        <Link to="/terms">Terms of Use</Link>
      </nav>
    </footer>
  )
}
