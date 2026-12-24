import { describe, expect, it } from 'vitest'
import datasetJson from '../src/data/dataset.json'
import gifs from '../src/data/gifs.json'
import { createIndex } from '../src/lib/dataset'
import { evaluate } from '../src/lib/engine'
import { applyBuildAction, clampBuild, type BuildAction } from '../src/lib/actions'
import { encodeBuild, decodeBuild, sanitizeBuild } from '../src/lib/share'
import type { BuildState, Dataset } from '../src/lib/types'

const index = createIndex(datasetJson as unknown as Dataset, gifs as Record<string, boolean>)

const make = (partial: Partial<BuildState> = {}): BuildState => ({ weapons: [], passives: [], arcanas: [], ...partial })
const evalOf = (partial: Partial<BuildState> = {}) => evaluate(index, make(partial))
const readyIds = (build: BuildState) => evaluate(index, build).ready.map((status) => status.recipe.resultId)
const run = (build: BuildState, action: BuildAction) => applyBuildAction(index, build, action)
const click = (build: BuildState, id: string) => run(build, { type: 'clickPicker', id })

describe('slots and starting kits', () => {
  it('starts empty with 6 weapon slots, 6 passive slots and 3 Arcana picks', () => {
    const ev = evalOf()
    expect(ev.weaponSlots).toHaveLength(0)
    expect(ev.freeWeaponSlots).toBe(6)
    expect(ev.maxPassiveSlots).toBe(6)
    expect(ev.maxArcanas).toBe(3)
    expect(ev.ready).toHaveLength(0)
    expect(ev.insights).toHaveLength(0)
  })

  it('locks a character starting weapon into slot 1 and suggests its evolution', () => {
    const ev = evalOf({ characterId: 'antonio' })
    expect(ev.fixedWeaponIds).toEqual(['whip'])
    expect(ev.usedWeaponSlots).toBe(1)
    expect(ev.freeWeaponSlots).toBe(5)
    expect(ev.weaponSlots[0]).toMatchObject({ baseId: 'whip', fixed: true, resultId: null, chain: ['whip'] })
    expect(ev.available.get('whip')?.source).toBe('character')
    const bloodytear = ev.nextSteps.find((s) => s.recipe.resultId === 'whip_')
    expect(bloodytear?.plan).toMatchObject({ possible: true, addWeapons: [], addPassives: ['health'] })
  })

  it('evolves Whip + Hollow Heart into Bloody Tear in the same slot', () => {
    const ev = evalOf({ characterId: 'antonio', passives: ['health'] })
    expect(ev.readyIds.has('whip_')).toBe(true)
    expect(ev.usedWeaponSlots).toBe(1)
    expect(ev.weaponSlots[0]).toMatchObject({ baseId: 'whip', fixed: true, resultId: 'whip_', chain: ['whip', 'whip_'] })
    expect(ev.usedPassiveSlots).toBe(1)
    // Hollow Heart completes a ready recipe, so the passive slot shows the "completing" state
    expect(ev.ready[0].ingredients.map((i) => [i.itemId, i.present])).toEqual([
      ['whip', true],
      ['health', true],
    ])
  })

  it('refuses to remove a character starting weapon, and lets a starting kit be replaced', () => {
    let build = make({ characterId: 'antonio' })
    const refused = run(build, { type: 'removeSlot', id: 'whip' })
    expect(refused.build).toBe(build)
    expect(refused.notice?.tone).toBe('warn')
    build = run(build, { type: 'setCharacter', id: 'imelda' }).build
    expect(evaluate(index, build).fixedWeaponIds).toEqual(['magicwand'])
    expect(evaluate(index, build).weaponSlots.map((s) => s.baseId)).toEqual(['magicwand'])
  })

  it('gives Perkeo 100 passive slots, Avatar a built-in Arcana plus 3 picks, Sigma 5 picks', () => {
    const perkeo = evalOf({ characterId: 'perkeo' })
    expect(perkeo.maxPassiveSlots).toBe(100)
    expect(perkeo.fixedWeaponIds).toEqual(['celestialbooster'])

    let avatar = make({ characterId: 'avatar' })
    let ev = evaluate(index, avatar)
    expect(ev.fixedWeaponIds).toEqual(['flame'])
    expect(ev.fixedArcanaIds).toEqual(['arcana19'])
    // A built-in Arcana keeps working but never uses one of the picks
    expect(ev.maxArcanas).toBe(3)
    expect(ev.usedArcanas).toBe(0)
    expect(ev.freeArcanas).toBe(3)
    expect(ev.arcanaSlots[0]).toMatchObject({ id: 'arcana19', fixed: true })
    // 3 picks fit, the 4th is refused
    avatar = click(avatar, 'arcana1').build
    avatar = click(avatar, 'arcana2').build
    avatar = click(avatar, 'arcana3').build
    expect(evaluate(index, avatar).freeArcanas).toBe(0)
    const refused = click(avatar, 'arcana4')
    expect(refused.build).toBe(avatar)
    expect(refused.notice?.tone).toBe('warn')
    // the built-in Arcana is locked
    expect(run(avatar, { type: 'removeSlot', id: 'arcana19' }).build).toBe(avatar)

    expect(evalOf({ characterId: 'sigma' }).maxArcanas).toBe(5)
  })

  it('treats Big Trouser’s single-use Candybox as a wildcard rather than a locked slot', () => {
    const ev = evalOf({ characterId: 'trouser' })
    expect(ev.fixedWeaponIds).toEqual([])
    expect(ev.weaponSlots).toHaveLength(0)
    expect(ev.freeWeaponSlots).toBe(6)
    expect(ev.available.has('candybox')).toBe(false)
  })

  it('treats hidden character weapons as free extras that never use slots or feed recipes', () => {
    const cosmo = evalOf({ characterId: 'cosmo' })
    expect(cosmo.fixedWeaponIds).toEqual([])
    expect(cosmo.weaponSlots).toHaveLength(0)
    expect(cosmo.freeWeaponSlots).toBe(6)
    expect(cosmo.freeExtraIds).toEqual(['bird1', 'bird2'])
    // Hidden copies are innate weapons — the wiki says they cannot be united into Vandalier
    expect(cosmo.available.has('bird1')).toBe(false)
    expect(cosmo.readyIds.has('bird_')).toBe(false)
    expect(cosmo.nextSteps).toHaveLength(0)

    const husker = evalOf({ characterId: 'baronhusker' })
    expect(husker.fixedWeaponIds).toEqual([])
    expect(husker.weaponSlots).toHaveLength(0)
    expect(husker.freeExtraIds).toEqual(expect.arrayContaining(['bird2', 'pako']))
    expect(husker.readyIds.has('bird_')).toBe(false)

    // Ode to Castlevania characters: built-in Arcana (fixed) and hidden weapons (free extras)
    const alucard = evalOf({ characterId: 'alucard' })
    expect(alucard.freeExtraIds).toEqual(expect.arrayContaining(['soulsteal', 'dominusanger', 'summonspirit', 'swordbrothers']))
    expect(alucard.available.has('soulsteal')).toBe(false)
    expect(alucard.fixedWeaponIds).toEqual(['alucartsorb'])
  })
})

