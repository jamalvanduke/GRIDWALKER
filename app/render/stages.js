// The five places a battle can happen. Each is a still picture painted once, plus a little movement.
const box = (c, col, x, y, w, h) => { c.fillStyle = col; c.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h)); };
const some = (a, b) => { let n = Math.imul(a * 374761 + b * 668265 + 7, 1274126177); n ^= n >>> 15; n = Math.imul(n, -2048144777); return ((n ^ (n >>> 13)) >>> 0) / 4294967296; };
const dot = (c, col, x, y, r) => { for (let i = -r; i <= r; i++) { const half = Math.floor(Math.sqrt(r * r - i * i + r)); box(c, col, x - half, y + i, half * 2 + 1, 1); } };
const bands = (c, cols, w, h) => cols.forEach((col, i) => {
  const step = h / cols.length;
  box(c, col, 0, i * step, w, step + 1);
  if (i) for (let x = 0; x < w; x += 2) box(c, cols[i - 1], x, i * step, 1, 1); // dithered seam
});
const stars = (c, w, h, n) => { for (let i = 0; i < n; i++) box(c, i % 5 ? '#ffffff70' : '#ffffff', some(i, 1) * w, some(i, 2) * h, 1, 1); };
const towers = (c, w, ground, col, lo, hi, wide, seed, glow) => {
  for (let x = -4, i = 0; x < w; i++) {
    const bw = Math.round(wide * (.7 + some(i, seed) * .7)), H = Math.round(lo + some(seed, i) * (hi - lo));
    box(c, col, x, ground - H, bw, H); box(c, '#ffffff1c', x, ground - H, bw, 1); box(c, '#00000030', x + bw - 3, ground - H + 1, 3, H - 1);
    if (some(i, seed + 1) > .6) { box(c, col, x + bw / 2, ground - H - 7, 1, 7); box(c, '#ff5a4a', x + bw / 2, ground - H - 8, 1, 1); }
    else if (some(i, seed + 2) > .7) { box(c, col, x + 3, ground - H - 4, 6, 4); box(c, col, x + 4, ground - H - 6, 4, 2); }
    for (let wx = x + 2; wx < x + bw - 4; wx += 4) for (let wy = ground - H + 3; wy < ground - 3; wy += 5) if (some(wx + seed, wy) > .72) box(c, glow, wx, wy, 2, 2);
    x += bw + 1;
  }
};

