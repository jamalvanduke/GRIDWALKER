// Modelling kit for the Hexlings: a small sculpting engine (blended shapes turned into a
// smooth mesh), cloth, ropes and plates, painted detail maps, and the two materials.
// A creature is one skinned mesh, plus one more for anything see-through.
// Models face +z, their left is +x, y up, in metres.
import * as THREE from '../vendor/three/three.module.min.js';

const { sin, cos, abs, min, max, sqrt, exp, PI, floor, sign, pow } = Math;
const hypot = (a, b, c = 0) => sqrt(a * a + b * b + c * c); // Math.hypot is many times slower
const COARSE = 1.2; // size of the sculpting steps: larger is lighter
export const lerp = (a, b, t) => a + (b - a) * t;
export const clamp = (v, a = 0, b = 1) => v < a ? a : v > b ? b : v;
export const smooth = (a, b, v) => { v = clamp((v - a) / (b - a)); return v * v * (3 - 2 * v); };
export function rng(seed) { let s = seed >>> 0; return () => { s = (s + 0x6D2B79F5) >>> 0; let t = Math.imul(s ^ (s >>> 15), s | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }

// ---- surfaces ----------------------------------------------------------------------------
export const LAYER = { plain: 0, metal: 1, cloth: 2, skin: 3, fur: 4, magma: 5, scute: 6, feather: 7, leather: 8, rind: 9, brick: 10, glitch: 11 };
/** The same surface, lighter or darker. */
export const shade = (m, k) => ({ ...m, c: m.c.map(v => v * k) });
/** A surface: colour, roughness, metalness, detail layer; e = own light, d = takes the painted decals, a = opacity (see-through parts). */
export const M = (c, r = .6, m = 0, l = 'plain', x = {}) => { const q = new THREE.Color(c); return { c: [q.r, q.g, q.b], r, m, l: LAYER[l], e: 0, d: 0, ...x }; };
/** See-through surfaces: 0 insect wing, 1 flame, 2 water, 3 light, 4 floor beam, 5 jelly. */
export const FILM = (c, kind, a = 1, e = 1) => ({ ...M(c), m: kind, a, e });

let detail;
/** Tiling height maps, turned into normals (rg), cavities (b) and a light mask (a). */
function detailMaps() {
  if (detail) return detail;
  const N = 256, layers = 12, data = new Uint8Array(N * N * 4 * layers), R = rng(7);
  const lattice = Float32Array.from({ length: 65536 }, R);
  const noise = (x, y, p) => { const xi = floor(x), yi = floor(y), fx = x - xi, fy = y - yi, u = fx * fx * (3 - 2 * fx), v = fy * fy * (3 - 2 * fy), g = (a, b) => lattice[(((b % p) + p) % p) * 256 + (((a % p) + p) % p)]; return lerp(lerp(g(xi, yi), g(xi + 1, yi), u), lerp(g(xi, yi + 1), g(xi + 1, yi + 1), u), v); };
  const fbm = (x, y, p) => noise(x * p, y * p, p) * .55 + noise(x * p * 2, y * p * 2, p * 2) * .3 + noise(x * p * 4, y * p * 4, p * 4) * .15;
  // distance to the nearest cell border, which cell, distance to its centre
  const cells = (x, y, n, seed, jit = .8) => {
    const px = x * n, py = y * n; let a = 9, b = 9, id = 0;
    for (let j = -1; j < 2; j++) for (let i = -1; i < 2; i++) {
      const cx = floor(px) + i, cy = floor(py) + j, k = (((cy % n) + n) % n) * 256 + (((cx % n) + n) % n) + seed * 997;
      const d = hypot(cx + .5 + (lattice[k & 65535] - .5) * jit - px, cy + .5 + (lattice[(k + 5003) & 65535] - .5) * jit - py);
      if (d < a) { b = a; a = d; id = k; } else if (d < b) b = d;
    }
    return [b - a, lattice[(id + 99) & 65535], a];
  };
  const line = (v, w) => 1 - smooth(0, w, abs(v));
  const make = [
    (x, y) => [.5 + fbm(x, y, 8) * .25, 0],
    (x, y) => { // plating: seams, rivets, brushed scratches
      const a = min(abs(x - .02), abs(x - 1.02)), b = abs(y - .37), c = x > .5 ? abs(y - .8) : 1, d = y < .37 ? abs(x - .62) : 1;
      let h = .8 - line(min(a, b, c, d), .012) * .8 + noise(x * 6, y * 120, 128) * .05 + fbm(x, y, 8) * .08;
      for (const [u, v] of [[.08, .43], [.55, .43], [.94, .43], [.08, .31], [.56, .31], [.68, .31]]) h += (1 - smooth(.008, .016, hypot(x - u, y - v))) * .5;
      return [h, 0];
    },
    (x, y) => [.3 + sin(x * PI * 80) * sin(y * PI * 80) * .045 + fbm(x, y, 5) * .8, 0],
    (x, y) => { const c = cells(x, y, 15, 1); return [(1 - smooth(.1, .75, c[2])) * (.1 + c[1] * c[1] * .5) + .35 + fbm(x, y, 16) * .3, 0]; },
    (x, y) => [noise(x * 64 + fbm(x, y, 4) * 5, y * 8, 256) * .7 + noise(x * 24, y * 5, 128) * .4, 0],
    (x, y) => { const wx = x + (fbm(x, y, 6) - .5) * .07, wy = y + (fbm(y, x, 6) - .5) * .07, c = cells(wx, wy, 3, 3), f = cells(wx, wy, 9, 5); return [smooth(0, .22, c[0]) * .8 + c[1] * .1 + smooth(0, .1, f[0]) * .08 + fbm(x, y, 16) * .15, 1 - smooth(.015, .075, c[0])]; },
    (x, y) => { const c = cells(x, y, 4, 8, .45); return [smooth(0, .16, c[0]) * .9 + fbm(x, y, 6) * .1, smooth(.13, .24, c[0]) * (.35 + c[1] * .65)]; },
    (x, y) => [.2 + abs((((x * 5 + y) % 1) + 1) % 1 - .5) * .8 + noise(x * 96, y * 6, 256) * .35, 0],
    (x, y) => { const c = cells(x, y, 26, 11, 1); return [smooth(0, .25, c[0]) * .5 + fbm(x, y, 6) * .6, 0]; },
    (x, y) => [noise(x * 20, y * 3, 128) * .5 + noise(x * 64, y * 5, 128) * .3 + fbm(x, y, 10) * .3, 0],
    (x, y) => { // brickwork with hot mortar
      const row = floor(y * 6), px = x * 3 + (row % 2) * .5, wob = (fbm(x, y, 8) - .5) * .05, a = min(px % 1, 1 - px % 1) / 3 + wob * .4, b = min(y * 6 % 1, 1 - y * 6 % 1) / 6 + wob * .4, e = min(a, b);
      return [smooth(0, .03, e) * .72 + lattice[(row * 7 + floor(px) % 3 * 31) & 255] * .14 + fbm(x, y, 16) * .2, 1 - smooth(.004, .019, e)];
    },
    (x, y) => { const c = cells(x, y, 5, 21, 1); return [.35 + c[1] * .45 + fbm(x, y, 8) * .1, 0]; }
  ];
  const depth = [1.2, 2.2, 2.4, 1.7, 3.2, 5, 3, 3, 2.4, 2.2, 5, 1.4], H = new Float32Array(N * N), G = new Float32Array(N * N);
  make.forEach((f, l) => {
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const q = f(x / N, y / N); H[y * N + x] = q[0]; G[y * N + x] = q[1]; }
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
      const i = y * N + x, dx = (H[y * N + (x + 1) % N] - H[y * N + (x + N - 1) % N]) * depth[l], dy = (H[(y + 1) % N * N + x] - H[(y + N - 1) % N * N + x]) * depth[l], o = (l * N * N + i) * 4;
      data[o] = clamp(.5 - dx * .5) * 255; data[o + 1] = clamp(.5 - dy * .5) * 255; data[o + 2] = clamp(H[i]) * 255; data[o + 3] = clamp(G[i]) * 255;
    }
  });
  detail = new THREE.DataArrayTexture(data, N, N, layers);
  detail.wrapS = detail.wrapT = THREE.RepeatWrapping; detail.minFilter = THREE.LinearMipmapLinearFilter; detail.magFilter = THREE.LinearFilter;
  detail.generateMipmaps = true; detail.anisotropy = 4; detail.needsUpdate = true;
  return detail;
}

