// Battle rules. No screen, sound, clock or unseeded randomness:
// the same seed and inputs always give the same battle.
//
// There are two sides. Side 0 (rows 3-5) is the player `p`. Side 1 (rows 0-2) is
// `en`: either Hexlings, run by these rules, or a second player in a duel.
import { ST, CR, pw, low } from './content.js';
import { SETS, SLOTS, ARMOR, loadout } from './parts.js';

export const TICK = 1 / 30;
export const DUEL_HP = 300; // not playtested yet
export const LANES = 3;
export const FOLDER = 6; // chips a folder holds, one of each (provisional)
export const MOVE_CD = .2; // seconds between steps
export const CAPTURE_COST = 2;
// Seconds before the same chip can be played again, by its energy cost, so one chip cannot be spammed. Not playtested.
export const chipCooldown = k => [0, 2, 3.5, 5, 7][ST[k].c];
const CHARGE_RATE = .75, THROW_DAMAGE = 4;
const HP_SCALE = 10, HEXLING_DAMAGE = .4; // tuned with a scripted player, not people

const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
function rand(s) { // mulberry32, state kept in the battle
  let t = s.rng = (s.rng + 0x6D2B79F5) >>> 0;
  t = Math.imul(t ^ (t >>> 15), t | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}
const rnd = (s, n) => rand(s) * n, ri = (s, n) => Math.floor(rnd(s, n)), pick = (s, a) => a[ri(s, a.length)];

const rows = side => side ? [0, 1, 2] : [3, 4, 5];
const dir = side => side ? 1 : -1; // which way this side's shots travel

const empty = seed => ({ rng: seed >>> 0, t: 0, pr: [], tel: [], blk: [], late: [], won: [], told: false, over: false, lost: false, done: false, end: 0, ev: [] });

// A robot's parts in battle: armour, what is left of it, and how soon each can act.
function assemble(parts) {
  const set = loadout(parts);
  return Object.fromEntries(SLOTS.map(slot => [slot, { set: set[slot], ...SETS[set[slot]][slot], armor: ARMOR[slot], max: ARMOR[slot], wait: 0 }]));
}

function makePlayer(s, { id, side, hp, deck, levels = {}, charge = 2.5, parts }) {
  const folder = [...new Set(deck.filter(k => Object.hasOwn(ST, k)))].slice(0, FOLDER);
  if (!folder.length) folder.push('dart');
  return { id, side, c: 1, r: side ? 1 : 4, hp, max: hp, inv: 0, st: 0, ch: charge, cd: 0, mcd: 0, cool: {}, want: null, folder, levels: { ...levels }, bot: parts ? assemble(parts) : null };
}

/** A Hexling battle. */
export function createBattle({ seed, kind, level = 1, deck, levels = {}, boost = false, charge, parts }) {
  const s = empty(seed);
  const kinds = [kind];
  if (kind != 'tramipede' && level > 2 && rand(s) < .45) kinds.push(pick(s, ['conelet', 'postling', 'metermite']));
  s.en = kinds.map((k, i) => {
    const hp = Math.round(CR[k].hp * HP_SCALE * (1 + (level - 1) * .06));
    return { id: i + 1, side: 1, k, c: i ? 0 : 1, r: i ? 0 : 1, hp, max: hp, mt: 1, at: 1.6 + i, st: 0, n: false };
  });
  const frame = parts ? SETS[loadout(parts).legs].legs.hp : 0;
  s.p = makePlayer(s, { id: 0, side: 0, hp: 100 + (level - 1) * 8 + frame, deck, levels, parts, charge: charge ?? (boost ? 5 : 2.5) });
  return s;
}

/** Player against player. Chip levels are always 1, so folder and skill decide it. */
export function createDuel({ seed, decks }) {
  const s = empty(seed);
  s.p = makePlayer(s, { id: 0, side: 0, hp: DUEL_HP, deck: decks[0] });
  s.en = [makePlayer(s, { id: 1, side: 1, hp: DUEL_HP, deck: decks[1] })];
  return s;
}

const emit = (s, type, data = {}) => s.ev.push({ type, ...data });
const lv = (u, k) => u.levels[k] || 1;
const beam = (s, cells, col) => emit(s, 'beam', { cells, col });
const later = (s, t, f, data = {}) => s.late.push({ t, f, ...data });
const units = s => [s.p, ...s.en].filter(u => u.hp > 0);
const unit = (s, id) => units(s).find(u => u.id === id);
const foes = (s, side) => units(s).filter(u => u.side != side);
// Nearest first, as seen from `side`.
const nearest = side => (a, b) => (b.r - a.r) * (side ? -1 : 1) || a.hp - b.hp;
const inCol = (s, side, c) => foes(s, side).filter(e => e.c == c).sort(nearest(side));
const front = (s, side) => foes(s, side).sort(nearest(side))[0];
const column = (side, c) => rows(side).map(r => [c, r]);
const lanes = [...Array(LANES).keys()];
const allCells = side => lanes.flatMap(c => column(side, c));

function remove(s, e, caught) {
  s.en = s.en.filter(o => o != e);
  if (e.k) {
    const bits = ((e.k == 'tramipede' ? 16 : 9) + ri(s, 5)) * (caught ? 2 : 1);
    s.won.push([e.k, caught ? 1 : 0, bits]);
    emit(s, 'down', { k: e.k, caught, bits, c: e.c, r: e.r });
  }
  if (!s.en.length && !s.over) { s.over = true; s.end = 1; }
}
/** All damage goes through here. */
function hurt(s, u, d) {
  if (s.over || u.hp <= 0) return;
  u.hp -= d;
  if (u !== s.p) {
    emit(s, 'hit', { id: u.id, d, c: u.c, r: u.r });
    if (u.hp <= 0) remove(s, u, false);
    return;
  }
  emit(s, 'hurt', { d });
  if (u.bot) batter(s, u, d);
  if (u.hp <= 0) { u.hp = 0; s.over = true; s.lost = true; s.end = .7; }
}
// The same blow also lands on one part. A part with no armour left is broken for the rest of the battle.
function batter(s, u, d) {
  const whole = SLOTS.filter(slot => u.bot[slot].armor > 0);
  if (!whole.length) return;
  const slot = pick(s, whole), part = u.bot[slot];
  part.armor = Math.max(0, part.armor - d);
  if (!part.armor) emit(s, 'broke', { slot, set: part.set, side: u.side });
}
/** A dodgeable attack. Players get a moment of safety after being hit by one. */
function strike(s, u, d) {
  if (u.k === undefined) {
    if (u.inv > 0) return;
    u.inv = .6;
    if (s.en[0]?.k) d = Math.round(d * HEXLING_DAMAGE); // Hexling battles only, not duels
  }
  hurt(s, u, d);
}

const shoot = (s, u, c, speed, d, k) => s.pr.push({ c, y: u.r + dir(u.side) * .4, v: dir(u.side) * speed, d, k, side: u.side });
const warn = (s, side, cells, t, d) => s.tel.push({ side, cells, t, m: t, d });

// What each chip does, for whichever side plays it.
const USE = {
  dart(s, u) { shoot(s, u, u.c, 11, 30, 'dart'); },
  bollard(s, u) { s.blk = s.blk.filter(b => b.c != u.c || b.side != u.side); s.blk.push({ c: u.c, hp: 60, side: u.side }); },
  puddle(s, u) { foes(s, u.side).forEach(e => e.st = 1.5); beam(s, allCells(1 - u.side), '#8fd3d6'); },
  espresso(s, u) { u.hp = Math.min(u.max, u.hp + 35); emit(s, 'heal', { d: 35, side: u.side }); },
  lamp(s, u) { beam(s, column(1 - u.side, u.c), '#ffd23f'); inCol(s, u.side, u.c).forEach(e => hurt(s, e, 60)); },
  sweep(s, u) { const f = front(s, u.side); if (!f) return; beam(s, lanes.map(c => [c, f.r]), '#ffb52e'); foes(s, u.side).filter(e => e.r == f.r).forEach(e => hurt(s, e, 40)); },
  roadworks(s, u) { const e = front(s, u.side); if (!e) return; e.st = Math.max(e.st, .5); beam(s, [[e.c, e.r]], '#ffb52e'); later(s, .45, 'roadworks', { side: u.side, c: e.c, r: e.r }); },
  gust(s, u) { beam(s, allCells(1 - u.side), '#fff'); foes(s, u.side).forEach(e => hurt(s, e, 45)); },
  conelet(s, u) { for (const c of [u.c - 1, u.c, u.c + 1]) if (c >= 0 && c < LANES) shoot(s, u, c, 9, pw(20, lv(u, 'conelet')), 'conelet'); },
  metermite(s, u) { const e = front(s, u.side); if (!e) return; e.st = 2.5; beam(s, [[e.c, e.r]], '#ffd23f'); hurt(s, e, pw(25, lv(u, 'metermite'))); },
  hydratoad(s, u) { beam(s, column(1 - u.side, u.c), '#8fd3d6'); inCol(s, u.side, u.c).forEach(e => { e.r = u.side ? 5 : 0; hurt(s, e, pw(50, lv(u, 'hydratoad'))); }); },
  postling(s, u) { for (let i = 0; i < 5; i++) later(s, i * .13, 'letter', { id: u.id }); },
  signalynx(s, u) { beam(s, allCells(1 - u.side), '#ff5a4a'); foes(s, u.side).forEach(e => { e.st = 2; hurt(s, e, pw(50, lv(u, 'signalynx'))); }); },
  tramipede(s, u) { beam(s, allCells(1 - u.side), '#ffd23f'); foes(s, u.side).forEach(e => hurt(s, e, pw(110, lv(u, 'tramipede')))); },
  voltpug(s, u) { const e = front(s, u.side); if (!e) return; e.st = Math.max(e.st, 1); beam(s, [[e.c, e.r]], '#ffe23f'); hurt(s, e, pw(25, lv(u, 'voltpug'))); },
  glitchsprout(s, u) { u.hp = Math.min(u.max, u.hp + 20); emit(s, 'heal', { d: 20, side: u.side }); beam(s, column(1 - u.side, u.c), '#8effa0'); inCol(s, u.side, u.c).forEach(e => hurt(s, e, pw(30, lv(u, 'glitchsprout')))); },
  driftshell(s, u) { s.blk = s.blk.filter(b => b.side != u.side).concat(lanes.map(c => ({ c, hp: pw(45, lv(u, 'driftshell')), side: u.side }))); },
  voidphantom(s, u) { const e = foes(s, u.side).sort(nearest(u.side)).at(-1); if (!e) return; beam(s, [[e.c, e.r]], '#c99bff'); hurt(s, e, pw(65, lv(u, 'voidphantom'))); },
  pyrocore(s, u) { beam(s, column(1 - u.side, u.c), '#ff7a2f'); inCol(s, u.side, u.c).forEach(e => { e.st = Math.max(e.st, 1); hurt(s, e, pw(75, lv(u, 'pyrocore'))); }); },
  sonarfinch(s, u) { beam(s, allCells(1 - u.side), '#7ff5ff'); foes(s, u.side).forEach(e => hurt(s, e, pw(30, lv(u, 'sonarfinch')))); }
};

const LATE = {
  roadworks(s, l) { beam(s, [[l.c, l.r]], '#fff'); foes(s, l.side).filter(e => e.c == l.c && e.r == l.r).forEach(e => hurt(s, e, 90)); },
  letter(s, l) { const u = unit(s, l.id), e = u && front(s, u.side); if (e) { beam(s, [[e.c, e.r]], '#fff'); hurt(s, e, pw(11, lv(u, 'postling'))); } },
  secondPost(s, l) { const e = unit(s, l.id); if (e) shoot(s, e, e.c, 6, 9, 'letter'); },
  secondCoin(s, l) { warn(s, 1, l.cells, .8, 15); }
};

// Hexling behaviour.
function attack(s, e) {
  const p = s.p, mine = column.bind(null, 0);
  if (e.k == 'conelet') shoot(s, e, e.c, 4.2, 12, 'conelet');
  else if (e.k == 'metermite') warn(s, 1, [[p.c, p.r]], .85, 15);
  else if (e.k == 'postling') { shoot(s, e, e.c, 6, 9, 'letter'); later(s, .22, 'secondPost', { id: e.id }); }
  else if (e.k == 'hydratoad') warn(s, 1, lanes.map(c => [c, p.r]), .95, 16);
  else if (e.k == 'signalynx') warn(s, 1, mine(e.c), .8, 20);
  else if (e.k == 'voltpug') shoot(s, e, e.c, 7.5, 11, 'dart');
  else if (e.k == 'glitchsprout') warn(s, 1, lanes.filter(c => Math.abs(c - p.c) < 2).slice(0, 2).map(c => [c, p.r]), .9, 14);
  else if (e.k == 'driftshell') shoot(s, e, e.c, 3, 18, 'conelet');
  else if (e.k == 'voidphantom') { warn(s, 1, [[p.c, p.r]], .75, 13); later(s, .4, 'secondCoin', { cells: lanes.filter(c => Math.abs(c - p.c) == 1).map(c => [c, p.r]) }); }
  else if (e.k == 'pyrocore') warn(s, 1, [...mine(p.c), ...lanes.filter(c => c != p.c).map(c => [c, p.r])], 1.2, 22);
  else if (e.k == 'sonarfinch') warn(s, 1, [...mine(p.c), ...mine(p.c == 1 ? (rand(s) < .5 ? 0 : 2) : 1)], 1.1, 14);
  else if (e.n = !e.n) { // tramipede: one safe column
    const safe = (p.c + 1 + ri(s, LANES - 1)) % LANES;
    warn(s, 1, lanes.filter(c => c != safe).flatMap(mine), 1.25, 24);
  } else { warn(s, 1, [[p.c, p.r]], .8, 15); later(s, .45, 'secondCoin', { cells: [[p.c, p.r]] }); }
  emit(s, 'attack');
}
function wander(s, e) {
  const p = s.p;
  e.mt = CR[e.k].mv * (.75 + rnd(s, .5));
  let c = e.c, r = e.r;
  if (rand(s) < .45) c += Math.sign(p.c - c); else if (rand(s) < .5) c += pick(s, [-1, 1]); else r += pick(s, [-1, 1]);
  c = clamp(c, 0, LANES - 1); r = clamp(r, 0, 2);
  if (!s.en.some(o => o != e && o.c == c && o.r == r)) { e.c = c; e.r = r; }
}

function walk(s, u) {
  // one square along one axis, whatever the input claims
  const dc = Math.sign(u.want[0]) || 0, dr = dc ? 0 : Math.sign(u.want[1]) || 0;
  const c = clamp(u.c + dc, 0, LANES - 1), r = clamp(u.r + dr, rows(u.side)[0], rows(u.side)[2]);
  u.want = null;
  if (c != u.c || r != u.r) { u.c = c; u.r = r; u.mcd = !u.bot ? MOVE_CD : u.bot.legs.armor ? u.bot.legs.mv : .4; emit(s, 'moved', { side: u.side }); }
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
    USE[part.use](s, u);
  } else if (a.capture) {
    const e = inCol(s, u.side, u.c).find(e => e.k && low(e));
    if (!e) return emit(s, 'noTarget', { side: u.side });
    if (spend(s, u, 'capture', CAPTURE_COST)) remove(s, e, true);
  } else if (Number.isInteger(a.play)) {
    const k = u.folder[a.play];
    if (k && u.cool[k] > 0) emit(s, 'cooling', { card: k, side: u.side });
    else if (k && spend(s, u, k, ST[k].c)) { u.cool[k] = chipCooldown(k); emit(s, 'played', { card: k, side: u.side }); USE[k](s, u); }
  }
}
// A player's energy, movement cooldown and throwing for one tick.
function play(s, u, input, dt) {
  u.ch = Math.min(6, u.ch + dt * CHARGE_RATE); u.inv -= dt; u.cd -= dt; u.mcd -= dt;
  for (const k in u.cool) u.cool[k] -= dt;
  if (u.st > 0) { u.st -= dt; u.want = null; return; }
  if (u.want && u.mcd <= 0) walk(s, u);
  if (u.bot) for (const slot of SLOTS) u.bot[slot].wait -= dt;
  if (input.shot && u.cd <= 0) {
    // a broken right arm still fires, weakly, so a fight can always be finished
    const gun = !u.bot ? { dmg: THROW_DAMAGE, cd: .27 } : u.bot.rarm.armor ? u.bot.rarm : { dmg: 2, cd: .4 };
    u.cd = gun.cd;
    for (const c of gun.spread ? [u.c - 1, u.c, u.c + 1] : [u.c]) if (c >= 0 && c < LANES) shoot(s, u, c, 12, gun.dmg, 'ball');
    emit(s, 'thrown', { side: u.side });
  }
}

