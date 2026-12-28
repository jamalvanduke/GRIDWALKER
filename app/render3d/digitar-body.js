// The Digitar's body in its rest pose (arms and legs straight down, facing +x, right side +z): joints, anatomy and base armour.
// The four fitted parts add their own armour from digitar-sets.js.
import { Builder, loft, surface, keyed, mount, shift, edgeOn, proud, tilt, basis, look, unit, cross } from './digitar-geo.js';
import { SETS } from './digitar-sets.js';
import { BUILD, TAIL0, TAILW } from './digitar-frames.js';

// ---------- Joints. Right side first; `side(name, s)` gives the index on either side.
const MID = ['pelvis', 'spine', 'chest', 'neck', 'head'], LIMB = ['clav', 'pad', 'uarm', 'farm', 'hand', 'fing', 'tip', 'thumb', 'gun', 'thigh', 'shin', 'foot', 'toe'];
const EXTRA = ['tail0', 'tail1', 'tail2', 'tail3', 'tail4', 'wingR', 'wingL', 'scarf0', 'scarf1', 'scarf2', 'scarf3'];
export const BONE = Object.fromEntries([...MID.map((n, i) => [n, i]), ...EXTRA.map((n, i) => [n, 5 + LIMB.length * 2 + i])]);
export const side = (name, s) => 5 + (s > 0 ? 0 : LIMB.length) + LIMB.indexOf(name);
const REST = [[0, 1, 0], [0, 1.12, 0], [0, 1.28, 0], [-.012, 1.55, 0], [0, 1.62, 0]];
for (const s of [1, -1]) REST.push([0, 1.5, .05 * s], [0, 1.49, .205 * s], [0, 1.49, .205 * s], [0, 1.2, .205 * s], [0, .935, .205 * s], [0, .838, .205 * s], [0, .794, .205 * s], [.03, .912, .205 * s], [0, 1.2, .205 * s],
  [0, .97, .095 * s], [0, .53, .095 * s], [0, .095, .095 * s], [.105, .025, .095 * s]);
for (let i = 0; i < 5; i++) REST.push([TAIL0[0] - i * TAILW, TAIL0[1], 0]);
REST.push([-.10, 1.42, .06], [-.10, 1.42, -.06]); const SCARF0 = [-.10, 1.585], SCARFW = .15; for (let i = 0; i < 4; i++) REST.push([SCARF0[0] - i * SCARFW, SCARF0[1], 0]);
const PARENT = { spine: 'pelvis', chest: 'spine', neck: 'chest', head: 'neck', clav: 'chest', pad: 'clav', uarm: 'clav', farm: 'uarm', hand: 'farm', fing: 'hand', tip: 'fing', thumb: 'hand', gun: 'uarm', thigh: 'pelvis', shin: 'thigh', foot: 'shin', toe: 'foot', tail0: 'pelvis', tail1: 'tail0', tail2: 'tail1', tail3: 'tail2', tail4: 'tail3', wingR: 'chest', wingL: 'chest', scarf0: 'chest', scarf1: 'scarf0', scarf2: 'scarf1', scarf3: 'scarf2' };
const LIKE = { pad: 'uarm', fing: 'hand', tip: 'hand', thumb: 'hand', toe: 'foot' };

