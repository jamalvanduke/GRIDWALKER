import test from 'node:test';
import assert from 'node:assert/strict';
import { TILE_M, snap, toTile, query, buildStreets, zoneAt, safeAt, nearestRoad, pack, unpack } from '../core/streets.js';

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

test('nothing may appear at or right beside schools, graves, hospitals and railways', () => {
  const box = (e, n, r) => [[e - r, n - r], [e + r, n - r], [e + r, n + r], [e - r, n + r], [e - r, n - r]];
  const g = buildStreets([...town, way({ amenity: 'school', name: 'A school' }, ...box(200, 0, 50)), way({ railway: 'rail' }, [-200, -400], [-200, 400]),
    { type: 'node', tags: { amenity: 'clinic' }, ...at(0, -200) }, { type: 'node', tags: { historic: 'memorial', name: 'In the school yard' }, ...at(200, 0) }], centre, n);
  for (const [e, north] of [[200, 0], [260, 0], [-200, 0], [-180, 0], [0, -200]]) { assert.ok(has(g.road, e, north), 'still a street to walk'); assert.ok(!safeAt(g, ...tile(e, north)), `${e}, ${north}`); }
  for (const [e, north] of [[100, 0], [-300, 0], [0, 100]]) assert.ok(safeAt(g, ...tile(e, north)));
  assert.deepEqual(g.marks, []);
  const [x, y] = nearestRoad(g, ...tile(200, 0), true);
  assert.ok(safeAt(g, x, y) && g.road[y * n + x]);
  assert.match(query(centre, n), /school[^;]*hospital/);
});

test('a park or lake made of several outlines is filled, with its holes left out', () => {
  const part = (role, ...pts) => ({ type: 'way', role, geometry: pts.map(p => at(...p)) });
  const lake = { type: 'relation', tags: { natural: 'water' }, members: [part('outer', [-300, -300], [-100, -300], [-100, -100]), part('outer', [-100, -100], [-300, -100], [-300, -300]),
    part('inner', [-240, -240], [-160, -240], [-160, -160], [-240, -160], [-240, -240])] };
  const g = buildStreets([...town, lake], centre, n);
  assert.ok(has(g.water, -280, -200) && has(g.water, -120, -200));
  assert.ok(!has(g.water, -200, -200), 'the island');
  assert.ok(!has(g.water, 0, -200), 'outside');
  const torn = { ...lake, members: lake.members.slice(1) };
  assert.ok(!has(buildStreets([...town, torn], centre, n).water, 0, -200), 'a missing piece does not flood the map');
});

test('landmarks know what they are, also when mapped as a building, and a kept map remembers everything', () => {
  const g = buildStreets([...town, way({ building: 'yes', amenity: 'library', name: 'Town Library' }, [100, 20], [140, 20], [140, 60], [100, 60], [100, 20]),
    { type: 'node', tags: { tourism: 'viewpoint' }, ...at(-300, 0) }, { type: 'node', tags: { historic: 'tomb', name: 'A grave' }, ...at(0, 200) }, way({ amenity: 'school' }, [300, 0], [340, 0], [340, 40], [300, 0])], centre, n);
  assert.deepEqual(g.marks.map(m => m.slice(2)), [['Town Library', 'library'], ['', 'viewpoint']]);
  assert.ok(!has(g.park, 120, 40), 'a building is not a park');
  assert.deepEqual(unpack(JSON.parse(JSON.stringify(pack(g)))), g);
});
