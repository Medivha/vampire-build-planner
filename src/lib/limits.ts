/* Slot & limit rules (patch 1.17).
 *
 * Every limit is a list of parts so the UI can show WHERE a number comes from, e.g.
 *   4 = Co-op · 2 players  (instead of 6)
 *   9 = Base passive slots 6 + Engineer Gino 3
 *   5 = Base Arcana picks 3 + Nathan Graves 2
 *
 * Rules encoded here come from research/mechanics.md (wiki fetched 2026-12-24):
 *  - Co-op / Party Mode: 2/3/4 players → 4/3/2 weapon AND passive slots per player (Perkeo keeps 100).
 *  - Engineer Gino: +3 passive slots (levels 2, 12, 22). Congregation: +1 per Revival owned.
 *  - Amimic Valkyrie: +3 passive slots (gated by gold). Perkeo: 100 passives.
 *  - Arcana picks: base 3; Inverse Mode +1 (Merchant, 20,000 gold); character overrides in
 *    dataset.arcanePicks (Queen Sigma 5, Nathan Graves 5 + built-in Awake, Chaos 1);
 *    VI - Moonlight Bolero lifts the cap (unlimited); Eudaimonia Machine disables Arcanas.
 * Chance-based / random sources (Arma Dio, dark chests, Survarots…) are not added to the
 * limits and are explained in notes instead.
 */

export type LimitKind = 'base' | 'character' | 'item' | 'mode' | 'stage'

export interface LimitPart {
  label: string
  value: number
  kind: LimitKind
  /** Plain-language sentence explaining this part. */
  detail: string
  itemId?: string
  /** True when this part is added on top of the current total (shows as "+3"); otherwise it sets/replaces the total. */
  add?: boolean
}

export interface LimitBreakdown {
  /** Nominal base value before any modifier. */
  base: number
  /** Effective maximum (capped at UNLIMITED_ARCANAS when unlimited). */
  total: number
  parts: LimitPart[]
  /** True when there is no practical cap (VI - Moonlight Bolero). */
  unlimited?: boolean
}

export interface Limits {
  weapons: LimitBreakdown
  passives: LimitBreakdown
  arcanas: LimitBreakdown
  /** Conditional / chance-based rules that are not turned into slot counts. */
  notes: string[]
}

export const BASE_WEAPON_SLOTS = 6
export const BASE_PASSIVE_SLOTS = 6
export const BASE_ARCANA_PICKS = 3
export const UNLIMITED_ARCANAS = 99
/** Co-op / Party Mode: players → weapon & passive slots per player. */
export const COOP_SLOTS: Record<number, number> = { 2: 4, 3: 3, 4: 2 }

/** Revival sources counted for Congregation (+1 passive slot per Revival owned). */
const REVIVAL_SOURCES: Array<{ id: string; label: string; revivals: number }> = [
  { id: 'revival', label: 'Tiragisú', revivals: 2 },
  { id: 'arcana4', label: 'IV - Awake', revivals: 3 },
  { id: 'badge', label: 'Academy Badge', revivals: 2 },
  { id: 'pearlmagatama', label: 'Pearl magatama', revivals: 2 },
]

function total(parts: LimitPart[], unlimitedCap?: number): { total: number; unlimited: boolean } {
  const sum = parts.reduce((n, part) => n + part.value, 0)
  if (unlimitedCap !== undefined && sum >= unlimitedCap) return { total: unlimitedCap, unlimited: true }
  return { total: Math.max(0, sum), unlimited: false }
}

export interface LimitInputs {
  characterId?: string
  stageId?: string
  players?: number
  inverse?: boolean
  /** Which items are owned at this point (picked, character kit, stage pickups). */
  owns: (id: string) => boolean
}

