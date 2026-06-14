# 15 — Roadmap: What's Next (post-v1)

The core game (Milestones 0–8) is **complete and fully playable**. This file is the
working queue for everything after that. We execute these **one at a time**, top to
bottom (reorder freely). Check items off as they ship.

> Status legend: `[ ]` todo · `[~]` in progress · `[x]` done

## ✅ Already done (v1 core)

- [x] M0–M3: engine, FPS movement/collision, shooting, arena level
- [x] M4: enemies + AI (sight, chase, attack) + damage/death
- [x] M5: mission mode — 5 waves (more enemies each wave), win/lose, menus
- [x] M6: positional audio, footsteps, ambient, mute
- [x] M7: bloom, ambient dust, death slow-mo, screen shake
- [x] M8: settings (sensitivity/FOV/volume/quality), best score
- [x] Feel fixes: scope red-dot, auto-reload, hold-to-run + RUN indicator,
      wave difficulty by enemy count

---

## 🔧 The queue (execute one by one)

### 1. [x] Enemy variety
Distinct enemy types that appear in later waves (config-driven presets in
`config.enemyTypes`, mix per wave in `mission.js` `WAVE_MIX`).
- **Grunt** (red) — baseline.
- **Rusher** (yellow, smaller) — fast, low HP, charges into your face, fires rapidly up close.
- **Heavy** (orange, bigger) — slow, 260 HP, hits hard, worth the most score.
- Each type scales its model + collision size; per-type score. Rushers appear from
  wave 2, heavies from wave 3, with a nastier blend each wave.
- *Done:* later waves contain a readable mix; each type fights differently.

### 2. [x] More weapons + weapon switching
Four weapons as slots, switchable with **1–4 keys or the mouse wheel**. Each is a
config entry (`config.weapons`) with its own view-model, ammo, recoil, spread, and
ADS zoom. HUD shows the current weapon name.
- **Rifle** — full-auto baseline.
- **Pistol** — semi-auto backup, fast reload, big reserve.
- **Shotgun** — 9-pellet spread, devastating up close, slow fire.
- **Sniper** — one-shot-kill body damage, slow, heavy scope zoom (adsFov 22).
- *Done:* each weapon tracks its own ammo; switching swaps model + stats; resupply
  and ammo drops apply per weapon; HUD shows the active gun.

### 3. [ ] Difficulty selector (Easy / Normal / Hard)
A choice on the start menu that scales enemy count, damage, and player regen.
Persist the choice with the other settings.
- *Acceptance:* picking a difficulty noticeably changes the challenge; remembered across reloads.

### 4. [x] Juice & feedback pass
- **HEADSHOT** popup + distinct sound on headshot kills.
- **Kill-streak** counter on the HUD (consecutive kills within 3.5s) + score bonus.
- **Low-health** heartbeat audio + pulsing red vignette under 30% HP.
- **Low-ammo** warning beep + amber pulsing ammo counter when nearly out.
- *Done:* big moments are rewarded; the player always senses their state.

### 5. [ ] Real 3D models (gun + soldiers)
Swap primitives for free CC0 glTF models. **Requires the user to supply/choose the
files** (drop into an `assets/` folder) so scale/placement is tuned *with live
visual feedback* — the safe way, after the earlier auto-scale issue.
- Soldier (rigged + animated) for enemies; rifle model for the view-model.
- The glTF code path already exists (`enemy.js` `MODELS_ENABLED`, `assets.js`).
- *Acceptance:* models render at correct scale/orientation; animations play; no perf drop.

### 6. [x] A second map
Two maps, chosen on the start menu (MAP: Arena / Compound):
- **Arena** — the original open layout with crates, stair platform, pillars.
- **Compound** — a central walled building with doorways + a roof reachable by a
  ramp, surrounded by low cover; tighter, more tactical fights.
- Both maps build at boot and toggle (no rebuild); the selected map applies at game start.
- *Done:* a distinct second arena selectable from the menu.

### 7. [ ] Platform input options
- Gamepad support (Gamepad API + aim assist).
- Mobile/touch controls (twin-stick + auto-fire) and responsive UI.
- *Acceptance:* playable with a controller and/or on a phone.

---

## 🟥 Deferred (big, separate project)

### Multiplayer
Roughly as much work as everything above combined: networking transport,
authoritative server, state sync / client-side prediction / lag compensation,
matchmaking, anti-cheat. Build it **on top of** the finished single-player game,
only if we really want it. See [14-stretch-goals.md](14-stretch-goals.md).

---

## How we'll work
1. Pick the top unchecked item.
2. Build it, the user playtests, we tune.
3. Mark it `[x]` and move to the next.
