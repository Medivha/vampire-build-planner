/* URL-hash encoding for shareable builds + sanitising untrusted build data.
 * Format:  #c=<character>&w=<weapon,weapon>&p=<passive,passive>&a=<arcana,arcana>&s=<stage>
 */
import type { BuildState, DlcId } from './types'
import type { DatasetIndex } from './dataset'
import { evaluate } from './engine'

export function encodeBuild(build: BuildState): string {
  const params = new URLSearchParams()
  if (build.characterId) params.set('c', build.characterId)
  if (build.weapons.length) params.set('w', build.weapons.join(','))
  if (build.passives.length) params.set('p', build.passives.join(','))
  if (build.arcanas.length) params.set('a', build.arcanas.join(','))
  if (build.stageId) params.set('s', build.stageId)
  if (build.players && build.players > 1) params.set('pl', String(build.players))
  if (build.inverse) params.set('inv', '1')
  if (build.endless) params.set('end', '1')
  if (build.noArcanas) params.set('na', '1')
  if (build.weaponLimit && build.weaponLimit < 6) params.set('wl', String(build.weaponLimit))
  return params.toString()
}

/** Drops ids the dataset does not know and duplicate picks. Accepts partial / foreign data. */
export function sanitizeBuild(index: DatasetIndex, raw: unknown): BuildState {
  const out: BuildState = { weapons: [], passives: [], arcanas: [] }
  if (!raw || typeof raw !== 'object') return out
  const data = raw as Record<string, unknown>
  const { byId } = index

  const asIds = (value: unknown): string[] => {
    if (Array.isArray(value)) return value.filter((v): v is string => typeof v === 'string')
    if (typeof value === 'string') return value.split(',').map((s) => s.trim()).filter(Boolean)
    return []
  }
  const kindOf = (id: string) => byId.get(id)?.kind

  if (typeof data.characterId === 'string' && kindOf(data.characterId) === 'character') out.characterId = data.characterId
  if (typeof data.stageId === 'string' && kindOf(data.stageId) === 'stage') out.stageId = data.stageId

  const fixedWeapons = out.characterId ? (byId.get(out.characterId)?.starts ?? []) : []
  for (const id of asIds(data.weapons)) {
    if (kindOf(id) !== 'weapon' || out.weapons.includes(id) || fixedWeapons.includes(id)) continue
    out.weapons.push(id)
  }
  for (const id of asIds(data.passives)) {
    if (kindOf(id) !== 'passive' || out.passives.includes(id) || fixedWeapons.includes(id)) continue
    out.passives.push(id)
  }
  for (const id of asIds(data.arcanas)) {
    if (kindOf(id) !== 'arcana' || out.arcanas.includes(id)) continue
    out.arcanas.push(id)
  }
  /* Run options: party size (co-op), Inverse / Endless Mode, Arcanas toggle and the Mindbender cap. */
  const players = Number(data.players)
  if (players === 2 || players === 3 || players === 4) out.players = players
  if (data.inverse === true || data.inverse === '1' || data.inverse === 'true') out.inverse = true
  if (out.inverse && (data.endless === true || data.endless === '1' || data.endless === 'true')) out.endless = true
  if (data.noArcanas === true || data.noArcanas === '1' || data.noArcanas === 'true') out.noArcanas = true
  const weaponLimit = Number(data.weaponLimit)
  if (Number.isInteger(weaponLimit) && weaponLimit >= 1 && weaponLimit <= 5) out.weaponLimit = weaponLimit
  return out
}

export function decodeBuild(index: DatasetIndex, hash: string): BuildState | null {
  const text = hash.replace(/^#/, '')
  if (!text) return null
  const params = new URLSearchParams(text)
  if (!['c', 'w', 'p', 'a', 's', 'pl', 'inv', 'end', 'na', 'wl'].some((key) => params.has(key))) return null
  return sanitizeBuild(index, {
    characterId: params.get('c') ?? undefined,
    stageId: params.get('s') ?? undefined,
    weapons: params.get('w') ?? '',
    passives: params.get('p') ?? '',
    arcanas: params.get('a') ?? '',
    players: params.get('pl') ?? undefined,
    inverse: params.get('inv') ?? undefined,
    endless: params.get('end') ?? undefined,
    noArcanas: params.get('na') ?? undefined,
    weaponLimit: params.get('wl') ?? undefined,
  })
}

export function buildShareUrl(build: BuildState): string {
  const { origin, pathname, search } = window.location
  return `${origin}${pathname}${search}#${encodeBuild(build)}`
}

export function buildHasContent(build: BuildState): boolean {
  return Boolean(
    build.characterId ||
      build.stageId ||
      build.weapons.length ||
      build.passives.length ||
      build.arcanas.length ||
      (build.players && build.players > 1) ||
      build.inverse ||
      build.endless ||
      build.noArcanas ||
      build.weaponLimit,
  )
}

/** Every DLC a build draws from (ignores the free base game). */
export function buildDlcs(index: DatasetIndex, build: BuildState): DlcId[] {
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

export function defaultBuildName(index: DatasetIndex, build: BuildState): string {
  const character = build.characterId ? index.byId.get(build.characterId)?.name : undefined
  const ready = evaluateReadyNames(index, build)
  const parts: string[] = []
  if (character) parts.push(character)
  if (ready.length > 0) parts.push(ready.slice(0, 2).join(' + '))
  else if (build.weapons.length > 0) parts.push(index.byId.get(build.weapons[0])?.name ?? 'Build')
  else if (build.arcanas.length > 0) parts.push(index.byId.get(build.arcanas[0])?.name ?? 'Build')
  else parts.push('Build')
  return parts.join(' · ')
}

/** Names of completed evolutions/unions, used for default build names. */
function evaluateReadyNames(index: DatasetIndex, build: BuildState): string[] {
  return evaluate(index, build).ready.filter((s) => s.recipe.kind !== 'gift').map((s) => index.byId.get(s.recipe.resultId)?.name ?? s.recipe.resultId)
}