/** Joints and bone stretches of a frame. The base body is modelled once and stretched bone by bone. */
export function proportions(frame) {
  const size = BUILD[frame].size || {}, n = REST.length, rest = Array(n), scale = Array(n), done = (i, name, parent) => {
    scale[i] = size[name] || size[LIKE[name]] || (name.startsWith('tail') && size.tail) || [1, 1, 1];
    const s = parent < 0 ? [1, 1, 1] : scale[parent], o = parent < 0 ? [0, 0, 0] : REST[parent], p = parent < 0 ? [0, 0, 0] : rest[parent]; rest[i] = REST[i].map((v, k) => p[k] + (v - o[k]) * s[k]);
  };
  const idx = (name, s) => LIMB.includes(name) ? side(name, s) : BONE[name];
  MID.forEach((name, i) => done(i, name, PARENT[name] ? BONE[PARENT[name]] : -1));
  for (const s of [1, -1]) for (const name of ['clav', 'uarm', 'pad', 'farm', 'gun', 'hand', 'fing', 'tip', 'thumb', 'thigh', 'shin', 'foot', 'toe']) done(side(name, s), name, idx(PARENT[name], s));
  EXTRA.forEach(name => done(BONE[name], name, BONE[PARENT[name]]));
  const sole = rest[side('foot', 1)][1] - .095 * scale[side('foot', 1)][1]; for (const r of rest) r[1] -= sole; // stand on the floor again
  const gap = (a, b) => rest[side(a, 1)][1] - rest[side(b, 1)][1];
  return { rest, scale, len: { uarm: gap('uarm', 'farm'), farm: gap('farm', 'hand'), thigh: gap('thigh', 'shin'), shin: gap('shin', 'foot'), ankle: rest[side('foot', 1)][1], ball: .105 * scale[side('foot', 1)][0] } };
}
/** Moves a finished builder from the base joints to the frame's. */
function stretch(b, { rest, scale }) {
  for (let v = 0; v < b.p.length / 3; v++) {
    const p = [0, 0, 0], n = [0, 0, 0];
    for (let j = 0; j < 4; j++) { const w = b.sw[v * 4 + j]; if (!w) continue; const i = b.si[v * 4 + j]; for (let k = 0; k < 3; k++) { p[k] += w * (rest[i][k] + (b.p[v * 3 + k] - REST[i][k]) * scale[i][k]); n[k] += w * b.n[v * 3 + k] / scale[i][k]; } }
    const u = unit(n); for (let k = 0; k < 3; k++) { b.p[v * 3 + k] = p[k]; b.n[v * 3 + k] = u[k]; }
  }
}

const smooth = (a, b, x) => { x = Math.max(0, Math.min(1, (x - a) / (b - a))); return x * x * (3 - 2 * x); };
/** Weights along y through [bone, y of the joint above it, half-width of the bend] from the top down. */
const chain = list => p => {
  let i = 0; while (i < list.length - 1 && p[1] < list[i + 1][1]) i++;
  const next = list[i + 1], here = list[i];
  if (next && p[1] < next[1] + next[2]) { const k = 1 - smooth(next[1] - next[2], next[1] + next[2], p[1]); return [[here[0], 1 - k], [next[0], k]]; }
  if (i && p[1] > here[1] - here[2]) { const k = 1 - smooth(here[1] - here[2], here[1] + here[2], p[1]); return [[list[i - 1][0], 1 - k], [here[0], k]]; }
  return [[here[0], 1]];
};

