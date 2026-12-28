# Gap report: the game against The Bar

28 December 2026. Compares the game with [BAR.md](BAR.md). "Built" means it passes the automatic tests on a desktop computer. Nothing here has been tried on a real phone outdoors.

## Gaps found at the start of this round, and what was done

| The Bar | Gap | Now |
|---|---|---|
| Main story and quests | Written, but not in the game | Built: season one (twelve quests), thirteen side quests and a stamp book, in a new Journal |
| Safe places only | Hexlings could appear at a school or a hospital | Built: on real streets nothing appears in or beside places on the keep-out list |
| Landmarks have a kind | A landmark was only a name | Built: eight kinds, read from the map |
| Real surroundings set the Hexlings | Large lakes, large parks and the coast were not read | Built |
| Graphics match the trailer | Nine of thirteen criteria trailed by more than 1 point | Closer, not met: see below |
| Works on a poor connection | If one file did not arrive, the player got a dead screen | Built: a short message and a "Try again" button |

## Graphics, by blind review

Reviewers scored the trailer and the game out of 10 without being told which was which. Each round had a new reviewer, and the game was improved between rounds. A criterion passes when the game trails by 1 point or less.

| Round | Game | Trailer | Gap | Criteria that trail by more than 1 |
|---|---|---|---|---|
| 1 | 6.0 | 7.4 | 1.4 | 9 of 13 |
| 2 | 6.3 | 7.5 | 1.2 | 7 |
| 3 | 6.7 | 7.4 | 0.7 | 4 |
| 4 | 6.6 | 7.3 | 0.7 | 7 |
| 5 | 6.8 | 7.0 | 0.1 | 5 |

Read these with care. Reviewers differ by a point or more on a single criterion, so the trend says more than any one score. In round 5 the trailer also lost points for things it hardly shows, such as a full capture and the player's health. The averages are rounded; the gap was worked out before rounding.

Round 5 in full:

| Criterion | Game | Trailer | Result |
|---|---|---|---|
| Character rendering | 6.5 | 8.5 | Trails |
| Enemy rendering | 7 | 8.5 | Trails |
| Character animation | 5.5 | 7 | Trails |
| Enemy animation | 6.5 | 7 | Passes |
| Arena and depth | 6.5 | 8 | Trails |
| Grid | 8.5 | 6 | Ahead |
| Lighting and contrast | 7 | 8 | Passes |
| Attacks and impacts | 7.5 | 7 | Ahead |
| Tile effects | 7 | 7.5 | Passes |
| Capture | 8 | 4.5 | Ahead |
| Pacing | 6 | 7 | Passes |
| On-screen controls and readouts | 7 | 4 | Ahead |
| Camera and framing | 6 | 7.5 | Trails |

What is left is not a matter of settings:

- **The Digitar's model:** separate fingers, and wear and seams that follow the edges of each plate. It needs a more detailed model with painted textures.
- **Steps:** a step is one stance that slides, with an afterimage. It needs new poses: push off, pass, land.
- **Hexling surfaces:** the fox's fur and the boar's bricks need finer textures.
- **The room:** lit props at the sides, between the grid and the screens.
- **Size on screen:** the controls take about a quarter of the height, so the fighters stay smaller than in a trailer that has none.

## Still open

| The Bar | State | What it needs |
|---|---|---|
| PvP on phones | Duels work through a local server. The online server is written, not running | A Cloudflare account, then a deploy (see [server/README.md](../server/README.md)) |
| Co-op group encounters | Not built | The online server |
| Territorial faction battles | Not built | The online server and player accounts |
| Markers fixed to the ground in AR | Markers follow direction only | ARCore in the Android app |
| Dungeons | One network, played once | A way to replay it, and a second network |
| A real phone, outdoors | Not tried | Someone to walk with it: GPS, camera, motion, heat and battery, and frame rate in battle |
| Numbers that people have tried | None | Playtests ([FOCUS_GROUP.md](FOCUS_GROUP.md)) |

## Known limits

- **Street data comes from a free public server.** It was busy or unreachable during much of this round, and the old request was refused as often as the new one. The new request was answered once, for Soweto. The game keeps the invented city when the server does not answer. A public launch needs its own street data.
- **The keep-out list is only as good as the map.** A school that nobody has added to OpenStreetMap is not avoided, and private gardens are not marked at all.
- **Quests that need a real place or another player are not built.** The ones in the game all have a way to finish anywhere.
