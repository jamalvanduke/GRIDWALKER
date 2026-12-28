// The jointed fighter: builds the body from the fitted parts, plays its motion, and answers the unit contract in README.md.
import * as THREE from '../vendor/three/three.module.min.js';
import { SLOTS } from '../../core/parts.js';
import { has } from './digitar-sets.js';
import { buildBody, proportions, BONE, side } from './digitar-body.js';
import { FRAMES, BUILD } from './digitar-frames.js';
import { armourMaterial, ghostMaterial, lightMaterial } from './digitar-skin.js';
import { createMover } from './digitar-move.js';
import { outlineMaterial } from './digitar-outline.js';

export { FRAMES };
const ECHOES = 4, ECHO_LIFE = .34;
const kept = new Map(); // bodies are slow to model, so the last few are kept
function body(parts, rival, frame) {
  const key = SLOTS.map(s => parts[s]).join() + rival + frame; let e = kept.get(key);
  if (!e) { e = { full: buildBody(parts, { rival, frame, q: .7 }), rough: buildBody(parts, { rival, frame, q: .4 }), echo: buildBody(parts, { rival, frame, q: .36, plain: true }) }; if (kept.size > 3) { const [k, old] = kept.entries().next().value; for (const g of [old.full.geometry, old.full.light, old.rough.geometry, old.rough.light, old.echo.geometry, old.echo.light]) g?.dispose(); kept.delete(k); } }
  kept.delete(key); kept.set(key, e); return e;
}
// An echo keeps the pose it was given instead of following the bones.
class Frozen extends THREE.Skeleton { update() {} take(s) { if (!this.boneTexture) this.computeBoneTexture(); this.boneMatrices.set(s.boneMatrices); this.boneTexture.needsUpdate = true; } }

