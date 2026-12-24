import { describe, expect, it } from 'vitest'
import datasetJson from '../src/data/dataset.json'
import sprites from '../src/data/sprites.json'
import type { Dataset, Item, Recipe } from '../src/lib/types'

const dataset = datasetJson as unknown as Dataset
const byId = new Map(dataset.items.map((item) => [item.id, item]))
const recipeByResult = new Map(dataset.recipes.map((recipe) => [recipe.resultId, recipe]))
const RESULT_KINDS: Array<Item['kind']> = ['evolution', 'union', 'gift', 'morph']

const find = (id: string): Item => {
  const item = byId.get(id)
  if (!item) throw new Error(`missing item ${id}`)
  return item
}
const recipe = (id: string): Recipe => {
  const found = recipeByResult.get(id)
  if (!found) throw new Error(`missing recipe ${id}`)
  return found
}
const sorted = (values: string[]) => [...values].sort()

describe('dataset integrity', () => {
  it('has the expected content counts for patch 1.17', () => {
    const counts: Record<string, number> = {}
    for (const item of dataset.items) counts[item.kind] = (counts[item.kind] ?? 0) + 1
    expect(counts.weapon).toBe(190)
    expect(counts.evolution).toBe(133)
    expect(counts.union).toBe(26)
    expect(counts.gift).toBe(4)
    expect(counts.morph).toBe(5)
    expect(counts.passive).toBe(46)
    expect(counts.arcana).toBe(37)
    expect(counts.character).toBe(232)
    expect(counts.stage).toBe(35)
    expect(dataset.recipes).toHaveLength(168)
    expect(new Set(dataset.items.map((item) => item.id)).size).toBe(dataset.items.length)
  })

  it('resolves every recipe ingredient and result', () => {
    for (const recipe of dataset.recipes) {
      expect(recipe.id).toBe(recipe.resultId)
      const result = find(recipe.resultId)
      expect(result.kind).toBe(recipe.kind)
      expect(RESULT_KINDS).toContain(recipe.kind)
      expect(recipe.weapons.length).toBeGreaterThan(0)
      for (const id of recipe.weapons) {
        expect(['weapon', ...RESULT_KINDS]).toContain(find(id).kind)
      }
      for (const id of recipe.passives) expect(find(id).kind).toBe('passive')
      for (const id of recipe.maxLevelPassives) expect(recipe.passives).toContain(id)
      expect(recipe.consumes).toBe(recipe.kind !== 'gift')
      if (recipe.characterId) expect(find(recipe.characterId).kind).toBe('character')
      expect(recipe.dlc).toBe(result.dlc)
      expect(recipe.weapons).not.toContain(recipe.resultId)
    }
  })

  it('gives every result item exactly one recipe and every recipe a result item', () => {
    const results = dataset.items.filter((item) => RESULT_KINDS.includes(item.kind))
    expect(results).toHaveLength(dataset.recipes.length)
    for (const item of results) expect(recipeByResult.has(item.id)).toBe(true)
  })

  it('never lets two consuming recipes take the same weapon', () => {
    const consumers = new Map<string, string[]>()
    for (const recipe of dataset.recipes) {
      if (!recipe.consumes) continue
      for (const weapon of recipe.weapons) consumers.set(weapon, [...(consumers.get(weapon) ?? []), recipe.resultId])
    }
    const conflicts = [...consumers.entries()].filter(([, list]) => list.length > 1)
    expect(conflicts).toEqual([])
  })

  it('references only existing items from characters, stages and arcanas', () => {
    for (const item of dataset.items) {
      for (const id of item.starts ?? []) expect(byId.has(id), `${item.id}.starts → ${id}`).toBe(true)
      for (const id of item.freeItems ?? []) expect(byId.has(id), `${item.id}.freeItems → ${id}`).toBe(true)
      for (const id of item.pickups ?? []) expect(byId.has(id), `${item.id}.pickups → ${id}`).toBe(true)
      for (const id of item.boosts ?? []) expect(byId.has(id), `${item.id}.boosts → ${id}`).toBe(true)
    }
  })

  it('has a sprite for every item', () => {
    const manifest = sprites as Record<string, string>
    const missing = dataset.items.filter((item) => !item.icon || !manifest[item.id]).map((item) => item.id)
    expect(missing).toEqual([])
    for (const item of dataset.items) {
      expect(item.icon).toBe(`${item.id}.${(sprites as Record<string, string>)[item.id]}`)
    }
    expect(manifest.mrS6).toBe('png')
  })
})

