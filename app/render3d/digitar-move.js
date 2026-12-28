// How the Digitar moves: a pose is a list of numbers (hips, spine, head, feet, hands), clips are eased poses in time,
// and inverse kinematics turns the result into joints. Hips, feet and the upper body are separate layers, and every
// change of clip carries the old pose over and lets it fade, so any action can cut into any other.
// Space: facing +x, up +y, right hand side +z. Yaw turns left, pitch leans forward, roll leans right.
import * as THREE from '../vendor/three/three.module.min.js';
import { BONE as B, side } from './digitar-body.js';

// ---------- Channels
const CH = { p: 3, pr: 3, lf: 5, rf: 5, s: 3, c: 3, h: 3, lh: 3, le: 3, lw: 4, rh: 3, re: 3, rw: 4, gun: 1 };
const AT = {}; let N = 0; for (const k in CH) { AT[k] = N; N += CH[k]; }
const LOW = AT.s; // everything before the spine belongs to the hips-and-feet layer
// How far each group trails the hips (seconds): hips lead, then chest, head, hands.
const LAG = new Float32Array(N); for (const [k, v] of [['s', .012], ['c', .024], ['h', .03], ['lh', .035], ['le', .03], ['lw', .055], ['rh', .035], ['re', .03], ['rw', .055]]) LAG.fill(v, AT[k], AT[k] + CH[k]);
const pose = (base, o = {}) => { const a = Float32Array.from(base); for (const k in o) a.set([].concat(o[k]), AT[k]); return a; };

// Guard: side-on, knees bent, lead hand open in front, blaster hand at the chest.
export const GUARD = pose(new Float32Array(N), {
  p: [-.01, .80, .02], pr: [-.92, .05, 0], lf: [.42, 0, -.12, -.22, 0], rf: [-.40, 0, .17, -1.15, 0],
  s: [.02, .07, 0], c: [.06, .09, 0], h: [-.34, .07, 0],
  lh: [.40, -.09, .05], le: [-.25, -.85, -.35], lw: [-.35, .1, .5, .45], rh: [.25, -.13, -.10], re: [-.45, -.70, .55], rw: [.1, 0, .25, 1.25], gun: -.05
});
const G = o => pose(GUARD, o), from = (b, o) => pose(b, o);

// ---------- Clips: [time, pose, ease]. The ease belongs to the way into that pose.
const E = { s: x => x * x * (3 - 2 * x), o: x => 1 - (1 - x) ** 3, i: x => x * x * x, l: x => x, b: x => { const c = 1.9; return 1 + (c + 1) * (x - 1) ** 3 + c * (x - 1) ** 2; } };
const clip = (keys, o = {}) => ({ keys, end: keys.at(-1)[0], hold: false, blend: .1, ...o });

const pushF = G({ p: [.10, .74, 0], pr: [-.42, .26, .04], s: [.06, .16, 0], c: [.05, .14, 0], h: [-.18, .10, 0], lh: [.34, -.26, -.06], le: [-.5, -.8, -.3], lw: [0, 0, .2, .9], rh: [-.10, -.38, .16], re: [-.9, -.2, .5], rw: [0, 0, 0, 1.2] });
const flyF = G({ p: [.12, .84, 0], pr: [-.35, .34, .02], s: [0, .20, 0], c: [-.08, .16, 0], h: [-.12, .06, 0], lh: [.42, -.10, -.04], le: [-.3, -.85, -.4], lw: [-.2, 0, .4, .5], rh: [-.30, -.30, .16], re: [-.9, .1, .5], rw: [0, 0, 0, 1.2] });
const landF = G({ p: [.03, .72, .01], pr: [-.66, .16, 0], s: [.08, .16, 0], c: [.14, .14, 0], h: [-.26, .12, 0], lh: [.40, -.18, .04], rh: [.12, -.24, .02] });
const pushB = G({ p: [-.12, .79, .02], pr: [-.80, -.05, 0], s: [.1, .0, 0], c: [.16, .10, 0], lh: [.44, -.02, .0], rh: [.24, -.05, -.04], h: [-.30, .1, 0] });
const flyB = G({ p: [-.14, .88, .02], pr: [-.86, -.20, 0], s: [.1, -.04, 0], c: [.2, .14, 0], lh: [.46, .03, -.06], le: [-.1, -.7, -.7], rh: [.26, -.04, .02], re: [-.3, -.5, .8], h: [-.28, .06, 0] });
const landB = G({ p: [-.05, .755, .02], pr: [-.76, .16, 0], s: [.1, .16, 0], c: [.16, .16, 0], h: [-.3, .14, 0], lh: [.42, -.16, .02] });
const slide = m => { // to the right (towards the camera) for m = 1
  const push = G({ p: [.02, .725, .10 * m], pr: [-.72 - .28 * m, .12, .18 * m], s: [.08, .10, .10 * m], c: [.14, .12, .08 * m], h: [-.28 - .15 * m, .08, .04 * m], lh: [.34, -.14, .12 * m], rh: [.20, -.22, .02 + .08 * m] });
  const fly = G({ p: [.02, .91, .14 * m], pr: [-.72 - .36 * m, .10, .30 * m], s: [.06, .10, .14 * m], c: [.12, .10, .10 * m], h: [-.28 - .22 * m, .06, .08 * m], lh: [.38, -.06, -.14 * m], le: [-.2, -.6, -.7], rh: [.16, -.20, .14], re: [-.4, -.4, .8] });
  const land = G({ p: [0, .70, .05 * m], pr: [-.72, .14, -.05 * m], s: [.1, .14, -.06 * m], c: [.16, .14, -.04 * m], h: [-.3, .12, 0], lh: [.40, -.17, .04] });
  return clip([[0, push], [.09, push, 'o'], [.19, fly, 's'], [.31, land, 's'], [.54, GUARD, 's']], { blend: .07 });
};
const TUCK = G({ p: [0, .50, 0], pr: [-.25, .75, 0], s: [.05, .5, 0], c: [.05, .55, 0], h: [-.2, 1.7, 0], lf: [.10, .22, -.10, 0, .5], rf: [.02, .20, .13, 0, .5], lh: [.26, -.34, .08], le: [-.4, -.3, -.8], lw: [.3, 0, .2, 1], rh: [.26, -.34, -.08], re: [-.4, -.3, .8], rw: [.3, 0, .2, 1.2] });

