// The battle backdrop: a dark server room. Console monitors and falling code at the back, a glossy floor in
// front. Each zone tints the screens, so the places still differ.
import { rand, fade, bloom } from './shine.js';

const TINT = { street: '#35e0c8', park: '#5ee08a', water: '#4fc8ff', crossing: '#8fb0ff', depot: '#c08aff' };
const GLYPHS = '01<>[]{}=+*#$%&ABCDEF789:;/|';

// One console: a cabinet, a lit screen with a readout on it, and a sloped desk of keys underneath.
function monitor(c, x, y, w, h, col, seed) {
  c.fillStyle = '#0b1a22'; c.strokeStyle = '#1f4a55'; c.lineWidth = .8;
  c.beginPath(); c.roundRect(x, y, w, h, 2); c.fill(); c.stroke();
  const sx = x + 2, sy = y + 2, sw = w - 4, sh = h - 4;
  c.fillStyle = '#062a30'; c.fillRect(sx, sy, sw, sh);
  c.strokeStyle = col; c.lineWidth = .6;
  const kind = seed % 3;
  fade(c, .75, () => {
    c.beginPath();
    if (kind == 0) for (let i = 1; i < sh / 3; i++) { const yy = sy + i * 3; c.moveTo(sx + 2, yy); c.lineTo(sx + 2 + rand(seed * 17 + i) * (sw - 5), yy); }
    else if (kind == 1) for (let i = 0; i <= sw - 4; i += 1.5) { const yy = sy + sh / 2 + Math.sin(i * .7 + seed) * rand(seed + i * 3) * sh * .4; i ? c.lineTo(sx + 2 + i, yy) : c.moveTo(sx + 2, yy); }
    else {
      const r = Math.min(sw, sh) * .36, mx = sx + sw * .34, my = sy + sh / 2;
      c.arc(mx, my, r, 0, 7); c.moveTo(mx + r * .5, my); c.arc(mx, my, r * .5, 0, 7); c.moveTo(mx, my); c.lineTo(mx + r * .9, my - r * .5);
      for (let i = 0; i < 4; i++) { const yy = sy + 4 + i * 3.4; if (yy > sy + sh - 2) break; c.moveTo(sx + sw * .66, yy); c.lineTo(sx + sw * (.72 + rand(seed + i) * .24), yy); }
    }
    c.stroke();
  });
  // the desk
  c.fillStyle = '#0e222c'; c.strokeStyle = '#1f4a55';
  c.beginPath(); c.moveTo(x + 1, y + h + 1); c.lineTo(x + w - 1, y + h + 1); c.lineTo(x + w + 3, y + h + 7); c.lineTo(x - 3, y + h + 7); c.closePath(); c.fill(); c.stroke();
  for (let i = 0; i < w / 4 - 1; i++) { c.fillStyle = rand(seed * 5 + i) > .8 ? '#ffb52e' : col; fade(c, .6, () => c.fillRect(x + 2 + i * 4, y + h + 3, 2, 1)); }
}

