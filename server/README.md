# Online duels

The duel server runs on Cloudflare Workers, so two phones can duel from anywhere. `worker.js` is the server,
`rooms.js` holds the duel rooms (also used by `tools/serve.js`), and `wrangler.toml` is the setup.

## Put it online

You need a free Cloudflare account. From this folder:

```
npx wrangler login
npx wrangler deploy
```

The first command opens a browser for you to approve. The second prints an address ending in `workers.dev`.
Put that address in `app/config.js` as `DUEL_SERVER`, then commit and push. **Duel a friend** then appears
in the game, including the installed Android app, with no new install.

To try it on your computer first: `npx wrangler dev`.

## Limits

- At most 20 rooms at once, 5 minutes a duel, and a room with one player closes after 10 minutes.
- Only the game's own site may connect (`ORIGINS` in `wrangler.toml`). That stops other websites, not a
  determined script. There are no accounts, so anyone who knows a room code can join it.
- The server receives only the room code, your list of scripts and your moves.
- Free plans have daily limits that change. Check them in the Cloudflare dashboard.
