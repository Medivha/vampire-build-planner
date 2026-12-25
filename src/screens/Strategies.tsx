/* Community strategies: curated, source-backed builds that can be loaded into the planner. */
import { useMemo, useState, type ReactNode } from 'react'
import { useApp } from '../state/AppState'
import { HoverCard } from '../components/HoverCard'
import { Sprite } from '../components/Sprite'
import { ItemCard, ItemChip } from '../components/ItemCard'
import { DlcChip } from '../components/ItemBits'
import { Icon } from '../components/icons'
import { evaluate } from '../lib/engine'
import { clampBuild } from '../lib/actions'
import { buildDlcs } from '../lib/share'
import { categoryMeta, strategyModeChips, strategyOffPlannerModes, strategyToBuild } from '../lib/strategies'
import { isDlcEnabled } from '../lib/storage'
import type { DatasetIndex } from '../lib/dataset'
import type { BuildState, DlcId, Item, Strategy } from '../lib/types'

interface StrategyEntry {
  strategy: Strategy
  build: BuildState
  dlcs: DlcId[]
  satisfied: number
  total: number
  missing: string[]
}

function assess(index: DatasetIndex, strategy: Strategy): StrategyEntry {
  /* Clamp exactly like "Load build" does, so the check reflects what actually lands in the planner. */
  const build = clampBuild(index, strategyToBuild(index, strategy)).build
  const evaluation = evaluate(index, build)
  const missing: string[] = []
  let total = 0
  let satisfied = 0
  for (const weapon of strategy.weapons) {
    total++
    /* A listed weapon counts when it is owned normally, or is one of Santa's hidden evolutions. */
    /* A listed weapon counts when it is owned normally, or is one of Santa's hidden evolutions. */
    if (evaluation.available.has(weapon.id) || evaluation.hiddenForms.includes(weapon.id)) satisfied++
    else missing.push(index.byId.get(weapon.id)?.name ?? weapon.id)
  }
  for (const passive of strategy.passives) {
    total++
    if (evaluation.available.has(passive.id)) satisfied++
    else missing.push(index.byId.get(passive.id)?.name ?? passive.id)
  }
  for (const arcana of strategy.arcanas) {
    total++
    if (build.arcanas.includes(arcana)) satisfied++
    else missing.push(index.byId.get(arcana)?.name ?? arcana)
  }
  return { strategy, build, dlcs: buildDlcs(index, build), satisfied, total, missing }
}

const DIFFICULTY_LEVEL: Record<string, number> = { beginner: 1, intermediate: 2, advanced: 3 }

function Difficulty({ level }: { level: string }) {
  const n = DIFFICULTY_LEVEL[level] ?? 1
  return (
    <span className="difficulty" title={`Difficulty: ${level}`}>
      <span className="difficulty-pips" aria-hidden="true">
        {[1, 2, 3].map((i) => (
          <i key={i} className={i <= n ? 'on' : ''} />
        ))}
      </span>
      {level}
    </span>
  )
}

function WeaponChip({ item, note }: { item: Item; note?: string }) {
  return (
    <HoverCard className="kit-weapon" render={() => <ItemCard item={item} />}>
      <span className="kit-weapon-art" title={note}>
        <Sprite item={item} size={34} />
      </span>
      <span className="kit-weapon-name">{item.name}</span>
    </HoverCard>
  )
}

