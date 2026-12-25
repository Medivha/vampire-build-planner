import { describe, expect, it } from 'vitest'
import datasetJson from '../src/data/dataset.json'
import gifs from '../src/data/gifs.json'
import { createIndex } from '../src/lib/dataset'
import { computeFits, fitItemsForTab, fitStrength, primaryGroup, sortFitIds, weaponNeedCaption, type FitMap, type FitOptions, type FitReason } from '../src/lib/fits'
import { evaluate } from '../src/lib/engine'
import type { BuildState, Dataset } from '../src/lib/types'

const index = createIndex(datasetJson as unknown as Dataset, gifs as Record<string, boolean>)
const make = (partial: Partial<BuildState> = {}): BuildState => ({ weapons: [], passives: [], arcanas: [], ...partial })
const fitsFor = (partial: Partial<BuildState>, options: FitOptions = {}): FitMap => {
  const build = make(partial)
  return computeFits(index, build, evaluate(index, build), options)
}
const kinds = (fits: FitMap, id: string) => (fits.get(id) ?? []).map((reason) => reason.kind)
const labels = (fits: FitMap, id: string) => (fits.get(id) ?? []).map((reason) => reason.label)

describe('"Fits my build" reasons', () => {
  it('is empty for an empty build', () => {
    expect(fitsFor({}).size).toBe(0)
  })

  it('shows the missing passive that finishes a recipe, including the max-level hint', () => {
    const fits = fitsFor({ characterId: 'antonio' }) // Whip locked → Bloody Tear needs Hollow Heart
    expect(kinds(fits, 'health')).toContain('completes')
    const reason = fits.get('health')!.find((r) => r.kind === 'completes')!
    expect(reason.label).toBe('→ Bloody Tear')
    expect(reason.detail).toMatch(/Finishes Bloody Tear/)
    expect(reason.detail).toMatch(/Hollow Heart/)
    expect(reason.tone).toBe('gold')
    expect(fitStrength([reason])).toBe(11) // only this one item is missing (10 * 1 addition + 1 missing)

    // Hellfire's Spinach is not flagged max-level on the wiki; Carnagon Heart's Spinach is.
    const hellfire = fitsFor({ weapons: ['firewand'] })
    expect(labels(hellfire, 'might')).toContain('→ Hellfire')
    const carnagon = fitsFor({ weapons: ['garneton'] })
    const spinach = carnagon.get('might')!.find((r) => r.kind === 'completes')!
    expect(spinach.label).toBe('→ Carnagon Heart · max')
    expect(spinach.detail).toMatch(/max level/)
  })

  it('shows a started recipe exactly once — as the missing base weapon, never as a duplicate result tile', () => {
    // Only Hollow Heart picked: Whip is the single actionable pick; Bloody Tear is NOT repeated as a tile
    const passiveOnly = fitsFor({ passives: ['health'] })
    const whip = passiveOnly.get('whip')!.find((r) => r.kind === 'completes')!
    expect(whip.label).toBe('→ Bloody Tear')
    expect(whip.detail).toMatch(/only this/)
    expect(passiveOnly.has('whip_')).toBe(false)
    expect(fitItemsForTab(passiveOnly, index, 'weapons').has('whip_')).toBe(false)
    expect(fitItemsForTab(passiveOnly, index, 'weapons').has('whip')).toBe(true)

    // Only Whip picked: the passive is the single actionable pick; the result tile is not repeated either
    const weaponOnly = fitsFor({ weapons: ['whip'] })
    expect(labels(weaponOnly, 'health')).toContain('→ Bloody Tear')
    expect(weaponOnly.has('whip_')).toBe(false)
  })

  it('shows nothing for a recipe that is already complete and suggests the next chain step instead', () => {
    const fits = fitsFor({ characterId: 'antonio', passives: ['health'] })
    expect(fits.has('whip_')).toBe(false)
    expect(kinds(fits, 'health').includes('completes')).toBe(false)
    // Fuwalafuwaloo needs Vento Sacro now that Bloody Tear exists
    expect(labels(fits, 'vento')).toContain('→ Fuwalafuwaloo')
    expect(fits.has('vento_')).toBe(false)
  })

  it('mentions a recipe once per missing item when two started chains wait for the same passive', () => {
    // Whip + Vento Sacro: Hollow Heart finishes Bloody Tear directly AND is the last item missing for Fuwalafuwaloo
    const fits = fitsFor({ weapons: ['whip', 'vento'] })
    const healthLabels = labels(fits, 'health')
    expect(healthLabels).toContain('→ Bloody Tear')
    expect(healthLabels).toContain('→ Fuwalafuwaloo')
    const chain = fits.get('health')!.find((r) => r.label === '→ Fuwalafuwaloo')!
    expect(chain.detail).toMatch(/recipe chain/)
    // no result tiles duplicated
    expect(fits.has('whip_')).toBe(false)
    expect(fits.has('vento_')).toBe(false)
  })

  it('sorts closer completions first (one missing item before two)', () => {
    // Whip picked: Bloody Tear is missing only Hollow Heart (strength 1); nothing else shares Whip.
    const one = fitsFor({ weapons: ['whip', 'firewand'] }) // health → Bloody Tear (11), might → Hellfire (11)
    expect(fitStrength(one.get('health')!)).toBe(11)
    expect(fitStrength(one.get('might')!)).toBe(11)
    // Hollow Heart alone: Bloody Tear misses only Whip (11); Big Fuzzy Fist misses Claw + Weapon Power-Up (22)
    const two = fitsFor({ passives: ['health'] })
    expect(fitStrength(two.get('whip')!)).toBe(11)
    expect(fitStrength(two.get('claw')!)).toBe(22)
    expect(fitStrength(two.get('claw')!)).toBeGreaterThan(fitStrength(two.get('whip')!))
  })

  it('explains Arcana synergy in both directions', () => {
    // Selected Arcana with no empowered items yet → boosted items are suggested
    const onlyArcana = fitsFor({ arcanas: ['arcana16'] }) // XVI - Slash
    const knife = onlyArcana.get('knife')!.find((r) => r.kind === 'arcana-empowers')!
    expect(knife.label).toBe('Boosted by XVI')
    expect(knife.detail).toMatch(/XVI - Slash/)
    expect(knife.tone).toBe('violet')
    expect(kinds(onlyArcana, 'arcana16')).toEqual([])

    // Owned items + matching Arcana → the Arcana itself fits the build
    const withKnife = fitsFor({ weapons: ['knife'], arcanas: ['arcana1'] })
    const arcana = withKnife.get('arcana16')!.find((r) => r.kind === 'arcana-empowers')!
    expect(arcana.label).toBe('Empowers 1 of yours')
    expect(arcana.detail).toMatch(/Knife/)
  })

  it('points at the character that completes a morph you own ingredients for', () => {
    const fits = fitsFor({ weapons: ['bone'], passives: ['chaosmalachite'] })
    const unlock = fits.get('mortaccio')!.find((r) => r.kind === 'morph-unlock')!
    expect(unlock.label).toBe('Unlocks Anima of Mortaccio')
    expect(unlock.detail).toMatch(/Mortaccio/)
    expect(unlock.tone).toBe('violet')
    // not suggested when that character is already selected
    expect(kinds(fitsFor({ characterId: 'mortaccio', passives: ['chaosmalachite'] }), 'mortaccio')).toEqual([])
  })

  it('highlights stages whose free pickups cover missing ingredients', () => {
    const fits = fitsFor({ weapons: ['firewand'] }) // Hellfire waits for Spinach (might)
    const forest = fits.get('forest')!.find((r) => r.kind === 'stage-provides')!
    expect(forest.label).toBe('Free: Spinach')
    expect(forest.detail).toMatch(/Spawns Spinach/)
    expect(forest.tone).toBe('blue')
    // a stage without Spinach does not fit this build
    expect(kinds(fits, 'library')).toEqual([])
  })

  it('lists characters that already start with something you picked', () => {
    const fits = fitsFor({ weapons: ['whip'] })
    const antonio = fits.get('antonio')!.find((r) => r.kind === 'character-kit')!
    expect(antonio.label).toBe('Starts with Whip')
    expect(antonio.detail).toMatch(/natural fit/)
  })

  it('groups items by their strongest reason per tab and keeps result tiles out', () => {
    const fits = fitsFor({ weapons: ['whip', 'firewand'], passives: ['health'] })
    expect(primaryGroup('weapons', fits.get('vento')!)).toBe('completes')
    expect(primaryGroup('passives', fits.get('might')!)).toBe('completes')
    expect(primaryGroup('stages', fits.get('forest')!)).toBe('stage-provides')
    expect(fitItemsForTab(fits, index, 'weapons').has('vento')).toBe(true)
    expect(fitItemsForTab(fits, index, 'weapons').has('whip_')).toBe(false)
    expect(fitItemsForTab(fits, index, 'passives').has('might')).toBe(true)
    expect(fitItemsForTab(fits, index, 'stages').has('forest')).toBe(true)
    // Choosing Mad Forest supplies Spinach for free → Hellfire is ready and Spinach is no longer suggested
    const withStage = fitsFor({ weapons: ['whip', 'firewand'], passives: ['health'], stageId: 'forest' })
    expect(kinds(withStage, 'might')).toEqual([])
    // hidden stage relics never appear in the passive fits
    const withRings = fitsFor({ weapons: ['lancet'] })
    expect(fitItemsForTab(withRings, index, 'passives').has('ring1')).toBe(false)
  })

  it('orders a group from most to least relevant: one-missing recipe, then more missing, then blocked', () => {
    // Hollow Heart alone: Whip finishes Bloody Tear (11); Claw still needs Claw + Weapon Power-Up (22)
    const simple = fitsFor({ passives: ['health'] })
    expect(sortFitIds('weapons', ['claw', 'whip'], simple)).toEqual(['whip', 'claw'])

    // A recipe that cannot be completed right now is flagged and penalised by 50, so it sorts
    // behind possible completions: with a full weapon bar, Hollow Heart + Bloody Tear waits for a
    // Whip that has no free slot (11 + 50 = 61), while Spinach can still finish Hellfire (11).
    const full = fitsFor({ weapons: ['knife', 'axe', 'garlic', 'cross', 'magicwand', 'firewand'], passives: ['health'] })
    const might = full.get('might')!.find((r) => r.kind === 'completes')!
    const whip = full.get('whip')!.find((r) => r.kind === 'completes')!
    expect(might.strength).toBe(11)
    expect(whip.strength).toBe(61)
    expect(whip.detail).toMatch(/Not completable right now/)
    const withBlocked: FitMap = new Map(full)
    withBlocked.set('zzz', [{ kind: 'completes', label: '→ Blocked', detail: '', tone: 'gold', strength: 99 }])
    expect(sortFitIds('passives', ['zzz', 'might'], withBlocked)).toEqual(['might', 'zzz'])
    expect(sortFitIds('weapons', ['zzz', 'whip'], withBlocked)).toEqual(['whip', 'zzz'])

    // fitStrength can be scoped to the group an item is shown in (ignores a stronger reason elsewhere)
    const mixed: FitReason[] = [
      { kind: 'completes', label: '→ X', detail: '', tone: 'gold', strength: 22 },
      { kind: 'arcana-empowers', label: 'Boosted by I', detail: '', tone: 'violet', strength: 20 },
    ]
    expect(fitStrength(mixed)).toBe(20)
    expect(fitStrength(mixed, 'completes')).toBe(22)
  })

  it('sorts Arcanas in "fits my build" by how many chosen items they empower (2 before 1)', () => {
    // Garlic + Clock Lancet: Blood Astronomia empowers both (2), Out of Bounds only Clock Lancet (1).
    const fits = fitsFor({ weapons: ['garlic', 'lancet'] })
    expect(labels(fits, 'arcana21')).toContain('Empowers 2 of yours')
    expect(labels(fits, 'arcana12')).toContain('Empowers 1 of yours')
    expect(fitStrength(fits.get('arcana21')!)).toBe(8)
    expect(fitStrength(fits.get('arcana12')!)).toBe(9)
    expect(sortFitIds('arcanas', ['arcana12', 'arcana21'], fits)).toEqual(['arcana21', 'arcana12'])

    // In the real Arcanas tab order, every 2-hit Arcana comes before every 1-hit Arcana.
    const all = index.arcanas.map((a) => a.id).filter((id) => fits.has(id))
    const sorted = sortFitIds('arcanas', all, fits)
    const strengths = sorted.map((id) => fitStrength(fits.get(id)!))
    expect(strengths).toEqual([...strengths].sort((a, b) => a - b))
    expect(sorted[0]).toBe('arcana21')
    const hitCounts = sorted.map((id) => fits.get(id)!.filter((r) => r.kind === 'arcana-empowers').length)
    expect(hitCounts[0]).toBeGreaterThanOrEqual(hitCounts[hitCounts.length - 1])
    expect(sorted.indexOf('arcana21')).toBeLessThan(sorted.indexOf('arcana12'))
  })

  it('can exclude the stage and the free items you pick up there', () => {
    // Mad Forest supplies Spinach (Hellfire) and Hollow Heart (Bloody Tear) for free.
    const partial: Partial<BuildState> = { characterId: 'antonio', weapons: ['firewand', 'knife'], stageId: 'forest' }
    const withStage = fitsFor(partial)
    expect(withStage.has('might')).toBe(false) // Spinach already counts as owned through the stage
    expect(withStage.has('health')).toBe(false) // Hollow Heart likewise
    expect(labels(withStage, 'speed')).toContain('→ Thousand Edge') // Bracer is the passive id `speed`

    const excluded = fitsFor(partial, { excludeStage: true })
    expect(labels(excluded, 'might')).toContain('→ Hellfire')
    expect(labels(excluded, 'health')).toContain('→ Bloody Tear')
    expect(labels(excluded, 'speed')).toContain('→ Thousand Edge')
    // Stages are excluded from fits entirely, even stages that spawn missing ingredients.
    expect(fitItemsForTab(excluded, index, 'stages').size).toBe(0)

    // With no stage chosen yet, the stages tab normally suggests stages that provide the missing item;
    // excluding the stage removes those suggestions as well.
    const normal = fitsFor({ weapons: ['firewand'] })
    expect(fitItemsForTab(normal, index, 'stages').size).toBeGreaterThan(0)
    const withoutStages = fitsFor({ weapons: ['firewand'] }, { excludeStage: true })
    expect(fitItemsForTab(withoutStages, index, 'stages').size).toBe(0)
    expect(labels(withoutStages, 'might')).toContain('→ Hellfire')
  })

  it('does not suggest items that are already owned or fixed', () => {
    const fits = fitsFor({ characterId: 'antonio', passives: ['health'] })
    expect(kinds(fits, 'health').includes('completes')).toBe(false)
    expect(kinds(fits, 'whip').includes('completes')).toBe(false)
  })
})