export function computeLimitsWith(input: LimitInputs): Limits {
  const players = input.players && input.players > 1 ? Math.min(4, Math.floor(input.players)) : 1
  const coopValue = players > 1 ? COOP_SLOTS[players] : undefined
  const characterId = input.characterId
  const owns = input.owns
  const notes: string[] = []

  /* ---------------- weapon slots ---------------- */
  const weaponParts: LimitPart[] = []
  if (coopValue !== undefined) {
    weaponParts.push({
      label: `Co-op · ${players} players`,
      value: coopValue,
      kind: 'mode',
      detail: `In a ${players}-player game each player has ${coopValue} weapon slots instead of 6 (2 players → 4, 3 → 3, 4 → 2).`,
    })
  } else {
    weaponParts.push({
      label: 'Base weapon slots',
      value: BASE_WEAPON_SLOTS,
      kind: 'base',
      detail: 'Six weapons from level-ups. Stage weapons, hidden character weapons and union results never use one of these slots.',
    })
  }
  const weaponsTotal = total(weaponParts)

  /* ---------------- passive slots ---------------- */
  const passiveParts: LimitPart[] = []
  if (characterId === 'perkeo') {
    passiveParts.push({
      label: 'Perkeo',
      value: 100,
      kind: 'character',
      itemId: 'perkeo',
      detail: 'Perkeo can equip up to 100 passive items — and ignores the co-op slot reduction.',
    })
  } else if (coopValue !== undefined) {
    passiveParts.push({
      label: `Co-op · ${players} players`,
      value: coopValue,
      kind: 'mode',
      detail: `In a ${players}-player game each player has ${coopValue} passive slots instead of 6.`,
    })
  } else {
    passiveParts.push({
      label: 'Base passive slots',
      value: BASE_PASSIVE_SLOTS,
      kind: 'base',
      detail: 'Six passives from level-ups. Stage pickups and gift passives (marked “no slot”) never use one of these slots.',
    })
  }
  if (owns('amimicvalkyrie')) {
    passiveParts.push({
      label: 'Amimic Valkyrie',
      value: 3,
      kind: 'item',
      itemId: 'amimicvalkyrie', add: true,
      detail: 'Carries up to 3 extra passive slots: +1 from level 1, +1 at 100 gold and +1 at 1,000 gold collected.',
    })
  }
  if (characterId === 'engineer') {
    passiveParts.push({
      label: 'Engineer Gino',
      value: 3,
      kind: 'character',
      itemId: 'engineer', add: true,
      detail: 'Picks an extra passive at levels 2, 12 and 22 — even when the passive bar is already full.',
    })
  }
  if (characterId === 'congregation') {
    const sources = REVIVAL_SOURCES.filter((source) => owns(source.id))
    const revivals = sources.reduce((n, source) => n + source.revivals, 0)
    if (revivals > 0) {
      passiveParts.push({
        label: 'Congregation',
        value: revivals,
        kind: 'character',
        itemId: 'congregation', add: true,
        detail: `+1 passive slot per Revival you own: ${sources.map((source) => `${source.label} +${source.revivals}`).join(', ')}.`,
      })
    }
  }
  const passiveTotal = total(passiveParts)

  /* ---------------- Arcana picks ---------------- */
  const arcanaParts: LimitPart[] = []
  if (input.stageId === 'eudaimoniamachine') {
    arcanaParts.push({
      label: 'Eudaimonia Machine',
      value: 0,
      kind: 'stage',
      itemId: 'eudaimoniamachine',
      detail: 'Arcanas are disabled on this stage — no starting pick and no Arcana bosses.',
    })
  } else if (characterId === 'sigma') {
    arcanaParts.push({
      label: 'Queen Sigma',
      value: 5,
      kind: 'character',
      itemId: 'sigma',
      detail: 'Can pick an Arcana at levels 1, 2, 3, 77 and 108.',
    })
  } else if (characterId === 'nathan5') {
    arcanaParts.push({ label: 'Base Arcana picks', value: 3, kind: 'base', detail: 'One at the start, one at 11:00 and one at 21:00.' })
    arcanaParts.push({
      label: 'Nathan Graves',
      value: 2,
      kind: 'character',
      itemId: 'nathan5', add: true,
      detail: 'Extra Arcana selections at 7:00 and 14:00 — plus his built-in IV - Awake, which uses no pick.',
    })
  } else if (characterId === 'chaos5') {
    arcanaParts.push({
      label: 'Chaos',
      value: 1,
      kind: 'character',
      itemId: 'chaos5',
      detail: 'Only the starting pick: starting with 21 Arcanas already turns the boss Arcana Chests into regular chests.',
    })
  } else {
    arcanaParts.push({
      label: 'Base Arcana picks',
      value: BASE_ARCANA_PICKS,
      kind: 'base',
      detail: 'One at the start, one from the 11:00 boss and one from the 21:00 boss.',
    })
  }
  if (input.inverse) {
    arcanaParts.push({
      label: 'Inverse Mode', add: true,
      value: 1,
      kind: 'mode',
      detail: 'The Merchant sells one Arcana for 20,000 gold — and another one every 30-minute cycle in Endless Mode.',
    })
  }
  if (owns('darkana6')) {
    arcanaParts.push({
      label: 'VI - Moonlight Bolero',
      value: UNLIMITED_ARCANAS,
      kind: 'item',
      itemId: 'darkana6', add: true,
      detail: 'Dark-chest bosses can drop Arcana Chests all run long (10% per minute, 5% once you are at the cap) — treated as unlimited. Their Dark Chests can also hold a new passive beyond your six slots.',
    })
  }
  const arcanaTotal = total(arcanaParts, UNLIMITED_ARCANAS)

  /* ---------------- conditional rules that are NOT slot counts ---------------- */
  if (owns('darkana10')) {
    notes.push('X - Hail from the Future drops up to 7 Candyboxes and 7 Arma Dios per run — each Arma Dio grants a random extra passive beyond your six slots (not counted as slots here).')
  }
  if (owns('darkana13')) {
    notes.push('XIII - Call of a Mad Moon: Luck rolls can upgrade chests into Golden Chests (weapons spawned as stage items, beyond your six slots) and spawn Dark Chests (extra passives beyond the six slots).')
  }
  if (characterId === 'santa') {
    notes.push('Santa Ladonna can find extra Arcanas in evolution-capable chests (beyond her normal picks). At level 40 an Arma Dio spawns, at level 80 a Candybox.')
  }
  if (characterId === 'namelessfool') {
    notes.push('Nameless Fool can gain up to 3 random Darkanas on Last Breath triggers — conditional, so not counted in the pick limit.')
  }
  if (characterId === 'blackmore') {
    notes.push('Blackmore starts with V - Chaos in the Dark Night built in. The wiki also says he can “gain up to five Arcana” — the mechanism is unexplained, so only the base picks are counted.')
  }
  if (input.stageId === 'room1665') {
    notes.push('Room 1665: no starting Arcana pick — Arcanas come only from the stage’s pre-placed Arcana chests.')
  }
  if (owns('candybox') || owns('candybox_')) {
    notes.push('Candybox is a single-use weapon selector: the weapon you choose is added beyond your six picks (Super Candybox II Turbo does the same for an evolved weapon). The planner treats it like the weapon it becomes.')
  }

  return {
    weapons: { base: BASE_WEAPON_SLOTS, total: weaponsTotal.total, parts: weaponParts },
    passives: { base: BASE_PASSIVE_SLOTS, total: passiveTotal.total, parts: passiveParts },
    arcanas: { base: BASE_ARCANA_PICKS, total: arcanaTotal.total, parts: arcanaParts, unlimited: arcanaTotal.unlimited },
    notes,
  }
}