function StrategyCard({ entry, onLoad }: { entry: StrategyEntry; onLoad: () => void }) {
  const { index, settings, pushToast } = useApp()
  const { strategy, dlcs, missing, total, satisfied } = entry
  const meta = categoryMeta(strategy.category)
  const character = strategy.characterId ? index.byId.get(strategy.characterId) : undefined
  const stage = strategy.stageId ? index.byId.get(strategy.stageId) : undefined
  const blockedDlcs = dlcs.filter((dlc) => !isDlcEnabled(settings, dlc))
  const [opened, setOpened] = useState(false)
  const modeChips = strategyModeChips(strategy.modes)

  const handleLoad = () => {
    if (blockedDlcs.length > 0) {
      pushToast(`Loaded — note: this build uses ${blockedDlcs.map((d) => index.data.dlcs.find((x) => x.id === d)?.short ?? d).join(', ')}, currently hidden in your picker.`, 'warn')
    }
    onLoad()
  }

  return (
    <article className={`strategy-card tone-${meta.tone}`}>
      <header className="strategy-top">
        <span className={`strap strap-${meta.tone}`}>{meta.label}</span>
        <Difficulty level={strategy.difficulty} />
        <span className="strategy-dlcs">
          {dlcs.length === 0 ? (
            <span className="dlc-chip dlc-chip-none">
              <i aria-hidden="true" />
              No DLC
            </span>
          ) : (
            dlcs.map((dlc) => {
              const off = !isDlcEnabled(settings, dlc)
              return (
                <span key={dlc} className={off ? 'is-off' : ''} title={off ? 'Hidden in your picker (DLC filter is off)' : undefined}>
                  <DlcChip dlc={dlc} />
                </span>
              )
            })
          )}
        </span>
      </header>

      <h3 className="strategy-title">{strategy.title}</h3>
      <p className="strategy-tagline">{strategy.tagline}</p>

      {character || stage ? (
        <div className="strategy-meta">
          {character ? (
            <span className="meta-chip">
              <Sprite item={character} size={24} />
              <span>
                <em>Character</em>
                {character.name}
              </span>
            </span>
          ) : null}
          {stage ? (
            <span className="meta-chip">
              <span className="meta-chip-stage">
                <Sprite item={stage} size={24} mode="contain" />
              </span>
              <span>
                <em>Stage</em>
                {stage.name}
              </span>
            </span>
          ) : null}
        </div>
      ) : null}

      <div className="strategy-modes" aria-label="Run modes">
        <span className="strategy-modes-label">Run modes</span>
        <span className="mode-chips">
          {modeChips.length === 0 ? (
            <span className="mode-chip mode-default" title="The guide lists no special stage modes for this build.">
              Standard run
            </span>
          ) : (
            modeChips.map((chip) => (
              <span key={chip.key} className={`mode-chip mode-${chip.state}`} title={chip.detail}>
                {chip.label}
              </span>
            ))
          )}
        </span>
      </div>

      <div className="kit">
        <div className="kit-group">
          <div className="kit-label">
            Final weapons <span>{strategy.weapons.length}</span>
          </div>
          <div className="kit-weapons">
            {strategy.weapons.map((weapon) => {
              const item = index.byId.get(weapon.id)
              return item ? <WeaponChip key={weapon.id} item={item} note={weapon.note} /> : null
            })}
          </div>
        </div>
        <div className="kit-group">
          <div className="kit-label">
            Passives <span>{strategy.passives.length}</span>
          </div>
          <div className="chip-row">
            {strategy.passives.map((passive) => (
              <ItemChip key={passive.id} id={passive.id} state="info" size={16} />
            ))}
          </div>
        </div>
        {strategy.arcanas.length > 0 ? (
          <div className="kit-group">
            <div className="kit-label">
              Arcanas <span>{strategy.arcanas.length}</span>
            </div>
            <div className="chip-row">
              {strategy.arcanas.map((id) => (
                <ItemChip key={id} id={id} state="ok" size={16} />
              ))}
            </div>
          </div>
        ) : null}
      </div>

      <p className="strategy-why">{strategy.whyItWorks}</p>

      <div className="strategy-steps">
        <button type="button" className={`strategy-steps-toggle ${opened ? 'is-open' : ''}`} onClick={() => setOpened((v) => !v)} aria-expanded={opened}>
          <Icon name="chevronRight" size={13} /> How to play
          <span>{strategy.howToPlay.length} steps</span>
        </button>
        {opened ? (
          <div className="strategy-steps-body">
            <ol>
              {strategy.howToPlay.map((step, i) => (
                <li key={i}>{step}</li>
              ))}
            </ol>
            {strategy.guide.section ? <p className="strategy-srcnote">From the guide’s “{strategy.guide.section}” section.</p> : null}
            {strategy.plannerNotes?.length ? (
              <div className="strategy-planner-notes">
                {strategy.plannerNotes.map((note, i) => (
                  <p key={i}>
                    <b>Planner note:</b> {note}
                  </p>
                ))}
              </div>
            ) : null}
          </div>
        ) : null}
      </div>

      <a
        className="strategy-guide"
        href={strategy.guide.url}
        target="_blank"
        rel="noreferrer noopener"
        title={`Open the guide${strategy.guide.section ? ` — ${strategy.guide.section}` : ''}`}
      >
        <span className="strategy-guide-icon" aria-hidden="true">
          <Icon name="external" size={13} />
        </span>
        <span className="strategy-guide-text">
          <span className="strategy-guide-title">{strategy.guide.title}</span>
          <span className="strategy-guide-meta">Guide{strategy.guide.author ? ` · by ${strategy.guide.author}` : ''}</span>
        </span>
        <span className="strategy-guide-go">Open</span>
      </a>

      <footer className="strategy-foot">
        <span className={`strategy-check ${missing.length === 0 ? 'is-ok' : 'is-warn'}`} title={missing.length === 0 ? 'Every listed item is produced by the resolved build in the planner engine.' : `Not satisfied: ${missing.join(', ')}`}>
          <Icon name={missing.length === 0 ? 'check' : 'alert'} size={12} />
          {missing.length === 0 ? `${satisfied}/${total} items verified` : `${missing.length} item${missing.length > 1 ? 's' : ''} off`}
        </span>
        <button type="button" className="btn btn-gold btn-sm" onClick={handleLoad}>
          <Icon name="download" size={14} /> Load build
        </button>
      </footer>
    </article>
  )
}

