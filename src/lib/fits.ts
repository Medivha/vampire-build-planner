/* "Fits my build" reasoning + small "what does this weapon need" helpers.
 *
 * In fits mode the picker only shows ACTIONABLE picks that connect to the current build —
 * never the same recipe twice:
 *   - the missing base item itself, captioned with the recipe it finishes ("→ Bloody Tear")
 *   - items an Arcana you picked empowers
 *   - the character that completes a morph you own the ingredients for
 *   - characters that start with something you picked
 *   - stages that spawn a missing ingredient for free
 * Results (evolutions, unions, gifts) that are ready or in reach are NOT repeated in the
 * picker — they already live in the build slots and the Synergy panel.
 */
import type { DatasetIndex } from './dataset'
import type { BuildState, Item } from './types'
import { evaluate, itemName, type Evaluation } from './engine'

export type FitKind = 'completes' | 'arcana-empowers' | 'morph-unlock' | 'stage-provides' | 'character-kit'

export type FitTone = 'gold' | 'green' | 'violet' | 'blue' | 'rose'

export interface FitReason {
  kind: FitKind
  /** Short caption shown under the tile (keep it under ~22 characters). */
  label: string
  /** One full sentence answering "why does this fit my build?". */
  detail: string
  tone: FitTone
  /** Lower = stronger / closer to completion; used to sort tiles inside a group. */
  strength: number
}

export type FitMap = Map<string, FitReason[]>

const TONE: Record<FitKind, FitTone> = {
  completes: 'gold',
  'arcana-empowers': 'violet',
  'morph-unlock': 'violet',
  'stage-provides': 'blue',
  'character-kit': 'blue',
}

/** Recipe completions that cannot be done with the current slots sort after every possible pick. */
const BLOCKED_PENALTY = 50

export type FitTab = 'weapons' | 'passives' | 'arcanas' | 'characters' | 'stages'

export interface FitGroup {
  kind: FitKind
  title: string
  hint: string
}

/** Which groups a tab shows, in display order (the first matching group owns the tile). */
export const FIT_GROUPS: Record<FitTab, FitGroup[]> = {
  weapons: [
    { kind: 'completes', title: 'Finishes a recipe', hint: 'Base weapons your started recipes are waiting for — the caption says which recipe each one completes.' },
    { kind: 'arcana-empowers', title: 'Empowered by your Arcana', hint: 'Weapons an Arcana you picked boosts.' },
  ],
  passives: [
    { kind: 'completes', title: 'Finishes a recipe', hint: 'Passives your weapons — or your other passives — are waiting for. “max” means it must be at max level.' },
    { kind: 'arcana-empowers', title: 'Empowered by your Arcana', hint: 'Passives an Arcana you picked boosts.' },
  ],
  arcanas: [{ kind: 'arcana-empowers', title: 'Empowers your build', hint: 'Arcanas that boost items you already own.' }],
  characters: [
    { kind: 'morph-unlock', title: 'Unlocks a morph', hint: 'You own the ingredients — this character completes the transformation.' },
    { kind: 'character-kit', title: 'Shares your picks', hint: 'Characters who start with something you picked.' },
  ],
  stages: [{ kind: 'stage-provides', title: 'Provides pickups you need', hint: 'Stages that spawn missing ingredients for free.' }],
}

function push(map: FitMap, id: string, reason: FitReason): void {
  const list = map.get(id) ?? []
  if (list.some((existing) => existing.kind === reason.kind && existing.label === reason.label)) return
  list.push(reason)
  map.set(id, list)
}

export interface FitOptions {
  /** Ignore the selected stage and the free items picked up there; also stop suggesting stages. */
  excludeStage?: boolean
}

