# Vampire Survivors — Build Planner

A modern, single-viewport build planner for **Vampire Survivors**, current through **patch 1.17 “Biggus Discus” (15 December 2026)** — the game's final update.

Plan a run as you play it: pick a character, weapons, passives, Arcanas and a stage, and the **synergy engine** checks all **168 evolutions, unions, gifts and morphs** live. Recipes come straight from the wiki's Evolution tables (fetched 24 Dec 2026), not from memory or from the outdated fork data.

> Successor to [Danmer/vs-build-planner](https://github.com/Danmer/vs-build-planner) and [henriquemf/vs-build-planner](https://github.com/henriquemf/vs-build-planner). Fan project — not affiliated with poncle.

---

## What it does

### Planner (one screen, no page scrolling)
- **Left — the build:** **Run set-up** (always visible at the top), character card, weapon slots, passive slots, Arcana picks, stage card with its free pickups.
  - **Run set-up** lives in the build panel (not behind a top-bar popover): **Players** Solo / 2P / 3P / 4P (co-op / Party Mode slots), **Max weapons** 1–6 (the Mindbender relic’s maximum-weapons setting), **Inverse Mode**, **Endless** (repeat Merchant Arcanas) and **Arcanas off** (stage-select toggle). Active rules are summarised in one hint line, stored in the build, URL hash and saved builds, and clamped immediately.
  - **Characters use their short in-game name** (`Antonio`, `Imelda`, `Engineer`, `O’Sole`) with the full name (`Antonio Belpaese`, `Engineer Gino`, `O’Sole Meeo`) on the hover card, and the roster is ordered like the game / wiki character list (base game, secrets, then each DLC).
  - **Counters always show your real limits** (`2/4`, `0/9 +3`, `1/1 +21 built-in`). **Hover a counter** to open a plain-language breakdown of where the number comes from — co-op, a character, an item or a run mode (see *Limits & slot rules* below).
  - Evolved weapons replace their base weapon's sprite in the same slot; **unions merge several weapons into one slot and show the freed slot** (`1/6 +3 freed`).
  - Character starting weapons are locked — including already-evolved starters (Leda's Holy Wand, Megalo Sargon's Fire Stall). Hidden weapons (Cosmo's birds, Alucard's hidden kit…), built-in Arcanas (Avatar's Heart of Fire, the Ode to Castlevania cast, Chaos's 21) and gift passives are shown as **free extras that use no slot**.
  - Weapon slots and picker tiles show the **passive a weapon needs to evolve** as a caption right under its name (`+ Hollow Heart`, `+ Spinach (max)`, `+ Ebony Wings`); it turns green once you own it. A drafted base weapon's slot shows what it still waits for (`+ Hollow Heart`).
- **Center — the picker:** Weapons, Passives, Arcanas, Characters (232), Stages (35). Search, and a **“Fits my build”** guided view that only lists **actionable picks** connected to what you drafted — never the same recipe twice:
  - tiles are **grouped by how they help** (*Finishes a recipe · Empowered by your Arcana · Unlocks a morph · Shares your picks · Provides pickups you need*), and each group is sorted **most → least relevant**: a recipe that only lacks this item comes first, then one that also needs other things, then recipes that cannot be completed right now (blocked by slots / missing character);
  - every tile carries a **short reason** (`→ Bloody Tear`, `Boosted by XIX`, `Free: Spinach`) and its hover card opens with **“Why it fits your build”** in a full sentence;
  - tab badges count what fits per category, and the guide bar above the grid explains the view.
  - an **Exclude stage** toggle in the guide bar ignores the selected stage and the free items you pick up there when working out fits (so stage-provided passives stop counting as owned and stages are no longer suggested); turn it off to count stages again.
  - Example: with only Hollow Heart drafted, the Weapons tab shows **Whip** captioned `→ Bloody Tear` — not a second “Bloody Tear” tile. Results that are ready or in reach already live in the build slots and the Synergy panel.
  - In the normal view, evolution tiles carry a ribbon (`EVO / UNION / GIFT / MORPH`) and a status badge; **clicking a result tile adds its whole ingredient tree.**
- **Right — Synergy:**
  - **Ready** — recipes whose ingredients are all present (including chain stages, unions and gifts), with their ingredient chips marked met/unmet and where each came from (`max`, `stage`).
  - **Next steps** — recipes you have started; missing ingredients are shown as dashed chips with a **Complete** button that adds the base items (recursively, e.g. Fuwalafuwaloo → Vento Sacro + Whip + Hollow Heart). Refusals explain themselves (“Needs 2 free passive slots — 1 left”).
  - **Passive coverage** — evolutions and unions your drafted passives could feed once the weapon arrives.
  - **Arcana boosts** — which of your items each Arcana / Darkana empowers.
  - **Notes** — union slot savings, gift rules, stage pickups that complete recipes, full bars.

### Extras
- **Hover anything** for a detailed card: description, full recipe with live ingredient states, what a weapon leads to, what a passive is required for, which items an Arcana empowers, a character's starting kit, a stage's free pickups. Hovering an item highlights related items in the picker.
- **Community strategies:** **22 builds, each from one real linked guide** — Bioness's *Ultimate End Game Build Guide*, Amplify's *ultimate AFK gold farming guide* (Steam) and Rogue Ranker's beginner guide. Each card has a single **Guide** link to the exact guide and section (no pile of wiki links), and the guide's **run modes** as colour-coded chips: `Hyper ON`, `Hurry OFF`, `Arcanas ON/OFF`, `Inverse ON`, `Endless optional/ON`, `Limit Break ON/OFF`, `Max weapons 3` (Mindbender cap), or `Standard run` when the guide asks for none. **Load build** applies the modes the planner models (max weapons, Inverse, Endless, Arcanas off) and the toast reminds you of the in-game-only ones (Hyper, Hurry, Limit Break). Each card also shows its final weapons / passives / Arcanas, why it works, how to play with a **Planner note** wherever the planner had to adapt the guide's list, a **verified items** counter, and **Load build**. “Only my DLC” respects your DLC toggles.
- **Run set-up:** all run rules are the **Run set-up section at the top of the left build panel** (nothing is hidden in the top bar) — **Players** Solo / 2 / 3 / 4 (co-op or Party Mode: each player gets 4 / 3 / 2 weapon *and* passive slots; Arcana picks are shared), **Max weapons** 1–6 (Mindbender relic: only lowers the weapon cap, passive slots stay at 6), **Inverse Mode** (Merchant sells one extra Arcana for 20,000 gold), **Endless** (with Inverse, the Merchant returns every 30-minute cycle with another Arcana → uncapped), **Arcanas off** (no picks, no Arcana bosses/chests, built-in Arcanas still apply). Every change is stored in the build, URL hash and saved builds, clamps picks that no longer fit, and is explained in the hint line and hover breakdowns.
- **Saved builds:** local library (localStorage) with rename, delete, load, copy-link, JSON export/import. Every build is also in the **URL hash**, so a link *is* a build; Ctrl/⌘+S saves; `1` `2` `3` switch screens.
- **DLC filter:** switch off expansions you don't own; their items leave the picker.
- **All artwork** comes from the game's sprites (742 icons + 4 new 1.17 sprites + 127 character walk cycles; characters play their walk animation on hover).

### Limits & slot rules (hover any counter in the build panel)

| Limit | Rules modelled | Explained, not counted |
|---|---|---|
| **Weapon slots** (base 6) | Co-op / Party Mode: 2 / 3 / 4 players → 4 / 3 / 2 per player · **Mindbender max-weapons cap 1–6** (lowers only; passive slots stay 6) · unions free N−1 slots · Santa Ladonna's hidden evolutions (Santa Water + King Bible + Cross at level 8+) free 3 slots · hidden weapons, stage weapons and gift results never use slots · starting weapons can be evolved/union starters · stage weapon pickups (e.g. Mart-Hello, Glass Fandango) are free pickups | Alucard Shield (gift) takes 1 slot and absorbs other evolved weapons — shown as a note instead of silently rearranging your build · Candybox / Super Candybox beyond-cap picks · Cornell/Juste/Hugh/Barlowe/Young Maria/Hector fourth level-up options and Zi'Appunta golden-chest weapons (noted on the character) |
| **Passive slots** (base 6) | Perkeo 100 (ignores co-op) · Engineer Gino +3 (levels 2, 12, 22) · Congregation +1 per Revival owned (Tiragisú +2, IV - Awake +3, Academy Badge +2, Pearl magatama +2) · Amimic Valkyrie +3 · co-op 4 / 3 / 2 · gift passives, Mini Crewmates and Weapon Power-Up never use a slot (marked “no slot”) · stage pickups are free | Arma Dio & Hail from the Future (X): up to 7 random extra passives; stage Arma Dio spawns noted per stage · Moonlight Bolero (VI) / Call of a Mad Moon (XIII) Dark Chests · Random Events “Free Passive” (noted on Astral Stair) · Survarot GALActic Zi'Assunta card / FOIL gold skill (+1 at 2.5k / 7.5k / 15k gold, then every 15k — noted on Zi'Assunta and Secretino Dagsson) · Tiragisú's slot freed once its Revives are spent (noted while equipped) |
| **Arcana picks** (base 3) | Inverse Mode +1 (Merchant, 20k gold; repeatable every cycle in Endless) · Queen Sigma 5 · Nathan Graves 5 + built-in Awake (IV) · Chaos 1 pick + 21 built-in Arcanas · 25 characters start with a built-in Arcana that never uses a pick · VI - Moonlight Bolero lifts the cap (unlimited) · Eudaimonia Machine or **Arcanas off** disables picks (0) | Santa Ladonna's chest Arcanas · Nameless Fool's 3 random Darkanas · Blackmore's “up to five Arcana” · Room 1665 (no starting pick, pre-placed chests only) · Arcana bosses at 5:00/10:00 on Boss Rash, Bat Country and Tiny Bridge (same 3 picks, noted) · co-op Arcana picks are shared |
| **Revivals / other** | Revivals are counted from the build for Congregation | Tiragisú leaving the inventory after its Revives are spent (noted) · co-op “Share Passives” stage option (noted) |