// Holding a charge: weight low and forward, blaster drawn in to the hip, lead hand cupped over the muzzle.
const BRACE = G({ s: [-.10, .15, 0], c: [-.16, .13, 0], h: [-.10, .02, 0], rh: [.20, -.27, .10], re: [-.95, -.25, .35], rw: [0, 0, .05, 1.35], gun: -.07, lh: [.42, -.24, .24], le: [.05, -.75, -.7], lw: [-.1, .3, .7, .55] });
const AIM = G({ p: [.03, .825, 0], pr: [-.42, .08, 0], s: [.10, .03, 0], c: [.18, .02, 0], h: [-.12, .05, .03], rh: [.545, .02, -.07], re: [-.1, -.95, .35], rw: [0, 0, .05, 1.35], gun: .03, lh: [.24, -.18, .10], le: [-.3, -.8, -.5], lw: [0, 0, .3, .8] });
const CWIND = G({ p: [-.08, .80, .03], pr: [-1.02, .02, 0], s: [-.10, .05, 0], c: [-.16, .10, 0], h: [-.26, .08, 0], lh: [.14, -.16, .10], le: [-.6, -.5, -.6], lw: [-.3, 0, .8, 1.1], rh: [.12, -.20, .06] });
const CPUSH = G({ p: [.13, .79, -.02], pr: [-1.12, .16, 0], s: [-.12, .10, 0], c: [-.18, .06, 0], h: [-.22, .04, 0], lh: [.555, .03, .06], le: [-.1, -.9, -.4], lw: [-1.05, 0, 1.35, .02], rh: [-.02, -.24, .12], re: [-.9, -.2, .4], rw: [0, 0, .1, 1.3], rf: [-.36, 0, .17, -1.0, .25] });
const CHOLD = from(CPUSH, { p: [.10, .80, -.02], lh: [.53, .01, .06], lw: [-.9, 0, 1.3, .1] });

// A flicked dart: the lead hand drawn across to the far shoulder, then snapped out high on a long front leg, rear arm thrown back.
const FWIND = G({ p: [-.14, .80, .03], pr: [-1.30, -.06, 0], s: [-.12, -.10, 0], c: [-.18, -.14, 0], h: [-.10, .10, 0], lh: [-.02, .10, .26], le: [.6, -.2, -.8], lw: [0, 0, .5, 1.2], rh: [.26, -.22, .12], lf: [.30, 0, -.12, -.1, 0] });
const FLICK = G({ p: [.24, .72, -.03], pr: [-.20, .30, 0], s: [.10, .22, 0], c: [.14, .20, 0], h: [-.14, .02, 0], lh: [.56, .10, -.02], le: [-.1, .2, -1], lw: [-.5, 0, 1.2, 0], rh: [-.40, -.04, .30], re: [-.9, .4, .5], rw: [0, 0, .4, .8], lf: [.58, 0, -.12, -.1, 0], rf: [-.50, .02, .17, -.9, .7] });
// A held beam: both hands at the hip, then both thrust out from a wide, sunken stance that the beam drives backwards.
const BWIND = G({ p: [-.14, .72, .05], pr: [-1.15, -.05, 0], s: [-.04, -.10, 0], c: [-.08, -.14, 0], h: [-.14, .10, 0], lh: [.00, -.36, .30], le: [-.4, -.5, -.8], lw: [0, 0, .5, .6], rh: [-.16, -.34, .22], re: [-.9, 0, .5], lf: [.50, 0, -.20, -.15, 0], rf: [-.54, 0, .24, -1.2, .2] });
const BPUSH = G({ p: [.08, .66, 0], pr: [-.55, .26, 0], s: [.04, .14, 0], c: [.06, .12, 0], h: [-.16, 0, 0], lh: [.54, -.02, .16], le: [-.1, -.6, -.9], lw: [-1.1, 0, 1.3, .1], rh: [.48, -.10, -.14], re: [-.1, -.6, .9], rw: [1.1, 0, 1.2, .1], lf: [.58, 0, -.20, -.15, 0], rf: [-.60, 0, .24, -1.1, .2] });
const BKICK = from(BPUSH, { p: [-.12, .68, 0], pr: [-.60, -.06, 0], s: [-.10, .02, 0], c: [-.16, 0, 0], h: [-.24, .10, 0], lh: [.44, .06, .18], rh: [.38, -.02, -.12] });

// The heavy throw: weight back over the right leg, hips turn first, then the shoulders, then the arm.
const TREADY = G({ p: [-.04, .82, .02], pr: [-.92, .02, 0], s: [-.04, .04, 0], c: [-.05, .06, 0], h: [-.38, .08, 0], rh: [.28, -.14, .04], re: [-.3, -.6, .8], rw: [-.5, 0, .9, .3], lh: [.44, .02, .02], lw: [-.4, 0, .9, .2] });
const TWIND = G({ p: [-.17, .775, .05], pr: [-1.32, -.04, -.05], s: [-.18, -.04, -.03], c: [-.30, .02, 0], h: [-.26, .08, 0], rh: [-.22, -.12, .26], re: [-.8, -.1, .6], rw: [-.7, 0, .7, .25], lh: [.50, .08, .04], le: [-.1, -.6, -.7], lw: [-.6, 0, 1.0, .15], lf: [.36, .03, -.12, -.05, -.25], gun: -.05 });
const THIP = from(TWIND, { p: [.08, .77, 0], pr: [-.45, .12, 0], s: [-.02, .06, 0], c: [-.18, .08, 0], rh: [-.10, -.04, .24], re: [-.5, -.5, .7], lh: [.30, -.10, -.06], lf: [.50, 0, -.13, -.05, 0], rf: [-.36, 0, .17, -.8, .3] });
const TLET = G({ p: [.20, .745, -.03], pr: [.02, .22, 0], s: [.18, .16, 0], c: [.30, .10, 0], h: [-.04, .04, 0], rh: [.56, .05, -.10], re: [0, -.9, .4], rw: [-.35, 0, 1.3, 0], lh: [-.02, -.30, -.10], le: [-.95, -.05, -.4], lw: [0, 0, .2, 1.1], lf: [.50, 0, -.13, -.05, 0], rf: [-.44, 0, .15, -.55, .55], gun: -.05 });
const TFOL = from(TLET, { p: [.23, .735, -.03], pr: [.10, .27, 0], s: [.20, .19, 0], c: [.34, .12, 0], rh: [.54, -.04, -.17], rw: [.05, 0, 1.45, .15] });
// `time` of a throw is the whole flight, hand to target; the orb leaves the hand after this share of it (as in fx-capture.js).
const LEAVES = .42, RELEASE = .30;
const throwClip = r => { const k = r / RELEASE; return clip([[0, TREADY], [.05 * k, TREADY, 'o'], [.17 * k, TWIND, 's'], [.225 * k, TWIND, 'l'], [.268 * k, THIP, 'i'], [r, TLET, 'o'], [r + .09, TFOL, 'o'], [r + .30, TFOL, 'l'], [r + .62, GUARD, 's']], { blend: .09, free: r + .2 }); };

