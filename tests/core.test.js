import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createBattle, createDuel, step, DUEL_HP, chipCooldown, TICK } from '../core/battle.js';
import { CR, ST } from '../core/content.js';

const deck = ['dart', 'dart', 'dart', 'bollard', 'puddle', 'espresso', 'lamp', 'sweep'];
const inputsAt = i => ({ actions: i % 40 == 0 ? [{ play: i % 3 }] : i % 17 == 0 ? [{ move: [i % 2 ? 1 : -1, 0] }] : i % 301 == 0 ? [{ capture: true }] : [], shot: true });
function run(opts, limit = 6000) {
  const s = createBattle({ deck, ...opts });
  const events = [];
  for (let i = 0; i < limit && !s.done; i++) events.push(...step(s, inputsAt(i)));
  return { s, events };
}

test('same seed and inputs give the same battle, for every Hexling', () => {
  for (const kind of Object.keys(CR)) assert.deepEqual(run({ seed: 7, kind, level: 4 }), run({ seed: 7, kind, level: 4 }), kind);
});
test('a different seed gives a different battle', () => {
  assert.notDeepEqual(run({ seed: 1, kind: 'conelet' }).s, run({ seed: 2, kind: 'conelet' }).s);
});
test('every battle ends', () => {
  for (const kind of Object.keys(CR)) for (let seed = 0; seed < 20; seed++) assert.ok(run({ seed, kind }).s.done, `${kind} seed ${seed}`);
});
test('every card can be played, and an unknown card is skipped', () => {
  for (const card of [...Object.keys(ST), 'gone']) {
    const s = createBattle({ seed: 3, kind: 'tramipede', deck: [card, card, card, card] });
    s.p.ch = 6;
    step(s, { actions: [{ play: 0 }] });
    for (let i = 0; i < 60; i++) step(s);
  }
});
test('core uses no screen, clock or unseeded randomness', () => {
  for (const f of ['battle.js', 'content.js', 'world.js', 'netcode.js']) {
    const src = readFileSync(new URL(`../core/${f}`, import.meta.url), 'utf8');
    for (const banned of [/\bdocument\b/, /\bwindow\b/, /\bfetch\(/, /Math\.random/, /\bDate\b/]) assert.doesNotMatch(src, banned, `${f} ${banned}`);
  }
});

const duel = (seed = 5, decks = [deck, deck]) => createDuel({ seed, decks });
const both = i => [inputsAt(i), { actions: i % 50 == 0 ? [{ play: (i / 50) % 3 }] : i % 23 == 0 ? [{ move: [i % 2 ? 1 : -1, 0] }] : [], shot: true }];

test('a duel replays the same from the same seed and inputs, and ends', () => {
  const play = () => { const s = duel(); for (let i = 0; i < 9000 && !s.done; i++) step(s, ...both(i)); return s; };
  const a = play();
  assert.ok(a.done);
  assert.deepEqual(a, play());
});
test('in a duel either player can hurt the other, and either can win', () => {
  for (const shooter of [0, 1]) {
    const s = duel();
    const [from, to] = shooter ? [s.en[0], s.p] : [s.p, s.en[0]];
    from.c = to.c = 2;
    to.hp = 5;
    for (let i = 0; i < 90 && !s.done; i++) step(s, { shot: shooter == 0 }, { shot: shooter == 1 });
    assert.ok(s.done);
    assert.equal(s.lost, shooter == 1);
  }
});
test('a bollard blocks the other player, not its owner', () => {
  const s = duel(5, [['dart', 'dart', 'dart', 'dart'], ['bollard', 'bollard', 'bollard', 'bollard']]);
  s.p.c = s.en[0].c = 1;
  step(s, {}, { actions: [{ play: 0 }] });
  step(s, { actions: [{ play: 0 }] });
  for (let i = 0; i < 30; i++) step(s);
  assert.equal(s.en[0].hp, DUEL_HP);
  assert.equal(s.blk[0].hp, 30);
});

test('steps wait for their own cooldown and cost no energy', () => {
  const s = createBattle({ seed: 1, kind: 'conelet', deck });
  const energy = s.p.ch;
  step(s, { actions: [{ move: [1, 0] }] });
  step(s, { actions: [{ move: [-1, 0] }] });
  assert.equal(s.p.c, 2);
  for (let i = 0; i < 8; i++) step(s);
  assert.equal(s.p.c, 1);
  assert.ok(s.p.ch >= energy);
});
test('the Capture Chip tames only a weakened Hexling in your lane', () => {
  const s = createBattle({ seed: 1, kind: 'conelet', deck });
  s.p.ch = 6;
  step(s, { actions: [{ capture: true }] });
  assert.equal(s.en.length, 1);
  assert.ok(s.p.ch >= 6 - .1, 'nothing spent');
  s.en[0].hp = 1; s.en[0].st = 9; s.p.c = s.en[0].c;
  step(s, { actions: [{ capture: true }] });
  assert.equal(s.en.length, 0);
  assert.equal(s.won[0][1], 1);
});

test('blaster hits never shield a rival from chips', () => {
  const s = createDuel({ seed: 1, decks: [['dart'], ['dart']] });
  while (s.en[0].hp == s.en[0].max) step(s, { shot: true });
  const hp = s.en[0].hp;
  s.p.ch = 6;
  step(s, { actions: [{ play: 0 }] });
  for (let i = 0; i < 20; i++) step(s);
  assert.ok(hp - s.en[0].hp >= 30, 'the dart landed');
});

test('a chip has to cool down before it can be played again', () => {
  const s = createBattle({ seed: 1, kind: 'conelet', deck: ['dart', 'bollard'], charge: 6 });
  const play = i => step(s, { actions: [{ play: i }] }).map(e => e.type);
  assert.ok(play(0).includes('played'));
  const again = play(0);
  assert.ok(again.includes('cooling') && !again.includes('played'));
  assert.ok(play(1).includes('played'), 'other chips are still ready');
  for (let i = 0; i < Math.ceil(chipCooldown('dart') / TICK); i++) step(s, {});
  s.p.ch = 6; s.p.st = 0; s.over = false;
  assert.ok(play(0).includes('played'));
});