describe('evolutions, unions, gifts and chains', () => {
  it('merges union weapons into one slot and frees the rest', () => {
    const ev = evalOf({ weapons: ['bird1', 'bird2'] })
    expect(ev.readyIds.has('bird_')).toBe(true)
    expect(ev.usedWeaponSlots).toBe(1)
    expect(ev.freeWeaponSlots).toBe(5)
    expect(ev.weaponSlots).toEqual([expect.objectContaining({ baseId: 'bird1', resultId: 'bird_', mergedFrom: ['bird2'], fixed: false })])
    expect(ev.insights.some((i) => /Vandalier merges 2 weapons into one slot/.test(i.text))).toBe(true)
  })

  it('allows a 7th drafted weapon only because the union frees a slot', () => {
    let build = make({ characterId: 'antonio' }) // fixed Whip
    for (const id of ['bird1', 'bird2', 'knife', 'axe', 'garlic', 'cross']) {
      const result = click(build, id)
      expect(result.build.weapons.length + 1).toBeGreaterThan(build.weapons.length) // every click adds the weapon
      build = result.build
    }
    let ev = evaluate(index, build)
    expect(build.weapons).toHaveLength(6) // 7 drafted bases incl. Whip
    expect(ev.readyIds.has('bird_')).toBe(true)
    expect(ev.usedWeaponSlots).toBe(6)
    expect(ev.freeWeaponSlots).toBe(0)

    const refused = click(build, 'water')
    expect(refused.build).toBe(build)
    expect(refused.notice?.tone).toBe('warn')

    // Removing an ordinary weapon frees a slot; the union frees bird2's slot as well
    build = run(build, { type: 'removeSlot', id: 'cross' }).build
    ev = evaluate(index, build)
    expect(ev.usedWeaponSlots).toBe(5)
    expect(ev.freeWeaponSlots).toBe(1)
    build = click(build, 'water').build
    expect(evaluate(index, build).usedWeaponSlots).toBe(6)
  })

  it('anchors a union on the locked starting slot when one of its weapons is the starter', () => {
    const ev = evalOf({ characterId: 'antonio', weapons: ['vento'], passives: ['health'] })
    expect(ev.readyIds.has('whip_')).toBe(true)
    expect(ev.readyIds.has('vento_')).toBe(true)
    expect(ev.weaponSlots).toHaveLength(1)
    expect(ev.weaponSlots[0]).toMatchObject({ baseId: 'whip', fixed: true, resultId: 'vento_', chain: ['whip', 'whip_', 'vento_'], mergedFrom: ['vento'] })
  })

  it('walks chains: a union of an evolved weapon needs the whole chain', () => {
    const partial = evalOf({ weapons: ['vento', 'whip'] })
    expect(partial.readyIds.has('vento_')).toBe(false)
    const status = partial.statusByResult.get('vento_')
    expect(status?.status).toBe('partial')
    // Whip alone is present; completing Fuwalafuwaloo needs Bloody Tear's passive (Hollow Heart)
    expect(status?.plan).toMatchObject({ possible: true, addWeapons: [], addPassives: ['health'] })
    const suggested = partial.nextSteps.find((s) => s.recipe.resultId === 'vento_')
    expect(suggested?.plan).toMatchObject({ possible: true, addWeapons: [], addPassives: ['health'] })

    const done = evalOf({ weapons: ['vento', 'whip'], passives: ['health'] })
    expect(done.readyIds.has('vento_')).toBe(true)
    expect(done.weaponSlots).toEqual([expect.objectContaining({ baseId: 'vento', resultId: 'vento_', chain: ['vento', 'vento_'], mergedFrom: ['whip'] })])

    // Nothing drafted yet except Vento Sacro? then Whip itself is missing too
    const onlyVento = evalOf({ weapons: ['vento'] })
    expect(onlyVento.statusByResult.get('vento_')?.plan).toMatchObject({ possible: true, addWeapons: ['whip'], addPassives: ['health'] })
  })

  it('completes recursive recipes from scratch: Fuwalafuwaloo needs Vento Sacro, Whip and Hollow Heart', () => {
    // Picking the evolved result tile adds its whole ingredient tree
    let build = click(make(), 'vento_').build
    expect(build.weapons).toEqual(['vento', 'whip'])
    expect(build.passives).toEqual(['health'])
    expect(evaluate(index, build).readyIds.has('vento_')).toBe(true)
    expect(evaluate(index, build).weaponSlots).toHaveLength(1)

    // Starting from plain Vento Sacro, "Complete" adds Whip + Hollow Heart (nothing else is needed)
    build = click(make(), 'vento').build
    const plan = evaluate(index, build).statusByResult.get('vento_')?.plan
    expect(plan).toMatchObject({ possible: true, addWeapons: ['whip'], addPassives: ['health'] })
    build = run(build, { type: 'completeRecipe', resultId: 'vento_' }).build
    expect(build.weapons).toEqual(['vento', 'whip'])
    expect(build.passives).toEqual(['health'])
    expect(evaluate(index, build).readyIds.has('vento_')).toBe(true)
  })

  it('needs Tiragisú for Phieraggi and completes it through the passive slot', () => {
    const before = evalOf({ weapons: ['guns1', 'guns2'] })
    expect(before.readyIds.has('guns_')).toBe(false)
    expect(before.statusByResult.get('guns_')?.plan).toMatchObject({ possible: true, addPassives: ['revival'] })
    const after = run(make({ weapons: ['guns1', 'guns2'] }), { type: 'completeRecipe', resultId: 'guns_' }).build
    expect(after.passives).toEqual(['revival'])
    const ev = evaluate(index, after)
    expect(ev.readyIds.has('guns_')).toBe(true)
    expect(ev.usedWeaponSlots).toBe(1)
    expect(ev.usedPassiveSlots).toBe(1)
  })

  it('models Sole Solution as a gift that keeps Victory Sword, and Ashes of Muspell as an evolution that consumes Flames of Misspell', () => {
    const gift = evalOf({ weapons: ['sword'], passives: ['torrona'] })
    expect(gift.readyIds.has('sword_')).toBe(true)
    expect(index.recipeByResult.get('sword_')?.consumes).toBe(false)
    expect(gift.available.get('sword_')?.source).toBe('derived')
    expect(gift.weaponSlots[0]).toMatchObject({ baseId: 'sword', resultId: null, chain: ['sword'] })
    expect(gift.insights.some((i) => /Sole Solution is a gift/.test(i.text))).toBe(true)

    const evo = evalOf({ weapons: ['flame'], passives: ['torrona'] })
    expect(evo.readyIds.has('flame_')).toBe(true)
    expect(index.recipeByResult.get('flame_')?.consumes).toBe(true)
    expect(evo.weaponSlots[0]).toMatchObject({ baseId: 'flame', resultId: 'flame_' })
    expect(evo.insights.some((i) => /is a gift/.test(i.text))).toBe(false)
  })

  it('chains Bracelet -> Bi-Bracelet -> Tri-Bracelet, and Tri-Bracelet into the Lapiste Tepisto union', () => {
    const single = evalOf({ weapons: ['bracelet'] })
    expect(single.readyIds.has('bracelet_')).toBe(true)
    expect(single.readyIds.has('bracelet__')).toBe(true)
    expect(single.weaponSlots).toHaveLength(1)
    expect(single.weaponSlots[0]).toMatchObject({ baseId: 'bracelet', resultId: 'bracelet__', chain: ['bracelet', 'bracelet_', 'bracelet__'], mergedFrom: [] })
    expect(single.usedWeaponSlots).toBe(1)

    const union = evalOf({ weapons: ['bracelet', 'kaiserknuckle'] })
    expect(union.readyIds.has('lapistetepisto')).toBe(true)
    expect(union.weaponSlots).toHaveLength(1)
    expect(union.weaponSlots[0]).toMatchObject({ baseId: 'kaiserknuckle', resultId: 'lapistetepisto', chain: ['kaiserknuckle', 'lapistetepisto'], mergedFrom: ['bracelet'] })
    expect(union.usedWeaponSlots).toBe(1)
    expect(union.freeWeaponSlots).toBe(5)
  })

  it('chains Confodere -> Vol Confodere -> Melio Confodere in a single slot', () => {
    const ev = evalOf({ weapons: ['confodere'] })
    expect(ev.readyIds.has('volconfodere')).toBe(true)
    expect(ev.readyIds.has('melioconfodere')).toBe(true)
    expect(ev.weaponSlots).toHaveLength(1)
    expect(ev.weaponSlots[0]).toMatchObject({ baseId: 'confodere', resultId: 'melioconfodere', chain: ['confodere', 'volconfodere', 'melioconfodere'] })
    expect(ev.usedWeaponSlots).toBe(1)
  })

  it('walks a chain: Alucart Sworb -> Alucard Swords, unlocking the Alucard Shield gift (extra conditions shown)', () => {
    const ev = evalOf({ weapons: ['alucartsorb'] })
    expect(ev.readyIds.has('alucardwords')).toBe(true)
    expect(ev.readyIds.has('alucardshield')).toBe(true)
    expect(index.recipeByResult.get('alucardshield')?.consumes).toBe(false)
    expect(index.recipeByResult.get('alucardshield')?.conditions).toEqual(['Max level: 6 passives + 6 evolutions'])
    expect(ev.weaponSlots).toHaveLength(1)
    expect(ev.weaponSlots[0]).toMatchObject({ baseId: 'alucartsorb', resultId: 'alucardwords', chain: ['alucartsorb', 'alucardwords'] })
    expect(ev.usedWeaponSlots).toBe(1)
    // The shield's slot / absorb rule is explained instead of being silently simulated
    expect(ev.insights.some((i) => /Alucard Shield \(gift\) is ready/.test(i.text))).toBe(true)
  })

  it('models Chaos morphs as character + chaos passive, blocked without the right character', () => {
    const blocked = evalOf({ weapons: ['bone'], passives: ['chaosmalachite'] })
    expect(blocked.readyIds.has('animaofmortaccio')).toBe(false)
    expect(blocked.statusByResult.get('animaofmortaccio')?.needsCharacter).toBe('mortaccio')
    expect(blocked.nextSteps.some((s) => s.recipe.resultId === 'animaofmortaccio')).toBe(false)

    const wrongCharacter = evalOf({ characterId: 'antonio', passives: ['chaosmalachite'] })
    expect(wrongCharacter.readyIds.has('animaofmortaccio')).toBe(false)

    const ok = evalOf({ characterId: 'mortaccio', passives: ['chaosmalachite'] })
    expect(ok.readyIds.has('animaofmortaccio')).toBe(true)
    expect(ok.weaponSlots[0]).toMatchObject({ baseId: 'bone', fixed: true, resultId: 'animaofmortaccio', chain: ['bone', 'animaofmortaccio'] })
    expect(ok.statusByResult.get('animaofmortaccio')?.recipe.conditions).toContain('Reach level 80')
  })

  it('models One Disserting Angel as a Real Trio morph with its relic and level conditions', () => {
    const blocked = evalOf({ characterId: 'antonio', weapons: ['vergamena'] })
    expect(blocked.readyIds.has('onedissertingangel')).toBe(false)
    expect(blocked.statusByResult.get('onedissertingangel')?.needsCharacter).toBe('realtrio')

    const ok = evalOf({ characterId: 'realtrio' })
    expect(ok.fixedWeaponIds).toEqual(['vergamena'])
    expect(ok.readyIds.has('onedissertingangel')).toBe(true)
    const status = ok.statusByResult.get('onedissertingangel')
    expect(status?.recipe.kind).toBe('morph')
    expect(status?.recipe.conditions?.join(' ')).toMatch(/Chaos Jet/)
    expect(status?.recipe.conditions?.join(' ')).toMatch(/Reach level 80/)
    expect(ok.weaponSlots[0]).toMatchObject({ baseId: 'vergamena', fixed: true, resultId: 'onedissertingangel' })
  })

  it('handles the three 1.17 evolutions', () => {
    const hammer = evalOf({ weapons: ['marthello'], passives: ['parmaegis'] })
    expect(hammer.readyIds.has('hammerdah')).toBe(true)
    expect(evalOf({ weapons: ['marthello'] }).statusByResult.get('hammerdah')?.plan).toMatchObject({ possible: true, addPassives: ['parmaegis'] })

    const carnagon = evalOf({ weapons: ['garneton'], passives: ['might'] })
    expect(carnagon.readyIds.has('carnagonheart')).toBe(true)
    expect(carnagon.insights.length).toBe(0) // Spinach picked in a slot, not from a stage
  })
})

