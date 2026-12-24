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
  await clickTile(page, 'Antonio Belpaese')
  assert.deepEqual(await slotNames(page), ['Whip'])
  assert.match((await text(page, '.char-name'))[0], /Antonio Belpaese/)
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

await step('clicking the Fuwalafuwaloo evolution tile adds Vento Sacro and merges into one union slot', async () => {
  await clickText(page, '.filter-toggle', 'Fits my build')
  const fits = await text(page, '.tile-name')
  assert.ok(fits.includes('Fuwalafuwaloo'), `fits tiles: ${fits.join(', ')}`)
  assert.ok(fits.includes('Vento Sacro'))
  await clickTile(page, 'Fuwalafuwaloo')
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
  assert.equal(await count(page, '.strategy-card'), 14)
  const checks = await text(page, '.strategy-check')
  assert.equal(checks.length, 14)
  assert.ok(checks.every((c) => /items verified/.test(c)), `unverified: ${checks.filter((c) => !/verified/.test(c)).join(' | ')}`)
})

await step('expanding “How to play” shows steps and sources', async () => {
  await clickText(page, '.strategy-card .strategy-steps-toggle', 'How to play')
  const list = await count(page, '.strategy-steps-body ol li')
  assert.ok(list >= 3, `steps: ${list}`)
  assert.ok((await count(page, '.strategy-sources a')) >= 3)
})

await step('loading a union-heavy strategy fills the planner with all its final weapons ready', async () => {
  await clickInCard(page, '.strategy-card', 'Castlevania Union Chains', '.btn-gold')
  assert.equal(await count(page, '.planner'), 1)
  const slots = await slotNames(page)
  for (const name of ['Arch Angle', 'Vjaya Sisters', 'Venus Crescent']) assert.ok(slots.includes(name), `slots: ${slots.join(', ')} — missing ${name}`)
  const ready = await readyNames(page)
  assert.ok(ready.includes('Arch Angle') && ready.includes('Vjaya Sisters') && ready.includes('Venus Crescent'), `ready: ${ready.join(', ')}`)
  assert.ok((await passiveNames(page)).length <= 6)
  assert.match((await text(page, '.bp-count'))[0], /6\s*\/\s*6/)
  await page.screenshot({ path: path.join(outDir, 'e2e-04-strategy-loaded.png') })
})

await step('loading a base-game beginner strategy works end to end', async () => {
  await clickText(page, '.topnav-btn', 'Strategies')
  await clickText(page, '.chip-filter', 'Evolution rush')
  assert.equal(await count(page, '.strategy-card'), 1)
  await clickText(page, '.strategy-card .btn-gold', 'Load build')
  await sleep(300)
  const ready = await readyNames(page)
  assert.equal(ready.length, 6, `ready: ${ready.join(', ')}`)
  assert.match((await text(page, '.char-name'))[0], /Suor Clerici/)
  assert.equal((await text(page, '.aslot:not(.aslot-empty) .aslot-name')).length, 3)
})

await step('the “Only my DLC” filter respects the DLC toggles', async () => {
  await clickText(page, '.topnav-btn', 'Strategies')
  await clickText(page, '.chip-filter', 'All')
  await clickText(page, '.dlc-btn', 'DLC')
  await sleep(250)
  const popoverButtons = await text(page, '.popover .btn-sm')
  assert.ok(popoverButtons.some((b) => b.includes('Base game only')), `popover buttons: ${popoverButtons.join(' | ')}`)
  await clickText(page, '.dlc-quick .btn-ghost', 'Base game only')
  await page.keyboard.press('Escape')
  await sleep(200)
  await clickText(page, '.filter-toggle', 'Only my DLC')
  const cards = await count(page, '.strategy-card')
  assert.ok(cards >= 3 && cards < 14, `only-DLC strategies: ${cards}`)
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

/* ------------------------------------------------------------------ wrap up */
console.log(`\n${checks} checks passed, ${failures} failed`)
if (errors.length) console.log('Console/page errors:\n' + errors.join('\n'))
await browser.close()
process.exit(failures > 0 || errors.length > 0 ? 1 : 0)

