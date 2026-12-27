# Gridwalkers

Location-based AR creature game with real-time grid battles. Proof of concept: one self-contained `index.html` (vanilla JS, canvas, no build step).

## Commands
- Run: `python3 -m http.server 8000`, then open http://localhost:8000 (camera and GPS work on localhost and HTTPS only)
- Test: `pip install playwright && playwright install chromium`, then `python3 tests/smoke.py`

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

## Code map (sections in index.html, in order)
- `ART`, `spr()`: vector sprites as [fill, path] lists
- `ST`: abilities. `CR`: Hexlings. `USE`: what each ability does. `attack()`: enemy patterns
- City: `road()`, `route()`, `walkTo()` (single entry point for movement, used by taps and GPS), `drawMap()`
- AR: `orient()`, `look()`, `camOn()`, `meet()`, `stepAR()`, `drawAR()`. No surface detection, only heading and pitch
- GPS: `bGPS` handler, 20 m = 1 tile, hidden when the page is inside a frame
- Battle: `startFight()`, `stepFight()`, `drawFight()`, `finish()`
- `window.gridwalkers`: debug hooks used by the tests

## Known gaps
- Not yet tried on a real phone or balanced with human players (aim: 30-60 second battles)
- Starter abilities cannot be upgraded because no Hexling drops Bits for them
- The city is invented, not a real map

## Next steps, in suggested order
1. Host on HTTPS and test camera, motion and GPS on a real phone
2. Split index.html into modules
3. Real streets from OpenStreetMap, starting with Elsies River, Cape Town. Credit OpenStreetMap contributors. Use a tile provider or own extract, not OSM's public tile servers, for a public launch
4. Match Hexlings to places (Hydratoad near water, Signalynx at traffic lights) and keep spawns off private property, schools and busy roads
5. Accounts and saves on a server, then anti-spoofing and multiplayer
