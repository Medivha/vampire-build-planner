/* End-to-end smoke test: drives the real app in headless Chrome and asserts on what a player
 * sees. Requires the dev server (npm run dev) or preview server to be running.
 *
 * Usage: node scripts/e2e-check.mjs [baseUrl]
 */
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import assert from 'node:assert/strict'
import puppeteer from 'puppeteer-core'

const base = process.argv[2] || 'http://127.0.0.1:5173/'
const outDir = path.join(os.tmpdir(), 'opencode', 'shots')
fs.mkdirSync(outDir, { recursive: true })

const executablePath = [process.env.CHROME_PATH, 'C:/Program Files/Google/Chrome/Application/chrome.exe', 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe'].filter(Boolean).find((p) => fs.existsSync(p))
const browser = await puppeteer.launch({ executablePath, headless: true, args: ['--no-sandbox', '--disable-gpu'], defaultViewport: { width: 1440, height: 900 } })

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms))
const errors = []
let failures = 0
let checks = 0

async function step(name, fn) {
  try {
    await fn()
    checks++
    console.log(`  ok  ${name}`)
  } catch (error) {
    failures++
    console.error(`FAIL  ${name}\n      ${error.message.split('\n').join('\n      ')}`)
  }
}

async function newPage(hash = '') {
  const page = await browser.newPage()
  page.on('pageerror', (error) => errors.push(`pageerror: ${error.message}`))
  page.on('console', (message) => {
    if (message.type() === 'error') errors.push(`console: ${message.text()}`)
  })
  await page.goto(base + hash, { waitUntil: 'networkidle0' })
  await page.evaluate(() => localStorage.clear())
  await page.goto(base + hash, { waitUntil: 'networkidle0' })
  await sleep(300)
  return page
}

/** Clicks the first element matching `selector` whose text includes `text`. */
const clickText = async (page, selector, text, { exact = false } = {}) => {
  const ok = await page.evaluate(
    (sel, txt, exactMatch) => {
      const nodes = [...document.querySelectorAll(sel)]
      const el = nodes.find((node) => {
        const value = (node.textContent || '').replace(/\s+/g, ' ').trim()
        return exactMatch ? value === txt : value.includes(txt)
      })
      if (!el) return false
      el.click()
      return true
    },
    selector,
    text,
    exact,
  )
  assert.ok(ok, `could not find ${selector} with text “${text}”`)
  await sleep(180)
}

/** Clicks a picker tile by its exact item name (the tile also carries ribbon labels). */
const clickTile = async (page, name) => {
  const ok = await page.evaluate((wanted) => {
    const tile = [...document.querySelectorAll('.tile')].find((el) => el.querySelector('.tile-name')?.textContent.trim() === wanted)
    if (!tile) return false
    tile.click()
    return true
  }, name)
  assert.ok(ok, `tile “${name}” not found`)
  await sleep(180)
}

const clickInCard = async (page, cardSelector, cardText, buttonSelector) => {
  const ok = await page.evaluate(
    (cardSel, txt, btnSel) => {
      const card = [...document.querySelectorAll(cardSel)].find((el) => el.textContent.includes(txt))
      const button = card?.querySelector(btnSel)
      if (!button) return false
      button.click()
      return true
    },
    cardSelector,
    cardText,
    buttonSelector,
  )
  assert.ok(ok, `button ${buttonSelector} in ${cardSelector} “${cardText}” not found`)
  await sleep(300)
}

const text = (page, selector) => page.evaluate((sel) => [...document.querySelectorAll(sel)].map((el) => (el.textContent || '').replace(/\s+/g, ' ').trim()), selector)
const count = (page, selector) => page.evaluate((sel) => document.querySelectorAll(sel).length, selector)
const typeInto = async (page, selector, value) => {
  const input = await page.$(selector)
  await input.click({ clickCount: 3 })
  await page.keyboard.type(value)
  await sleep(260)
}

const readyNames = (page) => text(page, '.syn-row-ready .syn-title')
const nextNames = (page) => text(page, '.syn-row-next:not(.is-compact) .syn-title')
const slotNames = (page) => text(page, '.wslot:not(.wslot-empty) .wslot-name')
const passiveNames = (page) => text(page, '.pslot:not(.pslot-empty) .pslot-name')
const tally = (page) => text(page, '.tally')

/* ------------------------------------------------------------------ flow 1: build from scratch */
console.log('\nFlow 1 — pick a character, weapons and passives through real clicks')
const page = await newPage()

await step('planner fills the viewport without page scroll at 1440x900', async () => {
  const metrics = await page.evaluate(() => ({ sw: document.documentElement.scrollWidth, sh: document.documentElement.scrollHeight, iw: innerWidth, ih: innerHeight }))
  assert.ok(metrics.sw <= metrics.iw, `horizontal overflow ${metrics.sw} > ${metrics.iw}`)
  assert.ok(metrics.sh <= metrics.ih, `vertical overflow ${metrics.sh} > ${metrics.ih}`)
  // the build panel's own scroller must not need to scroll either on an empty (and later filled) build
  const bp = await page.evaluate(() => {
    const el = document.querySelector('.bp-scroll')
    return { scroll: el.scrollHeight, client: el.clientHeight }
  })
  assert.ok(bp.scroll <= bp.client + 1, `build panel overflows: ${bp.scroll} > ${bp.client}`)
})

