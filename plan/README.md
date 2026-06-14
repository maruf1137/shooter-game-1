# 3D Browser FPS — Project Plan

A solo-buildable, fully functional first-person shooter that runs in any modern
browser. The goal is the **feeling** of a Call of Duty–style shooter — fast
mouse-look aiming, satisfying gunplay, enemies that fight back, a real level to
move through — at a scope one person can actually finish.

This plan is split into focused parts. Read them in order; each part builds on
the previous one. The numbers are also the rough build order.

## How this plan is organized

| File | What it covers |
|---|---|
| [00-vision-and-scope.md](00-vision-and-scope.md) | What we're making, what we're explicitly NOT making, the bar for "done" |
| [01-tech-stack.md](01-tech-stack.md) | Three.js, no-build setup, how to run it, key libraries |
| [02-project-structure.md](02-project-structure.md) | Folder layout, modules, and how files talk to each other |
| [03-core-engine.md](03-core-engine.md) | Renderer, scene, camera, the game loop, delta time, input |
| [04-player-controller.md](04-player-controller.md) | FPS movement, pointer-lock mouse look, gravity, jump, collision |
| [05-weapons-and-shooting.md](05-weapons-and-shooting.md) | Hitscan shooting, recoil, reload, ammo, weapon model & sway |
| [06-enemies-and-ai.md](06-enemies-and-ai.md) | Enemy bots, AI state machine, navigation, attacking, spawning |
| [07-level-and-environment.md](07-level-and-environment.md) | Map layout, geometry, cover, lighting, skybox |
| [08-combat-and-feedback.md](08-combat-and-feedback.md) | Health, damage, hit markers, damage direction, death/respawn |
| [09-hud-and-ui.md](09-hud-and-ui.md) | Crosshair, health/ammo HUD, score, menus, pause |
| [10-audio.md](10-audio.md) | Gunshots, hits, footsteps, ambient — synthesized + sample options |
| [11-visual-polish.md](11-visual-polish.md) | Muzzle flash, tracers, particles, screen shake, post-processing |
| [12-game-flow-and-states.md](12-game-flow-and-states.md) | Start menu → playing → game over, wave/round progression |
| [13-build-order-and-milestones.md](13-build-order-and-milestones.md) | The step-by-step order to build everything, with checkpoints |
| [14-stretch-goals.md](14-stretch-goals.md) | What to add only after the core is fun (multiplayer, weapons, maps) |
| [15-roadmap-next.md](15-roadmap-next.md) | **Working queue** of post-v1 features — we execute these one by one |

## The guiding principle

> **Always have something playable.** After every milestone in
> [13-build-order-and-milestones.md](13-build-order-and-milestones.md) the game
> should run and be a little more fun than before. We never spend a week on a
> system we can't play.

## Quick mental model of the game

You spawn in a small arena-style level. Enemies spawn at the edges and hunt you.
You move with WASD, look/aim with the mouse, shoot with left click, reload with
R. Kills give score; waves get harder. Run out of health → game over → restart.
This is single-player vs. AI bots — **no networking** in the core game.
