// What each chip looks like. u is the age of the effect from 0 to 1. `p` gives screen positions:
// p.me {x,y} the user's feet, p.lane the user's lane, p.cells [{x,y}] the panels the rules hit.
import { spr } from './art.js';
import { bloom, halo, needle, twinkle, fade, rand } from './shine.js';

const INK = '#14081c';
const box = (c, col, x, y, w, h) => { c.fillStyle = col; c.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h)); };
const ring = (c, col, x, y, rx, ry, n = 20) => { for (let i = 0; i < n; i++) { const a = i * Math.PI * 2 / n; box(c, col, x + Math.cos(a) * rx - 1, y + Math.sin(a) * ry - 1, 2, 2); } };
const plus = (c, col, x, y) => { box(c, INK, x - 3, y - 2, 7, 5); box(c, INK, x - 2, y - 3, 5, 7); box(c, col, x - 2, y - 1, 5, 3); box(c, col, x - 1, y - 2, 3, 5); };
const some = i => { let n = Math.imul(i * 374761 + 7, 1274126177); n ^= n >>> 15; n = Math.imul(n, -2048144777); return ((n ^ (n >>> 13)) >>> 0) / 4294967296; };

const FX = {
  dart(c, u, p) {
    for (let i = 0; i < 5; i++) { const x = p.me.x + 14 + u * 150 - i * 9, y = p.me.y - 22 + i % 3 * 5; needle(c, x, y, Math.PI, 0, 22, 3, '#8ffaf2'); needle(c, x, y, Math.PI, 0, 14, 1.4, '#fff'); }
    bloom(c, p.me.x + 14 + u * 150, p.me.y - 19, 15, '#8ffaf2', .9);
  },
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
    bloom(c, x, y, 26, '#ffd23f', 1 - u); c.globalAlpha = .3 * (1 - u); box(c, '#ffd23f', x, y - t, p.w - x, t * 2); c.globalAlpha = 1;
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
  voltpug(c, u, p) {
    for (const q of p.cells) for (let i = 0; i < 3; i++) {
      let x = p.me.x + 10, y = p.me.y - 22; c.strokeStyle = i ? '#ffd23f' : '#fff'; c.lineWidth = i ? 1.4 : .8; c.beginPath(); c.moveTo(x, y);
      for (let j = 1; j <= 8; j++) c.lineTo(x + (q.x - x) * j / 8, y + (q.y - 14 - y) * j / 8 + (j < 8 ? (rand(i * 9 + j + Math.floor(u * 24)) - .5) * 14 : 0));
      fade(c, 1 - u, () => c.stroke()); bloom(c, q.x, q.y - 14, 18, '#ffd23f', 1 - u);
    }
  },
  glitchsprout(c, u, p) {
    for (const q of p.cells) { const h = Math.sin(Math.min(1, u * 1.4) * Math.PI) * 30; for (let i = -1; i <= 1; i++) needle(c, q.x + i * 9, q.y - 2, -Math.PI / 2 + i * .25, 0, h - Math.abs(i) * 8, 7, i ? '#6fae72' : '#8effa0'); for (let i = 0; i < 4; i++) box(c, '#f7a8d0', q.x - 12 + i * 8, q.y - h - (i % 2) * 6, 3, 3); }
    for (let i = 0; i < 6; i++) plus(c, '#8effa0', p.me.x - 16 + some(i) * 32, p.me.y - ((u * 1.4 + some(i + 3)) % 1) * 40);
  },
  driftshell(c, u, p) {
    for (const lane of [0, 1, 2]) {
      const x = p.me.x + 36, y = p.laneY(lane) - 14, r = 6 + Math.min(1, u * 3) * 7;
      fade(c, 1.4 - u, () => { c.strokeStyle = '#8ffaf2'; c.lineWidth = 1.5; c.beginPath(); for (let i = 0; i < 6; i++) { const a = i * Math.PI / 3; c[i ? 'lineTo' : 'moveTo'](x + Math.cos(a) * r, y + Math.sin(a) * r); } c.closePath(); c.stroke(); });
      bloom(c, x, y, r * 1.6, '#38e1ff', (1 - u) * .7);
    }
  },
  voidphantom(c, u, p) {
    for (const q of p.cells) {
      for (let i = -1; i <= 1; i++) needle(c, q.x + i * 8, q.y - 18, 2.2, -22 * (1 - u), 24 * (1 - u * .5), 3.5 * (1 - u), i ? '#b56cff' : '#fff');
      for (let i = 0; i < 12; i++) fade(c, 1 - u, () => box(c, i % 3 ? '#b56cff' : '#f0a8ff', q.x + (rand(i) - .5) * 40 * (.3 + u), q.y - 16 + (rand(i + 20) - .5) * 34 * (.3 + u), 3, 3));
    }
  },
  pyrocore(c, u, p) {
    for (const q of p.cells) {
      bloom(c, q.x, q.y - 8, 30, '#ff7a2f', 1 - u);
      for (let i = 0; i < 6; i++) { const k = (u * 1.8 + rand(i)) % 1; needle(c, q.x - 14 + i * 5.6, q.y - 2 - k * 12, -Math.PI / 2, 0, (10 + rand(i + 4) * 20) * (1 - u), 5 * (1 - k), i % 2 ? '#ffd23f' : '#ff5a2a'); }
    }
    fade(c, 1 - u * 2, () => halo(c, p.me.x, p.me.y - 18, 6 + u * 40, 6 + u * 40, '#ffb52e', 2.5));
  },
  sonarfinch(c, u, p) {
    for (let i = 0; i < 3; i++) { const k = u * 1.6 - i * .22; if (k > 0 && k < 1) fade(c, 1 - k, () => halo(c, p.me.x + 10, p.me.y - 18, k * p.w * .7, k * 70, '#7ff5ff', 2)); }
    for (const q of p.cells) if (u > .35) fade(c, 1 - u, () => halo(c, q.x, q.y - 4, (u - .35) * 26, (u - .35) * 10, '#fff', 1.2));
  },
  tramipede(c, u, p) {
    for (const lane of [0, 1, 2]) { const x = -70 + u * (p.w + 140) - lane * 14, y = p.laneY(lane); for (let i = 0; i < 6; i++) box(c, '#ffd23f', x - 34 - i * 12, y - 26 + i % 3 * 8, 10, 1); spr(c, 'tramipede', x, y, 40, { px: 40, pose: 'strike', flat: 1 }); }
  }
};
// The new Scripts and the Ultimas reuse the pieces above.
const flare = (c, u, p, col) => { bloom(c, p.me.x, p.me.y - 18, 30 + u * 50, col, 1 - u); fade(c, 1 - u, () => { halo(c, p.me.x, p.me.y - 18, 6 + u * 46, 6 + u * 46, col, 3); halo(c, p.me.x, p.me.y - 18, 4 + u * 28, 4 + u * 28, '#fff', 1.5); }); };
// a column of light dropping on each tile that is hit
const pillars = (c, u, p, col) => { for (const q of p.cells) { const h = 120 * Math.min(1, u * 3), t = Math.max(1, 14 * (1 - u)); fade(c, 1 - u, () => { box(c, col, q.x - t / 2, q.y - h, t, h); box(c, '#fff', q.x - t / 6, q.y - h, t / 3, h); }); bloom(c, q.x, q.y - 6, 34, col, 1 - u); ring(c, col, q.x, q.y - 3, 6 + u * 22, 3 + u * 10); } };
Object.assign(FX, {
  overclock(c, u, p) { flare(c, u, p, '#ff7a2f'); FX.espresso(c, u, p); },
  reroute(c, u, p) { flare(c, u, p, '#8fd3d6'); },
  fullthrottle(c, u, p) { flare(c, u, p, '#38e1ff'); FX.gust(c, u, p); },
  livewire(c, u, p) { FX.voltpug(c, u, p); pillars(c, u, p, '#ffe23f'); },
  prismroar(c, u, p) { FX.lamp(c, u, p); pillars(c, u, p, '#c99bff'); },
  fivecuts(c, u, p) { flare(c, u, p, '#ff5ad0'); FX.voidphantom(c, u, p); },
  shellup(c, u, p) { flare(c, u, p, '#5dffa8'); FX.driftshell(c, u, p); },
  stillair(c, u, p) { flare(c, u, p, '#6fe6ff'); pillars(c, u, p, '#6fe6ff'); },
  secondwind(c, u, p) { flare(c, u, p, '#7dff8a'); FX.espresso(c, u, p); FX.glitchsprout(c, u, p); },
  cleancatch(c, u, p) { pillars(c, u, p, '#8ffaf2'); FX.driftshell(c, u, p); },
  encore(c, u, p) { flare(c, u, p, '#ffb52e'); FX.sonarfinch(c, u, p); },
  wreckingdrop(c, u, p) { FX.pyrocore(c, u, p); FX.roadworks(c, u, p); pillars(c, u, p, '#ff7a2f'); }
});
// Every chip opens with light at the user's feet and lands with light on the panels it reaches.
const TINT = { overclock: '#ff7a2f', reroute: '#8fd3d6', fullthrottle: '#38e1ff', livewire: '#ffe23f', prismroar: '#c99bff', fivecuts: '#ff5ad0', shellup: '#5dffa8', stillair: '#6fe6ff', secondwind: '#7dff8a', cleancatch: '#8ffaf2', encore: '#ffb52e', wreckingdrop: '#ff7a2f', dart: '#8ffaf2', bollard: '#cfd8e3', puddle: '#8fd3d6', espresso: '#8effa0', lamp: '#ffd23f', sweep: '#ffb52e', roadworks: '#ffb52e', gust: '#cfeff5', conelet: '#ff8a3d', metermite: '#ffd23f', hydratoad: '#8fd3d6', postling: '#fff3ea', signalynx: '#ff5a4a', tramipede: '#ffd23f', voltpug: '#ffd23f', glitchsprout: '#8effa0', driftshell: '#38e1ff', voidphantom: '#b56cff', pyrocore: '#ff7a2f', sonarfinch: '#7ff5ff' };
export function chipEffect(c, key, u, p) {
  if (!FX[key]) return;
  const col = TINT[key] || '#ffd23f';
  if (u < .45) {
    const k = u / .45, left = 1 - k;
    bloom(c, p.me.x, p.me.y - 18, 34, col, left * .8);
    fade(c, left, () => { halo(c, p.me.x, p.me.y + 2, 8 + k * 24, 3 + k * 9, col, 2); for (let i = 0; i < 7; i++) needle(c, p.me.x + (rand(i) - .5) * 34, p.me.y + 4, -Math.PI / 2, k * 20, k * 20 + 14 + rand(i + 5) * 14, 2.5, col); });
  }
  FX[key](c, u, p);
  if (u < .7) for (const q of p.cells) {
    bloom(c, q.x, q.y - 8, 22, col, (1 - u / .7) * .55);
    for (let i = 0; i < 3; i++) twinkle(c, q.x + (rand(i + 3) - .5) * 32, q.y - 6 - rand(i + 13) * 16 - u * 20, 4 * Math.sin(Math.min(1, u * 1.6 + i * .12) * Math.PI), '#fff');
  }
}
