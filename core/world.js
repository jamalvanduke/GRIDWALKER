// Overworld rules: zones, what spawns there, travel rewards and the Chip Trader.
// Pure functions: the caller supplies the random number and the date.
import { ST, CR } from './content.js';

export const ENERGY_PER_M = 1 / 3, ENERGY_MAX = 100, SPAWN_EVERY_M = 150;
export const DAILY_GOAL_M = 500, TRADER_MS = 15 * 60 * 1000, TRADE_SIZE = 3, RARE_SIZE = 5, CRAFT_COST = 30;

// Relative chance of each Hexling per zone.
export const SPAWNS = {
  water: { hexburst: 7, hextether: 3, hexecho: 2 },
  park: { hexecho: 5, hexchrono: 4, hextether: 2 },
  crossing: { hexchrono: 6, hexburst: 3, hexecho: 2 },
  street: { hextether: 5, hexecho: 3, hexwall: 3, hexburst: 2, hexchrono: 1 }
};
// Chance that a free spot in a zone is filled.
export const DENSITY = { water: .8, park: .5, crossing: 1, street: .9 };

function weighted(table, r) {
  const entries = Object.entries(table);
  let t = r * entries.reduce((a, [, w]) => a + w, 0);
  for (const [k, w] of entries) if ((t -= w) < 0) return k;
  return entries.at(-1)[0];
}
export const hexlingFor = (zone, r) => weighted(SPAWNS[zone] || SPAWNS.street, r);

/** Faster than this is a vehicle, and its metres do not count (a brisk run is about 3.5 m/s). */
export const WALK_MAX_MS = 3.6;
export const onFoot = (metres, seconds) => metres <= WALK_MAX_MS * Math.max(seconds, 1);

/** Adds walked metres. `w` is {m, energy, day, today, traderDay, traderUntil}. */
export function travel(w, metres, today, now) {
  const out = { spawns: 0, trader: false };
  if (!(metres > 0)) return out;
  if (w.day !== today) { w.day = today; w.today = 0; }
  out.spawns = Math.floor((w.m + metres) / SPAWN_EVERY_M) - Math.floor(w.m / SPAWN_EVERY_M);
  w.m += metres; w.today += metres;
  w.energy = Math.min(ENERGY_MAX, w.energy + metres * ENERGY_PER_M);
  if (w.today >= DAILY_GOAL_M && w.traderDay !== today) { w.traderDay = today; w.traderUntil = now + TRADER_MS; out.trader = true; }
  return out;
}

/** Terminal energy raises the charge a battle starts with, from 2.5 up to 6. */
export const startCharge = energy => 2.5 + 3.5 * Math.min(1, energy / ENERGY_MAX);

/** Chips owned beyond the one in the folder, most duplicated first. */
export function spares(own) {
  return Object.keys(own).filter(k => ST[k])
    .map(k => [k, own[k] - 1]) // the last copy of a script is never a spare, in the toolkit or not
    .filter(([, n]) => n > 0).sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]));
}
/** The chips a trade would take, or null when there are not enough spares. */
export function tradeOffer(own, folder, size = TRADE_SIZE) {
  const give = spares(own).flatMap(([k, n]) => Array(n).fill(k)).slice(0, size);
  return give.length == size ? give : null;
}
// Hexling chips are the rare rolls.
export const ROLL = Object.fromEntries(Object.keys(ST).map(k => [k, CR[k] ? 7 : 8]));
export const roll = r => weighted(ROLL, r);
/** The dearer trade: always a Hexling chip. */
export const rareRoll = r => weighted(Object.fromEntries(Object.entries(ROLL).filter(([k]) => CR[k])), r);

/** Takes `price` Bits from the biggest piles. Returns false if there are not enough. */
export function spendBits(bits, price) {
  if (Object.values(bits).reduce((a, b) => a + b, 0) < price) return false;
  for (const k of Object.keys(bits).sort((a, b) => bits[b] - bits[a] || a.localeCompare(b))) {
    const n = Math.min(bits[k], price);
    bits[k] -= n; price -= n;
  }
  return true;
}
