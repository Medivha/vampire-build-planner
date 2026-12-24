/* Saved builds library: local saved builds with load, copy-link, rename, delete, import/export. */
import { useMemo, useRef, useState } from 'react'
import { useApp } from '../state/AppState'
import { HoverCard } from '../components/HoverCard'
import { Sprite } from '../components/Sprite'
import { ItemCard } from '../components/ItemCard'
import { Icon } from '../components/icons'
import { copyText } from '../lib/clipboard'
import { buildHasContent, buildShareUrl, sanitizeBuild } from '../lib/share'
import { downloadJson, type SavedBuild } from '../lib/storage'

export function SavedBuilds() {
  const { index, saved, deleteSaved, renameSaved, pushToast, settings, importBuilds, exportPayload } = useApp()
  const [renamingId, setRenamingId] = useState<string | null>(null)
  const [renameText, setRenameText] = useState('')
  const [confirmId, setConfirmId] = useState<string | null>(null)
  const fileRef = useRef<HTMLInputElement>(null)
  const enabledDlcs = settings.dlcs

  const onExport = () => {
    if (saved.length === 0) {
      pushToast('Nothing to export yet — save a build first.', 'warn')
      return
    }
    downloadJson('vs-build-planner-builds.json', exportPayload())
    pushToast(`Exported ${saved.length} build${saved.length > 1 ? 's' : ''} to vs-build-planner-builds.json.`, 'good')
  }

  const onImportFile = async (file: File | undefined) => {
    if (!file) return
    try {
      const text = await file.text()
      const json = JSON.parse(text) as unknown
      let entries: Array<{ name: string; build: unknown }> = []
      if (Array.isArray(json)) {
        entries = json.filter((e): e is { name: string; build: unknown } => Boolean(e) && typeof e === 'object' && 'build' in (e as object))
      } else if (json && typeof json === 'object') {
        const record = json as { builds?: unknown; build?: unknown; name?: unknown }
        if (Array.isArray(record.builds)) entries = record.builds as Array<{ name: string; build: unknown }>
        else if (record.build) entries = [{ name: typeof record.name === 'string' ? record.name : file.name.replace(/\.json$/i, ''), build: record.build }]
      }
      importBuilds(entries)
    } catch {
      pushToast('That file is not valid build JSON.', 'warn')
    } finally {
      if (fileRef.current) fileRef.current.value = ''
    }
  }

  return (
    <div className="screen">
      <div className="screen-head">
        <div className="screen-title">
          <h1>Saved builds</h1>
          <p>
            Stored in this browser’s local storage — no account needed. Use <b>Export</b> to back them up or move them to another device.
          </p>
        </div>
        <div className="screen-tools">
          <button type="button" className="btn btn-ghost" onClick={() => fileRef.current?.click()}>
            <Icon name="upload" size={15} /> Import JSON
          </button>
          <button type="button" className="btn btn-ghost" onClick={onExport}>
            <Icon name="download" size={15} /> Export all
          </button>
          <input ref={fileRef} type="file" accept="application/json,.json" hidden onChange={(e) => void onImportFile(e.target.files?.[0])} />
        </div>
      </div>

      <div className="screen-scroll">
        {saved.length === 0 ? (
          <div className="screen-empty">
            <div className="syn-empty-art">
              <Icon name="bookmark" size={26} />
            </div>
            <h3>No saved builds yet</h3>
            <p>Build something in the Planner and press “Save build” in the top bar. Your draft is also kept automatically while you experiment.</p>
          </div>
        ) : (
          <div className="saved-grid">
            {saved.map((entry) => (
              <SavedCard
                key={entry.id}
                entry={entry}
                renaming={renamingId === entry.id}
                renameText={renameText}
                confirming={confirmId === entry.id}
                onStartRename={() => {
                  setRenamingId(entry.id)
                  setRenameText(entry.name)
                  setConfirmId(null)
                }}
                onRenameText={setRenameText}
                onCommitRename={() => {
                  renameSaved(entry.id, renameText)
                  setRenamingId(null)
                }}
                onCancelRename={() => setRenamingId(null)}
                onAskDelete={() => setConfirmId(entry.id)}
                onCancelDelete={() => setConfirmId(null)}
                onConfirmDelete={() => {
                  deleteSaved(entry.id)
                  setConfirmId(null)
                }}
                onCopyLink={async () => {
                  const ok = await copyText(buildShareUrl(entry.build))
                  pushToast(ok ? `Link to “${entry.name}” copied.` : 'Could not copy the link.', ok ? 'good' : 'warn')
                }}
              />
            ))}
          </div>
        )}
        <p className="screen-footnote">
          {saved.length} saved · dataset patch {index.data.meta.patch} · {enabledDlcs ? 'DLC filters affect only the picker' : ''}
        </p>
      </div>
    </div>
  )
}

