// What each chip looks like. u is the age of the effect from 0 to 1. `p` gives screen positions:
// p.me {x,y} the user's feet, p.lane the user's lane, p.cells [{x,y}] the panels the rules hit.
import { spr } from './art.js';

const INK = '#14081c';
const box = (c, col, x, y, w, h) => { c.fillStyle = col; c.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h)); };
const ring = (c, col, x, y, rx, ry, n = 20) => { for (let i = 0; i < n; i++) { const a = i * Math.PI * 2 / n; box(c, col, x + Math.cos(a) * rx - 1, y + Math.sin(a) * ry - 1, 2, 2); } };
const plus = (c, col, x, y) => { box(c, INK, x - 3, y - 2, 7, 5); box(c, INK, x - 2, y - 3, 5, 7); box(c, col, x - 2, y - 1, 5, 3); box(c, col, x - 1, y - 2, 3, 5); };
const some = i => { let n = Math.imul(i * 374761 + 7, 1274126177); n ^= n >>> 15; n = Math.imul(n, -2048144777); return ((n ^ (n >>> 13)) >>> 0) / 4294967296; };

const FX = {
  dart(c, u, p) { for (let i = 0; i < 5; i++) box(c, '#fff', p.me.x + 14 + u * 150 - i * 9, p.me.y - 22 + i % 3 * 5, 8, 1); },
  bollard(c, u, p) { ring(c, '#cfd8e3', p.me.x + 34, p.me.y + 2, 6 + u * 16, 3 + u * 5, 12); },
  puddle(c, u, p) {
    for (const q of p.cells) { ring(c, '#8fd3d6', q.x, q.y - 3, 3 + u * 17, 2 + u * 8); ring(c, '#fff', q.x, q.y - 3, u * 10, u * 5, 10); for (let i = 0; i < 4; i++) box(c, '#8fd3d6', q.x - 12 + i * 8, q.y - 4 - Math.sin(u * Math.PI) * (8 + i % 2 * 6), 2, 4); }
  },
  espresso(c, u, p) {
    for (let i = 0; i < 9; i++) { const k = (u * 1.6 + some(i)) % 1; plus(c, i % 2 ? '#ffd23f' : '#8effa0', p.me.x - 18 + some(i + 9) * 36, p.me.y - k * 44); }
    ring(c, '#8effa0', p.me.x, p.me.y, 18 - u * 8, 6 - u * 3);
  },
  lamp(c, u, p) {
    const x = p.me.x + 14, y = p.me.y - 20, t = Math.max(1, 13 * (1 - u)) + (Math.floor(u * 30) % 2) * 2;
    box(c, '#ffb52e', x, y - t / 2 - 2, p.w - x, t + 4); box(c, '#ffd23f', x, y - t / 2, p.w - x, t); box(c, '#fff', x, y - t / 5, p.w - x, t / 2.5);
    ring(c, '#fff', x, y, 6 + u * 10, 6 + u * 10, 14);
  },
  sweep(c, u, p) {
    if (!p.cells.length) return;
    const x = p.cells[0].x, top = p.top - 16, bottom = p.bottom + 6, head = top + (bottom - top) * Math.min(1, u * 1.8);
    for (let y = top; y < head; y += 3) { const bend = Math.sin((y - top) / (bottom - top) * Math.PI) * 16; box(c, head - y < 14 ? '#fff' : '#ffb52e', x + bend - 6, y, 9, 2); box(c, '#e8503a', x + bend - 10, y, 4, 2); }
  },
  roadworks(c, u, p) {
    for (const q of p.cells) {
      const fall = Math.min(1, u * 1.7), y = q.y - 8 - (1 - fall * fall) * 90;
      spr(c, 'roadworks', q.x, y + 8, 30, { px: 30, flat: 1 });
      if (fall == 1) ring(c, '#ffd23f', q.x, q.y - 3, (u - .59) * 70, (u - .59) * 28, 16);
    }
  },
  gust(c, u, p) {
    for (let i = 0; i < 26; i++) { const x = ((some(i) + u * 1.7) % 1.2 - .1) * p.w, y = p.top - 30 + some(i + 40) * (p.bottom - p.top + 34); box(c, i % 3 ? '#cfeff5' : '#fff', x, y + Math.sin(x / 12) * 3, 10 + some(i + 7) * 14, 1); }
  },
  conelet(c, u, p) { for (let i = 0; i < 3; i++) ring(c, '#ff8a3d', p.me.x + 10, p.me.y - 20, 4 + u * 14 + i * 3, 4 + u * 14 + i * 3, 8); },
  metermite(c, u, p) {
    for (const q of p.cells) {
      const x = q.x, y = q.y - 34, a = u * 14;
      box(c, INK, x - 10, y - 10, 21, 21); box(c, '#ffd23f', x - 9, y - 9, 19, 19); box(c, '#fff3ea', x - 7, y - 7, 15, 15);
      for (let i = 1; i < 6; i++) { box(c, INK, x + Math.sin(a) * i, y - Math.cos(a) * i, 1, 1); box(c, '#e8503a', x + Math.sin(a / 6) * i * .7, y - Math.cos(a / 6) * i * .7, 1, 1); }
    }
  },
  hydratoad(c, u, p) {
    for (const q of p.cells) { const h = Math.sin(Math.min(1, u * 1.3) * Math.PI) * 40; box(c, '#2391a0', q.x - 9, q.y - h, 18, h); box(c, '#8fd3d6', q.x - 6, q.y - h - 3, 12, h); box(c, '#fff', q.x - 2, q.y - h - 6, 4, h * .7); for (let i = 0; i < 4; i++) box(c, '#8fd3d6', q.x - 14 + i * 9, q.y - h - 8 - i % 2 * 5, 3, 3); }
  },
  postling(c, u, p) { for (let i = 0; i < 6; i++) { const k = (u * 1.5 + i / 6) % 1, x = p.me.x + 10 + k * 40, y = p.me.y - 26 - Math.sin(k * Math.PI) * 22; box(c, INK, x - 4, y - 3, 9, 7); box(c, '#fff', x - 3, y - 2, 7, 5); } },
  signalynx(c, u, p) {
    c.globalAlpha = .35 * (1 - u); box(c, '#ff5a4a', 0, 0, p.w, p.h); c.globalAlpha = 1;
    const x = p.w / 2, y = p.top - 34;
    box(c, INK, x - 25, y - 9, 50, 19);
    ['#ff5a4a', '#ffb52e', '#8effa0'].forEach((col, i) => box(c, Math.min(2, Math.floor(u * 3)) == 2 - i ? col : '#4b4a63', x - 21 + i * 15, y - 5, 11, 11));
  },
  tramipede(c, u, p) {
    for (const lane of [0, 1, 2]) { const x = -70 + u * (p.w + 140) - lane * 14, y = p.laneY(lane); for (let i = 0; i < 6; i++) box(c, '#ffd23f', x - 34 - i * 12, y - 26 + i % 3 * 8, 10, 1); spr(c, 'tramipede', x, y, 40, { px: 40, pose: 'strike', flat: 1 }); }
  }
};
export const chipEffect = (c, key, u, p) => FX[key]?.(c, u, p);
