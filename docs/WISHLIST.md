# Gridwalkers wishlist

What we would like to build. **Now** unblocks everything else, **Next** makes the demo, **Later** can wait.

To take an item, say so in [Discussions](https://github.com/jamalvanduke/GRIDWALKER/discussions) first so two people do not do the same work. New ideas go in the Ideas category there.

Size: **S** an evening, **M** a few days, **L** a week or more. These are rough guesses.

## From The Bar

The core target is in [BAR.md](BAR.md). These are its wishes.

| Wish | Size | Done when |
|---|---|---|
| Put duels online | L | Two phones on mobile data finish a duel. The server is written (`server/`); it needs a Cloudflare account, a deploy and its address in `app/config.js` |

The rest of The Bar is built. See the [gap report](GAP_REPORT.md).

## Art direction

Chosen: **painted anime**. Crisp linework, cel shading with soft painted highlights, ornate but readable detail, on original characters only. Big paintings carry the look, and code draws whatever has no painting yet. Portraits, battle backgrounds and the courier are painted locally with FLUX.2 [klein]; see `app/art/README.md`.

| Wish | Size | Done when |
|---|---|---|
| Painted robot parts | M | All seven sets are painted and any mix of head, arms and legs lines up |
| Painted courier in every style | M | Each hairstyle and headwear choice has front, side and back paintings |
| Smoother courier walk | M | No seams show at the hips or boots while walking in any direction |
| Painted Hexling battle frames | L | Each Hexling has its own wind-up and attack paintings, not a squash and lean |
| Painted map | M | Buildings, trees and the Kiosk match the paintings |
| Painted script icons | S | Every script card has a painted icon |

## Overworld

The overworld is real-time AR map navigation, like the best location-based creature games, with our own art and names.

| Wish | Size | Done when |
|---|---|---|
| Live map: your real streets, moving and turning with you | L | Built: walk outdoors with a phone and it keeps up, facing the way you face |
| AR navigation: the camera with Hexlings and posts in their real directions | L | Built: outdoors, a marker stays put as you turn and grows as you approach |
| Markers stuck to the ground in AR (surface tracking) | L | A Hexling stays on one spot of pavement as you walk round it (needs ARCore in the Android app) |
| Tilted map that follows you, with a horizon and time-of-day sky | M | Built: check it on a phone |
| Range ring, radar pulse and a nearby-Hexling tracker | S | Built: check it on a phone |
| Data Nodes you spin for scripts | S | Built: check it on a phone |
| Pinch to zoom | S | Built: check it on a phone |
| Real streets without GPS | M | Built: a tester recognises their own town. Other countries work through search; a list of towns for each would help |
| A place search that can take a public launch | S | Our own search or a paid one. OpenStreetMap's free search is for light use only |
| Hexlings that wander and fade in and out | S | Spawns move about and leave after a while |
| Co-op boss fights | L | Two or more players fight one boss together (needs the online server) |
| Faction control nodes | L | Players join a faction and hold nodes at landmarks (needs the online server and accounts) |
| Relay Vaults and Workshops | M | Built: check they appear at sensible landmarks near you |
| Buddy rewards for distance | S | The robot finds Bits as you walk |

## Cinematic overworld

| Wish | Size | Done when |
|---|---|---|
| A cinematic, rain-soaked dusk overworld built from your real streets (brief below) | L | A real phone shows the scene below on real OpenStreetMap streets and stays smooth |

**The brief.** An elevated, tilted third-person camera (3/4 view) follows the Courier Kai and the Digitar Volt-Pup, a cyber-canine companion, through real streets at dusk after rain.

- **Streets:** built from OpenStreetMap geometry: street grids, crosswalks, brick and asphalt paving, curbs, traffic lights, bus stops, chain-link fences and blocks raised from building footprints. Street names sit in the ground itself. Park slopes, contour lines, stepped river embankments and distant bridges over a wide river.
- **Instanced props:** streetlights, parking meters, bins, bike racks, bus shelters and trees repeating into the distance.
- **Materials:** cracked wet asphalt with an oil sheen, porous wet concrete, weathered damp brick, matte waterproof fabric with reflective stitching on Kai's orange and charcoal jacket, and brushed, scratched, worn metal on Volt-Pup's armour.
- **Reflections:** puddles, wet paving and the river mirror headlights, streetlights, windows and data anomalies.
- **Light:** warm sodium streetlights, lit windows and shopfronts, traffic signals, a pulsing amber Bits cache at a corner, a blue Terminal beacon on the park plaza and a cyan 25 m scanning ring at Kai's feet.
- **Haze:** soft mist after rain that catches the coloured light and fades distant blocks.
- **Grade:** film-like shadows, warm sunset rim light against a cool sky, bloom on glowing points, faint grain, and slight motion blur on cars and Volt-Pup's walk.
- **Encounter:** 45 m ahead on a plaza, `HEX-CHRONO.py [0x2F]` glitches as an unstable red and orange anomaly with clock fragments and a pulsing warning boundary that lights the wet ground and trees.
- **HUD:** top bar `SECTOR_04 // OSM GPS SYNC // 24 SAT` and `LV. 08 KAI`, compass and radar minimap in a bottom corner, and the prompt `[!] ANOMALY DETECTED: JACK IN // 45m`.

**To settle before building**

- Volt-Pup walking beside Kai changes the earlier rule that the Digitar never walks the overworld.
- OpenStreetMap asks for visible credit on the map.
- "Photorealistic" differs from the painted anime art direction above.
- A phone will need lighter versions of the reflections, haze and blur than a rendered still shows.

## Graphics

| Wish | Size | Done when |
|---|---|---|
| Battles match the trailer | L | The blind review finds no criterion more than 1 point behind. Characters and their animation trail most |
| Smooth on a real phone | M | A battle holds a steady frame rate on a mid-range Android phone |

## Story, community and places

| Wish | Size | Done when |
|---|---|---|
| Journal, side quests and stamp book | M | Built: a tester finishes season one without help |
| Season two: Return to Sender | L | Its arc in [STORY.md](STORY.md) can be played |
| Quests that need a real place or another player | M | The place and code quests in [QUESTS.md](QUESTS.md) work, each with its easy way |
| Painted portraits for Dee, Pim and Ren | S | The Journal shows a face instead of a letter |
| Five season Hexlings (coast, mountain, farmland, heritage, market) | L | Each one in [GAME_DESIGN.md](GAME_DESIGN.md) is built and plays differently |
| First town trail with checked places | L | One town's places are visited, permitted and playable |
| A province passport and in-person swap cards | M | Both work without a server |
| Replay a network, and more networks | M | The Sluice can be run again and a second network exists |

## Now

| Wish | Size | Done when |
|---|---|---|
| Choose a license | S | A `LICENSE` file is in the repo |
| Try it on a real Android phone | S | Camera, motion and GPS are tested outdoors and problems are written up |
| Tune battle pacing | M | Human players' normal battles last 30-60 seconds and a first battle feels winnable |
| Split up `app/main.js` | M | City, encounter, battle screen, saves and sensors are separate files |

## Next

| Wish | Size | Done when |
|---|---|---|
| TypeScript and a build step | M | `core/` and `app/` are type-checked and the tests still pass |
| Android app | M | Built: check GPS and camera on a phone |
| Demo server | L | Two phones see the same Hexling and a faked result is refused |
| Tune duel health and script strength | M | Playtesters find duels fair and worth replaying |

## Later

| Wish | Size | Done when |
|---|---|---|
| Real streets on a phone | M | An outdoor walk follows real roads. Large parks, lakes and the coast are read now: check them in your own town |
| Our own street data | M | Real streets load when the public OpenStreetMap server is busy or down |
| Keep spawns safe | M | Built on real streets: nothing appears at schools, hospitals, graves, railways and similar. Check it in your own town. Private gardens are not marked on the map |
| More Hexlings and scripts | M | Each one is original and plays differently |
| Original music and sound | M | The city and battles have their own sound |
| iPhone app | M | The game installs on an iPhone (needs a Mac to build) |

## Not planned for the demo

Chat inside the game, trading, payments and background location.

## Rules for every wish

Everything must be original. The camera picture never leaves the phone, and existing saves keep loading. See `CONTRIBUTING.md` and `docs/ARCHITECTURE.md`.
