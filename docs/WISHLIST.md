# Gridwalkers wishlist

What we would like to build. **Now** unblocks everything else, **Next** makes the demo, **Later** can wait.

To take an item, say so in [Discussions](https://github.com/jamalvanduke/GRIDWALKER/discussions) first so two people do not do the same work. New ideas go in the Ideas category there.

Size: **S** an evening, **M** a few days, **L** a week or more. These are rough guesses.

## From The Bar

The core target is in [BAR.md](BAR.md). These are its wishes.

| Wish | Size | Done when |
|---|---|---|
| Decide how decks are balanced | S | One of folder limits, point budget or rarity cooldowns is chosen |
| Chips from an energy bar | M | Any chip in the folder can be used when there is enough energy, with no drawing |
| Movement cooldown | S | Steps are limited by their own timer, separate from energy, and tested in `core/` |
| Capture Chip | M | A weakened Hexling is tamed by using the chip, replacing hold-to-catch |
| Boot-in transition | M | Picking a Hexling plays a terminal boot and leaves the camera view |
| 2D battle screen | M | Battles use a flat grid with no camera behind it |
| Travel rewards | M | Walking spawns encounters and charges terminal energy |
| Chip crafting with Bits | S | A chosen chip can be crafted from dropped Bits |
| Daily target and Chip Trader | L | Reaching the target opens a temporary local trader that swaps duplicates for random chips |
| Biome spawns | L | Type and density of Hexlings follow the real surroundings |
| Predicted PvP | L | Your own moves show at once and the server corrects them when needed |

## Now

| Wish | Size | Done when |
|---|---|---|
| Choose a license | S | A `LICENSE` file is in the repo |
| Put the game online with HTTPS | S | A phone can open it from a link |
| Try it on a real Android phone | S | Camera, motion and GPS are tested outdoors and problems are written up |
| Run the tests on every pull request | S | A failing test shows on the pull request |
| Fix battle pacing | M | Normal battles last 30-60 seconds and holding Throw alone is not enough to win |
| Split up `app/main.js` | M | City, encounter, battle screen, saves and sensors are separate files |

## Next

| Wish | Size | Done when |
|---|---|---|
| TypeScript and a build step | M | `core/` and `app/` are type-checked and the tests still pass |
| Android app | M | The game installs on a phone and uses its location |
| Duel screen on one device or test link | M | Two people can play `createDuel()` and each sees their own side at the bottom |
| Demo server | L | Two phones see the same Hexling and a faked result is refused |
| Duels by room code | L | Two phones on mobile data finish a duel |
| Tune duel health and card strength | M | Playtesters find duels fair and worth replaying |
| Upgradeable starter chips | S | There is a way to earn Bits for the seven starting cards |

## Later

| Wish | Size | Done when |
|---|---|---|
| Real streets from OpenStreetMap | L | A walk in a test area follows real roads, with OpenStreetMap credited |
| Keep spawns safe | M | No Hexlings on roads, private property or schools |
| More Hexlings and cards | M | Each one is original and plays differently |
| Original music and sound | M | The city and battles have their own sound |
| iPhone app | M | The game installs on an iPhone (needs a Mac to build) |

## Not planned for the demo

Chat inside the game, trading, payments and background location.

## Rules for every wish

Everything must be original. The camera picture never leaves the phone, and existing saves keep loading. See `CONTRIBUTING.md` and `docs/ARCHITECTURE.md`.
