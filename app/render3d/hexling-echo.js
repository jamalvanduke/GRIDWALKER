// Hex-Echo: a fox made of a broken picture. It forks copies of itself, drawn as nets of light.
import { THREE, Build, M, shade, clamp, lerp, smooth } from './hexling-kit.js';
import { pairs, blade } from './hexling-trim.js';
const { sin, cos, PI, abs, max, min, pow, floor } = Math;

export const hexecho = {
  lesser: ['fork', 'echo'], height: 1.3, tall: 1.15, light: '#5ff5ea', glow: '#5ff5ea', pace: 15, wind: .9, rimA: '#3ff5ea', rimB: '#ff4fc0', rim: 1.9, face: .33, grain: 2.6, turn: .02, scale: 1.14,
  net: { light: '#9fe8ff', turn: .02 },
  anchors: { head: ['head', 0, 1.28, .42], muzzle: ['head', 0, .92, .74], chest: ['chest', 0, .68, .1], hand: ['pawL', .1, .1, .32] },
  build(look) {
    const net = look == 'net', b = new Build(pairs({ root: [null, 0, 0, 0], hips: ['root', 0, .68, -.26], chest: ['hips', 0, .7, .14], neck: ['chest', 0, .8, .28], head: ['neck', 0, .95, .4], jaw: ['head', 0, .905, .48], earL: ['head', .08, 1.06, .36], armL: ['chest', .1, .6, .18], foreL: ['armL', .11, .36, .17], pawL: ['foreL', .11, .1, .19], legL: ['hips', .11, .6, -.28], shinL: ['legL', .125, .4, -.2], hockL: ['shinL', .125, .22, -.36], footL: ['hockL', .125, .06, -.3], tail0: ['hips', 0, .74, -.4], tail1: ['tail0', 0, .75, -.6], tail2: ['tail1', 0, .82, -.8], tail3: ['tail2', 0, .95, -.98] }));
    if (net) b.coarse = 1.9;
    const coat = M('#cc3a84', .42, .08, 'fur'), violet = M('#6a38b8', .42, .1, 'glitch'), white = M('#d9f2f4', .5, .02, 'fur'), teal = M('#1fc9bf', .35, .05, 'fur', { e: .12 }), dark = M('#3b2370', .4, .1, 'glitch'), ink = M('#100a1c', .25), sock = M('#54258c', .5, .05, 'fur'), paw = M('#8fe6e6', .5, .02, 'fur', { e: .08 }), eye = M('#2fe0d0', .15, 0, 'plain', { e: .75 }), line = M('#4ffff0', .2, 0, 'plain', { e: 1.25 });
    const o = { mirror: true };
    const deep = M('#3a1048', .5, .05, 'fur'); // the dark saddle, stockings and mask that break up the pink
    b.sculpt(.021, s => {
      s.limb('chest', [0, .80, .16], [0, .765, -.14], .092, .086, deep, { k: .015 }); s.limb('neck', [0, .83, .17], [0, .995, .30], .078, .062, deep, { k: .015 }); s.ball('legL', [.148, .62, -.29], [.055, .1, .085], deep, { mirror: true, k: .015 }); s.ball('armL', [.142, .67, .16], [.045, .085, .06], deep, { mirror: true, k: .015 });
      s.ball('chest', [0, .69, .13], [.135, .165, .19], coat); s.ball('hips', [0, .69, -.24], [.12, .13, .17], violet, { k: .06 }); s.limb('chest', [0, .7, .1], [0, .7, -.2], .115, .1, coat, { k: .06 }); s.limb('neck', [0, .76, .2], [0, .93, .36], .11, .085, coat, { k: .05 }); s.ball('chest', [0, .66, .25], [.09, .14, .09], white, { k: .035 });
      s.ball('armL', [.1, .64, .17], [.07, .13, .09], coat, { ...o, k: .02 }); s.limb('armL', [.105, .54, .18], [.11, .37, .155], .06, .04, coat, { ...o, k: .02 }); s.ball('foreL', [.112, .355, .145], [.04, .048, .05], sock, { ...o, k: .012 }); s.limb('foreL', [.11, .34, .155], [.11, .13, .18], .037, .026, sock, { ...o, k: .01 }); s.ball('foreL', [.11, .125, .172], [.034, .03, .036], sock, { ...o, k: .01 }); s.ball('pawL', [.11, .05, .215], [.042, .038, .062], paw, { ...o, k: .018 }); for (const x of [-.022, .022]) s.ball('pawL', [.11 + x, .035, .265], [.019, .023, .026], paw, { ...o, k: .01 });
      s.ball('legL', [.105, .58, -.27], [.08, .15, .12], coat, { ...o, k: .025 }); s.limb('legL', [.12, .5, -.24], [.125, .4, -.19], .078, .05, coat, { ...o, k: .02 }); s.ball('shinL', [.127, .395, -.175], [.046, .05, .046], sock, { ...o, k: .012 }); s.limb('shinL', [.125, .39, -.2], [.125, .245, -.36], .044, .027, sock, { ...o, k: .012 }); s.ball('hockL', [.125, .238, -.378], [.032, .036, .042], sock, { ...o, k: .008 }); s.limb('hockL', [.125, .22, -.36], [.125, .08, -.305], .027, .026, sock, { ...o, k: .01 }); s.ball('footL', [.125, .045, -.265], [.04, .036, .06], paw, { ...o, k: .018 });
    });
    b.sculpt(.0145, s => { // long, sharp, slightly angular face
      s.limb('head', [0, 1.045, .37], [0, 1.0, .49], .046, .022, deep, { k: .008 }); s.limb('head', [0, .985, .50], [0, .937, .63], .013, .009, white, { k: .008 });
      s.ball('head', [0, .97, .4], [.118, .1, .11], coat); s.limb('head', [0, .95, .46], [0, .905, .655], .068, .025, coat, { k: .035 }); s.ball('head', [.075, .93, .42], [.055, .055, .07], white, { ...o, k: .02 }); s.limb('head', [.03, .915, .49], [.012, .893, .63], .034, .02, white, { ...o, k: .012 }); s.ball('head', [0, .912, .672], [.02, .017, .017], ink, { k: .004 }); s.limb('jaw', [0, .895, .47], [0, .872, .615], .036, .014, white, { k: .006 });
      s.limb('head', [.02, 1.0, .5], [.09, 1.025, .44], .017, .02, dark, { ...o, k: .012 }); s.ball('head', [.052, .977, .497], [.032, .0145, .022], ink, { cut: true, k: .006, rot: [.1, .5, .35], mirror: true });
      s.limb('earL', [.075, 1.04, .37], [.115, 1.235, .33], .058, .008, coat, { ...o, k: .016 }); s.limb('earL', [.08, 1.075, .405], [.112, 1.19, .35], .034, .006, violet, { cut: true, k: .006, mirror: true }); s.limb('earL', [.105, 1.18, .338], [.117, 1.245, .328], .012, .003, teal, { ...o, k: .012 });
    });
    b.both(() => {
      b.ball('head', .036, eye, { at: [.056, .978, .488], scale: [1.2, .62, .55], rot: [.1, .5, .35], seg: 14 }); b.ball('head', .0135, ink, { at: [.064, .977, .510], scale: [.6, 1.45, .7], rot: [.1, .5, .35], seg: 8, seg2: 6 });
      b.tube('head', [[.078, .912, .47], [.046, .893, .55], [.014, .887, .655]], .0065, ink, { seg: 8, sides: 5 });
      for (let i = 0; i < 4; i++) blade(b, 'head', [.09, .95 - i * .022, .4 - i * .008], [.085 - i * .014, -.035 - i * .018, -.075], [0, .8, .4], .026, i % 2 ? white : coat, { nv: 3, nu: 2, ridge: .35 });
      for (let r = 0; r < 3; r++) for (let i = 0; i < 2 + r; i++) blade(b, 'chest', [.02 + i * .032, .79 - r * .07, .29 - i * .02 - r * .01], [.012 + i * .008, -.105, .025], [1, 0, -.3], .03, white, { nv: 3, nu: 2, ridge: .4, sway: .01 });
      for (let i = 0; i < 4; i++) blade(b, 'neck', [.085, .86 - i * .035, .24 - i * .03], [.035, -.03, -.13], [0, 1, 0], .036, i % 2 ? violet : coat, { nv: 3, nu: 2, ridge: .35 });
      if (!net) { b.tube('armL', [[.168, .72, .16], [.172, .6, .2], [.15, .5, .19]], .005, line, { seg: 9, sides: 5 }); b.tube('foreL', [[.146, .35, .17], [.138, .2, .18]], .0045, line, { seg: 4, sides: 5 }); b.tube('legL', [[.18, .66, -.3], [.19, .56, -.24], [.168, .46, -.22]], .005, line, { seg: 9, sides: 5 }); b.tube('head', [[.035, 1.035, .47], [.07, 1.05, .42], [.075, 1.08, .39]], .004, line, { seg: 7, sides: 5 }); }
    });
    // brush: a full plume in overlapping locks, teal at the tip
    const tail = ['tail0', 'tail1', 'tail2', 'tail3'], L = [[0, .74, -.38], [0, .73, -.55], [0, .77, -.74], [0, .88, -.93], [0, 1.05, -1.06]], C = new THREE.CatmullRomCurve3(L.map(p => new THREE.Vector3(...p))), P = new THREE.Vector3(), T = new THREE.Vector3();
    b.tube(tail, L, t => .03 + .085 * pow(sin(PI * pow(clamp(t * .97 + .02), .85)), .9), coat, { seg: net ? 12 : 26, sides: net ? 8 : 12, sway: .05 });
    if (!net) for (let i = 0; i < 46; i++) { const t = .08 + i / 46 * .88, a = i * 2.4; C.getPointAt(t, P); C.getTangentAt(t, T); const R = .02 + .085 * pow(sin(PI * pow(t, .85)), .9), n = [cos(a), sin(a) * .95, sin(a) * -T.y * .4]; blade(b, tail.slice(min(2, floor(t * 3)), min(2, floor(t * 3)) + 2), [P.x + n[0] * R, P.y + n[1] * R, P.z + n[2] * R], [n[0] * .045 + T.x * .15, n[1] * .045 + T.y * .15, T.z * .15], [-n[1], n[0], 0], .036, t > .7 ? (i % 3 ? teal : white) : i % 3 == 1 ? deep : i % 4 == 1 ? violet : i % 7 == 3 ? teal : coat, { nv: 3, nu: 2, ridge: .3, sway: .06, ph: t * 4 }); }
    return b.finish();
  },
  motes: { n: 34, c: ['#4ffff0', '#ff4fc0', '#a86bff', '#4ffff0'], heat: 1.5, at(i, s, q, o) { // torn-off rows of the picture
    const beat = floor(s.t * (4 + q[0] * 5) + q[1] * 9), v = (s.t * (.5 + q[0]) + q[1]) % 1, on = sin(beat * 12.9 + i * 78.2) > .15 - s.w * .5 - s.k ? 1 : 0; o.x = (q[2] - .5) * .5; o.y = .15 + q[3] * .95; o.z = .35 - q[0] * 1.3 - v * .3 * (1 + s.k); o.s = on * (.008 + q[1] * .014) * (1 + s.w * .6); o.a = 0; } },
  glitch: (s, calm) => calm ? .02 : .05 + (pow(max(0, sin(s.t * 2.7) * sin(s.t * 1.13)), 6) > .25 ? .28 : 0) + s.w * .08 + s.k * .12 + max(0, s.h) * .45 + s.d * .15 + s.m * .12,
  gone: (s, calm) => clamp((calm ? .04 : .09) * smooth(.2, .8, s.m) + max(0, s.h) * .12, 0, .4),
  echo(i, s, shift, show, calm) { // two copies slip out sideways as it winds up, fly wide on the strike, and trail it when it steps
    const e = i ? -1 : 1, v = max(s.w, s.k), on = s.move == 'echo' ? 0 : v * .7 + s.m * .3; show.value = clamp(on); // none while standing: the player has to tell real copies apart
    if (on < .02) return false; shift.set(e * (.14 + .5 * s.w + .8 * s.k) + s.sd * -.35 * (1 + i), .02 + .02 * sin(s.t * 2 + i), -.16 - .12 * i - .1 * s.w + .12 * s.k - .4 * s.f * (1 + i * .8)); return true; },
  pose(r, s) {
    const { t, w, k, o, h, d, m, f, sd, ph } = s, { v, j } = s, i = (1 - d) * (1 - w) * (1 - k)* (1 - s.v) * (1 - s.j), b = sin(t * 2.3), W = sin(t * 1.55), tl = (q, x, y = 0, z = 0) => r.r('tail' + q, x, y, z);
    r.s('head', 1.22); // a big clear face, readable on a phone
    // idle: a stalking walk on the spot, shoulders rolling, brush writing slow waves
    r.p('hips', .012 * W * i, .012 * b * i - .01, 0); r.r('hips', 0, .06 * W * i, .04 * W * i); r.r('chest', .02 * b, -.1 * W * i, -.05 * W * i); r.r('neck', .06 * b * i, -.08 * W * i, 0); r.r('head', .04 * sin(t * 1.9) * i, .3 * sin(t * .8) * i, .16 * sin(t * .8 + .6) * i); r.r('armL', (-.12 + .26 * W) * i, 0, 0); r.r('foreL', .32 * max(0, W) * i); r.r('armR', (-.12 - .26 * W) * i); r.r('foreR', .32 * max(0, -W) * i); r.r('legL', -.2 * W * i); r.r('legR', .2 * W * i); r.r('shinL', .15 * W * i); r.r('shinR', -.15 * W * i);
    r.r('earL', 0, 0, -.45 * pow(max(0, sin(t * 2.1)), 14)); r.r('earR', 0, .5 * pow(max(0, sin(t * 1.7 + 1)), 14), 0); r.r('jaw', .05 + .05 * b * i); for (let q = 0; q < 4; q++) tl(q, .1 * sin(t * 1.7 - q * .8), .2 * sin(t * 1.35 - q * .75));
    // dash: full gallop, body long and low
    if (m > .01) { const a = sin(ph), c = cos(ph); r.p('hips', 0, .12 * abs(a) * m, 0); r.r('hips', .22 * c * m, 0, -.25 * sd * m); r.r('chest', -.3 * c * m); r.lr('arm', (-.25 - 1.0 * a) * m); r.lr('fore', .8 * max(0, a) * m); r.lr('leg', (.1 + .95 * a) * m); r.lr('shin', -.4 * a * m); r.lr('hock', .4 * max(0, -a) * m); r.r('head', .16 * c * m); r.lr('ear', -.6 * m); for (let q = 0; q < 4; q++) tl(q, (-.05 + .1 * sin(ph - q)) * m); }
    // wind-up: front down, rump up, brush raised like a flag, copies peeling away either side
    r.p('hips', s.shake * .012, .03 * w, -.13 * w); r.r('hips', .32 * w); r.r('chest', .14 * w); r.r('neck', .28 * w); r.p('neck', 0, -.03 * w, 0); r.r('head', -.72 * w); r.r('jaw', .25 * w); r.lr('arm', -1.15 * w, 0, .12 * w); r.lr('fore', .5 * w); r.lr('paw', .25 * w); r.lr('leg', -.62 * w, 0, .1 * w); r.lr('shin', .5 * w); r.lr('hock', -.35 * w); r.lr('ear', -.55 * w, 0, .25 * w); tl(0, .55 * w); tl(1, .35 * w); tl(2, .3 * w); tl(3, .25 * w);
    // strike: springs flat out, jaws wide, three foxes for one instant
    r.p('hips', 0, .2 * k, .46 * k); r.r('hips', -.12 * k); r.r('chest', -.16 * k); r.r('neck', .3 * k); r.r('head', -.18 * k); r.r('jaw', .75 * k); r.lr('arm', -1.35 * k, 0, .14 * k); r.lr('fore', -.05 * k); r.lr('paw', -.4 * k); r.lr('leg', 1.0 * k); r.lr('shin', -.45 * k); r.lr('hock', .5 * k); r.lr('ear', -.5 * k); tl(0, -.3 * k); tl(1, -.1 * k); tl(2, .1 * k);
    // fork, the lesser move: sits up tall, throws its head back and howls itself into three
    r.p('hips', s.shake * .01 * s.alt, -.1 * v, -.04 * v); r.r('hips', -.38 * v); r.lr('leg', -.55 * v, 0, .15 * v); r.lr('shin', .75 * v); r.lr('hock', -.3 * v); r.lr('arm', .3 * v); r.r('neck', .5 * v); r.r('head', .35 * v); r.lr('ear', -.4 * v); for (let q = 0; q < 4; q++) tl(q, .22 * v); r.r('hips', -.5 * j); r.p('hips', 0, .02 * j, .02 * j); r.lr('leg', -.3 * j, 0, .2 * j); r.lr('shin', .6 * j); r.lr('arm', -.7 * j, 0, .3 * j); r.lr('fore', .9 * j); const up = s.move == 'echo' ? -.2 : 1; r.r('neck', -.45 * j * up); r.r('head', -.65 * j * up); r.r('jaw', .65 * j); r.lr('ear', -.6 * j); for (let q = 0; q < 4; q++) tl(q, .15 * j, .25 * j * (q % 2 ? 1 : -1));
    // settle: lands, skids round, shakes itself back into one picture
    const jig = sin(t * 27) * o; r.p('hips', 0, -.05 * o, 0); r.r('hips', .06 * o, .12 * o, .05 * jig); r.r('chest', 0, 0, .09 * jig); r.r('head', 0, .1 * jig, .3 * jig); r.lr('arm', -.3 * o, 0, .1 * o); r.lr('fore', .25 * o); r.r('tail1', 0, .5 * jig); r.r('tail2', 0, .5 * jig);
    r.p('root', 0, .08 * max(0, h), -.26 * h); r.r('hips', -.3 * h, .3 * h * s.side, .2 * h * s.side); r.r('chest', -.2 * h, .3 * h * s.side, 0); r.r('head', -.3 * h, .5 * h * s.side, .3 * h * s.side); r.r('jaw', .5 * max(0, h)); r.lr('arm', -.8 * h, 0, .2 * h); r.lr('fore', .7 * h); r.lr('ear', -.7 * h); r.lr('leg', .3 * h); tl(0, .5 * h); tl(1, .4 * h);
    // dazed: haunches gone, front legs braced wide, head hanging, picture tearing
    const a = t * 2.4; r.p('hips', .012 * sin(a) * d, -.3 * d, -.02 * d); r.r('hips', -.42 * d, 0, .06 * sin(a) * d); r.lr('leg', -1.0 * d, 0, .35 * d); r.lr('shin', 1.2 * d); r.lr('hock', -.45 * d); r.r('chest', .14 * d, 0, .07 * cos(a) * d); r.lr('arm', .1 * d, 0, .34 * d); r.r('neck', .62 * d); r.r('head', .1 * d + .08 * cos(a) * d, .18 * sin(a) * d, .3 * cos(a) * d); r.r('jaw', .28 * d); r.lr('ear', -.2 * d, 0, -.6 * d); tl(0, -.35 * d); tl(1, .1 * d, .2 * d); tl(2, .05 * d, .3 * d); tl(3, .1 * d, .3 * d);
  }
};
