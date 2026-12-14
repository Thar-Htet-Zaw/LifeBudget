import { useId, useState } from 'react'
import { searchCommunity } from '../../lib/communityData.js'
import { HomeIcon, PlusIcon, SearchIcon } from '../../components/icons.jsx'
import { formatBaht } from '../../lib/format.js'

// Name field that suggests places other students entered.
export default function NameAutocomplete({ value, onChange, onPick, error }) {
  const id = useId()
  const [open, setOpen] = useState(false)
  const [active, setActive] = useState(0)
  const hits = searchCommunity(value)
  const show = open && hits.length > 0

  function pick(entry) { onPick(entry); setOpen(false) }
  function onKeyDown(e) {
    if (!show) return
    if (e.key === 'ArrowDown') { e.preventDefault(); setActive((a) => (a + 1) % hits.length) }
    else if (e.key === 'ArrowUp') { e.preventDefault(); setActive((a) => (a - 1 + hits.length) % hits.length) }
    else if (e.key === 'Enter') { e.preventDefault(); pick(hits[active]) }
    else if (e.key === 'Escape') setOpen(false)
  }

  return (
    <div className="field autocomplete">
      <label htmlFor={id}>Accommodation name</label>
      <div className={'input' + (error ? ' has-error' : '')}>
        <SearchIcon size={16} />
        <input id={id} value={value} placeholder="Type a dorm, condo or apartment name" autoComplete="off"
          role="combobox" aria-expanded={show} aria-controls={id + '-list'}
          aria-activedescendant={show ? `${id}-opt-${active}` : undefined}
          onChange={(e) => { onChange(e.target.value); setOpen(true); setActive(0) }}
          onFocus={() => setOpen(true)} onBlur={() => setTimeout(() => setOpen(false), 150)} onKeyDown={onKeyDown} />
      </div>
      {error && <p className="field-error">{error}</p>}
      {show && (
        <div className="suggestions" id={id + '-list'} role="listbox">
          <p className="suggest-head">Found in LifeBudget community data (sample)</p>
          {hits.map((h, i) => (
            <button type="button" key={h.name} id={`${id}-opt-${i}`} role="option" aria-selected={i === active}
              className={'suggestion' + (i === active ? ' active' : '')} onMouseDown={(e) => e.preventDefault()} onClick={() => pick(h)}>
              <span className="icon-circle tone-blue sm"><HomeIcon size={16} /></span>
              <span className="grow"><strong>{h.name}</strong><span className="muted small">{h.location} · entered by {h.entries} users</span></span>
              <span className="small">{formatBaht(h.rentMin)} – {formatBaht(h.rentMax).slice(1)}</span>
            </button>
          ))}
          <button type="button" className="suggestion new" onMouseDown={(e) => e.preventDefault()} onClick={() => setOpen(false)}>
            <PlusIcon size={16} /> Use “{value.trim()}” as a new accommodation
          </button>
        </div>
      )}
    </div>
  )
}
