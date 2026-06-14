# 13 — Build Order & Milestones

The exact order to build the game. Each **milestone ends with something playable** and
a little more fun than before. Don't skip ahead — later milestones assume earlier ones
are solid. Tune `config.js` as you go; feel matters more than features.

> Rule: at every milestone, the game runs in the browser. If it doesn't run, finish
> the milestone before starting the next.

---

## Milestone 0 — Project skeleton ▶ *"It runs."*
**Goal:** a served page that opens a 3D scene.
- `index.html` with importmap + canvas + UI overlay root; `styles.css`; `src/main.js`.
- `engine/renderer.js`, `engine/loop.js`: renderer, scene, a lit ground plane + a cube,
  the delta-time/fixed-step loop, resize handling.
- Run via a static server (see [01-tech-stack.md](01-tech-stack.md)).
- ✅ **Done when:** a lit scene renders at 60 fps and resizes correctly.

## Milestone 1 — Look & move ▶ *"I'm standing in a world."*
**Goal:** first-person movement that feels good. (Refs:
[03](03-core-engine.md), [04](04-player-controller.md))
- `engine/input.js`: keyboard + pointer-lock mouse look (clamped pitch).
- `player/controller.js` + `world/collision.js`: WASD, gravity, jump, crouch, sprint,
  capsule-vs-AABB collision against a few test boxes; step-up.
- `player/camera.js`: eye height, subtle head bob.
- `config.js`: movement/look tuning.
- ✅ **Done when:** you walk around, collide with walls, jump, and aiming feels 1:1.
  **Tune until this feels great — it's the foundation.**

## Milestone 2 — Shoot ▶ *"I have a gun and it feels good."*
**Goal:** the core shooting verb. (Ref: [05](05-weapons-and-shooting.md))
- `player/weapon.js`: primitive view-model gun parented to camera, fire rate, ammo,
  reload, ADS, recoil, spread.
- `combat/shooting.js`: hitscan raycast against world; impact point + basic spark.
- Minimal effects: muzzle flash + tracer + a gunshot sound stub.
- Temporary crosshair.
- ✅ **Done when:** clicking fires, hits where you aim, recoils, reloads, and feels punchy.

## Milestone 3 — A real level ▶ *"There's a place to fight in."*
**Goal:** the arena. (Ref: [07](07-level-and-environment.md))
- `world/level.js`: hand-built arena (boxes → meshes + colliders), cover, ramps,
  platforms, bounding walls; export spawn points + colliders.
- `world/lighting.js`: sun + shadows, ambient/hemisphere, fog, sky.
- ✅ **Done when:** a coherent, good-looking arena with solid collision you enjoy moving in.

## Milestone 4 — Enemies that fight ▶ *"It's a game now."*
**Goal:** AI opponents. (Refs: [06](06-enemies-and-ai.md), [08](08-combat-and-feedback.md))
- `enemies/enemy.js`: primitive soldier, capsule movement (reuse collision), head/body
  hit regions, health.
- `enemies/ai.js`: idle→chase→attack→search→dead FSM, line-of-sight, steering +
  obstacle avoidance + separation.
- Enemies shoot the player (hitscan, fair spread, telegraph).
- `combat/damage.js`: damage both ways, headshots, enemy death + score, player death.
- Hook shooting from M2 to damage enemies; add hit-flash + impact particles.
- ✅ **Done when:** enemies chase, navigate, shoot you, take damage, die; you can die.

## Milestone 5 — Game loop & UI ▶ *"A full run, start to finish."*
**Goal:** states + waves + HUD. (Refs: [12](12-game-flow-and-states.md), [09](09-hud-and-ui.md))
- `enemies/spawner.js`: wave spawning, pacing, difficulty ramp, intermissions.
- `state.js` machine: MENU / PLAYING / PAUSED / GAMEOVER + transitions.
- `ui/menus.js`: start, pause, game over (score + best via `localStorage`), settings.
- `ui/hud.js`: crosshair (dynamic + hit markers), health, ammo, score/wave, damage
  indicators, wave banners.
- Health model (regen) + red vignette.
- ✅ **Done when:** menu → play → fight escalating waves → die → game over → replay,
  all clean, with a readable HUD.

## Milestone 6 — Audio pass ▶ *"It sounds like a shooter."*
**Goal:** full sound. (Ref: [10](10-audio.md))
- `engine/audio.js`: context on first click, mixer, synth (and/or sample) sounds.
- Positional audio for enemy guns/footsteps via the camera listener.
- Wire all combat/UI/ambient sounds; volume settings.
- ✅ **Done when:** every action has sound, enemies are audible directionally, mix is clean.

## Milestone 7 — Juice & looks ▶ *"It feels and looks great."*
**Goal:** polish pass. (Ref: [11](11-visual-polish.md))
- Pooled particle system: impacts, blood, death bursts, shells, dust.
- Better muzzle flash + flash light, tracers, decals.
- Screen shake, camera flinch, death slow-mo, enemy death reactions.
- Post-processing: bloom + vignette (+ quality toggle).
- ✅ **Done when:** combat is punchy and cohesive; stable 60 fps under heavy fighting.

## Milestone 8 — Balance, polish, ship ▶ *"It's done and fun."*
**Goal:** make it actually good.
- Tune everything in `config.js`: movement, recoil, damage, enemy fairness, wave ramp,
  spawn pacing, scoring. Playtest a lot.
- Performance pass: pooling, instancing, capped lights/particles, profile frame time.
- Fix edge cases from [12](12-game-flow-and-states.md) (focus loss, resize, reset, lock).
- Optional: enemy variety, a second weapon, pickups, more juice.
- ✅ **Done when:** the Definition of Done in [00-vision-and-scope.md](00-vision-and-scope.md)
  is fully met and it's genuinely fun to play.

---

## Suggested rhythm
- Work milestone by milestone; **playtest at the end of each**.
- Keep `config.js` open — most "make it feel better" work is number-tuning, not new code.
- Commit/save a working version at each milestone so you can always get back to a
  playable state.
- It's fine to start with everything in `main.js` and split into the
  [02-project-structure.md](02-project-structure.md) layout as files grow.
