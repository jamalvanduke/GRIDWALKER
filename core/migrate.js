// Saves from before the five-Hexling roster. Everything earned from a retired Hexling
// (scripts, Bits, levels, parts, records) is carried over to the new one that took its place.
export const RETIRED = {
  conelet: 'hexwall', driftshell: 'hexwall', pyrocore: 'hexwall', tramipede: 'hexwall',
  metermite: 'hexchrono', signalynx: 'hexchrono',
  postling: 'hextether', glitchsprout: 'hextether',
  voidphantom: 'hexecho', sonarfinch: 'hexecho',
  voltpug: 'hexburst', hydratoad: 'hexburst'
};
const now = k => Object.hasOwn(RETIRED, k) ? RETIRED[k] : k;
const merge = (table, join) => {
  const out = {};
  for (const [k, v] of Object.entries(table || {})) { const n = now(k); out[n] = Object.hasOwn(out, n) ? join(out[n], v) : v; }
  return out;
};
const sum = (a, b) => a + b;

/** True when the save still names a retired Hexling. */
export const isOld = s => [...Object.keys({ ...s.own, ...s.bits, ...s.lv, ...s.seen, ...s.got, ...s.bug, ...s.ownP }), ...Object.values(s.parts || {}), ...(s.deck || [])].some(k => Object.hasOwn(RETIRED, k));

/** A converted copy; the save passed in is not changed. */
export function migrate(s) {
  const out = { ...s };
  for (const f of ['own', 'bits', 'got', 'bug']) if (s[f]) out[f] = merge(s[f], sum);
  for (const f of ['lv', 'seen']) if (s[f]) out[f] = merge(s[f], (a, b) => Math.max(+a, +b));
  if (s.ownP) out.ownP = merge(s.ownP, (a, b) => [...new Set([...a, ...b])]);
  if (s.parts) out.parts = Object.fromEntries(Object.entries(s.parts).map(([slot, k]) => [slot, now(k)]));
  if (s.deck) out.deck = [...new Set(s.deck.map(now))];
  return out;
}
