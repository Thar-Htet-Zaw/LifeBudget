import { useEffect, useRef, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { LogoMark, ChevronDownIcon, GearIcon, LogoutIcon, CloudIcon } from './icons.jsx'
import { useAuth } from '../auth/AuthProvider.jsx'

export const initials = (name, email) =>
  ((name || '').trim().split(/\s+/).filter(Boolean).slice(0, 2).map((w) => w[0]).join('') || (email || '?')[0]).toUpperCase()

function UserMenu() {
  const { user, profile, signOut, syncStatus } = useAuth()
  const [open, setOpen] = useState(false)
  const ref = useRef(null)
  const navigate = useNavigate()
  useEffect(() => {
    if (!open) return
    const close = (e) => { if (!ref.current?.contains(e.target)) setOpen(false) }
    const esc = (e) => e.key === 'Escape' && setOpen(false)
    document.addEventListener('mousedown', close); document.addEventListener('keydown', esc)
    return () => { document.removeEventListener('mousedown', close); document.removeEventListener('keydown', esc) }
  }, [open])
  const name = profile?.full_name || user.email
  return (
    <div className="user-menu" ref={ref}>
      {syncStatus === 'error' && <span className="sync-error" title="Could not save to your account. Changes are kept in this browser."><CloudIcon size={18} /> Not synced</span>}
      <button type="button" className="user-button" aria-haspopup="menu" aria-expanded={open} onClick={() => setOpen((o) => !o)}>
        <span className="avatar">{initials(profile?.full_name, user.email)}</span>
        <span className="user-name">{name}</span>
        <ChevronDownIcon size={16} />
      </button>
      {open && (
        <div className="menu" role="menu">
          <div className="menu-head"><strong>{profile?.full_name || 'Your account'}</strong><span className="muted small">{user.email}</span></div>
          <button type="button" role="menuitem" onClick={() => { setOpen(false); navigate('/settings') }}><GearIcon size={18} /> Settings</button>
          <button type="button" role="menuitem" className="danger" onClick={async () => { setOpen(false); await signOut(); navigate('/') }}><LogoutIcon size={18} /> Log out</button>
        </div>
      )}
    </div>
  )
}

export default function TopBar() {
  const { cloudEnabled, user, loading } = useAuth()
  return (
    <header className="topbar">
      <Link to="/" className="brand">
        <LogoMark />
        <span>LifeBudget</span>
      </Link>
      <span className="grow" />
      {cloudEnabled && !loading && (user ? <UserMenu /> : (
        <div className="auth-buttons">
          <Link to="/login" className="btn btn-ghost btn-sm">Log in</Link>
          <Link to="/signup" className="btn btn-primary btn-sm">Sign up</Link>
        </div>
      ))}
    </header>
  )
}
