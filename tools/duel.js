// Duel rooms for local play. Two players join with the same code; this server's
// battle is the truth and each player predicts their own (see core/netcode.js).
import { randomInt } from 'node:crypto';
import { accept } from './socket.js';
import { createServer } from '../core/netcode.js';
import { TICK, FOLDER } from '../core/battle.js';

const MAX_ROOMS = 50, MAX_SECONDS = 300;
const rooms = new Map();

function start(room) {
  const options = { seed: randomInt(2 ** 31), decks: room.players.map(p => p.deck) };
  const match = createServer(options);
  room.players.forEach((p, side) => p.send(JSON.stringify({ type: 'start', side, options })));
  let next = performance.now(), ticks = 0;
  room.match = match;
  room.timer = setInterval(() => {
    // Timers are coarse, so run as many ticks as real time says are due.
    for (let n = 0; next <= performance.now() && n < 10; n++, next += TICK * 1000) {
      const snapshot = match.advance(), text = JSON.stringify({ type: 'snap', snapshot });
      room.players.forEach(p => p.send(text));
      if (match.state.done || ++ticks > MAX_SECONDS / TICK) return finish(room);
    }
  }, 10);
}

function finish(room) {
  clearInterval(room.timer);
  rooms.delete(room.code);
  room.players.forEach(p => p.close());
}

export function upgrade(req, socket) {
  const url = new URL(req.url, 'http://x'), code = url.searchParams.get('room') || '';
  if (url.pathname !== '/duel' || !/^[a-z0-9]{1,12}$/i.test(code)) return socket.destroy();
  let player = null, room = null;
  const peer = accept(req, socket, text => {
    let m;
    try { m = JSON.parse(text); } catch { return; }
    if (player) return room.match?.receive(room.players.indexOf(player), m?.input);
    if (!Array.isArray(m?.deck)) return;
    room = rooms.get(code.toLowerCase());
    if (!room && rooms.size < MAX_ROOMS) rooms.set(code.toLowerCase(), room = { code: code.toLowerCase(), players: [] });
    if (!room || room.players.length > 1) { peer.send(JSON.stringify({ type: 'full' })); return peer.close(); }
    player = { ...peer, deck: m.deck.filter(k => typeof k === 'string').slice(0, FOLDER) };
    room.players.push(player);
    if (room.players.length === 2) start(room);
  }, () => {
    if (!player || !rooms.has(room.code) || rooms.get(room.code) !== room) return;
    room.players.filter(p => p !== player).forEach(p => p.send(JSON.stringify({ type: 'left' })));
    finish(room);
  });
}
