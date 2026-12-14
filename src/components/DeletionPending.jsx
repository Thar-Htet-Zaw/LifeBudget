import { useState } from 'react'
import { useAuth } from '../auth/AuthProvider.jsx'
import { cancelDeletion, deletionDate } from '../lib/cloud.js'
import { AlertIcon } from './icons.jsx'
import { Note } from './forms.jsx'

// Replaces the app while an account is waiting to be deleted (3-day grace period).
export default function DeletionPending() {
  const { user, profile, setProfile, signOut } = useAuth()
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const when = deletionDate(profile.deletion_requested_at)
  async function restore() {
    setBusy(true); setError('')
    try { setProfile(await cancelDeletion(user.id)) } catch { setError('Could not restore your account. Please try again.'); setBusy(false) }
  }
  return (
    <div className="page">
      <div className="card empty-card deletion-card">
        <span className="icon-circle tone-red"><AlertIcon size={22} /></span>
        <p className="empty-title">Your account is scheduled for deletion</p>
        <p className="muted">
          It will be permanently deleted on <strong>{when.toLocaleString('en-GB', { dateStyle: 'medium', timeStyle: 'short' })}</strong>,
          together with your profile, estimates and saved plans. Changed your mind? Restore it now.
        </p>
        {error && <Note kind="error">{error}</Note>}
        <div className="modal-actions">
          <button type="button" className="btn btn-ghost" onClick={signOut}>Log out</button>
          <button type="button" className="btn btn-primary" disabled={busy} onClick={restore}>Restore my account</button>
        </div>
      </div>
    </div>
  )
}
