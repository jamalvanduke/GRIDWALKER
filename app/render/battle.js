// The battle stage, laid out on a small grid of units. Board rows run left to right (yours are the left three),
// board lanes top to bottom. No game rules here: it only shows the state it is given.
import { LANES } from '../../core/battle.js';
import { low, CR } from '../../core/content.js';
import { spr, TALL } from './art.js';
import { FIGURE } from '../config.js';
import { drawRig, joints, play, pose as movePose } from './rig.js';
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
// The Digitar standing on (x, y), with its shadow and reflection. way: 1 facing right, -1 left.
function digitar(c, x, y, unit, way, parts, torso, broken, q, flat, bare) {
  c.save(); c.translate(x, y); c.scale(way * unit, unit);
  if (!bare) {
    c.save(); c.scale(1, -.7); c.globalAlpha *= .2; drawRig(c, parts, torso, broken, q, flat || (parts.legs == 'rival' ? '#ff5a4a' : '#3fa8ff')); c.restore();
    c.fillStyle = '#00081088'; c.beginPath(); c.ellipse(q.hx, 1, 30, 6, 0, 0, 7); c.fill();
  }
  drawRig(c, parts, torso, broken, q, flat);
  c.restore();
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
  const size = (f.boss ? 54 : 44) * FIGURE, k = f.t / .9, mid = y - 24;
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
    if (s > 0) {
      c.save(); c.translate(x, mid - (1 - s) * 14); if (!calm) c.rotate((1 - s) * (1 - s) * 13);
      spr(c, f.die, 0, size * s * (TALL[f.die] || 100) / 200, size * s, { px: size, flat: 1, white: calm ? 0 : Math.floor(f.t * 20) % 2 }); c.restore();
    }
    else {
      if (!calm) { bloom(c, x, up, 30 * Math.max(.4, 1.5 - k), '#ffd23f', 1); for (let i = 0; i < 8; i++) needle(c, x, up, i * Math.PI / 4 + f.t * 2, 12, 24 + (i % 2) * 7, 3, '#fff1b8'); }
      box(c, INK, x - 9, up - 11, 18, 23); box(c, '#ffd23f', x - 8, up - 10, 16, 21); box(c, '#2c4a63', x - 6, up - 8, 12, 12); spr(c, f.die, x, up + 3, 11, { px: 14, flat: 1 });
      if (!calm && k < .85) twinkle(c, x + 7, up - 9, 6 * Math.sin((k - .62) / .23 * Math.PI), '#fff');
    }
    text(c, 'CAUGHT!', x, Math.max(36, mid - 30), { col: '#8ffaf2', align: 'center' });
    return;
  }
  if (calm) return;
  shatter(c, f, x, y, size);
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
  const name = e.k ? CR[e.k]?.n || e.k : 'rival', level = e.boss ? '★' : e.k ? e.level || Math.max(1, Math.round((e.max / (CR[e.k].hp * 10) - 1) / .06) + 1) : 0;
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
  text(c, 'RAM BAR', w / 2, y - 9, { k: .66, col: '#ffd23f', align: 'center' });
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

// ---------- How a Hexling moves. Its painting cannot bend, so the whole of it hovers, coils, lunges and reels.
const FLYERS = ['hexchrono', 'hexburst'];
function stance(e, t, calm, rival) {
  const m = e.anim || (e.anim = { at: e.at, hp: e.hp, hit: -9, hurt: -9 });
  const big = m.hp - e.hp;
  if (e.at > m.at + .2) m.hit = t;
  if (big > 0) m.hurt = t;
  m.at = e.at; m.hp = e.hp;
  const s = { x: 0, lift: 0, turn: 0, sx: 1, sy: 1, wind: 0, big };
  if (calm) return s;
  if (rival) return s;
  const id = e.id * 1.7, fly = FLYERS.includes(e.k), breath = Math.sin(t * 3.4 + id);
  if (fly) { s.lift = 6 + Math.sin(t * 2.6 + id) * 3; s.turn = Math.sin(t * 1.9 + id) * .05; }
  s.sx = 1 - breath * .025; s.sy = 1 + breath * .035;
  if (e.st > 0) s.turn += Math.sin(t * 17) * .07;
  else if (e.at < .55) { // coil back and tremble
    const k = 1 - Math.max(0, e.at) / .55; s.wind = k;
    s.x += 7 * k + Math.sin(t * 70) * 1.3 * k; s.turn += .17 * k; s.sx *= 1 + .13 * k; s.sy *= 1 - .13 * k;
  }
  const since = t - m.hit;
  if (since < .36) { // spring at you, hang there, fall back
    const k = since < .1 ? since / .1 : since < .18 ? 1 : 1 - (since - .18) / .18, out = k * k * (3 - 2 * k);
    s.x -= 52 * out; s.lift += 6 * out; s.turn -= .26 * out; s.sx *= 1 + .16 * out; s.sy *= 1 - .08 * out;
  }
  const reel = 1 - (t - m.hurt) / .3;
  if (reel > 0) { s.x += 9 * reel * reel + Math.sin(t * 90) * 2.5 * reel; s.turn += .22 * reel; s.sy *= 1 - .09 * reel; s.sx *= 1 + .06 * reel; }
  return s;
}
// A deleted Hexling flies apart into pieces of itself, each with a lit edge.
function shatter(c, f, x, y, size) {
  const k = Math.min(1, f.t / .9), out = 1 - (1 - k) * (1 - k), tall = size * (TALL[f.die] || 100) / 100, wide_ = tall * .9, COLS = 4, ROWS = 5;
  for (let i = 0; i < COLS * ROWS; i++) {
    const px = x - wide_ / 2 + (i % COLS + .5) * wide_ / COLS, py = y - tall + (Math.floor(i / COLS) + .5) * tall / ROWS, w = wide_ / COLS, h = tall / ROWS;
    const a = Math.atan2(py - (y - tall / 2), px - x) + (rand(i + 300) - .5) * .9, far = (14 + rand(i + 330) * 40) * out;
    c.save(); c.translate(px + Math.cos(a) * far, py + Math.sin(a) * far * .8 + k * k * 30 * rand(i + 360)); c.rotate((rand(i + 390) - .5) * 9 * out);
    const size_ = 1 - k * .55; c.scale(size_, size_);
    const shard = () => { c.beginPath(); c.moveTo(-w / 2, -h / 2 + rand(i) * 3); c.lineTo(w / 2, -h / 2); c.lineTo(w / 2 - rand(i + 1) * 4, h / 2); c.lineTo(-w / 2 + rand(i + 2) * 3, h / 2 - 1); c.closePath(); };
    c.globalAlpha *= Math.min(1, (1 - k) * 1.8);
    c.save(); shard(); c.clip(); spr(c, f.die, x - px, y - py, size, { px: size, flat: 1, white: f.t < .1 }); c.restore();
    if (k > .05) { c.globalCompositeOperation = 'lighter'; shard(); c.strokeStyle = i % 3 ? '#46f4ff' : '#8effa0'; c.lineWidth = .9; fade(c, k * 5, () => c.stroke()); }
    c.restore();
  }
}