describe('stage pickups and relics', () => {
  it('counts stage pickups and hidden relics as free availability without using slots', () => {
    const ev = evalOf({ weapons: ['lancet', 'laurel'], stageId: 'forest' })
    expect(ev.usedWeaponSlots).toBe(2)
    expect(ev.usedPassiveSlots).toBe(0)
    expect(ev.readyIds.has('lancet_')).toBe(true)
    expect(ev.readyIds.has('laurel_')).toBe(true)
    expect(ev.available.get('ring1')).toEqual({ source: 'stage' })
    expect(ev.available.get('might')?.source).toBe('stage')
    expect(ev.stagePickups.map((p) => p.id)).toEqual(expect.arrayContaining(['ring1', 'ring2', 'sign1', 'sign2', 'might']))
    expect(ev.ready.find((s) => s.recipe.resultId === 'lancet_')?.ingredients.every((i) => i.present)).toBe(true)
    // Spinach from the stage completes Hellfire for free
    expect(evalOf({ weapons: ['firewand'], stageId: 'forest' }).readyIds.has('firewand_')).toBe(true)
    // ... and is flagged as a stage pickup in the ingredients + notes
    const withStage = evalOf({ weapons: ['firewand'], stageId: 'forest' })
    expect(withStage.ready[0].ingredients.find((i) => i.itemId === 'might')?.source).toBe('stage')
    expect(withStage.insights.some((i) => /free pickup in Mad Forest/.test(i.text))).toBe(true)
  })

  it('does not count stage-spawned passives as passive coverage when nothing was picked', () => {
    const ev = evalOf({ stageId: 'forest' })
    expect(ev.nextSteps).toHaveLength(0)
    expect(ev.passiveLinks).toHaveLength(0)
    expect(ev.ready).toHaveLength(0)
  })

  it('treats Bat Country as Gold Ring only and Tiny Bridge without hidden relics', () => {
    const bat = evalOf({ stageId: 'batcountry' })
    expect(bat.stagePickups.map((p) => p.id)).toEqual(['ring2'])
    const bridge = evalOf({ stageId: 'bridge' })
    expect(bridge.stagePickups.map((p) => p.id).includes('ring1')).toBe(false)
  })
})

