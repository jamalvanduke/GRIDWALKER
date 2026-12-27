// Outlined lettering for the battle canvas. k scales it; the battle is laid out on a small grid of units.
const face = k => `800 ${9.5 * k}px Figtree, system-ui, sans-serif`;
let ruler;
export function textWidth(str, k = 1) {
  ruler ||= document.createElement('canvas').getContext('2d');
  ruler.font = face(k);
  return ruler.measureText(String(str).toUpperCase()).width;
}

// Draws str with the top of its capitals at y.
export function text(c, str, x, y, { col = '#fff', edge = '#14081c', k = 1, align = 'left' } = {}) {
  str = String(str).toUpperCase();
  c.save(); c.font = face(k); c.textAlign = align; c.textBaseline = 'alphabetic'; c.lineJoin = 'round';
  if (edge) { c.strokeStyle = edge; c.lineWidth = 2.4; c.strokeText(str, x, y + 7 * k); }
  c.fillStyle = col; c.fillText(str, x, y + 7 * k); c.restore();
}