// ---- mesh under construction --------------------------------------------------------------
const mirrorName = n => n.endsWith('L') ? n.slice(0, -1) + 'R' : n;
const curve = (pts, closed) => new THREE.CatmullRomCurve3(pts.map(p => new THREE.Vector3(...p)), closed);

export class Build {
  /** bones: { name: [parent, x, y, z] }, in model space, parents first. Names ending in L are mirrored to R by hand or with `pairs`. */
  constructor(bones) {
    this.names = Object.keys(bones); this.bones = bones; this.ix = Object.fromEntries(this.names.map((n, i) => [n, i]));
    this.solid = this.bucket(); this.clear = this.bucket(); this.to = this.solid;
  }
  bucket() { return { p: [], n: [], c: [], m: [], f: [], u: [], si: [], sw: [], i: [] }; }
  bone(n) { const i = this.ix[n]; if (i === undefined) throw new Error('no bone ' + n); return i; }
  /** One vertex. w: list of [bone index, weight]; sway: metres it swings in the wind; ph: phase. */
  v(p, n, mat, w, sway = 0, ph = 0, u = 0, v = 0) {
    const t = this.to;
    t.p.push(p[0], p[1], p[2]); t.n.push(n[0], n[1], n[2]); t.c.push(mat.c[0], mat.c[1], mat.c[2]); t.m.push(mat.r, mat.m, mat.e, mat.l);
    t.f.push(sway, mat.a ?? mat.d, 1, ph); t.u.push(u, v);
    for (let k = 0; k < 4; k++) { t.si.push(w[k]?.[0] || 0); t.sw.push(w[k]?.[1] || 0); }
    return t.p.length / 3 - 1;
  }
  weights(b, t = 0) { // 'bone', or a chain of bones along t
    if (typeof b == 'string') return [[this.bone(b), 1]];
    const x = clamp(t) * (b.length - 1), i = min(b.length - 2, floor(x)), f = x - i;
    return [[this.bone(b[i]), 1 - f], [this.bone(b[i + 1]), f]];
  }
  /** Any three.js geometry. */
  add(bone, geo, mat, { at = [0, 0, 0], rot = [0, 0, 0], scale = 1, mirror, sway = 0 } = {}) {
    const S = typeof scale == 'number' ? [scale, scale, scale] : scale, X = new THREE.Matrix4().compose(new THREE.Vector3(...at), new THREE.Quaternion().setFromEuler(new THREE.Euler(...rot)), new THREE.Vector3(...S));
    const g = geo.clone().applyMatrix4(X), P = g.attributes.position, Q = g.attributes.normal, U = g.attributes.uv, base = this.to.p.length / 3, w = this.weights(bone);
    for (let i = 0; i < P.count; i++) this.v([P.getX(i), P.getY(i), P.getZ(i)], [Q.getX(i), Q.getY(i), Q.getZ(i)], mat, w, sway, 0, U?.getX(i), U?.getY(i));
    const I = g.index ? g.index.array : Array.from({ length: P.count }, (_, i) => i);
    for (let i = 0; i < I.length; i += 3) this.to.i.push(base + I[i], base + I[i + 1], base + I[i + 2]);
    if (mirror) this.flip(base, this.to.i.length - I.length);
  }
  /** Copies everything added since (vertex, index) to the other side. */
  flip(v0, i0) {
    const t = this.to, v1 = t.p.length / 3, i1 = t.i.length, map = this.names.map(n => this.ix[mirrorName(n)] ?? this.ix[n]);
    for (let i = v0; i < v1; i++) {
      t.p.push(-t.p[i * 3], t.p[i * 3 + 1], t.p[i * 3 + 2]); t.n.push(-t.n[i * 3], t.n[i * 3 + 1], t.n[i * 3 + 2]); t.u.push(t.u[i * 2], t.u[i * 2 + 1]);
      for (let k = 0; k < 3; k++) t.c.push(t.c[i * 3 + k]);
      for (let k = 0; k < 4; k++) { t.m.push(t.m[i * 4 + k]); t.f.push(t.f[i * 4 + k] + (k == 3 ? .7 : 0)); t.si.push(map[t.si[i * 4 + k]]); t.sw.push(t.sw[i * 4 + k]); }
    }
    for (let i = i0; i < i1; i += 3) t.i.push(t.i[i] - v0 + v1, t.i[i + 2] - v0 + v1, t.i[i + 1] - v0 + v1);
  }
  /** Builds with fn, then mirrors the result. */
  both(fn) { const v = this.to.p.length / 3, i = this.to.i.length; fn(); this.flip(v, i); }
  see(fn) { this.to = this.clear; fn(); this.to = this.solid; }
  lathe(bone, prof, mat, o = {}) { this.add(bone, new THREE.LatheGeometry(prof.map(p => new THREE.Vector2(...p)), o.seg || 24), mat, o); }
  ball(bone, r, mat, o = {}) { this.add(bone, new THREE.SphereGeometry(r, o.seg || 18, o.seg2 || 12), mat, o); }
  ring(bone, R, r, mat, o = {}) { this.add(bone, new THREE.TorusGeometry(R, r, o.tube || 8, o.seg || 28), mat, o); }
  /** A bevelled plate from a 2D outline [[x, y], ...]. */
  plate(bone, pts, depth, mat, o = {}) {
    const s = new THREE.Shape(pts.map(p => new THREE.Vector2(...p))), b = o.bevel ?? .012;
    const g = new THREE.ExtrudeGeometry(s, { depth, bevelEnabled: true, bevelSize: b, bevelThickness: b, bevelSegments: o.steps || 2, curveSegments: 6 }); g.translate(0, 0, -depth / 2); this.add(bone, g, mat, o);
  }
  /** A tube along points; r: number or function of 0..1; flat squashes it; twist gives braided rope. */
  tube(bone, pts, r, mat, { seg = 20, sides = 8, sway = 0, ph = 0, twist = 0, closed = false, flat = 1, ribs = 0, up = [0, 1, 0] } = {}) {
    const C = curve(pts, closed), F = C.computeFrenetFrames(seg, closed), base = this.to.p.length / 3, rf = typeof r == 'function' ? r : () => r, p = new THREE.Vector3(), n = new THREE.Vector3();
    const A = new THREE.Vector3(), B = new THREE.Vector3(), T = new THREE.Vector3();
    for (let i = 0; i <= seg; i++) {
      const t = i / seg, R = rf(t) * (ribs ? 1 + .16 * abs(sin(t * PI * ribs)) : 1); C.getPointAt(t, p);
      if (flat != 1) { T.copy(F.tangents[i]); A.set(...up).cross(T).normalize(); B.crossVectors(T, A); } else { A.copy(F.normals[i]); B.copy(F.binormals[i]); }
      for (let j = 0; j <= sides; j++) {
        const a = j / sides * PI * 2, q = twist ? 1 + .22 * abs(sin(a * 1.5 + t * twist)) : 1;
        n.copy(A).multiplyScalar(cos(a)).addScaledVector(B, sin(a) * flat);
        const x = p.x + n.x * R * q, y = p.y + n.y * R * q, z = p.z + n.z * R * q;
        n.copy(A).multiplyScalar(cos(a) * flat).addScaledVector(B, sin(a)).normalize();
        this.v([x, y, z], [n.x, n.y, n.z], mat, this.weights(bone, t), (typeof sway == 'function' ? sway(t) : sway * t * t), ph - t * 2, j / sides, t);
      }
    }
    for (let i = 0; i < seg; i++) for (let j = 0; j < sides; j++) { const a = base + i * (sides + 1) + j, b = a + sides + 1; this.to.i.push(a, a + 1, b, b, a + 1, b + 1); }
  }
  /** A two-sided surface: f(u, v) -> point. The front looks outwards when u runs anticlockwise (from above) and v down. back: surface of the reverse side; skip(u, v) leaves holes. */
  sheet(bone, f, nu, nv, mat, { back = mat, sway = 0, ph = 0, skip, single, thick = .008 } = {}) {
    const e = 1e-3;
    for (const s of single ? [1] : [1, -1]) {
      const base = this.to.p.length / 3, m = s > 0 ? mat : back;
      for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) {
        const u = i / nu, v = j / nv, p = f(u, v), du = u > .5 ? -e : e, dv = v > .5 ? -e : e, a = f(u + du, v), b = f(u, v + dv);
        const x = [0, 1, 2].map(k => (a[k] - p[k]) * sign(du)), y = [0, 1, 2].map(k => (b[k] - p[k]) * sign(dv));
        let n = [x[2] * y[1] - x[1] * y[2], x[0] * y[2] - x[2] * y[0], x[1] * y[0] - x[0] * y[1]]; const L = hypot(...n); n = L > 1e-10 ? n.map(q => q / L * s) : [0, v < .5 ? 1 : -1, 0];
        const w = typeof bone == 'function' ? bone(u, v).map(([q, k]) => [this.bone(q), k]) : this.weights(bone, v);
        this.v([p[0] + n[0] * thick / 2, p[1] + n[1] * thick / 2, p[2] + n[2] * thick / 2], n, typeof m == 'function' ? m(u, v) : m, w, typeof sway == 'function' ? sway(u, v) : sway * v * v, ph + u * 3, u, v);
      }
      for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) {
        if (skip && skip((i + .5) / nu, (j + .5) / nv)) continue;
        const a = base + j * (nu + 1) + i, b = a + nu + 1;
        if (s > 0) this.to.i.push(a, b, a + 1, b, b + 1, a + 1); else this.to.i.push(a, a + 1, b, b, a + 1, b + 1);
      }
    }
  }
  /** A domed lens or panel lying on an ellipsoid, with a raised frame. az, el: centre angles; ra, re: half sizes. */
  patch(bone, c, r, az, el, ra, re, mat, { lift = .01, dome = .01, frame, fr = .014, pow: q = 2.6, rings = 7, seg = 30 } = {}) {
    const on = (a, k, up) => {
      const ca = cos(a), sa = sin(a), x = sign(ca) * pow(abs(ca), 2 / q) * k * ra + az, y = sign(sa) * pow(abs(sa), 2 / q) * k * re + el;
      const d = [sin(x) * cos(y), sin(y), cos(x) * cos(y)], n = d.map((v, i) => v / r[i]), L = hypot(...n);
      return [d.map((v, i) => c[i] + v * r[i] + n[i] / L * up), n.map(v => v / L)];
    };
    const w = this.weights(bone), base = this.to.p.length / 3;
    for (let i = 0; i <= rings; i++) for (let j = 0; j <= seg; j++) { const k = i / rings, [p, n] = on(j / seg * PI * 2, k, lift + dome * (1 - k * k)); this.v(p, n, mat, w, 0, 0, j / seg, k); }
    for (let i = 0; i < rings; i++) for (let j = 0; j < seg; j++) { const a = base + i * (seg + 1) + j, b = a + seg + 1; this.to.i.push(a, b, a + 1, b, b + 1, a + 1); }
    if (frame) this.tube(bone, Array.from({ length: seg }, (_, j) => on(j / seg * PI * 2, 1.02, lift * .8)[0]), fr, frame, { seg: seg * 2, sides: 7, closed: true });
  }
  /** Blended shapes -> one smooth mesh. See Sculpt. */
  sculpt(cell, fn) { const s = new Sculpt(this, cell * COARSE * (this.coarse || 1)); fn(s); s.mesh(); }

  finish() {
    const make = t => {
      if (!t.i.length) return null;
      const g = new THREE.BufferGeometry(), set = (n, a, k, T = Float32Array) => g.setAttribute(n, new THREE.BufferAttribute(new T(a), k));
      set('position', t.p, 3); set('normal', t.n, 3); set('color', t.c, 3); set('aMat', t.m, 4); set('aFx', t.f, 4); set('uv', t.u, 2); set('skinIndex', t.si, 4, Uint8Array); set('skinWeight', t.sw, 4);
      g.setIndex(t.i); g.computeBoundingBox(); g.computeBoundingSphere(); return g;
    };
    occlusion(this.solid);
    return { bones: this.bones, names: this.names, solid: make(this.solid), clear: make(this.clear) };
  }
}

