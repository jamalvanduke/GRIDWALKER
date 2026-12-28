// Save codes: the whole save as one line of text, to move it to another phone or a new install.
// The places where you joined Wi-Fi, the town you picked and your journal notes are left out, because a code may be sent to someone.
import { ST, CR, MAXLV } from './content.js';
import { SETS, SLOTS } from './parts.js';
import { ULT } from './ultimas.js';
import { RETIRED } from './migrate.js';
import { tidy } from './quests.js';

const MARK = 'GRID1';
const bytes = text => btoa(String.fromCharCode(...new TextEncoder().encode(text))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
const text = code => new TextDecoder('utf-8', { fatal: true }).decode(Uint8Array.from(atob(code.replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0)));
function sumOf(s) { let h = 2166136261; for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619); return (h >>> 0).toString(36); }

export function toCode(save) {
  const { terms, place, ...rest } = save;
  if (rest.q) rest.q = { ...rest.q, notes: {} };
  const body = bytes(JSON.stringify(rest));
  return `${MARK}.${body}.${sumOf(body)}`;
}

const known = k => Object.hasOwn(ST, k) || Object.hasOwn(CR, k) || Object.hasOwn(RETIRED, k);
const count = (v, most = 1e6) => Number.isFinite(v) ? Math.max(0, Math.min(most, v)) : 0;
const table = (o, most) => Object.fromEntries(Object.entries(o && typeof o == 'object' ? o : {}).filter(([k, v]) => known(k) && Number.isFinite(+v)).map(([k, v]) => [k, Math.floor(count(+v, most))]));
const word = (v, or = '') => typeof v == 'string' && /^[#\w.-]{0,24}$/.test(v) ? v : or;
const scripts = list => Array.isArray(list) ? list.filter(k => typeof k == 'string' && known(k)).slice(0, 12) : [];

// Only what the game knows is let in, whatever the code holds.
function clean(j) {
  const out = { v: 1 };
  for (const k of ['streets', 'champ', 'xp', 'm', 'fights', 'wins', 'secs', 'boost', 'snd', 'ar', 'energy', 'today', 'traderUntil', 'trained', 'spun', 'forged', 'decked', 'deckv', 'slot']) if (k in j) out[k] = count(+j[k], k == 'traderUntil' ? 1e14 : 1e7);
  if ('energy' in out) out.energy = Math.min(100, out.energy);
  for (const k of ['own', 'bits', 'seen', 'got', 'bug']) out[k] = table(j[k]);
  out.lv = Object.fromEntries(Object.entries(table(j.lv, MAXLV)).filter(([, v]) => v >= 1));
  for (const k of ['day', 'traderDay']) out[k] = word(j[k]);
  out.deck = scripts(j.deck);
  if (Array.isArray(j.decks)) out.decks = j.decks.slice(0, 3).map(scripts);
  if (Object.values(ULT).some(u => u.frame && u.frame === j.frame)) out.frame = j.frame;
  out.ult = typeof j.ult == 'string' && Object.hasOwn(ULT, j.ult) ? j.ult : '';
  const set = k => Object.hasOwn(SETS, k) || Object.hasOwn(RETIRED, k);
  out.parts = Object.fromEntries(Object.entries(j.parts || {}).filter(([s, k]) => SLOTS.includes(s) && typeof k == 'string' && set(k)));
  out.ownP = Object.fromEntries(Object.entries(j.ownP || {}).filter(([k, v]) => set(k) && Array.isArray(v)).map(([k, v]) => [k, SLOTS.filter(s => v.includes(s))]));
  if (j.hero && typeof j.hero == 'object') {
    out.hero = { name: String(j.hero.name ?? '').replace(/[<>&"]/g, '').trim().slice(0, 12) || 'Wren' };
    for (const [k, v] of Object.entries(j.hero)) if (k != 'name' && /^\w{1,12}$/.test(k) && word(v)) out.hero[k] = v;
  }
  // a network's own rules check its contents when it is opened
  if (j.net && typeof j.net == 'object') out.net = Object.fromEntries(Object.entries(j.net).filter(([k, v]) => /^\w{1,16}$/.test(k) && v && typeof v == 'object'));
  if (j.q) out.q = tidy(j.q);
  if (j.set && typeof j.set == 'object') out.set = Object.fromEntries(Object.entries(j.set).filter(([k, v]) => /^\w{1,12}$/.test(k) && (Number.isFinite(v) || typeof v == 'string' && word(v))));
  return out;
}

/** The save held in a code, or null when it is not one or is damaged. */
export function fromCode(code) {
  try {
    const [mark, body, sum, more] = String(code).replace(/\s+/g, '').split('.');
    if (mark !== MARK || more !== undefined || sum !== sumOf(body)) return null;
    const j = JSON.parse(text(body));
    return j && j.v === 1 ? clean(j) : null;
  } catch { return null; }
}
