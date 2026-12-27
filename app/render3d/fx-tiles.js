// What battle does to the eighteen tiles: warned, struck, cracked, broken, mended. One draw call over the arena's own tiles.
const DEEP = .7;

// The crack pattern, drawn once: r = distance to the nearest crack, g = which shard, b = how early it opens.
function pattern(THREE) {
  const N = 256, CELLS = 5, data = new Uint8Array(N * N * 4), pts = [];
  let s = 7; const rand = () => (s = s * 16807 % 2147483647) / 2147483647;
  for (let y = 0; y < CELLS; y++) for (let x = 0; x < CELLS; x++) pts.push([(x + .12 + rand() * .76) / CELLS, (y + .12 + rand() * .76) / CELLS, rand()]);
  const bump = (x, y) => Math.sin(x * 31 + Math.sin(y * 23) * 2) * .009 + Math.sin(y * 57 + x * 12) * .005;
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
    const x = i / N, y = j / N, u = x + bump(x, y), v = y + bump(y + 3, x);
    let a = 9, b = 9, id = 0, pa = pts[0], pb = pts[0];
    for (const p of pts) { const d = Math.hypot(p[0] - u, p[1] - v); if (d < a) { b = a; pb = pa; a = d; pa = p; id = p[2]; } else if (d < b) { b = d; pb = p; } }
    // true distance to the border between the two nearest shards
    const mx = (pa[0] + pb[0]) / 2 - u, my = (pa[1] + pb[1]) / 2 - v, nx = pb[0] - pa[0], ny = pb[1] - pa[1], edge = Math.abs(mx * nx + my * ny) / (Math.hypot(nx, ny) || 1);
    const o = (j * N + i) * 4; data[o] = Math.min(255, edge * 2550); data[o + 1] = id * 255; data[o + 2] = Math.hypot(pa[0] - .5, pa[1] - .5) * 255; data[o + 3] = 255;
  }
  const t = new THREE.DataTexture(data, N, N); t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.generateMipmaps = true; t.anisotropy = 4; t.needsUpdate = true;
  return t;
}

