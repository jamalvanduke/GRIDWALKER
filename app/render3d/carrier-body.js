// The parts every walker is made of: skeleton, limbs, clothes, shoes, hands, head and hair.
import { Kit, place, clamp, smooth, lerp, add, unit, rng } from './carrier-kit.js';
import { createPaint, paintFace, mix, dark, pale, SIZE } from './carrier-paint.js';

const NAMES = ['hips', 'spine', 'chest', 'neck', 'head', 'armL', 'elbL', 'foreL', 'handL', 'armR', 'elbR', 'foreR', 'handR', 'legL', 'kneL', 'shinL', 'footL', 'legR', 'kneR', 'shinR', 'footR', 'hair1', 'hair2', 'hair3', 'coatFL', 'coatFR', 'coatBL', 'coatBR', 'fringe', 'panel'];
export const BONE = Object.fromEntries(NAMES.map((n, i) => [n, i]));
const B = BONE, S = s => s > 0 ? 'L' : 'R';
const HIP = .945, KNEE = .505, ANKLE = .095, SHOULDER = 1.432, ELBOW = 1.155, WRIST = .905, NECK = 1.50, CHIN = 1.555;

/** Joints as [parent, x, y, z] at rest, for shoulders `sh` wide. */
export function joints(o) {
  const j = {
    hips: [null, 0, HIP + .02, 0], spine: ['hips', 0, 1.07, 0], chest: ['spine', 0, 1.22, 0], neck: ['chest', 0, NECK - .02, -.012], head: ['neck', 0, CHIN + .02, -.012],
    hair1: ['head', ...o.tail || [0, CHIN + .2, -.1]], hair2: ['hair1', ...o.tail2 || [0, CHIN + .1, -.15]], hair3: ['hair2', ...o.tail3 || [0, CHIN, -.16]], fringe: ['head', 0, CHIN + .19, .06]
  };
  for (const s of [1, -1]) {
    const k = S(s), x = s * o.sh, h = s * o.hip;
    Object.assign(j, {
      ['arm' + k]: ['chest', x, SHOULDER, -.005], ['elb' + k]: ['arm' + k, x, ELBOW + .018, -.005], ['fore' + k]: ['elb' + k, x, ELBOW - .018, -.005], ['hand' + k]: ['fore' + k, x, WRIST, -.005],
      ['leg' + k]: ['hips', h, HIP - .02, 0], ['kne' + k]: ['leg' + k, h, KNEE + .022, .004], ['shin' + k]: ['kne' + k, h, KNEE - .022, .004], ['foot' + k]: ['shin' + k, h, ANKLE, -.004],
      ['coatF' + k]: ['hips', s * .09, .98, .09], ['coatB' + k]: ['hips', s * .09, .98, -.09]
    });
  }
  const d = o.device?.hand || 1; j.panel = o.wrist ? ['foreL', o.sh + .06, 1.005, -.005] : ['hand' + S(d), d * (o.sh - .045), WRIST - .085, .012];
  return j;
}
const only = b => () => [[b, 1]];
const chain = (y, stops) => { // stops from the top down: [bone, height below which the next bone takes over, blur]
  const w = []; let rest = 1; for (const [b, h, d] of stops) { const k = h === undefined ? 1 : smooth(h - d, h + d, y); w.push([b, rest * k]); rest *= 1 - k; } return w.filter(x => x[1] > .001);
};
const torso = p => chain(p[1], [[B.neck, 1.515, .02], [B.chest, 1.19, .07], [B.spine, 1.04, .06], [B.hips]]);
const arm = s => p => chain(p[1], [[B['arm' + S(s)], ELBOW + .018, .024], [B['elb' + S(s)], ELBOW - .018, .024], [B['fore' + S(s)], WRIST, .012], [B['hand' + S(s)]]]);
const leg = s => p => chain(p[1], [[B.hips, .93, .06], [B['leg' + S(s)], KNEE + .022, .028], [B['kne' + S(s)], KNEE - .022, .028], [B['shin' + S(s)], ANKLE + .015, .015], [B['foot' + S(s)]]]);

