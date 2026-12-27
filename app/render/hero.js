// The courier on the map and in the creator. The five people are 3D figures (app/render3d/carrier.js) drawn once into a
// sheet of frames, so the map only copies pictures. Until that is ready, and on phones without WebGL 2, a still painting
// of the same person is walked as a cut-out puppet.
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

// ---------- the 3D figure: there is at most one WebGL context here, and none once the frames are drawn
let kit = null, failed = false, tries = 0, ready = false, carrier = null, sheet = null, live = 0;
import('../render3d/carrier.js').then(m => { kit = m; tell(); }).catch(e => { failed = true; console.warn('No 3D courier:', e.message); });
/** The figure, or null while it is not ready to be drawn. */
function figure(look) {
  if (carrier?.lost) carrier = null;
  if (!carrier && kit && !failed) try {
    const c = carrier = kit.createCarrier(); ready = false;
    c.warm(look).then(() => { if (c == carrier) ready = true; });
  } catch (e) {
    failed = true; console.warn('No 3D courier:', e.message);
    if (++tries < 4) setTimeout(() => { failed = false; }, 4000 * tries); // a busy phone may refuse now and allow it later
  }
  return ready ? carrier : null;
}
function release() { carrier?.lose(); carrier = null; ready = false; }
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

let gait = false, since = 0;
/**
 * Draws the courier standing on (0, 0), `h` tall. view: 'front' | 'side' (facing right) | 'back'.
 * how: { walk, t } - whether they are walking, and the game time in seconds.
 */
export function paintedHero(c, look, view, h, { walk = false, t = 0, flat = false } = {}) {
  const s = prepare(look, view);
  if (!flat && walk != gait) { gait = walk; since = t; }
  if (s?.ready(view) && (s.done || !failed)) return s.paint(c, view, walk, t - since, h, flat || still.matches);
  const im = stills[look.model]?.[view]; if (im) puppet(c, im, view, walk ? [1, 0, 2, 0][Math.floor(t * 8) % 4] : 0, h);
}

/** The creator's view, alive: they stand, check the device and walk on the spot. angle turns them round. */
export function liveHero(c, look, w, h, t, angle) {
  const fig = figure(look); fetchStills(look.model);
  if (!fig) { const im = stills[look.model].front; if (im) { c.save(); c.translate(w / 2, h * (1 - .115 / 2.16)); puppet(c, im, 'front', 0, h * 1.86 / 2.13); c.restore(); } return; }
  live = performance.now(); clearTimeout(soon); soon = setTimeout(() => { if (!sheet || sheet.done) release(); }, 1500);
  const u = t % 14, ease = (a, b) => { const k = Math.max(0, Math.min(1, (u - a) / (b - a))); return k * k * (3 - 2 * k); }, calm = still.matches;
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