describe('passives and gift passives', () => {
  it('enforces the six passive slots', () => {
    let build = make()
    for (const id of ['might', 'armor', 'health', 'recovery', 'cooldown', 'area']) build = click(build, id).build
    expect(evaluate(index, build).freePassiveSlots).toBe(0)
    const refused = click(build, 'speed')
    expect(refused.build).toBe(build)
    expect(refused.notice?.tone).toBe('warn')
  })

  it('lets a 7th recipe completion fail cleanly when the passive slots are full', () => {
    const build = make({ weapons: ['whip', 'firewand'], passives: ['armor', 'recovery', 'cooldown', 'area', 'speed'] })
    const ev = evaluate(index, build)
    expect(ev.freePassiveSlots).toBe(1)
    expect(ev.readyIds.has('whip_')).toBe(false) // needs Hollow Heart, not selected
    const blood = ev.statusByResult.get('whip_')
    expect(blood?.plan).toMatchObject({ possible: true, addPassives: ['health'] })
    const after = run(build, { type: 'completeRecipe', resultId: 'whip_' }).build
    expect(after.passives).toContain('health')
    // Hellfire also needs Spinach (Might) -> no slot left
    const hell = evaluate(index, after)
    expect(hell.freePassiveSlots).toBe(0)
    const hellStatus = hell.statusByResult.get('firewand_')
    expect(hellStatus?.status).toBe('partial')
    expect(hellStatus?.plan.possible).toBe(false)
    expect(hellStatus?.plan.reason).toMatch(/passive slot/)
    expect(hell.insights.some((i) => i.tone === 'warn' && /passive slots are full/.test(i.text))).toBe(true)
  })

  it('lets no-slot gift passives (Amimic) skip the six-slot limit', () => {
    let build = make()
    for (const id of ['might', 'armor', 'health', 'recovery', 'cooldown', 'area']) build = click(build, id).build
    expect(evaluate(index, build).freePassiveSlots).toBe(0)
    const added = click(build, 'amimic')
    expect(added.build.passives).toEqual(expect.arrayContaining(['amimic']))
    const ev = evaluate(index, added.build)
    expect(ev.usedPassiveSlots).toBe(6)
    expect(ev.freePassiveIds).toEqual(['amimic'])
    expect(ev.passiveSlots.some((s) => s.id === 'amimic')).toBe(false)
    expect(ev.available.get('amimic')?.source).toBe('slot')
  })

  it('gives Amimic Valkyrie three extra passive slots', () => {
    const ev = evalOf({ passives: ['amimicvalkyrie'] })
    expect(ev.usedPassiveSlots).toBe(0)
    expect(ev.maxPassiveSlots).toBe(9)
    expect(ev.freePassiveSlots).toBe(9)
  })
})

describe('arcanas', () => {
  it('reports which build items each arcana empowers', () => {
    const ev = evalOf({ weapons: ['whip', 'firewand'], passives: ['health', 'might'], arcanas: ['arcana19', 'arcana16', 'arcana17'] })
    const fire = ev.arcanaBoosts.find((b) => b.arcanaId === 'arcana19')
    expect(fire?.boostedIds).toEqual(expect.arrayContaining(['firewand', 'firewand_']))
    const slash = ev.arcanaBoosts.find((b) => b.arcanaId === 'arcana16')
    expect(slash?.boostedIds).toEqual(expect.arrayContaining(['whip', 'whip_']))
    expect(ev.arcanaBoosts.some((b) => b.arcanaId === 'arcana17')).toBe(false) // Lost & Found Painting has no item list
    expect(ev.arcanaSlots.map((s) => s.id)).toEqual(['arcana19', 'arcana16', 'arcana17'])
  })

  it('lets VI - Moonlight Bolero lift the Arcana cap, and trims excess picks when it is removed', () => {
    let build = make()
    for (const id of ['darkana6', 'arcana1', 'arcana2', 'arcana3', 'arcana4']) build = click(build, id).build
    expect(build.arcanas).toHaveLength(5)
    const ev = evaluate(index, build)
    expect(ev.maxArcanas).toBe(99)
    const removed = run(build, { type: 'removeSlot', id: 'darkana6' })
    expect(removed.build.arcanas).toEqual(['arcana1', 'arcana2', 'arcana3'])
    expect(removed.notice?.text).toMatch(/no longer fits/)
    expect(clampBuild(index, removed.build).dropped).toEqual([])
  })

  it('limits Arcana picks to three by default', () => {
    let build = make()
    for (const id of ['arcana1', 'arcana2', 'arcana3']) build = click(build, id).build
    const refused = click(build, 'arcana4')
    expect(refused.build).toBe(build)
    expect(refused.notice?.tone).toBe('warn')
  })
})

