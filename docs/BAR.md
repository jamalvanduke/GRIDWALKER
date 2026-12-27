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

| The Bar | Today |
|---|---|
| Any chip, any time, if there is energy | A hand of 3 cards drawn from a deck of 4 to 8 |
| Movement has its own cooldown | Movement has no cooldown |
| Capture Chip on a weakened Hexling | Hold the Catch button |
| Battle leaves AR | The grid is drawn over the camera picture |
| Walking charges energy | Battle charge refills on a timer |
| Daily target unlocks a Chip Trader | Kiosks give a free card |
| Spawns depend on real places | Spawns are random in an invented city |
