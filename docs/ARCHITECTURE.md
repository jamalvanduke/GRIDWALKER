# Gridwalkers architecture

Status: proposed. Build step 1 is partly done, in plain JavaScript: rules and card data are in `core/`, screen code is in `app/`, and `createDuel()` runs a two-player battle with tests. Still to do: TypeScript and a build (needs package downloads), splitting `app/main.js` into screens, device and link, and checking determinism on a real phone. No duel screen or server exists yet, and duel health (300) has not been playtested.

Gridwalkers is played in a phone app that connects to a demo server. The phone draws the game and reads the sensors. The server decides what is where, who won and who owns what. Both run the same battle rules from one shared folder.

```mermaid
flowchart LR
  subgraph Phone app
    S[Sensors: GPS, camera, motion] --> UI[Screens and drawing]
    UI <--> C1[Shared core: rules]
    UI <--> N[Server link and offline queue]
  end
  subgraph Demo server
    API[API] <--> C2[Shared core: same rules]
    API <--> DB[(Database)]
    API <--> R[Duel rooms]
    R <--> C2
  end
  N <-- HTTPS --> API
  N <-- WebSocket, duels only --> R
```

## Decisions

| Area | Choice | Why |
|---|---|---|
| Language | TypeScript everywhere | App and server share code, and mismatches show up before the game runs. This replaces the prototype's "no build step" rule |
| App | Current web game, built with Vite and wrapped with Capacitor | Keeps the working canvas game and adds native location access. Android first |
| Server | Cloudflare Worker, D1 database, one Durable Object per duel | Runs TypeScript, has a free tier, and supports live connections |
| Rules | One shared `core/` with no screen, sound, clock or network code | The server can check any battle by replaying it |
| Demo accounts | Anonymous guest, random token kept on the phone | No email, password or real name to protect |

## Folders

```
core/     shared rules
  content/    cards, Hexlings and prices, as data
  battle/     createBattle(), step(), enemy behaviour
  world/      city, cells, spawns
  protocol.ts messages between app and server
app/      phone app
  screens/    map, encounter, battle, deck, Hexlings
  render/     sprites, battle view, city view
  device/     location, camera, orientation, sound
  link/       server calls, offline queue, local save
server/   API, database changes, duel rooms
tests/    core tests, server tests, smoke test
docs/
```

`app/` and `server/` may import `core/`. `core/` imports neither. A test fails the build if `core/` uses `document`, `window`, `fetch`, `Math.random` or `Date`.

## Battle core

This is the most important part to get right, because fair rewards and duels both depend on it.

- `createBattle(seed, sides, rulesVersion)` returns plain data. `step(state, inputs)` moves it on by one tick, at 30 ticks a second, and returns events such as `hit`, `blocked`, `dazed`, `won`.
- Deterministic: the same seed and inputs always give the same battle. All randomness comes from the seed, and every tie has a fixed order.
- Inputs are only: move, play card 1-3, throw on or off, catch on or off.
- The screen, sound and messages react to events. They never change the battle.
- Both sides are the same kind of object, facing opposite ways. A Hexling is a side controlled by rules, a player is a side controlled by inputs. That is what makes duels possible without a second battle system.
- Cards are data built from a few effects: `shot`, `area`, `heal`, `block`, `stun`, `push`, `delay`, `repeat`. All 14 current cards fit these. An unknown card is skipped, never a crash.

## How a Hexling battle works

1. The phone asks to start an encounter. The server checks the Hexling is there and the player is close enough.
2. The server returns a ticket: battle id, seed, Hexling, the player's deck, rules version, expiry.
3. The phone plays the battle on its own, so weak signal does not cause lag.
4. The phone sends its input log. The server replays it, then awards Bits and XP once per battle id.
5. With no signal, the log waits in the phone's queue until the ticket expires.

## How a duel works