describe('verified recipes (spot checks against the wiki Evolution page)', () => {
  const expects: Array<{ result: string; kind: Recipe['kind']; weapons: string[]; passives?: string[]; max?: string[]; characterId?: string; dlc?: string }> = [
    { result: 'whip_', kind: 'evolution', weapons: ['whip'], passives: ['health'] },
    { result: 'magicwand_', kind: 'evolution', weapons: ['magicwand'], passives: ['cooldown'] },
    { result: 'runetracer_', kind: 'evolution', weapons: ['runetracer'], passives: ['armor'] },
    { result: 'garlic_', kind: 'evolution', weapons: ['garlic'], passives: ['recovery'] },
    { result: 'lancet_', kind: 'evolution', weapons: ['lancet'], passives: ['ring1', 'ring2'], max: ['ring1', 'ring2'] },
    { result: 'laurel_', kind: 'evolution', weapons: ['laurel'], passives: ['sign1', 'sign2'], max: ['sign1', 'sign2'] },
    { result: 'sword_', kind: 'gift', weapons: ['sword'], passives: ['torrona'], max: ['torrona'] },
    { result: 'flame_', kind: 'evolution', weapons: ['flame'], passives: ['torrona'], max: ['torrona'] },
    { result: 'pako_', kind: 'evolution', weapons: ['pako'], passives: ['health'], max: ['health'] },
    { result: 'gunastrophe', kind: 'evolution', weapons: ['ammoappalate'], passives: ['speed'], max: ['speed'] },
    { result: 'wickedrider', kind: 'evolution', weapons: ['chaosrune'], passives: ['duration'], max: ['duration'] },
    { result: 'seasons_', kind: 'evolution', weapons: ['seasons'], passives: ['area'], max: ['area'] },
    { result: 'arrow_', kind: 'evolution', weapons: ['arrow'], passives: ['speed'], max: ['speed'] },
    { result: 'spiritdisturbance', kind: 'evolution', weapons: ['unearthlybolt'], passives: ['revival'], max: ['revival'] },
    { result: 'miracleofmultiplication', kind: 'evolution', weapons: ['penshinfatcha'], passives: [] },
    { result: 'bird_', kind: 'union', weapons: ['bird1', 'bird2'], passives: [] },
    { result: 'guns_', kind: 'union', weapons: ['guns1', 'guns2'], passives: ['revival'] },
    { result: 'vento_', kind: 'union', weapons: ['vento', 'whip_'], passives: [] },
    { result: 'lunarflight', kind: 'union', weapons: ['lunarmight', 'lunarsight', 'lunarbight'], passives: [] },
    { result: 'spell_', kind: 'union', weapons: ['spell1', 'spell2', 'spell3'], passives: [] },
    { result: 'clocktower5', kind: 'union', weapons: ['endogears', 'peripendulum', 'myolift', 'epihead'], passives: [] },
    { result: 'candybox_', kind: 'gift', weapons: ['candybox'], passives: [] },
    { result: 'alucardshield', kind: 'gift', weapons: ['alucardwords'], passives: [] },
    { result: 'universitas', kind: 'gift', weapons: ['volluminatio', 'volumbra'], passives: [] },
    { result: 'animaofmortaccio', kind: 'morph', weapons: ['bone'], passives: ['chaosmalachite'], characterId: 'mortaccio' },
    { result: 'yattadaikarin', kind: 'morph', weapons: ['cherry'], passives: ['chaosrosalia'], characterId: 'cavallo' },
    { result: 'carrozza', kind: 'morph', weapons: ['cart'], passives: ['chaoslazulia'], characterId: 'ramba' },
    { result: 'profusionedamore', kind: 'morph', weapons: ['flowers'], passives: ['chaosaltemanna'], characterId: 'osole' },
    { result: 'hammerdah', kind: 'evolution', weapons: ['marthello'], passives: ['parmaegis'], max: ['parmaegis'], dlc: 'base' },
    { result: 'carnagonheart', kind: 'evolution', weapons: ['garneton'], passives: ['might'], max: ['might'], dlc: 'base' },
    { result: 'onedissertingangel', kind: 'morph', weapons: ['vergamena'], passives: [], characterId: 'realtrio', dlc: 'base' },
    { result: 'naneinferno', kind: 'evolution', weapons: ['infernolatro'], passives: ['outersaboteur'], max: ['outersaboteur'], dlc: 'antechamber' },
    { result: 'swipe_', kind: 'evolution', weapons: ['swipe'], passives: ['miniengineer'], max: ['miniengineer'], dlc: 'emergency' },
    { result: 'longgun_', kind: 'evolution', weapons: ['longgun'], passives: ['powerup'], max: [], dlc: 'operationguns' },
    { result: 'shortgun_', kind: 'evolution', weapons: ['shortgun'], passives: ['speed', 'powerup'], max: [], dlc: 'operationguns' },
    { result: 'cardinalrain', kind: 'evolution', weapons: ['scarletneedle'], passives: ['recovery'], max: ['recovery'], dlc: 'bloodmoon' },
    { result: 'firestall', kind: 'union', weapons: ['firefall', 'fireball', 'firewall'], passives: [], dlc: 'bloodmoon' },
    { result: 'shimmeringsands', kind: 'union', weapons: ['descentintomisery', 'kyrastones'], passives: [], dlc: 'bloodmoon' },
    { result: 'roadtoheaven', kind: 'union', weapons: ['bocce', 'responsiveprayers'], passives: [], dlc: 'bloodmoon' },
  ]

  for (const expected of expects) {
    it(`${expected.result}: ${expected.kind}`, () => {
      const r = recipe(expected.result)
      expect(r.kind).toBe(expected.kind)
      expect(sorted(r.weapons)).toEqual(sorted(expected.weapons))
      expect(sorted(r.passives)).toEqual(sorted(expected.passives ?? []))
      expect(sorted(r.maxLevelPassives)).toEqual(sorted(expected.max ?? []))
      if (expected.characterId) expect(r.characterId).toBe(expected.characterId)
      if (expected.dlc) expect(r.dlc).toBe(expected.dlc)
    })
  }

  it('carries the extra conditions that cannot be modelled as items', () => {
    expect(recipe('onedissertingangel').conditions?.join(' ')).toMatch(/Chaos Jet/)
    expect(recipe('onedissertingangel').conditions?.join(' ')).toMatch(/Reach level 80/)
    expect(recipe('animaofmortaccio').conditions?.join(' ')).toMatch(/Reach level 80/)
    expect(recipe('dresssword').conditions?.join(' ')).toMatch(/Glimmer: Crystalline Carve/)
    expect(recipe('alucardshield').conditions?.join(' ')).toMatch(/6 passives \+ 6 evolutions/)
    expect(recipe('ringsofcalamity').conditions?.join(' ')).toMatch(/5 passives/)
    expect(recipe('candybox_').conditions?.join(' ')).toMatch(/passives \+ evolutions/)
  })
})

