/* Slot-focused planner workspace.
 *
 * The persistent Run Sheet on the left always shows the full build, while the composer on
 * the right focuses on one edit at a time: Weapon slot 6 by default, or one of the other
 * categories. Every row carries its consequence (effect, evolution path, required passive,
 * fit state) and a live preview band explains what the current pick would change.
 */
import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { useApp, type PickerTab } from '../../state/AppState'
import { HoverCard } from '../../components/HoverCard'
import { Sprite } from '../../components/Sprite'
import { ItemCard, ItemChip } from '../../components/ItemCard'
import { DlcChip } from '../../components/ItemBits'
import { Icon, type IconName } from '../../components/icons'
import { LimitCard } from '../../components/LimitCard'
import { RuleTip } from '../../components/RuleTip'
import { SynergyPanel } from './SynergyPanel'
import { searchItems } from '../../lib/dataset'
import { computeFits, fitItemsForTab, sortFitIds, type FitMap, type FitReason, type FitTab } from '../../lib/fits'
import { evaluate, itemName, type Evaluation } from '../../lib/engine'
import { COOP_SLOTS, type LimitBreakdown } from '../../lib/limits'
import { isDlcEnabled } from '../../lib/storage'
import type { Item, Recipe } from '../../lib/types'

type View = PickerTab | 'review'

const TABS: Array<{ id: PickerTab; label: string; icon: IconName }> = [
  { id: 'weapons', label: 'Weapons', icon: 'wand' },
  { id: 'passives', label: 'Passives', icon: 'sparkles' },
  { id: 'arcanas', label: 'Arcanas', icon: 'cards' },
  { id: 'characters', label: 'Characters', icon: 'user' },
  { id: 'stages', label: 'Stages', icon: 'map' },
]

const PLACEHOLDERS: Record<View, string> = {
  weapons: 'Search base weapons — try “wand”, “bible”, “cross”…',
  passives: 'Search passive items — try “spinach”, “heart”, “tome”…',
  arcanas: 'Search Arcanas and Darkanas…',
  characters: 'Search characters…',
  stages: 'Search stages…',
  review: '',
}

const TITLES: Record<PickerTab, string> = {
  weapons: 'Weapon slot',
  passives: 'Passives',
  arcanas: 'Arcanas',
  characters: 'Character',
  stages: 'Stage',
}

const SUBTITLES: Record<View, ReactNode> = {
  weapons: (
    <>
      One slot at a time. Pick a <b>base weapon</b> — its evolution and required passive are checked against this build before anything changes.
    </>
  ),
  passives: (
    <>
      Every passive fills one of six slots. Its <b>evolution link</b> shows which weapon it completes.
    </>
  ),
  arcanas: (
    <>
      Arcana picks are limited (3 by default). Each card lists the items it <b>empowers</b> in this build.
    </>
  ),
  characters: (
    <>
      A character locks their <b>starting kit</b> into your slots — including already-evolved starters.
    </>
  ),
  stages: (
    <>
      Stage pickups are <b>free</b>: they never use a slot, and they count as owned for recipes and hidden relics.
    </>
  ),
  review: <>Everything the engine has checked for this build — recipes, next steps, coverage and notes.</>,
}

const SCOPE_NOTES: Record<View, ReactNode> = {
  weapons: (
    <>
      Scope: <b>base weapons only.</b> Evolutions are outcomes, not choices — they appear in the recipe line, never in this list.
    </>
  ),
  passives: (
    <>
      Scope: <b>passive items only.</b> They fill passive slots and feed recipes; weapons are never listed here.
    </>
  ),
  arcanas: (
    <>
      Scope: <b>Arcanas only.</b> Major Arcanas and Darkanas — picks are shared across co-op players.
    </>
  ),
  characters: (
    <>
      Scope: <b>characters only.</b> Their starting kit is locked into your slots and cannot be removed.
    </>
  ),
  stages: (
    <>
      Scope: <b>stages only.</b> Pickups from the selected stage are shown as free items in your run sheet.
    </>
  ),
  review: <>Scope: the <b>whole build</b>, live.</>,
}

const LIST_HEADS: Record<PickerTab, string> = {
  weapons: 'BASE WEAPON → EVOLUTION',
  passives: 'PASSIVE → RECIPE IT FEEDS',
  arcanas: 'ARCANA → WHAT IT EMPOWERS',
  characters: 'CHARACTER → STARTING KIT',
  stages: 'STAGE → FREE PICKUPS',
}

const ARCANA_ORDER: Record<string, number> = {
  '0': 0, I: 1, II: 2, III: 3, IV: 4, V: 5, VI: 6, VII: 7, VIII: 8, IX: 9, X: 10,
  XI: 11, XII: 12, XIII: 13, XIV: 14, XV: 15, XVI: 16, XVII: 17, XVIII: 18, XIX: 19, XX: 20, XXI: 21,
}

function isItemInBuild(item: Item, build: ReturnType<typeof useApp>['build'], ev: Evaluation): boolean {
  switch (item.kind) {
    case 'weapon':
      return ev.fixedWeaponIds.includes(item.id) || build.weapons.includes(item.id)
    case 'passive':
      return ev.fixedPassiveIds.includes(item.id) || build.passives.includes(item.id)
    case 'arcana':
      return ev.fixedArcanaIds.includes(item.id) || build.arcanas.includes(item.id)
    case 'character':
      return build.characterId === item.id
    case 'stage':
      return build.stageId === item.id
    default:
      return ev.available.has(item.id)
  }
}

function CounterCell({
  title,
  label,
  used,
  max,
  breakdown,
  unlimited,
  extra,
}: {
  title: string
  label: string
  used: number
  max: number
  breakdown: LimitBreakdown
  unlimited?: boolean
  extra?: ReactNode
}) {
  const mod = unlimited ? Infinity : breakdown.total - breakdown.base
  return (
    <HoverCard className="sfs-counter" delay={80} render={() => <LimitCard title={title} breakdown={breakdown} unit="slots" />}>
      <button type="button" className="bp-count sfs-counter-btn" aria-label={`${title}: ${used} of ${unlimited ? 'unlimited' : max}. Hover for details.`}>
        <span className="sfs-cn">
          <b>{used}</b>
          <span>/{unlimited ? '∞' : max}</span>
        </span>
        <span className="sfs-cl">{label}</span>
        {mod !== 0 ? <em className={`bp-mod sfs-cmod ${mod > 0 || unlimited ? 'is-up' : 'is-down'}`}>{unlimited ? 'no cap' : `${mod > 0 ? '+' : ''}${mod}`}</em> : null}
        {extra}
      </button>
    </HoverCard>
  )
}

