// The 3D battle: renderer, camera, quality, and turning what the rules report into what the units act.
import * as THREE from '../vendor/three/three.module.min.js';
import { RoomEnvironment } from '../vendor/three/RoomEnvironment.js';
import { createPost } from './post.js';
import { createArena } from './arena.js';
import { createDigitar } from './digitar.js';
import { createHexling, prepareHexling } from './hexling.js';
import { createFx } from './fx.js';
import { needChip } from './chip.js';

// Small tiles against 1.9 m fighters: the camera comes in to fit the board, so the fighters fill the screen.
export const TILE_W = 1.07, TILE_D = 1;
const MIRROR = 1; // layer of everything the wet floor reflects
const ROOM = 2; // layer of everything behind the board

// What a slow phone gives up, best picture first. `mirror` is the size of the floor's reflection against the screen.
const LEVELS = [
  { dpr: 1, samples: 0, bloom: false, mirror: 0, shadow: 0 },
  { dpr: 1.25, samples: 2, bloom: true, mirror: .25, shadow: 512 },
  { dpr: 1.6, samples: 4, bloom: true, mirror: .33, shadow: 1024 },
  { dpr: 2, samples: 4, bloom: true, mirror: .4, shadow: 1024 }
];
let level = matchMedia('(pointer:coarse)').matches ? 2 : 3; // kept from one battle to the next

