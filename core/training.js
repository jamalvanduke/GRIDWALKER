// The practice fight: short lessons played on the real battle rules. The Hexling only attacks in the lesson about
// dodging, nothing can knock you out, and each lesson waits until you have done the thing it asks for.
import { createBattle, step } from './battle.js';

// Four Scripts, so all of them are always in hand.
const DECK = ['puddle', 'lamp', 'dart', 'bollard'];
const REST = 1.3; // seconds between a finished lesson and the next
const GUN = ['ball', 'bolt', 'blast'];
const foe = s => s.en[0];
const level = s => foe(s) && foe(s).c == s.p.c; // standing in the same lane

// mark: which control to light up. goal: how many times. on: does this event count? oops: what to say when it went wrong.
export const LESSONS = [
  { id: 'move', n: 'Step', mark: () => 'dp', goal: 3, say: 'Tap the D-pad to step. Take three steps on your blue tiles.', on: v => v.type == 'moved' && !v.side },
  {
    id: 'dodge', n: 'Dodge', mark: () => 'dp', goal: 2, attacks: true, say: 'A glowing tile is about to be hit. Step off it in time, twice.',
    on: (v, s, all) => v.type == 'beam' && v.by == 'strike' && !all.some(o => o.type == 'hurt'),
    oops: v => v.type == 'hurt' && 'That one landed. Step away as soon as your tile glows.'
  },
  {
    id: 'blaster', n: 'Blaster', mark: () => 'shot', goal: 3, lane: 1, say: 'It fires straight ahead. Step level with the Hexling and tap Blaster until you hit it three times.',
    on: v => v.type == 'hit' && GUN.includes(v.by), oops: (v, s) => v.type == 'thrown' && !level(s) && 'That flew past. Step up or down until you are level with it.'
  },
  {
    id: 'charge', n: 'Charged shot', mark: () => 'shot', goal: 1, say: 'Hold Blaster until it turns gold, then let go. It hits three times as hard.',
    on: v => v.type == 'hit' && v.by == 'blast',
    oops: (v, s) => v.type == 'thrown' && (v.level == 1 ? 'Nearly. Hold on until the button is gold.' : v.level == 2 && !level(s) && 'Good charge, wrong lane. Get level with the Hexling, then let go.')
  },
  { id: 'script', n: 'Scripts', mark: () => 'hand', goal: 1, say: 'Scripts are your big moves. Each costs RAM, the gold bar, which refills by itself. Tap any Script.', on: v => v.type == 'played' && !v.side },
  {
    id: 'combo', n: 'Combo', mark: s => foe(s)?.st > 0 ? 'lamp' : 'puddle', goal: 1, lane: 0, say: 'Puddle stuns. A Script that hits a stunned Hexling does far more. Tap Puddle, then Lamp beam.',
    on: v => v.type == 'bonus' && v.kind == 'combo',
    oops: (v, s) => v.type == 'cast' && v.card == 'lamp' && (!level(s) ? 'Lamp beam shines down your own lane. Get level with the Hexling.' : !(foe(s)?.st > 0) && 'Good hit, but no stun. Tap Puddle first, then Lamp beam.')
  },
  { id: 'part', n: 'Digitar parts', mark: () => 'part', goal: 1, say: 'The purple buttons come from your Digitar’s own parts. They cost no RAM. Tap one.', on: v => v.type == 'skill' && !v.side },
  { id: 'ultima', n: 'Ultima', mark: () => 'ult', goal: 1, say: 'Fighting charges your Ultima, your ultimate attack. It is full now. Tap the gold button.', on: v => v.type == 'ultfire' && !v.side },
  {
    id: 'debug', n: 'Debug', mark: s => level(s) ? 'cat' : 'dp', goal: 1, lane: 1, weak: true, say: 'It is weak: time to catch it. Get level, tap Debug Script, then tap each ring as the gold meets the pointer.',
    on: v => v.type == 'down' && v.caught, oops: v => v.type == 'broke' && v.k && 'It broke free. That happens. Try again, and lock more rings.'
  }
];

/** Starts the practice fight. `T.B` is an ordinary battle; feed it through `train`, not `step`. */
export function createTraining({ seed = 1, parts, ultima } = {}) {
  const B = createBattle({ seed, kind: 'hexchrono', level: 1, stage: 1, deck: DECK, parts, ultima, charge: 6 });
  const T = { B, i: 0, count: 0, rest: 0, oops: '' };
  begin(T);
  return T;
}
export const lesson = T => LESSONS[T.i];

// Everything back to full, so no lesson depends on how the last one went.
function begin(T) {
  const s = T.B, p = s.p, e = foe(s), L = lesson(T);
  T.count = 0; T.rest = 0; T.oops = '';
  p.hp = p.max; p.ch = 6; p.cool = {}; p.um = L.id == 'ultima' ? 1 : 0;
  for (const part of Object.values(p.bot || {})) { part.armor = part.max; part.wait = 0; }
  s.pr = []; s.tel = []; s.tiles.fill(0); s.off.fill(0);
  if (!e) return;
  e.hp = L.weak ? Math.ceil(e.max * .06) : e.max; e.wind = null; e.st = 0; e.rest = 0; e.at = .8;
  if (L.lane !== undefined) { e.c = (p.c + L.lane) % 3; e.r = 1; }
  if (L.weak) s.told = false;
}

/** Skips to the next lesson. On the last one there is nothing to skip to, and it returns false. */
export function skip(T) {
  if (T.i >= LESSONS.length - 1) return false;
  T.i++; begin(T);
  return true;
}

/** One tick of the practice fight: the same inputs and events as `step`. */
export function train(T, inputs = {}) {
  const s = T.B, L = lesson(T), e = foe(s);
  if (!s.over && e) {
    s.p.hp = Math.max(s.p.hp, s.p.max * .5); s.p.ch = Math.max(s.p.ch, 3); // it refills, but never keeps you waiting
    e.hp = L.weak ? Math.ceil(e.max * .06) : Math.max(e.hp, e.max * .7); // never dazed early, never deleted
    if (!L.attacks || T.rest) { e.at = 9; e.mt = 9; }
    if (L.id == 'combo' && e.st > 0) e.st = Math.max(e.st, .5); // the stun waits for you
  }
  // only a Debug Script can end the last lesson
  const actions = L.weak ? (inputs.actions || []).filter(a => a.move || a.capture) : inputs.actions;
  const events = step(s, { ...inputs, actions, shot: L.weak ? false : inputs.shot });
  if (T.rest) {
    if (!s.over && (T.rest -= 1 / 30) <= 0 && !skip(T)) T.rest = 0;
    return events;
  }
  for (const v of events) {
    if (L.on(v, s, events)) { if (++T.count >= L.goal) { T.count = L.goal; T.oops = ''; T.rest = REST; break; } }
    else { const words = L.oops?.(v, s); if (words) T.oops = words; }
  }
  return events;
}