// ---------- A soft glow off everything bright: a small copy of the frame, squared so only the lights survive, laid back.
let haze_, beat = 0;
function neonBloom(c, w, h) {
  const k = c.getTransform().a || 1, gw = Math.max(1, Math.round(w * k / 7)), gh = Math.max(1, Math.round(h * k / 7));
  if (!haze_) haze_ = document.createElement('canvas');
  const fresh = haze_.width != gw || haze_.height != gh;
  if (fresh) { haze_.width = gw; haze_.height = gh; }
  if (fresh || beat++ % 3 == 0) { // the glow is soft, so a new copy every third frame is enough
    const g = haze_.getContext('2d');
    g.globalCompositeOperation = 'copy'; g.drawImage(c.canvas, 0, 0, Math.min(c.canvas.width, w * k), Math.min(c.canvas.height, h * k), 0, 0, gw, gh);
    g.globalCompositeOperation = 'multiply'; g.drawImage(haze_, 0, 0);
  }
  c.save(); c.globalCompositeOperation = 'lighter'; c.globalAlpha = .45; c.imageSmoothingEnabled = true; c.drawImage(haze_, 0, 0, w, h); c.restore();
}

// ---------- Top bar: you on the left, chip energy in the middle, the Hexling on the right.
const slant = (c, x, y, w, h, way) => { c.beginPath(); c.moveTo(x, y); c.lineTo(x + w * way, y); c.lineTo(x + (w - h) * way, y + h); c.lineTo(x, y + h); c.closePath(); };
function gauge(c, x, y, w, h, k, way, from, to) {
  slant(c, x, y, w, h, way); c.fillStyle = '#0a1424e6'; c.fill();
  if (k > 0) { const g = c.createLinearGradient(x, 0, x + w * way, 0); g.addColorStop(0, from); g.addColorStop(1, to); slant(c, x, y, Math.max(h, w * Math.min(1, k)), h, way); c.fillStyle = g; c.fill(); c.fillStyle = '#ffffff55'; c.fillRect(way > 0 ? x : x - Math.max(h, w * k) + h, y + .6, Math.max(0, w * Math.min(1, k) - h), h * .25); }
  slant(c, x, y, w, h, way); c.strokeStyle = from; c.lineWidth = .7; c.stroke();
}
// The chassis takes the set most parts come from, or the Runner's when no set has the most.
function chassis(parts) {
  const count = {};
  for (const s of SLOTS) count[parts[s]] = (count[parts[s]] || 0) + 1;
  const [first, second] = Object.entries(count).sort((a, b) => b[1] - a[1]);
  return second && second[1] == first[1] ? 'stock' : first[0];
}
const worn = p => p.bot ? Object.fromEntries(SLOTS.map(k => [k, p.bot[k].set])) : STOCK;
const lost = p => p.bot ? SLOTS.filter(k => !p.bot[k].armor) : [];
let face;
// Your Digitar's head and shoulders in a lit frame.
function portrait(c, x, y, p, col) {
  const box = () => { c.beginPath(); c.roundRect(x, y, 25, 25, 3); };
  box(); c.fillStyle = '#0b1c30'; c.fill();
  c.save(); box(); c.clip(); bloom(c, x + 12.5, y + 16, 17, col, .5);
  const parts = worn(p), broken = lost(p), k = Math.ceil(c.getTransform().a || 1), key = [...SLOTS.map(s => parts[s]), broken, k].join();
  if (face?.key != key) {
    const v = document.createElement('canvas'); v.width = v.height = 25 * k;
    const g = v.getContext('2d'), q = movePose('idle', 0), [hx, hy] = joints(q).head;
    g.scale(k, k); g.translate(13.5, 12.5); g.scale(.74, .74); g.translate(-hx, -hy);
    drawRig(g, parts, chassis(parts), broken, q);
    face = { key, v };
  }
  c.drawImage(face.v, x, y, 25, 25);
  c.restore();
  box(); c.strokeStyle = col + '44'; c.lineWidth = 3; c.stroke(); c.strokeStyle = col; c.lineWidth = 1; c.stroke();
}
function hud(c, B, w) {
  const p = B.p, flank = Math.min(128, Math.round(w * .31)), bar = flank - 31;
  c.fillStyle = '#050b18cc'; c.beginPath(); c.roundRect(1, 1, flank + 4, 35, 4); c.fill();
  // you
  const low_ = p.hp / p.max <= .3;
  // your Digitar: the robot with the parts it is wearing, broken ones and all
  portrait(c, 3, 3, p, '#38e1ff');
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
  const was = B.was || (B.was = { cd: p.cd, c: p.c, r: p.r, hp: p.hp, cast: B.cast || 0 });
  if (p.cd > was.cd + .05) B.shotAt = B.t;
  // leaving a square that is about to be struck is a roll; any other step is a dash
  if (p.c != was.c || p.r != was.r) B.dashed = { at: B.t, c: was.c, r: was.r, roll: B.tel.some(t => t.cells.some(([l, r]) => l == was.c && r == was.r)) };
  if (B.cast > was.cast + .01 && B.cast > .2) B.castAt = B.t;
  if (p.hp < was.hp) { B.hurtAt = B.t; B.punch = { at: B.t, x: w / 2 - w * .18, y: h * .5, k: .06 }; }
  Object.assign(was, { cd: p.cd, c: p.c, r: p.r, hp: p.hp, cast: B.cast || 0 });
  const board = { cx, gy, tw };
  const X = (r, l) => cx + side(r) + (2.5 - r) * tw * wide(l + .5), Y = l => gy + depth(l + .62), now = calm ? 0 : B.t;
  stage(c, B.zone, w, h, Math.round(gy - 13), now);
  c.save();
  if (B.punch && !calm && B.t - B.punch.at < .24) { // the camera jumps in on a big hit
    const e = 1 - (B.t - B.punch.at) / .24, z = 1 + B.punch.k * e * e;
    c.translate(B.punch.x, B.punch.y); c.scale(z, z); c.translate(-B.punch.x, -B.punch.y);
  }
  if (B.sh > 0 && !calm) c.translate(Math.round(Math.random() * 4 - 2), Math.round(Math.random() * 4 - 2));
  floor(c, board, w, h);
  // the back of the arena falls away into the dark
  const dusk = c.createLinearGradient(0, gy - 6, 0, gy + depth(1.5)); dusk.addColorStop(0, '#01060cb0'); dusk.addColorStop(1, '#01060c00');
  c.fillStyle = dusk; c.fillRect(0, gy - 6, w, depth(1.5) + 6);
  brackets(c, quad(c, board, B.p.c, B.p.r, 4), '#fff', 1.3);
  // your own panel and where you can step from it, then warnings (blinking faster as they run out), then beams
  glow(c, board, B.p.c, B.p.r, '#8ffaf2', .38);
  if (!B.over) for (const [dl, dr] of [[0, 1], [0, -1], [-1, 0], [1, 0]]) {
    const l = B.p.c + dl, r = B.p.r + dr;
    if (l < 0 || l >= LANES || r < 3 || r > 5) continue;
    chevron(c, X(B.p.r + dr * .52, B.p.c + dl * .5), gy + depth(B.p.c + .5 + dl * .52), -dr, dl);
  }
  // tiles you cannot use: broken (a hole), cracked, burning or jammed
  for (let i = 0; i < 18; i++) {
    const l = Math.floor(i / 6), r = i % 6, t = B.tiles?.[i] || 0, off = B.off?.[i] || 0;
    if (t > 0) glow(c, board, l, r, '#01040a', .92, 1);
    else if (t < 0) fade(c, .8, () => { const x = X(r, l), y = Y(l) - 2; c.strokeStyle = '#02070d'; c.lineWidth = 1.4; c.beginPath(); for (const [a, b] of [[-11, -4], [10, -5], [-7, 6], [12, 4]]) { c.moveTo(x, y); c.lineTo(x + a * .5, y + b * .3); c.lineTo(x + a, y + b); } c.stroke(); });
    if (off) { glow(c, board, l, r, off > 0 ? '#ff5a1e' : '#ffd23f', calm ? .6 : .5 + Math.sin(B.t * (off > 0 ? 9 : 22) + i) * .15); glow(c, board, l, r, '#0a0508', .5, 6); }
  }
  // a target ring under each Hexling
  for (const e of B.en) { const x = X(e.y, e.x), y = Y(e.x) - 2; bloom(c, x, y, 20, '#ff7a3c', .55); halo(c, x, y, 15, 5.5, '#ff9a5c', 1.1); halo(c, x, y, 10, 3.6, '#ffc08a', .6); }
  for (const t of B.tel) {
    const k = 1 - t.t / t.m, on = calm || Math.floor(k * k * 14) % 2 == 0;
    for (const [l, r] of t.cells) danger(c, board, l, r, k, on);
  }
  for (const f of B.fx) if (f.cells) for (const [l, r] of f.cells) { glow(c, board, l, r, f.col, 1 - f.t / .28, 1); glow(c, board, l, r, '#fff', (1 - f.t / .28) * .7, 6); }

  const tags = [];
  const foes = [...B.en, ...(B.fork || [])].map(e => ({ z: e.x, f() {
    const x = X(e.y, e.x), y = Y(e.x), rival = !e.k, big = e.boss, size = (big ? 70 : 58) * (rival ? 1 : FIGURE) * wide(e.x + .5) * Math.min(1, h / 152);
    const s = stance(e, B.t, calm, rival), at = x + s.x, up = y - s.lift;
    if (s.big >= 25) B.punch = { at: B.t, x: at, y: y - 30, k: .045 };
    if (rival) { // the other player's Digitar, facing you
      const q = play(e.rig || (e.rig = {}), e.fl > 0 ? 'hit' : 'idle', e.anim.hurt, calm ? 0 : B.t), them = { head: 'rival', rarm: 'rival', larm: 'rival', legs: 'rival' };
      digitar(c, at, y, size * .9 / 100, -1, them, 'rival', [], q, e.fl > 0 ? '#fff' : null);
    } else {
      fade(c, .5, () => { c.fillStyle = '#000810'; c.beginPath(); c.ellipse(at, y, size * .34 * (1 - s.lift / 40), size * .09, 0, 0, 7); c.fill(); });
      const look = { px: size, white: e.fl > 0, flat: 1 };
      const body = () => { c.save(); c.translate(at, up); c.rotate(s.turn); c.scale(e.decoy && !e.side ? -s.sx : s.sx, s.sy); if (e.clone) c.globalAlpha *= .6; spr(c, e.k, 0, 0, size, look); c.restore(); };
      mirror(c, e.k, at, y + s.lift * .7, size, { ...look, white: false });
      if (s.wind) bloom(c, at, y - size * .5, size * .7, '#ff2e48', s.wind * .7);
      appear(c, B.t, x, y, body);
    }
    if (s.wind > .3) glint(c, x - size * .3, y - size * .95, B.t);
    if (!rival && (e.st > 0 || low(e))) for (let i = 0; i < 3; i++) { const a = B.t * 5 + i * 2.1; box(c, '#ffd23f', at + Math.cos(a) * 10, up - size * 1.1 + Math.sin(a) * 3, 3, 3); }
    if (!e.clone) tags.push([e, x, Math.max(2, y - size * (rival ? 1.12 : (TALL[e.k] || 100) / 100) - 17)]);
    if (!rival && (e.st > 0 || low(e))) for (let i = 0; i < 3; i++) { const a = B.t * 5 + i * 2.1; box(c, '#ffd23f', x + Math.cos(a) * 10, y - size * 1.1 + Math.sin(a) * 3, 3, 3); }
  } }));
  const blocks = B.blk.map(b => ({ z: b.c - .1, f() { b.born ??= B.t; spr(c, 'bollard', X(2.55, b.c), Y(b.c) - (calm ? 0 : Math.max(0, .18 - (B.t - b.born)) * 300), 26, { px: 26 }); if (b.fire) { bloom(c, X(2.55, b.c), Y(b.c) - 12, 20, '#ff6a1e', .9); bloom(c, X(2.55, b.c), Y(b.c) - 8, 10, '#ffe27a', .8); } } }));
  const fitted = worn(B.p), broken = lost(B.p), torso = chassis(fitted);
  const tall = 52 * wide(B.p.x + .5) * Math.min(1, h / 150), px = X(B.p.y, B.p.x), py = Y(B.p.x), unit = tall * 1.24 / 100;
  // which move, and when it began: a blow beats everything, otherwise whatever you did last
  let move = 'idle', since = 0;
  if (B.over) { B.endAt ??= B.t; move = B.lost ? 'down' : 'win'; since = B.endAt; }
  else if (B.t - (B.hurtAt ?? -9) < .36) { move = 'hit'; since = B.hurtAt; }
  else for (const [name, at, lasts] of [['shoot', B.shotAt, .25], ['cast', B.castAt, .44], B.dashed?.roll ? ['roll', B.dashed.at, .4] : ['dash', B.dashed?.at, .3]]) {
    if (at !== undefined && B.t - at < lasts && at >= since) { move = name; since = at; }
  }
  if (calm && (move == 'dash' || move == 'roll')) move = 'idle';
  const q = play(B.rig || (B.rig = {}), move, since, calm && move == 'idle' ? 0 : B.t);
  const mouth = joints(q).muzzle, muzzle = { x: px + mouth[0] * unit, y: py + mouth[1] * unit };
  const height = -joints(movePose('shoot', 0)).muzzle[1] * unit; // the height your shots fly at
  const you = { z: B.p.x, f() {
    const step = B.dashed ? B.t - B.dashed.at : 9;
    if ((move == 'dash' || move == 'roll') && step < .34) { // afterimages along the way, and a ripple where you land
      const fx0 = X(B.dashed.r, B.dashed.c), fy0 = Y(B.dashed.c), k = step / .34;
      for (let i = 1; i <= 4; i++) {
        const along = 1 - i * .22;
        fade(c, (.6 - i * .11) * (1 - k), () => digitar(c, fx0 + (px - fx0) * along, fy0 + (py - fy0) * along, unit, 1, fitted, torso, broken, movePose(move, Math.max(0, step - i * .035)), i % 2 ? '#35e8ff' : '#2a7bff', true));
      }
      for (let i = 0; i < 6; i++) { const oy = -6 - i * 8; fade(c, (1 - k) * .85, () => { c.fillStyle = i % 2 ? '#fff' : '#5ff2ff'; c.beginPath(); c.moveTo(fx0, fy0 + oy); c.lineTo(px, py + oy - 1.1); c.lineTo(px, py + oy + 1.1); c.fill(); }); }
      fade(c, 1 - k, () => { halo(c, px, py - 1, 8 + k * 24, 3 + k * 9, '#bffcff', 1.8); halo(c, px, py - 1, 4 + k * 15, 1.5 + k * 5.5, '#5ff2ff', 1.2); });
    }
    bloom(c, px, py, tall * .5, '#1466ff', .45);
    if (B.p.inv > 0 && B.p.fl <= 0 && move != 'hit' && !B.over && Math.floor(B.t * 16) % 2) c.globalAlpha = .45;
    appear(c, B.t, px, py, () => digitar(c, px, py, unit, 1, fitted, torso, broken, q, B.p.fl > .09 ? '#fff' : null));
    c.globalAlpha = 1;
    const fired = B.t - (B.shotAt ?? -9);
    if ((move == 'shoot' && fired < .11) || (move == 'cast' && B.t - since > .14 && B.t - since < .3)) { // muzzle flash
      const k = move == 'shoot' ? fired / .11 : .5, { x: mx, y: my } = muzzle;
      bloom(c, mx, my, 22 * (1 - k * .5), '#7ff0ff', 1);
      if (!calm) for (let i = 0; i < 7; i++) { const a = (i - 3) * .36 + rand(i + Math.floor(B.t * 30)) * .2; fade(c, 1 - k * .6, () => needle(c, mx, my, a, 1, (i == 3 ? 24 : 10 + rand(i + 4) * 7) * (1 - k * .4), 3.6, i % 2 ? '#8ffaf2' : '#fff')); }
      twinkle(c, mx, my, 10 * (1 - k * .5), '#fff');
    }
    if (B.p.shell > 0) { halo(c, px, py - tall * .55, tall * .62, tall * .7, '#5dffa8', 2.5); halo(c, px, py - tall * .55, tall * .5, tall * .58, '#fff', 1); }
    if (B.p.haste > 0) halo(c, px, py, 20, 7, '#38e1ff', 2.5);
    if (B.p.st > 0) for (let i = 0; i < 3; i++) { const a = B.t * 5 + i * 2.1; box(c, '#ffd23f', px + Math.cos(a) * 10, py - tall * 1.2 + Math.sin(a) * 3, 3, 3); }
  } };
  const shots = B.pr.map(q => { const lane = q.c, row = q.y + q.v * ahead; return { z: lane + .1, f() {
    const x = Math.round(X(row, lane)), y = Math.round(Y(lane) - (q.k == 'ball' || q.k == 'heavy' ? height : 15));
    if (!['letter', 'dart'].includes(q.k)) return bolt(c, x, y, q.v < 0 ? 1 : -1, q.side, B.t);
    if (!calm) bloom(c, x, y, 11, '#ffb52e', .55);
    if (q.k == 'letter') { box(c, INK, x - 7, y - 5, 14, 10); box(c, '#fff', x - 6, y - 4, 12, 8); for (let i = 0; i < 6; i++) { box(c, INK, x - 6 + i, y - 4 + i * .7, 1, 1); box(c, INK, x + 5 - i, y - 4 + i * .7, 1, 1); } }
    else spr(c, q.k, x, y + 7, 22, { px: 22, flat: 1 });
  } }; });
  for (const o of [...foes, ...blocks, you, ...shots].sort((a, b) => a.z - b.z)) o.f();

  const spot = ([l, r]) => ({ x: X(r, l), y: Y(l) });
  for (const f of B.fx) {
    if (!f.seen && (f.die || f.boom)) { f.seen = 1; B.punch = { at: B.t, x: X(f.y, f.x), y: Y(f.x) - 25, k: .07 }; }
    if (f.use) chipEffect(c, f.use, Math.min(1, f.t / .8), { w, h, top: gy, bottom: gy + LANES * TH, me: spot([f.l, f.r]), cells: (f.at || []).map(spot), laneY: l => Y(l) });
    else if (f.mark) { const q = spot(f.mark), k = f.t / f.time; fade(c, .9, () => { halo(c, q.x, q.y - 4, 30 - k * 18, 13 - k * 8, '#ff7a2f', 3); halo(c, q.x, q.y - 4, 30, 13, '#ffd23f', 1); }); }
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
  if (!calm) neonBloom(c, w, h);
  if (B.p.fl > 0 && !calm) {
    const g = c.createRadialGradient(w / 2, h / 2, h * .35, w / 2, h / 2, w * .62); g.addColorStop(0, '#ff3b3000'); g.addColorStop(1, '#ff3b30');
    fade(c, B.p.fl / .15 * .7, () => { c.fillStyle = g; c.fillRect(0, 0, w, h); });
  }
  hud(c, B, w);
  chipBar(c, B.p, w, h, B.t, calm);

  // ---------- Banners
  const chip = B.fx.findLast(f => f.name), big = B.fx.findLast(f => f.ult);
  if (big) { // an Ultima is announced large, across the middle
    const mid = gy + TH * 1.5 - 6, k = Math.min(1, big.t * 8, (1.3 - big.t) * 5);
    fade(c, Math.max(0, k), () => { box(c, '#14081cd0', 0, mid - 13, w, 26); box(c, big.col, 0, mid - 13, w, 2); box(c, big.col, 0, mid + 11, w, 2); title(c, big.ult.toUpperCase(), w / 2, mid, 20); });
  } else if (chip) {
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

// ---------- The display over the 3D battle, in CSS pixels. Every panel is the same cut-cornered frame as the buttons
// (hud.css): health and parts top left, a plate for each rival top right, the RAM Bar over the scripts.
// No text is smaller than 10px, and nothing sits on the tiles.
const EDGE = '#5fc8f0';
const cut = (c, x, y, w, h, k = 8) => { c.beginPath(); c.moveTo(x + k, y); c.lineTo(x + w, y); c.lineTo(x + w, y + h - k); c.lineTo(x + w - k, y + h); c.lineTo(x, y + h); c.lineTo(x, y + k); c.closePath(); };
function plate(c, x, y, w, h, edge = EDGE, k = 8) {
  const g = c.createLinearGradient(0, y, 0, y + h); g.addColorStop(0, '#10223cec'); g.addColorStop(1, '#050a14ec');
  cut(c, x, y, w, h, k); c.fillStyle = g; c.fill(); c.strokeStyle = edge; c.lineWidth = 1.5; c.lineJoin = 'miter'; c.stroke();
}
const word = (c, str, x, y, size, col, align = 'left', italic = '') => { c.font = `${italic} 900 ${size}px Figtree, system-ui, sans-serif`; c.textAlign = align; c.textBaseline = 'middle'; c.fillStyle = col; c.fillText(str, x, y); };
const lean = (c, x, y, w, h) => { const s = h * .5; c.beginPath(); c.moveTo(x + s, y); c.lineTo(x + w + s, y); c.lineTo(x + w - s, y + h); c.lineTo(x - s, y + h); c.closePath(); };
/** A slanted bar in `parts` segments. ghost: health just lost, still white. A spark marks where it stands now. */
function meter(c, x, y, w, h, k, col, hot, ghost = k, parts = 10) {
  lean(c, x, y, w, h); c.fillStyle = '#02050c'; c.fill(); c.strokeStyle = '#ffffff55'; c.lineWidth = 1; c.stroke();
  if (ghost > k) { lean(c, x + 1, y + 1.5, (w - 2) * ghost, h - 3); c.fillStyle = '#fff'; c.fill(); }
  if (k > 0) {
    const g = c.createLinearGradient(x, 0, x + w * k, 0); g.addColorStop(0, col); g.addColorStop(1, hot);
    lean(c, x + 1, y + 1.5, Math.max(2, (w - 2) * k), h - 3); c.fillStyle = g; c.fill();
  }
  c.strokeStyle = '#02050c'; c.lineWidth = 1.4; c.beginPath(); for (let i = 1; i < parts; i++) { const at = x + w * i / parts; c.moveTo(at + h * .5, y + 1); c.lineTo(at - h * .5, y + h - 1); } c.stroke();
  if (k > 0 && k < 1) { const at = x + w * k; c.strokeStyle = '#fff'; c.lineWidth = 2; c.beginPath(); c.moveTo(at + h * .7, y - 1.5); c.lineTo(at - h * .7, y + h + 1.5); c.stroke(); }
}
const BOLT = [[.6, 0], [.12, .56], [.44, .56], [.34, 1], [.88, .4], [.55, .4], [.74, 0]];
const boltAt = (c, x, y, s, col) => { c.beginPath(); BOLT.forEach(([a, b], i) => c[i ? 'lineTo' : 'moveTo'](x + (a - .5) * s, y + (b - .5) * s)); c.closePath(); c.fillStyle = col; c.fill(); };
// Health that was just lost stays white for a moment, then drains.
const drain = (u, t) => { const s = u.shown ??= { hp: u.hp, t }; const dt = Math.min(.1, Math.max(0, t - s.t)); s.t = t; s.hp = Math.max(u.hp, s.hp - u.max * dt * .55); return Math.max(0, s.hp / u.max); };
/** A small square sign: a status on a fighter. */
function sign(c, x, y, col, draw) { c.fillStyle = '#05080f'; c.strokeStyle = col; c.lineWidth = 1.2; cut(c, x, y, 13, 13, 4); c.fill(); c.stroke(); draw(x + 6.5, y + 6.5); }
const ring = (c, col, r) => (x, y) => { c.strokeStyle = col; c.lineWidth = 1.6; c.beginPath(); c.arc(x, y, r, 0, 7); c.stroke(); };

function you(c, p, t, width) {
  const k = Math.max(0, p.hp / p.max), low_ = k <= .3, x = 6, y = 5, w = width, h = 40;
  plate(c, x, y, w, h, low_ ? '#ff6a5c' : EDGE);
  // the crest: your Digitar's helmet
  cut(c, x + 4, y + 4, 32, 32, 8); c.fillStyle = '#123a63'; c.fill(); c.strokeStyle = '#cfeeff'; c.lineWidth = 1.2; c.stroke();
  const cx = x + 20, cy = y + 20;
  c.fillStyle = '#e8f4fb'; c.beginPath(); c.moveTo(cx - 10, cy + 3); c.quadraticCurveTo(cx - 11, cy - 12, cx, cy - 12); c.quadraticCurveTo(cx + 11, cy - 12, cx + 10, cy + 3); c.lineTo(cx + 6, cy + 11); c.lineTo(cx - 6, cy + 11); c.closePath(); c.fill();
  c.fillStyle = low_ ? '#ff5a4a' : '#22c8ff'; c.beginPath(); c.moveTo(cx - 8, cy - 3); c.lineTo(cx + 8, cy - 3); c.lineTo(cx + 5, cy + 3); c.lineTo(cx - 5, cy + 3); c.closePath(); c.fill();
  c.fillStyle = '#1b4f86'; c.fillRect(cx - 2, cy - 12, 4, 9); c.fillRect(cx - 4, cy + 6, 8, 2);
  for (const s of [-1, 1]) { c.fillStyle = '#2f8cff'; c.beginPath(); c.moveTo(cx + s * 9, cy - 4); c.lineTo(cx + s * 15, cy - 13); c.lineTo(cx + s * 13, cy + 5); c.lineTo(cx + s * 9, cy + 5); c.closePath(); c.fill(); }
  word(c, String(Math.max(0, Math.ceil(p.hp))), x + 68, y + 12.5, 16, low_ ? '#ff8a72' : '#fff', 'right', 'italic');
  meter(c, x + 76, y + 6, w - 86, 12, k, low_ ? '#ff5a4a' : '#2f8cff', low_ ? '#ffb52e' : '#8ff4ff', drain(p, t));
  if (p.st > 0) sign(c, x + w + 5, y + 1, '#ffd23f', (a, b) => boltAt(c, a, b, 10, '#ffd23f'));
  if (p.inv > .5) sign(c, x + w + 5, y + (p.st > 0 ? 17 : 1), '#8ff4ff', ring(c, '#8ff4ff', 3.4));
  if (!p.bot) return;
  const each = (w - 46) / 4;
  SLOTS.forEach((slot, i) => {
    const part = p.bot[slot], left = part.armor / part.max, px = x + 41 + i * each;
    word(c, ['HD', 'RA', 'LA', 'LG'][i], px, y + 30, 10, left ? '#c4def0' : '#ff5a4a');
    c.fillStyle = '#02050c'; c.fillRect(px + 16, y + 27, each - 20, 6);
    c.fillStyle = left > .5 ? '#ffd23f' : '#ff7a3c'; c.fillRect(px + 17, y + 28, Math.max(0, each - 22) * left, 4);
    if (!left) { c.strokeStyle = '#ff5a4a'; c.lineWidth = 1.5; c.beginPath(); c.moveTo(px + 16, y + 33); c.lineTo(px + each - 4, y + 27); c.stroke(); }
  });
}
// The plate for a rival, top right so it never covers a fighter: level, name, health, stunned and ready to debug.
function foePlate(c, e, y, t, w, width, calm) {
  const name = e.k ? CR[e.k]?.n || e.k : 'Rival', level = e.boss ? '★' : e.k ? e.level || Math.max(1, Math.round((e.max / (CR[e.k].hp * 10) - 1) / .06) + 1) : 0, k = Math.max(0, e.hp / e.max), daze = !!e.k && low(e);
  const x = w - width - 6, h = e.boss ? 40 : 34;
  plate(c, x, y, width, h, daze ? '#5dff94' : '#ff6a70');
  const cx = x + width - 18, cy = y + h / 2; c.beginPath(); c.moveTo(cx, cy - 13); c.lineTo(cx + 12, cy); c.lineTo(cx, cy + 13); c.lineTo(cx - 12, cy); c.closePath(); c.fillStyle = '#2a0a12'; c.fill(); c.strokeStyle = '#ffd9dc'; c.lineWidth = 1.2; c.stroke();
  word(c, String(level || 'VS'), cx, cy + .5, 12, '#fff', 'center');
  word(c, name, x + width - 36, y + 11, 12, '#ffe9ea', 'right', 'italic');
  meter(c, x + 12, y + 19, width - 50, h - 24, k, daze ? '#ffb52e' : '#ff2438', daze ? '#ffe27a' : '#ff6a5c', drain(e, t), e.boss ? 16 : 10);
  let at = x + 8;
  if (e.st > 0) { sign(c, at, y + 4, '#ffd23f', (a, b) => boltAt(c, a, b, 10, '#ffd23f')); at += 16; }
  if (daze) sign(c, at, y + 4, '#5dff94', ring(c, '#5dff94', 3.4 + (calm ? 0 : Math.sin(t * 7) * .6)));
  return h + 4;
}
// One slim yellow bar is the only place energy is shown; six cuts mark the points. When full, lightning runs out of it.
function ramBar(c, p, r, t, calm) {
  const k = Math.max(0, Math.min(1, p.ch / 6)), full = k >= 1, h = 11, x = r.x + 80, w = r.width - 86, y = r.y + (r.height - h) / 2;
  plate(c, r.x + 2, r.y + 1, r.width - 4, r.height - 2, full ? '#ffd23f' : EDGE, 7);
  boltAt(c, r.x + 15, r.y + r.height / 2, 15, '#ffd23f');
  word(c, 'RAM BAR', r.x + 24, r.y + r.height / 2 + .5, 10, '#fff', 'left', 'italic');
  meter(c, x, y, w, h, k, '#e09a10', '#ffe37a', k, 6);
  if (!k || calm) return;
  c.save(); c.globalCompositeOperation = 'lighter';
  const tip = x + w * k; if (!full) bloom(c, tip, y + h / 2, 11, '#ffd97a', .8);
  const beat = Math.floor(t * 13);
  for (let s = 0; s < (full ? 3 : 1); s++) {
    const from = full ? x + rand(beat + s * 9) * w * .4 : Math.max(x, tip - 60), to = full ? from + w * (.35 + rand(beat + s) * .4) : tip + 6, n = 12;
    c.beginPath(); for (let i = 0; i <= n; i++) c.lineTo(from + (to - from) * i / n, y + h / 2 + (rand(beat * 31 + s * 101 + i) - .5) * (full ? 18 : 10) * Math.sin(i / n * Math.PI));
    c.strokeStyle = '#ff9d1e80'; c.lineWidth = 3.5; c.stroke(); c.strokeStyle = '#fff3c0'; c.lineWidth = 1.1; c.stroke();
  }
  c.restore();
}
function shout(c, str, x, y, size, k, top, foot) {
  c.save(); c.translate(x, y); c.scale(1 + (1 - k) * .8, 1 + (1 - k) * .8); c.globalAlpha = k; c.transform(1, 0, -.1, 1, 0, 0);
  c.font = `italic 900 ${size}px Figtree, system-ui, sans-serif`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.lineJoin = 'round';
  c.fillStyle = '#7a1fa8'; c.fillText(str, size * .05, size * .07); c.strokeStyle = '#12061f'; c.lineWidth = size * .13; c.strokeText(str, 0, 0);
  const g = c.createLinearGradient(0, -size * .45, 0, size * .45); g.addColorStop(0, top); g.addColorStop(1, foot); c.fillStyle = g; c.fillText(str, 0, 0); c.restore();
}
/** heads: [{ u, x, y }] from the stage. bar: where the page keeps room for the RAM Bar. */
export function paintHud(c, B, w, h, { calm, heads, bar }) {
  const tall = h > w, mid = tall ? h * .16 : h * .2;
  const mine = Math.min(232, w * .54), theirs = Math.min(206, w * .4);
  if (B.t > .5 && !B.over) {
    const rivals = heads.filter(q => !q.u.clone).sort((a, b) => a.u.c - b.u.c || a.u.r - b.u.r);
    let y = 5; for (const { u } of rivals) y += foePlate(c, u, y, B.t, w, theirs, calm);
    // with more than one rival, a short bar over each head says which plate is whose
    if (rivals.length > 1) for (const { u, x, y: top } of rivals) meter(c, x - 18, Math.max(3, top), 36, 6, u.hp / u.max, '#ff2438', '#ff6a5c', u.hp / u.max, 4);
  }
  you(c, B.p, B.t, mine); if (!B.over) ramBar(c, B.p, bar, B.t, calm);
  const big = B.fx.findLast(f => f.ult);
  if (big && !B.over) shout(c, big.ult.toUpperCase() + '!', w / 2, mid, Math.min(44, w * .1), Math.max(0, Math.min(1, big.t * 8, (1.3 - big.t) * 5)), '#fff', big.col);
  if (B.t < .6) shout(c, 'JACK IN!', w / 2, mid, Math.min(w > h ? 34 : 46, w * .1), Math.min(1, B.t * 9, (.6 - B.t) * 9), '#fff', '#7fdcff'); // gone before the first warning
  if (B.over) {
    const got = B.won?.at(-1)?.[1]; B.overAt ??= B.t + (got ? .9 : .5);
    document.getElementById('res')?.classList.toggle('won', !B.lost);
    const k = Math.max(0, Math.min(1, (B.t - B.overAt) * 6)); if (k) shout(c, B.lost ? 'SIGNAL LOST' : got ? 'DEBUGGED!' : 'DELETED!', w / 2, mid, Math.min(54, w * .11), k, '#fff', B.lost ? '#ff6a5c' : got ? '#8dff9f' : '#ffd23f');
  }
}
