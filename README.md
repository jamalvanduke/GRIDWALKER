<img src="app/art/logo.svg" alt="Gridwalkers" width="560">

# Gridwalkers

An original AR walking game with real-time grid battles. Walk your streets as a Courier, meet Hexlings, and send in your Digitar to fight them. This is an early test build.

**[Play in your browser](https://jamalvanduke.github.io/GRIDWALKER/)** or **[install it on Android](#install-on-android)**.

<img src="docs/img/battle.jpg" alt="A Digitar facing Hex-Wall, a burning brick boar, on the battle grid" width="100%">

## What you do

- **Learn by doing.** Dee's practice fight teaches every button in about two minutes. After that, tap anything to see what it is, until you switch the notes off.
- **Explore.** Walk with GPS, or tap a street to move. Real streets work without GPS too: pick one of 21 South African towns, or search for any place. Find Hexlings, Data Nodes, Script Traders, Workshops and Relay Vaults.
- **Fight.** Dodge between tiles with the D-pad on the left and attack with the buttons on the right. Hold the Blaster for a charged shot.
- **Build a deck.** Carry 8 to 12 Scripts and hold four at a time. Hit a Hexling as it winds up to cancel its attack, or while it is stunned for extra damage. Short on RAM? Pay with health.
- **Unleash an Ultima.** There are ten ultimate attacks: six belong to Digitar bodies and four are won in play.
- **Capture.** Weaken a Hexling, then tap three spinning rings in time to raise your chance.
- **Customise.** Create your Courier, and fit your Digitar with new bodies and parts.
- **Duel a friend** on the same Wi-Fi (see [below](#duel-a-friend)).

| Map | Your deck |
|---|---|
| <img src="docs/img/map.jpg" alt="The map, with a Courier, Hexlings and Data Nodes" width="300"> | <img src="docs/img/deck.jpg" alt="The deck builder, showing Scripts" width="300"> |

| Ultima | Capture |
|---|---|
| <img src="docs/img/ultima.jpg" alt="The Full Throttle Ultima going off" width="420"> | <img src="docs/img/capture.jpg" alt="The capture lock: a gold arc spinning towards a pointer" width="420"> |

## Install on Android

**[Download gridwalkers.apk](https://github.com/jamalvanduke/GRIDWALKER/releases/download/v0.1.7/gridwalkers.apk)** (about 7 MB, test build). Other versions are on the [releases page](https://github.com/jamalvanduke/GRIDWALKER/releases).

1. Open this page on your Android phone and tap the download link.
2. Open the downloaded file. If Android asks, allow your browser to install apps.
3. Tap **Install**. Play Protect may warn that it does not know the developer.

The game asks for the camera and your location only when you turn those features on, and works without them. Real streets sends the area you are in, or the town you pick, to OpenStreetMap to fetch the map, rounded to about 200 m. A place you search for is sent there too. Nothing is sent until you choose on that screen. Joining Wi-Fi while walking with GPS marks a Terminal there; the game reads only that you are on Wi-Fi, not the network's name, and the list of places stays on your device.

The app loads the latest game each time it starts, so it needs a connection. Close and reopen it to get an update. To install v0.1.7 on a phone that already has Gridwalkers, copy your save code first (Menu, Settings), remove the old app, then paste the code into the new one. Removing the app erases its progress. A phone with v0.1.5 or v0.1.6 can keep it: it gets the same game updates, but does not vibrate.

On an iPhone, use the [browser version](https://jamalvanduke.github.io/GRIDWALKER/).

## Run it on a computer

On Windows, double-click `run.bat` (needs Node.js). Anywhere else:

    python3 -m http.server 8000

Open http://localhost:8000. To play on a phone with camera and GPS, upload `index.html`, `app/` and `core/` to an HTTPS site.

## Duel a friend

Online duels are not switched on yet. To duel on the same Wi-Fi, run `node tools/serve.js 8000 --lan` and open the printed address in the browser on two phones. The installed app cannot join these duels. Both tap **Duel a friend** and type the same room code. `--lan` lets anyone on that network connect, so use it only on a network you trust.

## Known limits

- It has not been tried on many phones yet. A phone without 3D graphics shows a flat battle.
- Progress is saved on your device only. A save code (Menu, Settings) moves it to another phone.
- The story and quests are written but not in the game yet.

## More

- [Focus group guide](docs/FOCUS_GROUP.md)
- [Game design](docs/GAME_DESIGN.md), [story](docs/STORY.md), [quests](docs/QUESTS.md) and [sound](docs/SOUND.md)
- [Glossary](docs/GLOSSARY.md) and [wishlist](docs/WISHLIST.md)
- [Architecture](docs/ARCHITECTURE.md), [code map and decisions](CLAUDE.md), [building the Android app](android-app/README.md) and [the online duel server](server/README.md)

## Contributing

Contributions are welcome, and using AI is allowed. See [CONTRIBUTING.md](CONTRIBUTING.md).
