// The one texture a walker wears. Cloth, skin and faces are painted flat, in the unwrapped space of each form:
// across is the angle round it, down is height in metres, so a line painted here lies on the body.
export const SIZE = 2048;
const AREA = {
  head: [0, 0, 1024, 512], coat: [1024, 0, 1024, 1024], armR: [0, 512, 512, 512], armL: [512, 512, 512, 512], hips: [0, 1024, 512, 256],
  legR: [0, 1280, 512, 768], legL: [512, 1280, 512, 768], shirt: [1024, 1024, 512, 512], shoe: [1536, 1024, 512, 256], hair: [1536, 1280, 256, 512],
  cards: [1024, 1536, 512, 512], flat: [1536, 1792, 256, 256], neck: [1792, 1280, 256, 128], cap: [1792, 1408, 256, 384]
};
export const parse = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
export const mix = (a, b, k) => { a = parse(a); b = parse(b); return '#' + a.map((v, i) => Math.round(v + (b[i] - v) * k).toString(16).padStart(2, '0')).join(''); };
export const dark = (h, k = .3) => mix(h, '#120a2a', k), pale = (h, k = .3) => mix(h, '#ffffff', k);

export function createPaint() {
  const canvas = document.createElement('canvas'); canvas.width = canvas.height = SIZE;
  const c = canvas.getContext('2d'); c.lineJoin = c.lineCap = 'round';
  const flats = new Map(); let cards = 0;
  /** Paper for one form. y0-y1 is its height. Across it .5 is the front, or the back for a coat, whose edges meet in front. */
  function sheet(name, y0, y1) {
    const [X, Y, W, H] = AREA[name], px = (a, y) => [X + a * W, Y + (y1 - y) / (y1 - y0) * H];
    // everything is drawn three times, so that it may cross the seam
    const each = draw => { c.save(); c.beginPath(); c.rect(X, Y, W, H); c.clip(); for (const k of [-W, 0, W]) { c.save(); c.translate(k, 0); draw(); c.restore(); } c.restore(); };
    const trace = (pts, round, close) => {
      const q = pts.map(p => px(...p)); c.beginPath();
      if (!round) q.forEach((p, i) => c[i ? 'lineTo' : 'moveTo'](...p));
      else { const mid = (a, b) => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]; const n = q.length; if (close) { c.moveTo(...mid(q[n - 1], q[0])); q.forEach((p, i) => c.quadraticCurveTo(...p, ...mid(p, q[(i + 1) % n]))); } else { c.moveTo(...q[0]); for (let i = 1; i < n - 1; i++) c.quadraticCurveTo(...q[i], ...(i == n - 2 ? q[n - 1] : mid(q[i], q[i + 1]))); if (n == 2) c.lineTo(...q[1]); } }
      if (close) c.closePath();
    };
    const s = {
      map: (a, y) => { const p = [X + 1 + a * (W - 2), Y + (y1 - y) / (y1 - y0) * H]; p[1] = Math.max(Y + 1, Math.min(Y + H - 1, p[1])); return p; },
      px, each, c,
      fill(col) { c.fillStyle = col; c.fillRect(X, Y, W, H); return s; },
      poly(pts, col, line, w = 4, round = false) { each(() => { trace(pts, round, true); if (col) { c.fillStyle = col; c.fill(); } if (line) { c.strokeStyle = line; c.lineWidth = w; c.stroke(); } }); return s; },
      line(pts, col, w = 4, round = true) { each(() => { trace(pts, round); c.strokeStyle = col; c.lineWidth = w; c.stroke(); }); return s; },
      band(ya, yb, col) { return s.poly([[-1, ya], [2, ya], [2, yb], [-1, yb]], col); },
      /** Knitted cuff. */
      rib(ya, yb, col, n = 26) { s.band(ya, yb, col); for (let i = 0; i < n; i++) s.line([[(i + .5) / n, ya], [(i + .5) / n, yb]], dark(col, .4), 3, false); return s; },
      /** A tapered crease from (a, y), da and dy long, bowed. */
      fold(a, y, da, dy, w, col) { const nx = -dy * w, ny = da * w * .5; return s.poly([[a, y], [a + da * .35 + nx, y + dy * .35 + ny * .3 + w * .06], [a + da, y + dy], [a + da * .5, y + dy * .5 - w * .05]], col, null, 0, true); },
      /** Creases gathered round a joint at height y. */
      creases(r, y, spread, n, col, ink) {
        for (let i = 0; i < n; i++) { const a = r(), up = (r() - .5) * 2 * spread, d = (r() < .5 ? -1 : 1) * (.1 + r() * .14), dy = (r() - .5) * spread * .5 - up * .15; s.fold(a, y + up, d, dy, .1 + r() * .16, col); if (r() < .55) s.line([[a, y + up], [a + d * .4, y + up + dy * .4 - .004], [a + d * .8, y + up + dy * .8]], ink, 2.5); }
        return s;
      }
    };
    return s;
  }
  /** A single colour, as a uv function. */
  function flat(col) {
    if (!flats.has(col)) { const i = flats.size, [X, Y] = AREA.flat, x = X + i % 16 * 16, y = Y + (i >> 4) * 16; c.fillStyle = col; c.fillRect(x, y, 16, 16); flats.set(col, [x + 8, y + 8]); }
    const p = flats.get(col); return () => p;
  }
  /** A 128 pixel picture for the front of a pad; draw(c) paints in 0-128. Its sides take the edge colour. */
  function card(draw) {
    const i = cards++, X = AREA.cards[0] + i % 4 * 128, Y = AREA.cards[1] + (i >> 2) * 128;
    c.save(); c.beginPath(); c.rect(X, Y, 128, 128); c.clip(); c.translate(X, Y); draw(c); c.restore();
    return (x, y) => [X + 64 + x * 61, Y + 64 - y * 61];
  }
  return { canvas, sheet, flat, card };
}

