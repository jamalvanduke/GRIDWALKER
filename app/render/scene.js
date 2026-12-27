// The city map. No game rules here.
const TAU = Math.PI * 2, INK = '#33121f';
const WALLS = ['#d8d2c4', '#c9bfae', '#e6e1d6', '#a8604c', '#bfc4c9', '#cbb89a'];
const ROOFS = ['#8d9096', '#a5a29b', '#777d85', '#7c4a3e', '#9aa3ab', '#8f8576'];
const box = (c, col, x, y, w, h) => { c.fillStyle = col; c.fillRect(x, y, w, h); };
const disc = (c, col, x, y, r, q = r) => { c.fillStyle = col; c.beginPath(); c.ellipse(x, y, r, q, 0, 0, TAU); c.fill(); };
const some = (a, b) => { let n = Math.imul(a * 374761 + b * 668265 + 7, 1274126177); n ^= n >>> 15; n = Math.imul(n, -2048144777); return ((n ^ (n >>> 13)) >>> 0) / 4294967296; };

// ---------- City map. (a, b) is the middle of tile (x, y).
// After dark the streets turn into a neon grid: black gloss, glowing lines, gold here and there.
let night = false;
export const setNight = on => { night = on; };
/** A glowing line: a soft wide stroke under a bright thin one. */
function glow(c, rgb, x, y, w, h) {
  const tall = h > w;
  box(c, `rgba(${rgb},.22)`, tall ? x - 3 : x, tall ? y : y - 3, tall ? w + 6 : w, tall ? h : h + 6);
  box(c, `rgb(${rgb})`, x, y, w, h);
}
const TEAL = '64,240,226', GOLD = '255,200,64';
function nightGround(c, l, u, T, x, y, road, bl, t, near) {
  if (road) {
    box(c, '#0b1622', l, u, T + 1, T + 1);
    box(c, '#40f0e212', l, u + T * .3, T + 1, T * .18);                              // wet shine
    if (!near.l) glow(c, TEAL, l, u, 3, T + 1);
    if (!near.r) glow(c, TEAL, l + T - 3, u, 3, T + 1);
    if (!near.u) glow(c, TEAL, l, u, T + 1, 3);
    if (!near.d) glow(c, TEAL, l, u + T - 3, T + 1, 3);
    const v = near.u || near.d, col = some(x * 3, y * 7) > .78 ? GOLD : TEAL, q = T * (some(x, y * 9) > .5 ? .33 : .66);
    if (v) glow(c, col, l + q, u, 2, T + 1); else glow(c, col, l, u + q, T + 1, 2);
    if (some(x * 11, y * 5) > .6) glow(c, col, v ? l : l + q, v ? u + q : u, v ? T + 1 : 2, v ? 2 : T + 1);  // cross bar
    return;
  }
  const park = bl < .18, water = bl > .88;
  box(c, park ? '#0d2a22' : water ? '#0a2540' : (x + y) % 2 ? '#101c2c' : '#0e1928', l, u, T + 1, T + 1);
  box(c, '#40f0e21c', l, u, T + 1, 1); box(c, '#40f0e21c', l, u, 1, T + 1);
  if (water) for (let i = 0; i < 3; i++) box(c, '#40f0e266', l + ((some(x, y * 5 + i) * T + t * (8 + i * 4)) % (T - 18)), u + 12 + i * 24, 16, 2);
  else if (some(x * 5, y * 11) > .72) { const px = l + 8 + some(x, y * 13) * (T - 34), py = u + 8 + some(x * 13, y) * (T - 34); glow(c, TEAL, px, py, 20, 2); glow(c, TEAL, px, py, 2, 20); disc(c, '#ffd86a', px + 20, py + 1, 3); }
}
// A dark block with lit windows and a bright roof edge.
function nightBlock(c, a, T, base, s, H, d, r, t) {
  const top = base - H;
  box(c, '#0d1829', a - s, top, 2 * s, H);
  c.fillStyle = '#1b2c47'; c.beginPath(); c.moveTo(a - s, top); c.lineTo(a - s + 9, top - d); c.lineTo(a + s + 9, top - d); c.lineTo(a + s, top); c.fill();
  c.fillStyle = '#081120'; c.beginPath(); c.moveTo(a + s, top); c.lineTo(a + s + 9, top - d); c.lineTo(a + s + 9, base - d); c.lineTo(a + s, base); c.fill();
  for (let row = 0; row * 13 + 14 < H; row++) for (let k = 0; k < 4; k++) if (some(k + row * 4, r * 1e4 | 0) > .55) box(c, some(row, k + (r * 1e3 | 0)) > .4 ? '#ffd98a' : '#8fdcff', a - s + 5 + k * (2 * s - 15) / 3, top + 6 + row * 13, 5, 6);
  box(c, `rgb(${some(r * 1e4 | 0, 2) > .7 ? GOLD : TEAL})`, a - s, top, 2 * s, 2);
}
// near: which neighbours are streets {l, r, u, d}, and whether this street tile is a crossing {x}
export function ground(c, a, b, T, x, y, road, bl, r, t, near) {
  const l = a - T / 2, u = b - T / 2;
  if (night) return nightGround(c, l, u, T, x, y, road, bl, t, near);
  if (road) {
    box(c, '#4d6b80', l, u, T + 1, T + 1);
    const edge = '#c9ecdf';
    if (!near.l) box(c, edge, l, u, 4, T + 1);
    if (!near.r) box(c, edge, l + T - 3, u, 4, T + 1);
    if (!near.u) box(c, edge, l, u, T + 1, 4);
    if (!near.d) box(c, edge, l, u + T - 3, T + 1, 4);
    if (some(x * 3, y * 7) > .55) { const v = near.u || near.d, q = v ? l + T * .72 : u + T * .72; // a data trace running along the street
      box(c, '#5fe6ffaa', v ? q : l, v ? u : q, v ? 2 : T + 1, v ? T + 1 : 2); disc(c, '#bff6ff', v ? q + 1 : a, v ? b : q + 1, 4); }
    return;
  }
  const park = bl < .18, water = bl > .88;
  box(c, park ? '#5fb865' : water ? '#69c8ea' : (x + y) % 2 ? '#93dc92' : '#9ee29a', l, u, T + 1, T + 1);
  if (park) for (let i = 0; i < 4; i++) disc(c, '#54a85b', l + some(x * 9 + i, y) * T, u + some(y * 7 + i, x) * T, 9, 6);
  else if (water) for (let i = 0; i < 3; i++) box(c, '#ffffff66', l + ((some(x, y * 5 + i) * T + t * (8 + i * 4)) % (T - 18)), u + 12 + i * 24, 16, 3);
  if (water || some(x * 5, y * 11) < .62) return;
  // circuit traces and the odd patch of hexagons printed on the ground
  const px = l + 10 + some(x, y * 13) * (T - 44), py = u + 10 + some(x * 13, y) * (T - 44);
  c.strokeStyle = '#d5fbff88'; c.lineWidth = 2; c.beginPath();
  if (some(x * 7, y * 3) > .45) { c.moveTo(px, u); c.lineTo(px, py); c.lineTo(px + 18, py + 18); c.lineTo(px + 18, py + 30); c.stroke(); disc(c, '#e8fdffcc', px + 18, py + 30, 3.5); }
  else for (const [dx, dy] of [[0, 0], [19, 0], [9.5, 16]]) { c.beginPath(); for (let k = 0; k < 7; k++) { const q = k * Math.PI / 3 + Math.PI / 6; c[k ? 'lineTo' : 'moveTo'](px + dx + Math.cos(q) * 11, py + dy + Math.sin(q) * 11); } c.stroke(); }
}