/** Soft contact shading from a coarse picture of which space is filled. */
function occlusion(t) {
  const n = t.p.length / 3, lo = [1e9, 1e9, 1e9], hi = [-1e9, -1e9, -1e9], c = .045;
  for (let i = 0; i < n * 3; i++) { lo[i % 3] = min(lo[i % 3], t.p[i]); hi[i % 3] = max(hi[i % 3], t.p[i]); }
  const D = lo.map((v, a) => Math.ceil((hi[a] - v) / c) + 6), F = new Float32Array(D[0] * D[1] * D[2]);
  const at = (x, y, z) => { const i = floor((x - lo[0]) / c) + 3, j = floor((y - lo[1]) / c) + 3, k = floor((z - lo[2]) / c) + 3; return i < 0 || j < 0 || k < 0 || i >= D[0] || j >= D[1] || k >= D[2] ? -1 : (k * D[1] + j) * D[0] + i; };
  for (let i = 0; i < n; i++) { const q = at(t.p[i * 3] - t.n[i * 3] * .03, t.p[i * 3 + 1] - t.n[i * 3 + 1] * .03, t.p[i * 3 + 2] - t.n[i * 3 + 2] * .03); if (q >= 0) F[q] = 1; }
  for (let i = 0; i < n; i++) {
    const x = t.p[i * 3], y = t.p[i * 3 + 1], z = t.p[i * 3 + 2], a = t.n[i * 3], b = t.n[i * 3 + 1], e = t.n[i * 3 + 2]; let o = 0;
    for (const [h, w] of [[.065, 1], [.115, .8], [.18, .5]]) for (let k = 0; k < 5; k++) { // straight out, and four ways aside
      const s = k ? h * .6 : 0, q = at(x + a * h + (k == 1 ? s : k == 2 ? -s : 0), y + b * h + (k == 3 ? s : k == 4 ? -s : 0), z + e * h + (k == 1 || k == 3 ? s * .5 : -s * .5)); if (q >= 0 && F[q]) o += w * (k ? .7 : 1.2);
    }
    t.f[i * 4 + 2] = clamp(1 - o / 7.5, .22, 1);
  }
}

