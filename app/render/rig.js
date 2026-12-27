// The Digitar as it fights: a jointed figure seen three-quarters from the side, facing right, drawn in code and
// moved by keyframes. About 95 units tall, feet at 0,0. Its right arm (the blaster) is the near one.
// No game rules here: the battle renderer says which move to play and when it began.

const TAU = Math.PI * 2, RAD = Math.PI / 180, EDGE = '#050b1c';

// armour, trim, glow
const COLOUR = {
  rival: ['#d6283c', '#ffd9cc', '#ff9a3c'],
  stock: ['#1d5ee8', '#d6ecff', '#46f4ff'], conelet: ['#f0711f', '#fff3ea', '#ffd23f'], metermite: ['#7e93ab', '#ffd23f', '#7dffa0'],
  hydratoad: ['#d4283f', '#ffd23f', '#7fe9ff'], postling: ['#e4e9f2', '#2391a0', '#ff5a5a'], signalynx: ['#4a4670', '#ff5a4a', '#ffb52e'],
  tramipede: ['#b02a5c', '#fff3ea', '#8ff4ff'], voltpug: ['#59657c', '#ffd23f', '#38e1ff'], glitchsprout: ['#4f9a5c', '#f7a8d0', '#9dffad'],
  driftshell: ['#4f86a8', '#cfeff5', '#5ff0ff'], voidphantom: ['#4a2582', '#b56cff', '#ff8cf5'], pyrocore: ['#5c3430', '#ff7a2f', '#ffd23f'],
  sonarfinch: ['#c9e6ee', '#1fb6c4', '#8ffcff']
};
const mix = (a, b, k) => '#' + [1, 3, 5].map(i => Math.round(parseInt(a.slice(i, i + 2), 16) * (1 - k) + parseInt(b.slice(i, i + 2), 16) * k).toString(16).padStart(2, '0')).join('');
const PAL = new Map();
// Every tone a part needs. `far` limbs sit in shade; a broken part is dead grey.
function palette(set, far, dead) {
  const id = set + far + dead;
  let p = PAL.get(id);
  if (p) return p;
  let [main, trim, glow] = COLOUR[set] || COLOUR.stock;
  if (dead) { main = '#565866'; trim = '#85858f'; glow = '#3a3a44'; }
  const shade = far ? .42 : 0, to = '#071230';
  p = { main: mix(main, to, shade), dark: mix(main, to, .55 + shade * .5), light: mix(mix(main, '#ffffff', .5), to, shade), trim: mix(trim, to, shade), glow: mix(glow, to, shade * .6), rim: mix('#9ff8ff', to, far ? .5 : 0), dead };
  PAL.set(id, p);
  return p;
}

// ---------- Drawing helpers. A ghost is one flat colour with no detail.
let ghost = null;
const poly = (c, pts) => { c.beginPath(); pts.forEach(([x, y], i) => i ? c.lineTo(x, y) : c.moveTo(x, y)); c.closePath(); };
const dot = (c, x, y, r) => { c.beginPath(); c.arc(x, y, r, 0, TAU); };
function plate(c, fill) { c.fillStyle = ghost || fill; c.fill(); if (!ghost) { c.strokeStyle = EDGE; c.lineWidth = 1.1; c.stroke(); } }
const GLOSS = new Map();
// glossy armour: light on top (the front of a limb), dark underneath
function gloss(c, p, top, bottom) {
  if (ghost) return ghost;
  // the same few gradients serve every frame, so each is made once
  const id = p.main + p.dark + (top * 2 | 0) + ',' + (bottom * 2 | 0);
  let g = GLOSS.get(id);
  if (!g) {
    g = c.createLinearGradient(0, top, 0, bottom);
    g.addColorStop(0, p.light); g.addColorStop(.28, p.main); g.addColorStop(.62, p.main); g.addColorStop(1, p.dark);
    GLOSS.set(id, g);
  }
  return g;
}
// a neon line: a wide faint stroke under a thin bright one
function neon(c, p, pts, w = 1) {
  if (ghost || p.dead) return;
  c.beginPath(); pts.forEach(([x, y], i) => i ? c.lineTo(x, y) : c.moveTo(x, y));
  c.strokeStyle = p.glow; const a = c.globalAlpha;
  c.globalAlpha = a * .3; c.lineWidth = w * 3.6; c.stroke(); c.globalAlpha = a; c.lineWidth = w; c.stroke();
}
function lamp(c, p, x, y, r) {
  if (ghost) return;
  const a = c.globalAlpha;
  if (!p.dead) { c.fillStyle = p.glow; c.globalAlpha = a * .3; dot(c, x, y, r * 2.2); c.fill(); c.globalAlpha = a; }
  c.fillStyle = p.dead ? p.glow : p.glow; dot(c, x, y, r); c.fill();
  if (!p.dead) { c.fillStyle = '#fff'; dot(c, x, y, r * .45); c.fill(); }
}
// one armoured length of a limb, from x = 0 to x = len: thick by `a` at the top and `b` at the bottom
function limb(c, p, len, a, b, bulge = 1.25) {
  c.beginPath(); c.moveTo(0, -a / 2);
  c.quadraticCurveTo(len * .35, -a / 2 * bulge, len, -b / 2); c.quadraticCurveTo(len + b * .35, 0, len, b / 2);
  c.quadraticCurveTo(len * .4, a / 2 * bulge, 0, a / 2); c.quadraticCurveTo(-a * .35, 0, 0, -a / 2);
  plate(c, gloss(c, p, -a * .6, a * .6));
  if (ghost) return;
  c.strokeStyle = p.rim; c.lineWidth = .8; c.beginPath(); c.moveTo(1, a / 2 - .5); c.quadraticCurveTo(len * .4, a / 2 * bulge - .5, len - 1, b / 2 - .4); c.stroke();
  c.strokeStyle = '#ffffff70'; c.lineWidth = .9; c.beginPath(); c.moveTo(len * .15, -a * .3); c.quadraticCurveTo(len * .45, -a * .44, len * .8, -b * .26); c.stroke();
}

