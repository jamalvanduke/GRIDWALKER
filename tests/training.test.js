import test from 'node:test';
import assert from 'node:assert/strict';
import { createTraining, train, skip, lesson, LESSONS } from '../core/training.js';
import { GOALS, nextGoal, goalsDone } from '../core/goals.js';
import { bodyUltima } from '../core/ultimas.js';
import { STOCK } from '../core/parts.js';

// Plays each lesson the way its text says to. Returns the inputs for this tick.
function pupil(T, tick) {
  const s = T.B, p = s.p, e = s.en[0], card = k => p.folder.indexOf(k);
  const level = () => e.c == p.c ? [] : [{ move: [Math.sign(e.c - p.c), 0] }];
  if (T.rest || !e) return { shot: false };
  switch (lesson(T).id) {
    case 'move': return { actions: tick % 12 ? [] : [{ move: [p.c == 0 ? 1 : -1, 0] }] };
    case 'dodge': return { actions: s.tel.some(t => t.cells.some(([c, r]) => c == p.c && r == p.r)) ? [{ move: [p.c == 0 ? 1 : -1, 0] }] : [] };
    case 'blaster': return { actions: level(), shot: tick % 20 < 3 };
    case 'charge': return { actions: level(), shot: p.hold < 1 }; // a slower arm charges slower
    case 'script': return { actions: tick % 30 ? [] : [{ play: 0 }] };
    case 'combo': return { actions: tick % 15 ? level() : [{ play: card(e.st > 0 ? 'lamp' : 'puddle') }] };
    case 'part': return { actions: [{ part: 'larm' }] };
    case 'ultima': return { actions: [{ ultima: true }] };
    case 'debug': return { actions: e.c == p.c ? [{ capture: true, hits: 3 }] : level() };
  }
}
function play(T, how, limit = 9000) {
  const seen = new Set();
  for (let i = 0; i < limit && !T.B.done; i++) { seen.add(lesson(T).id); train(T, how(T, i)); }
  return seen;
}

test('doing what each lesson says finishes the training with a caught Hexling, on many seeds', () => {
  for (let seed = 1; seed <= 40; seed++) {
    const T = createTraining({ seed, parts: STOCK, ultima: 'fullthrottle' }), seen = play(T, pupil);
    assert.equal(seen.size, LESSONS.length, `seed ${seed}`);
    assert.ok(T.B.done && !T.B.lost && T.B.won[0][1] == 1, `seed ${seed}`);
  }
});

test('it works with every Ultima and every set of parts', () => {
  for (const ultima of ['fullthrottle', 'livewire', 'prismroar', 'fivecuts', 'shellup', 'stillair', 'secondwind', 'cleancatch', 'encore', 'wreckingdrop'])
    assert.ok(play(createTraining({ seed: 3, parts: STOCK, ultima }), pupil).has('debug'), ultima);
  for (const set of ['hexchrono', 'hextether', 'hexwall', 'hexecho', 'hexburst']) {
    const T = createTraining({ seed: 5, ultima: bodyUltima('runner'), parts: { head: set, rarm: set, larm: set, legs: set } });
    play(T, pupil); assert.ok(T.B.done && T.B.won.length == 1, set);
  }
});

test('nobody can lose, and nothing moves on, by standing still', () => {
  const T = createTraining({ seed: 2, parts: STOCK, ultima: 'fullthrottle' });
  play(T, () => ({}), 3000);
  assert.equal(lesson(T).id, 'move');
  skip(T); play(T, () => ({}), 9000); // now under attack
  assert.equal(lesson(T).id, 'dodge');
  assert.ok(T.B.p.hp > 0 && !T.B.over && /landed/.test(T.oops));
});

test('wild button mashing neither ends the training early nor breaks it', () => {
  for (let seed = 1; seed <= 30; seed++) {
    let r = seed; const roll = n => (r = (r * 16807) % 2147483647) % n;
    const T = createTraining({ seed, parts: STOCK, ultima: 'wreckingdrop' });
    for (let i = 0; i < 12000 && !T.B.done; i++) {
      train(T, { shot: roll(40) < 14, actions: [[{ move: [roll(3) - 1, roll(3) - 1] }], [{ play: roll(4) }], [{ part: roll(2) ? 'head' : 'larm' }], [{ ultima: true }], [{ capture: true, hits: roll(4) }], [], []][roll(7)] });
      assert.ok(T.B.p.hp > 0);
      if (lesson(T).id != 'debug') assert.ok(T.B.en.length, `seed ${seed}: gone in ${lesson(T).id}`);
    }
    if (T.B.done) assert.equal(T.B.won[0][1], 1);
  }
});

test('every lesson can be skipped except the last', () => {
  const T = createTraining({ seed: 1 });
  for (let i = 1; i < LESSONS.length; i++) assert.ok(skip(T));
  assert.ok(!skip(T) && lesson(T).id == 'debug');
});

test('first steps follow the save, in order', () => {
  assert.equal(nextGoal({}).id, 'train');
  assert.equal(nextGoal({ trained: 1 }).id, 'win');
  assert.equal(nextGoal({ wins: 5 }).id, 'debug'); // an old player is not sent back to school
  assert.deepEqual(goalsDone({ trained: 1, wins: 1, got: { hexwall: 1 }, parts: { head: 'hexwall' } }), ['train', 'win', 'debug', 'part']);
  assert.equal(nextGoal({ trained: 1, wins: 9, got: { hexwall: 1 }, spun: 1, decked: 1, parts: { legs: 'hexecho' }, forged: 1, traderDay: 'x', champ: 1 }), null);
  assert.equal(new Set(GOALS.map(g => g.id)).size, GOALS.length);
});