describe('slot and pick limits (co-op, characters, modes)', () => {
  const partLabels = (limit: { parts: Array<{ label: string; value: number }> }) => limit.parts.map((part) => `${part.label} ${part.value}`)

  it('co-op / Party Mode reduces weapon and passive slots per player (2/3/4 players → 4/3/2)', () => {
    const two = evalOf({ players: 2 })
    expect(two.maxWeaponSlots).toBe(4)
    expect(two.maxPassiveSlots).toBe(4)
    expect(two.maxArcanas).toBe(3) // Arcana picks are shared, not reduced
    expect(partLabels(two.limits.weapons)).toEqual(['Co-op · 2 players 4'])
    expect(partLabels(two.limits.passives)).toEqual(['Co-op · 2 players 4'])
    expect(two.insights.some((i) => /2-player game each player has 4 weapon slots/.test(i.text))).toBe(true)

    expect(evalOf({ players: 3 }).maxWeaponSlots).toBe(3)
    expect(evalOf({ players: 3 }).maxPassiveSlots).toBe(3)
    expect(evalOf({ players: 4 }).maxWeaponSlots).toBe(2)
    expect(evalOf({ players: 4 }).maxPassiveSlots).toBe(2)
    expect(evalOf({ players: 1 }).maxWeaponSlots).toBe(6)

    // Perkeo ignores the passive reduction but still loses weapon slots
    const perkeo = evalOf({ characterId: 'perkeo', players: 4 })
    expect(perkeo.maxPassiveSlots).toBe(100)
    expect(perkeo.maxWeaponSlots).toBe(2)
  })

  it('a 5th weapon is refused in 2-player co-op', () => {
    let build = make({ players: 2 })
    for (const id of ['whip', 'knife', 'axe', 'garlic']) build = click(build, id).build
    expect(build.weapons).toHaveLength(4)
    const refused = click(build, 'cross')
    expect(refused.build).toBe(build)
    expect(refused.notice?.text).toMatch(/All 4 weapon slots are in use/)
  })

  it('Engineer Gino gets 3 extra passive slots (9 total, usable in play)', () => {
    const ev = evalOf({ characterId: 'engineer' })
    expect(ev.maxPassiveSlots).toBe(9)
    expect(partLabels(ev.limits.passives)).toEqual(['Base passive slots 6', 'Engineer Gino 3'])
    let build = make({ characterId: 'engineer' })
    for (const id of ['might', 'armor', 'health', 'recovery', 'cooldown', 'area', 'speed', 'duration', 'amount']) build = click(build, id).build
    expect(evaluate(index, build).freePassiveSlots).toBe(0)
    expect(click(build, 'wings').build).toBe(build)
  })

  it('Congregation turns Revivals into passive slots (Tiragisú +2, Awake +3, Academy Badge +2, Pearl magatama +2)', () => {
    expect(evalOf({ characterId: 'congregation' }).maxPassiveSlots).toBe(6)
    const tiragisu = evalOf({ characterId: 'congregation', passives: ['revival'] })
    expect(tiragisu.maxPassiveSlots).toBe(8)
    const withAwake = evalOf({ characterId: 'congregation', passives: ['revival'], arcanas: ['arcana4'] })
    expect(withAwake.maxPassiveSlots).toBe(11)
    const all = evalOf({ characterId: 'congregation', passives: ['revival', 'badge', 'pearlmagatama'], arcanas: ['arcana4'] })
    expect(all.maxPassiveSlots).toBe(15)
    expect(all.limits.passives.parts.find((p) => p.label === 'Congregation')?.detail).toMatch(/Tiragisú \+2.*Awake \+3.*Academy Badge \+2.*Pearl magatama \+2/)
    // No Congregation without the character
    expect(evalOf({ passives: ['revival'], arcanas: ['arcana4'] }).maxPassiveSlots).toBe(6)
  })

  it('Inverse Mode adds one Arcana pick for everyone, and only then', () => {
    expect(evalOf({ inverse: true }).maxArcanas).toBe(4)
    expect(evalOf({ inverse: true }).limits.arcanas.parts.some((p) => p.label === 'Inverse Mode' && p.value === 1)).toBe(true)
    let build = make({ inverse: true })
    for (const id of ['arcana1', 'arcana2', 'arcana3', 'arcana4']) build = click(build, id).build
    expect(build.arcanas).toHaveLength(4)
    expect(click(build, 'arcana5').build).toBe(build)

    // Queen Sigma + Inverse Mode = 6 picks
    expect(evalOf({ characterId: 'sigma', inverse: true }).maxArcanas).toBe(6)
  })

  it('Nathan Graves: 5 picks plus his built-in IV - Awake', () => {
    const ev = evalOf({ characterId: 'nathan5' })
    expect(ev.maxArcanas).toBe(5)
    expect(ev.fixedArcanaIds).toEqual(['arcana4'])
    expect(ev.usedArcanas).toBe(0)
    expect(ev.arcanaSlots[0]).toEqual({ id: 'arcana4', fixed: true })
    expect(partLabels(ev.limits.arcanas)).toEqual(['Base Arcana picks 3', 'Nathan Graves 2'])
    // Built-in Awake is active for boosts as well (it empowers e.g. Spinach's Might)
    expect(evalOf({ characterId: 'nathan5', passives: ['might'] }).arcanaBoosts.find((b) => b.arcanaId === 'arcana4')?.boostedIds).toContain('might')
    expect(evalOf({ characterId: 'nathan5', inverse: true }).maxArcanas).toBe(6)
  })

  it('Chaos: 21 built-in Arcanas, only the starting pick, and their boosts are live', () => {
    const ev = evalOf({ characterId: 'chaos5' })
    expect(ev.maxArcanas).toBe(1)
    expect(ev.fixedArcanaIds).toHaveLength(21)
    expect(ev.fixedArcanaIds).not.toContain('arcana0')
    expect(ev.freeArcanas).toBe(1)
    expect(ev.arcanaSlots).toHaveLength(21)
    // Chaos starts with Infinite Corridor, which some built-in Arcanas empower
    expect(ev.fixedWeaponIds).toEqual(['lancet_'])
    expect(ev.arcanaBoosts.find((b) => b.arcanaId === 'arcana12')?.boostedIds).toContain('lancet_')

    let build = make({ characterId: 'chaos5' })
    build = click(build, 'arcana0').build
    expect(build.arcanas).toEqual(['arcana0'])
    expect(click(build, 'arcana1').build).toBe(build)
  })

  it('Eudaimonia Machine disables Arcana picks; switching there trims picked Arcanas', () => {
    const ev = evalOf({ stageId: 'eudaimoniamachine' })
    expect(ev.maxArcanas).toBe(0)
    expect(ev.freeArcanas).toBe(0)
    expect(ev.limits.arcanas.parts[0].label).toBe('Eudaimonia Machine')
    const refused = click(make({ stageId: 'eudaimoniamachine' }), 'arcana1')
    expect(refused.notice?.text).toMatch(/disabled/)

    // Switching from Mad Forest (with an Arcana picked) to Eudaimonia Machine drops the pick
    let build = make({ stageId: 'forest' })
    build = click(build, 'arcana1').build
    const switched = run(build, { type: 'setStage', id: 'eudaimoniamachine' })
    expect(switched.build.arcanas).toEqual([])
    expect(switched.notice?.text).toMatch(/no longer fits/)
  })

  it('Room 1665 only notes the missing starting pick', () => {
    const ev = evalOf({ stageId: 'room1665' })
    expect(ev.maxArcanas).toBe(3)
    expect(ev.insights.some((i) => /Room 1665: no starting Arcana pick/.test(i.text))).toBe(true)
  })

  it('accepts characters whose starting weapon is already evolved or a union (Leda, Megalo Sargon, Chaos)', () => {
    const leda = evalOf({ characterId: 'leda' })
    expect(leda.fixedWeaponIds).toEqual(['magicwand_'])
    expect(leda.weaponSlots).toHaveLength(1)
    expect(leda.weaponSlots[0]).toMatchObject({ baseId: 'magicwand_', fixed: true, resultId: null })
    expect(leda.available.get('magicwand_')?.source).toBe('character')
    expect(leda.usedWeaponSlots).toBe(1)

    const megasargon = evalOf({ characterId: 'megalosargon' })
    expect(megasargon.fixedWeaponIds).toEqual(['firestall'])
    expect(megasargon.weaponSlots[0]).toMatchObject({ baseId: 'firestall', fixed: true })
    expect(megasargon.usedWeaponSlots).toBe(1)
  })

  it('Sargon drafts FireFall, FireBall and FireWall → Fire Stall union merges them and frees 2 slots', () => {
    const ev = evalOf({ characterId: 'sargon' })
    expect(ev.fixedWeaponIds).toEqual(['firefall', 'fireball', 'firewall'])
    expect(ev.readyIds.has('firestall')).toBe(true)
    expect(ev.weaponSlots).toHaveLength(1)
    expect(ev.weaponSlots[0]).toMatchObject({ baseId: 'firefall', fixed: true, resultId: 'firestall', mergedFrom: ['fireball', 'firewall'] })
    expect(ev.usedWeaponSlots).toBe(1)
    expect(ev.freedWeaponSlots).toBe(2)
    expect(ev.freeWeaponSlots).toBe(5)
  })

  it('Santa Ladonna’s hidden evolutions replace the drafted trio and free 3 slots', () => {
    // Santa starts with Santa Javelin (fixed slot) — the trio is drafted on top of it
    const ev = evalOf({ characterId: 'santa', weapons: ['water', 'bible', 'cross'] })
    expect(ev.hiddenForms).toEqual(['water_', 'bible_', 'cross_'])
    expect(ev.weaponSlots).toHaveLength(1)
    expect(ev.weaponSlots[0]).toMatchObject({ baseId: 'javelin', fixed: true })
    expect(ev.usedWeaponSlots).toBe(1)
    expect(ev.freedWeaponSlots).toBe(3)
    expect(ev.freeWeaponSlots).toBe(5)
    // Hidden forms cannot be united or used for recipes; they are shown in the notes
    expect(ev.available.has('water_')).toBe(false)
    expect(ev.insights.some((i) => /hidden evolutions/.test(i.text))).toBe(true)

    // Not applied when one of them has already evolved through the normal recipe
    const evolved = evalOf({ characterId: 'santa', weapons: ['water', 'bible', 'cross'], passives: ['magnet'] })
    expect(evolved.hiddenForms).toEqual([])
    expect(evolved.weaponSlots).toHaveLength(4)
    expect(evolved.weaponSlots[1]).toMatchObject({ baseId: 'water', resultId: 'water_' })
    expect(evolved.freedWeaponSlots).toBe(0)

    // Not applied for other characters
    expect(evalOf({ weapons: ['water', 'bible', 'cross'] }).hiddenForms).toEqual([])
  })

  it('treats Weapon Power-Up, Mini Crewmates and gift passives as not using a passive slot', () => {
    for (const id of ['pearlmagatama', 'velvetdodecahedron', 'outersaboteur', 'powerup', 'minicrewmate', 'miniimpostor']) {
      expect(index.byId.get(id)?.noSlot, id).toBe(true)
    }
    let build = make()
    for (const id of ['might', 'armor', 'health', 'recovery', 'cooldown', 'area']) build = click(build, id).build
    const ev0 = evaluate(index, build)
    expect(ev0.freePassiveSlots).toBe(0)
    // still fits at a full passive bar
    for (const id of ['minicrewmate', 'powerup', 'pearlmagatama']) build = click(build, id).build
    const ev = evaluate(index, build)
    expect(build.passives).toEqual(expect.arrayContaining(['minicrewmate', 'powerup', 'pearlmagatama']))
    expect(ev.usedPassiveSlots).toBe(6)
    expect(ev.freeExtraIds).toEqual(expect.arrayContaining(['minicrewmate', 'powerup', 'pearlmagatama']))
    expect(ev.freePassiveIds).toEqual(expect.arrayContaining(['minicrewmate', 'powerup', 'pearlmagatama']))
    expect(click(build, 'wings').build).toBe(build) // a normal 7th passive is still refused
  })

  it('notes chance-based extra sources without turning them into slots', () => {
    // Hail from the Future / Call of a Mad Moon notes
    const hail = evalOf({ weapons: ['whip'], arcanas: ['darkana10'] })
    expect(hail.insights.some((i) => /Hail from the Future drops up to 7 Candyboxes/.test(i.text))).toBe(true)
    expect(hail.maxPassiveSlots).toBe(6)
    // Santa notes
    const santa = evalOf({ characterId: 'santa' })
    expect(santa.insights.some((i) => /Santa Ladonna can find extra Arcanas/.test(i.text))).toBe(true)
    // Nameless Fool note
    const fool = evalOf({ characterId: 'namelessfool' })
    expect(fool.insights.some((i) => /Nameless Fool can gain up to 3 random Darkanas/.test(i.text))).toBe(true)
  })

  it('setRunMode clamps picks that no longer fit and explains the set-up', () => {
    let build = make({ characterId: 'antonio' })
    for (const id of ['knife', 'axe', 'garlic', 'cross', 'water']) build = click(build, id).build
    expect(evaluate(index, build).usedWeaponSlots).toBe(6)
    const coop = run(build, { type: 'setRunMode', players: 2 })
    // 4 slots in 2-player co-op: Whip + 3 picked survive, 2 picks are dropped
    expect(coop.build.players).toBe(2)
    expect(coop.build.weapons).toEqual(['knife', 'axe', 'garlic'])
    expect(evaluate(index, coop.build).usedWeaponSlots).toBe(4)
    expect(coop.notice?.tone).toBe('warn')
    expect(coop.notice?.text).toMatch(/2-player co-op/)
    expect(coop.notice?.text).toMatch(/Dropped 2 pick/)
    // back to solo
    const solo = run(coop.build, { type: 'setRunMode', players: 1 })
    expect(solo.build.players).toBeUndefined()
    expect(evaluate(index, solo.build).maxWeaponSlots).toBe(6)
    // inverse toggle keeps picks and stays through a reset
    const inverse = run(solo.build, { type: 'setRunMode', inverse: true })
    expect(inverse.build.inverse).toBe(true)
    expect(evaluate(index, inverse.build).maxArcanas).toBe(4)
    const reset = run(inverse.build, { type: 'reset' })
    expect(reset.build.weapons).toEqual([])
    expect(reset.build.inverse).toBe(true)
  })

  it('Mindbender relic caps weapons at 1–6 without touching passive slots', () => {
    const ev = evalOf({ weaponLimit: 3 })
    expect(ev.maxWeaponSlots).toBe(3)
    expect(ev.maxPassiveSlots).toBe(6)
    expect(partLabels(ev.limits.weapons)).toEqual(['Base weapon slots 6', 'Mindbender limit -3'])
    expect(ev.limits.weapons.parts[1].detail).toMatch(/cap your weapons at 3/)
    expect(ev.insights.some((i) => /Mindbender relic/.test(i.text))).toBe(true)
    // It only lowers the cap: it can't raise the 6 limit or a lower co-op limit
    expect(evalOf({ weaponLimit: 5, players: 3 }).maxWeaponSlots).toBe(3)
    expect(evalOf({ weaponLimit: 2, players: 3 }).maxWeaponSlots).toBe(2)
    expect(evalOf({ weaponLimit: 6 }).maxWeaponSlots).toBe(6)
    expect(evalOf({ weaponLimit: 6 }).limits.weapons.parts).toHaveLength(1)
    // An ordinary build without it is unaffected
    expect(evalOf({}).maxWeaponSlots).toBe(6)
  })

  it('Mindbender cap blocks extra weapons and setRunMode clamps excess picks', () => {
    let build = make({ characterId: 'antonio', weaponLimit: 3 })
    build = click(build, 'knife').build
    build = click(build, 'axe').build
    expect(evaluate(index, build).usedWeaponSlots).toBe(3)
    const refused = click(build, 'garlic')
    expect(refused.build).toBe(build)
    expect(refused.notice?.text).toMatch(/All 3 weapon slots are in use/)
    const capped = run(make({ characterId: 'antonio', weapons: ['knife', 'axe', 'garlic', 'cross'] }), { type: 'setRunMode', weaponLimit: 2 })
    expect(capped.build.weaponLimit).toBe(2)
    expect(capped.build.weapons).toEqual(['knife'])
    expect(evaluate(index, capped.build).usedWeaponSlots).toBe(2)
    expect(capped.notice?.text).toMatch(/max 2 weapons/)
    expect(capped.notice?.text).toMatch(/Dropped 3 pick/)
  })

  it('Endless Mode only matters with Inverse Mode and lifts the Arcana cap', () => {
    expect(evalOf({ endless: true }).maxArcanas).toBe(3) // no Inverse → no effect
    const both = evalOf({ inverse: true, endless: true })
    expect(both.limits.arcanas.unlimited).toBe(true)
    expect(both.maxArcanas).toBe(99)
    expect(both.limits.arcanas.parts.some((p) => p.label === 'Inverse + Endless')).toBe(true)
    // turning Inverse off also clears Endless
    const off = run(make({ inverse: true, endless: true }), { type: 'setRunMode', inverse: false })
    expect(off.build.inverse).toBeUndefined()
    expect(off.build.endless).toBeUndefined()
    // Endless can't be switched on without Inverse
    expect(run(make(), { type: 'setRunMode', endless: true }).build.endless).toBeUndefined()
  })

  it('Arcanas off disables picks like Eudaimonia Machine but keeps built-in Arcanas active', () => {
    const ev = evalOf({ characterId: 'nathan5', noArcanas: true })
    expect(ev.maxArcanas).toBe(0)
    expect(ev.fixedArcanaIds).toEqual(['arcana4'])
    expect(ev.limits.arcanas.parts[0].label).toBe('Arcanas disabled')
    expect(ev.freeArcanas).toBe(0)
    const refused = click(make({ characterId: 'nathan5', noArcanas: true }), 'arcana1')
    expect(refused.notice?.text).toMatch(/disabled/)
    // no Inverse / Bolero additions while Arcanas are off
    expect(evalOf({ inverse: true, noArcanas: true }).maxArcanas).toBe(0)
    // toggling Arcanas off drops picked Arcanas (built-ins stay)
    let build = make({ characterId: 'nathan5' })
    build = click(build, 'arcana1').build
    const off = run(build, { type: 'setRunMode', noArcanas: true })
    expect(off.build.arcanas).toEqual([])
    expect(off.notice?.text).toMatch(/no longer fit/)
    expect(evaluate(index, off.build).fixedArcanaIds).toEqual(['arcana4'])
  })

  it('Eleanor, Je-Ne-Viv and Annette spawn free ground pickups that feed recipes', () => {
    const eleanor = evalOf({ characterId: 'eleanor' })
    expect(eleanor.available.get('spell2')?.source).toBe('spawned')
    expect(eleanor.available.get('spell3')?.source).toBe('spawned')
    expect(eleanor.available.get('badge')?.source).toBe('spawned')
    // SpellStrom is instantly ready and merges into the single starting-spell slot
    expect(eleanor.readyIds.has('spell_')).toBe(true)
    expect(eleanor.weaponSlots).toHaveLength(1)
    expect(eleanor.weaponSlots[0]).toMatchObject({ baseId: 'spell1', fixed: true, resultId: 'spell_', mergedFrom: [] })
    expect(eleanor.insights.some((i) => /spawns SpellStream, SpellStrike, Academy Badge/.test(i.text))).toBe(true)

    const annette = evalOf({ characterId: 'annette' })
    expect(annette.available.get('peripendulum')?.source).toBe('spawned')
    expect(annette.readyIds.has('clocktower5')).toBe(true)
    expect(annette.weaponSlots).toHaveLength(1)
    expect(annette.weaponSlots[0]).toMatchObject({ baseId: 'endogears', fixed: true, resultId: 'clocktower5' })

    const jeneviv = evalOf({ characterId: 'jeneviv' })
    expect(jeneviv.available.get('spell2')?.source).toBe('spawned')
    expect(jeneviv.readyIds.has('spell_')).toBe(true)
    expect(jeneviv.freeExtraIds).toEqual(expect.arrayContaining(['insatiable', 'spell1', 'spell2', 'spell3']))
  })

  it('notes stage Arma Dio spawns and characters whose 4th options exceed the weapon cap', () => {
    expect(evalOf({ stageId: 'castlevania' }).insights.some((i) => /4 Arma Dio spawns/.test(i.text))).toBe(true)
    expect(evalOf({ stageId: 'galuga' }).insights.some((i) => /3 Arma Dio spawns/.test(i.text))).toBe(true)
    expect(evalOf({ stageId: 'forest' }).insights.some((i) => /Arma Dio/.test(i.text))).toBe(false)
    expect(evalOf({ characterId: 'cornell5' }).insights.some((i) => /Custos weapon/.test(i.text))).toBe(true)
    expect(evalOf({ characterId: 'youngmariarenard' }).insights.some((i) => /4th level-up options/.test(i.text))).toBe(true)
    expect(evalOf({ characterId: 'hector5' }).insights.some((i) => /Familiar Forge/.test(i.text))).toBe(true)
    expect(evalOf({ characterId: 'ziappuntabelpaese' }).insights.some((i) => /Golden Treasure Chests/.test(i.text))).toBe(true)
  })

  it('notes Survarot gold slots, Tiragisú expiry, co-op sharing, Astral events and early Arcana bosses', () => {
    expect(evalOf({ characterId: 'assunta' }).insights.some((i) => /GALActic Survarot card grants \+1 passive slot at 2\.5k, 7\.5k and 15k gold/.test(i.text))).toBe(true)
    expect(evalOf({ characterId: 'secretinodagsson' }).insights.some((i) => /Secretino Dagsson unlocks Survarot drafts/.test(i.text))).toBe(true)
    expect(evalOf({ characterId: 'antonio' }).insights.some((i) => /Survarot/.test(i.text))).toBe(false)
    expect(evalOf({ passives: ['revival'] }).insights.some((i) => /Tiragisú’s passive slot is freed/.test(i.text))).toBe(true)
    expect(evalOf({ stageId: 'astral' }).insights.some((i) => /Astral Stair keeps Random Events switched on/.test(i.text))).toBe(true)
    expect(evalOf({ stageId: 'bosses' }).insights.some((i) => /Arcana bosses appear at 5:00 and 10:00/.test(i.text))).toBe(true)
    expect(evalOf({ characterId: 'antonio', players: 2 }).insights.some((i) => /Share Passives/.test(i.text) && /Arcana picks are shared/.test(i.text))).toBe(true)
  })
})