describe('weapon evolution captions (shown under base weapon tiles and in the build slot)', () => {
  const cap = (id: string, partial: Partial<BuildState> = {}) => {
    const build = make(partial)
    return weaponNeedCaption(index, index.byId.get(id)!, evaluate(index, build))
  }

  it('names the passive an evolution needs (compact "+ Name" caption) and turns green when you own it', () => {
    expect(cap('whip')).toMatchObject({ text: '+ Hollow Heart', tone: 'gold' })
    expect(cap('whip')?.full).toBe('Evolves into Bloody Tear — needs Hollow Heart')
    expect(cap('whip', { characterId: 'antonio', passives: ['health'] })).toMatchObject({ text: '+ Hollow Heart', tone: 'green' })
    expect(cap('whip', { stageId: 'forest' })).toMatchObject({ text: '+ Hollow Heart', tone: 'green' })
    expect(cap('firewand')).toMatchObject({ text: '+ Spinach', tone: 'gold' })
    expect(cap('garneton')).toMatchObject({ text: '+ Spinach (max)', tone: 'gold' })
    expect(cap('sword')).toMatchObject({ text: "+ Torrona's Box (max)", tone: 'gold' })
    // Two requirements: first one + a count, the full list via `full`
    expect(cap('lancet')).toMatchObject({ text: '+ Silver Ring (max) +1', tone: 'gold' })
    expect(cap('lancet')?.full).toContain('Silver Ring (max) + Gold Ring (max)')
  })

  it('describes union partners or passive-free evolutions', () => {
    expect(cap('bird1')).toMatchObject({ text: '+ Ebony Wings', tone: 'gold' }) // Peachone → Vandalier with Ebony Wings
    expect(cap('bird2')).toMatchObject({ text: '+ Peachone', tone: 'gold' })
    expect(cap('bracelet')).toMatchObject({ text: '→ Bi-Bracelet', tone: 'green' })
    // Phieraggi needs its partner weapon AND Tiragisú
    expect(cap('guns1')).toMatchObject({ text: '+ Eight The Sparrow +1', tone: 'gold' })
    expect(cap('guns1')?.full).toContain('Eight The Sparrow + Tiragisú')
  })

  it('returns nothing for weapons without an evolution recipe', () => {
    expect(cap('unsurpassed')).toBeUndefined()
    expect(cap('health' as string)).toBeUndefined() // passives have no weapon caption
  })
})