/** Throws when the phone has no WebGL 2 or no graphics chip; the caller then keeps the flat battle. */
export function createStage(canvas, { calm = false } = {}) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: false, alpha: false, stencil: false, powerPreference: 'high-performance' });
  needChip(renderer); // else the caller keeps the flat battle
  renderer.toneMapping = THREE.NoToneMapping; // post.js does it, after the glow
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.info.autoReset = false;
  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(30, 2, .5, 60), post = createPost(renderer);
  function environment() {
    const make = new THREE.PMREMGenerator(renderer), room = new RoomEnvironment();
    scene.environment?.dispose(); scene.environment = make.fromScene(room, .04).texture; scene.environmentIntensity = .32;
    room.dispose(); make.dispose();
  }
  environment();

  // ---------- Lights: a warm-white key, cool fill, and a coloured rim from either side behind
  const hemi = new THREE.HemisphereLight('#5f86d8', '#0a0d18', .7);
  const key = new THREE.DirectionalLight('#fff0dc', 2.5); key.position.set(-3.2, 7.5, 5.5); key.castShadow = true;
  Object.assign(key.shadow.camera, { left: -5, right: 5, top: 4.2, bottom: -3.4, near: 2, far: 16 }); key.shadow.mapSize.set(1024, 1024); key.shadow.radius = 5; key.shadow.bias = -.0006; key.shadow.normalBias = .03;
  const warm = new THREE.DirectionalLight('#ff5a4a', 2.6); warm.position.set(6, 3.2, -5);
  const cool = new THREE.DirectionalLight('#4aa8ff', 2.8); cool.position.set(-6, 3.4, -5);
  const flash = new THREE.PointLight('#ffffff', 0, 6, 1.6); flash.position.y = 1;
  for (const l of [hemi, key, warm, cool, flash]) { l.layers.enable(MIRROR); l.layers.enable(ROOM); scene.add(l, ...(l.target ? [l.target] : [])); }

  const units = new Map(), ghosts = [];
  const spot = new THREE.Vector3(), was = new THREE.Vector3(), at = new THREE.Vector3();
  let tallest = 1.9, shake = 0, punch = 0, focus = null, near = 0, size = '', time = 0, view = { w: 1, h: 1 }, lost = false, foretold = false;
  const world = {
    THREE, scene, camera, calm, quality: 1, MIRROR, ROOM, tileW: TILE_W, tileD: TILE_D,
    // r counts from the enemy's back row (0) to yours (5)
    at: (l, r, y = 0) => new THREE.Vector3((2.5 - r) * TILE_W, y, (l - 1) * TILE_D),
    unit: id => units.get(id)?.unit || ghosts.find(g => g.id == id)?.unit,
    shake(k) { if (!calm) shake = Math.max(shake, k); },
    /** A quick jump towards tile (l, r), or the middle. */
    punch(k, l = 1, r = 2.5) { if (calm || k < punch) return; punch = k; at.set((2.5 - r) * TILE_W, .8, (l - 1) * TILE_D); },
    /** A held push-in: k 0-1 of the way, for so many seconds. What is at height y stays put on the screen; what is below it sinks. */
    focus(l, r, k, seconds, y = 1.6) { if (!calm) { focus = { k: k * .7, left: seconds }; spot.set((2.5 - r) * TILE_W, y, (l - 1) * TILE_D); } },
    /** One shared burst of coloured light on the floor and fighters. A bad number is refused: it would spoil everything that is lit. */
    light(x, y, z, color, k) { if (calm || k * 14 < flash.intensity || !Number.isFinite(x + y + z + k)) return; flash.position.set(x, y, z); flash.color.set(color); flash.intensity = k * 14; },
    /** Where a point in the world is on the canvas, in CSS pixels. */
    project(v) { was.copy(v).project(camera); return { x: (was.x + 1) / 2 * view.w, y: (1 - was.y) / 2 * view.h }; }
  };
  world.arena = createArena(world);
  world.fx = createFx(world);

  // ---------- Units: made when they appear, kept after they are beaten until their ending has played
  function free(e) { scene.remove(e.unit.group); if (e.unit.dispose) e.unit.dispose(); else e.unit.group.traverse(o => { o.geometry?.dispose(); [o.material].flat().forEach(m => m?.dispose()); }); }
  const idOf = (u, B) => u.id ?? (u == B.p ? 0 : 1);
  const act = (id, name, opts = {}) => (units.get(id) || ghosts.find(g => g.id == id))?.unit.act(name, opts);
  function end(e, name) { if (!e.ended) { e.ended = name; e.unit.act(name, {}); } }

  function sync(B, dt) {
    for (const e of units.values()) e.seen = false;
    for (const u of [B.p, ...B.en, ...(B.fork || [])]) { // fork: decoys, standing on their owner's side
      const id = idOf(u, B), kind = u.k || `digitar ${u.frame || ''}`;
      let e = units.get(id);
      if (e && e.kind != kind) { free(e); e = null; }
      if (!e) {
        const unit = u.k ? createHexling(world, u.k, u) : createDigitar(world, { parts: u.bot && Object.fromEntries(Object.entries(u.bot).map(([s, q]) => [s, q.set])), rival: u != B.p, frame: u.frame });
        unit.group.traverse(o => o.layers.enable(MIRROR)); if (u.decoy && !u.side) unit.group.rotation.y = Math.PI;
        units.set(id, e = { id, kind, unit, c: u.c, r: u.r, hp: u.hp, at: u.at }); scene.add(unit.group);
        tallest = Math.max(tallest, Math.ceil((unit.height || 0) * 10) / 10);
      }
      e.seen = true; e.state = u;
      if (u.c != e.c || u.r != e.r) {
        const roll = B.tel.some(t => t.cells.some(([c, r]) => c == e.c && r == e.r)) || e.warned > 0;
        unitStep(e, u, roll); e.c = u.c; e.r = u.r;
      }
      e.warned = B.tel.some(t => t.cells.some(([c, r]) => c == u.c && r == u.r)) ? .15 : (e.warned || 0) - dt;
      if (B.duel && u.hp < e.hp) e.unit.act('hurt', { d: e.hp - u.hp }); // a duel's damage arrives as health, not as events
      e.hp = u.hp; e.at = u.at;
      if (e.strike !== undefined && B.t >= e.strike) { e.strike = undefined; e.unit.act('attack', { kind: 'slam' }); }
      const x = u.x ?? u.c, y = u.y ?? u.r;
      e.unit.group.position.set((2.5 - y) * TILE_W, 0, (x - 1) * TILE_D);
      e.unit.update(u, dt, B.t);
    }
    for (const [id, e] of units) if (!e.seen) { units.delete(id); end(e, e.state.k ? 'delete' : 'defeat'); ghosts.push(e); }
    for (let i = ghosts.length - 1; i >= 0; i--) { const e = ghosts[i]; e.unit.update(e.state, dt, B.t); if (!((e.unit.linger ?? 0) > 0)) { free(e); ghosts.splice(i, 1); } }
    if (B.over && !B.duel) {
      B.ended3d = (B.ended3d ?? 0) + dt;
      if (B.lost && !B.fell) { B.fell = 1; act(0, 'defeat'); }
      else if (!B.lost && !B.cheered && B.ended3d > (B.threw ? .75 : .3)) { B.cheered = 1; act(0, 'win'); }
    }
  }
  const unitStep = (e, u, roll) => e.unit.act('step', { dx: (e.r - u.r) * TILE_W, dz: (u.c - e.c) * TILE_D, roll, time: .2 });

  function report(v, B) { // rules event -> pose
    const me = v.side === 1 ? 1 : 0;
    switch (v.type) {
      case 'thrown': return act(me, 'shoot', { level: v.level || 0 });
      case 'pull': { const e = units.get(v.id); if (e) { e.c = v.c; e.r = v.r; } return; } // dragged there, so no step of its own
      case 'played': case 'skill': return act(me, 'cast', { card: v.card });
      case 'ultima': world.punch(.6, v.c, v.r); return act(me, 'cast', { card: 'hexburst' }); // braced, as for a beam
      case 'hit': return act(v.id, 'hurt', { d: v.d });
      case 'hurt': return act(0, 'hurt', { d: v.d });
      case 'windup': foretold = true; return act(v.id, 'windup', { time: v.time });
      case 'interrupt': return act(v.id, 'interrupt');
      case 'capture': B.threw = 1; return act(0, 'throw', { time: v.time });
      case 'broke': B.threw = 0; return act(v.id, 'hurt', { d: 0 });
      case 'attack': {
        if (v.id !== undefined) { act(v.id, 'attack', { kind: v.shot ? 'shot' : 'slam', time: v.time }); if (!v.shot) world.punch(.35, 1, 3); return; }
        if (foretold) return;
        // older rules do not say who attacks: it is whoever's timer has just been wound up again
        const u = B.en.find(u => u.at > (units.get(u.id)?.at ?? 0) + .2) || B.en[0], e = u && units.get(u.id), t = B.tel.at(-1);
        if (!e) return;
        if (t && t.side == 1 && t.t > t.m - .05) { e.unit.act('windup', { time: t.t }); e.strike = B.t + t.t; } else e.unit.act('attack', { kind: 'shot' });
        return;
      }
      case 'down': {
        const e = units.get(v.id) || [...units.values()].find(e => e.kind == v.k && !B.en.includes(e.state));
        if (v.caught && !B.threw) { B.threw = 1; act(0, 'throw', { time: .1 }); }
        if (e) end(e, v.caught ? 'captured' : 'delete');
        const [c, r] = [v.c ?? 1, v.r ?? 1];
        if (v.caught) world.focus(c * .5 + (B.p.c ?? 1) * .5, r + .9, .4, 1.5, 2.7); else if (!e?.state?.clone) world.punch(.8, c, r);
      }
    }
  }

  // ---------- Camera: fixed in front, wide enough for the whole board, leaning in for the big moments
  const base = new THREE.Vector3(), aim = new THREE.Vector3(), edge = new THREE.Vector3();
  let zoom = 0, kick = 0, shift = 0, lean = 0, dip = 0; // dip: how far, in pixels, the picture may sink while you stand in the back lane
  function frame(w, h, open) { // open: how much of the height, from the top, no control covers
    const tall = w < h, pitch = (tall ? 38 : 23) * Math.PI / 180, far = tall ? 11 : 9.2, board = 6 * TILE_W;
    aim.set(0, .35, 0); base.set(0, Math.sin(pitch), Math.cos(pitch)).multiplyScalar(far).add(aim);
    camera.clearViewOffset(); camera.aspect = w / h;
    const front = far - Math.cos(pitch) * 1.5 * TILE_D; let half = Math.max(board / 2 / (tall ? .965 : .94), w / h * 1.55);
    const want = tall ? open * .84 : Math.min(h * .78, open), down = (y, z) => (1 - edge.set(0, y, z).project(camera).y) / 2 * h;
    camera.position.copy(base); camera.lookAt(aim); camera.updateMatrixWorld();
    // the front edge of the tiles sits just above the controls; step back only if the tallest fighter would leave the screen
    let now = 0; const clear = tall ? 2 : Math.min(46, h * .12); dip = tall || calm ? 0 : Math.min(20, h * .05); // and no head in the back lane goes behind the plates at the top
    for (let i = 0; i < 28; i++, half *= 1.015) {
      camera.fov = 2 * Math.atan(half / front / camera.aspect) * 180 / Math.PI; camera.updateProjectionMatrix();
      now = down(0, 1.5 * TILE_D); if (down(Math.min(tallest, 2.6) * .92, 0) - now + want > 2 && down(1.8, -TILE_D) - now + want + dip > clear) break;
    }
    shift = now - want; camera.setViewOffset(w, h, 0, shift - lean, w, h);
  }
  function look(B, dt) {
    time += dt;
    shake = Math.max(0, shake - dt * 2.6); punch = Math.max(0, punch - dt * 3.6);
    if (focus && (focus.left -= dt) <= 0) focus = null;
    near += ((focus?.k || 0) - near) * (1 - Math.exp(-dt * (focus ? 5.5 : 2.6)));
    kick += (punch - kick) * (1 - Math.exp(-dt * 40));
    const intro = calm ? 0 : Math.max(0, 1 - B.t / 1.1) ** 3;
    camera.position.copy(base); camera.lookAt(aim);
    if (calm) return;
    lean += ((B.p.c == 0 ? dip : 0) - lean) * (1 - Math.exp(-dt * 9)); camera.view.offsetY = shift - lean; camera.updateProjectionMatrix();
    // moving along the line to a point keeps that point still on the screen, so a lean never throws the board about
    camera.position.lerp(spot, near).lerp(at, kick * .06);
    camera.position.addScaledVector(base, intro * .32);
    camera.position.x += Math.sin(time * .31) * .2 - intro * .8; camera.position.y += Math.sin(time * .23 + 1) * .07;
    camera.rotation.y += Math.sin(time * .31) * .0205; // the drift turns about the board, so only the room slides
    const s = shake * shake * .16;
    camera.position.x += Math.sin(time * 71) * s; camera.position.y += Math.sin(time * 83 + 2) * s; camera.rotation.z += Math.sin(time * 59) * s * .05;
  }

  // ---------- The floor's reflection: the lit things only, small and blurred, seen by a camera under the floor
  const under = new THREE.PerspectiveCamera(); under.layers.set(MIRROR); under.matrixAutoUpdate = false; under.matrixWorldAutoUpdate = false;
  const flip = new THREE.Matrix4().makeScale(1, -1, 1), pond = new THREE.WebGLRenderTarget(2, 2, { type: post.type, samples: 0 }), half = new THREE.Matrix4().set(.5, 0, 0, .5, 0, .5, 0, .5, 0, 0, .5, .5, 0, 0, 0, 1);
  function reflect() {
    // mirroring both the world and the picture keeps every triangle facing the right way round
    camera.updateMatrixWorld();
    under.matrixWorld.copy(flip).multiply(camera.matrixWorld).multiply(flip); under.matrixWorldInverse.copy(under.matrixWorld).invert();
    under.projectionMatrix.copy(camera.projectionMatrix); under.projectionMatrix.elements[9] *= -1; under.projectionMatrixInverse.copy(under.projectionMatrix).invert();
    world.arena.mirror.value.copy(half).multiply(under.projectionMatrix).multiply(under.matrixWorldInverse);
    const back = scene.background; scene.background = null; renderer.shadowMap.autoUpdate = false;
    renderer.setRenderTarget(pond); renderer.clear(); renderer.render(scene, under);
    renderer.shadowMap.autoUpdate = LEVELS[level].shadow > 0; scene.background = back;
  }

  // ---------- The room behind the board: drawn at half the size and blurred, then laid under everything else. It gives the
  // picture its depth, and costs a phone a quarter of the pixels.
  const rough = new THREE.WebGLRenderTarget(2, 2, { type: post.type, samples: 0 }), soft = new THREE.WebGLRenderTarget(2, 2, { type: post.type, samples: 0, depthBuffer: false });
  const backdrop = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({ uniforms: { map: { value: soft.texture }, k: { value: 1 } }, depthTest: false, depthWrite: false, toneMapped: false,
    vertexShader: 'varying vec2 vUv; void main() { vUv = uv; gl_Position = vec4(position.xy, 0., 1.); }', fragmentShader: 'uniform sampler2D map; uniform float k; varying vec2 vUv; void main() { gl_FragColor = vec4(texture2D(map, vUv).rgb * k, 1.); }' }));
  backdrop.renderOrder = -1000; backdrop.frustumCulled = false; scene.add(backdrop);
  function room() {
    camera.layers.set(ROOM); renderer.shadowMap.autoUpdate = false;
    renderer.setRenderTarget(rough); renderer.clear(); renderer.render(scene, camera);
    camera.layers.set(0); renderer.shadowMap.autoUpdate = LEVELS[level].shadow > 0; post.soften(rough, soft);
  }

  // ---------- Quality: when frames come late for a while, take one step down, and stay there
  let last = 0, late = 0, count = 0, turn = 0;
  function pace() {
    const n = performance.now(), ms = n - last; last = n;
    if (ms > 250 || ms <= 0) { late = count = 0; return; }
    late += ms; if (++count < 50) return;
    const mean = late / count; late = count = 0;
    if (mean > 21.5 && level > 0) { level--; size = ''; }
  }
  function resize(w, h, dpr, open) {
    const now = `${w}|${h}|${dpr}|${open}|${level}|${tallest}`; if (now == size) return;
    size = now; view = { w, h };
    const q = LEVELS[level], k = Math.min(q.dpr, dpr);
    world.quality = level / (LEVELS.length - 1); world.pixels = h * k;
    renderer.setPixelRatio(k); renderer.setSize(w, h, false);
    post.bloom = q.bloom; post.size(w * k, h * k, q.samples);
    pond.setSize(Math.max(2, w * k * q.mirror | 0), Math.max(2, h * k * q.mirror | 0)); world.arena.wet(q.mirror ? pond : null);
    for (const t of [rough, soft]) t.setSize(Math.max(2, w * k * .5 | 0), Math.max(2, h * k * .5 | 0));
    // the light keeps its shadow slot, only faded out: taking it away would rebuild every shader mid-battle
    renderer.shadowMap.autoUpdate = q.shadow > 0; key.shadow.intensity = q.shadow ? 1 : 0;
    if (q.shadow && key.shadow.mapSize.x != q.shadow) { key.shadow.mapSize.set(q.shadow, q.shadow); key.shadow.map?.dispose(); key.shadow.map = null; }
    frame(w, h, open);
  }

  /** Gives back everything a battle needed; the next draw() makes it again. */
  function rest() { size = ''; clear(); post.free(); pond.dispose(); rough.dispose(); soft.dispose(); key.shadow.map?.dispose(); key.shadow.map = null; renderer.setSize(2, 2, false); }
  function clear() { for (const e of [...units.values(), ...ghosts]) free(e); units.clear(); ghosts.length = 0; shake = punch = near = kick = lean = 0; tallest = 1.9; focus = null; foretold = false; flash.intensity = 0; }
  const seen = new ResizeObserver(() => { if (!canvas.clientWidth && units.size) rest(); }); seen.observe(canvas);
  const drop = e => { e.preventDefault(); lost = true; }, regain = () => { lost = false; size = ''; environment(); };
  canvas.addEventListener('webglcontextlost', drop); canvas.addEventListener('webglcontextrestored', regain);

  // Shaders and pictures are made ready while the player is still on the map, so a battle does not open with a stall.
  // The two models stay referenced: throwing them away would throw the shaders away with them.
  const ready = [];
  const idle = () => new Promise(go => (window.requestIdleCallback || (f => setTimeout(f, 60)))(go, { timeout: 1500 }));
  async function prepare() {
    await idle(); if (units.size || lost) return;
    ready.push(createDigitar(world, {})); await idle(); ready.push(createHexling(world, 'hexecho')); await idle();
    if (units.size || lost) return;
    resize(64, 32, 1, 32); for (const u of ready) { u.group.traverse(o => o.layers.enable(MIRROR)); scene.add(u.group); }
    renderer.setRenderTarget(post.target);
    const done = () => { for (const u of ready) scene.remove(u.group); };
    await renderer.compileAsync(scene, camera).catch(() => {});
    if (units.size || lost) return done(); // a battle got there first
    reflect(); room(); renderer.setRenderTarget(post.target); renderer.render(scene, camera); post.render(); done(); rest();
  }
  prepare().catch(e => console.warn('3D warm-up:', e.message));

  const head = new THREE.Vector3();
  return {
    world, renderer,
    /** False while the phone has taken the graphics away; the flat battle fills in. */
    get ready() { return !lost; },
    get level() { return level; }, set level(v) { level = v; size = ''; },
    event(v, B) { if (lost) return; report(v, B); world.fx.event(v, B); },
    /** Paints one frame. `open` is the height, from the top, that the controls leave free. */
    draw(B, dt, w, h, dpr, open = h) {
      if (lost || !w || !h) return;
      pace(); resize(w, h, dpr, open); renderer.info.reset();
      sync(B, dt); world.arena.update(B, dt, B.t, units); look(B, dt); world.fx.update(B, dt, B.t);
      flash.intensity *= Math.exp(-dt * 11); if (flash.intensity < .02) flash.intensity = 0;
      post.uniforms.hurt.value = calm ? 0 : Math.min(.24, (B.p.fl || 0) / .15 * .24); post.uniforms.seed.value = calm ? 0 : B.t % 7;
      // only the room behind goes darker when something bright fills the screen: the fighters and the light itself stay as they are
      backdrop.material.uniforms.k.value = .8 * (1 - Math.min(.45, near * 1.4 + Math.min(.25, flash.intensity * .03)));
      if (LEVELS[level].mirror && (level > 2 || (turn ^= 1))) reflect(); // every second frame unless the phone is quick
      const me = units.get(0)?.unit.group.position;
      if (me) { head.set(me.x, 1, me.z).project(camera); post.uniforms.hero.value.set((head.x + 1) / 2, (head.y + 1) / 2, w / h); }
      room(); renderer.setRenderTarget(post.target); renderer.clear(); renderer.render(scene, camera); post.render();
    },
    /** Where each fighter's head is on the canvas, for the tags: id -> { x, y }. */
    // A creature that rears up pushes its tag up at once; the tag sinks back slowly.
    heads(B) {
      const list = [];
      for (const u of B.en) { const e = units.get(idOf(u, B)); if (!e) continue; const p = e.unit.group.position, top = Math.max(e.unit.height || 1.2, e.unit.anchor?.('head')?.y + .22 || 0) + .1; e.tag = Math.max(top, (e.tag ?? top) * .92 + top * .08); head.set(p.x, e.tag, p.z); const q = world.project(head); list.push({ u, x: q.x, y: q.y }); }
      return list;
    },
    /** Builds a creature's shape ahead of its battle, for as soon as the player meets it. */
    expect(kind, state) { if (!lost && kind) prepareHexling(kind, state); },
    clear, rest,
    dispose() { rest(); for (const u of ready) u.dispose?.(); seen.disconnect(); canvas.removeEventListener('webglcontextlost', drop); canvas.removeEventListener('webglcontextrestored', regain); world.arena.dispose(); post.dispose(); scene.environment.dispose(); renderer.dispose(); }
  };
}
