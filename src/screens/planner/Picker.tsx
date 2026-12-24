/* Center column: searchable, filterable tile picker for weapons (+ evolutions), passives,
 * arcanas, characters and stages. */
import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { useApp, type PickerTab } from '../../state/AppState'
import { searchItems } from '../../lib/dataset'
import { isDlcEnabled, type Settings } from '../../lib/storage'
import { ItemTile, type TileState } from '../../components/ItemTile'
import { Icon, type IconName } from '../../components/icons'
import type { Evaluation } from '../../lib/engine'
import type { BuildState, Item } from '../../lib/types'

const TABS: Array<{ id: PickerTab; label: string; short: string; icon: IconName }> = [
  { id: 'weapons', label: 'Weapons', short: 'Weapons', icon: 'wand' },
  { id: 'passives', label: 'Passives', short: 'Passives', icon: 'sparkles' },
  { id: 'arcanas', label: 'Arcanas', short: 'Arcanas', icon: 'cards' },
  { id: 'characters', label: 'Characters', short: 'Heroes', icon: 'user' },
  { id: 'stages', label: 'Stages', short: 'Stages', icon: 'map' },
]

const HINTS: Record<PickerTab, string> = {
  weapons: 'Click a base weapon to add it · Click an evolution, union or gift to add everything it needs',
  passives: 'Passives fill the six passive slots · “max” passives must be at max level for their recipe',
  arcanas: 'Arcana picks are limited (3 by default) · Hover a card to see which items it empowers',
  characters: 'A character locks their starting kit into your slots (marked with a lock)',
  stages: 'Stage pickups never use slots, but count as available for recipes',
}

const ROMAN_VALUE: Record<string, number> = { '0': 0, I: 1, II: 2, III: 3, IV: 4, V: 5, VI: 6, VII: 7, VIII: 8, IX: 9, X: 10, XI: 11, XII: 12, XIII: 13, XIV: 14, XV: 15, XVI: 16, XVII: 17, XVIII: 18, XIX: 19, XX: 20, XXI: 21 }

function arcanaOrder(a: Item): number {
  return ROMAN_VALUE[a.arcanaNumber ?? ''] ?? 99
}

function tileStateFor(item: Item, build: BuildState, evaluation: Evaluation): TileState {
  switch (item.kind) {
    case 'weapon':
      return evaluation.fixedWeaponIds.includes(item.id) ? 'fixed' : build.weapons.includes(item.id) ? 'selected' : 'normal'
    case 'passive':
      return evaluation.fixedPassiveIds.includes(item.id) ? 'fixed' : build.passives.includes(item.id) ? 'selected' : 'normal'
    case 'arcana':
      return evaluation.fixedArcanaIds.includes(item.id) ? 'fixed' : build.arcanas.includes(item.id) ? 'selected' : 'normal'
    case 'character':
      return build.characterId === item.id ? 'selected' : 'normal'
    case 'stage':
      return build.stageId === item.id ? 'selected' : 'normal'
    default: {
      if (evaluation.readyIds.has(item.id)) return 'ready'
      const status = evaluation.statusByResult.get(item.id)
      if (status && status.status === 'partial' && !status.needsCharacter) return 'partial'
      return 'normal'
    }
  }
}

/** Everything a player might sensibly pick next, given the current build. */
function buildRelevantIds(build: BuildState, evaluation: Evaluation, related: (id: string) => Set<string>): Set<string> {
  const relevant = new Set<string>()
  const seeds = new Set<string>()
  for (const [id, availability] of evaluation.available) if (availability.source !== 'stage') seeds.add(id)
  for (const slot of evaluation.arcanaSlots) seeds.add(slot.id)
  if (build.characterId) seeds.add(build.characterId)
  for (const seed of seeds) {
    relevant.add(seed)
    for (const rel of related(seed)) relevant.add(rel)
  }
  for (const status of [...evaluation.nextSteps, ...evaluation.passiveLinks]) {
    relevant.add(status.recipe.resultId)
    for (const ingredient of status.ingredients) if (!ingredient.present) relevant.add(ingredient.itemId)
  }
  for (const id of evaluation.readyIds) relevant.add(id)
  return relevant
}

