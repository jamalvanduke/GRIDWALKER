# Gridwalkers

An original AR walking game with real-time grid battles. This is an early proof of concept.

On Windows, double-click `run.bat` (needs Node.js). Anywhere else:

    python3 -m http.server 8000

Open http://localhost:8000. To play on a phone with camera and GPS, upload `index.html`, `app/` and `core/` to an HTTPS site.

To duel, run `node tools/serve.js 8000 --lan` and open the printed address on two phones on the same Wi-Fi. Both tap **Duel a friend** and type the same room code. `--lan` lets anyone on that network connect, so use it only on a network you trust.

An Android app is built by GitHub from the same code: see `android-app/README.md`.

What is built and what is not: `docs/GAP_REPORT.md`. Design decisions, code map and next steps are in `CLAUDE.md`.

## Contributing

Contributions are welcome, and using AI is allowed. See `CONTRIBUTING.md`.
