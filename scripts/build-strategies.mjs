/* Converts research/strategies.json (community builds written with wiki display names)
 * into src/data/strategies.json using the ids of the built dataset.
 *
 * Run: node scripts/build-strategies.mjs
 */
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const readJson = (rel) => JSON.parse(fs.readFileSync(path.join(root, rel), 'utf8'))
const dataset = readJson('src/data/dataset.json')
/* The original 14 strategies plus the follow-up batch (12 more) when present. */
const sourceFiles = ['research/strategies.json', 'research/strategies-extra.json'].filter((rel) => fs.existsSync(path.join(root, rel)))
const batches = sourceFiles.map((rel) => readJson(rel))
const source = {
  researchedAt: batches[0]?.researchedAt,
  gamePatch: batches[0]?.gamePatch,
  strategies: batches.flatMap((batch) => batch.strategies ?? []),
}
const aliases = readJson('data-src/name-aliases.json')

const norm = (s) =>
  String(s ?? '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '')

const byId = new Map(dataset.items.map((item) => [item.id, item]))
const byKind = {}
for (const item of dataset.items) (byKind[item.kind] ??= []).push(item)
const isResultKind = (kind) => ['evolution', 'union', 'gift', 'morph'].includes(kind)

const aliasesBy = {}
for (const section of ['weapon', 'passive', 'character', 'arcana']) {
  aliasesBy[section] = new Map(Object.entries(aliases[section] ?? {}).map(([name, id]) => [norm(name), id]))
}

function lookup(name, section, kinds) {
  const key = norm(name)
  const alias = aliasesBy[section]?.get(key)
  if (alias) return alias
  for (const kind of kinds) {
    const hit = (byKind[kind] ?? []).find((item) => norm(item.name) === key || (item.fullName && norm(item.fullName) === key))
    if (hit) return hit.id
  }
  return null
}

const problems = []
const resolveWeapon = (name, where) => {
  const id = lookup(name, 'weapon', ['weapon', 'evolution', 'union', 'gift', 'morph'])
  if (!id) problems.push(`${where}: unresolved weapon "${name}"`)
  return id
}
const resolvePassive = (name, where) => {
  const id = lookup(name, 'passive', ['passive'])
  if (!id) problems.push(`${where}: unresolved passive "${name}"`)
  return id
}
const resolveArcana = (name, where) => {
  const id = lookup(name, 'arcana', ['arcana'])
  if (!id) problems.push(`${where}: unresolved arcana "${name}"`)
  return id
}
const resolveCharacter = (name, where) => {
  if (!name) return null
  const id = lookup(name, 'character', ['character'])
  if (!id) problems.push(`${where}: unresolved character "${name}"`)
  return id
}
const resolveStage = (name, where) => {
  if (!name) return null
  const id = lookup(name, 'stage', ['stage'])
  if (!id) problems.push(`${where}: unresolved stage "${name}"`)
  return id
}

const strategies = []
const seenIds = new Set()

for (const raw of source.strategies) {
  const where = `strategy ${raw.id}`
  if (seenIds.has(raw.id)) problems.push(`duplicate strategy id ${raw.id}`)
  seenIds.add(raw.id)

  const weapons = (raw.weapons ?? []).map((w) => ({ id: resolveWeapon(w.name, where), note: w.note || undefined }))
  const passives = (raw.passives ?? []).map((p) => ({ id: resolvePassive(p.name, where), note: p.note || undefined }))
  const arcanas = (raw.arcanas ?? []).map((a) => resolveArcana(a, where))

  strategies.push({
    id: raw.id,
    title: raw.title,
    tagline: raw.tagline,
    category: raw.category,
    difficulty: raw.difficulty,
    requiresDlc: [], // filled in by the strategies test / recompute below
    characterId: resolveCharacter(raw.character, where),
    stageId: resolveStage(raw.stage, where),
    weapons,
    passives,
    arcanas,
    whyItWorks: raw.whyItWorks,
    howToPlay: raw.howToPlay,
    sources: raw.sources,
    sourceNotes: raw.sourceNotes || undefined,
  })
}

if (problems.length) {
  console.error('STRATEGY BUILD FAILED')
  for (const p of problems) console.error('  - ' + p)
  process.exit(1)
}

/* Recompute the DLC requirements from what the build actually resolves to. We duplicate the
 * tiny "walk back to base weapons" logic here instead of importing TypeScript. */
function resolvedItems(strategy) {
  const weapons = []
  const passives = []
  const visit = (id, depth = 0) => {
    if (!id || depth > 8) return
    const item = byId.get(id)
    if (!item) return
    if (item.kind === 'weapon') {
      if (!weapons.includes(id)) weapons.push(id)
      return
    }
    const recipe = dataset.recipes.find((r) => r.resultId === id)
    if (!recipe) return
    for (const w of recipe.weapons) visit(w, depth + 1)
    for (const p of recipe.passives) if (!passives.includes(p)) passives.push(p)
  }
  for (const w of strategy.weapons) visit(w.id)
  for (const p of strategy.passives) if (!passives.includes(p.id)) passives.push(p.id)
  return { weapons, passives, items: [...weapons, ...passives, ...strategy.arcanas, strategy.characterId, strategy.stageId].filter(Boolean) }
}

for (const strategy of strategies) {
  const { items } = resolvedItems(strategy)
  const used = new Set()
  for (const id of items) {
    const dlc = byId.get(id)?.dlc
    if (dlc && dlc !== 'base') used.add(dlc)
  }
  strategy.requiresDlc = [...used]

  /* Recomputing from real dependencies is the source of truth; note when research disagreed. */
  const DLC_ALIASES = {
    moonspell: 'moonspell',
    foscari: 'foscari',
    emergencymeeting: 'emergency',
    emergency: 'emergency',
    operationguns: 'operationguns',
    odecaslevania: 'castlevania',
    odecastlevania: 'castlevania',
    castlevania: 'castlevania',
    emeralddiorama: 'emerald',
    emerald: 'emerald',
    antechamber: 'antechamber',
    legacyofthebloodmoon: 'bloodmoon',
    bloodmoon: 'bloodmoon',
  }
  const declared = [...new Set((source.strategies.find((s) => s.id === strategy.id)?.requiresDlc ?? []).filter((d) => d !== 'none').map((d) => DLC_ALIASES[d.replace(/-/g, '').toLowerCase()] ?? d))]
  const computed = [...strategy.requiresDlc]
  const same = computed.length === declared.length && computed.every((d) => declared.includes(d))
  if (!same) console.log(`  note: ${strategy.id}: requiresDlc recomputed as [${computed.join(', ') || 'none'}] (research said [${declared.join(', ') || 'none'}])`)
}

const out = {
  meta: {
    researchedAt: source.researchedAt,
    gamePatch: source.gamePatch,
    generatedAt: new Date().toISOString(),
  },
  strategies,
}
fs.writeFileSync(path.join(root, 'src/data/strategies.json'), JSON.stringify(out, null, 1) + '\n')
console.log(`strategies built: ${strategies.length} -> src/data/strategies.json`)
