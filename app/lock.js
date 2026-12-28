// The capture lock: three rings, each smaller and faster than the last and spinning the other way. Tap while a
// ring's gold wedge is under the pointer at the top. The battle waits while the lock is open.
const RINGS = [ // seconds to vanish, radians a second, half the width of the wedge
  { time: 2.4, spin: 3.2, half: .55 }, { time: 2.1, spin: -4.2, half: .46 }, { time: 1.8, spin: 5.2, half: .38 }
];
const TAU = Math.PI * 2, PAUSE = .45, GOLD = '#ffd23f', CYAN = '#3fd4f0', RED = '#ff5a4a';

/** How far the middle of the wedge is from the pointer, `t` seconds into ring `n`. It starts opposite. */
export const offset = (n, t, slow = 1) => { const a = (Math.PI + RINGS[n].spin * slow * t) % TAU; return Math.abs(a > Math.PI ? a - TAU : a < -Math.PI ? a + TAU : a); };
export const onTarget = (n, t, slow = 1) => offset(n, t, slow) <= RINGS[n].half;

/** `el` covers the battle and holds one canvas. `calm` turns the rings more slowly. */
export function createLock(el, { calm = false, sound = () => {} } = {}) {
  const canvas = el.querySelector('canvas'), slow = calm ? .7 : 1;
  let run = null;
  const end = () => { const r = run; run = null; el.hidden = true; r.done(r.marks.filter(Boolean).length); };
  function judge(hit) {
    run.marks.push(hit); run.wait = PAUSE; sound(hit, run.marks.length, run.marks.length == 3 && run.marks.every(Boolean));
  }
  function draw() {
    const d = Math.min(2, devicePixelRatio || 1), w = canvas.clientWidth, h = canvas.clientHeight, c = canvas.getContext('2d');
    if (canvas.width != Math.round(w * d)) { canvas.width = Math.round(w * d); canvas.height = Math.round(h * d); }
    c.setTransform(d, 0, 0, d, 0, 0); c.clearRect(0, 0, w, h);
    const resting = run.wait > 0, n = run.marks.length - (resting ? 1 : 0), ring = RINGS[n], hit = run.marks.at(-1); // a tapped ring stays as it was tapped
    const t = run.t, x = w / 2, y = h * (h < w ? .45 : .76), /* upright: over the buttons, so the fighters stay in view */ most = Math.min(w, h) * (h < w ? .29 : .34), r = most * (1 - .68 * Math.min(1, t / ring.time)), a = -Math.PI / 2 + Math.PI + ring.spin * slow * t;
    const arc = (radius, from, to, colour, width) => { c.beginPath(); c.arc(x, y, radius, from, to); c.strokeStyle = colour; c.lineWidth = width; c.stroke(); };
    const dim = c.createRadialGradient(x, y, most, x, y, most * 1.9); dim.addColorStop(0, '#07121fe0'); dim.addColorStop(1, '#07121f66'); c.fillStyle = dim; c.fillRect(0, 0, w, h);
    c.lineCap = 'round';
    arc(most, 0, TAU, '#ffffff22', 2);
    arc(r, 0, TAU, resting ? (hit ? GOLD : RED) : '#3fd4f066', 8);
    for (let i = 0; i < 6; i++) arc(r + 12, a * .5 + i * TAU / 6, a * .5 + i * TAU / 6 + .35, CYAN, 3); // the outer teeth
    arc(r, a - ring.half, a + ring.half, resting && !hit ? RED : GOLD, 16);
    c.fillStyle = onTarget(n, t, slow) && !resting ? GOLD : '#fff'; // the pointer lights when it is time
    c.beginPath(); c.moveTo(x, y - r + 4); c.lineTo(x - 13, y - r - 24); c.lineTo(x + 13, y - r - 24); c.closePath(); c.fill();
    c.textAlign = 'center'; c.fillStyle = '#fff'; c.font = '900 26px Figtree,sans-serif';
    c.fillText(`${Math.round(run.odds(run.marks.filter(Boolean).length, run.marks.filter(m => !m).length) * 100)}%`, x, y + 9);
    c.font = `800 ${Math.min(18, w * .046)}px Figtree,sans-serif`;
    const say = resting ? (hit ? 'Locked!' : 'Missed') : 'Tap when the gold reaches the pointer', top = Math.max(24, y - most - 36);
    const wide = c.measureText(say).width + 24; c.fillStyle = '#07121fd9'; c.beginPath(); c.roundRect(x - wide / 2, top - 20, wide, 28, 8); c.fill(); // over the plates on a small phone
    c.fillStyle = '#fff'; c.fillText(say, x, top);
    // one dot for each ring, under the number: the smallest ring still holds them, and nothing on the board is covered
    for (let i = 0; i < 3; i++) { c.beginPath(); c.arc(x + (i - 1) * 14, y + 22, 4.5, 0, TAU); c.fillStyle = i >= run.marks.length ? '#ffffff66' : run.marks[i] ? GOLD : RED; c.fill(); }
  }
  const lock = {
    get open() { return !!run; },
    get state() { return run && { ring: run.marks.length, t: run.t, resting: run.wait > 0 }; },
    /** `odds(hits, misses)` is the chance to show; `done(hits)` is called after the third ring. */
    start(odds, done) { run = { odds, done, marks: [], t: 0, wait: 0 }; el.hidden = false; draw(); },
    close() { run = null; el.hidden = true; },
    tap() { if (run && !(run.wait > 0) && run.t > .12) judge(onTarget(run.marks.length, run.t, slow)); },
    step(dt) {
      if (!run) return;
      if (run.wait > 0) { if ((run.wait -= dt) <= 0) { if (run.marks.length == 3) return end(); run.t = 0; } }
      else if ((run.t += dt) >= RINGS[run.marks.length].time) judge(false); // it vanished
      draw();
    }
  };
  el.addEventListener('pointerdown', e => { e.preventDefault(); lock.tap(); });
  return lock;
}
