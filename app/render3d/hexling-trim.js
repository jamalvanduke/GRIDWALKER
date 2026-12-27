// Shared trimmings for the Hexlings: cloth, feathers, coins, ropes, belts.
import { THREE, M, shade, clamp } from './hexling-kit.js';
const { sin, cos, PI, abs, hypot, pow } = Math;

/** Adds the right-hand twin of every bone whose name ends in L. */
export function pairs(b) {
  const o = {};
  for (const [n, q] of Object.entries(b)) { o[n] = q; if (n.endsWith('L')) o[n.slice(0, -1) + 'R'] = [q[0]?.endsWith('L') ? q[0].slice(0, -1) + 'R' : q[0], -q[1], q[2], q[3]]; }
  return o;
}
/** A loose sleeve or trouser leg along a line of points. r(u, v) is its radius, end(u) how far it reaches. */
export function sleeve(b, bones, pts, r, nu, nv, mat, o = {}) {
  const C = new THREE.CatmullRomCurve3(pts.map(p => new THREE.Vector3(...p))), T = new THREE.Vector3(), A = new THREE.Vector3(), B = new THREE.Vector3(), P = new THREE.Vector3(), up = new THREE.Vector3(...(o.up || [0, 0, 1])), end = o.end || (() => 1);
  b.sheet(bones, (u, v) => { const t = clamp(v * end(u)), a = -u * PI * 2; C.getPoint(t, P); C.getTangent(t, T); A.crossVectors(up, T).normalize(); B.crossVectors(T, A); const R = r(u, v); return [P.x + (A.x * cos(a) + B.x * sin(a)) * R, P.y + (A.y * cos(a) + B.y * sin(a)) * R, P.z + (A.z * cos(a) + B.z * sin(a)) * R]; }, nu, nv, mat, o);
}
/** Torn cloth edge, 0..1 around u. */
export const torn = (u, seed) => { const tri = (f, p) => abs(((u * f + p) % 1 + 1) % 1 - .5) * 2; return .5 * tri(7, seed) + .3 * tri(17, seed * 3.1) + .2 * tri(31, seed * 7.7); };
/** One feather or petal: from p along d (length in it), s is its width direction, bend its curl. */
export function blade(b, bone, p, d, s, w, mat, { bend = [0, 0, 0], sway = 0, ph = 0, nv = 6, nu = 4, tip = .55, back, thick = .008, ridge = .12 } = {}) {
  const prof = v => pow(sin(PI * pow(clamp(v * .97 + .03), tip * 1.25)), .75) + .02, n = [d[1] * s[2] - d[2] * s[1], d[2] * s[0] - d[0] * s[2], d[0] * s[1] - d[1] * s[0]], L = hypot(...n) || 1;
  b.sheet(bone, (u, v) => { const a = (u - .5) * 2, q = prof(v) * w * a, r = (1 - abs(a)) * w * ridge * prof(v); return [0, 1, 2].map(i => p[i] + d[i] * v + s[i] * q + bend[i] * v * v + n[i] / L * r); }, nu, nv, (u, v) => shade(mat, (abs(u - .5) < .1 ? 1.35 : 1) * (.62 + .55 * v)), { back: back ? (u, v) => shade(back, .7 + .4 * v) : undefined, sway, ph, thick });
}
export const gold = M('#c08a2c', .32, .85), brass = M('#8f6d35', .4, .8, 'metal'), strap = M('#6b4022', .6, .05, 'leather');
/** A stamped coin or medallion. */
export function coin(b, bone, at, r, mat = gold, rot = [0, 0, 0], o = {}) {
  b.lathe(bone, [[0, .1], [r * .5, .12 * r / .06 * .06], [r * .55, .012], [r * .78, .010], [r * .82, .02], [r * .96, .022], [r, .012], [r, -.012], [r * .8, -.02], [0, -.016]].map(([x, y], i) => i < 2 ? [x, .016 + r * .1 * (1 - i)] : [x, y * r / .055]).reverse(), mat, { at, rot: [rot[0] + PI / 2, rot[1], rot[2]], seg: 16, ...o });
}
/** Braided rope with a tassel at the end. */
export function rope(b, bones, pts, r, mat, { sway = .05, tassel = 0, ph = 0, seg = 26 } = {}) {
  b.tube(bones, pts, r, mat, { seg, sides: 6, twist: seg * 1.6, sway, ph });
  if (tassel) { const p = pts[pts.length - 1], bone = typeof bones == 'string' ? bones : bones[bones.length - 1]; b.tube(bone, [[p[0], p[1] + .01, p[2]], [p[0], p[1] - tassel * .3, p[2]], [p[0], p[1] - tassel, p[2]]], t => r * (t < .3 ? 1.7 : 1.5 + t * 1.5), shade(mat, 1.15), { seg: 6, sides: 9, twist: 5, sway: () => sway, ph: ph - 2 }); }
}
/** A strap around a round body: rx, rz radii, y height, tilt. */
export function belt(b, bone, y, rx, rz, h, mat, { z = 0, tilt = 0, seg = 36, thick = .022, buckles = 0, x = 0 } = {}) {
  b.tube(bone, Array.from({ length: 18 }, (_, i) => { const a = i / 18 * PI * 2; return [x + sin(a) * rx, y + cos(a) * tilt, z + cos(a) * rz]; }), h, mat, { seg, sides: 8, closed: true, flat: thick / h, up: [0, 1, 0] });
  for (let i = 0; i < buckles; i++) { const a = (i + .5) / buckles * PI * 2; b.ball(bone, h * .42, gold, { at: [x + sin(a) * (rx + thick), y + cos(a) * tilt, z + cos(a) * (rz + thick)], seg: 8, seg2: 6 }); }
}
/** Lines mirrored left and right, for the decals. */
export const lines = (c, w, style, list, one) => { c.strokeStyle = style; c.lineWidth = w; for (const p of list) for (const m of one ? [1] : [1, -1]) { c.beginPath(); p.forEach(([x, y], i) => i ? c.lineTo(x * m, y) : c.moveTo(x * m, y)); c.stroke(); } };
