# Wiki vs. fork recipe diff — Vampire Survivors (patch 1.17 "Biggus Discus")

Generated 2026-12-24 for the build planner. Inputs: `research/fork-data.json` (fork dump, 1.16-era), `research/wiki-raw/Evolution.wikitext.txt` (fetched 2026-12-24), and the individual 1.17 pages in `research/wiki-raw/`. Structured output: `research/wiki-recipes.json`.

## 1. Sources, freshness and method

- **The Evolution page already contains the three 1.17 recipes.** The brief said it did not, but the fetched `Evolution.wikitext.txt` is byte-identical (apart from a trailing newline) to the live `action=parse&page=Evolution` wikitext retrieved 2026-12-24, and it contains all three: `Garneton + Spinach (Max level) = Carnagon Heart` (Base game / Evolutions table), `Mart-Hello + Parm Aegis (Max level) = Hammer-Dah` (Base game / Evolutions table), and `Vergamena + Real Trio + Chaos Jet + Reach level 80 = One Disserting Angel` (Base game / Morphs table). The individual pages confirm them: `page_Garneton.txt` (`evolution = Carnagon Heart`, `evolution-item = Spinach`), `page_Carnagon_Heart.txt` (`requires1 = Garneton`, `requires2 = Spinach`), `page_Hammer_Dah.txt` (`requires1 = Mart-Hello`, `requires2 = Parm Aegis`, `max-level = 1`), `page_One_Disserting_Angel.txt` (`requires1 = Vergamena`, `requires2 = Chaos Jet`, `max-level = 1`; text: "requires the player to reach level 80 as Real Trio after obtaining the Chaos Jet").
- **Parsing.** All 17 wikitext tables were parsed row-by-row (`{{Sprite|Name|...}}` first positional arg = display name; `Max level:` prefix in a passive cell flags every sprite in that cell as max-level; intermediate separator cells `+` / `=` / `{{NA|colspan=2}}` skipped). 168 rows in total, each became exactly one recipe; nothing was dropped.
- **Mapping.** Names were normalized (case-folded, accents stripped, apostrophe/backtick/punctuation/space removed) and matched exactly against fork `weapons`, `evolutions`, `passives`, `counterparts` (result names prefer `evolutions`, then `counterparts`; ingredient names prefer `weapons`/`evolutions`, then `counterparts`, then `passives`). No name was ambiguous. A few real spelling/name differences were bridged by explicit aliases (section 6). Unresolved names: 7, all 1.17 content absent from the fork (section 6).
- **Comparison.** For each wiki row: result resolved to a fork `evolutions[]` id; wiki weapon+passive (+relic for morphs) ids compared as a set with fork `itemIds`; wiki `maxLevelPassives` compared with fork `tips` (`Requires Max: ...` = max-level, `Requires: ...` = merely owned, missing `tips` = no flag encoded). Fork `tips` names not present in `itemIds` are also reported. Extra requirements the fork schema cannot hold (glimmer, character, level, generic conditions) are treated as *soft* differences (section 7), not mismatches.

## 2. Summary

| Metric | Count |
|---|---:|
| Wiki recipes parsed | **168** |
| &nbsp;&nbsp;kind = evolution | 133 |
| &nbsp;&nbsp;kind = union | 26 |
| &nbsp;&nbsp;kind = gift | 4 |
| &nbsp;&nbsp;kind = morph | 5 |
| Fork `evolutions[]` entries | 164 |
| **MATCH** | **116** |
| **MISMATCH** | **48** |
| **MISSING_IN_FORK** | **4** |
| **EXTRA_IN_FORK** | **0** |

Mismatch breakdown: 47 rows differ only in max-level encoding, 1 row differs in ingredients (`Miracle of Multiplication`) and no row differs in both. Of the 47 max-level rows: 44 have no `tips` field at all, 1 (`Wicked Ruler`) has `Requires:` (non-max) where the wiki says Max level, and 2 (`Godai Shuffle`, `Millionaire`) have fork tips that additionally name a passive that is neither in the wiki row nor in the fork `itemIds`.

| Section | Kind | dlc | Rows | MATCH | MISMATCH | MISSING |
|---|---|---|---:|---:|---:|---:|
| Base game / Evolutions | evolution | base | 32 | 22 | 8 | 2 |
| Base game / Unions | union | base | 3 | 3 | 0 | 0 |
| Base game / Gifts | gift | base | 2 | 1 | 0 | 1 |
| Base game / Morphs | morph | base | 5 | 4 | 0 | 1 |
| Legacy of the Moonspell / Evolutions | evolution | moonspell | 7 | 5 | 2 | 0 |
| Legacy of the Moonspell / Union | union | moonspell | 1 | 1 | 0 | 0 |
| Legacy of the Bloodmoon / Evolutions | evolution | bloodmoon | 5 | 0 | 5 | 0 |
| Legacy of the Bloodmoon / Unions | union | bloodmoon | 3 | 3 | 0 | 0 |
| Tides of the Foscari / Evolutions | evolution | foscari | 4 | 2 | 2 | 0 |
| Tides of the Foscari / Union | union | foscari | 1 | 1 | 0 | 0 |
| Emergency Meeting / Evolutions | evolution | emergency | 7 | 0 | 7 | 0 |
| Operation Guns / Evolutions | evolution | operationguns | 11 | 11 | 0 | 0 |
| Ode to Castlevania / Evolutions | evolution | castlevania | 40 | 20 | 20 | 0 |
| Ode to Castlevania / Unions | union | castlevania | 18 | 18 | 0 | 0 |
| Ode to Castlevania / Gifts | gift | castlevania | 2 | 2 | 0 | 0 |
| Emerald Diorama / Evolutions | evolution | emerald | 23 | 23 | 0 | 0 |
| Ante Chamber / Evolutions | evolution | antechamber | 4 | 0 | 4 | 0 |

Rows per `dlc` value: base=42, moonspell=8, bloodmoon=8, foscari=5, emergency=7, operationguns=11, castlevania=60, emerald=23, antechamber=4.

## 3. All MISMATCH rows (48)

Wiki requirement column: weapons + passives, `[MAX]` marks a passive the wiki explicitly flags `Max level`, after `;` any other requirements. Fork columns show `itemIds` and the exact `tips` string. Fork tips `Requires:` is non-max; `Requires Max:` is max. The 44 rows marked "FORK TIPS: no tips field at all" are missing the max-level flag entirely (ingredients themselves match).

