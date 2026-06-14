# 09 — HUD & UI

The HUD communicates the game state at a glance; menus frame the experience. We build
the UI as an **HTML/CSS DOM overlay** on top of the canvas — far easier to style and
lay out than drawing UI in WebGL, and it looks crisp at any resolution.

## Why DOM overlay (not in-canvas UI)

- CSS gives us clean text, layout, transitions, and responsiveness for free.
- Keeps UI code (`ui/hud.js`, `ui/menus.js`) cleanly separated from rendering.
- The overlay is a positioned `<div>` stack above the `<canvas>`; the crosshair and
  HUD elements are absolutely positioned. Pointer events pass through to the canvas
  during play (`pointer-events: none` on the HUD layer), and are enabled on menus.

## HUD elements (during play)

- **Crosshair**: centered, dynamic — expands with spread/movement, tightens on ADS,
  brief **hit marker** overlay on hits (X shape), distinct on kill/headshot. The
  crosshair *is* the aiming feedback, so make its states clear.
- **Health**: a bar or numeric value, bottom-left; turns red/pulses when low. Plus
  the screen-edge red vignette driven by [08-combat-and-feedback.md](08-combat-and-feedback.md).
- **Ammo**: bottom-right, `magazine / reserve` (e.g. `24 / 90`); flashes/greys when
  empty; shows a "RELOAD" prompt at empty.
- **Score & wave**: top corner — current score, wave number, enemies remaining.
- **Directional damage indicators**: arcs around the screen edge pointing to attackers.
- **Kill feed / streak** (optional): small text confirming kills / combo multiplier.
- **Wave announcements**: a brief centered banner ("WAVE 3") between rounds.
- **Low-ammo / low-health warnings**: subtle pulsing cues.

Keep it **minimal and unobtrusive** — CoD HUDs are clean. Don't clutter the center.

## How the HUD updates (`ui/hud.js`)

- The HUD **reads `state`** and **listens to `events`** (`hit`, `kill`, `damage`,
  `reload`, `waveStart`) — it never drives gameplay (see
  [02-project-structure.md](02-project-structure.md)).
- Update cheap DOM text/styles in the `variableUpdate` step or via event callbacks;
  avoid rebuilding DOM every frame (mutate existing nodes, toggle CSS classes).
- Use CSS transitions/animations for marker pops, vignette fades, and banners so it
  feels lively without per-frame JS work.

## Menus & screens (`ui/menus.js`)

Driven by `state.mode`:
- **Start menu**: title, "Click to Play," controls list, options (sensitivity, FOV,
  volume, quality). Clicking play requests pointer lock and sets `mode = 'playing'`.
- **Pause** (Esc / pointer-lock lost): dimmed overlay, Resume / Restart / Settings.
  Game logic halts (loop skips `fixedUpdate`). Resume re-locks the pointer.
- **Game over**: final score, best score, kills, wave reached, "Play Again." Saves
  best to `localStorage`.
- **Settings**: sensitivity slider, FOV, master volume, quality toggle (shadows/post
  on/off for weaker machines). These write into `config.js` live.

## Options that matter for "feel" and accessibility

- **Mouse sensitivity** + invert-Y — essential; players expect to set this.
- **FOV slider** — comfort and preference.
- **Volume** + mute.
- **Quality toggle** — lets the game run on weaker hardware (turn off shadows/post).

## Visual style of the UI

- Cohesive with the game: a clean, slightly militaristic/tech aesthetic — thin lines,
  a single accent color, a readable sans-serif, subtle glow/transitions.
- High contrast so it's legible over any scene; semi-transparent panels for menus.

## Acceptance criteria

- During play you can always read health, ammo, score/wave, and where threats are.
- The crosshair reflects spread/ADS and pops on hits/kills/headshots.
- Menus (start/pause/game-over/settings) all work and transition cleanly via `mode`.
- Pointer lock integrates correctly: play locks it, Esc pauses, resume re-locks.
- Settings (sensitivity, FOV, volume, quality) take effect immediately.
- The HUD never blocks gameplay input and stays at 60 fps.