export function Strategies() {
  const { index, strategies, loadBuild, settings } = useApp()
  const [category, setCategory] = useState<string>('all')
  const [query, setQuery] = useState('')
  const [onlyOwned, setOnlyOwned] = useState(false)

  const entries = useMemo(() => strategies.map((strategy) => assess(index, strategy)), [index, strategies])

  const categories = useMemo(() => {
    const order: string[] = []
    for (const entry of entries) if (!order.includes(entry.strategy.category)) order.push(entry.strategy.category)
    return order
  }, [entries])

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase()
    return entries.filter((entry) => {
      const s = entry.strategy
      if (category !== 'all' && s.category !== category) return false
      if (onlyOwned && entry.dlcs.some((dlc) => !isDlcEnabled(settings, dlc))) return false
      if (!q) return true
      const haystack = [
        s.title,
        s.tagline,
        s.whyItWorks,
        s.guide.title,
        s.guide.author ?? '',
        s.characterId ? index.byId.get(s.characterId)?.name ?? '' : '',
        s.stageId ? index.byId.get(s.stageId)?.name ?? '' : '',
        ...strategyModeChips(s.modes).map((chip) => chip.label),
        ...s.weapons.map((w) => index.byId.get(w.id)?.name ?? ''),
        ...s.passives.map((p) => index.byId.get(p.id)?.name ?? ''),
        ...s.arcanas.map((a) => index.byId.get(a)?.name ?? ''),
      ]
        .join(' ')
        .toLowerCase()
      return haystack.includes(q)
    })
  }, [entries, category, query, onlyOwned, settings, index])

  const filterButton = (id: string, label: ReactNode, count: number) => (
    <button key={id} type="button" className={`chip-filter ${category === id ? 'is-active' : ''}`} onClick={() => setCategory(id)} aria-pressed={category === id}>
      {label}
      <span>{count}</span>
    </button>
  )

  return (
    <div className="screen">
      <div className="screen-head">
        <div className="screen-title">
          <h1>Community strategies</h1>
          <p>
            Real builds from real guides — each card links to the single guide it comes from, lists the run modes that guide asks for (Hyper, Hurry, Inverse, Endless, Limit Break…) and applies the ones the planner can set when you load it. Recipes are verified against patch {index.data.meta.patch}.
          </p>
        </div>
        <div className="screen-tools">
          <label className="search-box search-box-screen">
            <Icon name="search" size={15} />
            <input type="search" value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search strategies…" aria-label="Search strategies" spellCheck={false} />
            {query ? (
              <button type="button" className="search-clear" onClick={() => setQuery('')} aria-label="Clear search">
                <Icon name="x" size={12} />
              </button>
            ) : null}
          </label>
          <button type="button" className={`filter-toggle ${onlyOwned ? 'is-active' : ''}`} onClick={() => setOnlyOwned((v) => !v)} aria-pressed={onlyOwned} title="Hide strategies that need a DLC you switched off">
            <Icon name="check" size={14} />
            <span>Only my DLC</span>
          </button>
        </div>
      </div>

      <div className="filter-row">
        {filterButton('all', 'All', entries.length)}
        {categories.map((id) => filterButton(id, categoryMeta(id).label, entries.filter((e) => e.strategy.category === id).length))}
      </div>

      <div className="screen-scroll">
        {filtered.length === 0 ? (
          <div className="screen-empty">
            <h3>No strategies match</h3>
            <p>Try another category or clear the search and DLC filter.</p>
            <button
              type="button"
              className="btn btn-ghost btn-sm"
              onClick={() => {
                setCategory('all')
                setQuery('')
                setOnlyOwned(false)
              }}
            >
              Reset filters
            </button>
          </div>
        ) : (
          <div className="strategy-grid">
            {filtered.map((entry) => (
              <StrategyCard
                key={entry.strategy.id}
                entry={entry}
                onLoad={() => loadBuild(entry.build, `“${entry.strategy.title}”`, strategyOffPlannerModes(entry.strategy.modes))}
              />
            ))}
          </div>
        )}
        <p className="screen-footnote">Each card links to the one guide its build comes from. Recipes are verified against the wiki’s Evolution page; “Planner note” lines explain anywhere the planner had to adapt the guide’s list.</p>
      </div>
    </div>
  )
}
