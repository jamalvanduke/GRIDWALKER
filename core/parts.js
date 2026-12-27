// Robot parts as data. A robot is four parts; each set comes from one kind of Hexling.
//   head: a special with a few uses per battle    larm: a skill that recharges
//   rarm: the blaster                             legs: health and step speed
// Specials and skills reuse chip effects (`use`). None of these numbers is playtested.
export const SLOTS = ['head', 'rarm', 'larm', 'legs'];
export const SLOT_NAMES = { head: 'Head', rarm: 'Right arm', larm: 'Left arm', legs: 'Legs' };
export const ARMOR = { head: 24, rarm: 30, larm: 30, legs: 36 };

export const SETS = {
  stock: { n: 'Runner', head: { use: 'bollard', uses: 2 }, rarm: { dmg: 12, cd: .54 }, larm: { use: 'dart', cd: 4 }, legs: { hp: 0, mv: .2 } },
  hexchrono: { n: 'Chrono', head: { use: 'puddle', uses: 2 }, rarm: { dmg: 15, cd: .68 }, larm: { use: 'hexchrono', cd: 10 }, legs: { hp: 0, mv: .16 } },
  hextether: { n: 'Tether', head: { use: 'sweep', uses: 2 }, rarm: { dmg: 12, cd: .5 }, larm: { use: 'hextether', cd: 7 }, legs: { hp: 15, mv: .18 } },
  hexwall: { n: 'Wall', head: { use: 'bollard', uses: 4 }, rarm: { dmg: 18, cd: .75 }, larm: { use: 'hexwall', cd: 8 }, legs: { hp: 50, mv: .27 } },
  hexecho: { n: 'Echo', head: { use: 'gust', uses: 2 }, rarm: { dmg: 8, cd: .66, spread: true }, larm: { use: 'hexecho', cd: 9 }, legs: { hp: -15, mv: .12 } },
  hexburst: { n: 'Burst', head: { use: 'lamp', uses: 2 }, rarm: { dmg: 9, cd: .42 }, larm: { use: 'hexburst', cd: 11 }, legs: { hp: -5, mv: .14 } }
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
