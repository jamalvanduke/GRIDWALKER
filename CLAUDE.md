# Gridwalkers

Location-based AR creature game with real-time grid battles. Proof of concept: `index.html` (markup), `app/` (screens, drawing, sensors, styles) and `core/` (battle rules and card data). Vanilla JS, canvas, no build step.

## Commands
- Run: `python3 -m http.server 8000`, then open http://localhost:8000 (camera and GPS work on localhost and HTTPS only)
- Test: `node --test tests/core.test.js` for the rules; `pip install playwright && playwright install chromium`, then `python3 tests/smoke.py` for the game
- `run.bat` starts the game on Windows using `tools/serve.js`
- `core/` must stay free of screen, sound, clock and unseeded randomness; the screen reacts to the events `step()` returns

## Rules
- This is an original game. Do not add names, characters, art, music or maps from any existing franchise. Use the wording in the naming rules of `docs/BAR.md`.
- Enemies are called **Hexlings**. Beating one is "debugging" it. They drop **Bits** of their own type.
- Phone first: portrait, about 390 px wide, touch controls (battles are landscape). Everything must also work without camera, GPS or motion sensors.
- The camera feed is never recorded or uploaded.
- Location leaves the phone only for Real streets: chosen on the Real streets screen, rounded to about 200 m, sent to OpenStreetMap's Overpass server. That screen also sends what is typed in its search to OpenStreetMap's Nominatim, only when Search is pressed.
- Explaining taps is on until the player turns it off. A new button, place or Script needs a note in `app/help.js`.
- Keep existing saves loading: localStorage key `gridwalkers`, object with `v: 1`; add new fields to `fresh()`.

## Game loop
Walk -> reach a Hexling -> find it by turning the phone or dragging -> boot in -> battle -> debug or capture -> spend Bits.

- The target is `docs/BAR.md`; `docs/GAP_REPORT.md` says what is still missing.
- Battles are played with the phone sideways: movement on the left, chips and blaster (the Throw input) on the right. Upright still works if the player chooses it.
- Board: 3 lanes by 6 rows, shown sideways: you on the left. In the rules `c` is the lane and `r` the row (enemy 0-2, player 3-5).
- Folder: up to 6 chips, one of each. Any chip can be used when the energy bar (max 6) covers it.
- Steps have their own 0.2 s cooldown.
- Capture Chip: 2 energy, on a dazed Hexling in your lane (40% HP or less, boss 25%).
- Bits: 9-13 per debug (boss 16-20), doubled for a capture, which also gives that Hexling's chip.
- Forge: 40 Bits per chip (boss 60). Upgrade: that cost x current level, +25% damage per level, max level 5. Starter chips are crafted for 30 Bits of any kind.
- Walking charges terminal energy and spawns Hexlings; 500 m a day opens a Chip Trader.

## Code map (sections in app/main.js, in order)
- `app/render/art.js`: `ART`, `spr()`, sprites as [fill, path] lists, baked and cached on first use; painted cut-outs in `app/art/cut/` replace the Hexling ones
- `core/parts.js`: robot part sets and their numbers. `app/art/`: painted portraits. `app/render/bot.js`: the modular robot sprite.
- `app/render/scene.js`: city map tiles. `app/render/overworld.js`: the tilted follow camera, sky and Signal Posts. `app/render/battle.js`: battle stage and effects, painted small and scaled up. `app/render/font.js`: pixel lettering. `app/render/poses.js`: animation poses. `app/render/effects.js`: one effect per chip. `app/render/stages.js`: the battle backgrounds, one for each kind of place. Screens and their logic are in `app/main.js`, styles in `app/styles.css`
- `core/content.js`: `ST` chips, `CR` Hexlings, prices. `core/battle.js`: `createBattle()`, `step()`, `USE` chip effects, `attack()` enemy patterns
- `core/training.js`: Dee's practice fight, lesson by lesson, on the real battle rules. `core/goals.js`: the first steps. `core/backup.js`: save codes. `core/places.js`: towns to walk without GPS
- `app/help.js`: every note and the How to play chapters. `app/explain.js`: shows a note for whatever is tapped. `app/settings.js`: the Settings screen; choices are in `S.set`. `app/comfort.js`: vibration, keeping the screen on, new-version check. `app/guide.css`: styles for all of these
- `core/streets.js`: OpenStreetMap ways to the tile grid. `core/world.js`: zones, spawns, travel rewards, trader, crafting. `core/netcode.js`: predicted PvP
- Android app: `android-app/` wraps the web files with Capacitor; `.github/workflows/android.yml` builds and checks the APK. The APK loads `index.html`, `app/` and `core/` only
- Duels: `tools/duel.js` (rooms) and `tools/socket.js` (WebSocket) on the local server, `app/duel.js` on the phone
- City: `road()`, `route()`, `walkTo()` (single entry point for movement, used by taps and GPS), `drawMap()`
- AR (finding a Hexling only; battles are flat): `orient()`, `look()`, `camOn()`, `meet()`, `stepAR()`, `drawAR()`. No surface detection, only heading and pitch
- GPS: `bGPS` handler, 20 m = 1 tile, hidden when the page is inside a frame
- Battle screen: `startFight()`, `stepFight()` (feeds inputs to the core at 30 ticks a second), `SHOW` (sounds and messages), `drawFight()`, `finish()`
- `window.gridwalkers`: debug hooks used by the tests

## Known gaps
- Not yet tried on a real phone or by human players (aim: 30-60 second battles)
- Duels work only through `node tools/serve.js`; there is no online server, so the Duel button is hidden on static hosting
- Starter chips cannot be upgraded because no Hexling drops Bits for them
- Real streets need GPS; without it the city is invented

## Next steps, in suggested order
Target design for the phone app and demo server: `docs/ARCHITECTURE.md` (proposed, not built). Its build order comes first; the list below is the original one.
1. Host on HTTPS and test camera, motion and GPS on a real phone
2. Finish splitting `app/main.js` into modules
3. For a public launch, serve map data from your own extract or a provider instead of the public Overpass server
4. Take zones from the real map and keep spawns off private property, schools and busy roads
5. Accounts and saves on a server, then anti-spoofing and multiplayer
