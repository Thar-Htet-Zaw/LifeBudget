import { useState } from 'react'
import { useAuth } from '../auth/AuthProvider.jsx'
import { snapshot } from '../lib/storage.js'
import { UploadIcon, CheckIcon } from './icons.jsx'
import { Note } from './forms.jsx'

// Shown once after signing up / logging in when this browser has guest data.
export default function ImportDialog() {
  const { needsImport, resolveImport } = useAuth()
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  if (!needsImport) return null
  const s = snapshot()
  const items = []
  if (s.estimate?.food?.mode || s.estimate?.accommodation?.rent || s.estimate?.accommodation?.rentMin) items.push('Your expense estimate')
  const places = (s.comparison?.places || []).filter((p) => p.name).length
  if (places) items.push(`A comparison of ${places} accommodation${places > 1 ? 's' : ''}`)
  if (s.plans.length) items.push(`${s.plans.length} saved plan${s.plans.length > 1 ? 's' : ''}`)

  async function choose(doImport) {
    setBusy(true); setError('')
    try { await resolveImport(doImport) } catch { setError('Could not reach your account. Please try again.'); setBusy(false) }
  }

  return (
    <div className="overlay">
      <div className="modal card" role="dialog" aria-modal="true" aria-labelledby="import-title">
        <span className="icon-circle tone-blue"><UploadIcon size={22} /></span>
        <h2 id="import-title">We found data on this device</h2>
        <p className="muted">You used LifeBudget before logging in. Copy it into your account so it is saved everywhere?</p>
        <ul className="import-list">{items.map((t) => <li key={t}><CheckIcon size={16} /> {t}</li>)}</ul>
        <p className="muted small">If you skip, this device's guest data is removed and your account's data is shown instead.</p>
        {error && <Note kind="error">{error}</Note>}
        <div className="modal-actions">
          <button type="button" className="btn btn-ghost" disabled={busy} onClick={() => choose(false)}>Skip</button>
          <button type="button" className="btn btn-primary" disabled={busy} onClick={() => choose(true)}><UploadIcon size={18} /> Import to my account</button>
        </div>
      </div>
    </div>
  )
}
