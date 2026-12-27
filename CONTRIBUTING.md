# Contributing to Gridwalkers

Everyone is welcome to contribute: code, art, balance, bug reports and ideas.

Ask questions, share ideas and find playtesters in [Discussions](https://github.com/jamalvanduke/GRIDWALKER/discussions). Report bugs in [Issues](https://github.com/jamalvanduke/GRIDWALKER/issues).

Looking for something to work on? Pick an item from [the wishlist](docs/WISHLIST.md).

## Using AI

AI tools are allowed for any part of a contribution. You are responsible for what you submit, so read it, run it and be ready to answer questions about it.

`CLAUDE.md` holds the design rules, code map and next steps. It is written for AI assistants and people alike, so point your tool at it first.

## How to send a change

1. Fork the repository and make a branch.
2. Make one focused change. For anything large, open an issue first so work does not overlap.
3. Run the game and the test:

       python3 -m http.server 8000

       pip install playwright && playwright install chromium
       python3 tests/smoke.py
       npm test

   On Windows, double-click `run.bat` to start the game.

4. Open a pull request that says what changed and how you tested it.

## Rules

- Everything must be original or yours to share. No names, characters, art, music or maps from any existing franchise; see the naming rules in `docs/BAR.md`. This applies to AI output too.
- Keep it working on a phone (battles sideways, everything else upright), and without camera, GPS or motion sensors.
- Never record or upload the camera feed.
- Keep existing saves loading.
- Do not commit passwords, keys or personal data.
