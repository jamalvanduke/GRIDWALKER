// The walkers on screen: one small WebGL renderer that draws the chosen person live, on the map and in the creator.
// For phones too slow for that it draws them once into a sheet of frames instead, and is let go.
import { needChip } from './chip.js';
import * as THREE from '../vendor/three/three.module.min.js';
import { BONE, CAST, buildWalker } from './carrier-cast.js';
import { walkPose, idlePose, RAD } from './carrier-move.js';

export { OWN } from '../render/hero.js';
export const TALL = 1.78 * 1.045;                        // the tallest of them; all are drawn to the same scale
const VIEW_H = 2.16, FOOT = .115, LAST = Object.keys(BONE).length; // metres shown from top to bottom, and below the feet
export const FRAME = { w: 216, h: 288, foot: 288 * (1 - FOOT / VIEW_H), metre: 288 / VIEW_H };
const PITCH = 13 * RAD, STEP = 20, RAISE = 6, HOLD = 6;
const TURN = { front: 0, side: Math.PI / 2, back: Math.PI };

// ---------- the look: three clean tones, violet shade, an ink line and a cyan edge from the city behind
function tones() {
  const n = 128, d = new Uint8Array(n); for (let i = 0; i < n; i++) { const x = i / (n - 1), s = (a, b) => { const k = Math.max(0, Math.min(1, (x - a) / (b - a))); return k * k * (3 - 2 * k); }; d[i] = 255 * (.06 + .74 * s(.50, .55) + .20 * s(.86, .92)); }
  const t = new THREE.DataTexture(d, n, 1, THREE.RedFormat); t.minFilter = t.magFilter = THREE.LinearFilter; t.needsUpdate = true; return t;
}
const cloth = (map, gradientMap) => {
  const m = new THREE.MeshToonMaterial({ map, gradientMap });
  m.onBeforeCompile = s => {
    s.vertexShader = 'attribute vec2 fx; varying float vGlow;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vGlow = fx.x;');
    s.fragmentShader = 'varying float vGlow;\n' + s.fragmentShader.replace('#include <opaque_fragment>', `
      float edge = 1. - max(0., dot(normalize(vNormal), normalize(vViewPosition)));
      float lit = smoothstep(.62, .70, edge) * smoothstep(-.1, .35, vNormal.y * .5 - vNormal.x * .9);
      outgoingLight += lit * (vec3(.04, .30, .42) + diffuseColor.rgb * vec3(.2, .5, .6));
      outgoingLight = mix(outgoingLight, diffuseColor.rgb * 1.25, vGlow);
      #include <opaque_fragment>`);
  };
  return m;
};
const ink = map => {
  const m = new THREE.MeshBasicMaterial({ map, side: THREE.BackSide }); m.userData.width = { value: .006 };
  m.onBeforeCompile = s => {
    s.uniforms.width = m.userData.width;
    s.vertexShader = 'attribute vec2 fx; uniform float width;\n' + s.vertexShader.replace('#include <skinning_vertex>', `#include <skinning_vertex>
      vec3 n = (bindMatrixInverse * (skinWeight.x * boneMatX + skinWeight.y * boneMatY + skinWeight.z * boneMatZ + skinWeight.w * boneMatW) * bindMatrix * vec4(normal, 0.)).xyz;
      transformed += normalize(n) * width * fx.y;`).replace('#include <project_vertex>', '#include <project_vertex>\n gl_Position.z += .0006 * gl_Position.w;');
    s.fragmentShader = s.fragmentShader.replace('#include <opaque_fragment>', 'outgoingLight = outgoingLight * vec3(.10, .07, .12) + vec3(.006, .004, .012);\n#include <opaque_fragment>');
  };
  return m;
};

