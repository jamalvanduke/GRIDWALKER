import { test, mock } from 'node:test';
import assert from 'node:assert/strict';
import { createRooms, roomCode } from '../server/rooms.js';
import worker from '../server/worker.js';

const peer = () => { const p = { got: [], open: true, send: t => p.got.push(JSON.parse(t)), close: () => { p.open = false; } }; return p; };
const join = (rooms, code) => { const p = peer(), link = rooms.connect(code, p); link.message(JSON.stringify({ deck: ['dart', 5] })); return { p, link }; };

test('two players with one code start a duel and get snapshots; a third is turned away', () => {
  mock.timers.enable({ apis: ['setInterval', 'setTimeout', 'Date'] });
  const rooms = createRooms(), a = join(rooms, 'abc'), b = join(rooms, 'abc'), c = join(rooms, 'abc');
  assert.deepEqual([a.p.got[0].side, b.p.got[0].side], [0, 1]);
  assert.deepEqual(a.p.got[0].options.decks, [['dart'], ['dart']]);
  assert.deepEqual([c.p.got[0].type, c.p.open], ['full', false]);
  mock.timers.tick(100);
  assert.equal(b.p.got.at(-1).type, 'snap');
  a.link.closed();
  assert.equal(b.p.got.at(-1).type, 'left');
  assert.equal(rooms.size, 0);
  mock.timers.reset();
});

test('the number of rooms is limited and a lonely room closes', () => {
  mock.timers.enable({ apis: ['setInterval', 'setTimeout', 'Date'] });
  const rooms = createRooms({ max: 1 }), a = join(rooms, 'one'), b = join(rooms, 'two');
  assert.equal(b.p.got[0].type, 'full');
  mock.timers.tick(600_000);
  assert.deepEqual([rooms.size, a.p.open], [0, false]);
  mock.timers.reset();
});

test('the online server answers only the game site', async () => {
  const ask = (path, origin, headers = {}) => worker.fetch(new Request('https://duel.example' + path, { headers: { Origin: origin, ...headers } }), {});
  const game = 'https://jamalvanduke.github.io';
  assert.equal((await ask('/duel-info', game)).headers.get('Access-Control-Allow-Origin'), game);
  assert.equal((await ask('/duel-info', 'https://evil.example')).headers.get('Access-Control-Allow-Origin'), null);
  assert.equal((await ask('/duel?room=abc', 'https://evil.example', { Upgrade: 'websocket' })).status, 403);
  assert.equal((await ask('/duel?room=a%20b', game, { Upgrade: 'websocket' })).status, 400);
  assert.equal(roomCode('AbC'), 'abc');
});