await step('choosing Antonio locks Whip into slot 1 and suggests Bloody Tear', async () => {
  await clickText(page, '.picker-tab', 'Characters')
  await clickTile(page, 'Antonio')
  assert.deepEqual(await slotNames(page), ['Whip'])
  assert.match((await text(page, '.char-name'))[0], /^Antonio\b/)
  // the full name lives on the hover card, not on the tile or character header
  await (await page.$('.char-card-btn')).hover()
  await sleep(450)
  assert.match((await text(page, '.tooltip'))[0], /Antonio Belpaese/)
  await page.mouse.move(5, 5)
  await sleep(200)
  assert.equal(await count(page, '.wslot.is-fixed .wslot-lock'), 1, 'fixed slot should show a lock')
  const next = await nextNames(page)
  assert.ok(next.includes('Bloody Tear'), `next steps: ${next.join(', ')}`)
})

await step('adding Fire Wand, Spinach and Hollow Heart completes Hellfire and Bloody Tear', async () => {
  await clickText(page, '.picker-tab', 'Weapons')
  await clickTile(page, 'Fire Wand')
  await clickText(page, '.picker-tab', 'Passives')
  await clickTile(page, 'Spinach')
  let ready = await readyNames(page)
  assert.deepEqual(ready, ['Hellfire'])
  await clickTile(page, 'Hollow Heart')
  ready = await readyNames(page)
  assert.ok(ready.includes('Bloody Tear') && ready.includes('Hellfire'), `ready: ${ready.join(', ')}`)
  assert.deepEqual(await slotNames(page), ['Bloody Tear', 'Hellfire'])
  assert.deepEqual(await passiveNames(page), ['Spinach', 'Hollow Heart'])
  assert.match((await text(page, '.bp-count'))[0], /2\s*\/\s*6/)
})

await step('slot tooltip explains the drafted base weapon', async () => {
  const slot = await page.$('.wslot.is-evolved')
  await slot.hover()
  await sleep(450)
  assert.equal(await count(page, '.tooltip'), 1)
  const tip = (await text(page, '.tooltip'))[0]
  assert.match(tip, /Bloody Tear/)
  assert.match(tip, /Drafted as: Whip/)
  await page.mouse.move(5, 5)
  await sleep(250)
})

await step('completing Thousand Edge from Next steps adds Bracer and evolves Knife', async () => {
  await clickText(page, '.picker-tab', 'Weapons')
  await clickTile(page, 'Knife')
  const next = await nextNames(page)
  assert.ok(next.includes('Thousand Edge'), `next steps: ${next.join(', ')}`)
  const ok = await page.evaluate(() => {
    const row = [...document.querySelectorAll('.syn-row-next')].find((r) => r.textContent.includes('Thousand Edge'))
    const button = row?.querySelector('.syn-complete')
    if (!button) return false
    button.click()
    return true
  })
  assert.ok(ok, 'Thousand Edge had no Complete button')
  await sleep(200)
  assert.ok((await readyNames(page)).includes('Thousand Edge'))
  assert.ok((await passiveNames(page)).includes('Bracer'))
})

await step('normal weapon tiles show which passive their evolution needs', async () => {
  const need = (name) =>
    page.evaluate((wanted) => {
      const tile = [...document.querySelectorAll('.tile')].find((el) => el.querySelector('.tile-name')?.textContent.trim() === wanted)
      return tile?.querySelector('.tile-need')?.textContent.trim() ?? null
    }, name)
  assert.equal(await need('Peachone'), '+ Ebony Wings')
  assert.equal(await need('Pako Battiliar'), '+ Hollow Heart (max)')
  assert.equal(await need('Bracelet'), '→ Bi-Bracelet')
  // Whip is picked and its passive (Hollow Heart) is owned → caption turns green and stays visible
  assert.equal(await need('Whip'), '+ Hollow Heart')
  const whipClass = await page.evaluate(() => {
    const tile = [...document.querySelectorAll('.tile')].find((el) => el.querySelector('.tile-name')?.textContent.trim() === 'Whip')
    return tile?.querySelector('.tile-need')?.className ?? ''
  })
  assert.match(whipClass, /tile-need-green/)
})

await step('"Fits my build" groups tiles by reason, explains every tile and recounts the tabs', async () => {
  await clickText(page, '.filter-toggle', 'Fits my build')
  assert.equal(await count(page, '.fit-guide'), 1, 'fits guide bar should be visible')
  const groups = await text(page, '.fit-title h4')
  assert.ok(groups.includes('Finishes a recipe'), `groups: ${groups.join(', ')}`)
  // results are never duplicated: no "In reach" / "Ready" result tiles in the fits view
  assert.ok(!groups.includes('In reach') && !groups.includes('Ready'), `groups: ${groups.join(', ')}`)
  const tiles = await text(page, '.tile-name')
  assert.ok(tiles.includes('Vento Sacro'), `fits tiles: ${tiles.join(', ')}`)
  assert.ok(!tiles.includes('Fuwalafuwaloo'), 'the Fuwalafuwaloo result tile must not repeat the Vento Sacro pick')
  assert.ok(!tiles.includes('Bloody Tear') && !tiles.includes('Hellfire'), 'completed recipes are not repeated in the picker')
  const captions = await text(page, '.tile-why')
  assert.ok(captions.includes('→ Fuwalafuwaloo'), `captions: ${captions.join(' | ')}`)
  // tab badges now count fitting items instead of the whole catalogue
  const counts = await text(page, '.picker-tab .picker-tab-count')
  assert.equal(counts.length, 5)
  const passiveFits = Number(counts[1])
  assert.ok(passiveFits >= 1 && passiveFits < 20, `passive fit count: ${passiveFits}`)
  // hovering a fitting tile shows the reason in its card
  const tile = await page.$('.tile.has-why')
  await tile.hover()
  await sleep(450)
  const tip = (await text(page, '.tooltip'))[0]
  assert.match(tip, /Why it fits your build/)
  await page.mouse.move(5, 5)
  await sleep(200)
})

