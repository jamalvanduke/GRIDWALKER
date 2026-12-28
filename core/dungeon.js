// Networks: the explorable cyber-spaces behind special places. Pure rules and authored data:
// no screen, clock or chance. The state is plain data, so it goes straight into the save.
//
// Rooms sit on a small grid and are joined by links. A link may be a
//   gate    needs a key the first time, then stays open
//   surge   cannot be crossed while the surge is on; a switch in another room flips it
//   fragile collapses once crossed, until you next rest
//   hatch   opens only from the named side, then works both ways (a shortcut)
// A room may hold a guard (a Hexling fight), a key, a cache, the switch or a rest point.

export const NETWORKS = {
  sluice: {
    n: 'The Sluice', start: 'port', prize: { script: 'hexwall' },
    rooms: {
      port: { n: 'Port', x: 2, y: 5, rest: true, zone: 'street', d: 'Where you jacked in. The signal is steady here.' },
      intake: { n: 'Intake', x: 2, y: 4, zone: 'crossing', d: 'A wide junction. Water-blue data runs under the grating.' },
      pump: { n: 'Pump room', x: 1, y: 4, zone: 'water', d: 'Old pumps tick over.', guard: { k: 'hextether', level: 1, stage: 3, seed: 1101 } },
      valve: { n: 'Valve', x: 0, y: 4, zone: 'water', d: 'A dead end with a valve wheel.', key: true },
      spillway: { n: 'Spillway', x: 2, y: 3, zone: 'water', d: 'A live surge crosses the channel to the north.' },
      control: { n: 'Control', x: 3, y: 3, zone: 'crossing', d: 'A console with one heavy switch.', guard: { k: 'hexchrono', level: 1, stage: 3, seed: 2202 }, switch: true },
      gallery: { n: 'Gallery', x: 2, y: 2, rest: true, zone: 'park', d: 'A quiet bay. Resting here restores your Digitar.' },
      overflow: { n: 'Overflow', x: 3, y: 2, zone: 'water', d: 'Something is keeping watch over a cache.', guard: { k: 'hexecho', level: 1, stage: 3, seed: 3303 }, cache: { bits: { hexecho: 20 } } },
      pipe: { n: 'Old pipe', x: 1, y: 2, zone: 'park', d: 'The floor behind you was not built to last.' },
      sump: { n: 'Sump', x: 1, y: 3, zone: 'water', d: 'Silt, a cache and a rusted hatch.', cache: { script: 'gust' } },
      weir: { n: 'Weir', x: 2, y: 1, zone: 'park', d: 'The last channel before the Floodgate.', guard: { k: 'hexburst', level: 1, stage: 3, seed: 4404 } },
      floodgate: { n: 'Floodgate', x: 2, y: 0, zone: 'depot', d: 'A giant Hex-Wall holds the gate.', guard: { k: 'hexwall', level: 1, stage: 3, seed: 5505, boss: true } }
    },
    links: [
      { a: 'port', b: 'intake' }, { a: 'intake', b: 'pump' }, { a: 'pump', b: 'valve' },
      { a: 'intake', b: 'spillway', gate: true }, { a: 'spillway', b: 'control' },
      { a: 'spillway', b: 'gallery', surge: true }, { a: 'gallery', b: 'overflow' },
      { a: 'gallery', b: 'pipe', fragile: true }, { a: 'pipe', b: 'sump' },
      { a: 'sump', b: 'pump', hatch: 'sump' },
      { a: 'gallery', b: 'weir' }, { a: 'weir', b: 'floodgate' }
    ]
  }
};

export const linkId = l => `${l.a}-${l.b}`;
export const linkBetween = (net, a, b) => net.links.find(l => l.a === a && l.b === b || l.a === b && l.b === a);

const fresh = net => ({ at: net.start, rest: net.start, hp: null, keys: 0, surge: true, beaten: [], open: [], fallen: [], got: [], seen: [net.start], done: false });

