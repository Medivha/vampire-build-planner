/* Left column: the build itself — character, weapon slots, passive slots, arcanas, stage.
 * Counts are hoverable: every limit explains where its number comes from (co-op, character,
 * items, modes) via <LimitCard>. */
import type { ReactNode } from 'react'
import { useApp } from '../../state/AppState'
import { HoverCard } from '../../components/HoverCard'
import { Sprite } from '../../components/Sprite'
import { ItemCard, ItemChip } from '../../components/ItemCard'
import { DlcChip } from '../../components/ItemBits'
import { Icon } from '../../components/icons'
import { LimitCard } from '../../components/LimitCard'
import { RuleTip } from '../../components/RuleTip'
import { itemName, type ArcanaSlotView, type Evaluation, type PassiveSlotView, type WeaponSlotView } from '../../lib/engine'
import type { DatasetIndex } from '../../lib/dataset'
import { COOP_SLOTS, type LimitBreakdown } from '../../lib/limits'
import type { Item } from '../../lib/types'

function SlotHint({ slot, evaluation, index }: { slot: WeaponSlotView; evaluation: Evaluation; index: DatasetIndex }) {
  const current = slot.chain[slot.chain.length - 1]
  const candidates = evaluation.nextSteps.filter((s) => s.recipe.weapons.includes(current))
  if (candidates.length === 0) return <span className="wslot-sub">&nbsp;</span>
  const best = candidates[0]
  const missing = best.ingredients.filter((i) => !i.present)
  const target = itemName(index, best.recipe.resultId)
  const first = missing[0]
  if (!first) return <span className="wslot-sub">&nbsp;</span>
  const firstLabel = `${itemName(index, first.itemId)}${first.maxLevel ? ' (max)' : ''}`
  return (
    <span className="wslot-sub wslot-hint" title={`Evolves into ${target} — still needs ${missing.map((i) => itemName(index, i.itemId)).join(' + ')}`}>
      + {firstLabel}
      {missing.length > 1 ? ` +${missing.length - 1}` : ''}
    </span>
  )
}

function SlotCard({ slot }: { slot: WeaponSlotView }) {
  const { index, evaluation } = useApp()
  const shown = index.byId.get(slot.resultId ?? slot.baseId) as Item
  /* What the player drafted for this slot: the base weapon plus any union partners merged in. */
  const sources = [slot.baseId, ...slot.mergedFrom].map((id) => itemName(index, id))
  return (
    <div className="slot-card">
      <ItemCard item={shown} />
      {slot.resultId ? (
        <p className="slot-card-note">
          Drafted as: {sources.join(' + ')}
          {slot.chain.length > 2 ? ` (via ${slot.chain.slice(1, -1).map((id) => itemName(index, id)).join(' → ')})` : ''}
        </p>
      ) : null}
      {slot.fixed ? <p className="slot-card-note">Locked in by {evaluation.character?.name ?? 'the character'}.</p> : null}
      <p className="slot-card-note slot-card-hint">Click the × on the slot to remove it from the build.</p>
    </div>
  )
}

function WeaponSlot({ slot, position }: { slot?: WeaponSlotView; position: number }) {
  const { index, evaluation, act, setPickerTab } = useApp()
  if (!slot) {
    return (
      <button type="button" className="wslot wslot-empty" onClick={() => setPickerTab('weapons')} aria-label={`Empty weapon slot ${position}`}>
        <span className="wslot-plus">
          <Icon name="plus" size={16} />
        </span>
        <span className="wslot-name">Empty slot</span>
      </button>
    )
  }
  const base = index.byId.get(slot.baseId) as Item
  const shown = (slot.resultId ? index.byId.get(slot.resultId) : base) as Item
  const evolved = Boolean(slot.resultId)
  return (
    <HoverCard className="wslot-anchor" render={() => <SlotCard slot={slot} />}>
      <div className={`wslot ${evolved ? 'is-evolved' : ''} ${slot.fixed ? 'is-fixed' : ''}`}>
        <div className="wslot-art">
          <Sprite item={shown} size={38} />
          {evolved ? (
            <span className="wslot-base" title={`Base: ${base.name}`}>
              <Sprite item={base} size={18} />
            </span>
          ) : null}
          {slot.fixed ? (
            <span className="wslot-lock" title="Locked: starting weapon">
              <Icon name="lock" size={9} />
            </span>
          ) : null}
        </div>
        {slot.fixed ? null : (
          <button type="button" className="slot-x" onClick={() => act({ type: 'removeSlot', id: slot.baseId })} aria-label={`Remove ${base.name}`}>
            <Icon name="x" size={11} />
          </button>
        )}
        <div className="wslot-name">{shown.name}</div>
        {evolved ? <div className="wslot-sub">{`from ${[slot.baseId, ...slot.mergedFrom].map((id) => itemName(index, id)).join(' + ')}`}</div> : <SlotHint slot={slot} evaluation={evaluation} index={index} />}
      </div>
    </HoverCard>
  )
}

