// Small comforts: vibration, a screen that stays on, and noticing that a newer version of the game is out.

const PULSES = { hurt: 35, broke: [40, 40, 60], bonus: 25, ultready: [20, 40, 20], ultfire: 70, charged: 12, lockHit: 18, lockPerfect: [20, 30, 20, 30, 50], levelUp: [30, 40, 60], down: 30 };
/** Vibrates for a sound or battle event. Phones without a motor, and iPhones, do nothing. */
export const createBuzz = on => (name, v) => {
  if (!on() || !PULSES[name] || name == 'charged' && v?.level != 2 || v?.side) return;
  try { navigator.vibrate?.(PULSES[name]); } catch { /* not allowed here */ }
};

/** Keeps the screen on while `wanted()` is true. Call the returned function now and then. */
export function createWake(wanted) {
  let lock = null, asking = false;
  return async () => {
    const want = wanted() && !document.hidden;
    if (!want) { lock?.release().catch(() => {}); lock = null; return; }
    if (lock || asking || !navigator.wakeLock) return;
    asking = true;
    try { lock = await navigator.wakeLock.request('screen'); lock.addEventListener('release', () => lock = null); } catch { /* battery saver, or not allowed */ }
    asking = false;
  };
}

// Files may be kept by the browser this long, so a reload before then could mix old and new ones.
const SETTLE = 11 * 60 * 1000;
/** Calls found() once when the site holds a newer page than the one that is open. Looks every ten minutes and on return. */
export function watchForUpdate(found, { every = 10 * 60 * 1000 } = {}) {
  let done = false, last = 0;
  const look = async () => {
    if (done || document.hidden || Date.now() - last < 60000) return;
    last = Date.now();
    try {
      const r = await fetch(location.pathname, { method: 'HEAD', cache: 'no-store' }), at = Date.parse(r.headers.get('Last-Modified')), now = Date.parse(r.headers.get('Date'));
      if (r.ok && at - Date.parse(document.lastModified) > 2000 && now - at > SETTLE) { done = true; found(); }
    } catch { /* offline: look again later */ }
  };
  document.addEventListener('visibilitychange', look); setInterval(look, every); setTimeout(look, 5000);
}
