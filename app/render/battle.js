// The battle stage, laid out on a small grid of units. Board rows run left to right (yours are the left three),
// board lanes top to bottom. No game rules here: it only shows the state it is given.
import { LANES } from '../../core/battle.js';
import { low, CR } from '../../core/content.js';
import { spr, botKey, TALL } from './art.js';
import { paintedBot } from './bot.js';
import { SLOTS, STOCK } from '../../core/parts.js';
import { chipEffect } from './effects.js';
import { stage } from './stages.js';
import { text, textWidth } from './font.js';
import { rand, fade, bloom, needle, halo, twinkle } from './shine.js';

const TH = 26, GAP = 8, NARROW = 330, INK = '#14081c';
const box = (c, col, x, y, w, h) => { c.fillStyle = col; c.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h)); };
const some = (a, b) => { let n = Math.imul(a * 374761 + b * 668265 + 7, 1274126177); n ^= n >>> 15; n = Math.imul(n, -2048144777); return ((n ^ (n >>> 13)) >>> 0) / 4294967296; };

// ---------- The board, in perspective: the far lane is narrower and shallower than the near one.
const wide = v => .87 + .068 * v;                    // width of a tile at depth v (0 the back edge, LANES the front)
const depth = v => TH * (v * .86 + v * v * .0467);   // and how far down the board that is
const side = r => GAP * Math.max(-1, Math.min(1, (2.5 - r) * 2)); // the two halves stand apart
function quad(c, board, l, r, inset) {
  const { cx, gy, tw } = board, dx = side(r), at = (e, v, sx, sy) => [cx + dx + (3 - e) * tw * wide(v) + sx, gy + depth(v) + sy];
  const pts = [at(r + 1, l, inset, inset * .7), at(r, l, -inset, inset * .7), at(r, l + 1, -inset, -inset * .7), at(r + 1, l + 1, inset, -inset * .7)];
  c.beginPath();
  pts.forEach((p, i) => { const q = pts[(i + 3) % 4], n = pts[(i + 1) % 4], to = (a, k) => [p[0] + (a[0] - p[0]) * k, p[1] + (a[1] - p[1]) * k];
    const [ax, ay] = to(q, .12), [bx, by] = to(n, .09); i ? c.lineTo(ax, ay) : c.moveTo(ax, ay); c.quadraticCurveTo(p[0], p[1], bx, by); });
  c.closePath();
  return pts;
}
function brackets(c, pts, col, wideness) {
  c.strokeStyle = col; c.lineWidth = wideness; c.lineCap = 'round'; c.beginPath();
  pts.forEach((p, i) => {
    const q = pts[(i + 3) % 4], n = pts[(i + 1) % 4];
    c.moveTo(p[0] + (q[0] - p[0]) * .3, p[1] + (q[1] - p[1]) * .3); c.lineTo(p[0] + (q[0] - p[0]) * .08, p[1] + (q[1] - p[1]) * .08);
    c.moveTo(p[0] + (n[0] - p[0]) * .06, p[1] + (n[1] - p[1]) * .06); c.lineTo(p[0] + (n[0] - p[0]) * .22, p[1] + (n[1] - p[1]) * .22);
  });
  c.stroke();
}
function panel(c, board, l, r, mine) {
  const col = mine ? '#38e1ff' : '#ff7a3c';
  const pts = quad(c, board, l, r, 1.6);
  const g = c.createLinearGradient(0, pts[0][1], 0, pts[3][1]);
  g.addColorStop(0, mine ? '#0c4a6266' : '#5a1f1a66'); g.addColorStop(1, mine ? '#12809e99' : '#9a3a1c99');
  c.fillStyle = g; c.fill();
  c.strokeStyle = col + '30'; c.lineWidth = 3.4; c.stroke();
  c.strokeStyle = col; c.lineWidth = .7; c.stroke();
  brackets(c, quad(c, board, l, r, 4), col, 1.3);
}
// The eighteen tiles never move, so they are painted once for each size and then copied.
let tiles;
function floor(c, board, w, h) {
  const k = c.getTransform().a || 1, key = [w, h, board.gy, board.tw, k].join();
  if (tiles?.key != key) {
    const v = document.createElement('canvas'); v.width = Math.ceil(w * k); v.height = Math.ceil(h * k);
    const g = v.getContext('2d'); g.scale(k, k);
    for (let l = 0; l < LANES; l++) for (let r = 0; r < 6; r++) panel(g, board, l, r, r >= 3);
    tiles = { key, v };
  }
  c.drawImage(tiles.v, 0, 0, tiles.v.width / k, tiles.v.height / k);
}
const glow = (c, board, l, r, col, a, n = 2) => { if (a <= 0) return; fade(c, a, () => { quad(c, board, l, r, n + 1); c.fillStyle = col; c.fill(); }); };
// A chevron pointing the way you can step.
function chevron(c, x, y, dx, dy) {
  c.strokeStyle = '#8ffaf2'; c.lineWidth = 1.6; c.lineCap = c.lineJoin = 'round';
  for (const off of [0, 3.2]) { const px = x + dx * off, py = y + dy * off; fade(c, off ? .45 : .95, () => { c.beginPath(); c.moveTo(px - dy * 4 - dx * 2.5, py + dx * 3 - dy * 2.5); c.lineTo(px, py); c.lineTo(px + dy * 4 - dx * 2.5, py - dx * 3 - dy * 2.5); c.stroke(); }); }
}

