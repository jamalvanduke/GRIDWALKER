// The three pools every battle effect is made from. Each is one draw call, and the graphics chip works out
// the motion from the moment something was thrown, so a frame costs nothing unless something new appears.
//   sparks:  points and streaks that fly and fall, always facing the camera
//   decals:  flat light with a direction: floor glow, rings, trails, beams, slashes, bolts
//   numbers: damage digits
const SPARKS = 900, DECALS = 150, HELD = 84, DIGITS = 48;

export const SHAPE = { glow: 0, ring: 1, slash: 2, beam: 3, trail: 4, bolt: 5, hex: 6, star: 7, wave: 8, aim: 9, spike: 10, floor: 11, clock: 12, fire: 13 };
export const DOT = { spark: 0, glow: 1, star: 2, cube: 3, smoke: 4 };

function pool(world, count, sizes, vertexShader, fragmentShader, uniforms, extra) {
  const { THREE } = world, geometry = new THREE.InstancedBufferGeometry();
  geometry.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0]), 3));
  geometry.setIndex([0, 1, 2, 0, 2, 3]);
  const a = {};
  for (const [name, size] of Object.entries(sizes)) { a[name] = new THREE.InstancedBufferAttribute(new Float32Array(count * size), size).setUsage(THREE.DynamicDrawUsage); geometry.setAttribute(name, a[name]); }
  geometry.instanceCount = count;
  const material = new THREE.ShaderMaterial({ vertexShader, fragmentShader, uniforms, transparent: true, depthWrite: false, side: THREE.DoubleSide, toneMapped: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor, ...extra });
  const mesh = new THREE.Mesh(geometry, material);
  mesh.frustumCulled = false; mesh.renderOrder = 20; world.scene.add(mesh);
  if (world.MIRROR !== undefined) mesh.layers.enable(world.MIRROR);
  let low = count, high = -1;
  return {
    a, mesh,
    put(name, i, ...v) { const size = sizes[name], to = a[name].array; for (let n = 0; n < size; n++) to[i * size + n] = v[n]; low = Math.min(low, i); high = Math.max(high, i); },
    flush() { if (high < low) return; for (const n in a) { a[n].clearUpdateRanges(); a[n].addUpdateRange(low * sizes[n], (high - low + 1) * sizes[n]); a[n].needsUpdate = true; } low = count; high = -1; },
    clear() { for (const n in a) { a[n].array.fill(0); a[n].clearUpdateRanges(); a[n].needsUpdate = true; } low = count; high = -1; }
  };
}

