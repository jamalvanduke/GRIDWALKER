# The Bar: comprehensive wishlist and core specification

The owner's target for Gridwalkers. Where the game or `ARCHITECTURE.md` differs from this file, this file is the goal.

## Pitch

> A free-to-play, GPS-driven augmented reality (AR) creature-collecting game. Players explore the real world to discover and capture digital entities spawned at real-world locations, gather resources at public landmarks, and use those entities in cooperative group encounters, territorial faction battles, and competitive PvP.

## Naming rules

- Leave out other games' proper nouns, including: Pokémon, Pokémon GO, Niantic, Mega Man Battle Network, PokéStop, Poké Ball, Gym, Raid and Candy.
- Use functional terms: entities or Hexlings, waypoints or landmarks, capture chips or devices, control nodes, co-op boss fights, bits or upgrade resources.
- No look or sound borrowed from them: no red-and-white spheres, no copied creature silhouettes, no copied evolution or transition animations.

## 1. Overworld and exploration (AR / GPS)

- **Real-world map:** a GPS-based overworld using real-world navigation, moving and turning in real time, with an AR view.
- **Biome spawns:** Hexling density and types depend on the real-world environment or zone.
- **Travel rewards:** physical movement spawns encounters and charges terminal energy.
- **Chip Trader:** hit a daily moving target to unlock a temporary, local Chip Trader at a waypoint. Trade duplicate chips for random or rare rolls.
- **Chip cooldown:** each chip recharges after use (2 to 7 s by energy cost) so it cannot be spammed.
- **Wi-Fi Terminals:** each Wi-Fi connection you make in the real world becomes the location of a Terminal.
- **Special locations:** landmarks spawn dungeons (Relay Vaults) and shops (Workshops) for chip trading and forging.

## 2. Encounter transition

- **Boot-in hook:** selecting a Hexling in the AR overworld boots into a terminal, a seamless cyberpunk transition.
- **Combat view:** leaves AR completely for a classic 2D grid battle screen.
- **Landscape battles:** the battle sequence is played with the phone sideways. Movement is on the left; chips and the blaster are on the right.

## 3. Combat

- **Grid movement:** square-by-square steps on their own cooldown timer, separate from chip energy.
- **Chip use:** any chip that has recharged can be used at any time if there is energy, paid from a real-time charging bar rather than turn-based draws.
- **Winning and capturing:** drain a Hexling's HP to defeat it (gives Bits), or use a Capture Chip on a weakened one to tame it.

## 4. Progression and economy

- **Getting chips:** earn them by exploring, craft specific ones from dropped Bits, or roll at an unlocked Chip Trader.
- **Deck balancing (not decided):** capped folder size with copy limits, a point budget, or cooldowns by rarity.
- **Out of scope for now:** elemental affinities. Focus on the core loop.

## 5. Multiplayer and architecture (PvP ready)

- **Networking:** client-side prediction with server reconciliation, so local movement has no lag and PvP is validated fairly.
- **Tick rate:** cooldown-gated grid steps limit how often packets are sent and reduce the effect of latency.

## Where the game differs today

See [GAP_REPORT.md](GAP_REPORT.md).

## Courier and Digitar

- **Courier:** your player character, the one you walk with in the overworld.
- **Digitar:** your digital avatar, the one you play with in the terminal when you delete and debug viruses.

- A new player creates their courier: name, skin, hair, hair colour, jacket and headwear.
- The Digitar fights on the grid. It has four parts: head (special, limited uses), right arm (blaster), left arm (skill that recharges) and legs (health and step speed). Chips and the Capture Chip stay.
- Damage also wears down one part's armour. A broken part stops working until the battle ends; a broken right arm still fires weakly.
- Beating a Hexling earns one of its parts, fitted to the Digitar in the garage.
- All names and designs are our own.
