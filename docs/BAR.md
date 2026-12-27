# The Bar: core specification

The owner's target for Gridwalkers. Where the game or `ARCHITECTURE.md` differs from this file, this file is the goal.

## 1. Overworld and exploration (AR / GPS)

- **Real-world map:** a GPS-based overworld, like location-based creature games.
- **Biome spawns:** Hexling density and types depend on the real-world environment or zone.
- **Travel rewards:** physical movement spawns encounters and charges terminal energy.
- **Chip Trader:** hit a daily moving target to unlock a temporary, local Chip Trader. Trade duplicate chips for random or rare rolls.

## 2. Encounter transition

- **Boot-in hook:** selecting a Hexling in the AR overworld boots into a terminal, a seamless cyberpunk transition.
- **Combat view:** leaves AR completely for a classic 2D grid battle screen.
- **Landscape battles:** the battle sequence is played with the phone sideways. Movement is on the left; chips and the blaster are on the right.

## 3. Combat

- **Grid movement:** square-by-square steps on their own cooldown timer, separate from chip energy.
- **Chip use:** any chip can be used at any time if there is energy, paid from a real-time charging bar rather than turn-based draws.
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

## Robot and courier (added after the first spec)

- A new player creates their courier: name, skin, hair, hair colour, jacket and headwear.
- The courier's robot fights on the grid. It has four parts: head (special, limited uses), right arm (blaster), left arm (skill that recharges) and legs (health and step speed). Chips and the Capture Chip stay.
- Damage also wears down one part's armour. A broken part stops working until the battle ends; a broken right arm still fires weakly.
- Beating a Hexling earns one of its parts, fitted in the Garage.
- All names and designs are our own.
