# Gridwalkers game design

Status: proposal. Nothing here is built unless it says so. Words follow [GLOSSARY.md](GLOSSARY.md); story and quests live in their own files. **[CHECK]** marks something nobody has verified. New names need a trademark and originality check, and a check by speakers of local languages **[CHECK]**. All new numbers are untested starting points.

**The idea in one line:** places give you something to discover and someone to share it with; they never give you a stronger fighter.

**Rules of thumb:** fights are decided by what you can read and do. Each Hexling and Script is judged on its own, by how it feels. Nothing is missable, nothing is sold that affects a fight, and nothing resets because you stayed home.

## 1. What exists now (read from the code)

**Battle.** A 3 lane by 3 row patch each side. The RAM Bar holds 6, fills 0.75 a second and starts at 2.5 to 6 depending on Grid Energy. Cost sets the cooldown: 1 = 2 s, 2 = 3.5 s, 3 = 5 s, 4 = 7 s (no 4-cost Script yet). The toolkit is a deck of 8 to 12 Scripts, up to 3 copies of one, with 4 in hand. Fighting charges the Digitar's Ultima (see [BAR.md](BAR.md)). Every attack warns first, and a safe tile is always left in reach. Tiles crack, break, burn or jam, then recover.

**Hexlings.**

| Hexling | What it asks of you | Script |
|---|---|---|
| Hex-Chrono | Leave the clock face | CHRONO_STOP.exe (damage, long freeze) |
| Hex-Tether | Sidestep the hook, then leave the row | HOOK_PULL.js (damage, pull) |
| Hex-Wall | Leave the charging lane; the tiles burn | FIREWALL_BLOCK.sh (barriers, row damage) |
| Hex-Echo | Pick out the real one | DECOY_FORK.cpp (decoy that hits back) |
| Hex-Burst | Get out of the block of four | OVERLOAD_STUN.go (damage and stun to all) |

A giant Hex-Wall is the only boss.

**Scripts.** Ten basic ones (Paper dart, Bollard, Puddle, Espresso, Lamp beam, Street sweep, Roadworks, Crosswind, Overclock, Fresh hand), each with a job (set-up, payoff, defence, tempo, risk), plus the five above.

**Ultimas.** Ten ultimate attacks, one per Digitar: six come with a body, four are won in play.

**Parts.** Head, right arm, left arm and legs: a stock set and one per Hexling, won one part at a time.

**Progress.** A Delete gives 9 to 13 Bits of that Hexling's kind (the boss 16 to 20); a Debug gives double and the Script. Forging costs 40 Bits, upgrading 40 x current level, up to level 5 (+25% damage a level). XP is 20 a Delete, 35 a Debug, more for the boss; a level comes every 60 XP with no cap. Walking fills Grid Energy, spawns a Hexling every 150 m, and 500 m in a day opens the Script Trader for 15 minutes. Data Nodes, Workshops, Relay Vaults and Wi-Fi Terminals are built.

### Where it is thin, and what to fix first

- **Levels work against the fights.** Each level adds 2% to Hexling health (6% until the second graphics round lowered it) and 8 to yours, while Hexling damage and basic Scripts do not grow. Over months, fights get longer and less tense. **Fix:** levels stop changing combat numbers after level 3 and unlock options instead.
- **Chance decides things the player cannot read.** Fights are seeded (replayable) but not predictable. Which part takes damage is random; so is the giant Hex-Wall's safe lane and whether a second Hexling joins. **Fix:** the lane you are hit in picks the part (shown on screen); the safe lane follows a visible order; the second Hexling is shown before you boot in. Wandering and attack delay can stay seeded unless playtests say otherwise.
- **Nothing to aim for after five.** Five Debugs completes the set. Levels are only more damage.
- **Some Scripts make no choice.** Overload does nearly all of Crosswind and all of Puddle for little or no extra cost. Basic Scripts cannot be upgraded.
- **Places barely matter.** The game knows water, park, crossing and street. It fetches heritage sites and markets but forgets which is which.
- **Driving counts as walking.** The GPS handler has no speed limit, so a car earns metres, spawns and the Trader. This must be fixed before anything here rewards travel.