// ---------- Forearms: elbow at 0,0, wrist at 13,0. Each set ends in its own thing.
const hand = (c, p) => { poly(c, [[12, -2.6], [17, -2.2], [19, 0], [17, 2.6], [12, 2.6]]); plate(c, p.dark); neon(c, p, [[14, -.4], [18, -.4]], .7); };
const FORE = {
  stock(c, p) { limb(c, p, 12, 6, 7); poly(c, [[5, -5.5], [15, -5], [19, -2.6], [19, 2.8], [15, 5], [5, 4.8]]); plate(c, gloss(c, p, -6, 6)); poly(c, [[15.5, -2.6], [21, -2.2], [21, 2.2], [15.5, 2.6]]); plate(c, p.trim); neon(c, p, [[6, -1], [15, -1]], 1.2); lamp(c, p, 20, 0, 1.6); },
  conelet(c, p) { limb(c, p, 11, 6, 7); poly(c, [[6, -7.5], [23, 0], [6, 7.5]]); plate(c, gloss(c, p, -8, 8)); poly(c, [[10, -5.6], [14, -4], [14, 4], [10, 5.6]]); plate(c, p.trim); poly(c, [[5, -8.2], [7.5, -8.2], [7.5, 8.2], [5, 8.2]]); plate(c, p.dark); },
  metermite(c, p) { limb(c, p, 13, 5, 5); poly(c, [[9, -5], [15, -5], [15, 5], [9, 5]]); plate(c, gloss(c, p, -5, 5)); for (const y of [-3.6, 3.6]) { poly(c, [[14, y - 1.4], [23, y - 1], [23, y + 1], [14, y + 1.4]]); plate(c, p.trim); } neon(c, p, [[17, -3], [19, 0], [17, 3]], 1); },
  hydratoad(c, p) { limb(c, p, 10, 7, 8); dot(c, 13, 0, 8); plate(c, gloss(c, p, -8, 8)); poly(c, [[16, -6.5], [22, -6.5], [22, 6.5], [16, 6.5]]); plate(c, p.trim); dot(c, 12, -7.5, 2.4); plate(c, p.trim); lamp(c, p, 22, 0, 2.6); },
  postling(c, p) { limb(c, p, 9, 6, 6); poly(c, [[7, -6.5], [21, -6.5], [21, 6.5], [7, 6.5]]); plate(c, gloss(c, p, -7, 7)); poly(c, [[8, -5], [14, 0], [8, 5]]); plate(c, p.trim); neon(c, p, [[16, -4], [16, 4]], 1.4); },
  signalynx(c, p) { limb(c, p, 13, 7, 6); hand(c, p); for (const y of [-3.4, 0, 3.4]) { poly(c, [[17, y - 1.3], [26, y * 1.7], [17, y + 1.3]]); plate(c, p.glow); } lamp(c, p, 7, 0, 1.8); },
  tramipede(c, p) { limb(c, p, 9, 8, 8); poly(c, [[6, -8], [21, -7], [23, -3], [23, 7], [6, 7]]); plate(c, gloss(c, p, -8, 8)); poly(c, [[6, 2], [23, 2], [23, 7], [6, 7]]); plate(c, p.trim); poly(c, [[12, -5.5], [20, -5], [20, -1], [12, -1]]); plate(c, '#0a1830'); neon(c, p, [[13, -3], [19, -3]], 1.4); },
  voltpug(c, p) { limb(c, p, 12, 6, 8); dot(c, 16, 0, 5.5); plate(c, gloss(c, p, -6, 6)); for (const y of [-3.5, 0, 3.5]) { dot(c, 21, y, 1.7); plate(c, p.dark); } neon(c, p, [[4, -4], [10, 0], [7, 1], [14, 4]], 1.2); },
  glitchsprout(c, p) { limb(c, p, 13, 5, 6); hand(c, p); neon(c, p, [[1, -2], [4, 3], [8, -3], [12, 3], [15, -2]], 1.4); poly(c, [[6, -3], [9, -10], [13, -5]]); plate(c, p.glow); poly(c, [[17, -5], [20, -5], [20, -2], [17, -2]]); plate(c, p.trim); },
  driftshell(c, p) { limb(c, p, 13, 6, 6); hand(c, p); poly(c, [[1, -2], [5, -10], [14, -10], [18, -2], [14, 5], [5, 5]]); plate(c, gloss(c, p, -10, 5)); poly(c, [[7, -6], [12, -6], [14, -2], [12, 2], [7, 2], [5, -2]]); plate(c, p.trim); lamp(c, p, 9.5, -2, 1.6); },
  voidphantom(c, p) { limb(c, p, 13, 6, 4); hand(c, p); poly(c, [[5, -3], [30, -6], [21, 0], [9, 2]]); plate(c, gloss(c, p, -6, 2)); neon(c, p, [[8, -1], [28, -5.5]], .9); },
  pyrocore(c, p) { limb(c, p, 10, 7, 8); poly(c, [[10, -6], [16, -8], [23, -4], [22, 4], [17, 8], [10, 6]]); plate(c, gloss(c, p, -8, 8)); neon(c, p, [[11, -2], [16, -4], [17, 1], [22, 0]], 1.3); neon(c, p, [[3, 2], [8, -1], [10, 3]], 1); },
  sonarfinch(c, p) { limb(c, p, 13, 5, 5); hand(c, p); for (let i = 0; i < 3; i++) { poly(c, [[2 + i * 4, 1], [-5 + i * 5, 12 - i], [9 + i * 4, 3]]); plate(c, i % 2 ? p.trim : p.main); } lamp(c, p, 8, -1, 1.6); }
};

