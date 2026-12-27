// The phone's end of a duel: the socket, the predicted copy and the view of it.
import { createClient } from '../core/netcode.js';

/** Each player sees themselves on their own side, so side 1 gets the board mirrored. */
export function view(state, side) {
  const me = side ? state.en[0] : state.p, foe = side ? state.p : state.en[0];
  if (!side) return { me, foe, tel: state.tel, pr: state.pr, blk: state.blk };
  const unit = u => u && { ...u, r: 5 - u.r };
  return {
    me: unit(me), foe: unit(foe), blk: state.blk,
    tel: state.tel.map(t => ({ ...t, cells: t.cells.map(([c, r]) => [c, 5 - r]) })),
    pr: state.pr.map(q => ({ ...q, y: 5 - q.y, v: -q.v }))
  };
}

/** `on` has waiting(), start(), events(list, fromServer), over(won) and lost(reason). */
export function joinDuel(code, deck, on) {
  const socket = new WebSocket(`${location.protocol === 'https:' ? 'wss' : 'ws'}://${location.host}/duel?room=${encodeURIComponent(code)}`);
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
  socket.onopen = () => { socket.send(JSON.stringify({ deck })); on.waiting(); };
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