function fly(s, b, dt) {
  const y0 = b.y, down = b.v > 0;
  b.y += b.v * dt;
  const block = s.blk.find(o => o.c == b.c && o.side != b.side && (down ? y0 <= 2.6 && b.y >= 2.55 : y0 >= 2.4 && b.y <= 2.45));
  if (block) { block.hp -= b.d; b.x = 1; emit(s, 'blocked'); if (block.hp <= 0) s.blk.splice(s.blk.indexOf(block), 1); }
  else {
    const e = inCol(s, b.side, b.c).find(e => down ? y0 <= e.r + .3 && b.y >= e.r - .3 : b.y <= e.r + .25 && y0 >= e.r - .3);
    // the blaster gives no safety: otherwise it would shield a rival from your own chips
    if (e) { b.x = 1; (b.k == 'ball' ? hurt : strike)(s, e, b.d); }
  }
  if (b.y < -1 || b.y > 6) b.x = 1;
}

/**
 * Moves the battle on by one tick and returns what happened.
 * inputs: { actions: [{move:[lanes,rows]} | {play:folderIndex} | {capture:true} | {part:'head'|'larm'}], shot: bool }
 * `other` is the second player's inputs in a duel. Moves are in board directions.
 */
export function step(s, inputs = {}, other = {}) {
  s.ev = [];
  if (s.done) return s.ev;
  const second = s.en.find(u => u.k === undefined);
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
  for (const e of s.en) {
    if (!e.k) continue;
    if (e.st > 0) { e.st -= dt; continue; }
    e.mt -= dt; e.at -= dt;
    if (e.mt <= 0) wander(s, e);
    if (e.at <= 0) { e.at = CR[e.k].at * (.85 + rnd(s, .4)); attack(s, e); }
  }
  for (const t of s.tel) t.t -= dt;
  for (const t of s.tel.filter(t => t.t <= 0)) {
    beam(s, t.cells, '#ff5a4a');
    foes(s, t.side).filter(u => t.cells.some(([c, r]) => c == u.c && r == u.r)).forEach(u => strike(s, u, t.d));
  }
  s.tel = s.tel.filter(t => t.t > 0);
  for (const b of s.pr) if (!s.over) fly(s, b, dt);
  s.pr = s.pr.filter(b => !b.x);
  return s.ev;
}
