// Battle rules. No screen, sound, clock or unseeded randomness:
// the same seed and inputs always give the same battle.
//
// There are two sides. Side 0 (rows 3-5) is the player `p`. Side 1 (rows 0-2) is
// `en`: either Hexlings, run by these rules, or a second player in a duel.
import { ST, CR, MOVES, BOSS, STAGES, SIMPLE, BOSS_EARLY, stageOf, pw, low } from './content.js';
import { SETS, SLOTS, ARMOR, loadout } from './parts.js';
import { ULT, ULT_NEED, DUEL_NEED, TAKEN, COMBO, DUEL_SCALE, ULT_CAST } from './ultimas.js';

export const TICK = 1 / 30;
export const DUEL_HP = 300; // not playtested yet
export const LANES = 3;
// The deck: a player builds it, it is shuffled for each battle, and a few Scripts are in hand at a time.
export const DECK_MIN = 8, DECK_MAX = 12, COPIES = 3, HAND = 4; // not playtested
export const MOVE_CD = .2; // seconds between steps
export const CAPTURE_COST = 2;
// Risk and reward. A Script does BONUS times its damage to a Hexling that is winding up (a counter, which also
// cancels the attack) or stunned or frozen (a combo, which wakes it). A player short of RAM may play a Script anyway
// and pay OVERDRAW health for each energy missing. Espresso cannot: it would pay health to heal.
export const BONUS = 1.5, OVERDRAW = 12;
export const overdrawPrice = (u, k) => Math.ceil(Math.max(0, ST[k].c - u.ch) * OVERDRAW - 1e-9);
export const canOverdraw = (u, k) => k != 'espresso' && u.hp > overdrawPrice(u, k);
// Seconds before the same chip can be played again, by its energy cost, so one chip cannot be spammed. Not playtested.
export const chipCooldown = k => ST[k].cd ?? [0, 2, 3.5, 5, 7][ST[k].c];
const CHARGE_RATE = .75;
const HP_SCALE = 10.7, HEXLING_DAMAGE = .75; // tuned with a scripted player, not people
// Pacing, in seconds. Every attack is a wind-up, an action and a recovery; see docs/BAR.md.
export const CAST = .17; // a script goes off this long after it is played; the player stands still until then
export const CATCH = .7; // a Debug Script's flight, from throw to contact
const SWING = .1; // a Hexling starts its swing this long before the blow lands
// The blaster: a press fires a shot at once, holding charges, and letting go after a level is reached fires a bigger one.
// Time to each level is for the stock arm; a slower arm charges slower. Tapping and charging do about the same damage a second.
export const HOLD = 1.2, LEVELS = [.5 / 1.2, 1]; // seconds to a full charge, and how full each level is
const CHARGED = [{ dmg: 1, cd: 1, k: 'ball' }, { dmg: 1.4, cd: 1.3, k: 'bolt' }, { dmg: 3, cd: 1.7, k: 'blast' }];
const BUFFER = .35; // a press let go this recently still fires once the blaster is ready
// Status effects on a player are short and cannot be chained.
export const MAX_DAZE = .9, IMMUNE = 1.6;
// Tiles: a strong hit cracks one, and a cracked one breaks when stepped off or struck again.
export const CRACKED = 7, BROKEN = 5; // seconds until each repairs itself
const BURNING = 3.5, JAMMED = 1.8; // a wall of fire or an overload closes a tile for this long
const DECOY = 6, MAX_CLONES = 2;
const CRACKING = 60, MAX_BROKEN = 3; // damage that cracks a tile, and the most closed tiles a side can have

