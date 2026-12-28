// The last steps of a frame: glow, vignette, colour grade and tone mapping.
// One wide glow made by halving the picture five times and adding it back up, then a single full-screen pass.
import * as THREE from '../vendor/three/three.module.min.js';
import { FullScreenQuad } from '../vendor/three/Pass.js';

const VERT = 'varying vec2 vUv; void main() { vUv = uv; gl_Position = vec4(position.xy, 0., 1.); }';
const pass = (fragmentShader, uniforms, blending = THREE.NoBlending) => new THREE.ShaderMaterial({ vertexShader: VERT, fragmentShader: 'varying vec2 vUv;\n' + fragmentShader, uniforms, blending, depthTest: false, depthWrite: false, toneMapped: false });
const STEPS = 5;

export function createPost(renderer) {
  const type = renderer.extensions.has('EXT_color_buffer_float') || renderer.extensions.has('EXT_color_buffer_half_float') ? THREE.HalfFloatType : THREE.UnsignedByteType;
  const make = (w, h, more) => new THREE.WebGLRenderTarget(Math.max(1, w | 0), Math.max(1, h | 0), { type, depthBuffer: false, ...more });
  const quad = new FullScreenQuad(), px = new THREE.Vector2();
  let scene = null, mips = [];
  // only what is brighter than 1 glows, with a soft shoulder below it; single hot pixels are held back
  const bright = pass(`uniform sampler2D map; uniform vec2 px;
    vec4 tap(vec2 o) { vec3 c = clamp(texture2D(map, vUv + o * px).rgb, 0., 12.); float l = max(c.r, max(c.g, c.b)), s = clamp(l - .72, 0., .56); s = s * s / 1.12; c *= max(s, l - 1.) / max(l, 1e-4); return vec4(c, 1.) / (1. + max(c.r, max(c.g, c.b)) * .35); }
    void main() { vec4 c = tap(vec2(-1., -1.)) + tap(vec2(1., -1.)) + tap(vec2(-1., 1.)) + tap(vec2(1., 1.)); gl_FragColor = vec4(c.rgb / c.a, 1.); }`, { map: { value: null }, px: { value: px } });
  const down = pass(`uniform sampler2D map; uniform vec2 px;
    void main() { gl_FragColor = vec4((texture2D(map, vUv).rgb * 4. + texture2D(map, vUv + px).rgb + texture2D(map, vUv - px).rgb + texture2D(map, vUv + vec2(px.x, -px.y)).rgb + texture2D(map, vUv - vec2(px.x, -px.y)).rgb) / 8., 1.); }`, { map: { value: null }, px: { value: px } });
  const up = pass(`uniform sampler2D map; uniform vec2 px; uniform float k;
    void main() { vec3 c = vec3(0.); for (int x = -1; x <= 1; x++) for (int y = -1; y <= 1; y++) c += texture2D(map, vUv + vec2(x, y) * px).rgb * (x == 0 ? 2. : 1.) * (y == 0 ? 2. : 1.); gl_FragColor = vec4(c / 16. * k, 1.); }`, { map: { value: null }, px: { value: px }, k: { value: 1 } }, THREE.AdditiveBlending);
  // a soft copy of a picture, for what lies out of focus
  const blur = pass(`uniform sampler2D map; uniform vec2 px;
    void main() { vec3 c = texture2D(map, vUv).rgb * 2.; for (int i = 0; i < 8; i++) { float a = float(i) * .7854; c += texture2D(map, vUv + vec2(cos(a), sin(a)) * px * (i / 2 * 2 == i ? 1.3 : 2.2)).rgb; } gl_FragColor = vec4(c / 10., 1.); }`, { map: { value: null }, px: { value: px } });
  const last = pass(`uniform sampler2D map, glow; uniform float k, dim, hurt, seed; uniform vec3 lift, hero;
    vec3 film(vec3 v) { // the filmic curve three.js calls ACES
      v = mat3(.59719, .076, .0284, .35458, .90834, .13383, .04823, .01566, .83777) * v;
      v = (v * (v + .0245786) - .000090537) / (v * (.983729 * v + .4329510) + .238081);
      return clamp(mat3(1.60475, -.10208, -.00327, -.53108, 1.10813, -.07276, -.07367, -.00605, 1.07602) * v, 0., 1.);
    }
    void main() {
      vec2 me = (vUv - hero.xy) * vec2(hero.z / .13, 1. / .24); float guard = exp(-dot(me, me)); // round the hero, less glow and softer flashes
      vec3 c = clamp(texture2D(map, vUv).rgb, 0., 60.); // an endlessly bright pixel would come out black
      c /= 1. + guard * .45 * max(0., max(c.r, max(c.g, c.b)) - .7);
      c += texture2D(glow, vUv).rgb * k * (1. - .7 * guard);
      float guardDim = 1. - .6 * guard;                                  // a held close-up dims the room round him
      vec2 q = vUv - vec2(.5, .47); float edge = smoothstep(.28, .82, length(q * vec2(1., .86)));
      c *= 1. - edge * .62;
      c = film(c * .9) * (1. - dim * guardDim);
      float l = dot(c, vec3(.3, .59, .11));
      c = mix(vec3(l), c, 1.12) + lift * (1. - l) * (1. - l);          // richer colour, tinted shadows
      c = mix(c, vec3(.85, .06, .07), hurt * smoothstep(.34, .8, length(q)));
      c = mix(c * 12.92, 1.055 * pow(max(c, vec3(0.)), vec3(1. / 2.4)) - .055, step(.0031308, c));
      float top = dot(c, vec3(.299, .587, .114));                       // highlights roll off and never reach white
      if (top > .74) c *= (.74 + .18 * (1. - exp(-(top - .74) / .18))) / top;
      c = min(c, vec3(.97));
      c += (fract(sin(dot(gl_FragCoord.xy, vec2(12.9898, 78.233)) + seed) * 43758.5453) - .5) / 255.; // no banding in the dark
      gl_FragColor = vec4(c, 1.);
    }`, { map: { value: null }, glow: { value: null }, k: { value: .5 }, dim: { value: 0 }, hurt: { value: 0 }, seed: { value: 0 }, lift: { value: new THREE.Vector3(.004, .006, .014) }, hero: { value: new THREE.Vector3(-9, -9, 2) } });
  const run = (material, from, to) => { material.uniforms.map.value = from.texture; px.set(1 / from.width, 1 / from.height); quad.material = material; renderer.setRenderTarget(to); quad.render(renderer); };
  const free = () => { scene?.dispose(); mips.forEach(m => m.dispose()); scene = null; mips = []; };
  return {
    uniforms: last.uniforms, bloom: true, type,
    size(w, h, samples) { free(); scene = make(w, h, { depthBuffer: true, samples }); if (this.bloom) for (let i = 0; i < STEPS; i++) mips.push(make(w >> i + 1, h >> i + 1)); },
    get target() { return scene; },
    soften(from, to) { const auto = renderer.autoClear; renderer.autoClear = false; run(blur, from, to); renderer.autoClear = auto; },
    render() {
      const auto = renderer.autoClear; renderer.autoClear = false;
      if (this.bloom) {
        run(bright, scene, mips[0]);
        for (let i = 1; i < STEPS; i++) run(down, mips[i - 1], mips[i]);
        for (let i = STEPS - 1; i > 0; i--) { up.uniforms.k.value = .9; run(up, mips[i], mips[i - 1]); }
      }
      last.uniforms.glow.value = this.bloom ? mips[0].texture : null; last.uniforms.k.value = this.bloom ? .28 : 0;
      run(last, scene, null); renderer.autoClear = auto;
    },
    free, dispose() { free(); quad.dispose(); for (const m of [bright, down, up, blur, last]) m.dispose(); }
  };
}