// ---------- Shins: knee at 0,0, ankle at 22,0 (-y is the shin's front). `foot` is drawn flat at the ankle.
const boot = (c, p, toe = 10, high = 4) => { poly(c, [[-4.5, -high], [3, -high], [toe, 0], [toe, 3.5], [-5, 3.5]]); plate(c, gloss(c, p, -high, 4)); neon(c, p, [[-3, 2], [toe - 2, 2]], .7); };
const SHIN = {
  stock: { leg(c, p) { limb(c, p, 23.5, 8.5, 4.6, 1.35); poly(c, [[2, -4], [13, -5.2], [20, -2], [8, -1.4]]); plate(c, p.trim); neon(c, p, [[4, 1], [19, .4]]); }, foot: boot },
  conelet: { leg(c, p) { limb(c, p, 14, 7, 6); poly(c, [[9, -3.5], [23, -9], [23, 9], [9, 3.5]]); plate(c, gloss(c, p, -9, 9)); poly(c, [[15, -5.6], [18, -6.8], [18, 6.8], [15, 5.6]]); plate(c, p.trim); }, foot: (c, p) => boot(c, p, 9, 2) },
  metermite: { leg(c, p) { for (const y of [-2.6, 2.6]) { poly(c, [[0, y - 1.5], [22, y - 1.1], [22, y + 1.1], [0, y + 1.5]]); plate(c, gloss(c, p, y - 2, y + 2)); } dot(c, 0, 0, 4.4); plate(c, p.trim); lamp(c, p, 11, 0, 1.6); }, foot: (c, p) => { dot(c, 1, 1, 4.2); plate(c, p.main); neon(c, p, [[-2, 1], [4, 1]], .8); } },
  hydratoad: { leg(c, p) { limb(c, p, 23.5, 11, 10, 1.2); poly(c, [[9, -7], [14, -7], [14, 7], [9, 7]]); plate(c, p.trim); }, foot: (c, p) => boot(c, p, 12, 6) },
  postling: { leg(c, p) { limb(c, p, 23.5, 5, 4, 1); poly(c, [[14, -5], [22, -5], [22, 5], [14, 5]]); plate(c, gloss(c, p, -5, 5)); neon(c, p, [[18, -4], [18, 4]], 1.2); }, foot: (c, p) => { poly(c, [[-5, -5], [8, -5], [13, 3.5], [-5, 3.5]]); plate(c, p.trim); neon(c, p, [[-3, 1], [8, 1]], .7); } },
  signalynx: { leg(c, p) { limb(c, p, 23.5, 9, 4, 1.4); poly(c, [[3, 3], [-2, 11], [11, 4]]); plate(c, p.trim); neon(c, p, [[5, 0], [12, -1], [19, 0]]); }, foot: (c, p) => { boot(c, p, 9, 3); for (const x of [6, 10]) { poly(c, [[x, 0], [x + 6, 3.5], [x, 3.5]]); plate(c, p.glow); } } },
  tramipede: { leg(c, p) { limb(c, p, 23.5, 10, 9, 1.15); poly(c, [[3, -6], [18, -6], [18, -1], [3, -1]]); plate(c, p.trim); neon(c, p, [[5, 2], [19, 2]], 1.6); }, foot: (c, p) => { poly(c, [[-8, -3], [11, -3], [12, 2], [-8, 2]]); plate(c, gloss(c, p, -3, 2)); for (const x of [-4.5, 2, 8.5]) { dot(c, x, 2.6, 2.6); plate(c, '#0a1830'); lamp(c, p, x, 2.6, .8); } } },
  voltpug: { leg(c, p) { limb(c, p, 23.5, 9, 6); neon(c, p, [[3, -3], [11, 1], [9, 2], [19, -1]], 1.3); }, foot: (c, p) => { boot(c, p, 9, 5); for (const x of [3, 6.5]) { dot(c, x + 2, 2, 1.6); plate(c, p.dark); } } },
  glitchsprout: { leg(c, p) { limb(c, p, 23.5, 7, 4, 1.3); neon(c, p, [[0, -3], [6, 3], [12, -3], [18, 3], [22, 0]], 1.2); poly(c, [[5, 3], [8, 11], [13, 4]]); plate(c, p.glow); }, foot: (c, p) => { for (const [x, y] of [[-8, 3.5], [3, 4], [13, 3.5]]) { poly(c, [[-2, -3], [3, -3], [x, y]]); plate(c, p.main); } } },
  driftshell: { leg(c, p) { limb(c, p, 23.5, 8, 7); poly(c, [[1, -4], [6, -9], [16, -8], [21, -3], [11, 0]]); plate(c, gloss(c, p, -9, 0)); poly(c, [[7, -7], [14, -6.5], [13, -3], [8, -3]]); plate(c, p.trim); }, foot: (c, p) => boot(c, p, 12, 3) },
  voidphantom: { leg(c, p) { limb(c, p, 23.5, 7, 2.5, 1.2); poly(c, [[0, 2], [14, 3], [22, 9], [13, 7], [15, 13], [5, 6], [2, 10]]); plate(c, p.main); lamp(c, p, 7, -1, 1.3); }, foot: (c, p) => { if (ghost) return; for (const [x, y, s] of [[-4, 1, 3], [1, 3, 2], [-8, 4, 2]]) { c.fillStyle = p.glow; c.fillRect(x, y - 2, s, s); } } },
  pyrocore: { leg(c, p) { poly(c, [[-1, -5], [7, -7], [14, -4.5], [23, -7], [23, 6], [13, 4], [6, 7], [-1, 5]]); plate(c, gloss(c, p, -7, 7)); neon(c, p, [[3, -2], [9, 1], [8, 4]], 1.2); neon(c, p, [[14, -3], [17, 1], [21, 0]], 1.2); }, foot: (c, p) => boot(c, p, 11, 5) },
  sonarfinch: { leg(c, p) { limb(c, p, 23.5, 7, 3, 1.5); poly(c, [[2, 2], [-3, 10], [12, 3]]); plate(c, p.trim); neon(c, p, [[5, -1], [19, 0]]); }, foot: (c, p) => { for (const x of [-7, 12]) { poly(c, [[-1, -3], [2, -3], [x, 3.5]]); plate(c, p.trim); } poly(c, [[0, -3], [3, -3], [10, 3.5]]); plate(c, p.trim); } }
};