1. One player creates a room and shares a short code. The other joins.
2. The room runs the battle. Phones send inputs, and the room returns confirmed state about 10 times a second.
3. Each phone shows its own moves at once and corrects itself if the room disagrees.
4. A dropped player has 10 seconds to reconnect, then forfeits.

Duels use fixed card levels, so skill and deck choice decide them.

## World

- The app takes position from one interface with three sources: GPS, tapping, and a recorded walk for tests.
- The city is divided into cells. The server works out each cell's Hexlings from the cell, the time slot and a secret, so all players see the same ones.
- The demo uses the invented city. Real streets replace it later behind the same interface.

## Server API

| Call | Purpose |
|---|---|
| `POST /v1/guest` | Create a guest player |
| `GET /v1/me` | Deck, cards, Bits, level |
| `POST /v1/nearby` | Hexlings and kiosks around a cell |
| `POST /v1/encounters` | Start a battle, returns the ticket |
| `POST /v1/battles/{id}/result` | Send the input log, receive rewards |
| `PUT /v1/deck`, `POST /v1/forge`, `POST /v1/upgrade` | Spend Bits, change deck |
| `/v1/duels/{code}` (WebSocket) | Live duel |

Database tables: `players`, `cards`, `bits`, `decks`, `battles`. Forging, upgrading and rewards each happen in one transaction.

Every request carries the rules version. If it is too old, the app asks the player to update.

The prototype's `gridwalkers` save keeps working as offline practice. Server progress starts fresh, because a save on the phone can be edited.

## Safety and privacy

- The camera picture never leaves the phone.
- Send the coarse cell for nearby lookups. Send exact position only to start an encounter, and do not store it.
- No Hexlings on roads, private property or schools. Pause encounters at driving speed.
- Before adding accounts, chat or a public launch, get advice on privacy law and on children using the game.

## Free limits for the demo

Checked 27 December 2026.

- Duel rooms: 13,000 GB-seconds a day at 128 MB a room, about 28 hours of room time, or roughly 1,700 one-minute duels. Requests are capped at 100,000 a day.
- Database: 5 million rows read and 100,000 written a day, 5 GB stored.
- Android builds: GitHub's standard build machines are free for public repositories.

## Moving from the prototype

| Now in `index.html` | Goes to |
|---|---|
| `ART`, `spr()` | `app/render` |
| `ST`, `CR`, prices | `core/content` |
| `USE`, `attack()`, `startFight()`, `stepFight()` | `core/battle` |
| `drawFight()` | `app/render` |
| `road()`, `route()`, `spawn()` | `core/world` |
| `walkTo()`, GPS handler, `orient()`, `camOn()` | `app/device` |
| `finish()` rewards | `server`, with an offline copy for practice |

The battle section currently mixes rules with 13 random calls, 9 sounds and 6 screen messages in 55 lines. Separate those first.

## Build order

| Step | Build | Done when |
|---|---|---|
| 1 | Shared core and folder split | The same seed and inputs give the same result in Node and on a phone, and the smoke test passes |
| 2 | Android app | Camera, motion and GPS work outdoors on a real phone |
| 3 | Pacing playtests | People choose cards and catches on purpose, and normal battles last 30-60 seconds |
| 4 | Demo server | Two phones see the same Hexling, and a faked result is refused |
| 5 | Duels by code | Two phones on mobile data finish a duel |
| 6 | Real streets | A walk in the first test area works, with OpenStreetMap credited |

Not in the demo: chat, trading, payments, iPhone, background location.

## Pacing problem to fix in step 3

A simple bot with the starter deck, 27 December 2026:

| Hexling | Cards and throwing | Throwing only |
|---|---|---|
| Conelet | 4 s | 9 s |
| Metermite | 6 s | 11 s |
| Postling | 6 s | 10 s |
| Hydratoad | 9 s | 15 s |
| Signalynx | 11 s | 24 s |
| Tramipede (boss) | 23 s | 37 s |

The bot aims better than a person, and each figure comes from only one or two battles. Even so, it won every one, including the boss, by holding Throw. Cards and catching need to matter more than holding a button.