/**
 * A face drawn from the front in metres (x across, y up from the chin) and wrapped on to the head.
 * f: { skin, eye, brow, browY, tilt, thick, lash, mouth, lip, open, stubble }
 */
export function paintFace(paper, head, f) {
  const { c } = paper, ink = '#22121c', shade = mix(f.skin, '#8a2f4a', .34), deep = mix(f.skin, '#3a0f2c', .62);
  const at = (x, y) => { const r = head.row(y), k = Math.min(1, Math.abs(x) / r[1]) ** (r[6] / 2); return paper.px(.5 + Math.sign(x) * Math.asin(k) / Math.PI / 2, y); };
  const path = ops => { c.beginPath(); for (const o of ops) { const q = []; for (let i = 0; i < o.length; i += 2) q.push(...at(o[i], o[i + 1])); c[q.length == 2 ? (o == ops[0] ? 'moveTo' : 'lineTo') : q.length == 4 ? 'quadraticCurveTo' : 'bezierCurveTo'](...q); } };
  const fill = (ops, col) => { path(ops); c.fillStyle = col; c.fill(); }, line = (ops, col, w) => { path(ops); c.strokeStyle = col; c.lineWidth = w; c.stroke(); };
  const dot = (x, y, r, q, col) => { const [X, Y] = at(x, y), k = 2100; c.beginPath(); c.ellipse(X, Y, r * k, q * k, 0, 0, 7); c.fillStyle = col; c.fill(); };
  const open = f.open ?? 1, lid = .1075 + .0150 * open, low = .1075 - .0095 * open;
  for (const s of [-1, 1]) {
    // soft planes: temple, cheek, eye socket
    { const [X, Y] = at(s * .044, .077), g = c.createRadialGradient(X, Y, 0, X, Y, 40); g.addColorStop(0, mix(f.skin, '#e0506a', (f.blush ?? .16) * 1.3)); g.addColorStop(1, f.skin + '00'); c.fillStyle = g; c.fillRect(X - 40, Y - 40, 80, 80); }
    fill([[s * .010, .128], [s * .030, .137, s * .052, .126], [s * .05, .116, s * .049, .110], [s * .03, .128, s * .015, .108]], mix(f.skin, '#8a2f4a', .22));
    // the eye
    const white = [[s * .0155, .1035], [s * .020, lid - .001, s * .033, lid], [s * .046, lid - .001, s * .0505, .1125 + (f.slant || 0)], [s * .046, low + .001, s * .034, low], [s * .022, low - .0005, s * .0155, .1035]];
    fill(white, mix('#f6f0f0', f.skin, .20)); c.save(); path(white); c.clip();
    fill([[s * .012, .125], [s * .055, .125], [s * .055, .1155], [s * .03, .1195, s * .012, .110]], '#b9b3cf');
    const ix = s * .0325 + (f.look || 0), iy = .1085;
    dot(ix, iy, .0108, .0128, dark(f.eye, .72)); dot(ix, iy - .0004, .0093, .0113, f.eye); dot(ix, iy - .0055, .0066, .0048, pale(f.eye, .42)); dot(ix, iy + .001, .0046, .0060, '#140b18');
    fill([[ix - .012, .124], [ix + .012, .124], [ix + .012, iy + .0065], [ix, iy + .0045, ix - .012, iy + .0065]], '#140b1866'); dot(ix - .0030, iy + .0043, .0026, .0030, '#ffffff'); dot(ix + .0035, iy - .0048, .0013, .0014, '#ffffffcc');
    c.restore();
    const L = f.lash || 1;
    fill([[s * .0140, .1015], [s * .020, lid + .0005, s * .033, lid + .0010 + .0012 * L], [s * .047, lid + .0014 * L, s * (.0520 + .0022 * L), .1135 + (f.slant || 0) + .0022 * L], [s * .047, lid - .0030, s * .034, lid - .0030], [s * .021, lid - .0035, s * .0140, .1015]], ink);
    line([[s * .027, low - .0003], [s * .040, low - .0015, s * .0485, .1075]], mix(f.skin, ink, .72), 2.6);
    line([[s * .021, lid + .0045], [s * .033, lid + .0085, s * .049, lid + .0015]], deep, 2.6);
    // brow
    const y = f.browY || .1375, k = f.tilt || 0, w = f.thick || .0052;
    fill([[s * .0120, y - k - w * .5], [s * .028, y + .0025 + w * .55, s * .0400, y + .0045 + k * .6 + w * .3], [s * .050, y + .003 + k * .4, s * .0560, y - .0045 + k * .2], [s * .046, y + .0005 + k * .5, s * .0385, y + .0010 + k * .5 - w * .2], [s * .026, y - .001 - w * .5, s * .0125, y - k - w * 1.15]], f.brow);
    line([[s * .071, .118], [s * .0735, .10, s * .069, .085]], shade, 3);
  }
  // nose: shaded side, wing and tip
  fill([[.0035, .108], [.0095, .090, .0125, .0745], [.010, .0690, .001, .0690], [.0065, .078, .0035, .108]], shade);
  line([[-.0085, .0745], [-.0105, .0705, -.0065, .0695]], deep, 2.8); line([[-.0035, .0682], [0, .0665, .0040, .0682]], deep, 3.2); line([[.0085, .0745], [.0105, .0705, .0065, .0695]], deep, 2.8);
  fill([[-.0055, .0600], [0, .0570, .0055, .0600], [0, .0630, -.0055, .0600]], mix(f.skin, '#8a2f4a', .18));
  const m = .0465, lip = f.lip || mix(f.skin, '#a03348', .42);
  if (f.mouth == 'grin') {
    const g = [[-.0215, m + .0030], [-.010, m - .0005, 0, m - .0002], [.012, m, .0245, m + .0060], [.017, m - .0125, .001, m - .0140], [-.015, m - .0120, -.0215, m + .0030]];
    fill(g, '#4a1522'); c.save(); path(g); c.clip(); fill([[-.024, m + .008], [.026, m + .008], [.022, m - .0080], [0, m - .0105, -.019, m - .0070]], '#fffaf5'); c.restore();
    line([[-.0235, m + .0045], [-.010, m - .0005, 0, m - .0002], [.012, m, .0265, m + .0080]], ink, 3.6); line([[-.0205, m + .0010], [-.015, m - .0120, .001, m - .0140], [.017, m - .0125, .0235, m + .0045]], deep, 2.6);
  } else {
    const up = f.smile ?? .002, W = f.wide || .0185;
    fill([[-W, m + up], [-.008, m + .0062, -.0025, m + .0058], [0, m + .0048, .0025, m + .0058], [.008, m + .0062, W, m + up * 1.4], [.006, m - .0012, 0, m], [-.006, m - .0012, -W, m + up]], mix(lip, '#3a0f2c', .16));
    fill([[-W * .86, m + up * .5], [-.007, m - .0085, 0, m - .0085], [.007, m - .0085, W * .86, m + up * .7], [.006, m - .0012, 0, m], [-.006, m - .0012, -W * .86, m + up * .5]], lip);
    fill([[-.006, m - .0040], [0, m - .0030, .006, m - .0040], [0, m - .0060, -.006, m - .0040]], pale(lip, .28));
    line([[-W - .001, m + up * 1.3], [-.007, m - .0012, 0, m], [.007, m - .0012, W + .001, m + up * 1.8]], mix(ink, lip, .15), 3.2);
  }
  line([[-.009, m - .0170], [0, m - .0195, .009, m - .0170]], shade, 3);
}