const STAGE = {
  street: {
    far(c, w, ground) {
      bands(c, ['#170b2b', '#22103a', '#321447', '#4a1a52', '#6d2359', '#97325f', '#c44a63', '#e8706a'], w, ground);
      stars(c, w, ground * .55, 40); dot(c, '#ffd9a030', w * .74, ground - 34, 19); dot(c, '#ffd9a0', w * .74, ground - 34, 13);
      towers(c, w, ground, '#6a2a5c', 22, 52, 13, 5, '#ffd23f55');
      towers(c, w, ground, '#4a1d4d', 14, 40, 17, 3, '#ffd23f99');
      towers(c, w, ground, '#2a1335', 4, 24, 23, 9, '#8fd3d6cc');
    },
    near(c, w, h, top, t) {
      box(c, '#2b1b33', 0, top, w, h - top); box(c, '#8fd3d6', 0, top, w, 1); box(c, '#4c3050', 0, top + 1, w, 4);
      box(c, '#8a6a7c', 0, h - 9, w, 2); box(c, '#5c4060', 0, h - 7, w, 7); for (let x = 0; x < w; x += 16) box(c, '#2b1b33', x, h - 7, 1, 7);
      for (let x = -40 + Math.floor(t * 30) % 40; x < w; x += 40) box(c, '#ffd23f', x, h - 16, 18, 2);
    }
  },
  park: {
    far(c, w, ground) {
      bands(c, ['#12233f', '#163457', '#1d4a6b', '#2a6478', '#43807f', '#6c9c83', '#a4b988', '#dccf8e'], w, ground);
      stars(c, w, ground * .4, 26); dot(c, '#fff3ea', w * .2, ground - 52, 8); dot(c, '#163457', w * .2 + 4, ground - 55, 7);
      for (const [col, base, amp, seed] of [['#3f7562', 26, 10, 1], ['#2b5a4c', 15, 7, 4]]) for (let x = 0; x < w; x++) { const H = base + Math.sin(x / 23 + seed) * amp + Math.sin(x / 9 + seed * 3) * 3; box(c, col, x, ground - H, 1, H); }
      for (let i = 0, x = 6; x < w; i++, x += 24 + some(i, 8) * 26) {
        const s = 7 + some(i, 9) * 6, y = ground - s - 7;
        box(c, '#4a2a1e', x - 1, y, 3, s + 7); dot(c, '#173a31', x, y - 2, s); dot(c, '#21503f', x - 2, y - 4, s - 3); dot(c, '#2f6b4c', x - 3, y - 6, Math.max(2, s - 7));
      }
    },
    near(c, w, h, top, t) {
      box(c, '#1e4434', 0, top, w, h - top); box(c, '#a9d18f', 0, top, w, 1);
      for (let i = 0; i < w / 3; i++) { const x = some(i, 21) * w, y = top + 3 + some(i, 22) * (h - top - 6); box(c, '#3d7a50', x, y, 1, 3); box(c, '#3d7a50', x + 2, y + 1, 1, 2); if (i % 9 == 0) box(c, ['#ffd23f', '#f7bfb2', '#fff'][i % 3], x, y - 1, 2, 2); }
      for (let i = 0; i < 12; i++) { const k = t * (.3 + some(i, 30) * .4) + i; if (Math.sin(k * 3) > -.2) box(c, '#fff6a0', (some(i, 31) * w + Math.sin(k) * 12 + w) % w, top - 46 + some(i, 32) * 44 + Math.cos(k * 1.3) * 6, 2, 2); }
    }
  },
  water: {
    far(c, w, ground) {
      bands(c, ['#1b1a46', '#2b2a68', '#46398a', '#6f4a94', '#a85f92', '#de7f86', '#ffab7c', '#ffd28c'], w, ground);
      stars(c, w, ground * .4, 24); dot(c, '#fff3c0', w * .5, ground - 12, 16);
      towers(c, w, ground - 9, '#3a2a62', 5, 18, 12, 14, '#ffd23f88');
      box(c, '#2b2a68', 0, ground - 9, w, 9);
      for (const x of [w * .12, w * .82]) { box(c, '#1b1a46', x, ground - 56, 3, 47); box(c, '#1b1a46', x - 6, ground - 56, 30, 3); box(c, '#1b1a46', x + 20, ground - 53, 1, 16); box(c, '#ff5a4a', x, ground - 58, 3, 2); box(c, '#1b1a46', x + 17, ground - 37, 7, 6); }
    },
    near(c, w, h, top, t) {
      ['#24628a', '#1b4a6d', '#133654', '#0d2741'].forEach((col, i) => box(c, col, 0, top + i * (h - top) / 4, w, (h - top) / 4 + 1));
      box(c, '#ffd28c', 0, top, w, 1);
      for (let i = 0; i < w / 4; i++) { const y = top + 3 + some(i, 41) * (h - top - 5), x = (some(i, 42) * w + t * (6 + some(i, 43) * 12)) % (w + 14) - 7; box(c, i % 6 ? '#8fd3d670' : '#fff3c0', x, y, 3 + some(i, 44) * 9, 1); }
    }
  },
  crossing: {
    far(c, w, ground) {
      bands(c, ['#07071c', '#0d0f2e', '#141844', '#1f2259', '#32286b', '#4b2e74', '#6b3478', '#8e3d77'], w, ground);
      stars(c, w, ground * .4, 20);
      towers(c, w, ground, '#1d1c4a', 34, 66, 19, 7, '#8fd3d666');
      towers(c, w, ground, '#12102e', 10, 36, 27, 12, '#ffd23faa');
      for (let i = 0, x = 14; x < w - 30; i++, x += 62 + some(i, 50) * 30) {
        const y = ground - 40 - some(i, 51) * 14, col = ['#ff5a8a', '#4fe0d0', '#ffd23f'][i % 3];
        box(c, '#05050f', x - 1, y - 1, 30, 16); box(c, col + '33', x - 4, y - 4, 36, 22); box(c, '#0d0f2e', x, y, 28, 14);
        for (let k = 0; k < 4; k++) box(c, col, x + 3 + k * 6, y + 3 + (k % 2) * 2, 4, 6); box(c, col, x + 3, y + 11, 22, 1);
      }
    },
    near(c, w, h, top, t) {
      box(c, '#171226', 0, top, w, h - top); box(c, '#ff5a8a', 0, top, w, 1);
      for (let x = 6; x < w; x += 22) box(c, '#ffffff22', x, top + 6, 12, h - top - 6);
      for (let i = 0; i < 5; i++) { const way = i % 2 ? 1 : -1, x = ((some(i, 60) * w + way * t * (90 + i * 25)) % (w + 80) + w + 80) % (w + 80) - 40; const y = top - 3 - (i % 3); box(c, way > 0 ? '#fff3c0' : '#ff5a4a', x, y, 3, 2); box(c, way > 0 ? '#fff3c055' : '#ff5a4a55', way > 0 ? x - 24 : x + 3, y, 24, 2); }
    }
  },
  depot: {
    far(c, w, ground) {
      bands(c, ['#1a0f14', '#24141b', '#2f1a22', '#3b2029', '#492830', '#573037'], w, ground);
      for (let x = -10; x < w; x += 54) {
        for (let i = 0; i < 24; i++) { const a = Math.PI * (i / 23); box(c, '#8a4a44', x + 27 - Math.cos(a) * 25, ground - 40 - Math.sin(a) * 25, 3, 3); }
        box(c, '#0f1626', x + 6, ground - 40, 43, 40); for (let k = 0; k < 3; k++) box(c, '#3a5a7a', x + 9 + k * 13, ground - 36, 11, 20);
        box(c, '#8a4a44', x, ground - 44, 6, 44); box(c, '#a8605a', x, ground - 44, 2, 44);
        box(c, '#ffd23f', x + 26, ground - 74, 4, 4); box(c, '#ffd23f22', x + 19, ground - 70, 18, 14); box(c, '#5a3a3a', x + 27, ground - 90, 2, 16);
      }
    },
    near(c, w, h, top, t) {
      box(c, '#241a1c', 0, top, w, h - top); box(c, '#ffd23f', 0, top, w, 2);
      for (let x = 0; x < w; x += 8) box(c, '#241a1c', x, top, 4, 2);
      for (let x = -12 + Math.floor(t * 4) % 12; x < w; x += 12) box(c, '#4a3330', x, top + 8, 5, h - top - 8);
      for (const y of [top + 11, h - 7]) { box(c, '#b8c4d0', 0, y, w, 2); box(c, '#5a6470', 0, y + 2, w, 1); }
    }
  }
};

// Painted backgrounds replace the drawn ones once loaded. Each has its horizon across the middle.
const PHOTO = {};
for (const zone in STAGE) { const im = new Image(); im.onload = () => { PHOTO[zone] = im; }; im.src = `app/art/bg/${zone}.webp`; }

let cache;
// Paints the place called `zone` with its ground starting at `horizon`.
export function stage(c, zone, w, h, horizon, t) {
  const im = PHOTO[zone];
  if (im) {
    const half = im.height / 2, k = Math.max(w / im.width, horizon / half, (h - horizon) / half);
    c.drawImage(im, (w - im.width * k) / 2, horizon - half * k, im.width * k, im.height * k);
    c.fillStyle = '#14081c38'; c.fillRect(0, 0, w, h); // dim it so the fight stands out
    return;
  }
  const place = STAGE[zone] || STAGE.street, key = `${zone}:${w}x${h}x${horizon}`;
  if (cache?.key != key) {
    const v = document.createElement('canvas'); v.width = w; v.height = h;
    place.far(v.getContext('2d'), w, horizon); cache = { key, v };
  }
  c.drawImage(cache.v, 0, 0);
  place.near(c, w, h, horizon, t);
}
