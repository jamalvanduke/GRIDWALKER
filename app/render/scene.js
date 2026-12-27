// The city map. No game rules here.
const TAU = Math.PI * 2, INK = '#33121f';
const WALLS = ['#e98074', '#fff3ea', '#d9566a', '#f2a65a', '#5aa7ad', '#fbd9cc'];
const ROOFS = ['#b52f55', '#e8503a', '#7c2f63', '#c96b2c', '#17697a', '#d9566a'];
const box = (c, col, x, y, w, h) => { c.fillStyle = col; c.fillRect(x, y, w, h); };
const disc = (c, col, x, y, r, q = r) => { c.fillStyle = col; c.beginPath(); c.ellipse(x, y, r, q, 0, 0, TAU); c.fill(); };
const some = (a, b) => { let n = Math.imul(a * 374761 + b * 668265 + 7, 1274126177); n ^= n >>> 15; n = Math.imul(n, -2048144777); return ((n ^ (n >>> 13)) >>> 0) / 4294967296; };

// ---------- City map. (a, b) is the middle of tile (x, y).
// near: which neighbours are streets {l, r, u, d}, and whether this street tile is a crossing {x}
export function ground(c, a, b, T, x, y, road, bl, r, t, near) {
  const l = a - T / 2, u = b - T / 2;
  if (road) {
    box(c, '#6b4659', l, u, T + 1, T + 1);
    box(c, '#ffffff12', l + r * 50, u + (r * 977 % 1) * 60, 3, 3); box(c, '#00000018', l + (r * 331 % 1) * 64, u + r * 70, 4, 3);
    const across = near.l || near.r, down = near.u || near.d;
    if (near.x) for (let i = -2; i < 3; i++) box(c, '#fbe3d8cc', a + i * 13 - 4, u + 3, 8, 10);
    else if (down) box(c, '#ffd23fcc', a - 2, b - 13, 4, 26);
    else box(c, '#ffd23fcc', a - 13, b - 2, 26, 4);
    return;
  }
  const park = bl < .18, water = bl > .88;
  box(c, park ? '#8dbb7c' : water ? '#4fb6c2' : '#e9b9a8', l, u, T + 1, T + 1);
  if (park) for (let i = 0; i < 5; i++) { const px = l + some(x * 9 + i, y) * (T - 8), py = u + some(y * 7 + i, x) * (T - 8); box(c, '#6fa066', px, py, 2, 6); box(c, '#a9d18f', px + 3, py + 2, 2, 4); }
  else if (water) for (let i = 0; i < 3; i++) box(c, '#ffffff55', l + ((some(x, y * 5 + i) * T + t * (8 + i * 4)) % (T - 18)), u + 12 + i * 24, 16, 3);
  else { c.strokeStyle = '#c98f86'; c.lineWidth = 1; c.strokeRect(l + 5.5, u + 5.5, T - 11, T - 11); }
  // kerb, or a shore, wherever this tile meets a road
  const edge = '#fbe3d8';
  if (near.l) box(c, edge, l, u, 7, T + 1);
  if (near.r) box(c, edge, l + T - 6, u, 7, T + 1);
  if (near.u) box(c, edge, l, u, T + 1, 7);
  if (near.d) box(c, edge, l, u + T - 6, T + 1, 7);
}

