/* Rich info card rendered inside tooltips, plus the small hoverable item chip. */
import type { ReactNode } from 'react'
import { HoverCard } from './HoverCard'
import { Sprite } from './Sprite'
import { DlcChip, KindChip, KIND_LABEL } from './ItemBits'
import { Icon } from './icons'
import { useApp } from '../state/AppState'
import { itemName, type RecipeStatus } from '../lib/engine'
import type { FitReason } from '../lib/fits'
import type { Item, Recipe } from '../lib/types'

interface ItemChipProps {
  id: string
  state?: 'ok' | 'missing' | 'dim' | 'info'
  tag?: string
  size?: number
}

/** A tiny sprite + name, e.g. an ingredient inside a recipe row. */
export function ItemChip({ id, state = 'ok', tag, size = 18 }: ItemChipProps) {
  const { index } = useApp()
  const item = index.byId.get(id)
  if (!item) return null
  return (
    <HoverCard as="span" className="chip-anchor" render={() => <ItemCard item={item} />}>
      <span className={`item-chip chip-${state}`}>
        {state === 'missing' ? (
          <span className="chip-plus" aria-hidden="true">
            <Icon name="plus" size={9} />
          </span>
        ) : null}
        <Sprite item={item} size={size} />
        <span className="chip-name">{item.name}</span>
        {tag ? <em className="chip-tag">{tag}</em> : null}
      </span>
    </HoverCard>
  )
}

function availabilityFor(
  evaluation: ReturnType<typeof useApp>['evaluation'],
  id: string,
): 'ok' | 'missing' {
  return evaluation.available.has(id) ? 'ok' : 'missing'
}

function RecipeChips({ recipe }: { recipe: Recipe }) {
  const { evaluation } = useApp()
  const parts: ReactNode[] = []
  recipe.weapons.forEach((id, i) => {
    if (i > 0) parts.push(<span key={`plus-w${i}`} className="recipe-plus">+</span>)
    parts.push(<ItemChip key={`w-${id}`} id={id} state={availabilityFor(evaluation, id)} />)
  })
  recipe.passives.forEach((id) => {
    parts.push(<span key={`plus-p-${id}`} className="recipe-plus">+</span>)
    parts.push(
      <ItemChip
        key={`p-${id}`}
        id={id}
        state={availabilityFor(evaluation, id)}
        tag={recipe.maxLevelPassives.includes(id) ? 'max' : undefined}
      />,
    )
  })
  if (recipe.characterId) {
    parts.push(<span key="plus-c" className="recipe-plus">+</span>)
    parts.push(
      <ItemChip
        key={`c-${recipe.characterId}`}
        id={recipe.characterId}
        state={evaluation.build.characterId === recipe.characterId ? 'ok' : 'missing'}
      />,
    )
  }
  return <div className="recipe-chips">{parts}</div>
}

function StatusLine({ status, recipe }: { status: RecipeStatus; recipe: Recipe }) {
  const { index } = useApp()
  if (status.status === 'ready') {
    const text =
      recipe.kind === 'gift'
        ? 'Requirements met — collected from a Treasure Chest as a bonus. The base weapon is kept.'
        : recipe.kind === 'morph'
          ? 'Requirements met — the morph triggers automatically once its level / relic conditions are fulfilled (no chest needed).'
          : recipe.kind === 'union'
            ? 'Ready — the weapons merge into one slot at the next eligible Treasure Chest.'
            : 'Ready — evolves at the next eligible Treasure Chest.'
    return (
      <p className="card-status status-good">
        <Icon name="check" size={13} /> {text}
      </p>
    )
  }
  if (status.needsCharacter) {
    return (
      <p className="card-status status-warn">
        <Icon name="user" size={13} /> Needs {itemName(index, status.needsCharacter)} as your character.
      </p>
    )
  }
  if (status.plan.possible) {
    const add = [...status.plan.addWeapons, ...status.plan.addPassives].map((id) => itemName(index, id))
    return (
      <p className="card-status status-info">
        <Icon name="plus" size={13} /> Click the tile to add {add.join(', ')}.
      </p>
    )
  }
  if (status.status === 'partial') {
    return (
      <p className="card-status status-warn">
        <Icon name="alert" size={13} /> {status.plan.reason ?? 'Missing ingredients.'}
      </p>
    )
  }
  return <p className="card-status status-dim">Pick its ingredients to work toward it.</p>
}

