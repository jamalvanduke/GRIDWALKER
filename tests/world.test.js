import { test } from 'node:test';
import assert from 'node:assert/strict';
import { CR, ST } from '../core/content.js';
import { SPAWNS, hexlingFor, travel, startCharge, tradeOffer, roll, spendBits, DAILY_GOAL_M } from '../core/world.js';

const fresh = () => ({ m: 0, energy: 0, day: '', today: 0, traderDay: '', traderUntil: 0 });

test('every zone spawns real Hexlings, and water favours Hex-Burst', () => {
  for (const zone of Object.keys(SPAWNS)) for (let r = 0; r < 1; r += .05) assert.ok(CR[hexlingFor(zone, r)]);
  assert.equal(hexlingFor('water', 0), 'hexburst');
  assert.equal(hexlingFor('crossing', 0), 'hexchrono');
});
test('walking charges energy and brings spawns', () => {
  const w = fresh();
  assert.equal(travel(w, 160, 'd1', 0).spawns, 1);
  assert.ok(w.energy > 50 && w.energy < 55);
  travel(w, 9999, 'd1', 0);
  assert.equal(w.energy, 100);
  assert.equal(startCharge(0), 2.5);
  assert.equal(startCharge(100), 6);
});
test('the daily goal opens one trader a day', () => {
  const w = fresh();
  assert.equal(travel(w, DAILY_GOAL_M - 1, 'd1', 0).trader, false);
  assert.equal(travel(w, 1, 'd1', 1000).trader, true);
  assert.equal(travel(w, 500, 'd1', 2000).trader, false);
  assert.equal(travel(w, DAILY_GOAL_M, 'd2', 3000).trader, true);
});
test('a trade needs three spares and keeps the folder copy', () => {
  assert.equal(tradeOffer({ dart: 3 }, ['dart']), null);
  assert.deepEqual(tradeOffer({ dart: 3, lamp: 2 }, ['dart', 'lamp']), ['dart', 'dart', 'lamp']);
  for (let r = 0; r < 1; r += .01) assert.ok(ST[roll(r)]);
});
test('crafting takes Bits from the biggest piles only when there are enough', () => {
  const bits = { hexwall: 25, hextether: 10 };
  assert.equal(spendBits(bits, 40), false);
  assert.equal(spendBits(bits, 30), true);
  assert.deepEqual(bits, { hexwall: 0, hextether: 5 });
});

test('walking and running count, driving does not', async () => {
  const { onFoot } = await import('../core/world.js');
  assert.ok(onFoot(14, 10) && onFoot(30, 10));
  assert.ok(!onFoot(100, 5) && !onFoot(80, 0));
});