const HIT = G({ p: [-.50, .80, .04], pr: [-1.0, -.36, -.06], s: [.02, -.22, -.06], c: [.05, -.16, -.08], h: [-.55, -.42, -.14], lh: [.42, .16, -.22], le: [-.2, -.4, -.9], lw: [.3, 0, .2, .15], rh: [.24, .12, .36], re: [-.4, -.4, .85], rw: [.3, 0, .1, .3], lf: [.06, .13, -.12, -.12, -.55], rf: [-.80, 0, .20, -1.05, .15] });
const FOLD = G({ p: [-.38, .68, .03], pr: [-.86, .24, 0], s: [.06, .32, 0], c: [.10, .28, 0], h: [-.35, .36, 0], lh: [.32, -.28, .04], rh: [.24, -.30, -.06], lf: [.16, 0, -.12, -.15, 0], rf: [-.62, 0, .20, -1.1, .15] });

const WUP = G({ p: [-.02, .885, .02], pr: [-1.15, -.02, 0], s: [-.05, -.05, 0], c: [-.05, -.08, 0], h: [.10, -.12, .04], lf: [.20, 0, -.12, -.75, 0], rf: [-.20, 0, .16, -1.45, 0], rh: [.20, .08, .24], re: [-.3, -1, .5], rw: [0, 0, .1, 1.45], lh: [.20, -.36, .02], le: [.9, -.1, -.3], lw: [0, 0, .4, 1.3], gun: -.05 });
const WDOWN = from(WUP, { p: [0, .84, 0], s: [.05, .16, 0], c: [.02, .14, 0], h: [-.4, .2, 0], rh: [.20, -.10, .06], re: [-.4, -.7, .6] });
const KNEEL = pose(GUARD, { p: [-.04, .52, 0], pr: [-.55, .10, 0], lf: [.30, 0, -.12, -.12, 0], rf: [-.36, .02, .14, -.4, 1.1], s: [.05, .30, .04], c: [.05, .32, .05], h: [-.35, .75, .06], lh: [.18, -.42, -.02], le: [-.6, -.4, -.6], lw: [.1, 0, 0, .5], rh: [.04, -.50, .08], re: [-.8, -.2, .5], rw: [.2, 0, 0, .5], gun: -.1 });
const SLUMP = from(KNEEL, { p: [.02, .47, 0], pr: [-.55, .24, .05], s: [.05, .46, .06], c: [.05, .48, .06], h: [-.30, 1.15, .1], lh: [.10, -.52, -.02], rh: [.10, -.53, .02] });

const CLIPS = {
  idle: clip([[0, GUARD]], { hold: true, blend: .2 }),
  dashF: clip([[0, pushF], [.05, pushF, 'o'], [.17, flyF, 's'], [.30, landF, 's'], [.56, GUARD, 's']], { blend: .06 }),
  dashB: clip([[0, pushB], [.05, pushB, 'o'], [.17, flyB, 's'], [.30, landB, 's'], [.56, GUARD, 's']], { blend: .06 }),
  dashR: slide(1), dashL: slide(-1),
  roll: clip([[0, TUCK], [.28, TUCK, 'l'], [.38, landF, 'o'], [.60, GUARD, 's']], { blend: .08 }),
  shoot: clip([[0, AIM]], { hold: true, blend: .045 }),
  cast: clip([[0, CWIND], [.09, CWIND, 'o'], [.16, CPUSH, 'o'], [.42, CHOLD, 's'], [.70, GUARD, 's']], { blend: .07, free: .3 }),
  flick: clip([[0, FWIND], [.05, FWIND, 'o'], [.10, FLICK, 'i'], [.30, FLICK, 'l'], [.58, GUARD, 's']], { blend: .05, free: .24 }),
  beam: clip([[0, BWIND], [.06, BWIND, 'o'], [.12, BPUSH, 'o'], [.24, BKICK, 'o'], [.40, from(BKICK, { p: [-.15, .67, 0] }), 's'], [.52, BPUSH, 's'], [.82, GUARD, 's']], { blend: .06, free: .45 }),
  windup: clip([[0, TREADY], [.18, TWIND, 's']], { hold: true, blend: .1 }),
  hurt: clip([[0, HIT], [.11, HIT, 'o'], [.28, FOLD, 's'], [.64, GUARD, 's']], { blend: .045, free: .2 }),
  win: clip([[0, WDOWN], [.14, WDOWN, 's'], [.36, WUP, 'b'], [1, WUP]], { hold: true, blend: .16 }),
  defeat: clip([[0, HIT], [.10, HIT, 'o'], [.40, KNEEL, 'i'], [.52, from(KNEEL, { p: [-.04, .54, 0] }), 'o'], [.95, SLUMP, 's']], { hold: true, blend: .08 })
};

// ---------- Flavour of each frame. `add` shifts every pose; `clips` replaces whole actions.
const RUN = G({ p: [.14, .74, 0], pr: [-.40, .44, .02], s: [0, .24, 0], c: [-.04, .18, 0], h: [-.14, .10, 0], lh: [-.26, -.34, -.16], le: [-.8, -.1, -.6], lw: [0, 0, .2, 1.2], rh: [-.32, -.30, .20], re: [-.8, 0, .6], rw: [0, 0, 0, 1.2] });
const strike = (wind, hit, rest, end = .72) => clip([[0, wind], [.10, wind, 'o'], [.17, hit, 'o'], [.34, rest, 'o'], [end, GUARD, 's']], { blend: .07, free: .3 });
const SLASH = strike(
  G({ p: [-.06, .77, .02], pr: [-.55, .08, 0], s: [.22, .10, 0], c: [.30, .10, 0], h: [-.24, .06, 0], lh: [.10, -.02, .34], le: [.35, .1, -.9], lw: [0, 0, .5, 1.4], rh: [.10, -.30, .14] }),
  G({ p: [.20, .73, -.02], pr: [-.95, .20, 0], s: [-.10, .12, 0], c: [-.12, .08, 0], h: [-.20, .04, 0], lh: [.53, .02, -.04], le: [-.2, .3, -.9], lw: [0, 0, 1.2, 1.4], rh: [-.16, -.30, .22], re: [-.9, 0, .5], lf: [.56, 0, -.12, -.15, 0], rf: [-.46, 0, .17, -1, .4] }),
  G({ p: [.18, .74, -.02], pr: [-1.15, .16, 0], s: [-.20, .10, 0], c: [-.26, .06, 0], h: [-.18, .04, 0], lh: [.24, .10, -.46], le: [-.6, .2, -.8], lw: [0, 0, 1.3, 1.4], rh: [-.14, -.32, .20], re: [-.9, 0, .5], lf: [.56, 0, -.12, -.15, 0], rf: [-.46, 0, .17, -1, .4] }));
