# 01 — Tech Stack

## Core decisions

| Concern | Choice | Why |
|---|---|---|
| Rendering | **Three.js** | Most popular browser 3D library, enormous tutorial/base, full control |
| Language | **Vanilla JavaScript (ES modules)** | No build step needed, fast iteration, fewer moving parts |
| Physics / collision | **Custom lightweight collision** (capsule-vs-AABB) + Three.js `Raycaster` | A full physics engine is overkill and unpredictable for an FPS; custom is simpler and feels better |
| Audio | **Web Audio API** (synth) first, optional samples later | Zero assets to start; can add sound files when desired |
| Assets | **Procedural primitives** first, optional **glTF** models later | Avoids the art bottleneck; upgrade path stays open |
| Build/bundler | **None** to start (CDN + importmap) | Open and run; add Vite later only if the project grows |

## Why not a full game engine (Unity/Unreal/PlayCanvas)?

They're great, but the user wants a real **browser** game and a buildable,
understandable codebase. Three.js gives us a true web app we fully control, with no
editor lock-in and the largest learning ecosystem. PlayCanvas/Babylon remain valid
alternatives noted in [14-stretch-goals.md](14-stretch-goals.md), but the rest of
this plan assumes Three.js.

## Why custom collision instead of a physics engine?

FPS movement needs to feel *crisp and predictable* — instant stop at walls, exact
step heights, no jitter. Full rigid-body physics (cannon-es, rapier) fights you on
that and adds tuning pain. Our needs are narrow:

- Player = a vertical **capsule** (or cylinder) colliding against **axis-aligned
  boxes** that make up the level.
- Bullets = **hitscan raycasts** (instant), no projectile physics needed for v1.
- Enemies = same capsule-vs-box movement, simpler steering.

This is a well-trodden, reliable approach for browser FPS games and keeps behavior
100% deterministic and tunable. (Rapier is listed as a stretch option if we later
want grenades, ragdolls, or physics props.)

## Dependencies (via CDN importmap — no install)

In `index.html`:

```html
<script type="importmap">
{
  "imports": {
    "three": "https://unpkg.com/three@0.169.0/build/three.module.js",
    "three/addons/": "https://unpkg.com/three@0.169.0/examples/jsm/"
  }
}
</script>
<script type="module" src="./src/main.js"></script>
```

Three.js addons we'll likely use:
- `PointerLockControls` reference (we may write our own controller, but it's a good base)
- `GLTFLoader` (only when/if we add model assets)
- `EffectComposer` + post-processing passes (bloom, vignette) for polish

> Pin a specific Three.js version (e.g. `0.169.0`) so the project doesn't break when
> the CDN updates. Bump it deliberately, not accidentally.

## How to run it

ES modules + pointer lock require the page to be served over **http**, not opened as
a `file://`. Use any static server:

```bash
# from the 3d-cod-game/ folder, pick one:
python3 -m http.server 8000
# or
npx serve .
```

Then open `http://localhost:8000`. Click the canvas to lock the mouse and play.

## Performance targets

- 60 fps on a typical laptop integrated GPU.
- Keep draw calls and lights modest; prefer instancing for repeated objects
  (bullets impacts, debris) — see [11-visual-polish.md](11-visual-polish.md).
- Use a fixed-timestep or delta-clamped loop so physics stays stable on frame drops
  (see [03-core-engine.md](03-core-engine.md)).

## When to add a build step

Only if/when: the codebase gets large, we add npm packages that aren't ESM-friendly,
or we want minification for shipping. At that point introduce **Vite** (zero-config,
fast). Not before — it would slow early iteration for no benefit.
