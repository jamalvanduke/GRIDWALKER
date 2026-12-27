# Gap report: the game against The Bar

27 December 2026. Compares the game with [BAR.md](BAR.md), before and after this round of work.

| The Bar | Before | Now | Still missing |
|---|---|---|---|
| GPS overworld | GPS moved you over an invented city | Unchanged | Real streets |
| Biome spawns | Random everywhere | Water, park, crossing and street zones decide type and density | Zones come from the invented city, not real surroundings |
| Travel rewards | Distance was only counted | Walking spawns encounters and charges terminal energy, which raises your starting charge | Tuning |
| Chip Trader | None | 500 m a day opens a trader for 15 minutes; 3 spare chips buy 1 random chip | Tuning |
| Boot-in | Cut straight to battle | Terminal boot, camera off | |
| 2D battle | Grid drawn over the camera | Flat grid, you on the left, 3 lanes by 6 | |
| Landscape battles | Upright only | Sideways layout: movement left, chips and blaster right. A phone held upright pauses and asks to be turned, with an option to play upright | Not tried on a real phone |
| Movement cooldown | None | 0.2 s per step, separate from energy | |
| Chips from an energy bar | 3-card hand drawn from a deck | Any chip in the folder, any time there is energy | |
| Capture Chip | Hold to catch | Costs 2 energy, works on a dazed Hexling in your lane, gives its chip | |
| Craft chips with Bits | Hexling chips only | Starter chips too, 30 Bits | |
| Deck balancing | Undecided | Folder of 6, one of each, as a placeholder | **Your decision** |
| Predicted PvP | None | Duel by room code through a local server: instant local steps, server correction, hostile input rejected | An online server; testing on real phones |

## Fixed along the way

- Standing still and firing the blaster wins no battle.
- In duels, blaster hits gave the rival a moment of immunity that blocked your chips.
- A made-up chip name could crash the rules.
- Normal battles were too short and the first ones too punishing.
- A tampered input could move a player several squares or crash the rules.
- A GPS jump counted as walking. Jumps over 200 m are now ignored.
- The title and the stats overlapped on a narrow phone.

## Pacing

A simple scripted player that dodges and uses chips, level 1, median of 40 battles each:

| Hexling | Length | Won | Health left (of 100) |
|---|---|---|---|
| Conelet | 30 s | 40 | 35 |
| Metermite | 38 s | 40 | 100 |
| Postling | 33 s | 40 | 28 |
| Hydratoad | 38 s | 40 | 100 |
| Signalynx | 57 s | 40 | 100 |
| Tramipede (boss) | 72 s | 40 | 60 |

Normal battles are inside the 30 to 60 second aim. A person will dodge worse or better than the script, so these need human playtests. The settings are `HP_SCALE` and `HEXLING_DAMAGE` in `core/battle.js`.

## Not checked

- No person has played this version, and it has not run on a real phone.
- The duel was tested between two simulated browsers on one computer, not over Wi-Fi or mobile data.
- Duel health (300) has not been playtested.

## Changed for existing saves

Saves still load. The deck becomes a folder with one of each chip, and extra copies count as spares for the Chip Trader.