Every limit is a list of **parts** (`src/lib/limits.ts`): hovering a counter shows the total and each part with one sentence of explanation, e.g. *Co-op · 3 players → 3* or *Base passive slots 6 + Engineer Gino +3*. Active modifiers are also listed in the Synergy panel's Notes. Chance-based or random sources (Arma Dio, Dark Chests, Survarots) are deliberately **explained instead of being added to the counts**, so the numbers stay trustworthy.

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
- **Mechanics (slots & limits) come from a second sourced inventory**, `research/mechanics.md` + `research/mechanics.json` (111 rules, 35 hidden-weapon entries, fetched 24 Dec 2026). Its findings are encoded in `src/lib/limits.ts`, in `data-src/mechanics.json` (no-slot passives, corrected starting kits, hidden weapons/built-in Arcanas per character, per-character Arcana picks, `spawnedAdd` ground pickups for Eleanor, Je-Ne-Viv and Annette), in `data-src/character-order.json` (the wiki's 232-character list order) and explained in the UI. It also fixed real gaps: hidden weapons no longer feed recipes (Cosmo's hidden birds cannot become Vandalier), already-evolved starting weapons are valid fixed slots (Leda, Megalo Sargon), spawned ground weapons are free pickups that feed recipes, and starting kits were corrected for Celia Fortner, Soleil Belmont, Sargon, Master Librarian, Ferryman, Dmitri Blinov, Galamoth, Megalo Death and Megalo Miang. Random/chance rules (Arma Dio, Dark Chests, Survarot drafts, 4th level-up options) are **explained as contextual notes on the character/stage/item**, never silently folded into the numbers.
- **Verification:** `npm test` runs 247 unit tests — dataset integrity (ids, kinds, reachability, single-consumer guarantee, sprites, wiki character order, short/full names), 40+ recipe spot checks against the wiki, engine/action rules, limit rules (co-op, Mindbender cap, Inverse/Endless, Arcanas off, Engineer Gino, Congregation, Nathan Graves, Chaos, Santa, spawned pickups, hidden weapons, no-slot passives…), "Fits my build" reasons + most→least ordering (including Arcanas sorted by how many chosen items they empower, and the exclude-stage option), URL-hash round-trips, and every one of the 22 strategies: single-guide schema, run-mode chips, modes applied to the loaded build, DLC list, and all listed items resolved. `npm run test:e2e` drives the app in headless Chrome (36 checks, including the left-panel run set-up, Mindbender cap, limit breakdowns, character hover names, the fits view + Exclude stage, strategy guide links / mode chips and loading an AFK gold-farm strategy with its modes).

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
    limits.ts                slot/pick limits as explainable parts (co-op, Mindbender cap, characters, items, modes)
    fits.ts                  "Fits my build" reasons (most → least relevant ordering) + weapon evolution captions
    actions.ts               build mutations + validation notices + clampBuild
    share.ts                 URL-hash encoding, sanitising, default names
    strategies.ts            strategy → BuildState resolution
    storage.ts  clipboard.ts localStorage, export/import
  state/AppState.tsx         context: build, settings, saved library, toasts, hash sync
  components/                Header (DLC popover), LimitCard, RuleTip, ItemTile, HoverCard,
                             ItemCard, Sprite, dialogs…
  screens/
    Planner.tsx  Strategies.tsx  SavedBuilds.tsx
    planner/BuildPanel.tsx  Picker.tsx  SynergyPanel.tsx
  data/
    dataset.json             generated: 730 items + 168 recipes + arcanePicks
    strategies.json          generated: 22 strategies resolved to ids (guide + modes)
    sprites.json  gifs.json  generated manifests
