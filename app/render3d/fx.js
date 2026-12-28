// Everything that flies, bursts, cracks or glows in a battle: turns the events of core/battle.js into launch,
// travel, contact and what is left behind. It never changes the battle. Pools: fx-pool.js. Tiles: fx-tiles.js.
import { createPools, SHAPE, DOT } from './fx-pool.js';
import { createTiles } from './fx-tiles.js';
import { createProps } from './fx-props.js';
import { createCapture } from './fx-capture.js';
import { BROKEN } from '../../core/battle.js';
import { ULT } from '../../core/ultimas.js';

const RED = '#ff1e30', BLUE = '#3ab4ff', WHITE = '#ffffff', AMBER = '#ffb52e';
// The colour of each script and of each Hexling's ground strike
const GOLD = '#ffb02e', SKY = '#58b8ff', VIOLET = '#c23cff', ICE = '#6fe6ff', GREEN = '#3dff9a', FIRE = '#ff6a1a', PINK = '#ff5ad0', TEAL = '#4ff0dc', VOLT = '#ffe23f';
const HUE = { ball: BLUE, bolt: '#59d8ff', blast: '#8cf0ff', dart: '#7fdcff', bollard: '#5fe8ff', puddle: '#4aa8ff', espresso: '#7dff8a', lamp: '#ffd23f', sweep: '#ff9a2e', roadworks: '#ff8a1e', gust: '#d8f4ff', decoy: PINK,
  hexchrono: ICE, hextether: GREEN, hexwall: FIRE, hexecho: PINK, hexburst: VOLT, clock: ICE, tick: ICE, hook: GREEN, claw: GREEN, charge: FIRE, ember: FIRE, stampede: FIRE, fork: PINK, echo: PINK, pounce: PINK, spark: VOLT, burst: VOLT };

