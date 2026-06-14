# 07 — Level & Environment

The level is the stage for every fight. For v1 we build **one well-designed arena**
by hand from simple geometry — good layout matters far more than detailed art.

## Design goals

- **Readable**: the player can quickly understand the space and where threats come from.
- **Cover-rich**: crates, low walls, pillars to duck behind — combat is about using cover.
- **Verticality**: ramps, raised platforms, a catwalk — fights in 3D need height.
- **Loops, not dead-ends**: paths that connect back, so you can reposition and flank
  (and enemies can too). Avoid spots where you get trapped.
- **Sightline variety**: mix of long lanes (rifle range) and tight corners (close
  fights) so different play styles and enemy types matter.
- **Clear spawn zones**: areas at the edges where enemies appear, not right on top of
  the player.

## Building the geometry (`world/level.js`)

- Compose the map from **axis-aligned boxes** (`THREE.BoxGeometry`) for floors, walls,
  crates, platforms, ramps. Each piece is both a visual mesh **and** an AABB collider
  returned to `world/collision.js`. Keep these two in sync (one function that creates
  a box adds both the mesh and the collider).
- A flat ground plane + a bounding wall enclosure so the player/enemies can't leave.
- Group static geometry; merge meshes where possible (fewer draw calls) but keep
  colliders as a simple list of AABBs for the collision broadphase.
- Define and export: `spawnPoints` (enemy), `playerSpawn`, and `colliders[]`.

> **Author the map as data.** Represent the level as an array of box definitions
> (`{pos, size, material}`) so you can edit/iterate the layout without touching logic.
> This is your lightweight "level editor."

## Materials & looks (without textures)

- Use a small, cohesive **palette** (e.g. cool grays for structure, one accent color
  for interactive/cover pieces, a warm light source). Cohesion reads as "designed."
- `MeshStandardMaterial` with tuned roughness/metalness reacts to lighting and looks
  far better than flat color. A subtle grid/noise texture or vertex coloring adds
  richness cheaply if desired.
- Add a **ground texture or grid** so motion is readable (a featureless floor makes
  movement feel weightless and aiming hard to judge).

## Lighting & mood (`world/lighting.js`)

Lighting is where a primitive level becomes attractive:
- **One directional light** (the "sun") casting shadows — set up a tight shadow
  camera frustum around the play area for crisp, cheap shadows.
- **Ambient/hemisphere light** for fill so shadows aren't pure black; hemisphere
  gives nice sky/ground color variation.
- **Fog** matching the sky color for depth and atmosphere (also performance — hides
  the far clip).
- Optional **point/spot lights** as accents (a glowing objective, lamps) — use
  sparingly, they cost performance, and only the sun needs to cast shadows.
- A **skybox** or gradient background (a large inverted sphere with a gradient
  shader, or a cubemap) so the sky isn't a flat color.

## Environmental polish (cheap wins)

- Subtle ground fog / dust particles drifting → atmosphere.
- A few non-colliding props (barrels, debris) for visual interest.
- Bullet-impact decals accumulate on surfaces during combat (pool + fade old ones).

## Performance notes

- Keep total lights low; only the sun casts shadows.
- Use **instancing** for repeated identical props.
- Cull/limit decals and particles (object pools — see
  [11-visual-polish.md](11-visual-polish.md)).
- Frustum culling is automatic in Three.js; help it by not making one giant merged
  mesh that's always "in view."

## Acceptance criteria

- A coherent, good-looking arena you can move through with cover and height.
- Solid collision everywhere (matches [04-player-controller.md](04-player-controller.md));
  no leaving the bounds, no falling through, ramps are walkable.
- Lighting + fog + sky read as intentional and atmospheric, runs at 60 fps.
- Clearly defined player spawn and enemy spawn points that feed the spawner.
- The layout supports good fights: flanking routes, cover, varied sightlines.
