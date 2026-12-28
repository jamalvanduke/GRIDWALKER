// The five Hexlings as units of the 3D battle: rig, motion, hit reactions and endings.
// Each one's shape and poses are in its own hexling-<name>.js, the modelling kit in hexling-kit.js.
import { FIGURE } from '../config.js';
import { THREE, uniforms, solidMaterial, clearMaterial, wireMaterial, rng, clamp, smooth, lerp, SWAY } from './hexling-kit.js';
import { outlineMaterial } from './digitar-outline.js';
import { hexchrono } from './hexling-chrono.js';
import { hextether } from './hexling-tether.js';
import { hexwall } from './hexling-wall.js';
import { hexecho } from './hexling-echo.js';
import { hexburst } from './hexling-burst.js';
import { low } from '../../core/content.js';

// The contour follows the same sway and breaks up with the same cubes as the body it outlines.
const inkMaterial = u => outlineMaterial({ colour: '#07030f', width: .0058, uniforms: u,
  head: 'attribute vec4 aFx; uniform float uT, uWind, uGlitch, uFace; uniform vec3 uLag;', pre: SWAY,
  fragHead: 'uniform float uGone, uRise, uH; float hash3(vec3 p) { p = fract(p * .3183099 + .1); p *= 17.; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }',
  cut: 'if (uGone > 0.) { vec3 c = floor(vB * 19.); float h = hash3(c) * .55 + mix(hash3(floor(c / 3.)), clamp(vB.y / uH, 0., 1.), uRise) * .45; if (h < uGone * 1.08) discard; }' });
const LAGS = 12; // poses kept for the copies, which run behind the body

// A copy holds a pose the body had a moment ago.
class Lagged extends THREE.Skeleton { update() {} take(m) { if (!this.boneTexture) this.computeBoneTexture(); this.boneMatrices.set(m.subarray(0, this.boneMatrices.length)); this.boneTexture.needsUpdate = true; } }

const DEFS = { hexchrono, hextether, hexwall, hexecho, hexburst }, FACE = -.68, BITS = 150; // FACE: towards the player, turned a little to the camera
const models = new Map();
const defOf = kind => DEFS[kind] || DEFS.hexecho;
/** look: '' as it is, 'boss' the larger Hex-Wall, 'net' a light version for Hex-Echo's copies. */
function model(kind, look = '') {
  const key = kind + look;
  if (!models.has(key)) { const d = defOf(kind), m = d.build(look); m.paintwork = look == 'net' ? null : d.paint?.(look); models.set(key, m); }
  return models.get(key);
}
const lookOf = state => state?.boss ? 'boss' : state?.clone ? 'net' : '';
/** Builds a creature's shape ahead of time, so the first frame of a battle does not wait for it. */
export const prepareHexling = (kind, state) => { model(kind, lookOf(state)); if (defOf(kind).echo) model(kind, 'net'); };

let cube;
const tmp = new THREE.Vector3(), spin = new THREE.Quaternion(), axis = new THREE.Vector3(), mat4 = new THREE.Matrix4(), size = new THREE.Vector3(), col = new THREE.Color();

/** What a pose function writes to. Every frame starts from the rest pose. */
class Rig {
  constructor(m) {
    this.b = {}; this.list = [];
    for (const n of m.names) {
      const [p, x, y, z] = m.bones[n], o = new THREE.Bone(), q = p ? m.bones[p] : [0, 0, 0, 0];
      o.position.set(x - q[1], y - q[2], z - q[3]); const e = { o, x: o.position.x, y: o.position.y, z: o.position.z };
      this.b[n] = e; this.list.push(e); if (p) this.b[p].o.add(o); else this.root = o;
    }
  }
  rest() { for (const e of this.list) { e.o.position.set(e.x, e.y, e.z); e.o.rotation.set(0, 0, 0); e.o.scale.set(1, 1, 1); } }
  /** Turn a bone: x tips forward, y turns left, z leans right. */
  r(n, x = 0, y = 0, z = 0) { const o = this.b[n].o.rotation; o.x += x; o.y += y; o.z += z; }
  p(n, x = 0, y = 0, z = 0) { const o = this.b[n].o.position; o.x += x; o.y += y; o.z += z; }
  s(n, x, y = x, z = x) { const o = this.b[n].o.scale; o.x *= x; o.y *= y; o.z *= z; }
  /** Both sides, mirrored: n is the name without L or R. z lifts a hanging arm outwards. */
  lr(n, x = 0, y = 0, z = 0) { this.r(n + 'L', x, y, z); this.r(n + 'R', x, -y, -z); }
}