export function createDigitar(world, { parts, rival = false, frame = 'runner' } = {}) {
  if (!Object.hasOwn(BUILD, frame)) frame = 'runner';
  const calm = world.calm, way = rival ? -1 : 1, fit = Object.fromEntries(SLOTS.map(slot => [slot, has(parts?.[slot]) ? parts[slot] : 'stock'])), shape = body(fit, rival, frame), { rest, len } = proportions(frame);
  const group = new THREE.Group(), root = new THREE.Group(), turn = new THREE.Group(); group.add(root); root.add(turn); root.scale.x = way;
  const bones = rest.map(() => { const b = new THREE.Bone(); turn.add(b); return b; });
  const inverses = rest.map(p => new THREE.Matrix4().makeTranslation(-p[0], -p[1], -p[2])), skeleton = new THREE.Skeleton(bones, inverses);
  const { material, u } = armourMaterial(rival), same = new THREE.Matrix4();
  const skin = (geometry, mat, sk) => { const m = new THREE.SkinnedMesh(geometry, mat); m.bind(sk, same); m.frustumCulled = false; root.add(m); return m; };
  const mesh = skin(shape.full.geometry, material, skeleton); mesh.receiveShadow = true;
  const ink = skin(shape.rough.geometry, outlineMaterial(), skeleton); // the contour, from the rougher body to spare triangles
  const glow = shape.full.light && lightMaterial(), light = glow && skin(shape.full.light, glow.material, skeleton); if (light) light.renderOrder = 3;
  // A rougher body casts the shadow and is never seen itself.
  const shade = skin(shape.rough.geometry, new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false }), skeleton); shade.castShadow = true;
  const wet = skin(shape.rough.geometry, material, skeleton); // the same rough body stands in for the reflection on the floor
  const echoes = Array.from({ length: calm ? 0 : ECHOES }, () => { const g = ghostMaterial(rival ? '#ff4a5e' : '#2f9dff'), sk = new Frozen(bones, inverses), m = skin(shape.echo.geometry, g.material, sk); m.visible = false; m.renderOrder = 2; return { m, u: g.u, sk, age: 9 }; });

  const move = createMover(bones, calm, { rest, len, frame }), broken = [0, 0, 0, 0], mood = { broken, tired: 0, hold: 0 };
  const told = {}, seen = { ready: false, c: 0, r: 0, hp: 0, cd: 0, cool: 0 }; // `told`: acts that arrive from outside and so need no guessing
  let lastHold = 0, holdAge = 9; const plain = proportions('runner').rest, tall = rest[side('uarm', 1)][1] / plain[side('uarm', 1)][1], far = (len.uarm + len.farm) / .555;
  let time = 0, echoAt = 9, rolling = false, power = 1, hit = 0, linger = 0, guessed = {}, lower = false, landing = false;
  const unit = {
    group, height: frame == 'aegisshell' ? 1.75 : frame == 'aerowisp' ? 2.1 : 1.9, get linger() { return linger; },
    act(name, o = {}) {
      told[name] = true;
      if (name == 'step') { rolling = !!o.roll; return; } // the step itself follows the change of tile, see update
      if (time - (guessed[name] ?? -9) < .25) return;
      if (name == 'shoot' && o.level === undefined && holdAge < .15) o = { level: lastHold >= 1 ? 2 : lastHold >= .4167 ? 1 : 0 };
      play(name, o);
    },
    update(s, dt, t) {
      time += dt; linger = Math.max(0, linger - dt);
      if (!lower) { lower = true; for (const e of echoes) e.m.layers.set(0); shade.layers.set(0); mesh.layers.set(0); ink.layers.set(0); if (world.MIRROR !== undefined) wet.layers.set(world.MIRROR); else wet.visible = false; } // the wet floor mirrors only the rough body and its lights
      ink.visible = world.quality !== 0;
      // Follow the rules' tile rather than its easing: the body does its own travelling
      const gx = group.position.x * way, gz = group.position.z, tile = world.at(s.c, s.r), x = tile.x * way, z = tile.z;
      if (!move.ready) move.teleport(x, z);
      else if (seen.ready && (s.c != seen.c || s.r != seen.r)) { move.go(x, z, rolling); rolling = false; echoAt = 0; landing = true; }
      // Until the stage reports them, read shots, scripts and damage from the numbers
      const cool = (s.bot?.larm.wait || 0) + (s.bot?.head.wait || 0) + sum(s.cool);
      if (seen.ready) {
        if (!told.shoot && s.cd > seen.cd + .1) guess('shoot'); if (!told.cast && cool > seen.cool + .4) guess('cast');
        if (!told.hurt && s.hp < seen.hp) guess('hurt'); if (s.hp <= 0 && seen.hp > 0 && !told.defeat) guess('defeat');
      }
      seen.ready = true; seen.c = s.c; seen.r = s.r; seen.hp = s.hp; seen.cd = s.cd; seen.cool = cool;
      SLOTS.forEach((slot, i) => { broken[i] = s.bot && s.bot[slot].armor <= 0 ? 1 : 0; });
      mood.tired = Math.max(0, Math.min(1, (.35 - s.hp / s.max) / .25)) * (s.hp > 0 ? 1 : 0);

      mood.hold = s.hp > 0 ? Math.max(0, Math.min(1, +s.hold || 0)) : 0;
      holdAge += dt; if (mood.hold > 0) { lastHold = mood.hold; holdAge = 0; }
      // Held fast: frozen stops the pose dead (a drag across tiles still travels), stunned sags and flickers
      const held = s.st > 0 && s.hp > 0 && s.stk ? s.stk : ''; if (held == 'stun') mood.tired = 1;
      move.update(held == 'freeze' && !move.travelling ? dt * .04 : dt, mood);
      // a fighter held fast still strains against it
      const strain = held && !calm ? Math.sin(time * 38) * .016 * (Math.sin(time * 5.3) > -.3 ? 1 : .35) : 0;
      root.position.set((move.pos.x - gx) * way + strain, 0, move.pos.z - gz);
      const a = move.spin.angle; if (a) { turn.quaternion.setFromAxisAngle(axis.set(move.spin.x, 0, move.spin.z), a); turn.position.copy(pivot).applyQuaternion(turn.quaternion).multiplyScalar(-1).add(pivot); } else { turn.quaternion.identity(); turn.position.set(0, 0, 0); }

      hit = Math.max(0, hit - dt * 7); power += ((move.up == 'defeat' ? (move.upTime > .5 ? .06 : calm ? .5 : .55 + .45 * Math.sin(time * 60)) : held == 'stun' ? (calm ? .5 : .55 + .35 * Math.sin(time * 19)) : held ? .4 : 1) - power) * Math.min(1, dt * 14);
      u.uBroken.value.fromArray(broken); u.uTime.value = calm ? 0 : time; u.uHit.value = Math.max(calm ? hit * .3 : hit, held == 'freeze' ? .16 : 0); u.uPower.value = power; u.uCharge.value = Math.min(2, Math.max(0, move.kick) * 1.4 + (move.up == 'throw' || move.up == 'cast' ? .5 : 0) + move.brace * (calm ? .9 : .9 + .25 * (mood.hold >= .98 ? Math.sin(time * 26) : 0)));
      if (glow) { glow.u.uTime.value = calm ? 0 : time; glow.u.uPower.value = power; glow.u.uBroken.value.fromArray(broken); glow.u.uFlare.value = Math.min(1.2, move.flare + move.brace * .5); }
      if (move.stomps && landing && move.step.t > .21) { landing = false; world.shake?.(.12); }
      // Blue echoes left behind while travelling
      echoAt += dt;
      for (let i = 0; i < echoes.length; i++) {
        const e = echoes[i], due = .02 + i * .052; e.age += dt;
        if (move.step.t < .26 && echoAt - dt <= due && echoAt > due && skeleton.boneMatrices[15]) { e.sk.take(skeleton); e.age = 0; e.at = due; }
        e.m.visible = e.age < ECHO_LIFE; e.u.uGhost.value = .62 * (1 - e.age / ECHO_LIFE) ** 1.4;
      }
    },
    /** World position of a named point on the body, in its present pose. */
    anchor(name) {
      const v = new THREE.Vector3();
      if (name == 'feet') { root.updateWorldMatrix(true, false); return v.setFromMatrixPosition(root.matrixWorld); }
      const left = move.up == 'cast' || move.up == 'flick' || move.up == 'beam', b = name == 'muzzle' ? (v.set(0, -shape.full.muzzle, .0), side('gun', 1)) : name == 'hand' ? (v.set(left ? 0 : .02, -.10, left ? .09 : -.09), side('hand', left ? -1 : 1)) : name == 'head' ? (v.set(0, .13, 0), BONE.head) : (v.set(.06, .13, 0), BONE.chest);
      if (name == 'muzzle') { v.x = .055; v.z = .05; }
      bones[b].updateWorldMatrix(true, false); v.applyMatrix4(bones[b].matrixWorld);
      // a first shot leaves before the arm is up: answer where the muzzle is about to be
      if (name == 'muzzle' && move.up == 'shoot' && move.upTime < .1) { root.updateWorldMatrix(true, false); v.lerp(aim.set(.93 * far, 1.40 * tall + (frame == 'aerowisp' ? .16 : 0), .10).applyMatrix4(root.matrixWorld), 1 - move.upTime / .1); }
      return v;
    },
    dispose() { ink.material.dispose(); material.dispose(); glow?.material.dispose(); shade.material.dispose(); skeleton.dispose(); for (const e of echoes) { e.m.material.dispose(); e.sk.dispose(); } }
  };
  const aim = new THREE.Vector3(), axis = new THREE.Vector3(), pivot = new THREE.Vector3(0, .5, 0);
  const sum = o => { let n = 0; for (const k in o) n += Math.max(0, o[k]); return n; };
  function play(name, o) { if (name == 'hurt') hit = 1; if (name == 'defeat' || name == 'delete') { linger = 1.5; name = 'defeat'; } move.act(name, o); }
  const guess = name => { guessed[name] = time; play(name, {}); };
  return unit;
}