function RunSetupRail() {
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
    <section className="sfs-sect run-section" aria-label="Run set-up">
      <div className="sfs-sect-head">
        <span className="sfs-kicker">
          RUN SETUP
          <RuleTip title="Run set-up & limits">
            <p>
              Optional run rules that change your limits. Everything is off by default and always visible here.
            </p>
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
        </span>
        <span className="run-state">{modified ? 'Modified' : 'Default'}</span>
      </div>
      <div className="sfs-setup">
        <div className="sfs-srow">
          <span className="sfs-sl">Players</span>
          <div className="seg" role="group" aria-label="Number of players">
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
        </div>
        <div className="sfs-srow">
          <span className="sfs-sl">Max weapons</span>
          <select
            className="run-select"
            value={weaponLimit}
            onChange={(event) => act({ type: 'setRunMode', weaponLimit: Number(event.target.value) })}
            aria-label="Maximum weapons (Mindbender relic)"
            title="Mindbender relic: cap weapons at 1–6 for this run (it only lowers the cap; passive slots stay at 6)"
          >
            {[1, 2, 3, 4, 5, 6].map((n) => (
              <option key={n} value={n}>
                {n}
              </option>
            ))}
          </select>
          <button
            type="button"
            className={`sfs-tog ${build.noArcanas ? 'is-off' : 'is-on'}`}
            aria-pressed={!build.noArcanas}
            title="Arcanas stage toggle: no picks, no Arcana bosses or chests; built-in Arcanas still work"
            onClick={() => act({ type: 'setRunMode', noArcanas: !build.noArcanas })}
          >
            <span className="sfs-sw" aria-hidden="true" />
            Arcanas
            <span className="sfs-tv">{build.noArcanas ? 'OFF' : 'ON'}</span>
          </button>
        </div>
        <div className="sfs-srow sfs-srow-toggles">
          <button
            type="button"
            className={`run-chip sfs-tog ${build.inverse ? 'is-on' : ''}`}
            aria-pressed={Boolean(build.inverse)}
            title="Merchant sells one extra Arcana for 20,000 gold"
            onClick={() => act({ type: 'setRunMode', inverse: !build.inverse })}
          >
            <span className="sfs-sw" aria-hidden="true" />
            Inverse Mode
            <span className="sfs-tv">{build.inverse ? 'ON' : 'OFF'}</span>
          </button>
          <button
            type="button"
            className={`run-chip sfs-tog ${build.endless && build.inverse ? 'is-on' : ''}`}
            aria-pressed={Boolean(build.endless && build.inverse)}
            disabled={!build.inverse}
            title={build.inverse ? 'Merchant returns every 30-minute cycle with another Arcana' : 'Turn on Inverse Mode first'}
            onClick={() => act({ type: 'setRunMode', endless: !build.endless })}
          >
            <span className="sfs-sw" aria-hidden="true" />
            Endless
            <span className="sfs-tv">{build.endless && build.inverse ? 'ON' : 'OFF'}</span>
          </button>
        </div>
      </div>
      <p className="run-hint">{activeHints.length > 0 ? activeHints.join(' ') : 'Standard run · 6 weapons · 6 passives · 3 Arcana picks'}</p>
    </section>
  )
}

