/* The rules engine: pure functions that turn a BuildState into everything the UI shows.
 *
 * Core ideas
 *  - The build only stores what the player picked: character, base weapons, passives, arcanas, stage.
 *  - Everything the player gets for free is derived: starting items, hidden weapons, stage
 *    pickups + hidden stage relics, and the results of completed recipes.
 *  - A recipe is "ready" when all its ingredient weapons and passives are available and its
 *    optional character requirement matches. Results feed back into the pool, so chains such
 *    as Whip -> Bloody Tear -> Fuwalafuwaloo resolve without special cases.
 *  - Ready unions merge their ingredient weapons into the first ingredient's slot and free the rest.
 */
import type { BuildState, Item, Recipe } from './types'
import type { DatasetIndex } from './dataset'

export const WEAPON_SLOTS = 6
export const PASSIVE_SLOTS = 6
export const ARCANA_SLOTS = 3

/** Characters that change the slot budget. */
const CHARACTER_ARCANA_SLOTS: Record<string, number> = { sigma: 5, avatar: 4 }
const CHARACTER_PASSIVE_SLOTS: Record<string, number> = { perkeo: 100 }
/** darkana6 = VI - Moonlight Bolero: every dark chest can raise the Arcana limit, so the planner stops capping. */
const UNLIMITED_ARCANA_DARKANA = 'darkana6'

export type AvailabilitySource = 'slot' | 'character' | 'stage' | 'derived'

export interface Availability {
  source: AvailabilitySource
  /** For derived items: the recipe result id that produced it. */
  via?: string
}

export interface IngredientView {
  itemId: string
  role: 'weapon' | 'passive'
  present: boolean
  maxLevel: boolean
  source?: AvailabilitySource
}

export interface CompletionPlan {
  possible: boolean
  addWeapons: string[]
  addPassives: string[]
  reason?: string
}

export interface RecipeStatus {
  recipe: Recipe
  ingredients: IngredientView[]
  presentCount: number
  missingTotal: number
  /** 'ready' = all ingredients available; 'partial' = something is there but not everything. */
  status: 'ready' | 'partial' | 'idle'
  /** Set when the recipe needs a specific character that is not in the build. */
  needsCharacter?: string
  plan: CompletionPlan
}

export interface WeaponSlotView {
  baseId: string
  /** [base, ...evolved forms in order] */
  chain: string[]
  /** Last form if the weapon has evolved, else null. */
  resultId: string | null
  fixed: boolean
  /** Base weapon ids merged into this slot's recipe (union ingredients, excluding the base). */
  mergedFrom: string[]
}

export interface PassiveSlotView {
  id: string
  fixed: boolean
}

export interface ArcanaSlotView {
  id: string
  fixed: boolean
}

export interface ArcanaBoostView {
  arcanaId: string
  boostedIds: string[]
}

export interface Insight {
  tone: 'info' | 'good' | 'warn'
  text: string
  itemIds?: string[]
}

export interface Evaluation {
  build: BuildState
  character?: Item
  stage?: Item
  /** Everything the build owns or can take for free, with where it comes from. */
  available: Map<string, Availability>
  ready: RecipeStatus[]
  /** Partial recipes where at least one weapon ingredient is available. */
  nextSteps: RecipeStatus[]
  /** Partial recipes touched only through picked passives (passive coverage). */
  passiveLinks: RecipeStatus[]
  /** Result id → status for every recipe in the dataset. */
  statusByResult: Map<string, RecipeStatus>
  readyIds: Set<string>
  weaponSlots: WeaponSlotView[]
  passiveSlots: PassiveSlotView[]
  arcanaSlots: ArcanaSlotView[]
  /** Weapons/passives that are fixed by the character and sit in normal slots. */
  fixedWeaponIds: string[]
  fixedPassiveIds: string[]
  fixedArcanaIds: string[]
  /** Picked passives that don't use a slot (gift passives such as Amimic). */
  freePassiveIds: string[]
  maxWeaponSlots: number
  maxPassiveSlots: number
  maxArcanas: number
  usedWeaponSlots: number
  freeWeaponSlots: number
  usedPassiveSlots: number
  freePassiveSlots: number
  usedArcanas: number
  freeArcanas: number
  /** Weapons merged away by ready unions: base weapon id → union result id. */
  mergedWeapons: Map<string, { into: string; anchorBaseId: string }>
  stagePickups: Item[]
  arcanaBoosts: ArcanaBoostView[]
  insights: Insight[]
}

