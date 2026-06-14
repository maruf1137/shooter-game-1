# 3D Browser FPS — Call of Duty–style (solo-buildable)

A real, fully functional first-person shooter that runs in the browser: mouse-look
aiming, satisfying gunplay, AI enemies that fight back, a hand-built arena, waves,
HUD, sound, and polish. Single-player vs bots (no networking in v1) — chasing the
*feeling* of CoD at a scope one person can finish.

## The full plan lives in [`plan/`](plan/), split part by part

Read it in order — the numbers are also the build order:

1. [README — index & guiding principles](plan/README.md)
2. [00 — Vision & scope](plan/00-vision-and-scope.md)
3. [01 — Tech stack](plan/01-tech-stack.md)
4. [02 — Project structure](plan/02-project-structure.md)
5. [03 — Core engine](plan/03-core-engine.md)
6. [04 — Player controller](plan/04-player-controller.md)
7. [05 — Weapons & shooting](plan/05-weapons-and-shooting.md)
8. [06 — Enemies & AI](plan/06-enemies-and-ai.md)
9. [07 — Level & environment](plan/07-level-and-environment.md)
10. [08 — Combat & feedback](plan/08-combat-and-feedback.md)
11. [09 — HUD & UI](plan/09-hud-and-ui.md)
12. [10 — Audio](plan/10-audio.md)
13. [11 — Visual polish](plan/11-visual-polish.md)
14. [12 — Game flow & states](plan/12-game-flow-and-states.md)
15. [13 — Build order & milestones](plan/13-build-order-and-milestones.md)
16. [14 — Stretch goals](plan/14-stretch-goals.md)

## TL;DR

- **Tech:** Three.js + vanilla JS (ES modules), no build step (CDN importmap),
  custom lightweight collision, Web Audio sound, primitive art first.
- **Run it:** serve the folder (`python3 -m http.server 8000`) and open localhost.
- **Build path:** 9 milestones, each ending in something playable — see
  [13-build-order-and-milestones.md](plan/13-build-order-and-milestones.md).
- **Start here:** [Milestone 0 + 1](plan/13-build-order-and-milestones.md) — get
  movement and mouse-look feeling great before anything else.

When you're ready, say the word and I'll start building from Milestone 0.