function RunSheet({
  view,
  setView,
  activeSlot,
  setActiveSlot,
}: {
  view: View
  setView: (v: View) => void
  activeSlot: number
  setActiveSlot: (index: number) => void
}) {
  const { index, evaluation, act } = useApp()
  const { character, stage, limits } = evaluation
  const weaponSlots = [...evaluation.weaponSlots]
  const weaponBoxes = Math.max(evaluation.maxWeaponSlots, weaponSlots.length)
  while (weaponSlots.length < weaponBoxes) weaponSlots.push(undefined as never)

  const passiveSlots = [...evaluation.passiveSlots]
  const passiveBoxes = Math.min(Math.max(evaluation.maxPassiveSlots, passiveSlots.length), Math.max(10, passiveSlots.length))
  while (passiveSlots.length < passiveBoxes) passiveSlots.push(undefined as never)

  const fixedArcanas = evaluation.arcanaSlots.filter((slot) => slot.fixed)
  const pickedArcanas = evaluation.arcanaSlots.filter((slot) => !slot.fixed)
  const arcanaRows = [...fixedArcanas, ...pickedArcanas]
  const unlimitedArcanas = Boolean(limits.arcanas.unlimited)

  const nextStepText = (() => {
    if (evaluation.freeWeaponSlots > 0 && evaluation.weaponSlots.length < evaluation.maxWeaponSlots) {
      return (
        <>
          <b>Fill weapon slot {evaluation.weaponSlots.length + 1}</b> — pick a base weapon, then share the build.
        </>
      )
    }
    if (evaluation.freePassiveSlots > 0) {
      return (
        <>
          <b>Fill your passive slots</b> — they feed the evolutions you drafted.
        </>
      )
    }
    if (evaluation.ready.length > 0) {
      return (
        <>
          <b>Review &amp; share</b> — every recipe is checked live.
        </>
      )
    }
    return (
      <>
        <b>Pick a weapon or character</b> — recipes appear as you draft.
      </>
    )
  })()

  return (
    <aside className="sfs-sheet" aria-label="Run sheet">
      <div className="sfs-sheet-head">
        <span className="sfs-kicker">RUN SHEET</span>
        <span className="sfs-note">Click any row to edit it</span>
      </div>

      <div className="sfs-counters">
        <CounterCell
          title="Weapon slots"
          label="WEAPONS"
          used={evaluation.usedWeaponSlots}
          max={evaluation.maxWeaponSlots}
          breakdown={limits.weapons}
          extra={evaluation.freedWeaponSlots > 0 ? <em className="sfs-cmod is-up">+{evaluation.freedWeaponSlots} freed</em> : null}
        />
        <CounterCell title="Passive slots" label="PASSIVES" used={evaluation.usedPassiveSlots} max={evaluation.maxPassiveSlots} breakdown={limits.passives} />
        <CounterCell
          title="Arcana picks"
          label="ARCANA"
          used={evaluation.usedArcanas}
          max={evaluation.maxArcanas}
          breakdown={limits.arcanas}
          unlimited={unlimitedArcanas}
          extra={fixedArcanas.length > 0 ? <em className="sfs-cmod">+{fixedArcanas.length} built-in</em> : null}
        />
      </div>

      <section className="sfs-sect">
        {character ? (
          <div className="sfs-ent">
            <HoverCard render={() => <ItemCard item={character} />}>
              <button
                type="button"
                className="sfs-ent-main"
                onClick={() => setView('characters')}
                aria-label={`Character: ${character.name}. Click to change.`}
              >
                <span className="sfs-ent-tile">
                  <Sprite item={character} size={30} animate />
                </span>
                <span className="sfs-ent-text">
                  <span className="sfs-ent-name">
                    {character.name}
                    {character.dlc !== 'base' ? <DlcChip dlc={character.dlc} /> : null}
                  </span>
                  <span className="sfs-ent-desc">{character.description}</span>
                </span>
              </button>
            </HoverCard>
            <button type="button" className="sfs-chg" onClick={() => setView('characters')}>
              Change
            </button>
            <button type="button" className="sfs-rowx slot-x" onClick={() => act({ type: 'removeSlot', id: character.id })} aria-label="Remove character">
              <Icon name="x" size={11} />
            </button>
          </div>
        ) : (
          <button type="button" className={`sfs-ent sfs-ent-empty ${view === 'characters' ? 'is-current' : ''}`} onClick={() => setView('characters')}>
            <span className="sfs-ent-tile">
              <Icon name="user" size={18} />
            </span>
            <span className="sfs-ent-text">
              <span className="sfs-ent-name">Choose a character</span>
              <span className="sfs-ent-desc">Their starting kit locks into your slots</span>
            </span>
          </button>
        )}

        {stage ? (
          <div className="sfs-ent sfs-stage-ent">
            <HoverCard render={() => <ItemCard item={stage} />}>
              <button
                type="button"
                className="sfs-ent-main"
                onClick={() => setView('stages')}
                aria-label={`Stage: ${stage.name}. Click to change.`}
              >
                <span className="sfs-ent-tile sfs-stage-tile">
                  <Sprite item={stage} size={38} mode="contain" />
                </span>
                <span className="sfs-ent-text">
                  <span className="sfs-ent-name">
                    {stage.name}
                    {stage.dlc !== 'base' ? <DlcChip dlc={stage.dlc} /> : null}
                  </span>
                  <span className="sfs-ent-desc">
                    {evaluation.stagePickups.length > 0 ? `${evaluation.stagePickups.length} free pickup${evaluation.stagePickups.length === 1 ? '' : 's'} · no slots used` : 'No free pickups on this stage'}
                  </span>
                </span>
              </button>
            </HoverCard>
            <button type="button" className="sfs-chg" onClick={() => setView('stages')}>
              Change
            </button>
            <button type="button" className="sfs-rowx slot-x" onClick={() => act({ type: 'removeSlot', id: stage.id })} aria-label="Remove stage">
              <Icon name="x" size={11} />
            </button>
          </div>
        ) : (
          <button type="button" className={`sfs-ent sfs-stage-ent sfs-ent-empty ${view === 'stages' ? 'is-current' : ''}`} onClick={() => setView('stages')}>
            <span className="sfs-ent-tile sfs-stage-tile">
              <Icon name="map" size={18} />
            </span>
            <span className="sfs-ent-text">
              <span className="sfs-ent-name">Choose a stage</span>
              <span className="sfs-ent-desc">Its free pickups and hidden relics count for recipes</span>
            </span>
          </button>
        )}
      </section>

      <section className="sfs-sect">
        <div className="sfs-sect-head">
          <span className="sfs-kicker">WEAPONS</span>
          <span className="sfs-scount">
            <b>
              {evaluation.usedWeaponSlots}/{evaluation.maxWeaponSlots}
            </b>{' '}
            filled
          </span>
        </div>
        <div className="sfs-wlist">
          {weaponSlots.slice(0, weaponBoxes).map((slot, i) => {
            if (!slot) {
              const active = activeSlot === i && view === 'weapons'
              return (
                <div key={`empty-${i}`} className={`sfs-wrow sfs-wempty ${active ? 'is-active' : ''}`}>
                  <span className="sfs-slotno">{`W${i + 1}`}</span>
                  <button
                    type="button"
                    className="sfs-rowbtn"
                    onClick={() => {
                      setActiveSlot(i)
                      setView('weapons')
                    }}
                  >
                    <span className="sfs-wtile sfs-wtile-empty">+</span>
                    <span className="sfs-wmid">
                      <span className="sfs-wname">Empty slot</span>
                      <span className="sfs-wsub">Nothing equipped yet</span>
                    </span>
                  </button>
                  {active ? <span className="sfs-editing">EDITING NOW</span> : null}
                </div>
              )
            }
            const base = index.byId.get(slot.baseId) as Item
            const shown = slot.resultId ? (index.byId.get(slot.resultId) as Item) : base
            const recipe = slot.resultId ? index.recipeByResult.get(slot.resultId) : (index.consumers.get(slot.baseId) ?? [])[0]
            const reqNames = recipe ? [...recipe.weapons.filter((id) => id !== slot.baseId), ...recipe.passives].map((id) => itemName(index, id)) : []
            const reqOk = recipe ? [...recipe.weapons, ...recipe.passives].every((id) => evaluation.available.has(id) || id === slot.baseId) : true
            const active = activeSlot === i && view === 'weapons'
            return (
              <div key={`${slot.baseId}-${i}`} className={`sfs-wrow ${slot.resultId ? 'is-evolved' : ''} ${active ? 'is-active' : ''} ${slot.fixed ? 'is-fixed' : ''}`}>
                <span className="sfs-slotno">{`W${i + 1}`}</span>
                <HoverCard
                  className="sfs-wrow-hover"
                  render={() => (
                    <div>
                      <ItemCard item={shown} />
                      {slot.resultId ? (
                        <p className="sfs-slot-note">
                          Drafted as: {[slot.baseId, ...slot.mergedFrom].map((id) => itemName(index, id)).join(' + ')}
                          {slot.fixed ? ` · locked in by ${character?.name ?? 'the character'}` : ''}
                        </p>
                      ) : slot.fixed ? (
                        <p className="sfs-slot-note">Locked in by {character?.name ?? 'the character'}.</p>
                      ) : null}
                    </div>
                  )}
                >
                  <button
                    type="button"
                    className="sfs-rowbtn"
                    onClick={() => {
                      setActiveSlot(i)
                      setView('weapons')
                    }}
                    aria-label={`Weapon slot ${i + 1}: ${shown.name}. Click to edit.`}
                  >
                    <span className="sfs-wtile">
                      <Sprite item={shown} size={22} />
                      {slot.resultId ? (
                        <span className="sfs-wbase">
                          <Sprite item={base} size={13} />
                        </span>
                      ) : null}
                      {slot.fixed ? (
                        <span className="sfs-wlock" title="Locked starting weapon">
                          <Icon name="lock" size={8} />
                        </span>
                      ) : null}
                    </span>
                    <span className="sfs-wmid">
                      <span className="sfs-wname wslot-name">
                        {slot.resultId ? (
                          <>
                            <span className="sfs-wbasetext">{base.name} →</span> {shown.name}
                          </>
                        ) : (
                          shown.name
                        )}
                      </span>
                    </span>
                  </button>
                </HoverCard>
                <span className="sfs-req">{reqNames.length > 0 ? reqNames.join(' + ') : '—'}</span>
                {recipe ? <span className={`sfs-ok ${reqOk ? '' : 'miss'}`}>{reqOk ? '✓' : '✗'}</span> : null}
                {!slot.fixed ? (
                  <button
                    type="button"
                    className="sfs-rowx slot-x"
                    onClick={() => act({ type: 'removeSlot', id: slot.baseId })}
                    aria-label={`Remove ${shown.name}`}
                    title={`Remove ${shown.name}`}
                  >
                    <Icon name="x" size={10} />
                  </button>
                ) : null}
              </div>
            )
          })}
        </div>
      </section>

      <section className="sfs-sect">
        <div className="sfs-sect-head">
          <span className="sfs-kicker">PASSIVES</span>
          <span className="sfs-scount">
            <b>
              {evaluation.usedPassiveSlots}/{evaluation.maxPassiveSlots}
            </b>
            {evaluation.freePassiveSlots === 0 ? ' · all slots full' : ` · ${evaluation.freePassiveSlots} free`}
          </span>
        </div>
        <div className="sfs-plist">
          {passiveSlots.slice(0, passiveBoxes).map((slot, i) => {
            if (!slot) {
              return (
                <button key={`p-empty-${i}`} type="button" className="sfs-prow sfs-pempty pslot pslot-empty" onClick={() => setView('passives')}>
                  <span className="sfs-plus" aria-hidden="true">
                    <Icon name="plus" size={11} />
                  </span>
                  <span className="pslot-name">Empty</span>
                </button>
              )
            }
            const item = index.byId.get(slot.id) as Item
            return (
              <div key={slot.id} className={`sfs-prow pslot ${slot.fixed ? 'is-fixed' : ''}`}>
                <HoverCard className="sfs-prow-hover" render={() => <ItemCard item={item} />}>
                  <button type="button" className="sfs-prow-btn" onClick={() => setView('passives')} aria-label={`Passive: ${item.name}. Click to edit.`}>
                    <Sprite item={item} size={22} />
                    <span className="sfs-pname pslot-name">{item.name}</span>
                  </button>
                </HoverCard>
                {slot.fixed ? (
                  <span className="sfs-plock" title="Comes with the character">
                    <Icon name="lock" size={8} />
                  </span>
                ) : (
                  <button
                    type="button"
                    className="sfs-rowx slot-x"
                    onClick={() => act({ type: 'removeSlot', id: item.id })}
                    aria-label={`Remove ${item.name}`}
                    title={`Remove ${item.name}`}
                  >
                    <Icon name="x" size={9} />
                  </button>
                )}
              </div>
            )
          })}
        </div>
        {evaluation.maxPassiveSlots > passiveBoxes ? <p className="sfs-more">+{evaluation.maxPassiveSlots - passiveBoxes} more passive slots — hover the counter for details</p> : null}
        {evaluation.freeExtraIds.length > 0 ? (
          <div className="sfs-free">
            <span className="sfs-free-label">Free extras · no slot used</span>
            <div className="chip-row">
              {evaluation.freeExtraIds.map((id) => {
                const item = index.byId.get(id)
                const spawned = evaluation.available.get(id)?.source === 'spawned'
                const tag = spawned ? 'spawned' : !item || item.kind !== 'passive' ? 'hidden' : evaluation.freePassiveIds.includes(id) ? 'no slot' : 'free'
                return <ItemChip key={id} id={id} state="info" tag={tag} size={15} />
              })}
            </div>
          </div>
        ) : null}
      </section>

      <section className="sfs-sect">
        <div className="sfs-sect-head">
          <span className="sfs-kicker">ARCANA</span>
          <span className="sfs-scount">
            <b>{evaluation.maxArcanas === 0 ? 0 : evaluation.usedArcanas}</b> equipped
          </span>
        </div>
        {arcanaRows.length === 0 ? (
          <button type="button" className="sfs-arow sfs-arow-empty" onClick={() => setView('arcanas')}>
            <span className="sfs-atille" aria-hidden="true">
              <Icon name="plus" size={15} />
            </span>
            <span className="sfs-amid">
              <span className="sfs-wname">No Arcana picked</span>
              <span className="sfs-wsub">{evaluation.maxArcanas === 0 ? 'Arcanas are off for this run' : 'Click to browse Arcanas'}</span>
            </span>
          </button>
        ) : (
          <div className="sfs-alist">
            {arcanaRows.slice(0, 3).map((slot) => {
              const item = index.byId.get(slot.id) as Item
              return (
                <div key={slot.id} className="sfs-arow">
                  <HoverCard className="sfs-arow-hover" render={() => <ItemCard item={item} />}>
                    <button type="button" className="sfs-arow-btn" onClick={() => setView('arcanas')} aria-label={`Arcana: ${item.name}. Click to change.`}>
                      <span className="sfs-atille">
                        <Sprite item={item} size={32} mode="natural" />
                      </span>
                      <span className="sfs-amid">
                        <span className="sfs-wname">{item.name}</span>
                        <span className="sfs-wsub">{item.description}</span>
                      </span>
                    </button>
                  </HoverCard>
                  {!slot.fixed ? (
                    <button
                      type="button"
                      className="sfs-rowx slot-x"
                      onClick={() => act({ type: 'removeSlot', id: item.id })}
                      aria-label={`Remove ${item.name}`}
                      title={`Remove ${item.name}`}
                    >
                      <Icon name="x" size={9} />
                    </button>
                  ) : null}
                </div>
              )
            })}
            {arcanaRows.length > 3 ? (
              <button type="button" className="sfs-chg sfs-arow-more" onClick={() => setView('arcanas')}>
                +{arcanaRows.length - 3} more
              </button>
            ) : null}
            {arcanaRows.length > 0 ? (
              <button type="button" className="sfs-chg sfs-arow-change" onClick={() => setView('arcanas')}>
                Change
              </button>
            ) : null}
          </div>
        )}
      </section>

      <RunSetupRail />

      <button type="button" className="sfs-ready" onClick={() => setView('review')} title="Open build review & synergy">
        <span className="sfs-ready-r1">
          <span className="sfs-ready-rn">
            <span className="sfs-tick">✓</span> Ready recipes
          </span>
          <span className="sfs-ready-rv">
            {evaluation.ready.length} ready{evaluation.ready.length > 0 ? ' ✓' : ''}
          </span>
        </span>
        <span className="sfs-ready-rs">
          {evaluation.ready.length > 0 ? `${evaluation.ready.length} evolution${evaluation.ready.length === 1 ? '' : 's'} have all requirements in the build.` : 'No complete recipes yet — pick a weapon and its passive.'}
        </span>
        <span className="sfs-ready-next">
          <span className="sfs-nx">NEXT</span>
          {nextStepText}
          <span className="sfs-ready-arrow">Review →</span>
        </span>
      </button>
    </aside>
  )
}

