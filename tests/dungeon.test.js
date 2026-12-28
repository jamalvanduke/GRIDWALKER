import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { NETWORKS, enter, exits, move, resolve, flip, linkId, linkBetween, guardOf } from '../core/dungeon.js';
import { createBattle, step } from '../core/battle.js';
import { CR, ST } from '../core/content.js';

const net = NETWORKS.sluice;
// Walks a route, winning every fight on the way.
function walk(st, ...route) {
  const events = [];
  for (const to of route) {
    const r = move(net, st, to);
    assert.ok(!r.why, `${st.at} to ${to}: ${r.why}`);
    events.push(...r.fight ? resolve(net, st, to, true, 80) : r.events);
  }
  return events;
}
const TO_GALLERY = ['intake', 'pump', 'valve', 'pump', 'intake', 'spillway', 'control'];
function atGallery() {
  const st = enter(net);
  walk(st, ...TO_GALLERY); flip(net, st); walk(st, 'spillway', 'gallery');
  return st;
}

test('networks only name rooms, Hexlings and scripts that exist, and links join grid neighbours', () => {
  for (const n of Object.values(NETWORKS)) {
    assert.ok(n.rooms[n.start].rest);
    assert.equal(new Set(Object.values(n.rooms).map(r => `${r.x},${r.y}`)).size, Object.keys(n.rooms).length);
    for (const l of n.links) {
      const a = n.rooms[l.a], b = n.rooms[l.b];
      assert.equal(Math.abs(a.x - b.x) + Math.abs(a.y - b.y), 1, linkId(l));
    }
    for (const r of Object.values(n.rooms)) {
      if (r.guard) assert.ok(CR[r.guard.k]);
      if (r.cache?.script) assert.ok(ST[r.cache.script]);
      for (const k of Object.keys(r.cache?.bits || {})) assert.ok(CR[k]);
    }
    assert.ok(ST[n.prize.script]);
  }
});

test('the gate needs the key, which is spent once', () => {
  const st = enter(net);
  walk(st, 'intake');
  assert.deepEqual(move(net, st, 'spillway'), { why: 'gate' });
  walk(st, 'pump', 'valve');
  assert.equal(st.keys, 1);
  walk(st, 'pump', 'intake', 'spillway', 'intake', 'spillway');
  assert.equal(st.keys, 0);
});

test('a guard is announced before anything changes, and a beaten one stays gone', () => {
  const st = enter(net);
  walk(st, 'intake');
  const before = structuredClone(st);
  assert.equal(move(net, st, 'pump').fight.k, 'hextether');
  assert.deepEqual(st, before);
  walk(st, 'pump', 'intake');
  assert.ok(!move(net, st, 'pump').fight);
});

test('the surge blocks until the switch is thrown, and only the switch room throws it', () => {
  const st = enter(net);
  walk(st, 'intake', 'pump', 'valve', 'pump', 'intake', 'spillway');
  assert.deepEqual(move(net, st, 'gallery'), { why: 'surge' });
  assert.equal(flip(net, st), false);
  walk(st, 'control'); assert.equal(flip(net, st), true);
  walk(st, 'spillway', 'gallery');
});

test('a fragile link collapses, the hatch is a shortcut from one side only, and resting mends', () => {
  const st = atGallery();
  walk(st, 'pipe');
  assert.deepEqual(move(net, st, 'gallery'), { why: 'fallen' });
  const events = walk(st, 'sump');
  assert.deepEqual(events.find(e => e.type == 'cache'), { type: 'cache', script: 'gust' });
  walk(st, 'pump');
  assert.ok(st.open.includes('sump-pump'));
  walk(st, 'sump', 'pump');
  const other = enter(net);
  walk(other, 'intake', 'pump');
  assert.deepEqual(move(net, other, 'sump'), { why: 'hatch' });
});

