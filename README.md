# Vampire Survivors — Build Planner

A modern, single-viewport build planner for **Vampire Survivors**, current through **patch 1.17 “Biggus Discus” (15 December 2026)** — the game's final update.

Plan a run as you play it: pick a character, weapons, passives, Arcanas and a stage, and the **synergy engine** checks all **168 evolutions, unions, gifts and morphs** live. Recipes come straight from the wiki's Evolution tables (fetched 24 Dec 2026), not from memory or from the outdated fork data.

> Successor to [Danmer/vs-build-planner](https://github.com/Danmer/vs-build-planner) and [henriquemf/vs-build-planner](https://github.com/henriquemf/vs-build-planner). Fan project — not affiliated with poncle.

---

## What it does

### Planner (one screen, no page scrolling)
- **Left — the build:** character card, 6 weapon slots, 6 passive slots, Arcana picks, stage card with its free pickups.
  - Evolved weapons replace their base weapon's sprite in the same slot; **unions merge several weapons into one slot and show the freed slot** (`3/6 +1 freed`).
  - Character starting weapons are locked (with a lock badge). Big Trouser's single-use Candybox is treated as a wildcard pick; hidden weapons (Cosmo's two birds, Syuuto's Night Sword, Je-Ne-Viv's Insatiable, …) and gift passives (Cannone Ladonna's Amimic Apollo, the Amimic family) are shown as **free extras that use no slot**.
  - A weapon slot also hints at what it can still become (`→ Bloody Tear: +Hollow Heart`).
- **Center — the picker:** Weapons, Passives, Arcanas, Characters (232), Stages (35). Search, and a **“Fits my build”** filter that keeps only items connected to what you have drafted. Evolution tiles carry a ribbon (`EVO / UNION / GIFT / MORPH`) and a status badge (green ✓ = ready, gold + = in reach). **Clicking a result tile adds its whole ingredient tree.**
- **Right — Synergy:**
  - **Ready** — recipes whose ingredients are all present (including chain stages, unions and gifts), with their ingredient chips marked met/unmet and where each came from (`max`, `stage`).
  - **Next steps** — recipes you have started; missing ingredients are shown as dashed chips with a **Complete** button that adds the base items (recursively, e.g. Fuwalafuwaloo → Vento Sacro + Whip + Hollow Heart). Refusals explain themselves (“Needs 2 free passive slots — 1 left”).
  - **Passive coverage** — evolutions and unions your drafted passives could feed once the weapon arrives.
  - **Arcana boosts** — which of your items each Arcana / Darkana empowers.
  - **Notes** — union slot savings, gift rules, stage pickups that complete recipes, full bars.

### Extras
- **Hover anything** for a detailed card: description, full recipe with live ingredient states, what a weapon leads to, what a passive is required for, which items an Arcana empowers, a character's starting kit, a stage's free pickups. Hovering an item highlights related items in the picker.
- **Community strategies:** 14 source-backed builds (wiki guides, Steam guides, community write-ups) across 8 categories, including 1.17-era builds. Each card shows its final weapons / passives / Arcanas, why it works, how to play, sources, a **verified items** counter, and a **Load build** button that resolves everything into the planner. “Only my DLC” respects your DLC toggles.
- **Saved builds:** local library (localStorage) with rename, delete, load, copy-link, JSON export/import. Every build is also in the **URL hash**, so a link *is* a build; Ctrl/⌘+S saves; `1` `2` `3` switch screens.
- **DLC filter:** switch off expansions you don't own; their items leave the picker.
- **All artwork** comes from the game's sprites (742 icons + 4 new 1.17 sprites + 124 character walk cycles; characters play their walk animation on hover).

---

## Data accuracy

Correct evolutions were the top priority.

- Recipes are generated from the **wiki's Evolution page** (`research/wiki-recipes.json`, parsed 24 Dec 2026) and cross-checked against the old fork (`research/recipe-diff.md`). That diff found and fixed:
  - **47 recipes whose “max level” requirement was missing or wrong** in the fork (e.g. *Wicked Ruler* was marked non-max, 44 rows had no flag at all).
  - **Godai Shuffle / Millionaire** fork tips listed a phantom passive (Spinach / Clover) that is not part of the recipe.
  - **Miracle of Multiplication** — the wiki row compresses Penshin Fatcha's whole tuna-form selector chain into one line; it is modelled as *Penshin Fatcha + 6+ tuna-form evolutions*.
  - **Super Candybox II Turbo** existed only as a “counterpart” in the fork; it is now a proper **gift** recipe (Candybox → gift, base weapon not consumed).
  - Every recipe now records which passives must be at **max level** separately from passives that only need to be owned.
  - **Patch 1.17 content** added: 4 characters (Amberborne, Cannone Ladonna, Real Trio, Baron Husker), 3 weapons + 3 results (Mart-Hello → Hammer-Dah, Garneton → Carnagon Heart, Vergamena → One Disserting Angel), 5 Amimic gift passives, 3 Darkanas with their full boost lists, the Biggus Discus stage, its shop pickups and hidden relics.
  - **Neo Galuga** is finally flagged as an Operation Guns stage; missing icons were fetched from the wiki (including Mr. S).
- **Special mechanics modelled:** chains (Bracelet → Bi-Bracelet → Tri-Bracelet → Lapiste Tepisto union, Confodere → Vol → Melio, 29 chain rows), multi-weapon unions (2–4 weapons, 26 unions; Phieraggi also needs Tiragisú), gifts that do **not** consume the base weapon (Sole Solution, Super Candybox II Turbo, Universitas, Alucard Shield), morphs (character + chaos passive/relic + level 80), dual-passive recipes (Infinite Corridor, Crimson Shroud, 10 Operation Guns recipes), stage pickups & hidden relics as free availability, no-slot gift passives, the Amimic Valkyrie +3 passive slots, character-specific Arcana counts (Queen Sigma 5, Avatar 4 + built-in Heart of Fire, Moonlight Bolero lifting the cap), and Big Trouser's Candybox wildcard.
- **Unmodelled details are shown, never hidden:** glimmer requirements (“Glimmer: Crystalline Carve”), generic max-level conditions (“Max level: 5 passives”), relic conditions (Chaos Jet), level 80 morphs etc. appear as condition text on the recipe and as an amber line in Ready rows.
- **Verification:** `npm test` runs 147 unit tests — dataset integrity (ids, kinds, reachability, single-consumer guarantee, sprites), 40+ recipe spot checks against the wiki, engine/action rules, and every strategy loaded into a real build. `npm run test:e2e` drives the app in headless Chrome (24 checks).

---

## Tech stack

- **Vite 6 + React 18 + TypeScript** — a static single-page app; zero backend.
- Plain CSS (design tokens, one stylesheet) + bundled `@fontsource` fonts (Cinzel for headings, Inter for UI). No CSS framework, no runtime icon library (inline SVG).
- **Vitest** for unit tests, **puppeteer-core** + locally installed Chrome for the e2e/visual scripts (dev-only).
- `base: './'` so the built site works on any sub-path (GitHub Pages project site, Netlify, Cloudflare Pages…).

## Project layout

```
index.html
public/
  favicon.svg
  sprites/<id>.<ext>         one image per item (730)
  characters/<id>.gif        walk cycles (127)
src/
  main.tsx  App.tsx
  styles/app.css             the whole design system
  lib/
    types.ts                 data model (Item, Recipe, BuildState, Strategy…)
    dataset.ts               indexing, search, related-item graph
    engine.ts                the rules engine (pure): slots, recipes, chains, unions, plans
    actions.ts               build mutations + validation notices + clampBuild
    share.ts                 URL-hash encoding, sanitising, default names
    strategies.ts            strategy → BuildState resolution
    storage.ts  clipboard.ts localStorage, export/import
  state/AppState.tsx         context: build, settings, saved library, toasts, hash sync
  components/                Header, ItemTile, HoverCard/TooltipLayer, ItemCard, Sprite, dialogs…
  screens/
    Planner.tsx  Strategies.tsx  SavedBuilds.tsx
    planner/BuildPanel.tsx  Picker.tsx  SynergyPanel.tsx
  data/
    dataset.json             generated: 730 items + 168 recipes
    strategies.json          generated: 14 strategies resolved to ids
    sprites.json  gifs.json  generated manifests
data-src/
  additions-117.json         patch 1.17 items (hand-curated from research/content-117.json)
  name-aliases.json          wiki name → planner id exceptions
  recipe-overrides.json      manual corrections on top of the parsed wiki recipes
scripts/
  extract-fork-assets.mjs    fork css/icons.css + gifs → public/sprites, public/characters
  build-dataset.mjs          fork data + wiki recipes + 1.17 additions → src/data/dataset.json
  build-strategies.mjs       research/strategies.json → src/data/strategies.json
  e2e-check.mjs              headless-Chrome flow test (dev server needed)
  visual-check.mjs           headless-Chrome screenshot scenarios
research/
  fork-data.json             dump of the 1.16-era fork dataset
  wiki-recipes.json          every recipe row parsed from the wiki Evolution page
  recipe-diff.md             full wiki-vs-fork report (+ special mechanics detail)
  content-117.json           raw patch-1.17 research (characters, weapons, arcanas, sprites…)
  assets-117/                downloaded 1.17 sprites & gifs
  strategies.json            curated community strategies with sources
  wiki-raw/                  saved wikitext used as evidence
tests/
  dataset.test.ts  engine.test.ts  strategies.test.ts
```

## Running it

```bash
npm install
npm run dev          # http://127.0.0.1:5173
npm test             # 147 unit tests
npm run build        # type-check + production build in dist/
npm run preview      # serve dist/ on http://127.0.0.1:4173
```

With the dev server (or preview) running and Chrome installed:

```bash
npm run test:e2e -- http://127.0.0.1:5173/       # 24 real-browser flow checks
node scripts/visual-check.mjs http://127.0.0.1:5173/ all   # screenshots → %TEMP%/opencode/shots
```

## Updating the data (next patch)

1. Re-parse the wiki's [Evolution page](https://vampire.survivors.wiki/w/Evolution) into `research/wiki-recipes.json` (same schema as today; `research/recipe-diff.md` documents every quirk and the parser rules).
2. Add new items to `data-src/additions-117.json` (or a new `additions-*.json` imported by `scripts/build-dataset.mjs`), with sprites in `research/assets-117/`.
3. `npm run data:build` — it fails loudly on unresolved names, dangling ingredients, duplicate results, or a weapon consumed by two recipes.
4. `npm test`, fix any changed expectations, then update strategies if the meta moved.
5. The builder never edits files under `public/sprites` except adding new ones; re-run `npm run data:assets` only if you want to re-extract from the fork.

Data files are plain JSON: `src/data/dataset.json` (`items[]`, `recipes[]`, `dlcs[]`) and `src/data/strategies.json`.

## Hosting on GitHub Pages

Local-first by design: nothing here needs a server. When you are ready to publish:

1. Create an empty **public** repo on GitHub (e.g. `vs-build-planner`) and push this folder to `main`:
   `git remote add origin https://github.com/<you>/vs-build-planner.git && git push -u origin main`
2. Repo → **Settings → Pages → Build and deployment → Source: GitHub Actions**. The workflow in `.github/workflows/deploy.yml` runs tests, builds, and deploys `dist/` on every push to `main`.
3. The site appears at `https://<you>.github.io/<repo>/`. Share links (`#c=…&w=…`) work there as-is.

No repo yet? `npm run build` gives you a `dist/` folder that can be dropped on Netlify, Cloudflare Pages, Vercel, or any static host.

## Notes & known limits

- **Metadata lineage:** names, descriptions, DLC flags and base metadata for content up to patch 1.16 come from the fork's dataset (itself derived from Danmer's planner and the game's files); recipes are rebuilt from the wiki. A handful of legacy characters that the fork listed without starting weapons (e.g. Fleaman, Carmilla, Stone Skull) keep that empty kit.
- **Recipes vs. runs:** the planner tracks *what you have*, not character levels, chest timing or in-run choices. Two Emergency Meeting / Operation Guns evolutions consume their passive (Mini Ghost, Weapon Power-Up); the two affected strategies explain that their slot is reused afterwards. Variants with unverifiable conditions (e.g. Alucard Shield's “6 passives + 6 evolutions”, Super Candybox's maxed roster) list the condition on the recipe.
- **Rings & Metaglios** are hidden stage relics: they are supplied by the stage card (most stages) rather than drafted into the six passive slots. Bat Country only provides Gold Ring; Tiny Bridge provides none.
- **Stage pickups** (e.g. Spinach in Mad Forest) count as available for recipes and are tagged `stage`; they never consume slots.
- **Community strategies** are curated snapshots with linked sources; three 1.17-era builds were composed from wiki pages because no community meta exists yet for the final patch (flagged in each card's notes). When sourcing disagreed with item data, the dependency-derived DLC list wins.
- **Assets:** all sprites, card art and character gifs belong to **poncle** and are used here for a free, non-commercial fan tool. Wiki text used as source is CC BY-NC-SA 3.0 (Vampire Survivors Wiki). If you fork or republish, keep it non-commercial and keep the credits.
- **Browser storage:** saved builds and settings live in this browser only; use *Export all* to back them up.

## Credits

- Game: **Vampire Survivors** by poncle.
- Original planner: [Danmer/vs-build-planner](https://github.com/Danmer/vs-build-planner); fork with DLC 5–8 data: [henriquemf/vs-build-planner](https://github.com/henriquemf/vs-build-planner).
- Data & art: [Vampire Survivors Wiki](https://vampire.survivors.wiki/) (Evolution, Weapons, Passives, Arcanas, Characters, Stages, individual item pages, fetched 24 Dec 2026).
- Community sources are linked per strategy card (wiki guides, Steam community guides, Rogue Ranker).
