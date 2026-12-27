import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createBattle, step, TICK } from '../core/battle.js';
import { SETS, SLOTS, STOCK, ARMOR, loadout, nextPart } from '../core/parts.js';

const fight = parts => createBattle({ seed: 7, kind: 'hexwall', deck: ['dart'], parts });
const run = (s, n, inputs = {}) => { const ev = []; for (let i = 0; i < n; i++) ev.push(...step(s, inputs)); return ev; };

test('every set has all four parts', () => {
  for (const set of Object.values(SETS)) for (const slot of SLOTS) assert.ok(set[slot]);
  assert.deepEqual(loadout({ head: 'hexwall', legs: 'nonsense' }), { ...STOCK, head: 'hexwall' });
  assert.deepEqual(loadout({ rarm: '__proto__' }), STOCK);
});

test('legs change health', () => {
  assert.equal(fight({ ...STOCK, legs: 'hexwall' }).p.max, fight(STOCK).p.max + 50);
});

test('head has limited uses and the left arm recharges', () => {
  const s = fight(STOCK); s.en[0].at = s.en[0].mt = 1e9;
  const press = part => step(s, { actions: [{ part }] }).some(e => e.type == 'skill');
  assert.ok(press('larm'));
  assert.ok(!press('larm'));
  run(s, Math.ceil(SETS.stock.larm.cd / TICK) + 1);
  s.p.hp = s.p.max; s.p.st = 0; s.over = false;
  assert.ok(press('larm'));
  for (let i = 0; i < SETS.stock.head.uses; i++) { assert.ok(press('head')); run(s, 20); s.p.hp = s.p.max; }
  assert.ok(!press('head'));
});

test('damage breaks parts, and a broken right arm still fires', () => {
  const s = fight(STOCK);
  for (const slot of SLOTS) s.p.bot[slot].armor = slot == 'rarm' ? 1 : 0;
  s.tel.push({ side: 1, cells: [[s.p.c, s.p.r]], t: 0, m: 1, d: 20 });
  const ev = step(s);
  assert.ok(ev.some(e => e.type == 'broke' && e.slot == 'rarm'));
  step(s, { shot: true });
  assert.equal(s.pr.at(-1).d, 3);
  assert.ok(ARMOR.rarm > 0);
});

test('a win hands out a part you do not have', () => {
  assert.equal(nextPart({ hexwall: ['head', 'rarm', 'larm'] }, 'hexwall', .5), 'legs');
  assert.equal(nextPart({ hexwall: SLOTS }, 'hexwall', .5), null);
  assert.equal(nextPart({}, 'nobody', 0), null);
});
