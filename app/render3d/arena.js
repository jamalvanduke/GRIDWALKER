// The room: a wet cracked floor with the eighteen tiles drawn into it, a ring of monitors, and the city beyond.
// Everything that never moves is merged, so the whole room costs about eight draw calls.
import { mergeGeometries } from '../vendor/three/BufferGeometryUtils.js';

const some = (a, b = 0) => { let n = Math.imul(a * 374761 + b * 668265 + 7, 1274126177); n ^= n >>> 15; n = Math.imul(n, -2048144777); return ((n ^ (n >>> 13)) >>> 0) / 4294967296; };
// Each kind of place tints the same room: screens, city, bulbs, and the light in the air.
const MOOD = {
  street: { code: '#5fe0b4', sky: '#141a34', glow: '#3a2450', bulb: '#ffb35c', air: '#0b1018' },
  park: { code: '#7ee07a', sky: '#0f2226', glow: '#1f4030', bulb: '#ffd07a', air: '#0a120f' },
  water: { code: '#5cc4f0', sky: '#0e2240', glow: '#17456a', bulb: '#ffdca8', air: '#08111b' },
  crossing: { code: '#8fa8ff', sky: '#1a1840', glow: '#51275c', bulb: '#ff9c78', air: '#0d0e1a' },
  depot: { code: '#c79aff', sky: '#22163a', glow: '#5a3020', bulb: '#ff9a4a', air: '#110d16' }
};
const canvas = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return [c, c.getContext('2d')]; };

// ---------- The floor's surface: slabs, cracks and puddles that repeat every 5 m.
// Red and green hold the slope, blue the depth of a crack, alpha how wet it is.
function surface(THREE) {
  const N = 512, high = new Float32Array(N * N), wet = new Float32Array(N * N), deep = new Float32Array(N * N);
  const noise = (x, y, cells, seed) => { // repeats after `cells`
    const xi = Math.floor(x), yi = Math.floor(y), u = x - xi, v = y - yi, s = u * u * (3 - 2 * u), t = v * v * (3 - 2 * v), g = (a, b) => some(((a % cells) + cells) % cells + seed * 57, ((b % cells) + cells) % cells);
    return (g(xi, yi) * (1 - s) + g(xi + 1, yi) * s) * (1 - t) + (g(xi, yi + 1) * (1 - s) + g(xi + 1, yi + 1) * s) * t;
  };
  const C = 5; // crack cells
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    const u = x / N, v = y / N, i = y * N + x;
    const bend = (noise(u * 24, v * 24, 24, 3) - .5) * .28 + (noise(u * 64, v * 64, 64, 4) - .5) * .1;
    const px = u * C + bend, py = v * C - bend, cx = Math.floor(px), cy = Math.floor(py);
    let a = 9, b = 9, ax = 0, ay = 0;
    for (let j = -1; j < 2; j++) for (let k = -1; k < 2; k++) {
      const gx = ((cx + k) % C + C) % C, gy = ((cy + j) % C + C) % C, qx = cx + k + some(gx, gy + 40), qy = cy + j + some(gx + 40, gy), d = (qx - px) ** 2 + (qy - py) ** 2;
      if (d < a) { b = a; a = d; ax = gx; ay = gy; } else if (d < b) b = d;
    }
    const gap = Math.sqrt(b) - Math.sqrt(a), crack = Math.max(0, 1 - gap / (.016 + noise(u * 12, v * 12, 12, 9) * .05)) * (noise(u * 5, v * 5, 5, 6) > .36 ? 1 : .15);
    const jx = Math.abs(((u * 4) % 1) - .5), jy = Math.abs(((v * 4 + (Math.floor(u * 4) % 2) * .5) % 1) - .5), joint = Math.max(0, (Math.max(jx, jy) - .486) / .014);
    const slab = some(Math.floor(u * 4) + 90, Math.floor(v * 4 + (Math.floor(u * 4) % 2) * .5) % 4);
    deep[i] = Math.min(1, crack + joint * .8);
    high[i] = noise(u * 120, v * 120, 120, 1) * .16 + noise(u * 34, v * 34, 34, 2) * .3 + slab * .25 + some(ax, ay) * .3 - deep[i] * 1.6;
    const pool = noise(u * 3, v * 3, 3, 7) * .65 + noise(u * 9, v * 9, 9, 8) * .35;
    wet[i] = Math.max(0, Math.min(1, (pool - .34) * 3.4)) * (1 - deep[i] * .4);
  }
  const out = new Uint8Array(N * N * 4), H = (x, y) => high[((y + N) % N) * N + (x + N) % N];
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    const i = y * N + x;
    out[i * 4] = Math.max(0, Math.min(255, 127.5 + (H(x - 1, y) - H(x + 1, y)) * 150)); out[i * 4 + 1] = Math.max(0, Math.min(255, 127.5 + (H(x, y - 1) - H(x, y + 1)) * 150));
    out[i * 4 + 2] = deep[i] * 255; out[i * 4 + 3] = wet[i] * 255;
  }
  const t = new THREE.DataTexture(out, N, N, THREE.RGBAFormat);
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 4; t.needsUpdate = true;
  return t;
}

