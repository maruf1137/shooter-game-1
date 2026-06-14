# 10 — Audio

Sound is half of "game feel." A gunshot with a punchy sound feels ten times better
than a silent one. We use the **Web Audio API** so we can start with zero asset files
(synthesized sounds) and optionally add samples later for higher quality.

## Approach (`engine/audio.js`)

- One shared `AudioContext`, created/resumed on the first user gesture (the click
  that starts the game) — browsers block audio before interaction.
- A small library of sound functions. Two ways to make sounds, mixable:
  1. **Synthesized** (zero assets): oscillators + noise buffers + envelopes +
     filters. Great for blips, impacts, UI, and even punchy gunshots.
  2. **Samples** (better quality): load `.mp3/.ogg/.wav`, play via buffer sources.
     Free sources: freesound.org, sonniss GDC packs, etc. Drop-in upgrade later.
- A simple **mixer**: master gain + category gains (sfx, ui, ambient/music) so the
  volume settings from [09-hud-and-ui.md](09-hud-and-ui.md) work.

## 3D / positional audio (big immersion win)

Use `PannerNode` (or `PositionalAudio` via Three.js `AudioListener` attached to the
camera) so sounds have **direction and distance**:
- Enemy gunshots/footsteps come from their position → you can hear where threats are.
- Distance attenuation so far sounds are quieter.
- This dramatically improves spatial awareness in fights. Player's own gun can be
  non-positional (always centered).

## Sound list (minimum for a good feel)

| Sound | When | Notes |
|---|---|---|
| Gunshot (player) | every shot | punchy; the most-heard sound — make it good. Layer noise burst + low thump |
| Gunshot (enemy) | enemy fires | positional, slightly different tone so you can distinguish |
| Bullet impact (world) | hitscan hits level | surface-ish: dull thud / metallic ping variants |
| Hit confirm | your shot hits enemy | crisp "ding"; distinct headshot/kill variant |
| Enemy pain / death | enemy damaged / dies | positional |
| Reload | reload start/finish | mechanical clicks; sells the action |
| Dry fire | firing on empty | click — tells the player to reload |
| Player hurt | you take damage | + heartbeat/ low-health loop when critical |
| Footsteps | player & enemies moving | enemy footsteps positional = crucial awareness; subtle for player |
| UI: click/hover, wave start, game over | menus & events | short, clean |
| Ambient bed | during play | low wind/drone loop for atmosphere |
| Music (optional) | menu / combat | a loop; combat stinger on wave start |

## Mixing & polish details

- **Pitch variation**: randomize playback rate slightly per shot/footstep so repeated
  sounds don't feel robotic.
- **Avoid clipping**: many simultaneous gunshots can distort — cap concurrent voices,
  duck/limit on the master bus.
- **Envelopes**: fast attack + short decay for impacts; this is what makes synth
  sounds feel "tight" rather than "beepy."
- **Low-health filter**: optionally low-pass the whole mix + heartbeat when near death
  for tension (classic CoD effect).
- Tie volumes to the settings menu and persist them.

## Acceptance criteria

- Audio starts correctly after the first click (no blocked-context errors).
- Shooting, hitting, reloading, taking damage, and dying all have clear sounds.
- Enemy gunshots/footsteps are positional — you can hear roughly where they are.
- Volume settings (master + categories) and mute work and persist.
- Many rapid sounds don't distort; repeated sounds vary slightly and feel natural.
