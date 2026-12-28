// The courier on the map and in the creator: five people, each a jointed 3D figure (app/render3d/carrier.js) drawn live, so
// they can face any way. A phone too slow for that gets the same figure from a sheet of frames drawn once, seen from three
// sides. Until the figure is ready, and without WebGL 2, a still painting of the person is walked as a cut-out puppet.
export const MODELS = ['kai', 'lin', 'alex', 'marcus', 'chloe'];
/** What each of them wears unless the player picks other colours. */
export const OWN = {
  kai: { coat: '#f0761c', skin: '#edb68e', hair: '#6a3f28' }, lin: { coat: '#7a3fb4', skin: '#8f5a3c', hair: '#2b1d24' }, alex: { coat: '#17968f', skin: '#f3cdb0', hair: '#c3cad6' },
  marcus: { coat: '#2f62a8', skin: '#7a4a30', hair: '#241a1c' }, chloe: { coat: '#b4e01e', skin: '#f2c3a2', hair: '#e8549a' }
};
export const COLOURS = {
  coat: ['#f0761c', '#d8394a', '#7a3fb4', '#2f62a8', '#17968f', '#b4e01e', '#e4dfd6'],
  skin: ['#f3cdb0', '#f2c3a2', '#edb68e', '#c98a63', '#8f5a3c', '#7a4a30', '#56331f'],
  hair: ['#241a1c', '#2b1d24', '#6a3f28', '#b5482f', '#e0a94a', '#c3cad6', '#e8549a', '#3a8fd0']
};
// The armour models of older saves, and who stands in for each.
const BEFORE = { vanguard: 'kai', sentinel: 'marcus', recon: 'lin', specialist: 'alex', strider: 'chloe' };

/** A saved look made valid: older models become one of the five, in that person's own colours. */
export function settle(look = {}) {
  const known = MODELS.includes(look?.model), model = known ? look.model : BEFORE[look?.model] || MODELS[0], out = { model };
  for (const k in COLOURS) out[k] = known && COLOURS[k].includes(look[k]) ? look[k] : OWN[model][k];
  return out;
}

const VIEWS = ['front', 'side', 'back'], stills = {}, waiting = new Set(), still = matchMedia('(prefers-reduced-motion:reduce)');
const tell = () => { for (const f of waiting) f(); };
/** f is called whenever there is a better picture of the courier than before. */
export const onPainted = f => { waiting.add(f); };
const load = src => new Promise((ok, no) => { const im = new Image(); im.onload = () => ok(im); im.onerror = no; im.src = src; });
function fetchStills(model) {
  if (stills[model]) return; stills[model] = {};
  for (const v of VIEWS) load(`app/art/model/${model}-${v}.webp`).then(im => { stills[model][v] = im; tell(); }).catch(() => {});
}

// ---------- the 3D figure: there is at most one WebGL context here, and none once a slow phone has its frames
let kit = null, failed = false, tries = 0, ready = false, carrier = null, sheet = null, live = 0;
let mob3d = null, pack = null; // the live Hexlings, drawn by the courier's renderer
import('../render3d/hexling-map.js').then(m => { mob3d = m; }).catch(() => {});
import('../render3d/carrier.js').then(m => { kit = m; tell(); }).catch(e => { failed = true; console.warn('No 3D courier:', e.message); });
/** The figure, or null while it is not ready to be drawn. */
function figure(look) {
  if (carrier?.lost) { carrier = null; scatter(); }
  if (!carrier && kit && !failed) try {
    const c = carrier = kit.createCarrier(); ready = false;
    c.warm(look).then(() => { if (c == carrier) { ready = true; tell(); } });
  } catch (e) {
    failed = true; console.warn('No 3D courier:', e.message);
    if (e.message != 'software renderer' && ++tries < 4) setTimeout(() => { failed = false; }, 4000 * tries); // a busy phone may refuse now and allow it later
  }
  return ready ? carrier : null;
}
function release() { scatter(); carrier?.lose(); carrier = null; ready = false; }
const same = (a, b) => a && ['model', 'coat', 'skin', 'hair'].every(k => a[k] == b[k]);
let cost = 0, next = 0, slow = 0, soon = 0;
/** Draws the next missing frames: all that is needed for one view at first, then a few at a time. */
function prepare(look, view) {
  if (!kit) return null;
  if (!same(sheet?.look, look)) sheet = kit.createSheet({ ...look });
  const now = performance.now();
  if (failed || sheet.done || now < next || now - live < 800) return sheet; // waiting its turn, or the creator is using the figure
  const c = figure(look); if (!c) return sheet;
  const fresh = !sheet.ready(view); sheet.want(view);
  const more = sheet.fill(c, fresh || cost > 6 ? 1 : 3), spent = performance.now() - now;
  if (!fresh) { cost = spent; slow = spent > 70 ? slow + 1 : 0; }
  next = now + spent * 4; // at most a quarter of the time goes on this
  if (slow > 3) { failed = true; tries = 9; release(); return sheet; } // no real graphics chip: the paintings will do
  if (!more) { sheet.done = true; release(); }
  if (fresh) { clearTimeout(soon); soon = setTimeout(tell); }
  return sheet;
}

