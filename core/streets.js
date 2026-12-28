// Turns OpenStreetMap ways into the game's tile grid. Pure functions: the caller does the fetching.
export const TILE_M = 20;                 // metres on foot per tile
export const SNAP = .002;                 // degrees; the centre is rounded this coarsely (about 200 m) before it leaves the phone
const M_PER_DEG = 111320, RAD = Math.PI / 180;

export const snap = (lat, lon) => [Math.round(lat / SNAP) * SNAP, Math.round(lon / SNAP) * SNAP].map(v => +v.toFixed(3));
/** Tile coordinates (not rounded) of a position on an n x n grid around `centre`. */
export const toTile = ([lat, lon], centre, n) => [
  (n - 1) / 2 + (lon - centre[1]) * M_PER_DEG * Math.cos(centre[0] * RAD) / TILE_M,
  (n - 1) / 2 - (lat - centre[0]) * M_PER_DEG / TILE_M];

// Busy roads are left out so the game does not send anyone along them.
const WALK = /^(residential|living_street|pedestrian|footway|path|unclassified|tertiary|service|cycleway|steps|track)$/;

// Places where nothing may appear, so that the game never sends anyone there: schools, hospitals, graves, soldiers, tracks and the like.
const KEEP_OUT = { amenity: 'school|kindergarten|childcare|hospital|clinic|prison|police|fire_station|grave_yard', landuse: 'cemetery|military|railway|quarry|landfill|construction',
  railway: 'rail|light_rail|narrow_gauge', aeroway: 'runway|taxiway|apron', power: 'plant|substation' };
// What a landmark is, for the quests that ask for a kind of place.
const LANDMARK = { tourism: { museum: 'museum', gallery: 'museum', artwork: 'artwork', viewpoint: 'viewpoint', attraction: 'heritage' },
  amenity: { library: 'library', marketplace: 'market', community_centre: 'community', townhall: 'community', fountain: 'fountain' } };
const among = (tags, table) => Object.entries(table).some(([k, v]) => tags[k] && new RegExp(`^(${v})$`).test(tags[k]));
const kindOf = t => LANDMARK.tourism[t.tourism] || LANDMARK.amenity[t.amenity] || (t.historic && !/^(tomb|grave|cemetery|no)$/.test(t.historic) ? 'heritage' : '');

/** The Overpass query for the area around an already rounded centre. */
export function query(centre, n) {
  const half = n * TILE_M / 2, dLat = half / M_PER_DEG, dLon = half / (M_PER_DEG * Math.cos(centre[0] * RAD));
  const box = [centre[0] - dLat, centre[1] - dLon, centre[0] + dLat, centre[1] + dLon].map(v => v.toFixed(5)).join(',');
  const any = (types, table) => Object.entries(table).map(([k, v]) => `${types}[${k}~"^(${v})$"](${box});`).join('');
  return `[out:json][timeout:25];(way[highway](${box});` +
    any('way', { leisure: 'park|garden|playground|pitch', landuse: 'grass|forest|meadow|recreation_ground', natural: 'water|wood|coastline', waterway: 'river|stream|canal' }) +
    any('relation', { leisure: 'park|garden', landuse: 'forest', natural: 'water|wood' }) +
    any('nwr', KEEP_OUT) + `nwr[military](${box});node[historic](${box});` +
    any('nwr', Object.fromEntries(Object.entries(LANDMARK).map(([k, v]) => [k, Object.keys(v).join('|')]))) + `);out geom;`;
}

/**
 * elements: what Overpass sent, with `geometry`. Returns {n, road, park, water, cross, keep, marks}, or null with too few streets.
 * `keep` marks the tiles in and around places where nothing may appear; marks are [x, y, name, kind].
 */