await page.screenshot({ path: path.join(outDir, 'e2e-00-fits.png') })

await step('picking the one missing weapon (Vento Sacro) merges into the Fuwalafuwaloo union slot', async () => {
  await clickTile(page, 'Vento Sacro')
  const ready = await readyNames(page)
  assert.ok(ready.includes('Fuwalafuwaloo'), `ready: ${ready.join(', ')}`)
  // Bloody Tear's (fixed) slot now hosts the union; Vento Sacro has no slot of its own
  const slots = await slotNames(page)
  assert.equal(slots[0], 'Fuwalafuwaloo', `slots: ${slots.join(', ')}`)
  assert.equal(slots.filter((s) => s === 'Vento Sacro').length, 0)
  const countText = (await text(page, '.bp-count'))[0]
  assert.match(countText, /3\s*\/\s*6/, `weapon count: ${countText}`)
  const tallyText = (await tally(page)).join(' ')
  assert.match(tallyText, /4 ready/, `tally: ${tallyText}`)
  assert.ok((await text(page, '.syn-note')).some((note) => /Fuwalafuwaloo merges 2 weapons into one slot/.test(note)))
})

await page.screenshot({ path: path.join(outDir, 'e2e-01-union.png') })

await step('the union freed a weapon slot, so a 4th weapon can be added', async () => {
  await clickText(page, '.filter-toggle', 'Fits my build') // back to everything
  await clickTile(page, 'Garlic')
  const slots = await slotNames(page)
  assert.ok(slots.includes('Garlic'), `slots: ${slots.join(', ')}`)
  assert.match((await text(page, '.bp-count'))[0], /4\s*\/\s*6/)
})

await step('hovering a tile shows its info card, and its recipe partners light up', async () => {
  await typeInto(page, '.picker-tools input', 'hellfire')
  const tile = await page.$('.tile')
  await tile.hover()
  await sleep(450)
  assert.equal(await count(page, '.tooltip'), 1)
  const tip = (await text(page, '.tooltip'))[0]
  assert.match(tip, /Hellfire/)
  assert.match(tip, /Fire Wand/)
  await page.mouse.move(5, 5)
  await typeInto(page, '.picker-tools input', '')
  // Put the picker on Passives and hover Spinach: the Hellfire result tile lives in the Weapons tab,
  // so instead hover the ready row's art in the synergy panel and check the tooltip appears
  const art = await page.$('.syn-row-ready .syn-art')
  await art.hover()
  await sleep(450)
  assert.equal(await count(page, '.tooltip'), 1)
  await page.mouse.move(5, 5)
  await sleep(250)
})

await step('removing a passive through its slot Ã— updates synergy', async () => {
  const ok = await page.evaluate(() => {
    const slot = [...document.querySelectorAll('.pslot')].find((el) => el.textContent.includes('Spinach'))
    const button = slot?.querySelector('.slot-x')
    if (!button) return false
    button.click()
    return true
  })
  assert.ok(ok, 'no remove button on Spinach')
  await sleep(200)
  assert.ok(!(await readyNames(page)).includes('Hellfire'))
  assert.ok((await nextNames(page)).includes('Hellfire'))
  assert.ok((await text(page, '.toast')).join(' ').includes('Spinach removed'))
})

await step('the built panel still fits its column without inner scrolling', async () => {
  const bp = await page.evaluate(() => {
    const el = document.querySelector('.bp-scroll')
    return { scroll: el.scrollHeight, client: el.clientHeight }
  })
  assert.ok(bp.scroll <= bp.client + 1, `build panel overflows: ${bp.scroll} > ${bp.client}`)
})

await page.screenshot({ path: path.join(outDir, 'e2e-02-after-removal.png') })

