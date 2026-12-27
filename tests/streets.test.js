import test from 'node:test';
import assert from 'node:assert/strict';
import { TILE_M, snap, toTile, query, buildStreets, zoneAt, nearestRoad } from '../core/streets.js';

const n = 41, centre = [-33.9, 18.6];
// a point `east`, `north` metres from the centre
const at = (east, north) => ({ lat: centre[0] + north / 111320, lon: centre[1] + east / (111320 * Math.cos(centre[0] * Math.PI / 180)) });
const way = (tags, ...pts) => ({ type: 'way', tags, geometry: pts.map(p => at(...p)) });
const town = [
  way({ highway: 'residential' }, [-400, 0], [0, 0], [400, 0]),
  way({ highway: 'footway' }, [0, -300], [0, 0], [0, 300]),
  way({ highway: 'residential' }, [0, 0], [200, 200]),                       // diagonal
  way({ highway: 'motorway' }, [-400, 100], [400, 100]),                     // too busy
  way({ highway: 'service', access: 'private' }, [-100, 0], [-100, -200]),
  way({ highway: 'path' }, [-400, -400], [-360, -400]),                      // cut off from the rest
  way({ natural: 'water' }, [200, -200], [300, -200], [300, -100], [200, -100], [200, -200]),
  way({ leisure: 'park' }, [-300, 150], [-200, 150], [-200, 250], [-300, 250], [-300, 150])
];
const g = buildStreets(town, centre, n);
const tile = (east, north) => toTile([at(east, north).lat, at(east, north).lon], centre, n).map(Math.round);
const has = (layer, east, north) => { const [x, y] = tile(east, north); return layer[y * n + x] == 1; };

test('the position is rounded before it is sent anywhere', () => {
  assert.deepEqual(snap(-33.92487, 18.42406), [-33.924, 18.424]);
  assert.ok(!query(snap(-33.92487, 18.42406), n).includes('33.92487'));
});

test('walkable streets become tiles; busy, private and cut-off ones do not', () => {
  assert.ok(has(g.road, 200, 0) && has(g.road, 0, -200) && has(g.road, 100, 100));
  assert.ok(!has(g.road, 200, 100), 'motorway');
  assert.ok(!has(g.road, -100, -100), 'private');
  assert.ok(!has(g.road, -380, -400), 'cut off');
});

test('every street tile can be walked to one side at a time', () => {
  const [sx, sy] = nearestRoad(g, 20, 20), seen = new Set([sy * n + sx]), queue = [[sx, sy]];
  for (const [x, y] of queue) for (const [a, b] of [[x + 1, y], [x - 1, y], [x, y + 1], [x, y - 1]])
    if (a >= 0 && b >= 0 && a < n && b < n && g.road[b * n + a] && !seen.has(b * n + a)) { seen.add(b * n + a); queue.push([a, b]); }
  assert.equal(seen.size, g.road.reduce((a, b) => a + b, 0));
});

test('water, parks and crossings set the zone', () => {
  assert.equal(zoneAt(g, ...tile(250, -150)), 'water');
  assert.equal(zoneAt(g, ...tile(-250, 200)), 'park');
  assert.equal(zoneAt(g, ...tile(0, 0)), 'crossing');
  assert.equal(zoneAt(g, ...tile(-200, 0)), 'street');
});

test('public landmarks become waypoints, spaced apart, named ones first', () => {
  const node = (name, east, north) => ({ type: 'node', tags: name ? { historic: 'memorial', name } : { historic: 'memorial' }, ...at(east, north) });
  const marks = buildStreets([...town, node('', 100, 0), node('Old Pump', 110, 0), node('Far Arch', -300, 0), node('Outside', 900, 0)], centre, n).marks;
  assert.deepEqual(marks.map(m => m[2]), ['Old Pump', 'Far Arch']);
  assert.ok(query(centre, n).includes('node[historic]'));
});

test('too few streets gives no map', () => {
  assert.equal(buildStreets([], centre, n), null);
  assert.equal(buildStreets([way({ highway: 'path' }, [0, 0], [2 * TILE_M, 0])], centre, n), null);
});
