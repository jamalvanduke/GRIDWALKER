// Modelling kit for the Digitar: lofted limbs, bevelled plates that follow a surface, blades and lathed parts,
// all written into one skinned geometry. Units are metres.
import * as THREE from '../vendor/three/three.module.min.js';

export const add = (a, b, k = 1) => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k];
export const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
export const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
export const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
export const unit = a => { const l = Math.hypot(...a) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };
const times = (a, k) => [a[0] * k, a[1] * k, a[2] * k];

/** Rows of [t, ...values] read with a smooth curve through the points. */
export function keyed(rows) {
  return t => {
    let i = 0; while (i < rows.length - 2 && t > rows[i + 1][0]) i++;
    const p0 = rows[Math.max(0, i - 1)], p1 = rows[i], p2 = rows[i + 1], p3 = rows[Math.min(rows.length - 1, i + 2)];
    const h = p2[0] - p1[0], u = Math.max(0, Math.min(1, (t - p1[0]) / h)), u2 = u * u, u3 = u2 * u, out = [];
    for (let k = 1; k < p1.length; k++) {
      const m1 = (p2[k] - p0[k]) / (p2[0] - p0[0]) * h, m2 = (p3[k] - p1[k]) / (p3[0] - p1[0]) * h;
      out.push((2 * u3 - 3 * u2 + 1) * p1[k] + (u3 - 2 * u2 + u) * m1 + (3 * u2 - 2 * u3) * p2[k] + (u3 - u2) * m2);
    }
    return out;
  };
}

/**
 * A closed surface round a line. a in [0,1) runs front, outside, back, inside; t runs along the line.
 * point(t) is the centre, radii(t) gives [front, outside, back, inside], `side` mirrors it.
 */
export function loft({ point, radii, side = 1, power = 2.2, axis = 'y', bumps = [] }) {
  const at = (a, t) => {
    const c = point(t), r = radii(t), th = a * Math.PI * 2, co = Math.cos(th), si = Math.sin(th);
    let u = Math.sign(co) * Math.abs(co) ** (2 / power) * (co > 0 ? r[0] : r[2]), w = Math.sign(si) * Math.abs(si) ** (2 / power) * (si > 0 ? r[1] : r[3]);
    let k = 1;
    for (const [ba, bt, sa, st, h] of bumps) { let da = Math.abs(a - ba) % 1; da = Math.min(da, 1 - da); k += h * Math.exp(-((da / sa) ** 2) - ((t - bt) / st) ** 2); }
    u *= k; w *= k * side;
    return axis == 'y' ? [c[0] + u, c[1], c[2] + w] : [c[0], c[1] + u, c[2] + w];
  };
  return surface(at, (a, t) => point(t));
}
export function surface(at, centre) {
  const e = 1e-3;
  const frame = (a, t) => {
    const da = sub(at(a + e, t), at(a - e, t)), dt = sub(at(a, t + e), at(a, t - e)), o = at(a, t);
    let n = unit(cross(da, dt)); if (dot(n, sub(o, centre(a, t))) < 0) n = times(n, -1);
    return { o, n, da, dt, ma: Math.hypot(...da) / (2 * e), mt: Math.hypot(...dt) / (2 * e) };
  };
  return { at, frame };
}
/** A frame sitting on a surface: x along +a, y along +t, z out. `up` lifts it. */
export function mount(S, a, t, up = 0) {
  const f = S.frame(a, t), y = unit(f.dt), z = unit(add(f.n, y, -dot(f.n, y)));
  let x = cross(y, z); if (dot(x, f.da) < 0) x = times(x, -1);
  return { o: add(f.o, z, up), x, y, z };
}
export const basis = (o, x, y) => { y = unit(y); x = unit(add(x, y, -dot(x, y))); return { o, x, y, z: cross(x, y) }; };
/** The same frame turned so that flat shapes stand on edge: x becomes the old z. */
export const edgeOn = f => ({ o: f.o, x: f.z, y: f.y, z: f.x });
/** The same frame with its y axis pointing out of the surface, for turned parts. */
export const proud = f => ({ o: f.o, x: f.x, y: f.z, z: f.y });
export const shift = (f, x = 0, y = 0, z = 0) => ({ ...f, o: add(add(add(f.o, f.x, x), f.y, y), f.z, z) });
export function tilt(f, ang) { const c = Math.cos(ang), s = Math.sin(ang); return { ...f, x: add(times(f.x, c), f.y, s), y: add(times(f.y, c), f.x, -s) }; }
const place = (f, x, y, z) => add(add(add(f.o, f.x, x), f.y, y), f.z, z);