export function scenery(c, a, b, T, bl, r, t) {
  if (bl > .88) {
    if (r > .7) { disc(c, '#3f9b7a', a - 12, b + r * 30 - 16, 11, 6); disc(c, '#f7bfb2', a - 10, b + r * 30 - 18, 3); }
    return;
  }
  if (bl < .18) {
    if (r > .78) { for (let i = 0; i < 4; i++) disc(c, ['#ffd23f', '#f7bfb2', '#fff', '#e8503a'][i], a - 22 + i * 13, b + 10 + (i % 2) * 9, 3.5); return; }
    if (r >= .6) return;
    const sway = Math.sin(t * 1.4 + r * 40) * 2;
    disc(c, '#33121f30', a + 10, b + 22, 25, 8);
    box(c, '#7c3f2a', a - 4, b - 2, 8, 25);
    c.strokeStyle = INK; c.lineWidth = 2.5;
    for (const [dx, dy, q, col] of [[-13, -4, 17, '#3f7a51'], [13, -6, 17, '#4c8a5b'], [0, -20, 22, '#5c9c66']]) { disc(c, col, a + dx + sway, b + dy, q); c.stroke(); }
    disc(c, '#8cc47f', a - 7 + sway, b - 28, 9, 7);
    return;
  }
  // some lots are left open: a parked van or a tree in a planter
  if (r < .09) {
    disc(c, '#33121f30', a + 3, b + 16, 27, 8);
    c.fillStyle = r < .045 ? '#ffd23f' : '#5aa7ad'; c.strokeStyle = INK; c.lineWidth = 2.5; c.beginPath(); c.roundRect(a - 25, b - 12, 50, 24, 7); c.fill(); c.stroke();
    box(c, '#fff3ea', a + 7, b - 8, 12, 10); box(c, '#ffffff66', a - 21, b - 8, 22, 4);
    disc(c, INK, a - 14, b + 13, 6); disc(c, INK, a + 14, b + 13, 6); disc(c, '#cfd8e3', a - 14, b + 13, 2.5); disc(c, '#cfd8e3', a + 14, b + 13, 2.5);
    return;
  }
  if (r < .18) {
    disc(c, '#33121f30', a + 6, b + 18, 22, 7); box(c, '#7c3f2a', a - 3, b - 4, 6, 18);
    disc(c, '#4c8a5b', a, b - 12, 17); c.strokeStyle = INK; c.lineWidth = 2.5; c.stroke(); disc(c, '#8cc47f', a - 5, b - 18, 7, 5);
    box(c, '#b52f55', a - 13, b + 10, 26, 12); box(c, '#ffffff40', a - 13, b + 10, 26, 3);
    return;
  }
  const s = T / 2 - 9 - (some(r * 1e5 | 0, 3) > .7 ? 5 : 0), H = 17 + r * 17, i = Math.floor(r * 997) % 6, wall = WALLS[i], roof = ROOFS[(i + 2) % 6];
  const base = b + T / 2 - 8, eave = base - H, top = eave - 32;
  c.fillStyle = '#33121f2e'; c.beginPath(); c.moveTo(a + s, eave + 8); c.lineTo(a + s + 13, eave + 18); c.lineTo(a + s + 13, base + 5); c.lineTo(a - s + 12, base + 5); c.lineTo(a - s, base); c.lineTo(a + s, base); c.fill();
  box(c, wall, a - s, eave, 2 * s, H); box(c, '#33121f24', a - s, eave, 2 * s, 5);
  const lit = i % 2 ? '#17697a' : '#ffe9a8';
  for (let k = 0; k < 4; k++) {
    const x = a - s + 5 + k * (2 * s - 17) / 3;
    if (H > 29) box(c, some(k, r * 1e4 | 0) > .35 ? lit : '#7c4a62', x, eave + 9, 8, 9);
    if (k != 1) box(c, some(k + 4, r * 1e4 | 0) > .5 ? lit : '#7c4a62', x, base - 15, 8, 9);
  }
  box(c, INK, a - s + 20, base - 17, 10, 17);
  if (r > .45) for (let k = 0; k < 4; k++) box(c, k % 2 ? '#fff' : roof, a - s + 16 + k * 4.5, base - 23, 4.5, 6);
  box(c, roof, a - s, top, 2 * s, eave - top);
  box(c, '#ffffff30', a - s, top, 2 * s, 5); box(c, '#33121f30', a - s + 5, top + 7, 2 * s - 10, eave - top - 12); box(c, roof, a - s + 8, top + 10, 2 * s - 16, eave - top - 18);
  if (r > .66) { box(c, '#fbd9cc', a - 4, top + 10, 18, 13); box(c, '#33121f55', a - 1, top + 13, 12, 3); box(c, '#33121f55', a - 1, top + 18, 12, 3); }
  else if (r > .42) { disc(c, '#cfd8e3', a + 6, top + 16, 8); disc(c, '#8fa3b5', a + 6, top + 16, 3); }
  c.strokeStyle = INK; c.lineWidth = 2; c.strokeRect(a - s, top, 2 * s, base - top);
  c.beginPath(); c.moveTo(a - s, eave); c.lineTo(a + s, eave); c.stroke();
}

// Passing traffic. It is scenery: nothing in the game reacts to it.
export function traffic(c, at, T, x0, x1, y0, y1, t, size) {
  for (let lane = Math.ceil(y0 / 4) * 4; lane <= y1; lane += 4) for (let i = 0; i < 3; i++) {
    const way = (lane / 4 + i) % 2 ? 1 : -1, speed = .7 + some(lane, i + 70) * .8;
    const x = (((some(lane, i + 80) * size + way * t * speed) % size) + size) % size;
    if (lane < 0 || lane >= size || x < x0 - 1 || x > x1 + 1) continue;
    const [a, b] = at(x, lane), y = b + way * 17, col = ['#ffd23f', '#5aa7ad', '#fff3ea', '#e8503a'][(lane + i) % 4];
    disc(c, '#00000040', a + 2, y + 9, 20, 6);
    c.fillStyle = col; c.strokeStyle = INK; c.lineWidth = 3; c.beginPath(); c.roundRect(a - 19, y - 9, 38, 18, 6); c.fill(); c.stroke();
    box(c, '#2c4a63', a - 7, y - 6, 14, 12); box(c, '#ffffff66', a - 5, y - 5, 5, 3);
    box(c, '#fff6a0', a + way * 16 - 2, y - 6, 4, 4); box(c, '#ff5a4a', a - way * 16 - 2, y + 2, 4, 4);
  }
}
// A lamp post with its pool of light, on the pavement beside a crossing.
export function lamp(c, a, b, t) {
  c.globalAlpha = .16 + .03 * Math.sin(t * 3 + a); disc(c, '#ffd23f', a, b + 2, 30, 17); c.globalAlpha = 1;
  box(c, INK, a - 3, b - 36, 6, 40); box(c, '#cfd8e3', a - 1, b - 34, 2, 36); box(c, INK, a - 8, b - 46, 16, 12); box(c, '#ffd23f', a - 6, b - 44, 12, 8); box(c, INK, a - 6, b + 3, 12, 5);
}

let shade;
export function vignette(c, w, h) {
  if (!shade || shade.w != w || shade.h != h) {
    const g = c.createRadialGradient(w / 2, h * .47, Math.min(w, h) * .35, w / 2, h * .47, Math.max(w, h) * .75);
    g.addColorStop(0, '#33121f00'); g.addColorStop(1, '#33121f70'); shade = { w, h, g };
  }
  c.fillStyle = shade.g; c.fillRect(0, 0, w, h);
}
