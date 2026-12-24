/* "Save build" dialog: names the current build and stores / updates it in the local library. */
import { useEffect, useState } from 'react'
import { createPortal } from 'react-dom'
import { useApp } from '../state/AppState'
import { buildHasContent, defaultBuildName } from '../lib/share'
import { Icon } from './icons'

export function SaveDialog({ onClose }: { onClose: () => void }) {
  const { build, index, saved, currentSavedId, saveCurrentBuild } = useApp()
  const existing = saved.find((entry) => entry.id === currentSavedId)
  const [name, setName] = useState(existing?.name ?? defaultBuildName(index, build))
  const hasContent = buildHasContent(build)
  const trimmed = name.trim()
  const sameNameOther = saved.find((entry) => entry.name.trim().toLowerCase() === trimmed.toLowerCase() && entry.id !== currentSavedId)

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [onClose])

  const submit = () => {
    if (!hasContent || !trimmed) return
    saveCurrentBuild(trimmed)
    onClose()
  }

  return createPortal(
    <div className="modal-scrim" onMouseDown={onClose}>
      <form
        className="modal"
        role="dialog"
        aria-modal="true"
        aria-label="Save build"
        onMouseDown={(event) => event.stopPropagation()}
        onSubmit={(event) => {
          event.preventDefault()
          submit()
        }}
      >
        <div className="modal-head">
          <h3>{existing ? 'Save changes' : 'Save this build'}</h3>
          <button type="button" className="slot-x" onClick={onClose} aria-label="Close">
            <Icon name="x" size={12} />
          </button>
        </div>
        <p className="modal-sub">Builds are stored in this browser. To move one to another device, use “Copy link” or export it from the Saved builds tab.</p>
        <label className="field">
          <span>Build name</span>
          <input autoFocus value={name} onChange={(event) => setName(event.target.value)} maxLength={70} placeholder="e.g. Antonio · Bloody Tear rush" />
        </label>
        {existing ? <p className="modal-note">Updating your saved build “{existing.name}”.</p> : null}
        {sameNameOther ? <p className="modal-note">You already have a build named “{sameNameOther.name}” — this is saved as a separate copy.</p> : null}
        {!hasContent ? <p className="modal-warn">Your build is still empty — pick a weapon or a character first.</p> : null}
        <div className="modal-actions">
          <button type="button" className="btn btn-ghost" onClick={onClose}>
            Cancel
          </button>
          <button type="submit" className="btn btn-gold" disabled={!hasContent || !trimmed}>
            <Icon name="bookmark" size={15} /> {existing ? 'Save changes' : 'Save build'}
          </button>
        </div>
      </form>
    </div>,
    document.body,
  )
}
