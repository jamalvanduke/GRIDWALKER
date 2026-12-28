// What each part set adds to the base armour: its colours [main, trim, light] and a shape for every slot.
// Each function gets the modelling kit from digitar-body.js: M main, T trim, D dark, S steel, G light.
const O = Math.PI * 2;
/** The blaster's own frame: y points at the target, z away from the forearm. It rides the sliding `gun` bone. */
function gun(k, len) { k.b.skin = k.bone('gun'); k.info.muzzle = .16 + len; return k.shift(k.mount(k.arm, .13, .8), 0, 0, .05); }
/** The back of the forearm, for shields and gauntlets. */
const guard = (k, up = .03) => { k.b.skin = k.bone('farm'); return k.shift(k.mount(k.arm, .25, .76), 0, 0, up); };
const shin = (k, a, t, up = 0) => { k.b.skin = k.bone('shin'); return k.mount(k.leg, a, t, up); };
const each = (n, f) => { for (let i = 0; i < n; i++) f(i, i / n * O); };
const both = f => { f(1); f(-1); };
const cap = (k, z = 0, x = -.004, y = 1.87) => ({ o: [x, y, z], x: [1, 0, 0], y: [0, 1, 0], z: [0, 0, 1] });
const upright = o => ({ o, x: [1, 0, 0], y: [0, 1, 0], z: [0, 0, 1] });
const ringed = (r, w) => [[r - w, -w], [r, -w], [r + w * .5, 0], [r, w], [r - w, w]];
const row = n => Array.from({ length: n }, (_, i) => i);
// Kinds of light: see lightMaterial. 0 crystal, 1 hologram, 3 bolt.
const feather = (k, bone, f, l, w) => { k.h.skin = bone; k.lit('#3fc4f2', 0, .85).slab(f, [[-w, -.01], [w, -.01], [w * 1.25, l * .45], [w * .1, l], [-w * .9, l * .55]], .010, { crown: .008, r: .002 }); };
/** A gear seen along the frame's y. */
const gear = (k, f, r, l, n) => { const g = { o: f.o, x: f.x, y: f.z, z: f.y }; k.on(l).slab(g, row(n * 4).map(i => { const a = (i + .5) / (n * 4) * O, q = i % 4 < 2 ? r : r * .84; return [Math.cos(a) * q, Math.sin(a) * q]; }), .016, { b: .003, r: .001 }); };
/** A clock face: dark disc, lit ring, hour marks and two hands. */
const dial = (k, f, r) => {
  k.on(k.D).lathe(f, [[r, 0], [r * .96, .010], [0, .012]], 24); k.on(k.G).lathe(k.shift(f, 0, .010), [[r * .90, -.002], [r * .90, .004], [r * .80, .004], [r * .80, -.002]], 28);
  const g = { ...k.shift(f, 0, .014), y: f.z, z: f.y }; row(k.low ? 0 : 12).forEach(i => k.on(k.G).box(k.shift(k.tilt(g, i / 12 * O), 0, r * .68), r * (i % 3 ? .045 : .09), r * .13, .003, { b: .001, r: .001 }));
  k.on(k.G).slab(g, [[-r * .05, -r * .1], [r * .05, -r * .1], [0, r * .62]], .005, { b: .001, r: .001 }); k.on(k.G).slab(k.tilt(g, 2.0), [[-r * .06, -r * .1], [r * .06, -r * .1], [0, r * .40]], .005, { b: .001, r: .001 }); k.on(k.S).lathe(k.shift(f, 0, .012), [[r * .10, 0], [r * .08, .008], [0, .009]], 10);
};
/** A grapple: shaft, two barbed arms, lit edges. */
const hook = (k, bone, f, r) => { k.b.skin = bone; k.on(k.S).slab(f, [[-r * .12, -r * .5], [r * .12, -r * .5], [r * .16, r * .55], [r * .55, r * .30], [r * .86, -r * .22], [r * .98, r * .30], [r * .66, r * .92], [0, r * 1.30], [-r * .66, r * .92], [-r * .98, r * .30], [-r * .86, -r * .22], [-r * .55, r * .30], [-r * .16, r * .55]], r * .20, { b: r * .06, r: r * .04 }); k.h.skin = bone; k.lit('#2bff88', 0, .9).slab(k.shift(f, 0, r * .14, r * .11), [[-r * .62, r * .62], [0, r * 1.0], [r * .62, r * .62], [0, r * .80]], .003, { b: .001, r: .001 }); };
const chain = (k, f, n, step) => { k.h.skin = k.bone('farm'); row(n).forEach(i => { const g = k.shift(f, 0, i * step), a = i % 2 ? { ...g, x: g.z, z: g.x } : g; k.lit('#2bff88', 0, .9); both(m => k.h.slab(k.shift(a, .011 * m), [[-.004, -.018], [.004, -.018], [.004, .018], [-.004, .018]], .007, { b: .001, r: .001 })); both(m => k.h.slab(k.shift(a, 0, .020 * m), [[-.012, -.004], [.012, -.004], [.012, .004], [-.012, .004]], .007, { b: .001, r: .001 })); }); };
/** A running-bond wall in the plane of the frame, molten between the bricks. */
const bricks = (k, bone, f, nx, ny, w, h, d) => { k.b.skin = bone; k.on({ ...k.G, glow: .8 }).box(f, nx * w - .026, ny * h - .022, d * .80, { b: .002, r: .002 }); for (let j = 0; j < ny; j++) for (let i = 0; i < nx + j % 2; i++) { const half = j % 2 && (!i || i == nx), x = j % 2 ? (i ? i == nx ? nx * w - w / 4 : i * w : w / 4) : (i + .5) * w; k.on((i * 7 + j * 5) % 4 ? k.M : k.T).box(k.shift(f, x - nx * w / 2, (j + .5) * h - ny * h / 2, ((i * 5 + j * 3) % 3 - 1) * .002), (half ? w / 2 : w) - .007, h - .007, d, { b: .004, r: .003 }); } };
const glitch = (k, bone, f, n, r) => { k.h.skin = bone; row(n).forEach(i => k.lit(i % 2 ? '#ff62c4' : '#46f0e4', 1, 1.2).box(k.shift(f, .02 + (i * 37 % 11) * .006, (i / (n - 1) - .5) * r * 1.6, ((i * 53 % 7) / 3 - 1) * r * .7), .05 + (i * 29 % 5) * .012, .009, .004, { b: .001, r: .001 })); };
const dome = (k, bone, f, r, h) => { k.h.skin = bone; k.lit('#ffe08a', 5, 1).lathe(f, [[r, 0], [r * .98, h * .3], [r * .82, h * .66], [r * .48, h * .92], [0, h]], 20); };
const wire = (k, bone, f, l) => { k.h.skin = bone; k.lit('#ffe45c', 3, 1.3).slab(f, [[-.007, 0], [.012, l * .30], [-.006, l * .34], [.014, l * .66], [0, l], [.004, l * .68], [-.016, l * .38], [.003, l * .33], [-.014, 0]].map(([x, y]) => [l < 0 ? -x : x, y]), .005, { b: .001, r: .001 }); };

