import test from 'node:test';
import assert from 'node:assert/strict';
import { toCode, fromCode } from '../core/backup.js';

const save = { v: 1, xp: 130, m: 912.5, wins: 7, champ: 1, deckv: 3, energy: 40, own: { dart: 3, hexwall: 2 }, bits: { hexwall: 21 }, lv: { hexwall: 3 }, seen: { hexwall: 1 }, got: { hexwall: 1 }, bug: { hexecho: 2 },
  deck: ['dart', 'dart', 'hexwall'], decks: [['dart'], ['lamp']], slot: 1, frame: 'voltpup', ult: 'secondwind', parts: { head: 'hexwall', legs: 'stock' }, ownP: { hexwall: ['head'], stock: ['head', 'rarm', 'larm', 'legs'] },
  hero: { name: 'Zoë', model: 'chloe', coat: '#b4e01e' }, traderDay: '2026-12-28', set: { explain: 0, pace: 'slow' }, net: { sluice: { at: 'intake' } }, terms: [{ la: -33.9012, lo: 18.5011, cd: 0 }], place: { n: 'My street', la: -33.9, lo: 18.5 } };

test('a save survives the trip as a code', () => {
  const back = fromCode(toCode(save));
  for (const k of ['xp', 'm', 'wins', 'champ', 'own', 'bits', 'lv', 'got', 'bug', 'deck', 'decks', 'slot', 'frame', 'ult', 'parts', 'ownP', 'hero', 'traderDay', 'set', 'net']) assert.deepEqual(back[k], save[k], k);
});
test('a code never says where you have been', () => {
  const back = fromCode(toCode(save)), plain = atob(toCode(save).split('.')[1].replace(/-/g, '+').replace(/_/g, '/'));
  assert.ok(!('terms' in back) && !('place' in back));
  assert.ok(!plain.includes('33.9') && !plain.includes('My street'));
});
test('spaces and line breaks from a chat app do no harm', () => {
  const code = toCode(save);
  assert.equal(fromCode(` ${code.slice(0, 40)}\n${code.slice(40)} `).xp, 130);
});
test('a damaged, cut or foreign code is refused', () => {
  const code = toCode(save);
  for (const bad of ['', 'hello', code.slice(0, -9), code.replace('GRID1', 'GRID9'), code.slice(0, 50) + (code[50] == 'a' ? 'b' : 'a') + code.slice(51), null, undefined, '{}', toCode({ v: 2 })]) assert.equal(fromCode(bad), null);
});
test('made-up contents are cut down to what the game knows', () => {
  const evil = toCode({ v: 1, xp: 1e99, wins: 'x', own: { dart: -5, __proto__: 3, nope: 9 }, deck: ['nope', 7, 'dart'], lv: { hexwall: 99, dart: 0 }, frame: '<b>', ult: 'constructor', parts: { head: 'evil', legs: 'hexecho' },
    hero: { name: '<img src=x>Bo', model: '"><script>' }, traderDay: '<i>', set: { pace: '<b>', explain: 1 } });
  const s = fromCode(evil);
  assert.equal(s.xp, 1e7); assert.equal(s.wins, 0);
  assert.deepEqual(s.own, { dart: 0 }); assert.deepEqual(s.deck, ['dart']); assert.deepEqual(s.lv, { hexwall: 5 });
  assert.ok(!s.frame && s.ult === '' && s.traderDay === ''); assert.deepEqual(s.parts, { legs: 'hexecho' });
  assert.ok(!/[<>"]/.test(JSON.stringify(s.hero.name)) || !/[<>]/.test(s.hero.name)); assert.ok(!s.hero.model); assert.deepEqual(s.set, { explain: 1 });
});
