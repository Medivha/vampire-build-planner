/* Extracts the fork's sprite sheets into plain image files the new app can load.
 *
 * Inputs (defaults point at a clone of henriquemf/vs-build-planner):
 *   <fork>/css/icons.css   .icon-<id> { background-image: url("data:image/png;base64,...") } or url("../img/icons/x.png")
 *   <fork>/img/icons/*     larger PNG/WebP sprites referenced by file
 *   <fork>/img/characters/ *.gif walk animations
 *   <fork>/data/character-gifs.js  manifest of characters with a walk animation
 *
 * Outputs:
 *   public/sprites/<id>.<ext>    one image per icon rule
 *   public/characters/<id>.gif   walk animations
 *   src/data/sprites.json        { "<id>": "<ext>" }
 *   src/data/gifs.json           { "<characterId>": true }
 *
 * Usage: node scripts/extract-fork-assets.mjs [forkDir]
 */
import fs from 'node:fs'
import path from 'node:path'
import vm from 'node:vm'
import { fileURLToPath } from 'node:url'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const forkDir = path.resolve(process.argv[2] || path.join(process.env.TEMP || '/tmp', 'vsp-fork'))
const outSprites = path.join(root, 'public', 'sprites')
const outChars = path.join(root, 'public', 'characters')
const outData = path.join(root, 'src', 'data')

if (!fs.existsSync(path.join(forkDir, 'css', 'icons.css'))) {
  console.error(`Fork icons.css not found under ${forkDir}. Pass the fork directory as the first argument.`)
  process.exit(1)
}

fs.mkdirSync(outSprites, { recursive: true })
fs.mkdirSync(outChars, { recursive: true })
fs.mkdirSync(outData, { recursive: true })

const MIME_EXT = { png: 'png', webp: 'webp', gif: 'gif', jpeg: 'jpg', jpg: 'jpg', 'svg+xml': 'svg' }

/* ---- icons ---- */
const css = fs.readFileSync(path.join(forkDir, 'css', 'icons.css'), 'utf8')
const sprites = {}
let dataUriCount = 0
let fileCount = 0

for (const match of css.matchAll(/\.icon-([a-z0-9_\-]+)\s*\{([^}]*)\}/g)) {
  const id = match[1]
  const body = match[2]
  const url = body.match(/url\(\s*["']?([^"')]+)["']?\s*\)/)
  if (!url) {
    console.warn(`  ! .icon-${id} has no url()`)
    continue
  }
  const ref = url[1].trim()
  const data = ref.match(/^data:image\/([a-z+]+);base64,(.+)$/i)
  let ext
  let bytes
  if (data) {
    ext = MIME_EXT[data[1].toLowerCase()] || 'png'
    bytes = Buffer.from(data[2], 'base64')
    dataUriCount++
  } else {
    // A relative file reference such as ../img/icons/forest.png
    const fileName = path.basename(ref)
    const src = path.join(forkDir, 'img', 'icons', fileName)
    if (!fs.existsSync(src)) {
      console.warn(`  ! .icon-${id} points at missing file ${fileName}`)
      continue
    }
    ext = path.extname(fileName).slice(1).toLowerCase()
    bytes = fs.readFileSync(src)
    fileCount++
  }
  fs.writeFileSync(path.join(outSprites, `${id}.${ext}`), bytes)
  sprites[id] = ext
}

fs.writeFileSync(path.join(outData, 'sprites.json'), JSON.stringify(sprites, null, 0) + '\n')

/* ---- walk gifs ---- */
const gifCtx = { window: {} }
vm.createContext(gifCtx)
vm.runInContext(fs.readFileSync(path.join(forkDir, 'data', 'character-gifs.js'), 'utf8'), gifCtx)
const gifIds = new Set(gifCtx.window.vs?.characterGifs || [])
const gifs = {}
for (const file of fs.readdirSync(path.join(forkDir, 'img', 'characters'))) {
  if (!file.endsWith('.gif')) continue
  const id = file.slice(0, -4)
  fs.copyFileSync(path.join(forkDir, 'img', 'characters', file), path.join(outChars, file))
  gifs[id] = true
}
const missingGifs = [...gifIds].filter((id) => !gifs[id])
fs.writeFileSync(path.join(outData, 'gifs.json'), JSON.stringify(gifs, null, 0) + '\n')

console.log(`sprites: ${Object.keys(sprites).length} (${dataUriCount} from data URIs, ${fileCount} from img/icons)`)
console.log(`walk gifs: ${Object.keys(gifs).length} files, manifest lists ${gifIds.size}${missingGifs.length ? `, missing: ${missingGifs.join(', ')}` : ''}`)
