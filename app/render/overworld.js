// The tilted camera that follows the courier, the sky above the horizon and the Signal Posts.
// Ground coordinates (u, v) are map pixels from the courier; v grows towards the viewer.
const TAU = Math.PI * 2, INK = '#33121f';
const TILT = 55 * Math.PI / 180, COS = Math.cos(TILT), SIN = Math.sin(TILT);
const SMALLEST = .42;                       // nothing is drawn further off than this scale

/** zoom: 1 is the usual height; above that is closer. */
export function camera(w, h, zoom = 1) {
  const D = h * .8, cx = w / 2, cy = h * .64;
  const scale = v => D / (D - v * SIN);
  const vAt = Y => { const q = (Y - cy) / zoom; return q * D / (D * COS + q * SIN); };
  const vFar = D / SIN * (1 - 1 / SMALLEST), top = cy + vFar * COS * scale(vFar) * zoom, vNear = vAt(h) + 8, uMax = w / 2 / SMALLEST / zoom + 40;
  return {
    w, h, top, vFar, vNear, uMax,
    project(u, v) { const s = scale(v) * zoom; return [cx + u * s, cy + v * COS * s, s]; },
    unproject(X, Y) { const v = vAt(Math.max(Y, top)); return [(X - cx) / scale(v) / zoom, v]; },
    /** Lays a flat ground picture, covering u in ±uMax and v in vFar..vNear, onto the screen. */
    lay(c, flat, res) {
      for (let Y = Math.floor(top); Y < h; Y += 2) {
        const v = vAt(Math.max(Y, top)), v2 = vAt(Y + 2), s = scale(v) * zoom, sw = w / s;
        c.drawImage(flat, (uMax - sw / 2) * res, (v - vFar) * res, sw * res, Math.max(1, (v2 - v) * res), 0, Y, w, 2.6);
      }
    }
  };
}

// Sky colours by the hour on the phone: night, dawn, day, dusk.
const SKIES = [[0, '#050a18', '#123048'], [6, '#7cc4f2', '#e4f6fb'], [19, '#050a18', '#123048']];
export function sky(c, cam, hour, t) {
  const [, up, low] = SKIES.reduce((a, s) => hour >= s[0] ? s : a), H = Math.max(40, cam.top + 2);
  const g = c.createLinearGradient(0, 0, 0, H); g.addColorStop(0, up); g.addColorStop(1, low);
  c.fillStyle = g; c.fillRect(0, 0, cam.w, H);
  const night = hour >= 19 || hour < 6;
  c.fillStyle = night ? '#fff' : '#ffffffd0';
  if (night) for (let i = 0; i < 40; i++) c.fillRect((i * 97.3) % cam.w, (i * 53.9) % (H * .8), 2, 2);
  else for (let i = 0; i < 4; i++) {
    const x = ((i * 190 + t * (4 + i)) % (cam.w + 160)) - 80, y = H * (.25 + (i % 3) * .18);
    c.beginPath(); c.ellipse(x, y, 34, 9, 0, 0, TAU); c.ellipse(x + 16, y - 7, 18, 10, 0, 0, TAU); c.fill();
  }
}
/** A soft band that hides where the ground stops. */
export function haze(c, cam, hour) {
  const [, , low] = SKIES.reduce((a, s) => hour >= s[0] ? s : a);
  const g = c.createLinearGradient(0, cam.top, 0, cam.top + 70); g.addColorStop(0, low); g.addColorStop(1, low + '00');
  c.fillStyle = g; c.fillRect(0, cam.top - 1, cam.w, 72);
}

/** A Signal Post standing on (0, 0): a pole with a turning disc, teal when it has something to give. */
export function post(c, t, ready) {
  c.fillStyle = '#14081c44'; c.beginPath(); c.ellipse(0, 0, 22, 7, 0, 0, TAU); c.fill();
  c.fillStyle = INK; c.fillRect(-4, -70, 8, 70); c.fillStyle = '#cfd8e3'; c.fillRect(-2, -68, 3, 66);
  const turn = ready ? Math.abs(Math.cos(t * 2.2)) * .85 + .15 : 1, y = -86 - (ready ? Math.sin(t * 3) * 3 : 0);
  c.save(); c.translate(0, y); c.scale(turn, 1); c.lineWidth = 5;
  c.fillStyle = ready ? '#2fd3d6' : '#8a5a9c'; c.strokeStyle = INK; c.beginPath(); c.arc(0, 0, 24, 0, TAU); c.fill(); c.stroke();
  c.strokeStyle = '#fff'; c.lineWidth = 3; for (const r of [8, 15]) { c.beginPath(); c.arc(0, 4, r, -2.4, -.75); c.stroke(); }
  c.fillStyle = '#fff'; c.beginPath(); c.arc(0, 4, 3, 0, TAU); c.fill();
  c.restore();
}

