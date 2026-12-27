// The five people who walk the streets. Each is a build, a face, a head of hair and an outfit.
import { createBody, joints, BONE, place, smooth, lerp, clamp, mix, dark, pale } from './carrier-body.js';

const TAU = Math.PI * 2, GREY = '#3a3b46';
const dip = (y, at, blur) => Math.exp(-(((y - at) / blur) ** 2));
/** Hair at the hairline: low at the back, sideburns, up over the brow. */
const hairline = (front, side, back) => a => { const f = Math.abs(a - .5) * 2; return f < .32 ? front : f < .52 ? lerp(front, side, smooth(.32, .50, f)) : lerp(side, back, smooth(.56, .80, f)); };

const jogger = (F, c, { fat = 1, cuff = c, seams = true } = {}) => {
  const ink = F.inkOf(c), shade = F.shadeOf(c), hips = F.P.sheet('hips', .82, 1.06); hips.fill(c); hips.line([[.5, 1.06], [.5, .86]], ink, 5); hips.line([[.33, 1.02], [.27, .93]], ink, 4); hips.line([[.67, 1.02], [.73, .93]], ink, 4); for (const s of [-1, 1]) hips.fold(.5 + s * .02, .885, s * .12, .035, .12, shade);
  F.hips = F.torso([[.845, .035, .05, .06], [.865, .118, .092, .105], [.93, .163 * lerp(1, fat, .3), .110, .128], [.99, .160, .106, .118], [1.05, .150, .100, .104]], { sheet: hips, n: 14 });
  F.legs = {};
  for (const s of [1, -1]) {
    const S = s > 0 ? 'L' : 'R', q = F.P.sheet('leg' + S, .06, .98); q.fill(c); q.creases(F.r, .53, .10, 9, shade, ink); q.creases(F.r, .24, .11, 13, shade, ink); q.creases(F.r, .84, .07, 5, shade, ink);
    if (seams) { q.line([[.5 + s * .24, .98], [.5 + s * .25, .16]], ink, 3.5); q.line([[.5, .40], [.5, .60]], shade, 5); }
    q.rib(.06, .165, cuff, 22);
    F.legs[s] = F.leg(s, q, { rows: [[.99, .060, .075, .085], [.95, .084 * fat, .092, .104], [.88, .088 * fat, .094, .104, .004], [.78, .084 * fat, .092, .094, .004], [.66, .076 * fat, .086, .080], [.55, .070 * fat, .080, .070], [.49, .069 * fat, .076, .070], [.40, .069 * fat, .070, .082, 0, -.004], [.30, .068 * fat, .068, .080, 0, -.006], [.22, .066 * fat, .066, .070, 0, -.005], [.175, .056, .056, .060], [.155, .043, .046, .046], [.12, .041, .044, .044], [.095, .038, .040, .042]],
      fold: (a, y) => F.crease(.14, .34, .0085, 80)(a, y) + F.crease(.44, .62, .0045)(a, y) + F.crease(.80, .95, .003)(a, y) });
  }
  return F.legs;
};
const legging = (F, c, side, { flare = 1 } = {}) => {
  const ink = F.inkOf(c), hips = F.P.sheet('hips', .82, 1.06); hips.fill(c); for (const s of [-1, 1]) hips.poly([[.5 + s * .17, 1.06], [.5 + s * .33, 1.06], [.5 + s * .33, .82], [.5 + s * .22, .82]], side, ink, 4); hips.line([[.5, 1.0], [.5, .85]], ink, 3); hips.line([[.40, .97], [.5, .925], [.60, .97]], ink, 3); hips.band(1.022, 1.06, dark(c, .25));
  F.hips = F.torso([[.845, .035, .05, .06], [.865, .122, .088, .108], [.925, .172 * flare, .100, .130], [.985, .160 * flare, .098, .114], [1.05, .128, .088, .086]], { sheet: hips, n: 16 });
  F.legs = {};
  for (const s of [1, -1]) {
    const S = s > 0 ? 'L' : 'R', q = F.P.sheet('leg' + S, .06, .98); q.fill(c); const o = d => .5 + s * d;
    q.poly([[o(.14), .98], [o(.36), .98], [o(.34), .72], [o(.27), .60], [o(.20), .72]], side, ink, 4); q.poly([[o(.30), .46], [o(.42), .40], [o(.38), .14], [o(.31), .14]], side, ink, 4);
    q.poly([[.43, .575], [.57, .575], [.60, .53], [.56, .455], [.5, .435], [.44, .455], [.40, .53]], dark(c, .28), ink, 4); q.line([[.46, .56], [.54, .56]], pale(c, .25), 3);
    q.line([[o(-.2), .85], [o(-.05), .74], [o(.2), .72]], ink, 3); q.creases(F.r, .50, .05, 4, F.shadeOf(c), ink); q.creases(F.r, .17, .04, 4, F.shadeOf(c), ink); q.band(.06, .10, F.o.skin); q.band(.10, .125, dark(c, .3));
    F.legs[s] = F.leg(s, q, { rows: [[.99, .058, .070, .085], [.95, .080, .084, .104], [.88, .084 * flare, .086, .100, .004], [.78, .077 * flare, .083, .086, .003], [.66, .065, .074, .070], [.56, .054, .062, .056], [.50, .051, .060, .054], [.45, .048, .054, .058], [.36, .051, .048, .072, 0, -.006], [.28, .046, .044, .064, 0, -.006], [.20, .037, .038, .048, 0, -.004], [.14, .031, .034, .038], [.10, .030, .033, .038], [.085, .030, .033, .038]] });
  }
  return F.legs;
};
const sleeves = (F, c, { fat = 1, cuff = GREY, yoke, stripe, draw } = {}) => {
  F.sleeve = {};
  for (const s of [1, -1]) {
    const S = s > 0 ? 'L' : 'R', q = F.P.sheet('arm' + S, .88, 1.50), ink = F.inkOf(c), shade = F.shadeOf(c), o = d => .5 + s * d; q.fill(c);
    q.creases(F.r, 1.155, .09, 11, shade, ink); q.creases(F.r, 1.00, .06, 9, shade, ink);
    if (yoke) q.poly([[-.1, 1.51], [1.1, 1.51], [1.1, 1.37], [o(.25), 1.33], [-.1, 1.37]], yoke, ink, 5);
    if (stripe) q.poly([[o(.20), 1.34], [o(.30), 1.34], [o(.30), .97], [o(.20), .97]], stripe, ink, 3.5);
    draw?.(q, o, s); q.rib(.88, .952, cuff, 20);
    F.sleeve[s] = F.arm(s, q, { rows: [[1.470, .014, .02, .02, -.052], [1.460, .036, .042, .044, -.042], [1.436, .056 * fat, .060 * fat, .062 * fat, -.022], [1.395, .067 * fat, .068 * fat, .071 * fat, -.006], [1.33, .070 * fat, .069 * fat, .072 * fat], [1.25, .066 * fat, .064 * fat, .070 * fat], [1.17, .062 * fat, .060 * fat, .069 * fat], [1.09, .063 * fat, .063 * fat, .064 * fat], [1.02, .062 * fat, .063 * fat, .062 * fat], [.965, .056 * fat, .057 * fat, .056 * fat], [.947, .043], [.915, .041], [.905, .039], [.902, .028]],
      fold: (a, y) => F.crease(1.05, 1.25, .0065, 105)(a, y) + F.crease(.95, 1.06, .0065, 120)(a, y) });
  }
};
const belt = (F, form, y, col, w = .036) => { F.strap(form, [[0, y], [.125, y], [.25, y], [.375, y], [.5, y], [.625, y], [.75, y], [.875, y], [1, y]], w, col, { up: .004, n: 40 }); F.pocket(form, .5, y, .058, .044, .016, '#8b93a4', { draw: (c, l) => { c.strokeRect(20, 26, 88, 76); c.fillStyle = l; c.fillRect(56, 26, 16, 76); }, up: .006 }); };
const collar = (F, rows, col, lining, gap = .03) => { const v = F.P.flat(col); return F.coat(rows, { gap: () => gap, sheet: { map: v }, lining: F.P.flat(lining)(), thick: .010, n: 10, cols: 30, bones: p => F.chain(p[1], [[BONE.chest]]) }); };