/** How an item name should be displayed inside a recipe sentence. */
export function itemName(index: DatasetIndex, id: string): string {
  return index.byId.get(id)?.name ?? id
}

/** "Whip + Hollow Heart → Bloody Tear" */
export function describeRecipe(index: DatasetIndex, recipe: Recipe): string {
  const left = [...recipe.weapons, ...recipe.passives].map((id) => itemName(index, id)).join(' + ')
  return `${left} → ${itemName(index, recipe.resultId)}`
}

function uniqueValid(index: DatasetIndex, ids: string[] | undefined, kind: Item['kind']): string[] {
  const out: string[] = []
  for (const id of ids ?? []) {
    const item = index.byId.get(id)
    if (item && item.kind === kind && !out.includes(id)) out.push(id)
  }
  return out
}

export function evaluate(index: DatasetIndex, build: BuildState): Evaluation {
  const { byId, recipes } = index

  const character = build.characterId ? byId.get(build.characterId) : undefined
  const stage = build.stageId ? byId.get(build.stageId) : undefined

  const starts = character?.starts ?? []
  const freeItems = character?.freeItems ?? []

  const fixedWeaponIds = uniqueValid(index, starts, 'weapon')
  const fixedPassiveIds = uniqueValid(index, starts, 'passive')
  const fixedArcanaIds = [...new Set([...starts, ...freeItems].filter((id) => byId.get(id)?.kind === 'arcana'))]

  const pickedWeapons = uniqueValid(index, build.weapons, 'weapon').filter((id) => !fixedWeaponIds.includes(id))
  const pickedPassives = uniqueValid(index, build.passives, 'passive').filter((id) => !fixedPassiveIds.includes(id))
  /* Gift passives (Amimic family) never occupy a slot. */
  const slottedPassives = pickedPassives.filter((id) => !byId.get(id)?.noSlot)
  const pickedFreePassives = pickedPassives.filter((id) => Boolean(byId.get(id)?.noSlot))
  /* Character-granted gift passives (Cannone Ladonna's Amimic Apollo) are free extras too. */
  const characterFreePassives = freeItems.filter((id) => byId.get(id)?.kind === 'passive')
  const freePassiveIds = [...new Set([...characterFreePassives, ...pickedFreePassives])]
  const pickedArcanas = uniqueValid(index, build.arcanas, 'arcana').filter((id) => !fixedArcanaIds.includes(id))

  /* ---------- what the build can use ---------- */

  const available = new Map<string, Availability>()
  const addAvailable = (ids: string[], source: AvailabilitySource) => {
    for (const id of ids) if (!available.has(id)) available.set(id, { source })
  }
  addAvailable(pickedWeapons, 'slot')
  addAvailable(slottedPassives, 'slot')
  addAvailable(pickedFreePassives, 'slot')
  addAvailable(starts, 'character')
  addAvailable(freeItems, 'character')
  addAvailable(stage?.pickups ?? [], 'stage')

  const stagePickups = (stage?.pickups ?? []).map((id) => byId.get(id)).filter((it): it is Item => Boolean(it))

  /* ---------- resolve recipes to a fixpoint (chains, unions of evolved weapons, …) ---------- */

  const readyRecipes: Recipe[] = []
  const readyIds = new Set<string>()
  for (let pass = 0; pass < 8; pass++) {
    let changed = false
    for (const recipe of recipes) {
      if (readyIds.has(recipe.resultId)) continue
      if (recipe.characterId && recipe.characterId !== build.characterId) continue
      if (!recipe.weapons.every((id) => available.has(id))) continue
      if (!recipe.passives.every((id) => available.has(id))) continue
      readyIds.add(recipe.resultId)
      readyRecipes.push(recipe)
      if (!available.has(recipe.resultId)) available.set(recipe.resultId, { source: 'derived', via: recipe.resultId })
      changed = true
    }
    if (!changed) break
  }

  /* ---------- weapon chains and slots ---------- */

  const readyConsuming = readyRecipes.filter((r) => r.kind !== 'gift')
  const consumerOf = (itemId: string) => readyConsuming.find((r) => r.weapons.includes(itemId))

  const allBases = [...fixedWeaponIds, ...pickedWeapons.filter((id) => !fixedWeaponIds.includes(id))]
  const chains = new Map<string, string[]>()
  for (const base of allBases) {
    const chain = [base]
    let cursor = base
    for (let guard = 0; guard < 12; guard++) {
      const recipe = consumerOf(cursor)
      if (!recipe || chain.includes(recipe.resultId)) break
      chain.push(recipe.resultId)
      cursor = recipe.resultId
    }
    chains.set(base, chain)
  }
  const chainOwner = (itemId: string): string | undefined => {
    for (const [base, chain] of chains) if (chain.includes(itemId)) return base
    return undefined
  }

  /* Unions merge their ingredients into the first ingredient's base slot. */
  const mergedWeapons = new Map<string, { into: string; anchorBaseId: string }>()
  const mergedByResult = new Map<string, string[]>()
  const readyUnions = readyRecipes.filter((r) => r.kind === 'union')
  for (const recipe of readyUnions) {
    const owners = recipe.weapons.map((id) => chainOwner(id))
    /* Keep a character's locked weapon slot visible: prefer a fixed base as the anchor. */
    const anchor = owners.find((owner) => owner && fixedWeaponIds.includes(owner)) ?? owners[0]
    if (!anchor) continue
    for (const base of owners) {
      if (!base || base === anchor || mergedWeapons.has(base)) continue
      mergedWeapons.set(base, { into: recipe.resultId, anchorBaseId: anchor })
      const list = mergedByResult.get(recipe.resultId) ?? []
      list.push(base)
      mergedByResult.set(recipe.resultId, list)
    }
  }

  const weaponSlots: WeaponSlotView[] = allBases
    .filter((base) => !mergedWeapons.has(base))
    .map((base) => {
      const chain = chains.get(base) ?? [base]
      const resultId = chain.length > 1 ? chain[chain.length - 1] : null
      const mergedFrom: string[] = []
      if (resultId) {
        /* Weapons that were merged into the union that ends this chain. */
        for (const [unionId, mergedBases] of mergedByResult) {
          if (chain.includes(unionId)) mergedFrom.push(...mergedBases)
        }
      }
      return { baseId: base, chain, resultId, fixed: fixedWeaponIds.includes(base), mergedFrom }
    })

  const usedWeaponSlots = weaponSlots.length
  const freeWeaponSlots = Math.max(0, WEAPON_SLOTS - usedWeaponSlots)

  /* ---------- passives ---------- */

  const passiveSlotIds = [...fixedPassiveIds, ...slottedPassives]
  let maxPassiveSlots = CHARACTER_PASSIVE_SLOTS[character?.id ?? ''] ?? PASSIVE_SLOTS
  /* Amimic Valkyrie carries up to three extra passive slots once enough gold has been collected. */
  if (available.has('amimicvalkyrie')) maxPassiveSlots += 3
  const usedPassiveSlots = passiveSlotIds.length
  const freePassiveSlots = Math.max(0, maxPassiveSlots - usedPassiveSlots)
  const passiveSlots: PassiveSlotView[] = passiveSlotIds.map((id) => ({
    id,
    fixed: fixedPassiveIds.includes(id),
  }))

  /* ---------- arcanas ---------- */

  const arcanaIds = [...fixedArcanaIds, ...pickedArcanas]
  let maxArcanas = CHARACTER_ARCANA_SLOTS[character?.id ?? ''] ?? ARCANA_SLOTS
  if (arcanaIds.includes(UNLIMITED_ARCANA_DARKANA)) maxArcanas = 99
  const usedArcanas = arcanaIds.length
  const freeArcanas = Math.max(0, maxArcanas - usedArcanas)
  const arcanaSlots: ArcanaSlotView[] = arcanaIds.map((id) => ({ id, fixed: fixedArcanaIds.includes(id) }))

  const arcanaBoosts: ArcanaBoostView[] = arcanaIds
    .map((arcanaId) => ({
      arcanaId,
      boostedIds: (byId.get(arcanaId)?.boosts ?? []).filter((id) => available.has(id)),
    }))
    .filter((entry) => entry.boostedIds.length > 0)

  /* ---------- per-recipe status ---------- */

  const statusByResult = new Map<string, RecipeStatus>()
  const nextSteps: RecipeStatus[] = []
  const passiveLinks: RecipeStatus[] = []
  const maxLevelSet = (recipe: Recipe) => new Set(recipe.maxLevelPassives)

  const recipeOrder = new Map<string, number>()
  recipes.forEach((r, i) => recipeOrder.set(r.resultId, i))

  for (const recipe of recipes) {
    const maxSet = maxLevelSet(recipe)
    const ingredients: IngredientView[] = [
      ...recipe.weapons.map<IngredientView>((itemId) => ({
        itemId,
        role: 'weapon',
        present: available.has(itemId),
        maxLevel: false,
        source: available.get(itemId)?.source,
      })),
      ...recipe.passives.map<IngredientView>((itemId) => ({
        itemId,
        role: 'passive',
        present: available.has(itemId),
        maxLevel: maxSet.has(itemId),
        source: available.get(itemId)?.source,
      })),
    ]
    const presentCount = ingredients.filter((i) => i.present).length
    const missing = ingredients.filter((i) => !i.present)
    const needsCharacter = recipe.characterId && recipe.characterId !== build.characterId ? recipe.characterId : undefined
    const isReady = readyIds.has(recipe.resultId)
    const status: RecipeStatus['status'] = isReady ? 'ready' : presentCount > 0 ? 'partial' : 'idle'

    const missingWeapons = missing.filter((i) => i.role === 'weapon').map((i) => i.itemId)
    const missingPassives = missing.filter((i) => i.role === 'passive').map((i) => i.itemId)

    /* Plans are computed even for idle recipes so that clicking a result tile can add its
       whole ingredient tree from scratch; "next steps" still only lists touched recipes. */
    const plan: CompletionPlan = isReady
      ? { possible: false, addWeapons: [], addPassives: [], reason: 'Already complete' }
      : needsCharacter
        ? { possible: false, addWeapons: [], addPassives: [], reason: `Requires ${byId.get(needsCharacter)?.name ?? needsCharacter}` }
        : planCompletion(index, recipe, available, missingWeapons, missingPassives, freeWeaponSlots, freePassiveSlots, build.characterId)

    const view: RecipeStatus = {
      recipe,
      ingredients,
      presentCount,
      missingTotal: missing.length,
      status,
      needsCharacter,
      plan,
    }
    statusByResult.set(recipe.resultId, view)

    if (status !== 'partial') continue
    if (needsCharacter) continue // shown via the recipe's own tooltip; nothing to suggest until the character matches

    const hasPresentWeapon = recipe.weapons.some((id) => available.has(id))
    if (hasPresentWeapon) {
      nextSteps.push(view)
    } else {
      /* Passive coverage: only count passives that were actually picked (or are fixed by the
         character), never ones that merely lie around on the chosen stage. */
      const pickedTouch = recipe.passives.some((id) => {
        const source = available.get(id)?.source
        return source === 'slot' || source === 'character' || source === 'derived'
      })
      if (pickedTouch) passiveLinks.push(view)
    }
  }

  const byRecipeOrder = (a: RecipeStatus, b: RecipeStatus) =>
    (recipeOrder.get(a.recipe.resultId) ?? 0) - (recipeOrder.get(b.recipe.resultId) ?? 0)

  nextSteps.sort((a, b) => {
    const possA = a.plan.possible ? 0 : 1
    const possB = b.plan.possible ? 0 : 1
    return possA - possB || a.missingTotal - b.missingTotal || b.presentCount - a.presentCount || byRecipeOrder(a, b)
  })
  passiveLinks.sort((a, b) => a.missingTotal - b.missingTotal || b.presentCount - a.presentCount || byRecipeOrder(a, b))

  const ready = readyRecipes
    .map((r) => statusByResult.get(r.resultId))
    .filter((s): s is RecipeStatus => Boolean(s))
    .sort(byRecipeOrder)

  /* ---------- insights ---------- */

  const insights: Insight[] = []

  for (const recipe of readyUnions) {
    const merged = mergedByResult.get(recipe.resultId) ?? []
    if (merged.length > 0) {
      const result = byId.get(recipe.resultId)
      insights.push({
        tone: 'good',
        text: `${result?.name ?? recipe.resultId} merges ${merged.length + 1} weapons into one slot — +${merged.length} free weapon slot${merged.length > 1 ? 's' : ''}.`,
        itemIds: [recipe.resultId, ...merged],
      })
    }
  }

  for (const view of ready) {
    if (view.recipe.kind === 'gift') {
      const result = byId.get(view.recipe.resultId)
      insights.push({
        tone: 'good',
        text: `${result?.name ?? view.recipe.resultId} is a gift: it is added without consuming ${itemName(index, view.recipe.weapons[0] ?? '')}.`,
        itemIds: [view.recipe.resultId, ...view.recipe.weapons],
      })
    }
  }

  /* Stage-sourced ingredients that complete recipes. */
  const stageNotes = new Set<string>()
  for (const view of ready) {
    for (const ingredient of view.ingredients) {
      if (ingredient.source !== 'stage') continue
      const key = ingredient.itemId
      if (stageNotes.has(key)) continue
      stageNotes.add(key)
      const result = byId.get(view.recipe.resultId)
      insights.push({
        tone: 'info',
        text: `${itemName(index, key)} is a free pickup in ${stage?.name ?? 'this stage'} — it completes ${result?.name ?? view.recipe.resultId}.`,
        itemIds: [key, view.recipe.resultId],
      })
    }
  }

  if (freePassiveSlots === 0 && nextSteps.some((s) => s.plan.addPassives.length > 0)) {
    insights.push({
      tone: 'warn',
      text: `All ${maxPassiveSlots} passive slots are full — completing another recipe needs a free slot.`,
    })
  }
  if (freeWeaponSlots === 0) {
    insights.push({
      tone: 'info',
      text: 'All 6 weapon slots are in use.',
    })
  }

  return {
    build,
    character,
    stage,
    available,
    ready,
    nextSteps,
    passiveLinks,
    statusByResult,
    readyIds,
    weaponSlots,
    passiveSlots,
    arcanaSlots,
    fixedWeaponIds,
    fixedPassiveIds,
    fixedArcanaIds,
    freePassiveIds,
    maxWeaponSlots: WEAPON_SLOTS,
    maxPassiveSlots,
    maxArcanas,
    usedWeaponSlots,
    freeWeaponSlots,
    usedPassiveSlots,
    freePassiveSlots,
    usedArcanas,
    freeArcanas,
    mergedWeapons,
    stagePickups,
    arcanaBoosts,
    insights,
  }
}

