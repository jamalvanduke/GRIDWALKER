// The Digitar on its stand in the garage. Its WebGL context lives only while the garage is open.
import * as THREE from '../vendor/three/three.module.min.js';
import { RoomEnvironment } from '../vendor/three/RoomEnvironment.js';
import { createDigitar } from './digitar.js';

export function createBay(canvas, { calm = false } = {}) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
  renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.15;
  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(26, 1, .1, 30);
  const make = new THREE.PMREMGenerator(renderer), room = new RoomEnvironment();
  const air = make.fromScene(room, .04); scene.environment = air.texture; scene.environmentIntensity = .45; room.dispose(); make.dispose();
  for (const [col, k, x, y, z] of [['#fff0dc', 2.6, 3, 5, 5], ['#4aa8ff', 3, -5, 3, -4], ['#ff5a6a', 2, 5, 2, -4]]) { const l = new THREE.DirectionalLight(col, k); l.position.set(x, y, z); scene.add(l); }
  scene.add(new THREE.HemisphereLight('#5f86d8', '#0a0d18', .8));
  const ring = new THREE.Mesh(new THREE.RingGeometry(.82, .88, 48), new THREE.MeshBasicMaterial({ color: '#4fe0ff', transparent: true, opacity: .8 })); ring.rotation.x = -Math.PI / 2; ring.position.y = .01; scene.add(ring);
  const stand = new THREE.Group(); scene.add(stand);
  const world = { THREE, scene, camera, calm, quality: 1, MIRROR: 1, at: (l, r, y = 0) => new THREE.Vector3(0, y, 0), shake() {}, punch() {}, light() {}, focus() {} };
  let unit = null, shown = '', time = 0, turn = -.55, size = '';
  function clear() { if (!unit) return; stand.remove(unit.group); unit.dispose?.(); unit = null; }
  return {
    turn(by) { turn += by; },
    act(name) { unit?.act(name, {}); },
    draw(frame, parts, dt, w, h, dpr) {
      const key = frame + JSON.stringify(parts);
      if (key != shown) { clear(); shown = key; unit = createDigitar(world, { frame, parts }); stand.add(unit.group); }
      const now = `${w}|${h}|${dpr}`;
      if (now != size) { size = now; renderer.setPixelRatio(Math.min(2, dpr)); renderer.setSize(w, h, false); camera.aspect = w / h; camera.updateProjectionMatrix(); }
      time += dt; stand.rotation.y = turn;
      // a Digitar standing still: nothing in the battle state changes
      unit.update({ c: 1, r: 4, x: 1, y: 4, hp: 1, max: 1, st: 0, cd: 0, hold: 0, fl: 0 }, dt, time);
      const tall = Math.max(2, unit.height * 1.12);
      camera.position.set(0, tall * .62, tall * 2.45); camera.lookAt(0, tall * .47, 0);
      renderer.render(scene, camera);
    },
    dispose() { clear(); air.dispose(); renderer.dispose(); renderer.forceContextLoss(); }
  };
}