describe('build actions and sanity', () => {
  it('adds a whole recipe from a picker result click and reports it', () => {
    const result = click(make(), 'sword_') // Sole Solution: Victory Sword + Torrona's Box
    expect(result.build.weapons).toEqual(['sword'])
    expect(result.build.passives).toEqual(['torrona'])
    expect(result.notice?.tone).toBe('good')
    expect(evaluate(index, result.build).readyIds.has('sword_')).toBe(true)
    // clicking again does nothing
    const again = click(result.build, 'sword_')
    expect(again.build).toBe(result.build)
  })

  it('refuses result clicks that do not fit and explains why', () => {
    const full = make({ passives: ['armor', 'recovery', 'cooldown', 'area', 'speed', 'health'] })
    const refused = click(full, 'firewand_') // Hellfire needs Spinach in a full passive bar
    expect(refused.build).toBe(full)
    expect(refused.notice?.tone).toBe('warn')
    expect(refused.notice?.text).toMatch(/passive slot/)
  })

  it('clamps oversized builds from URLs or imports', () => {
    const oversized = make({ weapons: ['whip', 'knife', 'axe', 'garlic', 'cross', 'water', 'runetracer'], passives: ['might', 'armor', 'health', 'recovery', 'cooldown', 'area', 'speed'], arcanas: ['arcana1', 'arcana2', 'arcana3', 'arcana4'] })
    const { build, dropped } = clampBuild(index, oversized)
    expect(build.weapons).toHaveLength(6)
    expect(build.passives).toHaveLength(6)
    expect(build.arcanas).toHaveLength(3)
    expect(dropped).toContain('runetracer')
  })

  it('drops unknown ids and duplicates when sanitising', () => {
    const clean = sanitizeBuild(index, {
      characterId: 'nope',
      weapons: ['whip', 'whip', 'not-a-weapon', 'health', 42],
      passives: ['health', 'health', 'whip'],
      arcanas: ['arcana1', 'arcana1', 'whip'],
      stageId: 'forest',
    })
    expect(clean).toEqual({ weapons: ['whip'], passives: ['health'], arcanas: ['arcana1'], stageId: 'forest' })
  })

  it('excludes a character starting weapon from the picked list when loading a build', () => {
    const clean = sanitizeBuild(index, { characterId: 'antonio', weapons: ['whip', 'knife'], passives: ['health'], arcanas: [] })
    expect(clean.weapons).toEqual(['knife'])
    expect(evaluate(index, clean).usedWeaponSlots).toBe(2)
    expect(evaluate(index, clean).readyIds.has('whip_')).toBe(true)
  })

  it('round-trips builds through the URL hash', () => {
    const build = make({ characterId: 'antonio', weapons: ['knife', 'vento'], passives: ['health', 'speed'], arcanas: ['arcana1'], stageId: 'forest' })
    const hash = encodeBuild(build)
    expect(hash).toContain('c=antonio')
    expect(decodeBuild(index, `#${hash}`)).toEqual(build)
    expect(decodeBuild(index, '#c=antonio&w=nope&p=health')).toEqual({ weapons: [], passives: ['health'], arcanas: [], characterId: 'antonio' })
    expect(decodeBuild(index, '')).toBeNull()
    expect(decodeBuild(index, '#t=strategies')).toBeNull()
  })

  it('round-trips the run set-up (players, Mindbender cap, Inverse/Endless, Arcanas off) through the hash', () => {
    const setup = make({ characterId: 'antonio', weapons: ['knife'], players: 3, inverse: true, endless: true, noArcanas: true, weaponLimit: 4 })
    const hash = encodeBuild(setup)
    expect(hash).toContain('pl=3')
    expect(hash).toContain('wl=4')
    expect(hash).toContain('inv=1')
    expect(hash).toContain('end=1')
    expect(hash).toContain('na=1')
    expect(decodeBuild(index, `#${hash}`)).toEqual(setup)
    // Endless and the cap are validated
    expect(decodeBuild(index, '#c=antonio&pl=9&wl=9&end=1')).toEqual({ weapons: [], passives: [], arcanas: [], characterId: 'antonio' })
    expect(decodeBuild(index, '#c=antonio&wl=0')).toEqual({ weapons: [], passives: [], arcanas: [], characterId: 'antonio' })
    expect(decodeBuild(index, '#c=antonio&wl=6')).toEqual({ weapons: [], passives: [], arcanas: [], characterId: 'antonio' })
  })

  it('credits synergy without needing a stage for basic evolutions', () => {
    const ev = evalOf({ weapons: ['magicwand', 'firewand', 'garlic', 'runetracer'], passives: ['cooldown', 'might', 'recovery', 'armor'] })
    expect([...ev.readyIds].sort()).toEqual(['firewand_', 'garlic_', 'magicwand_', 'runetracer_'].sort())
    expect(ev.usedWeaponSlots).toBe(4)
    expect(ev.usedPassiveSlots).toBe(4)
    expect(ev.freeWeaponSlots).toBe(2)
    expect(ev.freePassiveSlots).toBe(2)
  })
})
