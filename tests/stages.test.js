import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createBattle, step } from '../core/battle.js';
import { CR, MOVES, STAGES, SIMPLE, BOSS_EARLY, stageOf } from '../core/content.js';
import { NETWORKS } from '../core/dungeon.js';

const deck = ['dart', 'dart', 'lamp', 'bollard', 'puddle', 'sweep', 'gust', 'espresso'];
// A player who never dies and keeps moving, so every attack in the pattern is seen.
function watch(opts, ticks = 1500) {
  const s = createBattle({ deck, ...opts }), events = [], marked = [];
  for (let i = 0; i < ticks; i++) {
    s.p.hp = s.p.max; s.en.forEach(e => { if (!e.clone) e.hp = e.max; });
    events.push(...step(s, { actions: i % 25 == 0 ? [{ move: [[1, 0], [0, 1], [-1, 0], [0, -1]][(i / 25) % 4] }] : [] }));
    marked.push(...s.tel.map(t => t.cells.length));
    assert.ok(new Set(s.pr.filter(b => b.side).map(b => b.c)).size <= (s.ease.area ? 3 : 1), 'one lane at a time');
  }
  return { s, events, marked };
}

test('levels 1 and 2: no Hexling attack covers an area, touches the ground, or brings help', () => {
  for (const level of [1, 2]) for (const kind of Object.keys(CR)) for (let seed = 0; seed < 6; seed++) {
    const { s, events, marked } = watch({ seed, kind, level, stage: level });
    assert.ok(events.some(v => v.type == 'windup'), `${kind} still attacks`);
    assert.ok(marked.every(n => n <= 1), `${kind} marks one tile at most`);
    assert.ok(!events.some(v => ['crack', 'break', 'fire', 'jam', 'fork', 'status'].includes(v.type)), kind);
    assert.equal(s.en.length, 1);
  }
});
test('levels 3 and 4 add wide strikes, but not fire, freezes, overloads, copies or a second Hexling', () => {
  let widest = 0;
  for (const level of [3, 4]) for (const kind of Object.keys(CR)) for (let seed = 0; seed < 6; seed++) {
    const { s, events, marked } = watch({ seed, kind, level, stage: level });
    widest = Math.max(widest, ...marked);
    assert.ok(!events.some(v => ['fire', 'jam', 'fork', 'status'].includes(v.type)), kind);
    assert.equal(s.en.length, 1);
  }
  assert.ok(widest > 2);
});
test('from level 5 Hexlings use every attack, each level up to 7 is a step up, and only then can a second one join', () => {
  const seen = new Set(Object.keys(CR).flatMap(kind => watch({ seed: 2, kind, stage: 5 }).events.map(v => v.type)));
  for (const type of ['fire', 'jam', 'fork']) assert.ok(seen.has(type), type);
  const pairs = stage => [...Array(30).keys()].some(seed => createBattle({ seed, kind: 'hexwall', deck, level: stage, stage }).en.length > 1);
  assert.ok(!pairs(5) && !pairs(6) && pairs(7));
  assert.deepEqual(createBattle({ seed: 1, kind: 'hexwall', deck, stage: STAGES.length }), createBattle({ seed: 1, kind: 'hexwall', deck }));
  STAGES.slice(1).forEach((b, i) => { const a = STAGES[i]; assert.ok(b.hp > a.hp && b.d > a.d && b.wind < a.wind && b.gap < a.gap && b.area >= a.area); });
  for (const odd of [0, -3, NaN, undefined]) assert.equal(stageOf(odd), STAGES[0]);
});
test('the giant is never fully simple, and holds back its stampede and fire until level 5', () => {
  const { s, events } = watch({ seed: 4, kind: 'hexwall', boss: true, stage: 1 });
  assert.equal(s.ease.area, 1); assert.equal(STAGES[0].area, 0);
  assert.deepEqual([...new Set(events.filter(v => v.type == 'windup').map(v => v.a))].sort(), [...BOSS_EARLY].sort());
  assert.ok(!events.some(v => v.type == 'fire'));
});
test('every simple attack exists, and every dungeon guard names its stage', () => {
  assert.deepEqual(Object.keys(SIMPLE).sort(), Object.keys(CR).sort());
  for (const a of [...Object.values(SIMPLE).flat(), ...BOSS_EARLY]) assert.ok(MOVES[a], a);
  for (const net of Object.values(NETWORKS)) for (const room of Object.values(net.rooms)) if (room.guard) assert.ok(room.guard.stage >= 1);
});
