// The six Digitar frames: proportions, colours, head, and what grows out of the back. Fitted parts go on top of any of them.
// `size` stretches the bones of the base body [depth, length, width]; everything modelled on them follows.
// k.on(look) draws solid parts, k.lit(colour, kind, glow) draws light: kinds are CRYSTAL, HOLO, BLADE, BOLT, HEX.
import { loft, keyed } from './digitar-geo.js';

const CRYSTAL = 0, HOLO = 1, BLADE = 2, BOLT = 3, HEX = 4, FADE = 5;
const both = f => { f(1); f(-1); };
const row = n => Array.from({ length: n }, (_, i) => i);
const flat = (o, m = 1) => ({ o, x: [1, 0, 0], y: [0, 1, 0], z: [0, 0, m] });
/** A muzzle or beak: a tapering box from the face to the tip. radii are [up, side, down]. */
const snout = (x0, x1, y0, y1, a, b, power = 3) => { const r = keyed([[0, ...a], [.55, ...a.map((v, i) => v * .45 + b[i] * .55 + .004)], [1, ...b]]); return loft({ point: t => [x0 + (x1 - x0) * t, y0 + (y1 - y0) * t, 0], radii: t => { const [u, s, d] = r(t); return [u, s, d, s]; }, axis: 'x', power }); };
/** An angled eye on either side of the face. pts are [up, outwards]. */
const eyes = (k, a, t, pts, glow = 1.5) => both(m => { const P = g => pts.map(([u, w]) => [u * g, w * g * m]); k.on(k.D).plate(k.skull, a, .5 + t * m, P(1.35), { h: .006, b: .003, r: .004 }); k.on({ ...k.G, glow }).plate(k.skull, a, .5 + t * m, P(1), { h: .005, lift: .006, b: .002, r: .003 }); });
/** A tapering tube along the tail bones, which lie straight back in the rest pose. */
const TAIL0 = [-.105, 1.02], TAILW = .16;
const tailTube = (r0, r1, end = .8) => loft({ point: t => [TAIL0[0] + .04 - t * (end + .04), TAIL0[1], 0], radii: t => { const r = r0 + (r1 - r0) * t ** .8; return [r, r * .92, r, r * .92]; }, axis: 'x', power: 2.3 });
const bolt = (len, w) => [[-w, 0], [w * .4, len * .42], [-w * .2, len * .44], [w * .5, len], [w * .9, len * .36], [w * .3, len * .34], [w, 0]];

export { FRAMES } from './frames.js';

