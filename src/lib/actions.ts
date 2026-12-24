/* Pure build mutations. Every click in the UI goes through `applyBuildAction`, which keeps
 * the build inside the game's rules and explains refusals with a short notice. */
import type { BuildState } from './types'
import type { DatasetIndex } from './dataset'
import { evaluate, itemName } from './engine'
import { COOP_SLOTS } from './limits'

export type BuildAction =
  /** A tile click in the picker. Toggles picks; completes recipes when the tile is a result. */
  | { type: 'clickPicker'; id: string }
  /** The × on a build slot / stage card / character card. */
  | { type: 'removeSlot'; id: string }
  | { type: 'setCharacter'; id?: string }
  | { type: 'setStage'; id?: string }
  /** "+ Complete" on a pending recipe row. */
  | { type: 'completeRecipe'; resultId: string }
  /** Remove the base ingredients of a recipe that are removable. */
  | { type: 'removeRecipe'; resultId: string }
  | { type: 'addMany'; weapons?: string[]; passives?: string[]; arcanas?: string[] }
  /** Change the run set-up: party size (2–4 players), Inverse / Endless Mode, Arcanas toggle, Mindbender weapon cap. */
  | { type: 'setRunMode'; players?: 1 | 2 | 3 | 4; inverse?: boolean; endless?: boolean; noArcanas?: boolean; weaponLimit?: number }
  | { type: 'reset' }
  | { type: 'load'; build: BuildState }

export interface Notice {
  tone: 'info' | 'warn' | 'good'
  text: string
}

export interface ActionResult {
  build: BuildState
  notice?: Notice
}

function clone(build: BuildState): BuildState {
  return {
    characterId: build.characterId,
    stageId: build.stageId,
    weapons: [...build.weapons],
    passives: [...build.passives],
    arcanas: [...build.arcanas],
    players: build.players && build.players > 1 ? build.players : undefined,
    inverse: build.inverse || undefined,
    endless: build.endless || undefined,
    noArcanas: build.noArcanas || undefined,
    weaponLimit: build.weaponLimit && build.weaponLimit < 6 ? build.weaponLimit : undefined,
  }
}

/** Removes picks from the end of each list until the build fits its slot limits again. */
export function clampBuild(index: DatasetIndex, input: BuildState): { build: BuildState; dropped: string[] } {
  const build = clone(input)
  const dropped: string[] = []
  for (let pass = 0; pass < 12; pass++) {
    const ev = evaluate(index, build)
    if (ev.usedWeaponSlots > ev.maxWeaponSlots && build.weapons.length > 0) {
      const fixed = new Set(ev.fixedWeaponIds)
      for (let i = build.weapons.length - 1; i >= 0; i--) {
        if (!fixed.has(build.weapons[i])) {
          dropped.push(build.weapons.splice(i, 1)[0])
          break
        }
      }
      continue
    }
    if (ev.usedPassiveSlots > ev.maxPassiveSlots && build.passives.length > 0) {
      dropped.push(build.passives.pop() as string)
      continue
    }
    if (ev.usedArcanas > ev.maxArcanas && build.arcanas.length > 0) {
      const fixed = new Set(ev.fixedArcanaIds)
      let removed = false
      for (let i = build.arcanas.length - 1; i >= 0; i--) {
        if (!fixed.has(build.arcanas[i])) {
          dropped.push(build.arcanas.splice(i, 1)[0])
          removed = true
          break
        }
      }
      if (!removed) break
      continue
    }
    break
  }
  return { build, dropped }
}

function info(text: string, tone: Notice['tone'] = 'info'): Notice {
  return { text, tone }
}

