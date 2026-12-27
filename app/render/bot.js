// The robot, assembled from whichever parts are fitted. Shapes are [fill, path] like the other sprites:
// feet at 0,0, about 100 units tall, facing right. A broken part is drawn dead and cracked.
import { SLOTS } from '../../core/parts.js';

const INK = '#33121f';
const O = (x, y, r, q = r) => `M${x - r} ${y}a${r} ${q} 0 1 0 ${2 * r} 0a${r} ${q} 0 1 0 ${-2 * r} 0Z`;
const R = (x, y, w, h, r = 4) => `M${x + r} ${y}h${w - 2 * r}q${r} 0 ${r} ${r}v${h - 2 * r}q0 ${r} ${-r} ${r}h${2 * r - w}q${-r} 0 ${-r} ${-r}v${2 * r - h}q0 ${-r} ${r} ${-r}Z`;

// main, trim, glow for each set
const LOOK = {
  stock: ['#2391a0', '#fff3ea', '#ffd23f'], conelet: ['#ff8a3d', '#fff3ea', '#e8503a'], metermite: ['#8fa3b5', '#ffd23f', '#8effa0'],
  hydratoad: ['#dd3f4e', '#ffd23f', '#8fd3d6'], postling: ['#fff3ea', '#2391a0', '#ff5a4a'], signalynx: ['#4b4a63', '#ff5a4a', '#ffb52e'],
  tramipede: ['#b52f55', '#fff3ea', '#8fd3d6'],
  voltpug: ['#5b6270', '#ffd23f', '#38e1ff'], glitchsprout: ['#6fae72', '#f7a8d0', '#8effa0'], driftshell: ['#8fa3b5', '#cfeff5', '#38e1ff'],
  voidphantom: ['#4b2e74', '#b56cff', '#f0a8ff'], pyrocore: ['#5a3a34', '#ff7a2f', '#ffd23f'], sonarfinch: ['#eef6f8', '#2fb3c0', '#7ff5ff']
};
// Sets without shapes of their own are drawn like another set, in their own colours.
const LIKE = { voltpug: 'signalynx', glitchsprout: 'postling', driftshell: 'hydratoad', voidphantom: 'metermite', pyrocore: 'tramipede', sonarfinch: 'conelet' };
const PAINTED = ['stock', 'conelet', 'metermite', 'hydratoad', 'postling', 'signalynx', 'tramipede'];

const HEAD = {
  stock: (a, b, g) => [[b, O(0, -88, 4)], [0, 'M0 -84V-78'], [a, R(-19, -80, 38, 27, 11)], [INK, R(-11, -73, 30, 11, 5)], [g, O(2, -67.5, 3.5) + O(13, -67.5, 3.5)]],
  conelet: (a, b, g) => [[a, 'M-17 -62L-5 -100Q0 -104 5 -100L17 -62Z'], [b, 'M-11 -80L-7 -91H7L11 -80Z'], [g, R(-20, -66, 40, 13, 5)], [b, O(-3, -60, 4) + O(10, -60, 4)], [INK, O(-2, -60, 2) + O(11, -60, 2)]],
  metermite: (a, b, g) => [[0, 'M-9 -86Q-16 -100 -26 -97M9 -86Q16 -100 26 -97'], [a, 'M-19 -55V-72Q-19 -90 0 -90Q19 -90 19 -72V-55Z'], [b, 'M-13 -70Q-12 -83 1 -83Q14 -83 15 -70Z'], [INK, R(-8, -67, 24, 8, 2)], [g, O(0, -63, 2.6) + O(9, -63, 2.6)]],
  hydratoad: (a, b, g) => [[b, R(-7, -97, 14, 9, 2)], [a, 'M-21 -55V-72Q-21 -90 0 -90Q21 -90 21 -72V-55Z'], [b, R(-24, -72, 7, 13, 3) + R(17, -72, 7, 13, 3)], [INK, R(-10, -76, 27, 13, 6)], [g, O(1, -70, 4) + O(11, -70, 4)]],
  postling: (a, b, g) => [[g, 'M-18 -78L-30 -96L-13 -86Z'], [a, R(-20, -82, 40, 29, 6)], [b, 'M-20 -79L0 -64L20 -79V-72L0 -58L-20 -72Z'], [INK, O(-5, -74, 3.4) + O(11, -74, 3.4)]],
  signalynx: (a, b, g) => [[a, 'M-20 -68L-27 -102L-7 -82H7L27 -102L20 -68Z'], [a, R(-20, -82, 40, 29, 10)], [INK, R(-11, -76, 31, 12, 5)], [g, O(1, -70, 3.8) + O(13, -70, 3.8)], [b, O(4, -58, 3)]],
  tramipede: (a, b, g) => [[0, 'M-9 -86L-20 -99M9 -86L20 -99M-25 -99H-15M15 -99H25'], [b, R(-22, -87, 44, 34, 10)], [a, 'M-22 -66H22V-57Q0 -51 -22 -57Z'], [g, R(-15, -81, 14, 14, 3) + R(3, -81, 14, 14, 3)], [INK, O(-7, -73, 3) + O(11, -73, 3)]]
};