// What stands on a tile: a tree or bush in a park, a pale see-through building elsewhere.
export function scenery(c, a, b, T, bl, r, t) {
  if (bl > .88) return;
  if (bl < .18) {
    if (r > .72) return;
    disc(c, '#0f3a2a30', a, b + 18, 22, 8);
    if (r > .45) { disc(c, night ? '#14503f' : '#3f9a52', a - 8, b + 10, 13, 11); disc(c, night ? '#1a6350' : '#52b262', a + 9, b + 9, 14, 12); return; }
    const sway = Math.sin(t * 1.4 + r * 40) * 1.5;
    box(c, '#8a5a3c', a - 3, b - 8, 7, 26);
    for (const [dx, dy, q, col] of [[-12, -14, 16, '#3f9a52'], [13, -16, 16, '#48a85a'], [0, -30, 21, '#5cbd68']]) disc(c, col, a + dx + sway, b + dy, q);
    if (!night) disc(c, '#8ddc86', a - 7 + sway, b - 37, 9, 7);
    else { c.globalAlpha = .55; disc(c, '#08202a', a + sway, b - 20, 30, 34); c.globalAlpha = 1; for (let i = 0; i < 14; i++) disc(c, '#ffd86a', a - 24 + some(i, r * 1e4 | 0) * 48 + sway, b - 46 + some(r * 1e4 | 0, i) * 44, 1.8); } // festive lights
    return;
  }
  if (r > .7) return; // open ground
  const s = T * (.26 + r * .18), H = 14 + some(r * 1e5 | 0, 5) * 34, base = b + T * .3, top = base - H, d = T * .26;
  if (night) return nightBlock(c, a, T, base, s, H, d, r, t);
  box(c, '#0f3a4a24', a - s + 7, base - 4, 2 * s, 9);
  box(c, '#bfeee4b8', a - s, top, 2 * s, H);                                        // front
  c.fillStyle = '#e4fbf5d0'; c.beginPath(); c.moveTo(a - s, top); c.lineTo(a - s + 9, top - d); c.lineTo(a + s + 9, top - d); c.lineTo(a + s, top); c.fill(); // roof
  c.fillStyle = '#93d3cfb0'; c.beginPath(); c.moveTo(a + s, top); c.lineTo(a + s + 9, top - d); c.lineTo(a + s + 9, base - d); c.lineTo(a + s, base); c.fill(); // side
  c.strokeStyle = '#ffffffb0'; c.lineWidth = 1.5; c.strokeRect(a - s, top, 2 * s, H);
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
