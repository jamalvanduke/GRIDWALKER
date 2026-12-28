import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createBattle, createDuel, step, DUEL_HP, chipCooldown, TICK, CAST, CATCH, BROKEN, CRACKED, HOLD, MAX_DAZE, IMMUNE, chargeLevel, isBroken, isShut, isCracked, CAPTURE_COST } from '../core/battle.js';
import { CR, ST, BOSS } from '../core/content.js';
import { SETS } from '../core/parts.js';
import { view, mirror } from '../app/duel.js';

const deck = ['dart', 'dart', 'dart', 'bollard', 'puddle', 'espresso', 'lamp', 'sweep'];
const inputsAt = i => ({ actions: i % 40 == 0 ? [{ play: i % 3 }] : i % 17 == 0 ? [{ move: [i % 2 ? 1 : -1, 0] }] : i % 301 == 0 ? [{ capture: true }] : [], shot: i % 60 < 40 ? i % 20 < 4 : true });
function run(opts, limit = 6000) {
  const s = createBattle({ deck, ...opts });
  const events = [];
  for (let i = 0; i < limit && !s.done; i++) events.push(...step(s, inputsAt(i)));
  return { s, events };
}

test('same seed and inputs give the same battle, for every Hexling', () => {
  for (const kind of Object.keys(CR)) assert.deepEqual(run({ seed: 7, kind, level: 4 }), run({ seed: 7, kind, level: 4 }), kind);
});
test('a different seed gives a different battle', () => {
  assert.notDeepEqual(run({ seed: 1, kind: 'hexburst' }).s, run({ seed: 2, kind: 'hexburst' }).s);
});
test('every battle ends', () => {
  for (const kind of Object.keys(CR)) for (let seed = 0; seed < 20; seed++) assert.ok(run({ seed, kind }).s.done, `${kind} seed ${seed}`);
});
test('every card can be played, and an unknown card is skipped', () => {
  for (const card of [...Object.keys(ST), 'gone']) {
    const s = createBattle({ seed: 3, kind: 'hexwall', deck: [card, card, card, card] });
    s.p.ch = 6;
    step(s, { actions: [{ play: 0 }] });
    for (let i = 0; i < 60; i++) step(s);
  }
});
test('core uses no screen, clock or unseeded randomness', () => {
  for (const f of ['battle.js', 'content.js', 'world.js', 'netcode.js']) {
    const src = readFileSync(new URL(`../core/${f}`, import.meta.url), 'utf8');
    for (const banned of [/\bdocument\b/, /\bwindow\b/, /\bfetch\(/, /Math\.random/, /\bDate\b/]) assert.doesNotMatch(src, banned, `${f} ${banned}`);
  }
});

const duel = (seed = 5, decks = [deck, deck]) => createDuel({ seed, decks });
const both = i => [inputsAt(i), { actions: i % 50 == 0 ? [{ play: (i / 50) % 3 }] : i % 23 == 0 ? [{ move: [i % 2 ? 1 : -1, 0] }] : [], shot: i % 20 < 4 }];

test('a duel replays the same from the same seed and inputs, and ends', () => {
  const play = () => { const s = duel(); for (let i = 0; i < 9000 && !s.done; i++) step(s, ...both(i)); return s; };
  const a = play();
  assert.ok(a.done);
  assert.deepEqual(a, play());
});
test('in a duel either player can hurt the other, and either can win', () => {
  for (const shooter of [0, 1]) {
    const s = duel();
    const [from, to] = shooter ? [s.en[0], s.p] : [s.p, s.en[0]];
    from.c = to.c = 2;
    to.hp = 5;
    for (let i = 0; i < 90 && !s.done; i++) step(s, { shot: shooter == 0 && i % 20 < 4 }, { shot: shooter == 1 && i % 20 < 4 });
    assert.ok(s.done);
    assert.equal(s.lost, shooter == 1);
  }
});
test('a bollard blocks the other player, not its owner', () => {
  const s = duel(5, [['dart', 'dart', 'dart', 'dart'], ['bollard', 'bollard', 'bollard', 'bollard']]);
  s.p.c = s.en[0].c = 1;
  step(s, {}, { actions: [{ play: 0 }] });
  step(s, { actions: [{ play: 0 }] });
  for (let i = 0; i < 30; i++) step(s);
  assert.equal(s.en[0].hp, DUEL_HP);
  assert.equal(s.blk[0].hp, 30);
});

test('steps wait for their own cooldown and cost no energy', () => {
  const s = createBattle({ seed: 1, kind: 'hexburst', deck });
  const energy = s.p.ch;
  step(s, { actions: [{ move: [1, 0] }] });
  step(s, { actions: [{ move: [-1, 0] }] });
  assert.equal(s.p.c, 2);
  for (let i = 0; i < 8; i++) step(s);
  assert.equal(s.p.c, 1);
  assert.ok(s.p.ch >= energy);
});
test('the Debug Script tames only a weakened Hexling in your lane', () => {
  const s = createBattle({ seed: 1, kind: 'hexburst', deck });
  s.p.ch = 6;
  step(s, { actions: [{ capture: true }] });
  assert.equal(s.en.length, 1);
  assert.ok(s.p.ch >= 6 - .1, 'nothing spent');
  s.en[0].hp = 1; s.en[0].st = 9; s.p.c = s.en[0].c;
  step(s, { actions: [{ capture: true }] });
  assert.equal(s.en.length, 1, 'the Debug Script is still in the air');
  for (let i = 0; i <= Math.ceil(CATCH / TICK); i++) step(s);
  assert.equal(s.en.length, 0);
  assert.equal(s.won[0][1], 1);
});

test('blaster hits never shield a rival from chips', () => {
  const s = createDuel({ seed: 1, decks: [['dart'], ['dart']] });
  while (s.en[0].hp == s.en[0].max) step(s, { shot: true });
  const hp = s.en[0].hp;
  s.p.ch = 6;
  step(s, { actions: [{ play: 0 }] });
  for (let i = 0; i < 20; i++) step(s);
  assert.ok(hp - s.en[0].hp >= 30, 'the dart landed');
});

test('a chip has to cool down before it can be played again', () => {
  const s = createBattle({ seed: 1, kind: 'hexburst', deck: ['dart', 'bollard'], charge: 6 });
  const play = i => step(s, { actions: [{ play: i }] }).map(e => e.type);
  assert.ok(play(0).includes('played'));
  const again = play(0);
  assert.ok(again.includes('cooling') && !again.includes('played'));
  assert.ok(play(1).includes('played'), 'other chips are still ready');
  for (let i = 0; i < Math.ceil(chipCooldown('dart') / TICK); i++) step(s, {});
  s.p.ch = 6; s.p.st = 0; s.over = false;
  assert.ok(play(0).includes('played'));
});

const ticks = (s, seconds, inputs = {}) => { const ev = []; for (let i = 0; i < Math.ceil(seconds / TICK); i++) ev.push(...step(s, inputs)); return ev; };
const tile = (c, r) => c * 6 + r;
// A battle where the Hexling stands still, so only the test acts.
function quiet(opts = {}) {
  const s = createBattle({ seed: 1, kind: 'hexburst', deck, ...opts });
  s.en[0].at = s.en[0].mt = 1e9;
  return s;
}

test('every Hexling attack has a wind-up, an action and a recovery, standing still', () => {
  for (const kind of Object.keys(CR)) {
    const s = createBattle({ seed: 9, kind, deck });
    let wound = 0, attacks = 0, where = '', busy = false;
    for (let i = 0; i < 900 && !s.over; i++) {
      s.p.hp = s.p.max;
      if (!s.en[0].wind && s.en[0].rest <= 0) busy = false;
      for (const v of step(s)) {
        if (v.id !== 1) continue; // copies follow the real one
        if (v.type == 'windup') { assert.ok(v.time >= .5, `${kind} is readable`); wound = s.t + v.time; busy = true; where = `${v.c},${v.r}`; }
        if (v.type == 'step') assert.ok(!busy, `${kind} stands still`);
        if (v.type == 'attack') { attacks++; assert.ok(Math.abs(s.t - wound) < .05, `${kind} strikes when announced`); assert.equal(`${v.c},${v.r}`, where); assert.ok(v.time >= .4 && s.en[0].rest > 0); }
      }
    }
    assert.ok(attacks > 5, kind);
  }
});
test('a stun cancels a wind-up and its warning', () => {
  const s = createBattle({ seed: 1, kind: 'hexchrono', deck: ['puddle'], charge: 6 });
  while (!s.en[0].wind) step(s);
  assert.equal(s.tel.length, 1);
  const seen = ticks(s, CAST + .1, { actions: [{ play: 0 }] }).map(v => v.type);
  assert.ok(seen.includes('interrupt') && !seen.includes('attack'));
  assert.equal(s.tel.length, 0);
});
test('only one Hexling winds up at a time', () => {
  for (let seed = 0; seed < 30; seed++) {
    const s = createBattle({ seed, kind: 'hexecho', level: 5, deck });
    for (let i = 0; i < 600; i++) { s.p.hp = s.p.max; step(s); assert.ok(s.en.filter(e => e.wind && !e.clone).length < 2); }
  }
});
test('a script goes off after a short cast, and the step you ask for waits for it', () => {
  const s = quiet({ deck: ['lamp'], charge: 6 }), hp = s.en[0].hp;
  s.p.c = s.en[0].c;
  const first = step(s, { actions: [{ play: 0 }, { move: [1, 0] }] }).map(v => v.type);
  assert.ok(first.includes('played') && !first.includes('cast'));
  assert.equal(s.en[0].hp, hp); assert.equal(s.p.c, 1);
  const rest = ticks(s, CAST + TICK * 2);
  assert.equal(rest.find(v => v.type == 'hit').by, 'lamp');
  assert.equal(s.en[0].hp, hp - 60); assert.equal(s.p.c, 2);
});
const gun = 12, thrown = ev => ev.filter(v => v.type == 'thrown').map(v => v.level);
test('a tap fires a normal shot at once, and holding does not repeat it', () => {
  const s = quiet();
  assert.deepEqual(thrown(step(s, { shot: true })), [0]);
  assert.equal(s.pr[0].d, gun);
  assert.deepEqual(thrown(ticks(s, 3, { shot: true })), []);
  assert.equal(s.p.hold, 1);
});
test('letting go early fires nothing more, part way fires a bolt, and full fires a blast', () => {
  for (const [seconds, level, d] of [[.3, 0], [.6, 1, 17], [HOLD + .1, 2, 36]]) {
    const s = quiet(); s.p.c = (s.en[0].c + 1) % 3;
    const levels = ticks(s, seconds, { shot: true }).filter(v => v.type == 'charged').map(v => v.level);
    assert.deepEqual(levels, [1, 2].slice(0, level)); assert.equal(chargeLevel(s.p), level);
    assert.deepEqual(thrown(step(s, { shot: false })), level ? [level] : []);
    if (level) assert.equal(s.pr.at(-1).d, d);
    assert.equal(s.p.hold, 0);
  }
});
test('a blast goes through everyone in the lane, hits each once and cracks the ground under them', () => {
  const s = quiet({ kind: 'hexecho' }), e = s.en[0], hp = e.hp;
  s.en.push({ ...e, id: 9, r: 2, hp: 500, max: 500 }); s.p.c = e.c;
  ticks(s, HOLD + .1, { shot: true }); const before = [e.hp, s.en[1].hp];
  ticks(s, .6, { shot: false });
  assert.deepEqual([before[0] - e.hp, before[1] - s.en[1].hp], [36, 36]); assert.ok(hp > e.hp);
  assert.ok(isCracked(s, e.c, 1) && isCracked(s, e.c, 2));
});
test('a script, a stun or a freeze loses the charge, and moving keeps it', () => {
  const s = quiet({ deck: ['espresso'], charge: 6 });
  ticks(s, .7, { shot: true }); const was = s.p.hold;
  step(s, { shot: true, actions: [{ move: [1, 0] }] }); assert.ok(s.p.hold > was);
  step(s, { shot: true, actions: [{ play: 0 }] }); assert.ok(s.p.hold < .05);
  ticks(s, .7, { shot: true }); s.p.st = .3; s.p.stk = 'freeze';
  step(s, { shot: true }); assert.equal(s.p.hold, 0);
  assert.deepEqual(thrown(step(s, { shot: false })), [], 'letting go while held fires nothing at once');
  ticks(s, .5, { shot: false }); assert.equal(s.p.hold, 0);
});
test('a tap during the cooldown fires when the blaster is ready, but not an old one', () => {
  const s = quiet(); step(s, { shot: true }); ticks(s, .3, { shot: false });
  step(s, { shot: true }); assert.deepEqual(thrown(ticks(s, .3, { shot: false })), [0]);
  s.p.cd = 1; step(s, { shot: true }); assert.deepEqual(thrown(ticks(s, 1.5, { shot: false })), []);
});
test('tapping and charging do about the same damage a second, with every arm', () => {
  for (const rarm of Object.keys(SETS)) {
    const rate = held => {
      const s = quiet({ parts: { rarm } }); s.p.c = s.en[0].c; s.en[0].hp = s.en[0].max = 1e6;
      for (let i = 0; i < 1800; i++) step(s, { shot: held ? !(chargeLevel(s.p) == 2) : i % 2 == 0 });
      return 1e6 - s.en[0].hp;
    }, ratio = rate(true) / rate(false);
    assert.ok(ratio > .8 && ratio < 1.25, `${rarm} ${ratio.toFixed(2)}`);
  }
});
test('charging works in a duel, for both sides, and a merged tap still counts', () => {
  const s = createDuel({ seed: 1, decks: [['dart'], ['dart']] });
  for (let i = 0; i < 45; i++) step(s, { shot: true }, { shot: true });
  assert.equal(s.p.hold, 1); assert.equal(s.en[0].hold, 1);
  step(s, {}, {}); assert.equal(s.p.hold, 1, 'a late message does not let go');
  assert.deepEqual(thrown(step(s, { shot: false }, { shot: false })), [2, 2]);
  ticks(s, 1.2); assert.deepEqual(thrown(step(s, { shots: [true, false] })), [0]);
});

// Runs until the Hexling makes this move, with the player on a tile it aims at.
function facing(kind, a, seed = 1) {
  const s = createBattle({ seed, kind, deck, boss: a == 'stampede' });
  for (let i = 0; i < 1800; i++) { s.p.hp = s.p.max; s.p.st = s.p.inv = s.p.safe = 0; const v = step(s).find(v => v.type == 'windup' && v.a == a); if (v) return { s, v }; }
  assert.fail(`${kind} never used ${a}`);
}
test('the clock freezes briefly, and cannot do it again straight away', () => {
  const { s } = facing('hexchrono', 'clock'); s.pr = [];
  const got = ticks(s, 1.05).find(v => v.type == 'status');
  assert.deepEqual([got.kind, got.id], ['freeze', 0]); assert.ok(got.time <= MAX_DAZE);
  const at = [s.p.c, s.p.r]; if (s.p.st > 0) { step(s, { actions: [{ move: [1, 0] }, { move: [-1, 0] }] }); assert.deepEqual([s.p.c, s.p.r], at); }
  s.tel.push({ id: 1, side: 1, cells: [at], t: 0, m: 1, d: 1, then: 'freeze' }); s.p.inv = 0;
  assert.ok(!step(s).some(v => v.type == 'status'), `safe for ${IMMUNE} s`);
});
test('the hook drags you to the divider, and a sidestep avoids it', () => {
  for (const dodge of [false, true]) {
    const { s, v } = facing('hextether', 'hook'); s.p.c = v.c; s.p.r = 5; s.tiles.fill(0);
    const ev = [...step(s, { actions: dodge ? [{ move: [v.c ? -1 : 1, 0] }] : [] }), ...ticks(s, 1.4)];
    assert.equal(ev.some(v => v.type == 'pull'), !dodge); assert.equal(s.p.r, dodge ? 5 : 3);
  }
});
test('a charge leaves fire that blocks steps, then burns out', () => {
  const { s, v } = facing('hexwall', 'charge'), c = v.cells[0][0];
  s.p.c = c == 1 ? 0 : 1; s.p.r = 4; s.tiles.fill(0);
  const lit = ticks(s, 1).filter(v => v.type == 'fire');
  assert.ok(lit.length >= 2 && lit.every(v => v.c == c));
  const f = lit[0]; s.p.r = f.r; s.p.c = c == 1 ? 0 : 1; s.p.mcd = 0; s.en[0].at = s.en[0].mt = 1e9;
  step(s, { actions: [{ move: [Math.sign(c - s.p.c), 0] }] }); assert.notEqual(s.p.c, c);
  ticks(s, 5); assert.ok(s.off.every(t => !t));
});
test('copies fall in one hit, give nothing, cannot be captured, and go with the real one', () => {
  const { s } = facing('hexecho', 'fork'); ticks(s, .7);
  const [e, a, b] = s.en;
  assert.ok(a.clone && b.clone && a.of == e.id && s.en.length == 3);
  a.c = s.p.c = 0; a.r = 2; e.c = 2; b.c = 1; s.p.ch = 6;
  assert.ok(step(s, { actions: [{ capture: true }] }).some(v => v.type == 'noTarget'));
  assert.ok(ticks(s, .6, { shot: true }).some(v => v.type == 'down' && v.id == a.id && v.clone));
  assert.equal(s.won.length, 0); assert.ok(!s.over);
  e.hp = 1; s.p.c = e.c; e.st = 9; s.p.st = 0; b.c = 1;
  s.pr.push({ n: 99, c: e.c, y: 3, v: -12, d: 50, k: 'ball', gun: true, side: 0 }); ticks(s, .4);
  assert.ok(s.over && !s.en.length); assert.equal(s.won.length, 1);
});
test('an overload stuns, and closes the empty tiles for a moment', () => {
  const { s } = facing('hexburst', 'burst'); s.tiles.fill(0); s.pr = [];
  const ev = ticks(s, 1.05);
  assert.equal(ev.find(v => v.type == 'status').kind, 'stun');
  const jam = ev.filter(v => v.type == 'jam'); assert.ok(jam.length); assert.ok(isShut(s, jam[0].c, jam[0].r));
  s.en[0].at = 1e9; ticks(s, 2.5); assert.ok(s.off.every(t => !t));
});
test('a decoy takes the next hit for you and hits back', () => {
  const s = quiet({ deck: ['hexecho'], charge: 6 }); step(s, { actions: [{ play: 0 }] }); ticks(s, CAST + TICK * 2);
  const [d] = s.fork, hp = s.en[0].hp; assert.deepEqual([d.c, d.r], [s.p.c, s.p.r - 1]);
  s.pr.push({ n: 99, c: d.c, y: 2, v: 8, d: 30, k: 'spark', side: 1 });
  const ev = ticks(s, .4); assert.ok(ev.some(v => v.type == 'pop') && !ev.some(v => v.type == 'hurt'));
  assert.equal(s.en[0].hp, hp - 40); assert.equal(s.fork.length, 0);
});
test('in a duel, freezes and stuns are short and cannot be chained', () => {
  const s = createDuel({ seed: 1, decks: [['hexchrono', 'hexburst'], ['dart']] }), foe = s.en[0];
  s.p.ch = 6; step(s, { actions: [{ play: 0 }] }); ticks(s, CAST + TICK);
  assert.ok(foe.st > 0 && foe.st <= MAX_DAZE);
  s.p.ch = 6; const ev = [...step(s, { actions: [{ play: 1 }] }), ...ticks(s, .4)];
  assert.ok(ev.some(v => v.type == 'hit') && !ev.some(v => v.type == 'status'));
});
test('the depot boss is a tougher Hex-Wall', () => {
  const s = createBattle({ seed: 1, kind: 'hexwall', deck, boss: true }), usual = createBattle({ seed: 1, kind: 'hexwall', deck });
  assert.ok(s.en[0].boss && s.en[0].max > usual.en[0].max && BOSS.moves.includes('stampede'));
});

test('a struck tile cracks, breaks when stepped off, blocks steps, then repairs itself', () => {
  const s = quiet();
  s.tel.push({ id: 1, side: 1, cells: [[1, 4]], t: 0, m: 1, d: 1 });
  assert.ok(step(s).some(v => v.type == 'crack'));
  assert.ok(isCracked(s, 1, 4));
  assert.ok(step(s, { actions: [{ move: [1, 0] }] }).some(v => v.type == 'break'));
  assert.ok(isBroken(s, 1, 4)); assert.equal(s.p.c, 2);
  ticks(s, .5);
  step(s, { actions: [{ move: [-1, 0] }] });
  assert.equal(s.p.c, 2, 'no step onto a broken tile');
  assert.ok(ticks(s, BROKEN).some(v => v.type == 'mend'));
  step(s, { actions: [{ move: [-1, 0] }] });
  assert.equal(s.p.c, 1);
});
test('a cracked tile struck again breaks if empty, holds if someone stands on it, and mends if left alone', () => {
  const s = quiet(), hit = (c, r) => { s.tel.push({ id: 1, side: 1, cells: [[c, r]], t: 0, m: 1, d: 1 }); step(s); };
  hit(0, 5); hit(0, 5); assert.ok(isBroken(s, 0, 5));
  hit(1, 4); hit(1, 4); assert.ok(isCracked(s, 1, 4), 'the ground never opens under you');
  hit(2, 3); ticks(s, CRACKED + TICK); assert.equal(s.tiles[tile(2, 3)], 0);
});
test('broken tiles never trap anyone, and an attack always leaves a way out', () => {
  const DIRS = [[1, 0], [-1, 0], [0, 1], [0, -1]];
  for (const kind of Object.keys(CR)) for (let seed = 0; seed < 12; seed++) {
    const s = createBattle({ seed, kind, level: 6, deck });
    for (let i = 0; i < 900 && !s.over; i++) {
      s.p.hp = s.p.max;
      const was = s.tel.length, ev = step(s, inputsAt(i * 7 + seed));
      for (const side of [0, 1]) {
        const open = [0, 1, 2].flatMap(c => (side ? [0, 1, 2] : [3, 4, 5]).map(r => [c, r])).filter(([c, r]) => !isShut(s, c, r)), seen = [open[0]];
        for (const [c, r] of seen) for (const [x, y] of DIRS) { const n = open.find(o => o[0] == c + x && o[1] == r + y); if (n && !seen.includes(n)) seen.push(n); }
        assert.ok(open.length >= 6 && seen.length == open.length, 'each side stays in one piece');
      }
      for (const u of [s.p, ...s.en]) assert.ok(!isShut(s, u.c, u.r), 'nobody stands on a closed tile');
      if (ev.length && s.tel.length > was) {
        const safe = [0, 1, 2].flatMap(c => [3, 4, 5].map(r => [c, r])).some(([c, r]) => !isShut(s, c, r) && !s.tel.some(t => t.cells.some(([a, b]) => a == c && b == r)));
        assert.ok(safe, `${kind} leaves a safe tile`);
      }
    }
  }
});
test('strong scripts crack the tile under a rival in a duel, on either side', () => {
  for (const side of [0, 1]) {
    const s = createDuel({ seed: 1, decks: [['lamp'], ['lamp']] });
    s.p.ch = s.en[0].ch = 6;
    const press = { actions: [{ play: 0 }] };
    step(s, side ? {} : press, side ? press : {});
    ticks(s, CAST + TICK * 2);
    const foe = side ? s.p : s.en[0];
    assert.ok(isCracked(s, foe.c, foe.r));
    step(s, side ? { actions: [{ move: [1, 0] }] } : {}, side ? {} : { actions: [{ move: [1, 0] }] });
    assert.ok(isBroken(s, 1, side ? 4 : 1));
  }
});
test('throwing a Debug Script clears the air and nothing can stop it', () => {
  const s = createBattle({ seed: 1, kind: 'hexburst', deck, charge: 6 });
  while (!s.pr.some(b => b.side)) step(s);
  const e = s.en[0]; e.hp = 5; s.p.c = e.c; s.p.ch = 6; s.p.hp = 1; s.p.st = 0;
  const ev = step(s, { actions: [{ capture: true }], shot: true });
  assert.ok(ev.some(v => v.type == 'capture' && v.time == CATCH));
  assert.equal(s.pr.length, 0); assert.equal(s.tel.length, 0);
  const after = ticks(s, CATCH + TICK, { shot: true });
  assert.ok(after.some(v => v.type == 'down' && v.caught)); assert.ok(!after.some(v => v.type == 'hit' || v.type == 'hurt'));
  assert.ok(s.end > 27 / 24, 'time to see it before the result'); assert.equal(CAPTURE_COST, 2);
});
// A steady player who shoots, lines up and steps off marked tiles, but plays no scripts well.
test('battles keep moving: something happens at least every 2 seconds, and most last 25 to 75 seconds', () => {
  const lengths = [];
  for (const kind of Object.keys(CR)) for (let seed = 0; seed < 6; seed++) {
    const s = createBattle({ seed, kind, deck });
    let last = 0;
    for (let i = 0; i < 6000 && !s.over; i++) {
      const p = s.p, e = s.en[0], marked = s.tel.some(t => t.cells.some(([c, r]) => c == p.c && r == p.r));
      p.hp = Math.max(p.hp, 60);
      const ev = step(s, { shot: i % 90 < 50 ? i % 16 < 4 : i % 90 < 89, actions: i % 8 ? [] : marked ? [{ move: [[1, 0], [0, 1], [-1, 0], [0, -1]][(i / 8) % 4] }] : e.c != p.c ? [{ move: [Math.sign(e.c - p.c), 0] }] : i % 32 == 0 ? [{ play: (i / 32) % 6 }] : [] });
      if (ev.some(v => !['thrown', 'moved', 'noCharge', 'cooling'].includes(v.type))) { assert.ok(s.t - last < 2, `${kind} seed ${seed} was quiet for ${s.t - last}`); last = s.t; }
    }
    lengths.push(s.t);
  }
  assert.ok(lengths.filter(t => t >= 25 && t <= 75).length / lengths.length > .8, String(lengths.map(Math.round)));
});
test('the second player in a duel sees the same battle mirrored, tiles and events too', () => {
  const s = createDuel({ seed: 1, decks: [['lamp'], ['lamp']] });
  s.p.ch = 6;
  const ev = [...step(s, { actions: [{ play: 0 }] }), ...ticks(s, CAST + TICK * 2)], w = view(s, 1);
  assert.deepEqual([w.me.id, w.me.r, w.foe.id, w.foe.r], [0, 4, 1, 1]);
  assert.ok(s.tiles[tile(1, 1)] < 0 && w.tiles[tile(1, 4)] === s.tiles[tile(1, 1)]);
  const hurt = mirror(ev.find(v => v.type == 'hit'), 1);
  assert.deepEqual([hurt.type, hurt.id, hurt.r, hurt.d], ['hurt', 0, 4, 60]);
  assert.equal(mirror(ev.find(v => v.type == 'cast'), 1).side, 1);
});

test('a Debug Script can fail: the weaker and stiller the Hexling, the better the chance', async () => {
  const { catchOdds } = await import('../core/battle.js');
  const e = { hp: 40, max: 100, st: 0 };
  assert.equal(catchOdds(e), .5);
  assert.ok(catchOdds({ ...e, hp: 5 }) > .8 && catchOdds({ ...e, st: 1 }) > .6 && catchOdds({ ...e, hp: 25, boss: true }) < .5);
  let caught = 0, broke = 0;
  for (let seed = 1; seed <= 60; seed++) {
    const s = createBattle({ seed, kind: 'hexburst', deck, charge: 6 }), foe = s.en[0];
    foe.hp = Math.floor(foe.max * .39); s.p.c = foe.c;
    const events = [...step(s, { actions: [{ capture: true }] }), ...ticks(s, CATCH + TICK * 2)];
    if (events.some(v => v.type == 'broke')) { broke++; assert.equal(s.en.length, 1); assert.ok(!s.en[0].held); }
    else { caught++; assert.equal(s.won[0][1], 1); }
  }
  assert.ok(caught > 15 && broke > 15, `${caught} caught, ${broke} broke free`);
});

test('the capture lock: rings locked raise the odds, misses lower them, and each ring can be hit', async () => {
  const { catchOdds } = await import('../core/battle.js'), { onTarget } = await import('../app/lock.js');
  const e = { hp: 40, max: 100, st: 0 };
  assert.ok(catchOdds(e, 3, 0) > .8 && catchOdds(e, 0, 3) < .3 && catchOdds(e, 2, 1) > catchOdds(e));
  for (const n of [0, 1, 2]) for (const slow of [1, .7]) {
    const open = Array.from({ length: 180 }, (_, i) => i / 100).filter(t => onTarget(n, t, slow));
    assert.ok(open.length >= 10, `ring ${n} gives ${open.length / 100} s to tap`);
    assert.ok(!onTarget(n, 0, slow), 'it does not start on target');
  }
});

test('Scripts reward timing: a counter cancels the attack, a combo wakes the target, the blaster earns neither', () => {
  const cast = (setup, action = { play: 0 }) => {
    const s = createBattle({ seed: 1, kind: 'hexwall', deck: ['lamp'], charge: 6 }), e = s.en[0];
    e.at = 99; e.mt = 99; s.p.c = e.c; setup(e, s);
    const hp = e.hp, events = [...step(s, { actions: [action] }), ...ticks(s, CAST + TICK * 2)];
    return { lost: hp - e.hp, events, e };
  };
  const plain = cast(() => {}), counter = cast(e => e.wind = { t: 5, m: 5, a: 'charge' }), combo = cast(e => { e.st = 1; e.stk = 'stun'; });
  assert.equal(plain.lost, 60); assert.equal(counter.lost, 120); assert.equal(combo.lost, 120); // Lamp beam is a payoff
  assert.ok(counter.events.some(v => v.type == 'interrupt') && !counter.e.wind);
  assert.ok(!(combo.e.st > 0));
});
test('a player short of RAM pays health, never their last point, and never for Espresso', () => {
  const run = (deck, hp) => { const s = createBattle({ seed: 1, kind: 'hexwall', deck: [deck], charge: 0 }); s.p.hp = hp; return { s, ev: step(s, { actions: [{ play: 0 }] }) }; };
  const paid = run('lamp', 100);
  assert.ok(paid.ev.some(v => v.type == 'overdraw' && v.d == 24)); assert.equal(paid.s.p.hp, 76);
  assert.ok(run('lamp', 24).ev.some(v => v.type == 'noCharge'));
  assert.ok(run('espresso', 100).ev.some(v => v.type == 'noCharge'));
});

test('the deck: a hand of four, each play draws the next, and used Scripts come round again', () => {
  const s = createBattle({ seed: 4, kind: 'hexwall', deck: ['dart', 'dart', 'dart', 'dart', 'lamp', 'lamp', 'sweep', 'bollard', 'puddle'], charge: 6 });
  assert.equal(s.p.folder.length, 4);
  const cards = () => [...s.p.folder, ...s.p.pile, ...s.p.used].sort();
  const before = cards();
  assert.equal(before.filter(k => k == 'dart').length, 3, 'no more than three copies');
  for (let i = 0; i < 12; i++) {
    s.p.ch = 6; s.p.cool = {}; s.p.mcd = 0; s.p.st = 0; s.en[0].hp = s.en[0].max;
    const next = s.p.pile.at(-1), ev = step(s, { actions: [{ play: 1 }] });
    assert.ok(ev.some(v => v.type == 'played'));
    if (next) assert.equal(s.p.folder[1], next);
    assert.equal(s.p.folder.length, 4); assert.deepEqual(cards(), before);
  }
});
test('a saved deck is made legal: owned copies only, between the limits', async () => {
  const { legalDeck, STARTER_OWN } = await import('../core/world.js');
  const out = legalDeck(['dart', 'dart', 'dart', 'dart', 'nope', 'gust', 'gust'], STARTER_OWN, 8, 12, 3);
  assert.equal(out.length, 8);
  assert.equal(out.filter(k => k == 'dart').length, 3); assert.equal(out.filter(k => k == 'gust').length, 1);
});