/**
 * Works out which base items must be added to complete `recipe`, following any missing
 * derived ingredients (e.g. Fuwalafuwaloo needs Vento Sacro + Bloody Tear, and Bloody Tear
 * itself needs Whip + Hollow Heart). Returns whether the additions fit into the free slots.
 */
function planCompletion(
  index: DatasetIndex,
  recipe: Recipe,
  available: Map<string, Availability>,
  missingWeapons: string[],
  missingPassives: string[],
  freeWeaponSlots: number,
  freePassiveSlots: number,
  characterId: string | undefined,
): CompletionPlan {
  const { byId, recipeByResult } = index
  const addWeapons: string[] = []
  const addPassives: string[] = []
  const seen = new Set<string>()
  let reason: string | undefined

  if (recipe.characterId && recipe.characterId !== characterId) {
    const characterItem = byId.get(recipe.characterId)
    reason = `Requires ${characterItem?.name ?? recipe.characterId}`
  }

  const addMissing = (itemId: string): void => {
    if (available.has(itemId) || seen.has(itemId) || reason) return
    seen.add(itemId)
    const item = byId.get(itemId)
    if (!item) {
      reason = 'Unknown ingredient'
      return
    }
    if (item.kind === 'weapon') {
      addWeapons.push(itemId)
      return
    }
    if (item.kind === 'passive') {
      addPassives.push(itemId)
      return
    }
    const sub = recipeByResult.get(itemId)
    if (!sub) {
      reason = `${item.name} can't be added directly`
      return
    }
    if (sub.characterId && sub.characterId !== characterId) {
      const characterItem = byId.get(sub.characterId)
      reason = `Requires ${characterItem?.name ?? sub.characterId}`
      return
    }
    for (const id of sub.weapons) addMissing(id)
    for (const id of sub.passives) addMissing(id)
  }

  for (const id of missingWeapons) addMissing(id)
  for (const id of missingPassives) addMissing(id)

  if (!reason && addWeapons.length > freeWeaponSlots) {
    reason = `Needs ${addWeapons.length} free weapon slot${addWeapons.length > 1 ? 's' : ''} — ${freeWeaponSlots} left`
  }
  if (!reason && addPassives.length > freePassiveSlots) {
    reason = `Needs ${addPassives.length} free passive slot${addPassives.length > 1 ? 's' : ''} — ${freePassiveSlots} left`
  }

  return { possible: !reason, addWeapons, addPassives, reason }
}

/* ---------- small helpers used by the UI ---------- */

export type RecipeRelation = 'ready' | 'partial' | 'idle'

export function recipeGlyph(kind: Recipe['kind']): string {
  switch (kind) {
    case 'union':
      return 'Union'
    case 'gift':
      return 'Gift'
    case 'morph':
      return 'Morph'
    default:
      return 'Evolution'
  }
}