export const CAST = {
  kai: {
    name: 'Kai', tall: 1, sh: .186, hip: .092, seed: 11, wrist: true, jaw: 1.02, walk: { swing: 1.05, sway: .8 },
    build(F, c) {
      const ink = F.inkOf(c.coat), shade = F.shadeOf(c.coat);
      jogger(F, GREY, { cuff: '#2c2d37' }); F.shoes({ upper: '#5d5a45', sole: '#2b2a2b', trim: '#77735a', high: .170 });
      const tee = F.P.sheet('shirt', .92, 1.52); tee.fill('#e9e6e2'); tee.creases(F.r, 1.08, .12, 7, '#bdb8c4', '#8d8798'); tee.band(1.468, 1.52, '#cfcad2'); tee.line([[.36, 1.468], [.5, 1.455], [.64, 1.468]], '#8d8798', 4);
      F.torso([[.93, .150, .108, .11], [1.05, .150, .106, .105], [1.18, .155, .112, .11], [1.30, .165, .118, .112], [1.38, .160, .100, .10], [1.44, .115, .074, .085], [1.475, .068, .060, .066], [1.485, .058, .052, .058]], { sheet: tee });
      const j = F.P.sheet('coat', .90, 1.50); j.fill(c.coat); j.creases(F.r, 1.02, .07, 16, shade, ink); j.creases(F.r, 1.22, .10, 10, shade, ink);
      j.poly([[-1, 1.51], [2, 1.51], [2, 1.345], [.78, 1.37], [.62, 1.30], [.5, 1.335], [.38, 1.30], [.22, 1.37], [-1, 1.345]], GREY, ink, 6);
      for (const s of [-1, 1]) j.poly([[.5 + s * .02, .95], [.5 + s * .16, .95], [.5 + s * .13, 1.10], [.5 + s * .055, 1.17]], GREY, ink, 5);
      for (const s of [-1, 1]) { const o = d => .5 + s * d; j.poly([[o(.02) - .5, .95], [o(.20) - .5, .95], [o(.17) - .5, 1.08], [o(.02) - .5, 1.15]], GREY, ink, 5); j.line([[o(.10) - .5, .98], [o(.135) - .5, 1.06]], pale(c.coat, .2), 11); j.line([[o(.026) - .5, .93], [o(.026) - .5, 1.5]], '#c9ccd6', 7, false); }
      j.line([[.5, 1.34], [.5, 1.10]], ink, 4); j.rib(.90, .952, '#2e2f39', 70);
      const g = y => lerp(.052, .092, smooth(1.05, 1.42, y));
      const form = F.coat([[.905, .150, .112, .116], [.93, .168, .124, .130], [.955, .186, .140, .148], [1.02, .192, .146, .150], [1.14, .188, .142, .142], [1.27, .192, .146, .140], [1.36, .184, .130, .130], [1.42, .150, .104, .112], [1.465, .105, .084, .096], [1.485, .088, .076, .086]], { sheet: j, gap: g, lining: F.P.flat('#2a2530')(), thick: .014, fold: (a, y) => F.crease(.95, 1.10, .006, 90)(a, y) + F.crease(1.14, 1.3, .003)(a, y) });
      sleeves(F, c.coat, { fat: 1.08, yoke: GREY, cuff: '#2e2f39' }); F.pocket(F.sleeve[1], .74, 1.29, .060, .074, .018, GREY, { bones: F.onArm(1) }); F.pocket(F.sleeve[-1], .26, 1.29, .060, .074, .018, GREY, { bones: F.onArm(-1) });
      F.hood(c.coat, '#2a2530'); for (const s of [-1, 1]) F.k.rope([[s * .052, 1.425, .118], [s * .060, 1.36, .152], [s * .058, 1.295, .158]], { n: 8, cols: 6, size: () => [.004, .004], out: () => [0, 0, 1], uv: F.P.flat('#2a2530'), bones: F.onTorso, line: .7 });
      // the sling bag across the chest
      F.strap(form, [[.30, 1.452, .010], [.375, 1.39, .008], [.44, 1.30, .012], [.52, 1.20, .016], [.62, 1.10, .010], [.75, 1.04, .006], [.90, 1.09, .006], [1.04, 1.22, .006], [1.16, 1.36, .008], [1.26, 1.452, .012]], .036, '#2b2c36', { n: 60 });
      F.pocket(form, .535, 1.175, .205, .098, .058, '#34353f', { turn: -.80, soft: .36, up: .018, out: [.10, 0, 1], draw(q, l) { q.fillStyle = '#43444f'; q.fillRect(0, 0, 128, 40); q.beginPath(); q.moveTo(0, 42); q.lineTo(128, 42); q.stroke(); q.fillStyle = c.coat; q.fillRect(80, 58, 24, 24); q.fillRect(14, 60, 10, 34); q.strokeStyle = l; q.strokeRect(40, 56, 28, 50); } });
      for (const s of [1, -1]) { F.pocket(F.legs[s], .5 + s * .235, .70, .115, .150, .032, '#42434f', { bones: F.onLeg(s) }); F.k.rope([[s * .055, .955, .122], [s * .062, .88, .122], [s * .060, .80, .112]], { n: 8, cols: 6, size: () => [.010, .003], square: 5, out: () => [0, 0, 1], uv: (a, t) => F.P.flat(t > .86 ? c.coat : '#24252e')(), bones: F.onLeg(s), line: .8 }); }
      F.hands('#2b2c36'); F.device({ hand: 1, wrist: true, col: '#272a35' });
      F.face({ eye: '#7d6a35', brow: dark(c.hair, .35), mouth: 'grin', tilt: .0022, thick: .0062, blush: .22 });
      F.hairInk(c.hair); F.cap(hairline(.178, .098, .040), (a, t) => lerp(.004, .022, smooth(0, .4, t)), F.hairMap);
      const R = F.r, on = F.on, tuft = (a, y0, y1, up, flick, w) => { const tw = (R() - .35) * .07; F.lock([on(a, y0, .004), on((a + tw * .3 + 1) % 1, lerp(y0, y1, .45), up), on((a + tw + 1) % 1, y1, up + flick)], w, .011, { n: 13 }); };
      for (let i = 0; i < 17; i++) { const a = (i + R() * .4) / 17, f = Math.abs(a - .5); if (f > .15) tuft(a, .165, f < .30 ? .092 : .048 + R() * .012, .016, .008 + R() * .010, .028); }
      for (let i = 0; i < 15; i++) { const a = (i + .5 + R() * .4) / 15, f = Math.abs(a - .5); tuft(a, .204, f < .16 ? .162 : .112 + R() * .016, .024, .014 + R() * .014, .032); }
      for (let i = 0; i < 12; i++) tuft((i + R() * .5) / 12, .226, .168 + R() * .014, .034, .020 + R() * .012, .032);
      for (let i = 0; i < 9; i++) { const z = .050 - (i % 5) * .030, x = (i < 5 ? -.022 : .020) + R() * .010; F.lock([[x, .214, z], [x + .006, .250, z + .006], [x + .030 + R() * .014, .268 + R() * .014, z + .026]], .027, .013); }
      for (const [x, tip, len] of [[-.052, -.070, .064], [-.032, -.046, .058], [-.010, -.020, .050], [.012, .022, .058], [.034, .050, .056], [.054, .074, .068]]) F.lock([[x, .206, .060], [x * 1.05 + .006, .204, .100], [tip, .186 - len * .45, .106], [tip - .004, .188 - len, .097]], .021, .008);
    }
  },
  lin: {
    name: 'Lin', tall: .945, sh: .164, hip: .088, seed: 23, head: 1.10, neck: .045, jaw: .88, nose: 1.08, lips: 1.35, tail: [0, 1.775, -.085], tail2: [0, 1.69, -.175], tail3: [0, 1.57, -.185], walk: { swing: .95, sway: 1.35 }, device: { hand: 1 },
    build(F, c) {
      const navy = '#262545', ink = F.inkOf(c.coat), shade = F.shadeOf(c.coat), lit = pale(c.coat, .22);
      legging(F, navy, c.coat, { flare: 1.02 }); F.shoes({ upper: mix(c.coat, '#4b4468', .35), sole: '#d9d3e6', trim: lit, high: .185, chunky: .92 });
      const under = F.P.sheet('shirt', .92, 1.56); under.fill('#1f1e36'); under.rib(1.47, 1.56, '#262545', 40);
      F.torso([[.99, .128, .090, .086], [1.08, .122, .088, .084], [1.2, .135, .10, .095], [1.36, .140, .095, .095], [1.45, .085, .064, .072], [1.475, .060, .054, .058], [1.515, .053, .047, .053], [1.522, .046, .04, .046]], { sheet: under });
      const j = F.P.sheet('coat', 1.02, 1.50); j.fill(c.coat); j.creases(F.r, 1.10, .05, 14, shade, ink); j.creases(F.r, 1.26, .06, 7, shade, ink);
      j.poly([[-1, 1.51], [2, 1.51], [2, 1.40], [.82, 1.385], [.68, 1.31], [.32, 1.31], [.18, 1.385], [-1, 1.40]], navy, ink, 5); for (const s of [-1, 1]) { j.poly([[s * .05, 1.02], [s * .015, 1.02], [s * .015, 1.45], [s * .05, 1.45]], navy, ink, 4); j.poly([[.5 + s * .10, 1.05], [.5 + s * .20, 1.05], [.5 + s * .24, 1.25], [.5 + s * .12, 1.31]], lit, ink, 4); j.line([[s * .09, 1.35], [s * .16, 1.20], [s * .15, 1.08]], pale(c.coat, .55), 4); }
      j.line([[0, 1.02], [0, 1.5]], '#cfcbe2', 8, false); j.rib(1.02, 1.062, navy, 60);
      const form = F.coat([[1.028, .118, .084, .082], [1.045, .138, .102, .098], [1.075, .150, .114, .108], [1.14, .148, .118, .106], [1.23, .156, .132, .110], [1.30, .160, .134, .112], [1.37, .156, .112, .108], [1.425, .125, .086, .096], [1.46, .085, .068, .080], [1.472, .074, .062, .072]], { sheet: j, gap: y => lerp(.004, .03, smooth(1.36, 1.47, y)), lining: F.P.flat('#33234f')(), fold: (a, y) => F.crease(1.06, 1.17, .005, 110)(a, y) });
      collar(F, [[1.440, .088, .072, .080], [1.475, .080, .070, .074], [1.515, .083, .080, .074], [1.540, .088, .090, .078]], c.coat, navy, .07);
      sleeves(F, c.coat, { fat: .90, yoke: navy, cuff: navy, stripe: lit }); F.pocket(F.sleeve[-1], .25, 1.30, .050, .064, .018, mix(c.coat, navy, .35), { bones: F.onArm(-1) });
      for (const s of [-1, 1]) F.strap(form, [[.5 + s * .055, 1.445, .010], [.5 + s * .10, 1.38, .008], [.5 + s * .125, 1.28, .006], [.5 + s * .17, 1.19, .005], [.5 + s * .27, 1.13, .004], [.5 + s * .38, 1.16, .004], [.5 + s * .44, 1.30, .004], [.5 + s * .43, 1.42, .008]], .026, '#34304e', { n: 36 });
      F.strap(form, [[.385, 1.318, .008], [.45, 1.318, .008], [.55, 1.318, .008], [.615, 1.318, .008]], .018, '#34304e'); F.pocket(form, .5, 1.318, .034, .028, .014, '#8b93a4', { up: .010 });
      F.pocket(form, 1, 1.27, .175, .205, .070, mix(c.coat, navy, .55), { up: .008, soft: .34 }); F.pocket(form, 1, 1.225, .120, .085, .028, mix(c.coat, navy, .3), { up: .072 });
      belt(F, F.hips, 1.012, '#312e44'); F.pocket(F.hips, .27, .985, .070, .085, .040, mix(c.coat, navy, .3)); F.pocket(F.hips, .73, .985, .062, .078, .038, mix(c.coat, navy, .3));
      F.strap(F.legs[-1], [[0, .765], [.25, .775], [.5, .765], [.75, .755], [1, .765]], .024, '#312e44', { bones: F.onLeg(-1), n: 24 }); F.pocket(F.legs[-1], .24, .765, .070, .150, .042, mix(c.coat, navy, .45), { bones: F.onLeg(-1) }); F.strap(F.hips, [[.40, 1.0], [.33, .95], [.27, .89]], .020, '#312e44', { n: 10 });
      F.hands('#25233c'); F.device({ hand: 1, col: pale(c.coat, .15), glow: '#8fe6ff' });
      F.face({ eye: '#6b4a22', brow: '#24161a', mouth: 'line', smile: .0022, lip: mix(c.skin, '#7d1f35', .45), wide: .0175, tilt: .0030, thick: .0048, lash: 2.1, slant: .0018, blush: .10 });
      F.hairInk(c.hair); const R = F.r, on = F.on; // rows of twists drawn back to a tie, then hanging free
      F.cap(hairline(.182, .115, .052), (a, t) => .004 + .006 * smooth(0, .3, t) + .0045 * Math.abs(Math.sin(a * TAU * 11)), (a, t) => F.hairMap(a * 11 % 1, t));
      const tie = [0, .205, -.092];
      for (let i = 0; i < 20; i++) { const a = i / 20, e = hairline(.184, .118, .056)(a), p = on(a, e, .004), q = on(a, lerp(e, .23, .45), .013), m = [lerp(q[0], tie[0], .55), Math.max(q[1], tie[1]) + .012, lerp(q[2], tie[2], .55)]; F.k.rope([p, q, m, tie], { n: 14, cols: 7, size: t => [.0098 + .0016 * Math.sin(t * 60), .0098 + .0016 * Math.sin(t * 60)], out: v => [v[0], .1, v[2]], uv: (u, t) => F.hairMap(u, t * 6 % 1), bones: F.only(BONE.head), m: F.headM(), line: .7 }); }
      F.headPad(.062, .062, .040, [0, .212, -.100], [0, .55, -1], { soft: .8, uv: F.P.flat(c.coat), turn: 0 });
      for (let i = 0; i < 24; i++) { const s = (i % 6 - 2.5) / 2.5, d = (i / 6 | 0) / 3, L = .165 + R() * .085, w = .0095 + R() * .003; F.k.rope([[s * .012, .212, -.108], [s * .036, .250 - d * .02, -.135 - d * .035], [s * .062 + (R() - .5) * .02, .205 - d * .01, -.160 - d * .045], [s * .074 + (R() - .5) * .03, .130, -.158 - d * .040], [s * .078 + (R() - .5) * .04, .225 - L, -.150 - d * .034]], { n: 20, cols: 7, size: t => { const z = w * (t > .93 ? .75 : 1) + .0014 * Math.sin(t * 75); return [z, z]; }, out: () => [0, .2, -1], uv: (u, t) => t > .84 && t < .90 && i % 4 == 0 ? F.P.flat('#d9b45a')() : F.hairMap(u, t * 7 % 1), bones: F.tail, m: F.headM(), line: .7 }); }
      for (const s of [-1, 1]) F.k.rope([on(.5 + s * .17, .168, .010), on(.5 + s * .205, .120, .020), on(.5 + s * .215, .060, .024)], { n: 14, cols: 7, size: t => [.0085 + .0012 * Math.sin(t * 50), .0085], out: () => [0, 0, 1], uv: (u, t) => F.hairMap(u, t * 4 % 1), bones: F.fringe, m: F.headM(), line: .7 });
    }
  },
  alex: {
    name: 'Alex', tall: .965, sh: .172, hip: .086, seed: 37, head: 1.09, neck: .046, jaw: .90, tail: [0, 1.66, -.1], walk: { swing: 1, sway: 1 }, device: { hand: 1 },
    build(F, c) {
      const ink = F.inkOf(c.coat), shade = F.shadeOf(c.coat), lit = '#58e2dc';
      jogger(F, '#2f313c', { fat: .92, cuff: '#1d1e27' }); F.shoes({ upper: '#30323d', sole: mix(c.coat, '#ffffff', .12), trim: c.coat, high: .182 });
      for (const s of [1, -1]) { F.pocket(F.legs[s], .5, .515, .092, .118, .026, '#3d404d', { bones: F.onLeg(s), draw(q, l) { q.beginPath(); q.moveTo(20, 24); q.lineTo(108, 24); q.lineTo(92, 108); q.lineTo(36, 108); q.closePath(); q.stroke(); q.fillStyle = lit; q.fillRect(26, 78, 9, 22); } }); F.strap(F.legs[s], [[0, .72], [.25, .735], [.5, .70], [.75, .735], [1, .72]], .024, '#1d1e27', { bones: F.onLeg(s), n: 24 }); }
      const inner = F.P.sheet('shirt', .92, 1.56); inner.fill('#262732'); inner.creases(F.r, 1.10, .12, 9, '#1a1a24', '#12121a'); inner.creases(F.r, 1.49, .02, 5, '#1a1a24', '#12121a');
      F.torso([[.955, .150, .104, .108], [1.05, .138, .098, .098], [1.18, .142, .104, .10], [1.32, .150, .106, .10], [1.40, .130, .086, .09], [1.45, .085, .070, .074], [1.49, .066, .062, .064], [1.530, .063, .060, .062], [1.545, .054, .050, .054]], { sheet: inner, fold: (a, y) => .004 * dip(y, 1.50, .03) * Math.sin(y * 190) });
      const j = F.P.sheet('coat', .62, 1.50); j.fill(c.coat); j.creases(F.r, 1.05, .08, 12, shade, ink); j.creases(F.r, .82, .12, 12, shade, ink);
      j.poly([[-1, 1.51], [2, 1.51], [2, 1.34], [.80, 1.27], [.66, 1.33], [.5, 1.22], [.34, 1.33], [.20, 1.27], [-1, 1.34]], '#2b2d38', ink, 6);
      for (const s of [-1, 1]) { j.line([[s * .055, .62], [s * .055, 1.42]], '#d5dbe2', 6, false); j.line([[.5 + s * .24, 1.28], [.5 + s * .24, .64]], ink, 4); j.poly([[.5 + s * .05, .80], [.5 + s * .07, .80], [.5 + s * .07, 1.02], [.5 + s * .05, 1.02]], lit); }
      j.line([[.5, 1.22], [.5, .64]], ink, 4); j.poly([[.44, 1.285], [.56, 1.285], [.54, 1.325], [.46, 1.325]], lit); j.band(.62, .645, dark(c.coat, .34)); j.band(1.012, 1.028, dark(c.coat, .2));
      const form = F.coat([[.625, .205, .165, .178], [.66, .206, .166, .180], [.76, .197, .158, .170], [.87, .188, .148, .156], [.97, .176, .136, .138], [1.06, .166, .128, .126], [1.16, .166, .130, .124], [1.28, .174, .136, .126], [1.37, .168, .120, .120], [1.425, .135, .094, .104], [1.465, .096, .078, .090], [1.482, .084, .072, .082]], { sheet: j, n: 40, gap: y => lerp(.105, .070, smooth(.62, 1.1, y)) + .012 * smooth(1.3, 1.46, y), lining: F.P.flat('#1c4a50')(), thick: .013, bones: F.skirt, fold: (a, y) => .007 * smooth(1.0, .66, y) * Math.sin(a * TAU * 7) + F.crease(1.0, 1.14, .004)(a, y) });
      sleeves(F, c.coat, { fat: 1.0, yoke: '#2b2d38', cuff: '#1f202a', stripe: null, draw: (q, o) => q.poly([[o(.17), 1.34], [o(.33), 1.34], [o(.25), 1.17]], '#2b2d38', ink, 4) }); F.pocket(F.sleeve[-1], .26, 1.27, .056, .078, .020, '#2f323e', { bones: F.onArm(-1), draw(q) { q.strokeRect(6, 6, 116, 116); q.fillStyle = lit; q.fillRect(56, 34, 16, 54); } });
      F.hood(c.coat, '#1d2f38', { fat: 1.12 }); for (const s of [-1, 1]) F.k.rope([[s * .060, 1.425, .112], [s * .070, 1.35, .146], [s * .068, 1.26, .150]], { n: 8, cols: 6, size: () => [.0045, .0045], out: () => [0, 0, 1], uv: F.P.flat(pale(c.coat, .35)), bones: F.onTorso, line: .7 });
      for (const s of [-1, 1]) F.pocket(form, .5 + s * .19, .875, .108, .118, .030, dark(c.coat, .16), { bones: F.skirt, draw(q, l) { q.fillStyle = '#2b2d38'; q.fillRect(0, 0, 128, 46); q.beginPath(); q.moveTo(0, 48); q.lineTo(128, 48); q.stroke(); q.fillStyle = lit; q.fillRect(54, 34, 20, 22); } });
      F.strap(form, [[.66, 1.455, .012], [.60, 1.38, .010], [.53, 1.28, .014], [.45, 1.18, .014], [.35, 1.11, .008], [.22, 1.08, .006], [.05, 1.16, .006], [-.10, 1.31, .006], [-.24, 1.45, .012]], .034, '#22232d', { n: 56 });
      F.pocket(form, .455, 1.185, .175, .084, .050, '#2d2f3b', { turn: .74, up: .016, soft: .34, out: [-.12, 0, 1], draw(q, l) { q.fillStyle = '#3b3e4b'; q.fillRect(0, 0, 128, 40); q.beginPath(); q.moveTo(0, 42); q.lineTo(128, 42); q.stroke(); q.fillStyle = lit; q.fillRect(16, 60, 34, 12); q.fillRect(78, 58, 30, 26); } });
      for (const s of [-1, 1]) F.k.rope([[s * .165, .66, .06], [s * .172, .56, .062], [s * .170, .47, .06]], { n: 10, cols: 6, size: () => [.010, .003], square: 5, out: () => [s, 0, .3], uv: (a, t) => F.P.flat(t > .88 ? c.coat : '#22232d')(), bones: F.only(s > 0 ? BONE.coatFL : BONE.coatFR), line: .8 });
      F.hands('#23242e'); F.device({ hand: 1, col: '#2b2e3a', glow: lit });
      F.face({ eye: '#5d9a4c', brow: '#6f7480', mouth: 'line', smile: .0012, wide: .0160, tilt: .0018, thick: .0046, lash: 1.5, blush: .20 });
      const shaved = mix(c.skin, dark(c.hair, .45), .55); F.hairInk(c.hair); const R = F.r, on = F.on;
      F.cap(hairline(.182, .112, .046), () => .0030, F.P.flat(shaved)); // shaved sides, long top swept over to one side
      F.cap(a => { const f = Math.abs(a - .5) * 2; return f < .32 ? .184 : lerp(.172, .176, f); }, (a, t) => .006 + .020 * smooth(0, .5, t), F.hairMap);
      for (let i = 0; i < 17; i++) { const z = lerp(.074, -.092, i / 16), k = R(), x = -.044 + k * .012; F.lock([[x, .206 + (1 - Math.abs(z) * 6) * .012, z], [-.004, .252 + k * .012 - Math.max(0, -z) * .12, z + .008], [.052, .240 - Math.max(0, -z) * .16, z + .016 + k * .010], [.090 + k * .012, .188 - k * .020, z + .022], [.096 + k * .016, .140 - k * .030, z + .020]], .021, .010, { n: 16 }); }
      for (const [x0, x1, y1, z1] of [[-.018, .020, .150, .108], [.004, .046, .134, .102], [.022, .068, .118, .088], [.036, .084, .106, .066]]) F.lock([[x0, .222, .058], [lerp(x0, x1, .5), .232, .098], [x1, .185, .108], [x1 + .010, y1, z1]], .018, .008, { bones: F.fringe, n: 16 });
      for (let i = 0; i < 6; i++) F.lock([[-.03 + i * .012, .212, -.070], [-.02 + i * .014, .218, -.108], [-.012 + i * .016, .170 - R() * .02, -.118]], .020, .010);
      // goggles pushed up on the forehead
      F.headRope(Array.from({ length: 13 }, (_, i) => { const a = i / 12; return on(a, .150 + .020 * Math.cos((a - .5) * TAU), .009); }), { n: 40, cols: 8, square: 5, size: () => [.0125, .0035], out: p => [p[0], 0, p[2]], uv: F.P.flat('#1f2129') });
      F.headRope(Array.from({ length: 9 }, (_, i) => { const a = .33 + i * .0425; return on(a, .171, .017); }), { n: 24, cols: 10, square: 4, size: t => [.0245 - .010 * Math.abs(t - .5) - .006 * dip(t, .5, .08), .014], out: p => [p[0], .02, p[2]], uv: F.P.flat('#2f6f9c') });
      const glass = F.P.card(q => { const g = q.createLinearGradient(0, 0, 0, 128); g.addColorStop(0, '#0c2436'); g.addColorStop(.55, '#1f6d86'); g.addColorStop(1, '#8df3f0'); q.fillStyle = g; q.fillRect(0, 0, 128, 128); q.fillStyle = '#ffffffb0'; q.beginPath(); q.moveTo(20, 0); q.lineTo(44, 0); q.lineTo(20, 128); q.lineTo(0, 128); q.fill(); });
      F.headRope(Array.from({ length: 9 }, (_, i) => { const a = .35 + i * .0375; return on(a, .171, .0265); }), { n: 24, cols: 10, square: 4, size: t => [.0175 - .008 * Math.abs(t - .5) - .006 * dip(t, .5, .08), .0072], out: p => [p[0], .02, p[2]], uv: (a, t) => glass(t * 2 - 1, clamp((a - .5) * 3, -1, 1)), glow: .25 });
    }
  },
  marcus: {
    name: 'Marcus', tall: 1.045, sh: .204, hip: .096, seed: 51, head: 1.03, neck: .062, jaw: 1.10, nose: 1.22, lips: 1.4, hand: 1.1, walk: { swing: .9, sway: .65 }, device: { hand: 1 },
    build(F, c) {
      const tan = '#96815b', ink = F.inkOf(c.coat), shade = F.shadeOf(c.coat);
      jogger(F, '#7a6a4c', { fat: 1.10, cuff: '#5b4f3a' }); F.shoes({ upper: '#4c5563', sole: '#a79a84', trim: '#6b7684', high: .165, chunky: 1.08 });
      for (const s of [1, -1]) { F.pocket(F.legs[s], .5 + s * .24, .69, .125, .155, .036, '#857455', { bones: F.onLeg(s) }); F.pocket(F.legs[s], .5, .505, .105, .135, .022, '#665840', { bones: F.onLeg(s), draw(q) { q.strokeRect(16, 14, 96, 100); q.strokeRect(34, 34, 60, 60); } }); F.strap(F.legs[s], [[0, .735], [.25, .735], [.5, .735], [.75, .735], [1, .735]], .026, '#4d432f', { bones: F.onLeg(s), n: 24 }); }
      const tee = F.P.sheet('shirt', .92, 1.54); tee.fill('#d8c8a4'); tee.creases(F.r, 1.10, .12, 8, '#ae9c7c', '#7d6d55'); tee.band(1.475, 1.54, '#bfae8a'); tee.line([[.34, 1.475], [.5, 1.462], [.66, 1.475]], '#7d6d55', 4);
      F.torso([[.93, .158, .116, .115], [1.05, .160, .114, .110], [1.18, .170, .122, .115], [1.31, .182, .130, .118], [1.39, .176, .108, .105], [1.45, .125, .082, .092], [1.485, .076, .068, .074], [1.495, .066, .060, .066]], { sheet: tee });
      const j = F.P.sheet('coat', .88, 1.50); j.fill(c.coat); j.creases(F.r, 1.03, .08, 15, shade, ink); j.creases(F.r, 1.25, .10, 9, shade, ink);
      for (const s of [-1, 1]) { j.poly([[s * .02, 1.15], [s * .24, 1.15], [s * .24, 1.38], [s * .12, 1.43], [s * .02, 1.43]], tan, ink, 5); j.line([[s * .085, .90], [s * .085, 1.5]], '#c8b98f', 7, false); j.line([[s * .115, .90], [s * .115, 1.15]], ink, 4, false); }
      j.poly([[.24, 1.36], [.76, 1.36], [.76, 1.51], [.24, 1.51]], dark(c.coat, .22), ink, 5); j.line([[.5, 1.36], [.5, .95]], ink, 4); j.rib(.88, .938, tan, 64);
      const form = F.coat([[.885, .165, .122, .128], [.91, .184, .138, .142], [.94, .200, .152, .158], [1.02, .205, .156, .158], [1.14, .206, .156, .152], [1.27, .214, .162, .150], [1.37, .206, .144, .138], [1.43, .165, .112, .118], [1.475, .112, .090, .100], [1.495, .094, .082, .090]], { sheet: j, gap: y => lerp(.074, .096, smooth(1.0, 1.45, y)), lining: F.P.flat('#6f5f43')(), thick: .015, fold: (a, y) => F.crease(.93, 1.1, .006, 85)(a, y) });
      sleeves(F, c.coat, { fat: 1.16, cuff: dark(c.coat, .25), stripe: null }); for (const s of [1, -1]) F.pocket(F.sleeve[s], .5 + s * .24, 1.28, .072, .090, .026, tan, { bones: F.onArm(s) });
      F.hood(c.coat, tan, { fat: 1.12, wide: 1.10, front: .092 });
      for (const s of [-1, 1]) { F.pocket(form, .5 + s * .155, 1.235, .082, .105, .026, '#a48e66'); F.pocket(form, .5 + s * .165, 1.03, .105, .110, .026, mix(c.coat, '#ffffff', .08)); }
      // the big pack and its harness
      for (const s of [-1, 1]) F.strap(form, [[.5 + s * .30, 1.452, .014], [.5 + s * .215, 1.40, .012], [.5 + s * .215, 1.29, .012], [.5 + s * .235, 1.17, .010], [.5 + s * .30, 1.08, .008], [.5 + s * .40, 1.06, .006]], .044, '#5d4f37', { n: 34, d: .008 });
      F.strap(form, [[.295, 1.325, .012], [.37, 1.325, .010], [.44, 1.325, .010], [.56, 1.325, .010], [.63, 1.325, .010], [.705, 1.325, .012]], .022, '#4d432f'); F.pocket(form, .5, 1.325, .046, .036, .016, '#2f2b26', { up: .010 });
      F.pocket(form, 1, 1.235, .280, .360, .130, '#6b5c40', { up: .012, soft: .32, draw(q, l) { q.fillStyle = '#7c6b4c'; q.fillRect(0, 0, 128, 44); q.beginPath(); q.moveTo(0, 46); q.lineTo(128, 46); q.stroke(); q.fillStyle = '#4d432f'; q.fillRect(30, 0, 10, 128); q.fillRect(88, 0, 10, 128); q.fillStyle = l; q.fillRect(26, 48, 18, 14); q.fillRect(84, 48, 18, 14); } });
      F.pocket(form, 1, 1.165, .175, .130, .050, '#7c6b4c', { up: .135 }); F.k.rope([[-.15, 1.445, -.205], [0, 1.447, -.210], [.15, 1.445, -.205]], { n: 12, cols: 12, size: () => [.040, .040], out: () => [0, 1, 0], uv: (a, t) => F.P.flat(t < .12 || t > .88 || Math.abs(t - .3) < .05 || Math.abs(t - .7) < .05 ? '#33475f' : '#48617f')(), bones: F.only(BONE.chest) });
      F.hands('#4b3a2b'); F.device({ hand: 1, w: .165, h: .225, d: .022, col: '#4f5663', glow: '#7dffc0', up: -.030 });
      F.face({ eye: '#5f7f9a', brow: '#1d1214', mouth: 'line', smile: .0006, lip: mix(c.skin, '#5d2430', .38), wide: .0205, tilt: .0036, thick: .0072, lash: .5, open: .86, blush: .06 });
      F.hairInk(c.hair); F.headSheet.each(() => { // the fade: short hair thinning into the skin
        const q = F.P.canvas.getContext('2d'), [x, y] = F.headSheet.px(0, .150), g = q.createLinearGradient(0, y, 0, y + 150), h = mix(c.skin, c.hair, .82); g.addColorStop(0, h); g.addColorStop(1, h + '00'); q.fillStyle = g; q.fillRect(x, y, 300, 150); q.fillRect(x + 724, y, 300, 150);
      });
      F.cap(hairline(.184, .142, .110), (a, t) => { const top = smooth(.0, .55, t); return .004 + .020 * top + .0035 * top * Math.sin(a * TAU * 19) * Math.sin(t * 34); }, F.P.flat(c.hair), 30);
    }
  },
  chloe: {
    name: 'Chloe', tall: .935, sh: .158, hip: .088, seed: 77, head: 1.11, neck: .043, jaw: .86, tail: [0, 1.785, -.080], tail2: [0, 1.70, -.185], tail3: [0, 1.56, -.205], walk: { swing: 1.05, sway: 1.5 }, device: { hand: -1 },
    build(F, c) {
      const char = '#383a45', ink = F.inkOf(char), shade = F.shadeOf(c.coat);
      legging(F, char, c.coat, { flare: 1.05 }); F.shoes({ upper: '#3d404c', sole: '#e8ebe4', trim: c.coat, high: .130, chunky: .92 });
      const mid = F.P.sheet('shirt', .96, 1.56); mid.fill(c.skin); mid.line([[.5, 1.055], [.5, 1.075]], F.skinDark, 7); for (const s of [-1, 1]) { mid.line([[.5 + s * .075, 1.12], [.5 + s * .06, 1.06], [.5 + s * .08, 1.02]], F.skinDark, 4); mid.poly([[.5 + s * .25, 1.2], [.5 + s * .33, 1.2], [.5 + s * .30, 1.0], [.5 + s * .25, 1.0]], mix(c.skin, F.skinDark, .5)); } mid.band(1.10, 1.2, F.skinDark); mid.band(1.19, 1.56, '#22232c');
      F.torso([[.99, .134, .092, .092], [1.04, .121, .085, .082], [1.09, .117, .084, .079], [1.16, .124, .092, .084], [1.28, .138, .104, .092], [1.37, .135, .088, .090], [1.44, .080, .060, .070], [1.475, .058, .052, .056], [1.515, .050, .045, .050], [1.522, .043, .038, .043]], { sheet: mid });
      const j = F.P.sheet('coat', 1.10, 1.50); j.fill(c.coat); j.creases(F.r, 1.19, .04, 9, shade, F.inkOf(c.coat));
      for (const s of [-1, 1]) { j.poly([[s * .13, 1.09], [s * .30, 1.09], [s * .30, 1.51], [s * .19, 1.51], [s * .15, 1.36], [s * .19, 1.25]], '#6b6e7b', ink, 5); j.line([[s * .02, 1.33], [s * .10, 1.27], [s * .16, 1.26]], F.inkOf(c.coat), 4); }
      j.poly([[.40, 1.10], [.60, 1.10], [.56, 1.38], [.44, 1.38]], '#6b6e7b', ink, 5); j.line([[0, 1.10], [0, 1.5]], '#3a3d3a', 7, false); j.rib(1.10, 1.142, '#2c2e38', 54);
      const form = F.coat([[1.108, .112, .082, .078], [1.120, .128, .096, .090], [1.145, .134, .104, .092], [1.19, .140, .118, .096], [1.26, .150, .136, .102], [1.31, .152, .134, .104], [1.37, .142, .108, .102], [1.425, .112, .080, .090], [1.46, .080, .064, .074], [1.472, .070, .058, .066]], { sheet: j, gap: y => lerp(.004, .035, smooth(1.37, 1.47, y)), lining: F.P.flat('#4d5a1e')() });
      collar(F, [[1.440, .083, .068, .076], [1.475, .075, .066, .070], [1.510, .079, .078, .070], [1.535, .085, .088, .074]], c.coat, dark(c.coat, .3), .075);
      F.sleeve = {};
      for (const s of [1, -1]) { // bare shoulders, long dark arm guards
        const q = F.P.sheet('arm' + (s > 0 ? 'L' : 'R'), .88, 1.50), o = d => .5 + s * d; q.fill(char); q.band(1.268, 1.51, c.skin); q.band(1.255, 1.285, '#22232c'); q.poly([[o(.20), 1.24], [o(.27), 1.24], [o(.27), 1.16], [o(.34), 1.13], [o(.34), .98], [o(.29), .98], [o(.29), 1.11], [o(.20), 1.15]], c.coat, ink, 3); q.creases(F.r, 1.155, .04, 5, F.shadeOf(char), ink); q.poly([[o(-.32), 1.5], [o(-.14), 1.5], [o(-.18), 1.29], [o(-.28), 1.29]], mix(c.skin, F.skinDark, .55));
        F.sleeve[s] = F.arm(s, q, { rows: [[1.462, .010, .014, .014, -.040], [1.453, .026, .032, .034, -.030], [1.430, .040, .044, .048, -.014], [1.395, .046, .048, .051, -.003], [1.33, .043, .045, .046], [1.27, .039, .041, .042], [1.25, .042, .044, .045], [1.17, .038, .038, .042], [1.10, .040, .040, .040], [1.02, .035, .036, .035], [.95, .029, .031, .031], [.905, .027, .029, .029], [.90, .02, .02, .02]] });
        F.k.pad(.066, .040, .074, { soft: .4, uv: F.P.flat('#23242d'), bones: F.onArm(s), m: place([s * F.o.sh, .925, -.004]) });
      }
      F.strap(F.hips, [[0, .975], [.125, .985], [.25, .998], [.375, 1.004], [.5, .998], [.625, .985], [.75, .970], [.875, .965], [1, .975]], .030, '#5b5e52', { n: 40 }); F.pocket(F.hips, .47, 1.0, .050, .038, .014, '#a5abb8', { up: .006 }); F.pocket(F.hips, .24, .945, .078, .100, .045, mix(c.coat, char, .22), { draw(q, l) { q.strokeRect(6, 6, 116, 116); q.fillStyle = '#33353f'; q.fillRect(0, 0, 128, 50); } });
      F.hands('#24252e'); F.device({ hand: -1, w: .088, h: .170, d: .020, col: '#4a4d58', glow: '#5ff5e0' });
      F.face({ eye: '#2f9fae', brow: dark(c.hair, .38), mouth: 'line', smile: .0050, lip: '#cf5f74', wide: .0178, tilt: .0012, thick: .0040, lash: 2.4, slant: .0016, open: 1.06, blush: .30 });
      F.hairInk(c.hair); const R = F.r, on = F.on;
      F.cap(hairline(.186, .112, .058), (a, t) => .005 + .010 * smooth(0, .4, t), F.hairMap);
      const tie = [0, .222, -.092];
      for (let i = 0; i < 26; i++) { const a = (i + .5) / 26, e = hairline(.186, .112, .060)(a), p = on(a, e, .002), q = on(a, lerp(e, .23, .5), .015), m = [q[0] * .5, Math.max(q[1], .222) + .012, lerp(q[2], tie[2], .55)]; F.k.rope([p, q, m, tie], { n: 12, cols: 7, size: t => [lerp(.017, .010, t), .006], out: v => [v[0], (v[1] - .12) * .7, v[2]], uv: F.hairMap, bones: F.only(BONE.head), m: F.headM(), line: .6 }); }
      F.headPad(.050, .050, .032, [0, .228, -.102], [0, .75, -1], { soft: .85, uv: F.P.flat(mix(c.coat, '#2c7a3a', .35)) });
      for (let i = 0; i < 17; i++) { const s = (i % 5 - 2) / 2, d = (i / 5 | 0) / 3, L = R(); F.k.rope([[s * .008, .228, -.106], [s * .034, .268 - d * .030, -.150 - d * .026], [s * .056, .200, -.190 - d * .040], [s * .056 + (R() - .5) * .03, .095, -.198 - d * .034], [s * .034 + (R() - .5) * .06, -.030 - L * .070, -.170 - d * .020 + R() * .03]], { n: 22, cols: 8, size: t => { const w = (.4 + .6 * smooth(0, .3, t)) * Math.max(0, 1 - t) ** .55; return [.0235 * w + .0004, .014 * w + .0004]; }, out: v => [v[0], .2, v[2]], uv: F.hairMap, bones: F.tail, m: F.headM() }); }
      for (const s of [-1, 1]) { F.lock([[s * .012, .224, .066], [s * .040, .216, .094], [s * .066, .160, .088], [s * .082, .090, .062], [s * .070, .030 - (s > 0 ? .012 : 0), .064]], .018, .008, { bones: F.fringe, n: 18 }); F.lock([[s * .030, .222, .050], [s * .060, .205, .070], [s * .082, .140, .052], [s * .088, .075, .034]], .017, .008, { bones: F.fringe, n: 16 }); }
      F.lock([[.006, .224, .070], [.026, .212, .100], [.046, .170, .103], [.052, .140, .096]], .013, .007, { bones: F.fringe });
    }
  }
};

export { BONE };
/** Builds one figure: { geometry, canvas, joints }. look: { model, coat, skin, hair }. */
export function buildWalker(look) {
  const o = { ...CAST[look.model], ...look }, F = createBody(o);
  o.build(F, o);
  return { geometry: F.k.geometry(), light: F.light.geometry(), canvas: F.P.canvas, joints: joints(o), cast: CAST[look.model] };
}