export const BUILD = {
  runner: {},

  voltpup: {
    suit: { main: '#b9821c', trim: '#2a5aa6', glow: '#26c6ff', under: '#17294d', soft: '#1f4c94' },
    size: { chest: [1.04, 1, 1.06], spine: [.94, 1, .94], pelvis: [.95, 1, .95], clav: [1, 1, 1.08], hand: [1.12, 1.05, 1.12], shin: [1, 1.02, 1], foot: [1.16, 1.12, 1.2], toe: [1.2, 1.1, 1.2], head: [1.08, 1.05, 1.08] },
    head(k) {
      const s = snout(.030, .200, 1.728, 1.712, [.050, .066, .034], [.030, .039, .020]), jaw = snout(.02, .178, 1.684, 1.684, [.02, .058, .034], [.014, .035, .022]);
      k.on(k.M).cover(s, 0, 1, 18, 8); k.on(k.T).cover(jaw, 0, 1, 16, 6);
      k.on(k.M).plate(s, 0, .45, [[-.02, -.07], [.02, -.07], [.013, .06], [-.013, .06]], { h: .007, r: .006 });
      k.on(k.D).lathe(k.basis([.192, 1.726, 0], [0, 1, 0], [1, 0, 0]), [[.029, -.012], [.031, .004], [.022, .018], [0, .022]], 12);
      k.on(k.S).lathe(k.basis([.17, 1.682, 0], [0, 1, 0], [1, 0, 0]), [[.030, 0], [.014, .012], [0, .014]], 10);
      eyes(k, .055, .165, [[-.014, -.036], [.006, -.042], [.027, .026], [.014, .042], [-.008, .020]]);
      k.on(k.T).plate(k.skull, .16, .5, [[-.05, -.022], [-.05, .022], [.06, .034], [.09, 0], [.06, -.034]], { h: .012, r: .01, crown: .004 });
      both(m => {
        const f = k.basis([-.028, 1.835, .058 * m], [.5, 0, -.86 * m], [-.16, 1, .26 * m]);
        k.on(k.M).slab(f, [[-.052, -.03], [.052, -.03], [.054, .055], [.006, .165], [-.052, .05]], .030, { b: .009, crown: .006 });
        k.on(k.D).slab(k.shift(f, .002, .012, -.016 * m), [[-.026, -.02], [.026, -.02], [.026, .045], [.004, .118], [-.026, .04]], .012, { b: .004 });
        k.lit('#59d4ff', BOLT, 1.3).slab(k.shift(f, .004, .02, -.024 * m), bolt(.10, .010), .004, { r: .001, b: .001 });
        k.on(k.M).slab(k.basis([-.03, 1.70, .088 * m], [-1, 0, .3 * m], [0, 1, 0]), [[-.03, .04], [.03, .05], [.085, .0], [.04, -.01], [.055, -.05], [-.02, -.04]], .014, { crown: .004 });
      });
    },
    body(k) {
      k.b.skin = k.B.chest; both(m => k.on(k.G).plate(k.torso, .085 * m, 1.395, [[-.030, .044], [.016, .044], [.0, .010], [.026, .012], [-.020, -.044], [-.004, -.004], [-.034, -.004]].map(([x, y]) => [x * m, y]), { h: .005, lift: .027, b: .002, r: .002 }));
      const t = tailTube(.036, .012, .62); k.b.skin = k.tail; k.on(k.M).cover(t, .02, 1, 14, 16);
      row(3).forEach(i => k.on(k.T).sleeve(t, .18 + i * .24, .27 + i * .24, 14, 1, .008));
      k.lit('#4fd2ff', BOLT, 1.6); k.h.skin = k.tail; [0, .7, -.7].forEach((a, i) => k.h.slab(k.basis([-.72, 1.02, 0], [0, Math.cos(a), Math.sin(a)], [-1, .5 - i * .28, a * .3]), [[-.03, -.06], [.034, -.02], [.055, .09], [.018, .08], [.02, .23], [-.022, .10], [-.05, .12]].map(p => p.map(v => v * (i ? .72 : 1))), .010, { crown: .010 }));
    },
    limb(k) {
      const s = k.s; k.b.skin = k.bone('pad'); k.on(k.G).plate(k.pad, .13, .5, [[-.030, .022], [.012, .022], [.0, .004], [.030, .002], [-.012, -.024], [.0, -.004]], { h: .004, lift: .018, b: .002, r: .002 });
      k.h.skin = k.bone('pad'); k.lit('#59d4ff', BOLT, 1.2).slab(k.basis([-.05, 1.55, .26 * s], [.6, -.2, .3 * s], [-.4, 1, .5 * s]), bolt(.15, .012), .005, { r: .001 }).slab(k.basis([.04, 1.56, .27 * s], [.6, .2, -.3 * s], [.35, 1, .55 * s]), bolt(.11, .010), .005, { r: .001 });
      k.b.skin = k.bone('shin'); k.on(k.M).slab(k.shift(k.edgeOn(k.mount(k.leg, .48, .9)), .01), [[-.02, .04], [.03, .0], [.07, -.10], [.01, -.05]], .02, { crown: .004 });
      k.b.skin = k.bone('toe'); row(3).forEach(i => k.on(k.T).slab({ o: [.195, .028, (.1 + (i - 1) * .034) * s], x: [1, 0, (i - 1) * .2], y: [0, 1, 0], z: [0, 0, 1] }, [[-.03, .014], [.015, .012], [.042, -.018], [-.02, -.018]], .018, { crown: .003 }));
    }
  },

  cyberdrake: {
    suit: { main: '#26304f', trim: '#3f9fc4', glow: '#4fe6ff', under: '#141a2c', soft: '#2b7ea6' },
    size: { chest: [1.16, .98, 1.10], spine: [1.05, .95, 1.0], pelvis: [1.08, 1, 1.02], clav: [1, 1, 1.14], neck: [1.35, 1.5, 1.25], head: [1.14, 1.02, 1.12], uarm: [1.08, 1.04, 1.08], farm: [1.16, 1.06, 1.16], hand: [1.34, 1.24, 1.34], thigh: [1.22, .92, 1.18], shin: [1.04, .94, 1.04], foot: [1.34, 1.1, 1.34], toe: [1.34, 1.1, 1.34], tail: [1.18, 1.35, 1.35] },
    head(k) {
      const s = snout(.02, .235, 1.728, 1.708, [.054, .072, .028], [.032, .046, .016], 3.2), jaw = snout(.0, .205, 1.678, 1.678, [.018, .064, .036], [.012, .040, .022], 3);
      k.on(k.M).cover(s, 0, 1, 18, 8); k.on(k.T).cover(jaw, 0, 1, 16, 6);
      both(m => { row(4).forEach(i => k.on(k.T).slab(flat([.10 + i * .034, 1.692, (.052 - i * .006) * m]), [[-.012, .008], [.012, .008], [.002, -.016]], .008, { r: .001, b: .002 })); k.on(k.M).slab(k.basis([.09, 1.765, .045 * m], [1, -.12, -.22 * m], [0, 1, .5 * m]), [[-.10, -.01], [.055, -.012], [.03, .012], [-.12, .034]], .026, { b: .008 }); k.on(k.S).box(flat([.236, 1.730, .020 * m]), .012, .008, .010); });
      k.on(k.S).lathe(k.basis([.228, 1.712, 0], [0, 1, 0], [1, 0, 0]), [[.036, -.01], [.030, .010], [0, .018]], 8);
      eyes(k, .055, .18, [[-.012, -.040], [.004, -.044], [.028, .028], [.014, .042], [-.006, .018]], 1.6);
      k.on(k.M).plate(k.skull, .2, .5, [[-.09, -.03], [-.09, .03], [.05, .05], [.1, 0], [.05, -.05]], { h: .014, r: .01, crown: .006 });
      both(m => { [[.0, 1.83, .05, .23, 1, -1.5], [-.055, 1.80, .072, .17, 1.15, -2.2], [-.06, 1.73, .082, .13, .2, -2.4]].forEach(([x, y, z, l, up, bk]) => k.lit('#46c0f0', CRYSTAL, .75).slab(k.basis([x, y, z * m], [1, .6, 0], [bk, up, .45 * m]), [[-.022, -.02], [.022, -.02], [.026, l * .3], [0, l], [-.018, l * .4]], .012, { crown: .012, r: .003 })); });
    },
    body(k) {
      row(7).forEach(i => { k.b.skin = i < 3 ? k.B.chest : i < 5 ? k.B.spine : k.B.pelvis; const w = .062 - Math.abs(i - 2) * .006; k.on(k.T).plate(k.torso, 0, 1.40 - i * .062, [[-w, .028], [w, .028], [w * .75, -.012], [0, -.036], [-w * .75, -.012]], { h: .012, lift: .016, r: .006, crown: .004 }); });
      k.b.skin = k.B.chest; k.on(k.G).plate(k.torso, 0, 1.395, [[-.022, .012], [0, .024], [.022, .012], [0, -.026]], { h: .006, lift: .032, b: .003, r: .003, crown: .004 });
      const t = tailTube(.074, .012); k.b.skin = k.tail; k.on(k.M).cover(t, .02, 1, 16, 22); row(6).forEach(i => k.on(i % 2 ? k.D : k.M).sleeve(t, .08 + i * .14, .17 + i * .14, 16, 1, .007));
      k.h.skin = k.tail; row(6).forEach(i => k.lit('#46c0f0', CRYSTAL, .9).slab(flat([-.17 - i * .115, 1.02 + .058 - i * .008, 0]), [[-.04, -.012], [.034, -.012], [-.026, .062 - i * .006]], .010, { crown: .006, r: .002 }));
      both(m => { // crystal wings: a jointed spar with three lit panes
        k.b.skin = k.h.skin = k.wing(m); const f = k.basis([-.12, 1.43, .085 * m], [-.8, -.6, .12 * m], [-.62, .95, .62 * m]);
        k.on(k.M).slab(f, [[-.035, -.03], [.05, -.03], [.058, .16], [.03, .27], [-.02, .24], [-.045, .10]], .034, { b: .01, crown: .004 }); k.on(k.D).slab(k.shift(f, 0, .05, .018 * m), [[-.018, -.04], [.028, -.04], [.03, .12], [-.018, .11]], .012); k.on(k.G).box(k.shift(f, .006, .11, .026 * m), .014, .05, .006, { b: .002 });
        k.lit('#38b8f0', CRYSTAL, .85); k.h.slab(k.shift(f, .0, .22), [[-.03, 0], [.05, -.02], [.085, .14], [.04, .43], [-.012, .26]], .014, { crown: .012, r: .004 });
        k.h.slab(k.tilt(k.shift(f, .045, .12), -.55), [[-.03, 0], [.03, -.02], [.055, .12], [.02, .33], [-.02, .18]], .012, { crown: .010, r: .004 }); k.h.slab(k.tilt(k.shift(f, .05, .0), -1.15), [[-.026, 0], [.026, 0], [.038, .11], [.008, .25], [-.018, .13]], .010, { crown: .008, r: .004 });
      });
    },
    limb(k) {
      const s = k.s, claw = (l, w) => [[-w, -.008], [w, -.008], [w * .8, l * .5], [w * .1, l], [-w * .6, l * .4]];
      k.h.skin = k.bone('tip'); row(4).forEach(i => k.lit('#4fc4ee', CRYSTAL, .75).slab(k.basis([.031 - i * .0205 + (1.4 - i) * .006, .762, .205 * s], [0, 0, s], [(1.4 - i) * .07, -1, -.12 * s]), claw(.082, .011), .008, { crown: .006, r: .002 }));
      k.h.skin = k.bone('toe'); row(3).forEach(i => k.lit('#4fc4ee', CRYSTAL, .7).slab({ o: [.185, .032, (.1 + (i - 1) * .036) * s], x: [0, 1, 0], y: [1, -.1, (i - 1) * .25], z: [0, 0, 1] }, claw(.10, .017), .014, { crown: .008, r: .002 }));
      k.h.skin = k.bone('farm'); k.lit('#46c0f0', CRYSTAL, 1).slab(k.shift(k.edgeOn(k.mount(k.arm, .42, .66)), .016), [[-.01, -.07], [.03, -.12], [.05, -.10], [.03, .02], [-.01, .06]], .012, { crown: .008, r: .003 });
      k.b.skin = k.bone('pad'); k.on(k.G).plate(k.pad, .16, .5, [[-.024, -.014], [0, -.028], [.024, -.014], [.024, .014], [0, .028], [-.024, .014]], { h: .004, lift: .018, b: .002, r: .003 });
      k.b.skin = k.bone('shin'); k.on(k.M).slab(k.shift(k.edgeOn(k.mount(k.leg, .5, .9)), .01), [[-.02, .03], [.03, .0], [.085, -.09], [.01, -.05]], .024, { crown: .005 });
    }
  },

  bladestrider: {
    suit: { main: '#981a22', trim: '#94601f', glow: '#ff8a2a', under: '#17181d', soft: '#2b2d36' },
    size: { chest: [.92, 1.02, .94], spine: [.86, 1.03, .86], pelvis: [.88, 1, .88], clav: [1, 1, .95], neck: [.9, 1.05, .9], head: [.98, 1, .95], uarm: [.86, 1.04, .86], farm: [.88, 1.05, .88], hand: [.95, 1, .95], thigh: [.88, 1.06, .88], shin: [.88, 1.08, .88], foot: [1, 1, .92] },
    head(k) {
      k.on(k.D).plate(k.skull, .02, .5, [[-.05, 0], [-.012, -.05], [.022, -.105], [.034, -.09], [.016, -.02], [.012, 0], [.016, .02], [.034, .09], [.022, .105], [-.012, .05]], { h: .008, b: .003, r: .004 });
      both(m => k.on({ ...k.G, glow: 2 }).plate(k.skull, .022, .5 + .15 * m, [[-.012, -.036 * m], [-.001, -.036 * m], [.018, .036 * m], [.006, .038 * m]], { h: .006, lift: .008, b: .002, r: .002 }));
      k.on(k.T).plate(k.skull, .115, .5, [[-.068, 0], [-.030, -.030], [.03, -.052], [.05, -.02], [.05, .02], [.03, .052], [-.030, .030]], { h: .013, r: .005, crown: .003 });
      k.on(k.M).plate(k.skull, .27, .5, [[-.09, -.012], [.12, -.022], [.14, 0], [.12, .022], [-.09, .012]], { h: .018, r: .006, crown: .008 });
      k.on(k.S).plate(k.skull, .895, .5, [[-.045, -.026], [.03, -.034], [.048, 0], [.03, .034], [-.045, .026]], { h: .016, r: .008, crown: .006 }); row(3).forEach(i => k.on(k.D).box(k.mount(k.skull, .872 + i * .022, .5, .022), .006, .05 - i * .008, .006, { b: .002, r: .002 }));
      both(m => { k.on(k.M).plate(k.skull, .92, .5 + .25 * m, [[-.04, -.02 * m], [.05, -.034 * m], [.06, .02 * m], [-.0, .042 * m], [-.045, .01 * m]], { h: .013, r: .006 }); const f = { o: [-.012, 1.742, .076 * m], x: [1, 0, 0], y: [0, 0, m], z: [0, 1, 0] }; k.on(k.D).lathe(f, [[0, 0], [.034, 0], [.034, .014], [.026, .02], [0, .02]], 16); k.on(k.T).slab(k.basis([-.018, 1.75, .098 * m], [1, .2, 0], [-.42, 1, .10 * m]), [[-.016, -.02], [.02, -.02], [.014, .10], [-.006, .20], [-.014, .08]], .010, { crown: .004 }); });
    },
    body(k) {
      k.b.skin = k.B.chest; k.on(k.T).plate(k.torso, 0, 1.36, [[-.060, .034], [0, .0], [.060, .034], [.052, .002], [0, -.052], [-.052, .002]], { h: .010, lift: .028, r: .004 });
      k.b.skin = p => p[1] > 1.6 ? [[k.B.neck, 1]] : [[k.B.neck, .5], [k.B.chest, .5]]; const cloth = { ...k.M, metal: 0, rough: .9, layer: 0 };
      [[1.590, .128, .034], [1.555, .146, .032], [1.622, .108, .024]].forEach(([y, r, h], i) => k.on(cloth).lathe({ ...flat([-.012, y, 0]), x: [1, i % 2 ? .12 : -.10, 0], z: [0, i ? .06 : -.07, 1] }, [[r - .036, -h * .7], [r - .008, -h], [r + .004, 0], [r - .010, h], [r - .040, h * .7]], 26));
      k.b.skin = k.scarf; both(m => k.on({ ...cloth, col: k.M.col.map(v => v * 1.5), layer: FADE }).ribbon(k.scarfAt, m > 0 ? .150 : .105, m * .045, m > 0 ? .02 : -.06, m > 0 ? 1 : .8));
    },
    limb(k) {
      const s = k.s; k.b.skin = k.bone('farm'); const f = k.shift(k.mount(k.arm, .40, .84), 0, 0, .020), e = k.edgeOn(f);
      k.on(k.D).slab(e, [[-.012, -.10], [.022, -.09], [.030, .02], [.014, .06], [-.012, .05]], .030, { b: .007 }); k.on(k.T).box(k.shift(e, .012, -.02), .012, .11, .036, { b: .003 });
      k.h.skin = k.bone('farm'); k.lit('#ff5a26', BLADE, 1.25).slab(k.shift(e, .012, .03), [[-.018, 0], [.022, -.02], [.030, .20], [.012, .46], [-.008, .36], [-.016, .16]], .009, { crown: .007, r: .003 }).slab(k.shift(e, .014, -.08), [[-.014, .02], [.020, .03], [.030, -.09], [.024, -.18], [.0, -.10]], .008, { crown: .006, r: .003 });
      k.b.skin = k.bone('shin'); k.on(k.T).slab(k.shift(k.edgeOn(k.mount(k.leg, .48, .62)), .008), [[-.01, .08], [.014, .04], [.05, -.13], [.012, -.06]], .010, { crown: .003 });
    }
  },

  aegisshell: {
    suit: { main: '#2c6638', trim: '#b98526', glow: '#ffb02e', under: '#2a241c', soft: '#8a6420' },
    size: { chest: [1.34, .94, 1.30], spine: [1.42, .92, 1.36], pelvis: [1.34, .92, 1.28], clav: [1, 1, 1.22], neck: [1.5, .62, 1.5], head: [1.14, 1.0, 1.24], uarm: [1.44, .98, 1.44], farm: [1.5, .98, 1.5], hand: [1.45, 1.2, 1.55], thigh: [1.36, .82, 1.36], shin: [1.42, .80, 1.42], foot: [1.28, 1.2, 1.5], toe: [1.28, 1.2, 1.5], tail: [.55, 1.1, 1.1] },
    head(k) {
      const s = snout(.0, .134, 1.735, 1.718, [.082, .086, .036], [.056, .062, .022], 2.4), jaw = snout(-.01, .118, 1.676, 1.676, [.024, .078, .034], [.020, .058, .024], 2.6);
      k.on(k.M).cover(s, 0, 1, 20, 8); k.on(k.T).cover(jaw, 0, 1, 18, 6); k.on(k.T).lathe(k.basis([.122, 1.722, 0], [0, 1, 0], [1, 0, 0]), [[.058, -.02], [.052, .004], [.030, .022], [0, .028]], 14);
      both(m => { k.on(k.M).slab(k.basis([.085, 1.772, .048 * m], [1, -.1, -.35 * m], [0, .8, .6 * m]), [[-.075, -.012], [.05, -.014], [.034, .016], [-.075, .028]], .032, { b: .010 }); k.on(k.D).plate(s, .13 * m, .32, [[-.036, -.034], [.028, -.042], [.034, .036], [-.026, .042]].map(([x, y]) => [x * m, y]), { h: .005, r: .006 }); k.on({ ...k.G, glow: 2 }).plate(s, .13 * m, .32, [[-.022, -.022], [.017, -.030], [.022, .024], [-.015, .030]].map(([x, y]) => [x * m, y]), { h: .005, lift: .005, b: .003, r: .005, crown: .003 }); });
      [[.17, 0, 1.15], [.27, 0, 1.2], [.38, 0, 1.1], [.2, .16, .8], [.2, -.16, .8], [.31, .17, .85], [.31, -.17, .85]].forEach(([a, t, z]) => k.on(k.M).plate(k.skull, a, .5 + t, row(6).map(i => [Math.sin(i * Math.PI / 3) * .036 * z, Math.cos(i * Math.PI / 3) * .036 * z]), { h: .011, b: .005, r: .006, crown: .003 }));
    },
    body(k) {
      k.b.skin = k.B.chest; both(m => { k.on(k.T).plate(k.torso, .072 * m, 1.395, [[-.070, .066], [.052, .066], [.080, .01], [.066, -.056], [-.02, -.07], [-.070, -.05]].map(([x, y]) => [x * m, y]), { h: .020, lift: .018, b: .008, r: .012, crown: .008 }); k.on(k.G).plate(k.torso, .125 * m, 1.435, row(6).map(i => [Math.sin(i * Math.PI / 3) * .014, Math.cos(i * Math.PI / 3) * .014]), { h: .005, lift: .044, b: .002, r: .002 }); });
      row(4).forEach(i => { k.b.skin = i < 1 ? k.B.chest : i < 3 ? k.B.spine : k.B.pelvis; const w = .084 - i * .010; k.on(k.T).plate(k.torso, 0, 1.285 - i * .066, [[-w, .030], [w, .030], [w * .82, -.020], [0, -.036], [-w * .82, -.020]], { h: .020, lift: .012, b: .007, r: .008, crown: .006 }); });
      k.b.skin = k.B.chest; k.on(k.G).plate(k.torso, 0, 1.325, [[-.018, .010], [0, .020], [.018, .010], [0, -.022]], { h: .006, lift: .036, b: .003, r: .003, crown: .003 });
      // The shell: a domed back under an eight-sided lit rim
      const f = k.basis([-.11, 1.37, 0], [0, 1, 0], [-1, .10, 0]), ring = (r, w = 1) => row(8).map(i => [Math.cos((i + .5) * Math.PI / 4) * r, Math.sin((i + .5) * Math.PI / 4) * r * w]), face = { o: f.o, x: f.x, y: f.z, z: f.y };
      k.on(k.M).lathe(f, [[0, -.02], [.335, -.02], [.36, .0], [.325, .060], [.225, .125], [.11, .160], [0, .168]], 24); k.on(k.D).slab(face, ring(.39), .036, { b: .010, r: .02 });
      row(8).forEach(i => { const a = (i + 1) * Math.PI / 4; k.on(k.T).box(k.shift({ ...k.tilt(face, a) }, .380, 0, .012), .062, .290, .060, { b: .010, r: .012 }); });
      const cells = [[0, 0]].concat(row(6).map(i => [Math.cos(i * Math.PI / 3) * .185, Math.sin(i * Math.PI / 3) * .185])); k.h.skin = k.B.chest;
      cells.forEach(([x, y], i) => { const up = i ? .112 : .166, g = k.shift(face, x, y, up), n = i ? { ...g, z: [g.z[0] * .82, g.z[1] + x * 2.6, g.z[2] + y * 2.6] } : g, h = i ? k.basis(n.o, k.cross([0, 0, 1], n.z), k.cross(n.z, k.cross([0, 0, 1], n.z))) : g; const hex = r => row(6).map(j => [Math.cos((j + .5) * Math.PI / 3) * r, Math.sin((j + .5) * Math.PI / 3) * r]); k.on(k.M).slab(h, hex(.088), .028, { b: .008, r: .008, crown: .004 }); k.lit('#ffb02e', HEX, 1.2).slab(k.shift(h, 0, 0, .018), hex(.079), .006, { b: .002, r: .006 }); });
      k.lit('#ffb02e', HEX, 1.0).slab(k.shift(face, 0, 0, .030), ring(.455), .010, { b: .003, r: .02 });
      const t = tailTube(.058, .008, .5); k.b.skin = k.tail; k.on(k.M).cover(t, .02, 1, 14, 10);
    },
    limb(k) {
      const s = k.s, hex = r => row(6).map(j => [Math.cos(j * Math.PI / 3) * r, Math.sin(j * Math.PI / 3) * r]);
      k.b.skin = k.bone('pad'); k.on(k.T).plate(k.pad, .14, .5, hex(.044), { h: .010, lift: .016, r: .006 }); k.on(k.G).plate(k.pad, .14, .5, hex(.030), { h: .005, lift: .024, b: .002, r: .004 }); k.on(k.M).plate(k.pad, .14, .5, hex(.021), { h: .007, lift: .026, b: .003, r: .004 });
      k.b.skin = k.bone('shin'); k.on(k.G).plate(k.leg, 0, .62, [[-.05, -.016], [0, .008], [.05, -.016], [.05, -.004], [0, .020], [-.05, -.004]], { h: .005, lift: .026, b: .002, r: .002 });
      k.b.skin = k.bone('toe'); row(3).forEach(i => k.on(k.S).lathe(k.basis([.165, .030, (.1 + (i - 1) * .036) * s], [0, 1, 0], [1, -.12, (i - 1) * .22]), [[.020, -.01], [.019, .012], [.012, .042], [0, .058]], 10));
    }
  },

  aerowisp: {
    suit: { main: '#9a94ba', trim: '#6b3fae', glow: '#e07cff', under: '#2f1c5a', soft: '#5a35a0' },
    size: { chest: [.86, .97, .80], spine: [.74, 1, .72], pelvis: [.86, .95, .90], clav: [1, 1, .84], neck: [.78, 1.05, .78], head: [1.08, 1.06, 1.10], uarm: [.74, 1, .74], farm: [.80, 1, .80], hand: [.86, .96, .86], thigh: [.82, 1.04, .80], shin: [.80, 1.08, .78], foot: [.92, 1.0, .74], toe: [1.0, .9, .7], tail: [1.35, 1, 1] },
    head(k) {
      k.on({ ...k.M, metal: .1, rough: .3 }).plate(k.skull, .985, .5, [[-.075, -.018], [-.055, -.058], [.02, -.086], [.066, -.050], [.052, 0], [.066, .050], [.02, .086], [-.055, .058], [-.075, .018]], { h: .010, b: .005, r: .014, crown: .004 });
      both(m => { const e = [[-.016, -.022], [.006, -.026], [.022, .010], [.018, .028], [-.008, .016]].map(([u, w]) => [u, w * m]); k.on(k.D).plate(k.skull, .012, .5 + .155 * m, e.map(p => p.map(v => v * 1.3)), { h: .004, lift: .010, b: .002, r: .006 }); k.on({ ...k.G, glow: 1.5 }).plate(k.skull, .012, .5 + .155 * m, e, { h: .004, lift: .013, b: .002, r: .006, crown: .002 }); });
      k.on(k.T).plate(k.skull, .125, .5, [[-.045, 0], [-.010, -.050], [.040, -.080], [.052, -.02], [.052, .02], [.040, .080], [-.010, .050]], { h: .013, r: .008, crown: .003 }); k.lit('#58dcff', CRYSTAL, 1.4).slab(k.mount(k.skull, .118, .5, .018), [[-.024, 0], [0, -.014], [.026, 0], [0, .014]], .012, { crown: .008, r: .001 });
      both(m => { // three swept petals each side
        [[.02, 1.80, .070, .26, 1.05, -.75], [-.03, 1.77, .080, .20, .55, -1.05], [-.03, 1.72, .080, .14, .05, -1.1]].forEach(([x, y, z, l, up, bk], i) => { const f = k.basis([x, y, z * m], [1, .5, .1 * m], [bk, up, .32 * m]); k.on(i == 1 ? k.T : k.M).slab(f, [[-.018, -.02], [.020, -.02], [.030, l * .4], [.004, l], [-.022, l * .45]], .012, { crown: .005 }); if (!i) k.lit('#d58cff', HOLO, 1).slab(k.shift(f, -.004, .02, .011 * m), [[-.008, 0], [.010, 0], [.015, l * .38], [.002, l * .8], [-.012, l * .4]], .003, { r: .002, b: .001 }); });
        k.on(k.T).lathe({ o: [-.012, 1.74, .080 * m], x: [1, 0, 0], y: [0, 0, m], z: [0, 1, 0] }, [[0, 0], [.030, 0], [.030, .012], [.020, .02], [0, .022]], 16); });
    },
    body(k) {
      k.b.skin = k.h.skin = k.B.chest; k.lit('#58dcff', CRYSTAL, 1.5).slab(k.mount(k.torso, 0, 1.40, .040), [[-.018, 0], [0, -.030], [.018, 0], [0, .026]], .014, { crown: .010, r: .001 });
      both(m => { // hologram wings: four feathers each on a white spar
        k.b.skin = k.h.skin = k.wing(m); const f = k.basis([-.10, 1.42, .06 * m], [-.7, -.7, .1 * m], [-.72, .85, .66 * m]); k.on(k.M).slab(f, [[-.018, -.02], [.022, -.02], [.026, .16], [.006, .30], [-.018, .14]], .018, { crown: .005 });
        [[.02, .10, 0, .66, .075], [.03, .08, -.42, .56, .070], [.03, .04, -.85, .44, .060], [.02, .0, -1.35, .36, .050]].forEach(([x, y, a, l, w], i) => k.lit(i % 2 ? '#66c8ff' : '#c06cff', HOLO, 1).slab(k.tilt(k.shift(f, x, y, -.004 * i * m), a), [[-.016, 0], [.018, 0], [w, l * .45], [w * .55, l * .85], [.006, l], [-.018, l * .5]], .005, { crown: .003, b: .002, r: .010 }));
      });
      k.h.skin = k.tail; k.lit('#c884ff', HOLO, 1); k.h.ribbon(k.tailAt, .070, 0, 0, 1);
      k.h.skin = k.tail; row(5).forEach(i => k.lit(i % 2 ? '#7ad8ff' : '#d48cff', CRYSTAL, 1).slab(k.basis([-.10 - i * .10, 1.02 + (i % 2 ? .20 : -.16), (i % 3 - 1) * .16], [1, .3, .2], [.2, 1, -.3]), [[-.014, 0], [0, -.022], [.014, 0], [0, .022]], .014, { crown: .006, r: .001 }));
    },
    limb(k) {
      k.b.skin = k.bone('thigh'); k.on(k.T).plate(k.leg, .25, .22, row(10).map(i => [Math.cos(i * Math.PI / 5) * .030, Math.sin(i * Math.PI / 5) * .052]), { h: .010, lift: .020, r: .006 }); k.on(k.G).plate(k.leg, .25, .22, row(10).map(i => [Math.cos(i * Math.PI / 5) * .016, Math.sin(i * Math.PI / 5) * .034]), { h: .004, lift: .029, b: .002, r: .004 });
      k.h.skin = k.bone('farm'); k.lit('#d58cff', HOLO, .8).slab(k.shift(k.edgeOn(k.mount(k.arm, .3, .78)), .016), [[-.004, -.05], [.02, -.09], [.055, -.13], [.034, .0], [-.004, .06]], .004, { r: .006, b: .001 });
    }
  }
};
export { TAIL0, TAILW };