function itemRecipes(index: ReturnType<typeof useApp>['index'], item: Item): Recipe[] {
  if (item.kind === 'weapon') return index.consumers.get(item.id) ?? []
  if (item.kind === 'passive') return index.recipes.filter((r) => r.passives.includes(item.id))
  return []
}

export function SlotWorkspace() {
  const app = useApp()
  const { index, build, evaluation, settings, act } = app
  const [view, setViewState] = useState<View>('weapons')
  const [activeSlot, setActiveSlot] = useState<number>(() => Math.min(evaluation.usedWeaponSlots, Math.max(0, evaluation.maxWeaponSlots - 1)))
  const [query, setQuery] = useState('')
  const [fitsOn, setFitsOn] = useState(false)
  const [excludeStage, setExcludeStage] = useState(false)
  const [previewId, setPreviewId] = useState<string | null>(null)
  const searchRef = useRef<HTMLInputElement>(null)
  const listRef = useRef<HTMLDivElement>(null)

  const weaponBoxes = Math.max(evaluation.maxWeaponSlots, evaluation.weaponSlots.length)
  useEffect(() => {
    setActiveSlot((current) => Math.max(0, Math.min(current, Math.max(0, weaponBoxes - 1))))
  }, [weaponBoxes])

  useEffect(() => {
    setQuery('')
    setPreviewId(null)
    if (listRef.current) listRef.current.scrollTop = 0
  }, [view, excludeStage])

  useEffect(() => {
    if (view === 'review') return
    if (listRef.current) listRef.current.scrollTop = 0
  }, [query, fitsOn])

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement | null
      const typing = Boolean(target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.tagName === 'SELECT' || target.isContentEditable))
      if (event.key === '/' && !typing && view !== 'review') {
        event.preventDefault()
        searchRef.current?.focus()
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [view])

  const setView = (next: View) => {
    setViewState(next)
  }

  const visible = (item: Item) => isDlcEnabled(settings, item.dlc)
  const hiddenDlcCount = Object.entries(settings.dlcs).filter(([id, on]) => id !== 'base' && on === false).length

  const fits: FitMap | null = useMemo(
    () => (fitsOn && view !== 'review' ? computeFits(index, build, evaluation, { excludeStage }) : null),
    [fitsOn, view, index, build, evaluation, excludeStage],
  )

  const fitsPerTab = useMemo(() => {
    if (!fits) return null
    const out = {} as Record<PickerTab, Set<string>>
    for (const tab of TABS) out[tab.id] = fitItemsForTab(fits, index, tab.id as FitTab)
    return out
  }, [fits, index])

  const applyFilters = (items: Item[], tab: PickerTab): Item[] => {
    let list = items.filter(visible)
    if (fits && fitsPerTab) {
      const allowed = fitsPerTab[tab]
      list = list.filter((item) => allowed.has(item.id))
    }
    list = searchItems(index, list, query)
    if (fits) list = sortFitIds(tab, list.map((i) => i.id), fits).map((id) => index.byId.get(id) as Item)
    return list
  }

  const baseCounts: Record<PickerTab, number> = {
    weapons: index.weapons.length,
    passives: index.passives.filter((p) => !p.hidden).length,
    arcanas: index.arcanas.length,
    characters: index.characters.length,
    stages: index.stages.length,
  }

  const allLists: Record<PickerTab, Item[]> = {
    weapons: index.weapons,
    passives: index.passives.filter((p) => !p.hidden),
    arcanas: [...index.arcanas].sort((a, b) => Number(Boolean(a.isDarkana)) - Number(Boolean(b.isDarkana)) || (ARCANA_ORDER[a.arcanaNumber ?? ''] ?? 99) - (ARCANA_ORDER[b.arcanaNumber ?? ''] ?? 99)),
    characters: index.characters,
    stages: index.stages,
  }

  const list: Item[] = view === 'review' ? [] : applyFilters(allLists[view], view)
  const visibleIds = list.map((item) => item.id)

  const tabCounts: Record<PickerTab, number> = fitsPerTab
    ? {
        weapons: fitsPerTab.weapons.size,
        passives: fitsPerTab.passives.size,
        arcanas: fitsPerTab.arcanas.size,
        characters: fitsPerTab.characters.size,
        stages: fitsPerTab.stages.size,
      }
    : baseCounts
  const totalFits = fitsPerTab ? fitsPerTab.weapons.size + fitsPerTab.passives.size + fitsPerTab.arcanas.size + fitsPerTab.characters.size + fitsPerTab.stages.size : 0

  const previewWeaponResults = useMemo(() => {
    if (view !== 'weapons') return []
    const out = new Map<string, Item>()
    for (const w of list) {
      for (const recipe of index.consumers.get(w.id) ?? []) {
        const result = index.byId.get(recipe.resultId)
        if (result && visible(result)) out.set(result.id, result)
      }
    }
    return [...out.values()]
  }, [view, list, index, settings])

  const canAdd = (item: Item): boolean => {
    if (isItemInBuild(item, build, evaluation)) return false
    switch (item.kind) {
      case 'weapon':
        return evaluation.freeWeaponSlots > 0
      case 'passive':
        return item.noSlot || evaluation.freePassiveSlots > 0
      case 'arcana':
        return evaluation.maxArcanas > 0 && evaluation.freeArcanas > 0
      case 'character':
      case 'stage':
        return true
      default:
        return false
    }
  }

  const handleAdd = (item: Item) => {
    const wasWeapon = item.kind === 'weapon' && !isItemInBuild(item, build, evaluation) && evaluation.freeWeaponSlots > 0
    act({ type: 'clickPicker', id: item.id })
    setPreviewId(item.id)
    if (wasWeapon) {
      const next = Math.min(evaluation.usedWeaponSlots + 1, Math.max(0, evaluation.maxWeaponSlots - 1))
      setActiveSlot(next)
    }
  }

  const handleResultClick = (result: Item) => {
    act({ type: 'clickPicker', id: result.id })
  }

  const onSearchKeyDown = (event: React.KeyboardEvent<HTMLInputElement>) => {
    if (event.key === 'Escape') {
      event.preventDefault()
      if (query) setQuery('')
      else searchRef.current?.blur()
      return
    }
    if (visibleIds.length === 0) return
    if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
      event.preventDefault()
      const currentIndex = previewItem ? visibleIds.indexOf(previewItem.id) : -1
      const delta = event.key === 'ArrowDown' ? 1 : -1
      const nextIndex = (currentIndex + delta + visibleIds.length) % visibleIds.length
      setPreviewId(visibleIds[nextIndex])
      const row = listRef.current?.querySelector(`[data-option-id="${visibleIds[nextIndex]}"]`) as HTMLElement | null
      row?.scrollIntoView({ block: 'nearest' })
      return
    }
    if (event.key === 'Enter' && previewItem && canAdd(previewItem)) {
      event.preventDefault()
      handleAdd(previewItem)
    }
  }

  const rowBadge = (item: Item): { text: string; tone: 'fit' | 'plain' | 'in' } => {
    if (isItemInBuild(item, build, evaluation)) {
      if (item.kind === 'character') return { text: '✓ CURRENT', tone: 'in' }
      if (item.kind === 'stage') return { text: '✓ CURRENT', tone: 'in' }
      return { text: '✓ IN BUILD', tone: 'in' }
    }
    if (item.kind === 'weapon' || item.kind === 'passive') {
      const recipes = itemRecipes(index, item)
      const recipe = recipes.find((r) => {
        const status = evaluation.statusByResult.get(r.resultId)
        return status && status.status !== 'ready'
      }) ?? recipes[0]
      if (!recipe) return { text: '✓ NO RECIPE', tone: 'fit' }
      const reqs = [...recipe.weapons.filter((id) => id !== item.id), ...recipe.passives.filter((id) => id !== item.id)]
      const missing = reqs.filter((id) => !evaluation.available.has(id)).length + (recipe.characterId && build.characterId !== recipe.characterId ? 1 : 0)
      if (missing === 0) return { text: '✓ FITS BUILD', tone: 'fit' }
      return { text: `✗ NEEDS ${missing} ${missing === 1 ? 'ITEM' : 'ITEMS'}`, tone: 'plain' }
    }
    if (item.kind === 'arcana') {
      const hits = (item.boosts ?? []).filter((id) => evaluation.available.has(id)).length
      return hits > 0 ? { text: `✓ EMPOWERS ${hits}`, tone: 'fit' } : { text: 'BOOSTS ITEMS', tone: 'plain' }
    }
    return { text: canAdd(item) ? 'AVAILABLE' : 'CURRENT', tone: 'plain' }
  }

  const rowRelation = (item: Item): ReactNode => {
    if (item.kind === 'weapon' || item.kind === 'passive') {
      const recipes = itemRecipes(index, item)
      const recipe = recipes.find((r) => {
        const status = evaluation.statusByResult.get(r.resultId)
        return status && status.status !== 'ready'
      }) ?? recipes[0]
      if (!recipe) {
        return (
          <>
            <div className="sfs-ev1">
              <span className="evname">No evolution</span>
            </div>
            <div className="sfs-ev2">Free pick — no recipe needed.</div>
          </>
        )
      }
      const result = index.byId.get(recipe.resultId)
      const reqs = [...recipe.weapons.filter((id) => id !== item.id), ...recipe.passives.filter((id) => id !== item.id)]
      if (recipe.characterId && recipe.characterId !== item.id) reqs.push(recipe.characterId)
      return (
        <>
          <div className="sfs-ev1">
            <span className="arr">→</span> <span className="evname">{result?.name ?? recipe.resultId}</span>
          </div>
          <div className="sfs-ev2">
            {reqs.length === 0 ? (
              <span className="hit">no extra ingredients</span>
            ) : (
              <>
                needs{' '}
                {reqs.map((id, i) => {
                  const present = evaluation.available.has(id) || id === build.characterId
                  const name = itemName(index, id)
                  return (
                    <span key={id}>
                      {i > 0 ? ' + ' : ''}
                      <span className={present ? 'hit' : 'miss'}>
                        {name} {present ? '✓' : '✗'}
                      </span>
                    </span>
                  )
                })}
              </>
            )}
          </div>
        </>
      )
    }
    if (item.kind === 'arcana') {
      const boosts = item.boosts ?? []
      const hits = boosts.filter((id) => evaluation.available.has(id))
      return (
        <>
          <div className="sfs-ev1">
            <span className="evname">Empowers {boosts.length} item{boosts.length === 1 ? '' : 's'}</span>
          </div>
          <div className="sfs-ev2">
            {hits.length > 0 ? (
              <>
                in this build: <span className="hit">{hits.slice(0, 3).map((id) => itemName(index, id)).join(', ')}{hits.length > 3 ? ` +${hits.length - 3}` : ''}</span>
              </>
            ) : (
              <span className="miss">none of its targets are in this build yet</span>
            )}
          </div>
        </>
      )
    }
    if (item.kind === 'character') {
      const starts = (item.starts ?? []).map((id) => itemName(index, id))
      const free = (item.freeItems ?? []).map((id) => itemName(index, id))
      return (
        <>
          <div className="sfs-ev1">
            <span className="evname">{starts.length > 0 ? `Starts with ${starts.join(' + ')}` : 'No starting kit'}</span>
          </div>
          <div className="sfs-ev2">
            {free.length > 0 ? (
              <>
                free extras: <span className="hit">{free.slice(0, 3).join(', ')}{free.length > 3 ? ` +${free.length - 3}` : ''}</span>
              </>
            ) : (
              <span className="miss">standard slots only</span>
            )}
          </div>
        </>
      )
    }
    const pickups = (item.pickups ?? []).map((id) => index.byId.get(id)).filter((x): x is Item => Boolean(x))
    return (
      <>
        <div className="sfs-ev1">
          <span className="evname">{pickups.length > 0 ? `${pickups.length} free pickup${pickups.length === 1 ? '' : 's'}` : 'No free pickups'}</span>
        </div>
        <div className="sfs-ev2">
          {pickups.length > 0 ? (
            <span className="hit">
              {pickups.slice(0, 4).map((p) => p.name).join(', ')}
              {pickups.length > 4 ? ` +${pickups.length - 4}` : ''}
            </span>
          ) : (
            <span className="miss">no free items on this stage</span>
          )}
        </div>
      </>
    )
  }

  const fitMatches = (item: Item): boolean => {
    if (item.kind === 'weapon' || item.kind === 'passive') {
      const recipes = itemRecipes(index, item)
      if (recipes.length === 0) return true
      const recipe = recipes.find((r) => {
        const status = evaluation.statusByResult.get(r.resultId)
        return status && status.status !== 'ready'
      }) ?? recipes[0]
      const reqs = [...recipe.weapons.filter((id) => id !== item.id), ...recipe.passives.filter((id) => id !== item.id)]
      if (reqs.some((id) => !evaluation.available.has(id))) return false
      if (recipe.characterId && build.characterId !== recipe.characterId) return false
      return true
    }
    if (item.kind === 'arcana') return (item.boosts ?? []).some((id) => evaluation.available.has(id))
    return false
  }

  const previewItem: Item | undefined =
    (previewId && visibleIds.includes(previewId) ? index.byId.get(previewId) : undefined) ??
    list.find((item) => !isItemInBuild(item, build, evaluation) && canAdd(item) && (fits?.has(item.id) ?? fitMatches(item))) ??
    list.find((item) => !isItemInBuild(item, build, evaluation)) ??
    list[0]

  const preview = useMemo(() => {
    if (!previewItem) return null
    const inBuild = isItemInBuild(previewItem, build, evaluation)
    const addable = canAdd(previewItem)
    let nextEv: Evaluation | null = null
    if (addable) {
      if (previewItem.kind === 'weapon') nextEv = evaluate(index, { ...build, weapons: [...build.weapons, previewItem.id] })
      else if (previewItem.kind === 'passive') nextEv = evaluate(index, { ...build, passives: [...build.passives, previewItem.id] })
      else if (previewItem.kind === 'arcana') nextEv = evaluate(index, { ...build, arcanas: [...build.arcanas, previewItem.id] })
      else if (previewItem.kind === 'character') nextEv = evaluate(index, { ...build, characterId: previewItem.id })
      else if (previewItem.kind === 'stage') nextEv = evaluate(index, { ...build, stageId: previewItem.id })
    }
    const currentEv = evaluation

    const chain: Array<{ item: Item; note?: string; tone?: 'res' | 'ok' | 'miss' }> = []
    let tileItem = previewItem
    let heading = ''
    let title = ''
    let desc = ''

    if (previewItem.kind === 'weapon') {
      const recipe = itemRecipes(index, previewItem)[0]
      const result = recipe ? index.byId.get(recipe.resultId) : undefined
      if (recipe && result) {
        tileItem = result
        heading = `IF YOU ADD ${previewItem.name.toUpperCase()} — RECIPE PREVIEW`
        title = `${result.name}${recipe.kind === 'gift' ? ' is a gift from' : recipe.kind === 'union' ? ' unites ' : ' evolves from'} ${previewItem.name}${recipe.passives.length ? ` with ${recipe.passives.map((id) => itemName(index, id)).join(' + ')}` : ''}.`
        chain.push({ item: previewItem, note: inBuild ? 'IN BUILD' : 'THIS PICK', tone: inBuild ? 'ok' : undefined })
        for (const id of [...recipe.weapons.filter((id) => id !== previewItem.id), ...recipe.passives]) {
          const req = index.byId.get(id)
          if (!req) continue
          const present = evaluation.available.has(id)
          chain.push({ item: req, note: present ? 'EQUIPPED ✓' : 'MISSING ✗', tone: present ? 'ok' : 'miss' })
        }
        if (recipe.characterId && build.characterId !== recipe.characterId) {
          const reqChar = index.byId.get(recipe.characterId)
          if (reqChar) chain.push({ item: reqChar, note: 'MISSING ✗', tone: 'miss' })
        }
        chain.push({ item: result, note: recipe.kind.toUpperCase(), tone: 'res' })
        desc = inBuild ? `${previewItem.name} is already in your build.` : addable ? `One click fills weapon slot ${activeSlot + 1} and updates the run sheet on the left.` : 'All weapon slots are in use — remove a weapon before adding another.'
      } else {
        heading = `IF YOU ADD ${previewItem.name.toUpperCase()} — DETAIL PREVIEW`
        title = `${previewItem.name} has no evolution recipe — it simply fills a weapon slot.`
        chain.push({ item: previewItem, note: inBuild ? 'IN BUILD' : 'THIS PICK', tone: inBuild ? 'ok' : undefined })
        desc = inBuild ? `${previewItem.name} is already in your build.` : addable ? `One click fills weapon slot ${activeSlot + 1} and updates the run sheet on the left.` : 'All weapon slots are in use — remove a weapon before adding another.'
      }
    } else if (previewItem.kind === 'passive') {
      const recipe = itemRecipes(index, previewItem).find((r) => {
        const status = evaluation.statusByResult.get(r.resultId)
        return status && status.status !== 'ready'
      }) ?? itemRecipes(index, previewItem)[0]
      const result = recipe ? index.byId.get(recipe.resultId) : undefined
      if (recipe && result) {
        tileItem = result
        heading = `IF YOU ADD ${previewItem.name.toUpperCase()} — RECIPE PREVIEW`
        title = `${previewItem.name} feeds ${result.name} — the recipe line shows what else it needs.`
        chain.push({ item: previewItem, note: inBuild ? 'IN BUILD' : 'THIS PICK', tone: inBuild ? 'ok' : undefined })
        for (const id of [...recipe.weapons, ...recipe.passives.filter((id) => id !== previewItem.id)]) {
          const req = index.byId.get(id)
          if (!req) continue
          const present = evaluation.available.has(id)
          chain.push({ item: req, note: present ? 'EQUIPPED ✓' : 'MISSING ✗', tone: present ? 'ok' : 'miss' })
        }
        if (recipe.characterId && build.characterId !== recipe.characterId) {
          const reqChar = index.byId.get(recipe.characterId)
          if (reqChar) chain.push({ item: reqChar, note: 'MISSING ✗', tone: 'miss' })
        }
        chain.push({ item: result, note: recipe.kind.toUpperCase(), tone: 'res' })
        desc = inBuild ? `${previewItem.name} is already in your build.` : addable ? `One click adds it to a passive slot and updates the run sheet on the left.` : 'All passive slots are full — remove a passive before adding another.'
      } else {
        heading = `IF YOU ADD ${previewItem.name.toUpperCase()} — DETAIL PREVIEW`
        title = `${previewItem.name} is a utility passive — no evolution uses it.`
        chain.push({ item: previewItem, note: inBuild ? 'IN BUILD' : 'THIS PICK', tone: inBuild ? 'ok' : undefined })
        desc = inBuild ? `${previewItem.name} is already in your build.` : addable ? 'One click adds it to a passive slot.' : 'All passive slots are full — remove a passive before adding another.'
      }
    } else if (previewItem.kind === 'arcana') {
      heading = `IF YOU PICK ${previewItem.name.toUpperCase()}`
      title = previewItem.description
      const hits = (previewItem.boosts ?? []).filter((id) => evaluation.available.has(id))
      chain.push({ item: previewItem, note: inBuild ? 'IN BUILD' : 'THIS PICK', tone: inBuild ? 'ok' : 'res' })
      for (const id of hits.slice(0, 3)) {
        const hit = index.byId.get(id)
        if (hit) chain.push({ item: hit, note: 'EMPOWERED', tone: 'res' })
      }
      desc = inBuild ? 'This Arcana is already active.' : addable ? `One click uses one Arcana pick and updates the run sheet.` : 'No Arcana picks are available right now.'
    } else if (previewItem.kind === 'character') {
      tileItem = previewItem
      heading = `IF YOU CHOOSE ${previewItem.name.toUpperCase()}`
      title = previewItem.description
      const kit = [...(previewItem.starts ?? []), ...(previewItem.freeItems ?? [])]
      for (const id of kit) {
        const it = index.byId.get(id)
        if (it) chain.push({ item: it, note: (previewItem.starts ?? []).includes(id) ? 'STARTING KIT' : 'FREE EXTRA' })
      }
      desc = inBuild ? 'This character is already selected.' : 'Switching character locks their starting kit into your slots.'
    } else {
      tileItem = previewItem
      heading = `IF YOU CHOOSE ${previewItem.name.toUpperCase()}`
      title = previewItem.description
      const pickups = (previewItem.pickups ?? []).map((id) => index.byId.get(id)).filter((x): x is Item => Boolean(x))
      for (const p of pickups.slice(0, 4)) chain.push({ item: p, note: 'FREE PICKUP' })
      desc = inBuild ? 'This stage is already selected.' : 'Stage pickups never use slots and count for recipes.'
    }

    const consequences: Array<{ mark: string; text: ReactNode }> = []
    if (nextEv) {
      const wBefore = `${currentEv.usedWeaponSlots}/${currentEv.maxWeaponSlots}${currentEv.maxWeaponSlots >= 99 ? '' : ''}`
      const wAfter = `${nextEv.usedWeaponSlots}/${nextEv.maxWeaponSlots}`
      consequences.push({
        mark: '✓',
        text: (
          <>
            Weapons <b>{nextEv.usedWeaponSlots === currentEv.usedWeaponSlots ? `stay at ${wAfter}` : `${wBefore} → ${wAfter}`}</b>
          </>
        ),
      })
      const pAfter = `${nextEv.usedPassiveSlots}/${nextEv.maxPassiveSlots}`
      consequences.push({
        mark: '✓',
        text: (
          <>
            Passives <b>{nextEv.usedPassiveSlots === currentEv.usedPassiveSlots ? `${pAfter} stays` : `${currentEv.usedPassiveSlots}/${currentEv.maxPassiveSlots} → ${pAfter}`}</b>
          </>
        ),
      })
      const rBefore = currentEv.ready.length
      const rAfter = nextEv.ready.length
      consequences.push({
        mark: '✓',
        text: (
          <>
            Ready recipes <b>{rAfter === rBefore ? `${rAfter} — no change` : `${rBefore} → ${rAfter}`}</b>
          </>
        ),
      })
    } else if (inBuild) {
      consequences.push({ mark: '✓', text: <>Already in your build</> })
      consequences.push({ mark: '✓', text: <>Weapons <b>{currentEv.usedWeaponSlots}/{currentEv.maxWeaponSlots}</b></> })
      consequences.push({ mark: '✓', text: <>Ready recipes <b>{currentEv.ready.length}</b></> })
    } else {
      consequences.push({ mark: '✗', text: <>Can&apos;t add this yet — check the slot limit</> })
      consequences.push({ mark: '→', text: <>Remove a pick or change run setup first</> })
    }
    consequences.push({ mark: '→', text: <>Then: <b>build review &amp; share</b></> })

    return { tileItem, heading, title, chain, desc, consequences }
  }, [previewItem, build, evaluation, index, activeSlot])

  const activeTabLabel = view === 'weapons' ? `WEAPON SLOT ${activeSlot + 1}` : view === 'review' ? 'BUILD REVIEW' : view.toUpperCase()
  const titleNode =
    view === 'weapons' ? (
      <>
        {TITLES.weapons} <span className="slotno">{activeSlot + 1}</span>
      </>
    ) : (
      TITLES[view as PickerTab] ?? 'Review & share'
    )
  const slotNo = activeSlot + 1
  const fitCount = fits && fitsPerTab && view !== 'review' ? fitsPerTab[view].size : null

  return (
    <div className="planner slot-workspace">
      <RunSheet view={view} setView={setView} activeSlot={activeSlot} setActiveSlot={setActiveSlot} />
      <section className="sfs-composer" aria-label="Slot editor">
        <nav className="sfs-crumbs" aria-label="Location">
          <span>BUILD</span>
          <span className="arr">/</span>
          <span>{evaluation.character?.name.toUpperCase() ?? 'NO CHARACTER'}</span>
          <span className="arr">/</span>
          <span>{evaluation.stage?.name.toUpperCase() ?? 'NO STAGE'}</span>
          <span className="arr">/</span>
          <span className="here">{activeTabLabel}</span>
          <span className="sfs-crumb-spacer" />
          <button type="button" className={`sfs-review-link ${view === 'review' ? 'is-active' : ''}`} onClick={() => setView('review')}>
            <Icon name="sparkles" size={13} /> Review &amp; share
          </button>
        </nav>

        <div className="sfs-title-row">
          <h1>{titleNode}</h1>
          <p className="sfs-sub">{SUBTITLES[view]}</p>
        </div>

        {view === 'review' ? (
          <div className="sfs-review-body">
            <SynergyPanel />
          </div>
        ) : (
          <>
            <div className="sfs-scope-row">
              <div className="tabs sfs-tabs" role="tablist" aria-label="Item categories">
                {TABS.map((tab) => {
                  const badge =
                    tab.id === 'weapons'
                      ? `SLOT ${slotNo}`
                      : tab.id === 'passives'
                        ? `${evaluation.usedPassiveSlots}/${evaluation.maxPassiveSlots}`
                        : tab.id === 'arcanas'
                          ? evaluation.maxArcanas === 0
                            ? '0/0'
                            : `${evaluation.usedArcanas}/${evaluation.limits.arcanas.unlimited ? '∞' : evaluation.maxArcanas}`
                          : tab.id === 'characters'
                            ? `${baseCounts.characters}`
                            : `${baseCounts.stages}`
                  return (
                    <button
                      key={tab.id}
                      type="button"
                      role="tab"
                      aria-selected={view === tab.id}
                      className={`sfs-tab picker-tab ${view === tab.id ? 'is-active' : ''} ${fits && tabCounts[tab.id] === 0 ? 'is-nofit' : ''}`}
                      onClick={() => setView(tab.id)}
                    >
                      <Icon name={tab.icon} size={14} />
                      {tab.label} <span className="tc picker-tab-count">{fits ? tabCounts[tab.id] : badge}</span>
                    </button>
                  )
                })}
              </div>
              <p className="sfs-scope-note">{SCOPE_NOTES[view]}</p>
            </div>

            <div className="sfs-search-row">
              <label className="sfs-search picker-tools">
                <Icon name="search" size={15} />
                <input
                  ref={searchRef}
                  type="search"
                  value={query}
                  onChange={(event) => setQuery(event.target.value)}
                  onKeyDown={onSearchKeyDown}
                  placeholder={PLACEHOLDERS[view]}
                  aria-label={`Search ${view}`}
                  spellCheck={false}
                />
                {query ? (
                  <button type="button" className="sfs-search-clear" onClick={() => setQuery('')} aria-label="Clear search">
                    <Icon name="x" size={11} />
                  </button>
                ) : (
                  <span className="sfs-kbd">/ to search</span>
                )}
              </label>
              <button type="button" className={`sfs-chip ${!fitsOn ? 'is-on' : ''}`} aria-pressed={!fitsOn} onClick={() => setFitsOn(false)}>
                All {view === 'weapons' ? 'base weapons' : view} <span className="cc">{baseCounts[view]} total</span>
              </button>
              <button
                type="button"
                className={`sfs-chip filter-toggle ${fitsOn ? 'is-active is-on' : ''}`}
                aria-pressed={fitsOn}
                onClick={() => setFitsOn((v) => !v)}
                title="Only show items that fit or extend your current build — each one explains why"
              >
                Fits my build <span className="cc">{fits ? (fitCount ?? 0) : '—'}</span>
              </button>
            </div>

            {fitsOn ? (
              <div className="fit-guide sfs-fit-guide">
                <Icon name="sparkles" size={14} />
                <p>
                  <b>Only showing items that fit your build.</b>{' '}
                  {excludeStage
                    ? 'Stages and their free pickups are excluded — the selected stage does not count as owned and stages are not suggested.'
                    : 'Rows are sorted by how directly they help and say why on the right. Use ↑ ↓ in search to move, Enter to add.'}{' '}
                  The chips count what fits in each category.
                </p>
                <button
                  type="button"
                  className={`fit-exclude ${excludeStage ? 'is-active' : ''}`}
                  aria-pressed={excludeStage}
                  onClick={() => setExcludeStage((v) => !v)}
                  title="Ignore the selected stage and the free items you pick up there when working out what fits"
                >
                  <Icon name={excludeStage ? 'check' : 'map'} size={12} />
                  <span>Exclude stage</span>
                </button>
              </div>
            ) : null}

            <div className="sfs-list-head">
              <span className="lh">{LIST_HEADS[view]}</span>
              <span className="rh">
                <b>{list.length}</b> of {baseCounts[view]} shown
                {fits ? ` · ${fitCount} fit${fitCount === 1 ? '' : 's'}` : ''}
                {hiddenDlcCount > 0 ? <span className="picker-foot-dlc sfs-dlc-note"> · {hiddenDlcCount} DLC hidden</span> : null}
              </span>
            </div>

            <div className="sfs-options" ref={listRef}>
              {fits && totalFits === 0 ? (
                <div className="pick-empty sfs-empty">
                  <p>
                    <b>Nothing to match yet.</b> Pick a character or a weapon first and this view fills up with the items that complete, extend or empower your build.
                  </p>
                  <div className="pick-empty-actions">
                    <button type="button" className="btn btn-ghost btn-sm" onClick={() => setFitsOn(false)}>
                      Show everything instead
                    </button>
                  </div>
                </div>
              ) : list.length === 0 ? (
                <div className="pick-empty sfs-empty">
                  {fits && excludeStage && view === 'stages' ? (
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
                          ? `Nothing in ${view} fits your build${query ? ` for “${query}”` : ''} yet.${tabCounts[view] > 0 ? '' : ' Try another tab — the numbers show what fits where.'}`
                          : `No ${view} match${query ? ` “${query}”` : ''}.`}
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
                list.map((item) => {
                  const inBuild = isItemInBuild(item, build, evaluation)
                  const addable = canAdd(item)
                  const badge = rowBadge(item)
                  const selected = previewItem?.id === item.id
                  const why: FitReason[] | undefined = fits?.get(item.id)
                  const actionLabel =
                    inBuild
                      ? item.kind === 'character' || item.kind === 'stage'
                        ? 'Current'
                        : 'In build'
                      : !addable
                        ? item.kind === 'weapon'
                          ? 'Slots full'
                          : item.kind === 'passive'
                            ? item.kind === 'passive' && item.noSlot
                              ? 'Add'
                              : 'Slots full'
                            : item.kind === 'arcana'
                              ? 'No picks'
                              : 'Unavailable'
                        : selected && item.kind === 'weapon'
                          ? `Add to slot ${slotNo}`
                          : 'Add'
                  return (
                    <div
                      key={item.id}
                      data-option-id={item.id}
                      className={`sfs-opt ${selected ? 'is-selected' : ''} ${inBuild ? 'is-inbuild' : ''} ${!addable && !inBuild ? 'is-blocked' : ''}`}
                      onMouseEnter={() => setPreviewId(item.id)}
                      onFocus={() => setPreviewId(item.id)}
                    >
                      <HoverCard
                        className="sfs-opt-tile-anchor"
                        render={() => <ItemCard item={item} why={why} />}
                      >
                        <button
                          type="button"
                          className="sfs-opt-preview"
                          onClick={() => setPreviewId(item.id)}
                          aria-label={`Preview ${item.name}`}
                          tabIndex={-1}
                        >
                          <span className="sfs-opt-tile">
                            <Sprite
                              item={item}
                              size={item.kind === 'arcana' ? 40 : item.kind === 'stage' ? 44 : 38}
                              mode={item.kind === 'arcana' ? 'natural' : item.kind === 'stage' ? 'contain' : 'square'}
                              animate={selected && item.kind === 'character'}
                            />
                          </span>
                        </button>
                      </HoverCard>
                      <div className="sfs-opt-main">
                        <div className="sfs-opt-name">
                          <span className="nm">{item.name}</span>
                          {selected ? <span className="sfs-sel-tag">PREVIEWING</span> : null}
                          {item.kind === 'arcana' && item.isDarkana ? <span className="sfs-dark-tag">DARKANA</span> : null}
                          {item.dlc !== 'base' ? <DlcChip dlc={item.dlc} /> : null}
                        </div>
                        <div className="sfs-opt-effect ef">{item.description}</div>
                        {why && why.length > 0 ? <div className="sfs-opt-why tile-why tone-gold">{why[0].label}</div> : null}
                      </div>
                      <div className="sfs-opt-evo evo">{rowRelation(item)}</div>
                      <span className={`sfs-badge badge ${badge.tone === 'fit' ? 'fit' : ''}`}>{badge.text}</span>
                      <button
                        type="button"
                        className={`sfs-add add ${selected && addable && !inBuild ? 'is-primary' : ''}`}
                        disabled={!addable || inBuild}
                        onClick={() => handleAdd(item)}
                        title={
                          inBuild
                            ? `${item.name} is already in this build — remove it from the run sheet`
                            : !addable
                              ? item.kind === 'weapon'
                                ? 'All weapon slots are full — remove a weapon first'
                                : item.kind === 'passive'
                                  ? 'All passive slots are full — remove a passive first'
                                  : 'No picks are available for this category right now'
                              : `Add ${item.name}`
                        }
                      >
                        {actionLabel}
                      </button>
                    </div>
                  )
                })
              )}
            </div>

            {view === 'weapons' ? (
              <div className="sfs-evostrip">
                <span className="sfs-el">EVOLUTION RESULTS</span>
                {previewWeaponResults.length === 0 ? (
                  <span className="sfs-enote">No evolution results for the current search</span>
                ) : (
                  <>
                    <div className="sfs-evo-scroll">
                      {previewWeaponResults.map((result) => {
                        const ready = evaluation.readyIds.has(result.id)
                        const status = evaluation.statusByResult.get(result.id)
                        return (
                          <HoverCard key={result.id} className="sfs-echip-anchor" render={() => <ItemCard item={result} />}>
                            <button
                              type="button"
                              className={`sfs-echip ${ready ? 'is-ready' : ''}`}
                              onClick={() => handleResultClick(result)}
                              title={
                                ready
                                  ? `${result.name} is already complete`
                                  : status?.plan.possible
                                    ? `Add the whole recipe for ${result.name}`
                                    : `${result.name} — ${status?.plan.reason ?? 'requirements not met'}`
                              }
                            >
                              <Sprite item={result} size={18} />
                              {result.name} {ready ? '✓' : ''}
                            </button>
                          </HoverCard>
                        )
                      })}
                    </div>
                    <span className="sfs-enote">Outcomes only · never base picks · click adds the full recipe</span>
                  </>
                )}
              </div>
            ) : null}

            {preview ? (
              <div className="sfs-preview">
                <div className="sfs-ptile">
                  <Sprite item={preview.tileItem} size={48} mode={preview.tileItem.kind === 'arcana' ? 'natural' : preview.tileItem.kind === 'stage' ? 'contain' : 'square'} />
                </div>
                <div className="sfs-pmid">
                  <div className="sfs-ph">{preview.heading}</div>
                  <div className="sfs-pt">{preview.title}</div>
                  <div className="sfs-chain">
                    {preview.chain.map((node, i) => (
                      <span key={`${node.item.id}-${i}`} className="sfs-chain-item-wrap">
                        {i > 0 ? <span className="op">{previewItem?.kind === 'arcana' || previewItem?.kind === 'character' || previewItem?.kind === 'stage' ? '+' : i === preview.chain.length - 1 ? '→' : '+'}</span> : null}
                        <span className={`sfs-ci ${node.tone === 'res' ? 'res' : node.tone === 'miss' ? 'miss' : ''}`}>
                          <Sprite item={node.item} size={node.item.kind === 'arcana' ? 22 : 22} mode={node.item.kind === 'arcana' ? 'natural' : node.item.kind === 'stage' ? 'contain' : 'square'} />
                          {node.item.name}
                          {node.note ? <small>{node.note}</small> : null}
                        </span>
                      </span>
                    ))}
                  </div>
                  <p className="sfs-pdesc">{preview.desc}</p>
                </div>
                <ul className="sfs-cons">
                  {preview.consequences.map((line, i) => (
                    <li key={i}>
                      <span className="ck">{line.mark}</span>
                      <span>{line.text}</span>
                    </li>
                  ))}
                </ul>
              </div>
            ) : null}

            <div className="sfs-flow">
              <span className="fl">THIS EDIT</span>
              <span className={`step ${previewItem && canAdd(previewItem) ? 'done' : 'now'}`}>
                <span className="sn">{previewItem && canAdd(previewItem) ? '✓' : '1'}</span>Pick {view === 'weapons' ? 'base weapon' : view === 'passives' ? 'passive' : view === 'arcanas' ? 'Arcana' : view === 'characters' ? 'character' : 'stage'}
              </span>
              <span className="fa">→</span>
              <span className="step now">
                <span className="sn">2</span>Confirm consequence
              </span>
              <span className="fa">→</span>
              <button type="button" className="sfs-flow-btn" onClick={() => setView('review')}>
                <span className="sn">3</span>Build review &amp; share
              </button>
              <span className="keys">
                <span>
                  <b>↑</b>
                  <b>↓</b>
                </span>
                <span>move</span>
                <span>·</span>
                <span>
                  <b>Enter</b>
                </span>
                <span>add</span>
                <span>·</span>
                <span>
                  <b>Esc</b>
                </span>
                <span>clear search</span>
              </span>
            </div>
          </>
        )}
      </section>
    </div>
  )
}
