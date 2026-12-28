# The Bar: comprehensive wishlist and core specification

The owner's target for Gridwalkers. Where the game or `ARCHITECTURE.md` differs from this file, this file is the goal.

## Pitch

> A free-to-play, GPS-driven augmented reality (AR) creature-collecting game. Players explore the real world to discover and capture digital entities spawned at real-world locations, gather resources at public landmarks, and use those entities in cooperative group encounters, territorial faction battles, and competitive PvP.

## Purpose

The game exists to get people out into the real world, encourage domestic tourism (starting in South Africa) and build community. A feature that works against that, or rewards driving, spending money to win or going somewhere unsafe, is wrong for this game. See [GAME_DESIGN.md](GAME_DESIGN.md).

## Naming rules

- Leave out other games' proper nouns, including: Pokémon, Pokémon GO, Niantic, Mega Man Battle Network, PokéStop, Poké Ball, Gym, Raid and Candy.
- Use functional terms: entities or Hexlings, waypoints or landmarks, debug scripts or devices, control nodes, co-op boss fights, bits or upgrade resources.
- No look or sound borrowed from them: no red-and-white spheres, no copied creature silhouettes, no copied evolution or transition animations.

## 1. Overworld and exploration (AR / GPS)

- **Real-world map:** a GPS-based overworld using real-world navigation, moving and turning in real time, with an AR view.
- **Biome spawns:** Hexling density and types depend on the real-world environment or zone.
- **Travel rewards:** physical movement spawns encounters and charges Grid Energy.
- **Script Trader:** hit a daily moving target to unlock a temporary, local Script Trader at a waypoint. Trade duplicate scripts for random or rare rolls.
- **Script cooldown:** each script recharges after use (2 to 7 s by RAM cost) so it cannot be spammed.
- **Wi-Fi Terminals:** each Wi-Fi connection you make in the real world becomes the location of a Terminal.
- **Special locations:** landmarks spawn dungeons (Relay Vaults) and shops (Workshops) for script trading and forging.
- **Real streets without GPS:** pick a town or search for a place, and walk its real streets by tapping. The next streets load as you near the edge.
- **Landmarks have a kind:** library, museum, market, artwork, viewpoint, community hall, heritage or fountain, read from the map, so a quest can ask for one.
- **Safe places only:** on real streets nothing appears in or beside schools, hospitals, clinics, cemeteries, military ground, police and fire stations, railways, runways, quarries, building sites or power stations. Busy roads are never walked.

## Learning the game

- **Practice fight:** a new player is offered nine short lessons with Dee, played on the real battle rules. Nobody can lose it, each lesson waits until it has been done, and every lesson can be skipped.
- **Tap to explain:** tapping anything says what it is, and never blocks the tap. It stays on until the player turns it off.
- **First steps:** one next step at a time on the map. Nothing is locked behind them.
- **Comfort:** pause in every battle except duels, battle speed, left-handed controls, larger text, less motion, separate sound levels, a save code to move progress, and a "Try again" button when the game does not load all the way.

## 2. Encounter transition

- **Boot-in hook:** selecting a Hexling in the AR overworld boots into the Grid, a seamless cyberpunk transition.
- **Combat view:** leaves AR completely for a grid battle in a 3D arena seen from the side, with two sets of 3 by 3 tiles. A phone without a graphics chip gets the flat painted version, with the same rules.
- **Landscape battles:** the battle sequence is played with the phone sideways. Movement is on the left; scripts and the blaster are on the right.

## 3. Combat

