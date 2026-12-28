// Hex-Burst: a glass jellyfish with a lightning bolt for a heart. It overloads whatever is near.
import { THREE, Build, M, FILM, shade, clamp, lerp, smooth, rng } from './hexling-kit.js';
const { sin, cos, PI, abs, max, min, pow, floor } = Math;

const ARMS = 8, AT = i => (i + .5) / ARMS * PI * 2, hash = n => { const v = sin(n * 127.1) * 43758.5453; return v - floor(v); };
const TOP = 1.3; // where the bell opens
export const hexburst = {
  lesser: ['spark'], charge: .22, height: 1.88, tall: 1.8, light: '#ffe05a', glow: '#ffd23f', pace: 6, wind: 1, rimA: '#8fc4ff', rimB: '#ffb04f', rim: 1.4, turn: 0,
  anchors: { head: ['bell', 0, 1.78, 0], muzzle: ['bolt', 0, 1.22, .05], chest: ['bell', 0, 1.2, 0], hand: ['t0_2', .4, .5, .3] },
  build() {
    const bones = { root: [null, 0, 0, 0], bell: ['root', 0, 1.42, 0], rim: ['bell', 0, TOP, 0], bolt: ['bell', 0, 1.26, 0], core: ['bell', 0, 1.2, 0], waveL: ['root', .66, 1.0, 0], waveR: ['root', -.66, 1.0, 0] };
    // outer arms: four joints each; inner ribbons: three
    const path = i => { const a = AT(i), long = i % 2 ? 1 : .8, q = [[.27, 1.3], [.4, 1.02], [.44, .72], [.36, .44], [.42, .3 - .1 * long]]; return q.map(([R, y], j) => [sin(a) * R * (1 + .06 * sin(i * 3)), lerp(1.3, y, long + (1 - long) * .7), cos(a) * R * .95]); }, inner = i => { const a = i / 4 * PI * 2 + .5; return [[sin(a) * .1, 1.24, cos(a) * .1], [sin(a + .9) * .13, .95, cos(a + .9) * .13], [sin(a + 2) * .12, .62, cos(a + 2) * .12], [sin(a + 3.1) * .1, .34 - (i % 2) * .1, cos(a + 3.1) * .1]]; };
    for (let i = 0; i < ARMS; i++) { const p = path(i); for (let j = 0; j < 4; j++) bones[`t${i}_${j}`] = [j ? `t${i}_${j - 1}` : 'rim', ...p[j]]; } for (let i = 0; i < 4; i++) { const p = inner(i); for (let j = 0; j < 3; j++) bones[`n${i}_${j}`] = [j ? `n${i}_${j - 1}` : 'core', ...p[j]]; } for (let i = 0; i < 6; i++) bones['arc' + i] = ['root', sin(i / 6 * PI * 2) * .3, .02, cos(i / 6 * PI * 2) * .28];
    const b = new Build(bones), hot = M('#ffb92a', .25, 0, 'plain', { e: .85 }), white = M('#ffc93a', .3, 0, 'plain', { e: 1.25 }), glass = M('#7f93b8', .16, .3, 'skin'), blue = M('#4a628f', .18, .3, 'skin'), amber = M('#b07a1a', .3, .2, 'skin', { e: .3 });
    // lightning heart, held in a cage of glass ribs
    const bolt = [[.0, .23], [.1, .23], [.035, .05], [.115, .05], [-.08, -.27], [-.02, -.03], [-.1, -.03]].map(([x, y]) => [x * 1.42, y * 1.24]); b.plate('bolt', bolt, .03, M('#ffdc3a', .3, 0, 'plain', { e: .9 }), { at: [0, 1.2, .13], bevel: .01 });
    b.plate('bolt', bolt.map(([x, y]) => [x * 1.6 - .006, y * 1.22]), .02, M('#0a0d20', .95, 0), { at: [0, 1.2, .085], bevel: .006 }); // a dark seat, so the bolt reads through the glass
    for (let i = 0; i < 4; i++) { const p = inner(i), n = [0, 1, 2].map(j => `n${i}_${j}`), gl = i % 2; b.tube(n, p, t => (gl ? .03 : .04) * (1 - t * .72), gl ? hot : glass, { seg: 26, sides: 8, sway: .045, ph: i, ribs: gl ? 0 : 20 }); const fr = gl ? glass : hot, C = new THREE.CatmullRomCurve3(p.map(v => new THREE.Vector3(...v))), P = new THREE.Vector3(); // frilled edge winding round each ribbon
      b.sheet(n, (u, v) => { C.getPoint(v, P); const a = v * 9 + i * 1.6, R = (.02 + u * .075) * (1 - v * .7), w = u * .022 * sin(v * 60); return [P.x + cos(a) * R, P.y + w, P.z + sin(a) * R]; }, 3, 34, gl ? glass : amber, { sway: .06, ph: i, thick: .006 }); }
    for (let i = 0; i < ARMS; i++) { const p = path(i), n = [0, 1, 2, 3].map(j => `t${i}_${j}`), gl = i % 2 == 0; b.tube(n, p, t => (gl ? .021 : .03) * (1 - t * .75) + .002, gl ? hot : i % 4 == 1 ? glass : blue, { seg: 30, sides: 7, sway: .05, ph: i * 1.7, ribs: gl ? 0 : 26 }); if (!gl) b.tube(n, p.map(q => [q[0] * 1.045, q[1], q[2] * 1.045]), t => .008 * (1 - t * .6), hot, { seg: 26, sides: 5, sway: .05, ph: i * 1.7 }); b.ball(`t${i}_3`, .017, white, { at: p[4], seg: 8, seg2: 6 }); }
    // rim: scalloped cord with a bead over every arm
    const lobes = 16, edge = (u, R) => { const a = u * PI * 2; return [sin(a) * R * (1 + .02 * cos(a * lobes)), TOP - .012 + .024 * cos(a * lobes), cos(a) * R * .96 * (1 + .02 * cos(a * lobes))]; }; b.tube('rim', Array.from({ length: 64 }, (_, i) => edge(i / 64, .505)), .0125, hot, { seg: 128, sides: 6, closed: true }); for (let i = 0; i < lobes; i++) b.ball('rim', .021, i % 2 ? white : glass, { at: edge(i / lobes, .5), seg: 8, seg2: 6 });
    for (let i = 0; i < 8; i++) { const a = i / 8 * PI * 2; b.tube(['bell', 'bell', 'rim'], Array.from({ length: 8 }, (_, j) => { const v = j / 7 * 1.45, R = .485 * sin(v); return [sin(a) * R, TOP + .015 + .4 * cos(v) - .03, cos(a) * R * .96]; }), t => .005 + .009 * t, amber, { seg: 16, sides: 5 }); }
    for (const [n, e] of [['waveL', 1], ['waveR', -1]]) b.tube(n, [0, .06, .085, .11, .15, .19, .225, .25, .31].map((x, j) => [e * (.52 + x), 1.0 + [0, 0, .035, -.045, .13, -.12, .05, 0, 0][j], .1]), .0055, hot, { seg: 70, sides: 5 });
    b.see(() => {
      const J = FILM('#8fb4ff', 5, .1), dome = (R, H, inn) => b.sheet((u, v) => v > .55 ? [['rim', smooth(.55, 1, v)], ['bell', 1 - smooth(.55, 1, v)]] : [['bell', 1]], (u, v) => { const a = u * PI * 2, q = v * 1.62, sc = 1 + .02 * cos(a * lobes) * pow(v, 4), r = R * pow(sin(min(q, PI / 2)), .86) * (q > PI / 2 ? 1 - (q - PI / 2) * .5 : 1) * sc; return [sin(a) * r, TOP + H * cos(q) - (inn ? .02 : 0) + .024 * cos(a * lobes) * pow(v, 6), cos(a) * r * .96]; }, 64, 18, J, { single: true });
      dome(.44, .3, 1); dome(.51, .43, 0); b.sheet('rim', (u, v) => { const a = -u * PI * 2, R = lerp(.49, .2, v); return [sin(a) * R, TOP - .01 - .07 * sin(v * PI) + .02 * sin(a * 24) * v, cos(a) * R]; }, 64, 5, FILM('#8fb4ff', 5, .12), { single: true });
      // forked arcs that leap from the arms to the tile
      const R = rng(12), A = FILM('#ffc02a', 3, 1, 1.3); for (let i = 0; i < 6; i++) { const a = i / 6 * PI * 2, x = sin(a) * .3, z = cos(a) * .28; let p = [x, .03, z]; const jag = (p0, dx, dz, n, w, up) => { let q = p0; for (let j = 0; j < n; j++) { const e = [q[0] + dx + (R() - .5) * .1, q[1] + up * (.6 + R() * .8), q[2] + dz + (R() - .5) * .1]; b.tube('arc' + i, [q, e], w * (1 - j / n * .6), A, { seg: 1, sides: 4 }); if (n > 3 && j == 1) jag(e, dx * 1.6, dz * -.4, 2, w * .6, up * .6); q = e; } }; jag(p, sin(a) * .055, cos(a) * .05, 5, .0085, .1); for (let j = 0; j < 3; j++) jag(p, sin(a + j * 2 + .6) * .09, cos(a + j * 2 + .6) * .09, 2, .006, .004); }
      b.sheet('root', (u, v) => { const a = u * PI * 2, r = v * .55; return [sin(a) * r, .015, cos(a) * r]; }, 32, 3, FILM('#d99a1a', 4, 1, .5), { single: true });
    });
    return b.finish();
  },
  motes: { n: 26, c: ['#ffe05a', '#fff6c0'], heat: 3, at(i, s, q, o) { const v = (s.t * (.4 + q[0] * .6) + q[1]) % 1, a = q[2] * 6.28 + s.t * (q[0] - .5) * 2, R = .2 + .42 * q[3] * (1 - s.w * .7) + s.k * v * .6; o.x = cos(a) * R; o.z = sin(a) * R; o.y = lerp(.08, 1.15, q[1] * (1 - s.d * .5)) + .05 * sin(s.t * 9 + i); o.s = (hash(floor(s.t * 14) + i * 3.1) > .35 ? 1 : .2) * (.007 + .012 * q[0]) * (1 + s.w); o.a = v * 7; } },
  pose(r, s) {
    const { t, w, k, o, h, d, m, f, sd } = s, { v, j: J } = s, i = (1 - d) * (1 - w) * (1 - k) * (1 - s.v) * (1 - s.j), beat = t * 2.3, c = max(0, sin(beat)) ** 1.5, open = -cos(beat) * .5 + .5; // c: the squeeze of each stroke
    const arm = (fn) => { for (let a = 0; a < ARMS; a++) { const q = AT(a), sx = sin(q), cx = cos(q); for (let j = 0; j < 4; j++) { const out = fn(a, j); r.r(`t${a}_${j}`, -out * cx, 0, out * sx); } } };
    // idle: rows itself up with the bell and sinks again, arms following in a slow wave
    r.p('bell', 0, (.06 * sin(beat - 1.1)) * (1 - d), 0); r.s('bell', 1 - .07 * c * i, 1 + .1 * c * i, 1 - .07 * c * i); r.s('rim', 1 - .13 * c * i + .04 * open * i, 1, 1 - .13 * c * i + .04 * open * i); r.r('bell', .05 * sin(t * .9), .1 * sin(t * .4), .06 * sin(t * 1.15)); arm((a, j) => (.12 * sin(beat - 1 - j * .85 + a * .4) - .05 * c) * i); for (let a = 0; a < 4; a++) for (let j = 0; j < 3; j++) r.r(`n${a}_${j}`, .11 * sin(beat - j * .9 + a), .1 * sin(t + a), .11 * cos(beat - j * .8 + a * 1.6)); r.r('bolt', 0, .2 * sin(t * .9) + .6, 0); r.s('bolt', .92); // turned to face the player r.s('bolt', 1 + .06 * sin(t * 13)); r.lr('wave', 0, 0, 0); r.s('waveL', 1, .55 + .45 * sin(t * 6), 1); r.s('waveR', 1, .55 + .45 * sin(t * 6 + 1), 1);
    // now and then one arc earths itself
    for (let a = 0; a < 6; a++) { const n = floor(t * (s.calm ? 1.5 : 11)) + a * 17, on = hash(n) > .8 - .5 * w - .8 * k + .3 * d ? 1 : .001; r.s('arc' + a, on * (1 + 1.1 * k), on * (1 + .5 * w + .5 * k), on * (1 + 1.1 * k)); r.r('arc' + a, 0, hash(n + 3) * 6.28, 0); }
    // drift: tips into the move, arms streaming out behind
    r.r('bell', .5 * f * m, 0, -.5 * sd * m); for (let a = 0; a < ARMS; a++) for (let j = 0; j < 4; j++) r.r(`t${a}_${j}`, .1 * f * m, 0, -.1 * sd * m); r.s('bell', 1 - .08 * m, 1 + .12 * m, 1 - .08 * m);
    // wind-up: rises and swells, every arm curling up under the bell round the heart
    r.p('bell', s.shake * .014, .16 * w, 0); r.s('bell', 1 + .13 * w, 1 + .1 * w, 1 + .13 * w); r.s('rim', 1 - .3 * w, 1, 1 - .3 * w); arm((a, j) => (j == 0 ? -.35 : j == 1 ? .75 : .85) * w); for (let a = 0; a < 4; a++) for (let j = 1; j < 3; j++) r.r(`n${a}_${j}`, .7 * w * cos(a * 1.57), 0, .7 * w * sin(a * 1.57)); r.s('bolt', 1 + .55 * w); r.s('waveL', 1, 1 + 1.6 * w, 1); r.s('waveR', 1, 1 + 1.6 * w, 1);
    // strike: bell slams flat and wide, arms crack outwards like a star
    r.p('bell', 0, -.3 * k, .08 * k); r.s('bell', 1 + .22 * k, 1 - .36 * k, 1 + .22 * k); r.s('rim', 1 + .16 * k, 1, 1 + .16 * k); arm((a, j) => (j == 0 ? .75 : j == 1 ? .42 : .22) * k); r.s('bolt', 1 + .8 * k, 1 + .9 * k, 1 + .8 * k); r.s('waveL', 1 + .4 * k, 1 + 2 * k, 1); r.s('waveR', 1 + .4 * k, 1 + 2 * k, 1);
    // spark, the lesser move: gathers its front arms high to one side, then cracks them down the lane like whips
    r.r('bell', -.3 * v, 0, .22 * v); r.p('bell', s.shake * .012 * s.alt, .06 * v, -.08 * v); r.r('bell', .5 * J); r.p('bell', 0, -.05 * J, .16 * J); r.s('bolt', 1 + .35 * (v + J)); for (const a of [0, 7]) for (let q = 0; q < 4; q++) r.r(`t${a}_${q}`, (q ? -.75 : -.7) * v - (q ? .2 : 1.7) * J, 0, 0); for (const a of [2, 3, 4, 5]) r.r(`t${a}_0`, .35 * J, 0, 0);
    // settle: wobbles like dropped jelly
    const j = sin(t * 15) * o; r.s('bell', 1 + .09 * j, 1 - .12 * j, 1 + .09 * j); r.s('rim', 1 - .08 * j, 1, 1 - .08 * j); r.p('bell', 0, -.08 * o, 0); arm((a, q) => .12 * sin(t * 15 - q) * o);
    r.p('root', 0, .04 * h, -.24 * h); r.r('bell', -.5 * h, 0, .4 * h * s.side); r.s('bell', 1 - .16 * h, 1 + .1 * h, 1 + .12 * h); for (let a = 0; a < ARMS; a++) for (let q = 0; q < 4; q++) r.r(`t${a}_${q}`, -.2 * h, 0, .12 * h * s.side);
    // dazed: sinks until its arms fold on the floor, bell slumped to one side, heart stuttering
    const a = t * 1.9; r.p('bell', .03 * sin(a) * d, -.46 * d, 0); r.r('bell', .16 * d + .04 * cos(a) * d, 0, (.26 + .07 * sin(a)) * d); r.s('bell', 1 + .1 * d, 1 - .22 * d, 1 + .1 * d); r.s('rim', 1 + .06 * d, 1, 1 + .06 * d); arm((q, n) => (n == 0 ? -.15 : n == 1 ? .45 : n == 2 ? .5 : .3) * d); for (let q = 0; q < 4; q++) { r.r(`n${q}_1`, .8 * cos(q * 1.6) * d, 0, .8 * sin(q * 1.6) * d); r.r(`n${q}_2`, .7 * cos(q * 1.6) * d, 0, .7 * sin(q * 1.6) * d); } r.s('bolt', 1 - .3 * d); r.s('waveL', 1, 1 - .85 * d, 1); r.s('waveR', 1, 1 - .85 * d, 1);
  }
};
