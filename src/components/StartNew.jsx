import { useCallback, useRef, useState } from 'react'
import { useEscape } from './Dialogs.jsx'
import { PlusIcon } from './icons.jsx'

// Compare saved and current data, ignoring key order (the cloud database may reorder keys).
function stable(v) {
  if (Array.isArray(v)) return v.map(stable)
  if (v && typeof v === 'object') return Object.keys(v).sort().reduce((o, k) => ({ ...o, [k]: stable(v[k]) }), {})
  return v
}
export const sameData = (a, b) => JSON.stringify(stable(a)) === JSON.stringify(stable(b))

// "Start new …" on a results page. If the current work isn't saved as a plan (or has
// changes not saved to the plan it came from), ask first: save / update, start anyway, cancel.
//   active: the plan this work was loaded from (or null)
//   current: the data that would be saved (or a function returning it; checked on click)
//   openSave(): open the Save as Plan dialog   update(): update the active plan   reset(): start fresh
export function useStartNew({ what, active, current, openSave, update, reset }) {
  const [asking, setAsking] = useState(false)
  const pending = useRef(false)
  const cancelSave = useCallback(() => { pending.current = false }, []) // stable, safe in useCallback deps

  const button = (
    <button type="button" className="btn btn-ghost" onClick={() => {
      const data = typeof current === 'function' ? current() : current
      if (active && sameData(active.estimate, data)) reset()
      else setAsking(true)
    }}>
      <PlusIcon size={18} /> Start new {what}
    </button>
  )
  const dialog = asking && (
    <StartNewDialog what={what} activeName={active?.name}
      onCancel={() => setAsking(false)}
      onStartNew={() => { setAsking(false); reset() }}
      onSaveFirst={() => {
        setAsking(false)
        if (active) { update(); reset() } else { pending.current = true; openSave() }
      }} />
  )
  return {
    button, dialog,
    afterSave: () => { if (pending.current) { pending.current = false; reset() } }, // call after Save as Plan succeeds
    cancelSave, // call when the Save dialog is closed without saving
  }
}

function StartNewDialog({ what, activeName, onSaveFirst, onStartNew, onCancel }) {
  useEscape(onCancel)
  return (
    <div className="overlay" onMouseDown={(e) => e.target === e.currentTarget && onCancel()}>
      <div className="modal card" role="alertdialog" aria-modal="true" aria-labelledby="startnew-title">
        <span className="icon-circle tone-blue"><PlusIcon size={20} /></span>
        <h2 id="startnew-title">Start a new {what}?</h2>
        <p className="muted">
          {activeName
            ? <>You have changes that aren’t saved to “{activeName}”. If you start new, they will be lost.</>
            : <>Your current {what} isn’t saved as a plan. If you start new, it will be cleared.</>}
          {' '}Your saved plans are not affected.
        </p>
        <div className="modal-actions wrap">
          <button type="button" className="btn btn-ghost" onClick={onCancel} autoFocus>Cancel</button>
          <button type="button" className="btn btn-ghost" onClick={onStartNew}>Start new anyway</button>
          <button type="button" className="btn btn-primary" onClick={onSaveFirst}>{activeName ? 'Update plan first' : 'Save as plan first'}</button>
        </div>
      </div>
    </div>
  )
}