// ---------- Heads: centre at 0,0, facing right, about 9 across.
function helmet(c, p, w = 9, h = 9.5) {
  c.beginPath(); c.moveTo(-w, 1); c.bezierCurveTo(-w, -h * 1.2, w * .8, -h * 1.25, w, -1); c.quadraticCurveTo(w + 1, 4, w * .45, h * .85); c.lineTo(-w * .45, h * .8); c.quadraticCurveTo(-w, 5, -w, 1);
  plate(c, gloss(c, p, -h, h));
  if (!ghost) { c.strokeStyle = p.rim; c.lineWidth = .8; c.beginPath(); c.moveTo(-w + .6, 1); c.bezierCurveTo(-w + .6, -h, -2, -h * .95, 1, -h * .93); c.stroke(); }
}
function visor(c, p, x0 = -.5, y = -2.5, w = 10, h = 5) {
  poly(c, [[x0, y], [x0 + w, y + .8], [x0 + w - 1.2, y + h], [x0 + 2, y + h - .6]]); plate(c, '#06142c');
  neon(c, p, [[x0 + 1.6, y + h * .45], [x0 + w - 1.4, y + h * .55]], 1.5);
}
const HEAD = {
  stock(c, p) { helmet(c, p); poly(c, [[-4, -8], [-13, -12], [-9, -4]]); plate(c, p.trim); visor(c, p); dot(c, -3.5, 1, 3.2); plate(c, p.dark); lamp(c, p, -3.5, 1, 1.3); },
  conelet(c, p) { helmet(c, p, 8.5, 8); visor(c, p); poly(c, [[-9, -5], [-1, -23], [2, -23], [8, -5]]); plate(c, gloss(c, p, -23, -4)); poly(c, [[-5.4, -13], [4.6, -13], [3, -17], [-3.6, -17]]); plate(c, p.trim); lamp(c, p, .5, -23, 1.4); },
  metermite(c, p) { poly(c, [[-8, -9], [7, -9], [10, -5], [10, 7], [-8, 7]]); plate(c, gloss(c, p, -9, 7)); visor(c, p, 0, -3); neon(c, p, [[-4, -9], [-9, -18]], 1); neon(c, p, [[3, -9], [6, -19]], 1); lamp(c, p, -9, -18, 1.5); lamp(c, p, 6, -19, 1.5); dot(c, -3.5, -2, 3.4); plate(c, p.trim); if (!ghost) { c.strokeStyle = EDGE; c.lineWidth = .9; c.beginPath(); c.moveTo(-3.5, -2); c.lineTo(-1.8, -4.2); c.stroke(); } },
  hydratoad(c, p) { poly(c, [[-4, -14], [4, -14], [3, -8], [-3, -8]]); plate(c, p.trim); helmet(c, p, 10.5, 9.5); visor(c, p, 0, -3, 11, 6); for (const x of [-10.5, -5]) { dot(c, x, 1, 2.6); plate(c, p.trim); } },
  postling(c, p) { poly(c, [[-10, -10], [8, -10], [10, -6], [10, 7], [-10, 7]]); plate(c, gloss(c, p, -10, 7)); visor(c, p, -1, -3, 11); poly(c, [[-10, -8], [8, -8], [8, -6], [-10, -6]]); plate(c, p.trim); poly(c, [[-9, -4], [-19, -13], [-15, -4], [-20, -4], [-9, 2]]); plate(c, p.trim); },
  signalynx(c, p) { for (const [a, b] of [[-8, -10], [2, 4]]) { poly(c, [[a, -5], [b - 1, -19], [a + 8, -7]]); plate(c, gloss(c, p, -19, -5)); neon(c, p, [[a + 3, -8], [b - .3, -15]], .9); } helmet(c, p, 9, 9); visor(c, p); for (const [y, col] of [[-6.5, '#ff5a4a'], [3.5, '#7dffa0']]) if (!ghost && !p.dead) { c.fillStyle = col; dot(c, -4, y, 1.4); c.fill(); } },
  tramipede(c, p) { neon(c, p, [[-6, -10], [-1, -17], [-7, -20], [7, -20]], 1); poly(c, [[-11, -10], [8, -10], [12, -5], [12, 8], [-11, 8]]); plate(c, gloss(c, p, -10, 8)); poly(c, [[-9, -6], [-3, -6], [-3, 0], [-9, 0]]); plate(c, '#0a1830'); visor(c, p, 0, -6, 12, 7); lamp(c, p, 8, 4.5, 2); poly(c, [[-11, 3], [4, 3], [4, 5.5], [-11, 5.5]]); plate(c, p.trim); },
  voltpug(c, p) { helmet(c, p, 9, 9.5); poly(c, [[5, 0], [13, 1], [13, 7], [5, 8]]); plate(c, gloss(c, p, 0, 8)); dot(c, 12.5, 2.2, 1.8); plate(c, EDGE); visor(c, p, -1, -5, 11, 5); neon(c, p, [[-4, -8], [-8, -13], [-5, -13], [-9, -19]], 1.3); poly(c, [[-4, -6], [-11, -4], [-10, 8], [-5, 5]]); plate(c, p.dark); },
  glitchsprout(c, p) { neon(c, p, [[0, -10], [-2, -17], [3, -20]], 1.2); poly(c, [[-1, -15], [-11, -17], [-5, -10]]); plate(c, p.main); for (const [x, y] of [[3, -23], [0, -20], [6, -20], [3, -17]]) { poly(c, [[x, y], [x + 3, y], [x + 3, y + 3], [x, y + 3]]); plate(c, p.trim); } c.beginPath(); c.moveTo(0, -12); c.bezierCurveTo(14, -10, 13, 9, 0, 9); c.bezierCurveTo(-13, 9, -14, -10, 0, -12); plate(c, gloss(c, p, -12, 9)); visor(c, p, 0, -2, 10); neon(c, p, [[-2, -11], [-8, -3], [-6, 7]], .8); },
  driftshell(c, p) { poly(c, [[-8, -6], [-18, -14], [-12, 1]]); plate(c, p.trim); helmet(c, p, 10, 9); poly(c, [[-6, -10], [1, -12], [5, -7], [1, -3], [-6, -4], [-9, -7]]); plate(c, p.trim); neon(c, p, [[-6, -7], [1, -7.5]], .8); visor(c, p, 1, -1, 9.5); },
  voidphantom(c, p) { poly(c, [[-13, 9], [-11, -8], [-2, -15], [8, -11], [10, -3], [1, -6], [-4, 0], [-3, 9]]); plate(c, gloss(c, p, -15, 9)); poly(c, [[-3, -6], [8, -4], [13, 2], [5, 8], [-3, 6]]); plate(c, '#100822'); poly(c, [[5, -7], [10, -18], [9, -5]]); plate(c, p.trim); neon(c, p, [[1, -1.5], [6, 0]], 1.5); neon(c, p, [[8, .5], [10.5, -.5]], 1.2); },
  pyrocore(c, p) { if (!p.dead) { poly(c, [[-9, -6], [-13, -17], [-6, -12], [-5, -23], [1, -13], [6, -19], [6, -7]]); plate(c, p.glow); poly(c, [[-5, -8], [-4, -15], [0, -10], [2, -13], [3, -7]]); plate(c, '#fff1b8'); } poly(c, [[-10, -4], [-6, -10], [3, -10], [10, -4], [10, 5], [4, 9], [-6, 8]]); plate(c, gloss(c, p, -10, 9)); visor(c, p, 0, -3, 10, 4.5); neon(c, p, [[-8, 0], [-3, 3], [-5, 7]], 1); },
  sonarfinch(c, p) { for (const [x, y] of [[-17, -10], [-15, -17], [-8, -19]]) { poly(c, [[-5, -5], [x, y], [1, -9]]); plate(c, p.trim); } helmet(c, p, 8.5, 9); poly(c, [[6, -1], [17, 3], [6, 6]]); plate(c, '#ffc83a'); visor(c, p, -2, -4.5, 9, 4.5); dot(c, -4, 2, 3.6); plate(c, p.trim); lamp(c, p, -4, 2, 1.2); }
};

