/* Dev tool: drives the local dev server in headless Chrome, performs real clicks and saves
 * screenshots for visual review. Not part of the app bundle.
 *
 * Usage: node scripts/visual-check.mjs [baseUrl]
 */
import fs from 'node:fs'
import path from 'node:path'
import os from 'node:os'
import puppeteer from 'puppeteer-core'

const base = process.argv[2] || 'http://127.0.0.1:5173/'
const outDir = path.join(os.tmpdir(), 'opencode', 'shots')
fs.mkdirSync(outDir, { recursive: true })

const CHROME_CANDIDATES = [
  process.env.CHROME_PATH,
  'C:/Program Files/Google/Chrome/Application/chrome.exe',
  'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
].filter(Boolean)
const executablePath = CHROME_CANDIDATES.find((candidate) => fs.existsSync(candidate))
if (!executablePath) {
  console.error('No Chrome/Edge binary found.')
  process.exit(1)
}

const browser = await puppeteer.launch({
  executablePath,
  headless: true,
  args: ['--no-sandbox', '--disable-gpu', '--hide-scrollbars'],
  defaultViewport: { width: 1440, height: 900 },
})

const errors = []
async function openPage(hash = '', viewport = { width: 1440, height: 900 }) {
  const page = await browser.newPage()
  await page.setViewport(viewport)
  page.on('pageerror', (error) => errors.push(`pageerror: ${error.message}`))
  page.on('console', (message) => {
    if (message.type() === 'error') errors.push(`console: ${message.text()}`)
  })
  await page.goto(base + hash, { waitUntil: 'networkidle0' })
  await page.evaluate(() => localStorage.clear())
  await page.goto(base + hash, { waitUntil: 'networkidle0' })
  await new Promise((resolve) => setTimeout(resolve, 350))
  return page
}

const shot = async (page, name) => {
  const file = path.join(outDir, `${name}.png`)
  await page.screenshot({ path: file })
  console.log('shot', file)
}

const clickText = async (page, selector, text) => {
  const handle = await page.evaluateHandle(
    (sel, txt) => [...document.querySelectorAll(sel)].find((el) => el.textContent && el.textContent.includes(txt)),
    selector,
    text,
  )
  const element = handle.asElement()
  if (!element) throw new Error(`No ${selector} containing "${text}"`)
  await element.click()
  await new Promise((resolve) => setTimeout(resolve, 250))
}

const scenario = process.argv[3] || 'all'

if (scenario === 'all' || scenario === 'ready') {
  const page = await openPage('#c=antonio&w=whip,knife,garlic,water,axe&p=health,speed,recovery,magnet,area,cooldown&a=arcana1&s=forest')
  await shot(page, '01-build-ready')
  await page.close()
}

if (scenario === 'all' || scenario === 'next') {
  const page = await openPage('#c=antonio&w=whip,firewand,knife&p=health,might&s=forest')
  await shot(page, '02-build-next-steps')
  await page.close()
}

if (scenario === 'all' || scenario === 'hover') {
  const page = await openPage('#c=antonio&w=whip&p=health,area&s=forest')
  // Hover the Fire Wand tile in the picker
  const tile = await page.evaluateHandle(() => [...document.querySelectorAll('.tile')].find((el) => el.textContent.includes('Fire Wand')))
  const box = await tile.asElement().boundingBox()
  await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2)
  await new Promise((resolve) => setTimeout(resolve, 500))
  await shot(page, '03-hover-tile')
  // Hover a ready row result
  const row = await page.$('.syn-row-ready .syn-title')
  if (row) {
    const b = await row.boundingBox()
    await page.mouse.move(b.x + b.width / 2, b.y + b.height / 2)
    await new Promise((resolve) => setTimeout(resolve, 500))
    await shot(page, '04-hover-synergy')
  }
  await page.close()
}

if (scenario === 'all' || scenario === 'strategies') {
  const page = await openPage()
  await clickText(page, '.topnav-btn', 'Strategies')
  await shot(page, '05-strategies')
  await page.evaluate(() => {
    const scroller = document.querySelector('.screen-scroll')
    if (scroller) scroller.scrollTop = 640
  })
  await new Promise((resolve) => setTimeout(resolve, 200))
  await shot(page, '06-strategies-scrolled')
  await page.close()
}

if (scenario === 'all' || scenario === 'saved') {
  const page = await openPage('#c=antonio&w=whip,knife,garlic,water&p=health,speed&a=arcana16&s=forest')
  await clickText(page, '.btn-gold', 'Save build')
  await shot(page, '07-save-dialog')
  await page.evaluate(() => {
    const input = document.querySelector('.modal input')
    const setter = Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype, 'value').set
    setter.call(input, 'Bloody Tear starter kit')
    input.dispatchEvent(new Event('input', { bubbles: true }))
  })
  await new Promise((resolve) => setTimeout(resolve, 150))
  await clickText(page, '.modal .btn-gold', 'Save build')
  await new Promise((resolve) => setTimeout(resolve, 300))
  await shot(page, '08-after-save')
  await clickText(page, '.topnav-btn', 'Saved builds')
  await shot(page, '09-saved-builds')
  await page.close()
}

if (scenario === 'all' || scenario === 'picker') {
  const page = await openPage('#c=antonio&w=whip,firewand&p=health&s=forest')
  // open "Fits my build"
  await clickText(page, '.filter-toggle', 'Fits my build')
  await shot(page, '10-picker-fits')
  await page.evaluate(() => {
    const input = document.querySelector('.picker-tools input')
    const setter = Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype, 'value').set
    setter.call(input, 'bloody')
    input.dispatchEvent(new Event('input', { bubbles: true }))
  })
  await new Promise((resolve) => setTimeout(resolve, 250))
  await shot(page, '11-search-bloody')
  await page.close()
}

if (scenario === 'all' || scenario === 'arcana') {
  const page = await openPage('#c=antonio&w=whip,firewand,garlic&p=health,might&a=arcana1,arcana19,arcana7')
  await clickText(page, '.picker-tab', 'Arcanas')
  await shot(page, '12-arcanas-tab')
  await page.close()
}

if (scenario === 'all' || scenario === 'narrow') {
  const page = await openPage('#c=antonio&w=whip,firewand&p=health', { width: 1100, height: 800 })
  await shot(page, '13-width-1100')
  await page.close()
  const page2 = await openPage('#c=antonio&w=whip,firewand&p=health', { width: 800, height: 700 })
  await shot(page2, '14-width-800')
  await page2.close()
}

if (scenario === 'all' || scenario === 'dlc') {
  const page = await openPage('#c=antonio&w=whip&p=health')
  await clickText(page, '.dlc-btn', 'DLC')
  await shot(page, '15-dlc-popover')
  await page.close()
}

console.log(errors.length ? 'ERRORS:\n' + errors.join('\n') : 'no console errors')
await browser.close()