## 2. Season 1: five new Hexlings

The existing five are the **city** family and stay available everywhere. Season 1 adds one Hexling for each of five other kinds of place. A season is when something arrives; it never leaves. Each new Hexling needs attacks, a Script, a four-part set and art.

"Row" runs across the board and "lane" runs from you towards the enemy. The front row is nearest the divider. "New" means the engine cannot do it today.

### Hex-Tide (coast): a patient ray

- **Role:** teaches rhythm. It moves your whole line back and forth.
- **Wash:** marks your front row, then the middle row just after. Uses the two-part strike.
- **Spray:** one slow shot down its lane.
- **Counter:** drop to the back row, then walk forward into the water's wake. Punish while it recovers.
- **Script, TIDE_TABLE.py** (2): 35 damage to the nearest row, then 35 to the row behind it a second later. Small new delayed effect.
- **Look:** a flat, gliding ray of woven cable and sea glass, with a tide line that rises on its back as it winds up.

### Hex-Crag (mountain): a stubborn dassie

- **Role:** reshapes your floor. Careless dodging leaves you with less room.
- **Rockfall:** marks your tile and the one behind. They crack; a second hit while empty breaks them.
- **Slide:** marks your whole back row.
- **Counter:** dodge sideways first and remember which tiles are cracked. Stepping back onto them is safe; stepping off breaks them.
- **Script, ROCKFALL.c** (2): 30 damage to the nearest Hexling and cracks the tiles either side of it.
- **Look:** a round rock hyrax built from stacked slate circuit boards, sunning itself between attacks.

### Hex-Furrow (farmland): a porcupine that ploughs

- **Role:** lane pressure.
- **Plough:** charges down your lane.
- **Quills:** three quick shots down its lane.
- **Counter:** step out of the lane for the plough; a Bollard or Firewall eats the quills.
- **Script, FURROW.sh** (2): 45 damage down your lane, cracking every tile it passes over.
- **Look:** a low porcupine with antenna quills and soil-red plating; quills stand up in turn as a countdown.

### Hex-Relic (heritage sites): a slow keeper

- **Role:** a puzzle. Read the pattern, move once, move again.
- **Seal:** marks the four corners and centre, then the other four tiles. Step to an edge tile, then into a corner or the centre.
- **Archive:** marks your whole row.
- **Counter:** calm, exact steps. Panic is what gets you hit.
- **Script, RECALL.sql** (2): plays your previous Script again, at its own strength. Not itself. New: the battle remembers the last Script.
- **Look:** a tortoise carrying a shell of memory drums that light tile by tile to show the pattern. No real monuments, sacred objects or cultural dress.

### Hex-Haggle (markets): a quick vervet

- **Role:** makes you change your angle.
- **Stall:** sets up a barrier in its lane. Barriers exist; a Hexling using one is new.
- **Snatch:** marks your tile, then the tiles beside it. A hit also takes 1 RAM (new).
- **Counter:** beam Scripts ignore the stall, or shoot it down, or change lanes. Interrupt the snatch with a stun.
- **Script, BARTER.ts** (1): your next Script within 4 s costs 2 less. New.
- **Look:** a nimble monkey with a patchwork awning on its back and coin-shaped status lights.

Existing **parks and water** keep their current spawns alongside these. Wild-animal looks must never encourage approaching or feeding real ones.

## 3. Scripts

*The table below was written before the deck and the redesigned starter Scripts; where they differ, [BAR.md](BAR.md) is what is built.*

### Changes to what exists

