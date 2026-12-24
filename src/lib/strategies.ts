/* Helpers that turn a curated community strategy (final build) into a planner BuildState. */
import type { DatasetIndex } from './dataset'
import type { BuildState, DlcId, Strategy } from './types'

export const CATEGORY_META: Record<string, { label: string; tone: string }> = {
  'evolution-rush': { label: 'Evolution rush', tone: 'gold' },
  'endgame-combo': { label: 'Endgame combo', tone: 'rose' },
  'gold-farming': { label: 'Gold farming', tone: 'amber' },
  'curse-farming': { label: 'Curse farming', tone: 'violet' },
  'arcana-combo': { label: 'Arcana combo', tone: 'blue' },
  beginner: { label: 'Beginner friendly', tone: 'green' },
  'dlc-showcase': { label: 'DLC showcase', tone: 'teal' },
  'glass-cannon': { label: 'Glass cannon', tone: 'red' },
  survival: { label: 'Survival', tone: 'green' },
}

export function categoryMeta(category: string): { label: string; tone: string } {
  return CATEGORY_META[category] ?? { label: category.replace(/-/g, ' '), tone: 'gold' }
}

/**
 * Resolves a strategy's final weapons into the base weapons that have to be drafted.
 * Evolutions/unions/gifts/morphs are walked back to their roots; passives required by
 * those recipes are added too.
 */
/** Santa Ladonna's hidden evolutions need no passive and are granted at level 8+. */
const SANTA_HIDDEN_BASE: Record<string, string> = { water_: 'water', bible_: 'bible', cross_: 'cross' }

export function strategyToBuild(index: DatasetIndex, strategy: Strategy): BuildState {
  const weapons: string[] = []
  const passives: string[] = []
  const stage = strategy.stageId ? index.byId.get(strategy.stageId) : undefined
  const stageProvides = new Set(stage?.kind === 'stage' ? stage.pickups ?? [] : [])
  const character = strategy.characterId ? index.byId.get(strategy.characterId) : undefined
  /* Weapons the character already starts with (Leda's Holy Wand, Chaos' Infinite Corridor…) are
     fixed slots — listing them in a strategy must not re-draft their base recipe. */
  const characterOwns = new Set([...(character?.starts ?? []), ...(character?.freeItems ?? [])])

  const addPassive = (id: string, fromRecipe: boolean) => {
    const item = index.byId.get(id)
    if (item?.kind !== 'passive') return
    /* Hidden stage relics (rings & metaglios) never occupy one of the six passive slots:
       a stage supplies them for free, and recipes never ask you to draft them. */
    if (item.hidden && (fromRecipe || stageProvides.has(id))) return
    if (!passives.includes(id)) passives.push(id)
  }

  const addWeapon = (id: string, depth = 0) => {
    if (depth > 8) return
    const item = index.byId.get(id)
    if (!item) return
    if (characterOwns.has(id)) return
    if (item.kind === 'weapon') {
      if (!weapons.includes(id)) weapons.push(id)
      return
    }
    if (character?.id === 'santa' && SANTA_HIDDEN_BASE[id]) {
      /* Santa's hidden evolutions only need the three base weapons drafted — no passives. */
      const base = SANTA_HIDDEN_BASE[id]
      if (!weapons.includes(base)) weapons.push(base)
      return
    }
    const recipe = index.recipeByResult.get(id)
    if (!recipe) return
    for (const weaponId of recipe.weapons) addWeapon(weaponId, depth + 1)
    for (const passiveId of recipe.passives) addPassive(passiveId, true)
  }

  for (const weapon of strategy.weapons) addWeapon(weapon.id)
  for (const passive of strategy.passives) addPassive(passive.id, false)

  const arcanas = strategy.arcanas.filter((id) => index.byId.get(id)?.kind === 'arcana')

  return {
    characterId: strategy.characterId && index.byId.get(strategy.characterId)?.kind === 'character' ? strategy.characterId : undefined,
    stageId: strategy.stageId && index.byId.get(strategy.stageId)?.kind === 'stage' ? strategy.stageId : undefined,
    weapons,
    passives,
    arcanas,
  }
}

/** Every DLC the resolved strategy build actually depends on (excludes the base game). */
export function strategyDlcs(index: DatasetIndex, strategy: Strategy): DlcId[] {
  const build = strategyToBuild(index, strategy)
  const used = new Set<DlcId>()
  const add = (id: string | undefined) => {
    if (!id) return
    const dlc = index.byId.get(id)?.dlc
    if (dlc && dlc !== 'base') used.add(dlc)
  }
  add(build.characterId)
  add(build.stageId)
  build.weapons.forEach(add)
  build.passives.forEach(add)
  build.arcanas.forEach(add)
  return [...used]
}
