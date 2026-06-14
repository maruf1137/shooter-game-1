# 02 — Project Structure

A clear module layout so each system stays small and testable. One responsibility
per file. Systems communicate through a shared game state object and simple events,
not by reaching deep into each other.

## Folder layout

```
3d-cod-game/
├── index.html            # entry: importmap, canvas, UI overlay root
├── styles.css            # HUD / menu CSS (DOM overlay on top of the canvas)
├── src/
│   ├── main.js           # bootstrap + top-level game state machine
│   ├── config.js         # all tunable constants in one place
│   ├── state.js          # shared game state object + simple event bus
│   │
│   ├── engine/
│   │   ├── renderer.js   # WebGLRenderer, resize handling
│   │   ├── loop.js       # requestAnimationFrame loop, delta time, fixed step
│   │   ├── input.js      # keyboard/mouse state, pointer lock
│   │   └── audio.js      # Web Audio context + sound functions
│   │
│   ├── world/
│   │   ├── level.js      # builds the map geometry, returns colliders
│   │   ├── lighting.js   # lights, fog, skybox, ambient mood
│   │   └── collision.js  # capsule-vs-AABB resolution, ground/step logic
│   │
│   ├── player/
│   │   ├── controller.js # movement, gravity, jump, crouch, sprint
│   │   ├── camera.js     # first-person camera, head bob, view sway
│   │   └── weapon.js     # weapon model, fire/reload, recoil, ammo
│   │
│   ├── enemies/
│   │   ├── enemy.js      # one enemy: model, health, movement
│   │   ├── ai.js         # state machine (idle/chase/attack/dead)
│   │   └── spawner.js    # wave logic, spawn points, difficulty ramp
│   │
│   ├── combat/
│   │   ├── shooting.js   # hitscan raycast, damage application, headshots
│   │   ├── damage.js     # health changes, death handling
│   │   └── effects.js    # muzzle flash, tracers, impact particles, shake
│   │
│   └── ui/
│       ├── hud.js        # crosshair, health, ammo, score, hit markers
│       └── menus.js      # start menu, pause, game over screens
└── plan/                 # this folder
```

> Start simpler if you want: it's fine to begin with everything in `main.js` and
> split files out as they grow. But this is the target shape, and
> [13-build-order-and-milestones.md](13-build-order-and-milestones.md) builds toward it.

## Key shared modules

### `config.js` — one home for all tuning numbers
Movement speed, gravity, jump height, fire rate, damage, mag size, enemy health,
spawn rates, mouse sensitivity, FOV, etc. Keeping these in one file makes the game
**feel-tunable** without hunting through logic. Good game feel = lots of iterating
on these numbers, so make that easy.

### `state.js` — the single source of truth
A plain object holding the live game state plus a tiny event emitter:

```js
export const state = {
  mode: 'menu',          // 'menu' | 'playing' | 'paused' | 'gameover'
  score: 0,
  wave: 1,
  player: { hp: 100, maxHp: 100, ammo: 30, reserve: 90, ... },
  enemies: [],           // active enemy instances
  time: 0, dt: 0,
};
export const events = createEmitter(); // on/off/emit for 'hit', 'kill', 'damage', ...
```

Systems read/write `state` and fire events (`events.emit('kill', enemy)`); the HUD
and audio listen for those events. This decouples gameplay from presentation.

## Module dependency rules (keep it clean)

- `engine/*` knows nothing about gameplay — it's reusable plumbing.
- `world`, `player`, `enemies`, `combat` depend on `engine`, `config`, `state`.
- `ui` only **reads** `state` and **listens** to `events`; it never drives gameplay.
- No circular imports: if A needs B and B needs A, route it through `state`/`events`.

## The frame, end to end (how the pieces connect)

Each tick, `loop.js` calls an `update(dt)` that runs in this order:

1. `input` — snapshot keys/mouse this frame
2. `player.controller` — move + collide the player
3. `player.weapon` — handle firing/reload, apply recoil
4. `combat.shooting` — resolve any shots fired this frame (raycast → damage)
5. `enemies` — update AI, move + collide enemies, let them shoot
6. `combat.damage` — apply queued damage, handle deaths
7. `spawner` — spawn waves / check round end
8. `effects` — advance particles, muzzle flash, screen shake
9. `camera` — apply head bob / sway / recoil offset
10. `renderer.render(scene, camera)`
11. `hud` — refresh DOM HUD from `state`

Keeping this order fixed avoids one-frame ordering bugs (e.g., shooting before the
camera has moved).
