import test from 'node:test';
import assert from 'node:assert/strict';
import { MAIN, SIDE, QUESTS, STAMPS, CREW, STILLFRAME, NOTE_MAX, crew, newQuests, mainQuest, sideQuests, progress, ready, canStart, start, happened, answer, left, finish, wanted, wantsVault, tidy } from '../core/quests.js';
import { CR, ST } from '../core/content.js';
import { toCode, fromCode } from '../core/backup.js';

const day = '2026-12-28';
// Does everything a quest asks for, as a player would.
function play(q, id) {
  assert.ok(start(q, id, day), `${id} starts`);
  QUESTS[id].needs.forEach((need, i) => {
    if (['tick', 'kind'].includes(need.t)) return answer(q, id, i);
    if (need.t == 'note') return answer(q, id, i, { text: `about ${id}` });
    if (need.t == 'wait') { answer(q, id, i, { now: 1000 }); return answer(q, id, i, { now: 1000 + need.n * 60000 }); }
    for (let n = 0; n < (need.n || 1); n++) happened(q, need.t == 'walk' ? { t: 'walk', n: 1 } : need.t == 'debug' ? { t: 'beat', k: need.k, debugged: true } : need.t == 'beat' ? { t: 'beat', k: need.k || 'hexwall' } : { t: need.t, at: `${n},1` });
  });
}

test('the data holds together: real Hexlings and Scripts, an easy way for everything, no dashes of place', () => {
  assert.equal(MAIN.length, 12);
  assert.equal(new Set([...MAIN, ...SIDE].map(q => q.id)).size, MAIN.length + SIDE.length);
  for (const q of [...MAIN, ...SIDE]) {
    assert.ok(q.real && q.easy && q.needs.length && Object.keys(q.give).length, q.id);
    for (const need of q.needs) { assert.ok(need.say); if (need.k) assert.ok(CR[need.k]); }
    if (q.give.script) assert.ok(ST[q.give.script]); if (q.give.part) assert.ok(CR[q.give.part]); if (q.give.bits) assert.ok(CR[q.give.bits[0]]); if (q.give.stamp) assert.ok(STAMPS[q.give.stamp]);
    if (q.who) assert.ok(q.from >= 1 && q.from < MAIN.length && q.hook);
    for (const [who, words] of [...(q.intro || []), ...(q.end || [])]) assert.ok(['dee', 'pim', 'ren', 'still', 'you', 'path', 'tink', 'list', 'care', 'note', ''].includes(who) && words, `${q.id}: ${who}`);
  }
  assert.equal(STILLFRAME.length, 3);
});

test('the crew are the four couriers you did not pick', () => {
  for (const me of CREW) { const ids = Object.values(crew(me)).map(c => c.id); assert.equal(new Set([me, ...ids]).size, 5); }
});

test('the whole story can be played from start to end, with three different stamps on the way', () => {
  const q = newQuests();
  for (const m of MAIN) {
    assert.equal(mainQuest(q).id, m.id);
    play(q, m.id);
    assert.ok(ready(q, m.id), `${m.id}: ${JSON.stringify(progress(q, m.id))}`);
    assert.equal(finish(q, m.id, day), m.give);
  }
  assert.equal(mainQuest(q), null);
  assert.deepEqual(q.open, {});
  assert.ok(q.titles.includes('Map-Keeper'));
});

test('side quests open with the story, are done once, and the daily one comes back tomorrow', () => {
  const q = newQuests();
  assert.deepEqual(sideQuests(q), []);
  assert.ok(!start(q, 's1', day) && !start(q, '2.1', day));
  q.main = MAIN.length;
  for (const s of SIDE) { play(q, s.id); assert.ok(finish(q, s.id, day), s.id); assert.ok(!canStart(q, s.id, day), s.id); }
  assert.deepEqual(SIDE.filter(s => canStart(q, s.id, '2026-12-29')).map(s => s.id), ['s13']);
  assert.equal(Object.keys(q.stamps).length, 6);
});

test('only what a quest asks for counts, and nothing before it was taken on', () => {
  const q = newQuests();
  happened(q, { t: 'beat', k: 'hexecho' });
  start(q, 'p', day);
  assert.deepEqual(happened(q, { t: 'beat', k: 'hexwall' }), []);
  assert.deepEqual(wanted(q), ['hexecho']);
  assert.equal(happened(q, { t: 'beat', k: 'hexecho' })[0].ready, false);
  assert.deepEqual(wanted(q), []);
  assert.equal(finish(q, 'p', day), null);
  assert.equal(happened(q, { t: 'walk', n: 40 })[0].ready, true);
  assert.deepEqual(happened(q, { t: 'walk', n: 40 }), []);
});

test('two Data Nodes means two different ones, and a debug has to be a debug', () => {
  const q = { ...newQuests(), main: 1 };
  start(q, '1.1', day);
  happened(q, { t: 'node', at: '3,4' }); happened(q, { t: 'node', at: '3,4' });
  assert.equal(progress(q, '1.1')[0].n, 1);
  happened(q, { t: 'node', at: '9,4' });
  assert.ok(progress(q, '1.1')[0].ok);
  const r = { ...newQuests(), main: 2 };
  start(r, '1.2', day);
  assert.deepEqual(happened(r, { t: 'beat', k: 'hexecho' }), []);
  assert.equal(happened(r, { t: 'beat', k: 'hexecho', debugged: true }).length, 1);
});

test('notes are kept short and are not empty; a quiet sit takes its five minutes', () => {
  const q = { ...newQuests(), main: 12 };
  start(q, 's7', day);
  assert.ok(!answer(q, 's7', 0, { text: '  \n ' }));
  assert.ok(answer(q, 's7', 0, { text: ' figs,\n bread ' + 'x'.repeat(400) }));
  assert.ok(q.notes.s7.startsWith('figs, bread') && q.notes.s7.length == NOTE_MAX);
  start(q, 's15', day);
  assert.equal(left(q, 's15', 0, 5), null);
  answer(q, 's15', 0, { now: 1000 });
  assert.equal(left(q, 's15', 0, 61000), 240);
  assert.ok(!answer(q, 's15', 0, { now: 61000 }) && !ready(q, 's15'));
  assert.ok(answer(q, 's15', 0, { now: 301000 }) && ready(q, 's15'));
});

test('the last vault belongs to the last quest', () => {
  const q = { ...newQuests(), main: 11 };
  assert.ok(!wantsVault(q));
  start(q, '6', day);
  assert.ok(wantsVault(q));
  happened(q, { t: 'vault' });
  assert.ok(!wantsVault(q));
});

test('a save is repaired, and a save code carries the quests but not the notes', () => {
  assert.deepEqual(tidy(null), newQuests());
  assert.deepEqual(tidy({ main: 'x', open: { zz: {}, '6': { c: [1, 1] }, p: { c: ['a', 9] } }, done: { zz: 1 }, stamps: { nope: 1 }, titles: ['King'] }), { ...newQuests(), open: { p: { c: [0, 1], at: [] } } });
  const q = { ...newQuests(), main: 3 };
  start(q, 's2', day); happened(q, { t: 'node', at: '1,2' }); q.stamps.noticed = 1; q.done.p = 1; q.notes['1.2'] = 'The dog at number 9';
  assert.deepEqual(tidy(JSON.parse(JSON.stringify(q))), q);
  const code = toCode({ v: 1, q }), back = fromCode(code).q;
  assert.deepEqual(back, { ...q, notes: {} });
  assert.equal(q.notes['1.2'], 'The dog at number 9', 'making a code leaves the save alone');
});