// ---------- Effects
function orb(c, x, y, way, t) {
  for (let i = 5; i; i--) box(c, i > 2 ? '#e8503a' : '#ffb52e', x + way * i * 4 - 1, y - (i > 3 ? 0 : 1), 3, i > 3 ? 1 : 3);
  const r = Math.floor(t * 20) % 2 ? 4 : 3;
  box(c, INK, x - r - 1, y - r, 2 * r + 2, 2 * r); box(c, '#ffd23f', x - r, y - r + 1, 2 * r, 2 * r - 2); box(c, '#ffd23f', x - r + 1, y - r, 2 * r - 2, 2 * r); box(c, '#fff', x - 2, y - 2, 3, 3);
}
// A hit: a flash, a ring and spikes of light thrown off the point of impact.
function star(c, x, y, k) {
  const out = 1 - (1 - k) * (1 - k), left = 1 - k;
  bloom(c, x, y, 10 + out * 16, '#ffb52e', left);
  fade(c, left, () => halo(c, x, y, 4 + out * 17, 4 + out * 17, '#fff', 2.5 * left));
  for (let i = 0; i < 7; i++) {
    const a = i * Math.PI * 2 / 7 + rand(i) * .7, far = (12 + rand(i + 9) * 14) * (.4 + out);
    fade(c, left * 1.6, () => { needle(c, x, y, a, far * out * .7, far, 4 * left, '#ffd23f'); needle(c, x, y, a, far * out * .8, far * .9, 1.8 * left, '#fff'); });
  }
  if (k < .35) twinkle(c, x, y, 11 * (1 - k), '#fff');
}
// Something bursts: a flash and shock ring, rolling smoke, and plates of it flying off.
function boom(c, x, y, t) {
  const k = t / .5;
  if (k < .5) { bloom(c, x, y, 34, '#fff1b8', 1 - k * 2); fade(c, 1 - k * 2, () => halo(c, x, y + 8, 8 + k * 62, 4 + k * 26, '#fff', 3)); }
  for (let i = 0; i < 7; i++) {
    const q = t * 2.2 - i * .09; if (q < 0 || q > 1) continue;
    const bx = x + (rand(i + 3) - .5) * 28, by = y + (rand(i + 20) - .6) * 22 - q * 8, r = 3 + q * 9;
    fade(c, (1 - q) * 1.4, () => {
      for (const [dx, dy, size, col] of [[0, 0, 1, '#33121f'], [-1, -1, .82, q < .35 ? '#e8503a' : '#7c5c78'], [-2, -2, .5, q < .35 ? '#ffd23f' : '#b79ab0']]) {
        c.fillStyle = col; c.beginPath(); c.arc(bx + dx, by + dy, r * size, 0, Math.PI * 2); c.fill();
      }
    });
    if (q < .3) bloom(c, bx, by, r * 2.4, '#ffb52e', 1 - q / .3);
  }
  for (let i = 0; i < 10; i++) {
    const q = Math.min(1, t * 1.7); if (q >= 1) break;
    const a = rand(i + 41) * Math.PI * 2, far = (16 + rand(i + 60) * 26) * q;
    c.save(); c.translate(x + Math.cos(a) * far, y + Math.sin(a) * far * .7 + q * q * 24); c.rotate(q * (rand(i + 7) - .5) * 14);
    fade(c, (1 - q) * 2, () => { const z = 1.5 + rand(i + 2) * 2; c.fillStyle = INK; c.beginPath(); c.moveTo(-z - 1, z); c.lineTo(0, -z - 2); c.lineTo(z + 2, z - 1); c.fill(); c.fillStyle = i % 3 ? '#cfd8e3' : '#ffd23f'; c.beginPath(); c.moveTo(-z + .5, z - 1); c.lineTo(0, -z); c.lineTo(z, z - 1.5); c.fill(); });
    c.restore();
  }
}
// Sprites are drawn in from the feet up as the battle opens.
function appear(c, t, x, y, draw) {
  const k = (t - .15) / .55;
  if (k >= 1) return draw();
  if (k <= 0) return;
  c.save(); c.beginPath(); c.rect(x - 45, y + 8 - 72 * k, 90, 72 * k); c.clip(); draw(); c.restore();
  box(c, '#8fd3d6', x - 22, y + 8 - 72 * k, 44, 2);
}
function glint(c, x, y, t) {
  const n = 3 + Math.floor(t * 16) % 3;
  box(c, INK, x - n - 1, y - 2, 2 * n + 3, 4); box(c, INK, x - 2, y - n - 1, 4, 2 * n + 3);
  box(c, '#ffd23f', x - n, y - 1, 2 * n + 1, 2); box(c, '#ffd23f', x - 1, y - n, 2, 2 * n + 1); box(c, '#fff', x - 1, y - 1, 3, 3);
}
// A debugged Hexling breaks into strips that slide apart and lets its data go. A tamed one is drawn down into a chip.
function defeat(c, f, x, y, calm) {
  const size = f.die == 'tramipede' ? 54 : 44, k = f.t / .9, mid = y - 24;
  if (f.caught) {
    const s = Math.max(0, 1 - k * 1.6), up = mid - Math.max(0, k - .62) * 20;
    if (!calm) {
      const beam = Math.sin(Math.min(1, k) * Math.PI);
      c.save(); c.globalCompositeOperation = 'lighter';
      const g = c.createLinearGradient(x - 18, 0, x + 18, 0); g.addColorStop(0, '#8fd3d600'); g.addColorStop(.5, '#8fd3d6'); g.addColorStop(1, '#8fd3d600');
      fade(c, beam * .8, () => { c.fillStyle = g; c.fillRect(x - 18, 0, 36, y + 4); }); c.restore();
      // rings closing on it, then light spiralling in
      for (let i = 0; i < 3; i++) { const q = k * 2.4 - i * .28; if (q > 0 && q < 1) fade(c, q * 1.5, () => halo(c, x, mid, 42 * (1 - q) + 6, 22 * (1 - q) + 3, '#8ffaf2', 1.8)); }
      for (let i = 0; i < 12; i++) { const q = k * 1.7 - rand(i) * .5; if (q <= 0 || q >= 1) continue; const a = i * 2.4 + q * 5, far = 34 * (1 - q); twinkle(c, x + Math.cos(a) * far, mid + Math.sin(a) * far * .7, 2 + 2 * (1 - q), i % 2 ? '#fff' : '#ffd23f'); }
    }
    if (s > 0) spr(c, f.die, x, y - (1 - s) * 20, size * s, { px: size, white: calm ? 0 : Math.floor(f.t * 20) % 2 });
    else {
      if (!calm) { bloom(c, x, up, 30 * Math.max(.4, 1.5 - k), '#ffd23f', 1); for (let i = 0; i < 8; i++) needle(c, x, up, i * Math.PI / 4 + f.t * 2, 12, 24 + (i % 2) * 7, 3, '#fff1b8'); }
      box(c, INK, x - 9, up - 11, 18, 23); box(c, '#ffd23f', x - 8, up - 10, 16, 21); box(c, '#2c4a63', x - 6, up - 8, 12, 12); spr(c, f.die, x, up + 3, 11, { px: 14, flat: 1 });
      if (!calm && k < .85) twinkle(c, x + 7, up - 9, 6 * Math.sin((k - .62) / .23 * Math.PI), '#fff');
    }
    text(c, 'CAUGHT!', x, Math.max(36, mid - 30), { col: '#8ffaf2', align: 'center' });
    return;
  }
  if (calm) return;
  for (let i = 0; i < 9; i++) {
    const top = y + 8 - (i + 1) * 8, slide = (i % 2 ? 1 : -1) * k * k * 44;
    c.save(); c.beginPath(); c.rect(x + slide - 45, top, 90, Math.max(1, 8 * (1 - k))); c.clip();
    spr(c, f.die, x + slide, y, size, { px: size, white: Math.floor(f.t * 24) % 2, pose: 'wind', flat: 1 }); c.restore();
  }
  bloom(c, x, mid, 30, '#8effa0', (1 - k) * .8);
  for (let i = 0; i < 16; i++) {
    const q = k * 1.2 - rand(i + 80) * .3; if (q <= 0 || q >= 1) continue;
    const px = x + (rand(i + 11) - .5) * 40, py = y - rand(i + 31) * 36 - q * q * 60;
    fade(c, 1 - q, () => { box(c, i % 3 ? '#8effa0' : '#fff', px, py, 2, 2 + q * 5); });
  }
}
// ---------- Top bar: you on the left, chip energy in the middle, the Hexling on the right.
const slant = (c, x, y, w, h, way) => { c.beginPath(); c.moveTo(x, y); c.lineTo(x + w * way, y); c.lineTo(x + (w - h) * way, y + h); c.lineTo(x, y + h); c.closePath(); };
function gauge(c, x, y, w, h, k, way, from, to) {
  slant(c, x, y, w, h, way); c.fillStyle = '#0a1424e6'; c.fill();
  if (k > 0) { const g = c.createLinearGradient(x, 0, x + w * way, 0); g.addColorStop(0, from); g.addColorStop(1, to); slant(c, x, y, Math.max(h, w * Math.min(1, k)), h, way); c.fillStyle = g; c.fill(); c.fillStyle = '#ffffff55'; c.fillRect(way > 0 ? x : x - Math.max(h, w * k) + h, y + .6, Math.max(0, w * Math.min(1, k) - h), h * .25); }
  slant(c, x, y, w, h, way); c.strokeStyle = from; c.lineWidth = .7; c.stroke();
}
const PORTRAIT = { driftshell: [17, -3], voltpug: [34, 9], glitchsprout: [30, 4], sonarfinch: [36, 11] };
// A head and shoulders in a lit frame.
function portrait(c, x, y, key, col, flip) {
  const box = () => { c.beginPath(); c.roundRect(x, y, 25, 25, 3); };
  box(); c.fillStyle = '#0b1c30'; c.fill();
  c.save(); box(); c.clip(); bloom(c, x + 12.5, y + 16, 17, col, .5);
  // the frame shows the top of the figure: how tall to draw it, and how far below the frame its feet fall
  // Hexlings are sized by their painted height; low wide ones are shown whole instead
  const [high, drop] = PORTRAIT[key] || [42, 17];
  const [tall, feet] = key.startsWith('wren') ? [80, 66] : key.startsWith('bot') ? [66, 45] : [high * 100 / (TALL[key] || 100), drop];
  spr(c, key, x + 12.5, y + 25 + feet, tall, { px: tall, flat: 1, flip });
  c.restore();
  box(); c.strokeStyle = col + '44'; c.lineWidth = 3; c.stroke(); c.strokeStyle = col; c.lineWidth = 1; c.stroke();
}
function hud(c, B, w, calm) {
  const p = B.p, flank = Math.min(128, Math.round(w * .31)), bar = flank - 31;
  const shade = c.createLinearGradient(0, 0, 0, 36); shade.addColorStop(0, '#050b18e6'); shade.addColorStop(1, '#050b1800');
  c.fillStyle = shade; c.fillRect(0, 0, w, 36);
  // you
  const low_ = p.hp / p.max <= .3;
  portrait(c, 3, 3, 'wren', '#38e1ff', false);
  text(c, `HP ${Math.max(0, Math.ceil(p.hp))} / ${p.max}`, 31, 4, { col: low_ ? '#ff8a72' : '#fff', k: .78 });
  gauge(c, 30, 13, bar, 6, p.hp / p.max, 1, low_ ? '#ff5a4a' : '#38b6ff', low_ ? '#ffb52e' : '#5ff2d8');
  if (p.bot) SLOTS.forEach((k, i) => {
    const part = p.bot[k], left = part.armor / part.max, each = (bar - 6) / 4, x = 30 + i * each;
    c.fillStyle = '#0a1424e6'; c.fillRect(x, 21, each - 1.5, 2.6);
    c.fillStyle = left > .5 ? '#ffd23f' : '#ff7a3c'; c.fillRect(x, 21, (each - 1.5) * left, 2.6);
    text(c, ['HD', 'RA', 'LA', 'LG'][i], x + (each - 1.5) / 2, 25, { col: left ? '#9fc4d8' : '#ff5a4a', k: .5, align: 'center' });
  });
  // the Hexlings still standing; the first gets the portrait
  B.en.forEach((e, i) => {
    const name = e.k ? CR[e.k]?.n || e.k : 'rival';
    if (!i) portrait(c, w - 28, 3, e.k || botKey(STOCK), '#ff7a3c', !e.k);
    const y = i ? 19 + i * 9 : 4, small = w < NARROW ? .8 : 1;
    text(c, `${name}: ${Math.max(0, Math.ceil(e.hp))} / ${e.max}`, w - 31, y, { col: '#fff', k: (i ? .6 : .78) * small, align: 'right' });
    if (!i) gauge(c, w - 30, 13, bar, 6, e.hp / e.max, -1, '#ff4a62', '#ff9a4c');
  });
  // chip energy
  // on a narrow screen it goes under the two portraits instead of between them
  const drop = w < NARROW && c.canvas.height / c.getTransform().d >= 150 ? 28 : 0;
  const mid = w / 2, len = drop ? 130 : Math.max(48, Math.min(150, w - 2 * flank - 14)), x = mid - len / 2, full = p.ch >= 6;
  c.save(); c.translate(0, drop);
  text(c, 'CHIP ENERGY', mid, 3, { col: full ? '#fff' : '#7fe6ff', k: .72, align: 'center' });
  c.beginPath(); c.roundRect(x - 2, 11, len + 4, 11, 3); c.fillStyle = '#081a2ee6'; c.fill(); c.strokeStyle = '#38e1ff'; c.lineWidth = .9; c.stroke();
  const seg = len / 6;
  for (let i = 0; i < 6; i++) {
    const k = Math.max(0, Math.min(1, p.ch - i)), sx = x + i * seg;
    c.fillStyle = '#16304a'; c.fillRect(sx + .5, 13, seg - 1, 7);
    if (k <= 0) continue;
    c.fillStyle = full && !calm && Math.floor(B.t * 6) % 2 ? '#d8fbff' : k < 1 ? '#2a7d9e' : '#4fdcf5';
    c.fillRect(sx + .5, 13, (seg - 1) * k, 7);
    c.save(); c.beginPath(); c.rect(sx + .5, 13, (seg - 1) * k, 7); c.clip(); c.strokeStyle = '#ffffff55'; c.lineWidth = 1.4; c.beginPath();
    for (let s0 = -8; s0 < seg + 8; s0 += 4) { c.moveTo(sx + s0, 20); c.lineTo(sx + s0 + 5, 13); }
    c.stroke(); c.restore();
  }
  if (!calm && p.ch > 0 && !full) bloom(c, x + len * p.ch / 6, 16.5, 7, '#8ffaf2', .9);
  text(c, full ? 'FULL' : String(Math.floor(p.ch)), mid, 24, { col: full ? '#ffd23f' : '#7fe6ff', k: .7, align: 'center' });
  c.restore();
}
const hpNumber = (c, hp, x, y, danger) => text(c, Math.max(0, Math.ceil(hp)), x, y, { col: danger ? '#ffd23f' : '#fff', align: 'center', k: .85 });

