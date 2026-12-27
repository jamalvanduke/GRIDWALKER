# Gridwalkers

Location-based AR creature game with real-time grid battles. Proof of concept: `index.html` (markup), `app/` (screens, drawing, sensors, styles) and `core/` (battle rules and card data). Vanilla JS, canvas, no build step.

## Commands
- Run: `python3 -m http.server 8000`, then open http://localhost:8000 (camera and GPS work on localhost and HTTPS only)
- Test: `node --test tests/core.test.js` for the rules; `pip install playwright && playwright install chromium`, then `python3 tests/smoke.py` for the game
- `run.bat` starts the game on Windows using `tools/serve.js`
- `core/` must stay free of screen, sound, clock and unseeded randomness; the screen reacts to the events `step()` returns

## Rules
- This is an original game. Do not add names, characters, art, music or maps from Mega Man, Pokemon or any other franchise.
- Enemies are called **Hexlings**. Beating one is "debugging" it. They drop **Bits** of their own type.
- Phone first: portrait, about 390 px wide, touch controls. Everything must also work without camera, GPS or motion sensors.
- The camera feed is never recorded or uploaded.
- Keep existing saves loading: localStorage key `gridwalkers`, object with `v: 1`; add new fields to `fresh()`.

## Game loop
Walk -> reach a Hexling -> find it by turning the phone or dragging -> battle -> debug or catch -> spend Bits.

- Board: 4 columns x 6 rows, enemy rows 0-2, player rows 3-5.
- Deck: 4 to 8 ability cards, 3 in hand. Charge refills to 6 and pays for cards.
- Catch: when a Hexling is dazed (40% HP or less, boss 25%), stand in its column and hold Catch. Moving out or being hit breaks it.
- Bits: 9-13 per debug (boss 16-20), doubled for a catch.
- Forge: 40 Bits per card (boss 60). Upgrade: that cost x current level, +25% damage per level for every copy, max level 5.

## Code map (sections in app/main.js, in order)
- `app/render/art.js`: `ART`, `spr()`, vector sprites as [fill, path] lists. Everything else on screen is in `app/main.js`, styles in `app/styles.css`
- `core/content.js`: `ST` abilities, `CR` Hexlings, prices. `core/battle.js`: `createBattle()`, `step()`, `USE` card effects, `attack()` enemy patterns
- City: `road()`, `route()`, `walkTo()` (single entry point for movement, used by taps and GPS), `drawMap()`
- AR: `orient()`, `look()`, `camOn()`, `meet()`, `stepAR()`, `drawAR()`. No surface detection, only heading and pitch
- GPS: `bGPS` handler, 20 m = 1 tile, hidden when the page is inside a frame
- Battle screen: `startFight()`, `stepFight()` (feeds inputs to the core at 30 ticks a second), `SHOW` (sounds and messages), `drawFight()`, `finish()`
- `window.gridwalkers`: debug hooks used by the tests

## Known gaps
- Not yet tried on a real phone or balanced with human players (aim: 30-60 second battles)
- Starter abilities cannot be upgraded because no Hexling drops Bits for them
- The city is invented, not a real map

## Next steps, in suggested order
Target design for the phone app and demo server: `docs/ARCHITECTURE.md` (proposed, not built). Its build order comes first; the list below is the original one.
1. Host on HTTPS and test camera, motion and GPS on a real phone
2. Finish splitting `app/main.js` into modules
3. Real streets from OpenStreetMap, starting with Elsies River, Cape Town. Credit OpenStreetMap contributors. Use a tile provider or own extract, not OSM's public tile servers, for a public launch
4. Match Hexlings to places (Hydratoad near water, Signalynx at traffic lights) and keep spawns off private property, schools and busy roads
5. Accounts and saves on a server, then anti-spoofing and multiplayer
