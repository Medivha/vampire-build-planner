# Vampire Survivors 1.17 "Biggus Discus" — Slots, Limits & Extra-Item Mechanics (sourced inventory)

*Researched 2026-12-24 from the live Vampire Survivors Wiki (vampire.survivors.wiki) via its MediaWiki API (wikitext + rendered Cargo tables). Game version: patch 1.17 "Biggus Discus" (15 Dec 2026), all DLCs out (Legacy of the Moonspell, Tides of the Foscari, Emergency Meeting, Operation Guns, Ode to Castlevania, Emerald Diorama, Ante Chamber, Legacy of the Bloodmoon). Machine-readable twin: `research/mechanics.json`.*

Every rule below is backed by at least one fetched wiki page and a short quote (templates rendered to plain text; wording otherwise as on the page). "Modelled now: yes / partially / no" refers to the planner as described in the brief plus a quick read of `src/lib/engine.ts` (`WEAPON_SLOTS = 6`, `PASSIVE_SLOTS = 6`, `ARCANA_SLOTS = 3`, `sigma: 5`, `avatar: 4`, `perkeo: 100`, `darkana6 -> 99`, `amimicvalkyrie -> +3`, `noSlot` handled for Amimic family only, `maxWeaponSlots` always 6).

## TL;DR — the findings that matter most