// An arm hangs from the shoulder at (x, -46). `out` holds it straight forward, to fire.
function arm(set, x, out) {
  const [a, b, g] = LOOK[set], upper = out ? R(x - 4, -50, 18, 11, 5) : R(x - 6, -48, 12, 17, 5);
  const hx = out ? x + 22 : x, hy = out ? -44 : -24;
  const hands = {
    stock: [[a, R(hx - 9, hy - 8, 18, 17, 6)], [g, O(hx + 2, hy, 4)]],
    conelet: [[a, `M${hx - 9} ${hy - 9}H${hx + 4}L${hx + 17} ${hy}L${hx + 4} ${hy + 9}H${hx - 9}Z`], [b, `M${hx - 2} ${hy - 8}h6v16h-6Z`]],
    metermite: [[a, R(hx - 8, hy - 7, 14, 14, 3)], [b, R(hx + 4, hy - 7, 14, 5, 2) + R(hx + 4, hy + 2, 14, 5, 2)]],
    hydratoad: [[a, O(hx - 2, hy, 11, 11)], [b, R(hx + 4, hy - 8, 12, 16, 3)], [g, O(hx + 14, hy, 4)]],
    postling: [[a, R(hx - 9, hy - 9, 22, 18, 3)], [b, `M${hx - 9} ${hy - 6}l11 8l11 -8v5l-11 8l-11 -8Z`]],
    signalynx: [[a, O(hx, hy, 10)], [g, `M${hx + 6} ${hy - 9}l13 4l-11 3ZM${hx + 8} ${hy}l13 3l-12 3ZM${hx + 5} ${hy + 8}l12 5l-14 0Z`]],
    tramipede: [[b, R(hx - 11, hy - 11, 26, 22, 5)], [a, R(hx - 11, hy + 1, 26, 10, 3)], [g, R(hx - 5, hy - 8, 16, 7, 2)]]
  };
  return [[a, upper], ...hands[LIKE[set] || set]];
}

const LEGS = {
  stock: (a, b) => [[a, R(-15, -23, 11, 19, 4) + R(5, -23, 11, 19, 4)], [b, 'M-20 0V-7Q-13 -12 -3 -7V0ZM3 0V-7Q13 -12 21 -7V0Z']],
  conelet: (a, b) => [[a, 'M-15 -23L-24 -4H-4L-6 -23ZM6 -23L4 -4H24L15 -23Z'], [b, R(-27, -6, 26, 7, 2) + R(1, -6, 26, 7, 2)]],
  metermite: (a) => [[0, 'M-8 -23L-20 -12L-10 -1M8 -23L-4 -10L8 -1M10 -23L24 -13L20 -1'], [a, O(-10, -1, 6, 4) + O(9, -1, 6, 4) + O(21, -1, 6, 4)]],
  hydratoad: (a, b) => [[a, R(-20, -22, 17, 19, 6) + R(3, -22, 17, 19, 6)], [b, R(-25, -7, 25, 8, 3) + R(1, -7, 25, 8, 3)]],
  postling: (a, b) => [[a, R(-12, -23, 7, 17, 3) + R(6, -23, 7, 17, 3)], [b, 'M-24 1L-8 -9L0 1ZM2 1L10 -9L28 1Z']],
  signalynx: (a, b) => [[a, 'M-14 -23Q-26 -14 -13 -11L-18 0H-6L-2 -23ZM6 -23Q-2 -13 9 -10L7 0H20Q22 -12 16 -23Z'], [b, O(-12, -2, 4) + O(15, -2, 4)]],
  tramipede: (a, b) => [[a, R(-24, -20, 48, 13, 6)], [b, R(-20, -17, 40, 4, 2)], [INK, O(-16, -5, 7) + O(0, -5, 7) + O(16, -5, 7)], [b, O(-16, -5, 2.5) + O(0, -5, 2.5) + O(16, -5, 2.5)]]
};

