// Scripts and Hexlings as data. Shared by the app and, later, the server.
export const ST = {
  dart: { n: 'Paper dart', c: 1, d: '30 damage down your lane' }, bollard: { n: 'Bollard', c: 1, d: 'Blocks shots in front of you' },
  puddle: { n: 'Puddle', c: 2, d: 'Stuns every Hexling for 1.5 s' }, espresso: { n: 'Espresso', c: 2, d: 'Heals 35' },
  lamp: { n: 'Lamp beam', c: 2, d: '60 damage through your whole lane' }, sweep: { n: 'Street sweep', c: 2, d: '40 damage to the nearest Hexling’s column' },
  roadworks: { n: 'Roadworks', c: 3, d: '90 damage on a Hexling after a short delay' }, gust: { n: 'Crosswind', c: 3, d: '45 damage to every Hexling' },
  // One from each Hexling, under the same id. The zero-width space lets a long file name wrap on a button.
  hexchrono: { n: 'CHRONO_\u200bSTOP.exe', c: 3, d: '30 damage and a 2.5 s freeze on the nearest Hexling' },
  hextether: { n: 'HOOK_\u200bPULL.js', c: 2, d: '50 damage to the nearest Hexling, and drags it to the divider' },
  hexwall: { n: 'FIREWALL_\u200bBLOCK.sh', c: 2, d: 'Fire barriers stop shots in every lane. 25 damage to the nearest row' },
  hexecho: { n: 'DECOY_\u200bFORK.cpp', c: 2, d: 'A decoy draws attacks for 6 s. When hit it does 40 damage back' },
  hexburst: { n: 'OVERLOAD_\u200bSTUN.go', c: 3, d: '40 damage and a 1.5 s stun on every Hexling' }
};
// mv: seconds between steps. moves: its attacks, by turns. rest: recovery. at: idle before the next. w: how common.
export const CR = {
  hexchrono: { n: 'Hex-Chrono', hp: 96, mv: 1, moves: ['clock', 'tick'], rest: .5, at: .45, w: 3, d: 'An owl that broke the clock. Get off the clock face or be frozen.' },
  hextether: { n: 'Hex-Tether', hp: 98, mv: .95, moves: ['hook', 'hook', 'claw'], rest: .5, at: .45, w: 4, d: 'A scorpion with a hook for a tail. Sidestep the hook or be dragged in.' },
  hexwall: { n: 'Hex-Wall', hp: 108, mv: 1.25, moves: ['charge', 'ember'], rest: .6, at: .5, w: 2, d: 'A boar of burning brick. Its charge leaves a wall of fire behind.' },
  hexecho: { n: 'Hex-Echo', hp: 90, mv: .8, moves: ['fork', 'echo', 'pounce'], rest: .45, at: .45, w: 4, d: 'A fox that copies itself. Find the real one: copies fall in one hit.' },
  hexburst: { n: 'Hex-Burst', hp: 94, mv: 1, moves: ['spark', 'burst'], rest: .5, at: .45, w: 4, d: 'A jellyfish full of lightning. Leave the marked tiles before they burst.' }
};
export const BOSS = { hp: 1.35, moves: ['charge', 'ember', 'stampede'], bits: 16, low: .25 };
// wind: seconds of warning. d: damage. shot: [speed, how many] down its lane; the rest strike marked tiles.
// then: what a strike does besides damage.
export const MOVES = {
  clock: { wind: .95, d: 14, then: 'freeze' }, tick: { wind: .75, d: 13 },
  hook: { wind: .7, d: 14, shot: [7, 1] }, claw: { wind: .9, d: 16 },
  charge: { wind: .95, d: 20, then: 'fire' }, ember: { wind: .75, d: 18, shot: [3.8, 1] }, stampede: { wind: 1.1, d: 24 },
  fork: { wind: .6, d: 0 }, echo: { wind: .7, d: 11, shot: [6.5, 1] }, pounce: { wind: .75, d: 13 },
  spark: { wind: .6, d: 12, shot: [8, 3] }, burst: { wind: .95, d: 14, then: 'jam' }
};
export const MAXLV = 5;
export const pw = (d, level) => Math.round(d * (1 + .25 * (level - 1)));
export const describe = (k, level) => ST[k].d.replace(/\d+(?= damage)/, d => pw(+d, level));
export const cost = () => 40; // Bits to forge a Hexling's script
export const low = e => !e.clone && e.hp / e.max <= (e.boss ? BOSS.low : .4);