data-src/
  additions-117.json         patch 1.17 items (hand-curated from research/content-117.json)
  character-order.json       the wiki / in-game character list order (232 ids)
  mechanics.json             curated slot/limit data: no-slot passives, starting-kit fixes, hidden weapons, Arcana picks, character name short/full pairs, spawned ground pickups
  name-aliases.json          wiki name → planner id exceptions
  recipe-overrides.json      manual corrections on top of the parsed wiki recipes
scripts/
  extract-fork-assets.mjs    fork css/icons.css + gifs → public/sprites, public/characters
  build-dataset.mjs          fork data + wiki recipes + 1.17 additions → src/data/dataset.json
  build-strategies.mjs       research/strategies.json → src/data/strategies.json
  e2e-check.mjs              headless-Chrome flow test (dev server needed)
  visual-check.mjs           headless-Chrome screenshot scenarios
research/ (kept locally only — gitignored, not in the published repo; needed only to rebuild data from scratch)
  fork-data.json             dump of the 1.16-era fork dataset
  wiki-recipes.json          every recipe row parsed from the wiki Evolution page
  recipe-diff.md             full wiki-vs-fork report (+ special mechanics detail)
  content-117.json           raw patch-1.17 research (characters, weapons, arcanas, sprites…)
  assets-117/                downloaded 1.17 sprites & gifs
  strategies.json            curated strategy source: one guide link, guide section and run modes per build
  mechanics.md / .json       sourced inventory of slot / pick / hidden-weapon rules (111 rules, 35 hidden-weapon entries)
  wiki-raw/                  saved wikitext used as evidence