export function Picker() {
  const { index, build, evaluation, settings, pickerTab, setPickerTab, act } = useApp()
  const [query, setQuery] = useState('')
  const [onlyRelevant, setOnlyRelevant] = useState(false)
  const inputRef = useRef<HTMLInputElement>(null)
  const scrollRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    setQuery('')
  }, [pickerTab])

  useEffect(() => {
    inputRef.current?.focus({ preventScroll: true })
  }, [pickerTab])

  useEffect(() => {
    if (scrollRef.current) scrollRef.current.scrollTop = 0
  }, [pickerTab, query, onlyRelevant])

  const visible = (item: Item): boolean => isDlcEnabled(settings as Settings, item.dlc)
  const hiddenDlcCount = useMemo(() => Object.entries(settings.dlcs).filter(([id, on]) => id !== 'base' && on === false).length, [settings])

  const relevant = useMemo(
    () => (onlyRelevant ? buildRelevantIds(build, evaluation, (id) => index.related.get(id) ?? new Set()) : null),
    [onlyRelevant, index, build, evaluation],
  )

  const applyFilters = (items: Item[], useRelevant: boolean): Item[] => {
    let list = items.filter(visible)
    if (useRelevant && relevant) list = list.filter((item) => relevant.has(item.id))
    return searchItems(index, list, query)
  }

  const counts: Record<PickerTab, number> = useMemo(
    () => ({
      weapons: index.weapons.length,
      passives: index.passives.filter((p) => !p.hidden).length,
      arcanas: index.arcanas.length,
      characters: index.characters.length,
      stages: index.stages.length,
    }),
    [index],
  )

  const onClick = (item: Item) => act({ type: 'clickPicker', id: item.id })
  const useRel = onlyRelevant

  let body: ReactNode = null
  let shownCount = 0

  if (pickerTab === 'weapons') {
    const base = applyFilters(index.weapons, useRel)
    const results = applyFilters(index.results, useRel)
    shownCount = base.length + results.length
    body = (
      <>
        {base.length > 0 ? (
          <section className="pick-section">
            <div className="pick-head">
              <h4>Base weapons</h4>
              <span>{base.length}</span>
            </div>
            <div className="tile-grid">
              {base.map((item) => (
                <ItemTile key={item.id} item={item} state={tileStateFor(item, build, evaluation)} onClick={onClick} />
              ))}
            </div>
          </section>
        ) : null}
        {results.length > 0 ? (
          <section className="pick-section">
            <div className="pick-head">
              <h4>Evolutions, unions &amp; gifts</h4>
              <span>{results.length}</span>
            </div>
            <p className="pick-sub">Click one to drop its full recipe into your build.</p>
            <div className="tile-grid">
              {results.map((item) => (
                <ItemTile key={item.id} item={item} state={tileStateFor(item, build, evaluation)} onClick={onClick} showKind />
              ))}
            </div>
          </section>
        ) : null}
      </>
    )
  } else if (pickerTab === 'passives') {
    const list = applyFilters(
      index.passives.filter((p) => !p.hidden),
      useRel,
    )
    shownCount = list.length
    body = (
      <section className="pick-section">
        <div className="pick-head">
          <h4>Passive items</h4>
          <span>{list.length}</span>
        </div>
        <div className="tile-grid">
          {list.map((item) => (
            <ItemTile key={item.id} item={item} state={tileStateFor(item, build, evaluation)} onClick={onClick} />
          ))}
        </div>
        <HiddenRelicsNote />
      </section>
    )
  } else if (pickerTab === 'arcanas') {
    const list = applyFilters([...index.arcanas].sort((a, b) => Number(Boolean(a.isDarkana)) - Number(Boolean(b.isDarkana)) || arcanaOrder(a) - arcanaOrder(b)), useRel)
    const majors = list.filter((a) => !a.isDarkana)
    const darks = list.filter((a) => a.isDarkana)
    shownCount = list.length
    body = (
      <>
        {majors.length > 0 ? (
          <section className="pick-section">
            <div className="pick-head">
              <h4>Major Arcanas</h4>
              <span>{majors.length}</span>
            </div>
            <div className="tile-grid tile-grid-arcana">
              {majors.map((item) => (
                <ItemTile key={item.id} item={item} state={tileStateFor(item, build, evaluation)} onClick={onClick} showKind />
              ))}
            </div>
          </section>
        ) : null}
        {darks.length > 0 ? (
          <section className="pick-section">
            <div className="pick-head">
              <h4>Darkanas</h4>
              <span>{darks.length}</span>
            </div>
            <div className="tile-grid tile-grid-arcana">
              {darks.map((item) => (
                <ItemTile key={item.id} item={item} state={tileStateFor(item, build, evaluation)} onClick={onClick} />
              ))}
            </div>
          </section>
        ) : null}
      </>
    )
  } else if (pickerTab === 'characters') {
    const list = applyFilters(index.characters, useRel)
    shownCount = list.length
    body = (
      <section className="pick-section">
        <div className="pick-head">
          <h4>Characters</h4>
          <span>{list.length}</span>
        </div>
        <div className="tile-grid tile-grid-char">
          {list.map((item) => (
            <ItemTile key={item.id} item={item} state={tileStateFor(item, build, evaluation)} onClick={onClick} />
          ))}
        </div>
      </section>
    )
  } else {
    const list = applyFilters(index.stages, useRel)
    shownCount = list.length
    body = (
      <section className="pick-section">
        <div className="pick-head">
          <h4>Stages</h4>
          <span>{list.length}</span>
        </div>
        <div className="tile-grid tile-grid-stage">
          {list.map((item) => (
            <ItemTile key={item.id} item={item} state={tileStateFor(item, build, evaluation)} onClick={onClick} />
          ))}
        </div>
      </section>
    )
  }

  return (
    <main className="panel picker-panel" aria-label="Item picker">
      <div className="picker-tabs" role="tablist" aria-label="Item categories">
        {TABS.map((tab) => (
          <button key={tab.id} type="button" role="tab" aria-selected={pickerTab === tab.id} className={`picker-tab ${pickerTab === tab.id ? 'is-active' : ''}`} onClick={() => setPickerTab(tab.id)}>
            <Icon name={tab.icon} size={15} />
            <span className="picker-tab-label">{tab.label}</span>
            <span className="picker-tab-count">{counts[tab.id]}</span>
          </button>
        ))}
      </div>

      <div className="picker-tools">
        <label className="search-box">
          <Icon name="search" size={15} />
          <input ref={inputRef} type="search" value={query} onChange={(e) => setQuery(e.target.value)} placeholder={`Search ${TABS.find((t) => t.id === pickerTab)?.label.toLowerCase()}…`} aria-label="Search items" spellCheck={false} />
          {query ? (
            <button type="button" className="search-clear" onClick={() => setQuery('')} aria-label="Clear search">
              <Icon name="x" size={12} />
            </button>
          ) : null}
        </label>
        <button type="button" className={`filter-toggle ${onlyRelevant ? 'is-active' : ''}`} onClick={() => setOnlyRelevant((v) => !v)} aria-pressed={onlyRelevant} title="Only show items that fit or extend your current build">
          <Icon name="sparkles" size={14} />
          <span>Fits my build</span>
        </button>
      </div>

      <div className="picker-scroll" ref={scrollRef}>
        {shownCount === 0 ? (
          <div className="pick-empty">
            <p>
              No {TABS.find((t) => t.id === pickerTab)?.label.toLowerCase()} match{query ? ` “${query}”` : ''}
              {onlyRelevant ? ' in your build’s reach' : ''}.
            </p>
            <div className="pick-empty-actions">
              {query ? (
                <button type="button" className="btn btn-ghost btn-sm" onClick={() => setQuery('')}>
                  Clear search
                </button>
              ) : null}
              {onlyRelevant ? (
                <button type="button" className="btn btn-ghost btn-sm" onClick={() => setOnlyRelevant(false)}>
                  Show everything
                </button>
              ) : null}
            </div>
          </div>
        ) : (
          body
        )}
      </div>

      <div className="picker-foot">
        <span>{HINTS[pickerTab]}</span>
        {hiddenDlcCount > 0 ? <span className="picker-foot-dlc">{hiddenDlcCount} DLC hidden</span> : null}
      </div>
    </main>
  )
}

/* Rings & Metaglios are hidden stage items; they appear in the stage card, not the passive grid. */
function HiddenRelicsNote() {
  const { setPickerTab } = useApp()
  return (
    <p className="pick-note">
      Silver Ring, Gold Ring, Metaglio Left and Metaglio Right are hidden stage relics — pick a stage and they are added as free pickups.{' '}
      <button type="button" className="link-btn" onClick={() => setPickerTab('stages')}>
        Choose a stage
      </button>
    </p>
  )
}
