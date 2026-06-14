# 12 — Game Flow & States

How the game begins, runs, pauses, ends, and progresses. A clean top-level state
machine keeps everything predictable and bug-free.

## Top-level state machine (`main.js` + `state.mode`)

```
            click Play
   MENU ───────────────▶ PLAYING ◀────────┐
    ▲                    │  ▲   │          │ resume (re-lock pointer)
    │ Quit               │  │   │ Esc /    │
    │                    │  │   │ lost lock│
    │           player   │  └───┴── PAUSED ┘
    │           dies     │
    └──────── GAMEOVER ◀─┘
        Play Again
```

States:
- **MENU** — start screen; loop renders the scene (or a backdrop) but runs no gameplay.
- **PLAYING** — full `fixedUpdate` + `variableUpdate`; pointer locked.
- **PAUSED** — gameplay frozen (`fixedUpdate` skipped), overlay shown, pointer free.
- **GAMEOVER** — gameplay stopped, results shown, best score saved.

Transitions live in one place; each transition does explicit enter/exit work
(lock/unlock pointer, show/hide overlay, reset or freeze systems). Centralizing this
prevents the classic "stuck between states" bugs.

## Starting a run

1. From MENU, "Click to Play" → request pointer lock, `mode = 'playing'`.
2. Reset/initialize run state: player hp/ammo full, score 0, wave 1, clear enemies,
   place player at `playerSpawn`, start wave 1 via the spawner.
3. Resume the `AudioContext` on this gesture (see [10-audio.md](10-audio.md)).

## Pausing

- Triggered by Esc or the browser releasing pointer lock (handle both — see
  [03-core-engine.md](03-core-engine.md)).
- Freeze gameplay, show pause overlay (Resume / Restart / Settings).
- Resume re-requests pointer lock and returns to PLAYING. Restart re-inits a run.

## Wave / round progression (the core game loop)

This is the progression spine; details of spawning are in
[06-enemies-and-ai.md](06-enemies-and-ai.md).

1. **Wave start**: announce "WAVE N" banner + stinger; spawner begins trickling that
   wave's enemies.
2. **Combat**: player fights; HUD shows enemies remaining.
3. **Wave clear**: when all wave enemies are dead → short **intermission** (breather,
   maybe partial heal/ammo resupply, score tally).
4. **Ramp**: next wave has more/tougher enemies (count, speed, accuracy, new types).
5. Repeat indefinitely (endless survival) — score and wave climb until the player dies.

> v1 = **endless wave survival** (simplest satisfying structure). A finite mission/
> objective mode is a stretch goal ([14-stretch-goals.md](14-stretch-goals.md)).

### Optional between-wave systems (nice, not required for v1)
- Pickups (health/ammo) spawn during intermission.
- A simple "buy/upgrade" beat (more ammo, a second weapon) — adds depth, defer it.

## Player death → game over

1. Player hp ≤ 0 → trigger death sequence: brief slow-mo + desaturate, drop camera,
   death sound (see [08-combat-and-feedback.md](08-combat-and-feedback.md)).
2. `mode = 'gameover'`; stop gameplay, release pointer.
3. Show results: score, best (from `localStorage`), kills, wave reached.
4. **Save best score** if beaten.
5. "Play Again" → full reset → PLAYING. "Menu" → MENU.

## Persistence (`localStorage`)

- Best score, and settings (sensitivity, FOV, volume, quality) so they survive reloads.
- Load on boot; write on change / on game over.

## Edge cases to handle (these are where polish shows)

- Tab loses focus mid-fight → auto-pause (don't let enemies kill an AFK player; also
  pointer lock is lost anyway).
- Window resize at any state → handled by the renderer (03).
- Restarting must fully reset state (no leftover enemies, particles, score, timers) —
  one `resetRun()` that clears everything.
- Re-entering pointer lock after the browser drops it → resume cleanly.
- Audio context suspended/resumed with pause.

## Acceptance criteria

- All four states transition cleanly in both directions; no stuck states.
- A full run works end to end: menu → play → fight waves → die → game over → replay.
- Waves announce, spawn with pacing, clear, and ramp in difficulty.
- Pause/resume (Esc and lost-lock) work, including audio and pointer lock.
- Best score and settings persist across reloads.
- Restart fully resets the game with no leftovers.