// ---------- What the screens show: eight pages, one drawn shape each. All of it is about this game.
const LINES = ['fn step(grid, input) {', '  for tile in grid.rows {', '    if tile.cracked {', '      tile.hold -= dt', '      tile.mend(0.25)', '    }', '  }', '  ram.fill(0.75 * dt)', '  return events', '}', '', '// three lanes, six deep', 'let you = spawn("digitar")', 'let foe = scan(zone)', 'while foe.hp > 0 {', '  you.dodge(foe.warning)', '  you.run(script.lamp)', '  if foe.dazed {', '    debug(foe) // gently', '  }', '}', '', 'on capture(hexling) {', '  bits += hexling.bits * 2', '  toolkit.add(hexling)', '  log("signal clean")', '}', '', 'class RamBar {', '  max = 6', '  full() { spark() }', '}'];
function pages() {
  const [c, g] = canvas(1024, 512);
  g.fillStyle = '#000'; g.fillRect(0, 0, 1024, 512); g.textBaseline = 'top';
  for (let p = 0; p < 8; p++) {
    const x = p % 4 * 256, y = (p >> 2) * 256; g.save(); g.beginPath(); g.rect(x, y, 256, 256); g.clip(); g.translate(x, y);
    if (p < 4) { // code, 16 lines of 16 px that wrap round
      g.font = '700 11px ui-monospace, Consolas, monospace';
      for (let i = 0; i < 16; i++) { const s = LINES[(i + p * 8) % LINES.length]; g.fillStyle = '#555'; g.fillText(String(i + 10 + p * 30), 6, i * 16 + 3); g.fillStyle = s.includes('//') ? '#666' : some(i, p) > .75 ? '#fff' : '#b4b4b4'; g.fillText(s, 32, i * 16 + 3); }
    } else if (p == 4) { // memory dump
      g.font = '700 10px ui-monospace, Consolas, monospace';
      for (let i = 0; i < 16; i++) for (let j = 0; j < 9; j++) { g.fillStyle = some(i, j) > .86 ? '#fff' : '#777'; g.fillText(Math.floor(some(i * 9 + j, 5) * 256).toString(16).padStart(2, '0').toUpperCase(), 8 + j * 27, i * 16 + 3); }
    } else if (p == 5) { // signal traces
      g.strokeStyle = '#444'; for (let i = 0; i < 9; i++) g.strokeRect(8, 8 + i * 28, 240, .1);
      for (let k = 0; k < 3; k++) { g.strokeStyle = ['#fff', '#aaa', '#777'][k]; g.lineWidth = 2; g.beginPath(); for (let i = 0; i <= 60; i++) g.lineTo(8 + i * 4, 50 + k * 78 + Math.sin(i * .5 + k) * 14 * some(i, k) + (some(i >> 2, k + 9) > .8 ? -22 : 0)); g.stroke(); }
    } else if (p == 6) { // the board seen from above, and a load chart
      g.strokeStyle = '#bbb'; g.lineWidth = 2; for (let i = 0; i < 18; i++) { g.strokeRect(20 + i % 6 * 36, 24 + (i / 6 | 0) * 36, 32, 32); if (some(i, 3) > .75) { g.fillStyle = '#ddd'; g.fillRect(24 + i % 6 * 36, 28 + (i / 6 | 0) * 36, 24, 24); } }
      g.fillStyle = '#999'; for (let i = 0; i < 22; i++) { const h = 10 + some(i, 8) * 80; g.fillRect(20 + i * 10, 240 - h, 7, h); }
    } else { // a scanner
      g.strokeStyle = '#888'; g.lineWidth = 2; for (const r of [28, 60, 92]) { g.beginPath(); g.arc(128, 128, r, 0, 7); g.stroke(); }
      g.beginPath(); g.moveTo(128, 20); g.lineTo(128, 236); g.moveTo(20, 128); g.lineTo(236, 128); g.stroke();
      g.fillStyle = '#fff'; for (let i = 0; i < 7; i++) g.fillRect(60 + some(i) * 140, 60 + some(i, 2) * 140, 7, 7);
    }
    g.restore();
  }
  return c;
}

// The city, drawn tiny so that enlarging it blurs it.
function city(mood) {
  const [c, g] = canvas(192, 72), sky = g.createLinearGradient(0, 0, 0, 72);
  sky.addColorStop(0, '#04060d'); sky.addColorStop(.45, mood.sky); sky.addColorStop(.85, mood.glow); sky.addColorStop(1, '#05070c'); g.fillStyle = sky; g.fillRect(0, 0, 192, 72);
  for (const [n, dark, lit] of [[26, '#0c1124', .3], [17, '#070a15', .6]]) for (let i = 0; i < n; i++) {
    const w = 192 / n, h = 22 + some(i, n) * 42, x = i * w; g.fillStyle = dark; g.fillRect(x, 72 - h, w * (.75 + some(i, 4) * .3), h);
    for (let y = 72 - h + 3; y < 66; y += 4) for (let k = 1; k < w - 2; k += 3) if (some(i * 31 + k, y + n) > .8) { g.globalAlpha = lit * some(k + i, y); g.fillStyle = some(y, i + k) > .7 ? '#7fb4ff' : some(k, i) > .85 ? '#ff6f8a' : '#ffc37a'; g.fillRect(x + k, y, 1.6, 2); g.globalAlpha = 1; }
  }
  return c;
}

