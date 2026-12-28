import test from 'node:test';
import assert from 'node:assert/strict';
import { toTile, fromTile, buildStreets, pack, unpack, snap } from '../core/streets.js';
import { TOWNS } from '../core/places.js';

test('fromTile is toTile the other way round, anywhere', () => {
  for (const c of [[-33.9272, 18.4173], [51.5, -.12], [-23.9058, 29.4614], [64.1, -21.9]])
    for (const t of [[20, 20], [0, 0], [33.5, 7.25], [-4, 44]]) toTile(fromTile(t, c, 41), c, 41).forEach((v, i) => assert.ok(Math.abs(v - t[i]) < 1e-6));
});

test('a street map comes back whole after being kept on the phone', () => {
  const c = [-33.9, 18.5], way = (tags, ...pts) => ({ type: 'way', tags, geometry: pts.map(p => { const [lat, lon] = fromTile(p, c, 41); return { lat, lon }; }) });
  const g = buildStreets([way({ highway: 'residential' }, [0, 20], [20, 20], [40, 20]), way({ highway: 'footway' }, [20, 0], [20, 20], [20, 40]),
    way({ leisure: 'park' }, [2, 2], [8, 2], [8, 8], [2, 8]), way({ waterway: 'river' }, [30, 0], [30, 10]), { type: 'node', lat: c[0], lon: c[1], tags: { name: 'Fountain', historic: 'yes' } }], c, 41);
  const back = unpack(JSON.parse(JSON.stringify(pack(g))));
  for (const layer of ['road', 'park', 'water', 'cross']) assert.deepEqual(back[layer], g[layer], layer);
  assert.ok(g.cross.some(Boolean) && g.park.some(Boolean) && g.water.some(Boolean));
  assert.deepEqual(back.marks, g.marks); assert.equal(back.n, 41);
});

test('a damaged map is refused', () => {
  for (const bad of [null, {}, { n: 41, t: 'f' }, { n: 2, t: 'zzzz' }, { n: 2.5, t: '0000' }, { n: 2, t: 5 }]) assert.equal(unpack(bad), null);
});

test('every town is in South Africa, named once, and far enough from the others', () => {
  assert.ok(TOWNS.length >= 20);
  assert.equal(new Set(TOWNS.map(t => t.n)).size, TOWNS.length);
  assert.equal(new Set(TOWNS.map(t => snap(t.la, t.lo).join())).size, TOWNS.length);
  for (const t of TOWNS) { assert.ok(t.la > -35 && t.la < -22 && t.lo > 16 && t.lo < 33, t.n); assert.ok(t.n && t.p); }
});