export function createPools(world) {
  const { THREE } = world, now = { value: 1 }, hues = new Map(), rnd = n => (Math.random() - .5) * 2 * n;

  const paint = hue => { let c = hues.get(hue); if (!c) hues.set(hue, c = new THREE.Color(hue)); return c; }; // reading a colour name is slow
  // ---------- Sparks. a: birth, life, size, shape. b: gravity, drag, stretch, heat
  const sparks = pool(world, SPARKS, { p0: 3, v0: 3, col: 3, a: 4, b: 4 }, `
    uniform float now; attribute vec3 p0, v0, col; attribute vec4 a, b; varying vec2 q; varying vec3 c; varying float k, shape, hot;
    void main() {
      float t = now - a.x; k = t / max(a.y, .001); q = position.xy; c = col; shape = a.w; hot = b.w;
      if (t < 0. || k >= 1. || a.y <= 0.) { gl_Position = vec4(2., 2., 2., 1.); return; }
      float drag = max(b.y, .01), gone = exp(-drag * t);
      vec3 p = p0 + v0 * (1. - gone) / drag - vec3(0., .5 * b.x * t * t, 0.), v = v0 * gone - vec3(0., b.x * t, 0.);
      if (p.y < .025) { p.y = .025; v.y = 0.; v *= .4; }
      vec4 e = viewMatrix * vec4(p, 1.); vec3 ve = (viewMatrix * vec4(v, 0.)).xyz;
      float size = a.z * (shape == 4. ? .5 + k : shape == 1. ? 1. + k * .4 : 1. - k * k * .8), len = length(ve.xy) * b.z;
      vec2 along = len > .001 ? normalize(ve.xy) : vec2(1., 0.), side = vec2(-along.y, along.x);
      if (shape == 3.) { float r = p0.x * 7. + t * 5.; along = vec2(cos(r), sin(r)); side = vec2(-along.y, along.x); len = 0.; }
      e.xy += along * position.x * (size + len) - along * len + side * position.y * size;
      gl_Position = projectionMatrix * e;
    }`, `
    varying vec2 q; varying vec3 c; varying float k, shape, hot;
    void main() {
      float d = length(q), fade = 1. - k, i;
      if (shape < .5) i = pow(max(0., 1. - d), 1.6) * (.35 + .65 * smoothstep(-1., .9, q.x)) * 1.6;
      else if (shape < 1.5) i = pow(max(0., 1. - d), 2.) * fade;
      else if (shape < 2.5) { vec2 z = abs(q); i = max(0., 1. - d) * (.05 / (z.x * z.y * 9. + .03)) * .6; }
      else if (shape < 3.5) i = step(max(abs(q.x), abs(q.y)), .72) * (.6 + .4 * step(.45, max(abs(q.x), abs(q.y))));
      else { gl_FragColor = vec4(c * max(0., 1. - d) * fade * k * 1.2, 0.); return; }
      i *= smoothstep(0., .35, fade);
      gl_FragColor = vec4(mix(c, vec3(1., .96, .9), clamp(i * hot * fade, 0., .85)) * i * (1. + hot * fade), 0.);
    }`, { now });
  let nextSpark = 0;
  /** opts: v (Vector3), life, size, shape, g gravity, drag, stretch, hot, delay */
  function spark(x, y, z, vx, vy, vz, hue, o) {
    const i = nextSpark; nextSpark = (nextSpark + 1) % SPARKS;
    const color = paint(hue), gain = o.gain ?? 1;
    sparks.put('p0', i, x, y, z); sparks.put('v0', i, vx, vy, vz); sparks.put('col', i, color.r * gain, color.g * gain, color.b * gain);
    sparks.put('a', i, now.value + (o.delay || 0), o.life ?? .5, o.size ?? .03, o.shape ?? 0); sparks.put('b', i, o.g ?? 0, o.drag ?? 2, o.stretch ?? .04, o.hot ?? .55);
  }
  /** n sparks thrown out of a point. dir leans them one way; up lifts them. */
  function burst(p, n, hue, o = {}) {
    const speed = o.speed ?? 4;
    for (let i = 0; i < n; i++) {
      const a = Math.random() * Math.PI * 2, z = rnd(1), r = Math.sqrt(1 - z * z), s = speed * (.25 + Math.random() * .75);
      spark(p.x + rnd(o.spread || 0), Math.max(.03, p.y + rnd(o.spread || 0)), p.z + rnd(o.spread || 0), Math.cos(a) * r * s + (o.dx || 0) * speed * Math.random(), Math.abs(z) * s * (o.up ?? 1) + (o.lift || 0) * Math.random(), Math.sin(a) * r * s * .8, Array.isArray(hue) ? hue[i % hue.length] : hue,
        { life: (o.life ?? .6) * (.5 + Math.random() * .7), size: (o.size ?? .03) * (.6 + Math.random() * .8), shape: o.shape, g: o.g ?? 7, drag: o.drag ?? 2.2, stretch: o.stretch ?? .045, hot: o.hot ?? .55, delay: (o.delay || 0) + Math.random() * (o.over || 0), gain: o.gain });
    }
  }

  // ---------- Decals. a: birth, life (or 0 for held), shape, seed. b: scale at start and end, ease, strength
  const holes = { value: new Float32Array(18) }; // how far each tile is broken, 0 to 1
  const decals = pool(world, DECALS + HELD, { p0: 3, right: 3, up: 3, vel: 3, col: 3, a: 4, b: 4 }, `
    uniform float now; attribute vec3 p0, right, up, vel, col; attribute vec4 a, b; varying vec3 at_; varying vec2 q_; varying vec3 c; varying float k, shape, seed, gain, ratio, age;
    void main() {
      float t = now - a.x; q_ = position.xy; c = col; shape = a.z; seed = a.w; gain = b.w;
      bool held = a.y < 0.; age = held ? .09 : t; k = held ? b.z : t / max(a.y, .001);
      if (gain <= 0. || (!held && (t < 0. || k >= 1.))) { gl_Position = vec4(2., 2., 2., 1.); return; }
      float grow = held ? 1. : mix(b.x, b.y, 1. - pow(1. - k, b.z));
      ratio = length(right) / max(length(up), .001);
      at_ = p0 + vel * (held ? 0. : t) + (right * position.x + up * position.y) * grow; gl_Position = projectionMatrix * viewMatrix * vec4(at_, 1.);
    }`, `
    uniform float now, calm, holes[18]; varying vec3 at_; varying vec2 q_; varying vec3 c; varying float k, shape, seed, gain, ratio, age;
    float hash(vec2 p) { return fract(sin(dot(p, vec2(41.3, 289.1))) * 43758.5); }
    float noise(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(hash(i), hash(i + vec2(1., 0.)), f.x), mix(hash(i + vec2(0., 1.)), hash(i + 1.), f.x), f.y); }
    void main() {
      vec2 q = clamp(q_, -1., 1.); // smoothed edges can overshoot, and pow() of a negative is a black hole in the glow
      float d = length(q), out_ = 1. - k, i = 0., core = 0.;
      if (shape < .5) { i = pow(max(0., 1. - d), 2.2) * out_; core = pow(max(0., 1. - d * 2.2), 2.); }
      else if (shape < 1.5) { // ring: a thin hot edge with a soft wake inside it
        float w = .05 + .1 * k, e = d - (.96 - w); i = (exp(-e * e / (w * w * .25)) + .28 * smoothstep(.2, .9, d) * step(d, .95)) * out_ * step(d, 1.); core = exp(-e * e / (w * w * .04)) * .22 * out_; }
      else if (shape < 2.5) { // slash: a crescent drawn from one end to the other, then thinning
        float an = atan(q.y, q.x) / 3.1416, head = mix(-.75, 1.1, min(1., k * 2.6)), along = smoothstep(head - 1.1, head, an) * step(an, head);
        float taper = pow(max(0., 1. - an * an * 3.4), 1.4), rimmed = .97 - d + .035 * noise(vec2(an * 9., seed)), thick = .8 * taper * (1. - k * .55), e = rimmed / max(.02, thick); // e: 0 on the cutting edge, 1 at the inside
        float body = smoothstep(0., .05, rimmed) * pow(clamp(1. - e, 0., 1.), 1.15) * smoothstep(0., .15, taper);
        float streak = .15 + 1.5 * pow(noise(vec2(d * 34. + seed, an * 2.2)), 1.6);
        i = body * along * streak * smoothstep(1., .5, k) * 2.; core = step(0., rimmed) * exp(-rimmed * rimmed * 900.) * along * taper * out_ * .8 + body * body * along * .25 * out_; }
      else if (shape < 3.5) { // beam along x: white core, coloured sheath, energy running down it
        float y = abs(q.y), run = noise(vec2(q.x * ratio * 1.3 - now * 26., q.y * 3. + seed)), open = smoothstep(0., .1, k) * smoothstep(1., .5, k), reach = smoothstep(k * 9. - .05, k * 9. - .5, q.x * .5 + .5 - .001);
        float strand = noise(vec2(q.x * ratio * .55 - now * 17., q.y * 11. + seed)), x = q.x * .5 + .5;
        float w = mix(.08, .6, open) * (.8 + .35 * run) * smoothstep(-.02, .1, x) * (1. - .35 * x); // a narrow mouth, a swell, a long taper
        i = (exp(-y * y / (w * w + .001) * 3.) * (.18 + 1.15 * strand * strand + .3 * run) + .07 * (1. - y)) * open * reach * (1. - pow(y, 6.)) * 1.15; core = exp(-y * y / (w * w * (.02 + .05 * strand) + .0004)) * open * reach; float end = smoothstep(1., .72 + .2 * run, x); i *= end; core *= end; }
      else if (shape < 4.5) { // trail: +x is the head
        float x = q.x * .5 + .5, w = .1 + .75 * x * x, y = abs(q.y) / w, tip = smoothstep(1., .93, x);
        float wisp = .55 + .9 * noise(vec2(x * ratio * 2.2 - now * 14., q.y * 5. + seed));
        i = exp(-y * y * 3.2) * pow(x, 1.7) * tip * (wisp + x) * 1.1; core = exp(-y * y * 16.) * pow(x, 4.) * tip; }
      else if (shape < 5.5) { // bolt: a jagged arc that jumps to a new path several times a second
        float jump = calm > .5 ? 0. : floor(now * 24.), path = 0.; for (float n = 1.; n < 4.; n++) path += (noise(vec2(q.x * ratio * n * .9 + seed + jump * 3.7, n * 7.)) - .5) / n;
        path *= smoothstep(1., .7, abs(q.x)) * 1.15; float y = abs(q.y - path), y2 = abs(q.y + path * .8 + .1 * sin(q.x * 9. + jump));
        i = (max(0., .055 / (y + .035) - .1) + max(0., .014 / (y2 + .03) - .03) * step(.4, hash(vec2(jump, seed)))) * smoothstep(1., .5, abs(q.y)) * smoothstep(1., .3, k) * smoothstep(1., .82, abs(q.x)) * .85; core = smoothstep(.06, .0, y) * smoothstep(1., .85, abs(q.x)); }
      else if (shape < 6.5) { // hex: a shield
        vec2 p = q * vec2(3.2, 3.2 / max(.3, ratio)); vec2 s = vec2(1., 1.732), h1 = mod(p, s) - s * .5, h2 = mod(p + s * .5, s) - s * .5; vec2 h = dot(h1, h1) < dot(h2, h2) ? h1 : h2; h = abs(h);
        float e = max(h.x, dot(h, vec2(.5, .866))), box_ = max(abs(q.x), abs(q.y));
        i = (smoothstep(.36, .5, e) * .9 + .16 + .4 * smoothstep(.12, .0, abs(fract(q.y * .5 - now * .45) - .5))) * smoothstep(1., .9, box_) + smoothstep(.1, .0, abs(box_ - .93)) * 1.2; core = smoothstep(.04, 0., abs(box_ - .93)); i *= smoothstep(0., .1, k) * smoothstep(1., .75, k); }
      else if (shape < 7.5) { // star: the flash at a contact, uneven rays from a white middle
        float an = atan(q.y, q.x), ray = pow(noise(vec2(an * 5.1 + seed, seed)), 3.) * 1.7 + pow(abs(cos(an * 2. + seed)), 26.) * .8;
        i = (pow(max(0., 1. - d), 3.5) * .8 + ray * pow(max(0., 1. - d), 1.3) * 1.25) * out_ * 1.3; core = pow(max(0., 1. - d * 2.3), 1.8) * out_; }
      else if (shape < 8.5) { // wave: a crest running along the floor, +x is the front
        float x = q.x * .5 + .5, crest = .82 - q.y * q.y * .35, e = x - crest, tear = noise(vec2(q.y * 7. + seed, x * 9. - now * 12.));
        i = (e > 0. ? exp(-e * e * 700.) : exp(e * 4.2) * (.25 + tear)) * smoothstep(1., .6, abs(q.y)) * smoothstep(1., .5, k) * 1.4; core = exp(-e * e * 1600.) * smoothstep(1., .5, abs(q.y)); }
      else if (shape < 9.5) { // aim: marching chevrons down a lane
        float x = q.x * ratio * 2.2 - abs(q.y) * -1.1, m = fract(x * .8 - now * (calm > .5 ? .5 : 1.6)); i = smoothstep(.0, .12, m) * smoothstep(.42, .3, m) * smoothstep(.95, .8, abs(q.y)) * (.35 + .65 * k) + smoothstep(.06, 0., abs(abs(q.y) - .93)) * .8; i *= smoothstep(1., .9, abs(q.x)); }
      else if (shape < 10.5) { // spike: a blade of light standing up from its foot
        float y = q.y * .5 + .5, w = (1. - y) * .7 * smoothstep(-.02, .06, y), x = abs(q.x) / max(w, .01); i = exp(-x * x * 2.4) * (1.1 - y * .5) * smoothstep(1., .55, k) * step(.001, w) * (.7 + .6 * noise(vec2(q.x * 6., y * 6. - now * 9. + seed))); core = exp(-x * x * 14.) * (1. - y) * out_; }
      else if (shape > 12.5) { // fire: tongues that climb and break off; y runs from the foot to the tip
        float y = q.y * .5 + .5, n = noise(vec2(q.x * 2.6 + seed, y * 2.4 - now * 3.4)) * .65 + noise(vec2(q.x * 6. - seed, y * 5. - now * 6.)) * .35, body = (1. - abs(q.x)) * 1.5 * (1. - y * .55) - y * .95 + n * .95 - .42;
        i = smoothstep(0., .5, body) * smoothstep(0., .1, y) * 1.25; core = smoothstep(.55, 1.1, body) * .8; gl_FragColor = vec4((mix(c, vec3(1., .72, .2), smoothstep(.3, .9, body)) * i + vec3(1., .85, .55) * core) * gain * (calm > .5 ? .7 : 1.), 0.); return; }
      else if (shape > 11.5) { // clock face: k is how far the hand has gone round
        float an = atan(q.x, q.y) / 6.2832, turn_ = fract(an + 1.), tick = abs(fract(turn_ * 12. + .5) - .5) / 12. * 6.2832 * d, quarter = abs(fract(turn_ * 4. + .5) - .5) / 4. * 6.2832 * d;
        vec2 m = vec2(sin(k * 6.2832), cos(k * 6.2832)), hr = vec2(sin(k * .52 + 5.7), cos(k * .52 + 5.7));
        float hand = smoothstep(.028, .008, abs(q.x * m.y - q.y * m.x)) * step(0., dot(q, m)) * step(d, .74), hour = smoothstep(.04, .014, abs(q.x * hr.y - q.y * hr.x)) * step(0., dot(q, hr)) * step(d, .46);
        i = smoothstep(.03, .008, abs(d - .95)) + smoothstep(.014, .004, abs(d - .86)) * .7 + smoothstep(.022, .008, tick) * step(.76, d) * step(d, .86) + smoothstep(.04, .016, quarter) * step(.66, d) * step(d, .86) * 1.3 + step(turn_, k) * step(d, .84) * .2 + .05 * step(d, .95) + smoothstep(.07, .05, d);
        core = max(hand, hour) + smoothstep(.02, .0, abs(d - .95)) * .4; i *= step(d, 1.); }
      else { // floor: light spilled over nearby tiles, brightest where their faces are
        i = pow(max(0., 1. - d), 1.7) * out_ * .55; core = 0.; }
      float fresh = 1. - smoothstep(.075, .11, age);
      vec3 light = (c * i + mix(c, vec3(1.), .25 + .37 * fresh) * core * (.6 + .75 * fresh)) * gain;
      float peak = max(light.r, max(light.g, light.b));
      float cap = .85 + (calm > .5 ? 0. : fresh * 1.1); // the first frames of a blow may be white hot
      if (peak > cap) light *= (cap + (peak - cap) * .25) / peak; // too bright keeps its hue instead of going white
      if (at_.y < .07) { vec2 tile = floor(vec2(3. - at_.x / ${world.tileW.toFixed(4)}, at_.z / ${world.tileD.toFixed(4)} + 1.5)); if (tile.x >= 0. && tile.x < 6. && tile.y >= 0. && tile.y < 3.) light *= 1. - holes[int(tile.y * 6. + tile.x)]; } // nothing lies on a hole
      gl_FragColor = vec4(light, 0.);
    }`, { now, holes, calm: { value: world.calm ? 1 : 0 } }, { polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -2 });
  let nextDecal = 0, held = 0, wasHeld = 0;
  function write(i, p, right, up, hue, a0, a1, a2, a3, b0, b1, b2, b3, vel) {
    const color = paint(hue);
    decals.put('p0', i, p.x, p.y, p.z); decals.put('right', i, right[0], right[1], right[2]); decals.put('up', i, up[0], up[1], up[2]);
    decals.put('vel', i, vel?.[0] || 0, vel?.[1] || 0, vel?.[2] || 0); decals.put('col', i, color.r, color.g, color.b);
    decals.put('a', i, a0, a1, a2, a3); decals.put('b', i, b0, b1, b2, b3);
  }
  /** A flat light. right and up are its half sizes as [x, y, z]. o: life, from, to, ease, gain, delay, vel */
  function decal(shape, p, right, up, hue, o = {}) {
    write(HELD + nextDecal, p, right, up, hue, now.value + (o.delay || 0), o.life ?? .4, shape, Math.random() * 40, o.from ?? 1, o.to ?? 1, o.ease ?? 2.5, o.gain ?? 1, o.vel);
    nextDecal = (nextDecal + 1) % DECALS;
  }
  /** The same, for one frame only: call it every frame. k is how far along it looks (0-1). */
  function hold(shape, p, right, up, hue, k = .3, gain = 1, seed = 1) { if (held < HELD) write(held++, p, right, up, hue, 0, -1, shape, seed, 1, 1, k, gain); }

  // ---------- Damage numbers: they pop, hang beside whoever was hit, and fade
  const GLYPHS = '0123456789+!', face = document.createElement('canvas'), g = face.getContext('2d');
  face.width = 512; face.height = 192; g.font = 'italic 900 84px "Arial Black", Impact, system-ui, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round';
  [...GLYPHS].forEach((s, i) => { const x = (i % 6 + .5) * 85.33, y = (Math.floor(i / 6) + .5) * 96; g.lineWidth = 15; g.strokeStyle = '#000'; g.strokeText(s, x, y, 70); g.fillStyle = '#fff'; g.fillText(s, x, y, 70); });
  const map = new THREE.CanvasTexture(face); map.colorSpace = THREE.NoColorSpace;
  const digits = pool(world, DIGITS, { p0: 3, col: 3, a: 4, b: 2 }, `
    uniform float now; attribute vec3 p0, col; attribute vec4 a; attribute vec2 b; varying vec2 at; varying vec3 c; varying float k;
    void main() {
      float t = now - a.x; k = t / .85; c = col;
      if (t < 0. || k >= 1. || b.x <= 0.) { gl_Position = vec4(2., 2., 2., 1.); return; }
      float pop = b.x * (1. + .9 * exp(-t * 16.) - .18 * exp(-pow((t - .16) * 14., 2.)));
      vec4 e = viewMatrix * vec4(p0, 1.); e.xy += vec2(a.w * pop, .34 * (1. - exp(-t * 5.))) + position.xy * vec2(.44, .5) * pop; e.z += .6;
      gl_Position = projectionMatrix * e; at = vec2((mod(a.z, 6.) + .5 + position.x * .5) / 6., 1. - (floor(a.z / 6.) + .5 - position.y * .5) / 2.);
    }`, `
    uniform sampler2D map; varying vec2 at; varying vec3 c; varying float k;
    void main() { vec4 t = texture2D(map, at); float a = t.a * smoothstep(1., .7, k); gl_FragColor = vec4(c * t.r * (1. + .7 * exp(-k * 9.)) * a, a * .95); }`,
    { now, map: { value: map } }, { blendDst: THREE.OneMinusSrcAlphaFactor, depthTest: false });
  digits.mesh.renderOrder = 40; digits.mesh.layers.set(0);
  let nextDigit = 0;
  function number(x, y, z, text, hue, size) {
    text = String(text); const color = paint(hue);
    for (let n = 0; n < text.length; n++) {
      const i = nextDigit, s = GLYPHS.indexOf(text[n]); nextDigit = (nextDigit + 1) % DIGITS; if (s < 0) continue;
      digits.put('p0', i, x, y, z); digits.put('col', i, color.r, color.g, color.b); digits.put('a', i, now.value, 0, s, (n - (text.length - 1) / 2) * .6); digits.put('b', i, size, 0);
    }
  }
  return {
    now, holes, spark, burst, decal, hold, number, rnd,
    /** Call at the start of a frame, before anything is held, and flush() at the end. */
    begin(dt) { now.value += dt; held = 0; },
    flush() { for (let i = held; i < wasHeld; i++) decals.put('b', i, 0, 0, 0, 0); wasHeld = held; sparks.flush(); decals.flush(); digits.flush(); },
    clear() { sparks.clear(); decals.clear(); digits.clear(); now.value = 1; wasHeld = 0; }
  };
}
