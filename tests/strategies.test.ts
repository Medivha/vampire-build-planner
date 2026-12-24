import { describe, expect, it } from 'vitest'
import datasetJson from '../src/data/dataset.json'
import gifs from '../src/data/gifs.json'
import strategiesJson from '../src/data/strategies.json'
import { createIndex } from '../src/lib/dataset'
import { evaluate } from '../src/lib/engine'
import { clampBuild } from '../src/lib/actions'
import { buildDlcs } from '../src/lib/share'
import { strategyDlcs, strategyToBuild } from '../src/lib/strategies'
import type { Dataset, Strategy } from '../src/lib/types'

const index = createIndex(datasetJson as unknown as Dataset, gifs as Record<string, boolean>)
const strategies = (strategiesJson as unknown as { strategies: Strategy[] }).strategies

describe('community strategies', () => {
  it('ships a healthy, varied set of strategies', () => {
    expect(strategies.length).toBeGreaterThanOrEqual(12)
    expect(new Set(strategies.map((s) => s.id)).size).toBe(strategies.length)
    expect(new Set(strategies.map((s) => s.category)).size).toBeGreaterThanOrEqual(5)
    const baseOnly = strategies.filter((s) => strategyDlcs(index, s).length === 0)
    expect(baseOnly.length).toBeGreaterThanOrEqual(3)
    expect(strategies.some((s) => s.difficulty === 'beginner')).toBe(true)
  })

  for (const strategy of strategies) {
    describe(`${strategy.id} — ${strategy.title}`, () => {
      it('has complete, sourced editorial content', () => {
        expect(strategy.title.length).toBeGreaterThan(4)
        expect(strategy.tagline.length).toBeGreaterThan(10)
        expect(strategy.whyItWorks.length).toBeGreaterThan(60)
        expect(strategy.howToPlay.length).toBeGreaterThanOrEqual(3)
        expect(strategy.sources.length).toBeGreaterThanOrEqual(1)
        for (const source of strategy.sources) {
          expect(source.url, source.title).toMatch(/^https?:\/\//)
          expect(source.title.length).toBeGreaterThan(2)
        }
      })

      it('lists valid items within the game limits', () => {
        expect(strategy.weapons.length).toBeGreaterThan(0)
        expect(strategy.weapons.length).toBeLessThanOrEqual(6)
        expect(strategy.passives.length).toBeLessThanOrEqual(6)
        expect(strategy.arcanas.length).toBeLessThanOrEqual(3)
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
        expect(ev.usedWeaponSlots).toBeLessThanOrEqual(6)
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
    })
  }
})
