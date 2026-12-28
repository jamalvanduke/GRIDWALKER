// Explains whatever is tapped, until the player turns it off. Nothing here blocks a tap: the note appears next to what
// the tap did, and taps go through it.
const FAR = 12, SLOW = 900;       // a drag or a long hold is not a tap
const AGAIN = 15000;              // while fighting, the same note is not repeated this soon

/**
 * el: the note's box, holding <b>, <p> and a button. on(): is it switched on? where(): the screen's name.
 * find(target, x, y): [title, words] or null. battle(words): shows a line in the battle's own message bar.
 */
export function createExplain(el, { on, off, where, find, battle }) {
  const title = el.querySelector('b'), words = el.querySelector('p'), said = new Map(), taps = new Map();
  let timer = 0;
  const hide = () => { clearTimeout(timer); el.hidden = true; };
  /** long: stay longer. rest: skip it when it was shown less than this many ms ago. */
  function show(note, { long = false, rest = 0 } = {}) {
    if (!note || !on()) return;
    const fight = where() == 'fight', now = performance.now(), key = (fight ? 'f' : '') + note[0];
    if (now - (said.get(key) ?? -1e9) < (fight ? AGAIN : rest)) return;
    if (fight) { if (battle(`${note[0]}: ${note[1]}`)) said.set(key, now); return; }
    said.set(key, now);
    title.textContent = note[0]; words.textContent = note[1];
    el.hidden = false; clearTimeout(timer);
    timer = setTimeout(hide, long ? 14000 : 3500 + note[1].length * 55);
  }
  addEventListener('pointerdown', e => taps.set(e.pointerId, { x: e.clientX, y: e.clientY, t: e.timeStamp, el: e.target }), { capture: true, passive: true });
  addEventListener('pointercancel', e => taps.delete(e.pointerId), { capture: true, passive: true });
  addEventListener('pointerup', e => {
    const d = taps.get(e.pointerId); taps.delete(e.pointerId);
    if (!d || !on() || !(d.el instanceof Element) || el.contains(d.el)) return;
    if (Math.hypot(e.clientX - d.x, e.clientY - d.y) > FAR || where() != 'fight' && e.timeStamp - d.t > SLOW) return;
    show(find(d.el, e.clientX, e.clientY));
  }, { capture: true, passive: true });
  // a keyboard presses buttons too
  addEventListener('click', e => { if (e.detail === 0 && e.isTrusted && e.target instanceof Element && !el.contains(e.target)) show(find(e.target)); }, { capture: true });
  el.querySelector('button').onclick = () => { hide(); off(); };
  return { show, hide, forget: () => said.clear() };
}