const dead = shapes => shapes.map(([f, d]) => [f && f != INK ? '#5c5560' : f, d]);
const crack = { head: 'M-6 -82L2 -72L-4 -66L5 -56', rarm: 'M20 -46L26 -38L19 -32L27 -22', larm: 'M-28 -46L-22 -38L-30 -32L-23 -22', legs: 'M-13 -22L-7 -14L-14 -9L-6 -1' };

/**
 * parts: {head, rarm, larm, legs} set names. broken: slots drawn as dead.
 * frame: '' standing, 'cast' right arm firing, 'skill' left arm raised, 'win' both arms up.
 */
export function botShapes(parts, broken = [], frame = '') {
  const [a, b, g] = LOOK.stock, out = {};
  const [la, lb, lg] = LOOK[parts.legs];
  out.legs = LEGS[LIKE[parts.legs] || parts.legs](la, lb, lg);
  out.head = HEAD[LIKE[parts.head] || parts.head](...LOOK[parts.head]);
  const far = arm(parts.larm, -26, frame == 'skill'), near = arm(parts.rarm, 25, frame == 'cast');
  out.larm = far; out.rarm = near;
  for (const slot of SLOTS) if (broken.includes(slot)) out[slot] = [...dead(out[slot]), [0, crack[slot]]];
  const lift = (shapes, up) => up ? shapes.map(([f, d], i) => [f, d, -26]) : shapes;
  const core = [[a, 'M-19 -52Q0 -60 19 -52L14 -23H-14Z'], [b, 'M-13 -48H13L10 -36H-10Z'], [INK, O(0, -42, 7)], [g, O(0, -42, 4)], [INK, R(-12, -26, 24, 6, 2)]];
  return [...lift(out.larm, frame == 'win'), ...out.legs, ...core, ...out.head, ...lift(out.rarm, frame == 'win')];
}

// ---------- The painted robot
// app/art/bot/<set>.webp holds five cells side by side: legs, torso, head, left arm, right arm, all cut to one
// skeleton, so any mix lines up. A set with no painting (or a bad one) leaves the drawn robot in its place.
const CELL = { legs: 0, torso: 1, head: 2, larm: 3, rarm: 4 };
const CW = 300, CH = 411, PAD = 90, TOP = 100;
const SHEETS = {}, MADE = new Map();
let loaded = () => {};
export const onBotPainted = f => { loaded = f; };
if (typeof Image != 'undefined') for (const set of PAINTED) {
  const im = new Image();
  im.onload = () => { if (im.naturalWidth != CW * 5 || im.naturalHeight != CH) return; SHEETS[set] = im; MADE.clear(); loaded(); };
  im.src = `app/art/bot/${set}.webp`;
}
// where the cracks run on a broken part, in cell pixels
const SPLIT = {
  head: 'M135 46L157 62L145 70L165 88', rarm: 'M193 112L215 130L203 142L229 166L219 180L241 214',
  larm: 'M107 112L85 130L97 142L71 166L81 180L59 214', legs: 'M123 240L105 270L121 282L99 318L111 330L95 372M181 260L199 292L185 304L205 346'
};
const canvas = (w, h) => { const v = document.createElement('canvas'); v.width = w; v.height = h; return v; };