export function createBody(o) {
  const k = new Kit(SIZE), light = new Kit(SIZE), P = createPaint(), r = rng(o.seed), hs = o.head || 1.08, F = {};
  const skin = o.skin, skinDark = mix(skin, '#7a2348', .30), inkOf = c => dark(c, .62), shadeOf = c => dark(c, .26);
  const crease = (y0, y1, amp, f = 95) => (a, y) => amp * Math.exp(-(((y - (y0 + y1) / 2) / (y1 - y0) * 2) ** 2)) * (Math.sin(y * f + Math.sin(a * 6.28) * 1.9) + .5 * Math.sin(y * f * 1.7 + Math.cos(a * 6.28) * 2.6));

  // ---------- body forms
  F.torso = (rows, { sheet, fold, bones = torso, cols = 36, n = 30 }) => k.tube(rows, { n, cols, map: sheet.map, fold, bones });
  F.coat = (rows, opt) => k.shell(rows, { bones: torso, ...opt, map: opt.sheet.map });
  /** Sleeve or bare arm. fat scales it; puff is the depth of the folds. */
  F.arm = (s, sheet, { rows, fold = () => 0 }) => { const x = s * o.sh; return k.tube(rows.map(q => [q[0], q[1], q[2] ?? q[1], q[3] ?? q[1], x + s * (q[4] || 0), -.005, 2.1]).reverse(), { n: 40, cols: 20, map: sheet.map, fold, bones: arm(s) }); };
  F.leg = (s, sheet, { rows, fold = () => 0 }) => { const x = s * o.hip; return k.tube(rows.map(q => [q[0], q[1], q[2], q[3], x + s * (q[4] || 0), q[5] || 0, 2.15]).reverse(), { n: 52, cols: 24, map: sheet.map, fold, bones: leg(s) }); };
  F.crease = crease;

  /** Shoes: a rubber sole, an upper that slopes to the ankle, laces painted on. */
  F.shoes = ({ upper, sole, trim, high = .15, chunky = 1 }) => {
    const sh = P.sheet('shoe', .02, .18); sh.fill(upper);
    sh.poly([[.32, .02], [.68, .02], [.64, .062], [.5, .07], [.36, .062]], trim, inkOf(upper), 4, true); sh.poly([[-.12, .02], [.12, .02], [.09, .09], [-.09, .09]], trim, inkOf(upper), 4);
    for (const d of [-1, 1]) { sh.poly([[.5 + d * .20, .02], [.5 + d * .26, .02], [.5 + d * .20, .10], [.5 + d * .15, .10]], trim, null); sh.line([[.5 + d * .055, .075], [.5 + d * .07, .16]], inkOf(upper), 4); }
    sh.poly([[.445, .075], [.555, .075], [.57, .165], [.43, .165]], dark(upper, .35)); for (let i = 0; i < 5; i++) sh.line([[.435, .082 + i * .018], [.565, .088 + i * .018]], pale(upper, .55), 5, false);
    sh.poly([[.3, .132], [.7, .132], [.7, .148], [.3, .148]], dark(upper, .12), inkOf(upper), 3); sh.band(.166, .19, dark(upper, .45));
    for (const s of [1, -1]) {
      const x = s * o.hip, foot = only(B['foot' + S(s)]), w = chunky, q = [[.010, .041, .150, .076], [.040, .046, .158, .080], [.056, .045, .152, .076], [.074, .043, .132, .070], [.092, .041, .100, .066], [.112, .042, .068, .064], [.135, .044, .056, .062], [high, .046, .054, .062], [high + .012, .043, .050, .058], [high + .008, .030, .036, .044]];
      k.tube(q.map(e => [e[0], e[1] * w, e[2], e[3], x + s * .004 * (1 - e[0] / .2), 0, 2.5]), { n: 26, cols: 28, map: sh.map, bones: foot });
      k.tube([[-.004, .02, .10, .05], [0, .043, .146, .074], [.012, .050, .162, .086], [.030, .050, .164, .087], [.036, .044, .156, .080]].map(e => [e[0], e[1] * w, e[2], e[3], x + s * .004, 0, 2.6]), { n: 9, cols: 28, map: P.flat(sole), bones: foot });
    }
  };

  /** Hands: palm, thumb and four loosely curled fingers. glove covers the palm and the first joint. */
  F.hands = glove => {
    const g = glove || skin, gu = P.flat(g), su = P.flat(skin);
    for (const s of [1, -1]) {
      const b = only(B['hand' + S(s)]), x = s * o.sh, z = -.002, hold = o.device && (o.device.hand || 1) == s ? 1 : 0, big = o.hand || 1;
      const at = (dx, dy, dz) => [x + s * dx * big, WRIST + dy * big, z + dz * big];
      k.pad(.034 * big, .092 * big, .078 * big, { soft: .62, uv: gu, bones: b, m: place(at(0, -.045, 0)) });
      if (glove) k.pad(.012, .05, .058, { soft: .4, uv: P.flat(dark(g, .3)), bones: b, m: place(at(.016, -.045, 0)) });
      for (let i = 0; i < 4; i++) {
        const fz = .030 - i * .0195, len = [.074, .082, .077, .062][i], c = hold ? .85 : .5 + i * .07;
        const root = at(.002, -.084, fz), mid = at(-.006 - c * .012, -.084 - len * .48, fz * .96), tip = at(-.012 - c * .040, -.084 - len * (hold ? .66 : .9), fz * .9);
        k.rope([root, mid, tip], { n: 7, cols: 8, size: t => [.0098 * big * (1 - t * .25), .0098 * big * (1 - t * .25)], out: () => [0, 0, 1], uv: (a, t) => (glove && t < .42 ? gu : su)(), bones: b, line: .8 });
      }
      k.rope([at(-.004, -.022, .030), at(-.016, -.050, .052), at(-.026, -.082, hold ? .050 : .044)], { n: 7, cols: 8, size: t => [.0125 * big * (1 - t * .3), .0118 * big * (1 - t * .3)], out: () => [1, 0, 0], uv: (a, t) => (glove && t < .5 ? gu : su)(), bones: b, line: .8 });
    }
  };

  // ---------- head
  const H = p => [p[0] * hs, CHIN - .012 + p[1] * hs, -.012 + p[2] * hs], j = o.jaw || 1;
  const skull = [[.028, .018, .000, .040, 0, 0, 2], [.010, .026 * j, .062, .012, 0, 0, 2], [.001, .025 * j, .078, -.030, 0, 0, 2.2], [.007, .037 * j, .0855, .004, 0, 0, 2.2], [.020, .0470 * j, .0880, .030, 0, 0, 2.2], [.042, .0575 * j, .0880, .058, 0, 0, 2.25], [.070, .0655 * lerp(1, j, .4), .0880, .076, 0, 0, 2.35], [.100, .0705, .0865, .090, 0, 0, 2.35], [.130, .0740, .0885, .099, 0, 0, 2.3], [.160, .0745, .0860, .101, 0, 0, 2.25], [.190, .0685, .0740, .093, 0, 0, 2.15], [.213, .0530, .0530, .070, 0, 0, 2.05], [.228, .0300, .0290, .040, 0, 0, 2], [.234, .0002, .0002, .0002, 0, -.004, 2]];
  const bump = (a, y, a0, y0, sa, sy, h) => { let d = Math.abs(a - a0); return h * Math.exp(-((d / sa) ** 2) - ((y - y0) / sy) ** 2); };
  const nose = o.nose || 1, lips = o.lips || 1;
  const relief = (a, y) => bump(a, y, .5, .0745, .017 * nose, .0085, .0155) + bump(a, y, .5, .090, .012, .015, .0095) + bump(a, y, .5, .046, .042, .011, .0052 * lips) + bump(a, y, .5, .010, .05, .010, .004)
    - bump(a, y, .572, .108, .045, .013, .0052) - bump(a, y, .428, .108, .045, .013, .0052) + bump(a, y, .5, .136, .12, .010, .0022) + bump(a, y, .62, .078, .05, .016, .0022) + bump(a, y, .38, .078, .05, .016, .0022);
  F.face = f => {
    const sheet = P.sheet('head', 0, .235); sheet.fill(skin);
    // shade under the jaw and behind the cheeks
    sheet.poly([[-.1, 0], [.36, 0], [.40, .012], [.31, .040], [.27, .08], [.255, .235], [-.1, .235]], null); sheet.band(-.01, .0075, skinDark);
    const m = placeHead(), R = k.tube(skull, { n: 74, cols: 72, map: sheet.map, fold: relief, bones: only(B.head), m });
    paintFace(sheet, R, { skin, ...f });
    F.skull = R; F.headSheet = sheet;
    for (const s of [1, -1]) {
      const c = P.card(q => { q.fillStyle = skin; q.fillRect(0, 0, 128, 128); q.fillStyle = skinDark; q.beginPath(); q.ellipse(64, 60, 34, 46, 0, 0, 7); q.fill(); q.fillStyle = skin; q.beginPath(); q.ellipse(64 + 8 * s, 66, 20, 30, 0, 0, 7); q.fill(); });
      k.pad(.034, .058, .016, { soft: .85, uv: c, bones: only(B.head), m: place(H([s * .0775, .092, -.012]), [s, 0, .42], s * .14, hs) });
    }
    const nk = P.sheet('neck', 1.44, 1.60); nk.fill(skin); nk.band(1.535, 1.61, skinDark); nk.poly([[.36, 1.61], [.64, 1.61], [.60, 1.515], [.5, 1.50], [.40, 1.515]], skinDark, null, 0, true);
    const w = o.neck || .052;
    k.tube([[1.42, w * 1.5, w * 1.1, w * 1.25], [1.47, w * 1.12, w, w * 1.1], [1.52, w, w * .92, w], [1.60, w, w * .95, w * 1.05]].map(q => [...q, 0, -.012 + (q[0] - 1.42) * .06]), { n: 12, cols: 20, map: nk.map, bones: p => chain(p[1], [[B.head, 1.56, .02], [B.neck, 1.48, .025], [B.chest]]) });
  };
  const placeHead = () => place(H([0, 0, 0]), [0, 0, 1], 0, hs);
  /** A point on the skull in head metres, lifted by `up`. */
  F.on = (a, y, up = 0) => { const p = F.skull.at(a, y, up); p[1] += Math.max(0, up) * smooth(.17, .232, y); return p; };

  // ---------- hair
  F.hairInk = col => { const s = P.sheet('hair', 0, 1); s.fill(col); s.band(0, .22, dark(col, .24)); s.poly([[-1, .60], [2, .60], [2, .74], [-1, .74]], pale(col, .22)); for (let i = 0; i < 16; i++) { const a = r(); s.line([[a, 0], [a + (r() - .5) * .10, .5], [a, 1]], r() < .6 ? dark(col, .32) : pale(col, .16), 2 + r() * 4); } F.hairMap = (a, t) => s.map(a, 1 - t); };
  /** Hair lying on the skull. edge(a) is the hairline height, puff(a, k) how far it stands off. */
  F.cap = (edge, puff, map, n = 20) => k.grid(n, 49, (i, q) => { const a = q / 48, t = i / (n - 1), y = lerp(edge(a), .2338, t); return F.on(a, y, i == 0 ? -.004 : puff(a, t)); }, { uv: (i, q) => map(q / 48, i / (n - 1)), bones: only(B.head), m: placeHead() });
  /** One pointed lock through head-space points; w wide, d deep. */
  F.lock = (pts, w, d, { bones = only(B.head), out = p => [p[0], (p[1] - .12) * .6, p[2] + .01], blunt = 0, map = F.hairMap, n = 12, line = 1 } = {}) => {
    k.rope(pts.map(p => [...p]), { n, cols: 8, square: 2, size: t => { const f = lerp(Math.pow(Math.max(0, 1 - t), .82), 1, blunt) * (.62 + .38 * smooth(0, .25, t)); return [w * f + .0004, d * f + .0004]; }, out, uv: (a, t) => map(a, t), bones, m: placeHead(), line });
  };
  F.headPad = (w, h, d, p, out, opt) => k.pad(w, h, d, { bones: only(B.head), ...opt, m: place(H(p), out, opt.turn || 0, hs) });
  F.headRope = (pts, opt) => k.rope(pts, { bones: only(B.head), ...opt, m: placeHead() });

  // ---------- things worn
  /** A strap lying on a form through [angle, height] stops. */
  F.strap = (form, path, w, col, { up = .006, d = .005, bones = torso, n = 26, map } = {}) => { const u = map || P.flat(col), q = path.map(p => form.at(p[0], p[1], up + (p[2] || 0))); k.rope(q, { n, cols: 8, square: 5, size: () => [w / 2, d], out: p => [p[0], .05, p[2]], uv: u, bones }); };
  /** A pocket or pouch on a form, with a picture on its front. */
  F.pocket = (form, a, y, w, h, d, col, { bones, draw, turn = 0, up = 0, soft = .28, out } = {}) => {
    const p = form.at(a, y, up + d * .25), q = form.at(a, y, up + d * .25 + .02), line = inkOf(col);
    const uv = P.card(c => { c.fillStyle = col; c.fillRect(0, 0, 128, 128); c.lineWidth = 6; c.strokeStyle = line; if (draw) draw(c, line); else { c.fillStyle = dark(col, .2); c.fillRect(0, 96, 128, 32); c.fillStyle = pale(col, .1); c.fillRect(0, 0, 128, 44); c.beginPath(); c.moveTo(0, 46); c.lineTo(128, 46); c.stroke(); c.fillStyle = line; c.fillRect(52, 38, 24, 20); } });
    k.pad(w, h, d, { soft, uv, bones: bones || torso, m: place(p, out || unit(add(q, p, -1)), turn) });
  };
  /** The hood of a jacket, lying on the back and shoulders. */
  F.hood = (col, lining, { drop = 0, wide = 1, front = .085, fat = 1 } = {}) => {
    const pts = [[.050, 1.385, front + .040], [.074, 1.452, front + .012], [.104, 1.492, front - .062], [.108, 1.488, -.055], [.070, 1.455 - drop, -.122], [0, 1.436 - drop, -.146], [-.070, 1.455 - drop, -.122], [-.108, 1.488, -.055], [-.104, 1.492, front - .062], [-.074, 1.452, front + .012], [-.050, 1.385, front + .040]].map(p => [p[0] * wide, p[1], p[2]]);
    const u = P.flat(col), v = P.flat(lining);
    k.rope(pts, { n: 40, cols: 14, size: t => { const b = Math.sin(t * Math.PI); return [lerp(.012, .062, b ** 1.1) * fat, lerp(.008, .032, b ** 1.6) * fat]; }, out: p => [p[0] * .9, .050 + .03 * smooth(.05, -.1, p[2]), p[2] + .03], uv: a => a > .66 || a < .12 ? v() : u(), bones: p => chain(p[1], [[B.chest]]) });
  };
  /** The device in hand (or on the wrist), and its lit screen. */
  F.device = ({ hand = 1, w = .074, h = .150, d = .012, col, glow = '#6ff4ff', wrist = false, up = 0 }) => {
    const x = hand * o.sh, b = only(B[(wrist ? 'fore' : 'hand') + S(hand)]);
    const screen = P.card(c => { c.fillStyle = dark(glow, .55); c.fillRect(0, 0, 128, 128); c.strokeStyle = glow; c.lineWidth = 2; for (let i = 16; i < 128; i += 16) { c.globalAlpha = .55; c.beginPath(); c.moveTo(i, 0); c.lineTo(i, 128); c.moveTo(0, i); c.lineTo(128, i); c.stroke(); } c.globalAlpha = 1; c.lineWidth = 7; c.beginPath(); c.moveTo(12, 96); c.lineTo(48, 96); c.lineTo(48, 48); c.lineTo(96, 48); c.lineTo(96, 20); c.stroke(); c.fillStyle = '#ffffff'; c.beginPath(); c.arc(48, 62, 12, 0, 7); c.fill(); });
    // the picture it throws up when looked at, standing off the screen
    const holo = P.card(c => { c.fillStyle = dark(glow, .30); c.fillRect(0, 0, 128, 128); c.strokeStyle = pale(glow, .3); c.lineWidth = 7; c.strokeRect(5, 5, 118, 118); c.lineWidth = 5; c.strokeRect(20, 22, 38, 38); for (const [y, w] of [[26, 38], [40, 26], [54, 34], [78, 88], [94, 60], [108, 76]]) { c.beginPath(); c.moveTo(y < 60 ? 70 : 20, y); c.lineTo((y < 60 ? 70 : 20) + w, y); c.stroke(); } });
    const rest = wrist ? place([x + .095, 1.005, -.005], [1, 0, 0]) : place([x - hand * (.045 + .100), WRIST - .150 + up, .012], [0, -1, 0], hand * Math.PI / 2, 1, [0, 0, 1]);
    light.pad(wrist ? .10 : .115, wrist ? .13 : .115, .001, { soft: .12, uv: holo, bones: only(B.panel), m: rest });
    if (wrist) {
      k.pad(.060, .125, .020, { soft: .25, uv: P.flat(col), bones: b, m: place([x + hand * .043, 1.005, -.005], [hand, 0, 0]) });
      k.pad(.044, .098, .008, { soft: .2, uv: screen, glow: 1, line: 0, bones: b, m: place([x + hand * .054, 1.005, -.005], [hand, 0, 0]) });
    } else {
      const y = WRIST - .100 + up, dx = -.030; // in the palm, screen towards the thigh, so that it faces up when the arm bends
      k.pad(w, h, d, { soft: .22, uv: P.flat(col), bones: b, m: place([x + hand * dx, y, .012], [-hand, 0, 0]) });
      k.pad(w * .86, h * .88, .004, { soft: .15, uv: screen, glow: 1, line: 0, bones: b, m: place([x + hand * (dx - d * .5), y, .012], [-hand, 0, 0]) });
      k.pad(w * .3, h * .16, .006, { soft: .3, uv: P.flat(glow), glow: .8, line: 0, bones: b, m: place([x + hand * (dx + d * .5), y + h * .32, .012], [hand, 0, 0]) });
    }
  };
  const part = (p, t, a, b, c) => { const u = smooth(.12, .5, t), v = smooth(.5, .9, t); return [[a, 1 - u], [b, u * (1 - v)], [c, u * v]]; };
  return Object.assign(F, {
    o, k, light, P, r, only, chain, inkOf, shadeOf, skinDark, headM: placeHead, onTorso: torso, onArm: arm, onLeg: leg,
    /** Bones for hair that swings from the tie, for a loose fringe, and for the skirts of a long coat. */
    tail: (p, t) => part(p, t, B.hair1, B.hair2, B.hair3),
    fringe: (p, t) => { const u = smooth(.15, 1, t); return [[B.head, 1 - u], [B.fringe, u]]; },
    skirt: p => { const h = smooth(1.02, .84, p[1]); if (h <= 0) return torso(p); const l = smooth(-.03, .03, p[0]), f = smooth(-.05, .05, p[2]); return [[B.hips, 1 - h], [B.coatFL, h * l * f], [B.coatFR, h * (1 - l) * f], [B.coatBL, h * l * (1 - f)], [B.coatBR, h * (1 - l) * (1 - f)]].filter(x => x[1] > .002).sort((a, b) => b[1] - a[1]); }
  });
}
export { place, clamp, smooth, lerp, add, unit, mix, dark, pale };
