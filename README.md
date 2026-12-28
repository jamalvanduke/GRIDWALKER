<img src="app/art/logo.svg" alt="Gridwalkers" width="560">

# Gridwalkers

An original AR walking game with real-time grid battles. This is an early proof of concept.

## Install on Android

**[Download gridwalkers.apk](https://github.com/jamalvanduke/GRIDWALKER/releases/download/v0.1.5/gridwalkers.apk)** (about 4 MB, test build). Other versions are on the [releases page](https://github.com/jamalvanduke/GRIDWALKER/releases).

1. Open this page on your Android phone and tap the download link.
2. Open the downloaded file. If Android asks, allow your browser to install apps.
3. Tap **Install**. Play Protect may warn that it does not know the developer.

The game asks for the camera and your location only when you turn those features on, and works without them. Real streets, if you agree to it, sends your position rounded to about 200 m to OpenStreetMap to fetch the map. Joining Wi-Fi while walking with GPS marks a Terminal there; the game reads only that you are on Wi-Fi, not the network's name, and the list of places stays on your device.

To move to a newer test build, remove the old app first. This erases your progress.

On Windows, double-click `run.bat` (needs Node.js). Anywhere else:

    python3 -m http.server 8000

Open http://localhost:8000. To play on a phone with camera and GPS, upload `index.html`, `app/` and `core/` to an HTTPS site.

To duel, run `node tools/serve.js 8000 --lan` and open the printed address on two phones on the same Wi-Fi. Both tap **Duel a friend** and type the same room code. `--lan` lets anyone on that network connect, so use it only on a network you trust.

How the Android app is built: `android-app/README.md`.

What is built and what is not: `docs/GAP_REPORT.md`. Design decisions, code map and next steps are in `CLAUDE.md`.

## Contributing

Contributions are welcome, and using AI is allowed. See `CONTRIBUTING.md`.