/** Builds the reason list for every item connected to the current build. */
export function computeFits(index: DatasetIndex, build: BuildState, evaluation: Evaluation, options: FitOptions = {}): FitMap {
  const excludeStage = Boolean(options.excludeStage)
  /* Stage pickups count as available in `evaluation`; when the stage is excluded, recompute the
     evaluation without it so its free items stop counting as owned (the build keeps its stage). */
  const ev = excludeStage && build.stageId ? evaluate(index, { ...build, stageId: undefined }) : evaluation
  const fits: FitMap = new Map()
  const { byId, arcanas } = index
  const name = (id: string) => itemName(index, id)
  const partials = [...ev.nextSteps, ...ev.passiveLinks]
  const needed = new Set<string>()

  /* ---------- 1. missing base ingredients of recipes you already started ---------- */
  for (const status of partials) {
    const { recipe, plan } = status
    const result = name(recipe.resultId)
    const missingNames = status.ingredients.filter((ingredient) => !ingredient.present).map((ingredient) => name(ingredient.itemId))
    const additions = plan.addWeapons.length + plan.addPassives.length
    const blockedNote = plan.possible ? '' : ` Not completable right now: ${plan.reason ?? 'missing ingredients'}.`

    for (const weaponId of plan.addWeapons) {
      needed.add(weaponId)
      const indirect = !recipe.weapons.includes(weaponId)
      push(fits, weaponId, {
        kind: 'completes',
        label: `→ ${result}`,
        detail: indirect
          ? `Finishes ${result}: its recipe needs ${missingNames.join(' + ')}, which comes from this base weapon. Clicking ${result} in the build slots is not needed — adding this weapon (and the rest of the chain) completes it.`
          : `Finishes ${result}: you already have the rest of its recipe — ${missingNames.length === 1 ? 'only' : 'still missing'} ${missingNames.filter((n) => n !== name(weaponId)).join(' + ') || 'this'}.${blockedNote}`,
        tone: TONE.completes,
        /* Most → least relevant: recipes that only lack this one item come first, then recipes
           that still need other items; recipes that cannot be completed right now go last. */
        strength: additions * 10 + status.missingTotal + (plan.possible ? 0 : BLOCKED_PENALTY),
      })
    }

    for (const passiveId of plan.addPassives) {
      needed.add(passiveId)
      const isDirect = recipe.passives.includes(passiveId)
      const maxLevel = isDirect && recipe.maxLevelPassives.includes(passiveId)
      push(fits, passiveId, {
        kind: 'completes',
        label: `→ ${result}${maxLevel ? ' · max' : ''}`,
        detail: `Finishes ${result}: ${recipe.kind === 'gift' ? 'the base weapon stays, ' : ''}${
          isDirect
            ? `it needs ${name(passiveId)}${maxLevel ? ' at max level' : ''}${missingNames.length > 1 ? ` (also missing: ${missingNames.filter((n) => n !== name(passiveId)).join(' + ')})` : ''}`
            : `${name(passiveId)} comes from the recipe chain that leads to ${result}`
        }.${blockedNote}`,
        tone: TONE.completes,
        strength: additions * 10 + status.missingTotal + (plan.possible ? 0 : BLOCKED_PENALTY),
      })
    }
  }

  /* ---------- 2. Arcana ↔ items (both directions) ---------- */
  for (const arcana of arcanas) {
    const boosts = arcana.boosts ?? []
    if (boosts.length === 0) continue
    const hit = boosts.filter((id) => ev.available.has(id))
    if (hit.length > 0) {
      push(fits, arcana.id, {
        kind: 'arcana-empowers',
        label: `Empowers ${hit.length} of yours`,
        detail: `Empowers ${hit.map(name).join(', ')} in your build${hit.length === boosts.length ? '' : ` (${boosts.length - hit.length} more items would also benefit)`}.`,
        tone: TONE['arcana-empowers'],
        /* More of your chosen items empowered = more relevant: 2 hits sort before 1. */
        strength: 10 - Math.min(9, hit.length),
      })
    }
    /* If the Arcana is selected, every boosted item you do NOT own yet is a fitting pick. */
    const selected = ev.arcanaSlots.some((slot) => slot.id === arcana.id)
    if (selected) {
      for (const id of boosts) {
        const boosted = byId.get(id)
        if (!boosted || ev.available.has(id)) continue
        /* Only real picks belong in the fits view (skip alternate forms such as counterparts). */
        if (!['weapon', 'passive', 'evolution', 'union'].includes(boosted.kind)) continue
        push(fits, id, {
          kind: 'arcana-empowers',
          label: `Boosted by ${arcana.arcanaNumber ?? arcana.name}`,
          detail: `Your ${arcana.name} empowers ${name(id)} — pick it to get value from that Arcana.`,
          tone: TONE['arcana-empowers'],
          strength: 20,
        })
      }
    }
  }

  /* ---------- 3. morphs that only need the right character ---------- */
  for (const recipe of index.recipes) {
    if (!recipe.characterId || recipe.characterId === build.characterId) continue
    if (!recipe.weapons.every((id) => ev.available.has(id)) || !recipe.passives.every((id) => ev.available.has(id))) continue
    const character = byId.get(recipe.characterId)
    if (!character) continue
    push(fits, character.id, {
      kind: 'morph-unlock',
      label: `Unlocks ${name(recipe.resultId)}`,
      detail: `With ${character.name} as your character, ${name(recipe.resultId)} becomes available — you already own everything else it needs.${recipe.conditions?.length ? ` (${recipe.conditions.join('; ')})` : ''}`,
      tone: TONE['morph-unlock'],
      strength: 3,
    })
  }

  /* ---------- 4. stages that supply missing ingredients for free (skipped when stages are excluded) ---------- */
  if (!excludeStage) {
    for (const stage of index.stages) {
      const pickups = stage.pickups ?? []
      const hits = pickups.filter((id) => needed.has(id))
      if (hits.length === 0) continue
      const first = name(hits[0])
      push(fits, stage.id, {
        kind: 'stage-provides',
        label: `Free: ${first}${hits.length > 1 ? ` +${hits.length - 1}` : ''}`,
        detail: `Spawns ${hits.map(name).join(', ')} on the map for free — ${hits.length === 1 ? 'it is an ingredient' : 'they are ingredients'} your started recipes still need, and stage pickups never use slots.${
          pickups.some((id) => byId.get(id)?.hidden) ? ' Hidden relics need the Yellow Sign.' : ''
        }`,
        tone: TONE['stage-provides'],
        strength: 10 - Math.min(5, hits.length),
      })
    }
  }

  /* ---------- 5. characters that start with something you picked ---------- */
  const picks = new Set<string>([...build.weapons, ...build.passives, ...build.arcanas])
  for (const character of index.characters) {
    if (character.id === build.characterId) continue
    const kit = [...(character.starts ?? []), ...(character.freeItems ?? [])]
    const overlap = kit.filter((id) => picks.has(id))
    if (overlap.length === 0) continue
    const overlapNames = overlap.map(name)
    const extras = kit.filter((id) => !overlap.includes(id)).map(name)
    push(fits, character.id, {
      kind: 'character-kit',
      label: `Starts with ${overlapNames[0]}`,
      detail: `Starts with ${overlapNames.join(' + ')}${extras.length ? ` (plus ${extras.join(', ')})` : ''} — already part of your build, so this character is a natural fit.`,
      tone: TONE['character-kit'],
      strength: 30,
    })
  }

  return fits
}