await step('the URL hash always mirrors the build and reopens it in a new tab', async () => {
  const url = page.url()
  assert.match(url, /#.*w=/)
  const page2 = await browser.newPage()
  await page2.setViewport({ width: 1440, height: 900 })
  await page2.goto(url, { waitUntil: 'networkidle0' })
  await sleep(350)
  assert.deepEqual(await slotNames(page2), await slotNames(page))
  assert.deepEqual(await passiveNames(page2), await passiveNames(page))
  await page2.close()
})

/* ------------------------------------------------------------------ flow 2: save, reload, load */
console.log('\nFlow 2 — saving, library, persistence across reloads')
await step('saving through the dialog stores the build and updates the nav badge', async () => {
  await clickText(page, '.topbar .btn-gold', 'Save build')
  assert.equal(await count(page, '.modal'), 1)
  await typeInto(page, '.modal input', 'E2E union test')
  await clickText(page, '.modal .btn-gold', 'Save build')
  await sleep(250)
  assert.equal(await count(page, '.modal'), 0)
  assert.match((await text(page, '.nav-badge'))[0] ?? '', /1/)
})

await step('saved build survives a full reload and loads back into the planner', async () => {
  await page.reload({ waitUntil: 'networkidle0' })
  await sleep(300)
  await clickText(page, '.topnav-btn', 'Saved builds')
  const cards = await text(page, '.saved-card .saved-head h3')
  assert.deepEqual(cards, ['E2E union test'])
  const icons = await count(page, '.saved-card .saved-icons .saved-icon')
  assert.ok(icons >= 6, `expected weapon/passive icons, got ${icons}`)
  await page.screenshot({ path: path.join(outDir, 'e2e-03-saved.png') })
  await clickText(page, '.saved-card .btn-gold', 'Load')
  await sleep(300)
  assert.equal(await count(page, '.planner'), 1)
  const slots = await slotNames(page)
  assert.ok(slots.includes('Fuwalafuwaloo'), `slots after load: ${slots.join(', ')}`)
  const ready = await readyNames(page)
  assert.ok(ready.includes('Fuwalafuwaloo') && ready.includes('Thousand Edge'), `ready after load: ${ready.join(', ')}`)
})

await step('renaming and deleting from the library works', async () => {
  await clickText(page, '.topnav-btn', 'Saved builds')
  await page.evaluate(() => document.querySelector('.saved-card [title="Rename"]').click())
  await sleep(150)
  await typeInto(page, '.rename-form input', 'Renamed build')
  await clickText(page, '.rename-form .btn-gold', 'Save')
  await sleep(200)
  assert.deepEqual(await text(page, '.saved-card .saved-head h3'), ['Renamed build'])
  await page.evaluate(() => document.querySelector('.saved-card [title="Delete"]').click())
  await sleep(120)
  await clickText(page, '.saved-card .btn-danger', 'Delete?')
  await sleep(200)
  assert.equal(await count(page, '.saved-card'), 0)
  assert.equal(await count(page, '.nav-badge'), 0)
})

/* ------------------------------------------------------------------ flow 3: DLC filter */
console.log('\nFlow 3 — DLC visibility filter')
await step('turning DLC off hides its items, turning all on restores them', async () => {
  await clickText(page, '.topnav-btn', 'Planner')
  await clickText(page, '.picker-tab', 'Characters')
  await typeInto(page, '.picker-tools input', '')
  await clickText(page, '.dlc-btn', 'DLC')
  await sleep(200)
  await clickText(page, '.dlc-quick .btn-ghost', 'Base game only')
  await page.keyboard.press('Escape')
  await sleep(200)
  await typeInto(page, '.picker-tools input', 'Eleanor Uziron')
  assert.equal(await count(page, '.tile'), 0, 'DLC character Eleanor Uziron should be hidden with DLC off')
  await typeInto(page, '.picker-tools input', 'Antonio')
  assert.equal(await count(page, '.tile'), 1, 'base game character should still be listed')
  assert.match((await text(page, '.picker-foot-dlc'))[0], /8 DLC hidden/)
  await clickText(page, '.dlc-btn', 'DLC')
  await sleep(200)
  await clickText(page, '.dlc-quick .btn-ghost', 'Enable all')
  await page.keyboard.press('Escape')
  await sleep(150)
  await typeInto(page, '.picker-tools input', 'Eleanor Uziron')
  assert.equal(await count(page, '.tile'), 1, 'DLC character should return with DLC on')
  await typeInto(page, '.picker-tools input', '')
})

/* ------------------------------------------------------------------ flow 4: strategies */
console.log('\nFlow 4 — community strategies')
await step('strategy screen lists the cards and every card is verified', async () => {
  await clickText(page, '.topnav-btn', 'Strategies')
  assert.equal(await count(page, '.strategy-card'), 22)
  const checks = await text(page, '.strategy-check')
  assert.equal(checks.length, 22)
  assert.ok(checks.every((c) => /items verified/.test(c)), `unverified: ${checks.filter((c) => !/verified/.test(c)).join(' | ')}`)
})

await step('every card links to exactly one guide and shows the run modes the guide asks for', async () => {
  // One guide link per card — no pile of wiki sources.
  assert.equal(await count(page, '.strategy-guide'), 22)
  assert.equal(await count(page, '.strategy-sources'), 0)
  const badLinks = await page.evaluate(() =>
    [...document.querySelectorAll('.strategy-guide')].map((a) => a.getAttribute('href') ?? '').filter((href) => !/^https:\/\//.test(href)),
  )
  assert.deepEqual(badLinks, [])

  const bionessCard = await page.evaluate(() => {
    const card = [...document.querySelectorAll('.strategy-card')].find((el) => el.querySelector('.strategy-title')?.textContent.includes('Divine Bloodline Build'))
    return {
      guide: card?.querySelector('.strategy-guide')?.getAttribute('href'),
      guideText: card?.querySelector('.strategy-guide')?.textContent?.replace(/\s+/g, ' ').trim(),
      links: card?.querySelectorAll('a').length,
      modes: [...(card?.querySelectorAll('.mode-chip') ?? [])].map((el) => el.textContent.trim()),
    }
  })
  assert.equal(bionessCard.guide, 'https://steamcommunity.com/sharedfiles/filedetails/?id=3221409140')
  assert.match(bionessCard.guideText ?? '', /Ultimate End Game Build Guide.*Bioness/)
  assert.equal(bionessCard.links, 1, 'only the guide link is an anchor')
  assert.deepEqual(bionessCard.modes, ['Hyper ON', 'Hurry OFF', 'Arcanas ON', 'Inverse ON', 'Endless optional', 'Limit Break ON'])

  const afkMods = await page.evaluate(() => {
    const card = [...document.querySelectorAll('.strategy-card')].find((el) => el.querySelector('.strategy-title')?.textContent.includes('AFK Gold Farm') && el.textContent.includes('Queen Sigma'))
    return [...(card?.querySelectorAll('.mode-chip') ?? [])].map((el) => el.textContent.trim())
  })
  assert.ok(afkMods.includes('Max weapons 3'), `AFK modes: ${afkMods.join(', ')}`)
  assert.ok(afkMods.includes('Hurry optional'), `AFK modes: ${afkMods.join(', ')}`)

  const beginnerModes = await page.evaluate(() => {
    const card = [...document.querySelectorAll('.strategy-card')].find((el) => el.querySelector('.strategy-title')?.textContent.includes('The AoE Survivor'))
    return [...(card?.querySelectorAll('.mode-chip') ?? [])].map((el) => el.textContent.trim())
  })
  assert.deepEqual(beginnerModes, ['Standard run'])
})

await step('expanding “How to play” shows steps, guide section and planner notes', async () => {
  await clickText(page, '.strategy-card .strategy-steps-toggle', 'How to play')
  const list = await count(page, '.strategy-steps-body ol li')
  assert.ok(list >= 3, `steps: ${list}`)
  assert.ok((await count(page, '.strategy-planner-notes p')) >= 1, 'planner notes explain adaptations')
  assert.match((await text(page, '.strategy-srcnote'))[0], /From the guide’s “Core Builds - Powerful/)
  assert.equal(await count(page, '.strategy-steps-body a'), 0, 'no extra links inside the steps')
})

await step('loading a union-heavy strategy fills the planner with all its final weapons ready', async () => {
  await clickText(page, '.topnav-btn', 'Strategies')
  await clickInCard(page, '.strategy-card', 'Wandering the Jet Black Build', '.btn-gold')
  assert.equal(await count(page, '.planner'), 1)
  const slots = await slotNames(page)
  for (const name of ['Muramasa', 'Festive Winds', 'Fuwalafuwaloo', 'Sanctuary', 'Soul Steal', 'Greatest Jubilee']) assert.ok(slots.includes(name), `slots: ${slots.join(', ')} — missing ${name}`)
  const ready = await readyNames(page)
  assert.ok(ready.includes('Fuwalafuwaloo'), `ready: ${ready.join(', ')}`)
  assert.equal(await count(page, '.wslot-empty'), 0, 'all six weapon slots are filled')
  assert.ok((await passiveNames(page)).length <= 6)
  assert.match((await text(page, '.bp-count'))[0], /6\s*\/\s*6/)
  // The guide's run-set-up was applied where the planner models it.
  assert.match((await text(page, '.run-hint'))[0], /Inverse Mode: the Merchant sells one extra Arcana/)
  const onChips = await text(page, '.run-chip.is-on')
  assert.ok(onChips.includes('Inverse Mode'), `on chips: ${onChips.join(', ')}`)
  const toast = (await text(page, '.toast')).join(' ')
  assert.match(toast, /Also set in game: Hyper ON · Hurry OFF · Limit Break ON/)
  await page.screenshot({ path: path.join(outDir, 'e2e-04-strategy-loaded.png') })
})

await step('loading an AFK gold-farm strategy applies its weapon cap, Inverse, Endless and all six Arcanas', async () => {
  await clickText(page, '.topnav-btn', 'Strategies')
  await typeInto(page, '.screen-tools input', 'Part 1')
  const cards = await count(page, '.strategy-card')
  assert.equal(cards, 1, `search “Part 1” should leave one card, got ${cards}`)
  await clickInCard(page, '.strategy-card', 'Queen Sigma', '.btn-gold')
  assert.match((await text(page, '.run-state'))[0], /Modified/)
  const selectValue = await page.$eval('.run-section .run-select', (el) => el.value)
  assert.equal(selectValue, '3', 'max weapons set to 3')
  const onChips = await text(page, '.run-chip.is-on')
  assert.ok(onChips.includes('Inverse Mode') && onChips.includes('Endless'), `on chips: ${onChips.join(', ')}`)
  assert.match((await text(page, '.run-hint'))[0], /Mindbender cap: at most 3 weapons/)
  assert.equal(await count(page, '.aslot:not(.is-builtin):not(.aslot-empty)'), 6, 'six Arcana picks loaded')
  assert.equal(await count(page, '.weapon-grid .wslot:not(.wslot-empty)'), 3, 'capped at 3 weapons')
  assert.deepEqual((await slotNames(page)).slice(0, 1), ['Victory Sword'])
  assert.match((await text(page, '.toast')).join(' '), /Also set in game: Hyper ON · Hurry optional · Limit Break ON/)
})

await step('loading a base-game beginner strategy works end to end as a standard run', async () => {
  await clickText(page, '.topnav-btn', 'Strategies')
  await typeInto(page, '.screen-tools input', '')
  await clickText(page, '.chip-filter', 'Beginner')
  assert.ok((await count(page, '.strategy-card')) >= 3)
  await clickInCard(page, '.strategy-card', 'The AoE Survivor', '.btn-gold')
  await sleep(250)
  const ready = await readyNames(page)
  for (const name of ['La Borra', 'Unholy Vespers', 'Thunder Loop']) assert.ok(ready.includes(name), `ready: ${ready.join(', ')}`)
  assert.equal(ready.length, 3, `ready: ${ready.join(', ')}`)
  assert.match((await text(page, '.run-state'))[0], /Default/)
  assert.deepEqual(await text(page, '.run-chip.is-on'), [])
  assert.equal(await count(page, '.aslot:not(.is-builtin):not(.aslot-empty)'), 0)
  // The guide is Rogue Ranker's beginner guide, linked once on the card.
  await clickText(page, '.topnav-btn', 'Strategies')
  const href = await page.evaluate(() => {
    const card = [...document.querySelectorAll('.strategy-card')].find((el) => el.querySelector('.strategy-title')?.textContent.includes('The AoE Survivor'))
    return card?.querySelector('.strategy-guide')?.getAttribute('href')
  })
  assert.equal(href, 'https://rogueranker.com/vampire-survivors-guide/')
})

await step('the “Only my DLC” filter respects the DLC toggles', async () => {
  await clickText(page, '.topnav-btn', 'Strategies')
  await clickText(page, '.chip-filter', 'All')
  await typeInto(page, '.screen-tools input', '')
  await clickText(page, '.dlc-btn', 'DLC')
  await sleep(250)
  const popoverButtons = await text(page, '.popover .btn-sm')
  assert.ok(popoverButtons.some((b) => b.includes('Base game only')), `popover buttons: ${popoverButtons.join(' | ')}`)
  await clickText(page, '.dlc-quick .btn-ghost', 'Base game only')
  await page.keyboard.press('Escape')
  await sleep(200)
  await clickText(page, '.filter-toggle', 'Only my DLC')
  const cards = await count(page, '.strategy-card')
  assert.ok(cards >= 3 && cards < 22, `only-DLC strategies: ${cards}`)
  await clickText(page, '.filter-toggle', 'Only my DLC')
  await clickText(page, '.dlc-btn', 'DLC')
  await sleep(200)
  await clickText(page, '.dlc-quick .btn-ghost', 'Enable all')
  await page.keyboard.press('Escape')
  await sleep(200)
})

/* ------------------------------------------------------------------ flow 5: real Trio / new 1.17 content */
console.log('\nFlow 5 — patch 1.17 content')
await step('Real Trio shows One Disserting Angel with its Chaos Jet + level 80 conditions', async () => {
  await clickText(page, '.topnav-btn', 'Planner')
  await clickText(page, '.bp-foot .btn-ghost', 'Clear build')
  await clickText(page, '.picker-tab', 'Characters')
  await typeInto(page, '.picker-tools input', 'Real Trio')
  await clickTile(page, 'Real Trio')
  const ready = await readyNames(page)
  assert.ok(ready.includes('One Disserting Angel'), `ready: ${ready.join(', ')}`)
  const condition = (await text(page, '.syn-cond')).join(' | ')
  assert.match(condition, /Chaos Jet/)
  assert.match(condition, /Reach level 80/)
  assert.deepEqual(await slotNames(page), ['One Disserting Angel'])
})

await step('Cannone Ladonna starts with Garneton and the no-slot Amimic Apollo gift', async () => {
  await clickText(page, '.bp-foot .btn-ghost', 'Clear build')
  await typeInto(page, '.picker-tools input', 'Cannone')
  await clickTile(page, 'Cannone Ladonna')
  assert.deepEqual(await slotNames(page), ['Garneton'])
  assert.deepEqual(await passiveNames(page), [])
  assert.equal((await text(page, '.bp-free-label')).length, 1)
  assert.deepEqual(await text(page, '.bp-free .chip-name'), ['Amimic Apollo'])
  assert.match((await text(page, '.tally')).join(' '), /0 ready/)
  assert.ok((await nextNames(page)).includes('Carnagon Heart'))
})

await page.screenshot({ path: path.join(outDir, 'e2e-05-cannone.png') })

await step('adding Spinach completes Carnagon Heart for Cannone Ladonna', async () => {
  await clickText(page, '.picker-tab', 'Passives')
  await clickTile(page, 'Spinach')
  assert.ok((await readyNames(page)).includes('Carnagon Heart'))
  assert.deepEqual(await slotNames(page), ['Carnagon Heart'])
})

await step('Biggus Discus stage adds its shop pickups and hidden relics as free items', async () => {
  await clickText(page, '.bp-foot .btn-ghost', 'Clear build')
  await clickText(page, '.picker-tab', 'Stages')
  await typeInto(page, '.picker-tools input', 'Biggus')
  await clickTile(page, 'Biggus Discus')
  const picks = await page.evaluate(() => [...document.querySelectorAll('.stage-pick')].length)
  assert.ok(picks >= 8, `stage pick icons: ${picks}`)
  assert.match((await text(page, '.stage-note'))[0], /13 free pickups/)
})

await page.close()

/* ------------------------------------------------------------------ flow 6: run set-up & limits */
console.log('\nFlow 6 — left-panel run set-up (co-op, Mindbender, Inverse/Endless, Arcanas off) and limit breakdowns')
const limitsPage = await newPage('#c=antonio&w=knife,axe,garlic,cross,water&p=health,might&a=arcana1')
await step('run set-up lives in the left build panel, visible without opening a popover', async () => {
  assert.equal(await count(limitsPage, '.run-section'), 1, 'one run set-up section')
  assert.equal(await count(limitsPage, '.build-panel .run-section'), 1, 'run set-up is inside the build panel')
  assert.equal(await count(limitsPage, '.topbar .run-btn, .topbar .run-popover'), 0, 'no run controls in the top bar')
  assert.match((await text(limitsPage, '.run-hint'))[0], /Standard run · 6 weapons · 6 passives · 3 Arcana picks/)
  assert.match((await text(limitsPage, '.run-state'))[0], /Default/)
})

await step('co-op party size reduces weapon and passive slots and explains it on hover', async () => {
  assert.equal(await count(limitsPage, '.weapon-grid .wslot'), 6)
  await clickText(limitsPage, '.run-section .seg-btn', '3P', { exact: true })
  assert.equal(await count(limitsPage, '.weapon-grid .wslot'), 3, '3-player co-op shows 3 weapon boxes')
  assert.equal(await count(limitsPage, '.passive-grid .pslot'), 3, '3-player co-op shows 3 passive boxes')
  assert.match((await text(limitsPage, '.run-hint'))[0], /3 players: each player gets 3 weapon and 3 passive slots/)
  assert.match((await text(limitsPage, '.run-state'))[0], /Modified/)
  // Whip + Knife + Axe survive, Garlic/Cross/Santa Water are dropped
  const slots = await slotNames(limitsPage)
  assert.ok(slots.length <= 3, `slots after co-op clamp: ${slots.join(', ')}`)
  // the counter explains the reduced limit
  const countHandle = await limitsPage.evaluateHandle(() => [...document.querySelectorAll('.bp-count')][1])
  await countHandle.asElement().hover()
  await sleep(450)
  const tip = (await text(limitsPage, '.tooltip'))[0]
  assert.match(tip, /Co-op · 3 players/)
  assert.match(tip, /3 passive slots instead of 6/)
  await limitsPage.mouse.move(5, 5)
  await sleep(200)
})

await step('Mindbender max-weapons cap (1–6) lowers only the weapon limit and shows in the breakdown', async () => {
  await limitsPage.select('.run-section .run-select', '2')
  await sleep(250)
  assert.equal(await count(limitsPage, '.weapon-grid .wslot'), 2, 'cap of 2 → 2 weapon boxes')
  assert.equal(await count(limitsPage, '.passive-grid .pslot'), 3, 'passive slots untouched by the weapon cap')
  assert.match((await text(limitsPage, '.run-hint'))[0], /Mindbender cap: at most 2 weapons this run — passive slots stay the same/)
  const countHandle = await limitsPage.evaluateHandle(() => [...document.querySelectorAll('.bp-count')][0])
  await countHandle.asElement().hover()
  await sleep(450)
  const tip = (await text(limitsPage, '.tooltip'))[0]
  assert.match(tip, /Mindbender limit/)
  assert.match(tip, /cap your weapons at 2/)
  await limitsPage.mouse.move(5, 5)
  await sleep(200)
  // solo with the cap still on: 2 weapons, 6 passives
  await clickText(limitsPage, '.run-section .seg-btn', 'Solo', { exact: true })
  assert.equal(await count(limitsPage, '.weapon-grid .wslot'), 2)
  assert.equal(await count(limitsPage, '.passive-grid .pslot'), 6)
  // back to the default 6
  await limitsPage.select('.run-section .run-select', '6')
  await sleep(250)
  assert.equal(await count(limitsPage, '.weapon-grid .wslot'), 6)
  assert.match((await text(limitsPage, '.run-state'))[0], /Default/)
})

await step('Inverse Mode adds an Arcana pick; Endless makes repeat Merchant Arcanas uncapped', async () => {
  await clickText(limitsPage, '.run-section .seg-btn', '3P', { exact: true })
  await clickText(limitsPage, '.run-chip', 'Inverse Mode')
  await sleep(200)
  assert.equal(await count(limitsPage, '.arcana-grid .aslot:not(.is-builtin)'), 4, '3 base picks + 1 Inverse pick = 4 Arcana boxes')
  assert.match((await text(limitsPage, '.run-hint'))[0], /Inverse Mode: the Merchant sells one extra Arcana for 20,000 gold/)
  // Endless is disabled until Inverse is on; once on it lifts the Arcana cap
  await clickText(limitsPage, '.run-chip', 'Endless')
  await sleep(200)
  assert.match((await text(limitsPage, '.run-hint'))[0], /Inverse \+ Endless/)
  assert.match((await text(limitsPage, '.bp-count'))[2], /\/∞/)
  assert.match((await text(limitsPage, '.bp-count'))[2], /no cap/)
  const countHandle = await limitsPage.evaluateHandle(() => [...document.querySelectorAll('.bp-count')][2])
  await countHandle.asElement().hover()
  await sleep(450)
  assert.match((await text(limitsPage, '.tooltip'))[0], /Inverse \+ Endless/)
  await limitsPage.mouse.move(5, 5)
  await sleep(200)
  // turning Endless and Inverse off returns to 3 picks
  await clickText(limitsPage, '.run-chip', 'Endless')
  await clickText(limitsPage, '.run-chip', 'Inverse Mode')
  await clickText(limitsPage, '.run-section .seg-btn', 'Solo', { exact: true })
  assert.equal(await count(limitsPage, '.weapon-grid .wslot'), 6)
  assert.equal(await count(limitsPage, '.arcana-grid .aslot:not(.is-builtin)'), 3)
})

await step('Arcanas off removes picks (built-in Arcanas stay) and the hint explains it', async () => {
  await clickText(limitsPage, '.run-chip', 'Arcanas off')
  await sleep(250)
  assert.equal(await count(limitsPage, '.arcana-grid .aslot:not(.is-builtin)'), 0, 'no Arcana pick boxes when Arcanas are off')
  assert.match((await text(limitsPage, '.run-hint'))[0], /Arcanas are switched off/)
  const tip = (await text(limitsPage, '.bp-count'))[2]
  assert.match(tip, /0\/0/)
  await clickText(limitsPage, '.run-chip', 'Arcanas off')
  await sleep(250)
  assert.equal(await count(limitsPage, '.arcana-grid .aslot:not(.is-builtin)'), 3, 'picks return after switching Arcanas back on')
})

await step('"Fits my build" can exclude the stage and the free items you get there', async () => {
  const fitsStagePage = await newPage('#c=antonio&w=firewand,knife&s=forest')
  await clickText(fitsStagePage, '.filter-toggle', 'Fits my build')
  await clickText(fitsStagePage, '.picker-tab', 'Passives')
  const before = await text(fitsStagePage, '.tile-name')
  assert.ok(before.includes('Bracer'), `before: ${before.join(', ')}`)
  assert.ok(!before.includes('Spinach') && !before.includes('Hollow Heart'), `Mad Forest pickups should count as owned first: ${before.join(', ')}`)

  await clickText(fitsStagePage, '.fit-exclude', 'Exclude stage')
  await sleep(250)
  assert.equal(await fitsStagePage.$eval('.fit-exclude', (el) => el.getAttribute('aria-pressed')), 'true')
  assert.match((await text(fitsStagePage, '.fit-guide'))[0], /Stages and their free pickups are excluded/)
  const after = await text(fitsStagePage, '.tile-name')
  for (const name of ['Spinach', 'Hollow Heart', 'Bracer']) assert.ok(after.includes(name), `after excluding the stage: ${after.join(', ')} — missing ${name}`)
  const captions = await text(fitsStagePage, '.tile-why')
  assert.ok(captions.some((c) => c.includes('Hellfire')), `captions: ${captions.join(' | ')}`)
  assert.ok(captions.some((c) => c.includes('Bloody Tear')), `captions: ${captions.join(' | ')}`)

  // The Stages tab is excluded too: 0 count and an explanatory message with a way back.
  const stageCount = await fitsStagePage.evaluate(() => [...document.querySelectorAll('.picker-tab')].find((b) => b.textContent.includes('Stages'))?.querySelector('.picker-tab-count')?.textContent)
  assert.equal(stageCount, '0')
  await clickText(fitsStagePage, '.picker-tab', 'Stages')
  assert.match((await text(fitsStagePage, '.pick-empty'))[0], /Stages are excluded/)
  await clickText(fitsStagePage, '.pick-empty .btn-ghost', 'Include stages')
  await sleep(250)
  assert.equal(await fitsStagePage.$eval('.fit-exclude', (el) => el.getAttribute('aria-pressed')), 'false')
  assert.doesNotMatch((await text(fitsStagePage, '.pick-empty'))[0] ?? '', /Stages are excluded/)
  await fitsStagePage.close()
})

await step('Engineer Gino shows a 9-slot passive bar with a +3 badge and an explanation', async () => {
  await clickText(limitsPage, '.bp-foot .btn-ghost', 'Clear build')
  await clickText(limitsPage, '.picker-tab', 'Characters')
  await typeInto(limitsPage, '.picker-tools input', 'Engineer Gino')
  await clickTile(limitsPage, 'Engineer')
  assert.equal(await count(limitsPage, '.passive-grid .pslot'), 9, 'Engineer Gino gets 9 passive boxes')
  const counts = await text(limitsPage, '.bp-count')
  assert.match(counts[1], /0\/9/)
  assert.match(counts[1], /\+3/)
  const countHandle = await limitsPage.evaluateHandle(() => [...document.querySelectorAll('.bp-count')][1])
  await countHandle.asElement().hover()
  await sleep(450)
  const tip = (await text(limitsPage, '.tooltip'))[0]
  assert.match(tip, /Engineer Gino/)
  assert.match(tip, /levels 2, 12 and 22/)
  assert.match(tip, /Base passive slots/)
  await limitsPage.mouse.move(5, 5)
})

await step('Chaos collapses 21 built-in Arcanas into one tile and only leaves 1 pick', async () => {
  await clickText(limitsPage, '.bp-foot .btn-ghost', 'Clear build')
  await typeInto(limitsPage, '.picker-tools input', 'Chaos')
  await clickTile(limitsPage, 'Chaos')
  await clickText(limitsPage, '.picker-tab', 'Weapons')
  assert.equal(await count(limitsPage, '.aslot.is-builtin'), 1, 'built-in Arcanas are summarised in one tile')
  assert.match((await text(limitsPage, '.aslot.is-builtin .aslot-name'))[0], /21 built-in/)
  const counts = await text(limitsPage, '.bp-count')
  assert.match(counts[2], /0\/1/)
  assert.match(counts[2], /\+21 built-in/)
  assert.deepEqual(await slotNames(limitsPage), ['Infinite Corridor'])
  // built-in Arcanas still count for boosts
  assert.ok((await text(limitsPage, '.syn-arcana .syn-title')).includes('XII - Out of Bounds'), 'built-in Arcana boost rows are shown')
})

await limitsPage.close()

/* ------------------------------------------------------------------ wrap up */
console.log(`\n${checks} checks passed, ${failures} failed`)
if (errors.length) console.log('Console/page errors:\n' + errors.join('\n'))
await browser.close()
process.exit(failures > 0 || errors.length > 0 ? 1 : 0)

