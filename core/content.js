// Scripts and Hexlings as data. Shared by the app and, later, the server.
// Each description starts with the job the Script does in a deck. `pay`: its counter and combo multiplier, when it is
// better than the usual one. `cd`: its own cooldown. `hp`: health it costs. `quiet`: it does no damage.
export const ST = {
  dart: { n: 'Paper dart', c: 1, d: 'Tempo. 30 damage down your lane. A hit gives back 1 RAM' },
  overclock: { n: 'Overclock', c: 0, cd: 6, hp: 15, quiet: true, d: 'Risk. Pay 15 health to gain 3 RAM' },
  reroute: { n: 'Fresh hand', c: 1, quiet: true, d: 'Tempo. Draw four new Scripts and gain 1 RAM' },
  puddle: { n: 'Puddle', c: 2, quiet: true, d: 'Set-up. Stuns every Hexling for 1.5 s, ready for a combo' },
  lamp: { n: 'Lamp beam', c: 2, pay: 2, d: 'Payoff. 60 damage down your lane. Double on a counter or combo' },
  roadworks: { n: 'Roadworks', c: 3, pay: 2, d: 'Payoff. 90 damage after a short delay. Double on a counter or combo' },
  bollard: { n: 'Bollard', c: 1, quiet: true, d: 'Defence. Stops shots in your lane and halves the next hit on you' },
  espresso: { n: 'Espresso', c: 2, quiet: true, d: 'Defence. Heals 35' },
  sweep: { n: 'Street sweep', c: 2, d: 'Defence. Sweeps away enemy shots. 40 damage to the nearest row' },
  gust: { n: 'Crosswind', c: 2, d: 'Clean-up. 35 damage to every Hexling. Copies fall to it' },
  // One from each Hexling, under the same id. The zero-width space lets a long file name wrap on a button.
  hexchrono: { n: 'CHRONO_\u200bSTOP.exe', c: 3, d: 'Set-up. 30 damage and a 2.5 s freeze on the nearest Hexling' },
  hextether: { n: 'HOOK_\u200bPULL.js', c: 2, d: 'Payoff. 50 damage to the nearest Hexling, and drags it to the divider' },
  hexwall: { n: 'FIREWALL_\u200bBLOCK.sh', c: 2, d: 'Defence. Fire barriers stop shots in every lane. 25 damage to the nearest row' },
  hexecho: { n: 'DECOY_\u200bFORK.cpp', c: 2, quiet: true, d: 'Defence. A decoy draws attacks for 6 s. When hit it does 40 damage back' },
  hexburst: { n: 'OVERLOAD_\u200bSTUN.go', c: 3, d: 'Set-up. 40 damage and a 1.5 s stun on every Hexling' }
};
// mv: seconds between steps. moves: its attacks, by turns. rest: recovery. at: idle before the next. w: how common.
export const CR = {
  hexchrono: { n: 'Hex-Chrono', hp: 96, mv: 1, moves: ['clock', 'tick'], rest: .5, at: .45, w: 3, d: 'An owl that broke the clock. Get off the clock face or be frozen.' },
  hextether: { n: 'Hex-Tether', hp: 98, mv: .95, moves: ['hook', 'hook', 'claw'], rest: .5, at: .45, w: 4, d: 'A scorpion with a hook for a tail. Sidestep the hook or be dragged in.' },
  hexwall: { n: 'Hex-Wall', hp: 108, mv: 1.25, moves: ['charge', 'ember'], rest: .6, at: .5, w: 2, d: 'A boar of burning brick. Its charge leaves a wall of fire behind.' },
  hexecho: { n: 'Hex-Echo', hp: 90, mv: .8, moves: ['fork', 'echo', 'pounce'], rest: .45, at: .45, w: 4, d: 'A fox that copies itself. Find the real one: copies fall in one hit.' },
  hexburst: { n: 'Hex-Burst', hp: 94, mv: 1, moves: ['spark', 'burst'], rest: .5, at: .45, w: 4, d: 'A jellyfish full of lightning. Leave the marked tiles before they burst.' }
};
export const BOSS = { hp: 1.1, moves: ['charge', 'ember', 'stampede'], bits: 16, low: .25 };
// wind: seconds of warning. d: damage. shot: [speed, how many] down its lane; the rest strike marked tiles.
// then: what a strike does besides damage.
export const MOVES = {
  clock: { wind: .95, d: 14, then: 'freeze' }, tick: { wind: .75, d: 13 },
  hook: { wind: .7, d: 14, shot: [7, 1] }, claw: { wind: .9, d: 16 },
  charge: { wind: .95, d: 20, then: 'fire' }, ember: { wind: .75, d: 18, shot: [3.8, 1] }, stampede: { wind: 1.1, d: 24 },
  fork: { wind: .6, d: 0 }, echo: { wind: .7, d: 11, shot: [6.5, 1] }, pounce: { wind: .75, d: 13 },
  spark: { wind: .6, d: 12, shot: [8, 3] }, burst: { wind: .95, d: 14, then: 'jam' }
};
// How gently Hexlings fight, by Courier level: one row a level, and the last row from then on. Not playtested.
// hp, d: share of full health and damage. wind: warning time. gap: idle time between attacks.
// area 0: shots down one lane or a strike on one tile, and the ground is never touched.
// area 1: wide strikes and cracked tiles too. area 2: everything, with fire, freezes, overloads and copies.
// pair: a second Hexling may join.
export const STAGES = [
  { area: 0, hp: .55, d: .6, wind: 1.35, gap: 1.8 },
  { area: 0, hp: .65, d: .7, wind: 1.25, gap: 1.5 },
  { area: 1, hp: .75, d: .8, wind: 1.15, gap: 1.3 },
  { area: 1, hp: .8, d: .85, wind: 1.1, gap: 1.2 },
  { area: 2, hp: .83, d: .87, wind: 1.08, gap: 1.18 },
  { area: 2, hp: .92, d: .94, wind: 1.04, gap: 1.08 },
  { area: 2, hp: 1, d: 1, wind: 1, gap: 1, pair: true }
];
export const stageOf = level => STAGES[Math.max(1, Math.min(STAGES.length, Math.floor(level) || 1)) - 1];
// What a Hexling uses at area 0, and what the giant uses before area 2.
export const SIMPLE = { hexchrono: ['tick'], hextether: ['hook'], hexwall: ['ember'], hexecho: ['echo', 'pounce'], hexburst: ['spark'] };
export const BOSS_EARLY = ['ember', 'charge'];
export const MAXLV = 5;
export const pw = (d, level) => Math.round(d * (1 + .25 * (level - 1)));
export const describe = (k, level) => ST[k].d.replace(/\d+(?= damage)/, d => pw(+d, level));
export const cost = () => 40; // Bits to forge a Hexling's script
export const low = e => !e.clone && e.hp / e.max <= (e.boss ? BOSS.low : .4);
