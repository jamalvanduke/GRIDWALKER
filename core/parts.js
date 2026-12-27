// Robot parts as data. A robot is four parts; each set comes from one kind of Hexling.
//   head: a special with a few uses per battle    larm: a skill that recharges
//   rarm: the blaster                             legs: health and step speed
// Specials and skills reuse chip effects (`use`). None of these numbers is playtested.
export const SLOTS = ['head', 'rarm', 'larm', 'legs'];
export const SLOT_NAMES = { head: 'Head', rarm: 'Right arm', larm: 'Left arm', legs: 'Legs' };
export const ARMOR = { head: 24, rarm: 30, larm: 30, legs: 36 };

export const SETS = {
  stock: { n: 'Runner', head: { use: 'bollard', uses: 2 }, rarm: { dmg: 4, cd: .27 }, larm: { use: 'dart', cd: 4 }, legs: { hp: 0, mv: .2 } },
  conelet: { n: 'Cone', head: { use: 'bollard', uses: 3 }, rarm: { dmg: 3, cd: .36, spread: true }, larm: { use: 'conelet', cd: 5 }, legs: { hp: 30, mv: .24 } },
  metermite: { n: 'Meter', head: { use: 'puddle', uses: 2 }, rarm: { dmg: 3, cd: .18 }, larm: { use: 'metermite', cd: 8 }, legs: { hp: -10, mv: .13 } },
  hydratoad: { n: 'Hydrant', head: { use: 'espresso', uses: 2 }, rarm: { dmg: 9, cd: .6 }, larm: { use: 'hydratoad', cd: 8 }, legs: { hp: 45, mv: .28 } },
  postling: { n: 'Post', head: { use: 'lamp', uses: 2 }, rarm: { dmg: 5, cd: .32 }, larm: { use: 'postling', cd: 7 }, legs: { hp: -5, mv: .15 } },
  signalynx: { n: 'Signal', head: { use: 'gust', uses: 2 }, rarm: { dmg: 7, cd: .45 }, larm: { use: 'signalynx', cd: 11 }, legs: { hp: 15, mv: .18 } },
  tramipede: { n: 'Tram', head: { use: 'roadworks', uses: 3 }, rarm: { dmg: 11, cd: .6 }, larm: { use: 'tramipede', cd: 14 }, legs: { hp: 60, mv: .26 } },
  voltpug: { n: 'Volt', head: { use: 'dart', uses: 4 }, rarm: { dmg: 3, cd: .2 }, larm: { use: 'voltpug', cd: 5 }, legs: { hp: -5, mv: .13 } },
  glitchsprout: { n: 'Sprout', head: { use: 'espresso', uses: 2 }, rarm: { dmg: 4, cd: .3 }, larm: { use: 'glitchsprout', cd: 8 }, legs: { hp: 15, mv: .22 } },
  driftshell: { n: 'Shell', head: { use: 'bollard', uses: 4 }, rarm: { dmg: 8, cd: .55 }, larm: { use: 'driftshell', cd: 9 }, legs: { hp: 50, mv: .27 } },
  voidphantom: { n: 'Void', head: { use: 'sweep', uses: 2 }, rarm: { dmg: 5, cd: .3 }, larm: { use: 'voidphantom', cd: 7 }, legs: { hp: -15, mv: .12 } },
  pyrocore: { n: 'Core', head: { use: 'roadworks', uses: 2 }, rarm: { dmg: 10, cd: .62 }, larm: { use: 'pyrocore', cd: 10 }, legs: { hp: 40, mv: .27 } },
  sonarfinch: { n: 'Sonar', head: { use: 'gust', uses: 2 }, rarm: { dmg: 4, cd: .25 }, larm: { use: 'sonarfinch', cd: 7 }, legs: { hp: -10, mv: .14 } }
};

export const STOCK = Object.fromEntries(SLOTS.map(slot => [slot, 'stock']));
export const partName = (set, slot) => `${SETS[set].n} ${SLOT_NAMES[slot].toLowerCase()}`;
/** A loadout with anything unknown replaced by the stock part. */
export const loadout = parts => Object.fromEntries(SLOTS.map(slot => [slot, Object.hasOwn(SETS, parts?.[slot]) ? parts[slot] : 'stock']));
/** The part a win over `set` hands out: one you lack, chosen by `n` in [0, 1). */
export function nextPart(owned, set, n) {
  const missing = SLOTS.filter(slot => !owned?.[set]?.includes(slot));
  return Object.hasOwn(SETS, set) && missing.length ? missing[Math.floor(n * missing.length)] : null;
}