const CLAW = strike(
  G({ p: [-.12, .84, .02], pr: [-1.05, -.14, 0], s: [-.10, -.14, 0], c: [-.16, -.12, 0], h: [-.28, -.06, 0], lh: [.04, .40, -.10], le: [.1, .3, -1], lw: [-.6, 0, .9, .5], rh: [.18, .10, .30], re: [-.3, -.4, .9], rw: [-.4, 0, .5, .4], lf: [.36, .08, -.12, -.2, -.3] }),
  G({ p: [.18, .70, 0], pr: [-.55, .34, 0], s: [.14, .26, 0], c: [.18, .22, 0], h: [-.18, .02, 0], lh: [.50, -.16, .08], le: [-.2, .5, -.8], lw: [.4, 0, 1.2, .5], rh: [.22, -.20, .16], rw: [-.2, 0, .5, .4], lf: [.54, 0, -.12, -.15, 0], rf: [-.46, 0, .17, -1, .4] }),
  G({ p: [.18, .69, 0], pr: [-.40, .36, 0], s: [.20, .28, 0], c: [.24, .24, 0], h: [-.16, .04, 0], lh: [.26, -.44, .24], le: [-.3, .2, -.9], lw: [.5, 0, 1.2, .7], rh: [.18, -.26, .14], rw: [-.2, 0, .5, .4], lf: [.54, 0, -.12, -.15, 0], rf: [-.46, 0, .17, -1, .4] }));
const RAM = strike(
  G({ p: [-.14, .84, .06], pr: [-.95, -.10, .10], s: [-.02, -.06, 0], c: [0, -.04, 0], h: [-.3, .06, 0], lh: [.14, .02, -.06], le: [-.3, -.4, -.9], lw: [0, 0, .4, 1.4], rh: [.12, .0, .06], re: [-.4, -.4, .9], lf: [.36, .24, -.12, -.2, -.3] }),
  G({ p: [.16, .69, 0], pr: [-.45, .20, 0], s: [.06, .14, 0], c: [.10, .10, 0], h: [-.16, .06, 0], lh: [.47, .0, .12], le: [-.1, -.1, -1], lw: [0, 0, 1.2, 1.4], rh: [.44, -.02, -.08], re: [-.1, -.2, 1], rw: [0, 0, 1.0, 1.4], lf: [.50, 0, -.14, -.15, 0], rf: [-.44, 0, .18, -1, .2] }),
  G({ p: [.14, .71, 0], pr: [-.48, .18, 0], s: [.06, .13, 0], c: [.10, .10, 0], h: [-.18, .06, 0], lh: [.43, -.03, .10], le: [-.1, -.1, -1], lw: [0, 0, 1.2, 1.4], rh: [.40, -.05, -.06], re: [-.1, -.2, 1], rw: [0, 0, 1.0, 1.4], lf: [.50, 0, -.14, -.15, 0], rf: [-.44, 0, .18, -1, .2] }), .8);
const BLOOM = strike(
  G({ p: [-.05, .76, 0], pr: [-.80, .16, 0], s: [0, .18, 0], c: [.02, .16, 0], h: [-.3, .22, 0], lh: [.20, -.24, .16], le: [-.4, -.5, -.8], lw: [.4, 0, .4, .7], rh: [.18, -.24, -.12], re: [-.4, -.5, .8], rw: [.4, 0, .4, .8] }),
  G({ p: [.10, .90, 0], pr: [-.85, -.10, 0], s: [0, -.12, 0], c: [0, -.12, 0], h: [-.2, -.08, 0], lh: [.46, .22, -.18], le: [-.3, -.5, -.8], lw: [-.8, 0, 1.3, .05], rh: [.26, .26, .40], re: [-.4, -.6, .7], rw: [-.7, 0, 1.0, .1] }),
  G({ p: [.08, .88, 0], pr: [-.85, -.06, 0], s: [0, -.10, 0], c: [0, -.10, 0], h: [-.2, -.06, 0], lh: [.46, .16, -.16], le: [-.3, -.5, -.8], lw: [-.7, 0, 1.3, .1], rh: [.26, .18, .38], re: [-.4, -.6, .7], rw: [-.6, 0, 1.0, .15] }));
const STYLE = {
  runner: {},
  voltpup: { rate: 1.5, bob: .014, lunge: .16, add: { p: [0, -.035, 0], pr: [0, .05, 0], s: [0, .05, 0], c: [0, .05, 0], h: [0, -.02, 0] }, tail: { base: .62, curl: .20, wag: .30, speed: 7, ripple: .7 } },
  cyberdrake: { rate: .8, lunge: .08, sway: 1.7, add: { p: [-.06, -.08, 0], pr: [0, .16, 0], s: [0, .26, 0], c: [0, .26, 0], h: [0, -.06, 0], lh: [.0, -.08, -.04], rh: [.03, -.06, .06] }, tail: { base: -.42, curl: .20, wag: .13, speed: 1.7, ripple: .8 }, wing: { open: .05, flap: .10, speed: 1.6 }, clips: { cast: CLAW } },
  bladestrider: { rate: 1, lunge: .06, add: { p: [0, -.02, 0], lf: [.05, 0, 0, 0, 0], rf: [-.04, 0, 0, 0, 0] }, scarf: { base: .06, curl: -.02, wag: .20, speed: 4.6, ripple: 1.2 }, clips: { cast: SLASH, dashF: clip([[0, pushF], [.05, pushF, 'o'], [.15, RUN, 's'], [.30, landF, 's'], [.56, GUARD, 's']], { blend: .06 }) } },
  aegisshell: { rate: .62, sway: 2, stomp: .075, add: { p: [0, .02, 0], pr: [.12, .04, 0], s: [0, .12, 0], c: [0, .12, 0], h: [0, 0, 0], lf: [-.06, 0, -.08, 0, 0], rf: [.05, 0, .08, 0, 0], lh: [0, -.12, -.10], rh: [.05, -.08, .16] }, tail: { base: -.5, curl: .05, wag: .06, speed: 1.2, ripple: .5 }, clips: { cast: RAM } },
  aerowisp: { rate: .9, hover: .16, lunge: .10, add: { p: [0, .06, 0], s: [0, -.03, 0], c: [0, -.03, 0], h: [0, -.02, 0], lh: [0, -.06, -.12], rh: [.02, -.06, .10], lw: [-.1, 0, .3, -.25], rw: [-.3, 0, .4, -.9] }, tail: { base: -.72, curl: .10, wag: .16, speed: 2.3, ripple: .9 }, wing: { open: 0, flap: .20, speed: 5.2 }, clips: { cast: BLOOM } }
};
function sample(c, t, out, lo, hi) {
  const K = c.keys;
  for (let i = lo; i < hi; i++) {
    const u = t - LAG[i] * (c.hold && K.length == 1 ? 0 : 1); let j = 0; while (j < K.length - 1 && u >= K[j + 1][0]) j++;
    const a = K[j], b = K[j + 1];
    out[i] = !b || u <= a[0] ? a[1][i] : a[1][i] + (b[1][i] - a[1][i]) * E[b[2] || 's']((u - a[0]) / (b[0] - a[0]));
  }
}