// ---------- The skeleton
// hx, hy: hips. lean: torso, forward positive. head: nod on top of the lean. nx ny fx fy: where the near and far
// ankles are. na ne fa fe: near and far shoulder and elbow (0 hangs down, positive swings forward). rot: whole
// body turned, for the roll and the fall.
const THIGH = 23.5, SHANK = 23.5, UPPER = 14, FOREARM = 13;
const STAND = { hx: -1, hy: -43.5, lean: 9, head: -5, nx: 17, ny: -4, fx: -17, fy: -4, na: 8, ne: 64, fa: -22, fe: 100, rot: 0, lift: 0 };
const P = o => ({ ...STAND, ...o });
const vec = a => [Math.sin(a * RAD), Math.cos(a * RAD)];
const from = ([x, y], a, len) => { const [dx, dy] = vec(a); return [x + dx * len, y + dy * len]; };
// the knee that joins a hip to an ankle, bending forward
function knee(hip, ankle) {
  const dx = ankle[0] - hip[0], dy = ankle[1] - hip[1], d = Math.min(THIGH + SHANK - .05, Math.max(6, Math.hypot(dx, dy)));
  const turn = Math.acos((THIGH * THIGH + d * d - SHANK * SHANK) / (2 * THIGH * d)) / RAD, toward = Math.atan2(dx, dy) / RAD;
  const k = from(hip, toward + turn, THIGH);
  return [k, from(k, Math.atan2(hip[0] + dx / Math.hypot(dx, dy) * d - k[0], hip[1] + dy / Math.hypot(dx, dy) * d - k[1]) / RAD, SHANK)];
}
export function joints(q) {
  const hip = [q.hx, q.hy], up = 180 - q.lean, chest = from(hip, up, 23), neck = from(hip, up, 27.5);
  const head = from(neck, up - q.head, 9), ns = [chest[0] - 6.5, chest[1] + 1], fs = [chest[0] + 8, chest[1] - .5];
  const ne = from(ns, q.na, UPPER), fe = from(fs, q.fa, UPPER);
  return {
    hip, chest, neck, head, ns, fs, ne, fe, nw: from(ne, q.na + q.ne, FOREARM), fw: from(fe, q.fa + q.fe, FOREARM),
    nl: [[hip[0] - 3.5, hip[1]], ...knee([hip[0] - 3.5, hip[1]], [q.nx, q.ny])], fl: [[hip[0] + 4, hip[1] - 1], ...knee([hip[0] + 4, hip[1] - 1], [q.fx, q.fy])],
    // the blaster's mouth, past the near wrist
    muzzle: from(ne, q.na + q.ne, 23)
  };
}