- **Grid movement:** square-by-square steps on their own cooldown timer, separate from RAM.
- **Script use:** any script that has recharged can be used at any time if there is enough RAM, paid from a bar that charges in real time rather than turn-based draws.
- **Difficulty grows with the Courier's level** (`STAGES` in `core/content.js`). Levels 1 and 2: a Hexling only shoots down one lane or strikes one tile, and never damages the ground. Levels 3 and 4: wide strikes and cracked tiles. From level 5: fire, freezes, overloads and copies. From level 7: full strength, and a second Hexling may join. Health, damage, warning time and the pause between attacks rise a step each level until then. The giant is never simpler than level 3, and dungeon guards fight as at level 3. Duels are not affected.
- **Pace:** battles run at three quarters of full speed unless the player picks slow or fast (`PACES` in `app/settings.js`), for both sides alike, so there is a third more time to read and react. Times in this file are battle time. Duels run at full speed.
- **Rhythm:** every attack is a wind-up (at least 0.5 s, shown on the Hexling and on the tiles), an action and a recovery. A Hexling does not move from wind-up to recovery, only one winds up at a time, and a stun cancels the wind-up. A new thing happens about every second. Fights should last 30 to 60 seconds at full strength, and are shorter at first.
- **Blaster:** a tap fires a normal shot at once. Holding the button does not repeat it; it charges, and letting go fires. Level 1 (0.5 s) does 1.4 times the damage. Full charge (1.2 s) does 3 times, passes through everyone in the lane and cracks the tile under them. Tapping and charging do about the same damage a second; charging suits bursts and dodging. You can move while charging. Playing a script, or being stunned or frozen, loses the charge. A slower right arm hits harder and charges slower, and a broken one is weak either way. A tap in the last 0.35 s of the cooldown still fires.
- **Script timing:** a script goes off 0.17 s after it is played; the Digitar stands still until then.
- **Tiles:** a struck tile cracks, and so does the tile under anyone hit for 60 or more by a script. A cracked tile breaks when stepped off, or when struck again while empty; it never breaks under someone's feet. A broken tile cannot be entered. Cracks mend after 7 s and holes after 5 s. At most 3 tiles a side are broken and the rest always stay connected, so nobody can be trapped, and every warning leaves a safe tile within reach. The same rules hold in duels.
- **Closed tiles:** fire closes a tile for 3.5 s and an overload for 1.8 s. They count towards the 3, follow the same rules and never close a tile someone stands on.
- **Freeze, stun and pull:** a player is held for at most 0.9 s, then cannot be held again for 1.6 s, in duels too. The hook drags its target up to two tiles towards the divider.
- **Hexlings:** five kinds, each with a script and a Digitar part set under the same name. They are live 3D models on the map and in the scanner too: they breathe, turn to face a Courier who comes close, and show their attack. A phone that cannot keep up gets still models, and one without a graphics chip gets the painted pictures. The giant at the tram depot is live too, half as large again.
- **Signature attacks:** each main attack has its own look. The owl sends a golden crescent and leaves clocks and gears hanging, the scorpion throws a green lash, the boar raises a curtain of fire, the fox fires violet spears and the jellyfish a shock dome. They change nothing about timing, damage or the tiles that are warned.
  - **Hex-Chrono**, an owl: marks a clock face on the floor, and a hit freezes. Its script, CHRONO_STOP.exe, does 30 damage and freezes the nearest Hexling.
  - **Hex-Tether**, a scorpion: fires a hook down its lane that drags you in, then sweeps a row with its claws. HOOK_PULL.js does 50 damage and pulls.
  - **Hex-Wall**, a burning boar: charges down a lane and leaves a wall of fire. FIREWALL_BLOCK.sh puts a barrier in every lane and does 25 damage to the nearest row. The boss at the depot is a giant one with a third attack that leaves one safe lane.
  - **Hex-Echo**, a fox: makes up to two copies that attack with it, always leaving one lane clear. Copies fall in one hit, give nothing and go when the real one does. DECOY_FORK.cpp makes a decoy that draws attacks for 6 s and does 40 damage back when hit.
  - **Hex-Burst**, a jellyfish: overloads a block of four tiles, and a hit stuns. OVERLOAD_STUN.go does 40 damage to every Hexling and stuns them.
