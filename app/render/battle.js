// The battle stage, painted at handheld size. Board rows run left to right (yours are the left three),
// board lanes top to bottom. No game rules here: it only shows the state it is given.
import { LANES } from '../../core/battle.js';
import { low } from '../../core/content.js';
import { spr, botKey } from './art.js';
import { SLOTS, STOCK } from '../../core/parts.js';
import { chipEffect } from './effects.js';
import { stage } from './stages.js';
import { text, textWidth } from './font.js';

const TW = 40, TH = 24, INK = '#14081c';
const box = (c, col, x, y, w, h) => { c.fillStyle = col; c.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h)); };
const some = (a, b) => { let n = Math.imul(a * 374761 + b * 668265 + 7, 1274126177); n ^= n >>> 15; n = Math.imul(n, -2048144777); return ((n ^ (n >>> 13)) >>> 0) / 4294967296; };

// ---------- Panels
function panel(c, x, y, mine) {
  const [rim, top, bottom, side] = mine ? ['#8ffaf2', '#2fb3c0d9', '#135866e6', '#0b3442'] : ['#ffb0c8', '#dd5580d9', '#73204ae6', '#461230'];
  const slab = (yy, hh, fill) => { c.fillStyle = fill; c.beginPath(); c.roundRect(x + 1, yy, TW - 2, hh, 4); c.fill(); };
  slab(y + 3, TH - 4, side);
  const g = c.createLinearGradient(0, y, 0, y + TH - 4); g.addColorStop(0, top); g.addColorStop(1, bottom);
  slab(y + 1, TH - 5, g);
  c.strokeStyle = rim; c.lineWidth = .8; c.beginPath(); c.roundRect(x + 1.5, y + 1.5, TW - 3, TH - 6, 4); c.stroke();
  c.globalAlpha = .28; c.beginPath(); c.roundRect(x + 6, y + 5, TW - 12, TH - 13, 3); c.stroke(); c.globalAlpha = 1;
}
const glow = (c, x, y, col, a, n = 2) => { c.globalAlpha = a; box(c, col, x + n, y + n, TW - 2 * n, TH - 5 - 2 * n); c.globalAlpha = 1; };