| # | Result (fork id) | Kind / DLC | Wiki requirement | Fork itemIds | Fork tips | Difference |
|---:|---|---|---|---|---|---|
| 1 | Mazo Familiar (`pako_`) | evolution / base | Pako Battiliar + Hollow Heart [MAX] | `pako, health` | *(none)* | FORK TIPS: no tips field at all (wiki Max-level flag not encoded) |
| 2 | Gunastrophe (`gunastrophe`) | evolution / base | Ammo Appalate + Bracer [MAX] | `ammoappalate, speed` | *(none)* | FORK TIPS: no tips field at all (wiki Max-level flag not encoded) |
| 3 | Spirit Disturbance (`spiritdisturbance`) | evolution / base | Unearthly Bolt + Tirajisú [MAX] | `unearthlybolt, revival` | *(none)* | FORK TIPS: no tips field at all (wiki Max-level flag not encoded) |
| 4 | Miracle of Multiplication (`miracleofmultiplication`) | evolution / base | Penshin Fatcha + Tonno Subito + Tonnado + Tonn'omoto + Tonn'oddeeo + Tonne + Unsurpassed ; 6+ evolutions | `penshinfatcha` | *(none)* | INGREDIENTS: Ingredients differ: wiki=['penshinfatcha', 'tonnado', 'tonne', 'tonnoddeeo', 'tonnomoto', 'tonnosubito', 'unsurpassed'] fork=['penshinfatcha']; missing in fork: ['tonnado', 'tonne', 'tonnoddeeo', 'tonnomoto', 'tonnosubito', 'unsurpassed'] |
| 5 | Celestial Voulge (`fandango_`) | evolution / base | Glass Fandango + Wings [MAX] | `fandango, wings` | *(none)* | FORK TIPS: no tips field at all (wiki Max-level flag not encoded) |
| 6 | Seraphic Cry (`javelin_`) | evolution / base | Santa Javelin + Clover [MAX] | `javelin, luck` | *(none)* | FORK TIPS: no tips field at all (wiki Max-level flag not encoded) |
| 7 | Photonstorm (`phas3r_`) | evolution / base | Phas3r + Empty Tome [MAX] | `phas3r, cooldown` | *(none)* | FORK TIPS: no tips field at all (wiki Max-level flag not encoded) |
| 8 | Wicked Ruler (`wickedrider`) | evolution / base | Chaos Rune + Spellbinder [MAX] | `chaosrune, duration` | `Requires: Spellbinder.` | FORK TIPS: says "Requires:" (non-max) for a passive the wiki marks Max level |
| 9 | Argent Flow (`argentflow`) | evolution / moonspell | Festive Winds + Torrona's Box [MAX] | `wind_, torrona` | *(none)* | FORK TIPS: no tips field at all (wiki Max-level flag not encoded) |
| 10 | Godai Shuffle (`seasons_`) | evolution / moonspell | Four Seasons + Candelabrador [MAX] | `seasons, area` | `Requires Max: Spinach, Candelabrador.` | FORK TIPS EXTRA: Fork tips name items not present in fork itemIds: ['might'] (tips: 'Requires Max: Spinach, Candelabrador.') |
| 11 | Cardinal Rain (`cardinalrain`) | evolution / bloodmoon | Scarlet Needle + Pummarola [MAX] | `scarletneedle, recovery` | *(none)* | FORK TIPS: no tips field at all (wiki Max-level flag not encoded) |
| 12 | Dust to Dust (`dusttodust`) | evolution / bloodmoon | Incineration + Candelabrador [MAX] | `incineration, area` | *(none)* | FORK TIPS: no tips field at all (wiki Max-level flag not encoded) |
| 13 | Bloodlust (`bloodlust`) | evolution / bloodmoon | Ashella + Duplicator [MAX] | `ashella, amount` | *(none)* | FORK TIPS: no tips field at all (wiki Max-level flag not encoded) |
| 14 | Forbidden Siren (`forbiddensiren`) | evolution / bloodmoon | Screams from the Void + Attractorb [MAX] | `screamsfromthevoid, magnet` | *(none)* | FORK TIPS: no tips field at all (wiki Max-level flag not encoded) |
| 15 | Damnation (`damnation`) | evolution / bloodmoon | Blacken Firmament + Torrona's Box [MAX] | `blackenfirmament, torrona` | *(none)* | FORK TIPS: no tips field at all (wiki Max-level flag not encoded) |
| 16 | Millionaire (`arrow_`) | evolution / foscari | Flash Arrow + Bracer [MAX] | `arrow, speed` | `Requires Max: Bracer, Clover.` | FORK TIPS EXTRA: Fork tips name items not present in fork itemIds: ['luck'] (tips: 'Requires Max: Bracer, Clover.') |
| 17 | Luminaire (`prism_`) | evolution / foscari | Prismatic Missile + Crown [MAX] | `prism, growth` | *(none)* | FORK TIPS: no tips field at all (wiki Max-level flag not encoded) |
| 18 | Emergency Meeting (`report_`) | evolution / emergency | Report! + Mini Crewmate [MAX] | `report, minicrewmate` | *(none)* | FORK TIPS: no tips field at all (wiki Max-level flag not encoded) |
| 19 | Crossed Wires (`swipe_`) | evolution / emergency | Lucky Swipe + Mini Engineer [MAX] | `swipe, miniengineer` | *(none)* | FORK TIPS: no tips field at all (wiki Max-level flag not encoded) |
| 20 | Paranormal Scan (`scan_`) | evolution / emergency | Lifesign Scan + Mini Ghost [MAX] | `scan, minighost` | *(none)* | FORK TIPS: no tips field at all (wiki Max-level flag not encoded) |
| 21 | Unjust Ejection (`vent_`) | evolution / emergency | Just Vent + Mini Shapeshifter [MAX] | `vent, minishapeshifter` | *(none)* | FORK TIPS: no tips field at all (wiki Max-level flag not encoded) |
| 22 | Clear Asteroids (`debris_`) | evolution / emergency | Clear Debris + Mini Guardian [MAX] | `debris, miniguardian` | *(none)* | FORK TIPS: no tips field at all (wiki Max-level flag not encoded) |
| 23 | Impostongue (`tongue_`) | evolution / emergency | Sharp Tongue + Mini Impostor [MAX] | `tongue, miniimpostor` | *(none)* | FORK TIPS: no tips field at all (wiki Max-level flag not encoded) |
| 24 | Rocket Science (`rocks_`) | evolution / emergency | Science Rocks + Mini Scientist [MAX] | `rocks, miniscientist` | *(none)* | FORK TIPS: no tips field at all (wiki Max-level flag not encoded) |
| 25 | Stellar Blade (`stellarblade`) | evolution / castlevania | Discus + Parm Aegis [MAX] | `discus5, parmaegis` | *(none)* | FORK TIPS: no tips field at all (wiki Max-level flag not encoded) |
| 26 | The RPG (`therpg`) | evolution / castlevania | Hand Grenade + Candelabrador [MAX] | `handgrenade5, area` | *(none)* | FORK TIPS: no tips field at all (wiki Max-level flag not encoded) |
| 27 | Meal Ticket (`mealticket`) | evolution / castlevania | Wine Glass + Tirajisú [MAX] | `wineglass, revival` | *(none)* | FORK TIPS: no tips field at all (wiki Max-level flag not encoded) |
| 28 | Salamender (`salamender`) | evolution / castlevania | Raging Fire + Spinach [MAX] | `ragingfire, might` | *(none)* | FORK TIPS: no tips field at all (wiki Max-level flag not encoded) |
| 29 | Cocytus (`cocytus`) | evolution / castlevania | Ice Fang + Spellbinder [MAX] | `icefang, duration` | *(none)* | FORK TIPS: no tips field at all (wiki Max-level flag not encoded) |
| 30 | Pneuma Tempestas (`pneumatempestas`) | evolution / castlevania | Gale Force + Bracer [MAX] | `galeforce, speed` | *(none)* | FORK TIPS: no tips field at all (wiki Max-level flag not encoded) |
| 31 | Gemma Torpor (`gemmatorpor`) | evolution / castlevania | Rock Riot + Stone Mask [MAX] | `rockriot, greed` | *(none)* | FORK TIPS: no tips field at all (wiki Max-level flag not encoded) |
| 32 | Tenebris Tonitrus (`tenebristonitrus`) | evolution / castlevania | Fulgur + Duplicator [MAX] | `fulgur, amount` | *(none)* | FORK TIPS: no tips field at all (wiki Max-level flag not encoded) |
| 33 | Keremet Morbus (`kermetmorbus`) | evolution / castlevania | Keremet Bubbles + Armor [MAX] | `kermetbubbles, armor` | *(none)* | FORK TIPS: no tips field at all (wiki Max-level flag not encoded) |
| 34 | Nightmare (`nightmare`) | evolution / castlevania | Hex + Skull O'Maniac [MAX] | `hexcastle, curse` | *(none)* | FORK TIPS: no tips field at all (wiki Max-level flag not encoded) |
| 35 | Sanctuary (`sanctuary`) | evolution / castlevania | Refectio + Clover [MAX] | `refectio, luck` | *(none)* | FORK TIPS: no tips field at all (wiki Max-level flag not encoded) |
| 36 | Stamazza (`stamazza`) | evolution / castlevania | Mace + Hollow Heart [MAX] | `mace5, health` | *(none)* | FORK TIPS: no tips field at all (wiki Max-level flag not encoded) |
| 37 | Moon Rod (`moonflail`) | evolution / castlevania | Star Flail + Pummarola [MAX] | `starflail, recovery` | *(none)* | FORK TIPS: no tips field at all (wiki Max-level flag not encoded) |
| 38 | Gungnir-Souris (`gungnirsouris`) | evolution / castlevania | Trident + Duplicator [MAX] | `trident5, amount` | *(none)* | FORK TIPS: no tips field at all (wiki Max-level flag not encoded) |
| 39 | Nitesco (`nitesco`) | evolution / castlevania | Globus + Empty Tome [MAX] | `globus, cooldown` | *(none)* | FORK TIPS: no tips field at all (wiki Max-level flag not encoded) |
| 40 | Acerbatus (`acerbatus`) | evolution / castlevania | Optical Shot + Karoma's Mana [MAX] | `opticalshot, karomasmana` | *(none)* | FORK TIPS: no tips field at all (wiki Max-level flag not encoded) |
| 41 | Rapidus Fio (`rapidusfio`) | evolution / castlevania | Sonic Dash + Wings [MAX] | `sonicdash, wings` | *(none)* | FORK TIPS: no tips field at all (wiki Max-level flag not encoded) |
| 42 | Vol Luminatio (`volluminatio`) | evolution / castlevania | Luminatio + Crown [MAX] | `luminatio, growth` | *(none)* | FORK TIPS: no tips field at all (wiki Max-level flag not encoded) |
| 43 | Vol Umbra (`volumbra`) | evolution / castlevania | Umbra + Attractorb [MAX] | `umbra5, magnet` | *(none)* | FORK TIPS: no tips field at all (wiki Max-level flag not encoded) |
| 44 | Claimh Solais (`claimhsolais`) | evolution / castlevania | Pocket Knife + Torrona's Box [MAX] | `pocketknife, torrona` | *(none)* | FORK TIPS: no tips field at all (wiki Max-level flag not encoded) |
| 45 | NaneInferno (`naneinferno`) | evolution / antechamber | Infernolatro + Outer Saboteur [MAX] | `infernolatro, outersaboteur` | *(none)* | FORK TIPS: no tips field at all (wiki Max-level flag not encoded) |
| 46 | Cavendish (`cavendish`) | evolution / antechamber | Gros Michel + Outer Saboteur [MAX] | `grosmichel, outersaboteur` | *(none)* | FORK TIPS: no tips field at all (wiki Max-level flag not encoded) |
| 47 | Royal Flush (`royalflush`) | evolution / antechamber | Fibonacci Spritz + Outer Saboteur [MAX] | `fibonaccispritz, outersaboteur` | *(none)* | FORK TIPS: no tips field at all (wiki Max-level flag not encoded) |
| 48 | Negative Space (`negativespace`) | evolution / antechamber | Celestial Booster + Outer Saboteur [MAX] | `celestialbooster, outersaboteur` | *(none)* | FORK TIPS: no tips field at all (wiki Max-level flag not encoded) |