function PassiveSlot({ slot, position }: { slot?: PassiveSlotView; position: number }) {
  const { index, evaluation, act, setPickerTab } = useApp()
  if (!slot) {
    return (
      <button type="button" className="pslot pslot-empty" onClick={() => setPickerTab('passives')} aria-label={`Empty passive slot ${position}`}>
        <span className="pslot-plus">
          <Icon name="plus" size={13} />
        </span>
        <span className="pslot-name">Empty</span>
      </button>
    )
  }
  const item = index.byId.get(slot.id) as Item
  const completes = evaluation.ready.filter((s) => s.recipe.passives.includes(item.id)).length
  return (
    <HoverCard className="pslot-anchor" render={() => <ItemCard item={item} />}>
      <div className={`pslot ${slot.fixed ? 'is-fixed' : ''} ${completes > 0 ? 'is-completing' : ''}`}>
        <Sprite item={item} size={24} />
        <span className="pslot-name">{item.name}</span>
        {completes > 0 ? (
          <span className="pslot-check" title={`Completes ${completes} recipe${completes > 1 ? 's' : ''}`}>
            <Icon name="check" size={10} />
          </span>
        ) : null}
        {slot.fixed ? (
          <span className="pslot-lock" title="Locked: comes with the character">
            <Icon name="lock" size={9} />
          </span>
        ) : (
          <button type="button" className="slot-x" onClick={() => act({ type: 'removeSlot', id: item.id })} aria-label={`Remove ${item.name}`}>
            <Icon name="x" size={10} />
          </button>
        )}
      </div>
    </HoverCard>
  )
}

function ArcanaSlot({ slot }: { slot?: ArcanaSlotView }) {
  const { index, evaluation, act, setPickerTab } = useApp()
  if (!slot) {
    return (
      <button type="button" className="aslot aslot-empty" onClick={() => setPickerTab('arcanas')} aria-label="Empty Arcana slot">
        <span className="aslot-art aslot-plus">
          <Icon name="plus" size={15} />
        </span>
        <span className="aslot-name">Add Arcana</span>
      </button>
    )
  }
  const item = index.byId.get(slot.id) as Item
  const boosted = evaluation.arcanaBoosts.find((b) => b.arcanaId === item.id)?.boostedIds.length ?? 0
  return (
    <HoverCard className="aslot-anchor" render={() => <ItemCard item={item} />}>
      <div className={`aslot ${slot.fixed ? 'is-fixed' : ''} ${boosted > 0 ? 'is-active' : ''}`}>
        <span className="aslot-art">
          <Sprite item={item} size={34} mode="natural" />
        </span>
        <span className="aslot-name">{item.name}</span>
        {boosted > 0 ? (
          <span className="aslot-boost" title={`Empowers ${boosted} item${boosted > 1 ? 's' : ''} in this build`}>
            {boosted}
          </span>
        ) : null}
        {slot.fixed ? (
          <span className="aslot-lock" title="Built into the character — never uses a pick">
            <Icon name="lock" size={9} />
          </span>
        ) : (
          <button type="button" className="slot-x" onClick={() => act({ type: 'removeSlot', id: item.id })} aria-label={`Remove ${item.name}`}>
            <Icon name="x" size={10} />
          </button>
        )}
      </div>
    </HoverCard>
  )
}

