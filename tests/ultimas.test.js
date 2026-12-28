import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createBattle, createDuel, step, TICK, CAST, CATCH, DUEL_HP } from '../core/battle.js';
import { ULT, ULT_CAST, DUEL_SCALE, bodyUltima, earned, ultimaOf } from '../core/ultimas.js';
import { ST } from '../core/content.js';
import { FRAMES } from '../app/render3d/frames.js';
import { STARTER_OWN, STARTER_DECK, legalDeck } from '../core/world.js';
import { createServer, createClient } from '../core/netcode.js';

const run = (s, seconds, a = {}, b = {}) => { const ev = []; for (let i = 0; i < Math.ceil(seconds / TICK); i++) ev.push(...step(s, a, b)); return ev; };
// The Hexling stands still, so only the test acts.
function quiet(ultima, opts = {}) {
  const s = createBattle({ seed: 1, kind: 'hexwall', deck: ['lamp'], ultima, charge: 6, ...opts });
  s.en[0].at = s.en[0].mt = 1e9; s.p.c = s.en[0].c;
  return s;
}
const fire = (s, seconds = ULT_CAST + 1.2) => { s.p.um = 1; return [...step(s, { actions: [{ ultima: true }] }), ...run(s, seconds)]; };

test('there are ten Ultimas: one for each body and four to win', () => {
  assert.equal(Object.keys(ULT).length, 10);
  for (const f of FRAMES) assert.equal(ULT[bodyUltima(f.id)].frame, f.id);
  assert.equal(new Set(FRAMES.map(f => bodyUltima(f.id))).size, 6);
  assert.equal(Object.values(ULT).filter(u => u.unlock).length, 4);
});
test('a won Ultima fits any body; one not yet won falls back to the body’s own', () => {
  const save = { frame: 'voltpup', ult: 'encore', got: { hexwall: 1 }, bug: { hexecho: 1 }, wins: 2, champ: 0 };
  assert.equal(ultimaOf(save), 'livewire');
  save.bug.hexburst = 1;
  assert.ok(earned(save, 'encore') && !earned(save, 'wreckingdrop') && !earned(save, 'livewire'));
  assert.equal(ultimaOf(save), 'encore');
  assert.equal(ultimaOf({ frame: 'runner', ult: '' }), 'fullthrottle');
});
test('the meter fills from damage dealt and taken, and from nothing else', () => {
  const s = quiet('prismroar');
  run(s, 5);
  assert.equal(s.p.um, 0, 'waiting earns nothing');
  step(s, { actions: [{ play: 0 }] }); run(s, CAST + .1);
  const dealt = s.p.um;
  assert.ok(dealt > 0);
  s.tel.push({ id: s.en[0].id, a: 'claw', side: 1, cells: [[s.p.c, s.p.r]], t: TICK, m: 1, d: 20 }); run(s, .1);
  assert.ok(s.p.um > dealt);
});
test('it cannot fire until full, fires once, and its own damage does not refill it', () => {
  const s = quiet('prismroar'), hp = s.en[0].hp;
  assert.ok(step(s, { actions: [{ ultima: true }] }).some(v => v.type == 'ultEmpty'));
  const ev = fire(s);
  assert.deepEqual(['ultima', 'ultfire'].map(t => ev.filter(v => v.type == t).length), [1, 1]);
  assert.equal(hp - s.en[0].hp, 130);
  assert.equal(s.p.um, 0);
});
test('every Ultima does what it says, and the same way each time', () => {
  for (const k of Object.keys(ULT)) {
    const go = () => { const s = quiet(k); s.p.hp = 40; step(s, { actions: [{ play: 0 }] }); run(s, CAST + .1); const hp = s.en[0].hp; const ev = fire(s); return { s, ev, lost: hp - s.en[0].hp }; };
    const a = go();
    assert.ok(a.ev.some(v => v.type == 'ultfire'), k);
    assert.deepEqual(a.s, go().s, k);
    const want = { livewire: 140, prismroar: 130, fivecuts: 180, cleancatch: 60, encore: 60, wreckingdrop: 240 }[k] || 0;
    assert.equal(a.lost, want, k);
  }
  const state = (k, seconds) => { const s = quiet(k); s.p.hp = 40; fire(s, seconds); return s; };
  assert.equal(state('secondwind', .6).p.hp, 90);
  assert.ok(state('livewire', .6).en[0].st > 1);
  assert.equal(state('stillair', .6).en[0].stk, 'freeze');
  assert.ok(state('fullthrottle', .6).p.haste > 5);
  const shelled = state('shellup', .6);
  shelled.tel.push({ id: 1, a: 'clock', side: 1, cells: [[shelled.p.c, shelled.p.r]], t: TICK, m: 1, d: 20, then: 'freeze' }); run(shelled, .1);
  assert.equal(shelled.p.hp, 40); assert.ok(!(shelled.p.st > 0));
});
test('Encore with nothing to repeat keeps the meter', () => {
  const s = quiet('encore'); s.p.um = 1;
  assert.ok(step(s, { actions: [{ ultima: true }] }).some(v => v.type == 'ultNone'));
  assert.equal(s.p.um, 1);
});
test('after Clean Catch the Debug Script cannot fail', () => {
  for (let seed = 1; seed <= 25; seed++) {
    const s = createBattle({ seed, kind: 'hexburst', deck: ['dart'], ultima: 'cleancatch', charge: 6 }), e = s.en[0];
    e.at = e.mt = 1e9; e.hp = Math.floor(e.max * .39); s.p.c = e.c;
    fire(s, ULT_CAST + .2);
    step(s, { actions: [{ capture: true, hits: 0 }] }); run(s, CATCH + .1);
    assert.equal(s.won[0]?.[1], 1, `seed ${seed}`);
  }
});

