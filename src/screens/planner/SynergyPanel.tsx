/* Right column: the live synergy engine output — completed recipes, nearly-there recipes,
 * passive coverage, Arcana empowerment and notes. */
import { useState, type ReactNode } from 'react'
import { useApp } from '../../state/AppState'
import { HoverCard } from '../../components/HoverCard'
import { Sprite } from '../../components/Sprite'
import { ItemCard, ItemChip } from '../../components/ItemCard'
import { KIND_LABEL } from '../../components/ItemBits'
import { Icon, type IconName } from '../../components/icons'
import type { RecipeStatus } from '../../lib/engine'
import type { Item } from '../../lib/types'

function IngredientChips({ status }: { status: RecipeStatus }) {
  const { index, evaluation } = useApp()
  const { recipe } = status
  const chips: ReactNode[] = []
  status.ingredients.forEach((ingredient, i) => {
    if (i > 0) chips.push(<span key={`plus-${i}`} className="recipe-plus">+</span>)
    const tags: string[] = []
    if (ingredient.maxLevel) tags.push('max')
    if (ingredient.source === 'stage') tags.push('stage')
    if (ingredient.source === 'spawned') tags.push('spawned')
    chips.push(<ItemChip key={ingredient.itemId} id={ingredient.itemId} state={ingredient.present ? 'ok' : 'missing'} tag={tags.length ? tags.join(' · ') : undefined} size={18} />)
  })
  if (recipe.characterId) {
    const character = index.byId.get(recipe.characterId) as Item
    chips.push(<span key="plus-char" className="recipe-plus">+</span>)
    chips.push(<ItemChip key={`char-${character.id}`} id={character.id} state={evaluation.build.characterId === character.id ? 'ok' : 'missing'} size={16} />)
  }
  return <div className="syn-chips">{chips}</div>
}

function ReadyRow({ status }: { status: RecipeStatus }) {
  const { index, act } = useApp()
  const { recipe } = status
  const item = index.byId.get(recipe.resultId) as Item
  return (
    <div className={`syn-row syn-row-ready syn-kind-${recipe.kind}`}>
      <HoverCard className="syn-art" render={() => <ItemCard item={item} />}>
        <span className="syn-art-box">
          <Sprite item={item} size={36} />
        </span>
      </HoverCard>
      <div className="syn-main">
        <div className="syn-title-line">
          <span className="syn-title">{item.name}</span>
          <span className={`kind-chip kind-chip-${recipe.kind}`}>{KIND_LABEL[recipe.kind]}</span>
          <button type="button" className="syn-x" onClick={() => act({ type: 'removeRecipe', resultId: recipe.resultId })} title="Remove this recipe's ingredients" aria-label={`Remove ingredients of ${item.name}`}>
            <Icon name="x" size={11} />
          </button>
        </div>
        <IngredientChips status={status} />
        {recipe.conditions?.length ? <div className="syn-cond">{recipe.conditions.join(' · ')}</div> : null}
      </div>
    </div>
  )
}

function NextRow({ status, compact = false }: { status: RecipeStatus; compact?: boolean }) {
  const { index, act } = useApp()
  const { recipe } = status
  const item = index.byId.get(recipe.resultId) as Item
  const addNames = [...status.plan.addWeapons, ...status.plan.addPassives].map((id) => index.byId.get(id)?.name ?? id)
  return (
    <div className={`syn-row syn-row-next ${compact ? 'is-compact' : ''}`}>
      <HoverCard className="syn-art" render={() => <ItemCard item={item} />}>
        <span className="syn-art-box syn-art-dim">
          <Sprite item={item} size={compact ? 26 : 34} />
        </span>
      </HoverCard>
      <div className="syn-main">
        <div className="syn-title-line">
          <span className="syn-title syn-title-dim">{item.name}</span>
          <span className={`kind-chip kind-chip-${recipe.kind}`}>{KIND_LABEL[recipe.kind]}</span>
        </div>
        <div className="syn-next-line">
          <IngredientChips status={status} />
          {status.plan.possible ? (
            <button type="button" className="syn-complete" onClick={() => act({ type: 'completeRecipe', resultId: recipe.resultId })} title={`Add ${addNames.join(', ')}`}>
              <Icon name="plus" size={11} /> Complete
            </button>
          ) : null}
        </div>
        {!status.plan.possible && status.plan.reason ? <div className="syn-reason">{status.plan.reason}</div> : null}
      </div>
    </div>
  )
}

function Section({ title, count, icon, tone, children, action }: { title: string; count?: number; icon: IconName; tone?: 'good' | 'muted' | 'violet'; children: ReactNode; action?: ReactNode }) {
  return (
    <section className={`syn-section syn-section-${tone ?? 'muted'}`}>
      <div className="syn-section-head">
        <span className="syn-section-title">
          <Icon name={icon} size={13} />
          {title}
          {count !== undefined ? <em>{count}</em> : null}
        </span>
        {action}
      </div>
      {children}
    </section>
  )
}

function ArcanaBoostRow({ arcanaId }: { arcanaId: string }) {
  const { index, evaluation } = useApp()
  const arcana = index.byId.get(arcanaId) as Item
  const boost = evaluation.arcanaBoosts.find((entry) => entry.arcanaId === arcanaId)
  return (
    <div className="syn-arcana">
      <HoverCard render={() => <ItemCard item={arcana} />}>
        <span className="syn-arcana-card">
          <Sprite item={arcana} size={36} mode="natural" />
        </span>
      </HoverCard>
      <div className="syn-main">
        <div className="syn-title-line">
          <span className="syn-title">{arcana.name}</span>
        </div>
        {boost ? (
          <div className="syn-chips">
            {boost.boostedIds.map((id) => (
              <ItemChip key={id} id={id} state="ok" size={16} />
            ))}
          </div>
        ) : (
          <div className="syn-reason">Empowers nothing in this build yet.</div>
        )}
      </div>
    </div>
  )
}