export function paintBattle(c, B, w, h, { calm, ahead }) {
  const tw = Math.min(42, (w - 2 * GAP - 6) / 6.45), cx = w / 2;
  const gy = h - TH * LANES - Math.max(5, Math.min(Math.round(h * .2), (h - TH * LANES - 50) / 2 | 0));
  const board = { cx, gy, tw };
  const X = (r, l) => cx + side(r) + (2.5 - r) * tw * wide(l + .5), Y = l => gy + depth(l + .62), now = calm ? 0 : B.t;
  stage(c, B.zone, w, h, Math.round(gy - 13), now);
  c.save();
  if (B.sh > 0 && !calm) c.translate(Math.round(Math.random() * 4 - 2), Math.round(Math.random() * 4 - 2));
  floor(c, board, w, h);
  brackets(c, quad(c, board, B.p.c, B.p.r, 4), '#fff', 1.3);
  // your own panel and where you can step from it, then warnings (blinking faster as they run out), then beams
  glow(c, board, B.p.c, B.p.r, '#8ffaf2', .38);
  if (!B.over) for (const [dl, dr] of [[0, 1], [0, -1], [-1, 0], [1, 0]]) {
    const l = B.p.c + dl, r = B.p.r + dr;
    if (l < 0 || l >= LANES || r < 3 || r > 5) continue;
    chevron(c, X(B.p.r + dr * .52, B.p.c + dl * .5), gy + depth(B.p.c + .5 + dl * .52), -dr, dl);
  }
  // a target ring under each Hexling
  for (const e of B.en) { const x = X(e.y, e.x), y = Y(e.x) - 2; bloom(c, x, y, 20, '#ff7a3c', .55); halo(c, x, y, 15, 5.5, '#ff9a5c', 1.1); halo(c, x, y, 10, 3.6, '#ffc08a', .6); }
  for (const t of B.tel) {
    const k = 1 - t.t / t.m, on = Math.floor(k * k * 14) % 2 == 0;
    for (const [l, r] of t.cells) { glow(c, board, l, r, on ? '#ffd23f' : '#ff2e4a', .45 + k * .4, 2); glow(c, board, l, r, '#ff2e4a', k, 3 + (1 - k) * 8); }
  }
  for (const f of B.fx) if (f.cells) for (const [l, r] of f.cells) { glow(c, board, l, r, f.col, 1 - f.t / .28, 1); glow(c, board, l, r, '#fff', (1 - f.t / .28) * .7, 6); }

  const foes = B.en.map(e => ({ z: e.x, f() {
    const x = X(e.y, e.x), y = Y(e.x), rival = !e.k, big = e.k == 'tramipede', size = (big ? 70 : 58) * wide(e.x + .5) * Math.min(1, h / 152);
    // the pose follows the rules' own countdown to the next attack
    const m = e.anim || (e.anim = { at: e.at, hit: -9 });
    if (e.at > m.at + .2) m.hit = B.t;
    m.at = e.at;
    const wind = !rival && e.st <= 0 && e.at < .5, lunge = B.t - m.hit < .28;
    const since = B.t - m.hit, idle = Math.floor(B.t * 7 + e.max) % 4;
    const pose = lunge ? (since < .07 ? 'strike*1.2' : since < .19 ? 'strike' : 'strike*.5') : wind ? (e.at > .36 ? 'wind*.5' : 'wind') : !calm && !rival && e.st <= 0 ? ['', 'b*.5', 'b', 'b*.5'][idle] : '';
    const shake = wind && !calm ? Math.floor(B.t * 30) % 2 * 2 - 1 : 0, reach = lunge ? Math.round(8 * (1 - (B.t - m.hit) / .28)) : 0;
    appear(c, B.t, x, y, () => spr(c, rival ? botKey(STOCK) : e.k, x + shake - reach + (e.fl > 0 ? 3 : 0), y, size, { px: size, white: e.fl > 0, pose: rival ? '' : pose, flip: rival }));
    if (wind) glint(c, x - size * .3, y - size * .95, B.t);
    hpNumber(c, e.hp, x, y - 2, rival ? e.hp / e.max < .3 : low(e));
    if (!rival && (e.st > 0 || low(e))) for (let i = 0; i < 3; i++) { const a = B.t * 5 + i * 2.1; box(c, '#ffd23f', x + Math.cos(a) * 10, y - size * 1.1 + Math.sin(a) * 3, 3, 3); }
  } }));
  const blocks = B.blk.map(b => ({ z: b.c - .1, f() { b.born ??= B.t; spr(c, 'bollard', X(2.55, b.c), Y(b.c) - (calm ? 0 : Math.max(0, .18 - (B.t - b.born)) * 300), 26, { px: 26 }); } }));
  const bot = B.p.bot, fitted = bot ? Object.fromEntries(SLOTS.map(k => [k, bot[k].set])) : STOCK;
  const broken = bot ? SLOTS.filter(k => !bot[k].armor) : [];
  const you = { z: B.p.x, f() {
    const x = X(B.p.y, B.p.x), y = Y(B.p.x), tall = 52 * wide(B.p.x + .5), moving = Math.abs(B.p.x - B.p.c) + Math.abs(B.p.y - B.p.r) > .12;
    const casting = B.cast > 0, hurt = B.p.fl > 0 || B.lost, won = B.over && !B.lost;
    const frame = won ? 'win' : casting && !hurt ? (B.skill > 0 ? 'skill' : 'cast') : '';
    const pose = hurt ? 'hurt' : !calm && !casting ? ['', 'b*.5', 'b', 'b*.5'][Math.floor(B.t * 5) % 4] : '';
    const key = botKey(fitted, broken, frame);
    if (moving && !calm) { c.globalAlpha = .35; spr(c, key, x + (B.p.y - B.p.r) * 16, y - (B.p.x - B.p.c) * 10, tall, { px: tall, flat: 1 }); c.globalAlpha = 1; }
    if (B.p.inv > 0 && B.p.fl <= 0 && Math.floor(B.t * 16) % 2) c.globalAlpha = .4;
    appear(c, B.t, x, y, () => spr(c, key, x - (casting && B.cast > .12 ? 2 : 0) - (hurt ? 3 : 0), y, tall, { px: tall, white: B.p.fl > .08, pose }));
    if (casting && B.cast > .09 && !hurt && !won) {
      // the painted arm is raised higher than the drawn one
      const [mx, my] = paintedBot(fitted, broken, frame) ? [30, -43] : [27, -26];
      bloom(c, x + mx, y + my, 13, '#ffd23f', .9); glint(c, x + mx - 3, y + my, B.t); box(c, '#fff', x + mx + 2, y + my - 1, 7, 2); }
    c.globalAlpha = 1;
  } };
  const shots = B.pr.map(q => { const lane = q.c, row = q.y + q.v * ahead; return { z: lane + .1, f() {
    const x = Math.round(X(row, lane)), y = Math.round(Y(lane) - 15);
    if (!calm) bloom(c, x, y, 11, '#ffb52e', .55);
    if (q.k == 'ball') orb(c, x, y, Math.sign(q.v) || 1, B.t);
    else if (q.k == 'letter') { box(c, INK, x - 7, y - 5, 14, 10); box(c, '#fff', x - 6, y - 4, 12, 8); for (let i = 0; i < 6; i++) { box(c, INK, x - 6 + i, y - 4 + i * .7, 1, 1); box(c, INK, x + 5 - i, y - 4 + i * .7, 1, 1); } }
    else spr(c, q.k, x, y + 7, 22, { px: 22, flat: 1 });
  } }; });
  for (const o of [...foes, ...blocks, you, ...shots].sort((a, b) => a.z - b.z)) o.f();

  const spot = ([l, r]) => ({ x: X(r, l), y: Y(l) });
  for (const f of B.fx) {
    if (f.use) chipEffect(c, f.use, Math.min(1, f.t / .8), { w, h, top: gy, bottom: gy + LANES * TH, me: spot([f.l, f.r]), cells: (f.at || []).map(spot), laneY: l => Y(l) });
    else if (f.die) defeat(c, f, X(f.y, f.x), Y(f.x), calm);
    else if (f.spark && !calm) star(c, X(f.y, f.x), Y(f.x) - 16, f.t / .2);
    else if (f.boom && !calm) boom(c, X(f.y, f.x), Y(f.x) - 14, f.t);
    else if (f.bit && !calm) {
      const k = f.t / .8, x = X(f.y, f.x) + Math.cos(f.a) * f.v * tw * k, y = Y(f.x) - 14 + Math.sin(f.a) * f.v * 20 * k - Math.sin(k * Math.PI) * 14, z = k < .6 ? 4 : 2;
      box(c, INK, x - z / 2 - 1, y - z / 2 - 1, z + 2, z + 2); box(c, f.col, x - z / 2, y - z / 2, z, z);
    } else if (f.s !== undefined && (f.t < .5 || Math.floor(f.t * 20) % 2)) text(c, f.s, X(f.y, f.x), Y(f.x) - 34 - f.t * 18, { col: f.c, align: 'center' });
  }
  c.restore();
  if (B.p.fl > 0 && !calm) {
    const g = c.createRadialGradient(w / 2, h / 2, h * .35, w / 2, h / 2, w * .62); g.addColorStop(0, '#ff3b3000'); g.addColorStop(1, '#ff3b30');
    fade(c, B.p.fl / .15 * .7, () => { c.fillStyle = g; c.fillRect(0, 0, w, h); });
  }
  hud(c, B, w, calm);

  // ---------- Banners
  const chip = B.fx.findLast(f => f.name);
  if (chip) {
    const n = textWidth(chip.name.replace('’', "'")), slide = Math.min(1, chip.t * 8);
    const wideness = (n + 18) * slide;
    c.beginPath(); c.roundRect(cx - wideness / 2, w < NARROW ? 62 : 33, wideness, 13, 3); c.fillStyle = '#081a2ee6'; c.fill(); c.strokeStyle = '#38e1ff'; c.lineWidth = .8; c.stroke();
    if (slide == 1) text(c, chip.name, cx, w < NARROW ? 65 : 36, { align: 'center' });
  }
  if (B.t < .9) {
    const k = Math.min(1, B.t * 7), tall = Math.round(19 * k), mid = gy + TH * 1.5 - 6;
    box(c, '#14081cd0', 0, mid - tall / 2, w, tall); box(c, '#ffd23f', 0, mid - tall / 2, w, 1); box(c, '#ffd23f', 0, mid + tall / 2, w, 1);
    if (!calm) {
      const left = 1 - B.t / .9;
      for (let i = 0; i < 26; i++) { const a = i * Math.PI * 2 / 26 + rand(i) * .2, far = w * .75; fade(c, left, () => needle(c, w / 2, mid, a, far * (.25 + rand(i + 50) * .2 + B.t * .6), far, 2 + rand(i + 90) * 5, i % 3 ? '#fff' : '#8ffaf2')); }
      if (B.t < .2) fade(c, 1 - B.t * 5, () => box(c, '#fff', 0, 0, w, h));
    }
    if (k == 1) text(c, 'JACK IN!', w / 2, mid - 6, { k: 2, col: '#ffd23f', align: 'center' });
  }
  if (B.over) {
    B.overAt ??= B.t;
    const k = Math.min(1, (B.t - B.overAt) * 4), word = B.lost ? 'SIGNAL LOST' : 'DEBUGGED!', mid = gy - 14;
    if (typeof document != 'undefined') document.getElementById('res')?.classList.toggle('won', !B.lost);
    if (!calm && !B.lost) {
      const age = B.t - B.overAt;
      c.save(); c.globalCompositeOperation = 'lighter';
      fade(c, Math.min(.35, age), () => { for (let i = 0; i < 14; i++) needle(c, w / 2, mid, i * Math.PI / 7 + age * .5, 10, w * .55, 22, '#8a6a20'); });
      c.restore();
    }
    box(c, '#14081cd0', 0, mid - 12 * k, w, 24 * k); box(c, B.lost ? '#ff5a4a' : '#8effa0', 0, mid - 12 * k, w, 1); box(c, B.lost ? '#ff5a4a' : '#8effa0', 0, mid + 12 * k, w, 1);
    if (k == 1) text(c, word, w / 2, mid - 6, { k: 2, col: B.lost ? '#ff8a72' : '#8effa0', align: 'center' });
    if (!calm && !B.lost) for (let i = 0; i < 46; i++) {
      const q = (B.t - B.overAt) * (.35 + rand(i + 5) * .4) - rand(i) * .25; if (q <= 0 || q >= 1) continue;
      const px = rand(i + 100) * w + Math.sin(q * 9 + i) * 6, py = q * (h + 20) - 10;
      c.save(); c.translate(px, py); c.rotate(q * 12 + i); box(c, ['#ffd23f', '#8effa0', '#8ffaf2', '#ff8fb0', '#fff'][i % 5], -2, -1, 4, 2 + Math.abs(Math.sin(q * 14 + i)) * 2); c.restore();
      if (i % 6 == 0) twinkle(c, rand(i + 7) * w, rand(i + 8) * gy, 5 * Math.max(0, Math.sin((B.t - B.overAt) * 5 + i)), '#fff');
    }
  }
}
