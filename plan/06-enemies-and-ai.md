# 06 — Enemies & AI

Enemies turn a shooting gallery into a game. They must move believably, threaten the
player, react to being shot, and die satisfyingly — without needing a full pathfinding
engine.

## Enemy representation (`enemies/enemy.js`)

- Same collision body as the player: a **capsule** moved with the shared
  `world/collision.js` (reuse, don't duplicate).
- v1 model: a readable **low-poly figure** from primitives (body box + head sphere/box
  + simple limbs) in a `THREE.Group`, colored so enemies are instantly visible
  against the level. Upgrade to free **rigged glTF** soldiers later (e.g. Mixamo).
- Per-enemy state: `position`, `velocity`, `hp`, `state` (AI), `target` (the player),
  `attackCooldown`, `headBox`/`bodyBox` for hit regions, `alive`.
- A clearly separated **head region** so headshots (from
  [05-weapons-and-shooting.md](05-weapons-and-shooting.md)) work.

## AI state machine (`enemies/ai.js`)

Keep it a small, readable FSM. States:

| State | Behavior | Transition out |
|---|---|---|
| `idle` / `patrol` | Stand or wander near spawn | Sees/hears player → `chase` |
| `chase` | Move toward player, avoid obstacles | In range + line of sight → `attack`; lost player → `search` |
| `attack` | Stop (or strafe), face player, shoot in bursts | Player out of range/LoS → `chase`; took heavy damage → maybe `reposition` |
| `search` | Move to player's last known position, look around | Finds player → `chase`; timeout → `idle` |
| `dead` | Play death, ragdoll/fall, then despawn | — |

Transitions driven by: **line of sight** (raycast from enemy eye to player, blocked
by level = no LoS), **distance**, and **timers**.

### Perception
- **Sight**: raycast enemy→player against level geometry; if unobstructed and within
  a view cone/range, the enemy "sees" the player.
- **Hearing** (optional, cheap, great feel): firing your gun alerts nearby enemies
  even without LoS (emit a `noise` event with a radius).

## Movement & navigation (no full pathfinding for v1)

Full navmesh pathfinding is heavy. For a compact arena, use **steering**:
- **Seek** the player: move along the direction to the target.
- **Obstacle avoidance**: cast a few short rays ahead (left/center/right); if blocked,
  steer toward the open one. Combined with the box-collision resolver, this gets
  enemies around walls in an arena well enough.
- **Separation**: small push-away force between nearby enemies so they don't stack
  into one spot — makes a crowd read as individuals.
- **Strafing** in `attack` (orbit the player a bit) makes them harder to hit and
  feels alive.

> If the level gets maze-like, upgrade to a **navmesh / A\*** on a grid
> ([14-stretch-goals.md](14-stretch-goals.md)). For an arena, steering is enough and
> far simpler.

## Attacking the player

- Enemies use **hitscan** too (symmetry with the player, cheap): when in `attack`,
  on each attack-cooldown tick, raycast toward the player with **deliberate
  inaccuracy** (a spread cone) so they're beatable and fair.
- Give a brief **telegraph** before firing (a wind-up, muzzle flash) so getting hit
  always feels earned, not random.
- Damage the player on hit (see [08-combat-and-feedback.md](08-combat-and-feedback.md)),
  trigger a directional damage indicator and hit sound.
- **Fairness tuning** lives in `config.js`: enemy accuracy, fire interval, damage,
  reaction time, max number shooting at once. The art of fun AI is making it *seem*
  competent while staying beatable. Consider capping how many enemies attack
  simultaneously (others reposition) — a classic trick that keeps fights readable.

## Reacting to damage & death

- On hit: **flash** the enemy white for a frame, spawn blood/impact particles, play
  a pain sound, and apply a tiny knockback/flinch. Strong feedback = satisfying.
- On death (`hp <= 0`): switch to `dead`, stop AI, play a death reaction (fall over /
  simple ragdoll tip-over / scale-out), spawn particles, award **score**, emit a
  `kill` event, then despawn after a short delay (or leave a body that fades).
- Pool/remove dead enemies from the active update list for performance.

## Spawning & waves (`enemies/spawner.js`)

- **Spawn points** placed around the level edges / out of direct sight.
- **Wave logic**: each wave defines how many enemies, which types, and spawn cadence.
  Don't dump them all at once — trickle them so the fight has pacing.
- **Difficulty ramp**: later waves → more enemies, faster spawns, tougher/ accurate
  variants, maybe new enemy types.
- Round ends when all wave enemies are dead → short breather → next wave (announced
  on the HUD). Ties into [12-game-flow-and-states.md](12-game-flow-and-states.md).

### Enemy variety (cheap, high impact)
Start with one type, then add variants by tweaking stats + color/size:
- **Grunt** — baseline.
- **Rusher** — fast, low HP, melee/close range; pressures the player.
- **Heavy** — slow, high HP, hits hard; a priority target.
- **Sniper/Shooter** — stays back, accurate, forces you to take cover.

Each is mostly a `config` entry, not new code.

## Acceptance criteria

- Enemies notice the player via line of sight, chase, and navigate around walls.
- They stop and shoot with fair, beatable accuracy and telegraphed attacks.
- Getting shot by you visibly hurts them (flash + particles) and they die well.
- They don't clump into one point, clip through walls, or get permanently stuck.
- Waves spawn with pacing, ramp in difficulty, and the round advances correctly.
- Fights feel threatening but fair — you can read where threats are and respond.