| Script | Now | Proposed | How it should feel |
|---|---|---|---|
| Paper dart | 1, 30 damage | keep | The filler you tap without thinking |
| Bollard | 1 | keep | Cheap insurance against shooters, useless against floor strikes |
| Puddle | 2, stun all 1.5 s | **1, stun all 1 s** | A quick interrupt |
| Espresso | 2, heal 35 | keep | Taking it means giving up an attack slot |
| Lamp beam | 2, 60 lane | keep | A reward for lining up |
| Street sweep | 2, 40 row | keep | The answer to two side by side |
| Roadworks | 3, 90 after a delay | keep | The big swing |
| Crosswind | 3, 45 all | **2, 35 all** | The quick broom for copies |
| OVERLOAD_STUN.go | 3 | keep | The panic button you have to save for |

CHRONO_STOP, HOOK_PULL, FIREWALL_BLOCK and DECOY_FORK stay as they are until people have played them.

One season prize, **LIGHTS_OUT.bat** (4, 7 s): clears every shot, warning and wind-up. No damage. Earned in play, never bought. Carrying it should feel like holding your breath.

### Combinations worth discovering

The game should not explain these; the Field Guide records each one the first time you pull it off.

| Combination | What happens |
|---|---|
| Crosswind into Hex-Echo | Every copy falls at once |
| CHRONO_STOP, then a full charged shot | The charge fits inside the freeze |
| DECOY_FORK as a big attack winds up | The attack aims at the decoy, and the decoy hits back |
| FIREWALL_BLOCK against spark or quills | The barrier swallows the whole volley |
| ROCKFALL, then HOOK_PULL | A Hexling dragged off a cracked tile breaks it behind itself |
| FURROW twice | Cracked empty tiles become holes, penning Hexlings in |
| BARTER, then Roadworks | A big swing for 1 |
| Roadworks, then RECALL | Two big swings, the second cheaper |

Check in playtests that BARTER with LIGHTS_OUT or RECALL cannot loop into a lock.

### Upgrades become choices (decision needed)

Replace "+25% damage a level" with two **patches** per Script, one fitted at a time, swapped free outside battle. For example Lamp beam: *wide* (two lanes, weaker) or *focused* (cracks the tile it hits). This gives basic Scripts upgrades too, keeps old and new players close, and gives Bits a long use. Existing levels would be refunded as Bits.

(Superseded: the toolkit is now a deck.)

## 4. Progression

| When | What happens | Why come back |
|---|---|---|
| First 10 minutes | Make your Courier. Walk (GPS or tap) to a Hex-Tether: one clear dodge. Learn to Debug it. Choose whether its Script replaces a basic one. Spin a Data Node | A creature of your own |
| First week | Meet the city five. First Relay Vault and its network. First part fitted. First Script Trader | New ways to fight, places to map |
| First month | Field Guide opens: one page per Hexling, with its tells, combinations found and places you met it. First place stamps | Reasons to try another route |
| Months | Trails, season Hexlings, patches, Hexling **Trials** (a fixed challenge per Hexling, such as "win without Espresso"), shared challenges, meet-ups | Mastery, places and people |

- **Difficulty is your choice.** Each fight offers Calm, Standard or Fierce. Fierce adds a second Hexling and longer attack patterns, not more health. Rewards are cosmetic and Field Guide marks, plus a few more Bits.
- **Debug decides what you learn, Bits decide what you make.** Where rewards are random today (Data Node, Trader, vault prize, part won), let the player **pick one of three** (decision needed).
- **No streaks.** Daily target stays a bonus. Add a weekly total so one long outing counts. Nothing is lost by missing a day or a month.
- **No pay-to-win.** No buying Bits, Scripts, parts, RAM, spawns or rerolls. If money is ever needed, sell appearance only.

### Reasons to go somewhere new

- **Stamps:** the first visit to each kind of place, then to each new area, adds a stamp with a painted postcard. Areas are remembered only on the phone.
- **First meetings:** a season Hexling is easiest to meet at its kind of place.
- **Staying home still works:** every Hexling and Script can also be reached through Relay Vaults or a friend's invite (below). What travel alone gives is the stamp, the postcard and a colour variant.