export function applyBuildAction(index: DatasetIndex, current: BuildState, action: BuildAction): ActionResult {
  const { byId } = index

  switch (action.type) {
    case 'load':
      return { build: clone(action.build), notice: info('Build loaded.', 'good') }

    case 'reset':
      /* Clear the build but keep the run set-up (party size, modes, weapon cap). */
      return {
        build: {
          weapons: [],
          passives: [],
          arcanas: [],
          players: current.players,
          inverse: current.inverse,
          endless: current.endless,
          noArcanas: current.noArcanas,
          weaponLimit: current.weaponLimit,
        },
        notice: info('Build cleared.'),
      }

    case 'setRunMode': {
      const next = clone(current)
      if (action.players !== undefined) next.players = action.players > 1 ? action.players : undefined
      if (action.inverse !== undefined) {
        next.inverse = action.inverse || undefined
        if (!next.inverse) next.endless = undefined
      }
      if (action.endless !== undefined) next.endless = action.endless && next.inverse ? true : undefined
      if (action.noArcanas !== undefined) next.noArcanas = action.noArcanas || undefined
      if (action.weaponLimit !== undefined) {
        const limit = Math.floor(action.weaponLimit)
        next.weaponLimit = limit >= 1 && limit <= 5 ? limit : undefined
      }
      const { build, dropped } = clampBuild(index, next)
      const players = build.players && build.players > 1 ? build.players : 1
      const parts: string[] = [players > 1 ? `${players}-player co-op (${COOP_SLOTS[players]} weapon & passive slots each)` : 'Solo']
      if (build.weaponLimit) parts.push(`max ${build.weaponLimit} weapons`)
      if (build.inverse) parts.push(build.endless ? 'Inverse + Endless' : 'Inverse Mode')
      if (build.noArcanas) parts.push('Arcanas off')
      return {
        build,
        notice: info(`Run set-up: ${parts.join(' · ')}.${dropped.length ? ` Dropped ${dropped.length} pick(s) that no longer fit.` : ''}`, dropped.length ? 'warn' : 'good'),
      }
    }

    case 'setCharacter': {
      if (!action.id) {
        const build = clone(current)
        build.characterId = undefined
        return { build, notice: info('Character removed.') }
      }
      const character = byId.get(action.id)
      if (!character || character.kind !== 'character') return { build: current }
      const next = clone(current)
      next.characterId = character.id
      const { build, dropped } = clampBuild(index, next)
      const kit = (character.starts ?? []).map((id) => byId.get(id)?.name ?? id).join(', ')
      const text = kit
        ? `${character.name} selected — ${kit} locked in.${dropped.length ? ` Dropped ${dropped.length} pick(s) that no longer fit.` : ''}`
        : `${character.name} selected.`
      return { build, notice: info(text, 'good') }
    }

    case 'setStage': {
      const next = clone(current)
      if (!action.id) {
        next.stageId = undefined
        return { build: next, notice: info('Stage removed.') }
      }
      const stage = byId.get(action.id)
      if (!stage || stage.kind !== 'stage') return { build: current }
      next.stageId = stage.id
      const clamped = clampBuild(index, next)
      return {
        build: clamped.build,
        notice: info(
          `${stage.name} selected — its stage pickups are now counted as free.${clamped.dropped.length ? ` Dropped ${clamped.dropped.map((id) => itemName(index, id)).join(', ')}: it no longer fits this stage.` : ''}`,
          clamped.dropped.length ? 'warn' : 'good',
        ),
      }
    }

    case 'removeSlot': {
      const item = byId.get(action.id)
      if (!item) return { build: current }
      const next = clone(current)
      if (item.kind === 'character') {
        next.characterId = undefined
        return { build: next, notice: info(`${item.name} removed.`) }
      }
      if (item.kind === 'stage') {
        next.stageId = undefined
        return { build: next, notice: info(`${item.name} removed.`) }
      }
      if (item.kind === 'weapon') {
        if (next.weapons.includes(action.id)) {
          next.weapons = next.weapons.filter((id) => id !== action.id)
          return { build: next, notice: info(`${item.name} removed.`) }
        }
        const ev = evaluate(index, current)
        if (ev.fixedWeaponIds.includes(action.id)) {
          return { build: current, notice: info(`${item.name} is ${ev.character?.name ?? 'the character'}'s starting weapon — it can't be removed.`, 'warn') }
        }
        return { build: current }
      }
      if (item.kind === 'passive') {
        if (next.passives.includes(action.id)) {
          next.passives = next.passives.filter((id) => id !== action.id)
          return { build: next, notice: info(`${item.name} removed.`) }
        }
        const ev = evaluate(index, current)
        if (ev.fixedPassiveIds.includes(action.id)) {
          return { build: current, notice: info(`${item.name} comes with ${ev.character?.name ?? 'the character'} — it can't be removed.`, 'warn') }
        }
        return { build: current }
      }
      if (item.kind === 'arcana') {
        if (next.arcanas.includes(action.id)) {
          next.arcanas = next.arcanas.filter((id) => id !== action.id)
          const { build, dropped } = clampBuild(index, next)
          return { build, notice: info(dropped.length ? `${item.name} removed — ${dropped.map((id) => itemName(index, id)).join(', ')} no longer fits in the Arcana limit.` : `${item.name} removed.`) }
        }
        const ev = evaluate(index, current)
        if (ev.fixedArcanaIds.includes(action.id)) {
          return { build: current, notice: info(`${item.name} is built into ${ev.character?.name ?? 'the character'} and can't be removed.`, 'warn') }
        }
        return { build: current }
      }
      return { build: current }
    }

    case 'clickPicker': {
      const item = byId.get(action.id)
      if (!item) return { build: current }
      const ev = evaluate(index, current)

      if (item.kind === 'character') {
        if (current.characterId === item.id) return { build: current, notice: info(`${item.name} is already selected.`) }
        return applyBuildAction(index, current, { type: 'setCharacter', id: item.id })
      }
      if (item.kind === 'stage') {
        if (current.stageId === item.id) return { build: current, notice: info(`${item.name} is already selected.`) }
        return applyBuildAction(index, current, { type: 'setStage', id: item.id })
      }
      if (item.kind === 'weapon') {
        if (ev.fixedWeaponIds.includes(item.id)) {
          return { build: current, notice: info(`${item.name} is already locked in as ${ev.character?.name ?? 'the character'}'s starting weapon.`) }
        }
        const next = clone(current)
        if (next.weapons.includes(item.id)) {
          next.weapons = next.weapons.filter((id) => id !== item.id)
          return { build: next, notice: info(`${item.name} removed.`) }
        }
        if (ev.freeWeaponSlots <= 0) {
          return { build: current, notice: info(`All ${ev.maxWeaponSlots} weapon slots are in use — remove a weapon first.`, 'warn') }
        }
        next.weapons.push(item.id)
        return { build: next, notice: info(`${item.name} added to weapon slot ${ev.usedWeaponSlots + 1}.`, 'good') }
      }
      if (item.kind === 'passive') {
        if (ev.fixedPassiveIds.includes(item.id)) {
          return { build: current, notice: info(`${item.name} already comes with ${ev.character?.name ?? 'the character'}.`) }
        }
        const next = clone(current)
        if (next.passives.includes(item.id)) {
          next.passives = next.passives.filter((id) => id !== item.id)
          return { build: next, notice: info(`${item.name} removed.`) }
        }
        if (ev.freePassiveSlots <= 0 && !item.noSlot) {
          return { build: current, notice: info(`All ${ev.maxPassiveSlots} passive slots are in use — remove a passive first.`, 'warn') }
        }
        next.passives.push(item.id)
        return { build: next, notice: info(`${item.name} added to passive slot ${ev.usedPassiveSlots + 1}.`, 'good') }
      }
      if (item.kind === 'arcana') {
        if (ev.fixedArcanaIds.includes(item.id)) {
          return { build: current, notice: info(`${item.name} is already built into ${ev.character?.name ?? 'the character'}.`) }
        }
        const next = clone(current)
        if (next.arcanas.includes(item.id)) {
          next.arcanas = next.arcanas.filter((id) => id !== item.id)
          const { build, dropped } = clampBuild(index, next)
          return { build, notice: info(dropped.length ? `${item.name} removed — ${dropped.map((id) => itemName(index, id)).join(', ')} no longer fits in the Arcana limit.` : `${item.name} removed.`) }
        }
        if (ev.freeArcanas <= 0) {
          if (ev.maxArcanas <= 0) {
            return { build: current, notice: info('Arcanas are disabled here — pick another stage to choose Arcana cards.', 'warn') }
          }
          const limit = ev.maxArcanas >= 99 ? 'Arcana limit reached' : `All ${ev.maxArcanas} Arcana pick${ev.maxArcanas > 1 ? 's are' : ' is'} in use`
          return { build: current, notice: info(`${limit} — remove one first. (Inverse Mode adds a pick; VI - Moonlight Bolero removes the cap.)`, 'warn') }
        }
        next.arcanas.push(item.id)
        return { build: next, notice: info(`${item.name} added.`, 'good') }
      }
      if (item.kind === 'evolution' || item.kind === 'union' || item.kind === 'gift' || item.kind === 'morph') {
        const status = ev.statusByResult.get(item.id)
        if (!status) return { build: current }
        if (status.status === 'ready') return { build: current, notice: info(`${item.name} is already complete.`, 'good') }
        if (status.needsCharacter) {
          return { build: current, notice: info(`${item.name} requires ${itemName(index, status.needsCharacter)} as your character.`, 'warn') }
        }
        if (!status.plan.possible) {
          return { build: current, notice: info(`Can't add ${item.name} yet: ${status.plan.reason ?? 'requirements not met'}.`, 'warn') }
        }
        return addWithLabel(index, current, status.plan.addWeapons, status.plan.addPassives, [], item.name)
      }
      return { build: current }
    }

    case 'completeRecipe': {
      const ev = evaluate(index, current)
      const status = ev.statusByResult.get(action.resultId)
      const item = byId.get(action.resultId)
      if (!status || !item) return { build: current }
      if (status.status === 'ready') return { build: current, notice: info(`${item.name} is already complete.`, 'good') }
      if (status.needsCharacter) return { build: current, notice: info(`${item.name} requires ${itemName(index, status.needsCharacter)}.`, 'warn') }
      if (!status.plan.possible) return { build: current, notice: info(`Can't complete ${item.name}: ${status.plan.reason ?? 'requirements not met'}.`, 'warn') }
      return addWithLabel(index, current, status.plan.addWeapons, status.plan.addPassives, [], item.name)
    }

    case 'removeRecipe': {
      const next = clone(current)
      const recipe = index.recipeByResult.get(action.resultId)
      if (!recipe) return { build: current }
      const removable = new Set<string>([...recipe.weapons, ...recipe.passives])
      const ev = evaluate(index, current)
      const fixed = new Set<string>([...ev.fixedWeaponIds, ...ev.fixedPassiveIds])
      const before = next.weapons.length + next.passives.length
      next.weapons = next.weapons.filter((id) => !removable.has(id) || fixed.has(id))
      next.passives = next.passives.filter((id) => !removable.has(id) || fixed.has(id))
      if (next.weapons.length + next.passives.length === before) {
        return { build: current, notice: info('Nothing removable — those ingredients are locked or come from the character/stage.') }
      }
      return { build: next, notice: info(`Ingredients of ${itemName(index, action.resultId)} removed.`) }
    }

    case 'addMany': {
      return addWithLabel(index, current, action.weapons ?? [], action.passives ?? [], action.arcanas ?? [], undefined)
    }
  }
  return { build: current }
}