export const has = set => Object.hasOwn(SETS, set);
export const SETS = {
  // Runner: clean fins, a twin-rail blaster
  stock: {
    look: ['#3b6199', '#cdd4df', '#1fc4f0'],
    head(k) { k.on(k.M).slab({ o: [-.02, 1.855, 0], x: [1, 0, 0], y: [0, 1, 0], z: [0, 0, 1] }, [[.075, .006], [.02, .034], [-.09, .024], [-.125, -.04], [-.08, -.03], [.05, -.02]], .022, { r: .01 }); both(m => k.on(k.T).slab({ o: [-.03, 1.76, .097 * m], x: [1, 0, 0], y: [0, 1, 0], z: [0, 0, m] }, [[.012, -.008], [-.02, .012], [-.092, .052], [-.05, -.004]], .01)); },
    rarm(k) {
      const g = gun(k, .27); k.on(k.D).lathe(g, [[0, -.13], [.03, -.13], [.034, -.11], [.034, .05], [.026, .06], [.026, .13], [0, .13]], 16);
      both(m => k.on(k.M).box(k.shift(g, .027 * m, .03, .012), .02, .24, .036)); k.on(k.T).box(k.shift(g, 0, -.03, .034), .044, .14, .02);
      k.on(k.S).lathe(g, [[.019, .13], [.029, .13], [.029, .165], [.019, .165], [.019, .13]], 16); k.on(k.G).lathe(g, [[.019, .15], [0, .15]], 14); both(m => k.on(k.G).box(k.shift(g, .027 * m, .06, .032), .006, .13, .005, { b: .002 }));
    },
    larm(k) { const g = guard(k); k.on(k.M).slab(g, [[-.045, -.1], [.045, -.1], [.062, -.02], [.034, .11], [0, .135], [-.034, .11], [-.062, -.02]], .016, { b: .006, crown: .004 }); k.on(k.G).slab(k.shift(g, 0, 0, .012), [[-.006, -.06], [.006, -.06], [.006, .07], [-.006, .07]], .008, { b: .002 }); },
    legs(k) { k.on(k.T).slab(k.shift(k.edgeOn(shin(k, .45, .66)), .02), [[-.02, -.08], [.03, -.055], [.045, .03], [-.015, .08]], .012); }
  },
  // Chrono: slate armour, clock faces and swept crystal feathers
  hexchrono: {
    look: ['#76828f', '#38465a', '#3fdcff'],
    head(k) {
      both(m => { [[.0, .17, .55], [-.03, .15, .1], [-.045, .12, -.35]].forEach(([x, l, up], i) => feather(k, k.B.head, k.basis([x - .02, 1.80 - i * .034, .092 * m], [1, .4, 0], [-.9, up, .42 * m]), l, i ? .017 : .022)); k.on(k.T).slab(k.basis([.02, 1.825, .058 * m], [1, 0, -.4 * m], [-.8, .55, .5 * m]), [[-.03, -.05], [.022, -.055], [.03, .02], [.004, .10], [-.022, .04]], .02, { crown: .006 }); });
      k.b.skin = k.B.head; dial(k, k.proud(k.mount(k.skull, .16, .5, .008)), .036);
    },
    rarm(k) { const g = gun(k, .28); k.on(k.D).lathe(g, [[0, -.13], [.032, -.13], [.036, -.1], [.034, .06], [.024, .07], [.024, .13], [0, .13]], 16); each(3, i => gear(k, k.shift(g, 0, -.07 + i * .062), .050 - i * .006, i % 2 ? k.M : k.T, 9)); each(3, (i, t) => feather(k, k.bone('gun'), k.shift(g, Math.cos(t) * .020, .06, Math.sin(t) * .020), .15, .014)); k.on(k.G).lathe(g, [[.016, .13], [0, .15]], 12); },
    larm(k) { const g = k.proud(guard(k, .034)); gear(k, g, .098, k.M, 14); dial(k, k.shift(g, 0, .012), .080); },
    legs(k) { gear(k, k.proud(shin(k, .25, .52, .008)), .046, k.T, 9); [0, 1, 2].forEach(i => feather(k, k.bone('shin'), k.tilt(k.shift(k.edgeOn(shin(k, .46, .60 + i * .09)), .012), -.35 - i * .12), .16 - i * .025, .016)); }
  },
  // Tether: scorpion plates, pincers, a hook on a lit chain
  hextether: {
    look: ['#4d3f6e', '#2b2340', '#2bff88'],
    head(k) {
      row(5).forEach(i => { const f = k.mount(k.skull, .16 + i * .085, .5, .006); k.on(i % 2 ? k.T : k.M).slab(f, [[-.05 + i * .003, -.02], [.05 - i * .003, -.02], [.040, .030], [0, .046], [-.040, .030]], .026, { b: .008, crown: .008 }); k.on(k.G).slab(k.shift(f, 0, -.018, .017), [[-.026, -.002], [.026, -.002], [.026, .003], [-.026, .003]], .006, { b: .001, r: .001 }); });
      row(4).forEach(i => { const a = .5 + i * .62, r = .085; k.on(i % 2 ? k.M : k.T).lathe(k.basis([-.105 - Math.sin(a) * r * .9 + .02, 1.80 + (1 - Math.cos(a)) * r, 0], [0, 0, 1], [-Math.cos(a), Math.sin(a), 0]), [[.0, -.03], [.019, -.028], [.024 - i * .002, .0], [.017, .028], [0, .03]], 10); });
      hook(k, k.B.head, k.basis([-.118, 1.965, 0], [-.35, 1, 0], [1, .35, 0]), .055);
    },
    rarm(k) { const g = gun(k, .29); k.h.skin = k.bone('gun'); row(4).forEach(i => k.on(i % 2 ? k.T : k.M).lathe(k.shift(g, 0, -.10 + i * .055), [[0, -.03], [.040, -.028], [.050 - i * .003, .0], [.038, .026], [0, .028]], 8)); both(m => { k.on(k.M).slab(k.shift(g, .034 * m, .09), [[-.016 * m, -.03], [.018 * m, -.02], [.034 * m, .05], [.012 * m, .14], [-.022 * m, .20], [.004 * m, .10], [-.004 * m, .05]].map(p => p), .030, { crown: .006, b: .004 }); k.lit('#2bff88', 0, .8).slab(k.shift(g, .034 * m, .10, .018), [[-.004 * m, -.01], [.014 * m, .0], [.022 * m, .05], [.006 * m, .12], [.008 * m, .05]], .004, { r: .001, b: .001 }); }); k.on(k.G).lathe(g, [[.022, .10], [.018, .115], [0, .125]], 12); },
    larm(k) { const g = guard(k, .030); k.on(k.M).slab(g, [[-.05, -.12], [.05, -.12], [.066, -.03], [.040, .08], [-.040, .08], [-.066, -.03]], .036, { b: .010, crown: .006 }); both(m => k.on(k.T).box(k.shift(g, .036 * m, -.01, .022), .018, .15, .016)); chain(k, k.shift(g, 0, -.10, .036), 5, .034); hook(k, k.bone('farm'), k.shift(g, 0, .10, .030), .085); },
    legs(k) { row(4).forEach(i => { const f = shin(k, 0, .56 + i * .085, .020); k.on(i % 2 ? k.T : k.M).slab(f, [[-.046, .028], [.046, .028], [.050, -.010], [0, -.040], [-.050, -.010]], .022, { b: .007, crown: .008 }); k.on(k.G).slab(k.shift(f, 0, -.014, .016), [[-.024, .006], [0, -.008], [.024, .006], [.024, .011], [0, -.002], [-.024, .011]], .005, { b: .001, r: .001 }); }); k.b.skin = k.bone('shin'); k.on(k.M).slab(k.shift(k.edgeOn(shin(k, .5, .60)), .01), [[-.02, .03], [.03, .0], [.095, .055], [.045, -.035], [-.01, -.05]], .020, { crown: .005 }); }
  },
  // Wall: burnt brick with molten mortar
  hexwall: {
    look: ['#9a452b', '#5a271b', '#ff7a1c'],
    head(k) { bricks(k, k.B.head, { o: [-.018, 1.838, 0], x: [1, 0, 0], y: [0, 1, 0], z: [0, 0, 1] }, 3, 3, .056, .034, .062); both(m => { bricks(k, k.B.head, k.basis([-.02, 1.775, .100 * m], [1, 0, 0], [0, 1, 0], 1), 2, 2, .052, .030, .024); k.on(k.S).slab(k.basis([.085, 1.672, .050 * m], [.4, 0, -1 * m], [.55, .75, .30 * m]), [[-.014, -.02], [.014, -.02], [.012, .04], [-.006, .085], [-.010, .03]], .018, { crown: .006 }); }); },
    rarm(k) { const g = gun(k, .25); bricks(k, k.bone('gun'), k.shift(g, 0, -.02, .004), 2, 4, .058, .056, .094); k.on(k.T).lathe(g, [[.034, .10], [.056, .10], [.060, .115], [.060, .14], [.042, .145], [.034, .11], [0, .11]], 8); k.on(k.G).lathe(g, [[.036, .114], [0, .13]], 12); },
    larm(k) { const g = guard(k, .044); bricks(k, k.bone('farm'), g, 3, 5, .074, .056, .040); },
    legs(k) { const f = shin(k, .04, .69, .024); bricks(k, k.bone('shin'), f, 2, 5, .056, .050, .034); k.b.skin = k.bone('toe'); both(m => k.on(k.T).slab({ o: [.18, .034, (.1 + .024 * m) * k.s], x: [1, 0, 0], y: [0, 1, 0], z: [0, 0, 1] }, [[-.05, .026], [.02, .020], [.030, -.020], [-.05, -.022]], .036, { b: .007, crown: .004 })); }
  },
  // Echo: pink plates cut and shifted, with see-through copies beside them
  hexecho: {
    look: ['#bd4283', '#2fa9a4', '#7df7ee'],
    head(k) { both(m => { const f = k.basis([-.022, 1.825, .056 * m], [1, 0, .3 * m], [-.22, 1, .36 * m]), ear = [[-.048, -.03], [.045, -.03], [.030, .06], [-.004, .155], [-.042, .05]]; k.on(k.M).slab(f, ear, .022, { b: .007, crown: .006 }); k.on(k.G).slab(k.shift(f, 0, .0, .014 * m), [[-.018, -.01], [.018, -.01], [-.002, .08]], .006, { b: .002, r: .002 }); k.h.skin = k.B.head; k.lit('#46f0e4', 1, 1).slab(k.shift(f, -.040, .014, .008 * m), ear, .008, { b: .002 }); k.lit('#ff62c4', 1, .8).slab(k.shift(f, -.078, .026, .014 * m), ear, .008, { b: .002 }); }); glitch(k, k.B.head, k.basis([-.09, 1.76, .02], [-1, 0, 0], [0, 1, 0]), 5, .09); },
    rarm(k) { const g = gun(k, .28); row(5).forEach(i => k.on(i % 2 ? k.T : k.M).box(k.shift(g, (i % 2 ? .012 : -.008), -.11 + i * .050, i % 3 ? .004 : .012), .074, .044, .072, { b: .007, r: .010 })); k.on(k.D).lathe(g, [[.018, .10], [.028, .11], [.028, .155], [.016, .155], [.014, .12], [0, .12]], 14); k.on(k.G).lathe(g, [[.016, .14], [0, .142]], 12); k.h.skin = k.bone('gun'); k.lit('#46f0e4', 1, .55).box(k.shift(g, .048, .02, .022), .006, .24, .070); k.lit('#ff62c4', 1, .5).box(k.shift(g, .068, -.02, .030), .006, .20, .062); },
    larm(k) { const g = guard(k, .024), pane = [[-.052, -.10], [.040, -.12], [.076, -.01], [.045, .13], [-.036, .11], [-.070, .0]]; k.on(k.M).slab(g, pane, .018, { b: .006, crown: .005 }); k.on(k.T).slab(k.shift(g, .0, .01, .012), pane.map(p => p.map(v => v * .55)), .010); k.h.skin = k.bone('farm'); k.lit('#46f0e4', 1, 1).slab(k.shift(g, .018, .022, .040), pane.map(p => p.map(v => v * 1.12)), .006, { b: .002 }); k.lit('#ff62c4', 1, .9).slab(k.shift(g, .036, .044, .066), pane.map(p => p.map(v => v * 1.24)), .006, { b: .002 }); },
    legs(k) { const f = k.shift(k.edgeOn(shin(k, .47, .66)), .012), fin = [[-.018, .06], [.030, .03], [.090, -.07], [.030, -.05], [-.010, -.10]]; k.on(k.M).slab(f, fin, .018, { crown: .004 }); k.h.skin = k.bone('shin'); k.lit('#46f0e4', 1, 1).slab(k.shift(f, .034, .012), fin, .006, { b: .002 }); k.lit('#ff62c4', 1, .8).slab(k.shift(f, .066, .024), fin, .006, { b: .002 }); }
  },
  // Burst: clear domes full of current
  hexburst: {
    look: ['#a87c14', '#525b6b', '#ffe45c'],
    head(k) { k.b.skin = k.B.head; const c = cap(k, 0, -.010, 1.805); k.on(k.M).lathe(c, [[.104, 0], [.116, .006], [.120, .018], [.110, .028], [.098, .026]], 24); k.on(k.G).lathe(k.shift(c, 0, .04), [[0, 0], [.022, .012], [.030, .036], [.018, .06], [0, .068]], 12); dome(k, k.B.head, k.shift(c, 0, .022), .108, .112); row(4).forEach(i => wire(k, k.B.head, k.basis([-.075 - (i % 2) * .02, 1.80, (i - 1.5) * .046], [0, 0, 1], [-.55, -1, (i - 1.5) * .15]), .17 - (i % 2) * .04)); },
    rarm(k) { const g = gun(k, .28); k.on(k.T).lathe(g, [[0, -.13], [.034, -.13], [.042, -.10], [.042, -.02], [.030, .0], [.020, .01], [.020, .10], [0, .10]], 16); row(3).forEach(i => k.on(k.M).lathe(k.shift(g, 0, .0 + i * .040), ringed(.046 - i * .005, .010), 20)); k.on(k.G).lathe(g, [[0, .08], [.016, .09], [.020, .11], [.012, .13], [0, .135]], 12); dome(k, k.bone('gun'), k.shift(g, 0, .075), .044, .075); },
    larm(k) { const g = k.proud(guard(k, .026)); k.on(k.T).lathe(g, [[0, 0], [.088, 0], [.092, .010], [0, .012]], 24); k.on(k.M).lathe(k.shift(g, 0, .012), ringed(.090, .011), 26); k.b.skin = k.bone('farm'); k.on(k.G).slab({ ...k.shift(g, 0, .030), y: g.z, z: g.y }, [[-.018, -.012], [.004, .050], [.004, .012], [.022, .014], [-.002, -.052], [-.002, -.012]], .012, { b: .003, r: .002 }); dome(k, k.bone('farm'), k.shift(g, 0, .014), .084, .060); both(m => wire(k, k.bone('farm'), k.basis(k.shift(g, .06 * m, .01, -.05).o, g.y, [g.z[0] * -1 + g.x[0] * .3 * m, g.z[1] * -1 + g.x[1] * .3 * m, g.z[2] * -1 + g.x[2] * .3 * m]), .15)); },
    legs(k) { const c = k.proud(shin(k, .25, .53, .004)); k.on(k.M).lathe(c, ringed(.044, .008), 20); k.on(k.G).lathe(c, [[.026, 0], [.018, .016], [0, .020]], 12); dome(k, k.bone('shin'), c, .040, .032); k.b.skin = k.bone('shin'); row(3).forEach(i => k.on(k.T).slab(k.shift(k.edgeOn(shin(k, .46, .64 + i * .08)), .008), [[-.012, .026], [.022, .014], [.046, -.022], [.0, -.022]], .020, { crown: .004 })); wire(k, k.bone('shin'), k.shift(k.edgeOn(shin(k, .25, .82)), .020, .06), -.16); }
  }
};