const bone = (c, a, b, draw) => { c.save(); c.translate(a[0], a[1]); c.rotate(Math.atan2(b[1] - a[1], b[0] - a[0])); draw(); c.restore(); };
const crack = (c, pts) => { if (ghost) return; c.beginPath(); pts.forEach(([x, y], i) => i ? c.lineTo(x, y) : c.moveTo(x, y)); c.strokeStyle = EDGE; c.lineWidth = 2.6; c.stroke(); c.strokeStyle = '#ffb52e'; c.lineWidth = .8; c.stroke(); };

function arm(c, j, near, set, dead) {
  const p = palette(set, near ? '' : 'f', dead), s = near ? j.ns : j.fs, e = near ? j.ne : j.fe, w = near ? j.nw : j.fw;
  bone(c, s, e, () => limb(c, p, UPPER, 5.6, 4.2));
  dot(c, e[0], e[1], 2.4); plate(c, p.dark);
  bone(c, e, w, () => { (FORE[set] || FORE.stock)(c, p); if (dead) crack(c, [[2, -3], [7, 2], [10, -1], [15, 4]]); });
  // shoulder guard
  dot(c, s[0], s[1], near ? 4.6 : 3.8); plate(c, gloss(c, p, s[1] - 5, s[1] + 5)); lamp(c, p, s[0], s[1], 1.1);
}
function leg(c, j, near, set, dead) {
  const p = palette(set, near ? '' : 'f', dead), [h, k, a] = near ? j.nl : j.fl;
  bone(c, h, k, () => { limb(c, p, THIGH, 8.6, 5.4, 1.2); neon(c, p, [[6, -1], [18, -.6]], .8); });
  bone(c, k, a, () => (SHIN[set] || SHIN.stock).leg(c, p));
  dot(c, k[0], k[1], 3); plate(c, p.trim);
  c.save(); c.translate(a[0], a[1]); (SHIN[set] || SHIN.stock).foot(c, p); c.restore();
  if (dead) bone(c, k, a, () => crack(c, [[3, -3], [9, 2], [14, -2], [20, 2]]));
}
function body(c, j, q, set) {
  const p = palette(set, '', false);
  // pelvis, waist and chest
  c.save(); c.translate(j.hip[0], j.hip[1]); c.rotate(q.lean * RAD);
  poly(c, [[-6.5, -5], [7, -5], [8, 0], [3, 5], [-3, 5], [-8, 0]]); plate(c, gloss(c, p, -5, 5));
  poly(c, [[-4.5, -12], [5.5, -12], [5, -4], [-4, -4]]); plate(c, p.dark); neon(c, p, [[1.5, -11], [1.5, -5]], .8);
  c.beginPath(); c.moveTo(-5.5, -11); c.quadraticCurveTo(-11, -20, -9, -28); c.lineTo(5, -30); c.quadraticCurveTo(14.5, -27, 12, -19); c.quadraticCurveTo(8, -13, 5.5, -11); c.closePath();
  plate(c, gloss(c, p, -30, -10));
  if (!ghost) { c.strokeStyle = p.rim; c.lineWidth = .9; c.beginPath(); c.moveTo(-5.5, -11.5); c.quadraticCurveTo(-10.6, -20, -8.8, -27.5); c.stroke(); }
  neon(c, p, [[-5, -26], [3, -19], [11, -25]], 1.1); neon(c, p, [[3, -19], [2, -13]], .9);
  lamp(c, p, 6, -23, 2.3);
  poly(c, [[-3, -29], [4, -30], [3, -34], [-2, -33]]); plate(c, p.dark);
  c.restore();
}