## 5. Networks: the dungeon crawl

A network is a small cyber-space behind a special place. The Courier stays where they are in the real world, sitting or standing; the Digitar explores.

### How it hangs off real places

- A **Relay Vault** has a port. Reaching the Vault (walking with GPS, or tapping in Stroll mode) lets you jack in. BAR.md already says landmarks spawn dungeons.
- The network is **authored**, not generated, so its puzzles can be fair and discussed with friends.
- Once you have jacked in, progress is kept. Later, each network gets a theme from its kind of place (coast, mountain, market), and later you may reopen a network from the menu at home. In the first slice the only way in is the Relay Vault.
- Nothing inside a network needs you to move your body, look at the camera or be anywhere after you jack in. Stopping at any time keeps what you had.

### How it plays

- A top-down map of **rooms joined by links**, shown a screen at a time. Unvisited rooms are hidden. Tap a neighbouring room, or use the arrows, to move.
- **Guards** are Hexlings standing in a room. They are shown before you enter, so the fight is chosen. They use the normal grid battle. A beaten guard stays gone. A lost fight sends you to your last rest point with health restored; keys, gates and caches are kept. Each guard fight is fixed (same Hexling, same seed, no Grid Energy head start, no bonus from your level), so it can be learned and compared.
- **Keys and gates:** keys are found in side branches; a gate stays open once used.
- **Data caches:** Bits and Scripts, fixed for each cache. Optional ones sit behind extra guards or hazards.
- **Hazards:** a **surge** link is only safe to cross while switched off; a switch in another room controls it. A **fragile** link collapses behind you, so you need another way back.
- **Shortcuts:** a link you can only open from the far side, saving the walk next time.
- **Health** carries between fights inside the network. **Rest points** restore it and are where you resume.
- **Boss** at the end. Beating it completes the network and pays the listed prize once.

Every network must be impossible to get stuck in: from any state there is a route onward or back to the entrance. The tests check this for each authored network.

### Network 1: the Sluice (first slice)

A tutorial-sized network behind a Relay Vault: an entry, one key, one gate, one surge link with its switch, one fragile link, one shortcut, two caches, rest points at the entry and halfway, three guards on the way, one optional guard and a boss. Built: `core/dungeon.js` (rules and layout), `app/dungeon.js` (screen). It should feel like a ten-minute outing you can put down halfway.

## 6. Community and tourism

### Works on static hosting, no server

- **Trails.** A file shipped with the game listing a few hand-picked public places: position, kind, one line of text, daytime hours, step-free or not. The phone works out on its own whether you are there, so nothing is sent. Every entry needs a person to check it is public, open, safe and accessible, with a date **[CHECK]**. Start with one trail in one town.
- **Province passport.** South Africa's nine provinces as pages, filled by stamps. No target to fill all nine.
- **Same-fight challenge.** Battles are deterministic, so a code or QR with the seed, Hexling and settings gives a friend the identical fight. Compare times, or watch each other's replay. Treat results as friendly, not as a ranking; a phone can be edited. Replays need a new input recorder and rules version.
- **Invite postcard.** A QR that lets a friend meet a Hexling you have Debugged. Sharing gives both a Field Guide mark.
- **Meet-up cards.** Show a QR in person to swap Courier cards and spare Scripts. No chat, no names required.
- **Home duel.** The local duel server works today on one network, but someone must run it on a computer. It is not a phone-only feature.

### Needs a server (later)

