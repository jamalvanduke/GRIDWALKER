// Modelling kit for the walkers: everything is a grid of points written into one skinned geometry.
// Metres, y up, facing +z, the figure's own left is +x. An angle `a` runs 0 back, .25 right, .5 front, .75 left.
import * as THREE from '../vendor/three/three.module.min.js';

export const lerp = (a, b, k) => a + (b - a) * k, clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
export const smooth = (a, b, v) => { v = clamp((v - a) / (b - a)); return v * v * (3 - 2 * v); };
export const add = (a, b, k = 1) => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k];
const sub = (a, b) => add(a, b, -1), dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
export const unit = a => { const l = Math.hypot(...a) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };
/** Repeatable noise, so a figure is the same every time it is built. */
export const rng = s => () => { s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };

/** A smooth curve through a list of equal-length rows, read at t 0-1. */
export function curve(rows) {
  const n = rows.length - 1;
  return t => {
    const x = clamp(t) * n, i = Math.min(n - 1, Math.floor(x)), u = x - i, p = k => rows[clamp(k, 0, n)];
    return rows[0].map((_, k) => {
      const a = p(i - 1)[k], b = p(i)[k], c = p(i + 1)[k], d = p(i + 2)[k];
      return b + .5 * u * (c - a + u * (2 * a - 5 * b + 4 * c - d + u * (3 * (b - c) + d - a)));
    });
  };
}
/** Where angle a falls on a squared-off unit circle, as [x, z]. */
export const loop = (a, p) => { const s = Math.sin(a * Math.PI * 2), c = Math.cos(a * Math.PI * 2); return [-Math.sign(s) * Math.abs(s) ** (2 / p), -Math.sign(c) * Math.abs(c) ** (2 / p)]; };

/** Stacked rings [y, half width, front, back, x, z, squareness], listed upwards, with a way to look points up. */
function rings(list, fold) {
  const c = curve(list.map(r => [r[0], r[1], r[2], r[3], r[4] || 0, r[5] || 0, r[6] || 2.2]));
  const ring = (a, r, up = 0) => { const [s, z] = loop(a, r[6]), k = up + fold(a % 1, r[0]); return [r[4] + s * (r[1] + k), r[0], r[5] + (z > 0 ? z * (r[2] + k) : z * (r[3] + k))]; };
  const row = y => { let lo = 0, hi = 1; for (let k = 0; k < 20; k++) { const t = (lo + hi) / 2; if (c(t)[0] < y) lo = t; else hi = t; } return c(lo); };
  return { c, ring, row, at: (a, y, up = 0) => ring(a, row(y), up) };
}