export function createFx(world) {
  const { THREE, calm } = world, W = world.tileW, D = world.tileD;
  const pools = createPools(world), tiles = createTiles(world, pools.now), props = createProps(world);
  const { decal, hold, burst, spark, number, rnd } = pools;
  if (world.arena) world.arena.ownWarnings = false;
  const light = (x, y, z, hue, k) => world.light?.(x, y, z, hue, k);
  const capture = createCapture(world, pools, props, light);
  const X = r => (2.5 - r) * W, Z = c => (c - 1) * D, flat = new THREE.Vector3(), a_ = new THREE.Vector3(), b_ = new THREE.Vector3();
  const floor = p => flat.set(p.x, .03, p.z);
  const at = (x, y, z, to = a_) => to.set(x, y, z);
  // A point on a fighter, or over its tile when it is not there.
  function point(id, name, c = 1, r = 1, y = .8) { const p = world.unit(id)?.anchor?.(name); return p && isFinite(p.x) ? p : new THREE.Vector3(X(r), y, Z(c)); }

  let beams = [], caster = 0, waits = [], shots = new Map(), slow = 0, threat = 0, struck = null;
  const after = (t, f) => waits.push({ t, f });

  // ---------- The parts effects are built from
  const glow = (p, hue, size, life = .3, gain = 1) => decal(SHAPE.glow, p, [size, 0, 0], [0, size, 0], hue, { life, from: .7, to: 1.2, gain });
  const spill = (p, hue, size, life = .5, gain = 1.3) => decal(SHAPE.floor, floor(p), [size, 0, 0], [0, 0, size * .8], hue, { life, gain });
  const ring = (p, hue, size, life = .4, o) => decal(SHAPE.ring, floor(p), [size, 0, 0], [0, 0, size * .86], hue, { life, from: .15, to: 1, ...o });
  const flash = (p, hue, size, life = .16, gain = 1.4) => decal(SHAPE.star, p, [size, 0, 0], [0, size, .1], hue, { life, from: .55, to: 1.15, gain: calm ? gain * .35 : gain });
  // A beam from x0 to x1; it starts at x0, whichever way that is
  const shaft = (x0, x1, y, z, hue, height, life = .4, gain = 1.2, delay = 0) => { at((x0 + x1) / 2, y, z, b_); decal(SHAPE.beam, b_, [(x1 - x0) / 2, 0, 0], [0, height, 0], hue, { life, gain, delay }); };
  const slash = (p, hue, size, way, tilt, life = .34, delay = 0, gain = 1.6) => { const s = Math.sin(tilt), c = Math.cos(tilt), w = size * .72; decal(SHAPE.slash, p, [c * w * way, s * w, 0], [-s * size * way, c * size, .1], hue, { life, from: .85, to: 1.12, gain, delay }); };
  const pillar = (x, z, hue, height, width, life = .45, delay = 0, gain = 1.3) => { at(x, height, z, b_); decal(SHAPE.spike, b_, [width, 0, 0], [0, height, 0], hue, { life, from: .7, to: 1.05, ease: 4, delay, gain }); };
  const bolt = (p, q, hue, height, life = .3, gain = 1.2) => { at((p.x + q.x) / 2, (p.y + q.y) / 2, (p.z + q.z) / 2, b_); decal(SHAPE.bolt, b_, [(q.x - p.x) / 2, (q.y - p.y) / 2, (q.z - p.z) / 2], [0, height, 0], hue, { life, gain: calm ? gain * .7 : gain }); };
  // A shockwave that runs along a lane from x0 to x1
  function wave(x0, x1, z, hue, time, size = .62) {
    const way = Math.sign(x1 - x0) || 1, v = (x1 - x0) / time; at(x0, .05, z, b_);
    decal(SHAPE.wave, b_, [way * .95, 0, 0], [0, 0, size], hue, { life: time * 1.25, vel: [v, 0, 0], gain: 1.7 });
    at(x0, .3, z, b_); decal(SHAPE.wave, b_, [way * .8, 0, 0], [0, .36, 0], hue, { life: time * 1.25, vel: [v, 0, 0], gain: 1.1 });
    for (let i = 0; i < 16; i++) { const k = Math.random(); spark(x0 + (x1 - x0) * k, .05, z + rnd(size * .7), way * 1.6 * Math.random(), 1.5 + Math.random() * 2.4, rnd(.8), i % 3 ? hue : WHITE, { life: .4 + Math.random() * .3, size: .025, g: 7, delay: time * k }); }
  }
  /** What every hit shares: white-hot flash, ring, a spray of sparks away from the blow, and light on the floor. */
  function impact(p, hue, k, way = 1) {
    flash(p, hue, .34 + k * .42, .1 + k * .07, .75 + k * .3); glow(p, hue, .4 + k * .5, .24 + k * .16, .28);
    if (way) for (let i = 0, n = 3 + Math.round(k * 4); i < n; i++) { // blades of light thrown on past the target
      const a = (i / (n - 1) - .5) * 2.1 + rnd(.12), len = (.34 + k * .55) * (.65 + Math.random() * .6), dx = Math.cos(a) * way, dy = Math.sin(a);
      at(p.x + dx * (len + .12), p.y + dy * (len + .12), p.z + .1, b_); decal(SHAPE.spike, b_, [-dy * .07, dx * .07, 0], [dx * len, dy * len, 0], hue, { life: .18 + k * .08, from: .75, to: 1.2, gain: 1.25 }); }
    at(p.x, p.y, p.z, b_); decal(SHAPE.ring, b_, [.3 + k * .75, .06, 0], [0, .3 + k * .75, 0], hue, { life: .24 + k * .1, from: .2, to: 1.1, gain: .5 });
    burst(p, 22 + Math.round(k * 24), [hue, hue, WHITE], { speed: 3.4 + k * 3.6, dx: way * .7, life: .55 + k * .35, size: .024 + k * .012, stretch: .055, g: 6.5 });
    burst(p, 5 + Math.round(k * 6), hue, { speed: 2, life: .9, size: .04, shape: DOT.cube, stretch: 0, g: 3, hot: .3 });
    spill(p, hue, 1 + k * .8, .4 + k * .25, .85 + k * .4); light(p.x, .9, p.z, hue, .3 + k * .55);
    if (k > .55) { ring(p, hue, .9 + k * .7, .4, { gain: .7 }); props.debris(p.x, .1, p.z, 5, { size: .06, flat: 6, speed: 2.4, lift: 3, dx: way }); slow = calm ? 0 : .05; }
  }
  function muzzle(p, hue, k, way) {
    flash(p, hue, .28 + k * .3, .1 + k * .04, 1.15); at(p.x + way * (.25 + k * .2), p.y, p.z, b_);
    decal(SHAPE.trail, b_, [-way * (.4 + k * .3), 0, 0], [0, .2 + k * .12, 0], hue, { life: .12, gain: 1.3 });
    burst(p, 8 + Math.round(k * 12), [hue, WHITE], { speed: 4 + k * 3, dx: way * 1.2, life: .24, size: .02, stretch: .06, g: 2 });
    light(p.x, p.y, p.z, hue, .25 + k * .4); spill(p, hue, .9 + k * .5, .2);
  }
  // Specks drawn into a point while something charges. Call every frame.
  function gather(p, hue, k, dt, reach = .8) {
    for (let n = dt * (24 + 60 * k); n > Math.random(); n--) { const a = Math.random() * 6.28, d = reach * (.6 + Math.random() * .5), s = d / .24; spark(p.x + Math.cos(a) * d, p.y + Math.sin(a) * d, p.z + rnd(.2), -Math.cos(a) * s, -Math.sin(a) * s, 0, hue, { life: .22, size: .02 + k * .012, drag: .1, stretch: .05 }); }
    hold(SHAPE.star, p, [.18 + k * .42, 0, 0], [0, .18 + k * .42, 0], hue, .5 - k * .25, .4 + k * .8, 2);
    hold(SHAPE.floor, floor(p), [.7 + k * .6, 0, 0], [0, 0, .6 + k * .4], hue, .2, k);
  }

  // ---------- Ground strikes: how the swing starts, and what comes up through each tile
  function swing(v, B) {
    const p = point(v.id, 'muzzle', v.c, v.r).clone(), hue = HUE[v.a] || RED, t = B.tel.find(t => t.id == v.id), way = -1;
    if (v.shot || !t) return;
    const lanes = [...new Set(t.cells.map(q => q[0]))], near = Math.max(...t.cells.map(q => X(q[1]))), front = X(v.r) - .5;
    if (v.a == 'claw' || v.a == 'pounce') {
      at(front, .85, Z(v.c) + .2); slash(a_, hue, 1.1, way, .5, .4); slash(a_, v.a == 'pounce' ? TEAL : hue, .9, way, -.6, .36, .05);
      burst(a_, 24, hue, { speed: 6, dx: -1.2, life: .4 });
      for (const c of lanes) wave(p.x - .3, near + .2, Z(c), hue, .13);
    } else if (v.a == 'charge' || v.a == 'stampede') { // a wall of heat runs ahead of the boar
      for (const c of lanes) { shaft(front, -4.2, .5, Z(c), FIRE, .7, .45, .75); wave(front, -3.4, Z(c), FIRE, .2, .7); at(front, .5, Z(c), b_); decal(SHAPE.fire, b_, [.6, 0, 0], [0, .75, 0], FIRE, { life: .32, vel: [-19, 0, 0] }); }
      for (const c of lanes) for (let i = 0; i < 4; i++) { // a curtain of flame goes up along the border it crosses
        at(.1, .62, Z(c) - .45 + i * .3, b_); decal(SHAPE.fire, b_, [.36, 0, 0], [0, .8, 0], FIRE, { life: .85, delay: .05 + i * .02, from: .6, to: 1.15, gain: .8 });
        spark(.1 + rnd(.2), .9, Z(c) + rnd(.4), rnd(.4), 1.1, 0, '#2a1410', { life: 1.2, size: .34, shape: DOT.smoke, drag: 1, stretch: 0, delay: .25 + i * .05 }); }
      stomp(X(v.r), Z(v.c), 1);
      burst(at(front, .4, Z(v.c)), 30, [FIRE, '#ffd06a'], { speed: 6, dx: -1.4, life: .6 }); props.debris(front, .3, Z(v.c), 7, { size: .1, flat: 2, dx: -2 }); world.shake(.4);
    } else if (v.a == 'burst') { // a dome of shock rolls out over two rings on the floor, with lightning thrown clear of it
      const x = X(v.r), z = Z(v.c); shock = { t: 0, x, z }; for (let i = 0; i < 3; i++) { at(x, .05 + i * .01, z, b_); decal(SHAPE.ring, b_, [3.6 - i * .9, 0, 0], [0, 0, 2.7 - i * .7], i == 1 ? AMBER : SKY, { life: .6 + i * .08, from: .1, to: 1, delay: i * .05, gain: 1.3 }); }
      for (let i = 0; i < 9; i++) { const a = i * .698 + .2, far = 1.9 + (i % 3) * .5; bolt(p, new THREE.Vector3(p.x + Math.cos(a) * far, p.y + Math.sin(a) * far * .62 + .25, p.z), i % 3 ? SKY : AMBER, .34, .3, 1.3); }
      after(.2, () => { for (const [c, r] of t.cells) { at(X(r), .3, Z(c), b_); flash(b_.clone(), AMBER, .55, .2); burst(b_, 12, [AMBER, WHITE], { speed: 4.6, lift: 1.6, life: .6 }); } }); world.shake(.35);
      flash(p, hue, 1.1); for (const [c, r] of t.cells) { at(X(r), .1, Z(c)); bolt(p, a_, VOLT, .5, .28, 1.4); } burst(p, 20, [VOLT, WHITE], { speed: 5, life: .35 }); }
    else if (v.a == 'clock') { // a golden crescent sweeps over the board, and the clocks and wheels it shook loose hang in the air
      const z = lanes.reduce((n, c) => n + Z(c), 0) / lanes.length, end = Math.min(...t.cells.map(q => X(q[1]))) - .3;
      flash(at(front, .9, z).clone(), GOLD, .8, .2); shaft(front, end, .85, z, GOLD, .3, .3, 1.1); burst(p, 26, [GOLD, WHITE], { speed: 6, dx: -1, life: .5 });
      for (let i = 0; i < 3; i++) { at(front, .95, z + .1, b_); decal(SHAPE.slash, b_, [-.62 - i * .1, 0, 0], [0, 1.25 - i * .12, -.35], i == 1 ? WHITE : GOLD, { life: .5, delay: i * .035, vel: [(end - front) / .42, 0, 0], from: .75, to: 1.15, gain: i ? .8 : 1.5, ease: 2 }); }
      loose = Array.from({ length: 11 }, (_, i) => { const [c, r] = t.cells[i % t.cells.length]; return { t: -.1 - i * .012, x: X(r) + (i % 2 ? .55 : -.55) + rnd(.2), y: .55 + (i * .37) % 1.35, z: Math.min(Z(c), Z(B.p.c)) - .75 - rnd(.2), s: .5 + (i * .29) % .6, // behind the fighter, who must stay readable
        gear: i % 5 < 3, spin: i % 2 ? 2.4 : -1.8, a: i }; });
    }
    else { flash(p, hue, .45); burst(p, 18, [hue, WHITE], { speed: 4, life: .4 }); at(p.x, p.y, p.z - .55, b_); decal(SHAPE.clock, b_, [.75, 0, 0], [0, .75, 0], hue, { life: .24, from: .4, to: 1.4, gain: .45 }); } // behind the caster, so its face stays clear
    light(p.x, p.y, p.z, hue, .7); spill(p, hue, 1.8, .4, 1.6);
  }
  function erupt(kind, c, r, i, count) {
    const x = X(r), z = Z(c), hue = HUE[kind] || RED, big = count < 3 ? 1 : .7, p = at(x, .12, z, new THREE.Vector3());
    after(Math.min(.12, i * .018), () => {
      tiles.flash(c * 6 + r, .8); spill(p, hue, 1.2, .45, .6); ring(p, hue, 1.05, .34, { gain: .5 });
      burst(p, Math.round(13 * big), [hue, hue, WHITE], { speed: 4.4, lift: 3.4, life: .8, spread: .25, g: 8 });
      if (kind != 'clock' && kind != 'burst') props.debris(x, .1, z, Math.round(4 * big), { size: .06, lift: 4, flat: 5 });
      if (kind == 'clock' || kind == 'tick') { frost.push({ x, z, t: 0, time: kind == 'clock' ? .95 : .5, s: kind == 'clock' ? 1 : .75, turn: i * 1.7 }); pillar(x, z, hue, .4, .2, .25, 0, .6); for (let n = 0; n < 8; n++) spark(x + rnd(.5), .3 + Math.random() * .6, z + rnd(.4), rnd(.3), -.2, rnd(.2), '#d8f8ff', { life: 1 + Math.random() * .5, size: .045, shape: DOT.star, g: .3, drag: 1, stretch: 0 }); }
      else if (kind == 'charge' || kind == 'stampede') { at(x, .62, z); decal(SHAPE.fire, a_, [.62, 0, 0], [0, .8, 0], FIRE, { life: .55, from: .7, to: 1.15 }); pillar(x, z, '#ffb03a', .7, .35, .35); for (let n = 0; n < 4; n++) spark(x + rnd(.3), .4, z + rnd(.3), rnd(.3), 1.2, 0, '#5a1a08', { life: 1, size: .3, shape: DOT.smoke, drag: 1, stretch: 0 }); }
      else if (kind == 'burst') { const top = at(x + rnd(.3), 1.5, z, new THREE.Vector3()); bolt(top, p, VOLT, .3, .3, 1.5); pillar(x, z, VOLT, .8, .35, .3); bolt(p, at(x + .5, .15, z + rnd(.4)), WHITE, .2, .4, .9); }
      else if (kind == 'pounce') { at(x, .75, z); slash(a_, PINK, .85, 1, .9, .34); slash(a_, TEAL, .8, -1, .9, .34, .05); burst(p, 14, [PINK, TEAL], { speed: 3, lift: 3, life: .6, shape: DOT.cube, size: .045, stretch: 0 }); }
      else { at(x, .5, z); slash(a_, hue, .95, 1, -.4, .36); flash(at(x, .3, z), hue, .5, .14); pillar(x, z, hue, .45, .3, .3, 0, .9); }
      light(x, .6, z, hue, .7);
    });
  }
  let frost = [], chains = [], loose = [], shock = null;
  // The ground giving way under a hoof: a burning ring and a ragged crown of flame
  function stomp(x, z, k) { ring(at(x, 0, z), FIRE, 1.1 + k * .5, .5, { gain: 1.3 }); spill(at(x, 0, z), '#ff8a2a', 1.4 + k * .5, .6, 1.3); for (let i = 0; i < 7; i++) { const a = i * .9; at(x + Math.cos(a) * .6, .24, z + Math.sin(a) * .42, b_); decal(SHAPE.fire, b_, [.2, 0, 0], [0, .3 + k * .15, 0], FIRE, { life: .4, delay: i * .015, from: .6, to: 1.1, gain: .8 }); } burst(at(x, .1, z), 14, [FIRE, '#ffd06a'], { speed: 3, lift: 2.4, life: .6 }); props.debris(x, .1, z, 4, { size: .06, lift: 3, flat: 4 }); }
  // The shock dome: brightest at its rim, gone in half a second
  const dome = new THREE.Mesh(new THREE.SphereGeometry(1, 36, 14, 0, Math.PI * 2, 0, Math.PI / 2), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor, uniforms: { k: { value: 0 } },
    vertexShader: 'varying vec3 n, v; void main() { vec4 m = modelViewMatrix * vec4(position, 1.); n = normalMatrix * normal; v = -m.xyz; gl_Position = projectionMatrix * m; }',
    fragmentShader: 'uniform float k; varying vec3 n, v; void main() { float f = pow(1. - abs(dot(normalize(n), normalize(v))), 2.4); gl_FragColor = vec4(mix(vec3(.05, .22, .5), vec3(.5, .95, 1.5), f) * (f + .06) * k, 0.); }' }));
  dome.visible = false; dome.renderOrder = 19; dome.frustumCulled = false; world.scene.add(dome);

  // ---------- Scripts. s is +1 when fired from the left. Contact comes with the 'hit' events that follow.
  const CAST = {
    // `id` is whose hand it streams from; without one it stays where it was drawn
    beam(p, s, c, hue, height, id) {
      const z = Z(c), end = s * 4.3;
      if (id !== undefined) beams.push({ id, s, c, hue, height, end, t: .04, seed: Math.random() * 40, lit: false }); // the flash waits until the hand is up
      else { muzzle(p, hue, 1, s); at((p.x + end) / 2, p.y, (p.z + z) / 2, b_); decal(SHAPE.beam, b_, [(end - p.x) / 2, 0, (z - p.z) / 2], [0, height, 0], hue, { life: .5, gain: 1.35 }); }
      for (let i = 0; i < 3; i++) { at(s * (1 + i), .04, z, b_); decal(SHAPE.floor, b_, [1.6, 0, 0], [0, 0, .7], hue, { life: .5, gain: 1.05 }); } for (let i = 0; i < 26; i++) spark(p.x + (end - p.x) * Math.random(), p.y + rnd(.15), z + rnd(.1), s * 3, rnd(1.5), rnd(.6), i % 3 ? hue : WHITE, { life: .3 + Math.random() * .5, size: .022, g: 2 }); },
    dart(p, s) { muzzle(p, HUE.dart, .5, s); },
    lamp(p, s, c) { CAST.beam(p, s, c, HUE.lamp, .55, caster); },
    puddle(p, s) { muzzle(p, HUE.puddle, .5, s); for (let i = 0; i < 3; i++) { at(s * 1.9, .05, 0, b_); decal(SHAPE.ring, b_, [2.6, 0, 0], [0, 0, 2.1], HUE.puddle, { life: .7, from: .1, to: 1, delay: i * .1, gain: 1.3 }); } for (let i = 0; i < 40; i++) spark(s * (.3 + Math.random() * 3.4), .05, rnd(1.7), 0, 2 + Math.random() * 2.5, 0, i % 2 ? '#9fd8ff' : HUE.puddle, { life: .6, size: .03, g: 9, hot: .4, delay: Math.random() * .2 }); },
    espresso(p, s, c, r) { heal(X(r), Z(c)); }, bollard(p, s, c) { guard(s, c); },
    sweep(p, s, c, r, B, foe) { const x = foe ? X(foe.r) : s * 1.9; at(x - s * .5, .75, 0); slash(a_, HUE.sweep, 1.7, s, .1, .42); for (let i = 0; i < 3; i++) { at(x, .6, Z(i)); slash(a_, i % 2 ? '#ffd23f' : HUE.sweep, .95, s, .5 - i * .4, .36, i * .04); ring(at(x, 0, Z(i)), HUE.sweep, .9, .4, { delay: i * .04 }); } muzzle(p, HUE.sweep, .5, s); },
    roadworks(p, s, c, r, B, foe) { if (!foe) return; const x = X(foe.r), z = Z(foe.c); ring(at(x, 0, z), HUE.roadworks, 1, .45, { from: 1.3, to: .5 }); drop = { t: 0, time: .45, x, z }; muzzle(p, HUE.roadworks, .4, s); },
    gust(p, s) { muzzle(p, HUE.gust, .7, s); for (let i = 0; i < 9; i++) { at(p.x + s * .5, .3 + (i % 3) * .42, Z(i / 3 | 0) + rnd(.3), b_); decal(SHAPE.trail, b_, [s * 1.4, 0, 0], [0, .2, 0], i % 2 ? '#a8e4ff' : WHITE, { life: .42, vel: [s * 15, 0, 0], delay: i * .018, gain: .5 }); } },
    hexchrono(p, s, c, r, B, foe) {
      muzzle(p, ICE, .8, s); if (!foe) return; const x = X(foe.r), z = Z(foe.c);
      at(x, .06, z, b_); decal(SHAPE.clock, b_, [1.5, 0, 0], [0, 0, -1.25], ICE, { life: .8, from: .3, to: 1, gain: 1.3 }); at(x, .95, z + .25, b_); decal(SHAPE.clock, b_, [1, 0, 0], [0, 1, 0], ICE, { life: .55, from: 1.6, to: .7, gain: 1.1 });
      shaft(p.x, x, .85, (p.z + z) / 2, ICE, .3, .3, 1); burst(at(x, .8, z), 34, [ICE, WHITE], { speed: 3.5, life: .9, shape: DOT.star, size: .05, stretch: 0, g: 2 }); for (let i = 0; i < 6; i++) pillar(x + Math.cos(i * 1.05) * .6, z + Math.sin(i * 1.05) * .5, ICE, .5 + (i % 3) * .12, .13, .6, .04 + i * .02, 1.2);
    },
    hextether(p, s, c, r, B, foe) { muzzle(p, GREEN, .8, s); if (foe) chains.push({ from: s > 0 ? 0 : 1, to: foe.id, t: .1, time: .5, c: foe.c, r: foe.r, hc: c, hr: r }); },
    hexwall(p, s, c, r, B, foe) { muzzle(p, FIRE, .8, s); for (let l = 0; l < 3; l++) { guard(s, l, FIRE, l * .05); if (foe) { wave(s * .2, X(foe.r), Z(l), FIRE, .16 + l * .02); at(X(foe.r), .6, Z(l), b_); decal(SHAPE.fire, b_, [.55, 0, 0], [0, .7, 0], FIRE, { life: .55, delay: .12, from: .6, to: 1.1, gain: .7 }); } } },
    hexecho(p, s) { muzzle(p, PINK, .5, s); },
    overclock(p, s, c, r) { flash(p, '#ff7a2f', 1); ring(at(X(r), 0, Z(c)), '#ff7a2f', 1.2, .5); burst(at(X(r), .8, Z(c)), 30, [AMBER, WHITE], { speed: 3, lift: 4, life: .7 }); },
    reroute(p, s, c, r) { flash(p, TEAL, .7); for (let i = 0; i < 3; i++) ring(at(X(r), .05, Z(c)), TEAL, .9 + i * .25, .5, { delay: i * .08 }); },
    hexburst(p, s, c, r, B, foe) {
      muzzle(p, VOLT, 1, s); at(s * 1.9, .05, 0, b_); for (let i = 0; i < 3; i++) decal(SHAPE.ring, b_, [2.7, 0, 0], [0, 0, 2.1], i % 2 ? WHITE : VOLT, { life: .55, from: .1, to: 1, delay: i * .08, gain: 1.2 });
      const spot = (a, y) => new THREE.Vector3(s * 1.9 + Math.cos(a) * 1.7, y, Math.sin(a) * 1.35);
      for (let i = 0; i < 9; i++) { bolt(spot(i * .7, .12), spot(i * .7 + .7, .12), VOLT, .28, .5, 1.1); if (i % 3 == 0) bolt(spot(i * .7, 1.7), spot(i * .7, .05), VOLT, .3, .3, 1.3); }
      if (foe) bolt(p, at(X(foe.r), .8, Z(foe.c)), VOLT, .5, .32, 1.5); world.shake(.35);
    }
  };
  let drop = null;
  // What each Ultima looks like as it lands: a big opening at the Digitar, then something on every tile it reaches.
  function ultima(v, B) {
    const s = v.side ? -1 : 1, key = v.card, hue = ULT[key].col, x = X(v.r), z = Z(v.c), p = point(v.id, 'chest', v.c, v.r, 1).clone();
    flash(p, hue, 1.8, .3); ring(at(x, 0, z), hue, 3, .7); spill(p, hue, 3, .9, 1.6); light(p.x, 1.2, p.z, hue, 1); burst(p, 60, [hue, WHITE], { speed: 6, life: .9 }); world.shake(.7);
    for (const [c, r] of v.cells) if (r !== v.r || c !== v.c) {
      const tx = X(r), tz = Z(c); pillar(tx, tz, hue, 1.7, .5, .55, .05); ring(at(tx, 0, tz), hue, 1.3, .55, { delay: .05 }); burst(at(tx, .5, tz), 18, [hue, WHITE], { speed: 4, lift: 3, life: .8 }); tiles.flash(c * 6 + r, .8);
    }
    const one = v.cells.length ? [X(v.cells[0][1]), Z(v.cells[0][0])] : [s * 1.9, 0];
    if (key == 'prismroar') for (let c = 0; c < 3; c++) CAST.beam(p.clone(), s, c, [PINK, '#c99bff', TEAL][c], .6);
    else if (key == 'livewire') { for (let i = 0; i < 4; i++) bolt(at(one[0] + rnd(.6), 3.2, one[1]), new THREE.Vector3(one[0], .1, one[1]), VOLT, .45, .4, 1.5); }
    else if (key == 'stillair') { at(s * 1.9, .06, 0, b_); decal(SHAPE.clock, b_, [2.6, 0, 0], [0, 0, -2.1], ICE, { life: 1.2, from: .2, to: 1, gain: 1.2 }); burst(at(s * 1.9, 1, 0), 70, [ICE, WHITE], { speed: 3, life: 1.3, shape: DOT.star, size: .06, stretch: 0, g: 1 }); }
    else if (key == 'shellup') for (let i = 0; i < 3; i++) { at(x, .9, z + .3); decal(SHAPE.hex, a_, [.7 + i * .25, 0, 0], [0, .8 + i * .25, 0], hue, { life: .7, from: .4, to: 1.1, delay: i * .08, gain: 1.2 }); }
    else if (key == 'secondwind') heal(x, z);
    else if (key == 'encore') for (let i = 0; i < 3; i++) ring(at(x, .1 + i * .5, z), hue, 1.6, .7, { delay: i * .35 });
    else if (key == 'fullthrottle') for (let i = 0; i < 24; i++) spark(x - s * .4, .2 + Math.random() * 1.4, z + rnd(.6), s * (5 + Math.random() * 4), 0, 0, i % 2 ? hue : WHITE, { life: .5, size: .03, g: 0, stretch: .12, delay: Math.random() * .4 });
    else if (key == 'wreckingdrop') { at(one[0], 1, one[1]); impact(a_.clone(), hue, 1, 0); ring(at(one[0], 0, one[1]), hue, 2.6, .6); props.debris(one[0], .1, one[1], 14, { size: .12, lift: 6, speed: 3 }); }
    else if (key == 'fivecuts') at(x, .8, z), slash(a_, hue, 1.3, s, .5, .4);
    else if (key == 'cleancatch') { at(one[0], .95, one[1] + .25); decal(SHAPE.clock, a_, [1.1, 0, 0], [0, 1.1, 0], hue, { life: .7, from: 1.6, to: .7, gain: 1.2 }); }
  }
  function heal(x, z) { for (let i = 0; i < 3; i++) { at(x, .05 + i * .02, z, b_); decal(SHAPE.ring, b_, [.95, 0, 0], [0, 0, .8], HUE.espresso, { life: .8, from: .5, to: 1, vel: [0, 1.7, 0], delay: i * .13, gain: 1.2 }); } for (let i = 0; i < 34; i++) spark(x + rnd(.5), .1 + Math.random() * .5, z + rnd(.4), 0, 1 + Math.random() * 1.4, 0, i % 3 ? HUE.espresso : '#fff2a0', { life: .6 + Math.random() * .6, size: .045, shape: i % 2 ? DOT.star : DOT.glow, drag: .6, stretch: 0, delay: Math.random() * .3 }); at(x, .9, z); glow(a_, HUE.espresso, 1.1, .6, .8); spill(a_, HUE.espresso, 1.7, .8); light(x, 1, z, HUE.espresso, .6); }
  const GATE = .1; // how far from the divider a barrier stands
  function guard(s, c, hue = HUE.bollard, delay = 0) { const x = -s * GATE * W, z = Z(c); at(x, .5, z); ring(a_, hue, .9, .4, { delay }); burst(a_, 20, hue, { speed: 2.4, life: .5, delay }); pillar(x, z, hue, .7, .3, .35, delay); light(x, .6, z, hue, .4); }

  // ---------- Shots, followed by the number the rules gave them
  function follow(B, dt) {
    for (const q of shots.values()) q.seen = false;
    for (const b of B.pr) {
      let q = shots.get(b.n);
      if (!q) {
        const m = point(b.id ?? b.side, b.k == 'hook' ? 'hand' : 'muzzle', b.c, b.y, .8), level = ['ball', 'bolt', 'blast'].indexOf(b.k);
        shots.set(b.n, q = { n: b.n, k: b.k, side: b.side, id: b.id ?? b.side, x: m.x, y: m.y, z: m.z, t: 0, spin: Math.random() * 6 });
        if (Math.abs(q.z - Z(b.c)) > .7) q.z = Z(b.c); // a shot meant for the next lane starts in it
        if (level >= 0 || b.side) muzzle(m, b.side && !B.duel ? HUE[b.k] : b.side ? RED : HUE[b.k], level == 2 ? 1.3 : level == 1 ? .7 : level < 0 ? .75 : .25, b.side ? -1 : 1);
        if (level == 2) { at(m.x, m.y, m.z, b_); decal(SHAPE.ring, b_, [.2, .05, 0], [0, .95, 0], HUE.blast, { life: .35, from: .3, to: 1.3, gain: 1.2 }); ring(m, HUE.blast, 1.6, .4); shaft(m.x, m.x + (b.side ? -2.2 : 2.2), m.y, m.z, HUE.blast, .5, .28, 1.1); world.shake(.3); }
      }
      q.seen = true; q.t += dt; q.v = -b.v * W; q.x += q.v * dt; const real = X(b.y); q.x += (real - q.x) * Math.min(1, dt * 14); q.z += (Z(b.c) - q.z) * Math.min(1, dt * 16);
      const lob = b.k == 'ember' ? Math.sin(Math.min(1, q.t / (3.6 / Math.abs(b.v))) * Math.PI) * .75 : 0; q.y += (.82 + lob - q.y) * Math.min(1, dt * 14);
      draw(q, dt);
    }
    for (const [n, q] of shots) if (!q.seen) { shots.delete(n); if (!q.hit) { at(q.x, q.y, q.z); burst(a_, 9, q.side ? RED : HUE[q.k], { speed: 2, life: .35, dx: Math.sign(q.v || 0) }); glow(a_, q.side ? RED : HUE[q.k], .4, .2); } }
  }
  // A chain of links from one point to another, sagging a little
  function chain(p, x, y, z, sag = .12) {
    const dx = x - p.x, dy = y - p.y, dz = z - p.z, n = Math.min(30, Math.ceil(Math.hypot(dx, dy, dz) / .19)), yaw = -Math.atan2(dz, dx), rise = Math.atan2(dy, Math.hypot(dx, dz));
    for (let i = 0; i < n; i++) { const k = (i + .5) / n; props.show('link', p.x + dx * k, p.y + dy * k - Math.sin(k * Math.PI) * sag, p.z + dz * k, i % 2 ? Math.PI / 2 : 0, yaw, rise, 1); }
    at((p.x + x) / 2, (p.y + y) / 2 - sag * .6, (p.z + z) / 2); hold(SHAPE.trail, a_, [dx / 2, dy / 2, dz / 2], [0, .2, 0], GREEN, .3, .55);
  }
  // Two strands of light twisting round a taut line
  function lash(p, q, k, seed) { const dx = (q.x - p.x) / 2, dy = (q.y - p.y) / 2, dz = (q.z - p.z) / 2; b_.set(p.x + dx, p.y + dy, p.z + dz); hold(SHAPE.beam, b_, [dx, dy, dz], [0, .13 * k, 0], GREEN, .25, 1.1 * k, seed); hold(SHAPE.bolt, b_, [dx, dy, dz], [0, .34 * k, 0], GREEN, .2, .9 * k, seed); hold(SHAPE.bolt, b_, [dx, dy, dz], [0, -.26 * k, 0], '#c8ffd8', .2, .6 * k, seed + 3); hold(SHAPE.star, p, [.3 * k, 0, 0], [0, .3 * k, 0], GREEN, .3, .9, seed); }
  const SIZE = { ball: .85, bolt: 1.35, blast: 2.5, hook: 1.1, ember: 1.8 };
  function draw(q, dt) {
    const way = Math.sign(q.v), hue = HUE[q.k] || BLUE, big = SIZE[q.k] || 1.2, blast = q.k == 'blast', long = Math.min(W * (blast ? 3 : q.k == 'ball' ? 2 : 2.4), Math.abs(q.v) * q.t + .35);
    if (q.k == 'hook') { const h = point(q.id, 'hand'); chain(h, q.x, q.y, q.z); a_.set(q.x, q.y, q.z); lash(h, a_.clone(), 1, q.n); }
    else { a_.set(q.x - way * long / 2 + way * .12, q.y, q.z); hold(SHAPE.trail, a_, [way * long / 2, 0, 0], [0, .15 * big, 0], hue, .3, 1.5, q.spin); }
    a_.set(q.x, q.y, q.z); hold(SHAPE.star, a_, [.24 * big, 0, 0], [0, .24 * big, 0], hue, .25, 1, q.spin);
    b_.set(q.x - way * .5, .03, q.z); hold(SHAPE.floor, b_, [1.1 + big * .3, 0, 0], [0, 0, .4 + big * .12], hue, .2, .8 * big);
    if (q.side) { b_.set(q.x, .04, q.z); hold(SHAPE.ring, b_, [.42, 0, 0], [0, 0, .34], RED, .2, .8); } // where an enemy shot is, whatever its colour
    if (Math.random() < dt * 45 * big) spark(q.x - way * .2, q.y + rnd(.06 * big), q.z + rnd(.05 * big), way * 1.2, rnd(.8 * big), rnd(.5), hue, { life: .4, size: .02 + big * .004, g: 1.5 });
    q.spin += dt * 9;
    if (blast) { // a white-hot head with rings peeling off it and arcs along the tail
      a_.set(q.x, q.y, q.z); hold(SHAPE.glow, a_, [.34, 0, 0], [0, .34, 0], hue, .2, .8); hold(SHAPE.trail, a_.set(q.x - way * .9, q.y, q.z), [way * 1.2, 0, 0], [0, .16, 0], WHITE, .3, 1.3, 3);
      b_.set(q.x - way * long * .4, q.y, q.z); hold(SHAPE.bolt, b_, [way * long * .4, 0, 0], [0, .45, 0], hue, .2, .9, q.n);
      if ((q.puff = (q.puff || 0) + dt) > .035) { q.puff = 0; at(q.x, q.y, q.z, b_); decal(SHAPE.ring, b_, [.12, 0, .04], [0, .5, 0], hue, { life: .3, from: .5, to: 1.5, gain: .8 }); }
    } else if (q.k == 'dart') props.show('dart', q.x, q.y, q.z, Math.sin(q.spin) * .3, way < 0 ? Math.PI : 0, 0, 1);
    else if (q.k == 'hook') props.show('hook', q.x, q.y, q.z, q.spin * .5, way < 0 ? Math.PI : 0, 0, 1.15);
    else if (q.k == 'ember') { props.show('ember', q.x, q.y, q.z, q.spin * .7, 0, q.spin * -way, 1); a_.set(q.x - way * .1, q.y + .28, q.z); hold(SHAPE.fire, a_, [.34, 0, 0], [0, .45, 0], FIRE, .3, 1, q.n); }
    else if (q.k == 'spark') { a_.set(q.x - way * .35, q.y, q.z); hold(SHAPE.bolt, a_, [way * .6, 0, 0], [0, .35, 0], VOLT, .2, 1.3, q.n); }
    else if (q.k == 'echo') { a_.set(q.x + way * .05, q.y, q.z); hold(SHAPE.spike, a_, [0, .2, 0], [way * .75, 0, 0], VIOLET, .25, 1.6, 4); b_.set(q.x - way * .6, q.y, q.z); hold(SHAPE.beam, b_, [way * .8, 0, 0], [0, .11, 0], VIOLET, .3, 1, 2); a_.set(q.x - way * .5, q.y + .1, q.z); hold(SHAPE.trail, a_, [way * .6, 0, 0], [0, .1, 0], TEAL, .3, 1.3, 5); a_.set(q.x + way * .05, q.y, q.z); hold(SHAPE.slash, a_, [-way * .3, 0, 0], [0, .42, 0], q.spin % 1 < .5 ? PINK : TEAL, .4, 1.4, 2); }
  }

  // ---------- Things that last more than an instant
  const beats = new Map(); // how far each wind-up has come, in quarters
  function lasting(B, dt) {
    threat = 0; for (const id of beats.keys()) if (!B.en.some(e => e.id == id && e.wind)) beats.delete(id);
    for (const e of B.en) {
      if (e.wind) { const hue = HUE[e.wind.a] || RED; // charging: brighter and tighter as the blow nears
        const k = 1 - Math.max(0, e.wind.t) / e.wind.m, p = point(e.id, 'muzzle', e.c, e.r); threat = Math.max(threat, k);
        const beat = Math.floor(k * 4); if (!e.clone && beat != beats.get(e.id)) { beats.set(e.id, beat); if (beat) { ring(at(X(e.r), .03, Z(e.c)), hue, .7 + beat * .15, .3, { gain: .5 + beat * .15 }); props.debris(X(e.r), .06, Z(e.c), 1 + beat, { size: .05, flat: 1.6, lift: 2 }); } }
        gather(p, hue, e.clone ? k * .5 : k, dt); hold(SHAPE.ring, at(X(e.r), .03, Z(e.c)), [1.15 - k * .5, 0, 0], [0, 0, .95 - k * .42], RED, .3, .3 + k * .5);
        if (e.wind.shot) { at(-W * 1.5, .035, Z(e.c)); hold(SHAPE.aim, a_, [-W * 1.47, 0, 0], [0, 0, D * .42], RED, k, .7); }
      }
    }
    for (const t of B.tel) if (t.a == 'clock' && t.cells.length) { // the face covers every tile it will strike, and its hand counts down
      const k = 1 - Math.max(0, t.t) / t.m, [c, r] = t.cells[0]; at(X(r), .05, Z(c)); hold(SHAPE.clock, a_, [W * 1.32, 0, 0], [0, 0, -D * 1.3], ICE, k, .55 + k * .7);
    }
    for (const u of [B.p, ...B.en]) {
      if (!u || u.hp <= 0) continue;
      if (u.hold > .06) charging(u, dt);
      if (u.shell > 0 || u.haste > 0) { const x = X(u.y ?? u.r), z = Z(u.x ?? u.c); if (u.shell > 0) { at(x, .85, z + .3); hold(SHAPE.hex, a_, [.85, 0, 0], [0, .95, 0], ULT.shellup.col, .4, .5); hold(SHAPE.floor, floor(a_), [1.1, 0, 0], [0, 0, .9], ULT.shellup.col, .3, .8); } else hold(SHAPE.ring, at(x, .03, z), [.95, 0, 0], [0, 0, .8], ULT.fullthrottle.col, .3, .8); }
      if (!(u.st > .05) || u.held) continue;
      if (u.stk == 'freeze') { const x = X(u.y ?? u.r), z = Z(u.x ?? u.c), s = Math.min(1, u.st * 6); props.show('ice', x, 0, z, 0, .4, 0, 1.2, .72 * s, 1.2); at(x, .55, z - .3); hold(SHAPE.glow, a_, [.6, 0, 0], [0, .7, 0], ICE, .3, .22); hold(SHAPE.floor, floor(a_), [1, 0, 0], [0, 0, .8], ICE, .2, .5); at(x, 1.75, z); hold(SHAPE.clock, a_, [.24, 0, 0], [0, .24, 0], ICE, 1 - Math.min(1, u.st / 2.5), 1.2); if (Math.random() < dt * 14) spark(x + rnd(.6), 1.2 * Math.random(), z + rnd(.4), 0, .1, 0, '#d8f8ff', { life: .9, size: .04, shape: DOT.star, g: .4, stretch: 0 }); }
      else { const p = point(u.id, 'head', u.c, u.r, 1.3); for (let i = 0; i < 3; i++) { const a = pools.now.value * 5 + i * 2.1; at(p.x + Math.cos(a) * .42, p.y + .05, p.z + Math.sin(a) * .3); hold(SHAPE.star, a_, [.16, 0, 0], [0, .16, 0], VOLT, .3, .9, i); } at(X(u.y ?? u.r), .7, Z(u.x ?? u.c) + .25); hold(SHAPE.bolt, a_, [.1, .6, 0], [-.4, .1, 0], VOLT, .2, .55, u.id + 3); }
    }
    for (let i = 0; i < 18; i++) if (B.off?.[i] > 0) { // the burning barricade
      const x = X(i % 6), z = Z(Math.floor(i / 6)), s = Math.min(1, B.off[i] * 3, (3.55 - B.off[i]) * 8); props.show('wall', x + .1, -.7 * (1 - s), z, 0, 0, 0, 1.05); props.show('wall', x - .28, -.7 * (1 - s), z, 0, Math.PI, 0, .95);
      for (let n = 0; n < 2; n++) { at(x - .2 + n * .3, .62 * s, z + .3 - n * .35); hold(SHAPE.fire, a_, [.5, 0, 0], [0, .62 * s, 0], FIRE, .3, .28, i * 3.1 + n * 7); }
      hold(SHAPE.floor, at(x, .03, z), [1.2, 0, 0], [0, 0, 1], FIRE, .2, .7); if (Math.random() < dt * 12) spark(x + rnd(.4), .6, z + rnd(.3), rnd(.3), 1.2 + Math.random(), 0, '#ffb03a', { life: .9, size: .03, g: -.5, drag: .6 });
    }
    for (let i = 0; i < 18; i++) if (B.tiles?.[i] > 0) rubble(i, B.tiles[i]);
    for (const q of B.fork || []) { const x = X(q.r), z = Z(q.c); hold(SHAPE.ring, at(x, .03, z), [.8, 0, 0], [0, 0, .66], q.side ? RED : PINK, .3, q.t < 1.5 ? .35 + .35 * Math.sin(q.t * 14) : .7); if (Math.random() < dt * 10) spark(x + rnd(.4), Math.random(), z + rnd(.2), rnd(1), 0, 0, Math.random() < .5 ? PINK : TEAL, { life: .3, size: .035, shape: DOT.cube, stretch: 0 }); }
    for (let i = frost.length - 1; i >= 0; i--) { const q = frost[i]; q.t += dt; if (q.t > q.time) { frost.splice(i, 1); continue; } const k = Math.min(1, q.t * 14, (q.time - q.t) * 5); props.show('ice', q.x, 0, q.z, 0, q.turn, 0, q.s, q.s * k * .42, q.s * .9); }
    for (const q of loose) { q.t += dt; if (q.t < 0) continue; const k = Math.min(1, q.t * 9, (1.05 - q.t) * 5); if (k <= 0) continue; const y = q.y + .06 * Math.sin(q.t * 3 + q.a), s = q.s * k; if (q.gear) props.show('gear', q.x, y, q.z, .15, -.35 + .3 * Math.sin(q.a), q.t * q.spin + q.a, s); else { b_.set(q.x, y, q.z); hold(SHAPE.clock, b_, [.42 * s, 0, .1 * s], [0, .42 * s, 0], ICE, .4, 1.2, q.a); } }
    if (loose.length && loose[0].t > 1.2) loose = [];
    if (shock) { shock.t += dt; const k = shock.t / .55; dome.visible = k < 1; if (k < 1) { const s = .5 + 2.3 * (1 - (1 - k) ** 3); dome.position.set(shock.x, .02, shock.z); dome.scale.set(s, s * .82, s * .8); dome.material.uniforms.k.value = (1 - k) * (calm ? .6 : 1.3); } else shock = null; }
    for (let i = chains.length - 1; i >= 0; i--) { // out in a flash, then reeling in whoever it caught
      const q = chains[i]; q.t += dt; const e = world.unit(q.to) && point(q.to, 'chest', q.c, q.r); if (q.t > q.time || !e) { chains.splice(i, 1); continue; }
      const h = point(q.from, 'hand', q.hc, q.hr, 1), k = Math.min(1, q.t / .14), x = h.x + (e.x - h.x) * k, y = h.y + (e.y - h.y) * k, z = h.z + (e.z - h.z) * k; chain(h, x, y, z, .1 * (1 - k)); lash(h, new THREE.Vector3(x, y, z), Math.min(1, (q.time - q.t) * 6), i + 5); props.show('hook', x, y, z, 0, e.x < h.x ? Math.PI : 0, 0, 1.2);
    }
    for (const b of B.blk) { const s = b.side ? 1 : -1, x = s * GATE * W, z = Z(b.c), hue = b.side ? RED : HUE.bollard; if (b.fire) { props.show('wall', x, 0, z, 0, 0, 0, 1.1); for (let n = 0; n < 2; n++) { at(x, .75, z + .25 - n * .4); hold(SHAPE.fire, a_, [.42, 0, 0], [0, .72, 0], FIRE, .3, .3, b.c * 3 + n * 5); } hold(SHAPE.floor, at(x, .03, z), [1, 0, 0], [0, 0, .8], FIRE, .3, .9); continue; } props.show('barrier', x, 0, z, 0, 0, 0, 1); at(x, .55, z); hold(SHAPE.hex, a_, [.2, 0, .5], [-.03, .55, 0], hue, .4, .32, b.c); hold(SHAPE.floor, floor(a_), [.9, 0, 0], [0, 0, .7], hue, .3, .7); }
    if (drop) { drop.t += dt; const k = Math.min(1, drop.t / drop.time); if (drop.t > drop.time + .55) drop = null; else { const y = k < 1 ? 5.5 - 4.5 * k * k * k : 1; props.show('girder', drop.x, y, drop.z, 0, k < 1 ? drop.t * 5 : 2.2, 0, 1, Math.min(1, (drop.time + .55 - drop.t) * 5)); if (k < 1) { at(drop.x, y + 1.4, drop.z); hold(SHAPE.trail, a_, [0, -1.5, 0], [.3, 0, 0], HUE.roadworks, .3, 1.2); at(drop.x, .04, drop.z); hold(SHAPE.ring, a_, [1.1 - k * .4, 0, 0], [0, 0, .9 - k * .35], HUE.roadworks, .2, 1); } } }
  }

  // Where the slabs of a broken tile came to rest: x and z in half tiles, size, height, two tilts.
  // Some hang over the hole, some lie on the neighbours; each tile turns the set its own way.
  const SLABS = [[-.82, -.7, .3, .05, .5, -.3], [.1, -.92, .24, .03, .65, .1], [.86, -.55, .34, .06, .2, .55], [.9, .45, .22, .04, -.15, .6], [.35, .9, .3, .07, -.55, .15], [-.55, .86, .2, .03, -.4, -.35], [-.95, .1, .26, .05, .1, -.6],
    [-1.18, -.25, .11, .035, 1.1, .4], [1.15, .85, .1, .03, .3, -1], [-.3, -1.15, .13, .04, -.8, .5]];
  function rubble(i, left, x = X(i % 6), z = Z(Math.floor(i / 6))) {
    const k = Math.min(1, Math.max(0, BROKEN - left - .12) * 5), end = Math.min(1, Math.max(0, left - .3) * 3); // lands after the fall, leaves as the tile mends
    const flip = i % 2 ? -1 : 1, swap = i % 3 == 1;
    for (const [u, w, size, y, a, b] of SLABS) {
      const dx = (swap ? w : u) * flip, dz = (swap ? u : w) * (i % 4 < 2 ? 1 : -1), s = size * .72 * k * end * (.85 + ((i * 7 + u * 13) % 3 + 3) % 3 * .1);
      if (s > .01) props.show('rubble', x + dx * W * .46, y + (1 - k) * .4, z + dz * D * .45, a * flip, i * 1.7 + u * 9, b, s, s * .9, s * .85);
    }
    if (k >= 1 && Math.random() < .12) spark(x + rnd(.35), .03, z + rnd(.3), rnd(.15), .35 + Math.random() * .5, 0, '#ff7a2a', { life: 1.3, size: .022, g: -.1, drag: .3, stretch: 0, hot: .2 });
  }

  // Energy drawn into the muzzle while the blaster button is held: thin and blue, then bright, then arcing white
  function charging(u, dt) {
    const p = point(u.id, 'muzzle', u.c, u.r, .95), full = u.hold >= 1, lit = u.hold >= .4166, hue = u.side ? RED : full ? HUE.blast : lit ? HUE.bolt : BLUE, s = .1 + u.hold * .2, beat = calm ? 1 : 1 + .14 * Math.sin(pools.now.value * (full ? 34 : 16));
    for (let n = dt * (18 + 70 * u.hold); n > Math.random(); n--) { const a = Math.random() * 6.28, d = .35 + u.hold * .55, v = d / .22; spark(p.x + Math.cos(a) * d, p.y + Math.sin(a) * d, p.z + rnd(.2), -Math.cos(a) * v, -Math.sin(a) * v, 0, hue, { life: .21, size: .016 + u.hold * .012, drag: .1, stretch: .05 }); }
    at(p.x, p.y, p.z); hold(SHAPE.glow, a_, [s * 1.3 * beat, 0, 0], [0, s * 1.3 * beat, 0], hue, .2, .4 + u.hold * .4);
    if (lit) { hold(SHAPE.star, a_, [s * 1.7 * beat, 0, 0], [0, s * 1.7 * beat, 0], hue, .3, .7, calm ? 1 : Math.floor(pools.now.value * 18)); hold(SHAPE.floor, floor(p), [.9 + u.hold * .5, 0, 0], [0, 0, .75], hue, .2, u.hold); }
    if (full) { hold(SHAPE.ring, a_, [.36 * beat, 0, 0], [0, .36 * beat, 0], WHITE, .15, .7); hold(SHAPE.bolt, a_, [.42, .1, 0], [-.05, .3, 0], hue, .2, .9, 4); hold(SHAPE.ring, at(X(u.y ?? u.r), .03, Z(u.x ?? u.c)), [.85, 0, 0], [0, 0, .7], hue, .2, .8); }
  }

  const nearest = (B, s) => s > 0 ? [...B.en].filter(e => e.hp > 0).sort((a, b) => b.r - a.r)[0] : B.p;
  const EVENTS = {
    // the wind-up, then the blow
    ultima(v, B) { const hue = ULT[v.card].col; charges.push({ id: v.id, c: v.c, r: v.r, hue, t: v.time, time: v.time }); ring(at(X(v.r), 0, Z(v.c)), hue, 2.2, v.time, { from: 1.5, to: .2 }); pillar(X(v.r), Z(v.c), hue, 2, .45, v.time + .15); world.shake(.25); },
    ultfire: ultima,
    ultmark(v) { const x = X(v.r), z = Z(v.c); ring(at(x, 0, z), ULT.wreckingdrop.col, 1.6, v.time, { from: 1.5, to: .4, gain: 1.6 }); drop = { t: 0, time: v.time, x, z }; },
    guarded(v) { const p = point(v.id, 'chest', v.c, v.r); flash(p, HUE.bollard, .8); ring(at(p.x, 0, p.z), HUE.bollard, 1.1, .35); },
    charged(v) { const p = point(v.id, 'muzzle', v.c, v.r, .95).clone(), top = v.level == 2, hue = v.side ? RED : top ? HUE.blast : HUE.bolt; flash(p, hue, top ? .95 : .55, .18); at(p.x, p.y, p.z, b_); decal(SHAPE.ring, b_, [top ? .9 : .55, 0, 0], [0, top ? .9 : .55, 0], hue, { life: .3, from: 1.3, to: .2, gain: 1.2 }); ring(at(X(v.r), 0, Z(v.c)), hue, top ? 1.5 : 1, .4); burst(p, top ? 24 : 10, [hue, WHITE], { speed: top ? 4 : 2.5, life: .4, size: .02 }); if (top) light(p.x, p.y, p.z, hue, .7); },
    status(v) { const x = X(v.r), z = Z(v.c), ice = v.kind == 'freeze', hue = ice ? ICE : VOLT; ring(at(x, 0, z), hue, 1.4, .45); burst(at(x, .8, z), 16, [hue, WHITE], { speed: 3.2, life: .8, shape: ice ? DOT.star : DOT.spark, size: ice ? .05 : .026, stretch: ice ? 0 : .05, g: 3 }); at(x, .9, z - .4, b_); decal(ice ? SHAPE.clock : SHAPE.ring, b_, [.75, 0, 0], [0, .75, 0], hue, { life: .3, from: 1.2, to: .75, gain: .4 }); light(x, .8, z, hue, .6); },
    pull(v, B) { const x0 = X(v.from[1]), x1 = X(v.r), z = Z(v.c); at((x0 + x1) / 2, .05, z, b_); decal(SHAPE.trail, b_, [(x1 - x0) * .7, 0, 0], [0, 0, .4], GREEN, { life: .5, gain: 1.5 }); for (let i = 0; i < 24; i++) spark(x0 + (x1 - x0) * Math.random(), .06, z + rnd(.3), (x1 - x0) * 1.5, 1 + Math.random() * 1.5, rnd(.6), i % 2 ? GREEN : '#ffd8a0', { life: .5, size: .022, g: 6, delay: Math.random() * .12 }); const e = v.id === 0 && !B.duel && B.en.find(e => e.k == 'hextether'); if (e) chains.push({ from: e.id, to: 0, t: .14, time: .42, c: v.c, r: v.r, hc: e.c, hr: e.r }); world.shake(.35); },
    fork(v) { const x = X(v.r), z = Z(v.c), x0 = X(v.from[1]), z0 = Z(v.from[0]); for (const [hue, y] of [[PINK, .5], [TEAL, .85]]) { at((x + x0) / 2, y, (z + z0) / 2, b_); decal(SHAPE.trail, b_, [(x - x0) / 2, 0, (z - z0) / 2], [0, .3, 0], hue, { life: .4, gain: 1.4 }); } glitch(x, z, 1); },
    decoy(v) { glitch(X(v.r), Z(v.c), 1.2); },
    pop(v) { glitch(X(v.r), Z(v.c), v.gone ? .5 : 1.4); if (!v.gone) impact(at(X(v.r), .7, Z(v.c)).clone(), PINK, .6, 0); },
    fire(v) { const x = X(v.r), z = Z(v.c); burst(at(x, .1, z), 18, [FIRE, '#ffd06a'], { speed: 2.4, lift: 4, life: .8, spread: .35 }); props.debris(x, .1, z, 5, { size: .1, flat: 2, lift: 3 }); ring(at(x, 0, z), FIRE, 1, .4); },
    jam(v) { tiles.flash(v.c * 6 + v.r, .5); burst(at(X(v.r), .1, Z(v.c)), 14, [VOLT, WHITE], { speed: 3, lift: 2, life: .5, spread: .4 }); },
    clear(v) { ring(at(X(v.r), .05, Z(v.c)), '#6fe0ff', .7, .35, { from: 1, to: .7, gain: .5 }); },
    windup(v) { ring(at(X(v.r), 0, Z(v.c)), RED, 1.1, .3, { from: 1.4, to: .6, gain: .7 }); },
    attack: swing,
    interrupt(v) { const p = point(v.id, 'chest', v.c, v.r); burst(p, 26, ['#ffe23f', WHITE], { speed: 4, life: .5 }); at(p.x, p.y, p.z, b_); decal(SHAPE.ring, b_, [.9, 0, 0], [0, .9, 0], '#ffe23f', { life: .3, from: .3, to: 1.1 }); },
    step(v) { const x = X(v.r), z = Z(v.c); burst(at(x, .05, z), 8, RED, { speed: 1.6, life: .35, size: .018 }); ring(a_, RED, .7, .28, { gain: .6 }); },
    moved(v, B) { const u = v.side ? B.en[0] : B.p; if (u) { at(X(u.r), .05, Z(u.c)); ring(a_, BLUE, .75, .3, { gain: .7 }); burst(a_, 8, BLUE, { speed: 1.8, life: .35, size: .018 }); } },
    played(v, B) { const u = v.side ? B.en[0] : B.p, hue = HUE[v.card] || BLUE; if (u) charges.push({ id: u.id, c: u.c, r: u.r, hue, t: .17 }); },
    skill(v, B) { EVENTS.played(v, B); },
    cast(v, B) { const s = v.side ? -1 : 1; caster = v.id; CAST[v.card]?.(point(v.id, 'hand', v.c, v.r, 1), s, v.c, v.r, B, nearest(B, s)); },
    beam(v) {
      if (v.by == 'strike') struck = HUE[v.k];
      if (v.by == 'strike') return v.cells.forEach(([c, r], i) => erupt(v.k, c, r, i, v.cells.length));
      if (v.by == 'fivecuts') return v.cells.forEach(([c, r]) => { const x = X(r), z = Z(c), turn = Math.random() < .5 ? 1 : -1; at(x, .85, z + .2); slash(a_, ULT.fivecuts.col, 1.2, turn, rnd(1), .3); burst(a_, 14, [PINK, WHITE], { speed: 5, life: .4 }); light(x, .8, z, PINK, .6); });
      if (v.by == 'roadworks' && v.col == '#fff') { const x = X(v.cells[0][1]), z = Z(v.cells[0][0]); impact(at(x, .35, z).clone(), HUE.roadworks, 1, 0); ring(at(x, 0, z), HUE.roadworks, 2, .5); props.debris(x, .1, z, 10, { size: .09, lift: 5, speed: 2.5 }); world.shake(.6); }
    },
    hit(v, B) { contact(v, B, false); }, hurt(v, B) { contact(v, B, true); },
    blocked(v) { const s = v.side ? -1 : 1, x = s * -.12, z = Z(v.c), hue = v.side ? HUE.bollard : RED; at(x, .75, z, b_); decal(SHAPE.hex, b_, [.28, 0, .5], [0, .6, 0], hue, { life: .35, from: .9, to: 1.15, gain: .8 }); impact(at(x, .8, z).clone(), hue, .25, -s); claim(v.c, x); },
    heal(v, B) { const u = v.side ? B.en[0] : B.p; if (u) number(X(u.r) + (v.side ? .7 : -.7), 1.1, Z(u.c), `+${v.d}`, '#7dff8a', .3); },
    crack(v) { const i = v.c * 6 + v.r, x = X(v.r), z = Z(v.c); tiles.crack(i); burst(at(x, .06, z), 16, ['#ff7a2a', '#ffc06a'], { speed: 2.2, lift: 2.2, life: .8, spread: .35 }); props.debris(x, .06, z, 4, { size: .05, flat: 4, lift: 2.6 }); },
    break(v) { const x = X(v.r), z = Z(v.c); tiles.crack(v.c * 6 + v.r); props.debris(x, .08, z, 13, { size: .17, flat: 1.4, lift: 2.1, speed: 1.1, life: .5, sink: true, wide: .5 }); burst(at(x, .08, z), 30, ['#ff5a1a', '#ffb05a'], { speed: 3, lift: 3.5, life: 1, spread: .4 }); for (let i = 0; i < 12; i++) spark(x + rnd(.5), .05, z + rnd(.45), 0, .5 + Math.random() * .7, 0, '#ff9a5a', { life: .7, size: .028, shape: DOT.cube, drag: .2, stretch: 0, hot: .2, delay: Math.random() * .2 }); spill(a_, '#ff5a1a', 1.6, .8, .4); /* brief, or it paints the hole orange */ light(x, .4, z, '#ff6a2a', .5); world.shake(.28); },
    mend(v) { at(X(v.r), .05, Z(v.c)); ring(a_, '#6fe0ff', .8, .4, { from: 1, to: .7, gain: .7 }); },
    capture(v, B) { shots.clear(); drop = null; frost = []; chains = []; charges.length = 0; const p = point(v.id, 'chest', v.c, v.r); capture.start(v, at(p.x, Math.max(.6, p.y), p.z)); },
    broke() { capture.escape(); },
    down(v) {
      if (v.caught) return capture.contact(v);
      if (v.clone) return glitch(X(v.r), Z(v.c), 1.3);
      const p = point(v.id, 'chest', v.c, v.r); impact(p, RED, 1, 1); ring(p, WHITE, 2.4, .6);
      after(.18, () => { burst(p, 46, ['#ff3a60', '#7fe8ff', WHITE], { speed: 5, life: 1.1, shape: DOT.cube, size: .05, stretch: 0, g: 2, hot: .5 }); flash(p, '#ff8a9a', 1.5, .22); pillar(p.x, p.z, '#ff4a6a', 1.3, .5, .5); });
      for (let i = 0; i < Math.min(26, v.bits || 0); i++) spark(p.x + rnd(.3), p.y, p.z + rnd(.2), rnd(1.6) - 1.4, 2.4 + Math.random() * 2.4, rnd(1), i % 2 ? AMBER : '#8ff0ff', { life: 1.2, size: .06, shape: DOT.star, g: 5.5, drag: .5, stretch: 0, delay: .25 + Math.random() * .2 });
      world.shake(.7);
    },
    broke(v, B) { const p = point(0, v.slot == 'legs' ? 'feet' : v.slot == 'head' ? 'head' : 'chest', B.p.c, B.p.r, 1); props.debris(p.x, p.y, p.z, 9, { size: .08, flat: 2.5, lift: 3 }); burst(p, 30, [AMBER, WHITE], { speed: 5, life: .7 }); flash(p, AMBER, .9); }
  };
  // Something copied, or torn apart: bands of colour that slip sideways, and cubes
  function glitch(x, z, k) { for (let i = 0; i < 6; i++) { const w = i % 2 ? 1 : -1; at(x + rnd(.25), .15 + i * .2, z + .1, b_); decal(SHAPE.trail, b_, [w * .6 * k, 0, 0], [0, .1, 0], i % 2 ? PINK : TEAL, { life: .3 + i * .03, vel: [w * 2, 0, 0], delay: i * .02, gain: 1.2 }); } burst(at(x, .6, z), Math.round(22 * k), [PINK, TEAL, WHITE], { speed: 2.8 * k, life: .7, shape: DOT.cube, size: .045, stretch: 0, g: 2, hot: .5 }); ring(at(x, 0, z), PINK, .95, .4); light(x, .7, z, PINK, .4 * k); }
  const charges = [];
  // Marks the shot that caused a contact, so it does not also fizzle out.
  function claim(c, x) { let best = null, d = 1.6; for (const q of shots.values()) { const e = Math.abs(q.x - x) + Math.abs(q.z - Z(c)); if (e < d) { d = e; best = q; } } if (best) best.hit = true; }
  function contact(v, B, mine) {
    const c = v.c ?? B.p.c, r = v.r ?? B.p.r, p = point(mine ? 0 : v.id, 'chest', c, r), foe = mine || (B.duel && r > 2), big = v.d >= 15, k = v.by == 'ball' ? .12 : v.by == 'bolt' ? .4 : v.by == 'blast' ? .95 : Math.min(1, .35 + v.d / 90), way = mine ? -1 : 1;
    if (v.by && v.by != 'strike') claim(c, X(r));
    p.x = X(r); p.z = Z(c); // where the rules say it stands, even if it is still being pushed there
    at(p.x - way * .28, p.y, p.z + .15); const q = a_.clone(), hue = HUE[v.by] || (v.by == 'strike' && struck) || (mine ? RED : BLUE);
    if (v.by == 'hook') for (let i = 0; i < 5; i++) { at(p.x, p.y, p.z, b_); const a = i * .63; decal(SHAPE.ring, b_, [Math.cos(a) * .85, Math.sin(a) * .85, 0], [-Math.sin(a) * .3, Math.cos(a) * .3, 0], GREEN, { life: .42, from: .35, to: 1.1, delay: i * .02, gain: .9 }); if (!i) burst(b_, 34, [GREEN, '#d8ffe0'], { speed: 5.5, life: .7, stretch: .09 }); }
    if (v.by == 'echo') { flash(p.clone(), VIOLET, .75, .2, 1.1); for (let i = 0; i < 30; i++) spark(p.x + rnd(.6), Math.random() * .3, p.z + rnd(.35), 0, 1 + Math.random() * 2.6, 0, i % 3 ? VIOLET : PINK, { life: .5 + Math.random() * .6, size: .04, shape: DOT.cube, drag: .8, stretch: 0, g: .4, delay: (i % 6) * .03 }); }
    impact(q, hue, mine ? .42 : k, way); // on the player it stays small: where you stand must stay readable
    number((mine ? Math.max(-3.2, p.x - .72) : Math.min(v.d > 99 ? 2.95 : 3.2, p.x + .74)) + rnd(.05), (mine ? .6 : .85) + (nudge = (nudge + 1) % 3) * .13, p.z + .2, v.d, mine ? '#ff6a5a' : v.d >= 40 ? '#ffd84a' : WHITE, mine ? .3 : Math.min(.4, .2 + v.d * .003));
    if (mine) world.shake(.35 + Math.min(.4, v.d / 40)); else if (big) { world.shake(Math.min(.65, v.d / 110)); if (v.d >= 40) world.punch(Math.min(.8, v.d / 100), c, r); }
  }
  let nudge = 0;

  let last = null;
  return {
    pools, tiles,
    get threat() { return threat; },
    event(v, B) { if (last !== B) reset(B); EVENTS[v.type]?.(v, B); },
    update(B, dt) {
      if (last !== B) reset(B);
      slow = Math.max(0, slow - dt); pools.begin(slow ? dt * .25 : dt); props.begin();
      if (waits.length) { const due = waits; waits = []; for (const w of due) if ((w.t -= dt) <= 0) w.f(); else waits.push(w); }
      follow(B, dt); lasting(B, dt); pools.holes.value.set(tiles.broken);
      // a beam streams from the hand that fired it, level, wherever the recoil carries that hand
      beams = beams.filter(b => (b.t += dt) < .5);
      for (const b of beams) { const p = point(b.id, 'hand', b.c, 1, 1), z = Z(b.c), x = p.x + b.s * .06; if (!b.lit && b.t > .16) { b.lit = true; muzzle(p.clone(), b.hue, 1, b.s); } at((x + b.end) / 2, p.y, (p.z + z) / 2, b_); hold(SHAPE.beam, b_, [(b.end - x) / 2, 0, (z - p.z) / 2], [0, b.height, 0], b.hue, b.t / .5, 1.35, b.seed); }
      for (let i = charges.length - 1; i >= 0; i--) { const q = charges[i]; q.t -= dt; if (q.t <= 0) charges.splice(i, 1); else gather(point(q.id, 'hand', q.c, q.r, 1), q.hue, 1 - q.t / (q.time || .17), dt * 3, q.time ? 1.3 : .6); }
      if (capture.running) capture.update(dt, point(0, 'hand', B.p.c, B.p.r, 1.1), floor);
      tiles.update(B, dt); props.flush(dt); pools.flush();
    }
  };
  function reset(B) { last = B; waits = []; loose = []; shock = null; dome.visible = false; shots.clear(); drop = null; frost = []; chains = []; charges.length = 0; slow = 0; pools.clear(); tiles.clear(); props.clear(); capture.clear(); }
}
