# 08 — Combat & Feedback

The rules that tie shooting, enemies, and the player together — health, damage, and
the feedback that makes every hit and death *readable*. Good feedback is what makes
combat feel fair and satisfying.

## Health & damage model (`combat/damage.js`)

- Both player and enemies have `hp` / `maxHp`.
- Damage is applied through one function: `applyDamage(target, amount, info)` where
  `info` carries the source, hit point, direction, and whether it was a headshot.
- **Headshots**: multiply damage (e.g. ×2–3). Define head regions on enemies
  (see [06-enemies-and-ai.md](06-enemies-and-ai.md)).
- **Falloff** (optional): hitscan damage reduces past a range so long shots do less —
  encourages closing distance. Keep optional for v1.
- Death when `hp <= 0` → emit `kill` (enemy) or trigger player death.

## Player health & regeneration

Pick a model (CoD-style is regen):
- **Regenerating health** (modern CoD): taking damage tints the screen red at the
  edges; if you avoid damage for a few seconds, health regenerates. Forgiving, keeps
  pace up. **Recommended for v1.**
- *Alternative:* health packs / armor pickups (more old-school) — stretch option.
- On taking damage: red vignette intensity scales with how low HP is, screen shake,
  hurt sound, and a **directional damage indicator** showing where it came from.

## Feedback when YOU hit something (`combat/effects.js`)

Every shot must give instant, clear feedback:
- **Hit marker**: a small crosshair flourish (the classic "X") when your bullet hits
  an enemy; a distinct stronger marker + sound on a **kill**; special tone on headshot.
- **Impact particles**: blood/spark burst at the hit point on an enemy; dust/spark
  on the world.
- **Enemy hit-flash**: enemy flashes white/red for one frame.
- **Damage numbers** (optional, arcadey): floating numbers at the hit point. Toggle
  in config — fits the "juicy" feel, skip if you want grounded.
- **Sound**: a crisp hit confirmation sound (very important for game feel).

## Feedback when you GET hit
- Directional indicator (an arc/arrow on the HUD pointing to the attacker).
- Screen-edge red vignette + brief screen shake + camera flinch.
- Distinct "taking damage" sound; a heartbeat/low-health audio cue when critical.

## Kill & death handling

- **Enemy death**: award score (more for headshots, tougher enemies, streaks),
  play death reaction + particles + sound, update the kill feed/score on the HUD,
  emit `kill` so the spawner/round logic and audio react.
- **Player death**: `state.mode = 'gameover'`. Trigger a brief slow-motion + desaturate,
  drop the camera, then show the game-over screen with score/best
  (see [12-game-flow-and-states.md](12-game-flow-and-states.md)). Save best score to
  `localStorage`.

## Scoring

- Points per kill, bonus for headshots and tougher enemies.
- Optional **streak/combo** multiplier that grows with fast consecutive kills and
  resets if you take damage or pause — rewards aggressive skilled play.
- Track `score`, `kills`, `wave`, and `bestScore` (persisted) in `state`.

## The feedback checklist (apply to every combat event)

For each event ask: does the player get **visual + audio + (optional) haptic-ish
camera** feedback within the same frame? If any combat action has no feedback, it
feels broken. The mapping:

| Event | Visual | Audio | Camera |
|---|---|---|---|
| You fire | muzzle flash, tracer | gunshot | recoil kick |
| You hit enemy | hit marker, blood, flash | hit ding | — |
| You headshot | special marker, bigger fx | distinct ding | — |
| You kill | kill marker, death fx | kill sound | — |
| You get hit | red vignette, dir indicator | hurt sound | shake/flinch |
| You reload | weapon anim | reload sound | — |
| Low health | pulsing red edges | heartbeat | — |

## Acceptance criteria

- Damage, headshots, and death work for both player and enemies and feel consistent.
- Every combat event has immediate, readable feedback per the table above.
- You always know your health, when/where you're being hurt, and when you've hit/killed.
- Player death and scoring resolve cleanly into the game-over flow with persisted best.