### Notable mismatches in detail

1. **Miracle of Multiplication (ingredient mismatch; base game).** Wiki row (line 206): base cell = `Penshin Fatcha:` followed by six tuna-form sprites `Tonno Subito`, `Tonnado`, `Tonn'omoto`, `Tonn'oddeeo`, `Tonne`, `Unsurpassed`; passive cell `{{NA|colspan=2}}`; result cell repeats the seven forms and then `6+ evolutions:` + `{{Sprite|Miracle of Multiplication}}`. Fork `miracleofmultiplication` has `itemIds: ["penshinfatcha"]`, no `tips`, description "Summons all tuna forms used this run... Cannot evolve." Per the wiki `Penshin Fatcha` page: it is a weapon selector (starting weapon of Para Kooleo) that evolves into itself to pick one of six tuna forms; each tuna form (Tonno Subito -> Tonnado -> Tonn'omoto -> Tonn'oddeeo -> Tonne -> Unsurpassed) is the next unlockable evolution; at the 6th evolution `Miracle of Multiplication` becomes selectable; no passive item is required. A planner needs a "weapon selector / N+ evolutions" concept; the fork model (`penshinfatcha` only) is an oversimplification. `wiki-recipes.json` records it as one row: result `Miracle of Multiplication`, weapons = all 7 tuna forms, `otherRequirements: ["6+ evolutions"]`, with the row's full explanation in `notes`.
2. **Godai Shuffle (fork tips list an extra passive).** Wiki: `Four Seasons + Candelabrador [MAX]` (line 408). Fork: `itemIds: ["seasons","area"]`, `tips: "Requires Max: Spinach, Candelabrador."` `Spinach` (`might`) appears in neither the wiki row nor the fork `itemIds`. Cross-check: `Weapons.wikitext` evolution table says `Max Level Candelabrador`, and the `Godai Shuffle` page says "requiring Candelabrador at max level". Verdict: fork `tips` has a spurious `Spinach`; wiki + fork `itemIds` agree on Candelabrador only.
3. **Millionaire (fork tips list an extra passive).** Wiki: `Flash Arrow + Bracer [MAX]` (line 527). Fork: `itemIds: ["arrow","speed"]`, `tips: "Requires Max: Bracer, Clover."` `Clover` (`luck`) is in neither the wiki row nor the fork `itemIds`. Cross-check: `Weapons.wikitext` says `Max Level Bracer`; the `Millionaire` page says "requiring Bracer at max level". Verdict: fork `tips` has a spurious `Clover`; wiki + fork `itemIds` agree on Bracer only.
4. **Wicked Ruler (fork says merely owned, wiki says Max level).** Wiki: `Chaos Rune + Spellbinder [MAX]` (line 250). Fork: `itemIds: ["chaosrune","duration"]`, `tips: "Requires: Spellbinder."` Cross-check: the `Wicked Ruler` page says "requires Spellbinder at max level" and `Weapons.wikitext` shows `Max Level Spellbinder`. Verdict: fork understates the requirement (non-max instead of max).
5. **The other 44 rows in the table** all have the same shape: wiki marks the single named passive `Max level`, fork has the right `itemIds` (and right single passive) but **no `tips` field**, so the max-level requirement is simply not encoded in the fork dump. E.g. `Mazo Familiar` (`pako` + `health`, wiki `Max level: Hollow Heart`), `Emergency Meeting` (`report` + `minicrewmate`, wiki `Max level: Mini Crewmate`), `Stellar Blade`/`The RPG`/`Meal Ticket`/`Salamender`/`Cocytus`/`Pneuma Tempestas`/`Gemma Torpor`/`Tenebris Tonitrus`/`Keremet Morbus`/`Nightmare`/`Sanctuary`/`Stamazza`/`Moon Rod`/`Gungnir-Souris`/`Nitesco`/`Acerbatus`/`Rapidus Fio`/`Vol Luminatio`/`Vol Umbra`/`Claimh Solais` (Castlevania), all 4 Ante Chamber evolutions (`Outer Saboteur`), etc.

> **Caveat on max-level flags (important for the planner).** `Max level` is only recorded here where the Evolution table explicitly prefixes the passive cell with "Max level:". The page's own Mechanics paragraph says: *"In the case of Infinite Corridor, Crimson Shroud, Sole Solution, Ashes of Muspell, and most of the weapons after Version 1.0 and from the DLCs, all related passive items must also be fully leveled."* Many Castlevania evolution rows (e.g. `Vampire Killer`, `Spirit Tornado Tip`, all the whip tips), all Emerald Diorama passive rows, `Embrace of Gaea`, `Kyra-Stones` and the Operation Guns rows do **not** carry the prefix in the table, and their individual pages only name the passive (no "max" wording). So treat `maxLevelPassives` as "explicitly flagged on the Evolution page"; "not flagged" is not proof that merely owning the passive suffices. See section 8.6.

## 4. MISSING_IN_FORK (4)