/** Whether there is any picture of this look yet. Until then it is drawn by code. */
export const hasPainting = look => { fetchStills(look.model); return !!(kit && !failed) || VIEWS.every(v => stills[look.model][v]); };

// ---------- the figure on the map, live
const RATE = 1.7, LOOK_DOWN = 24 * Math.PI / 180, TALL = 1.78 * 1.045, SHOWN = 2.16; // strides a second, and the figure's scale in metres
const me = { angle: null, k: 0, phase: 0, still: 0, gaze: 0, lean: 0, at: 0, spent: 0, gap: 0, n: 0, level: 0, px: 320 };
/** 0: everything live. 1: Hexlings drawn half as often. 2: Hexlings stand still. 3: the courier comes from the sheet. 4: no graphics chip. */
export const heroLevel = () => failed ? 4 : me.level;
const toward = (a, b, k) => a + Math.atan2(Math.sin(b - a), Math.cos(b - a)) * k;
function blit(c, fig, h) { const H = h / TALL * SHOWN, W = H * fig.canvas.width / fig.canvas.height; c.drawImage(fig.canvas, -W / 2, -H * fig.feet, W, H); }
const sized = (c, h) => { const m = c.getTransform(), px = Math.hypot(m.a, m.b) * h / TALL * SHOWN; return Math.max(160, Math.min(640, Math.ceil(px / 32) * 32)); };
/**
 * Draws the live figure standing on (0, 0), `h` tall, and says whether it could.
 * to: the way they should face on the screen, 0 towards the viewer and a quarter turn to the right.
 * eye: the way to something worth looking at, or null. calm: no movement but the walking itself.
 */
export function mapHero(c, look, h, { to = 0, walk = false, eye = null, calm = false } = {}) {
  if (me.level > 2 || failed) return false;
  const fig = figure(look); if (!fig) return false;
  const now = performance.now(), gone = now - me.at, dt = Math.min(.1, gone / 1000); me.at = now;
  if (me.angle === null || gone > 1000) { me.angle = to; me.k = walk ? 1 : 0; me.gaze = me.lean = 0; }
  const before = me.angle; me.angle = calm ? to : toward(me.angle, to, 1 - Math.exp(-dt * 11));
  const turning = Math.atan2(Math.sin(me.angle - before), Math.cos(me.angle - before)) / Math.max(.008, dt);
  me.k += Math.sign((walk ? 1 : 0) - me.k) * Math.min(Math.abs((walk ? 1 : 0) - me.k), calm ? 1 : dt * 5);
  if (me.k > 0) me.phase = (me.phase + dt * RATE) % 1; else me.phase = 0;
  me.still = walk ? 0 : me.still + dt;
  const off = eye === null ? 0 : Math.atan2(Math.sin(eye - me.angle), Math.cos(eye - me.angle)) * 180 / Math.PI, near = 1 - Math.exp(-dt * 5);
  me.gaze += ((Math.abs(off) > 115 ? 0 : Math.max(-62, Math.min(62, off)) * (walk ? .5 : 1)) - me.gaze) * near;
  me.lean += (Math.max(-7, Math.min(7, -turning * 1.6)) * me.k - me.lean) * near;
  {
    const u = me.still % 9, ease = (a, b) => { const k = Math.max(0, Math.min(1, (u - a) / (b - a))); return k * k * (3 - 2 * k); }, raise = calm ? 0 : ease(4, 4.6) - ease(7.4, 8);
    const pose = { breath: calm ? 0 : me.still / 3 % 1, look: raise, gaze: calm ? 0 : me.gaze * (1 - raise), lean: calm ? 0 : me.lean };
    if (me.k > 0 && !calm) Object.assign(pose, { walk: me.phase, stride: me.k * me.k * (3 - 2 * me.k) });
    const px = me.px = sized(c, h); fig.draw(look, pose, me.angle, px, px, SHOWN, LOOK_DOWN); // square, the same as the Hexlings: changing size every frame is slow
  }
  blit(c, fig, h);
  // what it costs: the drawing itself where that is done by the processor, or else the time between frames
  me.spent += (performance.now() - now - me.spent) * .15; if (gone < 400) me.gap += (gone - me.gap) * .05;
  if (++me.n > 12 && me.spent > 30) { failed = true; tries = 9; me.level = 3; release(); } // no real graphics chip
  else if (me.n > 90 && me.gap > 40) { me.level++; me.n = 0; me.gap = 0; if (me.level > 2) release(); }
  return true;
}

