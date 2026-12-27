import test from 'node:test';
import assert from 'node:assert/strict';
import { RETIRED, isOld, migrate } from '../core/migrate.js';
import { ST, CR } from '../core/content.js';
import { SETS } from '../core/parts.js';

const old = { v: 1, xp: 90, own: { dart: 3, conelet: 2, pyrocore: 1, voltpug: 1 }, bits: { conelet: 18, tramipede: 20 }, lv: { conelet: 3, pyrocore: 2 },
  seen: { voltpug: 1 }, got: { conelet: 1, driftshell: 1 }, bug: {}, deck: ['dart', 'conelet', 'pyrocore'], parts: { head: 'postling', legs: 'stock' },
  ownP: { stock: ['head'], conelet: ['head'], tramipede: ['head', 'legs'] } };

test('an old save keeps everything it earned under the new names', () => {
  const before = structuredClone(old), s = migrate(old);
  assert.deepEqual(old, before, 'the original is untouched');
  assert.ok(isOld(old) && !isOld(s));
  assert.deepEqual(s.own, { dart: 3, hexwall: 3, hexburst: 1 });
  assert.equal(s.bits.hexwall, 38);
  assert.equal(s.lv.hexwall, 3);
  assert.equal(s.got.hexwall, 2);
  assert.deepEqual(s.deck, ['dart', 'hexwall']);
  assert.deepEqual(s.parts, { head: 'hextether', legs: 'stock' });
  assert.deepEqual(s.ownP.hexwall, ['head', 'legs']);
  assert.equal(s.xp, 90);
  assert.deepEqual(migrate(s), s, 'converting twice changes nothing');
});
test('every retired Hexling maps to one that exists', () => {
  for (const [from, to] of Object.entries(RETIRED)) {
    assert.ok(CR[to] && ST[to] && SETS[to], to);
    assert.ok(!CR[from], `${from} is still in the game`);
  }
});