// ---- sculpting ----------------------------------------------------------------------------
// Shapes are blended in the order given. k: how softly a shape melts into what is there.
// cut: true carves it away. Bones follow the shapes, so skin stretches smoothly at the joints.
class Sculpt {
  constructor(build, cell) { this.b = build; this.cell = cell; this.s = []; }
  put(type, bone, at, mat, o, q) {
    const { k = .03, rot, mirror, cut = false, disp, stiff } = o, R = rot ? new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(...rot)).elements : null;
    this.s.push({ type, bone: this.b.bone(bone), at, mat, k, cut, disp, w: max(.004, stiff ?? k * .7), m: R && [R[0], R[1], R[2], R[4], R[5], R[6], R[8], R[9], R[10]], ...q });
    if (mirror) this.put(type, mirrorName(bone), [-at[0], at[1], at[2]], mat, { ...o, mirror: false, rot: rot && [rot[0], -rot[1], -rot[2]], disp: disp && ((x, y, z) => disp(-x, y, z)) }, q.ba ? { ...q, ba: [-q.ba[0], q.ba[1], q.ba[2]] } : q);
  }
  ball(bone, at, r, mat, o = {}) { if (typeof r == 'number') r = [r, r, r]; this.put(0, bone, at, mat, o, { r, R: max(...r) }); }
  limb(bone, a, b, ra, rb, mat, o = {}) { const ba = b.map((v, i) => v - a[i]); this.put(1, bone, a, mat, { ...o, rot: undefined }, { ba, ra, rb, l2: ba[0] ** 2 + ba[1] ** 2 + ba[2] ** 2, R: hypot(...ba) + max(ra, rb) }); }
  box(bone, at, h, round, mat, o = {}) { this.put(2, bone, at, mat, o, { h, round, R: hypot(...h) }); }
  ring(bone, at, a, r, mat, o = {}) { this.put(3, bone, at, mat, o, { a, r, R: a + r }); }
  /** A round post or cone along y: radius below, radius above, half height, edge rounding. */
  post(bone, at, r1, r2, h, round, mat, o = {}) { this.put(4, bone, at, mat, o, { r1, r2, h, round, R: hypot(max(r1, r2), h) }); }

  dist(q, X, Y, Z) {
    let x = X - q.at[0], y = Y - q.at[1], z = Z - q.at[2], d;
    if (q.type == 1) { const b = q.ba, t = clamp((x * b[0] + y * b[1] + z * b[2]) / q.l2); d = sqrt((x - b[0] * t) ** 2 + (y - b[1] * t) ** 2 + (z - b[2] * t) ** 2) - q.ra - (q.rb - q.ra) * t; }
    else {
      const m = q.m; if (m) { const a = x * m[0] + y * m[1] + z * m[2], b = x * m[3] + y * m[4] + z * m[5]; z = x * m[6] + y * m[7] + z * m[8]; x = a; y = b; }
      if (q.type == 0) { const r = q.r, a = x / r[0], b = y / r[1], c = z / r[2], k0 = sqrt(a * a + b * b + c * c), k1 = sqrt((a / r[0]) ** 2 + (b / r[1]) ** 2 + (c / r[2]) ** 2); d = k1 < 1e-6 ? -min(...r) : k0 * (k0 - 1) / k1; }
      else if (q.type == 2) { const a = abs(x) - q.h[0] + q.round, b = abs(y) - q.h[1] + q.round, c = abs(z) - q.h[2] + q.round; d = sqrt(max(a, 0) ** 2 + max(b, 0) ** 2 + max(c, 0) ** 2) + min(max(a, b, c), 0) - q.round; }
      else if (q.type == 3) d = hypot(hypot(x, z) - q.a, y) - q.r;
      else { const t = clamp(y / q.h * .5 + .5), sl = (q.r1 - q.r2) / (2 * q.h), a = (hypot(x, z) - lerp(q.r1, q.r2, t)) / sqrt(1 + sl * sl) + q.round, b = abs(y) - q.h + q.round; d = hypot(max(a, 0), max(b, 0)) + min(max(a, b), 0) - q.round; }
    }
    return q.disp ? d + q.disp(X, Y, Z) : d;
  }
  field(list, x, y, z) {
    let d = 1e3;
    for (let i = 0; i < list.length; i++) {
      const q = list[i], e = this.dist(q, x, y, z), k = q.k;
      if (q.cut) { const h = max(k - abs(d + e), 0) / (k || 1); d = max(d, -e) + h * h * k * .25; }
      else { const h = max(k - abs(d - e), 0) / (k || 1); d = min(d, e) - h * h * k * .25; }
    }
    return d;
  }
  mesh() {
    const c = this.cell, S = this.s, lo = [1e9, 1e9, 1e9], hi = [-1e9, -1e9, -1e9];
    for (const q of S) if (!q.cut) for (let a = 0; a < 3; a++) for (const e of q.ba ? [q.at[a], q.at[a] + q.ba[a]] : [q.at[a]]) { const r = q.ba ? max(q.ra, q.rb) : q.R; lo[a] = min(lo[a], e - r - c * 2 - .02); hi[a] = max(hi[a], e + r + c * 2 + .02); }
    const K = 6, bl = lo.map((v, a) => Math.ceil((hi[a] - v) / c / K)), n = bl.map(v => v * K + 1), F = new Float32Array(n[0] * n[1] * n[2]).fill(1), sx = n[0], sy = n[0] * n[1];
    const lists = new Array(bl[0] * bl[1] * bl[2]), half = K * c * .5, diag = half * 1.7321;
    for (let k = 0; k < bl[2]; k++) for (let j = 0; j < bl[1]; j++) for (let i = 0; i < bl[0]; i++) {
      const x = lo[0] + i * K * c + half, y = lo[1] + j * K * c + half, z = lo[2] + k * K * c + half;
      const list = S.filter(q => (q.ba ? this.dist(q, x, y, z) : hypot(x - q.at[0], y - q.at[1], z - q.at[2]) - q.R) < diag + q.k + .03);
      if (!list.some(q => !q.cut)) continue;
      const d = this.field(list, x, y, z), deep = d < -diag * 2.2;
      if (d > diag * 2.2) continue;
      if (!deep) lists[(k * bl[1] + j) * bl[0] + i] = list;
      for (let w = 0; w <= K; w++) for (let v = 0; v <= K; v++) for (let u = 0; u <= K; u++) { const o = (k * K + w) * sy + (j * K + v) * sx + i * K + u; if (F[o] == 1 || !deep) F[o] = deep ? -1 : this.field(list, lo[0] + (i * K + u) * c, lo[1] + (j * K + v) * c, lo[2] + (k * K + w) * c); }
    }
    const id = new Map(), B = this.b, corner = [0, 1, sx, sx + 1, sy, sy + 1, sy + sx, sy + sx + 1], edges = [[0, 1], [2, 3], [4, 5], [6, 7], [0, 2], [1, 3], [4, 6], [5, 7], [0, 4], [1, 5], [2, 6], [3, 7]];
    const eps = c * .35, acc = new Map(), P = [0, 0, 0], N = [0, 0, 0];
    lists.forEach((list, li) => {
      if (!list) return;
      const bi = li % bl[0], bj = floor(li / bl[0]) % bl[1], bk = floor(li / bl[0] / bl[1]);
      for (let w = 0; w < K; w++) for (let v = 0; v < K; v++) for (let u = 0; u < K; u++) {
        const gi = bi * K + u, gj = bj * K + v, gk = bk * K + w, o = gk * sy + gj * sx + gi; let m = 0;
        for (let q = 0; q < 8; q++) if (F[o + corner[q]] < 0) m |= 1 << q;
        if (!m || m == 255) continue;
        let x = 0, y = 0, z = 0, cnt = 0;
        for (const [a, b] of edges) if ((m >> a & 1) != (m >> b & 1)) { const fa = F[o + corner[a]], fb = F[o + corner[b]], t = fa / (fa - fb); x += lerp(a & 1, b & 1, t); y += lerp(a >> 1 & 1, b >> 1 & 1, t); z += lerp(a >> 2, b >> 2, t); cnt++; }
        P[0] = lo[0] + (gi + x / cnt) * c; P[1] = lo[1] + (gj + y / cnt) * c; P[2] = lo[2] + (gk + z / cnt) * c;
        for (let pass = 0; pass < 2; pass++) { // pull onto the surface, take its normal
          const a = this.field(list, P[0] + eps, P[1] - eps, P[2] - eps), b = this.field(list, P[0] - eps, P[1] - eps, P[2] + eps), d = this.field(list, P[0] - eps, P[1] + eps, P[2] - eps), e = this.field(list, P[0] + eps, P[1] + eps, P[2] + eps);
          N[0] = a - b - d + e; N[1] = -a - b + d + e; N[2] = -a + b - d + e; const L = hypot(...N) || 1; N[0] /= L; N[1] /= L; N[2] /= L;
          if (!pass) { const g = clamp((a + b + d + e) / 4, -c * .6, c * .6); P[0] -= N[0] * g; P[1] -= N[1] * g; P[2] -= N[2] * g; }
        }
        let best = 1e9, mat, dm = 1e9; const near = [];
        for (const q of list) { const e = this.dist(q, ...P); if (q.cut) { if (q.mat && e < c * .5 && e > -c) { best = -1; mat = q.mat; } } else { near.push([q, e]); dm = min(dm, e); if (e < best) { best = e; mat = q.mat; } } }
        acc.clear(); for (const [q, e] of near) { const g = exp(-(e - dm) / q.w); if (g > .02) acc.set(q.bone, max(acc.get(q.bone) || 0, g)); }
        const W = [...acc].sort((a, b) => b[1] - a[1]).slice(0, 4), sum = W.reduce((a, q) => a + q[1], 0);
        id.set(o, B.v(P, N, mat, W.map(([q, g]) => [q, g / sum])));
      }
    });
    const I = B.to.i, quad = (a, b, d, e, flip) => { a = id.get(a); b = id.get(b); d = id.get(d); e = id.get(e); if (a === undefined || b === undefined || d === undefined || e === undefined) return; if (flip) I.push(a, b, d, b, e, d); else I.push(a, d, b, b, d, e); };
    for (const o of id.keys()) {
      const s = F[o] < 0;
      if (s != F[o + 1] < 0) quad(o, o - sx, o - sy, o - sx - sy, s);
      if (s != F[o + sx] < 0) quad(o, o - sy, o - 1, o - sy - 1, s);
      if (s != F[o + sy] < 0) quad(o, o - 1, o - sx, o - 1 - sx, s);
    }
  }
}