tests/
  dataset.test.ts  engine.test.ts  fits.test.ts  strategies.test.ts
```

## Running it

```bash
npm install
npm run dev          # http://127.0.0.1:5173
npm test             # 247 unit tests
npm run build        # type-check + production build in dist/
npm run preview      # serve dist/ on http://127.0.0.1:4173
```

With the dev server (or preview) running and Chrome installed:

```bash
npm run test:e2e -- http://127.0.0.1:5173/       # 36 real-browser flow checks
node scripts/visual-check.mjs http://127.0.0.1:5173/ all   # screenshots → %TEMP%/opencode/shots
```

## Updating the data (next patch)

1. Re-parse the wiki's [Evolution page](https://vampire.survivors.wiki/w/Evolution) into `research/wiki-recipes.json` (same schema as today; `research/recipe-diff.md` documents every quirk and the parser rules).
2. Add new items to `data-src/additions-117.json` (or a new `additions-*.json` imported by `scripts/build-dataset.mjs`), with sprites in `research/assets-117/`. Slot/limit changes go to `data-src/mechanics.json` (no-slot passives, starting kits, hidden weapons, Arcana picks) and `src/lib/limits.ts` (rules with conditions).
3. `npm run data:build` — it fails loudly on unresolved names, dangling ingredients, duplicate results, or a weapon consumed by two recipes.
4. `npm test`, fix any changed expectations, then update strategies if the meta moved.
5. The builder never edits files under `public/sprites` except adding new ones; re-run `npm run data:assets` only if you want to re-extract from the fork.

Data files are plain JSON: `src/data/dataset.json` (`items[]`, `recipes[]`, `dlcs[]`) and `src/data/strategies.json`.

## Hosting on GitHub Pages

Published from the public repo **[Medivha/vampire-build-planner](https://github.com/Medivha/vampire-build-planner)**:

- Repo → **Settings → Pages → Build and deployment → Source: GitHub Actions** (one-time).
- The workflow in `.github/workflows/deploy.yml` runs the unit tests, builds, and deploys `dist/` on every push to `main` (watch it in the **Actions** tab; it can also be run manually with *Run workflow*). Only `dist/` is published — never the source tree.
- The site appears at **https://medivha.github.io/vampire-build-planner/**. Share links (`#c=…&w=…`) work there as-is.
- `research/` is gitignored and stays local; the published repo contains the built data (`src/data`), `data-src`, `scripts` and `tests`.

