// Hex-Wall: a boar of molten brick, half way through its own burning wall. The depot boss is a larger one.
import { THREE, Build, M, FILM, shade, clamp, lerp, smooth, rng } from './hexling-kit.js';
import { pairs, blade } from './hexling-trim.js';
const { sin, cos, PI, abs, max, min, pow, hypot } = Math;

export const hexwall = {
  lesser: ['ember'], noFlash: -.3, height: 1.8, tall: 1.7, light: '#ff9a3a', glow: '#ff6a12', pace: 13, wind: 1, rimA: '#8fa8e0', rimB: '#ff8a3a', rim: 1.1, grain: 1.7, turn: .12,
  boss: { scale: 1.2, glow: '#ff8a1a', light: '#ffc25a', rim: 1.5 },
  anchors: { head: ['head', 0, 1.35, .3], muzzle: ['head', 0, .66, .98], chest: ['body', 0, .74, .1], hand: ['head', .15, .7, .9] },
  build(look) {
    const boss = look == 'boss', hot = boss ? 1.7 : 1;
    const b = new Build(pairs({ root: [null, 0, 0, 0], wall: ['root', 0, 0, -.42], wallL: ['wall', .4, 0, -.42], body: ['root', 0, .74, -.1], chest: ['body', 0, .76, .16], head: ['chest', 0, .82, .44], jaw: ['head', 0, .67, .58], earL: ['head', .13, .98, .46], armL: ['chest', .21, .62, .24], shinL: ['armL', .235, .36, .3], hoofL: ['shinL', .235, .12, .28], legL: ['body', .2, .5, -.3], footL: ['legL', .22, .22, -.3], mane: ['body', 0, 1.12, 0], maneF: ['chest', 0, 1.1, .22], fire: ['wall', 0, 1.3, -.42], ringF: ['wall', 0, .75, -.3], floorF: ['root', 0, 0, .5] }));
    const brick = M(boss ? '#4e1d14' : '#6e2a1c', .72, .02, 'brick', { e: 1.9 * hot }), hide = M(boss ? '#5a2015' : '#7d3020', .66, .02, 'magma', { e: .9 * hot }), deep = M(boss ? '#2f120e' : '#45180f', .7, .02, 'magma', { e: 1.2 * hot }), snout = M('#b0483a', .42, 0, 'skin'), ivory = M('#ead8b0', .3, .02, 'rind'), hoof = M('#2a1512', .4, .1), eye = M('#ffb02a', .2, 0, 'plain', { e: 3.2 }), ink = M('#120505', .5), lava = M('#ff6a14', .4, 0, 'plain', { e: 1.7 }), pink = M('#8a2c26', .6, 0, 'skin');
    const o = { mirror: true };
    b.sculpt(.0265, s => { // hump-shouldered barrel
      s.ball('body', [0, .74, -.18], [.3, .33, .36], brick); s.ball('body', [0, .84, .02], [.31, .34, .3], brick, { k: .08 }); s.ball('chest', [0, .7, .24], [.25, .26, .2], deep, { k: .06 }); s.ball('chest', [0, .92, .24], [.2, .2, .2], hide, { k: .08 });
      for (let i = 0; i < 6; i++) { const z = -.38 + i * .14; s.limb('body', [0, 1.09 + .07 * sin(i * .62), z], [0, 1.24 + .07 * sin(i * .62), z - .1], .055, .006, deep, { k: .03 }); }
    });
    b.sculpt(.0235, s => { // stacked shoulder armour and forelegs
      s.ball('armL', [.27, .7, .2], [.15, .2, .185], brick, { ...o, k: .01 }); s.box('armL', [.33, .8, .2], [.07, .07, .13], .03, hide, { ...o, k: .02, rot: [0, 0, -.4] }); s.limb('armL', [.25, .54, .26], [.24, .38, .3], .105, .08, brick, { ...o, k: .02 });
      s.post('shinL', [.236, .27, .295], .068, .085, .095, .03, brick, { ...o, k: .01 }); s.box('shinL', [.24, .345, .35], [.062, .042, .035], .02, hide, { ...o, k: .012 }); s.ring('shinL', [.236, .18, .29], .062, .024, deep, { ...o, k: .01 });
      s.limb('hoofL', [.236, .13, .29], [.236, .06, .31], .066, .078, hide, { ...o, k: .012 }); for (const x of [-.034, .034]) s.box('hoofL', [.236 + x, .045, .355], [.03, .044, .06], .018, hoof, { ...o, k: .006, rot: [-.15, 0, 0] });
      s.limb('legL', [.2, .55, -.3], [.22, .26, -.28], .14, .08, brick, o); s.limb('footL', [.22, .24, -.29], [.22, .06, -.25], .068, .07, hide, { ...o, k: .01 }); for (const x of [-.03, .03]) s.box('footL', [.22 + x, .042, -.2], [.028, .042, .055], .018, hoof, { ...o, k: .006 });
    });
    b.sculpt(.0175, s => { // head
      s.ball('head', [0, .84, .46], [.185, .18, .19], hide); s.limb('head', [0, .82, .55], [0, .7, .8], .145, .095, hide, { k: .05 }); s.box('head', [0, .9, .6], [.075, .045, .14], .03, deep, { k: .03, rot: [.45, 0, 0] }); s.ball('head', [.12, .74, .52], [.085, .1, .11], hide, { ...o, k: .03 });
      s.limb('head', [.03, .925, .63], [.145, .955, .53], .034, .036, deep, { ...o, k: .015 }); s.ball('head', [.098, .885, .625], [.042, .026, .034], ink, { cut: true, k: .01, rot: [0, .5, .3], mirror: true });
      s.post('head', [0, .695, .855], .098, .086, .035, .02, snout, { k: .02, rot: [PI / 2 + .25, 0, 0] }); s.ball('head', [.038, .7, .895], [.021, .03, .03], ink, { cut: true, k: .008, mirror: true }); for (const z of [.7, .75, .8]) s.limb('head', [-.07, .81 - (z - .7) * .5, z], [.07, .81 - (z - .7) * .5, z], .011, .011, deep, { cut: true, k: .01 });
      s.limb('head', [-.09, .625, .7], [.09, .625, .7], .035, .035, ink, { cut: true, k: .01 });
      s.limb('jaw', [0, .63, .52], [0, .555, .76], .1, .062, hide, { k: .01 }); s.ball('jaw', [0, .605, .7], [.056, .022, .1], pink, { cut: true, k: .01 });
      // tusks: a great pair from the jaw, a smaller one above
      s.limb('jaw', [.085, .6, .7], [.165, .63, .8], .034, .03, ivory, { ...o, k: .008 }); s.limb('jaw', [.165, .63, .8], [.185, .755, .85], .03, .018, ivory, { ...o, k: .012 }); s.limb('jaw', [.185, .755, .85], [.155, .86, .83], .018, .003, ivory, { ...o, k: .01 }); s.limb('head', [.095, .68, .74], [.14, .655, .81], .024, .018, ivory, { ...o, k: .008 }); s.limb('head', [.14, .655, .81], [.15, .72, .86], .018, .003, ivory, { ...o, k: .008 });
      for (const [x, z] of [[.05, .77], [.02, .79]]) s.limb('jaw', [x, .58, z], [x, .635, z + .012], .013, .003, ivory, { ...o, k: .004 });
      s.limb('earL', [.13, .97, .45], [.235, 1.12, .4], .062, .012, hide, { ...o, k: .02 }); s.ball('earL', [.185, 1.045, .455], [.03, .062, .024], pink, { cut: true, k: .012, rot: [.1, 0, -.6], mirror: true });
      if (boss) { s.limb('head', [.12, .98, .5], [.24, 1.14, .62], .045, .034, ink, { ...o, k: .012 }); s.limb('head', [.24, 1.14, .62], [.22, 1.32, .74], .034, .003, ink, { ...o, k: .012 }); }
    });
    b.both(() => { b.ball('head', .03, eye, { at: [.096, .885, .61], scale: [1.2, .6, .6], rot: [0, .5, .3], seg: 14 }); for (let i = 0; i < 6; i++) blade(b, 'chest', [.1 + i * .012, .98 - i * .07, .3], [.1, .05, -.07], [0, .8, .6], .03, deep, { nv: 3, nu: 2, ridge: .5 }); });
    // the wall it breaks through: every brick is its own block, ragged on top, glowing round the hole
    const R = rng(boss ? 9 : 4), BW = .235, BH = .1, T = .15, red = ['#8a4434', '#77392c', '#9a4f3c', '#6b3026', '#a55a45'].map(c => M(boss ? shadeHex(c, .72) : c, .82, 0, 'leather')), soot = M('#3a1a14', .85, 0, 'leather');
    for (let j = 0; j < 17; j++) for (let i = -4; i <= 4; i++) {
      const x = i * (BW + .012) + (j % 2 ? BW / 2 : 0), y = .055 + j * (BH + .009), top = 1.36 + .3 * sin(x * 2.1 + 1.2) + .1 * sin(x * 9), e = hypot(x / .43, (y - .78) / .54); if (abs(x) > .93 || y > top || e < .94) continue;
      const near = e < 1.22, z = -.42 + (R() - .5) * .035 - (near ? .02 : 0) + (near ? R() * .1 : 0), n = x > .05 ? 'wallL' : x < -.05 ? 'wallR' : 'wall', w = BW / 2 - .012, H = BH / 2 - .009;
      b.plate(n, [[-w, -H], [w, -H], [w, H], [-w, H]], T - .02, near && R() < .7 ? M('#8a2f18', .75, 0, 'magma', { e: 1.5 }) : e < 1.5 && R() < .35 ? soot : red[Math.floor(R() * 5)], { at: [x, y, z], rot: [(R() - .5) * .06 + (near ? (R() - .5) * .3 : 0), (R() - .5) * .07, (R() - .5) * (near ? .22 : .035)], bevel: .009, steps: 1 });
    }
    b.sheet('wall', (u, v) => { const a = u * PI * 2, q = lerp(.98, 1.32, v); return [sin(a) * .43 * q, max(.01, .78 + cos(a) * .54 * q), -.43]; }, 40, 1, lava, { thick: .05 }); // molten mortar round the hole
    b.see(() => {
      const F = FILM('#ff7a1a', 1, 1), tongue = (bone, x, y, z, H, W, ph, face = 0) => b.sheet(bone, (u, v) => { const g = (u - .5) * 2 * W * pow(1 - v * .7, .8); return [x + g * cos(face), y + v * H, z + g * sin(face) - .07 * v]; }, 3, 7, F, { single: true, sway: .06, ph });
      const big = boss ? 1.45 : 1; for (let i = 0; i < 7; i++) { const z = -.42 + i * .125; tongue(i < 5 ? 'mane' : 'maneF', 0, 1.06 + .07 * sin(i * .7), z, (.34 + .08 * sin(i * 2.4)) * big, .15, i * 1.7, PI / 2); tongue(i < 5 ? 'mane' : 'maneF', (i % 2 ? .05 : -.05), 1.05 + .07 * sin(i * .7), z, .27 * big, .13, i * 2.3); }
      for (let i = 0; i < 12; i++) { const a = -2.2 + i * .4; tongue('ringF', sin(a) * .45, .74 + cos(a) * .55, -.3, .3 * big, .13, i * 1.3); }
      for (const x of [-.72, -.5, -.28, .1, .42, .66]) tongue('fire', x, 1.32 + .3 * sin(x * 2.1 + 1.2), -.42, (.26 + .12 * abs(sin(x * 7))) * (boss ? .8 : 1), .12, x * 9);
      for (let i = 0; i < 8; i++) tongue('floorF', -.5 + i * .145, .0, .02 + .05 * sin(i * 2), (.2 + .1 * abs(sin(i * 1.9))) * big, .1, i * 2.1);
      tongue('head', .03, .7, .93, .001, .001, 0);
    });
    return b.finish();
  },
  motes: { n: 34, c: ['#ffb02a', '#ff6a12', '#ffd76a'], heat: 2.6, at(i, s, q, o) { const v = (s.t * (.35 + q[0] * .5) + q[1]) % 1, a = q[2] * 6.28; if (i % 4 == 0) { o.x = (q[2] - .5) * .5 * (1 + v); o.y = .66 + v * .25; o.z = .95 + v * (.35 + s.w * .4); o.s = (.008 + .012 * q[0]) * (1 - v); } else { o.x = cos(a) * .55 + sin(s.t * 3 + i) * .05; o.y = .5 + sin(a) * .4 + v * (.9 + .5 * s.w) * (1 - s.d * .6); o.z = -.3 + q[3] * .5; o.s = (.009 + .017 * q[0]) * (1 - v) * (1 + s.w); } o.a = v * 9; } },
  pose(r, s) {
    const { t, w, k, o, h, d, m, f, sd, ph, v, j } = s, i = (1 - d) * (1 - w) * (1 - k)* (1 - s.v) * (1 - s.j), b = sin(t * 1.8), snort = pow(max(0, sin(t * 1.15)), 8) * i, paw = smooth(.55, 1, sin(t * .7)) * i;
    // idle: snorts, tosses its tusks, and rakes the floor with one hoof
    r.p('body', 0, .012 * b, 0); r.s('chest', 1 + .02 * b + .04 * snort); r.r('body', .02 * b, .04 * sin(t * .8) * i, 0); r.r('head', .1 + .05 * b - .22 * snort, .24 * sin(t * .75) * i, .1 * sin(t * 1.1) * i); r.r('jaw', .08 + .25 * snort + .03 * sin(t * 4)); r.r('earL', 0, 0, -.4 * pow(max(0, sin(t * 2.3)), 12)); r.r('earR', 0, 0, .4 * pow(max(0, sin(t * 1.9 + 2)), 12)); r.r('armR', (-.5 + .55 * sin(t * 7)) * paw); r.r('shinR', (.65 - .3 * sin(t * 7)) * paw); r.r('legL', .06 * b); r.r('legR', -.06 * b);
    for (const [n, q] of [['mane', 0], ['maneF', 1], ['fire', 2], ['ringF', 3], ['floorF', 4]]) r.s(n, 1, 1 + .12 * sin(t * 6 + q * 1.7), 1);
    if (m > .01) { const a = sin(ph); r.p('body', 0, .08 * abs(cos(ph)) * m, 0); r.r('body', .1 * sin(ph * 2) * m, 0, -.12 * sd * m); r.r('armL', -.75 * a * m); r.r('armR', .75 * a * m); r.r('shinL', .6 * max(0, a) * m); r.r('shinR', .6 * max(0, -a) * m); r.r('legL', .6 * a * m); r.r('legR', -.6 * a * m); r.r('mane', -.4 * f * m); r.r('wall', .1 * f * m, 0, 0); }
    // wind-up: hauls back into the hole, head down between its shoulders, hooves dug in, fire roaring up behind
    r.p('body', s.shake * .014, -.07 * w, -.27 * w); r.r('body', -.1 * w); r.r('chest', .16 * w); r.r('head', .42 * w); r.p('head', 0, -.03 * w, -.05 * w); r.r('jaw', .12 * w); r.lr('arm', -.62 * w, 0, .14 * w); r.lr('shin', .3 * w); r.lr('hoof', .2 * w); r.lr('leg', .45 * w); r.lr('foot', -.3 * w); r.lr('ear', .5 * w, 0, .3 * w); r.s('mane', 1 + .1 * w, 1 + .8 * w, 1); r.s('maneF', 1, 1 + .7 * w, 1); r.s('ringF', 1 + .06 * w, 1 + .3 * w, 1); r.s('fire', 1, 1 + .8 * w, 1); r.s('floorF', 1, 1 - .3 * w, 1);
    const dig = sin(w * PI * 4) * (1 - k) * (w < .97 ? 1 : 0), dr = max(0, dig), dl = max(0, -dig); r.r('armR', -.7 * dr); r.r('shinR', 1.1 * dr); r.r('armL', -.7 * dl); r.r('shinL', 1.1 * dl); r.r('body', 0, .08 * dig, .07 * dig); r.r('head', 0, .16 * dig, .14 * dig); // digs at the floor, one hoof and then the other
    // strike: bursts through, tusks ripping upwards, the wall blown open like doors
    r.p('body', 0, .1 * k, .52 * k); r.r('body', -.18 * k); r.r('chest', -.1 * k); r.r('head', -.62 * k); r.p('head', 0, .04 * k, .06 * k); r.r('jaw', .55 * k); r.lr('arm', -1.05 * k, 0, .12 * k); r.lr('shin', .75 * k); r.lr('hoof', .3 * k); r.lr('leg', .75 * k); r.lr('foot', .2 * k); r.lr('ear', -.4 * k); r.r('wallL', 0, .32 * k, 0); r.r('wallR', 0, -.32 * k, 0); r.r('wall', .06 * k); r.s('ringF', 1 + .2 * k, 1 + .3 * k, 1); r.r('mane', -.7 * k); r.r('maneF', -.5 * k); r.s('floorF', 1 + .2 * k, 1 + 1.3 * k, 1); r.p('floorF', 0, 0, .25 * k);
    r.s('head', 1.13);
    // ember, the lesser move: swallows a breath, then coughs fire along the lane without leaving its wall
    r.s('chest', 1 + .14 * v); r.r('head', -.5 * v); r.r('jaw', .1 * v); r.p('body', s.shake * .01 * s.alt, .02 * v, -.1 * v); r.s('mane', 1, 1 + .45 * v, 1); r.p('body', 0, 0, .14 * j); r.r('chest', .16 * j); r.r('head', .16 * j); r.p('head', 0, -.03 * j, .09 * j); r.r('jaw', .75 * j); r.s('chest', 1 - .06 * j); r.lr('ear', .5 * j); r.lr('arm', .2 * j); r.s('floorF', 1, 1 + .5 * j, 1);
    // settle: slides, shakes brick dust off
    r.r('body', 0, 0, .07 * sin(t * 24) * o); r.r('head', .1 * o, 0, .26 * sin(t * 24 - .8) * o); r.lr('ear', 0, 0, .3 * sin(t * 24) * o); r.lr('arm', -.2 * o); r.lr('shin', .15 * o); r.p('body', 0, -.03 * o, 0);
    r.p('body', 0, .04 * h, -.2 * h); r.r('body', -.2 * h, .14 * h * s.side, .1 * h * s.side); r.r('head', -.35 * h, .45 * h * s.side, .2 * h * s.side); r.r('jaw', .4 * max(0, h)); r.r('armL', -.5 * h); r.r('armR', -.3 * h); r.r('wall', -.08 * h, 0, .03 * h * s.side); r.s('mane', 1, 1 + .5 * h, 1);
    // dazed: down on its knees, tusks in the floor, wall sagging, fires nearly out
    const a = t * 1.9; r.p('body', .015 * sin(a) * d, -.2 * d, .06 * d); r.r('body', .24 * d, 0, .06 * sin(a) * d); r.lr('arm', -1.0 * d, 0, .2 * d); r.lr('shin', 2.0 * d); r.lr('hoof', .3 * d); r.lr('leg', -.12 * d); r.r('head', .02 * d + .06 * cos(a) * d, .16 * sin(a) * d, .24 * cos(a) * d); r.r('jaw', .3 * d); r.lr('ear', .3 * d, 0, -.7 * d); r.s('mane', 1 - .3 * d, 1 - .65 * d, 1); r.s('maneF', 1 - .3 * d, 1 - .65 * d, 1); r.s('fire', 1 - .1 * d, 1 - .7 * d, 1); r.s('ringF', 1, 1 - .5 * d, 1); r.s('floorF', 1, 1 - .75 * d, 1); r.r('wallL', -.03 * d, .04 * d, -.035 * d); r.r('wallR', .02 * d, -.03 * d, .03 * d);
  }
};
function shadeHex(c, k) { return '#' + [1, 3, 5].map(i => Math.round(parseInt(c.slice(i, i + 2), 16) * k).toString(16).padStart(2, '0')).join(''); }