// ---------- Effects
function orb(c, x, y, way, t) {
  for (let i = 5; i; i--) box(c, i > 2 ? '#e8503a' : '#ffb52e', x + way * i * 4 - 1, y - (i > 3 ? 0 : 1), 3, i > 3 ? 1 : 3);
  const r = Math.floor(t * 20) % 2 ? 4 : 3;
  box(c, INK, x - r - 1, y - r, 2 * r + 2, 2 * r); box(c, '#ffd23f', x - r, y - r + 1, 2 * r, 2 * r - 2); box(c, '#ffd23f', x - r + 1, y - r, 2 * r - 2, 2 * r); box(c, '#fff', x - 2, y - 2, 3, 3);
}
function star(c, x, y, k) {
  const p = 3 + k * 10, len = Math.max(1, 7 * (1 - k));
  for (let i = 0; i < 8; i++) for (let j = 0; j < len; j++) {
    const a = i * Math.PI / 4 + .4, q = p + j;
    box(c, j < len / 2 ? '#fff' : '#ffd23f', x + Math.cos(a) * q - 1, y + Math.sin(a) * q - 1, 2, 2);
  }
}
function boom(c, x, y, t) {
  for (let i = 0; i < 6; i++) {
    const k = t * 2.2 - i * .12; if (k < 0 || k > 1) continue;
    const bx = x + (some(i, 3) - .5) * 30, by = y + (some(i, 4) - .6) * 26, r = Math.round(3 + k * 9);
    for (let a = 0; a < 12; a++) { const q = a * Math.PI / 6; box(c, k < .4 ? '#fff' : k < .7 ? '#ffd23f' : '#e8503a', bx + Math.cos(q) * r - 1, by + Math.sin(q) * r * .8 - 1, 3, 3); }
    if (k < .35) box(c, '#fff', bx - r / 2, by - r / 2, r, r);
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
// A debugged Hexling breaks into strips that slide apart. A tamed one folds into a chip.
function defeat(c, f, x, y, calm) {
  const size = f.die == 'tramipede' ? 54 : 44, k = f.t / .9;
  if (f.caught) {
    const s = Math.max(0, 1 - k * 1.6);
    if (s > 0) spr(c, f.die, x, y - (1 - s) * 20, size * s, { px: size, white: Math.floor(f.t * 20) % 2 });
    else { const up = y - 24 - (k - .62) * 20; box(c, INK, x - 9, up - 11, 18, 23); box(c, '#ffd23f', x - 8, up - 10, 16, 21); box(c, '#2c4a63', x - 6, up - 8, 12, 12); spr(c, f.die, x, up + 3, 11, { px: 14, flat: 1 }); }
    return;
  }
  if (calm) return;
  for (let i = 0; i < 9; i++) {
    const top = y + 8 - (i + 1) * 8, slide = (i % 2 ? 1 : -1) * k * k * 44;
    c.save(); c.beginPath(); c.rect(x + slide - 45, top, 90, Math.max(1, 8 * (1 - k))); c.clip();
    spr(c, f.die, x + slide, y, size, { px: size, white: Math.floor(f.t * 24) % 2, pose: 'wind', flat: 1 }); c.restore();
  }
}
// Charge gauge across the top, with the names of the Hexlings still standing.
function hud(c, B, w) {
  const ch = B.p.ch, x = 58, wide = Math.min(w - x - 6, 180), full = ch >= 6;
  box(c, INK, x - 1, 3, wide + 2, 13); box(c, '#8fd3d6', x, 4, wide, 11); box(c, '#16273a', x + 1, 5, wide - 2, 9);
  const seg = (wide - 4) / 6;
  for (let i = 0; i < 6; i++) {
    const k = Math.max(0, Math.min(1, ch - i)), sx = x + 2 + i * seg;
    box(c, '#3b2a4a', sx, 6, seg - 1, 7);
    if (k <= 0) continue;
    const flash = full && Math.floor(B.t * 6) % 2;
    box(c, flash ? '#fff' : k < 1 ? '#7c6a9a' : '#ffd23f', sx, 6, (seg - 1) * k, 7); box(c, '#ffffff80', sx, 7, (seg - 1) * k, 1);
  }
  text(c, full ? 'FULL' : String(Math.floor(ch)), x + wide - 4, 18, { col: full ? '#ffd23f' : '#8fd3d6', align: 'right' });
  if (B.p.bot) SLOTS.forEach((k, i) => {
    const part = B.p.bot[k], left = part.armor / part.max, y = 26 + i * 9;
    text(c, ['HD', 'RA', 'LA', 'LG'][i], 5, y, { col: left ? '#cfd8e3' : '#ff5a4a' });
    box(c, INK, 19, y + 1, 28, 5); box(c, '#3b2a4a', 20, y + 2, 26, 3); box(c, left > .5 ? '#8effa0' : '#ffb52e', 20, y + 2, 26 * left, 3);
  });
  B.en.filter(e => e.k).forEach((e, i) => text(c, e.k, w - 6, 28 + i * 10, { align: 'right' }));
}
const hpNumber = (c, hp, x, y, danger) => text(c, Math.max(0, Math.ceil(hp)), x, y, { col: danger ? '#ffd23f' : '#fff', align: 'center' });

export function paintBattle(c, B, w, h, { calm, ahead }) {
  const gx = Math.round((w - TW * 6) / 2), gy = h - TH * LANES - Math.max(6, Math.min(Math.round(h * .24), (h - TH * LANES - 46) / 2 | 0));
  const X = r => gx + (5.5 - r) * TW, Y = l => gy + l * TH + 14, now = calm ? 0 : B.t;
  stage(c, B.zone, w, h, gy + 8, now);
  c.save();
  if (B.sh > 0 && !calm) c.translate(Math.round(Math.random() * 4 - 2), Math.round(Math.random() * 4 - 2));
  const at = (l, r) => [gx + (5 - r) * TW, gy + l * TH];
  for (let l = 0; l < LANES; l++) for (let r = 0; r < 6; r++) panel(c, ...at(l, r), r >= 3);
  // your own panel, then warnings (blinking faster as they run out), then beams
  glow(c, ...at(B.p.c, B.p.r), '#fff', .22);
  for (const t of B.tel) {
    const k = 1 - t.t / t.m, on = Math.floor(k * k * 14) % 2 == 0;
    for (const [l, r] of t.cells) { glow(c, ...at(l, r), on ? '#ffd23f' : '#ff7a2e', .45 + k * .4, 2); glow(c, ...at(l, r), '#e8503a', k, 3 + Math.round((1 - k) * 8)); }
  }
  for (const f of B.fx) if (f.cells) for (const [l, r] of f.cells) { const [x, y] = at(l, r); glow(c, x, y, f.col, 1 - f.t / .28, 1); glow(c, x, y, '#fff', (1 - f.t / .28) * .7, 6); }

  const foes = B.en.map(e => ({ z: e.x, f() {
    const x = X(e.y), y = Y(e.x), rival = !e.k, big = e.k == 'tramipede', size = big ? 70 : 58;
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
  const blocks = B.blk.map(b => ({ z: b.c - .1, f() { b.born ??= B.t; spr(c, 'bollard', X(2.55), Y(b.c) - (calm ? 0 : Math.max(0, .18 - (B.t - b.born)) * 300), 26, { px: 26 }); } }));
  const bot = B.p.bot, fitted = bot ? Object.fromEntries(SLOTS.map(k => [k, bot[k].set])) : STOCK;
  const broken = bot ? SLOTS.filter(k => !bot[k].armor) : [];
  const you = { z: B.p.x, f() {
    const x = X(B.p.y), y = Y(B.p.x), moving = Math.abs(B.p.x - B.p.c) + Math.abs(B.p.y - B.p.r) > .12;
    const casting = B.cast > 0, hurt = B.p.fl > 0 || B.lost, won = B.over && !B.lost;
    const frame = won ? 'win' : casting && !hurt ? (B.skill > 0 ? 'skill' : 'cast') : '';
    const pose = hurt ? 'hurt' : !calm && !casting ? ['', 'b*.5', 'b', 'b*.5'][Math.floor(B.t * 5) % 4] : '';
    const key = botKey(fitted, broken, frame);
    if (moving && !calm) { c.globalAlpha = .35; spr(c, key, x + (B.p.y - B.p.r) * 16, y - (B.p.x - B.p.c) * 10, 44, { px: 44, flat: 1 }); c.globalAlpha = 1; }
    if (B.p.inv > 0 && B.p.fl <= 0 && Math.floor(B.t * 16) % 2) c.globalAlpha = .4;
    appear(c, B.t, x, y, () => spr(c, key, x - (casting && B.cast > .12 ? 2 : 0) - (hurt ? 3 : 0), y, 44, { px: 44, white: B.p.fl > .08, pose }));
    if (casting && B.cast > .09 && !hurt && !won) { glint(c, x + 21, y - 20, B.t); box(c, '#fff', x + 26, y - 21, 7, 2); }
    c.globalAlpha = 1;
  } };
  const shots = B.pr.map(q => { const lane = q.c, row = q.y + q.v * ahead; return { z: lane + .1, f() {
    const x = Math.round(X(row)), y = Math.round(Y(lane) - 15);
    if (q.k == 'ball') orb(c, x, y, Math.sign(q.v) || 1, B.t);
    else if (q.k == 'letter') { box(c, INK, x - 7, y - 5, 14, 10); box(c, '#fff', x - 6, y - 4, 12, 8); for (let i = 0; i < 6; i++) { box(c, INK, x - 6 + i, y - 4 + i * .7, 1, 1); box(c, INK, x + 5 - i, y - 4 + i * .7, 1, 1); } }
    else spr(c, q.k, x, y + 7, 22, { px: 22, flat: 1 });
  } }; });
  for (const o of [...foes, ...blocks, you, ...shots].sort((a, b) => a.z - b.z)) o.f();

  const spot = ([l, r]) => ({ x: X(r), y: Y(l) });
  for (const f of B.fx) {
    if (f.use) chipEffect(c, f.use, Math.min(1, f.t / .8), { w, h, top: gy, bottom: gy + LANES * TH, me: spot([f.l, f.r]), cells: (f.at || []).map(spot), laneY: l => Y(l) });
    else if (f.die) defeat(c, f, X(f.y), Y(f.x), calm);
    else if (f.spark && !calm) star(c, X(f.y), Y(f.x) - 16, f.t / .2);
    else if (f.boom && !calm) boom(c, X(f.y), Y(f.x) - 14, f.t);
    else if (f.bit && !calm) {
      const k = f.t / .8, x = X(f.y) + Math.cos(f.a) * f.v * TW * k, y = Y(f.x) - 14 + Math.sin(f.a) * f.v * 20 * k - Math.sin(k * Math.PI) * 14, z = k < .6 ? 4 : 2;
      box(c, INK, x - z / 2 - 1, y - z / 2 - 1, z + 2, z + 2); box(c, f.col, x - z / 2, y - z / 2, z, z);
    } else if (f.s !== undefined && (f.t < .5 || Math.floor(f.t * 20) % 2)) text(c, f.s, X(f.y), Y(f.x) - 34 - f.t * 18, { col: f.c, align: 'center' });
  }
  c.restore();
  hud(c, B, w);

  // ---------- Heads-up display
  const p = B.p, hp = String(Math.max(0, Math.ceil(p.hp))), bw = 46;
  box(c, INK, 3, 3, bw + 4, 19); box(c, '#8fd3d6', 4, 4, bw + 2, 17); box(c, '#16273a', 5, 5, bw, 15);
  text(c, hp, bw + 2, 7, { col: p.hp / p.max > .3 ? '#fff' : '#ff8a72', align: 'right' });
  text(c, 'HP', 8, 7, { col: '#8fd3d6', edge: null });
  box(c, p.hp / p.max > .3 ? '#7ff0ea' : '#ff8a72', 7, 16, (bw - 4) * Math.max(0, p.hp) / p.max, 2);
  const chip = B.fx.findLast(f => f.name);
  if (chip) {
    const n = textWidth(chip.name.replace('’', "'")), slide = Math.min(1, chip.t * 8);
    box(c, INK, 0, h - 14, (n + 14) * slide, 13); box(c, '#ffd23f', 0, h - 14, (n + 14) * slide, 1);
    if (slide == 1) text(c, chip.name, 6, h - 11);
  }
  if (B.t < .9) {
    const k = Math.min(1, B.t * 7), tall = Math.round(19 * k), mid = gy + TH * 1.5 - 6;
    box(c, '#14081cd0', 0, mid - tall / 2, w, tall); box(c, '#ffd23f', 0, mid - tall / 2, w, 1); box(c, '#ffd23f', 0, mid + tall / 2, w, 1);
    if (k == 1) text(c, 'JACK IN!', w / 2, mid - 6, { k: 2, col: '#ffd23f', align: 'center' });
  }
  if (B.over) {
    B.overAt ??= B.t;
    const k = Math.min(1, (B.t - B.overAt) * 4), word = B.lost ? 'SIGNAL LOST' : 'DEBUGGED!', mid = gy - 14;
    box(c, '#14081cd0', 0, mid - 12 * k, w, 24 * k); box(c, B.lost ? '#ff5a4a' : '#8effa0', 0, mid + 12 * k, w, 1);
    if (k == 1) text(c, word, w / 2, mid - 6, { k: 2, col: B.lost ? '#ff8a72' : '#8effa0', align: 'center' });
  }
}
