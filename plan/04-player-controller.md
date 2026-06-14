# 04 — Player Controller

This is where "feel" is won or lost. The player must move and collide like a real
FPS character: instant response, no wall clipping, gravity, jumping, and smooth
mouse aiming. Build this against a simple test level (a floor + a few boxes) before
any enemies exist.

## Representation

- The player is a **vertical capsule** (or cylinder): radius ~0.35 m, height ~1.8 m
  standing / ~1.0 m crouched.
- The **camera sits at eye height** near the top of the capsule (~1.6 m), not at the
  center. Eye height lerps down when crouching.
- Store on `state.player`: `position` (Vec3, the capsule base/center), `velocity`
  (Vec3), `yaw`, `pitch`, `onGround` (bool), `isCrouching`, `isSprinting`.

## Look (mouse → orientation)

- **Yaw** (left/right) rotates the whole player body; **pitch** (up/down) rotates
  only the camera. Movement uses yaw so you walk where you face horizontally.
- Apply sensitivity from `config.js`; clamp pitch to ±~1.55 rad.
- Optional: smoothing should be minimal — raw input feels most responsive. Avoid
  heavy lerp on look or it feels laggy.

## Movement (WASD)

1. Build a desired direction from input in the **camera's yaw space**:
   forward/back from W/S, strafe from A/D, normalized so diagonal isn't faster.
2. Multiply by target speed (walk/sprint/crouch from `config.js`).
3. **Accelerate toward** the target velocity rather than snapping — a little
   acceleration/friction makes movement feel grounded but still snappy. Tune the
   accel high enough to feel responsive (CoD-like, not floaty like Quake unless you
   want that).
4. Sprint: faster forward speed while a key (Shift) is held and moving forward;
   typically disables firing or reduces accuracy (decide in config).
5. Crouch (Ctrl/C): lower capsule height + eye height, reduce speed; don't let the
   player stand up if there's a ceiling above (check headroom).

## Gravity & jumping

- Apply gravity to `velocity.y` every fixed step when not on ground.
- **Jump** (Space) only when `onGround`: set `velocity.y` to a value computed from a
  desired jump height (`v = sqrt(2 * g * h)`), clear `onGround`.
- Terminal-velocity clamp so long falls don't get silly.
- `onGround` is determined by the collision step (a small downward probe / contact
  with a floor), not by `position.y === 0`.

## Collision (`world/collision.js`)

The level is made of **axis-aligned boxes** (AABBs) returned by `level.js`. Resolve
the capsule against them each fixed step. A robust, simple approach:

1. Apply velocity to a *proposed* position.
2. For each axis (or via capsule-vs-AABB closest-point), find penetrations against
   nearby boxes and push the capsule out along the smallest axis (depenetration).
3. Zero out velocity along any axis you were pushed on (so you stop at walls, and
   stop falling when you land → set `onGround = true`).
4. **Step-up**: allow climbing small ledges (≤ ~0.4 m) by letting the capsule rise
   over low obstacles instead of being blocked — makes stairs/curbs walkable.
5. Broadphase: only test boxes near the player (grid or simple distance cull) so it
   scales as the level grows.

Why this approach: it's deterministic, easy to debug, and gives the crisp "hard
stop at walls" feel an FPS needs (a physics engine tends to feel mushy here). See
[01-tech-stack.md](01-tech-stack.md) for the rationale.

> **Tunneling guard:** with the `dt` clamp from [03-core-engine.md](03-core-engine.md)
> plus the fixed timestep, the player can't move far enough in one step to skip a
> wall. If you ever add very high speeds, switch to a swept/continuous test.

## Camera feel (`player/camera.js`)

Subtle motion sells "a person is holding this":
- **Head bob**: tiny vertical/lateral sine offset while walking, scaled by speed;
  zero when still. Keep it subtle — too much is nauseating.
- **Landing dip**: small downward camera nudge when hitting the ground after a fall.
- **Lean/sway** on strafe (a few degrees of roll) — optional, adds a lot of life.
- These are **variableUpdate** (visual-only) offsets layered on top of the logical
  eye position, lerped smoothly. They must never affect collision or aim direction.

## Acceptance criteria

- WASD moves relative to where you look; diagonals aren't faster.
- You collide hard with walls, can't clip through corners, can walk up small steps.
- Gravity + jump feel right; you land and stop, `onGround` is reliable.
- Crouch lowers you and is blocked under low ceilings.
- Aiming is crisp and 1:1; movement feels responsive, not floaty or sluggish.
- No jitter when sliding along walls or standing on the floor.

Spend real time tuning `config.js` here. This is the single biggest contributor to
whether the game "feels like a real FPS."
