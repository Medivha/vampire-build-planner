/* Helpers that turn a curated community strategy (final build) into a planner BuildState. */
import type { DatasetIndex } from './dataset'
import type { BuildState, DlcId, ModeSetting, Strategy, StrategyModes } from './types'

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

  const modes = strategy.modes ?? {}
  const build: BuildState = {
    characterId: strategy.characterId && index.byId.get(strategy.characterId)?.kind === 'character' ? strategy.characterId : undefined,
    stageId: strategy.stageId && index.byId.get(strategy.stageId)?.kind === 'stage' ? strategy.stageId : undefined,
    weapons,
    passives,
    arcanas,
  }
  /* Apply the run set-up the guide asks for where the planner models it. */
  if (modes.players && modes.players > 1) build.players = modes.players
  if (modes.weaponLimit && modes.weaponLimit >= 1 && modes.weaponLimit <= 5) build.weaponLimit = modes.weaponLimit
  if (modes.inverse === 'on') build.inverse = true
  if (modes.endless === 'on' && build.inverse) build.endless = true
  if (modes.arcanas === 'off') build.noArcanas = true
  return build
}

export interface StrategyModeChip {
  key: string
  label: string
  state: ModeSetting | 'set'
  detail: string
}

const MODE_NAMES: Array<{ key: keyof Pick<StrategyModes, 'hyper' | 'hurry' | 'arcanas' | 'inverse' | 'endless' | 'limitBreak'>; name: string; detail: string }> = [
  { key: 'hyper', name: 'Hyper', detail: 'Hyper Mode: faster player and enemies, extra gold and a Luck bonus.' },
  { key: 'hurry', name: 'Hurry', detail: 'Hurry Mode: halves the time you spend in the stage.' },
  { key: 'arcanas', name: 'Arcanas', detail: 'Arcanas enabled at stage select (Arcanas off = no picks, built-in Arcanas still work).' },
  { key: 'inverse', name: 'Inverse', detail: 'Inverse Mode: the Merchant sells one extra Arcana for 20,000 gold.' },
  { key: 'endless', name: 'Endless', detail: 'Endless Mode: the run does not stop at the time limit (with Inverse, the Merchant returns every 30-minute cycle).' },
  { key: 'limitBreak', name: 'Limit Break', detail: 'Limit Break: weapons can keep gaining levels past max.' },
]

/** Human-readable chips for the run modes a strategy lists (empty when it needs no special modes). */
export function strategyModeChips(modes?: StrategyModes): StrategyModeChip[] {
  if (!modes) return []
  const chips: StrategyModeChip[] = []
  for (const { key, name, detail } of MODE_NAMES) {
    const setting = modes[key]
    if (!setting) continue
    chips.push({ key, label: `${name} ${setting === 'optional' ? 'optional' : setting.toUpperCase()}`, state: setting, detail })
  }
  if (modes.weaponLimit) {
    chips.push({ key: 'weaponLimit', label: `Max weapons ${modes.weaponLimit}`, state: 'set', detail: 'Mindbender relic maximum-weapons setting used for this run.' })
  }
  if (modes.players) {
    chips.push({ key: 'players', label: `${modes.players} players`, state: 'set', detail: 'Co-op / Party Mode party size.' })
  }
  return chips
}

const settingLabel = (setting: ModeSetting): string => (setting === 'optional' ? 'optional' : setting.toUpperCase())

/** Modes the planner's Run set-up cannot store (they do not change slots): remind the player on load. */
export function strategyOffPlannerModes(modes?: StrategyModes): string | undefined {
  if (!modes) return undefined
  const parts: string[] = []
  if (modes.hyper) parts.push(`Hyper ${settingLabel(modes.hyper)}`)
  if (modes.hurry) parts.push(`Hurry ${settingLabel(modes.hurry)}`)
  if (modes.limitBreak) parts.push(`Limit Break ${settingLabel(modes.limitBreak)}`)
  return parts.length > 0 ? `Also set in game: ${parts.join(' · ')}.` : undefined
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