// ---- materials ----------------------------------------------------------------------------
/** Painting on the body in metres: front(c, glow) seen from the front (x, y), side(c, glow) from the side (z, y).
    Called twice: once for colour, once for glow. `size` is the square of the body that is covered. */
export function decals(size, front, side) {
  const cv = document.createElement('canvas'); cv.width = cv.height = 1024;
  const x = cv.getContext('2d');
  const run = (f, ox, oy, glow) => { if (!f) return; x.save(); x.beginPath(); x.rect(ox, oy, 512, 512); x.clip(); x.setTransform(512 / size, 0, 0, -512 / size, ox + 256, oy + 512); x.lineCap = x.lineJoin = 'round'; f(x, glow); x.restore(); };
  run(front, 0, 0, false); run(front, 0, 512, true); run(side, 512, 0, false); run(side, 512, 512, true);
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.premultiplyAlpha = true; t.anisotropy = 4;
  return { tex: t, size };
}
let blank;
const none = () => { if (!blank) { blank = new THREE.DataTexture(new Uint8Array(4), 1, 1); blank.needsUpdate = true; } return blank; };

export const SWAY = `
  { float gh = fract(sin(floor(position.y * 24.) * 12.9898 + floor(uT * 15.) * 78.233) * 43758.5453); if (gh > .7 && position.z < uFace) transformed.z += uGlitch * (gh - .85) * 3.; }
  float ph = aFx.w + position.y * 3.;
  transformed += (vec3(sin(uT * 1.9 + ph), sin(uT * 2.6 + ph * 1.3) * .35, cos(uT * 1.5 + ph)) * .45 * uWind + uLag) * aFx.x;`;
