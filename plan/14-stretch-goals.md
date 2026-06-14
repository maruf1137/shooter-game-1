# 14 — Stretch Goals

Things to add **only after the core game (Milestones 0–8) is complete and fun**.
These are ordered roughly by value-for-effort. Don't start any of them while the
core still has rough edges — a polished small game beats a buggy big one.

## Gameplay depth
- **Multiple weapons** + weapon switching (pistol, SMG, shotgun, sniper, rocket).
  Most logic already exists in `weapon.js`; each gun is mostly a `config` entry +
  a view-model. A shotgun (multi-ray spread) and sniper (high damage, slow, scope)
  add real variety.
- **Projectile weapons & grenades** — needs simple projectile physics (this is where
  a physics lib like **rapier** becomes worth it) + area damage. Throwables add tactics.
- **Pickups & economy** — health, ammo, armor drops; or a between-wave "buy" system
  (CoD Zombies style) for weapons/upgrades. Adds a progression hook.
- **Enemy variety & bosses** — more behaviors (flankers, suicide rushers, snipers,
  a heavy boss with phases). Each new behavior = a few AI states.
- **Killstreaks / abilities** — earn an airstrike, turret, or dash on streaks.
- **Game modes** — finite objective missions, "defend the point," timed survival,
  in addition to endless waves.

## Smarter AI
- **Navmesh / A\* pathfinding** for complex multi-room levels (replaces v1 steering).
  Generate a nav grid from the level data; run A\* for paths.
- **Tactical behaviors** — using cover properly, flanking, suppressing fire,
  retreating when hurt, coordinating as a group.

## Worlds & content
- **Multiple maps** + a map-loading system (level data is already data-driven).
- **Asset upgrade** — swap primitive models for free **rigged glTF** characters
  (Mixamo) and weapon models; add **skeletal animations** (run/idle/shoot/death) via
  Three.js `AnimationMixer`. Big visual leap; the gameplay logic doesn't change.
- **Textured environments**, normal maps, baked lighting for a richer look.
- **Day/night or weather** variations.

## Visual & audio
- **Better animations** (procedural + skeletal blends), ragdoll physics on death.
- **More post-processing** — motion blur, depth of field, SSAO, dynamic LUT grading.
- **Sample-based audio** — replace synth with high-quality recorded SFX + a proper
  music system with combat intensity layers.

## Platform & tech
- **Mobile / touch support** — twin-stick touch controls, auto-fire, responsive UI.
- **Gamepad support** — `Gamepad API`, aim assist.
- **Build pipeline (Vite)** + asset optimization, code splitting, minification for
  shipping a fast-loading production build.
- **Save/progression** — unlocks, stats, leaderboards (local first).

## The big one — Multiplayer
Deliberately last because it's the hardest part of any CoD-like, and roughly as much
work as everything else combined.
- **Networking transport**: WebSockets (simpler) or WebRTC (lower latency, P2P).
- **Authoritative server** (Node) so clients can't cheat; or P2P with a host.
- **State sync**: snapshot interpolation, **client-side prediction**,
  **server reconciliation**, **lag compensation** for hitscan — the genuinely hard,
  deep problems.
- **Matchmaking, lobbies, accounts, anti-cheat** — a whole product on their own.
- Realistic path: start with a tiny 2-player deathmatch over WebSockets to learn the
  fundamentals before attempting anything bigger. Treat multiplayer as a separate
  project built on top of the finished single-player game.

---

## Reminder
Pick stretch goals that make the game **more fun**, not just bigger. After the core
is done, one or two of these (e.g. a second weapon + enemy variety + better models)
will make the biggest difference for the least risk. Save multiplayer for when you're
genuinely ready for it.