export function createArena(world) {
  const { THREE, scene, MIRROR, tileW: W, tileD: D } = world, kept = [];
  const keep = o => (kept.push(o), o), U = { t: { value: 0 }, code: { value: new THREE.Color() }, bulb: { value: new THREE.Color() } };
  scene.background = new THREE.Color('#05070c'); scene.fog = new THREE.Fog('#05070c', 13, 30);
  // what stands behind the board is drawn on its own, small and soft (stage.js), so it sits back from the fighters
  const add = (m, reflected, behind) => { m.frustumCulled = false; m.matrixAutoUpdate = false; m.updateMatrix(); if (behind) m.layers.set(world.ROOM); if (reflected) m.layers.enable(MIRROR); scene.add(m); return m; };

  // ---------- Floor and tiles: one mesh. The shader works out which tile a point is in.
  const state = Array.from({ length: 18 }, () => new THREE.Vector4()), tint = Array.from({ length: 18 }, () => new THREE.Vector4()), feet = Array.from({ length: 4 }, () => new THREE.Vector4());
  const mirror = { value: new THREE.Matrix4() }, pond = { value: null }, wetness = { value: 0 };
  const uni = { uSkin: { value: keep(surface(THREE)) }, uState: { value: state }, uTint: { value: tint }, uFeet: { value: feet }, uMirror: mirror, uPond: pond, uWet: wetness, uTime: U.t, uCalm: { value: world.calm ? 1 : 0 } };
  const stone = keep(new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: .5, metalness: 0, envMapIntensity: .22 }));
  stone.onBeforeCompile = s => {
    Object.assign(s.uniforms, uni);
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vAt; varying vec4 vPond; uniform mat4 uMirror;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvAt = (modelMatrix * vec4(position, 1.)).xyz; vPond = uMirror * vec4(vAt.x, 0., vAt.z, 1.);');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
      varying vec3 vAt; varying vec4 vPond; uniform sampler2D uSkin, uPond; uniform vec4 uState[18], uTint[18], uFeet[4]; uniform float uWet, uTime, uCalm;
      vec4 skin; vec3 lit; float wetHere, away;
      float line(float d, float w) { float a = fwidth(d) * .9; return smoothstep(w + a, w - a, abs(d)); }
      float box(vec2 p, vec2 b) { vec2 q = abs(p) - b; return max(q.x, q.y); }`)
      .replace('#include <map_fragment>', `
      skin = texture2D(uSkin, vAt.xz * .2); lit = vec3(0.); wetHere = skin.a;
      vec3 ground = mix(vec3(.024, .028, .040), vec3(.007, .009, .015), wetHere) * (1. - skin.b * .8);
      vec2 g = vec2(vAt.x / ${W.toFixed(4)} + 3., vAt.z / ${D.toFixed(4)} + 1.5), size = vec2(${W.toFixed(4)}, ${D.toFixed(4)});
      float side = smoothstep(-.02, .02, vAt.x);                               // 0 yours, 1 theirs
      vec3 hue = mix(vec3(.10, .52, 1.), vec3(1., .07, .10), side), pale = mix(vec3(.50, .88, 1.), vec3(1., .50, .50), side);
      float outer = box(vAt.xz, size * vec2(3., 1.5));
      away = smoothstep(.02, .7, outer); ground *= 1. - .5 * away;
      if (g.x > 0. && g.x < 6. && g.y > 0. && g.y < 3.) {
        int id = int(floor(g.y)) * 6 + 5 - int(floor(g.x)); vec4 st = uState[id], tn = uTint[id];
        vec2 p = (fract(g) - .5) * size, b = size * .5 - vec2(.045); float d = box(p, b), chamfer = (abs(p.x) + abs(p.y)) - (b.x + b.y - .10); d = max(d, chamfer * .7071);
        float inside = smoothstep(.004, -.004, d) * (1. - st.z), rim = -d;
        vec3 plate = mix(vec3(.007, .024, .058), vec3(.022, .008, .018), side) * (1. - skin.b * .55);
        ground = mix(ground * .55, plate, inside); wetHere = mix(wetHere, .55 + wetHere * .3, inside);
        float edge = line(d + .012, .010), halo = exp(-max(rim, 0.) * 15.) * inside, inner = line(d + .085, .0045) * step(.62, abs(p.x) / b.x + abs(p.y) / b.y * .0 + step(.8, abs(p.y) / b.y));
        lit += (hue * edge * .85 + pale * edge * .22 + hue * halo * mix(.12, .08, side) + hue * inner * mix(.30, .22, side)) * (1. - st.z);
        // the tile someone stands on: filled, with a bright frame inside it
        vec3 own = mix(vec3(.10, .95, .32), vec3(1., .10, .10), side); float stand = st.y * inside;
        lit += own * stand * (.17 + .20 * smoothstep(.1, 1., length(p / b)) + 1.05 * line(d + .03, .016));
        // a warning: hatching that closes in, a red wash and a sign
        if (st.x > 0.) {
          float hatch = smoothstep(.42, .5, abs(fract((p.x + p.y) * 4.2 - uTime * .5 * (1. - uCalm)) - .5) * 2. - .1), k = st.x, beat = uCalm > .5 ? .8 : .62 + .38 * sin(uTime * (10. + 16. * k));
          float grow = step(1. - k, 1. - max(abs(p.x) / b.x, abs(p.y) / b.y) + .001) ;
          lit += vec3(1., .06, .05) * inside * (.10 + .20 * k + hatch * (.16 + .2 * grow) * beat + line(d + .025, .017) * (1. + k));
          vec2 q = p * vec2(1., 1.25) + vec2(0., .06); float tri = max(abs(q.x) * .866 + -q.y * .5 * -1. - .13, -q.y - .20); // sign, point up the screen
          float mark = max(line(tri, .016), step(abs(p.x), .014) * step(abs(p.y - .0), .06) + step(length(p - vec2(0., .10)), .02));
          lit += vec3(1., .35, .25) * mark * inside * 1.3;
        }
        lit += tn.rgb * tn.a * inside * (.35 + .65 * smoothstep(.5, 1.1, length(p / b)));
      }
      // the frame round each half, and the hum it throws on the wet floor outside
      lit += (mix(hue, pale, .45) * line(outer, .017) * 1.75 + hue * exp(-abs(outer) * 7.) * .11) * step(.03, abs(vAt.x) + step(${(1.5 * D).toFixed(3)}, abs(vAt.z)));
      float along = step(abs(vAt.z), ${(1.5 * D + .03).toFixed(3)});
      lit += (vec3(1.9, 1.75, 2.1) * line(vAt.x, .018) + mix(vec3(.25, .55, 1.), vec3(1., .25, .45), side) * exp(-abs(vAt.x) * 9.) * .42) * along;
      for (int i = 0; i < 4; i++) { vec4 f = uFeet[i]; float r = length((vAt.xz - f.xy) * vec2(1., 1.5)); float shade = f.w * exp(-r * r / (f.z * f.z)); ground *= 1. - .8 * shade; lit *= 1. - .35 * shade; }
      diffuseColor.rgb = ground * .5;`)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = mix(.72, .30, wetHere);')
      .replace('#include <normal_fragment_maps>', 'vec2 tip = (skin.rg - .5) * mix(1.3, .28, wetHere); normal = normalize((viewMatrix * vec4(tip.x, 1., tip.y, 0.)).xyz);')
      .replace('#include <emissivemap_fragment>', `
      if (uWet > 0.) {
        vec2 at = vPond.xy / vPond.w + (skin.rg - .5) * vec2(.035, .06); vec3 sum = vec3(0.);
        sum += texture2D(uPond, at).rgb * .28 + texture2D(uPond, at + vec2(.0025, .008)).rgb * .22 + texture2D(uPond, at + vec2(-.0025, .017)).rgb * .18 + texture2D(uPond, at + vec2(.003, -.008)).rgb * .18 + texture2D(uPond, at + vec2(-.003, -.017)).rgb * .14;
        lit += min(sum, vec3(3.)) * (.10 + .42 * wetHere) * (1. - skin.b * .7);
      }
      totalEmissiveRadiance = lit;`)
      .replace('#include <opaque_fragment>', 'outgoingLight *= 1. - .5 * away;\n#include <opaque_fragment>');
  };
  const SPLIT = -2.3, slab = (from, to) => keep(new THREE.PlaneGeometry(40, to - from).rotateX(-Math.PI / 2).translate(0, 0, (from + to) / 2));
  const floor = add(new THREE.Mesh(slab(SPLIT, 18), stone)); floor.receiveShadow = true; add(new THREE.Mesh(slab(-7.4, SPLIT + .3), stone), false, true);

  // ---------- Monitors and consoles. Each entry: x, z, turn, width, height, height off the floor, page, build, lean.
  // Builds: 0 flat panel, 1 deep tube set, 2 panel with a small one above, 3 panel with side wings.
  const RING = [[-5.3, -2.7, .85, 1.35, 1.0, .5, 0, 1, .05], [-3.75, -4.3, .42, 1.8, 1.0, .5, 1, 3, -.03], [-1.75, -5.2, .2, 1.0, .8, .42, 5, 1, .07], [.2, -5.9, 0, 1.9, .8, .55, 6, 2, 0], [2.2, -5.1, -.2, .9, 1.15, .3, 4, 0, -.06], [3.9, -4.4, -.45, 1.6, .9, .55, 2, 1, .04], [5.5, -2.7, -.85, 1.25, 1.2, .45, 3, 2, -.05], [-2.95, -6.5, .25, 1.1, .7, 1.35, 7, 0, -.1], [3.1, -6.5, -.25, .8, .95, 1.2, 5, 3, .09]];
  const body = [], glass = [], spin = new THREE.Matrix4(), tip = new THREE.Matrix4(), col = new THREE.Color();
  const part = (geo, colour, place, glow = 0) => { // merged parts share one material: colour and glow live in the corners
    const g = geo.index ? geo.toNonIndexed() : geo, n = g.attributes.position.count, c = new Float32Array(n * 3), e = new Float32Array(n); col.set(colour);
    for (let i = 0; i < n; i++) { c.set([col.r, col.g, col.b], i * 3); e[i] = glow; }
    g.deleteAttribute('uv'); g.setAttribute('color', new THREE.BufferAttribute(c, 3)); g.setAttribute('aGlow', new THREE.BufferAttribute(e, 1)); g.applyMatrix4(place); body.push(g);
  };
  const boxAt = (w, h, d, x, y, z, turn = 0) => new THREE.BoxGeometry(w, h, d).rotateX(turn).translate(x, y, z);
  const rodAt = (r0, r1, h, x, y, z, sides = 10) => new THREE.CylinderGeometry(r0, r1, h, sides).translate(x, y, z);
  const screen = (w, h, x, y, z, page, seed, place) => {
    const g = new THREE.PlaneGeometry(w, h).translate(x, y, z), uv = g.attributes.uv, cell = new Float32Array(uv.count * 3);
    for (let i = 0; i < uv.count; i++) cell.set([page % 4, page >> 2, some(seed, 12)], i * 3);
    g.setAttribute('aPage', new THREE.BufferAttribute(cell, 3)); g.applyMatrix4(place); glass.push(g);
  };
  for (const m of RING) { m[1] = Math.min(-2.95, m[1] * .74); m[3] *= 1.12; m[5] *= .8; } // close behind the board, in the band no control covers
  RING.forEach(([x, z, turn, w, h, y, page, build, lean], n) => {
    spin.makeRotationY(turn).setPosition(x, 0, z);
    const mid = y + h / 2; // the picture leans a little; its desk stays level
    tip.makeRotationZ(lean).setPosition(mid * Math.sin(lean), mid * (1 - Math.cos(lean)), 0).premultiply(spin);
    const rim = build == 1 ? .26 : .12;
    part(boxAt(w + rim, h + rim, .1, 0, mid, 0), build == 1 ? '#2b2a2c' : '#20242d', tip);
    if (build == 1) { part(boxAt(w * .8, h * .82, .3, 0, mid, -.2), '#1b1c20', tip); part(boxAt(w * .5, h * .5, .24, 0, mid, -.45), '#121318', tip); part(rodAt(.035, .035, .05, w * .42, y - .09, .05).rotateX(0), '#565c68', tip); }
    else part(boxAt(w * .7, h * .7, .16, 0, mid, -.11), '#14171e', tip);
    part(boxAt(w * (build == 1 ? .4 : 1) + rim, .035, .13, 0, y + h + rim / 2 + .012, .01), '#333945', tip);
    part(boxAt(.035, .035, .02, w / 2 - .02, y - .045, .055), n % 3 ? '#5dff9a' : '#ff7a3c', tip, 2);
    screen(w, h, 0, mid, .056, page, n, tip);
    if (build == 2) { part(boxAt(w * .42 + .08, h * .4 + .08, .07, w * .22, y + h + h * .26 + .1, -.02), '#262a34', tip); screen(w * .42, h * .4, w * .22, y + h + h * .26 + .1, .02, (page + 3) % 8, n + 9, tip); }
    if (build == 3) for (const s of [-1, 1]) { part(boxAt(.2, h * .7, .08, s * (w / 2 + .2), mid - h * .08, .07), '#242934', tip); for (let k = 0; k < 4; k++) part(boxAt(.11, .025, .02, s * (w / 2 + .2), mid - h * .3 + k * .11, .12), k % 2 ? '#5cc4ff' : '#ffb23c', tip, .7); }
    if (n > 6) { part(boxAt(.07, 1.4, .07, 0, y - .7, -.1), '#1a1d25', spin); return; }
    // the desk under it, in the same spirit as its screen
    if (build == 2) { for (const s of [-1, 1]) part(boxAt(.09, y, .5, s * w * .4, y / 2, -.02), '#171a22', spin); }
    else if (build == 3) { part(rodAt(.14, .3, y, 0, y / 2, -.05, 8), '#171a22', spin); }
    else part(boxAt(w * (build == 1 ? 1.05 : .8), y - .14, .62, 0, (y - .14) / 2, .02), '#171a22', spin);
    part(boxAt(w * 1.02, .06, .74, 0, y - .16, .3, .24), '#262b36', spin);
    for (let i = 0; i < 9; i++) part(boxAt(w * .072, .03, .1, (i - 4) * w * .085, y - .125 - (i % 2) * .028, .3 + (i % 2) * .13, .24), '#3b4250', spin);
    for (let i = 0; i < 4; i++) part(boxAt(.05, .03, .04, w * (.3 + i * .05), y - .07, .13, .24), ['#ffb23c', '#5dff9a', '#ff4a4a', '#5cc4ff'][(i + n) % 4], spin, some(n, i) > .35 ? 1.6 : .1);
  });
  // the middle distance, between the board and the desks: posts, a cable drum, cases, an aerial
  spin.identity();
  for (const [x, h] of [[-4.05, .95], [-2.5, .5], [-.85, .34], [1.15, .42], [2.8, .62], [4.2, 1.05]]) { const z = -2.55 - some(x * 9 | 0, 3) * .4; part(rodAt(.045, .075, h, x, h / 2, z, 7), '#171b25', spin); part(rodAt(.062, .062, .05, x, h + .02, z, 8), x < 0 ? '#3aa8ff' : '#ff5a6a', spin, 1.3); part(rodAt(.16, .19, .05, x, .03, z, 9), '#1d222d', spin); }
  part(rodAt(.34, .34, .42, 0, 0, 0, 14).rotateZ(Math.PI / 2).translate(-3.4, .34, -3.3), '#1a1e28', spin); for (const s of [-.24, .24]) part(rodAt(.42, .42, .05, 0, 0, 0, 16).rotateZ(Math.PI / 2).translate(-3.4 + s, .42, -3.3), '#2a303c', spin);
  for (const [x, y, z, w, h, turn] of [[3.3, 0, -3.2, .7, .32, -.3], [3.42, .32, -3.22, .45, .22, .2], [.55, 0, -3.5, .5, .2, .5], [-1.5, 0, -3.7, .9, .16, -.15]]) { part(new THREE.BoxGeometry(w, h, w * .7).rotateY(turn).translate(x, y + h / 2, z), '#1b202b', spin); part(new THREE.BoxGeometry(w * 1.03, .025, w * .72).rotateY(turn).translate(x, y + h * .8, z), '#3a4352', spin); }
  part(rodAt(.02, .025, 1.5, 4.75, .75, -3.4, 6), '#222835', spin); for (let k = 0; k < 4; k++) part(boxAt(.34 - k * .06, .018, .018, 4.75, .8 + k * .2, -3.4), '#2c3444', spin); part(rodAt(.03, .03, .05, 4.75, 1.52, -3.4, 6), '#ff5a4a', spin, 2);
  // the near ground: dark kit at both front corners, to look past
  const back = body.splice(0);
  for (const s of [-1, 1]) {
    part(new THREE.BoxGeometry(.6, .5, .7).rotateY(s * .35).translate(s * 3.92, .25, .75), '#0b0d13', spin); part(new THREE.BoxGeometry(.62, .03, .72).rotateY(s * .35).translate(s * 3.92, .5, .75), '#1d2330', spin);
    part(rodAt(.05, .08, 1.7 + s * .25, s * 4.3, (1.7 + s * .25) / 2, -.6, 7), '#090b10', spin); part(boxAt(.3, .07, .14, s * 4.2, 1.7 + s * .25, -.6), '#141924', spin); part(boxAt(.2, .02, .1, s * 4.18, 1.655 + s * .25, -.6), s < 0 ? '#3aa8ff' : '#ff5a6a', spin, 1.2);
    part(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([new THREE.Vector3(s * 4.6, .05, 2.6), new THREE.Vector3(s * 3.75, .06, 1.9), new THREE.Vector3(s * 3.55, .04, .9), new THREE.Vector3(s * 3.9, .04, -.3)]), 18, .05, 6), '#07090d', spin);
  }
  const front = body.splice(0); body.push(...back);
  // server racks at the far sides, crates, and cables along the floor
  spin.identity();
  for (const s of [-1, 1]) for (let i = 0; i < 3; i++) { const x = s * (6.9 + i * 1.3), z = -5.2 - i * .7; part(boxAt(1.1, 2.6, .9, x, 1.3, z), '#12151c', spin); for (let k = 0; k < 9; k++) part(boxAt(.06, .03, .02, x - s * (.35 - some(k, i) * .5), .3 + k * .25, z + .46), some(k, i + 5) > .6 ? '#ffb23c' : '#4affb0', spin, 1.1); }
  for (const [x, z, s] of [[-6.4, .5, .5], [6.7, .3, .55], [7.2, 1.2, .42]]) { part(new THREE.BoxGeometry(s, s, s).rotateY(x).translate(x, s / 2, z), '#1c2029', spin); part(new THREE.BoxGeometry(s * 1.03, .04, s * 1.03).rotateY(x).translate(x, s * .75, z), '#30363f', spin); }
  for (let i = 0; i < 9; i++) {
    const [x, z] = RING[i % 7], way = x < 0 ? 1 : -1, pts = [new THREE.Vector3(x, .3, z), new THREE.Vector3(x + way * .3, .03, z + .7), new THREE.Vector3(x + way * (1 + some(i) * 1.2), .03, z + .8 + some(i, 2) * .7), new THREE.Vector3(x + way * (2 + some(i, 3) * 2), .03, z + .35 + some(i, 4) * .5)];
    part(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 14, .028, 5), '#0c0e13', spin);
  }
  const shell = keep(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .42, metalness: .55 }));
  shell.onBeforeCompile = s => { s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute float aGlow; varying float vGlow;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvGlow = aGlow;'); s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vGlow;').replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance = vColor * vGlow;'); };
  add(new THREE.Mesh(keep(mergeGeometries(body)), shell), true, true); add(new THREE.Mesh(keep(mergeGeometries(front)), shell), true); [...body, ...front].forEach(g => g.dispose());
  const atlas = keep(new THREE.CanvasTexture(pages())); atlas.minFilter = THREE.LinearMipmapLinearFilter; atlas.generateMipmaps = true; atlas.anisotropy = 4;
  add(new THREE.Mesh(keep(mergeGeometries(glass)), keep(new THREE.ShaderMaterial({
    uniforms: { map: { value: atlas }, t: U.t, code: U.code },
    vertexShader: 'attribute vec3 aPage; varying vec3 vPage; varying vec2 vUv; void main() { vPage = aPage; vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
    fragmentShader: `uniform sampler2D map; uniform float t; uniform vec3 code; varying vec3 vPage; varying vec2 vUv;
      void main() {
        vec2 q = vUv; float kind = vPage.y * 4. + vPage.x, beat = t * (1.2 + vPage.z * 2.) + vPage.z * 40.;
        if (kind < 4.5) q.y = fract(q.y - floor(beat) / 16.);                                  // code moves up a line at a time
        else if (kind < 5.5) q.x = fract(q.x + t * .06); 
        vec2 cell = clamp(q, .006, .994); float ink = textureGrad(map, vec2((vPage.x + cell.x) / 4., 1. - (vPage.y + 1. - cell.y) / 2.), dFdx(vUv) / vec2(4., 2.), dFdy(vUv) / vec2(4., 2.)).r;
        if (kind > 6.5) { vec2 r = vUv - .5; float a = atan(r.y, r.x) + t * 1.4; ink += smoothstep(.36, .35, length(r)) * pow(fract(a / 6.2832), 6.) * .5; }
        float edge = smoothstep(0., .05, min(min(vUv.x, 1. - vUv.x), min(vUv.y, 1. - vUv.y) * .7)), scan = .88 + .12 * sin(vUv.y * 420.), sheen = pow(clamp(1. - abs(vUv.x + vUv.y * .5 - 1.05) * 2.2, 0., 1.), 2.) * .05;
        float bar = kind < 4.5 ? step(.955, vUv.y) * .22 : 0.;
        gl_FragColor = vec4((mix(vec3(dot(code, vec3(.3, .6, .1))), code, .72) * (ink * 1.35 * scan + .035 + bar * .7) + vec3(.006, .016, .022)) * edge + vec3(.5, .6, .8) * sheen, 1.);
      }` }))), true, true); glass.forEach(g => g.dispose());

  // ---------- Behind it: the blurred city, and strings of warm bulbs out of focus
  const sky = keep(new THREE.CanvasTexture(canvas(2, 2)[0])); sky.colorSpace = THREE.SRGBColorSpace;
  const far = add(new THREE.Mesh(keep(new THREE.PlaneGeometry(46, 17)), keep(new THREE.MeshBasicMaterial({ map: sky, fog: false, color: '#d8d8e2' }))), false, true); far.position.set(0, .6, -15); far.updateMatrix();
  const spots = [], looks = [], hues = [], DUST = 34;
  const bulb = (x, y, z, s, k, seed, kind) => { spots.push(x, y, z); looks.push(s, k, seed); hues.push(kind); };
  for (const [x0, y0, x1, y1, z, sag, n, s] of [[-6.4, 1.62, -1.9, 1.5, -3.5, .42, 13, .062], [-1.9, 1.5, 2.3, 1.52, -3.7, .36, 12, .062], [2.3, 1.52, 6.6, 1.62, -3.5, .44, 13, .062], [-7.6, .82, -2.4, .62, -6.2, .4, 13, .12], [-2.4, .62, 2.7, .64, -6.2, .34, 12, .11], [2.7, .64, 7.8, .86, -6.2, .42, 13, .12], [-5, 4.2, 0, 3.4, -6.5, .5, 15, .1], [0, 3.4, 5, 4.3, -6.5, .5, 15, .1], [-9, 1.3, .6, .95, -9.8, .4, 20, .12], [.6, .95, 9, 1.35, -9.8, .45, 19, .12]])
    for (let i = 0; i <= n; i++) { const k = i / n; bulb(x0 + (x1 - x0) * k, y0 + (y1 - y0) * k - Math.sin(k * Math.PI) * sag + (some(i, n) - .5) * .1, z + (some(i, 3) - .5) * .4, s * (.42 + some(i, 6) * .26), .8 + some(i, 7) * .7, some(i, n + 2) * 40, 0); }
  for (let i = 0; i < 46; i++) bulb((some(i, 20) - .5) * 26, -2.4 + some(i, 21) * 3, -13.5, .1 + some(i, 22) * .22, .1 + some(i, 23) * .22, i * 3, 1 + some(i, 24) * 3 | 0);
  for (let i = 0; i < DUST; i++) bulb((some(i, 30) - .5) * 9, .2 + some(i, 31) * 3, -3 + some(i, 32) * 5, .012 + some(i, 33) * .012, .5, i * 7, 4); // dust in the light
  const points = (a, b) => { const g = keep(new THREE.BufferGeometry()); g.setAttribute('position', new THREE.Float32BufferAttribute(spots.slice(a * 3, b * 3), 3)); g.setAttribute('aLook', new THREE.Float32BufferAttribute(looks.slice(a * 3, b * 3), 3)); g.setAttribute('aHue', new THREE.Float32BufferAttribute(hues.slice(a, b), 1)); return g; };
  const tallness = { value: 800 };
  const shine = keep(new THREE.ShaderMaterial({
    uniforms: { t: U.t, warm: U.bulb, high: tallness }, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    vertexShader: `attribute vec3 aLook; attribute float aHue; uniform float t, high; uniform vec3 warm; varying vec3 vC; varying float vDust;
      void main() { vec3 p = position; vDust = step(3.5, aHue); p += vDust * vec3(sin(t * .3 + aLook.z), sin(t * .23 + aLook.z * 2.), 0.) * .35; vec4 m = modelViewMatrix * vec4(p, 1.);
        float beat = .82 + .18 * sin(t * (.6 + fract(aLook.z) * 1.4) + aLook.z);
        vC = (aHue < .5 ? warm : aHue < 1.5 ? vec3(.35, .55, 1.) : aHue < 2.5 ? vec3(1., .35, .45) : aHue < 3.5 ? vec3(1., .7, .35) : vec3(.6, .8, 1.)) * aLook.y * beat;
        gl_Position = projectionMatrix * m; gl_PointSize = max(1.5, aLook.x * 2. * projectionMatrix[1][1] * high * .5 / -m.z); }`,
    fragmentShader: 'varying vec3 vC; varying float vDust; void main() { float r = length(gl_PointCoord - .5) * 2.; float disc = smoothstep(1., .55, r) * .5, dot = exp(-r * r * 7.) * 1.5; gl_FragColor = vec4(vC * mix(disc + dot, 1. - smoothstep(.2, 1., r), vDust), 1.); }'
  }));
  add(new THREE.Points(points(0, hues.length - DUST), shine), false, true); add(new THREE.Points(points(hues.length - DUST), shine));

  // ---------- The divider: strands of lightning standing on the middle line
  const STRANDS = 4, CUTS = 40, seat = [], idx = [];
  for (let s = 0; s < STRANDS; s++) for (let i = 0; i <= CUTS; i++) { for (const e of [-1, 1]) seat.push(i / CUTS, e, s); if (i < CUTS) { const a = (s * (CUTS + 1) + i) * 2; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); } }
  const arc = keep(new THREE.BufferGeometry()); arc.setAttribute('position', new THREE.Float32BufferAttribute(seat, 3)); arc.setIndex(idx);
  const bolt = add(new THREE.Mesh(arc, keep(new THREE.ShaderMaterial({
    uniforms: { t: U.t, calm: uni.uCalm }, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
    vertexShader: `uniform float t, calm; varying float vE, vS, vK; float h(float n) { return fract(sin(n * 91.37) * 47453.5); }
      float wob(float x, float s) { float i = floor(x), f = fract(x); return mix(h(i + s), h(i + 1. + s), f) - .5; }
      void main() { float k = position.x, s = position.z, beat = calm > .5 ? 3. : floor(t * (9. + s * 3.)); vE = position.y; vS = s;
        float z = (k - .5) * ${(3 * D + .1).toFixed(3)}, seed = s * 17. + beat * 3.7, slow = t * (1. - calm);
        float x = wob(k * 26. + slow * 3., seed) * .20 + wob(k * 8. - slow, s * 9. + floor(beat * .5)) * .30, y = .05 + abs(wob(k * 9. + slow * 2., seed + 5.)) * .55 + (s < .5 ? .02 : wob(k * 22., seed + 9.) * .16);
        x *= s < .5 ? .25 : .8; y = max(.02, y * (s < .5 ? .3 : 1.));
        vK = s < .5 ? 1. : smoothstep(.25, .7, h(seed + floor(k * 5.)));
        vec4 c = projectionMatrix * modelViewMatrix * vec4(x, y, z, 1.); c.x += position.y * (s < .5 ? .008 : .0055) * c.w; gl_Position = c; }`,
    fragmentShader: 'varying float vE, vS, vK; void main() { float a = clamp(1. - abs(vE), 0., 1.); vec3 c = vS < 1.5 ? vec3(.62, .78, 1.) : vS < 2.5 ? vec3(.42, .6, 1.) : vec3(1., .5, .72); gl_FragColor = vec4((c * pow(a, 1.6) * 1.1 + vec3(1.6) * pow(a, 6.)) * vK, 1.); }'
  }))), true); bolt.renderOrder = 2;

  // ---------- What the rest of the battle uses
  const colour = new THREE.Color(), handles = new Map();
  /** The tile at lane l, row r: where it is, set('hidden' | 'ok'), and glow(colour, k) for this frame. */
  function tile(l, r) {
    const i = l * 6 + r; let h = handles.get(i);
    if (!h) handles.set(i, h = { x: (2.5 - r) * W, z: (l - 1) * D, state: 'ok', set(name) { h.state = name; }, glow(c, k = 1) { if (k > tint[i].w) { colour.set(c); tint[i].set(colour.r, colour.g, colour.b, k); } } });
    return h;
  }
  let place = '';
  return {
    tile, mirror, ownWarnings: true,
    wet(target) { pond.value = target?.texture || null; wetness.value = target ? 1 : 0; },
    update(B, dt, t, units) {
      U.t.value = world.calm ? 20 : t + 20; tallness.value = world.pixels;
      if (B.zone != place) { place = B.zone; const m = MOOD[place] || MOOD.street; U.code.value.set(m.code); U.bulb.value.set(m.bulb).multiplyScalar(1.5); scene.background.set(m.air).multiplyScalar(.6); scene.fog.color.copy(scene.background); sky.image = city(m); sky.dispose(); sky.needsUpdate = true; }
      for (let i = 0; i < 18; i++) { const s = state[i]; s.x = 0; s.y *= Math.exp(-dt * 14); if (s.y < .01) s.y = 0; s.z = handles.get(i)?.state == 'hidden' ? 1 : 0; tint[i].w = 0; }
      if (this.ownWarnings) for (const q of B.tel) for (const [l, r] of q.cells) state[l * 6 + r].x = Math.max(.02, 1 - q.t / q.m);
      let n = 0;
      for (const e of units.values()) { const u = e.state, p = e.unit.group.position; if (u.hp > 0) { const s = state[u.c * 6 + u.r]; if (s) s.y = 1; } if (n < 4) feet[n++].set(p.x, p.z, .5, 1); }
      for (; n < 4; n++) feet[n].w = 0;
    },
    dispose() { for (const o of kept) o.dispose(); }
  };
}
