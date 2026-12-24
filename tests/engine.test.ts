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

  it('gives Perkeo 100 passive slots, Avatar a fixed Arcana and 4 picks, Sigma 5 picks', () => {
    const perkeo = evalOf({ characterId: 'perkeo' })
    expect(perkeo.maxPassiveSlots).toBe(100)
    expect(perkeo.fixedWeaponIds).toEqual(['celestialbooster'])

    let avatar = make({ characterId: 'avatar' })
    let ev = evaluate(index, avatar)
    expect(ev.fixedWeaponIds).toEqual(['flame'])
    expect(ev.fixedArcanaIds).toEqual(['arcana19'])
    expect(ev.maxArcanas).toBe(4)
    expect(ev.usedArcanas).toBe(1)
    expect(ev.freeArcanas).toBe(3)
    expect(ev.arcanaSlots[0]).toMatchObject({ id: 'arcana19', fixed: true })
    // 3 more picks fit, the 4th is refused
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

  it('treats hidden character weapons as free extras (no slot used)', () => {
    const cosmo = evalOf({ characterId: 'cosmo' })
    expect(cosmo.fixedWeaponIds).toEqual([])
    expect(cosmo.weaponSlots).toHaveLength(0)
    expect(cosmo.freeWeaponSlots).toBe(6)
    expect(cosmo.available.get('bird1')?.source).toBe('character')
    expect(cosmo.readyIds.has('bird_')).toBe(true) // Peachone + Ebony Wings = Vandalier for free

    const husker = evalOf({ characterId: 'baronhusker' })
    expect(husker.fixedWeaponIds).toEqual([])
    expect(husker.weaponSlots).toHaveLength(0)
    expect(husker.readyIds.has('bird_')).toBe(false) // only Ebony Wings: Peachone is still missing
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

  it('credits synergy without needing a stage for basic evolutions', () => {
    const ev = evalOf({ weapons: ['magicwand', 'firewand', 'garlic', 'runetracer'], passives: ['cooldown', 'might', 'recovery', 'armor'] })
    expect([...ev.readyIds].sort()).toEqual(['firewand_', 'garlic_', 'magicwand_', 'runetracer_'].sort())
    expect(ev.usedWeaponSlots).toBe(4)
    expect(ev.usedPassiveSlots).toBe(4)
    expect(ev.freeWeaponSlots).toBe(2)
    expect(ev.freePassiveSlots).toBe(2)
  })
})