export function createHexling(world, kind, state0) {
  const look = lookOf(state0), clone = look == 'net', def = { ...defOf(kind), ...(look && defOf(kind)[look]) }, m = model(kind, look), rig = new Rig(m), scale = (def.scale || 1) * FIGURE, R = rng(kind.length * 77 + kind.charCodeAt(1));
  const group = new THREE.Group(), turn = new THREE.Group(); turn.rotation.y = FACE + (def.turn || 0); turn.scale.setScalar(scale); group.add(turn); turn.add(rig.root);
  const u = uniforms({ ...def, paint: m.paintwork }), bones = m.names.map(n => rig.b[n].o);
  const inv = m.names.map(n => new THREE.Matrix4().makeTranslation(-m.bones[n][1], -m.bones[n][2], -m.bones[n][3]));
  const skeleton = new THREE.Skeleton(bones, inv), mats = [clone ? wireMaterial(u, state0.id % 2 ? '#a83cff' : '#1fd8d0') : solidMaterial(u)];
  const body = new THREE.SkinnedMesh(m.solid, mats[0]); body.bind(skeleton, new THREE.Matrix4()); body.castShadow = !clone; body.receiveShadow = true; body.frustumCulled = false; turn.add(body);
  let ink; if (!clone) { mats.push(inkMaterial(u)); ink = new THREE.SkinnedMesh(m.solid, mats.at(-1)); ink.bind(skeleton, new THREE.Matrix4()); ink.frustumCulled = false; turn.add(ink); }
  let film; if (m.clear && !clone) { mats.push(clearMaterial(u)); film = new THREE.SkinnedMesh(m.clear, mats.at(-1)); film.bind(skeleton, new THREE.Matrix4()); film.frustumCulled = false; film.renderOrder = 2; turn.add(film); }
  // faint copies that slide out of the body while it attacks
  const echoes = def.echo && !clone ? ['#1fd8d0', '#a83cff'].map(ink => { const q = model(kind, 'net'), mt = wireMaterial(u, ink), own = new Lagged(bones, inv), e = new THREE.SkinnedMesh(q.solid, mt); e.bind(own, new THREE.Matrix4()); e.userData.pose = own; e.frustumCulled = false; e.visible = false; mats.push(mt); turn.add(e); return e; }) : [];
  // loose cubes: a creature's own specks while it lives, its pieces when it breaks
  cube ||= new THREE.BoxGeometry(1, 1, 1);
  const bm = new THREE.MeshStandardMaterial({ roughness: .4, metalness: .1 }), heat = { value: 1 };
  bm.onBeforeCompile = s => { s.uniforms.uHeat = heat; s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform float uHeat;').replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance += vColor * uHeat;'); };
  bm.customProgramCacheKey = () => 'hexling-bits'; mats.push(bm);
  const bits = new THREE.InstancedMesh(cube, bm, BITS); bits.frustumCulled = false; bits.count = 0; bits.setColorAt(0, col.set('#fff')); turn.add(bits);
  const own = clone ? 0 : def.motes?.n || 0, moteCol = def.motes?.c?.map(c => new THREE.Color(c)), out = { x: 0, y: 0, z: 0, s: 0, a: 0 };
  const seeds = Array.from({ length: BITS }, () => [R(), R(), R(), R()]);
  const from = new Float32Array(BITS * 3), pieces = new Float32Array(BITS * 3), light = new THREE.Color(def.light || def.glow || '#9fe8ff'), gold = new THREE.Color('#ffb838');

  const id = state0?.id || 0, rate = 1 + ((id * 7) % 5 - 2) * .09, past = echoes.length ? [] : null;
  let frames = 0;
  const s = { t: R() * 9 + id * 2.27, w: 0, k: 0, o: 0, h: 0, d: 0, m: 0, f: 0, sd: 0, ph: 0, st: 0, shake: 0, side: 1, slam: false, move: '', alt: 0, v: 0, j: 0, n: 0, since: 9, calm: world.calm, u };
  let wind = null, windSet = false, hit = 9, hurtAge = 9, hurtK = 0, last = null, lag = new THREE.Vector3(), lagV = new THREE.Vector3(), wasWind = false, prev = new THREE.Vector3(), rootPrev = new THREE.Vector3(), first = true, end = null, endT = 0, to = null, seenAt = null, bases = def.bases || {};
  const unit = {
    kind, group, front: FACE + (def.turn || 0), height: def.height * scale, linger: 0, stats: { tris: (m.solid.index.count + (m.clear?.index.count || 0)) / 3 },
    act(name, o = {}) {
      if (end && !(name == 'captured' && end == 'delete' && endT < .12)) return;
      if (name == 'windup') { if (!wind) { wind = { t: 0, m: Math.max(.12, o.time || .5) }; windSet = true; } }
      else if (name == 'interrupt') { wind = null; windSet = false; wasWind = false; }
      else if (name == 'attack') { if (hit > .2) strike(o); }
      else if (name == 'hurt') { hurtK = clamp(o.k ?? (.35 + (o.d || 10) / 90), .3, 1); hurtAge = 0; s.side = R() < .5 ? -1 : 1; }
      else if (name == 'delete' || name == 'captured') finish(name, o);
    },
    anchor(name) {
      const a = def.anchors[name] || def.anchors.chest; if (!a) return group.position.clone();
      if (name == 'feet') return group.position.clone();
      const b = m.bones[a[0]]; group.updateWorldMatrix(false, true);
      return rig.b[a[0]].o.localToWorld(new THREE.Vector3(a[1] - b[1], a[2] - b[2], a[3] - b[3]));
    },
    dispose() { for (const q of mats) q.dispose(); for (const e of echoes) e.userData.pose.dispose(); skeleton.dispose(); bits.dispose(); },
    update(state, dt) {
      dt = Math.min(dt, .1); if (end) { ending(dt); return; }
      if (ink) { ink.layers.set(0); ink.visible = !end && world.quality > .5; } // no contour in the mirror, nor on a slow phone
      last = state; s.since = hit + dt; s.t += dt * lerp(1, .55, s.d) * (clone ? rate : 1); hit += dt; hurtAge += dt;
      intent(state, dt);
      // speed over the board, seen by the creature: f forwards, sd to its left
      const g = group.position, a = turn.rotation.y; if (first) { prev.copy(g); first = false; }
      const vx = dt ? (g.x - prev.x) / dt : 0, vz = dt ? (g.z - prev.z) / dt : 0; prev.copy(g);
      const fast = Math.hypot(vx, vz), fw = clamp((vx * Math.sin(a) + vz * Math.cos(a)) / 4, -1, 1), sd = clamp((vx * Math.cos(a) - vz * Math.sin(a)) / 4, -1, 1), e = 1 - Math.exp(-dt * 16);
      s.f += (fw - s.f) * e; s.sd += (sd - s.sd) * e; s.m += (clamp(fast / 2.5) - s.m) * (1 - Math.exp(-dt * (fast > .3 ? 24 : 9))); s.ph += dt * (def.pace || 13) * (.3 + s.m);
      const dazed = state && (low(state) || state.st > 0); s.d += ((dazed ? 1 : 0) - s.d) * (1 - Math.exp(-dt * 7)); s.st = state?.st > 0 ? 1 : 0;
      // hit envelope: snaps out, springs back
      s.h = hurtAge < .7 ? hurtK * (hurtAge < .05 ? hurtAge / .05 : Math.exp(-(hurtAge - .05) * 6.5) * Math.cos((hurtAge - .05) * 9)) : 0;
      s.k = hit < .07 ? smooth(0, .07, hit) : 1 - smooth(.3, .62, hit); s.o = hit > .3 && hit < 1.15 ? Math.sin((hit - .3) / .85 * Math.PI) : 0; if (hit > 1.2) s.k = 0;
      s.shake = s.w > .8 && !world.calm ? (s.w - .8) * 5 * Math.sin(s.t * 70) : 0;
      // the lesser move has its own acting: v and j are its wind-up and strike, w and k the main one's
      if (s.w < .05 && s.k < .02) s.alt = 0; if (def.lesser?.includes(s.move)) s.alt = 1; else if (s.move) s.alt = 0;
      const w = s.w, k = s.k; s.v = w * s.alt; s.j = k * s.alt; s.w = w - s.v; s.k = k - s.j; rig.rest(); def.pose(rig, s); s.w = w; s.k = k;
      // weight behind every move: coil back and down, lunge long, rock back to rest
      const rock = hit > .25 && hit < 1.05 ? Math.sin((hit - .25) * 11.8) * Math.exp(-(hit - .25) * 4) : 0, coil = w * (1 - k), lunge = k - rock * .45, hop = clone ? Math.max(0, Math.sin(s.t * 2.1)) ** 6 : 0;
      const push = (lunge * .24 - coil * .14) * (def.reach ?? 1), a0 = turn.rotation.y;
      turn.position.set(Math.sin(a0) * push, hop * .1, Math.cos(a0) * push);
      turn.scale.set(scale * (1 + .07 * coil - .04 * k), scale * (1 - .11 * coil + .06 * k + .05 * rock + hop * .06), scale * (1 + .07 * coil + .10 * k));
      rig.root.rotation.x += -.16 * coil + .20 * lunge;
      // cloth, tails and wings trail behind the body
      const rp = rig.root.position; tmp.set(sd * 1.9 + (rp.x - rootPrev.x) / (dt || 1) * .4, clamp((rp.y - rootPrev.y) / (dt || 1) * .35, -1, 1), fw * 1.9 + (rp.z - rootPrev.z) / (dt || 1) * .4).multiplyScalar(-1).clampLength(0, 2.2); rootPrev.copy(rp);
      tmp.sub(lag); lagV.addScaledVector(tmp, dt * 130).multiplyScalar(Math.exp(-dt * 11)); lag.addScaledVector(lagV, dt); u.uLag.value.copy(lag);
      u.uT.value = s.t; u.uWind.value = (def.wind || 1) * (1 + s.w * .8);
      const calm = world.calm, fl = hurtAge < .07 && !calm ? .65 * hurtK : hurtAge < .25 ? .22 * hurtK : 0; u.uFlash.value = fl; u.uTint.value.set(fl > .4 ? '#ffffff' : '#ff6a78').multiplyScalar(fl > .4 ? 1.1 : 1);
      u.uCharge.value = (s.w * (calm ? .8 : 1 + .25 * Math.sin(s.t * 40)) + s.k * 1.2) * (def.charge ?? .7);
      const flick = calm ? .55 : Math.sin(s.t * 23) * Math.sin(s.t * 7.3) > .25 ? .22 : .8; u.uPower.value = lerp(1, flick, s.d); u.uGone.value = def.gone ? def.gone(s, calm) : 0; u.uLight.value.copy(light); u.uGlitch.value = def.glitch ? def.glitch(s, calm) : 0;
      for (let i = 0; i < echoes.length; i++) { const e = echoes[i], q = e.material.uniforms; e.visible = def.echo(i, s, q.uShift.value, q.uShow, calm);
        const lag = 3 + i * 4; if (frames > lag) { e.userData.pose.take(past[(frames - lag) % LAGS]); if (!e.userData.ready) e.userData.ready = true; } else e.visible = false; }
      if (past && skeleton.boneMatrices[15]) { const i = frames++ % LAGS; (past[i] ||= new Float32Array(skeleton.boneMatrices.length)).set(skeleton.boneMatrices); } // the array may have been widened for its texture
      motes();
    }
  };
  function strike(o) { hit = 0; wind = null; windSet = false; s.slam = o?.kind == 'slam'; s.n++; }
  /** The wind-up comes from the rules (`wind`), or from act(). */
  function intent(state, dt) {
    if (state && state.wind !== undefined) {
      if (state.wind) { s.move = state.wind.a || ''; wind = null; windSet = false; wasWind = true; s.w = approach(s.w, clamp(1 - state.wind.t / state.wind.m, .02, 1), dt); s.w = Math.max(s.w, 0); return; }
      if (wasWind) { wasWind = false; if (state.rest > 0 && hit > .2) strike(); }
      if (!windSet) { fall(dt); return; }
    }
    if (wind) { wind.t += dt; s.w = approach(s.w, clamp(wind.t / wind.m), dt); if (wind.t > wind.m + .25) { wind = null; windSet = false; } } else fall(dt);
  }
  const approach = (w, t, dt) => { const q = 1 - (1 - t) * (1 - t); return w + (q - w) * (1 - Math.exp(-dt * 26)); };
  const fall = dt => { s.w = hit < .3 ? s.w * Math.exp(-dt * 45) : s.w * Math.exp(-dt * 10); if (s.w < .004) s.w = 0; };

  function motes() {
    bits.count = own; if (!own) return; heat.value = def.motes.heat ?? 2.2;
    for (let i = 0; i < own; i++) { out.a = 0; def.motes.at(i, s, seeds[i], out); place(i, out.x, out.y, out.z, out.s, out.a, seeds[i]); if (i < own) bits.setColorAt(i, moteCol[i % moteCol.length]); }
    bits.instanceMatrix.needsUpdate = true; bits.instanceColor.needsUpdate = true;
  }
  function place(i, x, y, z, q, a, sd, long = 1) { axis.set(sd[0] - .5, sd[1] - .5, sd[2] - .5).normalize(); spin.setFromAxisAngle(axis, a); size.set(q, q * long, q); bits.setMatrixAt(i, mat4.compose(tmp.set(x, y, z), spin, size)); }

  function finish(name, o) {
    for (const e of echoes) e.visible = false; if (ink) ink.visible = false; if (clone) for (const q of mats) if (q.uniforms) q.transparent = true;
    end = name; endT = 0; to = o.to || null; unit.linger = name == 'delete' ? 1.15 : 1.05; group.updateWorldMatrix(true, true); skeleton.update();
    const P = m.solid.attributes.position, C = m.solid.attributes.color;
    for (let i = 0; i < BITS; i++) { const k = Math.floor(R() * P.count); body.getVertexPosition(k, tmp); from[i * 3] = tmp.x; from[i * 3 + 1] = tmp.y; from[i * 3 + 2] = tmp.z; pieces[i * 3] = C.getX(k); pieces[i * 3 + 1] = C.getY(k); pieces[i * 3 + 2] = C.getZ(k); }
    u.uLight.value.copy(name == 'captured' ? gold : light); u.uRise.value = name == 'captured' ? 1 : 0; body.castShadow = false; u.uFlash.value = 0;
  }
  function ending(dt) {
    endT += dt; unit.linger = Math.max(0, unit.linger - dt); const mid = def.anchors.chest[2]; bits.count = BITS; u.uT.value += dt;
    if (end == 'delete') {
      const t = endT; u.uGone.value = smooth(.03, .5, t); u.uFlash.value = world.calm ? 0 : t < .07 ? .8 : 0; u.uTint.value.set('#ffffff'); heat.value = lerp(1.9, .35, smooth(0, .8, t));
      turn.scale.setScalar(scale * (1 + .05 * smooth(0, .08, t))); body.visible = t < .55; if (film) film.visible = t < .3;
      for (let i = 0; i < BITS; i++) {
        const q = seeds[i], wait = q[3] * .22, a = Math.max(0, t - wait), x0 = from[i * 3], y0 = from[i * 3 + 1], z0 = from[i * 3 + 2], len = Math.hypot(x0, z0) || 1, v = 1.1 + q[0] * 2.4, drag = (1 - Math.exp(-a * 3.2)) / 3.2;
        const y = Math.max(.02, y0 + ((y0 - mid) * 1.6 + 1.2 + q[1] * 2.4) * drag - 3.1 * a * a), S = a > 0 ? (.022 + q[2] * q[2] * .05) * (1 - smooth(.45, .9, a)) : 0;
        place(i, x0 + (x0 / len * v + (q[1] - .5)) * drag, y, z0 + (z0 / len * v + (q[2] - .5)) * drag, S, a * (6 + q[0] * 9), q, .5 + q[1] * 1.6);
        const w = smooth(.0, .5, a); bits.setColorAt(i, col.setRGB(lerp(light.r, pieces[i * 3], w), lerp(light.g, pieces[i * 3 + 1], w), lerp(light.b, pieces[i * 3 + 2], w)));
      }
    } else {
      const t = clamp(endT / 1.02), e = t * t * t; u.uGone.value = smooth(.12, .82, t); turn.rotation.y = FACE + (def.turn || 0) + e * 9; heat.value = 1.7;
      const sc = lerp(1, .3, smooth(.1, .95, t)); body.scale.setScalar(sc); body.position.y = mid * (1 - sc) + Math.sin(t * Math.PI) * .12; if (film) { film.scale.setScalar(sc); film.position.copy(body.position); }
      let cx = 0, cy = mid, cz = 0; if (to) { turn.updateWorldMatrix(true, false); turn.worldToLocal(tmp.copy(to)); cx = tmp.x; cy = tmp.y; cz = tmp.z; }
      for (let i = 0; i < BITS; i++) {
        const q = seeds[i], a = clamp((t - q[3] * .35) / .62), k = 1 - smooth(0, 1, a), dx = from[i * 3], dz = from[i * 3 + 2], rad = Math.hypot(dx, dz) * k + Math.sin(a * Math.PI) * (.25 + q[0] * .35), an = Math.atan2(dz, dx) - a * a * (7 + q[1] * 4);
        place(i, cx * (1 - k) + Math.cos(an) * rad, lerp(cy, from[i * 3 + 1], k) + Math.sin(a * Math.PI) * (q[2] - .3) * .4, cz * (1 - k) + Math.sin(an) * rad, a > 0 && a < 1 ? (.018 + q[2] * .035) * (1 - a * .5) : 0, a * 8, q);
        col.setRGB(pieces[i * 3], pieces[i * 3 + 1], pieces[i * 3 + 2]).lerp(gold, smooth(0, .4, a)); bits.setColorAt(i, col);
      }
    }
    bits.instanceMatrix.needsUpdate = true; bits.instanceColor.needsUpdate = true;
    if (unit.linger <= 0) { group.visible = false; }
  }
  unit.update(null, 0);
  return unit;
}
