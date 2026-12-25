/* Core data model shared by the dataset builder output, the engine and the UI. */

export type DlcId =
  | 'base'
  | 'moonspell'
  | 'foscari'
  | 'emergency'
  | 'operationguns'
  | 'castlevania'
  | 'emerald'
  | 'antechamber'
  | 'bloodmoon'

export interface Dlc {
  id: DlcId
  name: string
  short: string
  released: string
  /** CSS colour used for the DLC accent (dots, ribbons, badges). */
  color: string
}

/**
 * `weapon`  – a base weapon that can occupy one of the six weapon slots.
 * `evolution` / `union` / `gift` / `morph` – a recipe result. Never picked directly:
 *             clicking one in the picker adds its recipe ingredients instead.
 * `passive` – a passive item that can occupy one of the six passive slots (some also
 *             spawn on the stage for free; the stage data decides that, not the item).
 * `arcana`  – Arcana / Darkana card.
 * `character`, `stage` – as named.
 * `counterpart` – alternate-form weapons (Gemini mirrors, Candybox forms, …). Not pickable.
 */
export type ItemKind =
  | 'weapon'
  | 'evolution'
  | 'union'
  | 'gift'
  | 'morph'
  | 'passive'
  | 'arcana'
  | 'character'
  | 'stage'
  | 'counterpart'

export type RecipeKind = 'evolution' | 'union' | 'gift' | 'morph'

export interface Item {
  id: string
  /** In-game display name (characters: the short name shown in the roster, e.g. "Antonio"). */
  name: string
  /** Characters: full name shown on hover and matched by search (e.g. "Antonio Belpaese"). */
  fullName?: string
  kind: ItemKind
  dlc: DlcId
  description: string
  /** File name inside public/sprites, e.g. "whip.png". Null when no sprite is known. */
  icon: string | null
  rarity?: number
  /** Short usage hint carried over from the old dataset ("Best with: cooldown, duration."). */
  tips?: string
  /** Secret / special content. */
  special?: boolean
  /** Hidden stage item (rings & metaglios): only spawns on stages, never drafted from level-ups. */
  hidden?: boolean
  /** Passive that does not come from the ordinary level-up pool (minis, Weapon Power-Up, …). */
  extra?: boolean
  /** Passive that never occupies one of the six passive slots (gift passives such as Amimic). */
  noSlot?: boolean
  /** Arcanas: Roman numeral used in the game ("I" … "XXI", "0"). */
  arcanaNumber?: string
  isDarkana?: boolean
  /** Arcanas: item ids this arcana empowers. */
  boosts?: string[]
  /** Characters: items the character starts with inside normal slots (weapons, passives). */
  starts?: string[]
  /** Characters: items owned for free without occupying a slot (hidden weapons, starting arcana…). */
  freeItems?: string[]
  /** Characters: a single-use wildcard starter (Big Trouser's Candybox) that becomes any base weapon. */
  wildcardStarter?: string
  /** Characters: items the character spawns on the ground during a run (free pickups: available for recipes, never use slots). */
  spawned?: string[]
  /** Stages: items lying on the map / hidden relics – free pickups that do not use slots. */
  pickups?: string[]
  /** Counterparts: what this item is an alternate form of (display only). */
  counterpartOf?: string
}

export interface Recipe {
  /** Same as resultId. */
  id: string
  resultId: string
  kind: RecipeKind
  /** Ingredient weapon ids. For gifts the trigger weapon is not consumed. */
  weapons: string[]
  /** Required passive ids (may include stage relics such as ring1). */
  passives: string[]
  /** Subset of `passives` that the game requires at max level. */
  maxLevelPassives: string[]
  /** Morphs only: the character this transformation belongs to. */
  characterId?: string
  /** Extra conditions that are not a plain item (level, stage, …), shown as text. */
  conditions?: string[]
  dlc: DlcId
  /** Gifts do not remove the trigger weapon; every other kind consumes its weapons. */
  consumes: boolean
}

export interface StrategyWeapon {
  id: string
  /** e.g. "evolved from Whip + Hollow Heart" */
  note?: string
}

export interface StrategySource {
  title: string
  url: string
}

/** Stage-select / run setting as the guide states it. */
export type ModeSetting = 'on' | 'off' | 'optional'

/** Run set-up a strategy expects. Keys the planner models are applied when loading the build. */
export interface StrategyModes {
  hyper?: ModeSetting
  hurry?: ModeSetting
  arcanas?: ModeSetting
  inverse?: ModeSetting
  endless?: ModeSetting
  limitBreak?: ModeSetting
  /** Co-op / Party Mode party size. */
  players?: 2 | 3 | 4
  /** Mindbender max-weapons setting (1-6). */
  weaponLimit?: number
}

/** The single guide a strategy comes from. */
export interface StrategyGuide {
  title: string
  author?: string
  url: string
  /** Section or build name inside the guide. */
  section?: string
}

export interface Strategy {
  id: string
  title: string
  tagline: string
  category: string
  difficulty: 'beginner' | 'intermediate' | 'advanced'
  requiresDlc: DlcId[]
  characterId?: string
  stageId?: string
  /** Run modes / set-up listed by the guide. */
  modes?: StrategyModes
  weapons: StrategyWeapon[]
  passives: StrategyWeapon[]
  arcanas: string[]
  whyItWorks: string
  howToPlay: string[]
  /** Exactly one source: the guide itself. */
  guide: StrategyGuide
  /** Honest notes when the planner has to adapt the guide's list (e.g. a consumed passive). */
  plannerNotes?: string[]
}

export interface Dataset {
  meta: {
    patch: string
    patchName: string
    gameVersion: string
    generatedAt: string
    sources: string[]
  }
  dlcs: Dlc[]
  /** Character-specific Arcana pick limits (e.g. sigma: 5, nathan5: 5, chaos5: 1). */
  arcanePicks?: Record<string, number>
  items: Item[]
  recipes: Recipe[]
}

/** The user's build. Everything else is derived from this. */
export interface BuildState {
  characterId?: string
  /** Base weapons placed in weapon slots, in the order they were picked. */
  weapons: string[]
  /** Passives picked for the passive slots. */
  passives: string[]
  arcanas: string[]
  stageId?: string
  /** Party size for co-op / Party Mode: 2, 3 or 4 players (undefined or 1 = solo). */
  players?: 1 | 2 | 3 | 4
  /** Inverse Mode: the Merchant sells one extra Arcana for 20,000 gold. */
  inverse?: boolean
  /** Endless Mode: with Inverse Mode the Merchant returns each 30-minute cycle with another Arcana. */
  endless?: boolean
  /** Arcanas switched off, like the stage-select toggle (built-in Arcanas keep working). */
  noArcanas?: boolean
  /** Mindbender relic cap: maximum weapons for this run, 1–6 (undefined or 6 = default). */
  weaponLimit?: number
}

export const EMPTY_BUILD: BuildState = { weapons: [], passives: [], arcanas: [] }