test('Ultimas work in a duel, at reduced damage, for either side, and the server and clients agree', () => {
  for (const side of [0, 1]) {
    const s = createDuel({ seed: 2, decks: [['dart'], ['dart']], ultimas: ['prismroar', 'prismroar'] });
    const me = side ? s.en[0] : s.p, foe = side ? s.p : s.en[0]; me.um = 1;
    const act = { actions: [{ ultima: true }] };
    step(s, side ? {} : act, side ? act : {}); run(s, ULT_CAST + .2);
    assert.equal(DUEL_HP - foe.hp, 130 * DUEL_SCALE);
    assert.ok(foe.um > 0, 'being hit charges the other player'); assert.equal(me.um, 0);
  }
  const options = { seed: 5, decks: [['dart'], ['dart']], ultimas: ['fullthrottle', 'shellup'] };
  const server = createServer(options), clients = [createClient(0, options), createClient(1, options)];
  server.state.p.um = 1;
  clients.forEach((c, i) => server.receive(i, c.input({ actions: [{ ultima: true }] }).message));
  const snap = server.advance();
  clients.forEach(c => { c.receive(snap); assert.deepEqual(c.state, server.state); });
});

test('the new Scripts: Overclock costs health, Fresh hand redraws, Paper dart refunds, Bollard guards', () => {
  let s = quiet(null, { deck: ['overclock'], charge: 1 });
  step(s, { actions: [{ play: 0 }] }); run(s, CAST + .05);
  assert.equal(s.p.hp, 100 - ST.overclock.hp); assert.ok(s.p.ch > 4);
  s = quiet(null, { deck: ['overclock'] }); s.p.hp = ST.overclock.hp;
  assert.ok(step(s, { actions: [{ play: 0 }] }).some(v => v.type == 'noHealth'));
  s = quiet(null, { deck: [...STARTER_DECK.filter(k => k != 'overclock'), 'reroute', 'reroute', 'reroute'] });
  s.p.folder[0] = 'reroute';
  const before = s.p.used.length; step(s, { actions: [{ play: 0 }] }); const ev = run(s, CAST + .05);
  assert.ok(ev.some(v => v.type == 'reroute')); assert.equal(s.p.folder.length, 4); assert.equal(s.p.used.length + s.p.pile.length + 4 >= before + 4, true);
  s = quiet(null, { deck: ['dart'], charge: 1 });
  step(s, { actions: [{ play: 0 }] }); assert.ok(run(s, 1).some(v => v.type == 'refund'));
  s = quiet(null, { deck: ['bollard'] });
  step(s, { actions: [{ play: 0 }] }); run(s, CAST + .05);
  s.tel.push({ id: 1, a: 'claw', side: 1, cells: [[s.p.c, s.p.r]], t: TICK, m: 1, d: 40 });
  assert.ok(run(s, .1).some(v => v.type == 'guarded')); assert.equal(s.p.hp, 100 - 15); // 40 x .75, halved
});
test('the starter deck is legal as it stands', () => {
  assert.deepEqual(legalDeck(STARTER_DECK, STARTER_OWN, 8, 12, 3), STARTER_DECK);
});