/** Uniforms shared by both materials of one creature. */
export const uniforms = def => ({
  uT: { value: 0 }, uWind: { value: 1 }, uLag: { value: new THREE.Vector3() }, uDetail: { value: detailMaps() }, uScale: { value: def.grain || 2.2 },
  uPaint: { value: def.paint?.tex || none() }, uSize: { value: def.paint?.size || 1 }, uGlow: { value: new THREE.Color(def.glow || '#fff') }, uPower: { value: 1 }, uNoFlash: { value: def.noFlash ?? -9 }, uH: { value: def.tall || 1.3 },
  uGlitch: { value: 0 }, uFlash: { value: 0 }, uTint: { value: new THREE.Color('#fff') }, uCharge: { value: 0 }, uGone: { value: 0 }, uLight: { value: new THREE.Color('#fff') }, uRise: { value: 0 },
  uRimA: { value: new THREE.Color(def.rimA || '#7fc4ff') }, uRimB: { value: new THREE.Color(def.rimB || '#ff5f8a') }, uRimK: { value: def.rim ?? 1 }, uFace: { value: def.face ?? 99 } // nothing in front of uFace is torn: a face must stay readable
});
export function solidMaterial(u) {
  const m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1, metalness: 1 });
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, u);
    s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>
      attribute vec4 aMat, aFx; uniform float uT, uWind, uGlitch, uFace; uniform vec3 uLag; varying vec4 vMat; varying vec2 vFx; varying vec3 vBind, vNb; varying mat3 vRot;`)
      .replace('#include <begin_vertex>', `#include <begin_vertex>
      vMat = aMat; vFx = aFx.yz; vBind = position; vNb = normal; vRot = normalMatrix * mat3(skinMatrix);${SWAY}`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
      precision highp sampler2DArray;
      uniform sampler2DArray uDetail; uniform sampler2D uPaint; uniform float uNoFlash, uScale, uSize, uPower, uFlash, uCharge, uGone, uRise, uRimK, uH, uT, uFace;
      uniform vec3 uGlow, uTint, uLight, uRimA, uRimB; varying vec4 vMat; varying vec2 vFx; varying vec3 vBind, vNb; varying mat3 vRot;
      float hash3(vec3 p) { p = fract(p * .3183099 + .1); p *= 17.; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }`)
      .replace('#include <color_fragment>', `
      float edge = 0.;
      if (uGone > 0.) { vec3 c = floor(vBind * 19.); float h = hash3(c) * .55 + mix(hash3(floor(c / 3.)), clamp(vBind.y / uH, 0., 1.), uRise) * .45; if (h < uGone * 1.08) discard; edge = smoothstep(.16, 0., h - uGone * 1.08); }
      vec3 nb = normalize(vNb), aw = pow(abs(nb), vec3(6.)); aw /= aw.x + aw.y + aw.z; vec3 q = vBind * uScale; float layer = floor(vMat.w + .5);
      vec4 dx = texture(uDetail, vec3(q.zy, layer)), dy = texture(uDetail, vec3(q.xz, layer)), dz = texture(uDetail, vec3(q.xy, layer)), dt = dx * aw.x + dy * aw.y + dz * aw.z;
      vec3 bump = vec3(0., dx.y - .5, dx.x - .5) * aw.x + vec3(dy.x - .5, 0., dy.y - .5) * aw.y + vec3(dz.x - .5, dz.y - .5, 0.) * aw.z;
      vec3 base = vColor.rgb * mix(.62, 1.12, dt.b) * mix(.72, 1.1, smoothstep(0., uH, vBind.y)), lit = vec3(0.);
      if (vFx.x > .5) {
        float wf = smoothstep(.1, .35, nb.z), ws = smoothstep(.55, .75, abs(nb.x)) * (1. - wf);
        vec2 a = vec2((vBind.x / uSize + .5) * .5, vBind.y / uSize * .5), b = vec2((vBind.z / uSize + .5) * .5 + .5, a.y);
        vec4 pa = texture2D(uPaint, a + vec2(0., .5)) * wf + texture2D(uPaint, b + vec2(0., .5)) * ws; base = base * (1. - pa.a) + pa.rgb;
        lit += (texture2D(uPaint, a).rgb * wf + texture2D(uPaint, b).rgb * ws) * 1.7;
      }
      if (layer == 11. && vBind.z < uFace) { // broken picture: rows of the wrong colour slide over the coat
        float row = floor(vBind.y * 52.), h = hash3(vec3(row, 3., 7.)), run = floor(vBind.z * 6. + h * 17. - uT * (h - .5) * 5.), n = hash3(vec3(row, run, 1.));
        vec3 teal = vec3(.07, .85, .78), violet = vec3(.32, .13, .8), rose = vec3(1., .2, .5);
        base = mix(base, dt.b > .55 ? mix(base, violet, .65) : base, .8); if (n > .8) { base = mix(base, n > .93 ? teal : n > .87 ? violet : rose, .85); lit += (n > .93 ? teal : rose) * (n > .93 ? .55 : .12); }
      }
      bool cut = layer == 5. || layer == 6. || layer == 10.; lit += (cut ? uGlow * dt.a : vColor.rgb) * vMat.z;
      diffuseColor.rgb = base;`)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = clamp(vMat.x + (.5 - dt.b) * .3, .08, 1.);')
      .replace('#include <metalnessmap_fragment>', 'float metalnessFactor = vMat.y;')
      .replace('#include <normal_fragment_maps>', 'normal = normalize(normal + vRot * bump * 1.5);')
      .replace('#include <emissivemap_fragment>', `
      float uFlash2 = uFlash * step(uNoFlash, vBind.z); vec3 V = normalize(vViewPosition); float nv = clamp(dot(normal, V), 0., 1.), fr = pow(1. - nv, 2.6), ao = vFx.y;
      // painted light: four flat steps, violet in the shade and warm on top
      float pl = dot(normal, normalize(vec3(.30, .66, .58))), pb = .30 * smoothstep(-.30, -.18, pl) + .30 * smoothstep(.06, .18, pl) + .40 * smoothstep(.52, .64, pl);
      vec3 paint = mix(vec3(.50, .42, .78), vec3(1.14, 1.08, 1.02), pb); base *= paint; diffuseColor.rgb *= paint;
      vec3 rf = reflect(-V, normal), up = normalize((viewMatrix * vec4(0., 1., 0., 0.)).xyz); float ry = dot(rf, up);
      // a studio of our own: dark floor, cool sky, one long softbox. Keeps metal and gloss readable on any stage.
      vec3 room = mix(vec3(.05, .045, .08), vec3(.34, .42, .6), smoothstep(-.15, .75, ry)) + vec3(1., .96, .9) * .8 * (1. - smoothstep(.0, .1, abs(ry - .62) - .05)) * (1. - roughnessFactor);
      vec3 spec = mix(vec3(.05), base, metalnessFactor);
      totalEmissiveRadiance += room * (spec + fr * (1. - roughnessFactor) * .35) * ao * (1.2 - roughnessFactor) * .9;
      totalEmissiveRadiance += base * (1. - metalnessFactor) * mix(vec3(.13, .10, .17), vec3(.30, .33, .42), dot(normal, up) * .5 + .5) * ao;
      totalEmissiveRadiance += (uRimA * smoothstep(-.1, .8, -normal.x) * .8 + uRimB * smoothstep(-.1, .8, normal.x)) * fr * uRimK * (.45 + .55 * ao) * (.6 + .4 * dot(normal, up));
      totalEmissiveRadiance += lit * uPower * (1. + uCharge * .75);
      totalEmissiveRadiance = mix(totalEmissiveRadiance, uTint, uFlash2 * (.35 + .65 * fr));
      totalEmissiveRadiance += uLight * edge * 2.6;
      diffuseColor.rgb *= mix(.45, 1., ao) * (1. - uFlash2 * .5);`);
  };
  m.customProgramCacheKey = () => 'hexling-solid';
  return m;
}
/** See-through parts (FILM). uv runs along the shape. */
export function clearMaterial(u) {
  return new THREE.ShaderMaterial({
    uniforms: u, transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor,
    vertexShader: `
      #include <common>
      #include <skinning_pars_vertex>
      attribute vec4 aMat, aFx; attribute vec3 color; uniform float uT, uWind, uGlitch, uFace; uniform vec3 uLag; varying vec4 vMat, vFx; varying vec3 vC, vN, vV, vB; varying vec2 vU;
      void main() {
        #include <beginnormal_vertex>
        #include <skinbase_vertex>
        #include <skinnormal_vertex>
        #include <begin_vertex>
        ${SWAY}
        #include <skinning_vertex>
        vec4 mv = modelViewMatrix * vec4(transformed, 1.); gl_Position = projectionMatrix * mv;
        vMat = aMat; vFx = aFx; vC = color; vU = uv; vN = normalMatrix * objectNormal; vV = -mv.xyz; vB = position;
      }`,
    fragmentShader: `
      uniform float uT, uPower, uCharge, uGone, uFlash; uniform vec3 uTint; varying vec4 vMat, vFx; varying vec3 vC, vN, vV, vB; varying vec2 vU;
      float h2(vec2 p) { return fract(sin(dot(p, vec2(41.3, 289.1))) * 43758.5); }
      float n2(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(h2(i), h2(i + vec2(1, 0)), f.x), mix(h2(i + vec2(0, 1)), h2(i + 1.), f.x), f.y); }
      void main() {
        vec3 n = normalize(vN), v = normalize(vV), c; float nv = min(1., abs(dot(n, v))), fr = pow(1. - nv, 2.), a, kind = vMat.y, s = abs(vU.x - .5) * 2.;
        if (kind < .5) { // insect wing: thin film with branching veins
          float vein = 0.;
          for (int i = 0; i < 5; i++) { float k = float(i) * .24; vein = max(vein, 1. - smoothstep(.0, .05, abs((vU.x - .2) - (k - .16) * pow(max(0., vU.y), .8) - sin(vU.y * 9. + k * 20.) * .012))); }
          vein = max(vein, (1. - smoothstep(0., .08, abs(fract(vU.y * 6. + vU.x * 1.4) - .5))) * .45 * smoothstep(.1, .4, vU.y)); float rim = smoothstep(.86, 1., max(s, vU.y));
          c = mix(vC, vC * vC * .55, vein * .8) * (.55 + .55 * nv) + vec3(.5, .9, 1.) * fr * .6 + vC * rim * .7; a = mix(vFx.y, .95, max(vein, rim) * .8);
        } else if (kind < 1.5) { // flame
          float f = n2(vec2(vU.x * 3. + vFx.w, vU.y * 3. - uT * 3.2)) * .65 + n2(vec2(vU.x * 7., vU.y * 6. - uT * 5.5 + vFx.w)) * .35;
          float d = (1. - s * s) * (1.15 - vU.y) - f * (.25 + vU.y * .55); a = smoothstep(.0, .12, d) * smoothstep(0., .32, vU.y) * vFx.y * .9;
          c = mix(vec3(1.25, .1, .01), mix(vec3(1.5, .36, .03), vec3(1.7, .85, .16), smoothstep(.35, .75, d)), smoothstep(.05, .35, d)) * (.8 + uCharge * .15);
        } else if (kind < 2.5) { // water
          float w = n2(vec2(vU.x * 4., vU.y * 9. - uT * 2.6)), l = smoothstep(.55, .75, n2(vec2(vU.x * 6. + 3., vU.y * 16. - uT * 4.)));
          c = mix(vec3(.03, .22, .42), vec3(.22, .7, .95), w) + vec3(.9, 1., 1.) * (l * .7 + fr * .8); a = vFx.y * (.45 + .4 * l + .3 * fr) * smoothstep(0., .08, vU.y) * (1. - smoothstep(.85, 1., vU.y));
        } else if (kind < 3.5) { c = vC * vMat.z * uPower * (1. + uCharge) * vFx.y; a = 0.; // light
        } else if (kind < 4.5) { c = vC * vMat.z * pow(max(0., 1. - vU.y), 1.6) * (.35 + .65 * pow(abs(dot(n, v)), .6)) * uPower; a = 0.; // light rising from the floor
        } else { // jelly: thin blue glass, gold edge, lightning crawling through it
          float ang = vU.x * 18., z1 = n2(vec2(ang + uT * .5, vU.y * 7. - uT * .3)) + .5 * n2(vec2(ang * 2.3, vU.y * 15. + uT * .8)), crack = pow(max(0., 1. - abs(z1 - .75) * 14.), 2.), pulse = .55 + .45 * sin(uT * 3. + vU.y * 6.);
          crack *= 1. - .85 * smoothstep(.55, .9, nv); // clear in the middle, so the heart inside reads
          c = mix(vec3(.04, .08, .18), vec3(.16, .27, .5), pow(1. - nv, 1.5)) + vec3(1., .72, .18) * (pow(1. - nv, 4.) * .8 + crack * (.8 + uCharge * .9) * pulse * uPower) + vec3(1.) * pow(max(0., dot(reflect(-v, n), normalize(vec3(-.5, .75, .45)))), 40.) * .7;
          a = mix(vFx.y, .85, max(pow(1. - nv, 3.), crack));
        }
        if (uGone > 0. && h2(floor(vB.xy * 19.)) < uGone * 1.05) discard;
        c = mix(c, uTint, uFlash * (kind > .5 && kind < 4.5 ? .0 : .5));
        gl_FragColor = vec4(kind > 2.5 && kind < 4.5 ? c : c * a, a * (kind > .5 && kind < 1.5 ? .8 : 1.));
      }`
  });
}
/** A body drawn as a net of light: Hex-Echo's copies. shift moves it aside, in the creature's own space. */
export function wireMaterial(u, ink) {
  return new THREE.ShaderMaterial({
    uniforms: { ...u, uInk: { value: new THREE.Color(ink) }, uShift: { value: new THREE.Vector3() }, uShow: { value: 1 } }, transparent: true, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor,
    vertexShader: `
      #include <common>
      #include <skinning_pars_vertex>
      attribute vec4 aMat, aFx; uniform float uT, uWind, uGlitch, uFace; uniform vec3 uLag, uShift; varying vec3 vN, vV, vB, vNb; varying float vHot;
      void main() {
        #include <beginnormal_vertex>
        #include <skinbase_vertex>
        #include <skinnormal_vertex>
        #include <begin_vertex>
        ${SWAY}
        #include <skinning_vertex>
        vec4 mv = modelViewMatrix * vec4(transformed + uShift, 1.); gl_Position = projectionMatrix * mv; vN = normalMatrix * objectNormal; vV = -mv.xyz; vB = position; vNb = normal; vHot = aMat.z;
      }`,
    fragmentShader: `
      uniform float uT, uGone, uFlash, uShow; uniform vec3 uInk, uTint; varying vec3 vN, vV, vB, vNb; varying float vHot;
      float h3(vec3 p) { return fract(sin(dot(p, vec3(12.9, 78.2, 37.7))) * 43758.5); }
      void main() {
        if (uGone > 0. && h3(floor(vB * 19.)) < uGone * 1.05) discard;
        vec3 q = vB * 13.; q.y += .25 * sin(vB.z * 6.); vec3 w = fwidth(q), l = 1. - smoothstep(w * .6, w * 1.7, abs(fract(q) - .5)), n = abs(normalize(vNb));
        float net = max(l.x * step(n.x, .8), max(l.y * step(n.y, .8), l.z * step(n.z, .8))), fr = pow(max(0., 1. - abs(dot(normalize(vN), normalize(vV)))), 2.), scan = .85 + .15 * sin(vB.y * 90. - uT * 9.);
        vec3 c = uInk * (.10 + net * .75 + fr * 1.1) * scan + vec3(.8, 1., 1.) * step(1.2, vHot) * 2.; c = mix(c, uTint, uFlash * .6);
        gl_FragColor = vec4(c * uShow, .32 * uShow);
      }`
  });
}
export { THREE };
