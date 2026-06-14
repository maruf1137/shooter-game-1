# 11 — Visual Polish ("Juice")

Polish is the difference between "tech demo" and "game that feels great." These are
mostly cheap effects with huge perceived impact. Build the core systems first, then
do a dedicated polish pass (Milestone in [13-build-order-and-milestones.md](13-build-order-and-milestones.md)).

## Weapon & shooting effects (`combat/effects.js`)

- **Muzzle flash**: a brief sprite/quad + a quick point-light flash at the barrel on
  each shot. Randomize rotation/scale so it never looks repetitive. The flash light
  should be very short-lived (one-two frames) for performance.
- **Tracers**: a thin bright line from muzzle to hit point that fades fast — makes
  every shot visible and readable, especially full-auto.
- **Shell ejection**: small casings flung from the gun that bounce and fade (use a
  pool). Pure flavor, big charm.
- **Recoil animation**: weapon kicks back + up and recovers (ties to
  [05-weapons-and-shooting.md](05-weapons-and-shooting.md)).
- **Impact effects**: at hit points — sparks/dust on world, blood burst on enemies,
  plus a fading **decal** on surfaces.

## Particles (use object pools!)

A simple particle system covering: impacts, blood, explosions, dust, debris.
- **Pool** particles (pre-allocate, reuse) — never allocate per-frame in the hot path.
- Prefer **GPU instancing** (`InstancedMesh`) or points for many particles.
- Each particle: position, velocity, gravity, lifetime, size/alpha fade, color.
- Effects to cover: bullet impacts, blood, enemy death burst, ambient dust motes,
  muzzle smoke.

## Camera effects

- **Screen shake**: short, decaying positional/rotational noise on the camera for
  taking damage, nearby explosions, heavy hits. Scale magnitude to event; keep it
  brief — too much is disorienting.
- **Camera kick/flinch** when hit.
- **Landing dip**, **head bob**, **view sway** (from [04-player-controller.md](04-player-controller.md)).
- **Hit-stop / slow-mo**: brief time-scale dip on player death (and optionally on big
  kills) — very cinematic, cheap to add via the loop's time scaling.

## Post-processing (`EffectComposer`)

Optional but transforms the look. Add a quality toggle to disable on weak machines.
- **Bloom** (`UnrealBloomPass`): makes muzzle flashes, lights, and bright accents glow.
- **Vignette**: subtle darkened edges → cinematic framing; doubles as the damage
  indicator (red vignette when hurt).
- **Color grading / tone mapping**: already on via `ACESFilmicToneMapping`; a LUT or
  simple color shift sets mood.
- **FXAA/SMAA**: anti-aliasing for clean edges if MSAA isn't enough.
- **Motion blur / DOF**: skip for v1 (cost + complexity), consider later.
- Keep the post stack lean — each pass costs frame time.

## Animation & life

- **Enemy hit-flash** and **death reactions** (from [06-enemies-and-ai.md](06-enemies-and-ai.md)).
- Subtle idle motion on enemies so they're never frozen.
- UI micro-animations: crosshair pops, hit markers, banner slides (CSS, from
  [09-hud-and-ui.md](09-hud-and-ui.md)).
- Environmental motion: drifting fog/dust, flickering accent lights.

## Performance discipline (so polish doesn't tank fps)

- **Pool everything** spawned often (particles, tracers, decals, shells, damage
  numbers). Allocation churn causes GC stutter — the enemy of smooth FPS games.
- **Cap counts**: max live particles/decals; recycle oldest.
- **Instancing** for repeated visuals.
- Short-lived lights only; avoid many dynamic shadow-casters.
- Profile with the browser devtools; keep a frame-time budget in mind.

## The "juice" priority order (do these first — best impact per effort)

1. Muzzle flash + gunshot sound + recoil (shooting feels alive)
2. Hit feedback: hit marker + enemy flash + impact particles + hit sound
3. Tracers
4. Screen shake + red vignette on damage
5. Bloom (everything glows nicely)
6. Death slow-mo + enemy death reactions
7. Shells, decals, ambient dust (flavor)

## Acceptance criteria

- Shooting, hitting, and dying are visibly and audibly punchy.
- Effects are pooled — sustained combat doesn't drop frames or stutter from GC.
- Post-processing (bloom/vignette) elevates the look and can be toggled off.
- The game reads as polished and cohesive, not as raw primitives, at a stable 60 fps.