1. **Arcanas are not capped at 3 by the game.** "There is no limit to the amount of Arcanas a player can have at one time." Beyond the 3 base picks: Inverse Mode Merchant (20,000 gold) gives a 4th (and Endless + Inverse repeats it every cycle), Queen Sigma picks at levels 1/2/3/77/108 (5 total; her Arcana chests turn regular once she has 3+), **Nathan Graves gets extra Arcana selections at 7:00 and 14:00 (6 total, 7 in Inverse)**, Blackmore starts with V and is "able to gain up to five", Santa Ladonna finds Arcanas in evolution-capable chests without affecting her max, Nameless Fool can gain up to 3 random Darkanas on Last Breath, Moonlight Bolero (VI) keeps dropping Arcana Chests (10%/5% per minute) until all unlocked Arcanas are collected, and **25 characters/forms start with a built-in Arcana that takes no slot** (every regular Arcana except VII - Iron Blue Will has a dedicated starting character; Fake Trio has 2 forms; Chaos starts with 21 of the 22 regular Arcanas, all but Game Killer).
2. **Passive slots above 6** are common conditional effects, not exceptions: Amimic Valkyrie (+3 gated by 100/1,000 gold), Perkeo (100, ignores co-op reduction), **Congregation (+1 per Revival owned; base 0)**, **Engineer Gino (+1 at levels 2, 12, 22, even when full → 9)**, **Zi'Assunta Belpaese's Survarot card GALActic skill (+1 at 2.5k/7.5k/15k gold and again every 15k gold)** and the same as a random FOIL Survarot skill, Arma Dio (+1 extra passive each; up to 7/run from Hail from the Future (X), plus stage spawns and Candybox), Dark Chests (Moonlight Bolero / Call of a Mad Moon, 50% new passive even at full), stage-item passives picked at >=6, Mini Crewmates (selectable at the passive limit), Weapon Power-Up (not counted in the passive limit), gift passives (Amimic family, Pearl magatama, Velvet Dodecahedron, Outer Saboteur, Familiars), Random Events "Free Passive".
3. **Weapons above 6** come from hidden weapons (35 characters/forms in `hiddenWeapons`), stage-item weapons (Tiny Bridge, Astral Stair, Space 54, The Coop + many DLC stages; Zi'Appunta's Golden Chests and Call of a Mad Moon-upgraded Golden Chests; Annette's 4 clockwork weapons; Eleanor's 2 spawned spells; Je-Ne-Viv's 3 spawned spells), **Candybox (explicitly "one of the few ways to obtain more than six weapons")** and **Super Candybox II Turbo** (choose an evolved weapon), and slot-ignoring 4th level-up options (Cornell, Juste, Young Maria Renard, Hector, possibly Hugh/Barlowe).
4. **Slot-freeing** beyond unions: Santa Ladonna's hidden evolutions free 3 weapon slots (Santa Water + King Bible + Cross at level 8 → hidden La Borra/Unholy Vespers/Heaven Sword); **Alucard Shield is the one gift that takes a weapon slot, absorbs every other evolved weapon turning them hidden and frees their slots**; Tirajisú is removed when its Revives are exhausted, freeing a passive slot (next over-limit stage item fills it).
5. **Gifts are not all slot-free.** Sole Solution: "without actually taking up any of the weapon or passive item slots". Super Candybox II Turbo and Gifts generally don't occupy slots, but **Alucard Shield "Functions as a weapon and take a weapon slot."**
6. **Co-op / Party Mode change the limits themselves**: with 2/3/4 players each player has only **4/3/2 weapons AND passives** (reduced slots count as empty for Silent Old Sanctuary; Perkeo ignores the passive cap; Arcanas are shared by every player; "Share Passives" shares passives for stats/evolutions).
7. **Modes mostly do not change slots** — Inverse/Hurry/Hyper/Endless only matter through the Merchant Arcana (Inverse; repeatable in Endless), the Arcana toggle (can disable Arcanas), Eudaimonia Machine (Arcanas disabled), Room 1665 (no start pick; pre-placed Arcana chests only), and special-stage Arcana boss timings (Boss Rash / Bat Country / Tiny Bridge at 5:00 and 10:00).
8. **The planner dataset needs data fixes** for several characters' starting kits (see "Dataset gaps" appendix: Celia, Soleil, Sargon, Megalo Dracula, Master Librarian/Ferryman swap, Galamoth, Megalo Death, etc.).

## Inventory counts

| Topic | Rules | of which modelled yes / partially / no |
|---|---|---|
| arcana-picks | 37 | 2 / 3 / 32 |
| passive-slots | 23 | 3 / 4 / 16 |
| weapon-slots | 29 | 3 / 6 / 20 |
| extra-items | 8 | 0 / 0 / 8 |
| modes | 14 | 0 / 0 / 14 |
| **total** | **111** | **8 / 13 / 90** |

Confidence: high 89, medium 19, low 3. Hidden-weapon entries: 35. Open questions: 18.

## Baseline (unchanged fixed limits)

### weaponSlots = 6

Default maximum weapons is 6. Level-up weapons/evolutions/unions fill these slots; Mindbender can only LOWER the setting (1-6) and cannot raise above 6. Above-6 weapons come from hidden weapons (see hiddenWeapons), stage-item weapons (stage pickups / Golden Treasure Chests / character spawns), weapon selectors (Candybox, Super Candybox II Turbo, Arma Dio-like), and gifts (Sole Solution and Universitas take no slot; Alucard Shield DOES take 1 slot but absorbs other evolved weapons and frees their slots). Unions reduce occupied slots (N -> 1).

Sources: https://vampire.survivors.wiki/w/Mindbender, https://vampire.survivors.wiki/w/Weapons, https://vampire.survivors.wiki/w/Evolution, https://vampire.survivors.wiki/w/Gifts, https://vampire.survivors.wiki/w/Alucard_Shield

### passiveSlots = 6

6 normal passive item slots from level-ups. More passives beyond 6 come from: stage-item passives picked while at >=6, Dark Chests from Moonlight Bolero (VI) / Call of a Mad Moon (XIII), Arma Dio (stage/level-up/Candybox/Hail from the Future up to 7), Mini Crewmates & Weapon Power-Up (selectable at/after cap), gift passives not occupying slots (Amimic family, Pearl magatama, Velvet Dodecahedron, Outer Saboteur, Familiars), Amimic Valkyrie (+3 via gold), Perkeo (100), Congregation (+1 per Revival above 0), Engineer Gino (+3 at levels 2/12/22), Zi'Assunta Belpaese Survarot / FOIL Survarot skill (+1 per gold threshold, repeats every 15k), Random Events Free Passive; co-op/Party reduces it to 4/3/2 for 2/3/4 players (Perkeo ignores).

Sources: https://vampire.survivors.wiki/w/Passive_items, https://vampire.survivors.wiki/w/Perkeo, https://vampire.survivors.wiki/w/Amimic_Valkyrie, https://vampire.survivors.wiki/w/Congregation, https://vampire.survivors.wiki/w/Engineer_Gino, https://vampire.survivors.wiki/w/Survarot

### arcanaPicks = 3

**When:** 1 at run start + Arcana Chest from 11:00 boss + Arcana Chest from 21:00 boss (bosses at 5:00 and 10:00 on Boss Rash/Bat Country/Tiny Bridge). 4 in Inverse Mode (Merchant sells one for 20,000 gold). More via: Queen Sigma (levels 1,2,3,77,108 -> 5 total), Nathan Graves (+2 selections at 7:00 and 14:00 -> 6 total, 7 in Inverse), Blackmore (built-in V + 'up to five'), Moonlight Bolero (VI) (Arcana Chests from 1-minute bosses, unlimited over time), Santa Ladonna (Arcanas in evolution chests, extra beyond cap), Nameless Fool (up to 3 random Darkanas on Last Breath), Chaos (starts with all regular Arcanas except Game Killer 0), many Ode to Castlevania characters with built-in Arcanas that do not take a slot, Endless + Inverse Merchant (one per cycle until all unlocked collected).

Base arcana budget is 3 picks (start + 11:00 chest + 21:00 chest; 4 in Inverse via the 20,000-gold Merchant Arcana). Many characters/arcanas/items add picks or built-in Arcanas without taking a slot; see the arcana-picks rules.

Sources: https://vampire.survivors.wiki/w/Arcanas, https://vampire.survivors.wiki/w/Stages, https://vampire.survivors.wiki/w/Queen_Sigma, https://vampire.survivors.wiki/w/Nathan_Graves, https://vampire.survivors.wiki/w/Moonlight_Bolero_(VI), https://vampire.survivors.wiki/w/Santa_Ladonna, https://vampire.survivors.wiki/w/Nameless_Fool, https://vampire.survivors.wiki/w/Chaos

## A. Arcana picks — exact rules, extra picks, built-in Arcanas

Base is 3 picks (1 start choice + 11:00 chest + 21:00 chest); Inverse adds the Merchant Arcana; Endless + Inverse repeats it each cycle. Built-in Arcanas (the `arcana-builtin-*` rules) do not consume picks/slots and remain active when Arcanas are disabled.

### `arcana-base-three` — All runs (Arcanas enabled)

- **Topic:** arcana-picks · **Applies to:** global · **Modelled now:** yes · **Confidence:** high
- **Effect:** Base budget is 3 Arcana picks: 1 free choice at run start (any unlocked Arcana/Darkana), 1 Arcana Chest from the 11:00 boss and 1 from the 21:00 boss. Once the player has 3+ Arcanas the Arcana bosses drop regular chests instead.
- **Planner modelling:** target `maxArcanas`, type `set`, value `3`, unit `picks`; condition: Arcanas enabled; normal stage timing; 4 picks in Inverse Mode via the Merchant (see arcana-inverse-merchant); automatic: true
- **Wiki quote:** > With Arcanas enabled, the player can obtain up to three Arcanas over the course of a run (although through certain means, more than three can be obtained): At the beginning of a run, the player is allowed to choose one of any unlocked Arcanas or Darkanas. ... At 11:00 and 21:00, a special boss will spawn who, upon death, drops an Arcana Chest. Upon being picked up, the chest will allow the player to choose an additional Arcana. ... If the player has three or more Arcanas, the Arcana bosses will instead drop regular chests.
- **Sources:** https://vampire.survivors.wiki/w/Arcanas, https://vampire.survivors.wiki/w/Stages

### `arcana-inverse-merchant` — Inverse Mode (Merchant Arcana)

- **Topic:** arcana-picks · **Applies to:** mode · **Modelled now:** no · **Confidence:** high
- **Effect:** +1 Arcana purchasable from the Merchant for 20,000 gold, regardless of how many Arcanas the player already has; all unlocked Arcanas are offered. This is the normal 4th Arcana in Inverse Mode.
- **Planner modelling:** target `maxArcanas`, type `add`, value `1`, unit `Arcana (Merchant purchase)`; condition: Inverse Mode enabled and 20,000 gold paid to the Merchant; automatic: false
- **Wiki quote:** > If Inverse mode is active, the Merchant will sell an Arcana for 20,000, regardless of how many Arcanas the player currently has. All unlocked Arcanas are available as choices.
- **Sources:** https://vampire.survivors.wiki/w/Arcanas, https://vampire.survivors.wiki/w/Stages, https://vampire.survivors.wiki/w/Merchant

### `arcana-endless-inverse-merchant` — Endless Mode + Inverse Mode (repeat Merchant Arcana)

- **Topic:** arcana-picks · **Applies to:** mode · **Modelled now:** no · **Confidence:** high
- **Effect:** With Endless Mode also enabled, the Merchant respawns at the start of every normal game-length cycle (30:00 in most stages) with another Arcana for sale. Repeatable until every unlocked Arcana has been collected.
- **Planner modelling:** target `maxArcanas`, type `unlimited`, value `None`, unit `Arcana (one per Endless cycle, from Merchant)`; condition: Endless Mode + Inverse Mode; one purchase per cycle for 20,000 gold; bounded only by the number of unlocked Arcanas; automatic: false
- **Wiki quote:** > With Endless mode enabled, the Merchant will respawn with another for sale at the start of each normal game length cycle (30 minutes in most stages). This can be repeated until all unlocked Arcanas are collected.
- **Notes / recommendation:** Stages page Endless Mode section: 'In Endless Mode, the Merchant reappears after each cycle and offers one additional Revival in place of Golden Egg. If Inverse Mode is also enabled, the Merchant additionally offers an extra Arcana.'
- **Sources:** https://vampire.survivors.wiki/w/Arcanas, https://vampire.survivors.wiki/w/Stages

### `arcana-moonlight-bolero-arcana-chests` — VI - Moonlight Bolero (darkana6) (`darkana6`)

- **Topic:** arcana-picks · **Applies to:** arcana · **Modelled now:** partially · **Confidence:** high
- **Effect:** While active, an extra treasure boss spawns every minute. 10% chance it is Levatee Darkasso (Blue) which drops an Arcana Chest (this chance drops to 5% once the player is at their current maximum number of Arcanas, normally 3). The chance remains until all unlocked Arcanas are collected; these chests can give Arcanas even if the player already has 3 or 4. Arcana sources outside chests (e.g. Merchant) raise the player's Arcana maximum and therefore postpone the drop to 5%.
- **Planner modelling:** target `maxArcanas`, type `unlimited`, value `None`, unit `Arcana Chest (random per minute; chance stays until all unlocked Arcanas collected)`; condition: Darkana VI selected; chance-based, no hard cap on Arcana count; automatic: false
- **Wiki quote:** > 10% chance for a Levatee Darkasso (Blue), which drops an Arcana Chest. If the player has met the maximum number of Arcana they can have, normally being 3, this chance drops to 5%. ... These chests can always provide new passive items and Arcanas, even if the player already has three or four Arcanas, or their passive item slots are full.
- **Notes / recommendation:** Planner currently switches maxArcanas to 99 whenever darkana6 is picked. It does not model the 1-minute-per-roll chance/expected count, the 5% cap-drop chance, the simultaneous dark/chest passive drops, or that a Merchant/Blackmore/etc. Arcana delays the 5% state.
- **Sources:** https://vampire.survivors.wiki/w/Moonlight_Bolero_(VI), https://vampire.survivors.wiki/w/Arcanas

### `arcana-nathan-graves` — Nathan Graves (`nathan5`)

- **Topic:** arcana-picks · **Applies to:** character · **Modelled now:** no · **Confidence:** high
- **Effect:** Starts with built-in Awake (IV) (does not consume a pick) and receives an extra Arcana selection (same as the start-of-run choice) at 7:00 and 14:00. Total 6 Arcana in a normal run (3 base picks + 2 extra selections + built-in Awake), 7 in Inverse Mode (Merchant Arcana). This holds with Arcanas enabled.
- **Planner modelling:** target `maxArcanas`, type `add`, value `2`, unit `extra Arcana selection (7:00 and 14:00) + built-in Awake (IV) not using a pick`; condition: Nathan Graves selected; extra selections at 7:00 and 14:00 are automatic; automatic: true
- **Wiki quote:** > Upon reaching 7:00 and 14:00, Nathan will be given an extra selection of an Arcana, much like that at the beginning of the run. This allows Nathan to obtain a total of 6 (7 in Inverse Mode) Arcana throughout a run, including the extra Awake (IV) he starts with.
- **Notes / recommendation:** The planner's maxArcanas should be 6 (including the fixed Awake (IV) card) with +1 if Inverse is modelled; alternatively base picks 3 + 2 extra selections and put arcana4 in fixed/built-in Arcana.
- **Sources:** https://vampire.survivors.wiki/w/Nathan_Graves

### `arcana-queen-sigma` — Queen Sigma (`sigma`)

- **Topic:** arcana-picks · **Applies to:** character · **Modelled now:** yes · **Confidence:** high
- **Effect:** Can choose an Arcana from the full unlocked list at levels 1, 2, 3, 77 and 108 (5 level-based picks; level 1 is her start pick). Arcana Chests that would normally contain Arcanas are replaced with regular chests once she has 3+ Arcanas, so she normally ends with 5 Arcanas (6 in Inverse with the Merchant Arcana).
- **Planner modelling:** target `maxArcanas`, type `set`, value `5`, unit `total picks from levels 1, 2, 3, 77, 108`; condition: Queen Sigma selected; Arcanas enabled; +1 in Inverse Mode (Merchant); automatic: true
- **Wiki quote:** > At level 2, level 3, level 77, and level 108, the player is allowed to pick one Arcana from the full list of Arcanas, rather than picking from four randomly chosen ones. Chests that would normally contain Arcanas are replaced with regular chests when playing as her with three or more Arcanas.
- **Notes / recommendation:** Arcanas page words it as 'an additional Arcana at levels 1, 2, 3, 77, and 108'. Combined with the Queen Sigma page this means 5 picks total from levels (level 1 = start pick), not 5 extra on top of 3. Planner's sigma:5 matches.
- **Sources:** https://vampire.survivors.wiki/w/Queen_Sigma, https://vampire.survivors.wiki/w/Arcanas

### `arcana-santa-ladonna-chest-arcanas` — Santa Ladonna (`santa`)

- **Topic:** arcana-picks · **Applies to:** character · **Modelled now:** no · **Confidence:** high
- **Effect:** Can find Arcanas in treasure chests that would normally evolve weapons. These Arcanas do not affect her maximum amount of Arcanas (i.e. extra Arcanas beyond the normal cap). She also spawns an Arma Dio at level 40 and a Candybox at level 80.
- **Planner modelling:** target `maxArcanas`, type `per-unit`, value `1`, unit `Arcana found in an evolution-capable Treasure Chest (extra, beyond cap)`; condition: Santa Ladonna selected; requires opening evolution-capable chests (e.g. 10:00+ chests or stages where early chests can evolve); random/choice based; automatic: false
- **Wiki quote:** > Santa can find evolved weapons in treasure chests that normally do not evolve weapons, and she can also find Arcanas in treasure chests that would normally evolve weapons, which does not affect her maximum amount of Arcanas.
- **Notes / recommendation:** Stages Arcana section also names her: 'such as Santa Ladonna, who can obtain additional Arcanas from regular chests'. Treat as an extra Arcanas channel not counted against the 3/4 cap
- **Sources:** https://vampire.survivors.wiki/w/Santa_Ladonna, https://vampire.survivors.wiki/w/Stages

### `arcana-blackmore` — Blackmore (`blackmore`)

- **Topic:** arcana-picks · **Applies to:** character · **Modelled now:** no · **Confidence:** medium
- **Effect:** Starts with built-in Chaos in the Dark Night (V) (does not take an Arcana slot). The page also says he is 'able to gain up to five Arcana' - the wiki does not explain a separate mechanism.
- **Planner modelling:** target `maxArcanas`, type `add`, value `1`, unit `built-in Arcana (Chaos in the Dark Night (V)) not using a pick`; condition: Blackmore selected; the phrase 'able to gain up to five Arcana' is not explained on the wiki; automatic: true
- **Wiki quote:** > Blackmore starts with an extra Chaos in the Dark Night (V) Arcana. Blackmore is also able to gain up to five Arcana.
- **Notes / recommendation:** Ambiguity: 5 total could simply be 1 built-in + 3 picks + 1 Inverse Merchant, or an additional unexplained pick. Modelled here as built-in only (+1 slot). Open question.
- **Sources:** https://vampire.survivors.wiki/w/Blackmore, https://vampire.survivors.wiki/w/Chaos_in_the_Dark_Night_(V)

### `arcana-chaos` — Chaos (`chaos5`)

- **Topic:** arcana-picks · **Applies to:** character · **Modelled now:** no · **Confidence:** high
- **Effect:** Starts with every regular Arcana (0-21) except Game Killer (0) and no Darkanas. These built-in Arcanas do not increase the Arcana cap, so Chaos normally cannot get Arcana chests; it still gets its one starting Arcana pick (and can add Darkanas via Darkasso/Bolero/Merchant etc.).
- **Planner modelling:** target `maxArcanas`, type `note`, value `21`, unit `pre-owned regular Arcanas (all except Game Killer (0)); only 1 pick by default, no Arcana chests from bosses`; condition: Chaos selected; Arcanas enabled; automatic: true
- **Wiki quote:** > It also starts with every Arcana except for Game Killer (0) and the Darkanas. ... As these extra Arcanas are granted without increasing the Arcana cap, unlike other characters, Chaos is normally unable to find Arcana chests. ... In addition to having every Arcana in the game, Chaos still gets one starting Arcana pick.
- **Notes / recommendation:** Planner should mark arcanas 1-21 as fixed/free for Chaos, set pick budget to 1 (3+ would not spawn chests), and allow Darkanas only through other sources
- **Sources:** https://vampire.survivors.wiki/w/Chaos, https://vampire.survivors.wiki/w/Chaos_in_the_Dark_Night_(V)

### `arcana-nameless-fool` — Nameless Fool (`namelessfool`)

- **Topic:** arcana-picks · **Applies to:** character · **Modelled now:** no · **Confidence:** high
- **Effect:** On Last Breath, loses half Max Health and gains a random Darkana (up to 3 total). Normally only triggers while the player has fewer Arcanas than the normal cap (3, excluding Merchant and Moonlight Bolero as those add to the limit when obtained); spending a Revival or acquiring/leveling Velvet Dodecahedron allows a Darkana regardless of that condition.
- **Planner modelling:** target `maxArcanas`, type `add`, value `3`, unit `random Darkana from Last Breath (extra, conditional)`; condition: Nameless Fool selected; requires Last Breath triggers (or Revivals / Velvet Dodecahedron to bypass Arcana-count condition); random Darkana; max 3; automatic: false
- **Wiki quote:** > On Last Breath, Nameless Fool gains 5 seconds of invulnerability, their Max Health is halved, and they gain a Darkana. Nameless Fool can normally only gain Darkana if they currently have fewer Arcana than the normal Arcana limit (3, excluding ones from the merchant and Moonlight Bolero (VI) as those add to the limit when obtained). However, using a Revival, or acquiring or leveling up the Velvet Dodecahedron, will allow Nameless Fool to gain a Darkana regardless of the aforementioned Arcana limit. A maximum of 3 Darkanas can be gained from Nameless Fool's passive ability.
- **Notes / recommendation:** Recommend a toggle 'Nameless Fool gained N Darkanas (0-3)' tied to death/Revival assumptions; model as extra Darkanas beyond picks
- **Sources:** https://vampire.survivors.wiki/w/Nameless_Fool

### `arcana-builtin-rule` — Built-in starting Arcanas (general rule)

- **Topic:** arcana-picks · **Applies to:** global · **Modelled now:** partially · **Confidence:** high
- **Effect:** Characters that automatically start with an Arcana effect do not take up an Arcana slot, and the effect still applies if Arcanas are disabled. Many Ode to Castlevania characters have one built-in Arcana (see individual rules).
- **Planner modelling:** target `maxArcanas`, type `note`, value `1`, unit `built-in Arcana effect per such character (no pick consumed)`; condition: character has a built-in starting Arcana; automatic: true
- **Wiki quote:** > Some characters automatically start with Arcana effects, such as Avatar Infernas starting with Heart of Fire (XIX); these Arcana effects do not take up an Arcana slot, and they will still be present if Arcanas are disabled.
- **Notes / recommendation:** Planner currently only hard-codes Avatar's built-in (avatar:4). The full list is in the built-in-arcana-<char> rules below.
- **Sources:** https://vampire.survivors.wiki/w/Arcanas

### `arcana-builtin-fleaman` — Fleaman (`fleaman`)

- **Topic:** arcana-picks · **Applies to:** character · **Modelled now:** no · **Confidence:** high
- **Effect:** Starts with built-in 0 - Game Killer (does not take an Arcana pick/slot and stays active even if Arcanas are disabled).
- **Planner modelling:** target `maxArcanas`, type `add`, value `1`, unit `built-in Arcana (0 - Game Killer)`; condition: Fleaman selected; applies automatically; automatic: true
- **Wiki quote:** > The Fleaman starts with this Arcana.
- **Notes / recommendation:** Fleaman also starts with no weapon; Game Killer prevents normal level-up item gain.
- **Sources:** https://vampire.survivors.wiki/w/Game_Killer_(0), https://vampire.survivors.wiki/w/Fleaman

### `arcana-builtin-rinaldogandolfi` — Rinaldo Gandolfi (`rinaldogandolfi`)

- **Topic:** arcana-picks · **Applies to:** character · **Modelled now:** no · **Confidence:** high
- **Effect:** Starts with built-in I - Gemini (does not take an Arcana pick/slot and stays active even if Arcanas are disabled).
- **Planner modelling:** target `maxArcanas`, type `add`, value `1`, unit `built-in Arcana (I - Gemini)`; condition: Rinaldo Gandolfi selected; applies automatically; automatic: true
- **Wiki quote:** > Rinaldo Gandolfi starts with this Arcana.
- **Sources:** https://vampire.survivors.wiki/w/Gemini_(I), https://vampire.survivors.wiki/w/Rinaldo_Gandolfi

### `arcana-builtin-minahakuba` — Mina Hakuba (`minahakuba`)

- **Topic:** arcana-picks · **Applies to:** character · **Modelled now:** no · **Confidence:** high
- **Effect:** Starts with built-in II - Twilight Requiem (does not take an Arcana pick/slot and stays active even if Arcanas are disabled).
- **Planner modelling:** target `maxArcanas`, type `add`, value `1`, unit `built-in Arcana (II - Twilight Requiem)`; condition: Mina Hakuba selected; applies automatically; automatic: true
- **Wiki quote:** > Mina Hakuba starts with this Arcana.
- **Sources:** https://vampire.survivors.wiki/w/Twilight_Requiem_(II), https://vampire.survivors.wiki/w/Mina_Hakuba

### `arcana-builtin-yokobelnades` — Yoko Belnades (`yokobelnades`)

- **Topic:** arcana-picks · **Applies to:** character · **Modelled now:** no · **Confidence:** high
- **Effect:** Starts with built-in III - Tragic Princess (does not take an Arcana pick/slot and stays active even if Arcanas are disabled).
- **Planner modelling:** target `maxArcanas`, type `add`, value `1`, unit `built-in Arcana (III - Tragic Princess)`; condition: Yoko Belnades selected; applies automatically; automatic: true
- **Wiki quote:** > Yoko Belnades starts with this Arcana.
- **Sources:** https://vampire.survivors.wiki/w/Tragic_Princess_(III), https://vampire.survivors.wiki/w/Yoko_Belnades

### `arcana-builtin-julia5` — Julia Laforeze (`julia5`)

- **Topic:** arcana-picks · **Applies to:** character · **Modelled now:** no · **Confidence:** high
- **Effect:** Starts with built-in VI - Sarabande of Healing (does not take an Arcana pick/slot and stays active even if Arcanas are disabled).
- **Planner modelling:** target `maxArcanas`, type `add`, value `1`, unit `built-in Arcana (VI - Sarabande of Healing)`; condition: Julia Laforeze selected; applies automatically; automatic: true
- **Wiki quote:** > Julia Laforeze starts with this Arcana and has a special cosmetic effect.
- **Sources:** https://vampire.survivors.wiki/w/Sarabande_of_Healing_(VI), https://vampire.survivors.wiki/w/Julia_Laforeze

### `arcana-builtin-librarian` — Master Librarian (`librarian`)

- **Topic:** arcana-picks · **Applies to:** character · **Modelled now:** no · **Confidence:** high
- **Effect:** Starts with built-in VIII - Mad Groove (does not take an Arcana pick/slot and stays active even if Arcanas are disabled).
- **Planner modelling:** target `maxArcanas`, type `add`, value `1`, unit `built-in Arcana (VIII - Mad Groove)`; condition: Master Librarian selected; applies automatically; automatic: true
- **Wiki quote:** > The Master Librarian starts with this Arcana.
- **Notes / recommendation:** Master Librarian page: 'He starts with an extra Mad Groove (VIII) Arcana.'
- **Sources:** https://vampire.survivors.wiki/w/Mad_Groove_(VIII), https://vampire.survivors.wiki/w/Master_Librarian

### `arcana-builtin-richterb` — Richter Belmont (`richterb`)

- **Topic:** arcana-picks · **Applies to:** character · **Modelled now:** no · **Confidence:** high
- **Effect:** Starts with built-in IX - Divine Bloodline (does not take an Arcana pick/slot and stays active even if Arcanas are disabled).
- **Planner modelling:** target `maxArcanas`, type `add`, value `1`, unit `built-in Arcana (IX - Divine Bloodline)`; condition: Richter Belmont selected; applies automatically; automatic: true
- **Wiki quote:** > Richter Belmont starts with this Arcana.
- **Sources:** https://vampire.survivors.wiki/w/Divine_Bloodline_(IX), https://vampire.survivors.wiki/w/Richter_Belmont

### `arcana-builtin-trevorb` — Trevor Belmont (`trevorb`)

- **Topic:** arcana-picks · **Applies to:** character · **Modelled now:** no · **Confidence:** high
- **Effect:** Starts with built-in X - Beginning (does not take an Arcana pick/slot and stays active even if Arcanas are disabled).
- **Planner modelling:** target `maxArcanas`, type `add`, value `1`, unit `built-in Arcana (X - Beginning)`; condition: Trevor Belmont selected; applies automatically; automatic: true
- **Wiki quote:** > Trevor Belmont starts with this Arcana.
- **Sources:** https://vampire.survivors.wiki/w/Beginning_(X), https://vampire.survivors.wiki/w/Trevor_Belmont

### `arcana-builtin-carriefernandez` — Carrie Fernandez (`carriefernandez`)

- **Topic:** arcana-picks · **Applies to:** character · **Modelled now:** no · **Confidence:** high
- **Effect:** Starts with built-in XI - Waltz of Pearls (does not take an Arcana pick/slot and stays active even if Arcanas are disabled).
- **Planner modelling:** target `maxArcanas`, type `add`, value `1`, unit `built-in Arcana (XI - Waltz of Pearls)`; condition: Carrie Fernandez selected; applies automatically; automatic: true
- **Wiki quote:** > Carrie Fernandez starts with this Arcana.
- **Sources:** https://vampire.survivors.wiki/w/Waltz_of_Pearls_(XI), https://vampire.survivors.wiki/w/Carrie_Fernandez

### `arcana-builtin-saintgerm` — Saint Germain (`saintgerm`)

- **Topic:** arcana-picks · **Applies to:** character · **Modelled now:** no · **Confidence:** high
- **Effect:** Starts with built-in XII - Out of Bounds (does not take an Arcana pick/slot and stays active even if Arcanas are disabled).
- **Planner modelling:** target `maxArcanas`, type `add`, value `1`, unit `built-in Arcana (XII - Out of Bounds)`; condition: Saint Germain selected; applies automatically; automatic: true
- **Wiki quote:** > Saint Germain starts with this Arcana.
- **Sources:** https://vampire.survivors.wiki/w/Out_of_Bounds_(XII), https://vampire.survivors.wiki/w/Saint_Germain

### `arcana-builtin-graham5` — Graham Jones (`graham5`)

- **Topic:** arcana-picks · **Applies to:** character · **Modelled now:** no · **Confidence:** high
- **Effect:** Starts with built-in XIII - Wicked Season (does not take an Arcana pick/slot and stays active even if Arcanas are disabled).
- **Planner modelling:** target `maxArcanas`, type `add`, value `1`, unit `built-in Arcana (XIII - Wicked Season)`; condition: Graham Jones selected; applies automatically; automatic: true
- **Wiki quote:** > Graham Jones starts with this Arcana.
- **Notes / recommendation:** Character page: 'he also starts with an extra Wicked Season (XIII) Arcana'.
- **Sources:** https://vampire.survivors.wiki/w/Wicked_Season_(XIII), https://vampire.survivors.wiki/w/Graham_Jones

### `arcana-builtin-syphabelnades` — Sypha Belnades (`syphabelnades`)

- **Topic:** arcana-picks · **Applies to:** character · **Modelled now:** no · **Confidence:** high
- **Effect:** Starts with built-in XIV - Jail of Crystal (does not take an Arcana pick/slot and stays active even if Arcanas are disabled).
- **Planner modelling:** target `maxArcanas`, type `add`, value `1`, unit `built-in Arcana (XIV - Jail of Crystal)`; condition: Sypha Belnades selected; applies automatically; automatic: true
- **Wiki quote:** > Sypha Belnades starts with this Arcana.
- **Sources:** https://vampire.survivors.wiki/w/Jail_of_Crystal_(XIV), https://vampire.survivors.wiki/w/Sypha_Belnades

### `arcana-builtin-vincent5` — Vincent (`vincent5`)

- **Topic:** arcana-picks · **Applies to:** character · **Modelled now:** no · **Confidence:** high
- **Effect:** Starts with built-in XV - Disco of Gold (does not take an Arcana pick/slot and stays active even if Arcanas are disabled).
- **Planner modelling:** target `maxArcanas`, type `add`, value `1`, unit `built-in Arcana (XV - Disco of Gold)`; condition: Vincent selected; applies automatically; automatic: true
- **Wiki quote:** > Vincent Dorin starts with this Arcana.
- **Notes / recommendation:** Wiki name Vincent Dorin; dataset name 'Vincent'.
- **Sources:** https://vampire.survivors.wiki/w/Disco_of_Gold_(XV), https://vampire.survivors.wiki/w/Vincent

### `arcana-builtin-reinhardt` — Reinhardt Schneider (`reinhardt`)

- **Topic:** arcana-picks · **Applies to:** character · **Modelled now:** no · **Confidence:** high
- **Effect:** Starts with built-in XVI - Slash (does not take an Arcana pick/slot and stays active even if Arcanas are disabled).
- **Planner modelling:** target `maxArcanas`, type `add`, value `1`, unit `built-in Arcana (XVI - Slash)`; condition: Reinhardt Schneider selected; applies automatically; automatic: true
- **Wiki quote:** > Reinhardt Schneider starts with this Arcana.
- **Sources:** https://vampire.survivors.wiki/w/Slash_(XVI), https://vampire.survivors.wiki/w/Reinhardt_Schneider

### `arcana-builtin-kermet` — Kermet (`kermet`)

- **Topic:** arcana-picks · **Applies to:** character · **Modelled now:** no · **Confidence:** high
- **Effect:** Starts with built-in XVII - Lost & Found Painting (does not take an Arcana pick/slot and stays active even if Arcanas are disabled).
- **Planner modelling:** target `maxArcanas`, type `add`, value `1`, unit `built-in Arcana (XVII - Lost & Found Painting)`; condition: Kermet selected; applies automatically; automatic: true
- **Wiki quote:** > Keremet starts with this Arcana.
- **Notes / recommendation:** Wiki spells the character 'Keremet' in the Arcana page; dataset id 'kermet' / name 'Kermet'.
- **Sources:** https://vampire.survivors.wiki/w/Lost_&_Found_Painting_(XVII), https://vampire.survivors.wiki/w/Kermet

### `arcana-builtin-succubus` — Succubus (`succubus`)

- **Topic:** arcana-picks · **Applies to:** character · **Modelled now:** no · **Confidence:** high
- **Effect:** Starts with built-in XVIII - Boogaloo of Illusions (does not take an Arcana pick/slot and stays active even if Arcanas are disabled).
- **Planner modelling:** target `maxArcanas`, type `add`, value `1`, unit `built-in Arcana (XVIII - Boogaloo of Illusions)`; condition: Succubus selected; applies automatically; automatic: true
- **Wiki quote:** > The Succubus starts with this Arcana.
- **Sources:** https://vampire.survivors.wiki/w/Boogaloo_of_Illusions_(XVIII), https://vampire.survivors.wiki/w/Succubus

### `arcana-builtin-avatar` — Avatar Infernas (`avatar`)

- **Topic:** arcana-picks · **Applies to:** character · **Modelled now:** partially · **Confidence:** high
- **Effect:** Starts with built-in XIX - Heart of Fire (does not take an Arcana pick/slot and stays active even if Arcanas are disabled).
- **Planner modelling:** target `maxArcanas`, type `add`, value `1`, unit `built-in Arcana (XIX - Heart of Fire)`; condition: Avatar Infernas selected; applies automatically; automatic: true
- **Wiki quote:** > Avatar Infernas and Julius Belmont start with this Arcana.
- **Notes / recommendation:** Avatar page: 'He starts with an extra Arcana Heart of Fire (XIX).' Planner already uses avatar:4.
- **Sources:** https://vampire.survivors.wiki/w/Heart_of_Fire_(XIX), https://vampire.survivors.wiki/w/Avatar_Infernas

### `arcana-builtin-julius` — Julius Belmont (`julius`)

- **Topic:** arcana-picks · **Applies to:** character · **Modelled now:** no · **Confidence:** high
- **Effect:** Starts with built-in XIX - Heart of Fire (does not take an Arcana pick/slot and stays active even if Arcanas are disabled).
- **Planner modelling:** target `maxArcanas`, type `add`, value `1`, unit `built-in Arcana (XIX - Heart of Fire)`; condition: Julius Belmont selected; applies automatically; automatic: true
- **Wiki quote:** > Avatar Infernas and Julius Belmont start with this Arcana.
- **Notes / recommendation:** Julius page: 'He also starts with Heart of Fire (XIX).'
- **Sources:** https://vampire.survivors.wiki/w/Heart_of_Fire_(XIX), https://vampire.survivors.wiki/w/Julius_Belmont

### `arcana-builtin-lisa5` — Lisa (`lisa5`)

- **Topic:** arcana-picks · **Applies to:** character · **Modelled now:** no · **Confidence:** high
- **Effect:** Starts with built-in XX - Silent Old Sanctuary (does not take an Arcana pick/slot and stays active even if Arcanas are disabled).
- **Planner modelling:** target `maxArcanas`, type `add`, value `1`, unit `built-in Arcana (XX - Silent Old Sanctuary)`; condition: Lisa selected; applies automatically; automatic: true
- **Wiki quote:** > Lisa Tepes starts with this Arcana.
- **Notes / recommendation:** Character page: 'She also starts with an extra Silent Old Sanctuary (XX).'
- **Sources:** https://vampire.survivors.wiki/w/Silent_Old_Sanctuary_(XX), https://vampire.survivors.wiki/w/Lisa

### `arcana-builtin-brauner` — Brauner (`brauner`)

- **Topic:** arcana-picks · **Applies to:** character · **Modelled now:** no · **Confidence:** high
- **Effect:** Starts with built-in XXI - Blood Astronomia (does not take an Arcana pick/slot and stays active even if Arcanas are disabled).
- **Planner modelling:** target `maxArcanas`, type `add`, value `1`, unit `built-in Arcana (XXI - Blood Astronomia)`; condition: Brauner selected; applies automatically; automatic: true
- **Wiki quote:** > Brauner starts with this Arcana.
- **Notes / recommendation:** Character page: 'starts with an extra Blood Astronomia (XXI) Arcana.'
- **Sources:** https://vampire.survivors.wiki/w/Blood_Astronomia_(XXI), https://vampire.survivors.wiki/w/Brauner

### `arcana-builtin-faketrio` — Fake Trio (`faketrio`)

- **Topic:** arcana-picks · **Applies to:** character · **Modelled now:** no · **Confidence:** medium
- **Effect:** Built-in Arcana depends on which trio member is chosen as main via skin selection: Fake Trevor starts with Beginning (X); Fake Sypha starts with Jail of Crystal (XIV). Fake Grant has no built-in Arcana.
- **Planner modelling:** target `maxArcanas`, type `add`, value `1`, unit `built-in Arcana (X - Beginning for Fake Trevor, XIV - Jail of Crystal for Fake Sypha)`; condition: Fake Trio selected; depends on chosen main character skin; automatic: true
- **Wiki quote:** > Fake Trevor starts with +20% Move Speed and an extra Beginning (X). ... Fake Sypha starts with +40% Move Speed and Duration, +10 Reroll, Skip, and Banish, and an extra Jail of Crystal (XIV).
- **Notes / recommendation:** Whether the Arcana is granted when the Fake Trio member is a follower/CPU is not stated.
- **Sources:** https://vampire.survivors.wiki/w/Fake_Trio

### `arcana-chest-options-23` — All runs (Arcana draft options)

- **Topic:** arcana-picks · **Applies to:** global · **Modelled now:** no · **Confidence:** high
- **Effect:** With 23+ Arcanas/Darkanas unlocked, Arcana Chests offer 6 random Arcanas instead of 4 and give one free reroll on each. This affects draft quality, not the pick limit.
- **Planner modelling:** target `info`, type `note`, value `6`, unit `options per Arcana Chest (was 4)`; condition: >=23 Arcanas/Darkanas unlocked (requires at least one Darkana); automatic: true
- **Wiki quote:** > If the player has unlocked a total of 23 or more Arcanas or Darkanas (which requires unlocking at least one Darkana), Arcana Chests will instead offer six random Arcanas as opposed to four, and each Arcana Chest will allow the player one free Reroll.
- **Sources:** https://vampire.survivors.wiki/w/Arcanas

### `arcana-boss-timing-special-stages` — Boss Rash / Bat Country / Tiny Bridge

- **Topic:** arcana-picks · **Applies to:** stage · **Modelled now:** no · **Confidence:** high
- **Effect:** In Boss Rash, Bat Country and Tiny Bridge the Arcana-holding bosses spawn at 5:00 and 10:00 instead of 11:00 and 21:00 (timing only; same 2 chest Arcanas).
- **Planner modelling:** target `info`, type `note`, value `2`, unit `Arcana chest timings (5:00 and 10:00)`; condition: stage is Boss Rash, Bat Country or Tiny Bridge; automatic: true
- **Wiki quote:** > In Boss Rash, Bat Country, and Tiny Bridge, the bosses instead spawn at 5:00 and 10:00.
- **Sources:** https://vampire.survivors.wiki/w/Arcanas, https://vampire.survivors.wiki/w/Stages

### `arcana-eudaimonia-machine` — Eudaimonia Machine (`eudaimoniamachine`)

- **Topic:** arcana-picks · **Applies to:** stage · **Modelled now:** no · **Confidence:** high
- **Effect:** Arcanas are disabled in Eudaimonia Machine (and Hyper/Hurry/Inverse/Endless/Random Events cannot be enabled there).
- **Planner modelling:** target `maxArcanas`, type `set`, value `0`, unit `picks`; condition: Stage is Eudaimonia Machine; automatic: true
- **Wiki quote:** > Additionally, Arcanas are disabled in Eudaimonia Machine.
- **Sources:** https://vampire.survivors.wiki/w/Stages, https://vampire.survivors.wiki/w/Eudaimonia_Machine

### `arcana-room-1665` — Room 1665 (`room1665`)

- **Topic:** arcana-picks · **Applies to:** stage · **Modelled now:** no · **Confidence:** high
- **Effect:** No starting Arcana pick; Arcanas can only be obtained from the stage's pre-placed Arcana chests, whether Arcanas are toggled on or off. All modes except Arcanas and Limit Break are disabled; Curse/Charm/Power Creep are disabled.
- **Planner modelling:** target `info`, type `note`, value `None`, unit `Arcanas only from pre-placed Arcana chests; no start pick`; condition: Stage is Room 1665; automatic: true
- **Wiki quote:** > In Room 1665, Arcanas can only be obtained from the stage's pre-placed Arcana chests, whether Arcanas are toggled on or off.
- **Sources:** https://vampire.survivors.wiki/w/Stages, https://vampire.survivors.wiki/w/Room_1665

### `arcana-game-killer-chest-rewards` — 0 - Game Killer (arcana0) (`arcana0`)

- **Topic:** arcana-picks · **Applies to:** arcana · **Modelled now:** no · **Confidence:** high
- **Effect:** With Game Killer (0), all treasure chests always contain at least 3 rewards, so Arcana Chests also give 2 additional chest rewards.
- **Planner modelling:** target `extraPickups`, type `add`, value `2`, unit `extra chest rewards on Arcana Chests`; condition: Arcana 0 - Game Killer active; automatic: true
- **Wiki quote:** > With Game Killer (0), all treasure chests will always contain at least three rewards, allowing Arcana Chests to contain two additional chest rewards.
- **Sources:** https://vampire.survivors.wiki/w/Arcanas, https://vampire.survivors.wiki/w/Game_Killer_(0), https://vampire.survivors.wiki/w/Treasure_Chest

## B. Passive slots beyond 6

Every source that raises the passive budget or grants a passive without consuming one of the 6 slots. Conditional/in-run sources: Amimic Valkyrie gold thresholds, Congregation Revivals, Engineer Gino levels, Survarot gold thresholds, Dark Chest rolls, Random Events.

### `passive-base-six` — All runs

- **Topic:** passive-slots · **Applies to:** global · **Modelled now:** yes · **Confidence:** high
- **Effect:** Base budget is 6 passive item slots (non-gift passives chosen from level-ups / chests). Mindbender's weapon-limit setting does not modify this; it is fixed at 6 by default.
- **Planner modelling:** target `maxPassiveSlots`, type `set`, value `6`, unit `slots`; condition: Normal run (before character/item/modifier adjustments); automatic: true
- **Wiki quote:** > The player has 6 slots for passive items, meaning that they can select up to 6 non-gift passive items from level ups. ... This option does not modify the maximum number of passive items a player can obtain, which is fixed at 6 passive items.
- **Sources:** https://vampire.survivors.wiki/w/Passive_items, https://vampire.survivors.wiki/w/Mindbender

### `passive-extra-sources-overview` — All runs (ways above 6 passive items)

- **Topic:** passive-slots · **Applies to:** global · **Modelled now:** partially · **Confidence:** high
- **Effect:** Passives beyond 6 can be carried via: stage-generated passives, Dark Chests from Moonlight Bolero (VI) or Call of a Mad Moon (XIII), and Arma Dio (spawned by Hail from the Future (X), Candybox selection, or stage items). Character/passive extras: Zi'Assunta Belpaese Survarot, Congregation (Revival), Perkeo (100 slots), Amimic Valkyrie (+3), Engineer Gino (+3).
- **Planner modelling:** target `info`, type `note`, value `None`, unit `sources of extra passives`; condition: Any; automatic: true
- **Wiki quote:** > It is possible however to carry more passive items after 6 have already been obtained. This can be done through picking up the passives that generate with the stage, through dark chests spawned by Moonlight Bolero (VI) or Call of a Mad Moon (XIII), or from an Arma Dio spawned by Hail from the Future (X). ... The Survarot of Zi'Assunta Belpaese will provide +1 passive weapon slot after gaining a set amount of gold. Congregation gains +1 passive weapon slot for every +1 Revival they possess beyond one. Perkeo has 100 slots for Passive Weapons.
- **Sources:** https://vampire.survivors.wiki/w/Passive_items

### `passive-stage-item-beyond-cap` — All runs (passive stage items)

- **Topic:** passive-slots · **Applies to:** global · **Modelled now:** partially · **Confidence:** high
- **Effect:** Picking up a passive item lying in the stage: if already owned it grants a free level; if the player already has 6 or more passives it becomes an additional passive item beyond the cap (still upgradeable from level-ups). This is the main way stages like Moongolow (all normal passives) or Space 54 (5x Empty Tome + 5x Candelabrador) exceed 6 passives.
- **Planner modelling:** target `maxPassiveSlots`, type `add`, value `1`, unit `passive stage item picked up while at >=6 passives (or duplicate pickup beyond cap)`; condition: Passive item spawned as a stage item is picked up; number varies by stage/Luck; automatic: false
- **Wiki quote:** > Upon moving to an item, it can be picked up or discarded. If the player already has the item, it grants a free level if not at max level. If they already have 6 or more passive items, it becomes an additional passive item and can be thereafter upgraded from level ups.
- **Notes / recommendation:** Planner already lists stage pickups; make sure stage passives picked while full are shown as extra passives rather than consuming one of the 6 slots.
- **Sources:** https://vampire.survivors.wiki/w/Passive_items

### `passive-hidden-stage-items` — Hidden stage items (Silver Ring, Gold Ring, Metaglio Left/Right)

- **Topic:** passive-slots · **Applies to:** global · **Modelled now:** partially · **Confidence:** high
- **Effect:** Four hidden stage items spawn in every normal/bonus/challenge stage after obtaining the Yellow Sign (always in Laborratory). They can only be picked up from the stage, not offered in level-ups, and Arma Dio cannot pick them. Picking them up when at 6+ passives adds them as extra passives.
- **Planner modelling:** target `maxPassiveSlots`, type `add`, value `4`, unit `hidden stage items picked up (each beyond cap if at >=6)`; condition: Yellow Sign obtained (or Laborratory); picked up on the map; automatic: false
- **Wiki quote:** > After obtaining the Yellow Sign, four additional passive items will spawn in all normal, bonus and challenge stages. These passive items cannot be obtained through any other means than picking them up during a run.
- **Notes / recommendation:** Arma Dio exclusions: Silver Ring, Gold Ring, Metaglio Left, Metaglio Right, Academy Badge, all Familiars, Outer Saboteur cannot be picked from Arma Dio.
- **Sources:** https://vampire.survivors.wiki/w/Passive_items, https://vampire.survivors.wiki/w/Arma_Dio

### `passive-amimic-valkyrie` — Amimic Valkyrie (`amimicvalkyrie`)

- **Topic:** passive-slots · **Applies to:** passive · **Modelled now:** partially · **Confidence:** high
- **Effect:** Gift passive (does not occupy a passive slot itself). Grants +1 passive slot at level 1; level 2 requires 100 gold collected for +1 more; level 3 requires 1000 gold collected for +1 more = up to +3 extra passive slots.
- **Planner modelling:** target `maxPassiveSlots`, type `add`, value `3`, unit `extra passive slots (+1 at level 1, +1 at 100 gold, +1 at 1,000 gold)`; condition: Amimic Valkyrie obtained (requires Amimic at level 3 first; appears as a level-up option/gift or Arma Dio choice); gold thresholds must be reached; automatic: true
- **Wiki quote:** > Amimic Valkyrie has 3 levels. At max level, Amimic Valkyrie is able to provide up to 3 extra passive weapon slots based on gold collected. ... Level 1: [Gift] Its large mouth carries an extra passive weapon slot for you. Level 2: Earn 100 gold coins to gain an extra passive slot. Level 3: Earn 1000 gold coins to gain an extra passive slot.
- **Notes / recommendation:** Planner adds flat +3 when amimicvalkyrie is available. That matches the fully leveled/1000-gold ceiling; consider exposing +1/+2/+3 by gold assumption, and note level 1 is immediate while level 2/3 need gold.
- **Sources:** https://vampire.survivors.wiki/w/Amimic_Valkyrie, https://vampire.survivors.wiki/w/Amimic, https://vampire.survivors.wiki/w/Gifts

### `passive-perkeo-100` — Perkeo (`perkeo`)

- **Topic:** passive-slots · **Applies to:** character · **Modelled now:** yes · **Confidence:** high
- **Effect:** Perkeo has 100 passive slots (can carry every passive weapon). His increased passive slots ignore the co-op/Party Mode per-player slot reduction.
- **Planner modelling:** target `maxPassiveSlots`, type `set`, value `100`, unit `slots`; condition: Perkeo selected; automatic: true
- **Wiki quote:** > Perkeo also has 100 slots for Passive Items. This allows him to carry every Passive Weapon in the game without issue.
- **Notes / recommendation:** Co-op page: 'Perkeo's increased passive item slots ignore this restriction, allowing him (and by proxy the rest of the players) to get every available passive item.'
- **Sources:** https://vampire.survivors.wiki/w/Perkeo, https://vampire.survivors.wiki/w/Co-op_mode

### `passive-congregation` — Congregation (`congregation`)

- **Topic:** passive-slots · **Applies to:** character · **Modelled now:** no · **Confidence:** high
- **Effect:** Gains +1 passive weapon slot for every +1 Revival possessed beyond the base value (0). Starts with 0 extra slots. Tirajisú gives up to +2 Revivals, the Revival PowerUp +1, Awake (IV) provides +3 Revivals, Academy Badge +2, Pearl magatama +2, etc. On using a Revival, gains Velvet Dodecahedron once per run.
- **Planner modelling:** target `maxPassiveSlots`, type `per-unit`, value `1`, unit `revival possessed (base 0)`; condition: Congregation selected; count in-run Revivals (Tirajisú, Revival PowerUp, Awake (IV), Academy Badge, Pearl magatama, etc.); automatic: true
- **Wiki quote:** > Congregation gains one passive weapon slot for every +1 Revival they possess beyond the base value (0). For example, the Revival PowerUp will provide +1 passive weapon slot, while Tirajisú will provide up to +2. However, Congregation starts with no extra passive weapon slots at base.
- **Notes / recommendation:** Passive items intro phrases this as 'beyond one' but the Congregation page clarifies base value (0) and 'starts with no extra passive weapon slots at base'. Model as maxPassiveSlots = 6 + revivals (or 7+ if counting base 1 phrasing - the character page is more detailed).
- **Sources:** https://vampire.survivors.wiki/w/Congregation, https://vampire.survivors.wiki/w/Awake_(IV), https://vampire.survivors.wiki/w/Tirajisú

### `passive-engineer-gino` — Engineer Gino (`engineer`)

- **Topic:** passive-slots · **Applies to:** character · **Modelled now:** no · **Confidence:** high
- **Effect:** Chooses an extra passive item at levels 2, 12 and 22. If already full on passives when reaching those levels, the extra passive is added anyway, so Engineer can go up to 9 passive items (6 + 3).
- **Planner modelling:** target `maxPassiveSlots`, type `add`, value `3`, unit `extra passive at levels 2, 12, 22 (even when full)`; condition: Engineer Gino selected and reaches levels 2, 12 and 22; automatic: true
- **Wiki quote:** > Engineer can choose an extra passive item at levels 2, 12 and 22. ... If Engineer is already full on passives upon reaching a level where they get an extra passive, the extra passive will be added to their inventory anyway, allowing them to go over the normal limit of 6 if they prioritize filling those slots early.
- **Notes / recommendation:** Planner recommendation: maxPassiveSlots 6 + 3 = 9 with a source chip per bonus at levels 2/12/22.
- **Sources:** https://vampire.survivors.wiki/w/Engineer_Gino

### `passive-survarot-ziassunta` — Survarot card: Zi'Assunta Belpaese (GALActic skill)

- **Topic:** passive-slots · **Applies to:** pickup · **Modelled now:** no · **Confidence:** high
- **Effect:** The Zi'Assunta Belpaese Survarot card's GALActic skill grants +1 passive weapon slot after gaining 2.5k gold, another at 7.5k and another at 15k; the wiki footnote says it triggers again every 15k gold collected (repeatable). A FOIL edition of any card can roll the same effect as a random FOIL skill.
- **Planner modelling:** target `maxPassiveSlots`, type `per-unit`, value `1`, unit `gold threshold (+1 at 2.5k, 7.5k, 15k, then every 15k gold)`; condition: Survarots enabled (Survarocchi relic + Power Creep setting) and the Zi'Assunta Belpaese card drafted with GALActic edition (or any card with FOIL skill roll); gold-based; automatic: false
- **Wiki quote:** > Gains +1 passive weapon slot after gaining a set amount of gold [2.5k, 7.5k, 15k]. [footnote: Will trigger every time the player collects 15k Gold.]
- **Notes / recommendation:** Same text appears in the FOIL skills list: 'Gains +1 passive weapon slot after gaining [2.5k, 7.5k, 15k] gold.' This is effectively an unlimited gold-driven passive-slot source when Survarots are on.
- **Sources:** https://vampire.survivors.wiki/w/Survarot, https://vampire.survivors.wiki/w/Passive_items

### `passive-survarot-foil-gold-skill` — Survarot FOIL random skill (+1 passive slot on gold)

- **Topic:** passive-slots · **Applies to:** pickup · **Modelled now:** no · **Confidence:** high
- **Effect:** Any Survarot card with the FOIL edition gets a random FOIL skill; one of them is '+1 passive weapon slot after gaining [2.5k, 7.5k, 15k] gold' which repeats every 15k gold.
- **Planner modelling:** target `maxPassiveSlots`, type `per-unit`, value `1`, unit `gold threshold (+1 at 2.5k, 7.5k, 15k, then every 15k gold)`; condition: Survarots enabled; a drafted card rolled FOIL and then rolled this skill (random); gold-based; automatic: false
- **Wiki quote:** > Gains +1 passive weapon slot after gaining [2.5k, 7.5k, 15k] gold. [footnote: Will trigger every time the player collects 15k Gold.]
- **Notes / recommendation:** FOIL edition chance: 4/25 on slots 1-4, 4/25 on slot 5, 50/100 on slots 6-7 (BOOST drafts use separate weights). Big Troubler has 4x FOIL chance.
- **Sources:** https://vampire.survivors.wiki/w/Survarot

### `passive-moonlight-bolero-dark-chests` — VI - Moonlight Bolero (darkana6) (`darkana6`)

- **Topic:** passive-slots · **Applies to:** arcana · **Modelled now:** no · **Confidence:** high
- **Effect:** Each minute, 20% chance the spawned boss is Levarsee Darkasso dropping a Dark Chest; this jumps to 60% if the player has the max number of passive items (normally 6) or more. Otherwise Levatee Darkasso (Green) drops a Silver Chest. Dark Chests have a 50% chance to give a new passive item the player does not have (even when all items are max level / passive slots full), including Emergency Meeting/Operation Guns passives if the player has their weapons; 50% chance they act like a Bronze chest instead.
- **Planner modelling:** target `maxPassiveSlots`, type `per-unit`, value `1`, unit `new passive item from a Dark Chest (beyond cap; ~60% boss chance x 50% passive branch per minute when full)`; condition: Darkana VI active; every minute roll; passives full triggers 60% Dark Chest chance; automatic: false
- **Wiki quote:** > 20% chance for a Levarsee Darkasso, which drops a Dark Chest. If the player has the maximum number of passive items, which is normally 6, or more, this chance jumps up to 60%. ... These chests can always provide new passive items and Arcanas, even if the player already has three or four Arcanas, or their passive item slots are full.
- **Notes / recommendation:** Treasure Chest page (Dark chests): 'The other 50% of the time, dark chests provide the player with a new passive item that they do not currently have which is not banished or sealed, whether all of the player's items are max level or not.' Also 'If the player has Game Killer (0), dark chests can provide multiple new passive items at once.'
- **Sources:** https://vampire.survivors.wiki/w/Moonlight_Bolero_(VI), https://vampire.survivors.wiki/w/Treasure_Chest

### `passive-call-of-a-mad-moon-dark-chest` — XIII - Call of a Mad Moon (darkana13) (`darkana13`)

- **Topic:** passive-slots · **Applies to:** arcana · **Modelled now:** no · **Confidence:** medium
- **Effect:** When Curse is rolled four-of-a-kind, a Blinder spawns for 30 seconds; killing it drops a Treasure Chest that has a chance to be a Dark Treasure Chest containing a random passive (same Dark Chest rules as Moonlight Bolero).
- **Planner modelling:** target `maxPassiveSlots`, type `per-unit`, value `1`, unit `random passive from a Dark Treasure Chest (chance-based)`; condition: Darkana XIII active; roll Curse four-of-a-kind; kill the Blinder before it expires; chest must roll Dark; automatic: false
- **Wiki quote:** > A Blinder is also spawned, chasing the player for 30 seconds. If the Blinder is killed, it will drop a Treasure Chest. This Treasure Chest has a chance to be a Dark Treasure Chest, containing a random passive.
- **Sources:** https://vampire.survivors.wiki/w/Call_of_a_Mad_Moon_(XIII), https://vampire.survivors.wiki/w/Treasure_Chest

### `passive-arma-dio` — Arma Dio

- **Topic:** passive-slots · **Applies to:** pickup · **Modelled now:** no · **Confidence:** high
- **Effect:** Arma Dio is a weapon selector that opens a list of all remaining passive items and grants the chosen one as an extra passive weapon ('Allows you to choose an extra passive weapon'). It is obtained from stage pickups (Neo Galuga x3, Ode to Castlevania x4, Mazerella, Red Moon Manor, Laborratory, Santa Ladonna at level 40), from level-up only while below the weapon cap, from a Candybox selection, or from Hail from the Future (X) (max 7 per run). Excludes Silver/Gold Ring, Metaglio Left/Right, Academy Badge, Familiars, Outer Saboteur.
- **Planner modelling:** target `maxPassiveSlots`, type `add`, value `1`, unit `extra passive granted by each Arma Dio (does not consume one of the 6 passive slots)`; condition: Arma Dio obtained: from level-up only if a weapon slot is free (it is an active-weapon selector); via Candybox regardless of passive status; Hail from the Future up to 7 per run; stage spawns; automatic: false
- **Wiki quote:** > Allows you to choose an extra passive weapon. ... Arma Dio can be selected with the Candybox, allowing the player to get over six passives at once regardless of the map. ... Since Arma Dio is an active weapon, it cannot be obtained by leveling up when the player reaches the limit of weapons equipped.
- **Notes / recommendation:** Uncertain nuance: wiki calls Arma Dio an 'active weapon' and says it cannot be offered at the weapon cap, but lists it as a weapon selector with no persistent slot. Model as: each Arma Dio yields +1 extra passive; gate level-up availability on freeWeaponSlots>0; allow via Candybox/stage/Hail.
- **Sources:** https://vampire.survivors.wiki/w/Arma_Dio, https://vampire.survivors.wiki/w/Passive_items, https://vampire.survivors.wiki/w/Hail_from_the_Future_(X)

### `passive-mini-crewmates` — Mini Crewmates (7 items: Mini Crewmate/Engineer/Ghost/Shapeshifter/Guardian/Impostor/Scientist/Horse)

- **Topic:** passive-slots · **Applies to:** passive · **Modelled now:** no · **Confidence:** high
- **Effect:** Seven Emergency Meeting mini crewmates each provide a hidden weapon and a pet. They take a passive item slot but can still be selected after reaching the passive limit (and are found as stage items on Polus Replica). They become available once their matching weapon is level 2 (Mini Horse after Hats max level); each is consumed by its weapon's evolution.
- **Planner modelling:** target `maxPassiveSlots`, type `add`, value `1`, unit `Mini Crewmate selected at/after the passive limit (max 7 in Emergency Meeting runs)`; condition: Emergency Meeting weapon at required level; or picked up as stage items on Polus Replica; patch note says special passives can be found in Arma Dios and level-ups even at the passive limit; automatic: false
- **Wiki quote:** > Though Mini Crewmates take up a passive item slot, they can be selected after reaching the passive limit. ... Each of them are exclusive to a certain Emergency Meeting DLC weapon, and only occur in item pool once matching weapon reaches certain level.
- **Notes / recommendation:** Note: Polus Replica's stage items are the seven Mini Crewmates (Mini Crewmate, Mini Engineer, Mini Ghost, Mini Shapeshifter, Mini Guardian, Mini Impostor, Mini Scientist; Mini Horse is the 8th, Hats-exclusive).
- **Sources:** https://vampire.survivors.wiki/w/Passive_items, https://vampire.survivors.wiki/w/Mini_Crewmate, https://vampire.survivors.wiki/w/Mini_Crewmate_(Garlic)

### `passive-weapon-power-up` — Weapon Power-Up (`powerup`)

- **Topic:** passive-slots · **Applies to:** passive · **Modelled now:** no · **Confidence:** high
- **Effect:** Operation Guns passive. May look like it occupies a passive slot, but the inventory doesn't count it toward the passive item limit (player can still acquire another passive at apparent full inventory). An empty passive slot is still needed for it to be offered in level-up choices, though patch 1.15 beta notes it can be found in Arma Dios and level-up options even at the passive limit. Up to 4 spawn as stage items on Neo Galuga; consumed by Operation Guns evolutions.
- **Planner modelling:** target `maxPassiveSlots`, type `add`, value `1`, unit `Weapon Power-Up acquired (not counted against the passive limit)`; condition: Operation Guns weapon owned for level-up pool; stage items on Neo Galuga (up to 4); consumed on OG evolutions; automatic: false
- **Wiki quote:** > The item may appear to occupy a passive item slot, but the inventory doesn't count it toward the passive item limit. Consequently, the player will still be able to acquire an additional item, even if the passive item inventory appears to be full. Although it does not take up space, an empty passive item slot is still needed in order to receive the Weapon Power-Up from level-up choices.
- **Notes / recommendation:** Dataset marks powerup with extra:true but engine.ts only checks noSlot in slot counting; likely needs free-slot handling too.
- **Sources:** https://vampire.survivors.wiki/w/Weapon_Power-Up, https://vampire.survivors.wiki/w/Passive_items

### `passive-gift-amimic-family` — Amimic / Amimic Apollo / Hephaestus / Omega / Valkyrie (`amimic`)

- **Topic:** passive-slots · **Applies to:** passive · **Modelled now:** yes · **Confidence:** high
- **Effect:** Gift passives: they do not occupy a passive weapon slot and can be taken freely (planner dataset already marks all five noSlot). Amimic level 3 unlocks the other four variants in the level-up pool; variants require Amimic level 3.
- **Planner modelling:** target `maxPassiveSlots`, type `note`, value `0`, unit `slots consumed (none)`; condition: Gift obtained; level-up or Arma Dio choice; passive limit does not block them; automatic: true
- **Wiki quote:** > As a Gift, Amimic Valkyrie does not occupy a passive weapon slot and can be taken freely. ... As a gift, this item does not take up a passive item slot, once unlocked, it will occur as a level up option even if the player has reached the passive limit.
- **Sources:** https://vampire.survivors.wiki/w/Amimic_Valkyrie, https://vampire.survivors.wiki/w/Amimic, https://vampire.survivors.wiki/w/Gifts, https://vampire.survivors.wiki/w/Pearl_magatama

### `passive-pearl-magatama` — Pearl magatama (`pearlmagatama`)

- **Topic:** passive-slots · **Applies to:** passive · **Modelled now:** no · **Confidence:** high
- **Effect:** Legacy of the Moonspell gift passive: does not take up a passive item slot; once unlocked it can occur as a level-up option even at the passive limit. Also found as a stage item in NW Mt. Moonspell; starting item of Gekkojin.
- **Planner modelling:** target `maxPassiveSlots`, type `note`, value `0`, unit `slots consumed (none)`; condition: Gift unlocked; level-up or Arma Dio; passive limit does not block it; automatic: true
- **Wiki quote:** > As a gift, this item does not take up a passive item slot, once unlocked, it will occur as a level up option even if the player has reached the passive limit.
- **Notes / recommendation:** Dataset currently does not mark pearlmagatama noSlot.
- **Sources:** https://vampire.survivors.wiki/w/Pearl_magatama, https://vampire.survivors.wiki/w/Gifts

### `passive-velvet-dodecahedron` — Velvet Dodecahedron (`velvetdodecahedron`)

- **Topic:** passive-slots · **Applies to:** passive · **Modelled now:** no · **Confidence:** high
- **Effect:** Legacy of the Bloodmoon gift passive: does not take up a passive item slot; once unlocked it can occur as a level-up option even at the passive limit. Unlocked by evolving Screams from the Void; also granted once per run to Congregation upon using a Revival; triggers LastBreath/OnRevival/HP-Critical skills on each level.
- **Planner modelling:** target `maxPassiveSlots`, type `note`, value `0`, unit `slots consumed (none)`; condition: Gift unlocked; level-up or Arma Dio; passive limit does not block it; automatic: true
- **Wiki quote:** > As a gift, this item does not take up a passive item slot, once unlocked, it will occur as a level up option even if the player has reached the passive limit.
- **Notes / recommendation:** Dataset currently does not mark velvetdodecahedron noSlot.
- **Sources:** https://vampire.survivors.wiki/w/Velvet_Dodecahedron, https://vampire.survivors.wiki/w/Gifts

### `passive-outer-saboteur` — Outer Saboteur (`outersaboteur`)

- **Topic:** passive-slots · **Applies to:** passive · **Modelled now:** no · **Confidence:** high
- **Effect:** Ante Chamber familiar passive: automatically obtained with any Ante Chamber base weapon or character; does not take up passive item slots, so players can still get 6 other passives; found as a stage item in Ante Chamber; phases into 'Inner Saboteur' after evolving an Ante Chamber weapon.
- **Planner modelling:** target `maxPassiveSlots`, type `note`, value `0`, unit `slots consumed (none)`; condition: Ante Chamber base weapon (Infernolatro/Gros Michel/Fibonacci Spritz/Celestial Booster) or Ante Chamber character obtained/selected; automatic: true
- **Wiki quote:** > It does not take up passive item slots, which means players can obtain up to six other passive items through normal means, such as leveling up.
- **Notes / recommendation:** Dataset currently does not mark outersaboteur noSlot.
- **Sources:** https://vampire.survivors.wiki/w/Outer_Saboteur

### `passive-familiars` — Familiars (Familiar Forge, Hector, Isaac, Maria Renard, etc.)

- **Topic:** passive-slots · **Applies to:** global · **Modelled now:** no · **Confidence:** high
- **Effect:** Familiars are secondary characters summoned by Familiar Forge or character passives (Hector gains a hidden Familiar every 10 levels until 40, max 4; Isaac every 10 levels up to 6; Maria Renard every 10 levels from level 2). They are not counted against the passive item limit, have their own weapons and level up alongside the character.
- **Planner modelling:** target `maxPassiveSlots`, type `note`, value `0`, unit `slots consumed (none; familiars have their own weapons/stats)`; condition: Familiar acquired via Familiar Forge / character passive; does not consume player's passive slots; automatic: true
- **Wiki quote:** > Familiars won't be counted by inventory slot in the passive item limit, and will level up along with the character. Each Familiar has its own starting weapons, its own leveling up options (which are limited and randomly picked), and won't take damage.
- **Sources:** https://vampire.survivors.wiki/w/Passive_items, https://vampire.survivors.wiki/w/Hector, https://vampire.survivors.wiki/w/Isaac, https://vampire.survivors.wiki/w/Maria_Renard

### `passive-random-events-free-passive` — Random Events: 'Free Passive' event

- **Topic:** passive-slots · **Applies to:** mode · **Modelled now:** no · **Confidence:** medium
- **Effect:** Random Events roulette can roll 'Free Passive': puts a random passive item near the player (wiki says it is unknown if any items are excluded). It is an extra passive beyond the 6-slot limit since it is a pickup on the ground.
- **Planner modelling:** target `maxPassiveSlots`, type `add`, value `1`, unit `Free Passive event (random; at most once per minute roll; repeatable over a run)`; condition: Random Events enabled (Trisection relic from Astral Stair; always on in Astral Stair until Trisection picked up); event selected randomly; automatic: false
- **Wiki quote:** > Free Passive: Puts a random passive item near the player. It is currently unknown if any items are excluded.
- **Notes / recommendation:** Wiki notes the exact number of possible events is not certain ('There might be more events'), so treat as known source only.
- **Sources:** https://vampire.survivors.wiki/w/Random_Events

### `passive-tirajisu-exhaust-frees-slot` — Tirajisú (Revival) (`revival`)

- **Topic:** passive-slots · **Applies to:** passive · **Modelled now:** no · **Confidence:** medium
- **Effect:** Tirajisú is removed from the inventory when its last Revive is used up (freeing a passive slot). If the passive limit was extended with floor items, the slot Tirajisú had taken will be filled by the next exceeding item.
- **Planner modelling:** target `maxPassiveSlots`, type `note`, value `-1`, unit `slot freed when Tirajisú is exhausted (only if it occupied a normal slot)`; condition: Tirajisú obtained and both of its Revives spent; automatic: false
- **Wiki quote:** > Tirajisú will only be removed from the inventory when the last Revive is used up. If you extended your accessory limit with floor items, the slot Tirajisú had taken up will be filled by the next exceeding item.
- **Notes / recommendation:** Arma Dio page also notes an exhausted Tirajisú is removed from passives and won't be offered by Arma Dio afterwards. Conditional on in-run revival usage; expose as assumption/toggle.
- **Sources:** https://vampire.survivors.wiki/w/Tirajisú, https://vampire.survivors.wiki/w/Arma_Dio

### `passive-adventure-skin-starting-passive` — Adventure/changed skins (Unblinded Imelda, Retired Poe Ratcho, She-Moon Eeta Reborn)

- **Topic:** passive-slots · **Applies to:** global · **Modelled now:** no · **Confidence:** low
- **Effect:** Some skins change the starting kit: Unblinded Imelda starts with a level-5 Empty Tome; Retired Poe Ratcho starts with a level-5 Pummarola; She-Moon Eeta Reborn starts with a level-5 Wings and a hidden Valkyrie Turner. The wiki does not state whether these starting passives occupy a normal passive slot.
- **Planner modelling:** target `maxPassiveSlots`, type `note`, value `0`, unit `starting passive at max level (slot occupancy unstated)`; condition: Specific character skin selected (Imelda2 / Poe2 / She-Moon Reborn); automatic: true
- **Wiki quote:** > Adventure skins: Generally, adventure skins modify the appearance, amplify stats, and make the player start with the maximum level passive item that corresponds to evolving the character's starting weapon. For example, Retired Poe Ratcho starts with 100 Max Health instead of 70 and 5 Recovery instead of 0. Furthermore, he starts with a level 5 Pummarola, which can be used to evolve Poe's starting weapon, Garlic, into the Soul Eater.
- **Notes / recommendation:** Planner dataset already puts cooldown (Empty Tome) in imelda2.starts and recovery (Pummarola) in poe2.starts, which treats them as fixed passive items taking a slot. Whether they count against the 6-slot limit is unconfirmed by the wiki; likely normal slot-taking passives (they are not Gifts).
- **Sources:** https://vampire.survivors.wiki/w/Mindbender, https://vampire.survivors.wiki/w/Imelda_Belpaese, https://vampire.survivors.wiki/w/Poe_Ratcho, https://vampire.survivors.wiki/w/She-Moon_Eeta

## C. Weapon slots, extra weapons and slot-freeing

Sources that let a run exceed 6 weapons, start with several weapons, or free slots. Hidden weapons for each character are in the table after this section.

### `weapon-base-six` — All runs

- **Topic:** weapon-slots · **Applies to:** global · **Modelled now:** yes · **Confidence:** high
- **Effect:** Default maximum is 6 weapons, filled from level-ups/evolutions/unions. Weapons can exceed 6 via hidden weapons, stage-item weapons, weapon selectors (Candybox/Super Candybox II Turbo/Arma Dio-style selectors), character-spawned weapons, and Golden Treasure Chests.
- **Planner modelling:** target `maxWeaponSlots`, type `set`, value `6`, unit `slots`; condition: Default (Mindbender limit default 6); automatic: true
- **Wiki quote:** > By default, and before obtaining the Mindbender, the maximum number of weapons a player can obtain is 6.
- **Sources:** https://vampire.survivors.wiki/w/Mindbender, https://vampire.survivors.wiki/w/Weapons, https://vampire.survivors.wiki/w/Candybox

### `weapon-mindbender-setting` — Mindbender (relic: max weapons setting)

- **Topic:** weapon-slots · **Applies to:** global · **Modelled now:** no · **Confidence:** high
- **Effect:** Mindbender relic unlocks a per-character 'maximum number of weapons' setting from 1 to 6 (cycling 1-6). It cannot raise above 6, does not change the 6 passive limit, and players can still exceed a lowered limit via e.g. Candybox.
- **Planner modelling:** target `maxWeaponSlots`, type `set`, value `6`, unit `slots (selectable 1..6; default 6)`; condition: Mindbender unlocked via 50 Collection entries or spell 'teleportustomars'; applies for whole run from character menu; automatic: true
- **Wiki quote:** > it allows for the player to set their desired maximum number of weapons per round to be between 1 and 6. However, in any case, there are ways to obtain beyond the set number of maximum weapons, such as using the Candybox. ... This option does not modify the maximum number of passive items a player can obtain, which is fixed at 6 passive items.
- **Notes / recommendation:** Recommend a planner control 'weapon limit 1-6' for Silent Old Sanctuary / limited-slot builds; cannot raise above 6.
- **Sources:** https://vampire.survivors.wiki/w/Mindbender

### `weapon-hidden-weapons` — Hidden weapons (general rule)

- **Topic:** weapon-slots · **Applies to:** global · **Modelled now:** partially · **Confidence:** high
- **Effect:** Hidden weapons are used innately by certain characters without being displayed or taking up weapon slots. Many scale with level, cannot Limit Break, and cannot be united/evolved (e.g. Cosmo's birds cannot become Vandalier). The full character-by-character list is the hiddenWeapons array.
- **Planner modelling:** target `maxWeaponSlots`, type `note`, value `0`, unit `slots consumed by hidden weapons (none)`; condition: Character has hidden weapon(s); see hiddenWeapons; automatic: true
- **Wiki quote:** > Hidden weapons are weapons characters use innately without being displayed or taking up a weapon slot. Some of these hidden weapons may have reskinned visual effects, such as the Thousand Edge that Malphas uses, which is displayed as black feathers rather than knives.
- **Notes / recommendation:** Planner currently only populates freeItems/starts for a handful (Cosmo, Scorej-Oni, Syuuto, Megalo Menya, Je-Ne-Viv, Megalo Impostor, Baron Husker, Cannone Ladonna, etc.). See hiddenWeapons for the rest.
- **Sources:** https://vampire.survivors.wiki/w/Hidden_weapons, https://vampire.survivors.wiki/w/Cosmo_Pavone, https://vampire.survivors.wiki/w/Scorej-Oni, https://vampire.survivors.wiki/w/Syuuto_Moonspell

### `weapon-candybox` — Candybox (weapon selector) (`candybox`)

- **Topic:** weapon-slots · **Applies to:** pickup · **Modelled now:** no · **Confidence:** high
- **Effect:** Weapon selector: opens a list of all base weapons remaining to be obtained in the run and adds the chosen weapon to the inventory. It is explicitly one of the few ways to obtain MORE than six weapons. Available from Big Trouser's start, Queen Sigma's Merchant (1,000 gold), Alucard/Shanoa/Soma Cruz via Candybox skin, level-up/chest once, Hail from the Future (up to 7/run) and Random Events (unlimited).
- **Planner modelling:** target `maxWeaponSlots`, type `add`, value `1`, unit `weapon chosen via Candybox (beyond 6 if already at cap)`; condition: Candybox obtained and a weapon chosen; each Candybox grants one weapon pick; automatic: false
- **Wiki quote:** > Candybox is one of the few ways to obtain more than six weapons outside of specific characters with hidden weapons, spawning weapons at certain levels, or picking up stage weapons. ... Candybox can be obtained more than once through Hail from the Future (X) (up to a maximum of seven) and Random Events (unlimited), all of which can be turned into Super Candybox II Turbo once each.
- **Notes / recommendation:** Planner dataset has candybox as a normal weapon; it is really a selector (no persistent slot). Its many acquisition paths (Big Trouser start, Queen Sigma merchant, Hail, Random Events, chest) should be modelled.
- **Sources:** https://vampire.survivors.wiki/w/Candybox, https://vampire.survivors.wiki/w/Merchant

### `weapon-super-candybox` — Super Candybox II Turbo (`candybox_`)

- **Topic:** weapon-slots · **Applies to:** gift · **Modelled now:** no · **Confidence:** high
- **Effect:** Gift of Candybox/weapon selector: lets the player choose one evolved weapon from those remaining (excludes gifts, morphs, middle stages, Infinite Corridor, Crimson Shroud, Ashes of Muspell, Clock Tower, unions of Master Librarian weapons, etc.). Explicitly a way to obtain more than 6 weapons: if the chosen evolution does not consume/replace one of your equipped base weapons, it is added as an extra weapon beyond the slot limit.
- **Planner modelling:** target `maxWeaponSlots`, type `add`, value `1`, unit `evolved weapon chosen via Super Candybox II Turbo (extra if its base is not equipped)`; condition: Gift obtained from an evolution-capable Treasure Chest when Candybox has been obtained and weapons/passives are maxed (Luck-based / in place of Big Coin Bag; 5-item chests guarantee); one per Candybox; automatic: false
- **Wiki quote:** > Super Candybox II Turbo is one of the few ways to obtain more than 6 weapons outside of specific characters with hidden weapons, playing as characters who gain weapons from leveling up, or picking up stage weapons. As it replaces the character's base weapons when selecting its evolved version, pick one that does not evolve any of your weapons to have one more.
- **Notes / recommendation:** Gifts page: 'Typically, Gifts do not occupy weapon or passive weapon slots.' Weapons page Gifts table lists Super Candybox II Turbo with no 'takes a slot' note (only Alucard Shield says it takes a weapon slot).
- **Sources:** https://vampire.survivors.wiki/w/Super_Candybox_II_Turbo, https://vampire.survivors.wiki/w/Candybox, https://vampire.survivors.wiki/w/Gifts, https://vampire.survivors.wiki/w/Weapons

### `weapon-gift-sole-solution` — Sole Solution (`sword_`)

- **Topic:** weapon-slots · **Applies to:** gift · **Modelled now:** partially · **Confidence:** high
- **Effect:** Gift of Victory Sword (requires Victory Sword + max Torrona's Box): does NOT replace Victory Sword and is given as a passive item without taking up any weapon or passive item slots. It is an extra weapon-like attack beyond the 6-slot budget.
- **Planner modelling:** target `maxWeaponSlots`, type `note`, value `0`, unit `slots consumed (none: no weapon or passive slot)`; condition: Victory Sword at max level + Torrona's Box at max level + an evolution-capable Treasure Chest while Victory Sword is not banished; automatic: true
- **Wiki quote:** > It does not replace the Victory Sword when obtained, and is instead given as a passive item without actually taking up any of the weapon or passive item slots.
- **Sources:** https://vampire.survivors.wiki/w/Sole_Solution, https://vampire.survivors.wiki/w/Gifts

### `weapon-gift-universitas` — Universitas (`universitas`)

- **Topic:** weapon-slots · **Applies to:** gift · **Modelled now:** partially · **Confidence:** medium
- **Effect:** Gift of Vol Luminatio + Vol Umbra (both max level): does not replace either base weapon; Gifts typically do not occupy weapon or passive slots, so it is an extra weapon effect beyond the slot budget.
- **Planner modelling:** target `maxWeaponSlots`, type `note`, value `0`, unit `slots consumed (none; per Gifts rule)`; condition: Vol Luminatio and Vol Umbra both at max level + evolution-capable Treasure Chest; automatic: true
- **Wiki quote:** > Typically, Gifts do not occupy weapon or passive weapon slots. ... Universitas ... It does not replace Vol Umbra nor Vol Luminatio when obtained.
- **Notes / recommendation:** The Universitas page itself does not repeat 'does not take a slot'; confidence medium because inference rests on the Gifts page general rule. Weapons page Gifts table leaves its 'General Information' cell blank unlike Alucard Shield.
- **Sources:** https://vampire.survivors.wiki/w/Gifts, https://vampire.survivors.wiki/w/Universitas, https://vampire.survivors.wiki/w/Weapons

### `weapon-gift-alucard-shield` — Alucard Shield (`alucardshield`)

- **Topic:** weapon-slots · **Applies to:** gift · **Modelled now:** partially · **Confidence:** high
- **Effect:** EXCEPTION among gifts: Alucard Shield functions as a weapon and TAKES a weapon slot. On obtain it absorbs all other equipped evolved weapons, turning them into hidden weapons (they stop occupying slots and cannot Limit Break) and frees the slots they occupied. Requires Alucard Swords (or any 6 evolutions incl. Alucard Swords) + 6 maxed passives.
- **Planner modelling:** target `maxWeaponSlots`, type `note`, value `-1`, unit `net slots: +1 for Alucard Shield, minus 1 per other absorbed evolved weapon (net -(N-1) with N absorbed)`; condition: Gift obtained from an evolution-capable Treasure Chest with at least 6 evolved weapons (incl. Alucard Swords) and 6 maxed passives; absorbs all other evolved weapons (extra evolved weapons from Candybox/Super Candybox also absorbed); automatic: true
- **Wiki quote:** > Functions as a weapon and take a weapon slot. ... The Alucard Shield's main benefit is its absorption of all evolved weapons, turning them hidden, while preventing them from Limit Breaking. It will also free up any slots these evolved weapons occupied.
- **Notes / recommendation:** Planner currently treats gift results as available but likely doesn't mark Alucard Shield as slot-occupying nor model the absorption freeing slots. This is a major slot-freeing rule.
- **Sources:** https://vampire.survivors.wiki/w/Alucard_Shield, https://vampire.survivors.wiki/w/Weapons, https://vampire.survivors.wiki/w/Gifts

### `weapon-unions-free-slots` — Unions (Vandalier, Phieraggi, Fuwalafuwaloo, SpellStrom, etc.)

- **Topic:** weapon-slots · **Applies to:** global · **Modelled now:** yes · **Confidence:** high
- **Effect:** On a union, all requisite base weapons are removed and the union weapon is added, reducing the number of occupied weapon slots (N base weapons -> 1 slot). Already modelled by the planner.
- **Planner modelling:** target `maxWeaponSlots`, type `note`, value `-1`, unit `slot freed per extra base weapon consumed (N ingredients -> 1 slot, frees N-1)`; condition: Union conditions met (all base weapons at max level + optional passive condition) + evolution-capable chest; result not banished; automatic: true
- **Wiki quote:** > On union, all requisite base weapons are removed and their union is added, reducing the number of occupied weapon slots.
- **Sources:** https://vampire.survivors.wiki/w/Evolution, https://vampire.survivors.wiki/w/Weapons

### `weapon-evolutions-slot-neutral` — Evolutions (normal) and Gifts from evolution

- **Topic:** weapon-slots · **Applies to:** global · **Modelled now:** yes · **Confidence:** high
- **Effect:** A normal evolution removes the base weapon and adds the evolved weapon: still 1 slot. A Gift from evolution does not replace the base weapon (so it adds an extra attack/item; only Alucard Shield takes a slot among weapon gifts; Sole Solution/Universitas/Super Candybox II Turbo do not).
- **Planner modelling:** target `maxWeaponSlots`, type `note`, value `0`, unit `slots (evolution is 1:1; gift adds an extra without replacing base)`; condition: Evolution triggered by chest; gift triggered by chest with conditions; automatic: true
- **Wiki quote:** > On evolution, the base weapon is typically removed and the evolved weapon is added, while the passive item remains unaffected. ... Upon obtaining a Gift, the base weapon will not be replaced when the Gift is obtained.
- **Sources:** https://vampire.survivors.wiki/w/Evolution, https://vampire.survivors.wiki/w/Gifts, https://vampire.survivors.wiki/w/Weapons

### `weapon-eleanor-uziron` — Eleanor Uziron (`eleanor`)

- **Topic:** weapon-slots · **Applies to:** character · **Modelled now:** no · **Confidence:** high
- **Effect:** At levels 10, 20 and 30, SpellStream, SpellStrike and Academy Badge spawn underneath her as stage items. The spawned weapons spawn on the ground and can be picked up even after the max weapon limit, allowing her to exceed 6 weapons (and to collect the SpellString/SpellStream/SpellStrike trio for SpellStrom without spending slots). Academy Badge is also a passive stage pickup.
- **Planner modelling:** target `maxWeaponSlots`, type `add`, value `2`, unit `spawned weapons (SpellStream at lvl 10, SpellStrike at lvl 20; Academy Badge passive at lvl 30) picked up beyond the 6-weapon cap`; condition: Eleanor Uziron selected; reach levels 10/20/30; pick up spawned ground items (skin changes which two spells spawn); automatic: true
- **Wiki quote:** > Received weapons from Eleanor's passive effect spawn on the ground, and therefore can be picked up after the max weapon limit, allowing Eleanor to get more than six weapons.
- **Sources:** https://vampire.survivors.wiki/w/Eleanor_Uziron, https://vampire.survivors.wiki/w/Passive_items

### `weapon-je-ne-viv` — Je-Ne-Viv (`jeneviv`)

- **Topic:** weapon-slots · **Applies to:** character · **Modelled now:** partially · **Confidence:** high
- **Effect:** Starts with Insatiable without taking up any weapon slot (hidden aura). At levels 10, 20 and 30, SpellString, SpellStream and SpellStrike spawn underneath it as pickable items; if the player fills all 6 slots before picking them up, Je-Ne-Viv can hold 9 weapons (7 after they fuse into SpellStrom) instead of 6.
- **Planner modelling:** target `maxWeaponSlots`, type `add`, value `3`, unit `spawned Spell weapons (SpellString/Stream/Strike at levels 10/20/30) picked up beyond the 6-slot cap; + Insatiable hidden (no slot)`; condition: Je-Ne-Viv selected; reach levels 10/20/30; pick up spawned ground items (existing planner freeItems has Insatiable); automatic: true
- **Wiki quote:** > It starts with Insatiable without taking up any weapon slots. ... Upon reaching level 10, 20, and 30, SpellString, SpellStream, and SpellStrike will spawn underneath it respectively. ... If you wait until all of Je-Ne-Viv's weapon slots have been filled before taking the SpellString, SpellStream and SpellStrike it spawns, Je-Ne-Viv can have 9 weapons (7 once they fuse into SpellStrom) instead of the normal 6.
- **Sources:** https://vampire.survivors.wiki/w/Je-Ne-Viv

### `weapon-annette` — Annette (`annette`)

- **Topic:** weapon-slots · **Applies to:** character · **Modelled now:** no · **Confidence:** high
- **Effect:** When entering a stage as Annette, all four clockwork weapons (Endo Gears N, Myo Lift W, Peri Pendulum E, Epi Head S) spawn nearby as stage items; her chosen starting weapon does not affect which spawn, so she effectively gets a free level-up for the chosen weapon plus 4 pickup weapons beyond the slot limit if taken while full.
- **Planner modelling:** target `maxWeaponSlots`, type `add`, value `4`, unit `clockwork weapons spawned as stage items at run start`; condition: Annette selected; entering the stage; pick them up (can be picked beyond 6 weapons like other stage weapons); automatic: true
- **Wiki quote:** > When entering a stage as Annette, all four clockwork weapons are spawned nearby as Stage Items. Endo Gears spawns to the north, Myo Lift to the west, Peri Pendulum to the east, and Epi Head to the south. The choice of starting weapon does not affect which weapons spawn, so the player is effectively given a free level up for their choice of starting weapon.
- **Sources:** https://vampire.survivors.wiki/w/Annette

### `weapon-zi-appunta` — Zi'Appunta Belpaese (`ziappuntabelpaese`)

- **Topic:** weapon-slots · **Applies to:** character · **Modelled now:** no · **Confidence:** high
- **Effect:** Special light sources can spawn while moving and have a Luck-based chance to drop Treasure Chests and Golden Treasure Chests. Golden Treasure Chests only contain weapons the player does not already have, and cause them to appear as stage items in a circle around the chest instead of equipping automatically in weapon slots - so they can be picked up beyond the 6-weapon cap, in principle every weapon in the game. She also destroys light sources on contact.
- **Planner modelling:** target `maxWeaponSlots`, type `per-unit`, value `1`, unit `weapon from a Golden Treasure Chest (appears as stage item; picked beyond cap)`; condition: Zi'Appunta Belpaese selected; Luck-based special light sources and Golden Chest drop; chest only gives weapons not yet owned; automatic: false
- **Wiki quote:** > Golden Treasure Chests only contain weapons that the player does not already have, and causes them to appear as stage items in a circle around the location the chest was opened instead of equipping them automatically in the player's weapon slots. ... it is theoretically possible for her to have every single weapon equipped at once.
- **Notes / recommendation:** Unlimited in theory over a run; model as optional 'golden-chest weapons' add-ons beyond 6 rather than changing maxWeaponSlots.
- **Sources:** https://vampire.survivors.wiki/w/Zi'Appunta_Belpaese, https://vampire.survivors.wiki/w/Treasure_Chest

### `weapon-call-of-a-mad-moon-golden-upgrades` — XIII - Call of a Mad Moon (darkana13) (`darkana13`)

- **Topic:** weapon-slots · **Applies to:** arcana · **Modelled now:** no · **Confidence:** medium
- **Effect:** Luck rolls bless all visible/off-screen Treasure Chests and Light Sources: chests improve from 1 to 3 to 5 items, then Silver (can evolve), then Golden Treasure Chest (grants extra weapons like Zi'Appunta's, as stage items); 10% upgrade chance per blessing for 1-9 blessings, guaranteed on 10th. Arcana/passive/weapon-reward chests do not get the final upgrade.
- **Planner modelling:** target `maxWeaponSlots`, type `per-unit`, value `1`, unit `weapon from a Golden Treasure Chest upgraded by the Darkana (stage item; beyond cap)`; condition: Darkana XIII active; Luck rolls (random slot machine every 7s, weighted by stats); blessings on chests; upgrade rolls; automatic: false
- **Wiki quote:** > Chests will be improved as they are blessed, scaling from 1 item, to 3 items, to 5 items, to a Silver Treasure Chest that can evolve weapons, then a Golden Treasure Chest that grants the player extra weapons, much like those found while playing as Zi'Appunta Belpaese, while also being able to evolve weapons. The chance for a chest to be upgraded when blessed is 10% if it has been blessed 1-9 times. Upon receiving a 10th blessing, the chest is guaranteed to be upgraded.
- **Sources:** https://vampire.survivors.wiki/w/Call_of_a_Mad_Moon_(XIII), https://vampire.survivors.wiki/w/Treasure_Chest

### `weapon-stage-weapon-items` — Stages with weapons as stage items (Tiny Bridge, Astral Stair, Space 54, The Coop + DLC stages)

- **Topic:** weapon-slots · **Applies to:** global · **Modelled now:** partially · **Confidence:** medium
- **Effect:** Weapons placed on the map as stage items (e.g. Tiny Bridge Vento Sacro & Lightning Ring; Astral Stair Phiera Der Tuphello & Eight The Sparrow; Space 54 Phas3r; The Coop Fire Wand; Whiteout Glass Fandango; Mt.Moonspell Night Sword; Mazerella Axe/Knife/Clock Lancet/Laurel/Carre'llo; Abyss Foscari Prismatic Missile/Shadow Servant; Polus Replica Lifesign Scan; Red Moon Manor 108 Bocce/108 Responsive Prayers/Descent Into Misery; Westwoods Magi-Stone/Gatti Amari/Pentagram; Laborratory Cross/King Bible/Santa Water/Santa Javelin; Neo Galuga Homing Miss/Metal Claw/Prism Lass) can be picked up beyond the 6-weapon cap like other stage items.
- **Planner modelling:** target `maxWeaponSlots`, type `add`, value `1`, unit `weapon picked up as a stage item while at >=6 weapons`; condition: Stage has weapon stage items; player walks over the item (one-time; stage item remains pickupable beyond cap); automatic: false
- **Wiki quote:** > Tiny Bridge, Astral Stair, Space 54, and The Coop are currently the only non-DLC stages to have weapons as stage items. ... Golden chests ... will have those weapons appear as stage items that must be physically picked up. ... Received weapons from Eleanor's passive effect spawn on the ground, and therefore can be picked up after the max weapon limit.
- **Notes / recommendation:** Per-stage extraction of weapon names came from matching dataset weapon names in the wikitext 'Stage items' sections; may miss items listed in tables/templates. Verify per stage before hard-coding. Planner already models stage pickups as available items; make sure weapon stage pickups do not count as one of the 6 slots and persist beyond cap.
- **Sources:** https://vampire.survivors.wiki/w/Tiny_Bridge, https://vampire.survivors.wiki/w/Astral_Stair, https://vampire.survivors.wiki/w/Space_54, https://vampire.survivors.wiki/w/The_Coop, https://vampire.survivors.wiki/w/Treasure_Chest, https://vampire.survivors.wiki/w/Eleanor_Uziron, https://vampire.survivors.wiki/w/Zi'Appunta_Belpaese

### `weapon-santa-hidden-evolutions` — Santa Ladonna (`santa`)

- **Topic:** weapon-slots · **Applies to:** character · **Modelled now:** no · **Confidence:** high
- **Effect:** If Santa has Santa Water, King Bible and Cross in inventory all at level 8+, then on her next level-up all three disappear and she gains hidden La Borra, Unholy Vespers and Heaven Sword. This frees 3 weapon slots (the three hidden evolved weapons do not occupy slots). Will not happen if any of the three was evolved before.
- **Planner modelling:** target `maxWeaponSlots`, type `add`, value `3`, unit `slots freed (3 base weapons replaced by 3 hidden evolved weapons)`; condition: Santa Ladonna selected; Santa Water + King Bible + Cross all level 8+ in inventory at next level-up; none previously evolved; automatic: false
- **Wiki quote:** > If Santa has Santa Water, King Bible, and Cross in her inventory and all three weapons are at least level 8, upon her next level up, all three weapons disappear and Santa gains a hidden La Borra, Unholy Vespers, and Heaven Sword. This will not happen if any of the three weapons are evolved before this condition is met.
- **Sources:** https://vampire.survivors.wiki/w/Santa_Ladonna, https://vampire.survivors.wiki/w/Passive_items

### `weapon-cornell-custos-4th-option` — Cornell (`cornell5`)

- **Topic:** weapon-slots · **Applies to:** character · **Modelled now:** no · **Confidence:** medium
- **Effect:** Cornell can choose any Custos weapon he does not currently possess (Dextro/Sinestro/Centralis Custos) as a 4th level-up option, regardless of whether the weapon is unlocked or whether weapon slots remain; they stop being offered once evolved into Trinum Custodem. Choosing one when at 6 weapons appears to add a weapon beyond the cap.
- **Planner modelling:** target `maxWeaponSlots`, type `add`, value `1`, unit `Custos weapon taken as guaranteed 4th option beyond the 6-slot cap (until Trinum Custodem)`; condition: Cornell selected; not yet Trinum Custodem; the missing Custos weapon not already owned; offered every level-up as 4th option; automatic: true
- **Wiki quote:** > Cornell can pick the Custos weapons he currently does not possess as a 4th leveling up option, as long as they are not in the slot: no matter whether they are unlocked or not, and whether there are weapon slots left or not.
- **Notes / recommendation:** Wiki wording implies the offer ignores the weapon cap, but not explicit that picking it at 6 creates a 7th slot; verify in game or treat as 'available even at cap'.
- **Sources:** https://vampire.survivors.wiki/w/Cornell

### `weapon-juste-spellbook-4th-option` — Juste Belmont (`juste`)

- **Topic:** weapon-slots · **Applies to:** character · **Modelled now:** no · **Confidence:** medium
- **Effect:** Until level 7, Juste is offered Belnades' Spellbook as a 4th level-up choice regardless of banish/seal or being at the maximum number of weapons. Picking it lets him choose a spell from the spellbook (extra weapon access beyond the cap).
- **Planner modelling:** target `maxWeaponSlots`, type `add`, value `1`, unit `Belnades' Spellbook 4th option taken while at max weapons (levels <7)`; condition: Juste Belmont selected; character level below 7; 4th option appears every level-up regardless of weapon cap; automatic: true
- **Wiki quote:** > Until level 7 he will be offered the Belnades' Spellbook as a fourth level up choice, regardless if the player has Banished or Sealed it, or if the player is at the maximum number of weapons.
- **Notes / recommendation:** Ambiguity: offered at cap, but whether the spell it grants pushes past 6 slots or replaces/blocks is not spelled out; likely yes since option is forced even at max weapons.
- **Sources:** https://vampire.survivors.wiki/w/Juste_Belmont

### `weapon-hugh-coat-of-arms-4th-option` — Hugh Baldwin (`hughbaldwin`)

- **Topic:** weapon-slots · **Applies to:** character · **Modelled now:** no · **Confidence:** low
- **Effect:** Hugh may get Coat of Arms as a 4th level-up option multiple times until level 15 (including on reaching 15). Wiki does not state whether this ignores the weapon-slot cap.
- **Planner modelling:** target `maxWeaponSlots`, type `add`, value `1`, unit `Coat of Arms 4th option (multiple times until level 15)`; condition: Hugh Baldwin selected; level <=15; automatic: true
- **Wiki quote:** > Hugh may also get Coat of Arms as a 4th Level Up option multiple times until Lvl 15 (including when he reaches Lvl 15).
- **Notes / recommendation:** Does not explicitly say 'regardless of weapon slots' unlike Cornell/Juste/Young Maria/Hector; uncertain whether it bypasses cap.
- **Sources:** https://vampire.survivors.wiki/w/Hugh_Baldwin

### `weapon-barlowe-ebony-diabologue-4th-option` — Barlowe (`barlowe`)

- **Topic:** weapon-slots · **Applies to:** character · **Modelled now:** no · **Confidence:** low
- **Effect:** Up until level 11, Barlowe receives Ebony Diabologue as a guaranteed 4th level-up option (can appear even if sealed). Wiki does not state this bypasses the weapon-slot cap.
- **Planner modelling:** target `maxWeaponSlots`, type `add`, value `1`, unit `Ebony Diabologue 4th option (until level 11)`; condition: Barlowe selected; level <=11; automatic: true
- **Wiki quote:** > Up until level 11, Barlowe will receive Ebony Diabologue as a guaranteed 4th option when he levels up. Ebony Diabologue can still appear if it has been Sealed.
- **Notes / recommendation:** Unclear if this bypasses cap; low confidence for extra-slot modelling.
- **Sources:** https://vampire.survivors.wiki/w/Barlowe

### `weapon-young-maria-4th-option` — Young Maria Renard (`youngmariarenard`)

- **Topic:** weapon-slots · **Applies to:** character · **Modelled now:** no · **Confidence:** high
- **Effect:** Has a fixed 4th level-up option in order regardless of whether a weapon slot is available: Peachone, then Ebony Wings, then Familiar Forge (can collect up to 30 Familiar Forges including the starting one). Peachone/Ebony Wings can therefore be gained beyond the 6-weapon cap; Familiar Forges summon Familiars (own weapons, no player slots).
- **Planner modelling:** target `maxWeaponSlots`, type `add`, value `2`, unit `Peachone + Ebony Wings from the fixed 4th option ignoring slot availability; plus up to 30 Familiar Forges`; condition: Young Maria Renard selected; level-ups in fixed order; ignores whether weapon slot is available; automatic: true
- **Wiki quote:** > She also has a fixed 4th leveling-up option, which is followed by order, ignoring whether the weapon slot is available or not: Peachone; Ebony Wings; Familiar Forge - can collect up to 30 Familiar Forges (including the starting one).
- **Sources:** https://vampire.survivors.wiki/w/Young_Maria_Renard

### `weapon-hector-familiar-forge` — Hector (`hector5`)

- **Topic:** weapon-slots · **Applies to:** character · **Modelled now:** no · **Confidence:** high
- **Effect:** Offered Familiar Forge every 7 levels as a 4th level-up option up to 16 times, regardless of weapon slot caps (stops once no valid weapon/passive choices remain). Each Forge summons a Familiar that has its own weapons and doesn't consume player slots. Also gains a hidden Familiar every 10 levels up to level 40 (max 4).
- **Planner modelling:** target `maxWeaponSlots`, type `note`, value `0`, unit `slots consumed by Familiar Forge/Familiars (none on player; Forge offered regardless of weapon cap up to 16 times)`; condition: Hector selected; every 7 levels until 16 Forges; valid weapon/passive level-up choices must remain; automatic: true
- **Wiki quote:** > Additionally, he is offered a Familiar Forge every 7 levels as a 4th level up option up to a max of 16 Familiar Forges, regardless of weapon slot caps. Familiar Forges will stop being offered if the player has no valid weapon or passive weapon level up choices.
- **Sources:** https://vampire.survivors.wiki/w/Hector, https://vampire.survivors.wiki/w/Familiar_Forge

### `weapon-sargon-starting-three` — Sargon (`sargon`)

- **Topic:** weapon-slots · **Applies to:** character · **Modelled now:** no · **Confidence:** high
- **Effect:** Upon starting a run, Sargon summons the other two of FireFall, FireBall and FireWall, so he starts with all 3 fire weapons (occupying 3 weapon slots at start).
- **Planner modelling:** target `maxWeaponSlots`, type `note`, value `3`, unit `starting weapon slots used (FireFall, FireBall, FireWall)`; condition: Sargon selected; start of run automatically adds the other two fire weapons; automatic: true
- **Wiki quote:** > Upon beginning a run, Sargon will summon the other two weapons out of FireFall, FireBall, and FireWall, depending on which weapon the player chooses to start with, allowing Sargon to start a run with all 3 weapons.
- **Notes / recommendation:** Dataset currently only lists firefall in Sargon's starts; add fireball and firewall as fixed starting weapons (3 slots).
- **Sources:** https://vampire.survivors.wiki/w/Sargon

### `weapon-celia-starting-two` — Celia Fortner (`celia5`)

- **Topic:** weapon-slots · **Applies to:** character · **Modelled now:** no · **Confidence:** high
- **Effect:** Starts with both Luminatio and Umbra as starting weapons (2 weapon slots used).
- **Planner modelling:** target `maxWeaponSlots`, type `note`, value `2`, unit `starting weapon slots used (Luminatio and Umbra)`; condition: Celia Fortner selected; start of run; automatic: true
- **Wiki quote:** > Her starting weapons are Luminatio and Umbra.
- **Notes / recommendation:** Dataset starts for celia5 currently lists globus, inconsistent with the wiki - fix to luminatio + umbra5.
- **Sources:** https://vampire.survivors.wiki/w/Celia_Fortner

### `weapon-soleil-starting-three` — Soleil Belmont (`soleil`)

- **Topic:** weapon-slots · **Applies to:** character · **Modelled now:** no · **Confidence:** high
- **Effect:** Starts with three weapons: Jet Black Whip, Vibhuti Whip and Vanitas Whip (3 weapon slots used), plus a hidden copy of each that does not take slots.
- **Planner modelling:** target `maxWeaponSlots`, type `note`, value `3`, unit `starting weapon slots used (Jet Black Whip, Vibhuti Whip, Vanitas Whip)`; condition: Soleil Belmont selected; start of run; automatic: true
- **Wiki quote:** > He has three starting weapons: Jet Black Whip, Vibhuti Whip, and Vanitas Whip, as well as a hidden copy of each.
- **Notes / recommendation:** Dataset currently lists soleil starts = ['platinumwhip'], inconsistent with the wiki.
- **Sources:** https://vampire.survivors.wiki/w/Soleil_Belmont

### `weapon-megalo-dracula-start` — Megalo Dracula (`megalodracula`)

- **Topic:** weapon-slots · **Applies to:** character · **Modelled now:** no · **Confidence:** medium
- **Effect:** Can start with Wine Glass or Ebony Diabologue, or (if Dominus Agony has been unlocked) with Dominus Agony, Dominus Anger and Dominus Hatred all at once (3 weapon slots). Also has hidden Hand of Vlad (no slot). Transformation of Vlad Tepes Dracula at level 80.
- **Planner modelling:** target `maxWeaponSlots`, type `note`, value `3`, unit `starting weapon slots if Dominus skin chosen (3 Dominus weapons at once)`; condition: Megalo Dracula selected (Vlad Tepes Dracula reaching level 80 in a run, or via unlock); skin/starting weapon selection; automatic: false
- **Wiki quote:** > His starting weapon is the Wine Glass, but he also has the option of starting with Dominus Agony, Dominus Anger, and Dominus Hatred all at once if Dominus Agony has been unlocked, as well as the Ebony Diabologue regardless of unlock status.
- **Sources:** https://vampire.survivors.wiki/w/Megalo_Dracula, https://vampire.survivors.wiki/w/Vlad_Tepes_Dracula

### `weapon-ruler-sword-start` — Ruler Sword (`rulersword`)

- **Topic:** weapon-slots · **Applies to:** character · **Modelled now:** no · **Confidence:** high
- **Effect:** Starts with Sword Brothers as a normal starting weapon (1 slot) plus a unique hidden weapon Ruler Sword Body (no slot), which gains +1 sword at overheal thresholds (1, 40, 80, 160, 320, 480, 640, 800, 960, 1120, 1280, 1440; max 12 swords).
- **Planner modelling:** target `maxWeaponSlots`, type `note`, value `1`, unit `starting weapon slot (Sword Brothers); hidden Ruler Sword Body takes none`; condition: Ruler Sword selected; start of run; automatic: true
- **Wiki quote:** > Its starting weapons are the Sword Brothers and a unique hidden weapon, Ruler Sword Body. ... Ruler Sword will add 1 sword to its hidden weapon at specific overhealing thresholds.
- **Sources:** https://vampire.survivors.wiki/w/Ruler_Sword

### `weapon-merchant-no-sale-at-cap` — Merchant (weapon sales)

- **Topic:** weapon-slots · **Applies to:** global · **Modelled now:** no · **Confidence:** high
- **Effect:** The Merchant cannot sell weapons when the player's weapon slots are full; bought rare weapons last for the current game only. So the Merchant is NOT a way to exceed the weapon cap (unlike Candybox/Arma Dio).
- **Planner modelling:** target `info`, type `note`, value `0`, unit `weapons beyond cap (none via Merchant)`; condition: Merchant shop open; player has free weapon slot required; automatic: true
- **Wiki quote:** > The player is unable to purchase weapons if the player's weapon slots are full already. ... All rare weapons (Bone, Cherry Bomb, Carrello, Celestial Dusting, La Robba) bought lasts for the current game and cannot be bought if the max weapon limit is already reached.
- **Sources:** https://vampire.survivors.wiki/w/Merchant

## D. Hidden / extra weapons by character

Merged from the official `Hidden weapons` page (Cargo `CharacterSearch|hidden weapon=true`, 24 rows incl. skin variants) plus every character page whose text/infobox says "hidden" weapon/attack. `items` uses planner dataset ids; weapons missing from our dataset are named in notes. None of these occupy weapon slots (starting weapons listed alongside hidden ones do).

| Character | Planner id | Items (planner ids) | Automatic | Notes | Sources |
|---|---|---|---|---|---|
| Cosmo Pavone | cosmo | bird1, bird2 | yes | No regular starting weapon. Starts with hidden Peachone + Ebony Wings (no weapon slots); actual Peachone/Ebony Wings can still be taken from level-ups (result: two of each). Hidden birds upgrade every 5 levels from level 10 to 40 (both reach level 8); cannot be united into Vandalier; cannot Limit Break. Gemini (I) only grants one of each counterpart weapon. | https://vampire.survivors.wiki/w/Cosmo_Pavone, https://vampire.survivors.wiki/w/Hidden_weapons |
| She-Moon Eeta (Reborn skin) | shemoon | pinion_ | yes | Only the Reborn She-Moon skin/character form (unlocked by completing the 'To End an Ice Age' Adventure) has this hidden weapon; also starts with level-5 Wings (passive) and +7 Revivals, +100% Luck. Base She-Moon has no hidden weapon. | https://vampire.survivors.wiki/w/She-Moon_Eeta, https://vampire.survivors.wiki/w/Hidden_weapons |
| Scorej-Oni | scorej | lightning | yes | No starting weapon. Starts with 1 hidden Lightning Ring and gains +1 every 8 levels up to 6 at level 40, without taking weapon slots; actual Lightning Ring can still be obtained from level-ups (total 7). Hidden rings upgrade every 12 levels (7 times, up to level 124) and also fire whenever the character takes damage; no Limit Break. | https://vampire.survivors.wiki/w/Scorej-Oni, https://vampire.survivors.wiki/w/Hidden_weapons |
| Baron Husker | baronhusker | pako, bird2 | yes | Starts with no regular weapon. Skin variants: Default has hidden Ebony Wings + Pako Battiliar; 'Ebony' skin only hidden Ebony Wings; 'Pako' skin only hidden Pako Battiliar. Reskinned as Baron Husker; do not take weapon slots. | https://vampire.survivors.wiki/w/Baron_Husker, https://vampire.survivors.wiki/w/Hidden_weapons |
| Megalo Menya Moonspell | megamenya | bocce | yes | No regular starting weapon. Starts with hidden 108 Bocce without taking a weapon slot; actual 108 Bocce can still be offered from level-ups. Upgraded every 10 levels from level 20 to 80 (max level 8). Cannot be damaged; disappears at stage time limit. | https://vampire.survivors.wiki/w/Megalo_Menya_Moonspell, https://vampire.survivors.wiki/w/Hidden_weapons |
| Gekkojin | gekkojin | — | yes | Starts with hidden Water Veil (weapon NOT present in planner dataset - add if hidden weapons are to be shown); also starts with Pearl magatama gift (no passive slot). Starting weapon is skin-dependent: LunarMight, LunarBight or LunarSight (normal slot). Cannot be damaged; run ends at time limit even in Endless. | https://vampire.survivors.wiki/w/Gekkojin, https://vampire.survivors.wiki/w/Hidden_weapons |
| In' Kujata | inkujata | eskizzibur | yes | No regular weapon: starts with a hidden modified Eskizzibur (in dataset as eskizzibur) that cannot attack normally, can retaliate, and does a ground-slam combo finisher each walk cycle. Hidden weapon; no weapon slot. Cannot evolve into Legionnaire. | https://vampire.survivors.wiki/w/In'_Kujata, https://vampire.survivors.wiki/w/Hidden_weapons |
| Megalo Impostor Rina | megaimpostor | tongue | yes | No regular starting weapon. Hidden Sharp Tongue; gains another hidden Sharp Tongue every 6 levels up to 6 total; hidden tongues upgrade with level-ups. No weapon slots. | https://vampire.survivors.wiki/w/Megalo_Impostor_Rina, https://vampire.survivors.wiki/w/Hidden_weapons |
| Ferryman | ferryman | — | yes | No starting weapon. Starts with hidden Acquazzone (weapon NOT present in planner dataset); covers/damages bottom of screen; no weapon slot. | https://vampire.survivors.wiki/w/Ferryman, https://vampire.survivors.wiki/w/Hidden_weapons |
| Soleil Belmont | soleil | jetblackwhip, vibhutiwhip, vanitaswhip | yes | Starts with THREE regular weapons (Jet Black Whip, Vibhuti Whip, Vanitas Whip - occupying 3 weapon slots at start) AND a hidden copy of each (the hidden copies take no slots; on taking damage, hidden whips retaliate up to every 4s, min 0.5s). Best Beginning (X) user per wiki. | https://vampire.survivors.wiki/w/Soleil_Belmont, https://vampire.survivors.wiki/w/Hidden_weapons |
| Carmilla | carmilla | dominushatred | yes | No regular starting weapon. Starts with hidden Dominus Hatred (no slot). | https://vampire.survivors.wiki/w/Carmilla, https://vampire.survivors.wiki/w/Hidden_weapons |
| Ruler Sword | rulersword | swordbrothers | yes | Starting weapons are Sword Brothers (normal weapon, takes 1 slot) plus a unique hidden weapon Ruler Sword Body (NOT in planner dataset) which takes no slot. Hidden body gains +1 sword at overheal thresholds 1, 40, 80, 160, 320, 480, 640, 800, 960, 1120, 1280, 1440 (max 12 swords). | https://vampire.survivors.wiki/w/Ruler_Sword, https://vampire.survivors.wiki/w/Hidden_weapons |
| Astarte | astarte | starflail | yes | No regular starting weapon shown for her; starts with hidden Star Flail (no slot), upgraded every 7 levels starting at level 7 to level 49 (max level 8). Can turn defeated enemies into followers. | https://vampire.survivors.wiki/w/Astarte, https://vampire.survivors.wiki/w/Hidden_weapons |
| Witch Actrise | witchactrise | runetracer | yes | Starting weapon is Gemma Torpor; also hidden Runetracer (no slot) that gains +1 Base Damage each level and uses unique crystal visuals. | https://vampire.survivors.wiki/w/Witch_Actrise, https://vampire.survivors.wiki/w/Hidden_weapons |
| Atlantis Shrine Wizard | atlantisshrinewizard | — | yes | Starting weapons are Hydro Storm (normal slot) and hidden Acquazzone (NOT in planner dataset; no slot). Overhealing +32 triggers all equipped Coat of Arms weapons and raises the hidden Acquazzone (capped at 50% screen height). | https://vampire.survivors.wiki/w/Atlantis_Shrine_Wizard, https://vampire.survivors.wiki/w/Hidden_weapons |
| Malphas | malphas | knife_, tenebristonitrus | yes | No regular starting weapon. Starts with hidden Tenebris Tonitrus and a weaker reskinned Thousand Edge (black feathers) as hidden weapons; both grow stronger with each level; no slots. | https://vampire.survivors.wiki/w/Malphas, https://vampire.survivors.wiki/w/Hidden_weapons |
| Megalo Death | megalodeath | — | yes | Permanent transformation of Death at level 80. Starting weapon is Death Spiral or Ebony Diabologue; gains hidden Death Hand (NOT in planner dataset) - two giant skeletal hands dealing 65 base damage; no slot. | https://vampire.survivors.wiki/w/Megalo_Death, https://vampire.survivors.wiki/w/Hidden_weapons |
| Megalo Dracula | megalodracula | — | yes | Permanent transformation of Vlad Tepes Dracula at level 80. Gains hidden Hand of Vlad (NOT in planner dataset; two giant claws); no slot. Can also start with 3 Dominus weapons at once or Wine Glass/Ebony Diabologue as normal starting weapons. | https://vampire.survivors.wiki/w/Megalo_Dracula, https://vampire.survivors.wiki/w/Hidden_weapons |
| Macha Alter Ego | machaae | ringsofcalamity | yes | Starting weapon Khukuri (normal slot) + hidden Rings of Calamity (no slot). Also +50 enemy spawn quantity (Charm) and triggers Showstopper at critical health. | https://vampire.survivors.wiki/w/Macha_Alter_Ego, https://vampire.survivors.wiki/w/Hidden_weapons |
| Torino | torino | — | yes | Starts with a hidden weapon akin to Eskizzibur (NOT the actual Eskizzibur item; not in dataset as an item). Cannot evolve into Legionnaire; only does retaliatory damage. Not listed on the official Hidden weapons table. | https://vampire.survivors.wiki/w/Torino |
| Syuuto Moonspell | syuuto | muramasa | yes | Starting weapon is Summon Night (dataset id 'night'); ALSO starts with hidden Night Sword (dataset id muramasa) that only retaliates and takes no weapon slots; the weapon version can still be offered. Hidden Night Sword upgrades every 10 levels from level 20 to 80 (max 8). Not in official Hidden weapons table but infobox has hidden weapon = Night Sword. | https://vampire.survivors.wiki/w/Syuuto_Moonspell |
| Megalo Miang Moonspell | megalomiangmoonspell | argentflow | yes | Her starting weapon IS a hidden Argent Flow (no weapon slot). Max Health equals Current Health. | https://vampire.survivors.wiki/w/Megalo_Miang_Moonspell |
| Spiritosa | spiritosa | bolle | yes | Starting weapon is a hidden Mille Bolle Blu (no slot); gains another hidden Mille Bolle Blu every 8 levels up to 6 total, upgraded every 12 levels (max level 8 each). Overheal +16 summons followers (max 30). | https://vampire.survivors.wiki/w/Spiritosa |
| Leon Belmont | leon | svarogstatue | yes | Receives a hidden Svarog Statue at level 5 (no weapon slot), leveling up whenever Leon's level reaches a multiple of 10. Starting weapon Alchemy Whip (or Morning Star skin). | https://vampire.survivors.wiki/w/Leon_Belmont |
| Galamoth | galamoth | lightning | yes | Same hidden Lightning Ring passive as Scorej-Oni: starts with 1 and gains +1 every 8 levels up to 6 at level 40, without taking weapon slots; actual Lightning Ring still obtainable (7 total); upgrades every 12 levels up to level 124; also fires when taking damage. (Starting weapon per infobox: Tenebris Tonitrus; dataset currently lists powerofsire.) | https://vampire.survivors.wiki/w/Galamoth |
| Axe Armor | axearmor | axe | yes | Starting weapon Axe (normal slot) and gains an additional hidden Axe every 10 levels up to a max of 6 (no slots). | https://vampire.survivors.wiki/w/Axe_Armor |
| Master Librarian | librarian | poweroflire | yes | Starting weapon Rapidus Fio; starts with hidden Power of Lire (no slot). Wiki notes this hidden Power of Lire differs from the Soul Steal + Vicious Hunger union Power of Lire (hidden variant is unobtainable as a union check). Also starts with built-in Mad Groove (VIII). | https://vampire.survivors.wiki/w/Master_Librarian |
| Soma Cruz | somacruz | soulsteal | yes | Once per life, upon receiving fatal damage, triggers a hidden Soul Steal (no slot; doesn't consume a weapon slot). Starting weapon Hand Grenade (or Candybox skin). | https://vampire.survivors.wiki/w/Soma_Cruz |
| Alucard | alucard | soulsteal, dominusanger, summonspirit, swordbrothers | yes | Hidden weapons triggered conditionally, none taking slots: Charge while standing still 30s -> Soul Steal; on levelling up -> Dominus Anger (infobox description calls it 'Dark Inferno', which is not in the dataset; Passive bonuses section says Dominus Anger); healing/overhealing by +8 -> Summon Spirit; HP at 20% max (critical) -> Sword Brothers (once until fully healed; fatal hit does not trigger). Starting weapon Alucart Sworb (or Candybox skin). | https://vampire.survivors.wiki/w/Alucard, https://vampire.survivors.wiki/w/Hidden_weapons |
| Genya Arikado | genyaarikado | soulsteal, dominusanger, summonspirit, swordbrothers | yes | Barring starting weapons, functionally identical to Alucard, including the same hidden weapons (Soul Steal, Dominus Anger, Summon Spirit, Sword Brothers) and health-drain immunity. Starting weapon Pocket Knife. | https://vampire.survivors.wiki/w/Genya_Arikado, https://vampire.survivors.wiki/w/Hidden_weapons |
| Dmitri Blinov (Dmitrii Blinov) | dmitri5 | — | yes | Gets a hidden copy of the latest weapon or evolution he received (dynamic; not a fixed item list). If given Game Killer (0) at the start, the hidden copy is of that instead of his starting weapon. Hidden copy takes no weapon slot. Starting weapon Ebony Diabologue. | https://vampire.survivors.wiki/w/Dmitri_Blinov |
| Je-Ne-Viv | jeneviv | insatiable | yes | Starts with hidden Insatiable aura without taking a weapon slot. Not in official Hidden weapons table, but described as hidden in Tips. Also spawns SpellString/SpellStream/SpellStrike as stage items at levels 10/20/30 (see weapon-je-ne-viv rule). | https://vampire.survivors.wiki/w/Je-Ne-Viv |
| Para Kooleo | parakooleo | — | conditional | Whenever Para Kooleo evolves a weapon, his hidden Acquazzone (NOT in planner dataset) triggers for 7 seconds; base damage 60, Amount 12; each trigger adds +6 base damage. No slot. | https://vampire.survivors.wiki/w/Para_Kooleo |
| Santa Ladonna | santa | water_, bible_, cross_ | conditional | Hidden evolved weapons (hidden evolutions, not in official Hidden weapons table): if Santa Water, King Bible and Cross are in inventory all level 8+, on next level-up all three disappear and she gains hidden La Borra, Unholy Vespers and Heaven Sword (no slots, frees 3 weapon slots). Fails if any was evolved first. | https://vampire.survivors.wiki/w/Santa_Ladonna |
| Morris Baldwin | morrisbaldwin | kaiserknuckle, lapistetepisto, bracelet, bracelet_, bracelet__ | conditional | On taking damage, fires Kaiser Knuckle, Lapiste Tepisto, and Bracelet/Bi-Bracelet/Tri-Bracelet regardless of their cooldown. Wiki does not call these hidden weapons nor state slot occupancy; recorded as on-damage extra weapons not requiring the items to be equipped. | https://vampire.survivors.wiki/w/Morris_Baldwin |

## E. Characters that modify slots / limits (quick lookup)

| Character (planner id) | What changes | Rules |
|---|---|---|
| Annette (`annette`) | When entering a stage as Annette, all four clockwork weapons (Endo Gears N, Myo Lift W, Peri Pendulum E, Epi Head S) spawn nearby as stage items; her chosen starting weapon does not affect which spawn, so she effectively gets a free level-up for the chosen weapon plus 4 pickup weapons beyond the slot limit if taken while full. | `weapon-annette` |
| Avatar Infernas (`avatar`) | Starts with built-in XIX - Heart of Fire (does not take an Arcana pick/slot and stays active even if Arcanas are disabled). | `arcana-builtin-avatar` |
| Barlowe (`barlowe`) | Up until level 11, Barlowe receives Ebony Diabologue as a guaranteed 4th level-up option (can appear even if sealed). Wiki does not state this bypasses the weapon-slot cap. | `weapon-barlowe-ebony-diabologue-4th-option` |
| Blackmore (`blackmore`) | Starts with built-in Chaos in the Dark Night (V) (does not take an Arcana slot). The page also says he is 'able to gain up to five Arcana' - the wiki does not explain a separate mechanism. | `arcana-blackmore` |
| Brauner (`brauner`) | Starts with built-in XXI - Blood Astronomia (does not take an Arcana pick/slot and stays active even if Arcanas are disabled). | `arcana-builtin-brauner` |
| Carrie Fernandez (`carriefernandez`) | Starts with built-in XI - Waltz of Pearls (does not take an Arcana pick/slot and stays active even if Arcanas are disabled). | `arcana-builtin-carriefernandez` |
| Celia Fortner (`celia5`) | Starts with both Luminatio and Umbra as starting weapons (2 weapon slots used). | `weapon-celia-starting-two` |
| Chaos (`chaos5`) | Starts with every regular Arcana (0-21) except Game Killer (0) and no Darkanas. These built-in Arcanas do not increase the Arcana cap, so Chaos normally cannot get Arcana chests; it still gets its one starting Arcana pick (and can add Darkanas via Darkasso/Bolero/Merchant etc.). | `arcana-chaos` |
| Congregation (`congregation`) | Gains +1 passive weapon slot for every +1 Revival possessed beyond the base value (0). Starts with 0 extra slots. Tirajisú gives up to +2 Revivals, the Revival PowerUp +1, Awake (IV) provides +3 Revivals, Academy Badge +2, Pearl magatama +2, etc. On using a Revival, gains Velvet Dodecahedron once per run. | `passive-congregation` |
| Cornell (`cornell5`) | Cornell can choose any Custos weapon he does not currently possess (Dextro/Sinestro/Centralis Custos) as a 4th level-up option, regardless of whether the weapon is unlocked or whether weapon slots remain; they stop being offered once evolved into Trinum Custodem. Choosing one when at 6 weapons appears to add a weapon beyond the cap. | `weapon-cornell-custos-4th-option` |
| Eleanor Uziron (`eleanor`) | At levels 10, 20 and 30, SpellStream, SpellStrike and Academy Badge spawn underneath her as stage items. The spawned weapons spawn on the ground and can be picked up even after the max weapon limit, allowing her to exceed 6 weapons (and to collect the SpellString/SpellStream/SpellStrike trio for SpellStrom without spending slots). Academy Badge is also a passive stage pickup. | `weapon-eleanor-uziron` |
| Engineer Gino (`engineer`) | Chooses an extra passive item at levels 2, 12 and 22. If already full on passives when reaching those levels, the extra passive is added anyway, so Engineer can go up to 9 passive items (6 + 3). | `passive-engineer-gino` |
| Fake Trio (`faketrio`) | Built-in Arcana depends on which trio member is chosen as main via skin selection: Fake Trevor starts with Beginning (X); Fake Sypha starts with Jail of Crystal (XIV). Fake Grant has no built-in Arcana. | `arcana-builtin-faketrio` |
| Fleaman (`fleaman`) | Starts with built-in 0 - Game Killer (does not take an Arcana pick/slot and stays active even if Arcanas are disabled). | `arcana-builtin-fleaman` |
| Graham Jones (`graham5`) | Starts with built-in XIII - Wicked Season (does not take an Arcana pick/slot and stays active even if Arcanas are disabled). | `arcana-builtin-graham5` |
| Hector (`hector5`) | Offered Familiar Forge every 7 levels as a 4th level-up option up to 16 times, regardless of weapon slot caps (stops once no valid weapon/passive choices remain). Each Forge summons a Familiar that has its own weapons and doesn't consume player slots. Also gains a hidden Familiar every 10 levels up to level 40 (max 4). | `weapon-hector-familiar-forge` |
| Hugh Baldwin (`hughbaldwin`) | Hugh may get Coat of Arms as a 4th level-up option multiple times until level 15 (including on reaching 15). Wiki does not state whether this ignores the weapon-slot cap. | `weapon-hugh-coat-of-arms-4th-option` |
| Je-Ne-Viv (`jeneviv`) | Starts with Insatiable without taking up any weapon slot (hidden aura). At levels 10, 20 and 30, SpellString, SpellStream and SpellStrike spawn underneath it as pickable items; if the player fills all 6 slots before picking them up, Je-Ne-Viv can hold 9 weapons (7 after they fuse into SpellStrom) instead of 6. | `weapon-je-ne-viv` |
| Julia Laforeze (`julia5`) | Starts with built-in VI - Sarabande of Healing (does not take an Arcana pick/slot and stays active even if Arcanas are disabled). | `arcana-builtin-julia5` |
| Julius Belmont (`julius`) | Starts with built-in XIX - Heart of Fire (does not take an Arcana pick/slot and stays active even if Arcanas are disabled). | `arcana-builtin-julius` |
| Juste Belmont (`juste`) | Until level 7, Juste is offered Belnades' Spellbook as a 4th level-up choice regardless of banish/seal or being at the maximum number of weapons. Picking it lets him choose a spell from the spellbook (extra weapon access beyond the cap). | `weapon-juste-spellbook-4th-option` |
| Kermet (`kermet`) | Starts with built-in XVII - Lost & Found Painting (does not take an Arcana pick/slot and stays active even if Arcanas are disabled). | `arcana-builtin-kermet` |
| Lisa (`lisa5`) | Starts with built-in XX - Silent Old Sanctuary (does not take an Arcana pick/slot and stays active even if Arcanas are disabled). | `arcana-builtin-lisa5` |
| Lisa (note) (`lisa5`) | Lisa starts with Silent Old Sanctuary (XX) built-in and her starting weapon is Luminatio; her page recommends against lowering weapon slots below 2 because Universitas needs both Vol Luminatio and Vol Umbra (one can come from Candybox/Super Candybox II Turbo). No extra slot rule. | `extra-lisa-faq` |
| Master Librarian (`librarian`) | Starts with built-in VIII - Mad Groove (does not take an Arcana pick/slot and stays active even if Arcanas are disabled). | `arcana-builtin-librarian` |
| Megalo Dracula (`megalodracula`) | Can start with Wine Glass or Ebony Diabologue, or (if Dominus Agony has been unlocked) with Dominus Agony, Dominus Anger and Dominus Hatred all at once (3 weapon slots). Also has hidden Hand of Vlad (no slot). Transformation of Vlad Tepes Dracula at level 80. | `weapon-megalo-dracula-start` |
| Mina Hakuba (`minahakuba`) | Starts with built-in II - Twilight Requiem (does not take an Arcana pick/slot and stays active even if Arcanas are disabled). | `arcana-builtin-minahakuba` |
| Nameless Fool (`namelessfool`) | On Last Breath, loses half Max Health and gains a random Darkana (up to 3 total). Normally only triggers while the player has fewer Arcanas than the normal cap (3, excluding Merchant and Moonlight Bolero as those add to the limit when obtained); spending a Revival or acquiring/leveling Velvet Dodecahedron allows a Darkana regardless of that condition. | `arcana-nameless-fool` |
| Nathan Graves (`nathan5`) | Starts with built-in Awake (IV) (does not consume a pick) and receives an extra Arcana selection (same as the start-of-run choice) at 7:00 and 14:00. Total 6 Arcana in a normal run (3 base picks + 2 extra selections + built-in Awake), 7 in Inverse Mode (Merchant Arcana). This holds with Arcanas enabled. | `arcana-nathan-graves` |
| Perkeo (`perkeo`) | Perkeo has 100 passive slots (can carry every passive weapon). His increased passive slots ignore the co-op/Party Mode per-player slot reduction. | `passive-perkeo-100` |
| Queen Sigma (`sigma`) | Can choose an Arcana from the full unlocked list at levels 1, 2, 3, 77 and 108 (5 level-based picks; level 1 is her start pick). Arcana Chests that would normally contain Arcanas are replaced with regular chests once she has 3+ Arcanas, so she normally ends with 5 Arcanas (6 in Inverse with the Merchant Arcana). | `arcana-queen-sigma` |
| Reinhardt Schneider (`reinhardt`) | Starts with built-in XVI - Slash (does not take an Arcana pick/slot and stays active even if Arcanas are disabled). | `arcana-builtin-reinhardt` |
| Richter Belmont (`richterb`) | Starts with built-in IX - Divine Bloodline (does not take an Arcana pick/slot and stays active even if Arcanas are disabled). | `arcana-builtin-richterb` |
| Rinaldo Gandolfi (`rinaldogandolfi`) | Starts with built-in I - Gemini (does not take an Arcana pick/slot and stays active even if Arcanas are disabled). | `arcana-builtin-rinaldogandolfi` |
| Ruler Sword (`rulersword`) | Starts with Sword Brothers as a normal starting weapon (1 slot) plus a unique hidden weapon Ruler Sword Body (no slot), which gains +1 sword at overheal thresholds (1, 40, 80, 160, 320, 480, 640, 800, 960, 1120, 1280, 1440; max 12 swords). | `weapon-ruler-sword-start` |
| Saint Germain (`saintgerm`) | Starts with built-in XII - Out of Bounds (does not take an Arcana pick/slot and stays active even if Arcanas are disabled). | `arcana-builtin-saintgerm` |
| Santa Ladonna (`santa`) | Can find Arcanas in treasure chests that would normally evolve weapons. These Arcanas do not affect her maximum amount of Arcanas (i.e. extra Arcanas beyond the normal cap). She also spawns an Arma Dio at level 40 and a Candybox at level 80.; If Santa has Santa Water, King Bible and Cross in inventory all at level 8+, then on her next level-up all three disappear and she gains hidden La Borra, Unholy Vespers and Heaven Sword. This frees 3 weapon slots (the three hidden evolved weapons do not occupy slots). Will not happen if any of the three was evolved before.; Upon reaching level 40, an Arma Dio spawns underneath Santa; upon reaching level 80, a Candybox spawns underneath her. (Arma Dio = extra passive; Candybox = extra weapon pick.) | `arcana-santa-ladonna-chest-arcanas`, `weapon-santa-hidden-evolutions`, `extra-santa-ladonna-spawns` |
| Sargon (`sargon`) | Upon starting a run, Sargon summons the other two of FireFall, FireBall and FireWall, so he starts with all 3 fire weapons (occupying 3 weapon slots at start). | `weapon-sargon-starting-three` |
| Secretino Dagsson (`secretinodagsson`) | Always able to rarely find Survarots from Light Sources and starts each run with a Survarot draft; Survarot multiplier scales with Golden Eggs held (log10). This means a Survarot-enabled-like effect even without the Power Creep toggle (but only for him). | `mode-secretino-dagsson-survarots` |
| Soleil Belmont (`soleil`) | Starts with three weapons: Jet Black Whip, Vibhuti Whip and Vanitas Whip (3 weapon slots used), plus a hidden copy of each that does not take slots. | `weapon-soleil-starting-three` |
| Succubus (`succubus`) | Starts with built-in XVIII - Boogaloo of Illusions (does not take an Arcana pick/slot and stays active even if Arcanas are disabled). | `arcana-builtin-succubus` |
| Sypha Belnades (`syphabelnades`) | Starts with built-in XIV - Jail of Crystal (does not take an Arcana pick/slot and stays active even if Arcanas are disabled). | `arcana-builtin-syphabelnades` |
| Trevor Belmont (`trevorb`) | Starts with built-in X - Beginning (does not take an Arcana pick/slot and stays active even if Arcanas are disabled). | `arcana-builtin-trevorb` |
| Vincent (`vincent5`) | Starts with built-in XV - Disco of Gold (does not take an Arcana pick/slot and stays active even if Arcanas are disabled). | `arcana-builtin-vincent5` |
| Yoko Belnades (`yokobelnades`) | Starts with built-in III - Tragic Princess (does not take an Arcana pick/slot and stays active even if Arcanas are disabled). | `arcana-builtin-yokobelnades` |
| Young Maria Renard (`youngmariarenard`) | Has a fixed 4th level-up option in order regardless of whether a weapon slot is available: Peachone, then Ebony Wings, then Familiar Forge (can collect up to 30 Familiar Forges including the starting one). Peachone/Ebony Wings can therefore be gained beyond the 6-weapon cap; Familiar Forges summon Familiars (own weapons, no player slots). | `weapon-young-maria-4th-option` |
| Zi'Appunta Belpaese (`ziappuntabelpaese`) | Special light sources can spawn while moving and have a Luck-based chance to drop Treasure Chests and Golden Treasure Chests. Golden Treasure Chests only contain weapons the player does not already have, and cause them to appear as stage items in a circle around the chest instead of equipping automatically in weapon slots - so they can be picked up beyond the 6-weapon cap, in principle every weapon in the game. She also destroys light sources on contact. | `weapon-zi-appunta` |

## F. Extra items / pickups / gifts (Hail from the Future, Arma Dio spawns, Survarot morphs, etc.)

### `extra-hail-from-the-future` — X - Hail from the Future (darkana10) (`darkana10`)

- **Topic:** extra-items · **Applies to:** arcana · **Modelled now:** no · **Confidence:** high
- **Effect:** Every level-up drops one (up to 5 based on level/Amount) item from a pickup list that includes Candybox and Arma Dio; a single drop also occurs when the Darkana is first picked up. Maximum of 7 Candyboxes and 7 Arma Dios generated per run (base 2.5% chance each, divided by number already spawned, Luck affected).
- **Planner modelling:** target `extraPickups`, type `add`, value `7`, unit `Candybox and Arma Dio each (max 7 per run; random per level-up)`; condition: Darkana X selected; level-up drops; chance-based, up to 5 drops per level; maximum 7 Candyboxes and 7 Arma Dios per run; automatic: false
- **Wiki quote:** > A maximum of seven Candyboxes and Arma Dios can be generated by Hail from the Future (X) in a single run. The base chances of a Candybox and Arma Dio are 2.5% each.
- **Notes / recommendation:** Up to 7 Candyboxes = each can pick a base weapon (extra beyond 6) and each can become a Super Candybox II Turbo; up to 7 Arma Dios = each grants an extra passive beyond 6. High-value modelling target.
- **Sources:** https://vampire.survivors.wiki/w/Hail_from_the_Future_(X), https://vampire.survivors.wiki/w/Candybox, https://vampire.survivors.wiki/w/Arma_Dio

### `extra-santa-ladonna-spawns` — Santa Ladonna (`santa`)

- **Topic:** extra-items · **Applies to:** character · **Modelled now:** no · **Confidence:** high
- **Effect:** Upon reaching level 40, an Arma Dio spawns underneath Santa; upon reaching level 80, a Candybox spawns underneath her. (Arma Dio = extra passive; Candybox = extra weapon pick.)
- **Planner modelling:** target `extraPickups`, type `add`, value `2`, unit `1 Arma Dio at level 40 + 1 Candybox at level 80`; condition: Santa Ladonna selected; reach levels 40 and 80; must pick up the spawned items; automatic: true
- **Wiki quote:** > Upon reaching level 40 and 80, Arma Dio and Candybox will spawn underneath her respectively.
- **Sources:** https://vampire.survivors.wiki/w/Santa_Ladonna

### `extra-arma-dio-stage-spawns` — Arma Dio fixed stage spawns

- **Topic:** extra-items · **Applies to:** global · **Modelled now:** no · **Confidence:** medium
- **Effect:** Arma Dio can also be found as pre-placed stage items: 3x on Neo Galuga, 4 on Ode to Castlevania, 1 on Mazerella, 1 on Red Moon Manor, and via Laborratory levers; also any stage with Arma Dio stage items and unlocked via 'apritisedano' spell. The Arma Dio page tips list Laborratory, Neo Galuga (3), Ode to Castlevania (4), Santa Ladonna lvl 40.
- **Planner modelling:** target `extraPickups`, type `add`, value `4`, unit `Arma Dio stage pickups (stage-dependent: up to 4 on Ode to Castlevania, 3 Neo Galuga, 1 Mazerella, 1 Red Moon Manor, 1 Laborratory)`; condition: Stage-specific placed item; unlocked in Collection once collected; automatic: false
- **Wiki quote:** > There are many ways to unlock Arma Dio: In Laborratory, entering enough rooms to the north and hitting enough levers to spawn it. Find any of the three in Neo Galuga shown on the map. Find any of the four in Ode to Castlevania shown on the map. When playing as Santa Ladonna, an Arma Dio spawns once she reaches level 40.
- **Notes / recommendation:** Per-stage counts cross-checked with stage pages: Neo Galuga '3x Arma Dio', Mazerella and Red Moon Manor each list Arma Dio, Ode to Castlevania count from Arma Dio page. Planner stage pickups may already include some.
- **Sources:** https://vampire.survivors.wiki/w/Arma_Dio, https://vampire.survivors.wiki/w/Neo_Galuga, https://vampire.survivors.wiki/w/Mazerella, https://vampire.survivors.wiki/w/Red_Moon_Manor, https://vampire.survivors.wiki/w/Laborratory

### `extra-survarot-morph-cards` — Survarot GALActic skills: free morph weapons at level 80

- **Topic:** extra-items · **Applies to:** pickup · **Modelled now:** no · **Confidence:** medium
- **Effect:** GALActic skills of four Survarot cards grant morph weapons after reaching level 80: Mortaccio card -> Anima of Mortaccio; Yatta Cavallo card -> Yatta Daikarin; Bianca Ramba card -> Carrozza!; O'Sole Meeo card -> Profusione D'Amore. These are extra weapon/morph effects (occupancy and slot rules unstated).
- **Planner modelling:** target `freeItems`, type `add`, value `1`, unit `morph weapon granted at level 80 by the specific GALActic Survarot card`; condition: Survarots enabled; card drafted with GALActic edition; reach level 80; automatic: false
- **Wiki quote:** > Gain Anima of Mortaccio after 80 levels. / Gain Yatta Daikarin after 80 levels. / Gain Carrozza! after 80 levels. / Gain Profusione D'Amore after 80 levels.
- **Notes / recommendation:** Not central to slot limits; uncertain whether morph replaces starting weapon or adds an extra attack. Recorded because it is an item-granting Survarot effect.
- **Sources:** https://vampire.survivors.wiki/w/Survarot

### `extra-victorian-horror-insatiable` — XVIII - Victorian Horror (darkana18) (`darkana18`)

- **Topic:** extra-items · **Applies to:** arcana · **Modelled now:** no · **Confidence:** medium
- **Effect:** While active, grants the player Insatiable, a black skull-shaped forcefield around the character dealing damage (multiplied by Greed and Might; scales with Amount/Area). It behaves like Je-Ne-Viv's hidden Insatiable aura (no weapon slot is mentioned/needed).
- **Planner modelling:** target `freeItems`, type `note`, value `1`, unit `hidden Insatiable aura granted (not an inventory weapon)`; condition: Darkana XVIII selected (unlocked by surviving 30:00 in Inverse Green Acres with no active weapons); automatic: true
- **Wiki quote:** > While Victorian Horror (XVIII) is active, it grants the player Insatiable, a black, skull-shaped forcefield around the character that deals 10 base damage.
- **Notes / recommendation:** Page does not state a slot cost; it is not added to the inventory as a normal weapon.
- **Sources:** https://vampire.survivors.wiki/w/Victorian_Horror_(XVIII)

### `extra-random-events-candybox` — Random Events: 'Candybox' event

- **Topic:** extra-items · **Applies to:** mode · **Modelled now:** no · **Confidence:** medium
- **Effect:** Random Events can roll 'Candybox': puts a Candybox on the floor near the player, enabling them to add any weapon they want to their inventory. Candybox page says Random Events can supply unlimited Candyboxes over a run.
- **Planner modelling:** target `extraPickups`, type `add`, value `1`, unit `Candybox from Candybox event (random; unlimited over run)`; condition: Random Events enabled; 'Candybox' event rolled (random); automatic: false
- **Wiki quote:** > Candybox: Puts a Candybox on the floor near the player, enabling them to add any weapon they want to their inventory.
- **Sources:** https://vampire.survivors.wiki/w/Random_Events, https://vampire.survivors.wiki/w/Candybox

### `extra-friendship-amulet` — Friendship Amulet (co-op level-up item)

- **Topic:** extra-items · **Applies to:** mode · **Modelled now:** no · **Confidence:** medium
- **Effect:** In co-op, the Friendship Amulet can rarely appear in Level Ups, granting +1 level to a random equipped weapon for every player. It is an extra level-up option rather than a slot change.
- **Planner modelling:** target `info`, type `note`, value `0`, unit `extra weapon level for every player (rare co-op level-up option)`; condition: Co-op mode; randomly offered in level-ups; automatic: false
- **Wiki quote:** > The Friendship Amulet can rarely appear in Level Ups in co-op, granting +1 level to a random equipped weapon for every player.
- **Sources:** https://vampire.survivors.wiki/w/Co-op_mode, https://vampire.survivors.wiki/w/Friendship_Amulet

### `extra-lisa-faq` — Lisa (note) (`lisa5`)

- **Topic:** extra-items · **Applies to:** character · **Modelled now:** no · **Confidence:** high
- **Effect:** Lisa starts with Silent Old Sanctuary (XX) built-in and her starting weapon is Luminatio; her page recommends against lowering weapon slots below 2 because Universitas needs both Vol Luminatio and Vol Umbra (one can come from Candybox/Super Candybox II Turbo). No extra slot rule.
- **Planner modelling:** target `info`, type `note`, value `0`, unit `none`; condition: Lisa selected; automatic: true
- **Wiki quote:** > Even though she starts with Silent Old Sanctuary, which encourages limited-slot builds, it is not recommended to lower her weapon slots below 2 as she cannot build Universitas without both Vol Luminatio and Vol Umbra, although the latter can eventually be obtained from a Candybox/Super Candybox II Turbo.
- **Sources:** https://vampire.survivors.wiki/w/Lisa

## G. Modes, stage modifiers and rules that change the limits or the draft

### `arcana-toggle-disabled` — Arcanas stage modifier (toggle off)

- **Topic:** modes · **Applies to:** global · **Modelled now:** no · **Confidence:** high
- **Effect:** Arcanas can be enabled/disabled on the stage selection screen. Disabled: no starting Arcana pick, no Arcana bosses/chests; built-in character Arcana effects still work.
- **Planner modelling:** target `maxArcanas`, type `set`, value `0`, unit `picks (toggle off)`; condition: Player disables the Arcanas gameplay modifier; automatic: true
- **Wiki quote:** > Each Arcana modifies gameplay in a particular way. The player can choose to enable or disable Arcanas in the stage selection screen. ... If Arcanas are disabled, the Arcana bosses will not appear in the stage. ... these Arcana effects do not take up an Arcana slot, and they will still be present if Arcanas are disabled.
- **Sources:** https://vampire.survivors.wiki/w/Arcanas, https://vampire.survivors.wiki/w/Stages

### `arcana-coop-shared` — Co-op mode

- **Topic:** modes · **Applies to:** mode · **Modelled now:** no · **Confidence:** high
- **Effect:** Randomazzo (Arcanas) are shared by every player in co-op; Survarots are not shared.
- **Planner modelling:** target `info`, type `note`, value `None`, unit `Arcanas shared across all co-op players`; condition: Co-op mode (local or online); automatic: true
- **Wiki quote:** > Randomazzo are shared by every player, while Survarocchi are not. Only the player who obtains a Survarot will be able to use it, and only their Survarot Mult will apply to it.
- **Sources:** https://vampire.survivors.wiki/w/Co-op_mode

### `mode-inverse` — Inverse Mode

- **Topic:** modes · **Applies to:** mode · **Modelled now:** no · **Confidence:** high
- **Effect:** Inverse Mode: +200% gold, +20% Luck, enemies +200% HP and grow +5% HP/+0.5 Move Speed per minute; layout rotated 180. Merchant additionally sells an Arcana (20,000), plus Skip (100), Banish (500), Reroll (1,000) up to 20 each. Gives the normal 4th Arcana.
- **Planner modelling:** target `maxArcanas`, type `add`, value `1`, unit `Arcana from Merchant (20,000 gold)`; condition: Inverse Mode enabled (Gracia's Mirror relic from Eudaimonia Machine); 20,000 gold; automatic: false
- **Wiki quote:** > The Merchant also offers Skips, Banishes, Rerolls, and an extra Arcana in this mode.
- **Sources:** https://vampire.survivors.wiki/w/Stages, https://vampire.survivors.wiki/w/Merchant, https://vampire.survivors.wiki/w/Arcanas

### `mode-endless` — Endless Mode

- **Topic:** modes · **Applies to:** mode · **Modelled now:** no · **Confidence:** high
- **Effect:** Reapers don't spawn at time limit; waves restart in cycles with scaling enemies. Merchant reappears after each cycle, offering one additional Revival in place of Golden Egg; if Inverse Mode is also enabled, additionally offers an extra Arcana each cycle (repeatable until all unlocked Arcanas collected).
- **Planner modelling:** target `maxArcanas`, type `unlimited`, value `None`, unit `Arcana per cycle from Merchant (Inverse + Endless; until all unlocked Arcanas collected)`; condition: Endless Mode (Seventh Trumpet relic from Eudaimonia Machine) + Inverse Mode; one purchase per cycle for 20,000 gold each; automatic: false
- **Wiki quote:** > In Endless Mode, the Merchant reappears after each cycle and offers one additional Revival in place of Golden Egg. If Inverse Mode is also enabled, the Merchant additionally offers an extra Arcana.
- **Notes / recommendation:** Endless cycles also restart time-gated events (Arcana bosses, Moonlight Bolero rolls continue per minute, etc.).
- **Sources:** https://vampire.survivors.wiki/w/Stages, https://vampire.survivors.wiki/w/Arcanas

### `mode-hurry` — Hurry Mode

- **Topic:** modes · **Applies to:** mode · **Modelled now:** no · **Confidence:** high
- **Effect:** Doubles stage Clock Speed (in-game timer runs 2x faster) and grants +25% XP gain. Time-based events (including 11:00/21:00 Arcana bosses) occur at half the real-time; no slot/pickup limit changes.
- **Planner modelling:** target `info`, type `note`, value `0`, unit `slot/limit changes (none)`; condition: Hurry Mode (Sorceress' Tears relic, Gallo Tower); automatic: true
- **Wiki quote:** > Hurry Mode doubles the stage's Clock Speed and grants a +25% bonus to XP gain. ... Time-based events, such as enemy spawns, evolution chest drops, and wave events, still occur at their usual timestamps on the in-game timer, just twice as earlier.
- **Sources:** https://vampire.survivors.wiki/w/Stages

### `mode-hyper` — Hyper Mode

- **Topic:** modes · **Applies to:** mode · **Modelled now:** no · **Confidence:** high
- **Effect:** Bonuses to player/enemy Move Speed (+65-75%), projectile speed (+15-25%), gold (+50%), and stage-specific Luck/enemy bonuses. No slot or Arcana-pick limit changes.
- **Planner modelling:** target `info`, type `note`, value `0`, unit `slot/limit changes (none)`; condition: Hyper Mode unlocked per stage; automatic: true
- **Wiki quote:** > Hyper Mode adds a +65%-75% bonus to the movement speed of the character and enemies, a +15%-25% bonus to projectile speed, and a +50% bonus to gold gain. Depending on the stage, it may also grant bonuses to the player's Luck and enemy health and their minimum spawn count.
- **Sources:** https://vampire.survivors.wiki/w/Stages

### `mode-coop-weapon-slots` — Co-op mode (local or online)

- **Topic:** modes · **Applies to:** mode · **Modelled now:** no · **Confidence:** high
- **Effect:** Per-player weapon slots are reduced with player count: 2/3/4 players => 4/3/2 weapons and passives per player. Excluded slots count as empty for Silent Old Sanctuary. Perkeo's 100 passive slots ignore the passive reduction. Golden Eggs disabled; unique items only obtainable by one player.
- **Planner modelling:** target `maxWeaponSlots`, type `set`, value `4`, unit `weapon slots per player (2/3/4 players => 4/3/2)`; condition: Co-op mode with 2/3/4 players (local same-screen or online lobby); automatic: true
- **Wiki quote:** > Active weapon and passive item slots will be diminished as player count increases. With 2/3/4 players, each player will only have 4/3/2 weapons and passives, respectively. These diminished slots count as empty for the purposes of Silent Old Sanctuary's (XX) effects, granting boosts to Might and Cooldown. Perkeo's increased passive item slots ignore this restriction, allowing him (and by proxy the rest of the players) to get every available passive item.
- **Notes / recommendation:** Set value shown is for 2 players; 3 players => 3, 4 players => 2. Model as a player-count input.
- **Sources:** https://vampire.survivors.wiki/w/Co-op_mode

### `mode-coop-passive-slots` — Co-op mode (local or online)

- **Topic:** modes · **Applies to:** mode · **Modelled now:** no · **Confidence:** high
- **Effect:** Per-player passive slots are reduced with player count: 2/3/4 players => 4/3/2 (same reduction as weapons). Perkeo ignores this and keeps 100 passive slots, allowing the party to access every passive item.
- **Planner modelling:** target `maxPassiveSlots`, type `set`, value `4`, unit `passive slots per player (2/3/4 players => 4/3/2)`; condition: Co-op mode with 2/3/4 players; automatic: true
- **Wiki quote:** > Active weapon and passive item slots will be diminished as player count increases. With 2/3/4 players, each player will only have 4/3/2 weapons and passives, respectively. ... Perkeo's increased passive item slots ignore this restriction
- **Sources:** https://vampire.survivors.wiki/w/Co-op_mode

### `mode-coop-share-passives` — Co-op mode: 'Share Passives' option

- **Topic:** modes · **Applies to:** mode · **Modelled now:** no · **Confidence:** high
- **Effect:** If the host enables 'Share Passives' on Stage Selection, all passive weapons' stats are shared with the whole party and players can evolve their weapons using other players' items. Does not add slots; it shares passives for stats/evolution. Also, active weapons evolve regardless of which player holds the passive when Share Passives is on.
- **Planner modelling:** target `info`, type `note`, value `0`, unit `shared passives (no extra slots)`; condition: Co-op or Party Mode; 'Share Passives' toggled on at stage selection; automatic: true
- **Wiki quote:** > As long as the host has enabled "Share Passives" on the Stage selection screen, all passive weapons will have their stats shared with the entire party, and players will be able to evolve their weapons with other players' items.
- **Sources:** https://vampire.survivors.wiki/w/Co-op_mode, https://vampire.survivors.wiki/w/Evolution, https://vampire.survivors.wiki/w/Masquerade

### `mode-party` — Party Mode (Masquerade relic)

- **Topic:** modes · **Applies to:** mode · **Modelled now:** no · **Confidence:** high
- **Effect:** Party Mode works like co-op with up to 3 CPU companions; same 4/3/2 weapon and passive slots per member for 2/3/4 total party members; Share Passives option available. Arcana (Randomazzo) are shared by every player and Survarots are not.
- **Planner modelling:** target `maxWeaponSlots`, type `set`, value `4`, unit `weapon and passive slots per member (2/3/4 total party members => 4/3/2)`; condition: Masquerade relic collected (due west of Westwoods; spell 'arefriendselectric'); Party Mode with 2/3/4 party members; automatic: true
- **Wiki quote:** > Party Mode functions similarly to co-op, with the same levelling, max weapon, and evolution/passive sharing systems. ... There is a Share Passives option on Stage Selection ... With 2 total party members, each member will have 4 Weapon and Passive Slots. With 3 total party members, each member will have 3 Weapon and Passive Slots. With 4 total party members, each member will have 2 Weapon and Passive Slots.
- **Sources:** https://vampire.survivors.wiki/w/Masquerade, https://vampire.survivors.wiki/w/Co-op_mode

### `mode-survarots-power-creep` — Power Creep / Survarot draft setting

- **Topic:** modes · **Applies to:** mode · **Modelled now:** no · **Confidence:** high
- **Effect:** Survarots are enabled before a run via the 'Power Creep' option in Character Setup after buying the Survarocchi relic (120,000 gold from Big Troubler in The Lycaeum). Survarots cannot be enabled together with Golden Eggs. Survarots drop from Light Sources (chance based on a limit starting at 1 and +1 every 5 minutes); Swordian/etc. Room 1665 disables Power Creep.
- **Planner modelling:** target `info`, type `note`, value `0`, unit `enables Survarot draft cards (random cards/editions)`; condition: Survarocchi relic owned (or spell 'survassami'); Power Creep toggled on; Golden Eggs off; automatic: false
- **Wiki quote:** > After purchasing this relic, Survarots can be enabled on character select in the "Character Setup" menu under "Power Creep." Note that Survarots cannot be enabled alongside Golden Eggs.
- **Sources:** https://vampire.survivors.wiki/w/Survarot, https://vampire.survivors.wiki/w/Survarocchi, https://vampire.survivors.wiki/w/Room_1665

### `mode-random-events` — Random Events (Randomizer modifier)

- **Topic:** modes · **Applies to:** mode · **Modelled now:** no · **Confidence:** medium
- **Effect:** Roulette at every XX:30 picks a random event (triggers at next XX:00). Known slot/item-relevant events: 'Candybox' (puts a Candybox on floor near player -> free weapon pick, unlimited over a run) and 'Free Passive' (puts a random passive item near player). Always on in Astral Stair until Trisection is collected.
- **Planner modelling:** target `extraPickups`, type `add`, value `1`, unit `Candybox or Free Passive event (one random event per minute; repeatable)`; condition: Random Events enabled (Trisection relic from Astral Stair; on by default in Astral Stair until collected); random event roll; automatic: false
- **Wiki quote:** > Candybox: Puts a Candybox on the floor near the player, enabling them to add any weapon they want to their inventory. ... Free Passive: Puts a random passive item near the player. It is currently unknown if any items are excluded.
- **Notes / recommendation:** Wiki notes exact event count is uncertain and may be incomplete.
- **Sources:** https://vampire.survivors.wiki/w/Random_Events, https://vampire.survivors.wiki/w/Candybox

### `mode-secretino-dagsson-survarots` — Secretino Dagsson (`secretinodagsson`)

- **Topic:** modes · **Applies to:** character · **Modelled now:** no · **Confidence:** medium
- **Effect:** Always able to rarely find Survarots from Light Sources and starts each run with a Survarot draft; Survarot multiplier scales with Golden Eggs held (log10). This means a Survarot-enabled-like effect even without the Power Creep toggle (but only for him).
- **Planner modelling:** target `info`, type `note`, value `0`, unit `Survarot access (per-character)`; condition: Secretino Dagsson selected; automatic: true
- **Wiki quote:** > Upon starting the run, Secretino will be granted a draft of Survarocchi, giving him a selection of various bonuses. Secretino is also always able to rarely find Survarocchi cards from Light Sources.
- **Sources:** https://vampire.survivors.wiki/w/Secretino_Dagsson, https://vampire.survivors.wiki/w/Survarot

### `mode-duo-characters` — Duo characters with independent second inventory

- **Topic:** modes · **Applies to:** global · **Modelled now:** no · **Confidence:** medium
- **Effect:** Jonathan & Charlotte, Charlotte & Jonathan, Stella & Loretta Lecarde and Loretta & Stella Lecarde are two-character duos: both characters level up and select their own Weapons and Passive Items like in multiplayer co-op. Similarly Real Trio/Fake Trio/Slogra and Gaibon followers level their own items/followers; those extra inventories are separate from the main character's 6+6 slots.
- **Planner modelling:** target `info`, type `note`, value `0`, unit `independent follower inventory (co-op-like) for duo characters`; condition: Duo character selected; follower levels and picks its own weapons/passives; automatic: true
- **Wiki quote:** > As a duo, Jonathan takes the lead followed by a computer controlled Charlotte. Both characters can Level up and select their own Weapons and Passive Items, similar to when playing in multiplayer.
- **Notes / recommendation:** Planner probably treats the follower's kit as part of the character; consider noting it has its own slots rather than adding to the main character's limits.
- **Sources:** https://vampire.survivors.wiki/w/Jonathan_&_Charlotte, https://vampire.survivors.wiki/w/Charlotte_&_Jonathan, https://vampire.survivors.wiki/w/Stella_&_Loretta_Lecarde, https://vampire.survivors.wiki/w/Loretta_&_Stella_Lecarde, https://vampire.survivors.wiki/w/Real_Trio, https://vampire.survivors.wiki/w/Fake_Trio, https://vampire.survivors.wiki/w/Slogra_and_Gaibon

## H. Appendix — weapon stage items extracted from stage pages (may be incomplete)

From parsing the wikitext "Stage items" sections of all 35 dataset stages against dataset weapon names. The wiki itself confirms: "Tiny Bridge, Astral Stair, Space 54, and The Coop are currently the only non-DLC stages to have weapons as stage items." Treat as a starting list; verify per stage before hard-coding.

- Whiteout: Glass Fandango
- Space 54: Phas3r
- Astral Stair: Phiera Der Tuphello, Eight The Sparrow
- Tiny Bridge: Vento Sacro, Lightning Ring
- The Coop: Fire Wand
- Westwoods: Magi-Stone, Gatti Amari
- Mazerella: Axe, Knife, Clock Lancet, Laurel, Carréllo
- Mt.Moonspell: Night Sword
- Abyss Foscari: Prismatic Missile, Shadow Servant
- Polus Replica: Lifesign Scan
- Laborratory: Cross, King Bible, Santa Water, Santa Javelin
- Neo Galuga: Homing Miss, Metal Claw, Prism Lass
- Red Moon Manor: Descent Into Misery, 108 Responsive Prayers, 108 Bocce

Also fixed stage items useful for limits: Arma Dio on Neo Galuga (3x), Ode to Castlevania (4), Mazerella (1), Red Moon Manor (1), Laborratory (lever); Polus Replica has the Mini Crewmates; Neo Galuga has up to 4 Weapon Power-Ups; Moongolow / Boss Rash place all normal passives (except Torrona's Box); Space 54 has 5 Empty Tomes + 5 Candelabradors; Bat Country has 9 rotating Gold Rings (see the Passives "Stage items" section for the full per-stage lists).

## I. Gaps / inconsistencies observed in the current planner dataset & engine

- `engine.ts` hard-codes `WEAPON_SLOTS = 6` (no per-character/skin/mode variation) and `maxWeaponSlots: WEAPON_SLOTS` in the evaluation. Needed: hidden/stage/Candybox extra weapons shown outside the 6-slot budget, Alucard Shield occupying a slot but freeing absorbed evolutions, co-op/party reductions, and the "available regardless of weapon cap" options (Cornell/Juste/Young Maria/Hector).
- `CHARACTER_ARCANA_SLOTS = { sigma: 5, avatar: 4 }` only knows Sigma/Avatar. Missing at least: Nathan Graves (6 incl. built-in Awake; 7 in Inverse), Blackmore (built-in V, plus ambiguous "up to five"), Santa Ladonna (evolution-chest Arcanas, beyond cap), Nameless Fool (up to 3 random Darkanas), Chaos (starts with 21 regular Arcanas, 1 pick, no Arcana chests), the other built-in-Arcana characters, Queen Sigma's chests turning regular at 3+ and Sigma's Inverse +1, and Inverse/Endless Merchant Arcana.
- `CHARACTER_PASSIVE_SLOTS = { perkeo: 100 }` plus Amimic Valkyrie +3 only. Missing: Congregation (6 + Revivals), Engineer Gino (6 + 3 at levels 2/12/22), Survarot Zi'Assunta card / FOIL gold skill (repeatable +1 per 2.5k/7.5k/15k and every 15k gold), Arma Dio (extra passive), Hail from the Future (<=7 Arma Dio + <=7 Candybox), Dark Chests (Moonlight Bolero / Call of a Mad Moon), stage passives picked at cap, Mini Crewmates, Weapon Power-Up, Random Event Free Passive.
- `noSlot` is only set on the Amimic family. Also should not consume passive slots: `pearlmagatama`, `velvetdodecahedron`, `outersaboteur`; `powerup` should not count toward the limit but needs an empty slot to be offered from level-up. Familiars are separate secondary characters with their own weapons.
- `darkana6` (Moonlight Bolero) forces `maxArcanas = 99`, which captures the direction (uncapped over time) but ignores that its Arcana chests are random 10%/5% per minute bosses, that it also drops Dark Chests (20%, 60% when passives >=6) giving new passives beyond the cap, and that other extra-Arcana sources affect its 5% check.
- `Gifts` (Sole Solution `sword_`, Universitas `universitas`, Super Candybox II Turbo `candybox_`, Alucard Shield `alucardshield`) are modelled via recipe results; the slot rules are not encoded: Sole Solution explicitly takes neither weapon nor passive slot, Gifts generally take none, Alucard Shield takes 1 weapon slot and turns all other evolved weapons hidden (freeing their slots). Super Candybox II Turbo can add an evolved weapon beyond 6 when its base is not equipped.
- `candybox` is in dataset as a normal weapon; it is a weapon selector (one free weapon pick; also starting weapon of Big Trouser, purchasable by Queen Sigma for 1,000 gold, gained from Hail from the Future up to 7/run and Random Events unlimited). Arma Dio is absent from the dataset entirely (it grants an extra passive).
- Starting-kit mismatches vs current wiki pages (spot-checked): `celia5` starts `globus` (wiki: Luminatio + Umbra); `soleil` starts `platinumwhip` (wiki: Jet Black Whip + Vibhuti Whip + Vanitas Whip + hidden copies of each); `sargon` starts only `firefall` (wiki: also FireBall + FireWall at run start); `megalodracula` starts `wineglass` (wiki: also can start Dominus Agony + Dominus Anger + Dominus Hatred all at once); `librarian` starts `coatofarms` and `ferryman` starts `rapidusfio` (wiki: Master Librarian starts Rapidus Fio, Ferryman has no regular starting weapon - hidden Acquazzone only); `dmitri5` starts `umbra5` (wiki: Ebony Diabologue); `galamoth` starts `powerofsire` (wiki infobox: Tenebris Tonitrus); `megalodeath` starts `clocktower5` (wiki: Death Spiral/Ebony Diabologue); `jeneviv` freeItems `insatiable` is right; `syuuto` starts `night` (Summon Night) + `muramasa` hidden is right. Several hidden-weapon characters have no `freeItems` at all (Baron... has; but Scorej/Galamoth/Axe Armor/Leon/Spiritosa/Megalomiang/Soleil hidden copies/Ruler Sword hidden body/Malphas/Carmilla/Astarte/Witch Actrise/Atlantis Shrine Wizard/Ferryman/In' Kujata/Macha Alter Ego/Gekkojin/Master Librarian/Soma Cruz/Alucard/Genya Arikado/Dmitrii Blinov/Morris Baldwin are missing).
- Several hidden weapons referenced by wiki pages are not in the dataset at all: Water Veil (Gekkojin), Acquazzone (Ferryman, Atlantis Shrine Wizard, Para Kooleo), Ruler Sword Body, Death Hand, Hand of Vlad, Dark Inferno (Alucard text discrepancy). Add them or store as external references if hidden weapons are to be shown.
- New 1.17 content (Biggus Discus / Bloodmoon) was covered where it touches limits: Amimic family gifts and Amimic Valkyrie (gold-gated +3 passive slots), Congregation, Nameless Fool, Velvet Dodecahedron, Sargon/FireStall etc. No 1.17 patch note found that changes the 6/6/3 base caps or adds new extra-Arcana characters beyond those above.

## J. Open questions / ambiguities (from `openQuestions`)

1. Blackmore: page says 'Blackmore is also able to gain up to five Arcana' in addition to starting with Chaos in the Dark Night (V). Is the fifth the Inverse Merchant Arcana, or does Blackmore get an additional Arcana selection? Wiki does not explain.
2. Queen Sigma: Arcanas page says 'allowed to select an additional Arcana at levels 1, 2, 3, 77, and 108' while her page says picks at levels 2, 3, 77 and 108. We read this as level-1 start pick + 4 extra picks = 5 picks total (plus 1 in Inverse = 6); if level 1 is an extra pick on top of the normal start pick, she would get 6 picks (7 in Inverse). Verify in game.
3. Arma Dio: exactly how its passive interacts with the 6-slot cap when taken from a normal level-up (with <6 weapons and <6 passives) vs via Candybox/Hail/stage. Wiki says 'extra passive weapon', 'allowing the player to get over six passives at once', and 'Since Arma Dio is an active weapon, it cannot be obtained by leveling up when the player reaches the limit of weapons equipped'. Whether Arma Dio transiently consumes a weapon slot or whether normal level-up Arma Dio grants an extra passive beyond the 6-passive cap is not fully spelled out.
4. Alucard: infobox description says 'LevelUp: Dark Inferno' while Passive bonuses says 'Upon levelling up, he will trigger Dominus Anger'. 'Dark Inferno' is not in our dataset; is it a renamed/reskinned Dominus Anger hidden weapon?
5. Level-up 4th options that ignore slot state (Cornell Custos weapons, Juste Belnades' Spellbook, Hugh Coat of Arms, Barlowe Ebony Diabologue, Young Maria Renard fixed options, Hector Familiar Forge): wiki explicitly says 'whether there are weapon slots left or not'/'ignoring whether the weapon slot is available'/'regardless of weapon slot caps' for Cornell, Juste, Young Maria Renard and Hector, but does not state whether choosing a weapon at 6/6 raises the weapon count above 6 or merely offers a choice that is consumed/replaces. Verify in game for Cornell/Juste; Hugh/Barlowe don't even mention slots.
6. Moonlight Bolero (VI): the wiki says Arcana chance drops to 5% at 'maximum number of Arcanas', and that sources like Merchant 'increase the player's maximum number of Arcana'. Does a built-in starting Arcana (e.g. Avatar) or extra cap sources (Nathan, Queen Sigma, Santa) also affect the 5% check? Also exact expected number of dark chests/arcana chests per run is stochastic; planner currently treats Bolero as unlimited arcanas, which is directionally right but ignores the per-minute rolls and chance.
7. Stage-item weapons: per-stage list in this report was extracted from wikitext 'Stage items' sections and may miss entries rendered through templates/tables (or stages added in 1.17). Verify per stage before hard-coding; also verify whether picking up a duplicate weapon stage item while at 6 weapons adds a separate weapon or levels the owned copy.
8. Survarot passive-slot skills: GALActic Zi'Assunta card and FOIL random gold skill both say 'Gains +1 passive weapon slot after gaining [2.5k, 7.5k, 15k] gold' with footnote 'Will trigger every time the player collects 15k Gold.' Does the counter reset per card/threshold and does the FOIL skill work on any character (not only Zi'Assunta)? Wiki footnote implies repeatable every 15k gold, i.e. effectively unlimited passive slots with enough gold.
9. Co-op/Party Mode: slots reduced to 4/3/2 per player for 2/3/4 players. It is unclear whether characters whose passives/arcanas add slots or items (Perkeo's 100 confirmed to ignore; Congregation, Amimic Valkyrie, Engineer Gino, Arma Dio, Candybox, dark chests, Santa etc.) are added on top of the reduced base or also scaled; only Perkeo is explicitly called out.
10. Adventure/alternate skins starting with max-level passives (Unblinded Imelda level-5 Empty Tome, Retired Poe Ratcho level-5 Pummarola, She-Moon Eeta Reborn level-5 Wings): do these starting passives occupy one of the 6 normal passive slots? Wiki confirms the items/stats but not slot occupancy (likely yes since not Gifts).
11. Tirajisú: after its Revives are exhausted it is removed from passive inventory and frees its slot; if passive limit was extended with floor items, the next exceeding item fills that slot. Exact interaction when at 6+ passives could not be tested; wiki describes it in one sentence.
12. Eudaimonia Machine / Room 1665 / special stages: Room 1665 pre-placed Arcana chests - how many and whether they obey the normal '3 or more Arcanas -> regular chests' rule or can exceed 3 (the stage has no starting pick). Docs only say 'Arcanas can only be obtained from the stage's pre-placed Arcana chests, whether Arcanas are toggled on or off.'
13. Santa Ladonna: whether her evolution-chest Arcanas can be gained in addition to the normal 11:00/21:00 Arcana chests without triggering the 'three or more Arcanas -> regular chests' replacement for later Arcana bosses; page says 'does not affect her maximum amount of Arcanas'.
14. Hidden weapons vs evolutions/arcanas: Cosmo's hidden birds cannot be united into Vandalier; Scorej-Oni/Galamoth hidden Lightning Rings upgrade separately and cannot Limit Break. For other hidden weapons (e.g. hidden 108 Bocce, hidden Star Flail, hidden Runetracer, hidden Night Sword, hidden Mille Bolle Blu, Water Veil, Acquazzone), whether the hidden copy can be evolved/united with a normally-owned copy or counts for specific evolutions/arcanas is not stated except the generic update note 'Fixed hidden weapons not being checked when activating some arcanas' and Gemini only granting one counterpart to Cosmo.
15. Dataset inconsistencies observed vs wiki (not exhaustively checked): syuuto starts ['night'] + free ['muramasa'] is right (Summon Night start + hidden Night Sword); but celia5 starts ['globus'] (wiki: Luminatio and Umbra), soleil starts ['platinumwhip'] (wiki: Jet Black/Vibhuti/Vanitas Whips + hidden copies), sargon starts ['firefall'] (wiki: starts with all three FireFall/FireBall/FireWall), megalodracula starts ['wineglass'] (wiki: can start with 3 Dominus weapons), librarian starts ['coatofarms'] and ferryman starts ['rapidusfio'] (wiki: Master Librarian starts Rapidus Fio, Ferryman has no starting weapon), dmitri5 starts ['umbra5'] (wiki: Ebony Diabologue), galamoth starts ['powerofsire'] (wiki infobox: Tenebris Tonitrus), megalodeath starts ['clocktower5'] (wiki: Death Spiral/Ebony Diabologue), astarte/carmilla/torino/malphas have no hidden starting items in dataset. Also dataset marks candycbox as a normal weapon and not Alucard Shield as slot-taking.
16. Not investigated in depth: Adventures mode (separate progression, ascension points, Planar Bazaar merchants) and CUSTOM characters beta - no evidence found that they change the 6/6/3 limits beyond the character/items already covered, but no explicit wiki statement ruling it out.
17. The 'Hidden weapons' page official table (cargo CharacterSearch|hidden weapon=true) lists only 24 rows (Cosmo, She-Moon Reborn, Scorej-Oni, Baron Husker x3, Megalo Menya, Gekkojin x3, In' Kujata, Megalo Impostor Rina, Ferryman, Soleil, Carmilla, Ruler Sword, Astarte, Witch Actrise, Atlantis Shrine Wizard, Malphas, Megalo Death x2, Megalo Dracula x3, Macha Alter Ego). Several other pages describe hidden weapons/attacks not in that table (Torino, Syuuto, Megalo Miang, Spiritosa, Leon, Galamoth, Axe Armor, Master Librarian, Soma Cruz, Alucard/Genya Arikado, Dmitrii, Je-Ne-Viv, Para Kooleo, Santa Ladonna's hidden evolutions, Morris Baldwin). The hiddenWeapons array merges both, flagging official-table membership in notes.
18. Several wiki pages use the same date-based wording for 2026 events / patch 1.17 (FINAL UPDATE, 15 Dec 2026). Data fetched 2026-12-24 (wiki is live).

## K. Wiki pages fetched and used

Alucard, Alucard Shield, Amimic, Amimic Valkyrie, Annette, Arcanas, Arma Dio, Astarte, Astral Stair, Atlantis Shrine Wizard, Avatar Infernas, Awake (IV), Axe Armor, Barlowe, Baron Husker, Beginning (X), Blackmore, Blood Astronomia (XXI), Boogaloo of Illusions (XVIII), Brauner, Call of a Mad Moon (XIII), Candybox, Carmilla, Carrie Fernandez, Celia Fortner, Chaos, Chaos in the Dark Night (V), Charlotte & Jonathan, Co-op mode, Congregation, Cornell, Cosmo Pavone, Disco of Gold (XV), Divine Bloodline (IX), Dmitri Blinov, Eleanor Uziron, Engineer Gino, Eudaimonia Machine, Evolution, Fake Trio, Familiar Forge, Ferryman, Fleaman, Friendship Amulet, Galamoth, Game Killer (0), Gekkojin, Gemini (I), Genya Arikado, Gifts, Graham Jones, Hail from the Future (X), Heart of Fire (XIX), Hector, Hidden weapons, Hugh Baldwin, Imelda Belpaese, In' Kujata, Isaac, Jail of Crystal (XIV), Je-Ne-Viv, Jonathan & Charlotte, Julia Laforeze, Julius Belmont, Juste Belmont, Kermet, Laborratory, Leon Belmont, Lisa, Loretta & Stella Lecarde, Lost & Found Painting (XVII), Macha Alter Ego, Mad Groove (VIII), Malphas, Maria Renard, Masquerade, Master Librarian, Mazerella, Megalo Death, Megalo Dracula, Megalo Impostor Rina, Megalo Menya Moonspell, Megalo Miang Moonspell, Merchant, Mina Hakuba, Mindbender, Mini Crewmate, Mini Crewmate (Garlic), Moonlight Bolero (VI), Morris Baldwin, Nameless Fool, Nathan Graves, Neo Galuga, Out of Bounds (XII), Outer Saboteur, Para Kooleo, Passive items, Pearl magatama, Perkeo, Poe Ratcho, Queen Sigma, Random Events, Real Trio, Red Moon Manor, Reinhardt Schneider, Richter Belmont, Rinaldo Gandolfi, Room 1665, Ruler Sword, Saint Germain, Santa Ladonna, Sarabande of Healing (VI), Sargon, Scorej-Oni, Secretino Dagsson, She-Moon Eeta, Silent Old Sanctuary (XX), Slash (XVI), Slogra and Gaibon, Sole Solution, Soleil Belmont, Soma Cruz, Space 54, Spiritosa, Stages, Stella & Loretta Lecarde, Succubus, Super Candybox II Turbo, Survarocchi, Survarot, Sypha Belnades, Syuuto Moonspell, The Coop, Tiny Bridge, Tirajisú, Torino, Tragic Princess (III), Treasure Chest, Trevor Belmont, Twilight Requiem (II), Universitas, Velvet Dodecahedron, Victorian Horror (XVIII), Vincent, Vlad Tepes Dracula, Waltz of Pearls (XI), Weapon Power-Up, Weapons, Wicked Season (XIII), Witch Actrise, Yoko Belnades, Young Maria Renard, Zi'Appunta Belpaese

Raw wikitext/HTML caches of all fetched pages are in `research/scratch-mechanics/raw/` and `research/scratch-mechanics/html/`; batch JSON caches in `research/scratch-mechanics/batch_*.json`.
