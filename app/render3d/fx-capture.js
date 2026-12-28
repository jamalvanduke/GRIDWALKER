// Catching a Hexling: the Debug Script is thrown, flies, bursts, holds the creature in a dome, and lands as a token.
import { SHAPE, DOT } from './fx-pool.js';
const GOLD = '#ffb52e', GREEN = '#46ff4e', PALE = '#fff0b8';
const HOLD = .42; // share of the throw spent winding up, before the orb leaves the hand
const DOME = 1.2, FOLD = .76, LAND = 1.02; // metres; seconds after contact when the dome folds and the token lands
const clamp = v => Math.max(0, Math.min(1, v)), out = v => 1 - (1 - clamp(v)) ** 3;

export function createCapture(world, pools, props, light) {
  const { THREE } = world, group = new THREE.Group(), uniforms = () => ({ now: pools.now, k: { value: 1 }, gain: { value: 0 }, col: { value: new THREE.Color() }, rim: { value: new THREE.Color() }, bands: { value: 0 } });
  const shader = { transparent: true, depthWrite: false, toneMapped: false, side: THREE.DoubleSide, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor,
    vertexShader: 'varying vec3 n, e, p; void main() { p = position; vec4 v = modelViewMatrix * vec4(position, 1.); n = normalMatrix * normal; e = -v.xyz; gl_Position = projectionMatrix * v; }',
    fragmentShader: `uniform float now, k, gain, bands; uniform vec3 col, rim; varying vec3 n, e, p;
      void main() {
        vec3 u = normalize(p); float f = 1. - abs(dot(normalize(n), normalize(e))), edge = pow(max(f, 0.), 3.4), a = atan(u.z, u.x);
        // sweeping arcs that wrap round the shell, and a fine lattice
        float s1 = sin(a * 2. + u.y * 5. - now * 7.), s2 = sin(a * 3. - u.y * 7. + now * 5.);
        float arc = smoothstep(.93, 1., s1) + smoothstep(.95, 1., s2) * .8;
        float grid = smoothstep(.94, 1., abs(sin(a * 9.))) + smoothstep(.94, 1., abs(sin(u.y * 13. - now * 1.5)));
        float belt = exp(-u.y * u.y * 900.) * bands;
        vec3 c = mix(col, rim, edge) * edge * 1.9 + rim * arc * (.35 + edge) * 1.1 + col * grid * .13 * bands + col * belt * 1.6 + vec3(1., .95, .8) * pow(max(f, 0.), 9.) * .9;
        gl_FragColor = vec4(c * gain, 0.);
      }` };
  const ball = new THREE.SphereGeometry(1, 40, 24), shell = new THREE.Mesh(ball, new THREE.ShaderMaterial({ ...shader, uniforms: uniforms() })), core = new THREE.Mesh(ball, new THREE.ShaderMaterial({ ...shader, uniforms: uniforms() }));
  shell.material.uniforms.col.value.set(GREEN); shell.material.uniforms.rim.value.set('#b8ff5a'); core.material.uniforms.col.value.set(GOLD); core.material.uniforms.rim.value.set('#ff8a1e'); core.material.uniforms.bands.value = 1;
  // the token: a flat square of circuit with a lit core and gold feet on two sides
  const dark = new THREE.MeshStandardMaterial({ color: '#141c2c', metalness: .7, roughness: .3 }), gold = new THREE.MeshStandardMaterial({ color: '#ffc04a', metalness: 1, roughness: .25, emissive: '#ff9a1a', emissiveIntensity: .55 }), lit = new THREE.MeshBasicMaterial({ color: new THREE.Color('#8dff6a').multiplyScalar(2.6), toneMapped: false });
  const token = new THREE.Group(), feet = new THREE.InstancedMesh(new THREE.BoxGeometry(.09, .05, .07), gold, 10), pose = new THREE.Object3D();
  for (let i = 0; i < 10; i++) { pose.position.set((i % 2 ? 1 : -1) * .35, 0, (Math.floor(i / 2) - 2) * .125); pose.updateMatrix(); feet.setMatrixAt(i, pose.matrix); }
  token.add(new THREE.Mesh(new THREE.BoxGeometry(.62, .1, .66), dark), feet, new THREE.Mesh(new THREE.TorusGeometry(.2, .03, 6, 6).rotateX(Math.PI / 2).translate(0, .055, 0), gold), new THREE.Mesh(new THREE.CylinderGeometry(.11, .11, .13, 6), lit));
  group.add(shell, core, token); group.traverse(o => { o.frustumCulled = false; }); token.traverse(o => o.layers.enable(world.MIRROR ?? 1)); /* a sphere of light is cut into steps by the small mirror */ shell.renderOrder = core.renderOrder = 22; group.visible = false; world.scene.add(group);

  let run = null, trail = 0; const orb = new THREE.Vector3(), from = new THREE.Vector3(), to = new THREE.Vector3(), side = [0, 0, 0], tall = [0, 0, 0];
  const sphere = (mesh, p, size, gain) => { mesh.visible = size > .001 && gain > .001; mesh.position.copy(p); mesh.scale.setScalar(size); mesh.material.uniforms.gain.value = gain; };
  return {
    get running() { return !!run; },
    clear() { run = null; group.visible = false; },
    /** The throw. `reach` is the point to hit. */
    start(v, reach) { run = { t: 0, time: v.time, id: v.id, c: v.c, r: v.r, hit: -1, loose: false, folded: false, landed: false }; to.copy(reach); trail = 0; world.focus?.(v.c, v.r + 1.6, .16, v.time + .2); },
    /** It did not hold: the orb or the dome shatters. */
    escape() {
      if (!run) return;
      pools.burst(to, 40, [GREEN, GOLD, PALE], { speed: 7, life: .7, size: .035, stretch: .07, g: 3 });
      pools.decal(SHAPE.ring, to, [1.8, 0, 0], [0, 1.8, 0], '#ff5a4a', { life: .4, from: .2, to: 1 });
      light(to.x, 1, to.z, '#ff5a4a', .9); world.shake(.35);
      run = null; group.visible = false;
    },
    contact(v) {
      if (!run) return;
      run.hit = 0; world.focus?.(v.c, v.r + .9, .3, 1.7, 2.7);
      pools.decal(SHAPE.star, to, [1.5, 0, 0], [0, 1.4, .3], '#ffc850', { life: .2, from: .6, to: 1.1, gain: world.calm ? .4 : .9 });
      pools.decal(SHAPE.beam, to, [3, 0, 0], [0, .1, 0], GOLD, { life: .28, gain: .8 });
      pools.burst(to, 36, [GOLD, GOLD, GREEN], { speed: 8, life: .9, size: .032, stretch: .07, g: 3, drag: 2.6 });
      light(to.x, 1, to.z, '#ffc850', 1); world.shake(.45);
    },
    update(dt, hand, floor) {
      if (!run) return;
      run.t += dt; group.visible = true; shell.visible = core.visible = token.visible = false;
      const leave = run.time * HOLD;
      if (run.hit < 0) {
        if (run.t < leave) { // charging in the hand
          const k = out(run.t / leave); orb.copy(hand); from.copy(hand); sphere(core, orb, .1 + .17 * k, .9);
          if (Math.random() < dt * 60) { const a = Math.random() * 6.28, s = .7; pools.spark(orb.x + Math.cos(a) * s, orb.y + Math.sin(a) * s, orb.z, -Math.cos(a) * 3.4, -Math.sin(a) * 3.4, 0, GOLD, { life: .22, size: .022, drag: .5, stretch: .05 }); }
        } else {
          const k = clamp((run.t - leave) / (run.time - leave)), e = k * k * (3 - 2 * k) * .35 + k * .65;
          if (!run.loose) { run.loose = true; pools.decal(SHAPE.ring, orb, [0, 0, .5], [.12, .5, 0], GOLD, { life: .3, from: .3, to: 1.5 }); pools.burst(orb, 14, GOLD, { speed: 3, dx: .8, life: .4 }); }
          const x = orb.x; orb.lerpVectors(from, to, e); orb.y += Math.sin(k * Math.PI) * .38; sphere(core, orb, .27, 1.1);
          const len = Math.min(2.9, orb.x - from.x + .2), slope = orb.y - from.y; // the ribbon it draws behind it
          if (len > .1) { side[0] = len / 2; side[1] = slope * .25; side[2] = 0; tall[1] = .3; from.y += 0; hold(orb, len, GOLD); }
          for (trail += (orb.x - x) * 15; trail > 1; trail--) pools.spark(orb.x - Math.random() * .3, orb.y + pools.rnd(.17), orb.z + pools.rnd(.1), .5 * Math.random(), pools.rnd(.35), 0, Math.random() < .4 ? PALE : GOLD, { life: .5 + Math.random() * .5, size: .05 + Math.random() * .05, shape: DOT.star, drag: 1.5, stretch: 0 });
        }
        pools.hold(SHAPE.star, orb, [.62, 0, 0], [0, .62, 0], GOLD, .35, .75, 3);
        pools.hold(SHAPE.floor, floor(orb), [1.2, 0, 0], [0, 0, 1], GOLD, .1, .8);
        return;
      }
      const t = run.hit += dt, grow = out(t / .34), fold = clamp((t - FOLD) / .2), strain = world.calm || t < .4 || t > FOLD ? 0 : Math.max(0, Math.sin((t - .4) * 13)), size = DOME * grow * (1 - fold * fold) * (1 - strain * .09); // it fights to get out
      orb.copy(to); orb.y = to.y + (.95 - to.y) * grow;
      if (fold < 1) {
        shell.rotation.set(.3, t * 2.4, .25); core.rotation.set(-.2, -t * 1.7, .1);
        sphere(shell, orb, size, (.62 + strain * .3) * (1 - fold * .3)); sphere(core, orb, size * (.6 + strain * .12), .6);
        pools.hold(SHAPE.star, orb, [1.25 * grow, 0, 0], [0, 1.25 * grow, 0], '#ffb83a', .5, .3, 7);
        pools.hold(SHAPE.floor, floor(orb), [2.1, 0, 0], [0, 0, 1.6], GREEN, .15, .45); pools.hold(SHAPE.ring, floor(orb), [size * 1.02, 0, 0], [0, 0, size * .72], '#a8ff4a', .3, .8);
        light(orb.x, 1.1, orb.z, '#b8ff5a', .35);
        // light streaming out of the middle, and what is left of the creature streaming in
        for (let n = dt * (t < .8 ? 70 : 45); n > Math.random(); n--) { const a = Math.random() * 6.28, z = Math.random() * 1.6 - .6, q = .35 + Math.random() * .3; pools.spark(orb.x + Math.cos(a) * q, orb.y + z * q, orb.z + Math.sin(a) * q, Math.cos(a) * 3.6, z * 3.4, Math.sin(a) * 3, Math.random() < .3 ? GREEN : GOLD, { life: .32 + Math.random() * .2, size: .03, drag: 2, stretch: .06 }); }
        if (t > .45 && Math.random() < dt * 60) { const a = Math.random() * 6.28; pools.spark(orb.x + Math.cos(a) * size, orb.y + pools.rnd(.8), orb.z + Math.sin(a) * size * .8, -Math.cos(a) * 3.4, 0, -Math.sin(a) * 2.6, '#c9ffb0', { life: .36, size: .035, shape: DOT.cube, drag: .4, stretch: 0 }); }
      }
      if (fold >= 1 && !run.folded) { run.folded = true; pose.position.copy(orb).setZ(orb.z - .6); pools.decal(SHAPE.star, pose.position, [1.5, 0, 0], [0, 1.5, 0], '#c8ff80', { life: .2, gain: world.calm ? .3 : .7 }); pools.decal(SHAPE.ring, pose.position, [1.8, 0, 0], [0, 1.8, 0], GREEN, { life: .4, from: .1, to: 1 }); pools.burst(orb, 36, [GREEN, GOLD], { speed: 5, life: .7 }); light(orb.x, 1, orb.z, '#c8ff70', 1.2); world.punch(.5, run.c, run.r); }
      if (t > FOLD + .1) { // the token drops, bounces once and stands spinning
        const k = clamp((t - FOLD - .1) / (LAND - FOLD - .1)), after = Math.max(0, t - LAND), hop = after ? Math.abs(Math.sin(Math.min(Math.PI, after * 9))) * .3 * (after < .35 ? 1 : 0) : 0;
        token.visible = true; token.position.set(orb.x, after ? .42 + hop : .95 - (.95 - .42) * k * k, orb.z); token.rotation.set(1.15, after ? Math.sin(after * 3) * .22 : (1 - k) * 7, 0); token.scale.setScalar(.6 + .5 * out(k)); // spins about its own face, never edge-on
        if (after && !run.landed) { run.landed = true; const f = floor(orb); pools.decal(SHAPE.ring, f, [1.6, 0, 0], [0, 0, 1.2], GOLD, { life: .5, from: .15, to: 1 }); pools.decal(SHAPE.floor, f, [1.9, 0, 0], [0, 0, 1.5], GOLD, { life: .7, gain: 1.6 }); pools.burst(f, 26, [GOLD, PALE], { speed: 3.4, life: .6, lift: 1.5 }); light(orb.x, .7, orb.z, GOLD, .9); world.shake(.15); }
        if (after) { pools.hold(SHAPE.star, pose.position.copy(token.position).setZ(orb.z - .6), /* behind the token, not through it */ [.85, 0, 0], [0, .85, 0], GOLD, .6, .18, 11); pools.hold(SHAPE.floor, floor(orb), [1.1, 0, 0], [0, 0, .9], GREEN, .2, .8); }
      }
    }
  };
  function hold(p, len, hue) { pools.hold(SHAPE.trail, { x: p.x - len / 2 + .1, y: p.y - side[1], z: p.z }, side, [0, tall[1], 0], hue, .3, 1.1, 5); }
}
