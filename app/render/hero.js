// The painted courier: front, side and back paintings, walked as cut-out puppets. Each armour model has its own
// three paintings. The older courier paintings are recoloured through a mask (red = jacket, green = skin,
// blue = hair) and stand in for a model that has none. Left is the side view mirrored.
export const MODELS = ['vanguard', 'sentinel', 'recon', 'specialist', 'strider'];
const VIEWS = ['front', 'side', 'back'], PAINTED = ['bun', 'short', 'spikes'];
const BASE = { coat: '#ffb52e', skin: '#c98a63', hair: '#33121f' }; // the colours as painted
const art = {}, made = {};
let ready = () => {};
export const onPainted = f => { ready = f; };

const load = src => new Promise((ok, no) => { const im = new Image(); im.onload = () => ok(im); im.onerror = no; im.src = src; });
for (const style of PAINTED) for (const view of VIEWS)
  Promise.all([load(`app/art/hero/${style}-${view}.webp`), load(`app/art/hero/${style}-${view}-mask.webp`)])
    .then(([im, mask]) => { art[`${style}-${view}`] = [im, mask]; ready(); }).catch(() => {});
for (const model of MODELS) for (const view of VIEWS)
  load(`app/art/model/${model}-${view}.webp`).then(im => { art[`${model}-${view}`] = [im]; ready(); }).catch(() => {});

const rgb = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
const lum = ([r, g, b]) => .3 * r + .59 * g + .11 * b;

// The painting in the chosen colours. Shading is kept by scaling the new colour with each pixel's brightness.
function coloured(id, look) {
  if (!art[id][1]) return art[id][0]; // the armour models keep their own colours
  const key = [id, look.coat, look.skin, look.hair].join();
  if (made[key]) return made[key];
  const [im, mask] = art[id], v = document.createElement('canvas');
  v.width = im.width; v.height = im.height;
  const c = v.getContext('2d', { willReadFrequently: true });
  c.drawImage(mask, 0, 0); const m = c.getImageData(0, 0, v.width, v.height).data;
  c.clearRect(0, 0, v.width, v.height); c.drawImage(im, 0, 0);
  const data = c.getImageData(0, 0, v.width, v.height), q = data.data;
  ['coat', 'skin', 'hair'].forEach((part, channel) => {
    if (look[part] == BASE[part]) return;
    const to = rgb(look[part]);
    let sum = 0, n = 0;
    for (let j = 0; j < q.length; j += 4) if (m[j + channel] > 128) { sum += lum([q[j], q[j + 1], q[j + 2]]); n++; }
    const mean = sum / Math.max(1, n);
    for (let j = 0; j < q.length; j += 4) {
      if (m[j + channel] <= 128) continue;
      const k = lum([q[j], q[j + 1], q[j + 2]]) / mean;
      for (let i = 0; i < 3; i++) q[j + i] = part == 'hair' ? to[i] * (.55 + .45 * k) + Math.max(0, k - 1.3) * 45 : to[i] * k;
    }
  });
  c.putImageData(data, 0, 0);
  return (made[key] = v);
}

/** Whether there is a painting for this look. Other hairstyles and headwear are still drawn by code. */
const hasModel = look => VIEWS.every(view => art[`${look.model}-${view}`]);
export const hasPainting = look => hasModel(look) || look.gear == 'band' && VIEWS.every(view => art[`${look.style}-${view}`]);

/**
 * Draws the courier standing on (0, 0), `h` tall. view: 'front' | 'side' (facing right) | 'back'.
 * stride: 0 standing, 1 or 2 the two halves of a step.
 */
export function paintedHero(c, look, view, stride, h) {
  const im = coloured(`${hasModel(look) ? look.model : look.style}-${view}`, look), W = im.width, H = im.height, k = h / H;
  c.save(); c.scale(k, k); c.translate(-W / 2, -H);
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