| # | Result | Kind / DLC | Wiki recipe | Investigation / verdict |
|---:|---|---|---|---|
| 1 | Carnagon Heart | evolution / base | Garneton + Spinach [MAX] | Patch 1.17 evolution. Neither the result nor its base weapon `Garneton` exists anywhere in the fork dump (weapons/evolutions/counterparts/passives). `page_Garneton.txt` (`evolution = Carnagon Heart`, `evolution-item = Spinach`, `max-level = Yes`) and `page_Carnagon_Heart.txt` (`requires1 = Garneton`, `requires2 = Spinach`, `id = EX_CANNON2`) confirm. Table marks Spinach Max level. **Add as new evolution (add Garneton weapon too).** |
| 2 | Hammer-Dah | evolution / base | Mart-Hello + Parm Aegis [MAX] | Patch 1.17 evolution. Neither result nor base weapon `Mart-Hello` exists in the fork dump. `page_Hammer_Dah.txt` (`requires1 = Mart-Hello`, `requires2 = Parm Aegis`, `max-level = 1`, `id = EX_HAMMER2`) confirms; table marks Parm Aegis Max level. **Add as new evolution (add Mart-Hello weapon too).** |
| 3 | Super Candybox II Turbo | gift / base | Candybox ; Source: Treasure Chest; Max level: passives + evolutions | Gift. Not present in fork `evolutions[]`, but it **is** present in fork `counterparts[]` as id `candybox_` (name "Super Candybox II Turbo", tips "Requires: Candybox."); base weapon `Candybox` maps to counterpart id `candybox`. So the fork knows the item only as a counterpart weapon, not as a gift/recipe, and does not encode the chest condition. Wiki row (line 300): `Candybox + Max level: passives + evolutions + Treasure Chest = Super Candybox II Turbo`. Per its page it is a weapon selector/gift with rarity 0.1 affected by Luck. **Add as gift; keep out of normal evolutions.** |
| 4 | One Disserting Angel | morph / base | Vergamena ; Character: Real Trio; Relic: Chaos Jet; Reach level 80 | Patch 1.17 Morph. Fork lacks the result, the base weapon `Vergamena`, the relic `Chaos Jet`, and the 1.17 character `Real Trio` (fork characters only have `Fake Trio`). `page_One_Disserting_Angel.txt` (`requires1 = Vergamena`, `requires2 = Chaos Jet`, `max-level = 1`, `id = EX_VERGAMENA2`; "reach level 80 as Real Trio after obtaining the Chaos Jet") and the Evolution page Morphs row confirm; the morph sprite is `Sefi Rotto` (the wiki cell links it wrongly to `Profusione D'Amore`). **Add as new morph + add Vergamena weapon, Chaos Jet relic, Real Trio character.** |

## 5. EXTRA_IN_FORK (0)

**None.** Every one of the 164 fork `evolutions[]` entries matched a wiki row (116 MATCH + 48 MISMATCH = 164); the wiki has 168 rows and 4 are missing from the fork. No fork evolution is an orphan, counterpart-only entry, or unlisted multi-stage evolution. (Counterpart weapons such as `Cygnus`, `Red Muscle`, `Candybox` live in fork `counterparts[]`, not `evolutions[]`; `candybox_` is the Super Candybox discussed above. `Special`-flagged fork entries such as Vandalier/Phieraggi/Fuwalafuwaloo/Bi-/Tri-Bracelet are all present on the wiki as unions/evolutions.)

## 6. Unresolved names and aliases

### Unresolved against the fork (all are patch-1.17 content)

| Wiki name | Used as | Where | Best guess / resolution |
|---|---|---|---|
| `Carnagon Heart` | result | Base game / Evolutions (line 187) | 1.17 evolution, `id = EX_CANNON2` per page; absent from fork. Add. |
| `Garneton` | base weapon | Base game / Evolutions (line 187) | 1.17 weapon, `id = EX_CANNON1` per page; absent from fork. Add. |
| `Hammer-Dah` | result | Base game / Evolutions (line 236) | 1.17 evolution, `id = EX_HAMMER2`; absent from fork. Add. |
| `Mart-Hello` | base weapon | Base game / Evolutions (line 236) | 1.17 weapon, `id = EX_HAMMER1` per `page_Mart_Hello.txt` (`evolution = Hammer-Dah`, `evolution-item = Parm Aegis`); absent from fork. Add. |
| `One Disserting Angel` | result | Base game / Morphs (line 373) | 1.17 morph evolution, `id = EX_VERGAMENA2`; absent from fork. Add. |
| `Vergamena` | base weapon | Base game / Morphs (line 373) | 1.17 weapon, `id = EX_VERGAMENA1` per `page_Vergamena.txt` (starting weapon of Real Trio); absent from fork. Add. |
| `Chaos Jet` | relic | Base game / Morphs (line 373) | 1.17 Chaos relic for Real Trio; absent from fork `passives`. Add. |

Also absent from the fork (characters, not ingredient lookups): `Real Trio` (morph base character, line 375; fork only has `Fake Trio`) and `Sefi Rotto` (morph result character, line 383).

### Aliases applied (resolved, no guessing left open)

| Wiki name | Fork target | Reason |
|---|---|---|
| `Tirajisú` (and fork tips spelling `Tiragisú`) | passive `revival` | Wiki spells it `Tirajisú`; fork passive id `revival` is named `Tiragisú` (g vs j). Same item. |
| `Magnet` (fork tips only, e.g. J'Odore) | passive `magnet` (Attractorb) | Fork tips use the stat name `Magnet`. |
| `Mini Crewmate` → `minicrewmate`; `Mini Engineer` → `miniengineer`; `Mini Ghost` → `minighost`; `Mini Shapeshifter` → `minishapeshifter`; `Mini Guardian` → `miniguardian`; `Mini Impostor` → `miniimpostor`; `Mini Scientist` → `miniscientist` | fork passives | Fork passive names carry a parenthetical base-weapon hint, e.g. `Mini Crewmate (Garlic)`, `Mini Engineer (Lightning)`, etc. |

Punctuation/accent-only differences resolved by normalization without aliases (spot checks): wiki Skull O'Maniac vs fork Skull O`Maniac (backtick); Torrona's Box vs Torrona`s Box; Song of Mana vs Song Of Mana; Carréllo; Kardía Phlegeton; Tirajisú; NO FUTURE; Mormegil Tip; Moon Rod; Long Inus; Boo Roo Boolle; Tonn'omoto; Tonn'oddeeo. `Armor` is the `Armor (item)` link on the wiki and `armor` in the fork.

## 7. Soft differences — real wiki requirements the fork schema does not carry

These rows are counted as MATCH/MISMATCH only on the ingredient+max-level criteria; the following requirements exist on the wiki and have no dedicated field in the fork dump.

1. **Glimmer requirement (21 Emerald Diorama rows).** Each of these needs a specific Glimmer ("tech") in addition to (or instead of) a passive; the fork only stores base weapon + passive and has no glimmer field:

| Result | Weapons | Passives | Glimmer (otherRequirements) |
|---|---|---|---|
| Dress Sword | Fleuret | — | Crystalline Carve |
| Espada Ropera | Dress Sword | — | Shocking Rush |
| Pursuant Blades | Splashers | Spellbinder | Dual Whirlwind |
| Hydra Cannon | Super Missile | — | Ballistic Missiles |
| Hyperion Bazooka | Hydra Cannon | — | Artificial Hailstorm |
| Gekkabijin | Twin Dragon | Karoma's Mana | Gravedigger |
| Pressure Point | Punch | — | Raksha |
| Gilded Hand | Pressure Point | — | Shenlong Firefist |
| Triangle Kick | Kick | Pummarola | Thunder Kick |
| Hecaton Machine Gun | Saber Machine Gun | — | Shockwave |
| Divergence | Hecaton Machine Gun | — | Bombarding Fire |
| Pendragon | Eagle Gun | Spinach | Falconfire |
| Lordstar | Town Sword | — | Swallow Slice |
| Dayblade | Lordstar | — | Airwave |
| Blood Chalice | Sanguine Star | Stone Mask | Blood Rage |
| Jetstream | Khukuri | Parm Aegis | Moonfall Slash |
| Falconwind | Bullova | Skull O'Maniac | Hell's Fury |
| Feather Spear | Glaive | — | Divine Lancer |
| Lohengrin | Feather Spear | — | Stardust |
| Zweihander | Flamberge | — | Bull Crush |
| Galatyn | Zweihander | — | Absetzen |

   (`Rings of Calamity` and `Emerald Wave` are the two Emerald rows without a glimmer; Rings needs `Max level: 5 passives` instead, Emerald Wave uses `Crown` like a normal evolution.) The 1.15-era base-game rows `Gaze of Gaea -> Embrace of Gaea` and `Magi-Stone -> Kyra-Stones` are plain passive evolutions (no glimmer) and are in section 8.6 because the wiki does not flag their passives as Max level.

2. **Morph character/level conditions (4 rows in fork).** `Anima of Mortaccio`, `Yatta Daikarin`, `Carrozza!`, `Profusione D'Amore`: fork stores weapon + chaos relic (as a passive id) only; required character (Mortaccio / Yatta Cavallo / Bianca Ramba / O'Sole Meeo) and `Reach level 80` are not encoded; no chest is needed for morphs. `One Disserting Angel` is the 5th morph and is missing from fork entirely (section 4).