/** Chaos & co. start with many Arcanas active: collapse them into one summary tile. */
function BuiltInArcanas({ ids }: { ids: string[] }) {
  const { index } = useApp()
  const items = ids.map((id) => index.byId.get(id)).filter((item): item is Item => Boolean(item))
  const first = items[0]
  if (!first) return null
  return (
    <HoverCard
      className="aslot-anchor"
      render={() => (
        <div className="limit-card builtin-card">
          <div className="limit-head">
            <span className="limit-title">Built-in Arcanas</span>
            <span className="limit-total">{ids.length}</span>
          </div>
          <p className="builtin-note">Always active for this character — they never use one of your Arcana picks, and their boosts count.</p>
          <div className="chip-row">
            {items.map((item) => (
              <ItemChip key={item.id} id={item.id} state="info" size={16} />
            ))}
          </div>
        </div>
      )}
    >
      <div className="aslot is-fixed is-builtin">
        <span className="aslot-art">
          <Sprite item={first} size={34} mode="natural" />
        </span>
        <span className="aslot-name">{ids.length} built-in</span>
        <span className="aslot-boost" title={`${ids.length} built-in Arcanas`}>
          ×{ids.length}
        </span>
        <span className="aslot-lock" title="Built into the character — never uses a pick">
          <Icon name="lock" size={9} />
        </span>
      </div>
    </HoverCard>
  )
}

/** Used / max counter that opens a LimitCard explaining every part of the limit. */
function LimitCount({ title, unit, used, max, breakdown, unlimited, children }: { title: string; unit: string; used: number; max: number; breakdown: LimitBreakdown; unlimited?: boolean; children?: ReactNode }) {
  const mod = unlimited ? Infinity : breakdown.total - breakdown.base
  return (
    <HoverCard className="bp-count-anchor" delay={80} render={() => <LimitCard title={title} breakdown={breakdown} unit={unit} />}>
      <button type="button" className="bp-count" aria-label={`${title}: ${used} of ${unlimited ? 'unlimited' : max}. Hover for details.`}>
        <b>{used}</b>/{unlimited ? '∞' : max}
        {children}
        {mod !== 0 ? <em className={`bp-mod ${mod > 0 || unlimited ? 'is-up' : 'is-down'}`}>{unlimited ? 'no cap' : `${mod > 0 ? '+' : ''}${mod}`}</em> : null}
      </button>
    </HoverCard>
  )
}

/** Run set-up: co-op party size, Mindbender weapon cap, Inverse / Endless Mode, Arcanas toggle.
 * Always visible at the top of the build panel so the active rules are never hidden. */
