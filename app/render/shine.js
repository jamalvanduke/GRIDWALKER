// Soft painted light for the effects: glows, tapered streaks and rings, drawn smooth over the stage.
export const rand = i => { let n = Math.imul(i * 374761 + 7, 1274126177); n ^= n >>> 15; n = Math.imul(n, -2048144777); return ((n ^ (n >>> 13)) >>> 0) / 4294967296; };
export const fade = (c, a, draw) => { if (a <= 0) return; const was = c.globalAlpha; c.globalAlpha = was * Math.min(1, a); draw(); c.globalAlpha = was; };

// A light that brightens what is under it. col is #rrggbb.
export function bloom(c, x, y, r, col, a = 1) {
  if (r <= 0 || a <= 0) return;
  c.save(); c.globalCompositeOperation = 'lighter';
  const g = c.createRadialGradient(x, y, 0, x, y, r);
  g.addColorStop(0, col); g.addColorStop(.4, col + '99'); g.addColorStop(1, col + '00');
  fade(c, a, () => { c.fillStyle = g; c.fillRect(x - r, y - r, 2 * r, 2 * r); });
  c.restore();
}
// A needle of light from distance `from` to `to` along angle a, `w` wide at its middle.
export function needle(c, x, y, a, from, to, w, col) {
  const dx = Math.cos(a), dy = Math.sin(a), mid = from + (to - from) * .35;
  c.fillStyle = col; c.beginPath();
  c.moveTo(x + dx * from, y + dy * from);
  c.lineTo(x + dx * mid - dy * w / 2, y + dy * mid + dx * w / 2);
  c.lineTo(x + dx * to, y + dy * to);
  c.lineTo(x + dx * mid + dy * w / 2, y + dy * mid - dx * w / 2);
  c.closePath(); c.fill();
}
export function halo(c, x, y, rx, ry, col, w = 1.5) {
  if (rx <= 0 || ry <= 0) return;
  c.strokeStyle = col; c.lineWidth = w; c.beginPath(); c.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2); c.stroke();
}
// A four-pointed glint.
export function twinkle(c, x, y, r, col = '#fff') {
  if (r <= 0) return;
  c.fillStyle = col; c.beginPath();
  c.moveTo(x, y - r); c.quadraticCurveTo(x, y, x + r, y); c.quadraticCurveTo(x, y, x, y + r);
  c.quadraticCurveTo(x, y, x - r, y); c.quadraticCurveTo(x, y, x, y - r); c.fill();
}