3. **Generic "level up everything" conditions not encoded in fork tips/itemIds:** `Rings of Calamity` — wiki passive column: `Max level: 5 passives` (no named passive); fork `ringsofcalamity` has `itemIds: ["spiritrings"]`, no tips, and only its description says "Requires 5 passives at max level." `Alucard Shield` — wiki condition: `Max level: 6 passives + 6 evolutions`; fork `alucardshield` has `itemIds: ["alucardwords"]`, no tips. `Miracle of Multiplication` — `6+ evolutions`; fork has only `penshinfatcha` (also a hard MISMATCH, section 3). `Super Candybox II Turbo` — `Max level: passives + evolutions` (missing from fork evolutions, section 4).

4. **Gift source / kind.** All four gifts have `Source: Treasure Chest` and do not consume the base weapon(s), but the fork has no `kind` field; gift entries look like ordinary evolutions in `evolutions[]` (or, for Super Candybox, live in `counterparts[]`). Fork `special: true` is set only on certain union/intermediate entries, not on gifts.

5. **Universitas max-level nuance.** Evolution page: `Vol Luminatio + Vol Umbra + Treasure Chest` (no Max flags). `Weapons.wikitext` gift table: "Requires Vol Luminatio and Vol Umbra at max Level". Fork `universitas`: `itemIds: ["volluminatio","volumbra"]`, no tips, `special` absent (description only).

## 8. Special mechanics a planner must model (with quoted rows)

### 8.1 Chains — recipes that consume a previously evolved weapon (29 rows)

The wiki mechanics: *"On evolution, the base weapon is typically removed and the evolved weapon is added, while the passive item remains unaffected. On union, all requisite base weapons are removed and their union is added, reducing the number of occupied weapon slots."* So a planner must resolve transitive chains (base -> intermediate -> final) and treat union ingredients that are already evolutions as such:

| Final result | Kind | All weapon ingredients | Ingredient(s) that are themselves results | Chain |
|---|---|---|---|---|
| Tri-Bracelet | evolution | Bi-Bracelet | Bi-Bracelet | Bi-Bracelet -> Tri-Bracelet |
| Fuwalafuwaloo | union | Vento Sacro, Bloody Tear | Bloody Tear | Vento Sacro + Bloody Tear -> Fuwalafuwaloo |
| Argent Flow | evolution | Festive Winds | Festive Winds | Festive Winds -> Argent Flow |
| Shimmering Sands | union | Descent Into Misery, Kyra-Stones | Kyra-Stones | Descent Into Misery + Kyra-Stones -> Shimmering Sands |
| Melio Confodere | evolution | Vol Confodere | Vol Confodere | Vol Confodere -> Melio Confodere |
| Million Cut | union | Valmanway, Thousand Edge | Thousand Edge | Valmanway + Thousand Edge -> Million Cut |
| Ninth Circle | union | Icebrand, Unholy Vespers | Unholy Vespers | Icebrand + Unholy Vespers -> Ninth Circle |
| Dies Irae | union | Arrow of Goth, Mannajja | Mannajja | Arrow of Goth + Mannajja -> Dies Irae |
| Kardía Phlegeton | union | Aura Blast, Hellfire | Hellfire | Aura Blast + Hellfire -> Kardía Phlegeton |
| Lapiste Tepisto | union | Kaiser Knuckle, Tri-Bracelet | Tri-Bracelet | Kaiser Knuckle + Tri-Bracelet -> Lapiste Tepisto |
| Darkness Illusion | union | Svarog Statue, Valkyrie Turner | Valkyrie Turner | Svarog Statue + Valkyrie Turner -> Darkness Illusion |
| Carnage Heart | union | Troll Bomb, NO FUTURE | NO FUTURE | Troll Bomb + NO FUTURE -> Carnage Heart |
| Hydro Pump Climax | union | Hydro Storm, La Borra | La Borra | Hydro Storm + La Borra -> Hydro Pump Climax |
| Arch Angle | union | Grand Cross, Heaven Sword | Heaven Sword | Grand Cross + Heaven Sword -> Arch Angle |
| Spirit of Light | union | Summon Spirit, Holy Wand | Holy Wand | Summon Spirit + Holy Wand -> Spirit of Light |
| Power of Lire | union | Soul Steal, Vicious Hunger | Vicious Hunger | Soul Steal + Vicious Hunger -> Power of Lire |
| Legacy of Death: Soul River | union | Dark Rift, Death Spiral | Death Spiral | Dark Rift + Death Spiral -> Legacy of Death: Soul River |
| Vjaya Sisters | union | Sword Brothers, Thunder Loop | Thunder Loop | Sword Brothers + Thunder Loop -> Vjaya Sisters |
| Venus Crescent | union | Summon Spirit Tornado, Gorgeous Moon | Gorgeous Moon | Summon Spirit Tornado + Gorgeous Moon -> Venus Crescent |
| Dark Frogamorphosis | union | Anura, Soul Eater | Soul Eater | Anura + Soul Eater -> Dark Frogamorphosis |
| Alucard Shield | gift | Alucard Swords | Alucard Swords | Alucard Swords -> Alucard Shield |
| Universitas | gift | Vol Luminatio, Vol Umbra | Vol Luminatio, Vol Umbra | Vol Luminatio + Vol Umbra -> Universitas |
| Espada Ropera | evolution | Dress Sword | Dress Sword | Dress Sword -> Espada Ropera |
| Hyperion Bazooka | evolution | Hydra Cannon | Hydra Cannon | Hydra Cannon -> Hyperion Bazooka |
| Gilded Hand | evolution | Pressure Point | Pressure Point | Pressure Point -> Gilded Hand |
| Divergence | evolution | Hecaton Machine Gun | Hecaton Machine Gun | Hecaton Machine Gun -> Divergence |
| Dayblade | evolution | Lordstar | Lordstar | Lordstar -> Dayblade |
| Lohengrin | evolution | Feather Spear | Feather Spear | Feather Spear -> Lohengrin |
| Galatyn | evolution | Zweihander | Zweihander | Zweihander -> Galatyn |

Notable multi-stage single-weapon chains: `Bracelet -> Bi-Bracelet -> Tri-Bracelet` (and Tri-Bracelet is itself a union ingredient for Lapiste Tepisto), `Confodere -> Vol Confodere -> Melio Confodere`, `Silver Wind -> Festive Winds -> Argent Flow`, `Alucart Sworb -> Alucard Swords -> Alucard Shield (gift)`, and the Emerald two-step chains (Fleuret -> Dress Sword -> Espada Ropera; Super Missile -> Hydra Cannon -> Hyperion Bazooka; Punch -> Pressure Point -> Gilded Hand; Saber Machine Gun -> Hecaton Machine Gun -> Divergence; Town Sword -> Lordstar -> Dayblade; Glaive -> Feather Spear -> Lohengrin; Flamberge -> Zweihander -> Galatyn). `Miracle of Multiplication` is a special 7-form selector chain (section 8.8).

