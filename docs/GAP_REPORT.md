# Gap report: the game against The Bar

27 December 2026, second round. Compares the game with [BAR.md](BAR.md).

## Gaps found at the start of this round

| The Bar | State | Gap | Plan |
|---|---|---|---|
| Real-world, GPS-based overworld | GPS moves you over an invented city | No real streets | Optional real streets from OpenStreetMap |
| Biome spawns from real surroundings | Zones come from the invented city | Water and parks near you change nothing | Take zones from the same map data |
| Trade duplicates for random **or rare** rolls | 3 spares buy 1 random script | No way to aim for a rare script | A second trade that always gives a Hexling script |
| Art direction: painted anime (added later) | Hexlings, backgrounds and two courier hairstyles painted | Two hairstyles and the robot | Paint and cut them |

## Already met

Travel rewards, the daily target and Script Trader, the boot-in transition, flat landscape battles with movement left and attacks right, movement cooldown, scripts from a real-time energy bar, the Debug Script, scripts from exploring, crafting and the trader, toolkit size with copy limits, predicted duels with server correction, the courier creator and the four-part robot.

## After this round

- **Real streets:** the "Real streets" screen draws the map from OpenStreetMap, where you are with GPS or in any town you pick or search for without it. It says what is sent before you choose, rounds positions to about 200 m, and credits OpenStreetMap. Busy roads, private ways and pavements are left out.
- **Zones:** with real streets on, mapped water, parks and junctions set which Hexlings appear and how many.
- **Rare trade:** 5 spare scripts always give a Hexling script.

Limits:

- Parks and water mapped as large multi-part areas, and coastlines, are not read yet.
- The public Overpass server is fine for testing. A public launch needs its own map extract or a tile provider.
- Nothing stops a Hexling appearing near a school or on someone's property (see the wishlist).
- A real street map was tried from a desktop browser with a pretend position, never on a phone outdoors.

## Outside this code, or still your call

- **A real phone, outdoors:** camera, motion, GPS and landscape battles.
- **An online duel server:** duels are predicted and server-checked, but only run through a local server.
- **Deck balancing:** The Bar leaves it open. The game uses a toolkit of 6, one of each.

## Against the new Bar (with the pitch and naming rules)

| The Bar | State |
|---|---|
| Real-world navigation | Built: live GPS, compass-turned map, AR view. Not tried outdoors. AR markers follow direction only, not the ground |
| Gather resources at public landmarks | Built: Signal Posts, Workshops and Relay Vaults stand at mapped landmarks |
| Trader at a waypoint | Built: it takes over the nearest Signal Post |
| Dungeons and shops at special locations | Built: Relay Vaults and Workshops |
| Naming rules | Followed in the game and documents |
| Competitive PvP | Duels work through a local server only |
| Cooperative group encounters | **Not built.** Needs an online server |
| Territorial faction battles | **Not built.** Needs an online server and accounts |