function GoalLine({ recipe, focusId }: { recipe: Recipe; focusId: string }) {
  const { index } = useApp()
  const result = index.byId.get(recipe.resultId)
  if (!result) return null
  const others: string[] = []
  for (const id of recipe.weapons) if (id !== focusId) others.push(itemName(index, id))
  for (const id of recipe.passives) if (id !== focusId) others.push(itemName(index, id) + (recipe.maxLevelPassives.includes(id) ? ' (max)' : ''))
  if (recipe.characterId && recipe.characterId !== focusId) others.push(itemName(index, recipe.characterId))
  const extra = recipe.conditions?.filter((c) => !/^max level/i.test(c) && !/^requires the .* relic/i.test(c) && !/^source/i.test(c))
  return (
    <div className="goal-line">
      <Sprite item={result} size={24} />
      <div className="goal-text">
        <span className="goal-title">
          {result.name} <em className={`goal-kind goal-kind-${recipe.kind}`}>{KIND_LABEL[recipe.kind]}</em>
        </span>
        {others.length > 0 ? <span className="goal-with">with {others.join(' + ')}</span> : null}
        {extra && extra.length > 0 ? <span className="goal-cond">{extra.join(' · ')}</span> : null}
      </div>
    </div>
  )
}

function ItemDetails({ item, recipe }: { item: Item; recipe?: Recipe }) {
  const { index, evaluation } = useApp()

  /* ---- recipe results ---- */
  if (recipe) {
    const status = evaluation.statusByResult.get(item.id)
    return (
      <div className="card-block">
        <div className="card-label">Recipe</div>
        <RecipeChips recipe={recipe} />
        {status ? <StatusLine status={status} recipe={recipe} /> : null}
        {recipe.conditions?.map((condition, i) => (
          <p key={i} className="card-condition">
            <Icon name="info" size={12} /> {condition}
          </p>
        ))}
        {recipe.maxLevelPassives.length > 0 ? (
          <p className="card-note">Tagged <em>max</em> passives must be at max level before opening the chest.</p>
        ) : null}
        {recipe.kind === 'gift' ? <p className="card-note">Gifts do not replace the base weapon.</p> : null}
        {recipe.kind === 'morph' ? <p className="card-note">Morphs need no Treasure Chest.</p> : null}
      </div>
    )
  }

  /* ---- base weapons ---- */
  if (item.kind === 'weapon' || item.kind === 'counterpart') {
    const consumers = index.consumers.get(item.id) ?? []
    const origin = item.counterpartOf ? index.byId.get(item.counterpartOf) : undefined
    return (
      <div className="card-block">
        {item.counterpartOf && origin ? (
          <p className="card-note">
            Alternate form of <ItemChip id={origin.id} state="info" /> — obtained through Arcana I - Gemini or weapon selectors, never drafted directly.
          </p>
        ) : null}
        {consumers.length > 0 ? (
          <>
            <div className="card-label">Leads to</div>
            {consumers.map((r) => (
              <GoalLine key={r.id} recipe={r} focusId={item.id} />
            ))}
          </>
        ) : item.kind === 'weapon' ? (
          <p className="card-note">No further evolution — useful on its own or as a union ingredient.</p>
        ) : null}
      </div>
    )
  }

  /* ---- passives ---- */
  if (item.kind === 'passive') {
    const usedIn = index.recipes.filter((r) => r.passives.includes(item.id))
    const arcanaUsers = index.arcanas.filter((a) => a.boosts?.includes(item.id))
    return (
      <div className="card-block">
        {item.hidden ? (
          <p className="card-note">Hidden stage item: appears on most stages once the Yellow Sign is unlocked. It is counted automatically when you pick a stage.</p>
        ) : null}
        {item.noSlot ? <p className="card-note">Gift passive — does not occupy one of the six passive slots.</p> : null}
        {usedIn.length > 0 ? (
          <>
            <div className="card-label">Required for</div>
            {usedIn.map((r) => (
              <GoalLine key={r.id} recipe={r} focusId={item.id} />
            ))}
          </>
        ) : (
          <p className="card-note">Not required by any evolution recipe — pure stat boost.</p>
        )}
        {arcanaUsers.length > 0 ? (
          <p className="card-note">
            Empowered by {arcanaUsers.slice(0, 4).map((a) => a.name).join(', ')}{arcanaUsers.length > 4 ? ` +${arcanaUsers.length - 4} more` : ''}.
          </p>
        ) : null}
      </div>
    )
  }

  /* ---- arcanas ---- */
  if (item.kind === 'arcana') {
    const boosts = item.boosts ?? []
    const own = evaluation.arcanaBoosts.find((entry) => entry.arcanaId === item.id)?.boostedIds ?? []
    const rest = boosts.filter((id) => !own.includes(id))
    const selected = evaluation.arcanaSlots.some((slot) => slot.id === item.id)
    return (
      <div className="card-block">
        {boosts.length > 0 ? (
          <>
            <div className="card-label">
              Empowers {boosts.length} {boosts.length === 1 ? 'item' : 'items'}
              {selected && own.length > 0 ? ` · ${own.length} in your build` : ''}
            </div>
            {own.length > 0 ? (
              <div className="chip-row">
                {own.map((id) => (
                  <ItemChip key={id} id={id} state="ok" size={16} />
                ))}
              </div>
            ) : null}
            {rest.length > 0 ? <p className="card-names">{rest.slice(0, 14).map((id) => itemName(index, id)).join(', ')}{rest.length > 14 ? ` … +${rest.length - 14} more` : ''}</p> : null}
          </>
        ) : (
          <p className="card-note">This Darkana changes the run's economy rather than empowering specific weapons — nothing to list here.</p>
        )}
        {item.isDarkana ? <p className="card-note">Darkana — needs the Darkasso relic to appear in a run.</p> : null}
      </div>
    )
  }

  /* ---- characters ---- */
  if (item.kind === 'character') {
    const kit = item.starts ?? []
    const free = item.freeItems ?? []
    return (
      <div className="card-block">
        {item.wildcardStarter ? (
          <p className="card-note">
            Starts with <ItemChip id={item.wildcardStarter} state="info" size={16} />, which is spent to pick <b>any</b> unlocked base weapon — so the weapon slots are completely yours to plan.
          </p>
        ) : null}
        {kit.length > 0 || free.length > 0 ? (
          <>
            <div className="card-label">Starts with</div>
            <div className="chip-row">
              {kit.map((id) => (
                <ItemChip key={id} id={id} state="ok" size={16} />
              ))}
              {free.map((id) => (
                <ItemChip key={id} id={id} state="info" tag="no slot" size={16} />
              ))}
            </div>
            <p className="card-note">Starting items are locked in; “no slot” items are free extras.</p>
          </>
        ) : !item.wildcardStarter ? (
          <p className="card-note">No fixed starting weapon — the weapon slots are completely yours to plan.</p>
        ) : null}
      </div>
    )
  }

  /* ---- stages ---- */
  if (item.kind === 'stage') {
    const pickups = (item.pickups ?? []).map((id) => index.byId.get(id)).filter((it): it is Item => Boolean(it))
    const own = pickups.filter((p) => p.hidden)
    const spawns = pickups.filter((p) => !p.hidden)
    return (
      <div className="card-block">
        {spawns.length > 0 ? (
          <>
            <div className="card-label">Free pickups on the map</div>
            <div className="chip-row">
              {spawns.map((p) => (
                <ItemChip key={p.id} id={p.id} state="info" size={16} />
              ))}
            </div>
          </>
        ) : null}
        {own.length > 0 ? (
          <>
            <div className="card-label">Hidden relics (after the Yellow Sign)</div>
            <div className="chip-row">
              {own.map((p) => (
                <ItemChip key={p.id} id={p.id} state="info" size={16} />
              ))}
            </div>
          </>
        ) : null}
        <p className="card-note">Stage pickups never use the six weapon or passive slots, so they still count as available for recipes.</p>
      </div>
    )
  }

  return null
}