/** Shared by "+ Complete" and result-tile clicks: adds items in order and reports what happened. */
function addWithLabel(
  index: DatasetIndex,
  current: BuildState,
  weapons: string[],
  passives: string[],
  arcanas: string[],
  label: string | undefined,
): ActionResult {
  const next = clone(current)
  const added: string[] = []
  const skipped: string[] = []
  const { byId } = index

  /* Weapons first so unions formed by the batch free slots before anything else needs one.
     A batch may briefly draft more than six bases when the extra weapons merge into ready
     unions — the real limit is the number of slots occupied afterwards. */
  for (const id of weapons) {
    const item = byId.get(id)
    if (!item || item.kind !== 'weapon') continue
    if (next.weapons.includes(id)) continue
    const ev = evaluate(index, next)
    if (ev.fixedWeaponIds.includes(id)) continue
    if (ev.freeWeaponSlots <= 0) {
      const after = evaluate(index, { ...next, weapons: [...next.weapons, id] })
      if (after.usedWeaponSlots > after.maxWeaponSlots) {
        skipped.push(item.name)
        continue
      }
    }
    next.weapons.push(id)
    added.push(item.name)
  }
  for (const id of passives) {
    const item = byId.get(id)
    if (!item || item.kind !== 'passive') continue
    if (next.passives.includes(id)) continue
    const ev = evaluate(index, next)
    if (ev.fixedPassiveIds.includes(id)) continue
    if (ev.freePassiveSlots <= 0 && !item.noSlot) {
      skipped.push(item.name)
      continue
    }
    next.passives.push(id)
    added.push(item.name)
  }
  for (const id of arcanas) {
    const item = byId.get(id)
    if (!item || item.kind !== 'arcana') continue
    if (next.arcanas.includes(id)) continue
    const ev = evaluate(index, next)
    if (ev.fixedArcanaIds.includes(id)) continue
    if (ev.freeArcanas <= 0) {
      skipped.push(item.name)
      continue
    }
    next.arcanas.push(id)
    added.push(item.name)
  }

  if (added.length === 0 && skipped.length === 0) {
    return { build: current, notice: info('Nothing to add — those items are already in the build.') }
  }
  if (skipped.length > 0) {
    const addedPart = added.length > 0 ? `Added ${added.join(', ')}` : ''
    const skippedPart = `no room for ${skipped.join(', ')}`
    const forLabel = label && added.length > 0 ? ` for ${label}` : ''
    return {
      build: next,
      notice: info(`${addedPart}${forLabel}${addedPart ? '; ' : ''}${skippedPart}${label && addedPart ? ` (${label})` : ''}.`, 'warn'),
    }
  }
  const target = label ? ` for ${label}` : ''
  return { build: next, notice: info(`Added ${added.join(', ')}${target}.`, 'good') }
}