### 8.2 Unions — multiple weapons merged into one slot (26 rows)

Quote: *"A Union is a combination of two or more weapons. Union weapons share similar characteristics with evolved weapons, except the requisite weapons are merged into one weapon slot after the Union weapon is obtained."* *"In case of union, all base weapons must be fully leveled up. This may also require a passive item counterpart."* Only one union has a passive: `Phieraggi` needs `Tirajisú` (not flagged Max level in the wiki row); every other union has no passive.

| Result | DLC | Weapons consumed (count) | Passive |
|---|---|---|---:|
| Vandalier | base | Peachone, Ebony Wings (2) | — |
| Phieraggi | base | Phiera Der Tuphello, Eight The Sparrow (2) | Tirajisú |
| Fuwalafuwaloo | base | Vento Sacro, Bloody Tear (2) | — |
| LunarFlight | moonspell | LunarMight, LunarSight, LunarBight (3) | — |
| FireStall | bloodmoon | FireFall, FireBall, FireWall (3) | — |
| Shimmering Sands | bloodmoon | Descent Into Misery, Kyra-Stones (2) | — |
| Road to Heaven | bloodmoon | 108 Bocce, 108 Responsive Prayers (2) | — |
| SpellStrom | foscari | SpellString, SpellStream, SpellStrike (3) | — |
| Trinum Custodem | castlevania | Centralis Custos, Dextro Custos, Sinestro Custos (3) | — |
| Power of Sire | castlevania | Dominus Agony, Dominus Anger, Dominus Hatred (3) | — |
| Million Cut | castlevania | Valmanway, Thousand Edge (2) | — |
| Ninth Circle | castlevania | Icebrand, Unholy Vespers (2) | — |
| Dies Irae | castlevania | Arrow of Goth, Mannajja (2) | — |
| Kardía Phlegeton | castlevania | Aura Blast, Hellfire (2) | — |
| Lapiste Tepisto | castlevania | Kaiser Knuckle, Tri-Bracelet (2) | — |
| Darkness Illusion | castlevania | Svarog Statue, Valkyrie Turner (2) | — |
| Carnage Heart | castlevania | Troll Bomb, NO FUTURE (2) | — |
| Hydro Pump Climax | castlevania | Hydro Storm, La Borra (2) | — |
| Arch Angle | castlevania | Grand Cross, Heaven Sword (2) | — |
| Spirit of Light | castlevania | Summon Spirit, Holy Wand (2) | — |
| Power of Lire | castlevania | Soul Steal, Vicious Hunger (2) | — |
| Legacy of Death: Soul River | castlevania | Dark Rift, Death Spiral (2) | — |
| Vjaya Sisters | castlevania | Sword Brothers, Thunder Loop (2) | — |
| Venus Crescent | castlevania | Summon Spirit Tornado, Gorgeous Moon (2) | — |
| Dark Frogamorphosis | castlevania | Anura, Soul Eater (2) | — |
| Clock Tower | castlevania | Endo Gears, Peri Pendulum, Myo Lift, Epi Head (4) | — |

Three- and four-weapon unions: `LunarFlight` (3), `SpellStrom` (3), `FireStall` (3), `Trinum Custodem` (3), `Power of Sire` (3), `Clock Tower` (4). Pure base-game unions: `Vandalier` (Peachone + Ebony Wings, no passive), `Phieraggi`, `Fuwalafuwaloo` (Vento Sacro + Bloody Tear). Wiki Trivia: *"SpellStrom is the first ever three-weapon union. Clock Tower is the first four-weapon union. Alucard Shield can technically absorb all the evolved weapons into it, acting like a union. However, it is not classified as a union, but a gift."*

### 8.3 Gifts — do NOT consume the base weapon (4 rows)

Quotes: *"A Gift is an additional weapon or passive item a player receives when evolution conditions are met, and does not change any required weapons or items. Gifts act as an additional weapon or passive item, without replacing the base weapon."* *"Upon obtaining a Gift, the base weapon will not be replaced when the Gift is obtained."* Each gift row also has a Source column = Treasure Chest, and the gift is added alongside the base, so no slot is freed. Raw rows (all captured verbatim in `wiki-recipes.json`):

- **Sole Solution** (base) — weapons: Victory Sword; passives: Torrona's Box [MAX: Torrona's Box]; other: Source: Treasure Chest. Raw passive cell: `Max level:<br />{{Sprite|Torrona's Box|small|1|1}}`. Gift: base weapon (Victory Sword) is NOT consumed; source is a Treasure Chest. Wiki marks Torrona's Box as Max level. Weapons.wikitext gift table says Victory Sword and Torrona's Box are both required at max Level (base weapons are always max level). Raw wiki line 292.
- **Super Candybox II Turbo** (base) — weapons: Candybox; passives: —; other: Source: Treasure Chest; Max level: passives + evolutions. Raw passive cell: `Max level:\n[[Passive items|passives]]<br>+<br>\nevolutions`. Gift: base weapon (Candybox) is NOT consumed; source is a Treasure Chest. The wiki condition cell reads "Max level: passives + evolutions" (ambiguous shorthand). Per the Super Candybox II Turbo page: requires fully upgraded weapons/passives (so Coin Bags spawn in chests) plus having obtained Candybox; then a Luck-based chance (rarity 0.1) to appear from any Treasure Chest in place of a Big Coin Bag. Weapon selector: offers a choice among evolutions already unlocked in previous runs. Raw wiki line 300.
- **Alucard Shield** (castlevania) — weapons: Alucard Swords; passives: —; other: Source: Treasure Chest; Max level: 6 passives + 6 evolutions. Raw passive cell: `Max level:\n6 [[Passive items|passives]]<br>+<br>\n6 evolutions`. Gift: base weapon (Alucard Swords) is NOT consumed; source is a Treasure Chest. Condition raw: "Max level: 6 passives + 6 evolutions" (Weapons.wikitext gift table: "Requires any 6 evolutions and 6 passive items at max Level"). Acts like a union by absorbing equipped evolved weapons, but is officially classified as a Gift. Raw wiki line 1066.
- **Universitas** (castlevania) — weapons: Vol Luminatio, Vol Umbra; passives: —; other: Source: Treasure Chest. Raw passive cell: ``. Gift: base weapons (Vol Luminatio and Vol Umbra, both intermediate evolutions) are NOT consumed; source is a Treasure Chest. The Evolution page does not mark Max level; the Weapons.wikitext gift table says both are required at max Level. Raw wiki line 1076.

Note `Alucard Shield` is the gift of `Alucard Swords` and absorbs all other equipped evolutions (actionable only as a gift, not a union). `Super Candybox II Turbo` is a weapon selector; `Universitas` is the gift of the two Castlevania intermediate evolutions `Vol Luminatio` + `Vol Umbra`.

**Passive consumption exception:** the Emergency Meeting and Operation Guns sections state that passive items are consumed on evolution, unlike the normal rule. Emergency Meeting: *"The passive item will be consumed after evolving, and can be obtained again through leveling or pick-ups."* (7 rows: Emergency Meeting, Crossed Wires, Paranormal Scan, Unjust Ejection, Clear Asteroids, Impostongue, Rocket Science — each needs its Mini passive at Max level.) Operation Guns: *"The Weapon Power-Up will be consumed after evolving, and can be obtained again through leveling or pick-ups."* (all 11 rows need Weapon Power-Up; 10 of them also need a second, non-max-flagged passive: Prototype B, C, Pronto Beam, Fire-L3GS, Wave Beam, Multistage Missiles, Atmo-Torpedo, BFC2000-AD, Time Warp, Big Fuzzy Fist; Prototype A needs only Weapon Power-Up.)

### 8.4 Morphs — character + relic + level (5 wiki rows, 4 in fork)