| Feature | Also needs |
|---|---|
| Online duels | Planned in ARCHITECTURE.md |
| Same Hexlings for everyone nearby | Accounts or guest ids, anti-faking |
| Co-op bosses and shared networks at public meet-ups | Daytime schedule, a way to join remotely, group size limits |
| Town goals (everyone's Debugs add up) | Totals only, no personal leaderboard |
| Player-suggested places | Human moderation before anything appears |
| Events with museums, markets or tourism bodies | Written agreement; no paid power; sponsorship clearly labelled |
| Faction control nodes (in BAR.md) | Leave last: fighting over physical places works against safety and welcome |

## 7. Safety, access and privacy

**Privacy**
- Location leaves the phone only for Real streets: opted in, rounded to about 200 m.
- Stamps, visited areas, network progress and Terminals stay on the phone. Share codes carry no coordinates, routes, times of visit or real names.
- Camera footage is never recorded or uploaded, including for stamps, sharing or proof of visit.
- Before accounts or anything public, get legal advice on POPIA and on children playing **[CHECK]**.

**Safety**
- Above a brisk running pace (try 12 km/h **[CHECK]**): no metres, spawns, stamps or Trader.
- Stamps only in daylight by the phone's clock, and never needing you to arrive by a deadline. Home battles work at any hour.
- No rewards for night outings, remote spots, summits, rock shelves, water's edge or crowds. Mountain stamps sit at a visitor point or trailhead, never up the slope.
- No Hexlings or stamps on private property, school grounds or busy roads. The code skips busy and private ways only; schools and unsafe footpaths are **not** yet excluded.
- A place can be reported and removed. Trail screens say: check opening hours and local safety, go with someone, keep your phone away when you should.
- Wi-Fi Terminals reward joining a network. Never tell players to join unknown public Wi-Fi.

**Access**
- Tapping to walk already earns metres with GPS off. Make this an official **Stroll mode** with the same combat progress.
- Stamps also work by wheelchair and public transport (subject to the speed rule, once stopped). Trails mark step-free access.
- A free **armchair trail** in the invented city gives the same kinds of stamps, marked as such.
- Networks are fully playable sitting down. Solo battles get a slower speed setting. Warnings differ by shape and sound, not only colour. Keep upright play and reduced motion.
- Offline-friendly and light on data, since data costs money.

## 8. Build order

| Step | What you get | Code touched |
|---|---|---|
| 1. **Network slice** (built with this document) | One completable network behind a Relay Vault | `core/dungeon.js`, `app/dungeon.js`, small hooks in `app/main.js` and `index.html`, tests |
| 2. **Fair and safe** | Driving earns nothing; part damage is readable; levels stop inflating health | GPS handler in `app/main.js`; `batter()` and `createBattle()` in `core/battle.js`; `tests/core.test.js` |
| 3. **First place reward** | Heritage and market landmarks are told apart; a stamp is saved on the phone | `core/streets.js` (keep the tag), `fresh()` and Field Guide in `app/main.js` |
| 4. **Hex-Relic** | One new Hexling end to end | `core/content.js`, `core/battle.js`, `core/parts.js`, `core/world.js`, art in `app/render/` |
| 5. **One Trail** | A real outing to try with a few people | New data file, small screen in `app/` |
| 6. **Same-fight challenge** | Community without a server | Input recorder, share code screen |
| 7. **The other four, more networks** | Season 1 | As step 4; more map data in `core/streets.js` (farmland, peaks, coastline) |
| 8. **Server** | Duels, shared spawns, co-op | See ARCHITECTURE.md |

Heritage places and markets mapped as buildings or areas are probably missed, because the map query asks for points only **[CHECK]**.

## Decisions for the owner

1. Levels stop adding health (recommended), or keep scaling?
2. Patches instead of damage levels, with a Bits refund?
3. Pick-one-of-three instead of random rolls?
4. Does Stroll mode earn the same as real walking? Recommended: yes for combat, no for place stamps (use the armchair trail).
5. Should every Relay Vault lead to a network, or keep the three-fight vault as well (the slice keeps both)?
6. Which town gets the first Trail, and who checks its places?
7. Will there be a server, and who pays for and moderates it?
8. Money: nothing, appearance only, or labelled sponsors?
9. Intended age range, which changes the legal and meet-up design.