/**
 * Draws the Digitar at 0,0 facing right in pose `q`. parts: {head, rarm, larm, legs}; torso: the chassis set;
 * broken: dead slots. flat: paint everything one colour, for afterimages and hit flashes.
 */
export function drawRig(c, parts, torso, broken, q, flat = null) {
  ghost = flat;
  const j = joints(q), dead = s => broken.includes(s);
  c.save(); c.lineJoin = c.lineCap = 'round';
  let lift = q.lift;
  if (q.rot) {
    const cos = Math.cos(q.rot * RAD), sin = Math.sin(q.rot * RAD);
    for (const [x, y] of [j.head, j.neck, j.hip, j.nw, j.fw, j.ne, j.fe, j.nl[1], j.fl[1], j.nl[2], j.fl[2]]) lift = Math.max(lift, sin * x + cos * (y + 32) - 32 + 7);
  }
  c.translate(0, -lift);
  if (q.rot) { c.translate(0, -32); c.rotate(q.rot * RAD); c.translate(0, 32); }
  arm(c, j, false, parts.larm, dead('larm'));
  leg(c, j, false, parts.legs, dead('legs'));
  body(c, j, q, torso);
  leg(c, j, true, parts.legs, dead('legs'));
  c.save(); c.translate(j.head[0], j.head[1]); c.rotate((q.lean * .5 + q.head) * RAD);
  const p = palette(parts.head, '', dead('head'));
  (HEAD[parts.head] || HEAD.stock)(c, p);
  if (dead('head')) crack(c, [[-5, -9], [1, -2], [-3, 2], [4, 8]]);
  c.restore();
  arm(c, j, true, parts.rarm, dead('rarm'));
  c.restore();
  ghost = null;
}