// One part, lifted out of its sheet. Broken ones are greyed, darkened and split.
function piece(set, slot, dead) {
  const v = canvas(CW, CH), c = v.getContext('2d', { willReadFrequently: dead });
  c.drawImage(SHEETS[set], CELL[slot] * CW, 0, CW, CH, 0, 0, CW, CH);
  if (!dead) return v;
  const data = c.getImageData(0, 0, CW, CH), q = data.data;
  for (let i = 0; i < q.length; i += 4) { const grey = (.3 * q[i] + .59 * q[i + 1] + .11 * q[i + 2]) * .55 + 14; q[i] = q[i + 1] = grey; q[i + 2] = grey + 8; }
  c.putImageData(data, 0, 0);
  c.globalCompositeOperation = 'source-atop'; c.lineJoin = c.lineCap = 'round';
  const split = new Path2D(SPLIT[slot]);
  c.strokeStyle = INK; c.lineWidth = 5.5; c.stroke(split);
  c.strokeStyle = '#ffb52e'; c.lineWidth = 1.5; c.stroke(split);
  return v;
}

// Frames by name. Arms and legs turn clockwise in degrees; a right arm at -90 points at the Hexling.
const POSES = {
  i1: { up: 3, larm: 3, rarm: -3 }, i2: { up: 6, larm: 6, rarm: -6, head: 1 }, i3: { up: 3, larm: 3, rarm: -3 },
  cast: { rarm: -60 }, skill: { larm: 128 }, win: { larm: 128, rarm: -128 },
  shoot: { rarm: -82, larm: 9, stride: [13, -13], up: 7, lean: 3 },
  recoil: { rarm: -104, larm: 18, stride: [15, -13], up: 9, lean: -5, shift: -10, head: -5 },
  dash: { rarm: 20, larm: 42, stride: [30, -28], up: 12, lean: 17, head: -8 },
  hurt: { rarm: -38, larm: 46, stride: [9, -4], up: 10, lean: -15, shift: -16, head: -16 }
};

/**
 * The robot painted, or null while a painting it needs is not there. Same arguments as botShapes().
 * Draw `image` so that (x, y) is at the feet; 100 units are `unit` pixels of it.
 */
export function paintedBot(parts, broken = [], frame = '') {
  const id = [...SLOTS.map(s => parts[s]), broken.join(), frame].join('|');
  if (MADE.has(id)) return MADE.get(id);
  // the chassis belongs to the set most of the parts come from, or to the Runner when no set has the most
  const count = {};
  for (const s of SLOTS) count[parts[s]] = (count[parts[s]] || 0) + 1;
  const [first, second] = Object.entries(count).sort((a, b) => b[1] - a[1]);
  const chassis = second && second[1] == first[1] ? 'stock' : first[0];
  if (![chassis, ...SLOTS.map(s => parts[s])].every(set => SHEETS[set])) return null;
  const v = canvas(CW + 2 * PAD, CH + TOP), c = v.getContext('2d');
  c.translate(PAD, TOP);
  const pose = POSES[frame] || {};
  const about = (x, y, turn, dx = 0, dy = 0) => { c.translate(x + dx, y + dy); c.rotate(turn * Math.PI / 180); c.translate(-x, -y); };
  // the whole figure leans from the feet; everything above the hips also rides on `up`
  about(150, 402, pose.lean || 0, pose.shift || 0);
  const draw = (slot, turn = 0, up = pose.up || 0) => {
    const im = piece(slot == 'torso' ? chassis : parts[slot], slot, broken.includes(slot));
    c.save();
    if (slot == 'head') about(150, 100, pose.head || 0, 0, up);
    else if (slot == 'torso') about(150, 230, 0, 0, up);
    else about(slot == 'rarm' ? 200 : 100, 103, turn, 0, up); // the shoulder
    c.drawImage(im, 0, 0); c.restore();
  };
  if (pose.stride) {
    // the two legs are the two halves of the leg painting, swung from the hips
    const im = piece(parts.legs, 'legs', broken.includes('legs'));
    pose.stride.forEach((turn, i) => {
      c.save(); about(i ? 166 : 134, 238, turn, 0, (pose.up || 0) * .5);
      c.drawImage(im, i ? 150 : 0, 0, 150, CH, i ? 150 : 0, 0, 150, CH); c.restore();
    });
  } else draw('legs', 0, 0);
  draw('torso'); draw('head');
  draw('larm', pose.larm || 0);
  draw('rarm', pose.rarm || 0);
  const out = { image: v, x: PAD + 150, y: TOP + 402, unit: 335 };
  MADE.set(id, out);
  return out;
}