export function createTiles(world, now) {
  const { THREE } = world, geometry = new THREE.InstancedBufferGeometry(), W = world.tileW, D = world.tileD;
  geometry.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, 0, -1, 1, 0, -1, 1, 0, 1, -1, 0, 1]), 3)); geometry.setIndex([0, 2, 1, 0, 3, 2]);
  const make = size => new THREE.InstancedBufferAttribute(new Float32Array(18 * size), size), at = make(4), a = make(4), b = make(4);
  a.setUsage(THREE.DynamicDrawUsage); b.setUsage(THREE.DynamicDrawUsage);
  geometry.setAttribute('at', at); geometry.setAttribute('a', a); geometry.setAttribute('b', b); geometry.instanceCount = 18;
  for (let l = 0; l < 3; l++) for (let r = 0; r < 6; r++) { const p = world.at(l, r); at.setXYZW(l * 6 + r, p.x, p.z, (l * 7 + r * 5) % 4, l * 6 + r); }
  // a: cracked 0-1, heat 0-1, broken 0-1, mending 0-1.  b: warning 0-1 (0 none), flash 0-1, edge glow, closed (above 0 burning, below 0 jammed)
  const material = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, toneMapped: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1,
    uniforms: { now, map: { value: pattern(THREE) }, half_: { value: new THREE.Vector2(W * .468, D * .465) }, calm: { value: world.calm ? 1 : 0 } },
    vertexShader: `uniform vec2 half_; attribute vec4 at, a, b; varying vec2 q; varying vec3 ray; varying vec4 A, B; varying vec2 S;
      void main() { q = position.xz; A = a; B = b; S = at.zw; vec3 p = vec3(at.x + q.x * half_.x, .012, at.y + q.y * half_.y); ray = p - cameraPosition;
        if (a.x + a.z + b.x + b.y + abs(b.w) <= 0.) { gl_Position = vec4(2., 2., 2., 1.); return; } gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.); }`,
    fragmentShader: `uniform float now, calm; uniform vec2 half_; uniform sampler2D map; varying vec2 q; varying vec3 ray; varying vec4 A, B; varying vec2 S;
      float seg(vec2 p, vec2 a, vec2 b) { vec2 d = b - a; return length(p - a - d * clamp(dot(p - a, d) / dot(d, d), 0., 1.)); }
      void main() {
        vec2 uv = q; if (S.x == 1.) uv = vec2(-q.y, q.x); else if (S.x == 2.) uv = -q; else if (S.x == 3.) uv = vec2(q.y, -q.x);
        vec4 m = texture2D(map, uv * .5 + .5); vec2 pos = q * half_; float r = length(q), box_ = max(abs(q.x), abs(q.y));
        vec3 light = vec3(0.); float cover = 0.;
        // ---------- cracks: dark scorched splits with fire in them, widest in the middle
        if (A.x > 0.) {
          float reach = A.x * 1.75, open = smoothstep(reach, reach - .5, r), w = mix(.034, .008, clamp(r, 0., 1.)) * open * (.55 + .9 * m.g), e = m.r * .1;
          float dry = smoothstep(-.75, .1, sin(uv.x * 9. + S.x * 2.) * sin(uv.y * 8. + 1.) + .9 - r * 1.15); // some branches die out towards the edge
          float line = smoothstep(w, w * .35, e) * step(.02, open) * dry, halo = exp(-e * 70.) * open * dry * (1.1 - r * .7);
          float flow = .75 + .25 * sin(now * 3. + r * 7. + m.g * 20.) * (1. - calm);
          vec3 ember = mix(vec3(1., .13, .012), vec3(1., .3, .03), A.y);
          float heat = .5 + A.y * .9;
          light += ember * (line * 1.7 + halo * (.1 + .24 * A.y)) * heat * flow + vec3(1., .6, .2) * line * A.y * .7;
          cover = max(cover, open * (.5 + .3 * step(.5, m.g)) + line * .2);
        }
        // ---------- broken: shards drop out one by one, then a pit with lit walls
        if (A.z > 0.) {
          float gone = step(m.b * 1.35 + m.g * .12, A.z * 1.05) * step(box_, .9 + .07 * sin(m.g * 40.)), rim = smoothstep(.012, .0, m.r * .1), lip = exp(-abs(box_ - .9) * 24.);
          vec3 d = normalize(ray); vec2 wall = (sign(d.xz) * half_ - pos) / d.xz; float t = min(wall.x, wall.y), floor_ = ${DEEP.toFixed(2)} / -d.y;
          vec3 pit = vec3(.0015, .002, .004);
          if (t < floor_) { float y = 1. + d.y * t / ${DEEP.toFixed(2)}; vec2 along = pos + d.xz * t; float s = wall.x < wall.y ? along.y : along.x;
            pit += vec3(.05, .03, .035) * y * y * (.7 + .3 * sin(s * 40.)) + vec3(1., .26, .04) * pow(max(y, 0.), 22.) * (.12 + A.y * .7); }
          else pit += vec3(.02, .003, .001) * (.5 + .5 * sin(now * 1.7 + S.y)) * (1. - r);
          vec3 hot = mix(vec3(1., .32, .06), vec3(.25, .85, 1.), A.w);
          float left = 1. - gone, falling = 1. - smoothstep(.75, 1., A.z); vec3 edge = hot * (rim * left * (A.y * 1.6 + .4) * falling + lip * (.35 + A.y * 1.1 + A.w * 1.6));
          light = mix(light * left * falling, pit, gone) + edge * step(.02, A.z) * step(box_, .97); cover = max(cover * left * falling, gone);
        }
        // ---------- closed for a moment: charred and burning, or dead with a current running over it
        if (B.w > 0.) { float n = sin(pos.x * 19. + sin(pos.y * 23. - now * 2.) * 2.) * sin(pos.y * 17. + now * 1.6); light = light * .3 + vec3(1., .2, .02) * (smoothstep(.35, .95, n) * .7 + .16 + smoothstep(.07, .0, abs(box_ - .92)) * 1.3) * B.w; cover = max(cover, .85 * B.w); }
        else if (B.w < 0.) { float on = -B.w, jump = calm > .5 ? 0. : floor(now * 13.), arc = abs(sin(pos.x * 8. + sin(pos.y * 9. + jump * 2.3) * 1.9 + jump + S.y)), arc2 = abs(sin(pos.y * 10. + sin(pos.x * 7. + jump * 1.7) * 2.2 + S.y));
          float bars = step(.5, fract((q.x - q.y) * 2.5)) * step(abs(box_ - .86), .09); light = light * .25 + vec3(1., .74, .1) * (smoothstep(.12, .0, arc) * .9 + smoothstep(.07, .0, arc2) * .6 + bars * .9) * on; cover = max(cover, .86 * on); }
        // ---------- warning: hatching that fills from the middle, a frame, and a sign; brighter as the blow nears
        if (B.x > 0.) {
          float near = B.x, pulse = calm > .5 ? .8 : .72 + .28 * sin(now * mix(7., 26., near * near)), hatch = smoothstep(.42, .5, abs(fract((pos.x + pos.y) * 4.2 - now * .5 * (1. - calm)) - .5) + .14);
          float fill = smoothstep(near * 1.12 + .02, near * 1.12 - .06, box_), frame_ = smoothstep(.05, .0, abs(box_ - .93));
          vec3 red = vec3(1., .05, .06);
          vec2 p = q * vec2(half_.x / half_.y, 1.) * 1.05; float tri = min(seg(p, vec2(0., -.5), vec2(.52, .4)), min(seg(p, vec2(0., -.5), vec2(-.52, .4)), seg(p, vec2(-.52, .4), vec2(.52, .4))));
          float sign_ = smoothstep(.06, .03, tri) + smoothstep(.055, .03, seg(p, vec2(0., -.16), vec2(0., .1))) + smoothstep(.06, .03, length(p - vec2(0., .26)));
          float inside = step(p.y, .4) * step(abs(p.x) * .9 / .52 - .5, p.y);
          light += red * (.1 + hatch * (.16 + .55 * fill) * (1. - inside * .7) + fill * .1) * pulse + red * frame_ * (1.1 + near * 1.6) * pulse + vec3(1., .3, .22) * min(1., sign_) * (1. + near * 1.4) * pulse;
          cover = max(cover, .35);
        }
        light += mix(vec3(1., .12, .05), vec3(1., .85, .7), B.y) * B.y * B.y * 2.4 * (1. - A.z);
        light += vec3(1., .2, .05) * B.z * exp(-abs(box_ - .95) * 22.);
        gl_FragColor = vec4(light, cover);
      }` });
  const mesh = new THREE.Mesh(geometry, material); mesh.frustumCulled = false; mesh.renderOrder = 4; world.scene.add(mesh);
  const crack = new Float32Array(18), heat = new Float32Array(18), broken = new Float32Array(18), flash = new Float32Array(18), warned = new Float32Array(18), ember = new Float32Array(18), off = new Float32Array(18);
  return {
    mesh,
    crack(i) { crack[i] = Math.max(crack[i], .25); heat[i] = 1; },
    flash(i, k = 1) { flash[i] = Math.max(flash[i], k); ember[i] = 1; },
    clear() { for (const x of [crack, heat, broken, flash, warned, ember, off]) x.fill(0); },
    update(B, dt) {
      warned.fill(0);
      for (const t of B.tel) for (const [c, r] of t.cells) warned[c * 6 + r] = Math.max(warned[c * 6 + r], .08 + .92 * (1 - Math.max(0, t.t) / (t.m || 1)));
      for (let i = 0; i < 18; i++) {
        const s = B.tiles?.[i] || 0, hole = s > 0 && s < .55 ? s / .55 : +(s > 0);
        crack[i] = s < 0 ? Math.min(-s < .8 ? -s / .8 : 1, crack[i] + dt * 7) : s > 0 ? 1 : Math.max(0, crack[i] - dt * 4);
        broken[i] += Math.max(-dt * 2.4, Math.min(dt * 2.4, hole - broken[i])); // about ten frames to fall in
        heat[i] = Math.max(s < 0 ? .3 : 0, heat[i] - dt * .55); flash[i] = Math.max(0, flash[i] - dt * 9); ember[i] = Math.max(0, ember[i] - dt * 1.3);
        const shut = B.off?.[i] || 0, to = Math.sign(shut) * Math.min(1, Math.abs(shut) * 3); off[i] = off[i] * to < 0 ? to : off[i] + Math.max(-dt * 6, Math.min(dt * 6, to - off[i]));
        const mending = s > 0 && s < .55 || (s == 0 && broken[i] > 0) ? 1 : 0;
        a.setXYZW(i, crack[i] * (1 - mending), heat[i], broken[i], mending); b.setXYZW(i, warned[i], world.calm ? flash[i] * .4 : flash[i], ember[i], off[i]);
      }
      a.needsUpdate = b.needsUpdate = true;
    }
  };
}