// ---------- Moves: keyframes of [seconds, pose]. Between two keys the pose eases from one to the next.
const GUARD = STAND;
export const CLIPS = {
  // a burst off the back foot, a long stretched stride, then a skid that settles
  dash: [[0, P({ hy: -33, lean: 34, nx: 6, fx: -14, na: -30, ne: 40, fa: -50, fe: 50 })],
    [.07, P({ hx: 5, hy: -37, lean: 46, head: -22, nx: 27, ny: -12, fx: -27, fy: -9, na: -76, ne: 22, fa: -96, fe: 30 })],
    [.15, P({ hx: 3, hy: -36, lean: 30, head: -14, nx: 23, ny: -4, fx: -21, fy: -12, na: -40, ne: 40, fa: -66, fe: 50 })],
    [.22, P({ hx: -3, hy: -34, lean: -2, nx: 20, fx: -9, na: 40, ne: 50, fa: -10, fe: 80 })], [.3, GUARD]],
  // a low tucked roll, once over, landing on one knee
  roll: [[0, P({ hy: -30, lean: 40, nx: 9, fx: -12, na: 40, ne: 90 })],
    [.09, P({ lift: 15, hy: -30, lean: 66, head: 24, nx: 9, ny: -19, fx: -5, fy: -16, na: 46, ne: 108, fa: 34, fe: 112, rot: 105 })],
    [.18, P({ lift: 13, hy: -30, lean: 66, head: 24, nx: 8, ny: -19, fx: -6, fy: -16, na: 46, ne: 108, fa: 34, fe: 112, rot: 250 })],
    [.26, P({ hy: -26, lean: 44, nx: 18, ny: -5, fx: -20, fy: -5, na: -50, ne: 30, fa: 40, fe: 50, rot: 360 })],
    [.4, P({ rot: 360 })]],
  // the arm is already out on the first frame, so a shot never lags; then it kicks
  shoot: [[0, P({ hy: -39, lean: 9, head: -5, nx: 18, fx: -17, na: 93, ne: 0, fa: 34, fe: 74 })],
    [.05, P({ hx: -4, hy: -39, lean: -8, head: 2, nx: 18, fx: -17, na: 104, ne: 12, fa: 8, fe: 80 })],
    [.13, P({ hx: -1, hy: -39, lean: 4, nx: 18, fx: -17, na: 92, ne: 1, fa: 30, fe: 76 })],
    [.24, P({ hy: -40, lean: 7, nx: 17, fx: -15, na: 86, ne: 6, fa: 4, fe: 80 })]],
  // gather both hands back, then throw the chip forward
  cast: [[0, P({ hx: -5, hy: -37, lean: -6, head: 8, nx: 17, fx: -17, na: -66, ne: 112, fa: -38, fe: 110 })],
    [.09, P({ hx: -6, hy: -36, lean: -11, head: 10, nx: 17, fx: -17, na: -88, ne: 118, fa: -52, fe: 112 })],
    [.16, P({ hx: 6, hy: -37, lean: 27, head: -16, nx: 22, fx: -20, na: 98, ne: 4, fa: 82, fe: 20 })],
    [.3, P({ hx: 4, hy: -38, lean: 20, head: -12, nx: 21, fx: -19, na: 94, ne: 8, fa: 74, fe: 30 })], [.44, GUARD]],
  hit: [[0, P({ hx: -7, hy: -39, lean: -27, head: -22, nx: 16, fx: -15, na: -46, ne: 46, fa: 66, fe: 40 })],
    [.09, P({ hx: -10, hy: -35, lean: -34, head: -26, nx: 14, ny: -9, fx: -19, na: -68, ne: 30, fa: 96, fe: 24 })],
    [.22, P({ hx: -6, hy: -35, lean: -12, head: -6, nx: 15, fx: -18, na: -10, ne: 70, fa: 20, fe: 70 })], [.36, GUARD]],
  // a crouch, a hop with the fist up, and it stays up
  win: [[0, P({ hy: -32, lean: 20, nx: 13, fx: -12, na: 20, ne: 100 })],
    [.18, P({ hy: -49, lean: -6, head: -8, nx: 9, ny: -13, fx: -12, fy: -8, na: 164, ne: 8, fa: -40, fe: 96 })],
    [.34, P({ hy: -41, lean: -3, head: -6, na: 170, ne: 6, fa: -34, fe: 100 })]],
  // to the knees, then down on its back
  down: [[0, P({ hx: -6, hy: -37, lean: -28, head: -24, na: -40, ne: 40, fa: 60, fe: 30 })],
    [.22, P({ hx: -3, hy: -25, lean: 16, head: 22, nx: 14, ny: -4, fx: -20, fy: -4, na: 14, ne: 14, fa: 8, fe: 18 })],
    [.42, P({ hx: -5, hy: -23, lean: 8, head: 28, nx: 14, fx: -20, na: 2, ne: 10, fa: 0, fe: 12 })],
    [.7, P({ hx: -12, hy: -16, lean: -62, head: -6, nx: 17, ny: -6, fx: 6, fy: -3, na: -60, ne: -14, fa: -74, fe: -10 })],
    [.82, P({ hx: -13, hy: -12, lean: -74, head: 8, nx: 19, ny: -5, fx: 8, fy: -3, na: -90, ne: -2, fa: -92, fe: -2 })]]
};
const ease = k => k * k * (3 - 2 * k);
export const lerp = (a, b, k) => { const o = {}; for (const key in a) o[key] = a[key] + (b[key] - a[key]) * k; return o; };
/** The pose of move `name`, `t` seconds after it began. 'idle' loops: a light bounce on bent knees. */
export function pose(name, t) {
  const keys = CLIPS[name];
  if (!keys) { const a = Math.sin(t * 4.4), b = Math.sin(t * 4.4 - .9); return P({ hy: STAND.hy + a * 1.3, lean: STAND.lean + b * 1.6, head: STAND.head - b * 1.2, na: STAND.na + b * 3.5, ne: STAND.ne - a * 4, fa: STAND.fa - b * 3, fe: STAND.fe - a * 3 }); }
  if (t <= keys[0][0]) return keys[0][1];
  for (let i = 1; i < keys.length; i++) if (t < keys[i][0]) return lerp(keys[i - 1][1], keys[i][1], ease((t - keys[i - 1][0]) / (keys[i][0] - keys[i - 1][0])));
  const last = keys.at(-1)[1];
  return last.rot == 360 ? { ...last, rot: 0 } : last;
}

/** Keeps one figure's move going and smooths the change from one move to the next. */
export function play(state, name, start, now) {
  if (name != state.name || (name != 'idle' && start != state.start)) {
    state.was = state.last; state.changed = now; state.name = name; state.start = start;
  }
  let q = pose(name, name == 'idle' ? now : now - start);
  const k = (now - state.changed) / (name == 'idle' ? .12 : .05);
  if (state.was && k >= 0 && k < 1) q = lerp({ ...state.was, rot: ((state.was.rot + 180) % 360 + 360) % 360 - 180 }, q, ease(k));
  return (state.last = q);
}
