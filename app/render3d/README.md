# 3D battle

`stage.js` owns the renderer, camera, lights, quality and the frame; everything else plugs into it. `app/main.js` loads it
on demand. Without WebGL 2, while the phone has taken the graphics away, or after an error, the flat battle in
`app/render/battle.js` is drawn instead.
A software renderer also gets the flat battle (its frames take seconds and can crash the tab), drawn without the graphics path (`app/render/plain.js`); `localStorage['gridwalkers-3d']='1'`
forces 3D there, as `tests/smoke.py` does once.

Coordinates: metres. Tile (l, r) from the rules has its centre at `world.at(l, r)`. The player side is
-x and the enemy side is +x; lane 0 is at the back (-z), lane 2 at the front (+z); y is up. A tile is
`world.tileW` (1.25) wide by `world.tileD` (1.15) deep. A standard Digitar is about 1.9 tall.

| File | Exports | Job |
|---|---|---|
| `stage.js` | `createStage(canvas, { calm })` returning `{ draw(B, dt, w, h, dpr, open), event(v, B), heads(B), expect(kind, state), ready, level, clear(), rest(), dispose() }` | camera, lights, floor reflection, quality, units, rules events to poses |
| `post.js` | `createPost(renderer)` | glow, vignette, colour grade, tone mapping |
| `arena.js` | `createArena(world)` returning `{ update(B, dt, t, units), tile(l, r), ownWarnings }` | floor, tiles, divider, monitors, city, a mood for each `B.zone` |
| `digitar.js` | `createDigitar(world, { parts, rival, frame })` returning a unit | the jointed fighter |
| `hexling.js` | `createHexling(world, kind, state)` returning a unit (`state.boss`, `state.clone`), `prepareHexling(kind, state)` | the creatures |
| `hexling-map.js` | `createPack(renderer, calm)` returning `{ add(kind, giant), draw(one, angle, dt, size), remove(one), feet, dispose() }` | the same creatures live on the map, drawn with the courier's renderer; `app/render/hero.js` decides which are drawn in each frame |
| `fx.js` | `createFx(world)` returning `{ update(B, dt, t), event(v, B) }` | shots, scripts, hits, tile damage, capture |

The HUD (health and parts top left, rival plates top right, RAM Bar, banners) is `paintHud()` in `app/render/battle.js`, drawn on the flat canvas on top.

## Units
`{ group, height, update(state, dt, t), act(name, opts), anchor(name), linger, dispose() }`
- `state` is the rules object (`B.p` or an entry of `B.en` or `B.fork`, the decoys). The stage moves `group.position` first; rotation and scale belong to the unit, except that the stage turns `group` round for the player's decoy.
- `height` places the tag, and the camera steps back for anything too tall to fit.
- `act(name)` starts an animation: `step` (`{dx, dz, roll, time}`), `shoot` (`{level}` 0-2), `cast`, `throw`, `hurt`, `windup` (`{time}`), `interrupt`, `attack` (`{kind: 'shot' | 'slam', time}`), `win`, `defeat`, `delete`, `captured`. Unknown names are ignored.
- `anchor('muzzle' | 'chest' | 'hand' | 'head' | 'feet')` returns a world-space `Vector3`.
- When a unit leaves the battle it gets its ending, stays where it is, and is updated until `linger` (seconds) reaches 0. Then `dispose()`.

## World
`{ THREE, scene, camera, calm, quality, arena, fx, at(l, r, y), unit(id), project(v) }` and
- `shake(k)`, `punch(k, l, r)`: short kicks. `focus(l, r, k, seconds)`: a held push-in. `light(x, y, z, colour, k)`: one shared burst of light. All do nothing under `calm`.
- `arena.tile(l, r)`: `{ x, z, state, set('ok' | 'hidden'), glow(colour, k) }`; `glow` lasts one frame.
- `mesh.layers.enable(world.MIRROR)` makes something show in the wet floor.

`event(v, B)` receives every event of `core/battle.js`, after the stage has started the matching pose.
Under `calm` (reduced motion) nothing shakes, flashes or strobes.

## Quality
Four levels (`LEVELS` in `stage.js`). A phone starts one below the top; when frames average over 21.5 ms the level drops by one.
Shaders are compiled while the player is still on the map. Read the cost from `deep.renderer.info`: stay under 120 draw calls.
