/* Center column: searchable, filterable tile picker for weapons (+ evolutions), passives,
 * arcanas, characters and stages.
 *
 * "Fits my build" turns the picker into a guided view: only items connected to the current
 * build are shown, grouped by WHY they fit, with a caption under every tile and the full
 * explanation in its hover card. */
import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { useApp, type PickerTab } from '../../state/AppState'
import { searchItems } from '../../lib/dataset'
import { computeFits, fitItemsForTab, FIT_GROUPS, primaryGroup, sortFitIds, weaponNeedCaption, type FitMap, type FitReason, type FitTab } from '../../lib/fits'
import { isDlcEnabled } from '../../lib/storage'
import { ItemTile, type TileState } from '../../components/ItemTile'
import { Icon, type IconName } from '../../components/icons'
import type { Evaluation } from '../../lib/engine'
import type { BuildState, Item } from '../../lib/types'

const TABS: Array<{ id: PickerTab; label: string; icon: IconName }> = [
  { id: 'weapons', label: 'Weapons', icon: 'wand' },
  { id: 'passives', label: 'Passives', icon: 'sparkles' },
  { id: 'arcanas', label: 'Arcanas', icon: 'cards' },
  { id: 'characters', label: 'Characters', icon: 'user' },
  { id: 'stages', label: 'Stages', icon: 'map' },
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

export function Picker() {
  const { index, build, evaluation, settings, pickerTab, setPickerTab, act } = useApp()
  const [query, setQuery] = useState('')
  const [fitsOn, setFitsOn] = useState(false)
  /* Fits-view option: ignore the selected stage and its free pickups (and hide stage suggestions). */
  const [excludeStage, setExcludeStage] = useState(false)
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
  }, [pickerTab, query, fitsOn])

  const fits = useMemo(() => (fitsOn ? computeFits(index, build, evaluation, { excludeStage }) : null), [fitsOn, index, build, evaluation, excludeStage])
  const fitsPerTab = useMemo(() => {
    if (!fits) return null
    const out = {} as Record<PickerTab, Set<string>>
    for (const tab of TABS) out[tab.id] = fitItemsForTab(fits, index, tab.id as FitTab)
    return out
  }, [fits, index])

  const visible = (item: Item): boolean => isDlcEnabled(settings, item.dlc)
  const hiddenDlcCount = useMemo(() => Object.entries(settings.dlcs).filter(([id, on]) => id !== 'base' && on === false).length, [settings])

  const applyFilters = (items: Item[], tab: PickerTab): Item[] => {
    let list = items.filter(visible)
    if (fits && fitsPerTab) {
      const allowed = fitsPerTab[tab]
      list = list.filter((item) => allowed.has(item.id))
    }
    return searchItems(index, list, query)
  }

  const baseCounts: Record<PickerTab, number> = useMemo(
    () => ({
      weapons: index.weapons.length,
      passives: index.passives.filter((p) => !p.hidden).length,
      arcanas: index.arcanas.length,
      characters: index.characters.length,
      stages: index.stages.length,
    }),
    [index],
  )
  const tabCounts: Record<PickerTab, number> = fitsPerTab ? { weapons: fitsPerTab.weapons.size, passives: fitsPerTab.passives.size, arcanas: fitsPerTab.arcanas.size, characters: fitsPerTab.characters.size, stages: fitsPerTab.stages.size } : baseCounts
  const totalFits = fitsPerTab ? fitsPerTab.weapons.size + fitsPerTab.passives.size + fitsPerTab.arcanas.size + fitsPerTab.characters.size + fitsPerTab.stages.size : 0

  const onClick = (item: Item) => act({ type: 'clickPicker', id: item.id })
  const why = (item: Item): FitReason[] | undefined => fits?.get(item.id)

  /* ---------- fits mode: grouped by reason ---------- */
  const renderFits = (tab: FitTab, candidates: Item[]): { body: ReactNode; shown: number } => {
    const list = applyFilters(candidates, tab)
    const groups = FIT_GROUPS[tab]
    const placed = new Set<string>()
    const sections: ReactNode[] = []
    for (const group of groups) {
      const members = list.filter((item) => {
        if (placed.has(item.id)) return false
        const reasons = why(item)
        return Boolean(reasons) && primaryGroup(tab, reasons as FitReason[]) === group.kind
      })
      /* Most → least relevant inside the group: a recipe that only lacks this item comes
         first, then one that still needs other items, then recipes blocked by the slots. */
      const items = sortFitIds(tab, members.map((item) => item.id), fits as FitMap).map((id) => index.byId.get(id) as Item)
      for (const item of items) placed.add(item.id)
      if (items.length === 0) continue
      sections.push(
        <section className="pick-section pick-section-fit" key={group.kind}>
          <div className="fit-head">
            <div className="fit-title">
              <span className={`fit-dot tone-${fitsColor(group.kind)}`} aria-hidden="true" />
              <h4>{group.title}</h4>
              <span className="fit-count">{items.length}</span>
            </div>
            <p className="fit-hint">{group.hint}</p>
          </div>
          <div className="tile-grid">
            {items.map((item) => (
              <ItemTile key={item.id} item={item} state={tileStateFor(item, build, evaluation)} onClick={onClick} why={why(item)} />
            ))}
          </div>
        </section>,
      )
    }
    return { body: sections, shown: placed.size }
  }

  let body: ReactNode = null
  let shownCount = 0

  if (fits) {
    if (pickerTab === 'weapons') {
      const res = renderFits('weapons', index.weapons)
      body = res.body
      shownCount = res.shown
    } else if (pickerTab === 'passives') {
      const res = renderFits('passives', index.passives.filter((p) => !p.hidden))
      body = res.body
      shownCount = res.shown
    } else if (pickerTab === 'arcanas') {
      const res = renderFits('arcanas', [...index.arcanas].sort((a, b) => Number(Boolean(a.isDarkana)) - Number(Boolean(b.isDarkana)) || arcanaOrder(a) - arcanaOrder(b)))
      body = res.body
      shownCount = res.shown
    } else if (pickerTab === 'characters') {
      const res = renderFits('characters', index.characters)
      body = res.body
      shownCount = res.shown
    } else {
      const res = renderFits('stages', index.stages)
      body = res.body
      shownCount = res.shown
    }
  } else if (pickerTab === 'weapons') {
    const base = applyFilters(index.weapons, 'weapons')
    const results = applyFilters(index.results, 'weapons')
    shownCount = base.length + results.length
    body = (
      <>
        {base.length > 0 ? (
          <section className="pick-section">
            <div className="pick-head">
              <h4>Base weapons</h4>
              <span>{base.length}</span>
            </div>
            <p className="pick-sub">The caption under a weapon names the passive or partner its evolution needs.</p>
            <div className="tile-grid">
              {base.map((item) => (
                <ItemTile key={item.id} item={item} state={tileStateFor(item, build, evaluation)} onClick={onClick} sub={weaponNeedCaption(index, item, evaluation)} />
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
      'passives',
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
    const list = applyFilters(
      [...index.arcanas].sort((a, b) => Number(Boolean(a.isDarkana)) - Number(Boolean(b.isDarkana)) || arcanaOrder(a) - arcanaOrder(b)),
      'arcanas',
    )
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
                <ItemTile key={item.id} item={item} state={tileStateFor(item, build, evaluation)} onClick={onClick} />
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
    const list = applyFilters(index.characters, 'characters')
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
    const list = applyFilters(index.stages, 'stages')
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

  const fitsEmpty = fits !== null && totalFits === 0

  return (
    <main className="panel picker-panel" aria-label="Item picker">
      <div className="picker-tabs" role="tablist" aria-label="Item categories">
        {TABS.map((tab) => (
          <button
            key={tab.id}
            type="button"
            role="tab"
            aria-selected={pickerTab === tab.id}
            className={`picker-tab ${pickerTab === tab.id ? 'is-active' : ''} ${fits && tabCounts[tab.id] === 0 ? 'is-nofit' : ''}`}
            onClick={() => setPickerTab(tab.id)}
          >
            <Icon name={tab.icon} size={15} />
            <span className="picker-tab-label">{tab.label}</span>
            <span className={`picker-tab-count ${fits ? 'is-fit' : ''}`}>{tabCounts[tab.id]}</span>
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
        <button type="button" className={`filter-toggle ${fitsOn ? 'is-active' : ''}`} onClick={() => setFitsOn((v) => !v)} aria-pressed={fitsOn} title="Only show items that fit or extend your current build — each one explains why">
          <Icon name="sparkles" size={14} />
          <span>Fits my build</span>
        </button>
      </div>

      {fitsOn ? (
        <div className="fit-guide">
          <Icon name="sparkles" size={14} />
          <p>
            <b>Only showing items that fit your build.</b>{' '}
            {excludeStage
              ? 'Stages and their free pickups are excluded — the selected stage does not count as owned and stages are not suggested.'
              : 'Tiles are grouped by how they help and every tile says why below its name — hover it for the full reason.'}{' '}
            The numbers on the tabs count what fits in each category.
          </p>
          <button
            type="button"
            className={`fit-exclude ${excludeStage ? 'is-active' : ''}`}
            aria-pressed={excludeStage}
            onClick={() => setExcludeStage((v) => !v)}
            title="Ignore the selected stage and the free items you pick up there when working out what fits"
          >
            <Icon name={excludeStage ? 'check' : 'map'} size={13} />
            <span>Exclude stage</span>
          </button>
        </div>
      ) : null}

      <div className="picker-scroll" ref={scrollRef}>
        {fitsEmpty ? (
          <div className="pick-empty">
            <p>
              <b>Nothing to match yet.</b> Pick a character or a weapon first and this view fills up with the items that complete, extend or empower your build.
            </p>
            <div className="pick-empty-actions">
              <button type="button" className="btn btn-ghost btn-sm" onClick={() => setFitsOn(false)}>
                Show everything instead
              </button>
            </div>
          </div>
        ) : shownCount === 0 ? (
          <div className="pick-empty">
            {fits && excludeStage && pickerTab === 'stages' ? (
              <>
                <p>
                  <b>Stages are excluded.</b> “Exclude stage” is on, so stages and the free items you pick up there are left out of “Fits my build”.
                </p>
                <div className="pick-empty-actions">
                  <button type="button" className="btn btn-ghost btn-sm" onClick={() => setExcludeStage(false)}>
                    Include stages
                  </button>
                </div>
              </>
            ) : (
              <>
                <p>
                  {fits
                    ? `Nothing in ${TABS.find((t) => t.id === pickerTab)?.label.toLowerCase()} fits your build${query ? ` for “${query}”` : ''} yet.${tabCounts[pickerTab] > 0 ? '' : ' Try another tab — the numbers show what fits where.'}`
                    : `No ${TABS.find((t) => t.id === pickerTab)?.label.toLowerCase()} match${query ? ` “${query}”` : ''}.`}
                </p>
                <div className="pick-empty-actions">
                  {query ? (
                    <button type="button" className="btn btn-ghost btn-sm" onClick={() => setQuery('')}>
                      Clear search
                    </button>
                  ) : null}
                  {fits ? (
                    <button type="button" className="btn btn-ghost btn-sm" onClick={() => setFitsOn(false)}>
                      Show everything
                    </button>
                  ) : null}
                </div>
              </>
            )}
          </div>
        ) : (
          body
        )}
      </div>

      <div className="picker-foot">
        <span>{fitsOn ? 'Grouped by why it fits · hover any tile for details' : HINTS[pickerTab]}</span>
        {hiddenDlcCount > 0 ? <span className="picker-foot-dlc">{hiddenDlcCount} DLC hidden</span> : null}
      </div>
    </main>
  )
}

function fitsColor(kind: string): string {
  switch (kind) {
    case 'completes':
    case 'result-partial':
      return 'gold'
    case 'result-ready':
      return 'green'
    case 'arcana-empowers':
    case 'morph-unlock':
      return 'violet'
    default:
      return 'blue'
  }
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