- **The deck:** 8 to 12 Scripts, up to 3 copies of one you own. Each battle shuffles it and deals a hand of 4; a played Script's place draws the next, the next card is shown, and used Scripts are reshuffled when the deck runs out. Cooldowns still apply by name.
- **Risk and reward:** a Script (not the Blaster) does half again its damage (double for payoffs) to a Hexling that is winding up, which also cancels the attack (counter), or that is stunned or frozen, which wakes it (combo). Scripts that would hit harder glow. Short of RAM, a Script can still be played for 12 health per missing RAM, never your last point and never Espresso.
- **Debug Script:** it can fail. The chance is shown on the button: about 50% when a Hexling is first dazed, up to 90% when it is nearly empty, 15 points more while it is stunned or frozen and 20 less for the boss (20% to 95%). Throwing it opens the capture lock while the battle waits: three rings, each smaller, faster and spinning the other way; tap as the gold wedge reaches the pointer. Each ring locked adds 12 points and each miss takes 8 (5% to 98%). A failed throw costs its RAM and the Hexling breaks free. The roll comes from the battle's seed. Throwing one clears all shots and warnings and holds everyone for its 0.7 s flight. The battle then runs on for 1.9 s to show the capture before the result.
- **Scripts have jobs.** Each description starts with one. Set-up: Puddle stuns, ready for a combo. Payoff: Lamp beam and Roadworks do double, not half again, on a counter or combo. Defence: Bollard stops shots and halves the next hit, Espresso heals 35, Street sweep clears enemy shots and hits a row. Tempo: a Paper dart that hits gives back 1 RAM, Fresh hand draws four new Scripts and gains 1 RAM. Risk: Overclock costs 15 health for 3 RAM (6 s cooldown). Clean-up: Crosswind hits every Hexling.
- **Starter deck (10):** Puddle x2, Lamp beam x2, Roadworks, Paper dart x2, Bollard, Espresso, Overclock. Street sweep, Crosswind and Fresh hand wait in the collection.
- **Ultimas:** a Digitar's ultimate attack, one button in battle. There are ten (`core/ultimas.js`); a Digitar has one. Each of the six bodies has its own. Four more are won and fit any body: Second Wind (win a battle), Clean Catch (debug a Hexling), Encore (beat three kinds of Hexling), Wrecking Drop (clear a Relay Vault or beat the depot giant). The garage shows which is fitted and how to win the rest.
  - **Charge:** a point for each point of damage you deal (your own Ultima's does not count), two for each point you take, 40 for a counter or combo. 600 fills it (200 in duels), about once or twice a fight. No clock, no chance, and it does not carry over between battles.
  - **Firing:** tap the button (R on a keyboard). It winds up for 0.45 s, then lands. No RAM, no cooldown. Ultima damage takes no counter or combo bonus, and is 60% in duels.
  - **The ten:** Full Throttle (runner: full RAM, Blaster twice as fast for 6 s), Live Wire (Volt-Pup: 140 and a stun), Prism Roar (Cyber-Drake: 130 to all), Five Cuts (Blade-Strider: 5 x 36), Shell Up (Aegis-Shell: unhurt for 5 s), Still Air (Aero-Wisp: freeze all, clear attacks), Second Wind (half health and parts repaired), Clean Catch (60, freeze, and the next Debug Script cannot fail), Encore (the last three Scripts again, free), Wrecking Drop (240 after 0.8 s, breaks tiles; a duel rival can step out).
  - None of these numbers has been tried by people.
- **Winning and capturing:** drain a Hexling's HP to defeat it (gives Bits), or use a Debug Script on a weakened one to tame it.

## Graphics and animation

The target is the owner's trailer video: painted anime 3D, weighty animation, a wet lit arena and readable effects.

- **How it is judged:** a reviewer scores the trailer and true-speed game footage out of 10 on 13 criteria, without being told which is which.
- **Met when:** no criterion trails the trailer by more than 1 point.
- **The criteria:** character rendering, enemy rendering, character animation, enemy animation, arena, grid, lighting, effects, tile effects, capture, pacing, on-screen controls, camera.
- **On a phone:** battles stay smooth. A phone that falls behind draws less detail by itself, never fewer rules.

## Story and quests

- **Main story:** chapters with a season one arc, tied to real kinds of places. Season one (a prologue and six chapters, twelve quests) is in the game. See [STORY.md](STORY.md).
- **Quests:** main quests work anywhere. Side quests lead to new places, local makers, history, care for a place and doing things together. Anything that needs the real world also has an easy way that counts the same, so nobody is shut out by where they live or how they move. See [QUESTS.md](QUESTS.md).
- **Journal:** one screen with the story, the side quests and a stamp book. The map shows one next step at a time.
- **Notes are private:** what a player writes in the journal stays on the phone. It is not sent anywhere and is not in the save code.

## Dungeons

A Relay Vault opens a network that the Digitar explores while the Courier stays in the real world: branching paths, gates and keys, hazards, data caches, shortcuts, grid battles and a boss. It can be played sitting down. Everything in it is our own.

## 4. Progression and economy

- **Getting scripts:** earn them by exploring, craft specific ones from dropped Bits, or roll at an unlocked Script Trader.
- **Deck balancing:** a toolkit of 8 to 12 Scripts, up to 3 copies of each, and a recharge time that grows with the Script's RAM cost.
- **Out of scope for now:** elemental affinities. Focus on the core loop.

## 5. Multiplayer and architecture (PvP ready)

- **Networking:** client-side prediction with server reconciliation, so local movement has no lag and PvP is validated fairly.
- **Tick rate:** cooldown-gated grid steps limit how often packets are sent and reduce the effect of latency.
- **PvP on phones:** two installed apps duel over mobile data through an online server, with no new install needed. See [server/README.md](../server/README.md).

## Where the game differs today

See [GAP_REPORT.md](GAP_REPORT.md).

## Courier and Digitar

- **Courier:** your player character, the one you walk with in the overworld. A jointed 3D figure on the map: it faces any direction, leans into turns, eases between standing and walking, looks towards a nearby Hexling and checks its device when idle. Slow phones show the same figure from pre-drawn frames.
- **Digitar:** your digital avatar, the one you play with in the Grid when you delete and debug viruses.

- A new player picks one of five Couriers, then a name and colours.
- The Digitar fights on the grid. It has four parts: head (special, limited uses), right arm (blaster), left arm (skill that recharges) and legs (health and step speed). Scripts and the Debug Script stay.
- Damage also wears down one part's armour. A broken part stops working until the battle ends; a broken right arm still fires weakly.
- Beating a Hexling earns one of its parts, fitted to the Digitar in the garage.
- All names and designs are our own.