const area = p => p.reduce((s, [x, y], i) => { const [u, v] = p[(i + 1) % p.length]; return s + x * v - u * y; }, 0) / 2;
function rounded(pts, r, seg, step) {
  if (area(pts) < 0) pts = pts.slice().reverse();
  const n = pts.length, out = [];
  const fill = (from, to) => { const d = Math.hypot(to[0] - from[0], to[1] - from[1]), m = Math.floor(d / step); for (let k = 1; k <= m; k++) out.push([from[0] + (to[0] - from[0]) * k / (m + 1), from[1] + (to[1] - from[1]) * k / (m + 1)]); };
  for (let i = 0; i < n; i++) {
    const p = pts[i], a = pts[(i + n - 1) % n], b = pts[(i + 1) % n], la = Math.hypot(a[0] - p[0], a[1] - p[1]), lb = Math.hypot(b[0] - p[0], b[1] - p[1]);
    const ra = Math.min(r, la * .45) / la, rb = Math.min(r, lb * .45) / lb;
    const s = [p[0] + (a[0] - p[0]) * ra, p[1] + (a[1] - p[1]) * ra], e = [p[0] + (b[0] - p[0]) * rb, p[1] + (b[1] - p[1]) * rb];
    if (out.length) fill(out.at(-1), s);
    for (let k = 0; k <= seg; k++) { const u = k / seg, v = 1 - u; out.push([v * v * s[0] + 2 * u * v * p[0] + u * u * e[0], v * v * s[1] + 2 * u * v * p[1] + u * u * e[1]]); }
  }
  fill(out.at(-1), out[0]);
  return out;
}
function outward(poly) {
  const n = poly.length;
  return poly.map((p, i) => { const a = poly[(i + n - 1) % n], b = poly[(i + 1) % n], x = b[1] - a[1], y = a[0] - b[0], l = Math.hypot(x, y) || 1; return [x / l, y / l]; });
}
const middle = poly => [poly.reduce((s, p) => s + p[0], 0) / poly.length, poly.reduce((s, p) => s + p[1], 0) / poly.length];

export const look = (col, metal, rough, layer = 1, glow = 0) => ({ col: new THREE.Color(col).toArray(), metal, rough, layer, glow });

export class Builder {
  constructor(q = 1) { this.q = q; this.p = []; this.n = []; this.uv = []; this.c = []; this.m = []; this.f = []; this.si = []; this.sw = []; this.ix = []; this.look = null; this.slot = 0; this.skin = 0; this.ao = 1; }
  vert(p, n, uv, edge, ao = 1) {
    const L = this.look, w = typeof this.skin == 'function' ? this.skin(p) : [[this.skin, 1]];
    this.p.push(...p); this.n.push(...n); this.uv.push(...uv); this.c.push(...L.col); this.m.push(L.metal, L.rough, L.glow, L.layer); this.f.push(edge, this.slot, this.ao * ao);
    for (let i = 0; i < 4; i++) { this.si.push(w[i]?.[0] ?? 0); this.sw.push(w[i]?.[1] ?? 0); }
    return this.p.length / 3 - 1;
  }
  tri(a, b, c) {
    const g = (l, i) => [l[i * 3], l[i * 3 + 1], l[i * 3 + 2]], A = g(this.p, a), fn = cross(sub(g(this.p, b), A), sub(g(this.p, c), A));
    if (Math.hypot(...fn) < 1e-10) return;
    const s = add(add(g(this.n, a), g(this.n, b)), g(this.n, c));
    dot(fn, s) < 0 ? this.ix.push(a, c, b) : this.ix.push(a, b, c);
  }
  strip(A, B, closed = true) { const n = A.length; for (let i = 0; i < n - (closed ? 0 : 1); i++) { const j = (i + 1) % n; this.tri(A[i], B[i], A[j]); this.tri(A[j], B[i], B[j]); } }

