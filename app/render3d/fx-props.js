// The solid things in the air: darts, chains, burning brick, ice, barriers and broken tile.
import { mergeGeometries } from '../vendor/three/BufferGeometryUtils.js';
const DEBRIS = 56;

export function createProps(world) {
  const { THREE } = world, tint = new THREE.Color(), pose = new THREE.Object3D(), kinds = {};
  const paint = (g, hue) => { g = g.index ? g.toNonIndexed() : g; g.deleteAttribute('uv'); tint.set(hue); const n = g.attributes.position.count, c = new Float32Array(n * 3); for (let i = 0; i < n; i++) c.set([tint.r, tint.g, tint.b], i * 3); g.setAttribute('color', new THREE.BufferAttribute(c, 3)); g.computeVertexNormals(); return g; };
  const tris = (points, hue) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(points), 3)); return paint(g, hue); };
  const box = (x, y, z, hue, dx = 0, dy = 0, dz = 0) => paint(new THREE.BoxGeometry(x, y, z).translate(dx, dy, dz), hue);
  const cyl = (a, b, h, hue, y = 0, n = 14) => paint(new THREE.CylinderGeometry(a, b, h, n).translate(0, y, 0), hue);
  // everything points along +x
  const cog = (n, R, hue) => { // a toothed wheel with a hub and spokes, facing +z
    const s = new THREE.Shape(), hole = new THREE.Path(), at = (p, r, a, go) => p[go](Math.cos(a) * r, Math.sin(a) * r);
    for (let i = 0; i < n; i++) for (const [q, r] of [[0, .82], [.2, 1], [.5, 1], [.7, .82]]) at(s, R * r, (i + q) / n * Math.PI * 2, i || q ? 'lineTo' : 'moveTo');
    hole.absarc(0, 0, R * .6, 0, Math.PI * 2, true); s.holes.push(hole); const flat = g => { return paint(g.index ? g.toNonIndexed() : g, hue); }, D = { depth: .035, bevelEnabled: false, curveSegments: 10 };
    return [flat(new THREE.ExtrudeGeometry(s, D)), ...[0, 1, 2].map(i => flat(new THREE.BoxGeometry(R * 1.25, R * .13, .03).translate(0, 0, .017).rotateZ(i * Math.PI / 3))), flat(new THREE.CylinderGeometry(R * .22, R * .22, .05, 10).rotateX(Math.PI / 2).translate(0, 0, .017))];
  };
  const shapes = {
    gear: cog(10, .24, '#ffb43a'),
    dart: [tris([.42, 0, 0, -.3, .1, -.26, -.3, .1, 0, .42, 0, 0, -.3, .1, 0, -.3, .1, .26, .42, 0, 0, -.3, .1, 0, -.3, -.14, 0], '#e8f6ff')],
    link: [paint(new THREE.TorusGeometry(.075, .024, 5, 9).scale(1.45, 1, 1), '#58ffa8')],
    hook: [box(.34, .07, .07, '#8a7bb0', -.1), ...[1, -1].flatMap(s => [paint(new THREE.TorusGeometry(.17, .035, 6, 12, 2.5).rotateZ(s > 0 ? -1.1 : 1.1 - 2.5).translate(.02, s * .15, 0), '#5dffa8'), paint(new THREE.ConeGeometry(.055, .17, 6).rotateZ(s > 0 ? 2.1 : 1.04).translate(-.07, s * .32, 0), '#d8ffe8')])],
    ember: [box(.4, .13, .28, '#a8381a', 0, .075), box(.3, .13, .25, '#7a2412', -.05, -.075), box(.36, .03, .26, '#ffa53a')], // two bricks and hot mortar
    wall: [[-.3, 0], [.02, 0], [.32, 0], [-.16, 1], [.18, 1], [-.32, 2], [0, 2], [.3, 2], [-.15, 3], [.2, 3]].map(([z, y], i) => box(.2, .14, .29, i % 3 ? '#7a2a16' : '#a63c18', (i % 2) * .03, .08 + y * .16, z)).concat(box(.17, .6, .84, '#ff5a0c', 0, .33)),
    ice: [[0, 0, .95, 0], [.27, .1, .6, -.35], [-.27, .06, .68, .3], [.1, .27, .5, -.1], [-.12, -.26, .55, .12]].map(([x, z, h, a]) => paint(new THREE.ConeGeometry(.15, h, 5).translate(0, h / 2, 0).rotateZ(a).translate(x, 0, z), '#9fe9ff')),
    barrier: [cyl(.07, .1, .95, '#26364c', .48, 10), cyl(.085, .085, .1, '#7ff0ff', .72, 10), cyl(.085, .085, .06, '#7ff0ff', .42, 10), cyl(.14, .18, .08, '#1a2434', .04, 10)],
    girder: [box(.2, 1.5, .2, '#ffb52e'), box(.215, .16, .215, '#15181f', 0, .45), box(.215, .16, .215, '#15181f', 0, .1), box(.215, .16, .215, '#15181f', 0, -.25), cyl(.0, .15, .4, '#cfd8e4', 0, 8).rotateX(Math.PI).translate(0, -.9, 0)],
    shard: [box(1, .12, 1, '#33425f'), box(1.02, .03, 1.02, '#a8380c', 0, -.05)],
    rubble: [cyl(.5, .42, .2, '#18223a', 0, 5), cyl(.42, .3, .14, '#0e1420', -.17, 5), cyl(.425, .425, .025, '#c0480f', -.1, 5)] // a broken corner of tile
  };
  const material = new THREE.MeshStandardMaterial({ vertexColors: true, metalness: .25, roughness: .45, emissive: '#ffffff', emissiveIntensity: .16, side: THREE.DoubleSide, flatShading: true });
  const stone = new THREE.MeshStandardMaterial({ vertexColors: true, metalness: .55, roughness: .3, emissive: '#ff5a1a', emissiveIntensity: .05 });
  const ice = new THREE.MeshStandardMaterial({ vertexColors: true, metalness: .1, roughness: .12, emissive: '#3ac8ff', emissiveIntensity: .2, transparent: true, opacity: .46, flatShading: true, depthWrite: false });
  const MANY = { shard: DEBRIS, link: 64, rubble: 72 };
  for (const [name, list] of Object.entries(shapes)) {
    const count = MANY[name] || 10, mesh = new THREE.InstancedMesh(mergeGeometries(list), name == 'shard' || name == 'rubble' ? stone : name == 'ice' ? ice : material, count);
    mesh.frustumCulled = false; mesh.count = 0; mesh.visible = false; mesh.layers.enable(world.MIRROR ?? 1); world.scene.add(mesh); kinds[name] = mesh;
  }
  const bits = Array.from({ length: DEBRIS }, () => ({ life: 0, x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, a: 0, b: 0, va: 0, vb: 0, s: .1, flat: 1, sink: false })); let next = 0;
  const show = (name, x, y, z, rx, ry, rz, s = 1, sy = s, sz = s) => {
    const m = kinds[name]; if (!m || m.count >= m.instanceMatrix.count) return;
    pose.position.set(x, y, z); pose.rotation.set(rx, ry, rz); pose.scale.set(s, sy, sz); pose.updateMatrix(); m.setMatrixAt(m.count++, pose.matrix);
  };
  return {
    show, has: name => name in kinds,
    begin() { for (const n in kinds) kinds[n].count = 0; },
    /** n bits of tile thrown up from a point. o.sink lets them fall through the hole they left. */
    debris(x, y, z, n, o = {}) {
      for (let i = 0; i < n; i++) {
        const q = bits[next], a = Math.random() * 6.28, w = o.wide ?? .4; next = (next + 1) % DEBRIS;
        q.x = x + (Math.random() - .5) * 2 * w; q.z = z + (Math.random() - .5) * 2 * w; q.y = y; q.life = (o.life ?? 1) * (.7 + Math.random() * .5);
        q.vx = Math.cos(a) * (o.speed ?? 1.4) * Math.random() + (o.dx || 0); q.vz = Math.sin(a) * (o.speed ?? 1.4) * Math.random() * .7; q.vy = (o.lift ?? 3) * (.4 + Math.random() * .8);
        q.a = Math.random() * 6; q.b = Math.random() * 6; q.va = (Math.random() - .5) * 13; q.vb = (Math.random() - .5) * 13; q.s = (o.size ?? .1) * (.5 + Math.random()); q.flat = o.flat ?? 5; q.sink = !!o.sink;
      }
    },
    flush(dt) {
      for (const q of bits) {
        if (q.life <= 0) continue;
        q.life -= dt; q.vy -= 9.5 * dt; q.x += q.vx * dt; q.y += q.vy * dt; q.z += q.vz * dt; q.a += q.va * dt; q.b += q.vb * dt;
        if (!q.sink && q.y < q.s * .3 && q.vy < 0) { q.y = q.s * .3; q.vy *= -.32; q.vx *= .5; q.vz *= .5; q.va *= .4; q.vb *= .4; }
        const s = q.s * Math.min(1, q.life * 4); if (q.s > .12) show('rubble', q.x, q.y, q.z, q.a, q.b, 0, s * 1.2, s * q.flat * .7, s); else show('shard', q.x, q.y, q.z, q.a, q.b, 0, s, s * q.flat, s * .8);
      }
      for (const n in kinds) { const m = kinds[n]; m.visible = m.count > 0; if (m.count) m.instanceMatrix.needsUpdate = true; }
    },
    clear() { for (const q of bits) q.life = 0; }
  };
}