export function SynergyPanel() {
  const { index, evaluation, setScreen } = useApp()
  const [showAllNext, setShowAllNext] = useState(false)
  const [showAllLinks, setShowAllLinks] = useState(false)

  const nextVisible = showAllNext ? evaluation.nextSteps : evaluation.nextSteps.slice(0, 6)
  const linksVisible = showAllLinks ? evaluation.passiveLinks : evaluation.passiveLinks.slice(0, 4)
  const hasAnything = evaluation.ready.length + evaluation.nextSteps.length + evaluation.passiveLinks.length + evaluation.arcanaSlots.length + evaluation.insights.length > 0
  /* Picked Arcanas always get a row (so an unboosted pick is visible); built-in ones only when they boost something. */
  const boostedArcanaIds = new Set(evaluation.arcanaBoosts.map((entry) => entry.arcanaId))
  const arcanaRows = evaluation.arcanaSlots.filter((slot) => !slot.fixed || boostedArcanaIds.has(slot.id))
  const silentBuiltIn = evaluation.arcanaSlots.filter((slot) => slot.fixed && !boostedArcanaIds.has(slot.id)).length

  return (
    <aside className="panel synergy-panel" aria-label="Synergy">
      <header className="panel-head syn-head">
        <div>
          <h2>Synergy</h2>
          <p className="panel-sub">Recipes checked live</p>
        </div>
        <div className="syn-tally" aria-live="polite">
          <span className={`tally ${evaluation.ready.length > 0 ? 'tally-ready' : ''}`}>
            <b>{evaluation.ready.length}</b> ready
          </span>
          <span className="tally">
            <b>{evaluation.nextSteps.length + evaluation.passiveLinks.length}</b> in reach
          </span>
        </div>
      </header>

      <div className="syn-scroll">
        {!hasAnything ? (
          <div className="syn-empty">
            <div className="syn-empty-art">
              <Icon name="sparkles" size={26} />
            </div>
            <h4>Nothing to combine yet</h4>
            <p>Pick a weapon, a passive or a character and every evolution, union, gift and morph it can reach shows up here — with a one-click way to finish the recipe.</p>
            <button type="button" className="btn btn-ghost btn-sm" onClick={() => setScreen('strategies')}>
              <Icon name="book" size={14} /> Browse strategies
            </button>
          </div>
        ) : (
          <>
            {evaluation.ready.length > 0 ? (
              <Section title="Ready" count={evaluation.ready.length} icon="check" tone="good">
                {evaluation.ready.map((status) => (
                  <ReadyRow key={status.recipe.resultId} status={status} />
                ))}
              </Section>
            ) : null}

            {evaluation.nextSteps.length > 0 ? (
              <Section
                title="Next steps"
                count={evaluation.nextSteps.length}
                icon="plus"
                action={
                  evaluation.nextSteps.length > 6 ? (
                    <button type="button" className="link-btn" onClick={() => setShowAllNext((v) => !v)}>
                      {showAllNext ? 'Show fewer' : `Show all ${evaluation.nextSteps.length}`}
                    </button>
                  ) : undefined
                }
              >
                {nextVisible.map((status) => (
                  <NextRow key={status.recipe.resultId} status={status} />
                ))}
              </Section>
            ) : null}

            {evaluation.passiveLinks.length > 0 ? (
              <Section
                title="Passive coverage"
                count={evaluation.passiveLinks.length}
                icon="sparkles"
                action={
                  evaluation.passiveLinks.length > 4 ? (
                    <button type="button" className="link-btn" onClick={() => setShowAllLinks((v) => !v)}>
                      {showAllLinks ? 'Show fewer' : `Show all ${evaluation.passiveLinks.length}`}
                    </button>
                  ) : undefined
                }
              >
                <p className="syn-section-note">Recipes your picked passives could feed, once the weapon is in your slots.</p>
                {linksVisible.map((status) => (
                  <NextRow key={status.recipe.resultId} status={status} compact />
                ))}
              </Section>
            ) : null}

            {arcanaRows.length > 0 ? (
              <Section title="Arcana boosts" count={evaluation.arcanaBoosts.length} icon="cards" tone="violet">
                {arcanaRows.map((slot) => (
                  <ArcanaBoostRow key={slot.id} arcanaId={slot.id} />
                ))}
                {silentBuiltIn > 0 ? <p className="syn-section-note">{silentBuiltIn} built-in Arcana{silentBuiltIn > 1 ? 's' : ''} empower nothing in this build yet.</p> : null}
              </Section>
            ) : null}

            {evaluation.insights.length > 0 ? (
              <Section title="Notes" icon="info">
                <ul className="syn-notes">
                  {evaluation.insights.map((insight, i) => (
                    <li key={i} className={`syn-note tone-${insight.tone}`}>
                      <Icon name={insight.tone === 'good' ? 'check' : insight.tone === 'warn' ? 'alert' : 'info'} size={13} />
                      <span>{insight.text}</span>
                    </li>
                  ))}
                </ul>
              </Section>
            ) : null}

            {evaluation.ready.length === 0 && evaluation.nextSteps.length === 0 ? (
              <div className="syn-tip">
                <Icon name="info" size={13} />
                <span>
                  Pick a weapon to see its evolutions here. {index.recipes.length} recipes loaded for patch {index.data.meta.patch}.
                </span>
              </div>
            ) : null}
          </>
        )}
      </div>
    </aside>
  )
}