/** Throws when there is no WebGL 2. */
export function createCarrier() {
  const canvas = document.createElement('canvas');
  const renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true, premultipliedAlpha: true, preserveDrawingBuffer: true, powerPreference: 'low-power' });
  needChip(renderer);
  renderer.setPixelRatio(1); renderer.setClearColor(0, 0); renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(12, FRAME.w / FRAME.h, 4, 20), root = new THREE.Group(), ramp = tones(), bones = [], base = [];
  scene.add(root);
  const key = new THREE.DirectionalLight('#fff1de', 2.55); key.position.set(-2.4, 4.6, 4.2); key.castShadow = true;
  Object.assign(key.shadow.camera, { left: -1.1, right: 1.1, top: 1.35, bottom: -1.35, near: 2, far: 10 }); key.shadow.mapSize.set(1024, 1024); key.shadow.normalBias = .022; key.shadow.bias = -.0008; key.shadow.radius = 1.5;
  key.target.position.set(0, .95, 0); scene.add(key, key.target, new THREE.HemisphereLight('#a9a4ee', '#54407c', 1.65));
  let body = null, line = null, light = null, current = '';

  function drop() { for (const m of [body, line, light]) if (m) { scene.remove(m); m.material.map?.dispose(); m.material.dispose(); m.geometry.dispose(); m.skeleton?.dispose(); } if (bones[BONE.hips]) root.remove(bones[BONE.hips]); body = line = light = null; }
  const id = look => [look.model, look.coat, look.skin, look.hair].join();
  function dress(look) {
    if (current == id(look)) return; drop(); current = id(look);
    const w = buildWalker(look), map = new THREE.CanvasTexture(w.canvas); map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 4;
    for (const n in BONE) { bones[BONE[n]] = new THREE.Bone(); }
    for (const n in BONE) { const [p, x, y, z] = w.joints[n], b = bones[BONE[n]]; b.userData.at = [x, y, z]; if (p) { const q = w.joints[p]; b.position.set(x - q[1], y - q[2], z - q[3]); bones[BONE[p]].add(b); } else { b.position.set(x, y, z); root.add(b); } base[BONE[n]] = b.position.clone(); }
    root.scale.setScalar(w.cast.tall); root.updateMatrixWorld(true);
    // bound at rest in the figure's own space, whatever way it faces now
    const inverses = bones.map(b => new THREE.Matrix4().makeTranslation(...b.userData.at).invert()), sk = new THREE.Skeleton(bones, inverses);
    body = new THREE.SkinnedMesh(w.geometry, cloth(map, ramp)); line = new THREE.SkinnedMesh(w.geometry, ink(map));
    light = new THREE.SkinnedMesh(w.light, new THREE.MeshBasicMaterial({ map, transparent: true, opacity: .82, side: THREE.DoubleSide, depthWrite: false }));
    for (const m of [body, line, light]) { m.bindMode = THREE.DetachedBindMode; m.bind(sk, new THREE.Matrix4()); m.frustumCulled = false; scene.add(m); }
    body.castShadow = body.receiveShadow = true; body.userData.cast = w.cast;
  }

  const turns = new Float32Array(LAST * 3), other = new Float32Array(LAST * 3), set = (b, x, y, z) => turns.set([x, y, z], b * 3), foot = new THREE.Vector3(), SOLE = [[0, -.099, -.085], [0, -.099, .06], [0, -.090, .155]];
  let feet = 0; // where the ground under the figure is in the last picture, 0 at the top and 1 at the bottom
  /**
   * pose: { walk: phase } or { breath, look }, or all three with `stride` 0-1 of the way to walking. `gaze` turns the head and
   * `lean` tips the body, both in degrees. angle: 0 faces the viewer, a quarter turn faces right. pitch: how far the camera looks down.
   */
  function draw(look, pose, angle, w, h, view = VIEW_H, pitch = PITCH) {
    dress(look);
    const cast = body.userData.cast, held = cast.wrist ? 0 : cast.device?.hand || 1, hips = bones[BONE.hips];
    const k = pose.walk === undefined ? 0 : pose.stride ?? 1, stand = () => idlePose(set, pose.breath, pose.look, cast.walk, held, cast.wrist); let x = 0;
    if (k < 1) x += stand().x * (1 - k); if (k > 0) { if (k < 1) other.set(turns); x += walkPose(set, pose.walk, cast.walk, held).x * k; if (k < 1) for (let i = 0; i < turns.length; i++) turns[i] = other[i] + (turns[i] - other[i]) * k; }
    if (pose.gaze) for (const [b, part] of [[BONE.chest, .2], [BONE.neck, .35], [BONE.head, .45]]) turns[b * 3 + 1] += pose.gaze * part;
    if (pose.lean) { turns[BONE.hips * 3 + 2] += pose.lean; turns[BONE.head * 3 + 2] -= pose.lean * .6; }
    for (let i = 0; i < LAST; i++) bones[i].rotation.set(turns[i * 3] * RAD, turns[i * 3 + 1] * RAD, turns[i * 3 + 2] * RAD, 'YXZ');
    const show = (pose.look || 0) * (1 - k); bones[BONE.panel].scale.setScalar(Math.max(.001, show * show * (3 - 2 * show))); light.visible = show > .02;
    root.rotation.y = 0; hips.position.copy(base[BONE.hips]); hips.position.x += x; root.updateMatrixWorld(true);
    let low = 9; for (const s of [BONE.footL, BONE.footR]) for (const q of SOLE) low = Math.min(low, foot.set(...q).applyMatrix4(bones[s].matrixWorld).y);
    hips.position.y -= low / cast.tall; root.rotation.y = angle;
    if (canvas.width != w || canvas.height != h) renderer.setSize(w, h, false);
    const mid = view / 2 - FOOT * view / VIEW_H, D = view / 2 / Math.tan(6 * RAD);
    camera.aspect = w / h; camera.position.set(0, mid + Math.sin(pitch) * D, Math.cos(pitch) * D); camera.lookAt(0, mid, 0); camera.near = D - 3; camera.far = D + 3; camera.updateProjectionMatrix();
    camera.updateMatrixWorld(); feet = (1 - foot.set(0, 0, 0).project(camera).y) / 2;
    line.material.userData.width.value = Math.max(.0042, .9 * view / h) / cast.tall;
    renderer.render(scene, camera); return canvas;
  }
  return {
    canvas, renderer, draw, dress, get feet() { return feet; },
    /** Dresses the figure and lets the browser compile its shaders in the background. */
    warm(look) { dress(look); return renderer.compileAsync(scene, camera); },
    info: renderer.info, get lost() { return renderer.getContext().isContextLost(); },
    /** A close portrait, for the buttons of the creator. */
    portrait(look, size, angle = -.38) {
      dress(look); draw(look, { breath: 0, look: 0 }, angle, size, size);
      const y = body.userData.cast.tall * 1.645, D = .27 / Math.tan(6 * RAD); camera.aspect = 1; camera.position.set(0, y + .05, D); camera.lookAt(-.012, y, 0); camera.near = D - 2; camera.far = D + 2; camera.updateProjectionMatrix(); line.material.userData.width.value = .0034; renderer.render(scene, camera); return canvas;
    },
    lose() { drop(); ramp.dispose(); key.shadow.map?.dispose(); renderer.dispose(); renderer.forceContextLoss(); }
  };
}

