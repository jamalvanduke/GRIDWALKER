// Duel rooms. Two players join with the same code; the server's battle is the truth and each
// player predicts their own (see core/netcode.js). Used by tools/serve.js and server/worker.js,
// so it takes plain peers ({ send(text), close() }) and knows nothing about sockets.
import { createServer } from '../core/netcode.js';
import { TICK, DECK_MAX } from '../core/battle.js';
import { ULT } from '../core/ultimas.js';

const MAX_SECONDS = 300, MAX_WAIT = 600, MAX_MESSAGE = 4000;
export const roomCode = code => /^[a-z0-9]{1,12}$/i.test(code) ? code.toLowerCase() : null;

export function createRooms({ max = 50 } = {}) {
  const rooms = new Map();

  function finish(room) {
    clearInterval(room.timer); clearTimeout(room.wait);
    if (rooms.get(room.code) === room) rooms.delete(room.code);
    room.players.forEach(p => p.peer.close());
  }

  function start(room) {
    clearTimeout(room.wait);
    const options = { seed: crypto.getRandomValues(new Uint32Array(1))[0] >>> 1, decks: room.players.map(p => p.deck), ultimas: room.players.map(p => p.ultima) };
    const match = createServer(options), send = text => room.players.forEach(p => p.peer.send(text));
    room.players.forEach((p, side) => p.peer.send(JSON.stringify({ type: 'start', side, options })));
    let next = Date.now(), ticks = 0;
    room.match = match;
    room.timer = setInterval(() => {
      // Timers are coarse, so run as many ticks as real time says are due.
      for (let n = 0; next <= Date.now() && n < 10; n++, next += TICK * 1000) {
        const snapshot = match.advance();
        send(JSON.stringify({ type: 'snap', snapshot }));
        if (match.state.done || ++ticks > MAX_SECONDS / TICK) return finish(room);
      }
    }, 10);
  }

  return {
    get size() { return rooms.size; },
    /** One connection asking for room `code`. Returns what to call when it speaks and when it goes. */
    connect(code, peer) {
      let player = null, room = null;
      return {
        message(text) {
          let m;
          if (typeof text !== 'string' || text.length > MAX_MESSAGE) return;
          try { m = JSON.parse(text); } catch { return; }
          if (player) return room.match?.receive(room.players.indexOf(player), m?.input);
          if (!Array.isArray(m?.deck)) return;
          room = rooms.get(code);
          if (!room && rooms.size < max) {
            rooms.set(code, room = { code, players: [] });
            const waiting = room;
            room.wait = setTimeout(() => finish(waiting), MAX_WAIT * 1000);
          }
          if (!room || room.players.length > 1) { peer.send(JSON.stringify({ type: 'full' })); return peer.close(); }
          player = { peer, deck: m.deck.filter(k => typeof k === 'string').slice(0, DECK_MAX), ultima: typeof m.ultima === 'string' && Object.hasOwn(ULT, m.ultima) ? m.ultima : null };
          room.players.push(player);
          if (room.players.length === 2) start(room);
        },
        closed() {
          if (!player || rooms.get(room.code) !== room) return;
          room.players.filter(p => p !== player).forEach(p => p.peer.send(JSON.stringify({ type: 'left' })));
          finish(room);
        }
      };
    }
  };
}
