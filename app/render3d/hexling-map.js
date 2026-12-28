// Live Hexlings for the map: the same creatures as in battle, drawn one at a time into small pictures.
// They share the courier's renderer, so the map needs only one WebGL context.
import { THREE } from './hexling-kit.js';
import { createHexling } from './hexling.js';
import { RoomEnvironment } from '../vendor/three/RoomEnvironment.js';

export const SPAN = 3.2;                                 // metres shown from top to bottom, and from side to side
export const GIANT = .75;                                // the depot giant is drawn this much smaller to fit the picture, which is then shown larger
const DOWN = 24 * Math.PI / 180, MID = .93, HALF = 7 * Math.PI / 180, D = SPAN / 2 / Math.tan(HALF);

export function createPack(renderer, calm = false) {
  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(14, 1, .5, 60); // the battle's depth range: the outlines are set back by it
  camera.position.set(0, MID + Math.sin(DOWN) * D, Math.cos(DOWN) * D); camera.lookAt(0, MID, 0); camera.updateMatrixWorld(); camera.updateProjectionMatrix();
  const make = new THREE.PMREMGenerator(renderer), room = new RoomEnvironment(), air = make.fromScene(room, .04);
  scene.environment = air.texture; scene.environmentIntensity = .5; room.dispose(); make.dispose();
  for (const [col, k, x, y, z] of [['#fff0dc', 3, -3, 6, 5], ['#4aa8ff', 2.6, -5, 3, -4], ['#ff8ad0', 1.8, 5, 2.5, -4]]) { const l = new THREE.DirectionalLight(col, k); l.position.set(x, y, z); scene.add(l); }
  scene.add(new THREE.HemisphereLight('#9fc0ff', '#26304a', 1.3));
  const world = { THREE, scene, camera, calm, quality: 1, shake() {}, punch() {}, light() {}, focus() {} };
  const feet = (1 - new THREE.Vector3(0, 0, 0).project(camera).y) / 2;
  // Drawn in linear light first, then finished as in battle. Light has no body of its own, so what glows is made to cover the map.
  const sheet = new THREE.WebGLRenderTarget(64, 64, { type: THREE.HalfFloatType, samples: 4 });
  const finish = new THREE.ShaderMaterial({ uniforms: { map: { value: sheet.texture } }, depthTest: false, depthWrite: false, blending: THREE.NoBlending,
    vertexShader: 'varying vec2 vUv; void main() { vUv = uv; gl_Position = vec4(position.xy, 0., 1.); }',
    fragmentShader: `varying vec2 vUv; uniform sampler2D map;
      vec3 film(vec3 v) {
        v = mat3(.59719, .076, .0284, .35458, .90834, .13383, .04823, .01566, .83777) * v;
        v = (v * (v + .0245786) - .000090537) / (v * (.983729 * v + .4329510) + .238081);
        return clamp(mat3(1.60475, -.10208, -.00327, -.53108, 1.10813, -.07276, -.07367, -.00605, 1.07602) * v, 0., 1.);
      }
      void main() {
        vec4 t = clamp(texture2D(map, vUv), 0., 60.); float a = min(1., max(t.a, max(t.r, max(t.g, t.b)) * .85)); if (a < .004) { gl_FragColor = vec4(0.); return; }
        vec3 c = film(t.rgb / a * 1.35); c = mix(c * 12.92, 1.055 * pow(max(c, vec3(0.)), vec3(1. / 2.4)) - .055, step(.0031308, c)); gl_FragColor = vec4(c * a, a);
      }` });
  const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), finish), flat = new THREE.Scene(), eye = new THREE.Camera(); quad.frustumCulled = false; flat.add(quad);
  const onto = f => { renderer.setRenderTarget(sheet); const out = f(); renderer.setRenderTarget(null); return out; };
  return {
    feet,
    /** Makes one creature. It is `ready` once the browser has its shaders. */
    add(kind, giant = false) {
      const unit = createHexling(world, kind, giant ? { boss: true } : null), one = { unit, ready: false, gone: false };
      if (giant) unit.group.scale.setScalar(GIANT); scene.add(unit.group);
      onto(() => renderer.compile(scene, camera)); setTimeout(() => { one.ready = true; }, 500); // not compileAsync: it breaks when the creature or the renderer goes before it is done
      unit.group.visible = false; return one;
    },
    remove(one) { one.gone = true; scene.remove(one.unit.group); one.unit.dispose(); },
    /** Draws it filling the renderer's canvas. angle: 0 faces the viewer, a quarter turn faces right. */
    draw(one, angle, dt, size) {
      const { unit } = one; unit.group.visible = true; unit.group.rotation.y = angle - unit.front; unit.update(null, dt);
      const canvas = renderer.domElement; if (canvas.width != size || canvas.height != size) renderer.setSize(size, size, false);
      if (sheet.width != size) sheet.setSize(size, size);
      onto(() => { renderer.clear(); renderer.render(scene, camera); }); renderer.render(flat, eye); unit.group.visible = false; return canvas;
    },
    dispose() { air.dispose(); sheet.dispose(); finish.dispose(); quad.geometry.dispose(); }
  };
}
