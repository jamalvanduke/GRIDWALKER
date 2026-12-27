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

const GAP = 8, NARROW = 330, BAR = 27, INK = '#14081c';
let TH = 26; // depth of a tile; less on a short screen, so the chip bar fits under the board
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
  const col = mine ? '#4ff5dc' : '#3fb8e8';
  const pts = quad(c, board, l, r, 1.3);
  const g = c.createLinearGradient(0, pts[0][1], 0, pts[3][1]);
  g.addColorStop(0, mine ? '#05222acc' : '#061a30cc'); g.addColorStop(1, mine ? '#0c4a4ecc' : '#0d3658cc');
  c.fillStyle = g; c.fill();
  // the shine on the glass
  c.save(); c.clip(); c.fillStyle = '#bffff014'; c.beginPath();
  c.moveTo(pts[0][0] + 6, pts[0][1]); c.lineTo(pts[0][0] + 17, pts[0][1]); c.lineTo(pts[3][0] + 7, pts[3][1]); c.lineTo(pts[3][0] - 4, pts[3][1]); c.fill(); c.restore();
  quad(c, board, l, r, 1.3);
  c.strokeStyle = col + '2e'; c.lineWidth = 3.6; c.stroke();
  c.strokeStyle = col; c.lineWidth = .8; c.stroke();
  brackets(c, quad(c, board, l, r, 3.6), col + '70', .9);
}
// The raised edge the board sits on.
function plinth(c, board) {
  const { cx, gy, tw } = board, far = 3 * tw * wide(0) + GAP + 4, near = 3 * tw * wide(LANES) + GAP + 5, y0 = gy - 3, y1 = gy + depth(LANES) + 3;
  c.beginPath(); c.moveTo(cx - far, y0); c.lineTo(cx + far, y0); c.lineTo(cx + near, y1); c.lineTo(cx - near, y1); c.closePath();
  c.fillStyle = '#02090ee6'; c.fill(); c.strokeStyle = '#4ff5dc30'; c.lineWidth = 4; c.stroke(); c.strokeStyle = '#4ff5dc'; c.lineWidth = .9; c.stroke();
}
// An attack that is coming: red, striped on the slant, pulsing faster as it lands.
function danger(c, board, l, r, k, on) {
  const pts = quad(c, board, l, r, 1.6), x0 = pts[3][0] - 6, x1 = pts[0][0] + 6, y0 = pts[0][1], y1 = pts[3][1];
  c.save();
  c.fillStyle = on ? '#ff2b3ccc' : '#b0101f99'; c.fill(); c.clip();
  c.strokeStyle = on ? '#ffd0c8' : '#ff6a62'; c.lineWidth = 2.6; c.beginPath();
  for (let x = Math.min(x0, x1) - (y1 - y0); x < Math.max(x0, x1) + 4; x += 7) { c.moveTo(x, y1 + 1); c.lineTo(x + (y1 - y0) + 2, y0 - 1); }
  fade(c, .35 + k * .5, () => c.stroke()); c.restore();
  quad(c, board, l, r, 1.6);
  c.strokeStyle = '#ff3b4a55'; c.lineWidth = 3 + k * 3; c.stroke(); c.strokeStyle = on ? '#fff' : '#ff6a62'; c.lineWidth = .9; c.stroke();
}
// The eighteen tiles never move, so they are painted once for each size and then copied.
let tiles;
function floor(c, board, w, h) {
  const k = c.getTransform().a || 1, key = [w, h, board.gy, board.tw, TH, k].join();
  if (tiles?.key != key) {
    const v = document.createElement('canvas'); v.width = Math.ceil(w * k); v.height = Math.ceil(h * k);
    const g = v.getContext('2d'); g.scale(k, k);
    plinth(g, board);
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
// A blaster shot: a white-hot head with a tapering beam behind it. way: 1 going right, -1 going left.
function bolt(c, x, y, way, side, t) {
  const col = side ? '#ff9a3c' : '#5fe6ff', back = way > 0 ? Math.PI : 0;
  bloom(c, x, y, 13, col, .9);
  needle(c, x, y, back, -4, 36, 6, col + 'cc');
  needle(c, x, y, back, -3, 24, 2.8, '#fff');
  c.fillStyle = '#fff'; c.beginPath(); c.ellipse(x, y, 4.5, 2.2, 0, 0, 7); c.fill();
  twinkle(c, x + way * 2, y, 5 + Math.floor(t * 24) % 2 * 2, '#fff');
}
// A hit: a white burst, a shock ring and sparks thrown off the point of impact.
function star(c, x, y, k) {
  const out = 1 - (1 - k) * (1 - k), left = 1 - k;
  bloom(c, x, y, 16 + out * 18, '#cfffff', left);
  bloom(c, x, y, 10 + out * 8, '#ffffff', left * 1.4);
  fade(c, left, () => halo(c, x, y, 5 + out * 24, 5 + out * 24, '#fff', 3 * left));
  for (let i = 0; i < 11; i++) {
    const a = i * Math.PI * 2 / 11 + rand(i) * .7, far = (14 + rand(i + 9) * 18) * (.45 + out);
    fade(c, left * 1.6, () => { needle(c, x, y, a, far * out * .6, far, 4.5 * left, i % 3 ? '#8ffaf2' : '#ffd23f'); needle(c, x, y, a, far * out * .7, far * .92, 2.2 * left, '#fff'); });
  }
  if (k < .45) twinkle(c, x, y, 18 * (1 - k), '#fff');
}
function sparks(c, x, y, age) {
  const k = age / .42, left = 1 - k;
  if (k >= 1) return;
  bloom(c, x, y, 26, '#ff2b3c', left);
  if (k < .5) { twinkle(c, x, y, 16 * (1 - k * 2), '#ffd0c8'); fade(c, 1 - k * 2, () => halo(c, x, y, 6 + k * 40, 6 + k * 40, '#ff5a4a', 2)); }
  for (let i = 0; i < 16; i++) {
    const a = rand(i + 140) * Math.PI * 2, far = (10 + rand(i + 170) * 34) * (1 - left * left), px = x + Math.cos(a) * far, py = y + Math.sin(a) * far * .8 + k * k * 22;
    fade(c, left * 1.5, () => needle(c, px, py, a + Math.PI, 0, 4 + rand(i) * 8 * left, 1.8, i % 3 ? '#ff4a4a' : '#ffd23f'));
  }
}
// Gold thrown from your hand to wrap the Hexling up.
function capture(c, from, x, y, t) {
  const k = t / .9;
  c.save(); c.globalCompositeOperation = 'lighter';
  for (let i = 0; i < 46; i++) {
    const q = k * 2.1 - rand(i + 200) * .75; if (q <= 0 || q >= 1.45) continue;
    let px, py;
    if (q < .7) { // flying there, in a loose corkscrew
      const e = q / .7, wave = Math.sin(e * 9 + i * 2.4) * 12 * Math.sin(e * Math.PI);
      px = from.x + (x - from.x) * e; py = from.y + (y - from.y) * e + wave;
    } else { // then circling tighter around it
      const e = (q - .7) / .75, a = e * 9 + i * 2.4, far = 26 * (1 - e) + 3;
      px = x + Math.cos(a) * far; py = y + Math.sin(a) * far * .45 + (rand(i + 260) - .5) * 34 * (1 - e);
    }
    const s = 1 + rand(i + 3) * 1.8;
    c.fillStyle = i % 4 ? '#ffc738' : '#fff1b8'; c.fillRect(px - s / 2, py - s / 2, s, s);
    if (i % 9 == 0) twinkle(c, px, py, 4.5, '#fff1b8');
  }
  for (let i = 0; i < 2; i++) fade(c, Math.min(1, k * 3) * (1 - k * .6), () => halo(c, x, y + (i ? 8 : -6), 26 - k * 14, 9 - k * 4, '#ffd23f', 1.6));
  bloom(c, x, y, 26, '#ffc738', Math.sin(Math.min(1, k) * Math.PI));
  c.restore();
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
// The floor is glossy: what stands on it shows upside down underneath.
function mirror(c, key, x, y, size, look) {
  c.save(); c.translate(x, y); c.scale(1, -.7); c.globalAlpha *= .22; spr(c, key, 0, 0, size, { ...look, flat: 1 }); c.restore();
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
function defeat(c, f, x, y, calm, from) {
  const size = f.die == 'tramipede' ? 54 : 44, k = f.t / .9, mid = y - 24;
  if (f.caught) {
    const s = Math.max(0, 1 - k * 1.6), up = mid - Math.max(0, k - .62) * 20;
    if (!calm) capture(c, from, x, mid, f.t);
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
// Banners and result words: heavy italic, yellow over white, on a purple drop.
function title(c, str, x, y, size, col = '#ffd92e') {
  c.save(); c.translate(x, y); c.transform(1, 0, -.18, 1, 0, 0);
  c.font = `900 ${size}px Figtree, system-ui, sans-serif`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.lineJoin = 'round';
  c.fillStyle = '#6a1fb0'; c.fillText(str, 2, 2.4);
  c.strokeStyle = '#24083f'; c.lineWidth = size * .2; c.strokeText(str, 0, 0);
  c.fillStyle = col; c.fillText(str, 0, 0);
  c.restore();
}
// The tag over a Hexling: level, name and health. The level is worked back from its starting health.
function tag(c, e, x, y, w) {
  const name = e.k ? CR[e.k]?.n || e.k : 'rival', level = e.k ? Math.max(1, Math.round((e.max / (CR[e.k].hp * 10) - 1) / .06) + 1) : 0;
  // the badge sits clear of the name, however long it is
  const bar = 40, over = Math.max(0, (textWidth(name, .66) - bar) / 2), left = Math.max((level ? 18 : 4) + over, Math.min(w - bar - 4 - over, x - bar / 2 + 4)), k = Math.max(0, e.hp / e.max), hx = left - over - 9;
  text(c, name, left + bar / 2, y, { k: .66, align: 'center' });
  const bx = left, by = y + 8;
  c.fillStyle = '#05080fe6'; slant(c, bx - 1, by - 1, bar + 2, 6, 1); c.fill();
  c.fillStyle = k < .3 ? '#ffb52e' : '#ff2e48'; if (k > 0) { slant(c, bx, by, Math.max(4, bar * k), 4, 1); c.fill(); c.fillStyle = '#ffffff66'; c.fillRect(bx + 1, by + .5, Math.max(0, bar * k - 5), 1); }
  text(c, `${Math.max(0, Math.ceil(e.hp))}`, bx + bar / 2, by + 6, { k: .55, align: 'center', col: k < .3 ? '#ffd23f' : '#fff' });
  if (!level) return;
  c.beginPath(); for (let i = 0; i < 6; i++) { const a = i * Math.PI / 3; c[i ? 'lineTo' : 'moveTo'](hx + Math.cos(a) * 8, by - 1 + Math.sin(a) * 7); } c.closePath();
  c.fillStyle = '#0b1a22'; c.fill(); c.strokeStyle = '#9fd8d0'; c.lineWidth = .9; c.stroke();
  text(c, String(level), hx, by - 4, { k: .62, align: 'center' });
}
// The chip energy, as a gold bar with lightning running along it. A bolt dial on the left shows the same charge,
// and the badge on the right holds the whole points you have to spend.
function chipBar(c, p, w, h, t, calm) {
  const len = Math.min(150, w - 90), x = w / 2 - len / 2, y = h - 17, ch = Math.max(0, Math.min(6, p.ch)), full = ch >= 6, k = ch / 6;
  const gold = '#ffc12e';
  const hex = (cx, cy, r) => { c.beginPath(); for (let i = 0; i < 6; i++) { const a = i * Math.PI / 3; c[i ? 'lineTo' : 'moveTo'](cx + Math.cos(a) * r, cy + Math.sin(a) * r); } c.closePath(); };
  c.beginPath(); c.moveTo(x - 30, y + 4); c.lineTo(x - 20, y - 9); c.lineTo(x + len + 20, y - 9); c.lineTo(x + len + 30, y + 4); c.lineTo(x + len + 22, y + 15); c.lineTo(x - 22, y + 15); c.closePath();
  c.fillStyle = '#07131ce6'; c.fill(); c.strokeStyle = '#3d6a78'; c.lineWidth = .8; c.stroke();
  if (full) bloom(c, w / 2, y + 3, len * .6, '#8a5a00', .8);
  text(c, 'CHIP BAR', w / 2, y - 9, { k: .66, col: '#ffd23f', align: 'center' });
  // the bar
  c.fillStyle = '#241a06'; c.fillRect(x, y, len, 8);
  if (k > 0) {
    const g = c.createLinearGradient(0, y, 0, y + 8); g.addColorStop(0, '#ffe98a'); g.addColorStop(.45, gold); g.addColorStop(1, '#d57a00');
    c.fillStyle = g; c.fillRect(x, y, len * k, 8);
    if (!calm) {
      // two forks of lightning, redrawn a dozen times a second
      const beat = Math.floor(t * 14);
      c.save(); c.beginPath(); c.rect(x, y - 3, len * k, 14); c.clip();
      for (const [col, wide_, seed] of [['#ffffff', .9, 1], ['#8ffaf2', .6, 7]]) {
        c.strokeStyle = col; c.lineWidth = wide_; c.beginPath(); c.moveTo(x, y + 4);
        for (let i = 1; i <= 16; i++) c.lineTo(x + len * i / 16, y + 4 + (rand(beat * 31 + seed * 101 + i) - .5) * (full ? 11 : 7));
        fade(c, full ? .95 : .65, () => c.stroke());
      }
      c.restore();
      if (!full) bloom(c, x + len * k, y + 4, 8, '#fff1b8', .9);
    }
  }
  c.fillStyle = '#07131c'; for (let i = 1; i < 6; i++) c.fillRect(x + len * i / 6 - .4, y, .8, 8);
  c.strokeStyle = gold; c.lineWidth = 1; c.strokeRect(x - 1.5, y - 1.5, len + 3, 11);
  text(c, `${Math.floor(k * 100)}%`, w / 2, y + 9.5, { k: .6, col: full ? '#fff' : '#ffd23f', align: 'center' });
  // the dial
  const dx = x - 16, dy = y + 2;
  c.beginPath(); c.arc(dx, dy, 11, 0, 7); c.fillStyle = '#0b1a22'; c.fill(); c.strokeStyle = '#3d6a78'; c.lineWidth = 1; c.stroke();
  for (let i = 0; i < 12; i++) { const a = Math.PI * .75 + i / 11 * Math.PI * 1.5; c.strokeStyle = i < Math.round(k * 12) ? gold : '#4a3a14'; c.lineWidth = 1.8; c.beginPath(); c.moveTo(dx + Math.cos(a) * 6.5, dy + Math.sin(a) * 6.5); c.lineTo(dx + Math.cos(a) * 9.5, dy + Math.sin(a) * 9.5); c.stroke(); }
  c.fillStyle = full ? '#fff1b8' : '#ffd23f'; c.beginPath(); c.moveTo(dx + 1.5, dy - 6); c.lineTo(dx - 3.5, dy + 1); c.lineTo(dx - .2, dy + 1); c.lineTo(dx - 1.8, dy + 6.5); c.lineTo(dx + 3.6, dy - 1.2); c.lineTo(dx + .4, dy - 1.2); c.closePath(); c.fill();
  // the badge
  const hx = x + len + 16;
  hex(hx, dy, 11.5); c.fillStyle = '#0b1a22'; c.fill(); c.strokeStyle = gold; c.lineWidth = 1.2; c.stroke();
  hex(hx, dy, 8.5); c.strokeStyle = gold + '55'; c.lineWidth = .7; c.stroke();
  text(c, String(Math.floor(ch)), hx, dy - 4.5, { k: 1.05, col: '#ffd23f', align: 'center' });
}

// ---------- Top bar: you on the left, chip energy in the middle, the Hexling on the right.
const slant = (c, x, y, w, h, way) => { c.beginPath(); c.moveTo(x, y); c.lineTo(x + w * way, y); c.lineTo(x + (w - h) * way, y + h); c.lineTo(x, y + h); c.closePath(); };
function gauge(c, x, y, w, h, k, way, from, to) {
  slant(c, x, y, w, h, way); c.fillStyle = '#0a1424e6'; c.fill();
  if (k > 0) { const g = c.createLinearGradient(x, 0, x + w * way, 0); g.addColorStop(0, from); g.addColorStop(1, to); slant(c, x, y, Math.max(h, w * Math.min(1, k)), h, way); c.fillStyle = g; c.fill(); c.fillStyle = '#ffffff55'; c.fillRect(way > 0 ? x : x - Math.max(h, w * k) + h, y + .6, Math.max(0, w * Math.min(1, k) - h), h * .25); }
  slant(c, x, y, w, h, way); c.strokeStyle = from; c.lineWidth = .7; c.stroke();
}
// A head and shoulders in a lit frame.
function portrait(c, x, y, key, col) {
  const box = () => { c.beginPath(); c.roundRect(x, y, 25, 25, 3); };
  box(); c.fillStyle = '#0b1c30'; c.fill();
  c.save(); box(); c.clip(); bloom(c, x + 12.5, y + 16, 17, col, .5);
  // the frame shows its head and shoulders: it is drawn 60 tall with its feet far below the frame
  spr(c, key, x + 12.5, y + 70, 60, { px: 60, flat: 1 });
  c.restore();
  box(); c.strokeStyle = col + '44'; c.lineWidth = 3; c.stroke(); c.strokeStyle = col; c.lineWidth = 1; c.stroke();
}
function hud(c, B, w) {
  const p = B.p, flank = Math.min(128, Math.round(w * .31)), bar = flank - 31;
  c.fillStyle = '#050b18cc'; c.beginPath(); c.roundRect(1, 1, flank + 4, 35, 4); c.fill();
  // you
  const low_ = p.hp / p.max <= .3;
  // your Digitar: the robot with the parts it is wearing, broken ones and all
  portrait(c, 3, 3, botKey(p.bot ? Object.fromEntries(SLOTS.map(k => [k, p.bot[k].set])) : STOCK, p.bot ? SLOTS.filter(k => !p.bot[k].armor) : []), '#38e1ff');
  text(c, 'DIGITAR', 15.5, 29, { col: '#8ffaf2', k: .52, align: 'center' });
  text(c, `HP ${Math.max(0, Math.ceil(p.hp))} / ${p.max}`, 31, 4, { col: low_ ? '#ff8a72' : '#fff', k: .78 });
  gauge(c, 30, 13, bar, 6, p.hp / p.max, 1, low_ ? '#ff5a4a' : '#38b6ff', low_ ? '#ffb52e' : '#5ff2d8');
  if (p.bot) SLOTS.forEach((k, i) => {
    const part = p.bot[k], left = part.armor / part.max, each = (bar - 6) / 4, x = 30 + i * each;
    c.fillStyle = '#0a1424e6'; c.fillRect(x, 21, each - 1.5, 2.6);
    c.fillStyle = left > .5 ? '#ffd23f' : '#ff7a3c'; c.fillRect(x, 21, (each - 1.5) * left, 2.6);
    text(c, ['HD', 'RA', 'LA', 'LG'][i], x + (each - 1.5) / 2, 25, { col: left ? '#9fc4d8' : '#ff5a4a', k: .5, align: 'center' });
  });
}
export function paintBattle(c, B, w, h, { calm, ahead }) {
  const tw = Math.min(42, (w - 2 * GAP - 14) / 6.45), cx = w / 2;
  TH = h < 165 ? 21 : 26;
  const gy = h - TH * LANES - BAR - Math.max(4, Math.min(Math.round(h * .2), (h - TH * LANES - BAR - 60) / 2 | 0));
  const p = B.p;
  // what has just happened to you, read from the state: a shot, a step, a blow
  const was = B.was || (B.was = { cd: p.cd, c: p.c, r: p.r, hp: p.hp });
  if (p.cd > was.cd + .05) B.shotAt = B.t;
  if (p.c != was.c || p.r != was.r) B.dashed = { at: B.t, c: was.c, r: was.r };
  if (p.hp < was.hp) B.hurtAt = B.t;
  Object.assign(was, { cd: p.cd, c: p.c, r: p.r, hp: p.hp });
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
    const k = 1 - t.t / t.m, on = calm || Math.floor(k * k * 14) % 2 == 0;
    for (const [l, r] of t.cells) danger(c, board, l, r, k, on);
  }
  for (const f of B.fx) if (f.cells) for (const [l, r] of f.cells) { glow(c, board, l, r, f.col, 1 - f.t / .28, 1); glow(c, board, l, r, '#fff', (1 - f.t / .28) * .7, 6); }

  const tags = [];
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
    const key = rival ? botKey(STOCK) : e.k, at = x + shake - reach + (e.fl > 0 ? 3 : 0), look = { px: size, white: e.fl > 0, pose: rival ? '' : pose, flip: rival };
    mirror(c, key, at, y, size, look);
    appear(c, B.t, x, y, () => spr(c, key, at, y, size, look));
    if (wind) glint(c, x - size * .3, y - size * .95, B.t);
    tags.push([e, x, Math.max(2, y - size * (rival ? 1.12 : (TALL[e.k] || 100) / 100) - 17)]);
    if (!rival && (e.st > 0 || low(e))) for (let i = 0; i < 3; i++) { const a = B.t * 5 + i * 2.1; box(c, '#ffd23f', x + Math.cos(a) * 10, y - size * 1.1 + Math.sin(a) * 3, 3, 3); }
  } }));
  const blocks = B.blk.map(b => ({ z: b.c - .1, f() { b.born ??= B.t; spr(c, 'bollard', X(2.55, b.c), Y(b.c) - (calm ? 0 : Math.max(0, .18 - (B.t - b.born)) * 300), 26, { px: 26 }); } }));
  const bot = B.p.bot, fitted = bot ? Object.fromEntries(SLOTS.map(k => [k, bot[k].set])) : STOCK;
  const broken = bot ? SLOTS.filter(k => !bot[k].armor) : [];
  const tall = 52 * wide(B.p.x + .5), px = X(B.p.y, B.p.x), py = Y(B.p.x);
  // where the blaster's mouth is, the right arm raised
  const muzzle = { x: px + tall * .56, y: py - tall * .88 };
  const you = { z: B.p.x, f() {
    const x = px, y = py;
    const casting = B.cast > 0, hurt = B.lost || B.p.fl > 0 || B.t - (B.hurtAt ?? -9) < .26, won = B.over && !B.lost;
    const fired = B.t - (B.shotAt ?? -9), step = B.dashed ? B.t - B.dashed.at : 9;
    const frame = won ? 'win' : hurt ? 'hurt' : step < .2 ? 'dash' : fired < .2 ? (fired < .07 ? 'recoil' : 'shoot') : casting ? (B.skill > 0 ? 'skill' : 'cast') : calm ? '' : ['', 'i1', 'i2', 'i3'][Math.floor(B.t * 5) % 4];
    const key = botKey(fitted, broken, frame);
    // the painted robot moves limb by limb; the drawn one only squashes
    const pose = !paintedBot(fitted, broken, frame) && hurt ? 'hurt' : '';
    if (step < .3 && !calm) { // a trail back to the tile you left, and a ripple where you land
      const fx0 = X(B.dashed.r, B.dashed.c), fy0 = Y(B.dashed.c), k = step / .3;
      for (let i = 0; i < 4; i++) fade(c, (.55 - i * .1) * (1 - k), () => spr(c, botKey(fitted, broken, 'dash'), fx0 + (x - fx0) * (.2 + i * .2), fy0 + (y - fy0) * (.2 + i * .2), tall, { px: tall, flat: 1, ghost: '#5ff2ff' }));
      for (let i = 0; i < 5; i++) { const oy = -6 - i * 8; fade(c, (1 - k) * .8, () => { c.fillStyle = i % 2 ? '#fff' : '#5ff2ff'; c.beginPath(); c.moveTo(fx0, fy0 + oy); c.lineTo(x, y + oy - .9); c.lineTo(x, y + oy + .9); c.fill(); }); }
      fade(c, 1 - k, () => { halo(c, x, y - 1, 8 + k * 22, 3 + k * 8, '#bffcff', 1.6); halo(c, x, y - 1, 4 + k * 14, 1.5 + k * 5, '#5ff2ff', 1); });
    }
    mirror(c, key, x, y, tall, { px: tall, pose });
    if (B.p.inv > 0 && B.p.fl <= 0 && !hurt && Math.floor(B.t * 16) % 2) c.globalAlpha = .4;
    appear(c, B.t, x, y, () => spr(c, key, x, y, tall, { px: tall, white: B.p.fl > .09, pose }));
    c.globalAlpha = 1;
    if (!hurt && !won && (fired < .11 || frame == 'cast')) { // muzzle flash
      const k = fired < .11 ? fired / .11 : .5, { x: mx, y: my } = muzzle;
      bloom(c, mx, my, 20 * (1 - k * .5), '#7ff0ff', 1);
      if (!calm) for (let i = 0; i < 7; i++) { const a = (i - 3) * .36 + rand(i + Math.floor(B.t * 30)) * .2; fade(c, 1 - k * .6, () => needle(c, mx, my, a, 1, (i == 3 ? 22 : 9 + rand(i + 4) * 7) * (1 - k * .4), 3.4, i % 2 ? '#8ffaf2' : '#fff')); }
      twinkle(c, mx, my, 9 * (1 - k * .5), '#fff');
    }
    if (B.p.st > 0) for (let i = 0; i < 3; i++) { const a = B.t * 5 + i * 2.1; box(c, '#ffd23f', x + Math.cos(a) * 10, y - tall * 1.2 + Math.sin(a) * 3, 3, 3); }
  } };
  const shots = B.pr.map(q => { const lane = q.c, row = q.y + q.v * ahead; return { z: lane + .1, f() {
    const x = Math.round(X(row, lane)), y = Math.round(Y(lane) - (q.k == 'ball' ? 40 : 15));
    if (q.k == 'ball') return bolt(c, x, y, q.v < 0 ? 1 : -1, q.side, B.t);
    if (!calm) bloom(c, x, y, 11, '#ffb52e', .55);
    if (q.k == 'letter') { box(c, INK, x - 7, y - 5, 14, 10); box(c, '#fff', x - 6, y - 4, 12, 8); for (let i = 0; i < 6; i++) { box(c, INK, x - 6 + i, y - 4 + i * .7, 1, 1); box(c, INK, x + 5 - i, y - 4 + i * .7, 1, 1); } }
    else spr(c, q.k, x, y + 7, 22, { px: 22, flat: 1 });
  } }; });
  for (const o of [...foes, ...blocks, you, ...shots].sort((a, b) => a.z - b.z)) o.f();

  const spot = ([l, r]) => ({ x: X(r, l), y: Y(l) });
  for (const f of B.fx) {
    if (f.use) chipEffect(c, f.use, Math.min(1, f.t / .8), { w, h, top: gy, bottom: gy + LANES * TH, me: spot([f.l, f.r]), cells: (f.at || []).map(spot), laneY: l => Y(l) });
    else if (f.die) defeat(c, f, X(f.y, f.x), Y(f.x), calm, muzzle);
    else if (f.spark && !calm) star(c, X(f.y, f.x), Y(f.x) - 30, f.t / .2);
    else if (f.boom && !calm) boom(c, X(f.y, f.x), Y(f.x) - 14, f.t);
    else if (f.bit && !calm) {
      const k = f.t / .8, x = X(f.y, f.x) + Math.cos(f.a) * f.v * tw * k, y = Y(f.x) - 14 + Math.sin(f.a) * f.v * 20 * k - Math.sin(k * Math.PI) * 14, z = k < .6 ? 4 : 2;
      box(c, INK, x - z / 2 - 1, y - z / 2 - 1, z + 2, z + 2); box(c, f.col, x - z / 2, y - z / 2, z, z);
    } else if (f.s !== undefined && (f.t < .5 || Math.floor(f.t * 20) % 2)) text(c, f.s, X(f.y, f.x), Y(f.x) - 34 - f.t * 18, { col: f.c, align: 'center' });
  }
  for (const [e, x, y] of tags) if (B.t > .5) tag(c, e, x, y, w);
  if (!calm && B.hurtAt !== undefined) sparks(c, px, py - tall * .6, B.t - B.hurtAt);
  c.restore();
  if (B.p.fl > 0 && !calm) {
    const g = c.createRadialGradient(w / 2, h / 2, h * .35, w / 2, h / 2, w * .62); g.addColorStop(0, '#ff3b3000'); g.addColorStop(1, '#ff3b30');
    fade(c, B.p.fl / .15 * .7, () => { c.fillStyle = g; c.fillRect(0, 0, w, h); });
  }
  hud(c, B, w);
  chipBar(c, B.p, w, h, B.t, calm);

  // ---------- Banners
  const chip = B.fx.findLast(f => f.name);
  if (chip) {
    const slide = Math.min(1, chip.t * 8);
    if (slide == 1) title(c, chip.name.toUpperCase(), cx, 40, 12);
  }
  if (B.t < .9) {
    const k = Math.min(1, B.t * 7), tall = Math.round(19 * k), mid = gy + TH * 1.5 - 6;
    box(c, '#14081cd0', 0, mid - tall / 2, w, tall); box(c, '#ffd23f', 0, mid - tall / 2, w, 1); box(c, '#ffd23f', 0, mid + tall / 2, w, 1);
    if (!calm) {
      const left = 1 - B.t / .9;
      for (let i = 0; i < 26; i++) { const a = i * Math.PI * 2 / 26 + rand(i) * .2, far = w * .75; fade(c, left, () => needle(c, w / 2, mid, a, far * (.25 + rand(i + 50) * .2 + B.t * .6), far, 2 + rand(i + 90) * 5, i % 3 ? '#fff' : '#8ffaf2')); }
      if (B.t < .2) fade(c, 1 - B.t * 5, () => box(c, '#fff', 0, 0, w, h));
    }
    if (k == 1) title(c, 'JACK IN!', w / 2, mid, 24);
  }
  if (B.over) {
    // a capture is allowed to play out before the word covers it
    B.overAt ??= B.t + (B.fx.some(f => f.die && f.caught) ? .7 : 0);
    const k = Math.max(0, Math.min(1, (B.t - B.overAt) * 4)), word = B.lost ? 'SIGNAL LOST' : 'DEBUGGED!', mid = gy - 14;
    if (typeof document != 'undefined') document.getElementById('res')?.classList.toggle('won', !B.lost);
    if (!calm && !B.lost && k) {
      const age = B.t - B.overAt;
      c.save(); c.globalCompositeOperation = 'lighter';
      fade(c, Math.min(.35, age), () => { for (let i = 0; i < 14; i++) needle(c, w / 2, mid, i * Math.PI / 7 + age * .5, 10, w * .55, 22, '#8a6a20'); });
      c.restore();
    }
    if (k) { box(c, '#14081cd0', 0, mid - 12 * k, w, 24 * k); box(c, B.lost ? '#ff5a4a' : '#8effa0', 0, mid - 12 * k, w, 1); box(c, B.lost ? '#ff5a4a' : '#8effa0', 0, mid + 12 * k, w, 1); }
    if (k == 1) title(c, word, w / 2, mid, 24, B.lost ? '#fff' : '#ffd92e');
    if (!calm && !B.lost) for (let i = 0; i < 46; i++) {
      const q = (B.t - B.overAt) * (.35 + rand(i + 5) * .4) - rand(i) * .25; if (q <= 0 || q >= 1) continue;
      const px = rand(i + 100) * w + Math.sin(q * 9 + i) * 6, py = q * (h + 20) - 10;
      c.save(); c.translate(px, py); c.rotate(q * 12 + i); box(c, ['#ffd23f', '#8effa0', '#8ffaf2', '#ff8fb0', '#fff'][i % 5], -2, -1, 4, 2 + Math.abs(Math.sin(q * 14 + i)) * 2); c.restore();
      if (i % 6 == 0) twinkle(c, rand(i + 7) * w, rand(i + 8) * gy, 5 * Math.max(0, Math.sin((B.t - B.overAt) * 5 + i)), '#fff');
    }
  }
}