function RunSetup() {
  const { build, act } = useApp()
  const players = build.players && build.players > 1 ? build.players : 1
  const weaponLimit = build.weaponLimit && build.weaponLimit < 6 ? build.weaponLimit : 6
  const activeHints: string[] = []
  if (players > 1) activeHints.push(`${players} players: each player gets ${COOP_SLOTS[players]} weapon and ${COOP_SLOTS[players]} passive slots (Perkeo keeps 100).`)
  if (weaponLimit < 6) activeHints.push(`Mindbender cap: at most ${weaponLimit} weapons this run — passive slots stay the same.`)
  if (build.inverse && build.endless) activeHints.push('Inverse + Endless: the Merchant returns each 30-minute cycle with another Arcana (20,000 gold each) — Arcana picks effectively uncapped.')
  else if (build.inverse) activeHints.push('Inverse Mode: the Merchant sells one extra Arcana for 20,000 gold.')
  if (build.noArcanas) activeHints.push('Arcanas are switched off — built-in character Arcanas still work, but there are no picks.')
  const modified = players > 1 || weaponLimit < 6 || Boolean(build.inverse) || Boolean(build.noArcanas)
  return (
    <section className="bp-section run-section" aria-label="Run set-up">
      <div className="bp-head">
        <h3>
          Run set-up
          <RuleTip title="Run set-up & limits">
            <p>Optional run rules that change your limits. Everything is off by default and always visible here.</p>
            <p>
              <b>Players</b> — co-op / Party Mode: 2, 3 or 4 players → each player gets 4, 3 or 2 weapon and passive slots. Arcana picks stay shared.
            </p>
            <p>
              <b>Max weapons</b> — the Mindbender relic lets you cap weapons between 1 and 6 for a run. It never raises the 6-weapon cap or touches passive slots.
            </p>
            <p>
              <b>Inverse Mode</b> — the Merchant sells an extra Arcana for 20,000 gold; with <b>Endless</b> he returns every 30-minute cycle with another one.
            </p>
            <p>
              <b>Arcanas off</b> — the stage-select toggle: no starting pick, no Arcana bosses or chests; built-in character Arcanas still work.
            </p>
          </RuleTip>
        </h3>
        <span className="run-state">{modified ? 'Modified' : 'Default'}</span>
      </div>
      <div className="run-row run-row-split">
        <div className="seg seg-sm" role="group" aria-label="Number of players">
          {([1, 2, 3, 4] as const).map((n) => (
            <button
              key={n}
              type="button"
              className={`seg-btn ${players === n ? 'is-active' : ''}`}
              aria-pressed={players === n}
              title={n === 1 ? 'Solo run (6 weapon & passive slots)' : `${n} players co-op / Party Mode — ${COOP_SLOTS[n]} weapon & passive slots each`}
              onClick={() => act({ type: 'setRunMode', players: n })}
            >
              {n === 1 ? 'Solo' : `${n}P`}
            </button>
          ))}
        </div>
        <label className="run-max" title="Mindbender relic: cap weapons at 1–6 for this run (it only lowers the cap; passive slots stay at 6)">
          <span className="run-label">Max weapons</span>
          <select
            className="run-select"
            value={weaponLimit}
            onChange={(event) => act({ type: 'setRunMode', weaponLimit: Number(event.target.value) })}
            aria-label="Maximum weapons (Mindbender relic)"
          >
            {[1, 2, 3, 4, 5, 6].map((n) => (
              <option key={n} value={n}>
                {n}
              </option>
            ))}
          </select>
        </label>
      </div>
      <div className="run-toggles">
        <button type="button" className={`run-chip ${build.inverse ? 'is-on' : ''}`} aria-pressed={Boolean(build.inverse)} title="Merchant sells one extra Arcana for 20,000 gold" onClick={() => act({ type: 'setRunMode', inverse: !build.inverse })}>
          Inverse Mode
        </button>
        <button
          type="button"
          className={`run-chip ${build.endless && build.inverse ? 'is-on' : ''}`}
          aria-pressed={Boolean(build.endless && build.inverse)}
          disabled={!build.inverse}
          title={build.inverse ? 'Merchant returns every 30-minute cycle with another Arcana' : 'Turn on Inverse Mode first'}
          onClick={() => act({ type: 'setRunMode', endless: !build.endless })}
        >
          Endless
        </button>
        <button type="button" className={`run-chip ${build.noArcanas ? 'is-on' : ''}`} aria-pressed={Boolean(build.noArcanas)} title="Arcanas stage toggle: no picks, no Arcana bosses or chests; built-in Arcanas still work" onClick={() => act({ type: 'setRunMode', noArcanas: !build.noArcanas })}>
          Arcanas off
        </button>
      </div>
      <p className="run-hint">{activeHints.length > 0 ? activeHints.join(' ') : 'Standard run · 6 weapons · 6 passives · 3 Arcana picks'}</p>
    </section>
  )
}