// ---------- Mathematics without garbage
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), Q = () => new THREE.Quaternion();
const X = V(1), Y = V(0, 1), Z = V(0, 0, 1), eu = new THREE.Euler(0, 0, 0, 'YZX'), m4 = new THREE.Matrix4();
const t1 = V(), t2 = V(), t3 = V(), t4 = V(), t5 = V(), q1 = Q(), q2 = Q();
const ypr = (q, y, p, r) => q.setFromEuler(eu.set(r, y, -p, 'YZX'));
/** Two bones from `a` towards `b`; the middle joint swings to `pole`. `flip` -1 when it bends backwards. */
function reach(a, b, pole, l1, l2, flip, qa, qb, mid) {
  const d = t1.subVectors(b, a); let L = d.length() || 1e-4; const max = (l1 + l2) * .9985; d.multiplyScalar(1 / L); L = Math.min(max, Math.max(Math.abs(l1 - l2) + .02, L));
  const n = t2.copy(pole).addScaledVector(d, -pole.dot(d)); if (n.lengthSq() < 1e-6) n.set(0, 1, 0).addScaledVector(d, -d.y); n.normalize();
  const c = (l1 * l1 + L * L - l2 * l2) / (2 * l1 * L), s = Math.sqrt(Math.max(0, 1 - c * c));
  mid.copy(a).addScaledVector(d, c * l1).addScaledVector(n, s * l1);
  const front = t3.copy(n).multiplyScalar(flip);
  const turn = (from, to, q) => { const y = t4.subVectors(from, to).normalize(), x = t5.copy(front).addScaledVector(y, -front.dot(y)).normalize(); m4.makeBasis(x, y, t2.crossVectors(x, y)); q.setFromRotationMatrix(m4); };
  d.multiplyScalar(L).add(a); // where the end really lands
  turn(a, mid, qa); turn(mid, d, qb);
}
const spring = (s, target, w, z, dt) => { const n = Math.max(1, Math.ceil(dt / .012)), h = dt / n; for (let i = 0; i < n; i++) { s.v += (-w * w * (s.x - target) - 2 * z * w * s.v) * h; s.x += s.v * h; } return s.x; };

