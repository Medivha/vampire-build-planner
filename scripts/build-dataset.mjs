/* Builds src/data/dataset.json from:
 *   research/fork-data.json          base dataset through patch 1.16 (fork of Danmer/vs-build-planner)
 *   research/wiki-recipes.json       all 168 recipes parsed from the wiki's Evolution page (2026-12-24)
 *   data-src/additions-117.json      patch 1.17 items (characters, weapons, results, passives, arcanas, stage)
 *   data-src/name-aliases.json       wiki name -> id exceptions
 *   data-src/recipe-overrides.json   hand corrections on top of the wiki rows
 *   src/data/sprites.json            icon manifest (updated with the 1.17 sprites)
 *   src/data/gifs.json               character walk-animation manifest
 *
 * Run: node scripts/build-dataset.mjs
 */
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const readJson = (rel) => JSON.parse(fs.readFileSync(path.join(root, rel), 'utf8'))
const writeJson = (rel, data) => {
  fs.mkdirSync(path.dirname(path.join(root, rel)), { recursive: true })
  fs.writeFileSync(path.join(root, rel), JSON.stringify(data, null, 1) + '\n')
}

const fork = readJson('research/fork-data.json')
const wiki = readJson('research/wiki-recipes.json')
const additions = readJson('data-src/additions-117.json')
const aliases = readJson('data-src/name-aliases.json')
const overrides = readJson('data-src/recipe-overrides.json')
const mechanics = readJson('data-src/mechanics.json')
const sprites = readJson('src/data/sprites.json')
const gifs = readJson('src/data/gifs.json')

const problems = []
const warnings = []
const info = []
const fail = (message) => problems.push(message)
const warn = (message) => warnings.push(message)

/* ------------------------------------------------------------------ DLCs */

export const DLCS = [
  { id: 'base', name: 'Base Game', short: 'Base', released: '2022-10-20', color: '#d8b25e' },
  { id: 'moonspell', name: 'Legacy of the Moonspell', short: 'Moonspell', released: '2022-12-21', color: '#37b3a4' },
  { id: 'foscari', name: 'Tides of the Foscari', short: 'Foscari', released: '2023-04-13', color: '#4d8fe6' },
  { id: 'emergency', name: 'Emergency Meeting', short: 'Emergency', released: '2023-12-18', color: '#e2574c' },
  { id: 'operationguns', name: 'Operation Guns', short: 'Op. Guns', released: '2024-05-09', color: '#9ab53f' },
  { id: 'castlevania', name: 'Ode to Castlevania', short: 'Castlevania', released: '2024-10-31', color: '#c04a86' },
  { id: 'emerald', name: 'Emerald Diorama', short: 'Emerald', released: '2025-04-10', color: '#35b46b' },
  { id: 'antechamber', name: 'Ante Chamber', short: 'Ante', released: '2025-10-28', color: '#ec8a33' },
  { id: 'bloodmoon', name: 'Legacy of the Bloodmoon', short: 'Bloodmoon', released: '2026-08-28', color: '#9a6bf2' },
]
const DLC_IDS = new Set(DLCS.map((d) => d.id))
const DLC_FLAGS = {
  dlc1: 'moonspell',
  dlc2: 'foscari',
  dlc3: 'emergency',
  dlc4: 'operationguns',
  dlc5: 'castlevania',
  dlc6: 'emerald',
  dlc7: 'antechamber',
  dlc8: 'bloodmoon',
}
const dlcOf = (obj) => {
  for (const [flag, id] of Object.entries(DLC_FLAGS)) if (obj[flag]) return id
  return 'base'
}

