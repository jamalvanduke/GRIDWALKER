// The battle backdrop: a dark machine room with a grid floor running away to a horizon, cyan on your side and
// orange on the Hexling's. The painting of the place you met it glows faintly behind, so each zone still differs.
import { rand, fade, bloom } from './shine.js';

const PHOTO = {};
if (typeof Image != 'undefined') for (const zone of ['street', 'park', 'water', 'crossing', 'depot']) {
  const im = new Image(); im.onload = () => { PHOTO[zone] = im; cache = null; }; im.src = `app/art/bg/${zone}.webp`;
}
const CYAN = '#38e1ff', EMBER = '#ff7a3c';

// The parts that never move, painted once for each size.
function still(c, zone, w, h, horizon) {
  const base = c.createLinearGradient(0, 0, 0, h); base.addColorStop(0, '#060d1c'); base.addColorStop(.45, '#0b1a30'); base.addColorStop(1, '#070f20');
  c.fillStyle = base; c.fillRect(0, 0, w, h);
  const im = PHOTO[zone];
  if (im) {
    const sky = horizon + 6, k = Math.max(w / im.width, sky / (im.height / 2));
    c.save(); c.beginPath(); c.rect(0, 0, w, sky + 4); c.clip();
    fade(c, .28, () => c.drawImage(im, (w - im.width * k) / 2, sky - im.height / 2 * k, im.width * k, im.height * k));
    c.restore();
    const veil = c.createLinearGradient(0, 0, 0, sky + 4); veil.addColorStop(0, '#060d1ce6'); veil.addColorStop(.7, '#08132666'); veil.addColorStop(1, '#0b1a30');
    c.fillStyle = veil; c.fillRect(0, 0, w, sky + 4);
  }
  bloom(c, w * .14, horizon + 10, w * .36, '#0a5f86', .8);
  bloom(c, w * .86, horizon + 10, w * .36, '#7c2a2c', .8);
  // walls of readouts either side
  for (const [from, col, seed] of [[0, CYAN, 1], [w * .7, EMBER, 2]]) for (let i = 0; i < 70; i++) {
    const x = from + rand(i * seed + 3) * w * .3, y = 4 + rand(i * seed + 90) * (horizon - 8);
    c.fillStyle = col; fade(c, .1 + rand(i + seed) * .22, () => c.fillRect(x, y, 1 + rand(i + 5) * 13, .7));
  }
  // struts and the lit rim of the floor
  c.lineWidth = .6;
  for (let i = 0; i <= 8; i++) for (const [x, col] of [[w * i / 26, CYAN], [w - w * i / 26, EMBER]]) { c.strokeStyle = col; fade(c, .16, () => { c.beginPath(); c.moveTo(x, horizon); c.quadraticCurveTo(x, horizon * .35, x + (x < w / 2 ? 24 : -24), 0); c.stroke(); }); }
  const side = c.createLinearGradient(0, 0, w, 0); side.addColorStop(0, CYAN); side.addColorStop(.42, '#38e1ff22'); side.addColorStop(.58, '#ff7a3c22'); side.addColorStop(1, EMBER);
  c.fillStyle = side; c.fillRect(0, horizon, w, .9);
  // the floor, in perspective from a point above the horizon
  c.strokeStyle = side;
  const eye = horizon - 34;
  fade(c, .24, () => {
    c.beginPath();
    for (let i = -16; i <= 16; i++) { const x = w / 2 + i * 17, k = (h - eye) / (horizon - eye); c.moveTo(x, horizon); c.lineTo(w / 2 + i * 17 * k, h); }
    for (let y = horizon + 3, step = 4; y < h; y += step, step *= 1.24) { c.moveTo(0, y); c.lineTo(w, y); }
    c.stroke();
  });
}

let cache;
// Paints the backdrop for `zone`, the floor beginning at `horizon`. t moves the lights.
export function stage(c, zone, w, h, horizon, t) {
  const k = c.getTransform().a || 1, key = `${zone}:${w}x${h}x${horizon}x${k}`;
  if (cache?.key != key) {
    const v = document.createElement('canvas'); v.width = Math.ceil(w * k); v.height = Math.ceil(h * k);
    const g = v.getContext('2d'); g.scale(k, k); still(g, zone, w, h, horizon);
    cache = { key, v };
  }
  c.drawImage(cache.v, 0, 0, cache.v.width / k, cache.v.height / k);
  // data falling down the walls, and pulses running along the horizon
  for (let i = 0; i < 16; i++) {
    const right = i % 2, x = (right ? w * .72 : 0) + rand(i + 7) * w * .28, y = (rand(i + 31) * horizon + t * (8 + rand(i) * 16)) % horizon;
    c.fillStyle = right ? EMBER : CYAN; fade(c, .45, () => c.fillRect(x, y, .8, 2 + rand(i + 2) * 5));
  }
  for (const [way, col] of [[1, CYAN], [-1, EMBER]]) bloom(c, w / 2 - way * w / 2 + way * (t * 40 % (w / 2)), horizon, 9, col, .8);
}