export function ItemCard({ item, why }: { item: Item; why?: FitReason[] }) {
  const { index } = useApp()
  const recipe = index.recipeByResult.get(item.id)
  const artSize = item.kind === 'character' ? 52 : item.kind === 'arcana' ? 50 : 44
  const artMode = item.kind === 'stage' ? 'contain' : item.kind === 'arcana' ? 'natural' : 'square'
  return (
    <div className={`item-card item-card-${item.kind}`}>
      <div className="item-card-head">
        <span className={`item-card-art art-${item.kind}`}>
          {item.kind === 'stage' ? (
            <span className="stage-thumb">
              <Sprite item={item} size={54} mode="contain" />
            </span>
          ) : (
            <Sprite item={item} size={artSize} mode={artMode} />
          )}
        </span>
        <div className="item-card-title">
          <div className="item-card-name">{item.name}</div>
          {item.fullName && item.fullName !== item.name ? <div className="item-card-fullname">{item.fullName}</div> : null}
          <div className="item-card-badges">
            <KindChip kind={item.kind} />
            {item.isDarkana ? <span className="kind-chip kind-chip-darkana">Darkana</span> : null}
            <DlcChip dlc={item.dlc} />
          </div>
        </div>
      </div>
      {why && why.length > 0 ? (
        <div className="card-why" aria-label="Why it fits your build">
          <div className="card-why-head">
            <Icon name="sparkles" size={12} /> Why it fits your build
          </div>
          <ul>
            {why.map((reason, i) => (
              <li key={i} className={`tone-${reason.tone}`}>
                {reason.detail}
              </li>
            ))}
          </ul>
        </div>
      ) : null}
      {item.description ? <p className="item-card-desc">{item.description}</p> : null}
      {item.tips ? <p className="item-card-tips">{item.tips}</p> : null}
      <ItemDetails item={item} recipe={recipe} />
    </div>
  )
}
