import { describe, expect, it } from 'vitest'
import datasetJson from '../src/data/dataset.json'
import gifs from '../src/data/gifs.json'
import strategiesJson from '../src/data/strategies.json'
import { createIndex } from '../src/lib/dataset'
import { evaluate } from '../src/lib/engine'
import { clampBuild } from '../src/lib/actions'
import { buildDlcs } from '../src/lib/share'
import { strategyDlcs, strategyModeChips, strategyOffPlannerModes, strategyToBuild } from '../src/lib/strategies'
import type { Dataset, Strategy } from '../src/lib/types'

const index = createIndex(datasetJson as unknown as Dataset, gifs as Record<string, boolean>)
const strategies = (strategiesJson as unknown as { strategies: Strategy[] }).strategies
const byId = (id: string) => strategies.find((s) => s.id === id)!
const buildOf = (id: string) => strategyToBuild(index, byId(id))

describe('community strategies', () => {
  it('ships a healthy, varied set of strategies, each tied to exactly one real guide', () => {
    expect(strategies.length).toBeGreaterThanOrEqual(12)
    expect(new Set(strategies.map((s) => s.id)).size).toBe(strategies.length)
    expect(new Set(strategies.map((s) => s.category)).size).toBeGreaterThanOrEqual(5)
    const baseOnly = strategies.filter((s) => strategyDlcs(index, s).length === 0)
    expect(baseOnly.length).toBeGreaterThanOrEqual(3)
    expect(strategies.some((s) => s.difficulty === 'beginner')).toBe(true)

    // Only real guides: every strategy points at exactly one https guide link, with at least 3 distinct guides used.
    for (const s of strategies) {
      expect(Object.keys(s.guide).sort(), `${s.id} guide keys`).toEqual(
        expect.arrayContaining(['title', 'url']),
      )
      expect(s.guide.url, s.id).toMatch(/^https:\/\//)
      expect(s.guide.title.length, s.id).toBeGreaterThan(5)
      expect(s.guide.author, s.id).toBeTruthy()
      expect((s as unknown as Record<string, unknown>).sources, `${s.id} must not keep multiple sources`).toBeUndefined()
      expect((s as unknown as Record<string, unknown>).sourceNotes, `${s.id} must not keep wiki source notes`).toBeUndefined()
    }
    expect(new Set(strategies.map((s) => s.guide.url)).size).toBeGreaterThanOrEqual(3)
  })

  for (const strategy of strategies) {
    describe(`${strategy.id} — ${strategy.title}`, () => {
      it('has complete, guide-backed editorial content', () => {
        expect(strategy.title.length).toBeGreaterThan(4)
        expect(strategy.tagline.length).toBeGreaterThan(10)
        expect(strategy.whyItWorks.length).toBeGreaterThan(60)
        expect(strategy.howToPlay.length).toBeGreaterThanOrEqual(3)
        expect(strategy.guide.section, `${strategy.id} should name the guide section`).toBeTruthy()
        for (const step of strategy.howToPlay) expect(step.length).toBeGreaterThan(15)
        if (strategy.plannerNotes) for (const note of strategy.plannerNotes) expect(note.length).toBeGreaterThan(15)
      })

      it('lists valid items within the game limits', () => {
        expect(strategy.weapons.length).toBeGreaterThan(0)
        expect(strategy.weapons.length).toBeLessThanOrEqual(strategy.modes?.weaponLimit ?? 6)
        expect(strategy.passives.length).toBeLessThanOrEqual(6)
        for (const weapon of strategy.weapons) expect(['weapon', 'evolution', 'union', 'gift', 'morph'], weapon.id).toContain(index.byId.get(weapon.id)?.kind)
        for (const passive of strategy.passives) expect(index.byId.get(passive.id)?.kind, passive.id).toBe('passive')
        for (const arcana of strategy.arcanas) expect(index.byId.get(arcana)?.kind, arcana).toBe('arcana')
        if (strategy.characterId) expect(index.byId.get(strategy.characterId)?.kind).toBe('character')
        if (strategy.stageId) expect(index.byId.get(strategy.stageId)?.kind).toBe('stage')
      })

      it('resolves into a build the planner accepts without dropping anything, and every listed item is satisfied', () => {
        const raw = strategyToBuild(index, strategy)
        const { build, dropped } = clampBuild(index, raw)
        expect(dropped, `dropped: ${dropped.join(', ')}`).toEqual([])

        const ev = evaluate(index, build)
        expect(ev.usedWeaponSlots).toBeLessThanOrEqual(ev.maxWeaponSlots)
        expect(ev.usedPassiveSlots).toBeLessThanOrEqual(ev.maxPassiveSlots)
        expect(ev.usedArcanas).toBeLessThanOrEqual(ev.maxArcanas)

        const missing: string[] = []
        for (const weapon of strategy.weapons) if (!ev.available.has(weapon.id)) missing.push(`weapon ${weapon.id}`)
        for (const passive of strategy.passives) if (!ev.available.has(passive.id)) missing.push(`passive ${passive.id}`)
        for (const arcana of strategy.arcanas) if (!build.arcanas.includes(arcana)) missing.push(`arcana ${arcana}`)
        if (strategy.characterId && build.characterId !== strategy.characterId) missing.push(`character ${strategy.characterId}`)
        expect(missing).toEqual([])
      })

      it('declares exactly the DLC its items depend on', () => {
        const raw = strategyToBuild(index, strategy)
        expect([...strategy.requiresDlc].sort()).toEqual([...buildDlcs(index, raw)].sort())
      })

      it('applies the guide run modes the planner models', () => {
        const build = buildOf(strategy.id)
        const modes = strategy.modes ?? {}
        expect(Boolean(build.inverse), `${strategy.id} inverse`).toBe(modes.inverse === 'on')
        expect(Boolean(build.endless), `${strategy.id} endless`).toBe(modes.endless === 'on' && modes.inverse === 'on')
        expect(Boolean(build.noArcanas), `${strategy.id} arcanas off`).toBe(modes.arcanas === 'off')
        expect(build.weaponLimit, `${strategy.id} weaponLimit`).toBe(modes.weaponLimit && modes.weaponLimit < 6 ? modes.weaponLimit : undefined)
        expect(build.players, `${strategy.id} players`).toBe(modes.players)
      })
    })
  }

  it('encodes the modes the guides actually state', () => {
    // Bioness's guide-wide baseline for normal builds.
    expect(byId('divine-bloodline-build').modes).toEqual({
      hyper: 'on',
      hurry: 'off',
      arcanas: 'on',
      inverse: 'on',
      endless: 'optional',
      limitBreak: 'on',
    })
    expect(byId('non-dlc-early-game-build').modes).toEqual({ hurry: 'off', arcanas: 'off' })
    expect(byId('non-dlc-early-game-build').arcanas).toEqual([])
    // Gold farm modifiers straight from the guide.
    expect(byId('gold-farm-queen-sigma-no-dlc').modes).toMatchObject({ hyper: 'on', inverse: 'on', endless: 'on', limitBreak: 'off' })
    expect(byId('gold-farm-queen-sigma-no-dlc').stageId).toBe('capella')
    expect(byId('gold-farm-trouser-mid-eggs').modes).toMatchObject({ inverse: 'on', endless: 'on', limitBreak: 'off' })
    expect(byId('gold-farm-trouser-high-eggs').stageId).toBe('bonezone')
    expect(byId('gold-farm-sammy').modes).toMatchObject({ hyper: 'on', inverse: 'on', endless: 'on', limitBreak: 'on', weaponLimit: 1 })
    expect(byId('gold-farm-sammy').characterId).toBe('sammy')
    // Amplify's AFK guide: Hurry conditional, max weapons 3 / 3 / 2, Limit Break off in Part 3.
    expect(byId('afk-gold-farm-queen-sigma').modes).toEqual({
      hyper: 'on',
      hurry: 'optional',
      arcanas: 'on',
      inverse: 'on',
      endless: 'on',
      limitBreak: 'on',
      weaponLimit: 3,
    })
    expect(byId('afk-gold-farm-big-trouser').modes).toMatchObject({ weaponLimit: 3, hurry: 'optional', limitBreak: 'on' })
    expect(byId('afk-gold-farm-il-molise').modes).toEqual({
      hyper: 'on',
      hurry: 'off',
      arcanas: 'on',
      inverse: 'on',
      endless: 'on',
      limitBreak: 'off',
      weaponLimit: 2,
    })
    // Rogue Ranker's beginner builds specify no special modes.
    expect(byId('aoe-survivor-build').modes).toBeUndefined()
  })

  it('loads run modes into the build and respects them when clamping', () => {
    // Queen Sigma + Inverse → 6 Arcana picks, matching Amplify's six-Arcana list.
    const afkSigma = buildOf('afk-gold-farm-queen-sigma')
    expect(afkSigma.inverse).toBe(true)
    expect(afkSigma.endless).toBe(true)
    expect(afkSigma.weaponLimit).toBe(3)
    expect(afkSigma.arcanas).toHaveLength(6)
    const sigmaEv = evaluate(index, afkSigma)
    // Inverse + Endless lets the Merchant sell another Arcana every 30-minute cycle → uncapped.
    expect(sigmaEv.limits.arcanas.unlimited).toBe(true)
    expect(sigmaEv.maxArcanas).toBe(99)
    expect(sigmaEv.usedArcanas).toBe(6)
    expect(sigmaEv.maxWeaponSlots).toBe(3)
    expect(sigmaEv.usedWeaponSlots).toBe(3) // Victory Sword (locked starter) + Greatest Jubilee + Crimson Shroud

    // Sammy: one-weapon limit.
    const sammy = buildOf('gold-farm-sammy')
    expect(sammy.weaponLimit).toBe(1)
    expect(evaluate(index, sammy).maxWeaponSlots).toBe(1)

    // Il Molise: 2 weapons, Inverse + Endless on.
    const molise = buildOf('afk-gold-farm-il-molise')
    expect(molise.weaponLimit).toBe(2)
    expect(molise.inverse).toBe(true)
    expect(molise.endless).toBe(true)
    expect(evaluate(index, molise).usedWeaponSlots).toBe(2)

    // Early game build switches Arcanas off.
    const early = buildOf('non-dlc-early-game-build')
    expect(early.noArcanas).toBe(true)
    expect(early.arcanas).toEqual([])
    expect(evaluate(index, early).maxArcanas).toBe(0)
  })

  it('describes the run modes as chips and reminds the player of modes the planner cannot store', () => {
    const bioness = strategyModeChips(byId('divine-bloodline-build').modes)
    expect(bioness.map((c) => c.label)).toEqual([
      'Hyper ON',
      'Hurry OFF',
      'Arcanas ON',
      'Inverse ON',
      'Endless optional',
      'Limit Break ON',
    ])
    const amplify = strategyModeChips(byId('afk-gold-farm-queen-sigma').modes)
    expect(amplify.map((c) => c.label)).toContain('Max weapons 3')
    expect(amplify.map((c) => c.label)).toContain('Hurry optional')
    expect(strategyModeChips(undefined)).toEqual([])

    expect(strategyOffPlannerModes(byId('divine-bloodline-build').modes)).toBe('Also set in game: Hyper ON · Hurry OFF · Limit Break ON.')
    expect(strategyOffPlannerModes(byId('aoe-survivor-build').modes)).toBeUndefined()
  })
})