// ---------- Anatomy
const torsoRadii = keyed([[.88, .06, .085, .07], [.94, .09, .135, .105], [1.0, .098, .160, .122], [1.07, .098, .152, .108], [1.15, .096, .141, .092], [1.24, .110, .157, .100], [1.34, .130, .183, .116], [1.43, .134, .194, .122], [1.5, .108, .178, .110], [1.55, .076, .128, .088], [1.585, .058, .072, .068], [1.63, .050, .054, .056], [1.7, .050, .054, .056]]);
export const torso = loft({ point: y => [y > 1.5 ? -.01 * smooth(1.5, 1.6, y) : 0, y, 0], radii: y => { const [f, s, b] = torsoRadii(y); return [f, s, b, s]; }, power: 2.45, bumps: [[0, 1.4, .03, .09, -.05], [.5, 1.3, .035, .2, -.08], [0, 1.15, .02, .14, -.04]] });
const legRadii = keyed([[-.12, .06, .06, .07, .05], [0, .090, .092, .104, .066], [.15, .103, .100, .102, .076], [.3, .098, .092, .090, .074], [.43, .074, .070, .070, .062], [.503, .064, .058, .054, .055], [.57, .058, .061, .072, .058], [.7, .054, .066, .088, .062], [.84, .049, .052, .062, .050], [1, .045, .046, .050, .044]]);
const legOf = s => loft({ point: t => [.004, .97 - .875 * t, .095 * s], radii: legRadii, side: s, bumps: [[.08, .34, .05, .07, .09], [.9, .37, .05, .06, .09]] });
const armRadii = keyed([[-.12, .03, .03, .03, .03], [0, .066, .064, .066, .052], [.12, .068, .070, .066, .056], [.3, .062, .054, .058, .048], [.46, .047, .043, .045, .041], [.5225, .045, .043, .047, .041], [.62, .054, .055, .048, .048], [.75, .049, .051, .043, .044], [1, .033, .037, .032, .034]]);
const armOf = s => loft({ point: t => [0, 1.49 - .555 * t, .205 * s], radii: armRadii, side: s });
const footRadii = keyed([[0, .024, .026, .036, .026], [.08, .055, .044, .044, .042], [.3, .078, .052, .045, .047], [.5, .058, .055, .045, .050], [.72, .032, .059, .044, .054], [.9, .016, .050, .042, .046], [1, .004, .026, .034, .024]]);
const footOf = s => loft({ point: t => [-.085 + .285 * t, .046, (.095 + .006 * t) * s], radii: footRadii, side: s, axis: 'x', power: 2.8 });
const padOf = s => surface((a, t) => { const u = a * 2 * Math.PI, v = t * Math.PI, r = Math.sin(v); return [Math.cos(v) * .092, 1.488 + Math.cos(u) * r * .09, (.207 + Math.sin(u) * r * .084) * s]; }, () => [0, 1.488, .207 * s]);
function helm(d) {
  const p = 2.35, l = (Math.abs(d[0]) ** p + Math.abs(d[1]) ** p + Math.abs(d[2]) ** p) ** (1 / p) || 1, [x, y, z] = d.map(v => v / l), k = Math.max(0, -y), f = Math.max(0, x);
  return [.006 + x * (x > 0 ? .114 - .012 * k : .126 * (1 - .42 * k * k)), 1.742 + y * (y > 0 ? .134 : .128), z * .087 * (1 - .32 * k ** 1.5) * (1 - .14 * f * f)];
}
// a runs from the face (0) over the crown (.25) to the nape (.5); t from the left ear to the right ear.
export const skull = surface((a, t) => { const u = a * 2 * Math.PI, v = t * Math.PI, r = Math.sin(v); return helm([Math.cos(u) * r, Math.sin(u) * r, -Math.cos(v)]); }, () => [0, 1.742, 0]);

// ---------- Colours. Base suit first, then what each fitted set brings.
const DARK = look('#121a2a', .4, .5), STEEL = look('#6c7888', .8, .34);
const mirror = pts => pts.map(([x, y]) => [-x, y]);

