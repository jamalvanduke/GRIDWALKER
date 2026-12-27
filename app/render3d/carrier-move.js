// How the walkers move: a walk built from the joint angles of a real stride, and standing with a look at the device.
// Everything is a function of the phase 0-1, so a cycle can be drawn once and repeated. Angles in degrees.
import { BONE as B } from './carrier-body.js';
import { smooth } from './carrier-kit.js';

const TAU = Math.PI * 2, RAD = Math.PI / 180, sin = p => Math.sin(p * TAU), cos = p => Math.cos(p * TAU);
/** A repeating curve through [phase, value] stops. */
const cycle = stops => p => {
  p -= Math.floor(p); const n = stops.length, at = i => { const q = stops[(i + n * 2) % n]; return [q[0] + Math.floor(i / n), q[1]]; };
  let i = 0; while (i < n - 1 && stops[i + 1][0] <= p) i++;
  const [a, b, c, d] = [at(i - 1), at(i), at(i + 1), at(i + 2)], h = c[0] - b[0], u = (p - b[0]) / h, m = (c[1] - a[1]) / (c[0] - a[0]) * h, k = (d[1] - b[1]) / (d[0] - b[0]) * h;
  return b[1] + u * (m + u * (3 * (c[1] - b[1]) - 2 * m - k + u * (2 * (b[1] - c[1]) + m + k)));
};
// 0 is that foot's heel strike; it leaves the ground at .6. A brisk pace, so wider than a stroll.
const HIP = cycle([[0, 31], [.12, 27], [.30, 6], [.48, -17], [.56, -16], [.66, 6], [.78, 32], [.88, 37]]);
const KNEE = cycle([[0, 7], [.13, 21], [.32, 8], [.47, 12], [.58, 42], [.70, 72], [.84, 34], [.95, 5]]);
const ANKLE = cycle([[0, 5], [.08, -6], [.28, 7], [.45, 13], [.60, -22], [.74, -2], [.90, 5]]);

/** set(bone, x, y, z) turns a bone. who: the walk settings of the cast. */
export function walkPose(set, p, who, held) {
  const { swing = 1, sway = 1 } = who, back = d => p - d; // things that trail are read a little earlier in the stride
  for (const [S, s, q] of [['L', 1, p], ['R', -1, p + .5]]) {
    const knee = KNEE(q), hip = HIP(q);
    set(B['leg' + S], -hip, s * 3, s * (sway > 1 ? -1.5 : 1.8)); set(B['kne' + S], knee / 2, 0, 0); set(B['shin' + S], knee / 2, 0, 0); set(B['foot' + S], -ANKLE(q) * .9, 0, 0);
    const a = cos(q + .5), carry = held == s, bend = 27 + 15 * a + (carry ? 28 : 0); // the arm goes with the other leg
    set(B['arm' + S], (3 - 31 * a * swing) * (carry ? .62 : 1), s * (carry ? -14 : -5), s * (9 + 2 * a)); set(B['elb' + S], -bend / 2, 0, 0); set(B['fore' + S], -bend / 2, s * (carry ? 22 : 8), 0); set(B['hand' + S], -6 + 9 * cos(back(.62) + (s < 0 ? .5 : 0)), s * (carry ? 24 : 0), 0);
    const hem = Math.max(0, hip - 6); // each knee lifts its side of a long coat, the tails follow late
    set(B['coatF' + S], -hem * .62 - 3 + 3 * cos(q - .15), 0, s * 3); set(B['coatB' + S], 13 + 11 * sin(q - .30) + 4 * sin(2 * back(.1)), 0, s * (3 + 2 * sin(q - .2)));
  }
  set(B.hips, 4, 8 * cos(p), 3.6 * sway * sin(p + .02)); set(B.spine, 2.5, -7 * cos(p), -2.6 * sway * sin(p + .02)); set(B.chest, 2, -9 * cos(p) * swing, -1.6 * sway * sin(p));
  set(B.neck, -3, 4 * cos(p), .4 * sway * sin(p)); set(B.head, -4 + 1.6 * cos(2 * back(.09)), 4 * cos(p), .2 * sway * sin(p));
  // one light bounce for each step, passed down the hair
  set(B.hair1, 9 + 6 * cos(2 * back(.10)), 0, 9 * sin(back(.10))); set(B.hair2, 5 + 9 * cos(2 * back(.17)), 0, 10 * sin(back(.18))); set(B.hair3, 4 + 12 * cos(2 * back(.25)), 0, 13 * sin(back(.27)));
  set(B.fringe, 5 + 5 * cos(2 * back(.14)), 0, 4 * sin(back(.12)));
  return { x: .012 * sway * sin(p + .02) };
}

/** Standing: b is the breath 0-1, look how far the device is raised 0-1. */
export function idlePose(set, b, look, who, held, wrist) {
  const br = sin(b), late = sin(b - .16), g = smooth(0, 1, look), arm = wrist ? 1 : held;
  for (const [S, s] of [['L', 1], ['R', -1]]) {
    const free = s < 0; // the weight is on the left leg, the right one is loose
    set(B['leg' + S], free ? -9 : 1, s * (free ? 14 : 5), s * (free ? 7 : 1.5) - 1.2); set(B['kne' + S], free ? 7 : 1.5, 0, 0); set(B['shin' + S], free ? 7 : 1.5, 0, 0); set(B['foot' + S], free ? -5 : -3, 0, free ? 5 : 0);
    const up = s == arm ? g : 0, m = (a, c) => a + (c - a) * up;
    set(B['arm' + S], m(3 - br, -34 - br), s * m(-4, wrist ? -30 : -26), s * m(10 + .8 * br, 8)); set(B['elb' + S], m(-9, wrist ? -47 : -48), 0, 0); set(B['fore' + S], m(-9, wrist ? -47 : -48) - late * .6, s * m(10, wrist ? -34 : 34), 0); set(B['hand' + S], m(-4, wrist ? 0 : -14), s * m(4, wrist ? 0 : 46), 0);
    set(B['coatF' + S], -4, 0, s * (3 + .6 * late)); set(B['coatB' + S], 4 + 1.2 * late, 0, s * 3);
  }
  const turn = arm * g;
  set(B.hips, 0, -3, 2.4); set(B.spine, 1 + .5 * br, 1.5, -2.2); set(B.chest, -1.5 + .9 * br + 3 * g, 2 + 5 * turn, -1.6); set(B.neck, 1 + 9 * g, 2 * turn, .8); set(B.head, -1 - .5 * late + 14 * g, 1 + 9 * turn, .8 - 2 * turn);
  set(B.hair1, 2 + late - 10 * g, 0, 1.2 * late); set(B.hair2, 1.5 * late - 5 * g, 0, 1.6 * late); set(B.hair3, 2 * late - 3 * g, 0, 2 * late); set(B.fringe, -8 * g + .6 * late, 0, .6 * late);
  return { x: -.012 };
}
export { RAD };
