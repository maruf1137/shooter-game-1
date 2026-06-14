# 03 — Core Engine

The plumbing every other system sits on: renderer, scene, camera, the game loop,
time handling, and input. Get this rock-solid first — bugs here are felt everywhere.

## Renderer (`engine/renderer.js`)

- `THREE.WebGLRenderer({ antialias: true })`, set `setPixelRatio(Math.min(devicePixelRatio, 2))`
  (cap at 2 to protect performance on hi-dpi screens).
- Size to the window; handle `resize` events → update renderer size and
  `camera.aspect` + `camera.updateProjectionMatrix()`.
- Enable shadows (`renderer.shadowMap.enabled = true`, `type = PCFSoftShadowMap`)
  for one main light only (keep shadow casters limited for perf).
- Set a sensible tone mapping (`ACESFilmicToneMapping`) and `outputColorSpace` for
  good-looking color out of the box.

## Scene & camera

- `THREE.Scene` with fog (`FogExp2` or linear) for depth and mood — also hides the
  far clip and helps performance.
- `THREE.PerspectiveCamera`, FOV ~75–80 (FPS games run wide; expose in `config.js`).
  near ~0.05 (so the gun model isn't clipped), far tuned to fog distance.
- The camera is the player's eyes — its position is driven by the player controller
  (eye height above the player capsule), its rotation by mouse look. See
  [04-player-controller.md](04-player-controller.md).

## The game loop (`engine/loop.js`)

Use `requestAnimationFrame` and **delta time**, but protect against the two classic
problems:

1. **Big delta spikes** (tab was backgrounded, GC pause) → clamp `dt` to a max
   (e.g. 0.05s) so the player never teleports through a wall in one frame.
2. **Physics instability at variable framerate** → run movement/collision on a
   **fixed timestep accumulator** while rendering every frame.

```js
const FIXED = 1 / 60;           // physics step
let acc = 0, last = performance.now();

function frame(now) {
  let dt = (now - last) / 1000;
  last = now;
  dt = Math.min(dt, 0.05);      // clamp spikes
  acc += dt;

  while (acc >= FIXED) {
    fixedUpdate(FIXED);         // movement, collision, AI, combat
    acc -= FIXED;
  }
  variableUpdate(dt);           // camera smoothing, effects, HUD
  renderer.render(scene, camera);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
```

- `fixedUpdate` = anything that must be deterministic (player/enemy movement,
  collision, hit detection, AI decisions).
- `variableUpdate` = visual-only smoothing (camera bob/recoil lerp, particle fade,
  HUD) that's fine to run at render rate.
- Only loop while `state.mode === 'playing'`; menus/pause skip `fixedUpdate`.

## Input (`engine/input.js`)

A single module that owns all raw input so the rest of the game reads clean state.

- **Keyboard**: maintain a `keys` set on `keydown`/`keyup`. Expose helpers like
  `isDown('KeyW')`. Use `event.code` (physical keys) not `event.key` (layout-dependent).
- **Mouse look**: request **pointer lock** on canvas click. While locked, read
  `movementX/movementY` from `mousemove` and accumulate into yaw/pitch.
  - Clamp pitch to roughly ±89° so you can't flip over.
  - Apply sensitivity from `config.js`; yaw on the player/body, pitch on the camera.
- **Mouse buttons**: track left (fire) / right (aim-down-sights) press state.
- **Pointer lock lifecycle**: if the user presses Esc (browser releases lock),
  auto-pause the game (`state.mode = 'paused'`) and show the resume menu. Re-locking
  resumes. This makes pause feel natural and handles the browser's behavior.
- Expose a per-frame snapshot so gameplay reads a stable input for the whole tick
  (avoid mid-frame input changes causing inconsistencies).

## Acceptance criteria for this part

- A window opens with a 3D scene (even just a lit ground plane + a cube) at 60 fps.
- Resizing the window keeps the view correct (no stretching).
- Clicking locks the mouse; moving the mouse rotates the camera smoothly with no
  drift, no flip-over, correct sensitivity.
- Esc releases the mouse and pauses cleanly; clicking resumes.
- Frame-rate changes / tab-switching don't cause teleporting or jitter.

This is the foundation — don't move on until looking around *feels* good.