Quote: *"A Morph involves a permanent transformation for a specific character, attainable by reaching a high enough level and acquiring certain relics as catalysts."* *"When a base game character morphs, their starting weapon evolves into a new weapon as well, and picking up a chest is not required."* *"In the base game, only Mortaccio, Yatta Cavallo, Bianca Ramba, and O'Sole Meeo can morph with certain weapons."* So: no chest, no passive item (the relic is a Chaos Passive in fork `passives`), and the morph is automatic at level 80 with the relic on the right character.

| Result | Base weapon | Character | Relic | Condition | Raw line |
|---|---|---|---|---|---:|
| Anima of Mortaccio | Bone | Mortaccio | Chaos Malachite | Reach level 80 | 325 |
| Yatta Daikarin | Cherry Bomb | Yatta Cavallo | Chaos Rosalia | Reach level 80 | 337 |
| Carrozza! | Carréllo | Bianca Ramba | Chaos Lazulia | Reach level 80 | 349 |
| Profusione D'Amore | Celestial Dusting | O'Sole Meeo | Chaos Altemanna | Reach level 80 | 361 |
| One Disserting Angel | Vergamena | Real Trio | Chaos Jet | Reach level 80 | 373 |

Morph + weapon together transform the character (e.g. `Bone + Mortaccio + Chaos Malachite + Reach level 80 = Anima of Mortaccio + Mortaccio (Anima of Mortaccio)`). `One Disserting Angel` (new 1.17) is the morph of Real Trio with Chaos Jet; wiki morph character sprite `Sefi Rotto`.

### 8.5 Recipes needing more than one passive (12 rows)

| Result | Kind / DLC | Passives (MAX marked) |
|---|---|---|
| Infinite Corridor | evolution / base | Silver Ring [MAX], Gold Ring [MAX] |
| Crimson Shroud | evolution / base | Metaglio Left [MAX], Metaglio Right [MAX] |
| Prototype B | evolution / operationguns | Weapon Power-Up, Bracer |
| Prototype C | evolution / operationguns | Weapon Power-Up, Empty Tome |
| Pronto Beam | evolution / operationguns | Weapon Power-Up, Tirajisú |
| Fire-L3GS | evolution / operationguns | Weapon Power-Up, Candelabrador |
| Wave Beam | evolution / operationguns | Weapon Power-Up, Armor |
| Multistage Missiles | evolution / operationguns | Weapon Power-Up, Duplicator |
| Atmo-Torpedo | evolution / operationguns | Weapon Power-Up, Attractorb |
| BFC2000-AD | evolution / operationguns | Weapon Power-Up, Clover |
| Time Warp | evolution / operationguns | Weapon Power-Up, Wings |
| Big Fuzzy Fist | evolution / operationguns | Weapon Power-Up, Hollow Heart |

`Infinite Corridor` and `Crimson Shroud` need two max-level rings/signs; the ten Operation Guns rows need `Weapon Power-Up` + one normal passive. No recipe needs three named passives.

### 8.6 Passive at max level vs merely owned

**60 wiki rows explicitly flag at least one passive `Max level`** (listed below). **54 rows name a passive without the flag.** Fork captures only part of this (see sections 3 and 7): 47 of the 48 mismatches involve max-level flags (44 fork rows with no `tips` field, 1 fork row with a non-max `Requires:`, 2 fork tips carrying an extra spurious name); the 48th is the Miracle of Multiplication ingredient mismatch.

Rows with explicit `Max level` flags:

- **Infinite Corridor** (base): Silver Ring, Gold Ring
- **Crimson Shroud** (base): Metaglio Left, Metaglio Right
- **Mazo Familiar** (base): Hollow Heart
- **Gunastrophe** (base): Bracer
- **Carnagon Heart** (base): Spinach
- **Spirit Disturbance** (base): Tirajisú
- **Ashes of Muspell** (base): Torrona's Box
- **Celestial Voulge** (base): Wings
- **Seraphic Cry** (base): Clover
- **Hammer-Dah** (base): Parm Aegis
- **Photonstorm** (base): Empty Tome
- **Wicked Ruler** (base): Spellbinder
- **Sole Solution** (base): Torrona's Box
- **Festive Winds** (moonspell): Pummarola
- **Argent Flow** (moonspell): Torrona's Box
- **Godai Shuffle** (moonspell): Candelabrador
- **Echo Night** (moonspell): Duplicator
- **J'Odore** (moonspell): Attractorb
- **Muramasa** (moonspell): Stone Mask
- **Boo Roo Boolle** (moonspell): Spellbinder
- **Cardinal Rain** (bloodmoon): Pummarola
- **Dust to Dust** (bloodmoon): Candelabrador
- **Bloodlust** (bloodmoon): Duplicator
- **Forbidden Siren** (bloodmoon): Attractorb
- **Damnation** (bloodmoon): Torrona's Box
- **Legionnaire** (foscari): Armor
- **Millionaire** (foscari): Bracer
- **Luminaire** (foscari): Crown
- **Ophion** (foscari): Skull O'Maniac
- **Emergency Meeting** (emergency): Mini Crewmate
- **Crossed Wires** (emergency): Mini Engineer
- **Paranormal Scan** (emergency): Mini Ghost
- **Unjust Ejection** (emergency): Mini Shapeshifter
- **Clear Asteroids** (emergency): Mini Guardian
- **Impostongue** (emergency): Mini Impostor
- **Rocket Science** (emergency): Mini Scientist
- **Stellar Blade** (castlevania): Parm Aegis
- **The RPG** (castlevania): Candelabrador
- **Meal Ticket** (castlevania): Tirajisú
- **Salamender** (castlevania): Spinach
- **Cocytus** (castlevania): Spellbinder
- **Pneuma Tempestas** (castlevania): Bracer
- **Gemma Torpor** (castlevania): Stone Mask
- **Tenebris Tonitrus** (castlevania): Duplicator
- **Keremet Morbus** (castlevania): Armor
- **Nightmare** (castlevania): Skull O'Maniac
- **Sanctuary** (castlevania): Clover
- **Stamazza** (castlevania): Hollow Heart
- **Moon Rod** (castlevania): Pummarola
- **Gungnir-Souris** (castlevania): Duplicator
- **Nitesco** (castlevania): Empty Tome
- **Acerbatus** (castlevania): Karoma's Mana
- **Rapidus Fio** (castlevania): Wings
- **Vol Luminatio** (castlevania): Crown
- **Vol Umbra** (castlevania): Attractorb
- **Claimh Solais** (castlevania): Torrona's Box
- **NaneInferno** (antechamber): Outer Saboteur
- **Cavendish** (antechamber): Outer Saboteur
- **Royal Flush** (antechamber): Outer Saboteur
- **Negative Space** (antechamber): Outer Saboteur

Rows naming passives **without** `Max level` in the wiki table:

- **base** (18): Bloody Tear (Hollow Heart); Holy Wand (Empty Tome); Thousand Edge (Bracer); Death Spiral (Candelabrador); Heaven Sword (Clover); Unholy Vespers (Spellbinder); Hellfire (Spinach); Soul Eater (Pummarola); La Borra (Attractorb); NO FUTURE (Armor); Thunder Loop (Duplicator); Gorgeous Moon (Crown); Vicious Hunger (Stone Mask); Mannajja (Skull O'Maniac); Valkyrie Turner (Wings); Embrace of Gaea (Parm Aegis); Kyra-Stones (Karoma's Mana); Phieraggi (Tirajisú)
- **operationguns** (11): Prototype A (Weapon Power-Up); Prototype B (Weapon Power-Up, Bracer); Prototype C (Weapon Power-Up, Empty Tome); Pronto Beam (Weapon Power-Up, Tirajisú); Fire-L3GS (Weapon Power-Up, Candelabrador); Wave Beam (Weapon Power-Up, Armor); Multistage Missiles (Weapon Power-Up, Duplicator); Atmo-Torpedo (Weapon Power-Up, Attractorb); BFC2000-AD (Weapon Power-Up, Clover); Time Warp (Weapon Power-Up, Wings); Big Fuzzy Fist (Weapon Power-Up, Hollow Heart)
- **castlevania** (17): Vampire Killer (Tirajisú); Spirit Tornado Tip (Crown); Cross Crasher Tip (Clover); Hydrostormer Tip (Attractorb); Crissaegrim Tip (Skull O'Maniac); Mormegil Tip (Stone Mask); Daybreaker Tip (Candelabrador); Aurablaster Tip (Hollow Heart); Yagyu Shuriken (Empty Tome); Bwaka Knife (Bracer); Long Inus (Spellbinder); Wrecking Ball (Armor); Jewel Gun (Karoma's Mana); Thunderbolt Spear (Wings); Dark Iron Shield (Parm Aegis); Sacred Beasts Tower Shield (Pummarola); Rune Sword (Spinach)
- **emerald** (8): Pursuant Blades (Spellbinder); Gekkabijin (Karoma's Mana); Triangle Kick (Pummarola); Pendragon (Spinach); Blood Chalice (Stone Mask); Jetstream (Parm Aegis); Falconwind (Skull O'Maniac); Emerald Wave (Crown)