export function buildStreets(elements, centre, n) {
  const g = { n, road: new Uint8Array(n * n), park: new Uint8Array(n * n), water: new Uint8Array(n * n), cross: new Uint8Array(n * n), keep: new Uint8Array(n * n) };
  const inside = (x, y) => x >= 0 && y >= 0 && x < n && y < n;
  const nodes = new Map(), found = [];
  for (const el of elements || []) {
    const t = el.tags || {}, out = among(t, KEEP_OUT) || !!t.military, kind = out ? '' : kindOf(t);
    // the outlines: one for a way, one for each part of a relation, none for a point
    const rings = (el.type == 'relation' ? (el.members || []).filter(m => m.type == 'way').map(m => m.geometry) : [el.geometry])
      .map(r => (r || []).filter(Boolean).map(p => toTile([p.lat, p.lon], centre, n))).filter(r => r.length > 1);
    const all = rings.flat(), mid = el.type == 'node' ? toTile([el.lat, el.lon], centre, n) : all.length ? [0, 1].map(i => (Math.min(...all.map(p => p[i])) + Math.max(...all.map(p => p[i]))) / 2) : null;
    if (kind && mid) { const [x, y] = mid.map(Math.round); if (inside(x, y)) found.push([x, y, (t.name || '').slice(0, 24), kind]); }
    if (out) {
      const put = (x, y, r = 1) => { for (let j = -r; j <= r; j++) for (let i = -r; i <= r; i++) if (inside(x + i, y + j)) g.keep[(y + j) * n + x + i] = 1; };
      if (el.type == 'node') put(...mid.map(Math.round), 2);
      else { rings.forEach(r => line(r, put)); if (!t.railway) fill(rings, n, (x, y) => put(x, y, 0)); }
      continue;
    }
    if (!rings.length) continue;
    const pts = rings[0];
    if (t.highway) {
      if (!WALK.test(t.highway) || /^(private|no)$/.test(t.access || '') || /^(sidewalk|crossing)$/.test(t.footway || '')) continue;   // pavements would double every street
      line(pts, (x, y) => { if (inside(x, y)) g.road[y * n + x] = 1; });
      pts.forEach((p, i) => {
        const [x, y] = p.map(Math.round);
        if (inside(x, y)) nodes.set(y * n + x, (nodes.get(y * n + x) || 0) + (i == 0 || i == pts.length - 1 ? 1 : 2));
      });
    } else if (t.waterway || t.natural == 'coastline') line(pts, (x, y) => { if (inside(x, y)) g.water[y * n + x] = 1; });
    else if (t.leisure || t.landuse || t.natural) fill(rings, n, (x, y) => { (t.natural == 'water' ? g.water : g.park)[y * n + x] = 1; });
  }
  for (const [i, arms] of nodes) if (arms >= 3 && g.road[i]) g.cross[i] = 1;
  largestPiece(g.road, n);
  // public landmarks become waypoints: named ones first, no two on top of each other
  g.marks = [];
  for (const m of found.sort((a, b) => !a[2] - !b[2]))
    if (g.marks.length < 16 && !g.keep[m[1] * n + m[0]] && g.marks.every(o => Math.hypot(o[0] - m[0], o[1] - m[1]) >= 4)) g.marks.push(m);
  return g.road.reduce((a, b) => a + b, 0) >= 30 && g.road.filter((r, i) => r && !g.keep[i]).length >= 12 ? g : null;
}

