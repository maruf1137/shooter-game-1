# 00 — Vision & Scope

## The vision

A browser game that **feels** like a modern military shooter in the moment-to-moment
loop: you hold a gun, you look around with the mouse, you aim down at enemies, you
shoot, things react, you reload, you survive. It should feel responsive, weighty,
and alive — not a tech demo.

We are chasing the *feeling*, not the *content scale*, of Call of Duty.

## What "perfect as possible" means here

The user asked for it to be "fully functional, logical, every step and move correct,
interactive, and visually appealing." We hold ourselves to these concrete bars:

- **Responsive controls** — input has no perceptible lag; aiming feels 1:1 with the mouse.
- **Logical movement** — you can't walk through walls, fall through the floor, or
  fly; gravity, jumping, and collision all behave the way a player expects.
- **Real combat** — bullets hit where the crosshair points, enemies take damage,
  die, and can damage you back. Every shot has clear cause and effect.
- **Readable feedback** — you always know your health, ammo, when you hit something,
  when you got hit, and from which direction.
- **No dead ends** — the game always recovers: death leads to a clean game-over and
  restart; pausing works; the menu works.
- **Looks good** — coherent art direction (see below), proper lighting, smooth
  60 fps on a normal laptop, and "juice" (muzzle flash, particles, screen shake).

## Art direction (decided up front to avoid the asset trap)

**Stylized low-poly / clean-geometric**, not photorealistic. This is the single
most important scoping decision for a solo dev.

- Levels built from simple shapes (boxes, ramps) with flat or lightly textured
  materials and strong lighting.
- Enemies as readable low-poly figures (can start as capsule/box "soldiers" and be
  upgraded to free rigged models later).
- The gun is the one thing we make look good (it's on screen 100% of the time).
- Mood comes from **lighting, fog, color grading, and effects**, not from
  high-detail textures we don't have time to make.

This keeps us at zero or near-zero external assets to start, and still looks
intentional and attractive.

## In scope (the core game)

- First-person camera with pointer-lock mouse look
- WASD movement, sprint, crouch, jump, gravity, world collision
- One solid primary weapon (hitscan rifle) with recoil, reload, ammo
- Hitscan shooting with accurate hit detection and headshot bonus
- Enemy AI bots: chase, take cover-ish, shoot at the player, die
- A hand-built level/arena with walls, cover, and verticality
- Health, damage, death, respawn/game-over
- Wave-based progression with rising difficulty
- HUD (health, ammo, crosshair, score, hit markers, damage indicators)
- Start menu, pause, game-over/restart
- Sound effects and ambient audio
- Visual polish: muzzle flash, tracers, impact particles, screen shake, post-fx

## Explicitly OUT of scope (for the first complete version)

These are the things that turn a finishable solo project into a multi-year team
project. We deliberately cut them now and revisit in
[14-stretch-goals.md](14-stretch-goals.md):

- **Multiplayer / networking** — by far the hardest part of a CoD-like; single-player vs bots only.
- **Large open maps / multiple maps** — one well-made arena first.
- **Many weapons / attachments / progression systems** — one great gun first, more later.
- **Cutscenes, story campaign, voice acting**
- **Advanced animation rigs / mocap** — primitive or free-rigged models only.
- **Anti-cheat, accounts, matchmaking, servers**

## Definition of done (v1)

The player can open the URL, click play, and:
1. Move and look around a 3D level that feels solid.
2. Shoot a gun that feels good and reliably hits what the crosshair is on.
3. Fight enemies that meaningfully threaten them.
4. Survive escalating waves, see their score, die, and restart — all without bugs.
5. The whole thing looks and sounds cohesive and runs smoothly.

If all five are true, v1 is done. Everything else is stretch.
