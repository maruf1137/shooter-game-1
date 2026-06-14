# 05 — Weapons & Shooting

The gun is on screen 100% of the time and is the core verb of the game. It must
look decent, respond instantly, and hit exactly where the crosshair points.

## Shooting model: hitscan (v1)

Bullets are **instant raycasts**, not physical projectiles. This is what most
fast shooters use for primary weapons — it's accurate, cheap, and feels tight.
(Projectiles/grenades are a stretch goal; see [14-stretch-goals.md](14-stretch-goals.md).)

### How a shot works (`combat/shooting.js`)
1. On fire, cast a ray from the **camera position** along the **camera forward**
   direction (the crosshair is centered, so this is "where you're looking").
2. Use `THREE.Raycaster` against the set of hittable things: enemy colliders + the
   level geometry. Take the **nearest** hit.
3. If it hit an **enemy**:
   - Determine hit region (body vs head) — either by which sub-mesh/box was hit, or
     by comparing hit height to the enemy's head zone → apply **headshot multiplier**.
   - Apply damage (see [08-combat-and-feedback.md](08-combat-and-feedback.md)),
     spawn blood/hit particles, show a **hit marker** on the HUD, play hit sound.
4. If it hit the **level**: spawn an impact decal/spark + puff particle at the point,
   play an impact-surface sound.
5. Always: spawn a **tracer** line + **muzzle flash** + recoil + shell-eject FX
   (see [11-visual-polish.md](11-visual-polish.md)).

### Accuracy & spread
- Base accuracy: perfect ray down the camera forward (centered crosshair).
- Add a **spread cone** that grows with: firing continuously, moving/jumping,
  hip-fire (not aiming). Aiming down sights (ADS) tightens it. Apply spread by
  perturbing the ray direction by a small random angle within the current cone.
- This makes ADS and burst-firing meaningfully better than spraying — core FPS skill.

## Weapon state machine (`player/weapon.js`)

States: `ready → firing → (auto-repeat) → reloading → ready`, plus `empty`.

- **Fire rate**: enforce a cooldown between shots (`60 / rpm` seconds). Support
  full-auto (fire while held, respecting cooldown) and/or semi (one shot per click).
- **Ammo**: `magazine` (current) and `reserve`. Each shot decrements magazine.
  At 0, firing does a dry-click sound and prompts reload.
- **Reload** (R): plays reload animation/timer, then moves rounds from reserve into
  the magazine (respect partial reloads). Can't fire mid-reload; reload cancels on
  fire only after it completes (or support cancel — your call, keep v1 simple).
- **ADS** (right mouse): raise the weapon, narrow FOV slightly (zoom), tighten
  spread, reduce movement speed a touch. Smoothly lerp between hip and ADS poses.

## Recoil (feel)

Two layers, both important:
- **Visual kick**: snap the weapon model + camera pitch up a little per shot, then
  smoothly recover. This is the satisfying "punch."
- **Aim impact**: the kick actually moves your aim (subsequent shots climb), so
  recoil control is a skill. Add slight random horizontal jitter so spray patterns
  aren't perfectly vertical.
- Recovery lerps the camera back toward (but not fully canceling) the accumulated
  recoil so rapid fire drifts realistically. Tune in `config.js`.

## The weapon model (view model)

- v1: build the gun from **primitives** (boxes/cylinders) into a `THREE.Group`,
  parented to the camera so it follows the view. It only needs to read as "a gun."
- Position it bottom-right of the view, slightly forward; this is the classic FPS
  view-model placement.
- Render the view model so it **doesn't clip into walls**: either a separate
  camera/scene layer rendered on top, or a small near-plane + pulling it in when
  close to geometry. v1 simplest: put it on its own render layer drawn after the
  scene with cleared depth (documented trick), or just accept minor clipping early
  and fix in polish.
- **View sway & bob**: the gun lags slightly behind fast mouse turns and bobs with
  movement (variableUpdate, visual only) — sells the weight.
- Upgrade path: swap the primitive group for a free glTF gun model later with zero
  logic changes (the logic lives in `weapon.js`, not the mesh).

## Config knobs (put all in `config.js`)

`rpm`, `damage`, `headshotMultiplier`, `magazineSize`, `reserveAmmo`, `reloadTime`,
`hipSpread`, `adsSpread`, `spreadGrowth`, `spreadRecover`, `recoilPitch`,
`recoilYawJitter`, `recoilRecover`, `adsFov`, `adsTime`.

## Acceptance criteria

- Left click fires at the right rate; bullets hit exactly where the crosshair is.
- Hitting an enemy shows a hit marker + damages them; headshots do more.
- Hitting walls shows an impact; you can tell exactly where you shot.
- Recoil kicks and recovers and makes sustained fire harder to control.
- ADS zooms slightly and is clearly more accurate than hip fire.
- Ammo counts down, dry-fires at empty, reload works and updates the HUD.
- Muzzle flash, tracer, and sound fire on every shot (see polish/audio parts).

The whole loop — see target → aim → shoot → react → reload — must feel *good* before
adding enemies that fight back.