describe('items added or corrected for patch 1.17', () => {
  it('contains all new 1.17 content', () => {
    for (const id of ['amberborne', 'cannoneladonna', 'realtrio', 'baronhusker', 'marthello', 'hammerdah', 'garneton', 'carnagonheart', 'vergamena', 'onedissertingangel', 'amimic', 'amimicapollo', 'amimichephaestus', 'amimicomega', 'amimicvalkyrie', 'darkana7', 'darkana14', 'darkana15', 'biggusdiscus']) {
      expect(byId.has(id), id).toBe(true)
    }
  })

  it('models Real Trio and Baron Husker starting kits correctly', () => {
    expect(find('realtrio').starts).toEqual(['vergamena'])
    expect(find('baronhusker').starts ?? []).toEqual([])
    expect(sorted(find('baronhusker').freeItems ?? [])).toEqual(sorted(['bird2', 'pako']))
    expect(find('amberborne').starts).toEqual(['marthello'])
    expect(find('cannoneladonna').starts).toEqual(['garneton'])
    expect(find('cannoneladonna').freeItems).toEqual(['amimicapollo'])
  })

  it('keeps Amimic passives out of the six passive slots', () => {
    for (const id of ['amimic', 'amimicapollo', 'amimichephaestus', 'amimicomega', 'amimicvalkyrie']) {
      expect(find(id).kind).toBe('passive')
      expect(find(id).noSlot, id).toBe(true)
    }
  })

  it('gives Biggus Discus its shop pickups and hidden relics', () => {
    const stage = find('biggusdiscus')
    expect(stage.dlc).toBe('base')
    expect(stage.pickups).toEqual(expect.arrayContaining(['marthello', 'parmaegis', 'might', 'amimic', 'ring1', 'ring2', 'sign1', 'sign2']))
  })

  it('maps the new Darkana boosts to real items', () => {
    expect(find('darkana7').boosts).toHaveLength(43)
    expect(find('darkana7').boosts).toEqual(expect.arrayContaining(['runetracer', 'bone', 'vergamena', 'marthello', 'garneton', 'hammerdah', 'luck']))
    expect(find('darkana14').boosts).toHaveLength(33)
    expect(find('darkana14').boosts).toEqual(expect.arrayContaining(['pentagram', 'bird1', 'bird_', 'hammerdah', 'luck']))
    expect(find('darkana15').boosts ?? []).toEqual([])
  })

  it('uses the short in-game name and keeps the full name for hover/search', () => {
    expect(find('antonio').name).toBe('Antonio')
    expect(find('antonio').fullName).toBe('Antonio Belpaese')
    expect(find('osole').name).toBe("O'Sole")
    expect(find('osole').fullName).toBe("O'Sole Meeo")
    expect(find('cavallo').name).toBe('Yatta Cavallo') // given name, no surname
    expect(find('ramba').name).toBe('Bianca Ramba')
    expect(find('imelda').name).toBe('Imelda')
    expect(find('imelda2').name).toBe('Unblinded Imelda')
    expect(find('poe2').name).toBe('Retired Poe')
    expect(find('poe2').fullName).toBe('Retired Poe Ratcho')
    expect(find('shemoon').name).toBe('She-Moon')
    expect(find('shemoon').fullName).toBe('She-Moon Eeta')
    expect(find('clerici').name).toBe('Suor Clerici')
    expect(find('cosmo').starts ?? []).toEqual([])
    expect(sorted(find('cosmo').freeItems ?? [])).toEqual(['bird1', 'bird2'])
    expect(find('syuuto').starts).toEqual(['night'])
    expect(find('syuuto').freeItems).toEqual(['muramasa'])
    expect(find('avatar').starts).toEqual(['flame', 'arcana19'])
    expect(find('trouser').starts ?? []).toEqual([])
    expect(find('trouser').wildcardStarter).toBe('candybox')
  })

  it('orders characters like the wiki character list (in-game roster order)', () => {
    const characters = dataset.items.filter((item) => item.kind === 'character')
    expect(characters).toHaveLength(232)
    expect(characters.slice(0, 10).map((c) => c.id)).toEqual(['antonio', 'imelda', 'imelda2', 'pasqualina', 'gennaro', 'arca', 'porta', 'lama', 'poe', 'poe2'])
    expect(characters.slice(-4).map((c) => c.id)).toEqual(['jimbo', 'canio', 'chicot', 'perkeo'])
    // base game → base secrets → DLCs in the wiki's list order (Moonspell, Bloodmoon, Foscari, Emergency Meeting, Operation Guns, Ode to Castlevania, Emerald Diorama, Ante Chamber)
    const pos = (id: string) => characters.findIndex((c) => c.id === id)
    const chain = ['exdash', 'miang', 'malicebloodmoon', 'eleanor', 'crewmate', 'bill', 'leon', 'tsunanori', 'lolohissmeowandpurr', 'jimbo', 'perkeo']
    for (let i = 0; i < chain.length - 1; i++) {
      expect(pos(chain[i]), `${chain[i]} before ${chain[i + 1]}`).toBeLessThan(pos(chain[i + 1]))
    }
    expect(pos('antonio')).toBe(0)
    // Sargon's Bloodmoon section sits right after Moonspell and before Tides of the Foscari in the wiki list
    expect(pos('sargon')).toBeLessThan(pos('eleanor'))
  })

  it('gives spawned ground pickups to Eleanor, Je-Ne-Viv and Annette', () => {
    expect(find('eleanor').spawned).toEqual(['spell2', 'spell3', 'badge'])
    expect(find('jeneviv').spawned).toEqual(['spell1', 'spell2', 'spell3'])
    expect(find('annette').spawned).toEqual(['endogears', 'peripendulum', 'myolift', 'epihead'])
  })

  it('flags the Operation Guns stage the old dataset forgot', () => {
    expect(find('galuga').dlc).toBe('operationguns')
    expect(find('lab').dlc).toBe('base')
  })
})