interface SavedCardProps {
  entry: SavedBuild
  renaming: boolean
  renameText: string
  confirming: boolean
  onStartRename: () => void
  onRenameText: (value: string) => void
  onCommitRename: () => void
  onCancelRename: () => void
  onAskDelete: () => void
  onCancelDelete: () => void
  onConfirmDelete: () => void
  onCopyLink: () => void
}

function SavedCard({ entry, renaming, renameText, confirming, onStartRename, onRenameText, onCommitRename, onCancelRename, onAskDelete, onCancelDelete, onConfirmDelete, onCopyLink }: SavedCardProps) {
  const { index, loadSavedBuild, settings } = useApp()
  const build = useMemo(() => sanitizeBuild(index, entry.build), [index, entry.build])
  const hasContent = buildHasContent(build)
  const character = build.characterId ? index.byId.get(build.characterId) : undefined
  const stage = build.stageId ? index.byId.get(build.stageId) : undefined
  const date = new Date(entry.updatedAt || entry.createdAt)

  /* Resolve the build's final forms and lists without importing the whole engine twice. */
  const summary = useMemo(() => {
    const weaponSlots: string[] = []
    const { recipes } = index
    const available = new Set<string>([...build.weapons, ...build.passives])
    for (const id of [...(character?.starts ?? []), ...(character?.freeItems ?? []), ...(stage?.pickups ?? [])]) available.add(id)
    const ready = new Set<string>()
    for (let pass = 0; pass < 6; pass++) {
      let changed = false
      for (const r of recipes) {
        if (ready.has(r.resultId)) continue
        if (r.characterId && r.characterId !== build.characterId) continue
        if (!r.weapons.every((w) => available.has(w)) || !r.passives.every((p) => available.has(p))) continue
        ready.add(r.resultId)
        available.add(r.resultId)
        changed = true
      }
      if (!changed) break
    }
    const bases = [...(character?.starts ?? []).filter((id) => index.byId.get(id)?.kind === 'weapon'), ...build.weapons]
    for (const base of bases) {
      let current = base
      for (let guard = 0; guard < 8; guard++) {
        const next = recipes.find((r) => r.kind !== 'gift' && r.consumes && ready.has(r.resultId) && r.weapons.includes(current))
        if (!next) break
        current = next.resultId
      }
      if (!weaponSlots.includes(current)) weaponSlots.push(current)
    }
    const fixedPassives = (character?.starts ?? []).filter((id) => index.byId.get(id)?.kind === 'passive')
    const passives = [...fixedPassives, ...build.passives]
    return { weapons: weaponSlots, passives, arcanas: build.arcanas }
  }, [index, build, character, stage])

  const missingDlc = useMemo(() => {
    const used = new Set<string>()
    const add = (id: string | undefined) => {
      const dlc = id ? index.byId.get(id)?.dlc : undefined
      if (dlc && dlc !== 'base' && settings.dlcs[dlc] === false) used.add(dlc)
    }
    add(build.characterId)
    add(build.stageId)
    build.weapons.forEach(add)
    build.passives.forEach(add)
    build.arcanas.forEach(add)
    return [...used]
  }, [index, build, settings])

  return (
    <article className="saved-card">
      <header className="saved-head">
        {renaming ? (
          <form
            className="rename-form"
            onSubmit={(e) => {
              e.preventDefault()
              onCommitRename()
            }}
          >
            <input autoFocus value={renameText} onChange={(e) => onRenameText(e.target.value)} maxLength={70} aria-label="Build name" />
            <button type="submit" className="btn btn-gold btn-sm">
              Save
            </button>
            <button type="button" className="btn btn-ghost btn-sm" onClick={onCancelRename}>
              Cancel
            </button>
          </form>
        ) : (
          <h3>{entry.name}</h3>
        )}
        <time dateTime={date.toISOString()}>{date.toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: 'numeric' })}</time>
      </header>

      {!hasContent ? (
        <p className="saved-empty">This build is empty.</p>
      ) : (
        <div className="saved-body">
          {character || stage ? (
            <div className="saved-meta">
              {character ? (
                <span className="meta-chip">
                  <Sprite item={character} size={22} />
                  <span>
                    <em>Character</em>
                    {character.name}
                  </span>
                </span>
              ) : null}
              {stage ? (
                <span className="meta-chip">
                  <Sprite item={stage} size={22} mode="contain" />
                  <span>
                    <em>Stage</em>
                    {stage.name}
                  </span>
                </span>
              ) : null}
            </div>
          ) : null}
          {summary.weapons.length > 0 ? (
            <div className="saved-row">
              <span className="saved-row-label">Weapons</span>
              <div className="saved-icons">
                {summary.weapons.map((id) => {
                  const item = index.byId.get(id)
                  return item ? (
                    <HoverCard key={id} render={() => <ItemCard item={item} />}>
                      <span className="saved-icon">
                        <Sprite item={item} size={32} />
                      </span>
                    </HoverCard>
                  ) : null
                })}
              </div>
            </div>
          ) : null}
          {summary.passives.length > 0 ? (
            <div className="saved-row">
              <span className="saved-row-label">Passives</span>
              <div className="saved-icons">
                {summary.passives.map((id) => {
                  const item = index.byId.get(id)
                  return item ? (
                    <HoverCard key={id} render={() => <ItemCard item={item} />}>
                      <span className="saved-icon">
                        <Sprite item={item} size={26} />
                      </span>
                    </HoverCard>
                  ) : null
                })}
              </div>
            </div>
          ) : null}
          {summary.arcanas.length > 0 ? (
            <div className="saved-row">
              <span className="saved-row-label">Arcanas</span>
              <div className="saved-icons">
                {summary.arcanas.map((id) => {
                  const item = index.byId.get(id)
                  return item ? (
                    <HoverCard key={id} render={() => <ItemCard item={item} />}>
                      <span className="saved-icon">
                        <Sprite item={item} size={28} mode="natural" />
                      </span>
                    </HoverCard>
                  ) : null
                })}
              </div>
            </div>
          ) : null}
          {missingDlc.length > 0 ? <p className="saved-warn">Uses DLC currently hidden in the picker: {missingDlc.join(', ')}.</p> : null}
        </div>
      )}

      <footer className="saved-foot">
        <button type="button" className="btn btn-gold btn-sm" onClick={() => loadSavedBuild(entry.id)} disabled={!hasContent}>
          <Icon name="arrowRight" size={14} /> Load
        </button>
        <span className="saved-foot-spacer" />
        {confirming ? (
          <>
            <button type="button" className="btn btn-danger btn-sm" onClick={onConfirmDelete}>
              Delete?
            </button>
            <button type="button" className="btn btn-ghost btn-sm" onClick={onCancelDelete}>
              Keep
            </button>
          </>
        ) : (
          <>
            <button type="button" className="icon-btn" onClick={onCopyLink} title="Copy share link" aria-label={`Copy share link for ${entry.name}`}>
              <Icon name="link" size={15} />
            </button>
            <button type="button" className="icon-btn" onClick={onStartRename} title="Rename" aria-label={`Rename ${entry.name}`}>
              <Icon name="pencil" size={15} />
            </button>
            <button type="button" className="icon-btn icon-btn-danger" onClick={onAskDelete} title="Delete" aria-label={`Delete ${entry.name}`}>
              <Icon name="trash" size={15} />
            </button>
          </>
        )}
      </footer>
    </article>
  )
}