/** Items of `tab` that have at least one reason. */
export function fitItemsForTab(fits: FitMap, index: DatasetIndex, tab: FitTab): Set<string> {
  const universe = new Set<string>()
  if (tab === 'weapons') {
    for (const item of index.weapons) universe.add(item.id)
  } else if (tab === 'passives') {
    for (const item of index.passives) if (!item.hidden) universe.add(item.id)
  } else if (tab === 'arcanas') {
    for (const item of index.arcanas) universe.add(item.id)
  } else if (tab === 'characters') {
    for (const item of index.characters) universe.add(item.id)
  } else {
    for (const item of index.stages) universe.add(item.id)
  }
  const out = new Set<string>()
  for (const id of fits.keys()) if (universe.has(id)) out.add(id)
  return out
}

/** The group an item belongs to in a tab (first matching kind in FIT_GROUPS). */
export function primaryGroup(tab: FitTab, reasons: FitReason[]): FitKind {
  for (const group of FIT_GROUPS[tab]) if (reasons.some((reason) => reason.kind === group.kind)) return group.kind
  return reasons[0]?.kind ?? 'completes'
}

/** Sorting strength of an item inside a group: the best (lowest) strength among its reasons
 *  for that group. Lower = more relevant, so ascending order is most → least relevant. */
export function fitStrength(reasons: FitReason[], kind?: FitKind): number {
  const pool = kind ? reasons.filter((reason) => reason.kind === kind) : reasons
  return Math.min(...(pool.length > 0 ? pool : reasons).map((reason) => reason.strength))
}

/**
 * Orders the ids of ONE fit group from most to least relevant: e.g. a recipe that only
 * lacks this item (11) before one that also needs another item (22), before a recipe that
 * cannot be completed right now (61+). Ties keep the caller's catalogue order.
 */
export function sortFitIds(tab: FitTab, ids: string[], fits: FitMap): string[] {
  const strength = (id: string) => {
    const reasons = fits.get(id)
    if (!reasons || reasons.length === 0) return Number.POSITIVE_INFINITY
    return fitStrength(reasons, primaryGroup(tab, reasons))
  }
  return [...ids].sort((a, b) => strength(a) - strength(b))
}

/**
 * Visible one-line rule caption for a base weapon tile and the build slot, e.g.
 * "+ Hollow Heart" / "+ Spinach (max)" / "+ Ebony Wings" — or "→ Bi-Bracelet" when the
 * evolution needs no extra item. `full` carries the unabbreviated requirement for tooltips.
 */
export function weaponNeedCaption(index: DatasetIndex, item: Item, evaluation: Evaluation): { text: string; tone: 'gold' | 'green'; full: string } | undefined {
  if (item.kind !== 'weapon') return undefined
  const consumers = index.consumers.get(item.id) ?? []
  if (consumers.length === 0) return undefined
  const recipe = consumers[0]
  const result = itemName(index, recipe.resultId)
  const others = [...recipe.weapons.filter((id) => id !== item.id), ...recipe.passives]
  if (others.length === 0) return { text: `→ ${result}`, tone: 'green', full: `Evolves into ${result} — no passive needed` }
  const parts = others.map((id) => `${itemName(index, id)}${recipe.maxLevelPassives.includes(id) ? ' (max)' : ''}`)
  const owned = others.every((id) => evaluation.available.has(id))
  const more = parts.length > 1 ? ` +${parts.length - 1}` : ''
  return {
    text: `+ ${parts[0]}${more}`,
    tone: owned ? 'green' : 'gold',
    full: `Evolves into ${result} — needs ${parts.join(' + ')}`,
  }
}