// ---------- the sheet of frames for the map
const NAMES = [...Array.from({ length: STEP }, (_, i) => 'w' + i), ...Array.from({ length: RAISE }, (_, i) => 'r' + i), ...Array.from({ length: HOLD }, (_, i) => 'b' + i), ...Array.from({ length: HOLD }, (_, i) => 'g' + i)];
const COLS = 8, ROWS = Math.ceil(NAMES.length / COLS), PER = 3; // seconds one breath takes
export const WALK_RATE = 1.7;                            // strides a second

/** Frames of one look in every view. fill(carrier) draws the next few that are missing and says whether any are left. */
export function createSheet(look) {
  const pages = {}, have = new Set(), todo = [];
  for (const v of ['front', 'back', 'side']) for (const n of ['b0', ...NAMES]) if (!todo.includes(v + n)) todo.push(v + n);
  const pose = n => { const i = +n.slice(1); return n[0] == 'w' ? { walk: i / STEP } : n[0] == 'r' ? { breath: 0, look: (i + 1) / (RAISE + 1) } : { breath: i / HOLD, look: n[0] == 'g' ? 1 : 0 }; };
  function make(carrier, key) {
    const [, v, n] = key.match(/^(front|side|back)(.+)$/), i = NAMES.indexOf(n);
    if (!pages[v]) { pages[v] = document.createElement('canvas'); pages[v].width = FRAME.w * COLS; pages[v].height = FRAME.h * ROWS; }
    const c = pages[v].getContext('2d'); c.imageSmoothingQuality = 'high'; c.shadowColor = '#7fe9ffb0'; c.shadowBlur = 5; // a breath of city light, so dark trousers still read on a dark street
    c.drawImage(carrier.draw(look, pose(n), TURN[v], FRAME.w * 2, FRAME.h * 2), i % COLS * FRAME.w, Math.floor(i / COLS) * FRAME.h, FRAME.w, FRAME.h); have.add(key);
  }
  return {
    pages, look, ready: v => have.has(v + 'b0'),
    fill(carrier, count) { while (count-- && todo.length) make(carrier, todo.shift()); return todo.length > 0; },
    want(v) { const mine = todo.filter(k => k.startsWith(v)); todo.sort((a, b) => mine.includes(b) - mine.includes(a)); },
    /** Paints the frame for this moment with the feet at (0, 0), the figure `h` high at full height. t: seconds in this state. */
    paint(c, v, walking, t, h, still) {
      let n = 'b0';
      if (walking) n = 'w' + Math.floor(t * WALK_RATE * STEP) % STEP;
      else if (!still) { const u = t % 9, r = RAISE / 12; n = u < 4 || u > 8 ? 'b' + Math.floor(t / PER * HOLD) % HOLD : u < 4 + r ? 'r' + Math.floor((u - 4) * 12) : u > 8 - r ? 'r' + Math.max(0, Math.min(RAISE - 1, Math.floor((8 - u) * 12))) : 'g' + Math.floor(t / PER * HOLD) % HOLD; }
      for (let i = +n.slice(1); i >= 0 && !have.has(v + n); i--) n = n[0] + i; // while they are still being drawn, the last one there is
      if (!have.has(v + n)) n = 'b0';
      if (!have.has(v + n)) return;
      const i = NAMES.indexOf(n), k = h / TALL / FRAME.metre;
      c.drawImage(pages[v], i % COLS * FRAME.w, Math.floor(i / COLS) * FRAME.h, FRAME.w, FRAME.h, -FRAME.w / 2 * k, -FRAME.foot * k, FRAME.w * k, FRAME.h * k);
    }
  };
}
export { CAST };
