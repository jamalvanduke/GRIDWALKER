// Every sound in the game, synthesised with the Web Audio API: no files, no libraries. See docs/SOUND.md.
// Importing this does nothing. createSound() makes no audio until unlock() (or a context is passed in).

// Which family each Script sounds like. A card not listed sounds like a projectile, or pass opts.family.
const FAMILY = {
  dart: 'projectile', hextether: 'projectile', lamp: 'beam', sweep: 'beam', hexchrono: 'beam',
  puddle: 'area', roadworks: 'area', gust: 'area', hexburst: 'area', espresso: 'heal', bollard: 'shield', hexwall: 'shield', hexecho: 'summon'
};
// The ten Ultimas of core/ultimas.js, in order: each one's place is its `id` below.
const ULTIMAS = ['fullthrottle', 'livewire', 'prismroar', 'fivecuts', 'shellup', 'stillair', 'secondwind', 'cleancatch', 'encore', 'wreckingdrop'];
const FAMILIES = ['projectile', 'beam', 'area', 'heal', 'shield', 'summon'];
const hz = m => 440 * 2 ** ((m - 69) / 12); // MIDI note to Hertz
const num = (v, d) => Number.isFinite(v) ? v : d;

// A rules event (or a friendly alias) to the effect it should make. Returns [name, opts], or a null name for silence.
function resolve(name, o) {
  switch (name) {
    case 'moved': return ['move', o];
    case 'played': case 'skill': case 'cast': case 'script':
      if (name == 'cast') return [null, o]; // 'played' and 'skill' already speak for it
      return [FAMILIES.includes(o.family) ? o.family : FAMILY[o.card] || 'projectile', o];
    case 'bonus': return [o.kind == 'counter' ? 'counter' : 'combo', o];
    case 'thrown': return ['blaster', o];
    case 'charged': return ['chargeReady', o];
    case 'status': return [o.kind == 'freeze' ? 'freeze' : 'stun', o];
    case 'broke': return [o.slot ? 'partBreak' : 'breakFree', o];
    case 'down': return [o.clone ? 'pop' : o.caught ? 'captureSuccess' : 'delete', o];
    case 'capture': return ['captureThrow', o];
    case 'fire': return ['enemyShot', o];
    case 'ultready': return ['ultimaReady', o];
    case 'ultfire': case 'ultmark': return [null, o]; // the 'ultima' cast covers its own impact
    case 'ultEmpty': case 'ultNone': return ['error', o];
    case 'attack': return ['enemyAttack', o];
    case 'noCharge': case 'cooling': case 'noTarget': return ['error', o];
    default: return [name, o];
  }
}