/** The state to play from: the saved one, cleaned of anything this network no longer has. */
export function enter(net, saved) {
  const s = fresh(net);
  if (!saved || typeof saved != 'object') return s;
  const room = k => Object.hasOwn(net.rooms, k), link = id => net.links.some(l => linkId(l) === id);
  const list = (v, ok) => Array.isArray(v) ? [...new Set(v.filter(ok))] : [];
  if (!room(saved.at)) return s;
  s.at = saved.at;
  if (room(saved.rest) && net.rooms[saved.rest].rest) s.rest = saved.rest;
  if (Number.isFinite(saved.hp) && saved.hp > 0) s.hp = saved.hp;
  if (Number.isInteger(saved.keys) && saved.keys > 0) s.keys = saved.keys;
  s.surge = saved.surge !== false;
  for (const f of ['beaten', 'got', 'seen']) s[f] = list(saved[f], room);
  for (const f of ['open', 'fallen']) s[f] = list(saved[f], link);
  if (!s.seen.includes(s.at)) s.seen.push(s.at);
  s.done = saved.done === true;
  return s;
}

/** Why the link from `from` cannot be crossed right now, or null. */
export function blocked(st, link, from) {
  const id = linkId(link);
  if (st.fallen.includes(id)) return 'fallen';
  if (link.surge && st.surge) return 'surge';
  if (!st.open.includes(id)) {
    if (link.gate && !st.keys) return 'gate';
    if (link.hatch && link.hatch !== from) return 'hatch';
  }
  return null;
}

/** The rooms next to the Digitar, with what stands in the way of each. */
export const exits = (net, st) => net.links.filter(l => l.a === st.at || l.b === st.at)
  .map(link => ({ to: link.a === st.at ? link.b : link.a, link, why: blocked(st, link, st.at) }));

export const guardOf = (net, st, room) => !st.beaten.includes(room) && net.rooms[room].guard || null;

function arrive(net, st, to) {
  const link = linkBetween(net, st.at, to), id = linkId(link), events = [];
  if ((link.gate || link.hatch) && !st.open.includes(id)) {
    if (link.gate) st.keys--;
    st.open.push(id);
    events.push({ type: link.gate ? 'unlock' : 'hatch' });
  }
  if (link.fragile) { st.fallen.push(id); events.push({ type: 'collapse' }); }
  st.at = to;
  if (!st.seen.includes(to)) st.seen.push(to);
  const room = net.rooms[to];
  if ((room.key || room.cache) && !st.got.includes(to)) {
    st.got.push(to);
    if (room.key) { st.keys++; events.push({ type: 'key' }); }
    if (room.cache) events.push({ type: 'cache', ...room.cache });
  }
  if (room.rest) { st.rest = to; st.hp = null; st.fallen = []; events.push({ type: 'rest' }); }
  return events;
}

/**
 * Tries to move to a neighbouring room. Returns { why } when the way is shut,
 * { fight } (and changes nothing) when a guard stands there, else { events }.
 */
export function move(net, st, to) {
  const link = linkBetween(net, st.at, to);
  if (!link) return { why: 'far' };
  const why = blocked(st, link, st.at);
  if (why) return { why };
  const guard = guardOf(net, st, to);
  return guard ? { fight: guard } : { events: arrive(net, st, to) };
}

/** Records a guard fight. A win moves into the room; a loss goes back to the last rest point. */
export function resolve(net, st, to, won, hp) {
  const link = linkBetween(net, st.at, to), guard = guardOf(net, st, to);
  if (!link || !guard || blocked(st, link, st.at)) return [];
  if (!won) {
    st.at = st.rest; st.hp = null; st.fallen = [];
    return [{ type: 'lost' }];
  }
  st.beaten.push(to);
  st.hp = hp > 0 ? Math.ceil(hp) : null;
  const events = arrive(net, st, to);
  if (guard.boss && !st.done) { st.done = true; events.push({ type: 'done', ...net.prize }); }
  return events;
}

/** Throws the switch in this room. */
export function flip(net, st) {
  if (!net.rooms[st.at].switch) return false;
  st.surge = !st.surge;
  return true;
}
