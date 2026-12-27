// Hex-Tether: a plated scorpion whose tail ends in a grappling hook on a chain of light.
import { THREE, Build, M, FILM, shade, clamp, lerp, smooth } from './hexling-kit.js';
import { pairs } from './hexling-trim.js';
const { sin, cos, PI, abs, max, min, pow } = Math;

const LEGS = [[.2, .2, .62, .42], [.23, .02, .78, .08], [.22, -.16, .76, -.32], [.18, -.32, .6, -.66]]; // hip x, z and foot x, z
const TAIL = [[0, .5, -.44], [0, .6, -.66], [0, .84, -.84], [0, 1.13, -.9], [0, 1.42, -.8], [0, 1.6, -.56], [0, 1.6, -.3]];
const HOOK = [0, 1.47, -.1], GRIP = [.5, .44, .66];
export const hextether = {
  lesser: ['claw'], height: 1.86, tall: 1.8, light: '#4dffb0', glow: '#2aff9a', pace: 15, wind: .5, rimA: '#8fa4ff', rimB: '#ff5fa0', rim: 1.7, turn: .16,
  anchors: { head: ['head', 0, 1.75, 0], muzzle: ['hook', ...HOOK], chest: ['body', 0, .55, .05], hand: ['hook', ...HOOK] },
  build() {
    const bones = { root: [null, 0, 0, 0], body: ['root', 0, .45, 0], head: ['body', 0, .46, .26], fangL: ['head', .05, .4, .46], hook: ['tail6', ...HOOK], armL: ['body', .2, .43, .28], elbowL: ['armL', .43, .5, .4], clawL: ['elbowL', .47, .4, .62], pincL: ['clawL', .41, .37, .76] };
    TAIL.forEach((p, i) => bones['tail' + i] = [i ? 'tail' + (i - 1) : 'body', ...p]); LEGS.forEach(([x, z, X, Z], i) => { bones[`hip${i}L`] = ['body', x, .42, z]; bones[`knee${i}L`] = [`hip${i}L`, lerp(x, X, .62), .7, lerp(z, Z, .6)]; bones[`foot${i}L`] = [`knee${i}L`, lerp(x, X, .9), .3, lerp(z, Z, .92)]; });
    const order = {}; for (const n of ['root', 'body', 'head', 'fangL', 'armL', 'elbowL', 'clawL', 'pincL', ...TAIL.map((_, i) => 'tail' + i), 'hook', ...LEGS.flatMap((_, i) => [`hip${i}L`, `knee${i}L`, `foot${i}L`])]) order[n] = bones[n];
    const b = new Build(pairs(order));
    const plate = M('#51457c', .3, .45, 'metal'), dark = M('#2c2648', .36, .4, 'metal'), hi = M('#7364a6', .28, .45, 'metal'), joint = M('#17142a', .6, .2, 'leather'), G = M('#22f58c', .2, 0, 'plain', { e: 1.05 }), claw = M('#1fae62', .2, .2, 'plain', { e: .1 }), tip = M('#6fe8a4', .15, .1, 'plain', { e: .2 }), eye = M('#6affc0', .15, 0, 'plain', { e: 1.9 }), steel = M('#8fa0ae', .4, .7, 'metal'), edge = M('#5ffff0', .15, 0, 'plain', { e: .7 }), ink = M('#0c0a16', .3);
    const o = { mirror: true };
    b.sculpt(.021, s => { // seven overlapping back plates, each with a keel
      for (let i = 0; i < 7; i++) { const z = .2 - i * .105, q = sin(PI * (.32 + i * .085)), W = .235 * q, y = .47 + .035 * sin(i * .5); s.ball('body', [0, y, z], [W, .125 * q + .02, .09], i % 2 ? plate : dark, { k: .004, rot: [-.32, 0, 0] }); s.box('body', [0, y + .095 * q, z - .012], [.04, .024, .062], .014, hi, { k: .006, rot: [-.3, 0, 0] }); s.limb('body', [W * .82, y + .015, z], [W * 1.12, y - .015, z - .06], .026, .004, hi, { ...o, k: .01 }); }
      s.ball('body', [0, .4, -.08], [.17, .07, .32], joint, { k: .01 });
    });
    b.sculpt(.0165, s => { // wedge head
      s.ball('head', [0, .47, .34], [.165, .1, .17], plate, { k: .01 }); s.box('head', [0, .53, .33], [.09, .032, .13], .022, hi, { k: .02, rot: [.16, 0, 0] }); s.limb('head', [.03, .545, .42], [.135, .53, .33], .022, .03, dark, { ...o, k: .012 }); s.limb('head', [.12, .5, .28], [.2, .56, .18], .04, .004, hi, { ...o, k: .016 });
      s.ball('head', [.07, .495, .468], [.046, .024, .03], ink, { cut: true, k: .008, rot: [0, .4, .35], mirror: true }); s.ball('head', [0, .42, .44], [.08, .04, .06], dark, { k: .015 }); s.limb('fangL', [.05, .41, .47], [.085, .36, .55], .032, .024, plate, { ...o, k: .008 }); s.limb('fangL', [.085, .36, .55], [.035, .29, .585], .022, .003, tip, { ...o, k: .01 });
    });
    b.both(() => {
      b.ball('head', .034, eye, { at: [.07, .495, .447], scale: [1.15, .5, .6], rot: [0, .4, .35], seg: 14 }); for (const [x, y, z] of [[.105, .525, .42], [.13, .51, .385]]) b.ball('head', .011, eye, { at: [x, y, z], seg: 8, seg2: 6 }); b.tube('head', [[.03, .572, .38], [.06, .575, .3], [.04, .57, .22]], .007, G, { seg: 10, sides: 5 });
      for (let i = 0; i < 7; i++) { const z = .2 - i * .105, q = sin(PI * (.32 + i * .085)), W = .235 * q, y = .47 + .035 * sin(i * .5); b.tube('body', [[.058, y + .112 * q, z + .02], [W * .55, y + .1 * q, z + .015], [W * .86, y + .055 * q, z]], t => .0085 * sin(PI * (.2 + t * .7)), G, { seg: 7, sides: 5 }); }
    });
    b.sculpt(.021, s => { // arms and the great claws
      s.ball('armL', [.21, .43, .28], .06, joint, o); s.limb('armL', [.24, .45, .3], [.41, .5, .39], .055, .06, plate, { ...o, k: .01 }); s.ball('elbowL', [.43, .5, .4], .058, dark, { ...o, k: .008 }); s.limb('elbowL', [.44, .49, .43], [.475, .42, .57], .064, .055, plate, { ...o, k: .01 }); s.ball('elbowL', [.45, .53, .44], [.045, .035, .06], hi, { ...o, k: .012 });
      s.ball('clawL', [.48, .39, .67], [.098, .09, .115], plate, { ...o, k: .012 }); s.box('clawL', [.505, .455, .66], [.05, .028, .08], .018, hi, { ...o, k: .012, rot: [.1, .1, -.25] }); s.ball('clawL', [.52, .37, .74], [.055, .06, .08], dark, { ...o, k: .015 });
      s.limb('clawL', [.525, .37, .77], [.565, .355, .94], .056, .044, claw, { ...o, k: .012 }); s.limb('clawL', [.565, .355, .94], [.46, .34, 1.13], .044, .003, tip, { ...o, k: .02 }); s.limb('pincL', [.43, .37, .75], [.355, .355, .88], .044, .034, claw, { ...o, k: .006 }); s.limb('pincL', [.355, .355, .88], [.42, .34, 1.03], .034, .003, tip, { ...o, k: .018 });
      for (const z of [.83, .88, .93]) s.ball('clawL', [.505 - (z - .83) * .2, .357, z], .013, tip, { ...o, k: .006 });
    });
    b.both(() => { b.tube('clawL', [[.42, .47, .62], [.47, .485, .66], [.52, .47, .73]], .008, G, { seg: 8, sides: 5 }); b.tube('elbowL', [[.4, .56, .4], [.45, .568, .45], [.48, .53, .52]], .007, G, { seg: 7, sides: 5 }); b.tube('armL', [[.27, .51, .31], [.36, .555, .36]], .007, G, { seg: 5, sides: 5 }); });
    b.sculpt(.0215, s => { LEGS.forEach(([x, z, X, Z], i) => { const h = [x, .42, z], k = [lerp(x, X, .62), .7, lerp(z, Z, .6)], a = [lerp(x, X, .9), .3, lerp(z, Z, .92)]; s.ball(`hip${i}L`, h, .045, joint, o); s.limb(`hip${i}L`, h, k, .036, .04, plate, { ...o, k: .01 }); s.ball(`knee${i}L`, k, .04, hi, { ...o, k: .006 }); s.limb(`knee${i}L`, k, a, .042, .026, dark, { ...o, k: .006 }); s.ball(`foot${i}L`, a, .03, hi, { ...o, k: .006 }); s.limb(`foot${i}L`, a, [X, .015, Z], .024, .004, plate, { ...o, k: .006 }); }); });
    b.both(() => LEGS.forEach(([x, z, X, Z], i) => { const k = [lerp(x, X, .62), .7, lerp(z, Z, .6)], a = [lerp(x, X, .9), .3, lerp(z, Z, .92)], q = v => [lerp(k[0], a[0], v) + .032, lerp(k[1], a[1], v) + .02, lerp(k[2], a[2], v) + .012]; b.tube(`knee${i}L`, [q(.2), q(.75)], .0065, G, { seg: 3, sides: 5 }); }));
    b.sculpt(.0215, s => { // tail: barrel segments, tapering
      TAIL.forEach((p, i) => { if (i > 5) return; const n = TAIL[i + 1], R = .098 - i * .007, m = p.map((v, a) => lerp(v, n[a], .5)), ang = Math.atan2(n[2] - p[2], n[1] - p[1]), L = Math.hypot(n[1] - p[1], n[2] - p[2]); s.ball('tail' + i, p, R * .72, joint, { k: .004 }); s.post('tail' + i, m, R * .92, R * .8, L * .4, .03, i % 2 ? dark : plate, { k: .004, rot: [ang, 0, 0] }); s.box('tail' + i, [0, m[1] + cos(ang - PI / 2) * -R * 0 + (ang > 0 ? R * .9 * sin(ang) : R * .9 * -sin(ang)), m[2] - cos(ang) * R * .9], [.026, L * .32, .02], .01, hi, { k: .012, rot: [ang, 0, 0] }); });
      s.ball('hook', [0, 1.57, -.24], [.06, .06, .085], dark, { k: .006 }); s.limb('hook', [0, 1.56, -.22], [0, 1.42, -.05], .045, .03, steel, { k: .01 }); s.ring('hook', [0, 1.47, -.11], .048, .014, steel, { k: .006, rot: [PI / 2 - .7, 0, 0] });
    });
    b.both(() => TAIL.forEach((p, i) => { if (i > 5) return; const n = TAIL[i + 1], R = .098 - i * .007, q = v => [R * .86, lerp(p[1], n[1], v), lerp(p[2], n[2], v)]; b.tube('tail' + i, [q(.25), q(.72)], .009, G, { seg: 3, sides: 5 }); }));
    // the hook: two double-ended blades crossed on the shaft
    const fluke = [[.02, -.02], [.06, .03], [.13, .05], [.2, .02], [.245, -.06], [.262, -.17], [.215, -.1], [.165, -.065], [.17, -.115], [.12, -.075], [.05, -.075], [0, -.1]], full = [...fluke, ...fluke.slice(0, -1).reverse().map(([x, y]) => [-x, y])];
    for (const y of [0, PI / 2]) { const X = new THREE.Matrix4().makeRotationX(-2.45).multiply(new THREE.Matrix4().makeRotationY(y)), S = new THREE.Shape(full.map(([x, v]) => new THREE.Vector2(x * (y ? .82 : 1.1), v * 1.1))), g = new THREE.ExtrudeGeometry(S, { depth: .012, bevelEnabled: true, bevelSize: .012, bevelThickness: .016, bevelSegments: 2 }); g.translate(0, .03, -.006); g.applyMatrix4(X); b.add('hook', g, steel, { at: [0, 1.4, -.02] }); const rim = new THREE.CatmullRomCurve3(full.map(([x, v]) => new THREE.Vector3(x * (y ? .82 : 1.1) * 1.05, v * 1.13 + .03, 0).applyMatrix4(X).add(new THREE.Vector3(0, 1.4, -.02))), true); b.add('hook', new THREE.TubeGeometry(rim, 60, .0065, 5, true), edge); }
    // chain of light from the hook down to the left claw: each link hangs between the two
    const A = new THREE.Vector3(0, 1.38, 0), B = new THREE.Vector3(...GRIP), dir = B.clone().sub(A), N = 17, link = new THREE.TorusGeometry(.027, .0085, 6, 12); link.scale(1, 1.65, 1); const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.clone().normalize());
    for (let i = 0; i < N; i++) { const v = (i + .5) / N, p = A.clone().addScaledVector(dir, v); p.y -= .1 * sin(PI * v); const g = link.clone(); g.rotateY(i % 2 ? PI / 2 : 0); g.applyQuaternion(q); const v0 = b.to.p.length / 3; b.add('hook', g, edge, { at: [p.x, p.y, p.z] }); const h = b.bone('hook'), c = b.bone('clawL'); for (let j = v0; j < b.to.p.length / 3; j++) { b.to.si[j * 4] = h; b.to.sw[j * 4] = 1 - v; b.to.si[j * 4 + 1] = c; b.to.sw[j * 4 + 1] = v; b.to.f[j * 4] = .05 * sin(PI * v); b.to.f[j * 4 + 3] = v * 5; } }
    return b.finish();
  },
  motes: { n: 14, c: ['#2aff9a', '#8fffd0'], heat: 2.2, at(i, s, q, o) { const v = (s.t * (.5 + q[0] * .5) + q[1]) % 1; o.x = lerp(0, .5, v) + (q[2] - .5) * .08; o.y = lerp(1.38, .44, v) - .1 * sin(PI * v) + (q[3] - .5) * .08; o.z = lerp(0, .66, v); o.s = (.007 + .011 * q[0]) * sin(v * PI) * (1 - s.k) * (1 - s.d * .6); o.a = v * 6; } },
  pose(r, s) {
    const { t, w, k, o, h, d, m, f, sd, ph } = s, { v, j } = s, i = (1 - d) * (1 - w) * (1 - k)* (1 - s.v) * (1 - s.j), b = sin(t * 1.9), sn = x => max(0, sin(x)) ** 10, leg = (n, side, sw, up) => { const e = side == 'L' ? 1 : -1; r.r(`hip${n}${side}`, 0, sw * e, up * e); r.r(`knee${n}${side}`, 0, 0, -up * .6 * e); };
    const T = (x, y = 0, z = 0, from = 0) => { for (let q = from; q < 7; q++) r.r('tail' + q, x, y, z); };
    // idle: low and patient. Tail sways overhead, claws knead, feet test the floor one at a time
    r.p('body', .012 * sin(t * .9) * i, .012 * b * i, 0); r.r('body', .02 * b * i, .05 * sin(t * .7) * i, .02 * sin(t * .9) * i); for (let q = 0; q < 7; q++) r.r('tail' + q, .035 * sin(t * 1.4 - q * .5), 0, .055 * sin(t * .95 - q * .45)); r.r('hook', .15 * sin(t * 1.4 - 3.2), 0, .12 * sin(t * .95 - 3)); r.r('head', .05 * sin(t * 1.1), .1 * sin(t * .7 + 1) * i, 0); r.lr('fang', 0, .22 * sn(t * 2.3));
    r.r('pincL', 0, .42 * sn(t * 1.9) * i, 0); r.r('pincR', 0, -.42 * sn(t * 1.9 + 2.2) * i, 0); r.lr('arm', .04 * b, .05 * sin(t * 1.1), 0); r.lr('elbow', -.05 * b); for (let q = 0; q < 4; q++) { leg(q, 'L', 0, .32 * sn(t * 1.3 + q * 1.7) * i); leg(q, 'R', 0, .32 * sn(t * 1.3 + q * 1.7 + 3) * i); }
    if (m > .01) for (let q = 0; q < 4; q++) for (const [side, e] of [['L', 0], ['R', PI]]) { const a = ph * 1.2 + q * PI + e; leg(q, side, .42 * sin(a) * m, .5 * max(0, cos(a)) * m); } r.r('body', .06 * f * m, 0, -.12 * sd * m); T(-.09 * f * m, 0, .07 * sd * m); r.lr('arm', -.2 * m, .2 * m, 0);
    // wind-up: body presses down, claws spread, the whole tail draws back into a coil
    r.p('body', s.shake * .012, -.13 * w, -.12 * w); r.r('body', -.14 * w); T(-.17 * w, 0, 0, 1); r.r('tail0', .2 * w); r.r('hook', -.55 * w); r.lr('arm', -.1 * w, .5 * w, .15 * w); r.lr('elbow', -.35 * w, .1 * w, 0); r.lr('pinc', 0, .6 * w); r.lr('fang', 0, .45 * w); r.r('head', .22 * w); for (let q = 0; q < 4; q++) { leg(q, 'L', 0, .16 * w); leg(q, 'R', 0, .16 * w); }
    // strike: tail lashes over the head and lets the hook go (the flying one is drawn by fx-*)
    r.p('body', 0, .05 * k, .26 * k); r.r('body', .2 * k); T(.2 * k, 0, 0, 1); r.r('tail0', .5 * k); r.r('tail1', .3 * k); r.r('head', -.25 * k); r.lr('arm', .1 * k, -.35 * k, 0); r.lr('elbow', 0, -.2 * k, 0); r.lr('pinc', 0, .2 * k); r.lr('fang', 0, .5 * k); for (const e of 'LR') { leg(0, e, .35 * k, 0); leg(3, e, -.4 * k, 0); }
    r.s('clawL', 1.3); r.s('clawR', 1.3);
    // claw, the lesser move: rears one pincer back, gaping, then drives it through and snaps it shut
    r.p('body', s.shake * .012 * s.alt, -.05 * v, -.1 * v); r.r('body', 0, .4 * v, .06 * v); r.r('armL', -.5 * v, .95 * v, .3 * v); r.r('elbowL', -.5 * v, .4 * v, 0); r.r('pincL', 0, -.85 * v, 0); r.r('armR', 0, -.3 * v, 0); r.r('head', 0, -.3 * v, 0); r.p('body', 0, 0, .3 * j); r.r('body', .06 * j, -.55 * j, 0); r.r('armL', .05 * j, -.75 * j, 0); r.r('elbowL', 0, -.35 * j, 0); r.r('pincL', 0, .15 * j, 0); r.lr('fang', 0, .4 * j); T(-.06 * j);
    const gone = s.n && !s.alt && s.since < .5 ? 0 : 1; if (s.n && !s.alt) r.s('hook', gone ? lerp(.3, 1, smooth(.5, .62, s.since)) : .001);
    // settle: hauls the line in hand over hand
    r.r('armL', -.3 * o * sin(t * 13), 0, 0); r.r('armR', .3 * o * sin(t * 13), 0, 0); T(.05 * o * sin(t * 13)); r.p('body', 0, -.03 * o, -.05 * o);
    r.p('root', 0, .02 * h, -.22 * h); r.r('body', -.26 * h, .3 * h * s.side, .16 * h * s.side); T(-.1 * h, 0, .1 * h * s.side); r.lr('arm', -.5 * h, .3 * h, .2 * h); r.lr('pinc', 0, .6 * h); r.lr('fang', 0, .5 * h); for (const e of 'LR') { leg(0, e, 0, .5 * h); leg(1, e, 0, .3 * h); }
    // dazed: legs splay, belly on the floor, the tail topples to one side and drags its hook
    const a = t * 2.1; r.p('body', 0, -.27 * d, 0); r.r('body', .04 * d, .06 * sin(a) * d, .06 * cos(a) * d); for (let q = 0; q < 4; q++) for (const e of 'LR') leg(q, e, 0, .38 * d); r.r('tail0', .1 * d, 0, -.3 * d); T(.02 * d, 0, (-.19 + .015 * sin(a)) * d, 1); r.lr('arm', .2 * d, .35 * d, 0); r.lr('pinc', 0, .3 * d); r.r('head', .16 * d, .16 * sin(a) * d, .2 * cos(a) * d); r.lr('fang', 0, .3 * d);
  }
};