const clean = (s) => String(s ?? '').replace(/`/g, "'").replace(/�/g, "'").trim()
const norm = (s) =>
  String(s ?? '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '')

/* ------------------------------------------------------------ 1.17 assets */

let copied = 0
for (const item of additions.items) {
  const png = path.join(root, 'research/assets-117', `${item.id}.png`)
  if (fs.existsSync(png)) {
    fs.mkdirSync(path.join(root, 'public/sprites'), { recursive: true })
    fs.copyFileSync(png, path.join(root, 'public/sprites', `${item.id}.png`))
    sprites[item.id] = 'png'
    copied++
  }
  const gif = path.join(root, 'research/assets-117/gifs', `${item.id}.gif`)
  if (fs.existsSync(gif)) {
    fs.mkdirSync(path.join(root, 'public/characters'), { recursive: true })
    fs.copyFileSync(gif, path.join(root, 'public/characters', `${item.id}.gif`))
    gifs[item.id] = true
    copied++
  }
}
/* The fork's sheet has no icon for the legacy Emerald Diorama secret character Mr. S (mrS6). */
const mrSAsset = path.join(root, 'research/assets-117/mrs6.png')
if (fs.existsSync(mrSAsset)) {
  fs.mkdirSync(path.join(root, 'public/sprites'), { recursive: true })
  fs.copyFileSync(mrSAsset, path.join(root, 'public/sprites/mrS6.png'))
  sprites.mrS6 = 'png'
  copied++
}
const sortedSprites = Object.fromEntries(Object.keys(sprites).sort().map((k) => [k, sprites[k]]))
const sortedGifs = Object.fromEntries(Object.keys(gifs).sort().map((k) => [k, gifs[k]]))
writeJson('src/data/sprites.json', sortedSprites)
writeJson('src/data/gifs.json', sortedGifs)
info.push(`assets: ${copied} new sprite/gif files imported from research/assets-117`)

/* ---------------------------------------------------------------- helpers */

const items = []
const byId = new Map()
function addItem(item) {
  if (byId.has(item.id)) throw new Error(`Duplicate item id while building dataset: ${item.id}`)
  if (!DLC_IDS.has(item.dlc)) throw new Error(`Item ${item.id} has invalid dlc ${item.dlc}`)
  const clean = {}
  for (const [key, value] of Object.entries(item)) {
    if (value === undefined || value === null) continue
    if (Array.isArray(value) && value.length === 0) continue
    clean[key] = value
  }
  if (clean.icon === undefined) clean.icon = sortedSprites[item.id] ? `${item.id}.${sortedSprites[item.id]}` : null
  byId.set(clean.id, clean)
  items.push(clean)
  return clean
}
const missingIcons = []

/* ------------------------------------------------------- fork weapons */

for (const w of fork.weapons) {
  addItem({
    id: w.id,
    name: clean(w.name),
    kind: 'weapon',
    dlc: dlcOf(w),
    description: clean(w.description),
    rarity: w.rarity,
    tips: w.tips ? clean(w.tips) : undefined,
    special: w.special || undefined,
  })
}

/* ------------------------------------------- fork evolutions (results) */

for (const e of fork.evolutions) {
  addItem({
    id: e.id,
    name: clean(e.name),
    kind: 'evolution', // refined from the wiki recipe kind below
    dlc: dlcOf(e),
    description: clean(e.description),
    rarity: e.rarity,
    tips: e.tips ? clean(e.tips) : undefined,
    special: e.special || undefined,
  })
}

/* ------------------------------------------------------ fork passives */

const HIDDEN_STAGE_PASSIVES = new Set(['ring1', 'ring2', 'sign1', 'sign2'])
for (const p of fork.passives) {
  addItem({
    id: p.id,
    name: clean(p.name),
    kind: 'passive',
    dlc: dlcOf(p),
    description: clean(p.description),
    rarity: p.rarity,
    price: typeof p.price === 'number' ? p.price : undefined,
    extra: p.extra || undefined,
    hidden: HIDDEN_STAGE_PASSIVES.has(p.id) || undefined,
    special: p.special || undefined,
  })
}

/* -------------------------------------------------- fork counterparts */

const GEMINI_BASE = {
  bird3: 'bird1',
  bird4: 'bird2',
  guns3: 'guns1',
  guns4: 'guns2',
  cat2: 'cat',
  pooper: 'popper',
  sliver: 'servant',
  tongue2: 'tongue',
  javelin2: 'javelin',
  lass2: 'lass',
}
for (const c of fork.counterparts) {
  if (c.id === 'candybox') {
    /* Candybox is a real (single-use) weapon: Trouser starts with it and it triggers the
       Super Candybox II Turbo gift. */
    addItem({
      id: 'candybox',
      name: 'Candybox',
      kind: 'weapon',
      dlc: 'base',
      description: clean(c.description),
      rarity: 100,
      tips: c.tips ? clean(c.tips) : undefined,
    })
    continue
  }
  if (c.id === 'candybox_') {
    /* Super Candybox II Turbo is a gift (recipe result), added below as a counterpart item for now. */
  }
  addItem({
    id: c.id,
    name: clean(c.name),
    kind: 'counterpart',
    dlc: dlcOf(c),
    description: clean(c.description),
    rarity: c.rarity,
    tips: c.tips ? clean(c.tips) : undefined,
    counterpartOf: GEMINI_BASE[c.id],
  })
}

/* ------------------------------------------------- 1.17 additions: items */

/* Weapons, results, passives and arcanas first: characters and stages reference them. */
const additionOrder = { arcana: 0, weapon: 1, evolution: 1, union: 1, gift: 1, morph: 1, passive: 2, character: 3, stage: 4 }
const additionItems = [...additions.items].sort((a, b) => (additionOrder[a.kind] ?? 9) - (additionOrder[b.kind] ?? 9))
for (const a of additionItems) {
  if (a.kind === 'arcana') continue // added below, once boosts can be resolved
  const kind = a.kind
  addItem({
    id: a.id,
    name: clean(a.name),
    kind,
    dlc: a.dlc,
    description: clean(a.description),
    rarity: a.rarity,
    tips: a.tips ? clean(a.tips) : undefined,
    extra: a.extra || undefined,
    noSlot: a.noSlot || undefined,
    special: a.special || undefined,
    price: typeof a.price === 'number' ? a.price : undefined,
    starts: a.starts?.filter((id) => byId.has(id)),
    freeItems: a.freeItems?.filter((id) => byId.has(id)),
    arcanaNumber: a.arcanaNumber,
    isDarkana: a.isDarkana || undefined,
    pickups: a.pickups?.filter((id) => byId.has(id)),
  })
}

/* ------------------------------------------------------- arcanas (fork) */

const ROMAN = ['0', 'I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI', 'XII', 'XIII', 'XIV', 'XV', 'XVI', 'XVII', 'XVIII', 'XIX', 'XX', 'XXI']
for (const a of fork.arcanas) {
  let name = clean(a.name)
  if (!name.includes(' - ')) {
    const n = Number(a.id.replace(/\D+/g, ''))
    name = `${ROMAN[n] ?? n} - ${name}`
  }
  const boosts = (a.itemIds ?? []).filter((id) => byId.has(id))
  const dropped = (a.itemIds ?? []).filter((id) => !byId.has(id))
  if (dropped.length) warn(`arcana ${a.id}: dropped unknown boost ids: ${dropped.join(', ')}`)
  addItem({
    id: a.id,
    name,
    kind: 'arcana',
    dlc: 'base',
    description: clean(a.description),
    arcanaNumber: name.split(' - ')[0],
    isDarkana: a.id.startsWith('darkana') || undefined,
    boosts,
  })
}

/* --------------------------------------------- arcanas (1.17 additions) */

const aliasFor = (section) => {
  const map = new Map()
  for (const [name, id] of Object.entries(aliases[section] ?? {})) map.set(norm(name), id)
  return map
}
const weaponAliases = aliasFor('weapon')
const passiveAliases = aliasFor('passive')
const characterAliases = aliasFor('character')
const boostAliases = aliasFor('boost')

/* name -> id maps over what exists so far */
const weaponishByName = new Map() // weapons, results, counterparts
const passiveByName = new Map()
for (const item of items) {
  if (item.kind === 'passive') passiveByName.set(norm(item.name), item.id)
  else if (item.kind !== 'arcana' && item.kind !== 'character' && item.kind !== 'stage') weaponishByName.set(norm(item.name), item.id)
}

for (const a of additions.items) {
  if (a.kind !== 'arcana') continue
  const boosts = []
  for (const rawName of a.affectsNames ?? []) {
    const key = norm(rawName)
    const id = boostAliases.get(key) ?? weaponishByName.get(key) ?? passiveByName.get(key)
    if (!id) continue // pickups such as Gold Coin are not build items
    if (!boosts.includes(id)) boosts.push(id)
  }
  addItem({
    id: a.id,
    name: clean(a.name),
    kind: 'arcana',
    dlc: a.dlc,
    description: clean(a.description),
    arcanaNumber: a.arcanaNumber,
    isDarkana: true,
    boosts,
  })
}

/* --------------------------------------------------- characters (fork) */

const HIDDEN_STARTERS = {
  cosmo: ['bird1', 'bird2'],
  megamenya: ['bocce'],
  scorej: ['lightning'],
  megaimpostor: ['tongue'],
}
const HIDDEN_EXTRAS = {
  jeneviv: ['insatiable'],
  syuuto: ['muramasa'],
}

/** In-game style short name: prefix + name ("Antonio", "Yatta Cavallo", "Unblinded Imelda"). */
function characterShortName(c) {
  return clean([c.prefix, c.name].filter(Boolean).join(' '))
}

/** Full name for hover cards and search ("Antonio Belpaese", "Retired Poe Ratcho"). */
function characterFullName(c) {
  return clean([c.prefix, c.name, c.surname].filter(Boolean).join(' '))
}

const forkCharacterNameToId = new Map()
for (const c of fork.characters) {
  const hidden = [...(HIDDEN_STARTERS[c.id] ?? []), ...(HIDDEN_EXTRAS[c.id] ?? [])]
  const rawItems = (c.itemIds ?? []).filter((id) => byId.has(id))
  const unknown = (c.itemIds ?? []).filter((id) => !byId.has(id))
  if (unknown.length) warn(`character ${c.id}: dropped unknown starting items: ${unknown.join(', ')}`)
  let starts = rawItems.filter((id) => !hidden.includes(id))
  /* Big Trouser's Candybox is single-use: it turns into any unlocked base weapon, so it never
     occupies a slot in the finished build. Treat the starting weapon as a wildcard pick. */
  let wildcardStarter
  if (starts.includes('candybox')) {
    starts = starts.filter((id) => id !== 'candybox')
    wildcardStarter = 'candybox'
  }
  /* Short display name vs full name (hover / search). */
  const override = mechanics.characterNames?.[c.id]
  const name = override?.name ?? characterShortName(c)
  const fullName = override ? (override.fullName ?? override.name) : characterFullName(c)
  addItem({
    id: c.id,
    name,
    fullName: fullName !== name ? fullName : undefined,
    kind: 'character',
    dlc: dlcOf(c),
    description: clean(c.description),
    price: typeof c.price === 'number' ? c.price : undefined,
    special: c.special || undefined,
    starts,
    freeItems: hidden.length ? hidden : undefined,
    wildcardStarter,
  })
  forkCharacterNameToId.set(norm(c.name), c.id)
  forkCharacterNameToId.set(norm(characterShortName(c)), c.id)
  forkCharacterNameToId.set(norm(characterFullName(c)), c.id)
}

/* 1.17 characters were added by the generic additions loop above. */

const characterByName = new Map()
for (const item of items) {
  if (item.kind !== 'character') continue
  characterByName.set(norm(item.name), item.id)
  if (item.fullName) characterByName.set(norm(item.fullName), item.id)
}

/* --------------------------------------------------------- stages */

const STAGES_WITHOUT_RELICS = new Set(['bridge', 'whiteout', 'batcountry', 'astral', 'space'])
const RELIC_IDS = ['ring1', 'ring2', 'sign1', 'sign2']
const STAGE_DLC_OVERRIDES = { galuga: 'operationguns' } // Operation Guns stage the fork forgot to flag

for (const s of fork.stages) {
  const own = (s.itemIds ?? []).filter((id) => byId.has(id))
  const unknown = (s.itemIds ?? []).filter((id) => !byId.has(id))
  if (unknown.length) warn(`stage ${s.id}: dropped unknown pickup ids: ${unknown.join(', ')}`)
  let relics = []
  if (STAGES_WITHOUT_RELICS.has(s.id)) relics = s.id === 'batcountry' ? ['ring2'] : []
  else relics = RELIC_IDS
  const pickups = [...own, ...relics.filter((id) => !own.includes(id))]
  addItem({
    id: s.id,
    name: clean(s.name),
    kind: 'stage',
    dlc: STAGE_DLC_OVERRIDES[s.id] ?? dlcOf(s),
    description: clean(s.description),
    pickups,
  })
}
/* ------------------------------------- mechanics overrides (slot rules etc.) */

for (const id of mechanics.noSlotPassives ?? []) {
  const passive = byId.get(id)
  if (!passive || passive.kind !== 'passive') fail(`mechanics.noSlotPassives: ${id} is not a passive item`)
  else passive.noSlot = true
}
for (const [characterId, starts] of Object.entries(mechanics.startOverrides ?? {})) {
  const character = byId.get(characterId)
  if (!character || character.kind !== 'character') fail(`mechanics.startOverrides: unknown character ${characterId}`)
  else character.starts = starts.filter((id) => byId.has(id))
}
for (const [characterId, add] of Object.entries(mechanics.freeItemsAdd ?? {})) {
  if (characterId.startsWith('_')) continue
  const character = byId.get(characterId)
  if (!character || character.kind !== 'character') fail(`mechanics.freeItemsAdd: unknown character ${characterId}`)
  else {
    const before = character.freeItems ?? []
    character.freeItems = [...new Set([...before, ...add.filter((id) => byId.has(id))])]
    if (character.freeItems.length === 0) delete character.freeItems
  }
}
for (const [characterId, add] of Object.entries(mechanics.spawnedAdd ?? {})) {
  if (characterId.startsWith('_')) continue
  const character = byId.get(characterId)
  if (!character || character.kind !== 'character') fail(`mechanics.spawnedAdd: unknown character ${characterId}`)
  else character.spawned = [...new Set([...(character.spawned ?? []), ...add.filter((id) => byId.has(id))])]
}
for (const id of Object.keys(mechanics.arcanePicks ?? {})) {
  if (id.startsWith('_')) continue
  const character = byId.get(id)
  if (!character || character.kind !== 'character') fail(`mechanics.arcanePicks: unknown character ${id}`)
}

/* -------------------------------------------------------- recipes */

function resolveOne(name, kind, where) {
  const key = norm(name)
  let id
  if (kind === 'passive') {
    id = passiveAliases.get(key) ?? passiveByName.get(key)
    if (!id) fail(`unresolved passive "${name}" (${where})`)
    return id
  }
  if (kind === 'weapon') {
    id = weaponAliases.get(key) ?? weaponishByName.get(key)
    if (id && passiveByName.has(key) && !weaponAliases.has(key)) {
      // A weapon ingredient name that only matches a passive is a data bug.
      fail(`weapon "${name}" (${where}) resolves to a passive: ${id}`)
    }
    if (!id) fail(`unresolved weapon "${name}" (${where})`)
    return id
  }
  if (kind === 'result') {
    id = weaponAliases.get(key) ?? weaponishByName.get(key)
    if (!id) fail(`unresolved result "${name}" (${where})`)
    return id
  }
  if (kind === 'character') {
    id = characterAliases.get(key) ?? characterByName.get(key) ?? forkCharacterNameToId.get(key)
    if (!id) fail(`unresolved character "${name}" (${where})`)
    return id
  }
  throw new Error(`unknown resolve kind ${kind}`)
}

const recipes = []
const recipeByResult = new Map()

for (const w of wiki.recipes) {
  const where = `${w.section} / ${w.resultName}`
  const resultId = resolveOne(w.resultName, 'result', where)
  let weapons = (w.weapons ?? []).map((n) => resolveOne(n, 'weapon', where))
  let passives = (w.passives ?? []).map((n) => resolveOne(n, 'passive', where))
  let maxLevelPassives = (w.maxLevelPassives ?? []).map((n) => resolveOne(n, 'passive', where))
  let characterId
  const conditions = []

  for (const req of w.otherRequirements ?? []) {
    if (/^source:\s*treasure chest$/i.test(req)) continue // global rule for evolutions, unions and gifts
    if (w.kind === 'morph') {
      const asCharacter = req.match(/^Character:\s*(.+)$/i)
      if (asCharacter) {
        characterId = resolveOne(asCharacter[1].trim(), 'character', where)
        continue
      }
      const asRelic = req.match(/^Relic:\s*(.+)$/i)
      if (asRelic) {
        const relicName = asRelic[1].trim()
        const relicPassive = passiveAliases.get(norm(relicName)) ?? passiveByName.get(norm(relicName))
        if (relicPassive) {
          // Chaos Malachite & co. are held in the passive inventory (the fork models them as passives).
          if (!passives.includes(relicPassive)) passives.push(relicPassive)
        } else {
          conditions.push(`Requires the ${relicName} relic (Biggus Discus)`)
        }
        continue
      }
    }
    conditions.push(clean(req))
  }

  const recipe = {
    id: resultId,
    resultId,
    kind: w.kind,
    weapons,
    passives: [...new Set(passives)],
    maxLevelPassives: [...new Set(maxLevelPassives)],
    characterId,
    conditions: conditions.length ? conditions : undefined,
    dlc: w.dlc,
    consumes: w.kind !== 'gift',
    section: w.section,
  }

  const override = overrides[resultId]
  if (override) {
    for (const field of ['kind', 'weapons', 'passives', 'maxLevelPassives', 'characterId', 'conditions', 'dlc']) {
      if (field in override) recipe[field] = override[field]
    }
    recipe.consumes = recipe.kind !== 'gift'
    recipe.overridden = true
  }

  if (recipeByResult.has(resultId)) fail(`duplicate recipe result ${resultId}`)
  recipeByResult.set(resultId, recipe)
  recipes.push(recipe)
}

if (problems.length) {
  console.error('BUILD FAILED')
  for (const p of problems) console.error('  - ' + p)
  process.exit(1)
}

/* ------------------------------------- apply recipe kinds to result items */

for (const recipe of recipes) {
  const item = byId.get(recipe.resultId)
  if (!item) {
    fail(`recipe ${recipe.resultId} has no item`)
    continue
  }
  const previous = item.kind
  item.kind = recipe.kind
  // The item's own DLC flag is authoritative for the planner; the wiki section normally agrees.
  if (recipe.dlc !== item.dlc) warn(`recipe ${recipe.resultId}: wiki section dlc ${recipe.dlc} != item dlc ${item.dlc} (kept item dlc)`)
  recipe.dlc = item.dlc
  if (previous !== recipe.kind && previous !== 'evolution' && previous !== 'counterpart') {
    warn(`recipe ${recipe.resultId}: item kind ${previous} -> ${recipe.kind}`)
  }
}
for (const item of items) {
  if (['evolution', 'union', 'gift', 'morph'].includes(item.kind) && !recipeByResult.has(item.id)) {
    fail(`result item ${item.id} (${item.kind}) has no recipe`)
  }
}

/* --------------------------------------------------------- validation */

const VALID_KINDS = new Set(['evolution', 'union', 'gift', 'morph'])
for (const r of recipes) {
  if (!VALID_KINDS.has(r.kind)) fail(`recipe ${r.id}: invalid kind ${r.kind}`)
  if (!r.weapons.length) fail(`recipe ${r.id}: no weapons`)
  for (const id of r.weapons) {
    const it = byId.get(id)
    if (!it) fail(`recipe ${r.id}: unknown weapon ingredient ${id}`)
    else if (!['weapon', 'evolution', 'union', 'gift', 'morph'].includes(it.kind)) fail(`recipe ${r.id}: weapon ingredient ${id} has kind ${it.kind}`)
  }
  for (const id of r.passives) {
    const it = byId.get(id)
    if (!it) fail(`recipe ${r.id}: unknown passive ingredient ${id}`)
    else if (it.kind !== 'passive') fail(`recipe ${r.id}: passive ingredient ${id} has kind ${it.kind}`)
  }
  for (const id of r.maxLevelPassives) {
    if (!r.passives.includes(id)) fail(`recipe ${r.id}: maxLevelPassive ${id} is not among the recipe passives`)
  }
  if (r.characterId) {
    const c = byId.get(r.characterId)
    if (!c || c.kind !== 'character') fail(`recipe ${r.id}: bad characterId ${r.characterId}`)
  }
  if (r.weapons.includes(r.resultId)) fail(`recipe ${r.id}: consumes its own result`)
  if (r.dlc !== byId.get(r.resultId)?.dlc) fail(`recipe ${r.id}: dlc mismatch`)
}

/* A weapon (base or derived) may only be consumed by ONE consuming recipe, otherwise the
   fixpoint in the engine could mark two conflicting recipes as ready. */
const consumers = new Map()
for (const r of recipes) {
  if (!r.consumes) continue
  for (const w of r.weapons) {
    const list = consumers.get(w) ?? []
    list.push(r.id)
    consumers.set(w, list)
  }
}
const consumptionConflicts = [...consumers.entries()].filter(([, list]) => list.length > 1)
for (const [weapon, list] of consumptionConflicts) fail(`weapon ${weapon} is consumed by several recipes: ${list.join(', ')}`)

/* Every result must be reachable from base weapons through the chain. */
function rootsOf(resultId, seen = new Set()) {
  if (seen.has(resultId)) return new Set()
  seen.add(resultId)
  const r = recipeByResult.get(resultId)
  const out = new Set()
  for (const w of r.weapons) {
    if (recipeByResult.has(w) && recipeByResult.get(w).kind !== 'gift') {
      for (const root of rootsOf(w, seen)) out.add(root)
    } else if (!recipeByResult.has(w) || recipeByResult.get(w).kind === 'gift') {
      out.add(w)
    }
  }
  return out
}
for (const r of recipes) {
  const roots = rootsOf(r.id)
  if (roots.size === 0) fail(`recipe ${r.id} has no base weapon root`)
}

for (const item of items) {
  if (!item.icon) missingIcons.push(item.id)
}

/* Every item referenced by characters/stages/arcanas must still exist. */
for (const item of items) {
  for (const field of ['starts', 'freeItems', 'pickups', 'boosts', 'spawned']) {
    for (const id of item[field] ?? []) if (!byId.has(id)) fail(`${item.id}.${field} references unknown ${id}`)
  }
}

/* Characters are emitted in the wiki's character-list order (same as the in-game roster). */
const characterOrder = readJson('data-src/character-order.json')
const characterPosition = new Map(characterOrder.map((id, i) => [id, i]))
for (const item of items) {
  if (item.kind === 'character' && !characterPosition.has(item.id)) fail(`character-order.json is missing ${item.id}`)
}
const orderedItems = [
  ...items.filter((item) => item.kind !== 'character'),
  ...items.filter((item) => item.kind === 'character').sort((a, b) => (characterPosition.get(a.id) ?? 0) - (characterPosition.get(b.id) ?? 0)),
]

if (problems.length) {
  console.error('BUILD FAILED')
  for (const p of problems) console.error('  - ' + p)
  process.exit(1)
}

/* -------------------------------------------------------------- output */

const dataset = {
  meta: {
    patch: additions.patch,
    patchName: additions.patchName,
    gameVersion: '1.17.127',
    generatedAt: new Date().toISOString(),
    sources: [
      'https://vampire.survivors.wiki/w/Evolution (and individual item pages, fetched 2026-12-24)',
      'https://github.com/Danmer/vs-build-planner (base metadata, through the 1.16-era fork henriquemf/vs-build-planner)',
    ],
  },
  dlcs: DLCS,
  /** Character-specific Arcana pick limits (attacks/overrides keyed by character id). */
  arcanePicks: Object.fromEntries(Object.entries(mechanics.arcanePicks ?? {}).filter(([key]) => !key.startsWith('_'))),
  items: orderedItems,
  recipes: recipes.map((r) => {
    const out = { ...r }
    delete out.section
    return out
  }),
}

writeJson('src/data/dataset.json', dataset)

const countByKind = {}
for (const item of items) countByKind[item.kind] = (countByKind[item.kind] ?? 0) + 1
const countByRecipeKind = {}
for (const r of recipes) countByRecipeKind[r.kind] = (countByRecipeKind[r.kind] ?? 0) + 1

console.log('dataset built: src/data/dataset.json')
console.log('  items:', items.length, JSON.stringify(countByKind))
console.log('  recipes:', recipes.length, JSON.stringify(countByRecipeKind))
console.log('  without icon:', missingIcons.length, missingIcons.join(', '))
for (const line of info) console.log('  ' + line)
if (warnings.length) {
  console.log('warnings:')
  for (const w of warnings) console.log('  ! ' + w)
}
