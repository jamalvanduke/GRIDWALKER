// Hex-Chrono: a grey owl with crystal wings and a clock for a heart. It stops time.
import { THREE, Build, M, FILM, shade, clamp, lerp, smooth } from './hexling-kit.js';
import { pairs, blade, gold } from './hexling-trim.js';
const { sin, cos, PI, abs, max, min, floor } = Math;
const D = new THREE.Vector3();

/** A toothed wheel with spokes, lying in the xy plane. */
export function gear(b, bone, at, R, teeth, mat, { hole = .62, depth = .022, spokes = 4, rot = [0, 0, 0], hub = 0 } = {}) {
  const s = new THREE.Shape(), T = teeth * 4; for (let i = 0; i <= T; i++) { const a = i / T * PI * 2, r = i % 4 == 1 || i % 4 == 2 ? R : R * .84; s[i ? 'lineTo' : 'moveTo'](cos(a) * r, sin(a) * r); }
  const h = new THREE.Path(); h.absarc(0, 0, R * hole, 0, PI * 2, true); s.holes.push(h);
  const g = new THREE.ExtrudeGeometry(s, { depth, bevelEnabled: true, bevelSize: R * .025, bevelThickness: R * .03, bevelSegments: 1, curveSegments: 9 }); g.translate(0, 0, -depth / 2); b.add(bone, g, mat, { at, rot });
  const e = new THREE.Euler(...rot); for (let i = 0; i < spokes; i++) { const a = i / spokes * PI * 2; b.add(bone, new THREE.BoxGeometry(R * hole * 1.05, R * .11, depth * .8).translate(R * hole * .5, 0, 0).rotateZ(a).applyMatrix4(new THREE.Matrix4().makeRotationFromEuler(e)), mat, { at }); }
  if (hub) b.add(bone, new THREE.CylinderGeometry(R * hub, R * hub, depth * 1.6, 12).rotateX(PI / 2), mat, { at, rot });
}
const NUM = ['XII', 'I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI'];
/** Roman numerals made of strokes of light, standing on a circle in the xy plane. */
function numeral(b, bone, c, text, h, mat, spin) {
  const w = { I: .34, V: .72, X: .72 }, total = [...text].reduce((a, q) => a + w[q], 0) * h; let x = -total / 2; const X = new THREE.Matrix4().makeRotationZ(spin).setPosition(...c), t = h * .1;
  const bar = (x0, lean, k = 1) => b.add(bone, new THREE.BoxGeometry(t * k, h, t * .5).applyMatrix4(new THREE.Matrix4().makeShear(0, 0, lean, 0, 0, 0)).translate(x0, 0, 0).applyMatrix4(X), mat), cap = (x0, y, W) => b.add(bone, new THREE.BoxGeometry(W, t * .55, t * .5).translate(x0, y, 0).applyMatrix4(X), mat);
  for (const q of text) { const m = x + w[q] * h / 2; if (q == 'I') bar(m, 0, 1.25); else if (q == 'V') { bar(m - h * .14, -.27, 1.25); bar(m + h * .14, .27, .7); } else { bar(m, -.5, 1.25); bar(m, .5, .7); } x += w[q] * h; }
  cap(0, h / 2, total * .96); cap(0, -h / 2, total * .96);
}

