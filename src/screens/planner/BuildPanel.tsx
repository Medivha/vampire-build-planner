/* Left column: the build itself — character, weapon slots, passive slots, arcanas, stage. */
import { useApp } from '../../state/AppState'
import { HoverCard } from '../../components/HoverCard'
import { Sprite } from '../../components/Sprite'
import { ItemCard, ItemChip } from '../../components/ItemCard'
import { DlcChip } from '../../components/ItemBits'
import { Icon } from '../../components/icons'
import { itemName, type ArcanaSlotView, type Evaluation, type PassiveSlotView, type WeaponSlotView } from '../../lib/engine'
import type { DatasetIndex } from '../../lib/dataset'
import type { Item } from '../../lib/types'

function SlotHint({ slot, evaluation, index }: { slot: WeaponSlotView; evaluation: Evaluation; index: DatasetIndex }) {
  const current = slot.chain[slot.chain.length - 1]
  const candidates = evaluation.nextSteps.filter((s) => s.recipe.weapons.includes(current))
  if (candidates.length === 0) return <span className="wslot-sub">&nbsp;</span>
  const best = candidates[0]
  const missing = best.ingredients.filter((i) => !i.present).map((i) => itemName(index, i.itemId))
  const target = itemName(index, best.recipe.resultId)
  return (
    <span className="wslot-sub wslot-hint" title={`${target}: needs ${missing.join(', ')}`}>
      → {target}: +{missing.join(', ')}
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
      {slot.resultId ? <p className="slot-card-note">Drafted as: {sources.join(' + ')}{slot.chain.length > 2 ? ` (via ${slot.chain.slice(1, -1).map((id) => itemName(index, id)).join(' → ')})` : ''}</p> : null}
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
          ) : (
            <button type="button" className="slot-x" onClick={() => act({ type: 'removeSlot', id: slot.baseId })} aria-label={`Remove ${base.name}`}>
              <Icon name="x" size={11} />
            </button>
          )}
        </div>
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
          <span className="aslot-lock" title="Built into the character">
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

export function BuildPanel() {
  const { index, evaluation, act, setPickerTab, pickerTab } = useApp()
  const { character, stage } = evaluation

  const weaponSlots: Array<WeaponSlotView | undefined> = [...evaluation.weaponSlots]
  while (weaponSlots.length < evaluation.maxWeaponSlots) weaponSlots.push(undefined)
  const passiveSlots: Array<PassiveSlotView | undefined> = [...evaluation.passiveSlots]
  const passiveBoxes = Math.max(evaluation.maxPassiveSlots, passiveSlots.length)
  while (passiveSlots.length < passiveBoxes) passiveSlots.push(undefined)
  const arcanaSlots: Array<ArcanaSlotView | undefined> = [...evaluation.arcanaSlots]
  const arcanaBoxes = Math.max(evaluation.maxArcanas, arcanaSlots.length)
  while (arcanaSlots.length < arcanaBoxes) arcanaSlots.push(undefined)

  const freed = evaluation.mergedWeapons.size

  return (
    <aside className="panel build-panel" aria-label="Your build">
      <div className="bp-scroll">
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
            <h3>Weapons</h3>
            <span className="bp-count">
              <b>{evaluation.usedWeaponSlots}</b>/{evaluation.maxWeaponSlots}
              {freed > 0 ? <em>+{freed} freed</em> : null}
            </span>
          </div>
          <div className="weapon-grid">
            {weaponSlots.slice(0, 6).map((slot, i) => (
              <WeaponSlot key={slot ? `${slot.baseId}-${i}` : `empty-${i}`} slot={slot} position={i + 1} />
            ))}
          </div>
        </section>

        {/* ---------------- passives ---------------- */}
        <section className="bp-section">
          <div className="bp-head">
            <h3>Passives</h3>
            <span className="bp-count">
              <b>{evaluation.usedPassiveSlots}</b>/{evaluation.maxPassiveSlots}
            </span>
          </div>
          <div className="passive-grid">
            {passiveSlots.map((slot, i) => (
              <PassiveSlot key={slot ? slot.id : `empty-${i}`} slot={slot} position={i + 1} />
            ))}
          </div>
          {evaluation.freePassiveIds.length > 0 ? (
            <div className="bp-free">
              <span className="bp-free-label">Gift passives · no slot</span>
              <div className="chip-row">
                {evaluation.freePassiveIds.map((id) => (
                  <ItemChip key={id} id={id} state="info" tag="no slot" size={16} />
                ))}
              </div>
            </div>
          ) : null}
        </section>

        {/* ---------------- arcanas ---------------- */}
        <section className="bp-section">
          <div className="bp-head">
            <h3>Arcanas</h3>
            <span className="bp-count">
              <b>{evaluation.usedArcanas}</b>/{evaluation.maxArcanas >= 99 ? '∞' : evaluation.maxArcanas}
            </span>
          </div>
          <div className="arcana-grid" style={{ gridTemplateColumns: `repeat(${Math.min(arcanaBoxes, 5)}, minmax(0, 1fr))` }}>
            {arcanaSlots.slice(0, 5).map((slot, i) => (
              <ArcanaSlot key={slot ? slot.id : `empty-${i}`} slot={slot} />
            ))}
          </div>
        </section>

        {/* ---------------- stage ---------------- */}
        <section className="bp-section">
          <div className="bp-head">
            <h3>Stage</h3>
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