/** `plain` leaves out every plate: a smooth figure for the echoes. */
export function buildBody(parts, { rival = false, q = 1, plain = false, frame = 'runner' } = {}) {
  const b = Object.assign(new Builder(q), { plain }), h = Object.assign(new Builder(q), { taper: true }), B = BONE, low = q < .7, F = BUILD[frame], human = !F.head;
  const suit = F.suit ? { ...F.suit, ...(rival && { glow: '#ff4a3c' }) } : rival ? { main: '#8c2434', trim: '#9c8c92', glow: '#ff5a4a' } : { main: '#4d77ad', trim: '#cdd4df', glow: '#1fc4f0' };
  const UNDER = look(suit.under || '#1a2540', 0, .82, 0), SOFT = look(suit.soft || '#2f4a78', .15, .55, 2), MAIN = look(suit.main, .3, .52), TRIM = look(suit.trim, .12, .55), GLOW = look(suit.glow, 0, .3, 1, 1.5);
  const on = l => (b.look = l, b), info = {};
  const own = { M: MAIN, T: TRIM, G: GLOW, D: DARK, S: STEEL, soft: SOFT };
  const paint = set => {
    if (set == 'stock') return own;
    const L = SETS[set].look;
    return { M: look(L[0], .3, .52), T: look(L[1], .12, .55), G: look(rival ? '#ff5a4a' : L[2], 0, .3, 1, 2), D: DARK, S: STEEL, soft: SOFT };
  };

  // Bones that lie straight back: weights by distance
  const back = (name, n, x0, w) => p => { const u = Math.max(0, Math.min(n - 1, (x0 - p[0]) / w - .5)), i = Math.min(n - 2, Math.floor(u)); return [[B[name + i], 1 - (u - i)], [B[name + (i + 1)], u - i]]; };
  const more = { h, B, torso, tail: back('tail', 5, TAIL0[0], TAILW), scarf: back('scarf', 4, SCARF0[0], SCARFW), wing: m => m > 0 ? B.wingR : B.wingL, tailAt: t => [TAIL0[0] - t * .8, TAIL0[1], 0], scarfAt: t => [SCARF0[0] - t * .62, SCARF0[1], 0], cross,
    lit(col, kind, glow = 1) { h.look = look(col, kind, 0, 0, glow); h.slot = b.slot; return h; } };
  // Torso: undersuit, then abdomen, chest, back, belt and collar
  const spine = chain([[B.neck, 1.56, .03], [B.chest, 1.56, .035], [B.spine, 1.28, .06], [B.pelvis, 1.12, .06]]);
  b.skin = p => p[1] > 1.6 ? [[B.neck, 1]] : spine(p);
  on(UNDER).cover(torso, .885, 1.69, 34, 30, { ao: (a, y) => .55 + .45 * Math.min(1, Math.abs(y - 1.13) * 3 + .3) });
  for (const m of [1, -1]) {
    const P = (l, a, y, pts, o) => on(l).plate(torso, a * m, y, m > 0 ? pts : mirror(pts), o);
    if (!low) for (const [y, w, h] of [[1.262, .050, .046], [1.207, .046, .044], [1.153, .041, .042]]) P(SOFT, .038, y, [[-w * .62, h / 2], [w * .42, h / 2], [w * .62, 0], [w * .42, -h / 2], [-w * .62, -h / 2]], { h: .008, b: .005, r: .008 });
    P(MAIN, .155, 1.185, [[-.045, .085], [.045, .09], [.055, -.02], [.03, -.07], [-.03, -.07], [-.036, 0]], { h: .011 });
    P(MAIN, .31, 1.17, [[-.045, .07], [.045, .06], [.045, -.06], [-.045, -.06]], { h: .009 });
    P(TRIM, .085, 1.392, [[-.084, .062], [.04, .085], [.095, .04], [.085, -.05], [.01, -.075], [-.084, -.05]], { h: .02, b: .008, r: .014, crown: .009 });
    P(MAIN, .17, 1.49, [[-.045, .012], [.06, .03], [.06, -.05], [-.03, -.06]], { h: .013, r: .012 });
    P(MAIN, .30, 1.47, [[-.06, .03], [.05, .03], [.05, -.07], [-.05, -.06]], { h: .012, r: .012 });
    P(MAIN, .10, 1.318, [[-.075, .014], [-.02, -.006], [.06, .02], [.088, .05], [.094, .018], [.055, -.022], [-.02, -.034], [-.075, -.014]], { h: .013, lift: .008, r: .006 });
    P(TRIM, .085, 1.475, [[-.05, .026], [.05, .05], [.07, .014], [.05, -.012], [-.054, -.016]], { h: .013, lift: .012 });
    P(GLOW, .125, 1.475, [[-.02, .004], [.022, .012], [.022, .004], [-.02, -.004]], { h: .004, lift: .023, b: .002, r: .002 });
    P(MAIN, .25, 1.33, [[-.066, .06], [.066, .065], [.06, -.045], [0, -.08], [-.056, -.045]], { h: .011 });
    P(TRIM, .405, 1.41, [[-.075, .075], [.055, .085], [.062, .02], [.03, -.09], [-.03, -.05], [-.07, 0]], { h: .016, b: .006, crown: .006 });
    P(MAIN, .43, 1.25, [[-.055, .055], [.034, .04], [.038, -.04], [-.03, -.06], [-.05, -.02]], { h: .01 });
  }
  on(DARK).plate(torso, 0, 1.415, [[-.022, .03], [.022, .03], [.028, 0], [.0, -.04], [-.028, 0]], { h: .024, r: .005 });
  on(GLOW).plate(torso, 0, 1.415, [[-.012, .016], [.012, .016], [.016, 0], [0, -.024], [-.016, 0]], { h: .008, lift: .02, b: .003, r: .003, crown: .003 });
  if (!low) for (let y = 1.12; y < 1.5; y += .052) on(STEEL).plate(torso, .5, y, [[-.017, .02], [.017, .02], [.011, -.02], [-.011, -.02]], { h: .018, r: .005 });
  b.skin = B.pelvis;
  on(TRIM).cover(torso, 1.035, 1.078, 34, 2, { up: .013 }); on(TRIM).cover(surface((a, t) => { const f = torso.frame(a, 1.035 + .043 * t), y = torso.at(a, 1.0565); return f.o; }, () => [0, 1.05, 0]), 0, 1, 34, 1, { up: .002 });
  on(DARK).plate(torso, 0, 1.057, [[-.034, .03], [.034, .03], [.042, 0], [.034, -.03], [-.034, -.03], [-.042, 0]], { h: .014, lift: .013 });
  on(GLOW).plate(torso, 0, 1.057, [[-.016, .005], [.016, .005], [.016, -.005], [-.016, -.005]], { h: .003, lift: .027, b: .002, r: .002 });
  for (const m of [1, -1]) { on(DARK).box(mount(torso, .2 * m, 1.055, .024), .05, .052, .028); on(DARK).box(mount(torso, .37 * m, 1.055, .024), .055, .05, .026); }
  on(MAIN).plate(torso, 0, .975, [[-.05, .045], [.05, .045], [.028, -.055], [-.028, -.055]], { h: .014, crown: .008 });
  on(MAIN).plate(torso, .5, .985, [[-.06, .045], [.06, .045], [.03, -.05], [-.03, -.05]], { h: .013, crown: .006 });

  // Neck guard
  b.skin = B.neck; on(SOFT).cover(torso, 1.585, 1.66, 20, 4, { up: .006, ao: () => .6 });
  b.skin = B.chest; on(MAIN).sleeve(torso, 1.548, 1.6, 26, 1, .026); b.skin = B.neck; on(SOFT).sleeve(torso, 1.6, 1.655, 20, 1, .016); b.skin = B.chest; on(SOFT).cover(torso, 1.44, 1.555, 30, 4, { up: .004 });

  for (const s of [1, -1]) {
    const J = n => side(n, s), slot = s > 0 ? 2 : 3, name = s > 0 ? 'rarm' : 'larm', set = parts[name], arm = armOf(s), leg = legOf(s), foot = footOf(s), pad = padOf(s);
    // Trapezius plate, shoulder and arm
    b.slot = 0; b.skin = J('clav');
    on(TRIM).plate(torso, .205 * s, 1.525, s > 0 ? [[-.05, .03], [.04, .03], [.055, -.03], [-.055, -.035]] : mirror([[-.05, .03], [.04, .03], [.055, -.03], [-.055, -.035]]), { h: .02, r: .012 });
    b.skin = p => { const w = chain([[J('uarm'), 9, 0], [J('farm'), 1.2, .045], [J('hand'), .935, .02]])(p); return w; };
    on(UNDER).cover(arm, -.09, 1.01, 18, 22, { ao: (a, t) => t < .3 ? .7 : 1 });
    const K = paint(set); b.slot = slot;
    b.skin = J('pad');
    on(K.T).plate(pad, .15, .5, [[-.07, -.082], [.06, -.09], [.098, -.05], [.098, .05], [.06, .09], [-.07, .082]], { h: .012, b: .006, r: .02, crown: .006 });
    on(K.M).plate(pad, .245, .5, [[-.02, -.07], [.016, -.08], [.03, -.04], [.03, .04], [.016, .08], [-.02, .07]], { h: .01, lift: .012, r: .01 });
    b.skin = J('uarm');
    on(K.M).sleeve(arm, .2, .36, 18, 3, .008); on(K.D).sleeve(arm, .36, .385, 18, 1, .006); on(K.T).sleeve(arm, .385, .43, 18, 1, .010);
    on(K.M).plate(arm, .25, .33, [[-.055, -.055], [.055, -.055], [.05, .03], [0, .06], [-.05, .03]], { h: .012, r: .012 });
    if (!low) on(SOFT).plate(arm, .0, .31, [[-.028, -.05], [.028, -.05], [.022, .045], [-.022, .045]], { h: .008 });
    b.skin = J('farm');
    on(K.T).sleeve(arm, .62, .95, 18, 4, .009);
    on(K.D).plate(arm, .5, .53, [[-.034, -.034], [.034, -.034], [.026, .034], [0, .05], [-.026, .034]], { h: .016, crown: .008 });
    on(K.T).plate(arm, .27, .77, [[-.062, -.09], [.05, -.1], [.066, -.05], [.05, .1], [-.05, .1], [-.066, -.04]], { h: .017, b: .006, r: .014, crown: .003 });
    on(K.T).plate(arm, .73, .78, [[-.05, -.08], [.05, -.08], [.042, .09], [-.042, .09]], { h: .013 });
    on(K.G).plate(arm, .29, .78, [[-.013, -.05], [.013, -.058], [.013, .05], [-.013, .058]], { h: .004, lift: .018, b: .002, r: .004 });
    on(K.D).lathe({ o: [0, .955, .205 * s], x: [1, 0, 0], y: [0, 1, 0], z: [0, 0, 1] }, [[.03, -.012], [.042, -.012], [.044, .004], [.036, .012], [.03, .012]], 16);
    // Hand
    b.slot = 0; b.skin = J('hand'); const pf = { o: [0, .887, .205 * s], x: [1, 0, 0], y: [0, -1, 0], z: [0, 0, s] };
    on(UNDER).slab(pf, [[-.036, -.05], [.034, -.05], [.043, .0], [.042, .048], [-.041, .048], [-.042, 0]], .036, { b: .013, r: .014 });
    on(DARK).slab(shift(pf, 0, 0, .017), [[-.03, -.03], [.03, -.03], [.036, .035], [-.036, .035]], .016, { b: .006, r: .008 });
    const finger = (o, dir, r, l, bone) => { b.skin = bone; on(UNDER).lathe(basis(o, [0, 0, 1], dir), [[0, -.012], [r * .8, -.008], [r, 0], [r * .92, l * .85], [r * .6, l], [0, l + r * .4]], 8); };
    for (let i = 0; i < 4; i++) {
      const x = .031 - i * .0205, sp = (1.4 - i) * .07, l = [.043, .047, .045, .036][i];
      finger([x, .84, .205 * s], unit([sp, -1, 0]), .0118, .047, J('fing')); finger([x + sp * .046, .794, .205 * s], unit([sp, -1, 0]), .0108, l, J('tip'));
      if (!low) { b.skin = J('fing'); on(DARK).box({ o: [x + sp * .02, .818, (.205 + .0115 * 1) * s], x: [1, 0, 0], y: [0, 1, 0], z: [0, 0, s] }, .016, .026, .008); }
    }
    finger([.034, .905, .203 * s], unit([.62, -.72, -.25 * s]), .0135, .058, J('thumb'));

    // Leg and boot
    b.slot = 0; b.skin = chain([[B.pelvis, 9, 0], [J('thigh'), .99, .03], [J('shin'), .53, .055], [J('foot'), .095, .02]]);
    on(UNDER).cover(leg, -.11, 1, 22, 28, { ao: (a, t) => (t < .25 ? .72 : 1) * (a > .6 && a < .9 ? .7 : 1) });
    const Q = paint(parts.legs); b.slot = 4; b.skin = J('thigh');
    on(Q.M).sleeve(leg, .13, .335, 24, 4, .008); on(Q.D).sleeve(leg, .335, .365, 24, 1, .005); on(Q.T).sleeve(leg, .365, .425, 24, 1, .010);
    on(Q.M).plate(leg, .07, .21, [[-.07, -.1], [.03, -.125], [.075, -.06], [.06, .1], [.0, .135], [-.05, .1]], { h: .010, lift: .006, b: .006, r: .016, crown: .004 });
    on(Q.T).plate(leg, .225, .20, [[-.045, -.1], [.05, -.13], [.066, 0], [.034, .115], [-.03, .085]], { h: .016, lift: .008, r: .014, b: .006 });
    on(Q.M).plate(leg, .5, .25, [[-.05, -.07], [.05, -.07], [.04, .1], [-.04, .1]], { h: .008, lift: .006 });
    b.skin = J('shin'); on(Q.T).sleeve(leg, .585, .625, 24, 1, .012); on(Q.D).sleeve(leg, .625, .645, 24, 1, .007); on(Q.M).sleeve(leg, .645, .87, 24, 4, .010); on(Q.D).sleeve(leg, .87, .93, 24, 1, .008);
    on(Q.T).plate(leg, 0, .505, [[-.032, -.058], [.032, -.058], [.05, -.012], [.034, .05], [0, .066], [-.034, .05], [-.05, -.012]], { h: .026, b: .009, r: .009, crown: .012 });
    on(Q.M).plate(leg, .02, .75, [[-.045, -.135], [.045, -.135], [.056, -.05], [.036, .15], [-.036, .15], [-.056, -.05]], { h: .014, lift: .009, b: .007, r: .012, crown: .006 });
    on(Q.M).plate(leg, .48, .715, [[-.055, -.1], [.055, -.1], [.062, 0], [.036, .11], [-.036, .11], [-.062, 0]], { h: .010, lift: .008, r: .016, crown: .003 });
    on(Q.G).plate(leg, .22, .74, [[-.006, -.07], [.006, -.075], [.006, .06], [-.006, .065]], { h: .005, lift: .010, b: .002, r: .003 });
    on(Q.T).lathe({ o: [.002, .15, .095 * s], x: [1, 0, 0], y: [0, 1, 0], z: [0, 0, 1] }, [[.046, -.03], [.066, -.03], [.070, .006], [.060, .026], [.046, .026]], 18);
    b.skin = p => { const k = smooth(.085, .125, p[0]); return [[J('foot'), 1 - k], [J('toe'), k]]; };
    on(Q.M).cover(foot, .005, .995, 18, 16, { up: .003 });
    on(Q.D).plate(foot, 0, .5, [[-.042, -.045], [.042, -.045], [.048, .02], [.03, .05], [-.03, .05], [-.048, .02]], { h: .012, r: .01 });
    on(Q.T).plate(foot, 0, .80, [[-.036, -.024], [.036, -.024], [.036, .012], [.018, .026], [-.018, .026], [-.036, .012]], { h: .009, r: .01 });
    on(Q.T).slab({ o: [.058, .011, .098 * s], x: [1, 0, 0], y: [0, 0, s], z: [0, 1, 0] }, [[-.155, -.034], [-.11, -.052], [.04, -.06], [.12, -.052], [.158, -.014], [.156, .024], [.09, .064], [0, .058], [-.11, .052], [-.155, .03]], .024, { b: .006, r: .02 });

    SETS[set][name]?.({ b, on, ...K, ...more, arm, pad, s, bone: J, mount, shift, edgeOn, proud, tilt, basis, info, low });
    if (F.limb) { b.slot = 0; F.limb({ b, on, ...own, ...more, arm, pad, leg, foot, s, bone: J, mount, shift, edgeOn, proud, tilt, basis }); }
    b.slot = 4; SETS[parts.legs].legs?.({ b, on, ...Q, ...more, leg, foot, s, bone: J, mount, shift, edgeOn, proud, tilt, basis, info, low });
  }

  // Head
  const H = paint(parts.head), kit = { b, on, ...H, skull, mount, shift, edgeOn, proud, tilt, basis, info, low }; b.slot = 1; b.skin = B.head;
  if (human) {
  on(H.M).cover(skull, .02, .98, 30, 22, { ao: a => a > .72 && a < .92 ? .45 : 1 });
  on(H.D).plate(skull, .012, .5, [[-.024, -.088], [.012, -.102], [.034, -.05], [.034, .05], [.012, .102], [-.024, .088], [-.05, .03], [-.05, -.03]], { h: .007, b: .003, r: .01 });
  on({ ...H.G, layer: 3, rough: .1, glow: 1.0 }).plate(skull, .012, .5, [[-.012, -.082], [.01, -.094], [.025, -.045], [.025, .045], [.01, .094], [-.012, .082], [-.034, .026], [-.034, -.026]], { h: .006, lift: .006, b: .004, r: .008, crown: .004 });
  on(H.T).plate(skull, .128, .5, [[-.052, -.075], [-.03, -.092], [.03, -.058], [.048, -.02], [.048, .02], [.03, .058], [-.03, .092], [-.052, .075], [-.034, .022], [-.034, -.022]], { h: .011, b: .005, r: .006 });
  on(H.D).plate(skull, .885, .5, [[-.03, -.03], [.024, -.04], [.034, 0], [.024, .04], [-.03, .03]], { h: .012, r: .008 });
  for (const m of [1, -1]) {
    on(H.T).plate(skull, .905, .5 + .235 * m, m > 0 ? [[-.045, -.024], [.03, -.036], [.046, .02], [.0, .04], [-.045, .014]] : [[-.045, .024], [.03, .036], [.046, -.02], [.0, -.04], [-.045, -.014]], { h: .012, r: .008 });
    if (!low) for (let i = 0; i < 3; i++) on(H.S).box(mount(skull, .875 + i * .024, .5 + .055 * m, .012), .006, .03, .006, { b: .002, r: .002 });
    const ear = { o: [-.012, 1.738, .078 * m], x: [1, 0, 0], y: [0, 0, m], z: [0, 1, 0] };
    on(H.T).lathe(ear, [[.0, 0], [.040, 0], [.040, .014], [.033, .021], [.024, .021], [.022, .014], [0, .014]], 20);
    on(H.G).lathe(ear, [[.013, .014], [.013, .019], [0, .02]], 12);
  }
  on(H.D).plate(skull, .40, .5, [[-.05, -.05], [.05, -.045], [.055, 0], [.05, .045], [-.05, .05]], { h: .009, r: .012 });
  } else {
    // The frame's own face; a fitted head part sits on it as a crest
    on(MAIN).cover(skull, .02, .98, 30, 22, { ao: a => a > .72 && a < .92 ? .45 : 1 }); h.skin = B.head; F.head({ ...kit, ...own, ...more });
    b.slot = 0; F.body({ ...kit, ...own, ...more }); b.slot = 1; b.skin = B.head;
  }
  if (human || parts.head != 'stock') SETS[parts.head].head({ ...kit, ...more });
  const fit = proportions(frame); if (F.size) { stretch(b, fit); stretch(h, fit); }
  return { geometry: b.build(), light: !low && h.p.length ? h.build() : null, muzzle: (info.muzzle || .5) * fit.scale[side('gun', 1)][1] };
}
