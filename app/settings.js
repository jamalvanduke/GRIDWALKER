// The settings screen. Each choice is kept in the save under `set`, and takes effect at once.
export const DEFAULTS = { explain: 1, goals: 1, pace: 'normal', lefty: 0, skip: 0, sfx: 3, music: 3, buzz: 1, big: 0, calm: 0, awake: 1, zoom: 1 };
export const PACES = { slow: .55, normal: .75, fast: 1 };
const LEVELS = [[0, 'Off'], [1, 'Low'], [2, 'Mid'], [3, 'Full']];
/** How loud a level is, from 0 to 1. */
export const loud = n => [0, .3, .62, 1][n] ?? 1;

const ROWS = [
  'Help',
  { k: 'explain', n: 'Explain what I tap', d: 'A short note about everything you touch.' },
  { k: 'goals', n: 'Show my next step', d: 'On the map, until you have done them all.' },
  'Battle',
  { k: 'pace', n: 'Battle speed', d: 'For you and the Hexling alike. Duels always run at full speed.', pick: [['slow', 'Slow'], ['normal', 'Normal'], ['fast', 'Fast']] },
  { k: 'lefty', n: 'Left-handed controls', d: 'D-pad on the right, attacks on the left.' },
  { k: 'skip', n: 'Skip the search', d: 'Go straight into battle, without looking around for the Hexling.' },
  'Sound and touch',
  { k: 'sfx', n: 'Effects', pick: LEVELS },
  { k: 'music', n: 'Music', pick: LEVELS },
  { k: 'buzz', n: 'Vibration', d: 'When you are hit and at big moments. Not on every phone.' },
  'Screen',
  { k: 'big', n: 'Larger text', d: 'In menus, notes and messages.' },
  { k: 'calm', n: 'Less motion', d: 'No shaking or flashing, and slower capture rings. The game reloads.' },
  { k: 'awake', n: 'Keep the screen on', d: 'In battle, and while you walk with GPS.' }
];

/** Fills `el`. set: the choices. change(key) is called after one has been changed. */
export function createSettings(el, { set, change }) {
  const draw = () => {
    el.innerHTML = ROWS.map(r => {
      if (typeof r == 'string') return `<h2>${r}</h2>`;
      const now = set()[r.k], words = `<span id="o-${r.k}"><b>${r.n}</b>${r.d ? `<small>${r.d}</small>` : ''}</span>`;
      return r.pick
        ? `<div class="opt" role="group" aria-labelledby="o-${r.k}">${words}<span class="pick">${r.pick.map(([v, n]) => `<button data-o="${r.k}" data-v="${v}" aria-pressed="${now == v}">${n}</button>`).join('')}</span></div>`
        : `<div class="opt">${words}<button class="switch" role="switch" data-o="${r.k}" aria-checked="${!!now}" aria-labelledby="o-${r.k}">${now ? 'On' : 'Off'}</button></div>`;
    }).join('');
  };
  el.addEventListener('click', e => {
    const b = e.target.closest('[data-o]'); if (!b) return;
    const { o, v } = b.dataset, s = set(), key = document.activeElement == b;
    s[o] = v === undefined ? s[o] ? 0 : 1 : Number.isNaN(+v) ? v : +v;
    draw(); change(o);
    if (key) el.querySelector(`[data-o="${o}"]${v === undefined ? '' : `[data-v="${v}"]`}`)?.focus();
  });
  return { draw };
}