Prefer another host? `npm run build` gives you a `dist/` folder that can be dropped on Netlify, Cloudflare Pages, Vercel, or any static host.

## Notes & known limits

- **Metadata lineage:** names, descriptions, DLC flags and base metadata for content up to patch 1.16 come from the fork's dataset (itself derived from Danmer's planner and the game's files); recipes are rebuilt from the wiki. A handful of legacy characters that the fork listed without starting weapons (e.g. Fleaman, Carmilla, Stone Skull) keep that empty kit.
- **Recipes vs. runs:** the planner tracks *what you have*, not character levels, chest timing or in-run choices. Two Emergency Meeting / Operation Guns evolutions consume their passive (Mini Ghost, Weapon Power-Up); the affected strategies explain that their slot is reused afterwards. Variants with unverifiable conditions (e.g. Alucard Shield's “6 passives + 6 evolutions”, Super Candybox's maxed roster) list the condition on the recipe.
- **Limit rules vs. runs:** rules that depend on in-run state are modelled with stated assumptions. Amimic Valkyrie's +3 passive slots are assumed reached (100 / 1,000 gold); Congregation counts Revivals coming from items in your build (Tiragisú +2, IV - Awake +3, Academy Badge +2, Pearl magatama +2 — the Revival PowerUp is not part of a build). Random or chance-based sources — Arma Dio from Hail from the Future, Dark Chests from Moonlight Bolero / Call of a Mad Moon, Random Events, Survarot cards (e.g. Zi'Assunta's gold-based +1 passive slots), Nameless Fool's Darkanas, Santa Ladonna's chest Arcanas — are listed in the Notes panel instead of being added to counters. Co-op / Party reductions apply to the base slots (only Perkeo is documented as exempt). Alucard Shield's slot-taking absorb and hidden-weapon forms (e.g. Santa's hidden evolutions) are explained in Notes rather than silently rearranging slots. Hidden weapons / built-in passives from freeItems never feed recipes (the wiki says hidden copies cannot be united).
- **Rings & Metaglios** are hidden stage relics: they are supplied by the stage card (most stages) rather than drafted into the six passive slots. Bat Country only provides Gold Ring; Tiny Bridge provides none.
- **Stage pickups** (e.g. Spinach in Mad Forest) count as available for recipes and are tagged `stage`; they never consume slots.
- **Community strategies** are only included when they come from a real guide: each strategy carries exactly one guide link (and section) and the run modes that guide states. The earlier wiki-only “own composition” strategies were removed. Recipes still come from the wiki Evolution page and are checked by tests; where the planner has to adapt a guide's list (a consumed evolution passive, the 6-passive cap, a Mindbender weapon limit) a **Planner note** says so on the card. When sourcing disagreed with item data, the dependency-derived DLC list wins; a strategy's DLC badges reflect what its resolved build actually uses.
- **Assets:** all sprites, card art and character gifs belong to **poncle** and are used here for a free, non-commercial fan tool. Wiki text used as source is CC BY-NC-SA 3.0 (Vampire Survivors Wiki). If you fork or republish, keep it non-commercial and keep the credits.
- **Browser storage:** saved builds and settings live in this browser only; use *Export all* to back them up.

## Credits

- Game: **Vampire Survivors** by poncle.
- Original planner: [Danmer/vs-build-planner](https://github.com/Danmer/vs-build-planner); fork with DLC 5–8 data: [henriquemf/vs-build-planner](https://github.com/henriquemf/vs-build-planner).
- Data & art: [Vampire Survivors Wiki](https://vampire.survivors.wiki/) (Evolution, Weapons, Passives, Arcanas, Characters, Stages, individual item pages, fetched 24 Dec 2026).
- Community guide sources: Bioness's *Ultimate End Game Build Guide [1.13.1 + DLC]*, Amplify's *The ultimate AFK gold farming guide* and Rogue Ranker's *Vampire Survivors Guide* (each linked once on its strategy cards).
