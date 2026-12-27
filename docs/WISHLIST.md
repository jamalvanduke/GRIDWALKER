# Gridwalkers wishlist

What we would like to build. **Now** unblocks everything else, **Next** makes the demo, **Later** can wait.

To take an item, say so in [Discussions](https://github.com/jamalvanduke/GRIDWALKER/discussions) first so two people do not do the same work. New ideas go in the Ideas category there.

Size: **S** an evening, **M** a few days, **L** a week or more. These are rough guesses.

## From The Bar

The core target is in [BAR.md](BAR.md). These are its wishes.

| Wish | Size | Done when |
|---|---|---|
| Decide how chip folders are balanced | S | One of folder limits, point budget or rarity cooldowns is chosen. Today: 6 chips, one of each |
| Put duels online | L | Two phones on mobile data finish a duel, not only on one home network |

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
| Painted chip icons | S | Every chip card has a painted icon |

## Now

| Wish | Size | Done when |
|---|---|---|
| Choose a license | S | A `LICENSE` file is in the repo |
| Try it on a real Android phone | S | Camera, motion and GPS are tested outdoors and problems are written up |
| Run the tests on every pull request | S | A failing test shows on the pull request |
| Tune battle pacing | M | Human players' normal battles last 30-60 seconds and a first battle feels winnable |
| Split up `app/main.js` | M | City, encounter, battle screen, saves and sensors are separate files |

## Next

| Wish | Size | Done when |
|---|---|---|
| TypeScript and a build step | M | `core/` and `app/` are type-checked and the tests still pass |
| Android app | M | The game installs on a phone and uses its location |
| Demo server | L | Two phones see the same Hexling and a faked result is refused |
| Tune duel health and chip strength | M | Playtesters find duels fair and worth replaying |
| Upgradeable starter chips | S | There is a way to upgrade the seven starting chips |

## Later

| Wish | Size | Done when |
|---|---|---|
| Real streets on a phone | M | An outdoor walk follows real roads, and large parks, water areas and coastline show up |
| Keep spawns safe | M | No Hexlings on roads, private property or schools |
| More Hexlings and chips | M | Each one is original and plays differently |
| Original music and sound | M | The city and battles have their own sound |
| iPhone app | M | The game installs on an iPhone (needs a Mac to build) |

## Not planned for the demo

Chat inside the game, trading, payments and background location.

## Rules for every wish

Everything must be original. The camera picture never leaves the phone, and existing saves keep loading. See `CONTRIBUTING.md` and `docs/ARCHITECTURE.md`.
