// Predicted PvP. The server's battle is the truth; each player runs a copy that
// is ahead by the inputs the server has not confirmed yet. No sockets or clocks
// here: the caller delivers messages and calls once per tick.
import { createDuel, step } from './battle.js';

const MAX_BACKLOG = 6; // inputs a late player may have waiting before they are merged
const MAX_ACTIONS = 4;

/** Keeps only what a player is allowed to send. */
function clean(m) {
  const actions = Array.isArray(m?.actions) ? m.actions.filter(a => a && typeof a == 'object').slice(0, MAX_ACTIONS) : [];
  return { seq: m?.seq, actions, shot: !!m?.shot };
}

export function createServer(options) {
  const state = createDuel(options), queues = [[], []], ack = [0, 0];
  let tick = 0, newest = [0, 0];
  return {
    state,
    /** A message from the player on `side` (0 or 1). Repeats and old ones are dropped. */
    receive(side, message) {
      const m = clean(message);
      if (!Number.isInteger(m.seq) || m.seq <= newest[side]) return;
      newest[side] = m.seq;
      queues[side].push(m);
    },
    /** Runs one tick and returns the snapshot to send to both players. */
    advance() {
      const inputs = queues.map((q, side) => {
        const take = q.splice(0, q.length > MAX_BACKLOG ? q.length - MAX_BACKLOG + 1 : 1);
        if (!take.length) return {};
        ack[side] = take.at(-1).seq;
        return { actions: take.flatMap(m => m.actions).slice(0, MAX_ACTIONS), shots: take.map(m => m.shot) }; // every press and release, so a quick tap is not lost
      });
      const events = step(state, ...inputs);
      return { tick: ++tick, ack: [...ack], events, state: structuredClone(state) };
    }
  };
}

export function createClient(side, options) {
  let state = createDuel(options), pending = [], seq = 0, seen = 0;
  const run = (s, m) => side ? step(s, {}, m) : step(s, m);
  return {
    get state() { return state; },
    get pending() { return pending.length; },
    /** Applies this tick's input at once. Returns the message to send and what happened locally. */
    input({ actions = [], shot = false } = {}) {
      const message = { seq: ++seq, actions, shot };
      pending.push(message);
      return { message, events: run(state, message) };
    },
    /** Takes the server's word, then replays what it has not seen. Late snapshots are ignored. */
    receive(snapshot) {
      if (snapshot.tick <= seen) return;
      seen = snapshot.tick;
      state = structuredClone(snapshot.state);
      pending = pending.filter(m => m.seq > snapshot.ack[side]);
      for (const m of pending) run(state, m);
    }
  };
}