export function createSound({ context = null } = {}) {
  let ctx = context, G = null, enabled = true, resuming = false, timer = null;
  let want = null, track = null, loop = null;
  const last = new Map();
  const offline = () => !!ctx && typeof ctx.startRendering == 'function';
  const hidden = () => typeof document != 'undefined' && document.hidden;

  // ---------- The desk: effects and music, a small room, an echo, a limiter and a safety clip
  function build() {
    if (G || !ctx) return !!G;
    const gain = (v, to) => { const g = ctx.createGain(); g.gain.value = v; if (to) g.connect(to); return g; };
    const filter = (type, f, to, q = .7) => { const n = ctx.createBiquadFilter(); n.type = type; n.frequency.value = f; n.Q.value = q; if (to) n.connect(to); return n; };
    const clip = ctx.createWaveShaper(), curve = new Float32Array(1025);
    for (let i = 0; i < curve.length; i++) { const x = i / 512 - 1, a = Math.abs(x); curve[i] = Math.sign(x) * (a < .7 ? a : .7 + .24 * Math.tanh((a - .7) / .24)); }
    clip.curve = curve; clip.connect(ctx.destination);
    const limit = ctx.createDynamicsCompressor();
    limit.threshold.value = -10; limit.knee.value = 4; limit.ratio.value = 14; limit.attack.value = .003; limit.release.value = .18;
    limit.connect(gain(.8, clip));
    const master = gain(enabled ? 1 : 0, filter('highpass', 100, limit)); // phone speakers cannot move lower than this
    const sfx = gain(.9, master), duck = gain(1, master), music = gain(.48, duck);

    const room = ctx.createConvolver(), len = Math.floor(ctx.sampleRate * 1.1), ir = ctx.createBuffer(2, len, ctx.sampleRate);
    for (let c = 0; c < 2; c++) { const d = ir.getChannelData(c); for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / len) ** 3; }
    room.buffer = ir; room.connect(gain(.55, master));
    const rev = gain(1, filter('highpass', 300, room));

    const echo = ctx.createDelay(1), dly = gain(1, echo), tone = filter('lowpass', 2600);
    echo.delayTime.value = .23; echo.connect(tone); tone.connect(gain(.32, echo)); tone.connect(gain(.5, master));

    const noise = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate), nd = noise.getChannelData(0);
    for (let i = 0; i < nd.length; i++) nd[i] = Math.random() * 2 - 1;
    G = { master, sfx, duck, music, rev, dly, noise, gain, filter, out: { dry: sfx, rev, dly } };
    return true;
  }

  // ---------- Voices. `out` is { dry, rev, dly }.
  let vol = 1; // the current effect's level trim
  let fxLevel = 1, musicLevel = 1; // the player's own choice, 0 to 1
  function envelope(t, dur, peak, attack, out, rev, dly) {
    const g = ctx.createGain(), a = Math.min(attack, dur * .9);
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(peak * vol, t + a);
    g.gain.exponentialRampToValueAtTime(.0008, t + dur); g.gain.linearRampToValueAtTime(0, t + dur + .012);
    g.connect(out.dry);
    for (const [amount, to] of [[rev, out.rev], [dly, out.dly]]) if (amount) { const s = G.gain(amount, to); g.connect(s); }
    return g;
  }
  /** One or two oscillators. f glides to f2; an optional lowpass sweeps from cut to cut2. */
  function tone(out, t, { f, f2, type = 'sine', dur = .15, g = .2, a = .004, det = 0, cut, cut2, q = 1, rev = 0, dly = 0, vib, vibDepth = 0 }) {
    let into = envelope(t, dur, g, a, out, rev, dly);
    if (cut) { const lp = G.filter('lowpass', cut, into, q); lp.frequency.setValueAtTime(cut, t); if (cut2) lp.frequency.exponentialRampToValueAtTime(cut2, t + dur); into = lp; }
    for (const d of det ? [-det, det] : [0]) {
      const o = ctx.createOscillator(); o.type = type; o.detune.value = d;
      o.frequency.setValueAtTime(f, t); if (f2) o.frequency.exponentialRampToValueAtTime(f2, t + dur);
      if (vib) { const l = ctx.createOscillator(), depth = G.gain(vibDepth, o.frequency); l.frequency.value = vib; l.connect(depth); l.start(t); l.stop(t + dur + .05); }
      o.connect(det ? G.gain(.6, into) : into); o.start(t); o.stop(t + dur + .03);
    }
  }
  /** Filtered noise: air, grit, impacts, hats. */
  function hiss(out, t, { dur = .15, g = .2, a = .002, type = 'bandpass', f = 2000, f2, q = 1, rev = 0, dly = 0 }) {
    const s = ctx.createBufferSource(); s.buffer = G.noise; s.loop = true;
    const fl = G.filter(type, f, envelope(t, dur, g, a, out, rev, dly), q);
    fl.frequency.setValueAtTime(f, t); if (f2) fl.frequency.exponentialRampToValueAtTime(f2, t + dur);
    s.connect(fl); s.start(t, Math.random()); s.stop(t + dur + .03);
  }
  /** A glassy FM bell: the game's own "digital" voice. */
  function bell(out, t, f, { dur = .5, g = .15, ratio = 3.01, index = 1.6, rev = .25, dly = 0, a = .003 } = {}) {
    const c = ctx.createOscillator(), m = ctx.createOscillator(), depth = ctx.createGain();
    c.frequency.value = f; m.frequency.value = f * ratio;
    depth.gain.setValueAtTime(f * index, t); depth.gain.exponentialRampToValueAtTime(f * .03, t + dur * .7);
    m.connect(depth); depth.connect(c.frequency); c.connect(envelope(t, dur, g, a, out, rev, dly));
    c.start(t); m.start(t); c.stop(t + dur + .03); m.stop(t + dur + .03);
  }
  const thump = (out, t, g = .4, dur = .16, f = 260) => { tone(out, t, { f, f2: 105, type: 'triangle', dur, g }); hiss(out, t, { dur: .025, g: g * .5, type: 'highpass', f: 1800 }); };
  const run = (out, t, notes, gap, opts) => notes.forEach((n, i) => bell(out, t + i * gap, hz(n), opts));

  // ---------- One-shot effects. Each takes (out, time, opts) and returns nothing.
  const FX = {
    tap: (o, t) => { bell(o, t, hz(86), { dur: .09, g: .11, index: .8, rev: .05 }); hiss(o, t, { dur: .02, g: .08, f: 5000 }); },
    back: (o, t) => { bell(o, t, hz(81), { dur: .08, g: .1, index: .7 }); bell(o, t + .05, hz(74), { dur: .12, g: .1, index: .7 }); },
    error: (o, t) => { for (const d of [0, .1]) tone(o, t + d, { f: 233, f2: 208, type: 'square', dur: .085, g: .16, cut: 1400, det: 18 }); },

    step: (o, t) => { hiss(o, t, { dur: .06, g: .09, f: 1400, f2: 700, q: .8 }); tone(o, t, { f: 320, f2: 210, dur: .05, g: .07, type: 'triangle' }); },
    pickup: (o, t) => { run(o, t, [81, 88, 93], .065, { dur: .28, g: .12, dly: .3 }); hiss(o, t + .1, { dur: .25, g: .05, type: 'highpass', f: 6000, rev: .3 }); },
    notify: (o, t) => { run(o, t, [76, 83, 81], .13, { dur: .45, g: .14, dly: .35 }); },
    detect: (o, t) => { // a sonar ping, then something glitching back
      bell(o, t, hz(79), { dur: .5, g: .2, ratio: 2, dly: .5 }); bell(o, t + .17, hz(85), { dur: .5, g: .2, ratio: 2, dly: .5 });
      for (let i = 0; i < 5; i++) tone(o, t + .34 + i * .035, { f: 500 + (i * 397 % 900), type: 'square', dur: .03, g: .07, cut: 3200 });
    },
    scanLock: (o, t) => { run(o, t, [84, 84, 91], .08, { dur: .12, g: .13, index: .9 }); },
    boot: (o, t, p) => { tone(o, t, { f: 300 * 2 ** (num(p.i, 0) / 5), type: 'square', dur: .045, g: .08, cut: 2600 }); hiss(o, t, { dur: .03, g: .07, f: 4200 }); },

    battleStart: (o, t) => {
      hiss(o, t, { dur: .55, g: .22, a: .45, f: 300, f2: 6000, q: 1.4, rev: .3 }); tone(o, t, { f: 110, f2: 440, type: 'sawtooth', dur: .5, g: .12, a: .4, det: 14, cut: 400, cut2: 3000 });
      thump(o, t + .5, .5, .3); for (const n of [52, 59, 64, 67]) tone(o, t + .5, { f: hz(n), type: 'sawtooth', dur: .55, g: .07, det: 11, cut: 4000, cut2: 500, rev: .4 });
    },
    ramReady: (o, t) => { bell(o, t, hz(91), { dur: .16, g: .09, index: .6, ratio: 2 }); bell(o, t + .06, hz(96), { dur: .22, g: .08, index: .6, ratio: 2 }); },
    move: (o, t) => { hiss(o, t, { dur: .07, g: .1, f: 900, f2: 2600, q: 1.5 }); tone(o, t, { f: 260, f2: 390, dur: .05, g: .06 }); },

    projectile: (o, t) => { tone(o, t, { f: 1500, f2: 330, type: 'sawtooth', dur: .17, g: .14, cut: 5000, cut2: 900, det: 9 }); hiss(o, t, { dur: .2, g: .16, f: 4500, f2: 900, q: 1.2, rev: .15 }); },
    beam: (o, t) => {
      tone(o, t, { f: 440, f2: 520, type: 'sawtooth', dur: .46, g: .13, a: .03, det: 22, cut: 900, cut2: 5200, q: 6, rev: .2 });
      tone(o, t, { f: 1320, type: 'sine', dur: .4, g: .07, vib: 38, vibDepth: 90 }); hiss(o, t, { dur: .42, g: .07, a: .05, type: 'highpass', f: 3500 });
    },
    area: (o, t) => { thump(o, t, .42, .3, 300); hiss(o, t, { dur: .6, g: .26, type: 'lowpass', f: 5000, f2: 250, rev: .35 }); for (const n of [57, 63, 70]) tone(o, t + .02, { f: hz(n), f2: hz(n - 7), type: 'square', dur: .4, g: .06, cut: 2200, cut2: 400 }); },
    heal: (o, t) => { run(o, t, [72, 76, 79, 83, 88], .07, { dur: .55, g: .1, ratio: 2, index: .7, rev: .5 }); tone(o, t, { f: hz(60), f2: hz(72), type: 'triangle', dur: .6, g: .09, a: .2, rev: .4 }); },
    shield: (o, t) => { bell(o, t, 262, { dur: .6, g: .2, ratio: 1.41, index: 2.4, rev: .3 }); tone(o, t, { f: 180, f2: 720, type: 'triangle', dur: .18, g: .14 }); hiss(o, t + .04, { dur: .3, g: .07, f: 2500, q: 8, rev: .3 }); },
    summon: (o, t) => { for (let i = 0; i < 7; i++) tone(o, t + i * .04, { f: hz(60 + [0, 7, 3, 10, 7, 14, 19][i]), type: 'square', dur: .07, g: .08, cut: 2800, dly: .4 }); tone(o, t + .1, { f: 220, f2: 880, type: 'sawtooth', dur: .4, g: .07, a: .3, det: 30, cut: 2000, rev: .4 }); },

    blaster: (o, t, p) => {
      const level = Math.max(0, Math.min(2, num(p.level, 0)));
      if (!level) { tone(o, t, { f: 980, f2: 420, type: 'square', dur: .07, g: .09, cut: 3500 }); hiss(o, t, { dur: .045, g: .09, f: 3200 }); }
      else if (level == 1) { tone(o, t, { f: 760, f2: 210, type: 'sawtooth', dur: .2, g: .17, det: 14, cut: 4200, cut2: 700 }); hiss(o, t, { dur: .18, g: .18, f: 2600, f2: 700, rev: .15 }); }
      else { thump(o, t, .45, .26, 340); tone(o, t, { f: 620, f2: 120, type: 'sawtooth', dur: .45, g: .18, det: 25, cut: 5500, cut2: 450, rev: .25 }); hiss(o, t, { dur: .5, g: .24, type: 'lowpass', f: 7000, f2: 350, rev: .3 }); bell(o, t, hz(88), { dur: .3, g: .08, ratio: 1.5, index: 3 }); }
    },
    chargeReady: (o, t, p) => { const top = num(p.level, 1) >= 2; run(o, t, top ? [84, 91, 96] : [79, 86], .045, { dur: top ? .3 : .18, g: .12, ratio: 2, index: .9, rev: .2 }); },

    hit: (o, t) => { hiss(o, t, { dur: .08, g: .24, f: 2200, f2: 800, q: .7 }); tone(o, t, { f: 520, f2: 190, type: 'square', dur: .08, g: .12, cut: 2400 }); },
    hurt: (o, t) => { thump(o, t, .5, .2, 280); tone(o, t, { f: 330, f2: 147, type: 'sawtooth', dur: .28, g: .17, det: 40, cut: 1800, cut2: 500 }); hiss(o, t, { dur: .2, g: .18, f: 1100, q: .6 }); },
    crack: (o, t) => { for (const [d, f] of [[0, 3400], [.028, 2100], [.075, 4200]]) hiss(o, t + d, { dur: .03, g: .2, f, q: 3 }); tone(o, t, { f: 240, f2: 160, type: 'triangle', dur: .09, g: .12 }); },
    break: (o, t) => { thump(o, t, .5, .25, 230); hiss(o, t, { dur: .45, g: .28, type: 'lowpass', f: 3500, f2: 260, rev: .25 }); for (let i = 1; i < 6; i++) hiss(o, t + i * .05, { dur: .045, g: .12, f: 800 + (i * 1330 % 2600), q: 4 }); },
    partBreak: (o, t) => { FX.break(o, t, {}); bell(o, t + .03, 330, { dur: .5, g: .14, ratio: 1.37, index: 4 }); tone(o, t + .1, { f: 660, f2: 150, type: 'square', dur: .4, g: .09, cut: 1500, vib: 22, vibDepth: 80 }); },
    // The one sound that must be read at once: two hard, rising tritone pulses that nothing else uses.
    windup: (o, t, p) => {
      const notes = p.shot ? [85, 85, 85] : [76, 82], gap = p.shot ? .075 : .12;
      notes.forEach((n, i) => { tone(o, t + i * gap, { f: hz(n), type: 'square', dur: gap * .75, g: .2, a: .002, cut: 5000 }); tone(o, t + i * gap, { f: hz(n - 12), type: 'sawtooth', dur: gap * .75, g: .13, a: .002, det: 15, cut: 3000 }); });
    },
    enemyAttack: (o, t) => { hiss(o, t, { dur: .18, g: .2, f: 3000, f2: 500, q: 2 }); tone(o, t, { f: 400, f2: 160, type: 'sawtooth', dur: .14, g: .1, cut: 1600 }); },
    enemyShot: (o, t) => { tone(o, t, { f: 300, f2: 900, type: 'sawtooth', dur: .14, g: .1, det: 30, cut: 2000 }); hiss(o, t, { dur: .12, g: .1, f: 1500, f2: 3500 }); },
    blocked: (o, t) => { bell(o, t, 440, { dur: .14, g: .16, ratio: 1.41, index: 3, rev: .1 }); hiss(o, t, { dur: .04, g: .14, f: 1800 }); },
    jam: (o, t) => { for (let i = 0; i < 4; i++) tone(o, t + i * .045, { f: i % 2 ? 210 : 290, type: 'square', dur: .035, g: .1, cut: 1500 }); },
    interrupt: (o, t) => { tone(o, t, { f: 900, f2: 200, type: 'square', dur: .12, g: .11, cut: 3000 }); bell(o, t + .09, hz(88), { dur: .25, g: .13, dly: .25 }); },
    counter: (o, t) => { hiss(o, t, { dur: .05, g: .25, type: 'highpass', f: 3000 }); thump(o, t, .3, .1); run(o, t + .02, [83, 90], .055, { dur: .4, g: .17, ratio: 1.5, index: 2.2, dly: .3 }); },
    combo: (o, t) => { run(o, t, [76, 80, 83, 88], .05, { dur: .3, g: .13, index: 1.2, dly: .25 }); thump(o, t, .25, .09); },
    overdraw: (o, t) => { tone(o, t, { f: 466, f2: 147, type: 'sawtooth', dur: .5, g: .17, det: 35, cut: 2400, cut2: 300, q: 8 }); tone(o, t, { f: 196, type: 'square', dur: .2, g: .1, cut: 900 }); hiss(o, t, { dur: .3, g: .09, f: 5000, f2: 1000 }); },
    stun: (o, t) => { tone(o, t, { f: 600, f2: 520, type: 'square', dur: .32, g: .1, cut: 2500, vib: 28, vibDepth: 170 }); hiss(o, t, { dur: .2, g: .1, f: 6000, q: 3 }); },
    freeze: (o, t) => { run(o, t, [100, 95, 103, 98], .04, { dur: .45, g: .07, ratio: 2.76, index: 1.3, rev: .5 }); hiss(o, t, { dur: .35, g: .1, type: 'highpass', f: 5000, rev: .3 }); },
    pull: (o, t) => { tone(o, t, { f: 180, f2: 760, type: 'sawtooth', dur: .24, g: .13, cut: 2400, q: 5 }); hiss(o, t + .22, { dur: .05, g: .2, f: 2000 }); },
    fork: (o, t) => { for (const [d, f] of [[0, 660], [.05, 663], [.1, 990]]) tone(o, t + d, { f, type: 'square', dur: .07, g: .09, cut: 3000, dly: .3 }); },
    decoy: (o, t) => { bell(o, t, hz(72), { dur: .4, g: .14, ratio: 2.5, dly: .45 }); },
    pop: (o, t) => { tone(o, t, { f: 700, f2: 1700, dur: .06, g: .18 }); hiss(o, t + .02, { dur: .08, g: .14, f: 3000 }); },
    dazed: (o, t) => { run(o, t, [88, 84, 88, 84], .09, { dur: .2, g: .1, ratio: 2, index: .8, rev: .3 }); },
    delete: (o, t) => { for (let i = 0; i < 8; i++) tone(o, t + i * .04, { f: 1400 / (1 + i * .45), type: 'square', dur: .035, g: .1, cut: 4000 }); hiss(o, t + .1, { dur: .4, g: .15, f: 4000, f2: 400, rev: .3 }); },

    ultimaReady: (o, t) => {
      tone(o, t, { f: hz(52), f2: hz(64), type: 'sawtooth', dur: .9, g: .13, a: .5, det: 18, cut: 500, cut2: 4500, rev: .4 });
      run(o, t + .3, [76, 83, 88, 95], .09, { dur: .8, g: .14, ratio: 2, rev: .5, dly: .3 }); hiss(o, t, { dur: .7, g: .12, a: .6, type: 'highpass', f: 2500, rev: .3 });
    },
    // The hit lands .45 s in, when the rules' cast ends (ULT_CAST).
  // opts.card (an Ultima's key) or opts.id (0 to 9) gives each Digitar's Ultima its own key, edge and signature run.
    ultima: (o, t, p) => {
      const named = ULTIMAS.indexOf(p.card), id = named >= 0 ? named : ((Math.trunc(num(p.id, 0)) % 10) + 10) % 10, // a rules event's id is the fighter's, so card wins
        root = 50 + [0, 3, 5, 7, 10, 2, 8, 1, 6, 4][id], type = id % 2 ? 'square' : 'sawtooth';
      hiss(o, t, { dur: .44, g: .2, a: .38, f: 250, f2: 7000, q: 2, rev: .3 }); tone(o, t, { f: hz(root), f2: hz(root + 24), type, dur: .44, g: .12, a: .36, det: 20, cut: 600, cut2: 5000 });
      const hit = t + .45;
      thump(o, hit, .65, .5, 330); hiss(o, hit, { dur: 1.1, g: .3, type: 'lowpass', f: 8000, f2: 200, rev: .5 });
      for (const n of [0, 7, 12, id % 3 == 0 ? 16 : id % 3 == 1 ? 15 : 17]) tone(o, hit, { f: hz(root + n), type, dur: 1.2, g: .075, det: 16, cut: 5000, cut2: 600, rev: .4 });
      const shape = [[0, 7, 12, 19, 24], [24, 19, 12, 7, 0], [0, 12, 7, 19, 24], [12, 14, 19, 21, 26], [0, 6, 12, 18, 24]][id % 5];
      shape.forEach((n, i) => bell(o, hit + .06 + i * (id < 5 ? .07 : .11), hz(root + 24 + n), { dur: .5, g: .11, ratio: id < 5 ? 2 : 3.53, index: 2, dly: .35 }));
    },

    captureThrow: (o, t) => { hiss(o, t, { dur: .32, g: .18, a: .1, f: 700, f2: 4500, q: 3 }); tone(o, t, { f: 300, f2: 1200, type: 'triangle', dur: .3, g: .14, vib: 18, vibDepth: 60, dly: .2 }); },
    lockHit: (o, t, p) => { const n = [79, 83, 86][Math.max(0, Math.min(2, num(p.ring, 1) - 1))]; bell(o, t, hz(n), { dur: .35, g: .2, ratio: 2, index: 1.2 }); hiss(o, t, { dur: .035, g: .2, f: 3800, q: 2 }); thump(o, t, .2, .08); },
    lockMiss: (o, t) => { tone(o, t, { f: 277, f2: 175, type: 'sawtooth', dur: .24, g: .16, det: 30, cut: 1300 }); hiss(o, t, { dur: .12, g: .1, f: 600 }); },
    lockPerfect: (o, t) => { FX.lockHit(o, t, { ring: 3 }); run(o, t + .07, [91, 95, 98, 103], .055, { dur: .6, g: .1, ratio: 2, index: 1, rev: .5, dly: .3 }); },
    captureSuccess: (o, t) => {
      for (let i = 0; i < 3; i++) { bell(o, t + i * .22, hz(72 + i * 2), { dur: .14, g: .14, index: .8 }); hiss(o, t + i * .22, { dur: .03, g: .12, f: 2500 }); }
      run(o, t + .7, [76, 81, 85, 88, 93], .075, { dur: .7, g: .13, ratio: 2, index: 1.1, rev: .45, dly: .25 });
      for (const n of [57, 64, 69, 73]) tone(o, t + .7, { f: hz(n), type: 'triangle', dur: .9, g: .08, a: .04, rev: .4 });
    },
    breakFree: (o, t) => { hiss(o, t, { dur: .3, g: .28, f: 5000, f2: 600, q: .8, rev: .25 }); bell(o, t, 523, { dur: .3, g: .14, ratio: 1.41, index: 5 }); tone(o, t + .08, { f: 196, f2: 440, type: 'sawtooth', dur: .4, g: .15, det: 45, cut: 2200, vib: 31, vibDepth: 40 }); },

    victory: (o, t) => { run(o, t, [72, 76, 79], .11, { dur: .3, g: .14, index: 1.1 }); for (const n of [60, 67, 72, 76, 81]) tone(o, t + .34, { f: hz(n), type: 'sawtooth', dur: .9, g: .055, det: 9, cut: 3500, cut2: 900, rev: .4 }); bell(o, t + .34, hz(84), { dur: .9, g: .13, rev: .4 }); },
    defeat: (o, t) => { [64, 60, 55].forEach((n, i) => tone(o, t + i * .2, { f: hz(n), f2: hz(n - 1), type: 'sawtooth', dur: i == 2 ? .9 : .28, g: .12, det: 14, cut: 1800, cut2: 400, rev: .4 })); },
    levelUp: (o, t) => { run(o, t, [69, 73, 76, 81, 85, 88], .065, { dur: .4, g: .12, ratio: 2, dly: .25 }); for (const n of [69, 73, 76]) tone(o, t + .42, { f: hz(n), type: 'triangle', dur: .8, g: .09, rev: .5 }); hiss(o, t + .4, { dur: .6, g: .06, type: 'highpass', f: 7000, rev: .4 }); },
    forge: (o, t) => {
      for (const d of [0, .2]) { bell(o, t + d, 587, { dur: .22, g: .18, ratio: 1.41, index: 3.5 }); hiss(o, t + d, { dur: .05, g: .2, f: 3000 }); thump(o, t + d, .25, .08); }
      hiss(o, t + .42, { dur: .45, g: .1, a: .1, f: 1000, f2: 8000, q: 2, rev: .3 }); run(o, t + .48, [81, 86, 90], .07, { dur: .55, g: .13, ratio: 2, rev: .4 });
    }
  };

  // Levels balanced by ear-weight: small quick sounds need lifting to be heard over music on a phone.
  const TRIM = {
    tap: 4.5, back: 2.4, error: 1.2, step: 3.5, pickup: 1.6, detect: 1.4, scanLock: 1.5, boot: 2.5, ramReady: 2, move: 4, projectile: 4, beam: 2.5, area: 1.6, shield: 1.7, summon: 2.2,
    blaster: 3, chargeReady: 2, hit: 4, hurt: 2.4, crack: 4, break: 1.9, windup: 1.7, enemyAttack: 4, enemyShot: 4, blocked: 3, jam: 1.6, interrupt: 2, counter: 1.7, combo: 1.5,
    overdraw: 2.3, stun: 3, freeze: 1.6, pull: 3, fork: 2, decoy: 2.5, pop: 3, dazed: 1.8, delete: 2, captureThrow: 4, lockHit: 2.8, lockMiss: 4, breakFree: 2, defeat: 1.8
  };

  // Effects big enough to push the music down: [level, seconds]
  const DUCK = {
    detect: [.55, .6], battleStart: [.4, .9], windup: [.55, .3], counter: [.6, .4], combo: [.7, .3], hurt: [.65, .25], break: [.65, .3], partBreak: [.55, .5], overdraw: [.65, .4],
    ultimaReady: [.45, .9], ultima: [.25, 1.7], captureThrow: [.6, .4], captureSuccess: [.3, 1.6], breakFree: [.5, .5], victory: [.25, 1.3], defeat: [.25, 1.3], levelUp: [.35, 1], forge: [.55, .9]
  };

  // ---------- Music: patterns on a sixteenth-note grid, scheduled a little ahead of the clock
  const every = (s, list) => list.includes(s % 16);
  const kick = (o, t, g = .4) => thump(o, t, g, .13, 240);
  const snare = (o, t, g = .18) => { hiss(o, t, { dur: .13, g, f: 1900, q: .7, rev: .15 }); tone(o, t, { f: 250, f2: 180, type: 'triangle', dur: .07, g: g * .7 }); };
  const hat = (o, t, g = .06, dur = .035) => hiss(o, t, { dur, g, type: 'highpass', f: 7500 });
  const bass = (o, t, n, dur, g = .16, cut = 900) => tone(o, t, { f: hz(n), type: 'sawtooth', dur, g, a: .008, det: 7, cut, cut2: 350 });
  const pad = (o, t, notes, dur, g = .035, cut = 1600) => notes.forEach(n => tone(o, t, { f: hz(n), type: 'sawtooth', dur, g, a: dur * .3, det: 10, cut, rev: .4 }));
  const pluck = (o, t, n, g = .09, dur = .3) => bell(o, t, hz(n), { dur, g, ratio: 2, index: .9, rev: .25, dly: .3 });

  const TRACKS = {
    // Night walk: 100 beats a minute (an easy stride), a 3-3-2 pulse under a kalimba-like line.
    map: { bpm: 100, len: 128, play(o, s, t, d) {
      const bar = (s >> 4) % 4, i = s % 16, root = [50, 55, 48, 45][bar], chord = [[62, 65, 69, 76], [62, 67, 71, 74], [60, 64, 67, 71], [60, 64, 69, 72]][bar];
      if (!i) pad(o, t, chord, d * 16, .022, 1300);
      if (every(s, [0, 6, 12])) bass(o, t, root, d * 4, .12, 700);
      if (every(s, [0, 8])) kick(o, t, .2);
      if (every(s, [3, 6, 11, 14])) hiss(o, t, { dur: .04, g: .05, f: 2600, q: 5 }); // wood block
      if (s % 2 == 0) hat(o, t, i % 4 == 2 ? .035 : .018);
      const line = s < 64 ? { 0: 2, 3: 3, 6: 1, 10: 2, 14: 0 } : { 2: 3, 4: 2, 8: 1, 11: 3, 12: 2 };
      if (i in line) pluck(o, t, chord[line[i]] + 12, .075);
    } },
    // Battle: 138, four bars of E minor, broken kick and an arpeggio that never rests.
    battle: { bpm: 138, len: 128, play(o, s, t, d) {
      const bar = (s >> 4) % 4, i = s % 16, root = [52, 48, 50, 47][bar], chord = [[64, 67, 71], [64, 67, 72], [62, 66, 69], [63, 66, 71]][bar];
      if (every(s, [0, 3, 8, 10])) kick(o, t, .36);
      if (every(s, [4, 12])) snare(o, t, .17);
      hat(o, t, i % 4 == 2 ? .06 : .025, i % 4 == 2 ? .07 : .03);
      if (s % 2 == 0) bass(o, t, root + (every(s, [6, 14]) ? 12 : 0), d * 1.7, .12, 1100);
      if (s >= 32) tone(o, t, { f: hz(chord[(i * 2) % 3] + (i % 8 < 4 ? 12 : 0)), type: 'square', dur: d * .9, g: .03, cut: 2600, dly: .2 });
      if (every(s, [0, 11]) && bar % 2 == 0) pad(o, t, chord, d * 5, .035, 2800);
      if (s >= 64) { const line = { 0: 2, 6: 1, 8: 2, 14: 0 }; if (i in line) pluck(o, t, chord[line[i]] + 12, .08, .25); }
    } },
    // Boss: 150, a flattened second grinding against the root, with a siren on top.
    boss: { bpm: 150, len: 64, play(o, s, t, d) {
      const bar = (s >> 4) % 4, i = s % 16, root = [49, 49, 50, 47][bar];
      if (every(s, [0, 2, 6, 8, 10])) kick(o, t, .34);
      if (every(s, [4, 12]) || (bar == 3 && i > 11)) snare(o, t, .2);
      hat(o, t, s % 2 ? .02 : .05);
      if (!every(s, [3, 11])) bass(o, t, root + (every(s, [7, 15]) ? 13 : every(s, [5, 13]) ? 12 : 0), d * .9, .13, 1500);
      if (!i) pad(o, t, [root + 12, root + 13, root + 19], d * 14, .032, 2200);
      if (every(s, [0, 3, 6]) && bar % 2) tone(o, t, { f: hz(root + 25), f2: hz(root + 24), type: 'square', dur: d * 2.5, g: .05, cut: 3000, dly: .25 });
      if (every(s, [8, 12]) && !(bar % 2)) pluck(o, t, root + (i == 8 ? 31 : 30), .09, .35);
    } },
    // Title: slow and wide, the city from a rooftop.
    title: { bpm: 84, len: 128, play(o, s, t, d) {
      const bar = (s >> 4) % 4, i = s % 16, root = [53, 52, 50, 48][bar], chord = [[65, 69, 71, 76], [64, 67, 71, 74], [62, 65, 69, 76], [60, 64, 67, 74]][bar];
      if (!i) { pad(o, t, chord, d * 17, .03, 1500); bass(o, t, root, d * 10, .1, 600); }
      if (s % 3 == 0) pluck(o, t, chord[(s / 3) % 4] + 12, .055, .5);
      if (s >= 64 && every(s, [0, 10])) kick(o, t, .18);
      if (s >= 64 && every(s, [8])) hiss(o, t, { dur: .2, g: .07, f: 2200, rev: .5 });
    } },
    // Stings play once. `once` is their length in steps.
    victory: { bpm: 132, len: 40, once: true, play(o, s, t, d) {
      const line = { 0: 72, 2: 76, 4: 79, 7: 77, 8: 81, 10: 84, 16: 88 };
      if (s in line) pluck(o, t, line[s], .15, s == 16 ? 1.4 : .35);
      if (s == 0 || s == 8) { pad(o, t, s ? [65, 69, 72] : [60, 64, 67], d * 8, .06, 3000); kick(o, t, .3); bass(o, t, s ? 53 : 48, d * 6); }
      if (s == 16) { pad(o, t, [60, 67, 72, 76], d * 22, .06, 3500); kick(o, t, .4); bass(o, t, 48, d * 16); hiss(o, t, { dur: 1.2, g: .08, type: 'highpass', f: 6000, rev: .5 }); }
    } },
    defeat: { bpm: 72, len: 24, once: true, play(o, s, t, d) {
      const line = { 0: 76, 3: 72, 6: 71, 10: 64 };
      if (s in line) pluck(o, t, line[s], .12, s == 10 ? 1.5 : .7);
      if (s == 0) pad(o, t, [57, 60, 64], d * 10, .055, 1200);
      if (s == 10) { pad(o, t, [52, 59, 62, 65], d * 13, .045, 900); bass(o, t, 52, d * 12, .12, 600); }
    } }
  };

  // ---------- Music transport
  function fill(until) {
    const m = track; if (!m) return;
    const d = 60 / m.def.bpm / 4;
    if (m.next < ctx.currentTime - .05) m.next = ctx.currentTime + .05; // after a stall, pick up from now instead of catching up
    while (m.next < until && !(m.def.once && m.step >= m.def.len)) { m.def.play(m.out, m.step % m.def.len, m.next, d); m.step++; m.next += d; }
  }
  function halt() { if (timer !== null) { clearInterval(timer); timer = null; } }
  function drop(t, fade) {
    const m = track; track = null; halt(); if (!m) return;
    for (const g of m.gains) { g.gain.cancelScheduledValues(t); g.gain.setTargetAtTime(0, t, fade / 4); }
    if (!offline()) setTimeout(() => m.gains.forEach(g => g.disconnect()), (fade + 2) * 1000);
  }
  function start(name, { at, until, fade = 1.2 } = {}) {
    const t = Math.max(num(at, 0), ctx.currentTime), had = !!track;
    drop(t, fade);
    const def = TRACKS[name], dry = G.gain(0, G.music), rev = G.gain(0, G.rev), dly = G.gain(0, G.dly);
    for (const [g, v] of [[dry, 1], [rev, .5], [dly, .5]]) { g.share = v; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v * musicLevel, t + (had && !def.once ? fade : .05)); }
    track = { name, def, step: 0, next: t + .03, out: { dry, rev, dly }, gains: [dry, rev, dly] };
    if (offline()) return fill(num(until, t + 15));
    fill(ctx.currentTime + .35);
    timer = setInterval(() => { try { if (enabled && !hidden()) fill(ctx.currentTime + .35); if (track?.def.once && track.step >= track.def.len) halt(); } catch { halt(); } }, 90);
  }
  const resumeMusic = () => { if (G && enabled && !hidden() && want && !track && !offline() && !TRACKS[want].once) start(want); };

  // ---------- The charge hum, held until stopped
  function stopLoop(at) {
    const l = loop; loop = null; if (!l) return;
    const t = Math.max(num(at, 0), ctx.currentTime);
    l.g.gain.cancelScheduledValues(t); l.g.gain.setTargetAtTime(0, t, .025);
    for (const o of l.osc) try { o.stop(t + .15); } catch { /* already stopped */ }
  }
  function chargeLoop(t, dur = 6) {
    if (loop) return loop.handle;
    const g = G.gain(0, G.sfx), lp = G.filter('lowpass', 500, g, 7), trem = ctx.createOscillator(), depth = ctx.createGain();
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(.075 * fxLevel, t + .25);
    lp.frequency.setValueAtTime(500, t); lp.frequency.exponentialRampToValueAtTime(3800, t + 1.6);
    const osc = [-12, 12].map(det => { const o = ctx.createOscillator(); o.type = 'sawtooth'; o.detune.value = det; o.frequency.setValueAtTime(165, t); o.frequency.exponentialRampToValueAtTime(495, t + 1.6); o.connect(lp); return o; });
    trem.frequency.setValueAtTime(9, t); trem.frequency.linearRampToValueAtTime(26, t + 1.6); depth.gain.value = 600; trem.connect(depth); depth.connect(lp.frequency);
    osc.push(trem);
    for (const o of osc) { o.start(t); o.stop(t + dur + .2); }
    g.gain.setTargetAtTime(0, t + dur, .03); // never hums for ever
    const l = { g, osc }, handle = { stop: () => { try { if (loop === l) stopLoop(); } catch { /* no sound is fine */ } } };
    l.handle = handle; loop = l; osc[0].onended = () => { if (loop === l) loop = null; };
    return handle;
  }

  if (typeof document != 'undefined') document.addEventListener('visibilitychange', () => {
    try {
      if (!ctx || offline()) return;
      if (hidden()) { stopLoop(); drop(ctx.currentTime, .1); ctx.suspend?.()?.catch?.(() => {}); }
      else if (enabled) ctx.resume?.()?.then(resumeMusic, () => {});
    } catch { /* no sound is fine */ }
  });

  return {
    /** Call from a tap or key press. Safe to call again and again. */
    unlock() {
      try {
        if (!ctx) { const AC = globalThis.AudioContext || globalThis.webkitAudioContext; if (!AC) return; ctx = new AC(); }
        if (!build()) return;
        if (!offline() && ctx.state != 'running' && enabled && !hidden()) {
          resuming = true;
          const s = ctx.createBufferSource(); s.buffer = ctx.createBuffer(1, 1, ctx.sampleRate); s.connect(ctx.destination); s.start(); // wakes iOS
          ctx.resume()?.then(() => { resuming = false; resumeMusic(); }, () => { resuming = false; });
        } else resumeMusic();
      } catch { resuming = false; }
    },
    setEnabled(on) {
      try {
        enabled = !!on; if (!G) return;
        const t = ctx.currentTime;
        G.master.gain.cancelScheduledValues(t); G.master.gain.setTargetAtTime(enabled ? 1 : 0, t, .02);
        if (!enabled) { stopLoop(); drop(t, .2); } else if (ctx.state == 'running') resumeMusic(); else this.unlock();
      } catch { /* no sound is fine */ }
    },
    /** How loud effects and music are, each from 0 to 1. */
    setLevels(effects, music) {
      fxLevel = Math.max(0, Math.min(1, num(effects, 1))); musicLevel = Math.max(0, Math.min(1, num(music, 1)));
      try { if (track && ctx) for (const g of track.gains) { g.gain.cancelScheduledValues(ctx.currentTime); g.gain.setTargetAtTime(g.share * musicLevel, ctx.currentTime, .05); } } catch { /* no sound is fine */ }
    },
    /** A sound name or a rules event type, with that event as opts. opts.when (context time) delays it. */
    play(name, opts) {
      try {
        const p = opts || {};
        if (name == 'chargeStop') { if (G) stopLoop(p.when); return; }
        const [n, o] = resolve(name, p);
        if (!enabled || !fxLevel || !ctx || !build() || hidden() || !(offline() || resuming || ctx.state == 'running')) return;
        const t = Math.max(num(o.when, 0), ctx.currentTime) + .005;
        if (n == 'chargeLoop') return chargeLoop(t, o.dur);
        if (!Object.hasOwn(FX, n)) return;
        const key = n + (o.level ?? '') + (o.ring ?? '') + (o.i ?? '');
        if (Math.abs(t - (last.get(key) ?? -9)) < .035) return; // one hit on five Hexlings is one sound
        last.set(key, t);
        vol = (n == 'blaster' && o.level >= 2 ? 1.6 : TRIM[n] ?? 1) * fxLevel;
        try { FX[n](G.out, t, o); } finally { vol = 1; }
        if (DUCK[n]) { const [to, hold] = DUCK[n], g = G.duck.gain; g.cancelScheduledValues(t); g.setTargetAtTime(to, t, .02); g.setTargetAtTime(1, t + hold, .25); }
      } catch { /* a sound must never break the game */ }
    },
    /** 'title', 'map', 'battle', 'boss' loop; 'victory' and 'defeat' play once; null fades out. */
    music(name, opts) {
      try {
        if (name != null && !Object.hasOwn(TRACKS, name)) return;
        const same = name === want && (name == null || (track && !track.def.once));
        want = name ?? null;
        if (same || !G || !enabled || hidden()) return;
        if (want) start(want, opts); else drop(Math.max(num(opts?.at, 0), ctx.currentTime), num(opts?.fade, 1.2));
      } catch { /* no sound is fine */ }
    },
    /** Every effect and track name. */
    names: { effects: [...Object.keys(FX), 'chargeLoop', 'chargeStop'], music: Object.keys(TRACKS) }
  };
}