export function BuildPanel() {
  const { index, evaluation, act, setPickerTab, pickerTab } = useApp()
  const { character, stage, limits } = evaluation

  const weaponSlots: Array<WeaponSlotView | undefined> = [...evaluation.weaponSlots]
  const weaponBoxes = Math.max(evaluation.maxWeaponSlots, weaponSlots.length)
  while (weaponSlots.length < weaponBoxes) weaponSlots.push(undefined)
  const passiveSlots: Array<PassiveSlotView | undefined> = [...evaluation.passiveSlots]
  /* Perkeo has 100 slots: show at most 10 boxes and summarise the rest. */
  const passiveBoxes = Math.min(Math.max(evaluation.maxPassiveSlots, passiveSlots.length), Math.max(10, passiveSlots.length))
  while (passiveSlots.length < passiveBoxes) passiveSlots.push(undefined)
  const passiveBoxesHidden = Math.max(0, evaluation.maxPassiveSlots - passiveBoxes)

  /* ---- arcanas: built-in Arcanas (free) + pick boxes (limited) ---- */
  const fixedArcanas = evaluation.arcanaSlots.filter((slot) => slot.fixed)
  const pickedArcanas = evaluation.arcanaSlots.filter((slot) => !slot.fixed)
  const unlimitedArcanas = Boolean(limits.arcanas.unlimited)
  const shownPicks = pickedArcanas.slice(0, 6)
  const hiddenPicks = pickedArcanas.length - shownPicks.length
  const pickBoxes: Array<ArcanaSlotView | undefined> = [...shownPicks]
  const targetPicks = unlimitedArcanas ? Math.max(5, pickBoxes.length + 1) : Math.max(evaluation.maxArcanas, pickBoxes.length)
  while (pickBoxes.length < Math.min(targetPicks, 6)) pickBoxes.push(undefined)
  const fixedTiles = fixedArcanas.length > 2 ? 1 : fixedArcanas.length
  const arcanaBoxes = fixedTiles + pickBoxes.length
  const arcanaCols = Math.max(1, Math.min(arcanaBoxes, 5))

  const freed = evaluation.freedWeaponSlots

  return (
    <aside className="panel build-panel" aria-label="Your build">
      <div className="bp-scroll">
        <RunSetup />

        {/* ---------------- character ---------------- */}
        <section className="bp-section">
          <div className="bp-head">
            <h3>Character</h3>
          </div>
          {character ? (
            <div className="char-card">
              <HoverCard className="char-card-main" render={() => <ItemCard item={character} />}>
                <button type="button" className="char-card-btn" onClick={() => setPickerTab('characters')} aria-label={`Change character (current: ${character.name})`}>
                  <span className="char-art">
                    <Sprite item={character} size={44} animate />
                  </span>
                  <span className="char-info">
                    <span className="char-name">
                      {character.name}
                      {character.dlc !== 'base' ? <DlcChip dlc={character.dlc} /> : null}
                    </span>
                    <span className="char-desc">{character.description}</span>
                  </span>
                </button>
              </HoverCard>
              <button type="button" className="slot-x char-x" onClick={() => act({ type: 'removeSlot', id: character.id })} aria-label="Remove character">
                <Icon name="x" size={12} />
              </button>
            </div>
          ) : (
            <button type="button" className={`char-card char-empty ${pickerTab === 'characters' ? 'is-current' : ''}`} onClick={() => setPickerTab('characters')}>
              <span className="char-empty-icon">
                <Icon name="user" size={20} />
              </span>
              <span className="char-empty-text">
                <b>Choose a character</b>
                <small>Their starting kit is locked into your slots</small>
              </span>
            </button>
          )}
        </section>

        {/* ---------------- weapons ---------------- */}
        <section className="bp-section">
          <div className="bp-head">
            <h3>
              Weapons
              <RuleTip title="How weapon slots work">
                <p>
                  You draft up to <b>6 weapons</b> from level-ups. A character’s starting weapon is locked into one of those slots — even when it is already evolved, like Leda’s Holy Wand.
                </p>
                <p>
                  These never use a slot: <b>stage pickups</b>, <b>hidden character weapons</b>, and the result of a <b>union</b> — a union merges several weapons into one slot and frees the rest (shown as “+N freed”).
                </p>
                <p>
                  In <b>co-op / Party Mode</b> each player gets fewer slots: <b>4</b> with 2 players, <b>3</b> with 3, <b>2</b> with 4. Hover the counter to see where its number comes from.
                </p>
              </RuleTip>
            </h3>
            <LimitCount title="Weapon slots" unit="slots" used={evaluation.usedWeaponSlots} max={evaluation.maxWeaponSlots} breakdown={limits.weapons}>
              {freed > 0 ? <em className="bp-freed">+{freed} freed</em> : null}
            </LimitCount>
          </div>
          <div className="weapon-grid">
            {weaponSlots.slice(0, weaponBoxes).map((slot, i) => (
              <WeaponSlot key={slot ? `${slot.baseId}-${i}` : `empty-${i}`} slot={slot} position={i + 1} />
            ))}
          </div>
        </section>

        {/* ---------------- passives ---------------- */}
        <section className="bp-section">
          <div className="bp-head">
            <h3>
              Passives
              <RuleTip title="How passive slots work">
                <p>
                  You draft up to <b>6 passives</b> from level-ups. <b>Stage pickups</b> and <b>gift passives</b> (marked “no slot”, like the Amimic family, Mini Crewmates and Weapon Power-Up) never use one of those slots.
                </p>
                <p>
                  Some characters raise the limit: <b>Perkeo</b> (100), <b>Engineer Gino</b> (+3 at levels 2, 12, 22), <b>Congregation</b> (+1 for every Revival you own). <b>Amimic Valkyrie</b> adds up to +3 slots.
                </p>
                <p>
                  In <b>co-op / Party Mode</b> each player gets <b>4 / 3 / 2</b> passive slots with 2 / 3 / 4 players (Perkeo ignores this). Hover the counter for the exact breakdown.
                </p>
              </RuleTip>
            </h3>
            <LimitCount title="Passive slots" unit="slots" used={evaluation.usedPassiveSlots} max={evaluation.maxPassiveSlots} breakdown={limits.passives} />
          </div>
          <div className="passive-grid">
            {passiveSlots.map((slot, i) => (
              <PassiveSlot key={slot ? slot.id : `empty-${i}`} slot={slot} position={i + 1} />
            ))}
          </div>
          {passiveBoxesHidden > 0 ? <p className="slots-more">+{passiveBoxesHidden} more passive slot{passiveBoxesHidden > 1 ? 's' : ''} — hover the counter for details</p> : null}
          {evaluation.freeExtraIds.length > 0 ? (
            <div className="bp-free">
              <span className="bp-free-label">Free extras · no slot used</span>
              <div className="chip-row">
                {evaluation.freeExtraIds.map((id) => {
                  const item = index.byId.get(id)
                  const spawned = evaluation.available.get(id)?.source === 'spawned'
                  const tag = spawned ? 'spawned' : !item || item.kind !== 'passive' ? 'hidden' : evaluation.freePassiveIds.includes(id) ? 'no slot' : 'free'
                  return <ItemChip key={id} id={id} state="info" tag={tag} size={16} />
                })}
              </div>
            </div>
          ) : null}
        </section>

        {/* ---------------- arcanas ---------------- */}
        <section className="bp-section">
          <div className="bp-head">
            <h3>
              Arcanas
              <RuleTip title="How Arcana picks work">
                <p>
                  Normally you pick <b>3 Arcanas</b> per run: one at the start, then one at 11:00 and one at 21:00 from the Arcana bosses.
                </p>
                <p>
                  <b>Inverse Mode</b> adds one more (the Merchant sells it for 20,000 gold). <b>Queen Sigma</b> gets 5 picks, <b>Nathan Graves</b> 5 plus his built-in Awake, <b>Chaos</b> only 1 but starts with 21 built-in Arcanas. Built-in Arcanas never use a pick.
                </p>
                <p>
                  <b>VI - Moonlight Bolero</b> lifts the cap (dark-chest bosses can keep dropping Arcana Chests). <b>Eudaimonia Machine</b> disables Arcanas completely.
                </p>
              </RuleTip>
            </h3>
            <LimitCount title="Arcana picks" unit="picks" used={evaluation.usedArcanas} max={evaluation.maxArcanas} breakdown={limits.arcanas} unlimited={unlimitedArcanas}>
              {fixedArcanas.length > 0 ? <em className="bp-builtin">+{fixedArcanas.length} built-in</em> : null}
            </LimitCount>
          </div>
          {evaluation.maxArcanas === 0 && evaluation.arcanaSlots.length === 0 ? (
            <div className="arcana-off">
              <Icon name="info" size={13} /> Arcanas are disabled on {stage?.name ?? 'this stage'}.
            </div>
          ) : (
            <div className="arcana-grid" style={{ gridTemplateColumns: `repeat(${arcanaCols}, minmax(0, 1fr))` }}>
              {fixedArcanas.length > 2 ? (
                <BuiltInArcanas key="builtin" ids={fixedArcanas.map((slot) => slot.id)} />
              ) : (
                fixedArcanas.map((slot) => <ArcanaSlot key={`fixed-${slot.id}`} slot={slot} />)
              )}
              {pickBoxes.map((slot, i) => (
                <ArcanaSlot key={slot ? `pick-${slot.id}` : `empty-${i}`} slot={slot} />
              ))}
            </div>
          )}
          {hiddenPicks > 0 ? <p className="arcana-more">+{hiddenPicks} more pick{hiddenPicks > 1 ? 's' : ''} — hover the counter for the full limit.</p> : null}
        </section>

        {/* ---------------- stage ---------------- */}
        <section className="bp-section">
          <div className="bp-head">
            <h3>
              Stage
              <RuleTip title="What stage pickups are">
                <p>
                  Many stages have <b>free items lying on the map</b> (the small icons in the stage card). They never use a slot, but count as owned for recipes — a stage can hand you the passive you are missing.
                </p>
                <p>
                  Most stages also hide four relics — <b>Silver Ring, Gold Ring, Metaglio Left, Metaglio Right</b> — needed for Infinite Corridor and Crimson Shroud. They appear after unlocking the Yellow Sign.
                </p>
              </RuleTip>
            </h3>
          </div>
          {stage ? (
            <div className="stage-card">
              <HoverCard className="stage-card-main" render={() => <ItemCard item={stage} />}>
                <button type="button" className="stage-card-btn" onClick={() => setPickerTab('stages')} aria-label={`Change stage (current: ${stage.name})`}>
                  <span className="stage-art">
                    <Sprite item={stage} size={42} mode="contain" />
                  </span>
                  <span className="stage-info">
                    <span className="stage-name">
                      {stage.name}
                      {stage.dlc !== 'base' ? <DlcChip dlc={stage.dlc} /> : null}
                    </span>
                    <span className="stage-pickups">
                      {evaluation.stagePickups.slice(0, 8).map((pickup) => (
                        <span className="stage-pick" key={pickup.id}>
                          <Sprite item={pickup} size={20} />
                        </span>
                      ))}
                      {evaluation.stagePickups.length > 8 ? <span className="stage-more">+{evaluation.stagePickups.length - 8}</span> : null}
                    </span>
                    <span className="stage-note">
                      {evaluation.stagePickups.length > 0 ? `${evaluation.stagePickups.length} free pickups · no slots used` : 'No free pickups on this stage'}
                    </span>
                  </span>
                </button>
              </HoverCard>
              <button type="button" className="slot-x stage-x" onClick={() => act({ type: 'removeSlot', id: stage.id })} aria-label="Remove stage">
                <Icon name="x" size={12} />
              </button>
            </div>
          ) : (
            <button type="button" className={`stage-card stage-empty ${pickerTab === 'stages' ? 'is-current' : ''}`} onClick={() => setPickerTab('stages')}>
              <span className="char-empty-icon">
                <Icon name="map" size={18} />
              </span>
              <span className="char-empty-text">
                <b>Choose a stage</b>
                <small>Its free pickups and hidden relics count for recipes</small>
              </span>
            </button>
          )}
        </section>
      </div>

      <div className="bp-foot">
        <button type="button" className="btn btn-ghost btn-sm" onClick={() => act({ type: 'reset' })}>
          <Icon name="reset" size={14} /> Clear build
        </button>
        <span className="bp-foot-hint">Patch {index.data.meta.patch} · {index.data.recipes.length} recipes</span>
      </div>
    </aside>
  )
}