// ---------- the Hexlings on the map, live. Each keeps its last picture; a few are drawn afresh in every frame.
const METRE = 54, herd = new Map(), MOST = 10; // units a metre, and how many are kept
let calling = 0, called = 0;
function scatter() { for (const e of herd.values()) if (e.one && pack) pack.remove(e.one); herd.clear(); pack?.dispose(); pack = null; }
/**
 * Draws Hexling m (kind m.k, or the depot giant) standing on (0, 0) and says whether it could.
 * to: the way it should face on the screen. near: whether the courier is close, which makes it show its attack. k: size.
 */
export function mapHexling(c, m, { to = 0, near = false, k = 1 } = {}) {
  if (me.level > 2 || failed || !pack && !(mob3d && carrier && ready)) return false;
  let e = herd.get(m); if (!e) { if (herd.size >= MOST) return false; herd.set(m, e = { m, cv: null, one: null, at: 0, angle: to, next: 2, wind: 0 }); }
  // never quite side-on: a wing or a face seen from the edge says nothing. The owl is the flattest.
  const most = m.k == 'hexchrono' ? .55 : 1.05; to = Math.atan2(Math.sin(to), Math.cos(to)); to = Math.max(-most, Math.min(most, to));
  if (m.kind == 'depot') k /= mob3d.GIANT;
  e.near = near; e.asked = performance.now(); e.px = k > 2 ? sized(c, mob3d.SPAN * METRE * k * TALL / SHOWN) : 0; e.to = to; // a close-up gets a sharper picture
  if (!e.cv) return false;
  const H = mob3d.SPAN * METRE * k; c.drawImage(e.cv, -H / 2, -H * pack.feet, H, H); return true;
}
/** Draws the Hexlings that have waited longest. Call once a frame, after the map. */
export function tendHexlings(calm = false) {
  const now = performance.now(); if (!herd.size || !carrier || !ready || failed || !mob3d) return;
  for (const [m, e] of herd) if (now - e.asked > 4000) { if (e.one) pack.remove(e.one); herd.delete(m); }
  pack ||= mob3d.createPack(carrier.renderer, calm);
  // making a creature takes a moment, so one at a time with a rest between
  const fresh = [...herd.values()].find(e => !e.one); if (fresh && now > calling && now - called > 250) { called = now; fresh.one = fresh.m.kind == 'depot' ? pack.add('hexwall', true) : pack.add(fresh.m.k); calling = performance.now() + Math.min(900, (performance.now() - now) * 5); return; }
  const due = [...herd.values()].filter(e => e.one?.ready && now - e.asked < 200 && (!e.cv || me.level < 2)).sort((a, b) => (a.cv ? a.at - (a.near ? 25 : 0) : 0) - (b.cv ? b.at - (b.near ? 25 : 0) : 0));
  for (const e of due.slice(0, me.level ? 1 : 2)) {
    const dt = e.at ? Math.min(.1, (now - e.at) / 1000) : .016; e.at = now; e.angle = calm ? e.to : toward(e.angle, e.to, 1 - Math.exp(-dt * 4));
    // close to the courier it squares up: the same wind-up and strike as in battle
    if (e.near && !calm) { e.next -= dt; if (e.next <= 0 && !e.wind) { e.wind = .8; e.one.unit.act('windup', { time: .8 }); } } else if (!e.wind) e.next = Math.max(e.next, 1);
    if (e.wind) { e.wind -= dt; if (e.wind <= 0) { e.wind = 0; e.next = 4 + Math.random() * 3; e.one.unit.act('attack', {}); } }
    const src = pack.draw(e.one, e.angle, dt, e.px || me.px), size = src.width; e.cv ||= document.createElement('canvas'); const q = e.cv.getContext('2d');
    if (e.cv.width != size) e.cv.width = e.cv.height = size; else q.clearRect(0, 0, size, size); q.drawImage(src, 0, 0);
  }
}