/** (dx, dy) on the map (y down) as seen by someone facing `th` radians clockwise from north. */
export const turned = (dx, dy, th) => [dx * Math.cos(th) + dy * Math.sin(th), -dx * Math.sin(th) + dy * Math.cos(th)];

/** The little round map shown over the camera: you in the middle, facing up. */
export function radar(c, x, y, r, dots, th) {
  c.fillStyle = '#14081cb0'; c.strokeStyle = '#8ffaf2'; c.lineWidth = 2;
  c.beginPath(); c.arc(x, y, r, 0, TAU); c.fill(); c.stroke();
  for (const [dx, dy, col] of dots) {
    let [u, v] = turned(dx, dy, th); const d = Math.hypot(u, v), max = 10; if (d > max) { u *= max / d; v *= max / d; }
    c.fillStyle = col; c.beginPath(); c.arc(x + u / max * (r - 5), y + v / max * (r - 5), 3.5, 0, TAU); c.fill();
  }
  c.fillStyle = '#fff'; c.beginPath(); c.moveTo(x, y - 7); c.lineTo(x + 5, y + 5); c.lineTo(x - 5, y + 5); c.fill();
  const [nx, ny] = turned(0, -1, th); c.font = '800 11px Figtree,sans-serif'; c.textAlign = 'center'; c.fillStyle = '#ff5a4a'; c.fillText('N', x + nx * (r + 9), y + ny * (r + 9) + 4);
}

