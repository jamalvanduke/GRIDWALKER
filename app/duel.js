// The phone's end of a duel: the socket, the predicted copy and the view of it.
import { createClient } from '../core/netcode.js';
import { DUEL_SERVER } from './config.js';

let server = ''; // empty: the site the game came from
/** Looks for a duel server: this site first, then the online one. Resolves to true if there is one. */
export async function findDuels(online = DUEL_SERVER) {
  for (const base of online ? ['', online] : ['']) {
    const info = await fetch(base ? base + '/duel-info' : 'duel-info').then(r => r.ok && r.json()).catch(() => null);
    if (info?.duels) { server = base; return true; }
  }
  return false;
}

/** Each player sees themselves on their own side as player 0, so side 1 gets the board mirrored. */
export function view(state, side) {
  const me = side ? state.en[0] : state.p, foe = side ? state.p : state.en[0];
  if (!side) return { me, foe, tel: state.tel, pr: state.pr, blk: state.blk, tiles: state.tiles, off: state.off, fork: state.fork };
  const id = n => n < 2 ? 1 - n : n, turn = list => list.map((_, i) => list[i - i % 6 + 5 - i % 6]); // decoys keep their own ids
  const unit = u => u && { ...u, id: id(u.id), side: 1 - u.side, r: 5 - u.r };
  return {
    me: unit(me), foe: unit(foe), blk: state.blk.map(b => ({ ...b, side: 1 - b.side })),
    tel: state.tel.map(t => ({ ...t, cells: t.cells.map(([c, r]) => [c, 5 - r]) })),
    pr: state.pr.map(q => ({ ...q, id: id(q.id), side: 1 - q.side, y: 5 - q.y, v: -q.v })),
    tiles: turn(state.tiles), off: turn(state.off), fork: state.fork.map(unit)
  };
}
/** The same for an event: 'hurt' is always you, 'hit' always the other player. */
export function mirror(v, side) {
  if (!side) return v;
  const m = { ...v, type: v.type === 'hit' ? 'hurt' : v.type === 'hurt' ? 'hit' : v.type };
  if ('r' in v) m.r = 5 - v.r;
  if ('y' in v) m.y = 5 - v.y;
  if (v.id < 2) m.id = 1 - v.id;
  if (v.from) m.from = [v.from[0], 5 - v.from[1]];
  if ('side' in v) m.side = 1 - v.side;
  if (v.cells) m.cells = v.cells.map(([c, r]) => [c, 5 - r]);
  return m;
}

/** `on` has waiting(), start(), events(list, fromServer), over(won) and lost(reason). */
export function joinDuel(code, deck, ultima, on) {
  const at = new URL(server || location.origin);
  const socket = new WebSocket(`${at.protocol === 'https:' ? 'wss' : 'ws'}://${at.host}/duel?room=${encodeURIComponent(code)}`);
  const duel = { side: 0, client: null, done: false,
    send(input) {
      if (!duel.client || duel.done || socket.readyState !== 1) return;
      const { message, events } = duel.client.input(input);
      socket.send(JSON.stringify({ input: message }));
      on.events(events, false);
    },
    leave() { duel.done = true; socket.close(); }
  };
  const fail = reason => { if (!duel.done) { duel.done = true; on.lost(reason); } };
  socket.onopen = () => { socket.send(JSON.stringify({ deck, ultima })); on.waiting(); };
  socket.onclose = () => fail('The connection closed.');
  socket.onmessage = e => {
    const m = JSON.parse(e.data);
    if (m.type === 'full') return fail('That room is full.');
    if (m.type === 'left') return fail('The other player left.');
    if (m.type === 'start') { duel.side = m.side; duel.client = createClient(m.side, m.options); return on.start(); }
    const { snapshot } = m;
    duel.client.receive(snapshot);
    on.events(snapshot.events, true);
    if (snapshot.state.done && !duel.done) { duel.done = true; on.over(snapshot.state.lost === !!duel.side); }
  };
  return duel;
}