export class Kit {
  constructor(size) { this.size = size; this.p = []; this.n = []; this.t = []; this.si = []; this.sw = []; this.fx = []; this.ix = []; }
  /**
   * rows x cols points from at(i, j). uv(i, j) gives canvas pixels, bones(point, i, j) gives [[bone, weight], ...].
   * glow 0-1 lights it from inside, line scales the ink round it, m moves it into place.
   */
  grid(rows, cols, at, { uv, bones, wrap = true, glow = 0, line = 1, m = null }) {
    const base = this.p.length / 3, v = new THREE.Vector3(), P = [];
    for (let i = 0; i < rows; i++) for (let j = 0; j < cols; j++) { const q = at(i, j); P.push(m ? v.set(...q).applyMatrix4(m).toArray() : q); }
    const g = (i, j) => P[i * cols + j], last = cols - 1;
    for (let i = 0; i < rows; i++) for (let j = 0; j < cols; j++) {
      const q = g(i, j), l = wrap ? g(i, j == 0 ? last - 1 : j - 1) : g(i, Math.max(0, j - 1)), r = wrap ? g(i, j == last ? 1 : j + 1) : g(i, Math.min(last, j + 1));
      let n = cross(sub(r, l), sub(g(Math.min(rows - 1, i + 1), j), g(Math.max(0, i - 1), j)));
      if (Math.hypot(...sub(r, l)) < 1e-5 || Math.hypot(...n) < 1e-10) { // the tip of a closed form points away from the rest of it
        const k = clamp(i < rows / 2 ? i + 2 : i - 2, 0, rows - 1), h = Math.floor(last / 2); n = sub(q, add(g(k, 0), sub(g(k, h), g(k, 0)), .5));
      }
      n = unit(n);
      const w = bones(q, i, j).slice(0, 4), sum = w.reduce((s, x) => s + x[1], 0) || 1, px = uv(i, j);
      this.p.push(...q); this.n.push(...n); this.t.push(px[0] / this.size, 1 - px[1] / this.size); this.fx.push(glow, line);
      for (let k = 0; k < 4; k++) { this.si.push(w[k] ? w[k][0] : 0); this.sw.push(w[k] ? w[k][1] / sum : 0); }
    }
    for (let i = 0; i < rows - 1; i++) for (let j = 0; j < last; j++) {
      const a = base + i * cols + j, b = a + 1, c = a + cols, d = c + 1;
      this.ix.push(a, b, c, b, d, c);
    }
  }
  /** A closed form of rings. fold(a, y) pushes the surface out. Returns { at(a, y, up), row(y) } to hang things on. */
  tube(list, { n = 24, cols = 24, map, fold = () => 0, ...rest }) {
    const R = rings(list, fold);
    this.grid(n, cols + 1, (i, j) => R.ring(j / cols, R.c(i / (n - 1))), { ...rest, uv: (i, j) => map(j / cols, R.c(i / (n - 1))[0]) });
    return R;
  }
  /** An open garment: rings of cloth `thick` metres deep with a gap(y), as an angle, either side of the front. */
  shell(list, { n = 26, cols = 40, thick = .012, gap, map, lining, fold = () => 0, ...rest }) {
    const R = rings(list, fold), rows = n + 2, half = cols + 1;
    const spot = (i, j) => {
      const r = R.c(clamp((i - 1) / (n - 1))), edge = i == 0 || i == rows - 1, g = gap(r[0]), inner = j % (2 * half) >= half, k = (j % half) / cols;
      const a = .5 + g + (inner ? 1 - k : k) * (1 - 2 * g);
      return { a, y: r[0], inner, q: R.ring(a, r, edge ? -thick / 2 : inner ? -thick : 0) };
    };
    this.grid(rows, 2 * half + 1, (i, j) => spot(i, j).q, { ...rest, uv: (i, j) => { const o = spot(i, j); return o.inner ? lining : map(o.a - .5, o.y); } });
    return R;
  }
  /** A cord, strap, finger or lock of hair through points. size(t) is [half width, half thickness], out(point, t) the thick side. */
  rope(points, { n = 14, cols = 8, size, out, square = 2, uv, bones, ...rest }) {
    const c = curve(points), P = [], F = [];
    for (let i = 0; i < n; i++) {
      const t = i / (n - 1), p = c(t), T = unit(sub(c(Math.min(1, t + .02)), c(Math.max(0, t - .02)))); let N = out(p, t); N = unit(add(N, T, -dot(N, T)));
      P.push(p); F.push([cross(T, N), N, size(t)]);
    }
    this.grid(n + 2, cols + 1, (i, j) => {
      const e = i == 0 || i == n + 1, k = clamp(i - 1, 0, n - 1), [B, N, s] = F[k], [x, z] = loop(j / cols, square);
      return e ? P[k] : add(add(P[k], B, x * s[0]), N, z * s[1]);
    }, { ...rest, bones: (p, i) => bones(p, clamp((i - 1) / (n - 1))), uv: (i, j) => uv(j / cols, clamp((i - 1) / (n - 1))) });
  }
  /** A soft-cornered block w x h x d. uv(x, y, z) takes -1..1 across it; soft 0 (box) to 1 (ball). */
  pad(w, h, d, { soft = .3, uv, n = 11, cols = 20, m, ...rest }) {
    const e = v => Math.sign(v) * Math.abs(v) ** soft;
    const at = (i, j) => { const la = (i / (n - 1) - .5) * Math.PI, lo = -j / cols * Math.PI * 2, c = i == 0 || i == n - 1 ? 0 : Math.cos(la) ** soft; return [e(Math.sin(lo)) * c, e(Math.sin(la)), -e(Math.cos(lo)) * c]; };
    this.grid(n, cols + 1, (i, j) => { const q = at(i, j); return [q[0] * w / 2, q[1] * h / 2, q[2] * d / 2]; }, { ...rest, m, uv: (i, j) => uv(...at(i, j)) });
  }
  geometry() {
    const g = new THREE.BufferGeometry(), f = (a, n) => new THREE.Float32BufferAttribute(a, n);
    g.setAttribute('position', f(this.p, 3)); g.setAttribute('normal', f(this.n, 3)); g.setAttribute('uv', f(this.t, 2)); g.setAttribute('fx', f(this.fx, 2));
    g.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(this.si, 4)); g.setAttribute('skinWeight', f(this.sw, 4)); g.setIndex(this.ix);
    return g;
  }
}
/** Placement: at a point, x across, y up, z facing `out`; turn spins it about z. */
export function place(p, out = [0, 0, 1], turn = 0, k = 1, up = [0, 1, 0]) {
  const z = unit(out), x = unit(cross(up, z)), y = cross(z, x), m = new THREE.Matrix4().makeBasis(new THREE.Vector3(...x), new THREE.Vector3(...y), new THREE.Vector3(...z));
  return m.multiply(new THREE.Matrix4().makeRotationZ(turn)).scale(new THREE.Vector3(k, k, k)).setPosition(...p);
}
