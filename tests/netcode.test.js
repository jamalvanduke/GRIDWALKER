import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createServer, createClient } from '../core/netcode.js';
import { createDuel, step } from '../core/battle.js';

const options = { seed: 5, decks: [['dart', 'lamp'], ['dart', 'sweep']] };

// Runs both players over a link that is `lag` ticks slow each way.
function match(lag, ticks, script) {
  const server = createServer(options), clients = [createClient(0, options), createClient(1, options)];
  const up = [], down = [], seen = [];
  for (let t = 0; t < ticks; t++) {
    clients.forEach((c, side) => up.push({ at: t + lag, side, m: c.input(script(side, t)).message }));
    for (const x of up.filter(x => x.at == t)) server.receive(x.side, x.m);
    down.push({ at: t + lag, snap: server.advance() });
    for (const x of down.filter(x => x.at == t)) clients.forEach(c => c.receive(x.snap));
    seen.push(clients.map((c, side) => (side ? c.state.en[0] : c.state.p).c));
  }
  return { server, clients, down, seen };
}

test('your own step shows at once, stays put, and the server agrees', () => {
  const { server, clients, down, seen } = match(6, 60, (side, t) => ({ actions: side == 0 && t == 20 ? [{ move: [1, 0] }] : [] }));
  assert.equal(seen[19][0], 1);
  assert.ok(seen.slice(20).every(([c]) => c == 2), 'no rubber-banding');
  assert.equal(server.state.p.c, 2);
  for (const x of down) clients.forEach(c => c.receive(x.snap));
  assert.ok(clients[0].pending <= 13, 'only unconfirmed inputs are kept');
});
test('once inputs stop arriving, both players hold exactly the server state', () => {
  const server = createServer(options), clients = [createClient(0, options), createClient(1, options)];
  clients.forEach((c, side) => server.receive(side, c.input({ actions: [{ play: 0 }], shot: true }).message));
  const snap = server.advance();
  for (const c of clients) { c.receive(snap); assert.deepEqual(c.state, server.state); assert.equal(c.pending, 0); }
});
test('tampered input cannot teleport, flood, replay or crash', () => {
  const server = createServer(options);
  server.receive(0, { seq: 1, actions: [{ move: [9, 9] }] });
  server.advance();
  assert.deepEqual([server.state.p.c, server.state.p.r], [2, 4]);
  server.receive(0, { seq: 1, actions: [{ move: [1, 0] }] });
  server.receive(0, { seq: 2, actions: [{ play: 'length' }, { play: 99 }, null, 'x', { move: 'ab' }] });
  server.receive(0, null);
  assert.doesNotThrow(() => { server.advance(); server.advance(); });
  const s = createDuel(options);
  assert.doesNotThrow(() => step(s, { actions: [{ play: '__proto__' }] }));
});
test('a burst of late inputs is caught up', () => {
  const server = createServer(options);
  for (let seq = 1; seq <= 30; seq++) server.receive(0, { seq, actions: [] });
  assert.ok(server.advance().ack[0] >= 24);
});