let gait = false, since = 0;
/**
 * Draws the courier standing on (0, 0), `h` tall. view: 'front' | 'side' (facing right) | 'back'.
 * how: { walk, t } - whether they are walking, and the game time in seconds.
 */
export function paintedHero(c, look, view, h, { walk = false, t = 0, flat = false } = {}) {
  if (me.level < 3 && !failed) { // the live figure does the walking; this is for portraits, and the moment before it is ready
    const fig = figure(look);
    if (fig) { const px = sized(c, h); fig.draw(look, { breath: 0, look: 0 }, { front: 0, side: Math.PI / 2, back: Math.PI }[view], px, px); return blit(c, fig, h); }
    const im = stills[look.model]?.[view]; if (im) puppet(c, im, view, walk ? [1, 0, 2, 0][Math.floor(t * 8) % 4] : 0, h);
    return;
  }
  const s = prepare(look, view);
  if (!flat && walk != gait) { gait = walk; since = t; }
  if (s?.ready(view) && (s.done || !failed)) return s.paint(c, view, walk, t - since, h, flat || still.matches);
  const im = stills[look.model]?.[view]; if (im) puppet(c, im, view, walk ? [1, 0, 2, 0][Math.floor(t * 8) % 4] : 0, h);
}

/** The creator's view, alive: they stand, check the device and walk on the spot. angle turns them round. */
export function liveHero(c, look, w, h, t, angle) {
  const fig = figure(look); fetchStills(look.model);
  if (!fig) { const im = stills[look.model].front; if (im) { c.save(); c.translate(w / 2, h * (1 - .115 / 2.16)); puppet(c, im, 'front', 0, h * 1.86 / 2.13); c.restore(); } return; }
  live = performance.now(); clearTimeout(soon); soon = setTimeout(() => { if (me.level > 2 && (!sheet || sheet.done)) release(); }, 1500);
  const u = t % 14, ease = (a, b) => { const k = Math.max(0, Math.min(1, (u - a) / (b - a))); return k * k * (3 - 2 * k); }, calm = still.matches || document.documentElement.classList.contains('calm');
  const pose = calm ? { breath: 0, look: 0 } : { breath: t / 3 % 1, look: ease(2.5, 3.2) - ease(6, 6.6), walk: t * 1.15 % 1, stride: ease(7.6, 8.1) - ease(12.6, 13.1) };
  const k = Math.min(2, devicePixelRatio || 1); c.drawImage(fig.draw(look, pose, angle, Math.round(w * k), Math.round(h * k), 2.13), 0, 0, w, h);
}

// A still painting walked as a cut-out: two halves of a step.
// The paintings show 2.06 metres, .11 of it below the feet; h is 1.86 metres.
function puppet(c, im, view, stride, h) {
  const W = im.width, H = im.height, k = h / 1.86 * 2.06 / H;
  c.save(); c.scale(k, k); c.translate(-W / 2, -H * (1 - .11 / 2.06));
  const slice = (x0, y0, x1, y1) => c.drawImage(im, x0, y0, x1 - x0, y1 - y0, x0, y0, x1 - x0, y1 - y0);
  if (!stride) { c.drawImage(im, 0, 0); c.restore(); return; }
  if (view == 'side') {
    // the legs overlap in profile, so the same pair swings twice: the far one behind, in shade
    const top = H * .57, swing = stride == 1 ? .2 : -.2;
    for (const [angle, shade] of [[-swing, .65], [swing, 1]]) {
      c.save(); c.filter = `brightness(${shade})`; c.translate(W / 2, H * .55); c.rotate(angle); c.translate(-W / 2, -H * .55);
      slice(0, top, W, H); c.restore();
    }
    slice(0, 0, W, H * .63);
  } else {
    const hip = H * .55, left = W * .2, right = W * .8, lift = stride == 1 ? [H * .04, 0] : [0, H * .04];
    // each leg: narrow beside the hands, full width lower down so the boots are not cut
    const low = H * .66;
    [[left, 0], [W / 2, W / 2]].forEach(([top, foot], i) => {
      c.drawImage(im, top, hip, W / 2 - left, low - hip, top, hip, W / 2 - left, low - hip);
      c.drawImage(im, foot, low, W / 2, H - low, foot, low, W / 2, H - low - lift[i]);
    });
    slice(0, 0, W, hip + 1);
    slice(0, hip, left, H * .66); slice(right, hip, W, H * .66); // hands hang below the hip
  }
  c.restore();
}