export const hexchrono = {
  lesser: ['tick'], height: 2.12, tall: 1.6, light: '#7fefff', glow: '#5fe6ff', pace: 9, wind: .8, rimA: '#7fe8ff', rimB: '#8a7aff', rim: .9, turn: .1,
  anchors: { head: ['head', 0, 1.42, .04], muzzle: ['handM', 0, .93, .3], chest: ['body', 0, .93, .05], hand: ['wing3L', .7, 1.5, -.05] },
  build() {
    const b = new Build(pairs({ root: [null, 0, 0, 0], body: ['root', 0, .88, 0], head: ['body', 0, 1.14, .04], beak: ['head', 0, 1.17, .2], browL: ['head', .05, 1.29, .16], heart: ['body', 0, .93, .19], handH: ['heart', 0, .93, .23], handM: ['heart', 0, .93, .235], cog: ['heart', -.135, .99, .16],
      wingL: ['body', .14, 1.03, -.05], wing2L: ['wingL', .36, 1.14, -.09], wing3L: ['wing2L', .58, 1.36, -.1], cogW: ['root', 0, 0, 0], gearWL: ['wing2L', .4, 1.19, -.03], tail: ['body', 0, .68, -.1], tail2: ['tail', 0, .52, -.22], legL: ['body', .085, .66, .05], footL: ['legL', .1, .52, .1],
      nums: ['root', 0, .98, -.34], gearA: ['root', .62, .62, .34], gearB: ['root', -.62, .6, .22], gearC: ['root', -.66, 1.1, .1], gearD: ['root', .52, .98, .42], dial: ['root', 0, .02, 0], dialH: ['dial', 0, .03, 0], dialM: ['dial', 0, .03, 0] }));
    const grey = M('#6d7382', .62, .05, 'feather'), pale = M('#c3c8d4', .6, .05, 'feather'), dark = M('#4c505d', .6, .1, 'feather'), steel = M('#79879a', .3, .7, 'metal'), ink = M('#141821', .35, .2), horn = M('#23262f', .25, .3), tal = M('#b08a5a', .45, .1, 'leather'), cy = M('#38dcff', .2, 0, 'plain', { e: 1.15 }), eye = M('#8ff6ff', .15, 0, 'plain', { e: 1.7 }), face = M('#0d3a4a', .15, .2, 'plain', { e: .5 }), C = [M('#2fa9c9', .16, .25, 'feather', { e: .14 }), M('#66d6ea', .16, .2, 'feather', { e: .18 }), M('#aef0f8', .2, .1, 'feather', { e: .2 })];
    b.sculpt(.0185, s => {
      s.ball('body', [0, .9, .0], [.185, .25, .17], grey); s.ball('body', [0, .74, -.03], [.14, .15, .13], grey, { k: .06 }); s.ball('body', [.1, 1.04, .0], [.12, .1, .12], grey, { k: .05, mirror: true }); s.ball('body', [0, .98, .06], [.15, .15, .13], pale, { k: .04 });
      s.ball('legL', [.085, .67, .05], [.072, .1, .08], pale, { k: .02, mirror: true }); s.limb('legL', [.09, .62, .07], [.1, .53, .1], .042, .024, pale, { k: .02, mirror: true });
      for (const [x, z] of [[-.05, .075], [.0, .095], [.05, .075], [.0, -.065]]) { s.limb('footL', [.1, .515, .105], [.1 + x, .49, .105 + z], .022, .018, tal, { k: .012, mirror: true }); s.limb('footL', [.1 + x, .49, .105 + z], [.1 + x * 1.35, .43, .105 + z * 1.4], .017, .003, horn, { k: .005, mirror: true }); }
    });
    b.sculpt(.0155, s => { // broad flat face, heavy brow running up into the horns
      s.ball('head', [0, 1.21, .03], [.172, .15, .145], grey); s.ball('head', [.07, 1.2, .115], [.088, .092, .06], pale, { k: .02, mirror: true }); s.ball('head', [.07, 1.205, .165], [.058, .058, .026], ink, { cut: true, k: .012, mirror: true }); s.ball('head', [0, 1.115, .1], [.075, .05, .07], pale, { k: .03 });
      s.limb('browL', [.012, 1.235, .19], [.1, 1.3, .15], .026, .03, dark, { k: .014, mirror: true }); s.limb('browL', [.1, 1.3, .15], [.205, 1.42, .03], .032, .004, dark, { k: .02, mirror: true }); s.limb('browL', [.08, 1.305, .11], [.15, 1.375, .02], .026, .004, grey, { k: .02, mirror: true });
      s.limb('head', [0, 1.21, .175], [0, 1.155, .235], .03, .02, horn, { k: .01 }); s.limb('head', [0, 1.155, .235], [0, 1.105, .222], .02, .003, horn, { k: .012 }); s.limb('beak', [0, 1.14, .195], [0, 1.115, .205], .018, .006, horn, { k: .003 });
    });
    b.both(() => { b.ball('head', .053, eye, { at: [.07, 1.203, .142], scale: [1, .92, .5], rot: [0, .18, 0], seg: 18 }); b.ball('head', .013, M('#ffffff', .2, 0, 'plain', { e: 3 }), { at: [.068, 1.205, .165], scale: [1, 1, .4], seg: 10, seg2: 6 }); b.ring('head', .053, .008, cy, { at: [.07, 1.203, .148], rot: [0, .18, 0], seg: 24, tube: 6 });
      // face feathers fan out from the eyes; breast feathers in rows
      for (let i = 0; i < 9; i++) { const a = -1.9 + i * .42; blade(b, 'head', [.085 + cos(a) * .06, 1.2 + sin(a) * .065, .135], [cos(a) * .07, sin(a) * .07, -.045], [-sin(a), cos(a), 0], .02, i % 2 ? pale : grey, { nv: 3, nu: 2 }); }
      for (let r = 0; r < 6; r++) for (let i = 0; i < 5; i++) { const y = 1.06 - r * .062, a = .42 + i * .5 + (r % 2) * .25, R = .19 * Math.sqrt(max(.05, 1 - ((y - .92) / .27) ** 2)) + .012; blade(b, 'body', [sin(a) * R, y, cos(a) * R * .93], [sin(a) * .022, -.085, cos(a) * .022], [cos(a), 0, -sin(a)], .036, r < 2 ? pale : (i + r) % 3 ? grey : dark, { nv: 3, nu: 2, ridge: .3 }); }
      for (let i = 0; i < 5; i++) blade(b, 'legL', [.09 + sin(i * 1.3) * .055, .67, .055 + cos(i * 1.3) * .06], [sin(i * 1.3) * .02, -.1, cos(i * 1.3) * .02], [cos(i * 1.3), 0, -sin(i * 1.3)], .032, pale, { nv: 3, nu: 2 });
    });
    // the clock in its breast
    b.lathe('heart', [[.118, -.045], [.13, -.03], [.132, 0], [.124, .018], [.108, .02], [.104, .006]], steel, { at: [0, .93, .19], rot: [PI / 2, 0, 0], seg: 32 }); b.ring('heart', .118, .007, cy, { at: [0, .93, .211], seg: 36, tube: 6 }); b.ball('heart', .104, face, { at: [0, .93, .186], scale: [1, 1, .22], seg: 26 });
    for (let i = 0; i < 12; i++) { const a = i / 12 * PI * 2; b.add('heart', new THREE.BoxGeometry(i % 3 ? .006 : .011, i % 3 ? .016 : .026, .006), cy, { at: [sin(a) * .084, .93 + cos(a) * .084, .204], rot: [0, 0, -a] }); }
    b.plate('handH', [[-.007, -.012], [.007, -.012], [.002, .048], [-.002, .048]], .005, eye, { at: [0, .93, .222], bevel: .002, steps: 1 }); b.plate('handM', [[-.005, -.018], [.005, -.018], [.0015, .076], [-.0015, .076]], .004, eye, { at: [0, .93, .23], bevel: .002, steps: 1 }); b.ball('heart', .012, eye, { at: [0, .93, .23], seg: 8, seg2: 6 });
    gear(b, 'cog', [-.135, .99, .15], .05, 9, cy, { depth: .012, rot: [0, -.55, 0], hub: .25 });
    b.both(() => { // wings: feathered arm, a wheel at the wrist, three tiers of crystal
      b.sculpt(.021, s => { s.limb('wingL', [.13, 1.02, -.05], [.36, 1.14, -.09], .062, .046, grey); s.limb('wing2L', [.36, 1.14, -.09], [.58, 1.36, -.1], .046, .036, grey, { k: .02 }); s.limb('wing3L', [.58, 1.36, -.1], [.7, 1.54, -.1], .034, .012, pale, { k: .02 }); });
      gear(b, 'gearWL', [.385, 1.165, -.035], .092, 12, cy, { depth: .014, hole: .7, spokes: 3, hub: .2, rot: [0, 0, 0] }); gear(b, 'gearWL', [.5, 1.3, -.05], .055, 9, cy, { depth: .012, hole: .66, spokes: 3 });
      const P = t => t < .45 ? [lerp(.13, .36, t / .45), lerp(1.02, 1.14, t / .45)] : t < .8 ? [lerp(.36, .58, (t - .45) / .35), lerp(1.14, 1.36, (t - .45) / .35)] : [lerp(.58, .7, (t - .8) / .2), lerp(1.36, 1.54, (t - .8) / .2)];
      const tier = (n, L, W, z, a0, a1, mats) => { for (let i = 0; i < n; i++) { const t = i / (n - 1), [x, y] = P(t), a = lerp(a0, a1, t ** 1.1), l = L * (.55 + .55 * sin(PI * (.18 + t * .55))); blade(b, t < .4 ? 'wingL' : t < .76 ? 'wing2L' : 'wing3L', [x, y, z], [cos(a) * l, sin(a) * l, -.05 * l], [-sin(a), cos(a), .1], W, mats[i % mats.length], { bend: [0, .08 * l, 0], sway: .03, ph: t * 2, nv: 6, nu: 2, tip: .8, ridge: .3, back: C[1] }); } };
      tier(12, .54, .05, -.13, -1.45, .72, [C[0], C[1]]); tier(9, .34, .046, -.105, -1.3, .72, [C[1], C[2]]); tier(8, .2, .036, -.075, -1.2, .7, [grey, dark]);
      for (let i = 0; i < 4; i++) { const a = .1 + i * .24; blade(b, ['tail', 'tail2'], [.015 + i * .018, .7, -.1], [sin(a) * .34, -.36 + i * .05, -.16], [cos(a), .3, sin(a) * .4], .05, C[i % 3], { sway: .05, ph: i, nv: 6, nu: 2, tip: .85 }); }
    });
    gear(b, 'gearA', [.62, .62, .34], .125, 14, steel, { hole: .74, spokes: 0 }); b.ring('gearA', .09, .007, cy, { at: [.62, .62, .352], seg: 28, tube: 5 }); b.add('gearA', new THREE.BoxGeometry(.008, .07, .008).translate(0, .03, 0), eye, { at: [.62, .62, .35] }); b.add('gearA', new THREE.BoxGeometry(.008, .05, .008).translate(0, .02, 0), eye, { at: [.62, .62, .35], rot: [0, 0, -1.9] });
    gear(b, 'gearB', [-.62, .6, .22], .1, 12, steel, { hub: .25 }); b.ring('gearB', .064, .006, cy, { at: [-.62, .6, .235], seg: 24, tube: 5 }); gear(b, 'gearC', [-.66, 1.1, .1], .06, 10, cy, { depth: .014, hub: .2 }); gear(b, 'gearD', [.52, .98, .42], .05, 9, cy, { depth: .014, spokes: 3 });
    b.see(() => {
      const L = FILM('#46dcff', 3, 1, 1.15), L2 = FILM('#46dcff', 3, .45, 1), R = .62; const N = FILM('#46dcff', 3, 1, .8); NUM.forEach((n, i) => { const a = i / 12 * PI * 2; if (cos(a) < .4) numeral(b, 'nums', [sin(a) * .84, .9 + cos(a) * .66, -.34], n, .1, N, 0); });
      const flat = (R0, R1, m) => b.sheet('dial', (u, v) => { const a = u * PI * 2, r = lerp(R0, R1, v); return [sin(a) * r, .022, cos(a) * r]; }, 56, 1, m, { single: true }); flat(R - .02, R + .012, L); flat(R - .075, R - .066, L); flat(0, R - .08, FILM('#1a8fb0', 3, .16, 1));
      for (let i = 0; i < 60; i++) { const a = i / 60 * PI * 2, q = i % 5 ? .022 : .06; b.add('dial', new THREE.PlaneGeometry(i % 5 ? .007 : .016, q).rotateX(-PI / 2).rotateY(a), L, { at: [sin(a) * (R - .1 - q / 2), .024, cos(a) * (R - .1 - q / 2)] }); }
      b.add('dialH', new THREE.PlaneGeometry(.03, .3).rotateX(-PI / 2).translate(0, 0, .13), L, { at: [0, .026, 0] }); b.add('dialM', new THREE.PlaneGeometry(.018, .46).rotateX(-PI / 2).translate(0, 0, .2), L, { at: [0, .028, 0] });
      b.sheet('dial', (u, v) => { const a = -u * PI * 2, r = R + v * .12; return [sin(a) * r, .02 + v * .75, cos(a) * r]; }, 40, 5, FILM('#2fc4e8', 4, 1, .42), { single: true });
    });
    return b.finish();
  },
  motes: { n: 18, c: ['#5fe6ff', '#bff8ff'], heat: 2, at(i, s, q, o) { const v = s.frozen ? .5 : (s.t * (.16 + q[0] * .16) + q[1]) % 1; o.x = (q[2] - .5) * 1.6; o.z = (q[3] - .5) * .9; o.y = .1 + v * 1.6; o.s = (.008 + q[0] * .013) * sin(v * PI); o.a = v * 4; } },
  pose(r, s) {
    const { t, w, k, o, h, d, m, f, sd } = s, { v, j } = s, i = (1 - d) * (1 - w) * (1 - k)* (1 - s.v) * (1 - s.j), beat = t * 2.7, F = sin(beat), G = sin(beat - .7), sec = floor(t * 1.5) + smooth(0, .16, t * 1.5 % 1), stop = 1 - k; s.frozen = k > .5;
    // every wheel and hand runs on one clock; the wind-up runs it backwards, the strike stops it dead
    if (s.clock === undefined) s.clock = 0; s.clock += (t - (s.last ?? t)) * (1 - 9 * w * w) * stop * (1 - .8 * d); s.last = t; const c = s.clock, tick = floor(c * 1.5) + smooth(0, .16, ((c * 1.5) % 1 + 1) % 1);
    r.r('handM', 0, 0, -tick * PI / 6); r.r('handH', 0, 0, -tick * PI / 72 - 1); r.r('cog', 0, 0, c * 1.6); r.r('gearWL', 0, 0, .02 * F); r.r('gearA', .15 * sin(t), .5 + .2 * sin(t * .7), c * .8); r.r('gearB', 0, -.4 + .2 * sin(t * .8), -c * 1.1); r.r('gearC', .2 * sin(t * 1.2), .3, c * 1.9); r.r('gearD', 0, .4, -c * 2.3); r.r('dialM', 0, -tick * PI / 6, 0); r.r('dialH', 0, -tick * PI / 72 - 1, 0); r.r('nums', 0, .1 * sin(t * .5), .06 * sin(t * .6)); r.s('nums', 1 + .1 * w - .12 * k); for (const [n, q] of [['A', 0], ['B', 2], ['C', 4], ['D', 1]]) r.p('gear' + n, 0, .045 * sin(t * 1.3 + q) * stop, 0);
    r.s('head', 1.2);
    // idle: heavy, unhurried wingbeats; the head turns in ticks, like a second hand
    r.p('body', 0, (.05 * -cos(beat) + .02) * (1 - d) * stop, 0); r.r('body', .06 + .05 * G * i, 0, .02 * sin(t * .9) * i); r.lr('wing', 0, .1 * G * i, (.38 * F + .02) * i); r.lr('wing2', 0, 0, .3 * G * i); r.lr('wing3', 0, 0, .28 * sin(beat - 1.3) * i); r.r('head', .04 * F * i, .55 * sin(floor(sec) * 1.9) * smooth(0, .2, 1) * i * .8, .22 * sin(floor(sec) * 2.7) * i); r.r('tail', .12 * G, 0, 0); r.r('tail2', .14 * sin(beat - 1.5)); r.lr('leg', .15 + .1 * G); r.lr('foot', .1 * F);
    r.r('body', .32 * f * m, 0, -.3 * sd * m); r.lr('wing', 0, .5 * m, .15 * m); r.lr('leg', .5 * m); r.p('body', 0, .08 * m, 0);
    // wind-up: climbs, wings haul up and back like a drawn spring, the clock in its breast swells and races backwards
    r.p('body', s.shake * .012, .17 * w, -.12 * w); r.r('body', -.3 * w); r.r('head', .16 * w, .2 * w, 0); r.lr('wing', 0, .75 * w, .26 * w); r.lr('wing2', 0, .3 * w, .14 * w); r.lr('wing3', 0, 0, .1 * w); r.s('heart', 1 + .3 * w, 1 + .3 * w, 1 + .5 * w); r.lr('leg', -.6 * w); r.lr('foot', -.4 * w); r.r('tail', -.4 * w); r.lr('brow', .15 * w, 0, -.1 * w); r.s('dial', 1 + .16 * w, 1, 1 + .16 * w);
    // strike: wings slam shut to the front like the two hands of a clock, and everything hangs still
    r.p('body', 0, .04 * k, .62 * k); r.r('body', .34 * k); r.r('head', -.80 * k, .34 * k, 0); r.r('beak', .7 * k); r.lr('wing', 0, -.42 * k, -.12 * k); r.lr('wing2', 0, -.3 * k, -.1 * k); r.lr('wing3', 0, -.2 * k, -.08 * k); r.s('heart', 1 + .45 * k, 1 + .45 * k, 1 + .8 * k); r.lr('leg', -.95 * k, 0, .15 * k); r.lr('foot', -.5 * k); r.r('tail', -.5 * k); r.s('dial', 1 + .35 * k, 1, 1 + .35 * k);
    r.lr('wing', 0, 0, 0); r.s('wingL', .92); r.s('wingR', .92);
    // tick, the lesser move: winds its head right round, then snaps it back and flicks one hour off its wing
    r.r('head', .1 * v, .9 * v, .3 * v); r.r('wingR', 0, .7 * v, -.5 * v); r.r('wing2R', 0, .4 * v, -.3 * v); r.r('body', 0, .35 * v, 0); r.r('head', -.62 * j, .72 * j, 0); r.r('beak', .8 * j); r.r('body', .2 * j, -.55 * j, 0); r.r('wingR', 0, 1.35 * j, -.1 * j); r.r('wing2R', 0, .6 * j, 0); r.p('body', 0, 0, .12 * j);
    // settle: time catches up in a shudder
    r.r('head', 0, sin(t * 26) * .24 * o, 0); r.lr('wing', 0, 0, sin(t * 19) * .22 * o); r.p('body', 0, -.07 * o, 0); r.r('body', .1 * o);
    r.p('root', 0, .05 * h, -.27 * h); r.r('body', -.6 * h, .3 * h * s.side, .35 * h * s.side); r.r('head', .2 * h, .7 * h * s.side, 0); r.lr('wing', 0, -.6 * h, .5 * h); r.lr('wing3', 0, 0, .5 * h); r.lr('leg', -.8 * h, 0, .3 * h); r.r('beak', .5 * max(0, h)); for (const n of 'ABCD') r.p('gear' + n, .05 * h * s.side, .14 * h, -.1 * h);
    // dazed: grounded, wings draped, the hour hand twitching between two marks, wheels fallen flat
    const a = t * 2.2; r.p('body', 0, -.42 * d + .012 * sin(a) * d, 0); r.r('body', .22 * d, 0, .1 * sin(a) * d); r.r('head', .3 * d + .08 * cos(a) * d, .2 * sin(a) * d, .45 * sin(a * .5) * d); r.lr('wing', 0, .3 * d, -.72 * d); r.lr('wing2', 0, .2 * d, -.62 * d); r.lr('wing3', 0, 0, -.55 * d); r.lr('leg', -.9 * d, 0, .35 * d); r.lr('foot', .8 * d); r.r('handM', 0, 0, .3 * sin(t * 13) * d); r.r('tail', .9 * d); r.r('nums', .25 * d, 0, .3 * d); r.p('nums', 0, -.12 * d, 0); r.p('gearA', 0, -.55 * d, 0); r.r('gearA', 1.3 * d); r.p('gearB', 0, -.54 * d, 0); r.r('gearB', 1.35 * d); r.p('gearC', .1 * d, -1.02 * d, .25 * d); r.r('gearC', 1.4 * d); r.p('gearD', 0, -.6 * d, 0);
  }
};