// Every tile a polyline passes through, moving one side at a time so the walker can follow it.
function line(pts, put) {
  for (let i = 1; i < pts.length; i++) {
    let [x, y] = pts[i - 1].map(Math.round);
    const [bx, by] = pts[i].map(Math.round), dx = Math.abs(bx - x), dy = Math.abs(by - y), sx = Math.sign(bx - x), sy = Math.sign(by - y);
    put(x, y);
    for (let ix = 0, iy = 0; ix < dx || iy < dy;) {
      if (iy >= dy || ix < dx && (.5 + ix) / dx < (.5 + iy) / dy) { x += sx; ix++; } else { y += sy; iy++; }
      put(x, y);
    }
  }
}
// Tiles whose middle is inside the outlines taken together. A hole is an outline inside another, and an outline may come in pieces.
function fill(rings, n, put) {
  const edges = rings.length == 1 ? rings[0].map((p, i, r) => [p, r[(i || r.length) - 1]]) : rings.flatMap(r => r.slice(1).map((p, i) => [p, r[i]]));
  for (let y = 0; y < n; y++) {
    const xs = [];
    for (const [[ax, ay], [bx, by]] of edges) if ((ay > y) != (by > y)) xs.push(ax + (y - ay) / (by - ay) * (bx - ax));
    if (xs.length % 2) continue;   // a piece is missing: leave the row out rather than guess
    xs.sort((a, b) => a - b);
    for (let i = 0; i < xs.length; i += 2) for (let x = Math.max(0, Math.ceil(xs[i])); x <= Math.min(n - 1, Math.floor(xs[i + 1])); x++) put(x, y);
  }
}
// Keeps only the biggest connected set of streets, so every tile shown can be walked to.
function largestPiece(road, n) {
  const seen = new Uint8Array(road.length);
  let best = [];
  for (let s = 0; s < road.length; s++) {
    if (!road[s] || seen[s]) continue;
    const piece = [s]; seen[s] = 1;
    for (let i = 0; i < piece.length; i++) {
      const c = piece[i], x = c % n;
      for (const d of [x > 0 ? -1 : 0, x < n - 1 ? 1 : 0, -n, n]) if (d && road[c + d] && !seen[c + d]) { seen[c + d] = 1; piece.push(c + d); }
    }
    if (piece.length > best.length) best = piece;
  }
  road.fill(0);
  for (const i of best) road[i] = 1;
}

/** The zone at a tile, judged by what is within two tiles. */
export function zoneAt(g, x, y) {
  const near = layer => { for (let j = -2; j <= 2; j++) for (let i = -2; i <= 2; i++) { const a = x + i, b = y + j; if (a >= 0 && b >= 0 && a < g.n && b < g.n && layer[b * g.n + a]) return true; } return false; };
  return near(g.water) ? 'water' : near(g.park) ? 'park' : g.cross[y * g.n + x] ? 'crossing' : 'street';
}
/** May something stand on this tile? */
export const safeAt = (g, x, y) => !g.keep?.[y * g.n + x];
/** The closest street tile to (x, y), or the closest where something may stand. */
export function nearestRoad(g, x, y, safe = false) {
  let best = null, d = Infinity;
  for (let i = 0; i < g.road.length; i++) if (g.road[i] && !(safe && g.keep?.[i])) {
    const a = i % g.n, b = Math.floor(i / g.n), e = (a - x) ** 2 + (b - y) ** 2;
    if (e < d) { d = e; best = [a, b]; }
  }
  return best;
}

/** The position of a tile: toTile the other way round. */
export const fromTile = ([x, y], centre, n) => [
  centre[0] - (y - (n - 1) / 2) * TILE_M / M_PER_DEG,
  centre[1] + (x - (n - 1) / 2) * TILE_M / (M_PER_DEG * Math.cos(centre[0] * RAD))];

/** A grid as short text, to keep on the phone: one digit from 0 to v (31) for each tile. */
export const pack = g => ({ n: g.n, t: Array.from(g.road, (r, i) => (r | g.park[i] << 1 | g.water[i] << 2 | g.cross[i] << 3 | g.keep[i] << 4).toString(32)).join(''), marks: g.marks });
export function unpack(p) {
  if (!p || !Number.isInteger(p.n) || typeof p.t != 'string' || p.t.length != p.n * p.n || !/^[0-9a-v]+$/.test(p.t)) return null;
  const layer = bit => Uint8Array.from(p.t, c => parseInt(c, 32) >> bit & 1);
  return { n: p.n, road: layer(0), park: layer(1), water: layer(2), cross: layer(3), keep: layer(4), marks: Array.isArray(p.marks) ? p.marks : [] };
}