test('health carries between fights, rest points restore it, and a loss returns there', () => {
  const st = enter(net);
  walk(st, 'intake', 'pump');
  assert.equal(st.hp, 80);
  walk(st, 'valve', 'pump', 'intake', 'spillway', 'control'); flip(net, st); walk(st, 'spillway', 'gallery');
  assert.equal(st.hp, null);
  assert.deepEqual(resolve(net, st, 'weir', false, 0), [{ type: 'lost' }]);
  assert.equal(st.at, 'gallery');
  assert.equal(guardOf(net, st, 'weir').k, 'hexburst');
});

test('the boss completes the network and the prize is paid once', () => {
  const st = atGallery();
  const events = walk(st, 'weir', 'floodgate');
  assert.equal(events.filter(e => e.type == 'done').length, 1);
  assert.ok(st.done);
  assert.equal(walk(st, 'weir', 'floodgate').filter(e => e.type == 'done').length, 0);
});

// Every state any sequence of moves, switch throws, wins and losses can reach.
function explore(n) {
  const key = s => JSON.stringify([s.at, s.rest, s.keys, s.surge, ...[s.beaten, s.open, s.fallen, s.got].map(a => [...a].sort()), s.done]);
  const start = enter(n), states = new Map([[key(start), { st: start, next: [] }]]);
  for (const node of states.values()) {
    const tries = [];
    const s1 = structuredClone(node.st); if (flip(n, s1)) tries.push(s1);
    for (const { to, why } of exits(n, node.st)) {
      if (why) continue;
      const s = structuredClone(node.st);
      if (move(n, s, to).fight) {
        const lost = structuredClone(s);
        resolve(n, lost, to, false, 0); tries.push(lost);
        resolve(n, s, to, true, 50);
      }
      tries.push(s);
    }
    for (const s of tries) {
      const k = key(s);
      if (!states.has(k)) states.set(k, { st: s, next: [] });
      node.next.push(k);
    }
  }
  return { states, key };
}
test('no network can leave you stuck: from every state you can still finish and collect everything', () => {
  for (const [id, n] of Object.entries(NETWORKS)) {
    const { states } = explore(n);
    const extras = Object.keys(n.rooms).filter(k => n.rooms[k].cache);
    const good = new Set([...states].filter(([, v]) => v.st.done && extras.every(k => v.st.got.includes(k))).map(([k]) => k));
    assert.ok(good.size, `${id} cannot be completed`);
    const into = new Map([...states.keys()].map(k => [k, []]));
    for (const [k, v] of states) for (const to of v.next) into.get(to).push(k);
    const queue = [...good];
    for (const k of queue) for (const from of into.get(k)) if (!good.has(from)) { good.add(from); queue.push(from); }
    assert.equal(good.size, states.size, `${id} has a state with no way to finish`);
  }
});

test('a saved state comes back, and damaged or unknown data is dropped', () => {
  const st = atGallery();
  assert.deepEqual(enter(net, JSON.parse(JSON.stringify(st))), st);
  assert.deepEqual(enter(net, undefined), enter(net));
  assert.deepEqual(enter(net, { at: 'gone' }), enter(net));
  const odd = enter(net, { ...st, beaten: ['pump', 'gone'], open: 'x', hp: -3, keys: 'many' });
  assert.deepEqual([odd.beaten, odd.open, odd.hp, odd.keys], [['pump'], [], null, 0]);
});

test('each guard is one Hexling and the same fight every time', () => {
  for (const [k, room] of Object.entries(net.rooms)) {
    const g = room.guard;
    if (!g) continue;
    const make = () => createBattle({ seed: g.seed, kind: g.k, level: g.level, boss: !!g.boss, deck: ['dart'] });
    const a = make(), b = make();
    assert.equal(a.en.length, 1, k);
    for (let i = 0; i < 300; i++) { step(a, {}); step(b, {}); }
    assert.deepEqual(a, b, k);
  }
});

test('the network rules use no screen, clock or chance', () => {
  const src = readFileSync(new URL('../core/dungeon.js', import.meta.url), 'utf8');
  for (const banned of [/\bdocument\b/, /\bwindow\b/, /\bfetch\(/, /Math\.random/, /\bDate\b/]) assert.doesNotMatch(src, banned);
});