// The parts that never move, painted once for each size.
function still(c, zone, w, h, horizon) {
  const col = TINT[zone] || TINT.street, at = Math.min(.9, horizon / h);
  const base = c.createLinearGradient(0, 0, 0, h); base.addColorStop(0, '#02080d'); base.addColorStop(at, '#06202a'); base.addColorStop(at + .02, '#041219'); base.addColorStop(1, '#02070d');
  c.fillStyle = base; c.fillRect(0, 0, w, h);
  bloom(c, w / 2, horizon, w * .45, '#0b4a55', .7);
  // consoles either side, the outer ones nearer and larger
  const tall = Math.max(13, Math.min(34, horizon - 14)), wide = Math.min(62, w * .17);
  for (const way of [0, 1]) [[0, 1], [1.1, .86], [2.08, .72]].forEach(([from, k], i) => {
    const mw = wide * k, mh = tall * k, x = way ? w - 3 - from * wide - mw : 3 + from * wide;
    if (from && x + mw / 2 > w * .32 && x + mw / 2 < w * .68) return;
    monitor(c, x, horizon - mh - 8 - (1 - k) * 6, mw, mh, col, way * 7 + i + 2);
  });
  // the floor: dark and glossy, the lights smeared down it
  for (let i = 0; i < 22; i++) {
    const x = rand(i + 60) * w, g = c.createLinearGradient(0, horizon, 0, horizon + 26 + rand(i) * 40);
    g.addColorStop(0, col + '40'); g.addColorStop(1, col + '00');
    c.fillStyle = g; c.fillRect(x, horizon, 1 + rand(i + 9) * 5, 66);
  }
  c.strokeStyle = col; c.lineWidth = .5;
  const eye = horizon - 30;
  fade(c, .16, () => {
    c.beginPath();
    for (let i = -18; i <= 18; i++) { const x = w / 2 + i * 16, k = (h - eye) / (horizon - eye); c.moveTo(x, horizon); c.lineTo(w / 2 + i * 16 * k, h); }
    for (let y = horizon + 3, step = 4; y < h; y += step, step *= 1.24) { c.moveTo(0, y); c.lineTo(w, y); }
    c.stroke();
  });
  // the lit rim where the floor starts
  fade(c, .35, () => { c.fillStyle = '#5ff2d8'; c.fillRect(0, horizon - 1.2, w, 2.8); });
  c.fillStyle = '#c8fff4'; c.fillRect(0, horizon, w, .7);
}

// Columns of code, made once and then scrolled. The bright character leads each drop.
let rain;
function columns() {
  return rain || (rain = Array.from({ length: 6 }, (_, n) => {
    const v = document.createElement('canvas'); v.width = 16; v.height = 640;
    const g = v.getContext('2d'); g.font = 'bold 14px ui-monospace, Consolas, monospace'; g.textAlign = 'center';
    for (let i = 0; i < 40; i++) {
      const k = ((i + n * 7) % 14) / 13; // the tail fades up to the head
      if (rand(n * 97 + i) < .12) continue;
      g.fillStyle = k == 1 ? '#e8fff6' : `rgba(94,242,190,${.08 + k * k * .8})`;
      g.fillText(GLYPHS[Math.floor(rand(n * 53 + i * 11) * GLYPHS.length)], 8, i * 16 + 13);
    }
    return v;
  }));
}

let cache;
// Paints the backdrop for `zone`, the floor beginning at `horizon`. t moves the code and the lights.
export function stage(c, zone, w, h, horizon, t) {
  const k = c.getTransform().a || 1, key = `${zone}:${w}x${h}x${horizon}x${k}`;
  if (cache?.key != key) {
    const v = document.createElement('canvas'); v.width = Math.ceil(w * k); v.height = Math.ceil(h * k);
    const g = v.getContext('2d'); g.scale(k, k); still(g, zone, w, h, horizon);
    cache = { key, v };
  }
  c.drawImage(cache.v, 0, 0, cache.v.width / k, cache.v.height / k);
  const strips = columns(), n = Math.ceil(w / 7), tall = 180; // 40 characters, 4.5 units each
  c.save(); c.beginPath(); c.rect(0, 0, w, horizon - 1); c.clip();
  for (let i = 0; i < n; i++) {
    const x = i * 7 + rand(i) * 3, mid = Math.abs(x / w - .5) < .2;
    const y = (rand(i + 31) * tall + t * (9 + rand(i + 4) * 18)) % tall, im = strips[i % strips.length];
    fade(c, mid ? .75 : .28, () => { c.drawImage(im, x, y - tall, 4.5, tall); c.drawImage(im, x, y, 4.5, tall); });
  }
  c.restore();
  for (const way of [1, -1]) bloom(c, w / 2 - way * w / 2 + way * (t * 40 % (w / 2)), horizon, 9, '#5ff2d8', .8);
}