/** Drives a flat list of bones, all in the unit's own space. */
export function createMover(bones, calm, { rest, len, frame = 'runner' }) {
  const LEN = len, REST = rest, style = STYLE[frame], CL = { ...CLIPS, ...style.clips }, legs = (len.thigh + len.shin) / .875, arms = (len.uarm + len.farm) / .555, stout = rest[side('thigh', 1)][2] / .095;
  // Poses are written for the base body; these carry them over to this one.
  const fit = new Float32Array(N).fill(1), add = pose(new Float32Array(N), style.add), P = new Float32Array(N); fit[1] = rest[B.pelvis][1]; for (const f of ['lf', 'rf']) { fit[AT[f]] = legs; fit[AT[f] + 2] = Math.max(1, stout); } for (const h of ['lh', 'rh']) fit.fill(arms, AT[h], AT[h] + 3);
  const out = Float32Array.from(GUARD), raw = new Float32Array(N), off = new Float32Array(N), base = Float32Array.from(GUARD);
  const low = { name: 'idle', clip: CLIPS.idle, t: 0, age: 1, fade: .1 }, up = { ...low };
  const feet = [1, -1].map(s => ({ s, x: 0, y: 0, z: 0, yaw: 0, pitch: 0, fx: 0, fz: 0, fy: 0, fyaw: 0, moving: false }));
  const pos = V(), start = V(), goal = V(), vel = V(), prev = V(); // the body on the board, in facing space
  const step = { t: 9, time: .24, roll: false, ux: 1, uz: 0, lead: 0 }, spin = { angle: 0, x: 0, z: -1 }, trail = { x: 0, v: 0 }, flare = { x: 0, v: 0 };
  const lean = { x: { x: 0, v: 0 }, z: { x: 0, v: 0 } }, kick = { x: 0, v: 0 }, jolt = { x: 0, v: 0 }, sag = { x: 0, v: 0 }, shove = { x: 0, v: 0 }, heave = { x: 0, v: 0 };
  let clock = 0, shotAge = 9, hurtAge = 9, ready = false, limp = 0, float = 1, brace = 0, held = 0, pend = 0, pendAt = 0;
  const layer = (L, name, c = CL[name], t = 0, fade = c.blend) => {
    const lo = L == low ? 0 : LOW, hi = L == low ? LOW : N;
    sample(c, t, raw, lo, hi); for (let i = lo; i < hi; i++) off[i] = out[i] - (name == 'idle' ? base[i] : raw[i]);
    L.name = name; L.clip = c; L.t = t; L.age = 0; L.fade = Math.max(.03, fade);
  };
  const busy = L => L.name != 'idle' && !L.name.startsWith('dash') && L.name != 'roll';
  const stepping = () => step.t < .3;
  const both = (name, c, fade) => { layer(up, name, c, 0, fade); layer(low, name, c, 0, fade); };

  function act(name, o = {}) {
    if (up.name == 'defeat' || (up.name == 'win' && name != 'defeat')) return;
    if (name == 'shoot') {
      const big = o.level || 0; shotAge = -.10 * big; if (big) { pend = big; pendAt = up.name == 'shoot' ? 0 : .075; } else { kick.v += 58; shove.v += .9; heave.v -= 2.6; }
      if (up.name == 'shoot') return;
      if ((up.name == 'hurt' && up.t < .27) || (up.name == 'throw' && up.t < up.clip.free) || (up.name == 'cast' && up.t < up.clip.free)) return;
      layer(up, 'shoot'); if (!stepping()) layer(low, 'shoot');
    } else if (name == 'cast') {
      if (up.name == 'throw' && up.t < up.clip.free) return;
      // a dart is flicked, a beam is braced against; everything else is pushed out by the frame's own cast
      const n = o.card == 'dart' ? 'flick' : o.card == 'lamp' || o.card == 'hexburst' ? 'beam' : 'cast'; shotAge = 9; layer(up, n); if (!stepping()) layer(low, n);
      if (n == 'beam') { pend = .7; pendAt = .13; }
    }
    else if (name == 'throw' || name == 'attack') {
      const wound = up.name == 'windup', c = throwClip(name == 'attack' ? (wound ? .1 : .22) : Math.max(.12, Math.min(.6, o.time ? o.time * LEAVES - .02 : RELEASE)));
      both('throw', c); if (wound) up.t = low.t = c.keys[3][0];
    } else if (name == 'windup') both('windup');
    else if (name == 'hurt') {
      jolt.v -= 10; hurtAge = 0;
      if (up.name == 'throw' && up.t < up.clip.free) return;
      if (up.name == 'hurt' && up.t < .14) return;
      layer(up, 'hurt'); if (!stepping()) layer(low, 'hurt');
    } else if (name == 'win' || name == 'defeat') both(name);
  }
  /** The rules moved the unit: travel to (x, z) in facing space. */
  function go(x, z, roll) {
    const dx = x - pos.x, dz = z - pos.z, d = Math.hypot(dx, dz) || 1;
    start.copy(pos); goal.set(x, 0, z); step.t = 0; step.roll = roll && !calm; step.time = step.roll ? .30 : .235; step.ux = dx / d; step.uz = dz / d;
    const name = step.roll ? 'roll' : Math.abs(dx) >= Math.abs(dz) ? (dx > 0 ? 'dashF' : 'dashB') : dz > 0 ? 'dashR' : 'dashL';
    // the foot on the side we are heading for goes first
    step.lead = Math.abs(dx) >= Math.abs(dz) ? (dx > 0 ? 1 : 0) : dz > 0 ? 0 : 1;
    for (const f of feet) { f.fx = f.x; f.fy = f.y; f.fz = f.z; f.fyaw = f.yaw; f.moving = !step.roll && !style.hover; }
    spin.x = step.uz; spin.z = -step.ux;
    layer(low, name); if (!busy(up) || (up.name == 'hurt' && up.t > .2) || (step.roll && up.name != 'throw')) layer(up, name);
  }
  function teleport(x, z) { pos.set(x, 0, z); goal.copy(pos); prev.copy(pos); step.t = 9; ready = true; }

  const pel = V(), hip = V(), knee = V(), ank = V(), pole = V(), sh = V(), elb = V(), tgt = V(), tmp = V();
  const qp = Q(), qs = Q(), qc = Q(), qh = Q(), qn = Q(), qf = Q(), qa = Q(), qb = Q(), qk = Q();
  const set = (i, p, q) => { const b = bones[i]; b.position.copy(p); b.quaternion.copy(q); };
  const offset = (o, child, parent, q) => o.set(REST[child][0] - REST[parent][0], REST[child][1] - REST[parent][1], REST[child][2] - REST[parent][2]).applyQuaternion(q);

  function update(dt, { broken, tired = 0, hold = 0 }) {
    clock += dt; shotAge += dt; hurtAge += dt;
    // Broken parts hang; tired fighters stoop.
    base.set(GUARD);
    if (broken[1]) { base[AT.rh] = .07; base[AT.rh + 1] = -.50; base[AT.rh + 2] = .06; base[AT.re] = -.9; base[AT.re + 1] = -.1; base[AT.rw + 3] = .5; }
    if (broken[2]) { base[AT.lh] = .10; base[AT.lh + 1] = -.50; base[AT.lh + 2] = -.05; base[AT.le] = -.9; base[AT.le + 1] = -.1; base[AT.lw + 3] = .5; }
    limp += ((broken[3] ? 1 : 0) - limp) * Math.min(1, dt * 5);

    // Travel
    step.t += dt;
    const u = Math.min(1, step.t / step.time), k = u * u * (3 - 2 * u) * .45 + (1 - (1 - u) ** 2.4) * .55;
    pos.lerpVectors(start, goal, step.t < step.time ? k : 1); if (step.t >= step.time) pos.copy(goal);
    if (dt > 0) { vel.subVectors(pos, prev).multiplyScalar(1 / dt); prev.copy(pos); }
    spin.angle = low.name == 'roll' && step.t < .34 ? E.s(Math.min(1, step.t / .33)) * Math.PI * 2 : 0;

    // Layers
    for (const L of [low, up]) {
      L.t += dt; L.age += dt; const lo = L == low ? 0 : LOW, hi = L == low ? LOW : N;
      if (L.name == 'shoot' && shotAge > .42) { layer(L, 'idle', CLIPS.idle, 0, .26); }
      else if (L.t > L.clip.end + .06 && !L.clip.hold) {
        if (L == low && busy(up) && !['hurt'].includes(up.name)) layer(low, up.name, up.clip, up.t, .14); else layer(L, 'idle', CLIPS.idle, 0, .12);
      }
      if (L == low && (L.name.startsWith('dash') || L.name == 'roll') && step.t > .34 && busy(up) && up.name != 'hurt') layer(low, up.name, up.clip, up.t, .16);
      if (L.name == 'idle') for (let i = lo; i < hi; i++) raw[i] = base[i]; else sample(L.clip, L.t, raw, lo, hi);
      const f = Math.max(0, 1 - L.age / (L.fade * 2)), w = f * f * (3 - 2 * f);
      for (let i = lo; i < hi; i++) out[i] = raw[i] + off[i] * w;
    }

    // Living extras on top: breath, sway, weight, recoil, momentum
    const quiet = (calm ? .5 : 1) * (up.name == 'defeat' ? .25 : 1), rate = (2.1 + tired * 1.6) * (style.rate || 1), slow = style.sway || 1, br = Math.sin(clock * rate), br2 = Math.sin(clock * rate - .7), sway = Math.sin(clock * 1.07), lx = spring(lean.x, vel.x, 15, .5, dt), lz = spring(lean.z, vel.z, 15, .5, dt);
    const push = spring(kick, 0, 26, .42, dt), blow = spring(jolt, 0, 22, .4, dt), dip = limp * (.03 + .015 * Math.sin(clock * 2.1));
    // Charging sits over standing and stepping alike; anything else the arms do takes it away
    held = hold; const able = up.name == 'idle' || up.name.startsWith('dash') || (up.name == 'shoot' && shotAge > .12), want = hold > .04 && able ? .55 + .45 * hold : 0;
    brace += (want - brace) * Math.min(1, dt * (want > brace ? 11 : 26)); const by = broken[1] ? brace * .3 : brace, shiver = calm ? 0 : brace * hold * hold * .006;
    for (let i = 0; i < N; i++) { const v = i >= LOW ? out[i] + (BRACE[i] - out[i]) * by : out[i]; P[i] = v * fit[i] + add[i]; }
    if (pend && (pendAt -= dt) <= 0) { kick.v += 26 + 26 * pend; shove.v += 2.3 * pend; heave.v -= 3.4 * pend; pend = 0; } // a charged shot throws the whole body back
    const back = spring(shove, 0, 15, .62, dt), lift = spring(heave, 0, 17, .5, dt);
    P[0] -= back + brace * .03; P[1] -= brace * .055; P[4] += brace * .05 + lift * .6; P[AT.s + 1] += lift; P[AT.rh] += Math.sin(clock * 71) * shiver; P[AT.rh + 1] += Math.sin(clock * 83) * shiver; P[AT.lh + 1] += Math.sin(clock * 77 + 1) * shiver;
    const moving = step.t < .5 && low.name != 'roll', surge = moving ? Math.sin(Math.min(1, step.t / .30) * Math.PI) : 0;
    P[4] += (style.lunge || 0) * surge * (step.ux > -.5 ? 1 : -.6); P[1] -= (style.lunge || 0) * .35 * surge;
    if (style.stomp && moving && step.t > .15) P[1] -= style.stomp * Math.sin(Math.min(1, (step.t - .15) / .30) * Math.PI);
    if (style.bob && low.name == 'idle') P[1] += Math.abs(Math.sin(clock * 5.4)) * style.bob * quiet;
    float += ((up.name == 'defeat' ? 0 : 1) - float) * Math.min(1, dt * 5);
    if (style.hover) { // weightless: legs trail below, one knee drawn up
      const hov = float * (low.name == 'roll' ? .4 : 1), y = style.hover * hov + Math.sin(clock * 2.3) * .030 * quiet * hov, dang = [[-.13, .02, .06, -.9, 1.0], [-.02, .20, -.06, -.5, .85]];
      P[1] += y; [AT.rf, AT.lf].forEach((o, i) => { for (let k = 0; k < 5; k++) P[o + k] += (dang[i][k] + (k == 1 ? y : k == 0 ? -(vel.x - lx) * .02 - vel.x * .03 : 0) - P[o + k]) * .88 * hov; });
    }
    // on its toes: weight rocking between the feet, hips springing, lead hand circling
    if (up.name == 'idle' && low.name == 'idle' && !style.hover) { const q = 2.2 * quiet * (1 - tired * .7), a = clock * 5.2 * (style.rate || 1); P[0] += Math.sin(a * .5) * .034 * q; P[1] += (Math.abs(Math.sin(a * .5)) - .6) * .036 * q; P[4] += Math.sin(a * .5 + .8) * .06 * q; P[AT.s + 1] += Math.sin(a * .5 - .4) * .05 * q; P[AT.lh] += Math.sin(a) * .030 * q; P[AT.lh + 1] += Math.cos(a) * .030 * q; P[AT.rh] -= Math.sin(a) * .018 * q; P[AT.rh + 1] -= Math.cos(a - .6) * .024 * q; }
    const px = P[0] + sway * .012 * quiet * slow + blow * .08 - push * .012, py = P[1] + br * .0065 * quiet - tired * .03 - dip, pz = P[2] + Math.sin(clock * .83 + 1) * .008 * quiet * slow;
    const dx = Math.max(-.16, Math.min(.16, (vel.x - lx) * .02)), dz = Math.max(-.16, Math.min(.16, (vel.z - lz) * .02)); // drag of the loose parts
    ypr(qp, P[3] + sway * .02 * quiet, P[4] + tired * .06, P[5] + limp * .06 + (style.stomp ? sway * .03 * quiet : 0));
    ypr(q1, P[AT.s] - push * .09, P[AT.s + 1] - br * .012 * quiet - dx * .5 + tired * .10 + blow * .2, P[AT.s + 2] - dz * .5); qs.multiplyQuaternions(qp, q1);
    ypr(q1, P[AT.c] - push * .15, P[AT.c + 1] - br2 * .02 * quiet - dx * .5 - push * .05 + blow * .2, P[AT.c + 2] - dz * .4); qc.multiplyQuaternions(qs, q1);
    ypr(qh, P[AT.h] + Math.sin(clock * .61) * .05 * quiet, P[AT.h + 1] - br2 * .012 + dx * .5 + tired * .1 - blow * .35, P[AT.h + 2] + dz * .3); qn.slerpQuaternions(qc, qh, .45);

    // Feet: planted on the board while the body leaves them behind, then swung to the new stance
    const c = pos;
    for (const f of feet) {
      const o = f.s > 0 ? AT.rf : AT.lf, tx = c.x + P[o], tz = c.z + P[o + 2];
      if (f.moving) {
        const first = (f.s > 0 ? 0 : 1) == step.lead, a = first ? .0 : .085, len = first ? .21 : .215, w = Math.max(0, Math.min(1, (step.t - a) / len)), e = E.s(w);
        // aim for where the body will be, so the foot lands before the weight does
        const ax = goal.x + P[o], az = goal.z + P[o + 2];
        f.x = f.fx + (ax - f.fx) * e; f.z = f.fz + (az - f.fz) * e; f.y = f.fy * (1 - e) + P[o + 1] * e + Math.sin(w * Math.PI) * (first ? .13 : .17); f.yaw = f.fyaw + (P[o + 3] - f.fyaw) * e;
        const back = step.ux < -.5 ? -1 : 1; f.pitch = P[o + 4] + (w < .5 ? Math.sin(w * Math.PI) * (first ? .5 : .95) : Math.cos((w - .5) * Math.PI) * (first ? .5 : .95) - Math.sin((w - .5) * 2 * Math.PI) * .45 * back);
        if (w >= 1 && step.t > step.time) f.moving = false;
      } else { f.x = tx; f.y = P[o + 1]; f.z = tz; f.yaw = P[o + 3]; f.pitch = P[o + 4]; }
    }

    pel.set(px, py, pz);
    // Never let the hips outrun both feet: they drop instead
    set(B.pelvis, pel, qp); tmp.copy(pel).add(offset(t1, B.spine, B.pelvis, qp)); set(B.spine, tmp, qs);
    tmp.add(offset(t1, B.chest, B.spine, qs)); set(B.chest, tmp, qc); const chest = bones[B.chest].position;
    tmp.copy(chest).add(offset(t1, B.neck, B.chest, qc)); set(B.neck, tmp, qn); tmp.add(offset(t1, B.head, B.neck, qn)); set(B.head, tmp, qh);

    // Tails, scarves and wings: each link repeats the one before it a little later
    const act = up.name == 'beam' || up.name == 'flick' || up.name == 'cast' || up.name == 'throw' || up.name == 'win' ? 1 : 0; spring(flare, act + Math.min(1, surge) * .5, 13, .45, dt); spring(trail, vel.x, 8, .4, dt);
    const chain = (first, n, st, parent, qBase, yaw0) => {
      const w = st.wag * quiet, pull = Math.max(-.5, Math.min(.5, trail.x * .10)), side = Math.max(-.6, Math.min(.6, -lz * .10));
      ypr(q1, yaw0 + Math.sin(clock * st.speed) * w + side, st.base * (1 - Math.abs(pull)) + pull * .1 + Math.sin(clock * st.speed * .7 + 1) * w * .35, 0); qk.copy(q1);
      tmp.copy(bones[parent].position).add(offset(t1, first, parent, qBase)); set(first, tmp, qk);
      for (let i = 1; i < n; i++) { ypr(q1, Math.sin(clock * st.speed - i * st.ripple) * w + side * .3, st.curl * (1 - Math.abs(pull)) + Math.sin(clock * st.speed * .7 + 1 - i * st.ripple) * w * .5, 0); offset(t1, first + i, first + i - 1, qk); tmp.add(t1); qk.multiply(q1); set(first + i, tmp, qk); }
    };
    if (style.tail) chain(B.tail0, 5, style.tail, B.pelvis, qp, P[3] * .35);
    if (style.scarf) chain(B.scarf0, 4, style.scarf, B.chest, qc, -.12);
    if (style.wing) for (const s of [1, -1]) { const g = style.wing, beat = Math.sin(clock * g.speed) * g.flap * quiet * (1 + flare.x); ypr(q1, (g.open + beat + flare.x * .34) * -s, -flare.x * .12 - beat * .3, (beat * .6 + flare.x * .22) * s); const w = s > 0 ? B.wingR : B.wingL; tmp.copy(chest).add(offset(t1, w, B.chest, qc)); set(w, tmp, qk.multiplyQuaternions(qc, q1)); }

    for (const f of feet) {
      const s = f.s, th = side('thigh', s), si = side('shin', s), fo = side('foot', s), to = side('toe', s);
      hip.copy(pel).add(offset(t1, th, B.pelvis, qp));
      let pitch = f.pitch;
      const place = () => { const px = pitch > 0 ? LEN.ball : -LEN.ball * .67; q1.setFromAxisAngle(Y, f.yaw); qf.setFromAxisAngle(Z, -pitch); ank.set(-px, LEN.ankle, 0).applyQuaternion(qf); ank.x += px; ank.applyQuaternion(q1); ank.x += f.x - c.x; ank.y += f.y; ank.z += f.z - c.z; };
      place(); const max = (LEN.thigh + LEN.shin) * .995; let d = ank.distanceTo(hip);
      if (d > max) { pitch += Math.min(.9, (d - max) * 5); place(); d = ank.distanceTo(hip); if (d > max) ank.sub(hip).multiplyScalar(max / d).add(hip); }
      pole.set(Math.cos(f.yaw), .15, -Math.sin(f.yaw)); t1.set(1, 0, .25 * s).applyQuaternion(qp); pole.addScaledVector(t1, .8);
      reach(hip, ank, pole, LEN.thigh, LEN.shin, 1, qa, qb, knee); set(th, hip, qa); set(si, knee, qb); tmp.copy(knee).add(offset(t1, fo, si, qb));
      qf.multiplyQuaternions(q1.setFromAxisAngle(Y, f.yaw), q2.setFromAxisAngle(Z, -pitch)); set(fo, tmp, qf);
      tmp.add(offset(t1, to, fo, qf)); qk.multiplyQuaternions(q1, q2.setFromAxisAngle(Z, -(pitch > 0 ? pitch * .25 : pitch))); set(to, tmp, qk);
    }

    for (const s of [1, -1]) {
      const R = s > 0, h = R ? AT.rh : AT.lh, e = R ? AT.re : AT.le, w = R ? AT.rw : AT.lw, cl = side('clav', s), ua = side('uarm', s), fa = side('farm', s), ha = side('hand', s);
      tgt.set(P[h] - dx * .7, P[h + 1] + br2 * .006 * quiet, P[h + 2] - dz * .7);
      if (R) tgt.x -= push * .075, tgt.y += push * .03;
      // The collarbone follows the hand up and forward
      t1.copy(tgt).applyQuaternion(q1.copy(qc).invert()); const lift = Math.max(-.12, Math.min(.5, (t1.y + .18) * .75)), fwd = Math.max(-.35, Math.min(.45, (t1.x - .1) * .7));
      q1.setFromAxisAngle(X, -lift * s); q2.setFromAxisAngle(Y, fwd * s); qk.copy(qc).multiply(q2).multiply(q1);
      sh.copy(chest).add(offset(t1, cl, B.chest, qc)); set(cl, sh, qk); sh.add(offset(t1, ua, cl, qk));
      tgt.add(sh); pole.set(P[e], P[e + 1], P[e + 2]);
      reach(sh, tgt, pole, LEN.uarm, LEN.farm, -1, qa, qb, elb);
      set(ua, sh, qa); set(side('pad', s), sh, q1.slerpQuaternions(qk, qa, .42));
      qb.multiply(q1.setFromAxisAngle(Y, P[w + 2] * s)); set(fa, elb, qb);
      tmp.set(0, -Math.max(-.12, P[AT.gun] - push * .05), 0).applyQuaternion(qb).add(elb); if (R) set(side('gun', s), tmp, qb); else set(side('gun', s), elb, qb);
      tmp.copy(elb).add(offset(t1, ha, fa, qb)); qf.copy(qb).multiply(q1.setFromAxisAngle(X, P[w] * s)).multiply(q2.setFromAxisAngle(Z, P[w + 1])); set(ha, tmp, qf);
      const curl = P[w + 3] + br * .03 * quiet, fi = side('fing', s), ti = side('tip', s), tb = side('thumb', s);
      sh.copy(tmp).add(offset(t1, fi, ha, qf)); qk.copy(qf).multiply(q1.setFromAxisAngle(X, curl * s)); set(fi, sh, qk); sh.add(offset(t1, ti, fi, qk)); set(ti, sh, qk.multiply(q1.setFromAxisAngle(X, curl * 1.15 * s)));
      sh.copy(tmp).add(offset(t1, tb, ha, qf)); set(tb, sh, qk.copy(qf).multiply(q1.setFromAxisAngle(X, curl * .75 * s)).multiply(q2.setFromAxisAngle(Z, curl * .25)));
    }
  }
  return { act, go, teleport, update, pos, goal, spin, step, get ready() { return ready; }, get up() { return up.name; }, get upTime() { return up.t; }, get travelling() { return step.t < step.time + .04; }, get kick() { return kick.x; }, get brace() { return brace * (.35 + .65 * held); }, get flare() { return Math.max(0, flare.x); }, stomps: !!style.stomp, get hurtAge() { return hurtAge; }, get idle() { return up.name == 'idle' && low.name == 'idle'; } };
}