// ---------- landmarks: holograms standing on (0, 0)
const disc = (c, x, y, rx, ry, fill, line = '#e8fbff', w = 2) => { c.beginPath(); c.ellipse(x, y, rx, ry, 0, 0, TAU); if (fill) { c.fillStyle = fill; c.fill(); } if (line) { c.strokeStyle = line; c.lineWidth = w; c.stroke(); } };
const base = (c, t, col) => { disc(c, 0, 0, 30, 9, col + '55', col); disc(c, 0, 0, 40 + (t * 12) % 12, 13 + (t * 4) % 4, null, col + '88'); };
/** A small cube seen from a corner. */
function cube(c, x, y, s, col = ['#bff2ff', '#3fb4ee', '#2b7fd0']) {
  const face = (i, p) => { c.fillStyle = col[i]; c.beginPath(); p.forEach(([a, b], n) => c[n ? 'lineTo' : 'moveTo'](x + a * s, y + b * s)); c.closePath(); c.fill(); c.strokeStyle = '#ffffffcc'; c.lineWidth = 1; c.stroke(); };
  face(0, [[0, -1], [1, -.5], [0, 0], [-1, -.5]]); face(1, [[-1, -.5], [0, 0], [0, 1], [-1, .5]]); face(2, [[1, -.5], [0, 0], [0, 1], [1, .5]]);
}
/** A Data Node: a disc on a pole with a turning ring of panels and a cube above. Grey once collected. */
export function dataNode(c, t, ready) {
  const col = ready ? '#5ff0ff' : '#9aa9b8';
  base(c, t, col);
  c.fillStyle = '#e4eef6'; c.fillRect(-3, -54, 6, 54);
  disc(c, 0, -54, 25, 9, '#dbe9f4'); disc(c, 0, -57, 17, 6, col); disc(c, 0, -57, 7, 2.5, '#fff', null);
  for (let i = 0; i < 6; i++) { const a = t * .8 + i * TAU / 6, x = Math.cos(a) * 34, y = -86 + Math.sin(a) * 9; c.fillStyle = col + (Math.sin(a) > 0 ? 'cc' : '55'); c.fillRect(x - 8, y - 8, 16, 14); }
  if (ready) cube(c, 0, -88 + Math.sin(t * 2) * 4, 15);
}
/** A Relay Vault: a tall ringed tower with a hologram turning over it. Dim while sealed. */
export function tower(c, t, ready) {
  const glow = ready ? '#8a6cff' : '#7d8494', hi = ready ? '#c9b8ff' : '#b6bcc8';
  base(c, t, ready ? '#c99bff' : '#9aa9b8');
  c.fillStyle = glow; c.fillRect(-4, -40, 8, 40);
  disc(c, 0, -42, 30, 10, '#dfe6f5'); disc(c, 0, -52, 40, 13, glow); disc(c, 0, -58, 30, 10, '#dfe6f5');
  const g = c.createLinearGradient(-20, 0, 20, 0); g.addColorStop(0, glow); g.addColorStop(.5, hi); g.addColorStop(1, glow);
  c.fillStyle = g; c.fillRect(-20, -118, 40, 60);
  c.fillStyle = '#ffffffaa'; for (const x of [-20, -2, 16]) c.fillRect(x, -118, 4, 60);
  disc(c, 0, -118, 30, 10, '#dfe6f5'); disc(c, 0, -126, 22, 9, hi);
  disc(c, 0, -112 + Math.sin(t * 1.5) * 3, 47, 13, null, '#e8fbffcc', 3);
  if (ready) for (let i = 0; i < 7; i++) { const a = t + i * 2.4; cube(c, Math.cos(a) * (10 + i * 2.5), -164 + Math.sin(a * 1.3) * 14, i ? 5 : 13); }
}
/** A Workshop: a cluster of blocks being assembled over a small stand. */
export function cubes(c, t) {
  base(c, t, '#7fb6ff');
  c.fillStyle = '#dbe9f4'; c.fillRect(-3, -30, 6, 30); disc(c, 0, -30, 18, 6, '#5fc8f0');
  const col = ['#d6c4ff', '#8a6cff', '#4d7fe0'], lift = Math.sin(t * 2) * 3 - 68;
  for (const [x, y, s] of [[-14, 6, 13], [14, 6, 13], [0, -8, 15], [0, 14, 13]]) cube(c, x, lift + y, s, col);
  for (let i = 0; i < 5; i++) { const a = t * .7 + i * TAU / 5; cube(c, Math.cos(a) * 38, lift + Math.sin(a) * 18, 6); }
}
/** A Terminal: a lit screen on a stand, marking a place you found Wi-Fi. Dark while it cools down. */
export function terminal(c, t, ready) {
  const col = ready ? '#8effc0' : '#9aa9b8';
  base(c, t, col);
  c.fillStyle = '#dbe9f4'; c.fillRect(-4, -38, 8, 38);
  c.fillStyle = '#14304a'; c.strokeStyle = col; c.lineWidth = 3; c.beginPath(); c.roundRect(-30, -84, 60, 46, 6); c.fill(); c.stroke();
  c.fillStyle = col; for (let i = 0; i < 3; i++) c.fillRect(-21, -75 + i * 11, ready ? 14 + ((t * 2 + i) % 3) * 11 : 14, 4);
  c.lineCap = 'round'; for (let i = 0; i < 3; i++) { c.globalAlpha = ready ? .4 + .6 * ((t * 2 - i + 9) % 3 < 1) : .4; c.beginPath(); c.arc(0, -92, 7 + i * 9, Math.PI * 1.25, Math.PI * 1.75); c.stroke(); }
  c.globalAlpha = 1;
}
/** Tick marks round the range ring, like a dial. */
export function dial(c, x, y, r) {
  c.strokeStyle = '#eaffff'; c.globalAlpha = .75;
  for (let i = 0; i < 72; i++) { const a = i * TAU / 72, long = i % 6 == 0; c.lineWidth = long ? 4 : 2; c.beginPath(); c.moveTo(x + Math.cos(a) * r * .91, y + Math.sin(a) * r * .91); c.lineTo(x + Math.cos(a) * r * (long ? .83 : .87), y + Math.sin(a) * r * .87 + (long ? Math.sin(a) * -r * .04 : 0)); c.stroke(); }
  c.globalAlpha = 1;
}