  /** The whole surface between two t values. `ao(a, t)` darkens hidden places. */
  cover(S, t0, t1, nu, nv, { ao, up = 0 } = {}) {
    nu = Math.max(6, Math.round(nu * this.q)); nv = Math.max(2, Math.round(nv * this.q)); let prev;
    for (let j = 0; j <= nv; j++) {
      const t = t0 + (t1 - t0) * j / nv, row = [];
      for (let i = 0; i <= nu; i++) { const a = i / nu, f = S.frame(a, t); row.push(this.vert(add(f.o, f.n, up), f.n, [a * .4, t * f.mt], 1, ao ? ao(a, t) : 1)); }
      if (prev) this.strip(prev, row, false); prev = row;
    }
  }
  /** A closed shell round a limb from t0 to t1, with a rolled lip at both ends. */
  sleeve(S, t0, t1, nu, nv, up) {
    nu = Math.max(8, Math.round(nu * this.q)); nv = Math.max(1, Math.round(nv * this.q)); const { mt } = S.frame(0, (t0 + t1) / 2), e = .006 / mt, rows = [[t0, -.004, -1], [t0, up - .004, -.7], [t0 + e, up, 0]];
    for (let j = 1; j < nv; j++) rows.push([t0 + (t1 - t0) * j / nv, up, 0]);
    rows.push([t1 - e, up, 0], [t1, up - .004, .7], [t1, -.004, 1]); let prev;
    for (const [t, h, k] of rows) {
      const row = [], edge = Math.min(t - t0, t1 - t) * mt; for (let i = 0; i <= nu; i++) { const a = i / nu, f = S.frame(a, t); row.push(this.vert(add(f.o, f.n, h), unit(add(times(f.n, 1 - Math.abs(k)), unit(f.dt), k)), [a * .35, t * mt], edge, h < 0 ? .4 : 1)); }
      if (prev) this.strip(prev, row, false); prev = row;
    }
  }
  /** Armour lying on a surface. pts are metres from (a, t): x round the limb, y along it. */
  plate(S, a, t, pts, { h = .009, b = .005, r = .01, lift = 0, crown = 0 } = {}) {
    if (this.plain) return;
    const { ma, mt } = S.frame(a, t), low = this.q < .7, wide = Math.max(...pts.map(p => Math.hypot(...p))), tiny = wide < .045, poly = rounded(pts, r, low || tiny ? 1 : 2, low ? .09 : .064), out = outward(poly);
    const [cx, cy] = middle(poly), size = Math.max(...poly.map(p => Math.hypot(p[0] - cx, p[1] - cy)));
    const spot = (x, y, up) => { const f = S.frame(a + x / ma, t + y / mt); return { p: add(f.o, f.n, up), f }; };
    const ring = (inset, up, k, scale = 1, edge = inset) => poly.map((p, i) => {
      const px = cx + (p[0] - out[i][0] * inset - cx) * scale, py = cy + (p[1] - out[i][1] * inset - cy) * scale, s = spot(px, py, up);
      const side = unit(add(times(unit(s.f.da), out[i][0]), unit(s.f.dt), out[i][1]));
      return this.vert(s.p, unit(add(times(s.f.n, k), side, 1 - k)), [px, py], edge, k < .2 ? .4 : 1);
    });
    const top = lift + h, rings = low ? [ring(0, lift - .004, .2), ring(b, top, 1)]
      : tiny ? [ring(0, lift - .005, .1), ring(0, top - b, .35), ring(b, top, 1)] : [ring(0, lift - .005, 0), ring(0, top - b, .25), ring(b * .35, top - b * .3, .65), ring(b, top, 1)];
    const steps = tiny ? 0 : Math.max(1, Math.ceil(size / .10));
    if (!low) for (let i = 1; i <= steps; i++) { const k = 1 - i / (steps + 1); rings.push(ring(b, top + crown * (1 - k * k), 1, k, b + (1 - k) * size)); }
    for (let i = 1; i < rings.length; i++) this.strip(rings[i - 1], rings[i]);
    const s = spot(cx, cy, top + crown), c = this.vert(s.p, s.f.n, [cx, cy], size), R = rings.at(-1);
    for (let i = 0; i < R.length; i++) this.tri(R[i], R[(i + 1) % R.length], c);
  }
  /** A flat bevelled shape with two faces: fins, blades, blocks. Thin with a `crown` it makes a blade. */
  slab(f, pts, thick, { b = .004, r = .006, crown = 0 } = {}) {
    if (this.plain) return this;
    const low = this.q < .7, poly = rounded(pts, r, low || r < .004 || Math.max(...pts.map(p => Math.hypot(...p))) < .05 ? 1 : 2, .2), out = outward(poly), n = poly.length, h = thick / 2; b = Math.min(b, h);
    const [cx, cy] = middle(poly), size = Math.max(...poly.map(p => Math.hypot(p[0] - cx, p[1] - cy)));
    const ring = (inset, z, k, sz) => poly.map((p, i) => this.vert(place(f, p[0] - out[i][0] * inset, p[1] - out[i][1] * inset, z), unit(add(times(add(times(f.x, out[i][0]), f.y, out[i][1]), 1 - k), f.z, k * sz)), p, inset));
    let first;
    for (const s of [1, -1]) {
      const A = ring(0, s * (h - b), .3, s), B = ring(b, s * h, crown ? .8 : 1, s), c = this.vert(place(f, cx, cy, s * (h + crown)), times(f.z, s), [cx, cy], size);
      this.strip(A, B); for (let i = 0; i < n; i++) this.tri(B[i], B[(i + 1) % n], c);
      if (first) this.strip(first, A); first = A;
    }
    return this;
  }
  box(f, w, l, d, o) { this.slab(f, [[-w / 2, -l / 2], [w / 2, -l / 2], [w / 2, l / 2], [-w / 2, l / 2]], d, o); }
  /** Turned on the frame's y axis from [radius, y] points. Sharp bends keep a hard edge. */
  lathe(f, prof, seg = 18) {
    if (this.plain) return this;
    seg = Math.max(6, Math.round(seg * this.q)); let run = 0;
    const flow = prof[0][1] <= prof.at(-1)[1] ? 1 : -1;
    for (let i = 0; i < prof.length - 1; i++) {
      const slope = j => { const [r0, y0] = prof[j], [r1, y1] = prof[j + 1], d = Math.hypot(r1 - r0, y1 - y0) || 1; return [(y1 - y0) / d * flow, -(r1 - r0) / d * flow, 0]; };
      const me = slope(i), soft = j => { const o = prof[j] && prof[j + 1] && slope(j); return o && dot(o, me) > .8 ? unit(add(o, me)) : me; };
      const N = [i ? soft(i - 1) : me, soft(i + 1)], [r0, y0] = prof[i], [r1, y1] = prof[i + 1];
      const rows = [[r0, y0, N[0]], [r1, y1, N[1]]].map(([r, y, m], k) => { const row = []; for (let s = 0; s <= seg; s++) { const th = s / seg * Math.PI * 2, c = Math.cos(th), z = Math.sin(th); row.push(this.vert(place(f, r * c, y, r * z), unit(add(add(times(f.x, c * m[0]), f.z, z * m[0]), f.y, m[1])), [s / seg * .2, run + k * .01], .03)); } return row; });
      this.strip(rows[0], rows[1], false); run += Math.hypot(r1 - r0, y1 - y0);
    }
  }
  /** A cloth strip along a chain of bones laid straight back: at(t) gives the line, t 0 to 1. Its `edge` value runs from 0 to 1 along it. */
  ribbon(at, wide, z, y, long) {
    const n = Math.max(6, Math.round(26 * this.q)), m = 4;
    for (const face of [1, -1]) { let prev; for (let i = 0; i <= n; i++) { const t = i / n * long, c = at(t), row = [], w = wide * (.55 + .45 * Math.sin(Math.min(1, t * 1.6) * Math.PI / 2)) * (this.taper ? 1 - (i / n) ** 3 : 1); for (let j = 0; j <= m; j++) { const v = j / m - .5; row.push(this.vert([c[0], c[1] + y + v * w, c[2] + z + Math.sin(v * 5 + t * 9) * .012 + face * .0015], [0, 0, face], [t * .7, v * w], i / n)); } if (prev) this.strip(prev, row, false); prev = row; } }
  }
  build() {
    const g = new THREE.BufferGeometry(), F = (n, a, k) => g.setAttribute(n, new THREE.Float32BufferAttribute(a, k));
    F('position', this.p, 3); F('normal', this.n, 3); F('uv', this.uv, 2); F('color', this.c, 3); F('aMat', this.m, 4); F('aInfo', this.f, 3); F('skinWeight', this.sw, 4);
    g.setAttribute('skinIndex', new THREE.Uint8BufferAttribute(this.si, 4)); g.setIndex(this.ix); return g;
  }
}