Important interpretation notes for the planner:
- The Evolution table flags `Max level` in a passive cell by prefixing "Max level:" to the whole cell (applies to all sprites in it). The Mechanics paragraph says: *"The player must have a fully leveled base weapon and its counterpart (required level varies by case) in their inventory... In the case of Infinite Corridor, Crimson Shroud, Sole Solution, Ashes of Muspell, and most of the weapons after Version 1.0 and from the DLCs, all related passive items must also be fully leveled."*
- The unflagged rows therefore mix (a) base-game / early rows where merely owning the passive is genuinely enough (first 15 base evolutions, Phieraggi, Vandalier/Fuwalafuwaloo, etc.) and (b) later/DLC rows where the table simply omits the prefix. In particular: `Embrace of Gaea` (Gaze of Gaea + Parm Aegis) and `Kyra-Stones` (Magi-Stone + Karoma's Mana) are flagged non-max on the Evolution page, `Weapons.wikitext`, and the fork tips ("Requires: Parm Aegis." / "Requires: Karoma's Mana."); all 8 passive rows in Emerald Diorama (the other 15 Emerald rows have no passive) and ALL Castlevania rows except the ones listed above (Stellar Blade, The RPG, Meal Ticket, Salamender, Cocytus, Pneuma Tempestas, Gemma Torpor, Tenebris Tonitrus, Keremet Morbus, Nightmare, Sanctuary, Stamazza, Moon Rod, Gungnir-Souris, Nitesco, Acerbatus, Rapidus Fio, Vol Luminatio, Vol Umbra, Claimh Solais) have no Max flag in the table. Treat unflagged DLC/Castlevania passives as "wiki does not explicitly require max" with low confidence, not as proven merely-owned.
- Conversely, the wiki's own `Weapons.wikitext` gift table is stricter than the Evolution page for `Universitas` (both Vol Luminatio and Vol Umbra at max Level; Evolution page has no Max flag) and for `Sole Solution` (Victory Sword + Torrona's Box both max Level; base weapons are always maxed anyway).
- `Spirit Disturbance` requires `Tirajisú` at Max level (wiki); fork had no tips. `Wicked Ruler` fork says `Requires:` but wiki/individual page say Max level. `Hammer-Dah` requires `Parm Aegis` at Max level, `Carnagon Heart` requires `Spinach` at Max level (both 1.17).

### 8.7 Recipes with extra conditions (otherRequirements not empty)

Counts: 21 glimmer rows (listed in section 7), 5 morph rows (character + relic + level 80), 1 `Max level: 5 passives` (Rings of Calamity), 1 `6+ evolutions` (Miracle of Multiplication), and 4 gift rows (all carry `Source: Treasure Chest`; Super Candybox II Turbo and Alucard Shield also carry a generic max-level condition). Full list of non-glimmer otherRequirements:

| Result | Kind / DLC | otherRequirements |
|---|---|---|
| Miracle of Multiplication | evolution / base | 6+ evolutions |
| Sole Solution | gift / base | Source: Treasure Chest |
| Super Candybox II Turbo | gift / base | Source: Treasure Chest; Max level: passives + evolutions |
| Anima of Mortaccio | morph / base | Character: Mortaccio; Relic: Chaos Malachite; Reach level 80 |
| Yatta Daikarin | morph / base | Character: Yatta Cavallo; Relic: Chaos Rosalia; Reach level 80 |
| Carrozza! | morph / base | Character: Bianca Ramba; Relic: Chaos Lazulia; Reach level 80 |
| Profusione D'Amore | morph / base | Character: O'Sole Meeo; Relic: Chaos Altemanna; Reach level 80 |
| One Disserting Angel | morph / base | Character: Real Trio; Relic: Chaos Jet; Reach level 80 |
| Alucard Shield | gift / castlevania | Source: Treasure Chest; Max level: 6 passives + 6 evolutions |
| Universitas | gift / castlevania | Source: Treasure Chest |
| Rings of Calamity | evolution / emerald | Max level: 5 passives |

No Evolution-table row mentions a stage, a specific boss, or an arcana; stage/chest-timing rules are global mechanics (Mechanics section: chests from boss waves at/after 10:00, with stage exceptions, Gyorunton, co-op shared passives, etc.). The 1.17 pages add no stage/character condition beyond the morph requirements above.

### 8.8 Weapon-selector / special rows

- **Penshin Fatcha -> Miracle of Multiplication (row line 206, base game, evolution column).** The wiki row is quoted in full in section 3 item 1 and in `notes` of `wiki-recipes.json`. The Penshin Fatcha page says: *"Its evolution is itself, allowing the player to pick one of the six tuna forms. At six or more evolutions, it can be evolved into Miracle of Multiplication."* and *"All six forms have a max level of six, and do not require passive items to evolve."* A planner should model this as a selector with 6 evolving forms (`Tonno Subito` -> `Tonnado` -> `Tonn'omoto` -> `Tonn'oddeeo` -> `Tonne` -> `Unsurpassed`, each `Evolve the <previous>` per Weapons.wikitext) and a 6+ evolution unlock of `Miracle of Multiplication`. Fork only has `penshinfatcha` -> `miracleofmultiplication` with no intermediate evolutions, and all seven tuna names already exist as fork weapons.
- **Candybox / Super Candybox II Turbo.** `Candybox` is a single-use weapon-selector item (starting weapon of Alucard/Shanoa/Soma via unlock; also obtainable through Hail from the Future/random events). `Super Candybox II Turbo` is its gift; see sections 4 and 7.
- **Alucard Shield** absorbs all other equipped evolved weapons and triggers them; wiki Trivia explicitly says it acts like a union but is classified as a gift. It is in fork as `alucardshield` with `itemIds: ["alucardwords"]`.

## 9. Self-check of `wiki-recipes.json`

- Recipes in JSON: **168** (168 table rows: 133 evolution / 26 union / 4 gift / 5 morph).
- Every recipe has a non-empty `resultName` and at least one weapon: **yes** (28 with >1 weapon).
- Duplicate result names: **none** — no two distinct recipes produce the same result; every wiki result name is unique.
- All `dlc` values in the allowed set {base, moonspell, foscari, emergency, operationguns, castlevania, emerald, antechamber, bloodmoon}: **yes**.
- All `kind` values in {evolution, union, gift, morph}: **yes**.
- Every `maxLevelPassives` entry is also in `passives`: **yes**.
- Schema keys per recipe: resultName, kind, weapons, passives, maxLevelPassives, otherRequirements, passiveRaw, section, dlc, notes. Top-level: source, fetchedAt, recipes.
- Rows with `otherRequirements` empty: 136; rows with `passiveRaw` empty (no passive cell / NA): 47.
- Known uncertainty: (1) 7 unresolved 1.17 names (section 6); (2) max-level semantics for unflagged rows (section 8.6); (3) `Miracle of Multiplication` row modeling (section 8.8); (4) `Super Candybox II Turbo` condition shorthand (its `notes`). Nothing was silently dropped; no name was guessed without being marked.
