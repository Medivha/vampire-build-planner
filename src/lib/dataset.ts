/* Turns the generated dataset JSON into indexed lookups and relationship maps. */
import rawDataset from '../data/dataset.json'
import type { Dataset, Item, Recipe } from './types'

export interface DatasetIndex {
  data: Dataset
  byId: Map<string, Item>
  weapons: Item[]
  passives: Item[]
  arcanas: Item[]
  characters: Item[]
  stages: Item[]
  /** Every item that is the result of a recipe (evolution, union, gift, morph). */
  results: Item[]
  recipes: Recipe[]
  recipeByResult: Map<string, Recipe>
  /** weapon id → recipes that list it as an ingredient (including gifts). */
  consumers: Map<string, Recipe[]>
  /** id → ids worth highlighting when it is hovered (recipe partners, arcana links, …). */
  related: Map<string, Set<string>>
  /** Lower-cased, accent-free, alphanumeric-only strings used by the search box. */
  search: Map<string, string>
  gifs: Record<string, boolean>
}

export function normalizeText(value: string): string {
  return value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, ' ')
    .trim()
}

function link(map: Map<string, Set<string>>, a: string, b: string): void {
  if (a === b) return
  let set = map.get(a)
  if (!set) {
    set = new Set()
    map.set(a, set)
  }
  set.add(b)
}

export function createIndex(data: Dataset = rawDataset as unknown as Dataset, gifs: Record<string, boolean> = {}): DatasetIndex {
  const byId = new Map<string, Item>()
  for (const item of data.items) {
    if (byId.has(item.id)) throw new Error(`Duplicate item id in dataset: ${item.id}`)
    byId.set(item.id, item)
  }

  const recipeByResult = new Map<string, Recipe>()
  const consumers = new Map<string, Recipe[]>()
  const related = new Map<string, Set<string>>()

  for (const recipe of data.recipes) {
    recipeByResult.set(recipe.resultId, recipe)
    for (const weaponId of recipe.weapons) {
      const list = consumers.get(weaponId) ?? []
      list.push(recipe)
      consumers.set(weaponId, list)
    }
    const members = [...recipe.weapons, ...recipe.passives, recipe.resultId]
    for (const a of members) for (const b of members) link(related, a, b)
  }

  const arcanas: Item[] = []
  const characters: Item[] = []
  const stages: Item[] = []
  const weapons: Item[] = []
  const passives: Item[] = []
  const results: Item[] = []

  for (const item of data.items) {
    switch (item.kind) {
      case 'weapon':
        weapons.push(item)
        break
      case 'passive':
        passives.push(item)
        break
      case 'arcana':
        arcanas.push(item)
        for (const boosted of item.boosts ?? []) {
          link(related, item.id, boosted)
          link(related, boosted, item.id)
        }
        break
      case 'character': {
        characters.push(item)
        const kit = [...(item.starts ?? []), ...(item.freeItems ?? [])]
        for (const id of kit) {
          link(related, item.id, id)
          link(related, id, item.id)
        }
        break
      }
      case 'stage':
        stages.push(item)
        break
      case 'evolution':
      case 'union':
      case 'gift':
      case 'morph':
        results.push(item)
        break
      case 'counterpart':
        if (item.counterpartOf) {
          link(related, item.id, item.counterpartOf)
          link(related, item.counterpartOf, item.id)
        }
        break
    }
  }

  const search = new Map<string, string>()
  for (const item of data.items) {
    const extra = item.kind === 'arcana' && item.arcanaNumber ? ` ${item.arcanaNumber}` : ''
    search.set(item.id, normalizeText(`${item.name} ${item.fullName ?? ''}${extra}`))
  }

  return {
    data,
    byId,
    weapons,
    passives,
    arcanas,
    characters,
    stages,
    results,
    recipes: data.recipes,
    recipeByResult,
    consumers,
    related,
    search,
    gifs,
  }
}

/** Simple scored search: substring matches first, then all-token matches. */
export function searchItems(index: DatasetIndex, items: Item[], query: string): Item[] {
  const q = normalizeText(query)
  if (!q) return items
  const tokens = q.split(' ').filter(Boolean)
  const scored: Array<{ item: Item; score: number; order: number }> = []
  items.forEach((item, order) => {
    const text = index.search.get(item.id) ?? normalizeText(item.name)
    const direct = text.indexOf(q)
    if (direct === 0) scored.push({ item, score: 0, order })
    else if (direct > 0) scored.push({ item, score: 1, order })
    else if (tokens.every((t) => text.includes(t))) scored.push({ item, score: 2, order })
  })
  scored.sort((a, b) => a.score - b.score || a.order - b.order)
  return scored.map((entry) => entry.item)
}

/** Items related to `id` through completed/pending recipes, for hover highlighting. */
export function relatedIds(index: DatasetIndex, id: string): Set<string> {
  return index.related.get(id) ?? new Set()
}