const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
function rand(s) { // mulberry32, state kept in the battle
  let t = s.rng = (s.rng + 0x6D2B79F5) >>> 0;
  t = Math.imul(t ^ (t >>> 15), t | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}
const rnd = (s, n) => rand(s) * n, ri = (s, n) => Math.floor(rnd(s, n)), pick = (s, a) => a[ri(s, a.length)];

function shuffle(s, list) {
  const out = [...list];
  for (let i = out.length - 1; i > 0; i--) { const j = ri(s, i + 1); [out[i], out[j]] = [out[j], out[i]]; }
  return out;
}
function draw(s, u) { // an empty pile is the used Scripts, shuffled again
  if (!u.pile.length) { u.pile = shuffle(s, u.used); u.used = []; }
  return u.pile.pop();
}

const rows = side => side ? [0, 1, 2] : [3, 4, 5];
const dir = side => side ? 1 : -1; // which way this side's shots travel

const empty = seed => ({ rng: seed >>> 0, t: 0, pr: [], tel: [], blk: [], late: [], won: [], tiles: Array(LANES * 6).fill(0), off: Array(LANES * 6).fill(0), fork: [], shots: 0, ids: 9, told: false, over: false, lost: false, done: false, end: 0, ev: [] });

// A robot's parts in battle: armour, what is left of it, and how soon each can act.
function assemble(parts) {
  const set = loadout(parts);
  return Object.fromEntries(SLOTS.map(slot => [slot, { set: set[slot], ...SETS[set[slot]][slot], armor: ARMOR[slot], max: ARMOR[slot], wait: 0 }]));
}

function makePlayer(s, { id, side, hp, deck, levels = {}, charge = 2.5, parts, ultima }) {
  const cards = [], count = {};
  for (const k of deck) if (Object.hasOwn(ST, k) && (count[k] = (count[k] || 0) + 1) <= COPIES && cards.length < DECK_MAX) cards.push(k);
  if (!cards.length) cards.push('dart');
  const pile = shuffle(s, cards), folder = []; // `folder` is the hand; a played Script's slot draws the next one
  while (folder.length < HAND && pile.length) folder.push(pile.pop());
  return { id, side, c: 1, r: side ? 1 : 4, hp, max: hp, inv: 0, st: 0, stk: '', safe: 0, ch: charge, cd: 0, down: false, press: false, live: false, tap: 0, hold: 0, mcd: 0, cool: {}, want: null, folder, pile, used: [], levels: { ...levels }, bot: parts ? assemble(parts) : null,
    // the Ultima and its meter; the rest are timers its effects (and Bollard's) start
    ult: Object.hasOwn(ULT, ultima ?? '') ? ultima : null, um: 0, hist: [], guard: 0, shell: 0, haste: 0, sure: 0 };
}

const hexling = (id, k, c, r, hp) => ({ id, side: 1, k, c, r, hp, max: hp, mt: 1, at: 0, st: 0, stk: '', wind: null, rest: 0, turn: 0, held: false });

/**
 * A Hexling battle. `boss` makes the first Hexling the tougher kind found at the depot.
 * `stage` is the Courier level that sets how gently Hexlings fight (STAGES); left out, they fight at full strength.
 * The giant is never gentler than area 1.
 */
export function createBattle({ seed, kind, level = 1, deck, levels = {}, boost = false, charge, parts, boss = false, ultima, stage = STAGES.length }) {
  const s = empty(seed), ease = s.ease = boss ? { ...stageOf(stage), area: Math.max(1, stageOf(stage).area) } : stageOf(stage);
  const kinds = [kind];
  if (!boss && level > 2 && ease.pair && rand(s) < .45) kinds.push(pick(s, ['hextether', 'hexchrono', 'hexburst'].filter(k => k != kind)));
  s.en = kinds.map((k, i) => {
    const hp = Math.round(CR[k].hp * HP_SCALE * (boss ? BOSS.hp : i ? .6 : 1) * (1 + (level - 1) * .02) * ease.hp);
    return { ...hexling(i + 1, k, i ? 0 : 1, i ? 0 : 1, hp), level, at: .6 + i, ...boss && { boss } };
  });
  const frame = parts ? SETS[loadout(parts).legs].legs.hp : 0;
  s.p = makePlayer(s, { id: 0, side: 0, hp: 100 + (level - 1) * 8 + frame, deck, levels, parts, ultima, charge: charge ?? (boost ? 5 : 2.5) });
  return s;
}

/** Player against player. Chip levels are always 1, so folder and skill decide it. */
export function createDuel({ seed, decks, ultimas = [] }) {
  const s = empty(seed);
  s.p = makePlayer(s, { id: 0, side: 0, hp: DUEL_HP, deck: decks[0], ultima: ultimas[0] });
  s.en = [makePlayer(s, { id: 1, side: 1, hp: DUEL_HP, deck: decks[1], ultima: ultimas[1] })];
  return s;
}

const emit = (s, type, data = {}) => s.ev.push({ type, ...data });
const lv = (u, k) => u.levels[k] || 1;
const beam = (s, cells, col, by, k) => emit(s, 'beam', { cells, col, by, k });
const later = (s, t, f, data = {}) => s.late.push({ t, f, ...data });
const units = s => [s.p, ...s.en, ...s.fork].filter(u => u.hp > 0);
const unit = (s, id) => units(s).find(u => u.id === id);
const foes = (s, side) => units(s).filter(u => u.side != side);
// Nearest first, as seen from `side`.
const nearest = side => (a, b) => (b.r - a.r) * (side ? -1 : 1) || a.hp - b.hp;
const inCol = (s, side, c) => foes(s, side).filter(e => e.c == c).sort(nearest(side));
const front = (s, side) => foes(s, side).sort(nearest(side))[0];
const column = (side, c) => rows(side).map(r => [c, r]);
const lanes = [...Array(LANES).keys()];
const allCells = side => lanes.flatMap(c => column(side, c));

// ---------- Tiles. s.tiles holds one number per tile: 0 intact, below 0 cracked, above 0 broken.
const cell = (c, r) => c * 6 + r;
export const isBroken = (s, c, r) => s.tiles[cell(c, r)] > 0;
export const isCracked = (s, c, r) => s.tiles[cell(c, r)] < 0;
// s.off closes a tile for a while: above 0 it burns, below 0 it is jammed.
/** Nobody can step onto a shut tile. */
export const isShut = (s, c, r) => isBroken(s, c, r) || s.off[cell(c, r)] !== 0;
/** Steps from (c, r) to every tile that can be walked to on that side, nearest first. */
function reach(s, side, c, r, without) {
  const found = [[c, r, 0]], seen = new Set([cell(c, r)]);
  for (const [x, y, n] of found) for (const [dc, dr] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
    const a = x + dc, b = y + dr;
    if (a < 0 || a >= LANES || !rows(side).includes(b) || seen.has(cell(a, b)) || isShut(s, a, b) || cell(a, b) === without) continue;
    seen.add(cell(a, b)); found.push([a, b, n + 1]);
  }
  return found;
}
function crack(s, c, r) {
  if (isShut(s, c, r)) return;
  if (isCracked(s, c, r) && !units(s).some(u => u.c == c && u.r == r) && shatter(s, c, r)) return;
  if (!isCracked(s, c, r)) emit(s, 'crack', { c, r });
  s.tiles[cell(c, r)] = -CRACKED;
}
// A tile only closes if the rest of its side stays in one piece, so nobody can be cut off or walled in.
function spare(s, c, r) {
  const side = r > 2 ? 0 : 1, left = allCells(side).filter(([a, b]) => !isShut(s, a, b) && (a != c || b != r));
  return left.length >= LANES * 3 - MAX_BROKEN && reach(s, side, ...left[0], cell(c, r)).length == left.length;
}
function shatter(s, c, r) {
  if (!spare(s, c, r)) return false;
  s.tiles[cell(c, r)] = BROKEN;
  emit(s, 'break', { c, r });
  return true;
}
/** Closes an empty tile with fire or an overload. Returns false where that is not allowed. */
function shut(s, c, r, kind) {
  if (isShut(s, c, r) || units(s).some(u => u.c == c && u.r == r) || !spare(s, c, r)) return false;
  const time = kind == 'fire' ? BURNING : JAMMED;
  s.off[cell(c, r)] = kind == 'fire' ? time : -time;
  emit(s, kind, { c, r, time });
  return true;
}
function mend(s, dt) {
  for (const list of [s.tiles, s.off]) list.forEach((t, i) => {
    if (!t) return;
    const c = Math.floor(i / 6), r = i % 6, left = Math.max(0, Math.abs(t) - dt), closed = t > 0 || list == s.off;
    // a closed tile waits for an open neighbour, so it never comes back as an island
    if (!left && closed && reach(s, r > 2 ? 0 : 1, c, r).length < 2) return;
    list[i] = left ? Math.sign(t) * left : 0;
    if (!left) emit(s, list == s.off ? 'clear' : 'mend', { c, r });
  });
}
/** Moves a unit if the tile can be stood on. Leaving a cracked tile breaks it. */
function goTo(s, u, c, r) {
  if (isShut(s, c, r) || s.en.some(o => o != u && o.side == u.side && o.c == c && o.r == r)) return false;
  const was = [u.c, u.r];
  u.c = c; u.r = r;
  if (isCracked(s, ...was)) shatter(s, ...was);
  return true;
}

/**
 * The chance a Debug Script holds, 0 to 1. Better the weaker the Hexling is, better while it is stunned or
 * frozen, worse for the boss. The roll comes from the battle's seed, so a battle still replays the same.
 */
export function catchOdds(e, hits = 0, misses = 0) {
  const limit = e.boss ? BOSS.low : .4, weak = Math.max(0, 1 - e.hp / e.max / limit);
  const odds = .5 + .4 * weak + (e.st > 0 ? .15 : 0) - (e.boss ? .2 : 0);
  const base = Math.min(.95, Math.max(.2, odds)); // then the capture lock: each ring locked helps, each miss hurts
  return Math.round(Math.min(.98, Math.max(.05, base + .12 * hits - .08 * misses)) * 100) / 100;
}
function finish(s, seconds) { s.over = true; s.end = seconds; s.pr = []; s.tel = []; for (const u of [s.p, ...s.en]) if (!u.k) uncharge(u); }
function remove(s, e, caught) {
  s.en = s.en.filter(o => o != e);
  s.tel = s.tel.filter(t => t.id !== e.id);
  if (e.clone) return emit(s, 'down', { id: e.id, k: e.k, clone: true, caught: false, bits: 0, c: e.c, r: e.r });
  if (e.k) {
    const bits = ((e.boss ? BOSS.bits : 9) + ri(s, 5)) * (caught ? 2 : 1);
    s.won.push([e.k, caught ? 1 : 0, bits]);
    emit(s, 'down', { id: e.id, k: e.k, caught, bits, c: e.c, r: e.r });
    for (const o of s.en.filter(o => o.of === e.id)) remove(s, o, false); // copies go with the real one
  }
  if (!s.en.length && !s.over) finish(s, caught ? 1.9 : 1.3);
}
// A decoy goes at the first hit, and hits back.
function pop(s, d, gone = false) {
  s.fork = s.fork.filter(o => o != d);
  emit(s, 'pop', { id: d.id, side: d.side, c: d.c, r: d.r, gone });
  const e = !gone && front(s, d.side);
  if (e) { beam(s, [[e.c, e.r]], '#ff7ad9', 'decoy'); hurt(s, e, d.d, 'decoy'); }
}
/** Freezes or stuns. A player is held only briefly, then cannot be held again for a moment. */
function daze(s, u, t, kind = 'stun') {
  if (s.over || u.hp <= 0 || u.held || u.decoy) return;
  if (!u.k) { if (u.safe > 0 || u.shell > 0) return; t = Math.min(t, MAX_DAZE); u.safe = t + IMMUNE; uncharge(u); }
  else if (u.boss) t *= .6;
  if (t <= u.st) return;
  u.st = t; u.stk = kind;
  emit(s, 'status', { id: u.id, kind, time: t, c: u.c, r: u.r });
}
/** Drags a unit up to two tiles towards the divider. */
function pull(s, u) {
  const from = [u.c, u.r], edge = u.side ? 2 : 3;
  for (let i = 0; i < 2 && u.r != edge; i++) if (!goTo(s, u, u.c, u.r + Math.sign(edge - u.r))) break;
  if (u.r != from[1]) emit(s, 'pull', { id: u.id, c: u.c, r: u.r, from });
}
/** All damage goes through here. */
function hurt(s, u, d, by) {
  if (s.over || u.hp <= 0 || u.held) return;
  if (u.decoy) return pop(s, u);
  if (!u.k && u.shell > 0) return emit(s, 'shielded', { id: u.id, side: u.side, c: u.c, r: u.r });
  if (!u.k && u.guard > 0) { d = Math.ceil(d / 2); u.guard = 0; emit(s, 'guarded', { id: u.id, side: u.side, c: u.c, r: u.r }); }
  // only Scripts earn the bonus, not the blaster; a stun about to end does not count
  if (u.k && !u.clone && (s.casting || Object.hasOwn(ST, by ?? ''))) {
    const kind = u.wind ? 'counter' : u.st > .15 ? 'combo' : null;
    if (kind) {
      d = Math.round(d * (ST[s.casting || by]?.pay ?? BONUS));
      if (kind == 'counter') cancel(s, u); else u.st = 0;
      emit(s, 'bonus', { id: u.id, kind, c: u.c, r: u.r });
      if (!s.ulting) gain(s, s.p, COMBO);
    }
  }
  // what you deal and what you take both charge the meter, except what your own Ultima deals
  const dealt = Math.min(d, u.hp);
  if (u !== s.p && !u.clone && !s.ulting) gain(s, s.p, dealt);
  if (!u.k) gain(s, u, dealt * TAKEN);
  u.hp -= d;
  if (u !== s.p) {
    if (!u.clone) emit(s, 'hit', { id: u.id, d, c: u.c, r: u.r, by });
    if (u.hp <= 0) remove(s, u, false);
    return;
  }
  emit(s, 'hurt', { id: u.id, d, c: u.c, r: u.r, by });
  if (u.bot) batter(s, u, d);
  if (u.hp <= 0) { u.hp = 0; s.lost = true; finish(s, 1.4); }
}
// The same blow also lands on one part. A part with no armour left is broken for the rest of the battle.
function batter(s, u, d) {
  const whole = SLOTS.filter(slot => u.bot[slot].armor > 0);
  if (!whole.length) return;
  const slot = pick(s, whole), part = u.bot[slot];
  part.armor = Math.max(0, part.armor - d);
  if (!part.armor) emit(s, 'broke', { slot, set: part.set, side: u.side });
}
// The meter runs from 0 to 1.
function gain(s, u, points) {
  if (!u.ult || u.um >= 1 || s.over) return;
  u.um = Math.min(1, u.um + points / (s.en.some(e => !e.k) ? DUEL_NEED : ULT_NEED));
  if (u.um >= 1) emit(s, 'ultready', { id: u.id, side: u.side, card: u.ult });
}
/** A dodgeable attack; true if it landed. Players get a moment of safety after being hit by one. */
function strike(s, u, d, by) {
  if (!u.k) {
    if (u.inv > 0) return false;
    u.inv = .6;
    if (s.en[0]?.k) d = Math.round(d * HEXLING_DAMAGE * s.ease.d); // Hexling battles only, not duels
  }
  const shelled = u.shell > 0;
  hurt(s, u, d, by);
  return !shelled && !u.decoy && u.hp > 0; // a shelled player is not frozen or hooked either
}

// `n` numbers the shots so the screen can follow each one.
const shoot = (s, u, c, speed, d, k, gun) => s.pr.push({ n: ++s.shots, c, y: u.r + dir(u.side) * .4, v: dir(u.side) * speed, d, k, gun, side: u.side, id: u.id });
const stepTime = u => !u.bot ? MOVE_CD : u.bot.legs.armor ? u.bot.legs.mv : .4;
// Marks tiles that will be struck in `t` seconds. There is always a safe tile the player can still walk to.
function warn(s, e, a, cells, t, d, then) {
  const p = s.p, has = (list, c, r) => list.some(([a, b]) => a == c && b == r);
  cells = cells.filter(([c, r]) => !isShut(s, c, r));
  const steps = Math.max(1, Math.floor((t - .3) / stepTime(p)));
  const near = reach(s, 0, p.c, p.r).filter(([c, r, n]) => n <= steps && !s.tel.some(o => has(o.cells, c, r)));
  if (near.every(([c, r]) => has(cells, c, r))) { const [c, r] = near.find(([, , n]) => n) || near[0] || []; cells = near.length ? cells.filter(([a, b]) => a != c || b != r) : []; }
  s.tel.push({ id: e.id, k: e.k, a, side: 1, cells, t, m: t, d, then });
  return cells;
}

// What each chip does, for whichever side plays it.
const USE = {
  dart(s, u) { shoot(s, u, u.c, 11, 30, 'dart'); },
  bollard(s, u) { s.blk = s.blk.filter(b => b.c != u.c || b.side != u.side); s.blk.push({ c: u.c, hp: 60, side: u.side }); u.guard = 5; },
  overclock(s, u) { u.ch = Math.min(6, u.ch + 3); emit(s, 'overclock', { side: u.side, c: u.c, r: u.r }); },
  reroute(s, u) {
    u.used.push(...u.folder); u.folder = u.folder.map(() => draw(s, u)).filter(Boolean);
    u.ch = Math.min(6, u.ch + 1); emit(s, 'reroute', { side: u.side, c: u.c, r: u.r });
  },
  puddle(s, u) { foes(s, u.side).forEach(e => daze(s, e, 1.5)); beam(s, allCells(1 - u.side), '#8fd3d6'); },
  espresso(s, u) { u.hp = Math.min(u.max, u.hp + 35); emit(s, 'heal', { d: 35, side: u.side }); },
  lamp(s, u) { beam(s, column(1 - u.side, u.c), '#ffd23f'); inCol(s, u.side, u.c).forEach(e => hurt(s, e, 60)); },
  sweep(s, u) { s.pr = s.pr.filter(b => b.side == u.side); const f = front(s, u.side); if (!f) return; beam(s, lanes.map(c => [c, f.r]), '#ffb52e'); foes(s, u.side).filter(e => e.r == f.r).forEach(e => hurt(s, e, 40)); },
  roadworks(s, u) { const e = front(s, u.side); if (!e) return; daze(s, e, .5); beam(s, [[e.c, e.r]], '#ffb52e'); later(s, .45, 'roadworks', { side: u.side, c: e.c, r: e.r }); },
  gust(s, u) { beam(s, allCells(1 - u.side), '#fff'); foes(s, u.side).forEach(e => hurt(s, e, 45)); },
  hexchrono(s, u) { const e = front(s, u.side); if (!e) return; beam(s, [[e.c, e.r]], '#7fe8ff'); hurt(s, e, pw(30, lv(u, 'hexchrono'))); daze(s, e, 2.5, 'freeze'); },
  hextether(s, u) { const e = front(s, u.side); if (!e) return; beam(s, [[e.c, e.r]], '#5dffa8'); hurt(s, e, pw(50, lv(u, 'hextether'))); if (e.hp > 0 && !e.held && !e.decoy) { pull(s, e); daze(s, e, .4); } },
  hexwall(s, u) { s.blk = s.blk.filter(b => b.side != u.side).concat(lanes.map(c => ({ c, hp: pw(45, lv(u, 'hexwall')), side: u.side, fire: true }))); const f = front(s, u.side); if (!f) return; beam(s, lanes.map(c => [c, f.r]), '#ff7a2f'); foes(s, u.side).filter(e => e.r == f.r).forEach(e => hurt(s, e, pw(25, lv(u, 'hexwall')))); },
  hexecho(s, u) {
    const ahead = u.r + dir(u.side), open = reach(s, u.side, u.c, u.r).slice(1);
    const [c, r] = open.find(([c, r]) => c == u.c && r == ahead) || open[0] || [u.c, u.r];
    s.fork = s.fork.filter(f => f.side != u.side);
    s.fork.push({ id: ++s.ids, side: u.side, k: 'hexecho', clone: true, decoy: true, of: u.id, c, r, hp: 1, max: 1, st: 0, t: DECOY, d: pw(40, lv(u, 'hexecho')) });
    emit(s, 'decoy', { id: s.ids, side: u.side, c, r, time: DECOY });
  },
  hexburst(s, u) {
    const f = front(s, u.side); beam(s, allCells(1 - u.side), '#ffe23f');
    foes(s, u.side).forEach(e => { hurt(s, e, pw(40, lv(u, 'hexburst'))); daze(s, e, 1.5); });
    if (f && !s.over) for (const c of [f.c - 1, f.c + 1]) if (c >= 0 && c < LANES) shut(s, c, f.r, 'jam');
  }
};

const LATE = {
  roadworks(s, l) { beam(s, [[l.c, l.r]], '#fff', 'roadworks'); foes(s, l.side).filter(e => e.c == l.c && e.r == l.r).forEach(e => hurt(s, e, 90, 'roadworks')); crack(s, l.c, l.r); },
  volley(s, l) { const e = unit(s, l.id); if (e && !(e.st > 0)) shoot(s, e, l.c, l.v, l.d, l.k); },
  second(s, l) { const e = unit(s, l.id); if (e) warn(s, e, l.a, l.cells, .85, l.d); },
  cast(s, l) { const u = unit(s, l.id); if (u) cast(s, u, l.k); },
  ultima(s, l) { const u = unit(s, l.id); if (u) asUltima(s, () => ULTS[l.k](s, u, l.k)); },
  encore(s, l) { const u = unit(s, l.id); if (u) asUltima(s, () => cast(s, u, l.k)); },
  cut(s, l) {
    const u = unit(s, l.id), e = u && front(s, l.side);
    if (e) asUltima(s, () => { beam(s, [[e.c, e.r]], ULT.fivecuts.col, 'fivecuts'); ultHit(s, u, e, 36, 'fivecuts'); });
  },
  drop(s, l) {
    asUltima(s, () => {
      const u = unit(s, l.id); if (!u) return;
      ultFire(s, u, 'wreckingdrop', [[l.c, l.r]]);
      foes(s, l.side).filter(e => e.c == l.c && e.r == l.r).forEach(e => ultHit(s, u, e, 240, 'wreckingdrop'));
      for (const c of [l.c - 1, l.c, l.c + 1]) if (c >= 0 && c < LANES) crack(s, c, l.r);
    });
  },
  caught(s, l) {
    const e = unit(s, l.id);
    if (!e) return;
    if (rand(s) < l.odds) return remove(s, e, true);
    e.held = false; e.at = Math.max(e.at, .8); // it breaks free, and takes a moment to gather itself
    emit(s, 'broke', { id: e.id, k: e.k, c: e.c, r: e.r, odds: l.odds });
  }
};
// ---------- Ultimas. What each one does, for whichever side fires it.
const ultHit = (s, u, e, d, k) => hurt(s, e, s.en.some(o => !o.k) ? Math.round(d * DUEL_SCALE) : d, k);
// Shows where it landed, for both screens.
const ultFire = (s, u, k, cells) => { emit(s, 'ultfire', { id: u.id, side: u.side, card: k, c: u.c, r: u.r, cells }); if (cells.length) beam(s, cells, ULT[k].col, k); };
const cellsOf = list => list.map(e => [e.c, e.r]);
const ULTS = {
  fullthrottle(s, u, k) { u.ch = 6; u.haste = 6; u.cd = Math.min(u.cd, 0); ultFire(s, u, k, [[u.c, u.r]]); },
  livewire(s, u, k) { const e = front(s, u.side); ultFire(s, u, k, e ? [[e.c, e.r]] : []); if (!e) return; ultHit(s, u, e, 140, k); if (e.hp > 0) daze(s, e, 2); },
  prismroar(s, u, k) { ultFire(s, u, k, allCells(1 - u.side)); foes(s, u.side).forEach(e => ultHit(s, u, e, 130, k)); },
  fivecuts(s, u, k) { ultFire(s, u, k, []); for (let i = 0; i < 5; i++) later(s, i * .14, 'cut', { id: u.id, side: u.side }); },
  shellup(s, u, k) { u.shell = 5; u.st = 0; ultFire(s, u, k, [[u.c, u.r]]); },
  stillair(s, u, k) {
    ultFire(s, u, k, allCells(1 - u.side));
    s.pr = s.pr.filter(b => b.side == u.side);
    s.tel = s.tel.filter(t => t.side != 1 - u.side);
    s.late = s.late.filter(l => !((l.f == 'volley' || l.f == 'second') && unit(s, l.id)?.side != u.side));
    foes(s, u.side).forEach(e => { if (e.wind) cancel(s, e); daze(s, e, 3, 'freeze'); });
  },
  secondwind(s, u, k) {
    const d = Math.min(u.max - u.hp, Math.round(u.max / 2));
    u.hp += d; if (u.bot) for (const slot of SLOTS) u.bot[slot].armor = u.bot[slot].max;
    ultFire(s, u, k, [[u.c, u.r]]); emit(s, 'heal', { d, side: u.side });
  },
  cleancatch(s, u, k) { const e = front(s, u.side); u.sure = 8; ultFire(s, u, k, e ? [[e.c, e.r]] : []); if (!e) return; ultHit(s, u, e, 60, k); if (e.hp > 0) daze(s, e, 3, 'freeze'); },
  encore(s, u, k) { ultFire(s, u, k, [[u.c, u.r]]); u.hist.forEach((card, i) => later(s, i * .35, 'encore', { id: u.id, k: card })); },
  wreckingdrop(s, u, k) {
    const e = front(s, u.side); if (!e) return ultFire(s, u, k, []);
    if (e.k) daze(s, e, 1); // a Hexling is pinned under it; a player can step out from under
    emit(s, 'ultmark', { id: u.id, side: u.side, c: e.c, r: e.r, time: .8 });
    later(s, .8, 'drop', { id: u.id, side: u.side, c: e.c, r: e.r });
  }
};
// What an Ultima deals is left out of the meter, so it cannot charge the next one.
const asUltima = (s, f) => { s.ulting = true; f(); s.ulting = false; };

// A script goes off. Its events carry its name, and a strong hit cracks the tile under whoever it hits.
function cast(s, u, k) {
  emit(s, 'cast', { id: u.id, side: u.side, card: k, c: u.c, r: u.r });
  const from = s.ev.length;
  const outer = s.casting;
  s.casting = k;
  USE[k](s, u);
  s.casting = outer;
  for (const v of s.ev.slice(from)) {
    if (v.type == 'beam' || v.type == 'hit' || v.type == 'hurt') v.by ??= k;
    if ((v.type == 'hit' || v.type == 'hurt') && v.d >= CRACKING) crack(s, v.c, v.r);
  }
}
function ready(s, u, k) { u.mcd = Math.max(u.mcd, CAST); later(s, CAST, 'cast', { id: u.id, k }); uncharge(u); }

// Hexling behaviour. An attack is chosen when the wind-up starts, so what you see coming is what lands.
const aim = s => s.fork.find(f => !f.side) || s.p; // a decoy is attacked before the player
const beside = c => lanes.filter(x => Math.abs(x - c) == 1);
const STRIKES = { // the tiles, and an optional second strike
  clock: p => [[[p.c, p.r], ...beside(p.c).map(c => [c, p.r]), ...rows(0).filter(r => Math.abs(r - p.r) == 1).map(r => [p.c, r])]],
  tick: p => [[[p.c, p.r]], beside(p.c).map(c => [c, p.r])],
  claw: p => [lanes.map(c => [c, p.r])],
  charge: p => [column(0, p.c)],
  pounce: p => [[[p.c, p.r]], beside(p.c).map(c => [c, p.r])],
  burst: p => [[p.c, p.c < 2 ? p.c + 1 : 1].flatMap(c => [p.r, p.r < 5 ? p.r + 1 : 4].map(r => [c, r]))],
  stampede: (p, s) => { const safe = (p.c + 1 + ri(s, LANES - 1)) % LANES; return [lanes.filter(c => c != safe).flatMap(c => column(0, c))]; }
};
const copies = (s, e) => s.en.filter(o => o.of === e.id);
function coil(s, e) {
  const p = aim(s), { area, wind } = s.ease;
  const moves = e.boss ? area > 1 ? BOSS.moves : BOSS_EARLY : area ? CR[e.k].moves : SIMPLE[e.k];
  let a = moves[e.turn++ % moves.length];
  if (a == 'fork' && area < 2) a = moves[e.turn++ % moves.length];
  if (a == 'fork' && copies(s, e).length >= MAX_CLONES) a = 'pounce';
  const m = MOVES[a], warning = m.wind * wind, time = m.shot || a == 'fork' ? warning : warning - SWING;
  if (m.shot || a == 'charge') hop(s, e, e.c + Math.sign(p.c - e.c), e.r); // line up first
  let group = [e], cells = [], next;
  if (a == 'echo') for (const o of copies(s, e)) if (group.length < LANES - 1 && !(o.st > 0) && group.every(x => x.c != o.c)) group.push(o); // one lane is always clear
  if (m.shot) cells = group.flatMap(o => column(0, o.c));
  else if (a != 'fork') { const plan = STRIKES[a](p, s); cells = warn(s, e, a, area ? plan[0] : [[p.c, p.r]], warning, m.d, area > 1 ? m.then : undefined); next = area ? plan[1] : undefined; }
  for (const o of group) {
    o.wind = { t: time, m: time, a, shot: !!m.shot, next };
    emit(s, 'windup', { id: o.id, k: e.k, a, time, shot: !!m.shot, cells: m.shot ? column(0, o.c) : cells, c: o.c, r: o.r, ...o.clone && { clone: true } });
  }
}
function release(s, e) {
  const { a, shot, next } = e.wind, rest = CR[e.k].rest, m = MOVES[a];
  e.wind = null; e.rest = rest; e.at = CR[e.k].at * (.85 + rnd(s, .3)) * s.ease.gap;
  emit(s, 'attack', { id: e.id, k: e.k, a, shot, time: rest, c: e.c, r: e.r, ...e.clone && { clone: true } });
  if (shot) for (let i = 0; i < m.shot[1]; i++) later(s, i * .14, 'volley', { id: e.id, c: e.c, v: m.shot[0], d: m.d, k: a });
  else if (a == 'fork') fork(s, e);
  else if (next) later(s, .3, 'second', { id: e.id, cells: next, d: m.d, a });
}
// Copies appear on open tiles, in lanes of their own where possible. They fall in one hit and are worth nothing.
function fork(s, e) {
  while (copies(s, e).length < MAX_CLONES) {
    const taken = c => s.en.filter(o => o.c == c).length;
    const open = reach(s, 1, e.c, e.r).filter(([c, r]) => !s.en.some(o => o.c == c && o.r == r));
    const best = open.filter(([c]) => taken(c) == Math.min(...open.map(([c]) => taken(c))));
    if (!best.length) return;
    const [c, r] = pick(s, best), o = { ...hexling(++s.ids, e.k, c, r, 1), mt: CR[e.k].mv * (1 + rnd(s, 1)), clone: true, of: e.id };
    s.en.push(o);
    emit(s, 'fork', { id: o.id, of: e.id, k: e.k, c, r, from: [e.c, e.r] });
  }
}
function cancel(s, e) {
  for (const o of [e, ...copies(s, e)]) if (o.wind) { o.wind = null; emit(s, 'interrupt', { id: o.id, c: o.c, r: o.r }); }
  e.at = .5;
  s.tel = s.tel.filter(t => t.id !== e.id);
}
function hop(s, e, c, r) {
  c = clamp(c, 0, LANES - 1); r = clamp(r, 0, 2);
  if ((c != e.c || r != e.r) && goTo(s, e, c, r)) emit(s, 'step', { id: e.id, c, r });
}
function wander(s, e) {
  const p = s.p;
  e.mt = CR[e.k].mv * (.75 + rnd(s, .5));
  let c = e.c, r = e.r;
  if (rand(s) < .45) c += Math.sign(p.c - c); else if (rand(s) < .5) c += pick(s, [-1, 1]); else r += pick(s, [-1, 1]);
  hop(s, e, c, r);
}
function think(s, e, dt) {
  if (e.held) return;
  if (e.st > 0) { e.st -= dt; if (e.wind) cancel(s, e); return; }
  if (e.clone) e.at = 1; // copies follow the real one's attacks and only wander by themselves
  if (e.wind) { e.wind.t -= dt; if (e.wind.t <= 0) release(s, e); return; }
  if (e.rest > 0) { e.rest -= dt; return; }
  e.mt -= dt; e.at -= dt;
  // one at a time, so there is only ever one wind-up to read
  if (e.at <= 0 && !s.en.some(o => o.wind || o.held)) coil(s, e);
  else if (e.mt <= 0) wander(s, e);
}

function walk(s, u) {
  // one square along one axis, whatever the input claims
  const dc = Math.sign(u.want[0]) || 0, dr = dc ? 0 : Math.sign(u.want[1]) || 0;
  const c = clamp(u.c + dc, 0, LANES - 1), r = clamp(u.r + dr, rows(u.side)[0], rows(u.side)[2]);
  u.want = null;
  if ((c != u.c || r != u.r) && goTo(s, u, c, r)) { u.mcd = stepTime(u); emit(s, 'moved', { side: u.side }); }
}
function spend(s, u, card, cost) {
  if (u.ch < cost) { emit(s, 'noCharge', { card, side: u.side }); return false; }
  u.ch -= cost;
  return true;
}
function act(s, u, a) {
  if (s.over || u.st > 0) return;
  if (a.move) { // one step may wait for the cooldown; a newer one replaces it
    u.want = a.move;
    if (u.mcd <= 0) walk(s, u);
  } else if (a.part == 'head' || a.part == 'larm') {
    const part = u.bot?.[a.part];
    if (!part || !part.armor || part.wait > 0 || part.uses === 0) return;
    if (part.uses) { part.uses--; part.wait = .5; } else part.wait = part.cd;
    emit(s, 'skill', { slot: a.part, card: part.use, side: u.side });
    ready(s, u, part.use);
  } else if (a.ultima) {
    if (!u.ult || u.um < 1) return emit(s, 'ultEmpty', { side: u.side });
    if (u.ult == 'encore' && !u.hist.length) return emit(s, 'ultNone', { side: u.side }); // the meter is kept
    u.um = 0; u.mcd = Math.max(u.mcd, ULT_CAST); u.want = null; uncharge(u);
    emit(s, 'ultima', { id: u.id, side: u.side, card: u.ult, c: u.c, r: u.r, time: ULT_CAST });
    later(s, ULT_CAST, 'ultima', { id: u.id, k: u.ult });
  } else if (a.capture) {
    const e = inCol(s, u.side, u.c).find(e => e.k && !e.clone && !e.held && low(e));
    if (!e) return emit(s, 'noTarget', { side: u.side });
    if (!spend(s, u, 'capture', CAPTURE_COST)) return;
    // The throw stops everything else: shots and warnings are cleared and other Hexlings wait.
    e.held = true;
    s.pr = []; s.tel = []; s.late = s.late.filter(l => l.f != 'volley' && l.f != 'second');
    for (const o of s.en) { if (o.wind) cancel(s, o); o.at = Math.max(o.at, CATCH + .8); }
    u.want = null; u.mcd = u.cd = CATCH; uncharge(u);
    const hits = Number.isInteger(a.hits) ? Math.min(3, Math.max(0, a.hits)) : null; // no lock played: plain odds
    const sure = u.sure > 0; u.sure = 0; // Clean Catch
    later(s, CATCH, 'caught', { id: e.id, odds: sure ? 1 : hits === null ? catchOdds(e) : catchOdds(e, hits, 3 - hits) });
    emit(s, 'capture', { id: e.id, k: e.k, c: e.c, r: e.r, time: CATCH, side: u.side });
  } else if (Number.isInteger(a.play)) {
    const k = u.folder[a.play];
    if (k && u.cool[k] > 0) emit(s, 'cooling', { card: k, side: u.side });
    else if (k && u.hp <= (ST[k].hp || 0)) emit(s, 'noHealth', { card: k, side: u.side });
    else if (k) {
      if (u.ch < ST[k].c && canOverdraw(u, k)) { const price = overdrawPrice(u, k); u.hp -= price; u.ch = ST[k].c; emit(s, 'overdraw', { card: k, d: price, side: u.side }); }
      if (spend(s, u, k, ST[k].c)) { u.cool[k] = chipCooldown(k); u.used.push(k); u.folder[a.play] = draw(s, u);
        if (ST[k].hp) u.hp -= ST[k].hp;
        if (k != 'overclock' && k != 'reroute') u.hist = [...u.hist, k].slice(-3); // what Encore plays again
        emit(s, 'played', { card: k, side: u.side }); ready(s, u, k); }
    }
  }
}
// ---------- The blaster
function uncharge(u) { u.hold = 0; }
export const chargeLevel = u => LEVELS.filter(at => u.hold >= at - 1e-9).length;
function fire(s, u, level) {
  // a broken right arm still fires, weakly, so a fight can always be finished
  const gun = armOf(u), shot = CHARGED[level];
  u.cd = gun.cd * shot.cd * (u.haste > 0 ? .5 : 1);
  for (const c of gun.spread ? [u.c - 1, u.c, u.c + 1] : [u.c]) if (c >= 0 && c < LANES) shoot(s, u, c, 12, Math.round(gun.dmg * shot.dmg), shot.k, true);
  emit(s, 'thrown', { side: u.side, level });
}
const armOf = u => !u.bot ? SETS.stock.rarm : u.bot.rarm.armor ? u.bot.rarm : { dmg: 3, cd: .54 };
// `shot` is the button: true while it is down. When several inputs are merged into one tick, `shots` has them all.
// No word about the button leaves it as it was.
function trigger(s, u, input, dt) {
  for (const down of input.shots || [input.shot]) {
    if (down === undefined || down == u.down) continue;
    u.down = down;
    if (down) { u.press = true; u.live = false; u.hold = 0; continue; }
    const level = u.live && !(u.st > 0) ? chargeLevel(u) : 0;
    u.live = false; uncharge(u); u.tap = BUFFER;
    if (level) { u.press = false; fire(s, u, level); }
  }
  if (!u.down && u.press && (u.tap -= dt) < 0) u.press = false; // let go too long ago to still count
  if (u.st > 0 || s.en.some(e => e.held)) return uncharge(u);
  if (u.press && u.cd <= 0) { u.press = false; u.live = u.down; fire(s, u, 0); }
  else if (u.live) {
    const was = chargeLevel(u);
    u.hold = Math.min(1, u.hold + dt / (HOLD * armOf(u).cd / SETS.stock.rarm.cd));
    if (chargeLevel(u) > was) emit(s, 'charged', { id: u.id, side: u.side, level: was + 1, c: u.c, r: u.r });
  }
}
// A player's energy, movement cooldown and throwing for one tick.
function play(s, u, input, dt) {
  u.ch = Math.min(6, u.ch + dt * CHARGE_RATE); u.inv -= dt; u.cd -= dt; u.mcd -= dt; u.safe -= dt;
  for (const k in u.cool) u.cool[k] -= dt;
  u.guard -= dt; u.shell -= dt; u.haste -= dt; u.sure -= dt;
  trigger(s, u, input, dt);
  if (u.st > 0) { u.st -= dt; u.want = null; return; }
  if (u.want && u.mcd <= 0) walk(s, u);
  if (u.bot) for (const slot of SLOTS) u.bot[slot].wait -= dt;
}

function fly(s, b, dt) {
  const y0 = b.y, down = b.v > 0;
  b.y += b.v * dt;
  const block = s.blk.find(o => o.c == b.c && o.side != b.side && (down ? y0 <= 2.6 && b.y >= 2.55 : y0 >= 2.4 && b.y <= 2.45));
  if (block) { block.hp -= b.d; b.x = 1; emit(s, 'blocked', { c: b.c, y: b.y, side: b.side }); if (block.hp <= 0) s.blk.splice(s.blk.indexOf(block), 1); }
  else {
    const e = inCol(s, b.side, b.c).find(e => !b.met?.includes(e.id) && (down ? y0 <= e.r + .3 && b.y >= e.r - .3 : b.y <= e.r + .25 && y0 >= e.r - .3));
    // the blaster gives no safety: otherwise it would shield a rival from your own chips
    if (e) {
      if (b.k == 'dart') { const o = b.side ? s.en.find(u => !u.k) : s.p; if (o) { o.ch = Math.min(6, o.ch + 1); emit(s, 'refund', { side: b.side }); } }
      // a full charge goes on through, and cracks the tile under whoever it hits
      if (b.k == 'blast') { (b.met ??= []).push(e.id); crack(s, e.c, e.r); } else b.x = 1;
      if (b.gun) hurt(s, e, b.d, b.k); else if (strike(s, e, b.d, b.k) && b.k == 'hook') pull(s, e);
    }
  }
  if (b.y < -1 || b.y > 6) b.x = 1;
}

/**
 * Moves the battle on by one tick and returns what happened.
 * inputs: { actions: [{move:[lanes,rows]} | {play:handSlot} | {capture:true, hits:0-3} | {part:'head'|'larm'} | {ultima:true}], shot: bool, is the blaster button down }
 * `other` is the second player's inputs in a duel. Moves are in board directions.
 */
export function step(s, inputs = {}, other = {}) {
  s.ev = [];
  if (s.done) return s.ev;
  const second = s.en.find(u => !u.k);
  for (const a of inputs.actions || []) act(s, s.p, a);
  if (second) for (const a of other.actions || []) act(s, second, a);
  const dt = TICK;
  s.t += dt;
  for (const l of s.late.slice()) {
    l.t -= dt;
    if (l.t <= 0) { s.late.splice(s.late.indexOf(l), 1); if (!s.over) LATE[l.f](s, l); }
  }
  if (s.over) { s.end -= dt; if (s.end <= 0) s.done = true; return s.ev; }
  play(s, s.p, inputs, dt);
  if (second && second.hp > 0) play(s, second, other, dt);
  if (!s.told && s.en.some(e => e.k && low(e))) { s.told = true; emit(s, 'dazed'); }
  mend(s, dt);
  for (const f of s.fork) if ((f.t -= dt) <= 0) pop(s, f, true);
  for (const e of s.en) if (e.k) think(s, e, dt);
  for (const t of s.tel) t.t -= dt;
  for (const t of s.tel.filter(t => t.t <= 0)) {
    beam(s, t.cells, '#ff5a4a', 'strike', t.a);
    for (const u of foes(s, t.side).filter(u => t.cells.some(([c, r]) => c == u.c && r == u.r))) {
      if (strike(s, u, t.d, 'strike') && (t.then == 'freeze' || t.then == 'jam')) daze(s, u, .8, t.then == 'jam' ? 'stun' : t.then);
    }
    // fire and overloads close tiles instead of cracking them
    if (!s.over && s.ease?.area !== 0) for (const [c, r] of t.cells) if (t.then == 'fire' || t.then == 'jam' ? !shut(s, c, r, t.then) && t.then == 'fire' : true) crack(s, c, r);
  }
  s.tel = s.tel.filter(t => t.t > 0);
  for (const b of s.pr) if (!s.over) fly(s, b, dt);
  s.pr = s.pr.filter(b => !b.x);
  return s.ev;
}
