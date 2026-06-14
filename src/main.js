// main.js — bootstrap + game state machine (Milestone 5: mission mode, menus).
import * as THREE from 'three';
import { createRenderer } from './engine/renderer.js';
import { createInput } from './engine/input.js';
import { startLoop } from './engine/loop.js';
import { createAudio } from './engine/audio.js';
import { createPostFX } from './engine/postfx.js';
import { preloadAssets, loadGLTF, MODEL_PATHS } from './engine/assets.js';
import { setupLighting } from './world/lighting.js';
import { createAmbientDust } from './world/ambient.js';
import { buildLevel, MAPS } from './world/level.js';
import { createPlayer, updatePlayer, applyCamera } from './player/controller.js';
import {
  createWeapon, updateWeapon, animateWeapon, setGunModel,
  switchWeapon, cycleWeapon, resetWeapons, resupplyWeapons, addReserve,
} from './player/weapon.js';
import { createEffects } from './combat/effects.js';
import { createPickups } from './combat/pickups.js';
import { updateEnemy, hitEnemy } from './enemies/enemy.js';
import { createMission } from './enemies/mission.js';
import { createHUD } from './ui/hud.js';
import { createSettings } from './ui/settings.js';
import { CONFIG } from './config.js';

const { renderer, scene, camera } = createRenderer();
const input = createInput(renderer.domElement);
const audio = createAudio();
const hud = createHUD();

setupLighting(scene);
const dust = createAmbientDust(scene);

// build every map once; show one at a time (toggling avoids rebuild/ref issues)
const maps = MAPS.map((m) => buildLevel(scene, m.id));
maps.forEach((lv, i) => { lv.group.visible = i === 0; });
let mapIndex = 0;
let level = maps[0];
const player = createPlayer(level.playerSpawn);
const weapon = createWeapon(camera);

// swap in the real glTF gun models for the first-person view-model
weapon.order.forEach((key, i) => {
  loadGLTF(MODEL_PATHS[`gun_${key}`])
    .then((g) => setGunModel(weapon, i, g))
    .catch((e) => console.warn(`[gun] ${key} failed to load`, e));
});
const effects = createEffects(scene);
const pickups = createPickups(scene);
scene.add(camera);

const postfx = createPostFX(renderer, scene, camera);
window.addEventListener('resize', () => postfx.setSize(window.innerWidth, window.innerHeight));

// settings panel — applies live and persists to localStorage
createSettings((s) => {
  CONFIG.mouseSensitivity = s.mouseSensitivity;
  CONFIG.invertY = s.invertY;
  CONFIG.fov = s.fov;
  audio.setVolume(s.volume);
  postfx.setEnabled(s.bloom);
});

// best score (persisted)
const BEST_KEY = 'neonops_best';
let best = Number(localStorage.getItem(BEST_KEY)) || 0;
hud.setBest(best);

const enemiesRoot = new THREE.Group();
scene.add(enemiesRoot);
const enemies = [];
// animated KayKit characters (enemy/hazmat/soldier); fill in async, primitives until ready
const assets = preloadAssets(['enemy', 'hazmat', 'soldier']);
const mission = createMission(enemiesRoot, assets);

const shootTargets = [level.group, enemiesRoot];
const losTargets = [level.group];

function applyMap(i) {
  maps[mapIndex].group.visible = false;
  mapIndex = i;
  level = maps[i];
  level.group.visible = true;
  shootTargets[0] = level.group;
  losTargets[0] = level.group;
}

const game = { score: 0, streak: 0, streakTimer: 0 };
let heartbeatTimer = 0;
let lowAmmoWarned = false;

const enemyCtx = {
  effects,
  audio,
  losTargets,
  shooters: new Set(),
  canShoot: (e) => enemyCtx.shooters.has(e),
  onPlayerHit: () => {},
  onPlayerDeath: () => startDying(),
};
mission.onVictory = () => setMode('victory');
// full ammo resupply (all weapons) at the start of every wave
mission.onWaveStart = () => resupplyWeapons(weapon);

// --- state machine: 'menu' | 'playing' | 'dying' | 'paused' | 'gameover' | 'victory' ---
let mode = 'menu';
let dyingTimer = 0;

// brief cinematic slow-mo on death before the game-over screen
function startDying() {
  if (mode !== 'playing') return;
  mode = 'dying';
  dyingTimer = 1.0; // real seconds
}
const screens = {
  menu: document.getElementById('overlay'),
  paused: document.getElementById('pause'),
  gameover: document.getElementById('gameover'),
  victory: document.getElementById('victory'),
};

function refreshScreens() {
  screens.menu.classList.toggle('hidden', mode !== 'menu');
  screens.paused.classList.toggle('show', mode === 'paused');
  screens.gameover.classList.toggle('show', mode === 'gameover');
  screens.victory.classList.toggle('show', mode === 'victory');
}

function recordBest() {
  if (game.score > best) {
    best = game.score;
    localStorage.setItem(BEST_KEY, String(best));
    hud.setBest(best);
  }
}

function setMode(next) {
  mode = next;
  if (mode === 'gameover') {
    recordBest();
    hud.showResult('gameover', game.score, mission.index + 1, best);
    document.exitPointerLock();
  } else if (mode === 'victory') {
    recordBest();
    hud.showResult('victory', game.score, mission.waves.length, best);
    document.exitPointerLock();
  }
  refreshScreens();
}

function resetRun() {
  player.pos = { ...level.playerSpawn };
  player.vel = { x: 0, y: 0, z: 0 };
  player.hp = player.maxHp;
  player.timeSinceHit = 999;
  player.yaw = 0;
  player.pitch = 0;
  player.recoilPitch = 0;
  player.recoilYaw = 0;
  resetWeapons(weapon);
  input.clearAim();
  input.clearSprint();
  for (const e of enemies) e.group.removeFromParent();
  enemies.length = 0;
  pickups.clear();
  game.score = 0;
  game.streak = 0;
  game.streakTimer = 0;
  heartbeatTimer = 0;
  lowAmmoWarned = false;
  hud.setCombo(0);
}

let selectedMap = 0;
// map-select buttons on the start menu
MAPS.forEach((_, i) => {
  const btn = document.getElementById(`map-${i}`);
  if (!btn) return;
  btn.addEventListener('click', (e) => {
    e.stopPropagation();
    selectedMap = i;
    MAPS.forEach((_, j) => document.getElementById(`map-${j}`).classList.toggle('active', j === i));
  });
});

function startNewGame() {
  applyMap(selectedMap);
  resetRun();
  mission.start();
  audio.ensure();
  audio.startAmbient();
  mode = 'playing';
  refreshScreens();
}

let playerStepTimer = 0;
let muteWasDown = false;

// --- pointer lock drives play/pause ---
input.onLock(() => {
  if (mode === 'menu') startNewGame();
  else if (mode === 'paused') {
    mode = 'playing';
    refreshScreens();
  } else if (mode === 'gameover' || mode === 'victory') {
    document.exitPointerLock(); // ignore stray clicks on result screens
  }
});
input.onUnlock(() => {
  weapon.ads = 0;
  if (mode === 'playing') setMode('paused');
});

// result-screen buttons restart the mission
for (const id of ['play-again', 'play-again-win']) {
  document.getElementById(id).addEventListener('click', (e) => {
    e.stopPropagation();
    resetRun();
    mission.start();
    mode = 'playing';
    refreshScreens();
    renderer.domElement.requestPointerLock();
  });
}

function isMoving() {
  return Math.hypot(player.vel.x, player.vel.z) > 1.5 && player.onGround;
}

function updateShooterBudget() {
  enemyCtx.shooters.clear();
  const live = enemies
    .filter((e) => !e.dead)
    .map((e) => ({ e, d: Math.hypot(e.pos.x - player.pos.x, e.pos.z - player.pos.z) }))
    .sort((a, b) => a.d - b.d);
  for (let i = 0; i < Math.min(CONFIG.enemy.maxShootingAtOnce, live.length); i++) {
    enemyCtx.shooters.add(live[i].e);
  }
}

startLoop({
  timeScale: () => (mode === 'dying' ? 0.25 : 1),

  fixedUpdate: (dt) => {
    if (mode !== 'playing' && mode !== 'dying') return;

    updatePlayer(player, input, level.colliders, dt);

    // mute toggle (M)
    const mDown = input.isDown('KeyM');
    if (mDown && !muteWasDown) audio.toggleMute();
    muteWasDown = mDown;

    // player footsteps
    if (isMoving()) {
      playerStepTimer -= dt;
      if (playerStepTimer <= 0) {
        audio.footstep();
        playerStepTimer = input.sprintActive ? 0.3 : 0.42;
      }
    } else {
      playerStepTimer = 0;
    }

    // weapon switching (1-4 keys / mouse wheel)
    const sw = input.consumeWeaponSwitch();
    if (sw.slot >= 0) switchWeapon(weapon, sw.slot);
    else if (sw.wheel) cycleWeapon(weapon, sw.wheel);

    const hits = updateWeapon(weapon, player, input, shootTargets, dt, effects, audio, isMoving());
    for (const hit of hits) {
      if (!(hit.object && hit.object.userData.enemyRef)) continue;
      const enemy = hit.object.userData.enemyRef;
      const result = hitEnemy(enemy, hit.object.userData.part, weapon.def.damage, weapon.def.headshotMultiplier);
      effects.spawnBurst(hit.point, 0xb01818, 7, 4.5);
      if (result === 'killbody' || result === 'killhead') {
        // streak: consecutive kills within the window, with a small bonus
        game.streak++;
        game.streakTimer = 3.5;
        hud.setCombo(game.streak);
        const bonus = (game.streak - 1) * 10;
        game.score += (result === 'killhead' ? enemy.scoreHead : enemy.scoreBody) + bonus;
        effects.spawnBurst(hit.point, 0xb01818, 16, 6);
        if (result === 'killhead') {
          hud.popup('HEADSHOT');
          audio.headshot();
        }
        hud.hitMark('kill');
        audio.impact();
        mission.onKill();
        if (Math.random() < CONFIG.ammo.dropChance) pickups.spawn(enemy.pos);
      } else if (result) {
        hud.hitMark('hit');
      }
    }

    updateShooterBudget();
    mission.update(enemies, player, level, dt);
    for (let i = enemies.length - 1; i >= 0; i--) {
      const alive = updateEnemy(enemies[i], player, level, enemies, dt, enemyCtx);
      if (!alive) enemies.splice(i, 1);
    }

    // collect ammo drops
    const gained = pickups.update(player, dt);
    if (gained > 0) {
      addReserve(weapon, gained);
      audio.pickup();
      hud.ammoToast(gained);
    }

    // kill-streak decay
    if (game.streak > 0) {
      game.streakTimer -= dt;
      if (game.streakTimer <= 0) {
        game.streak = 0;
        hud.setCombo(0);
      }
    }

    // low-health heartbeat (faster as HP drops)
    if (player.hp < player.maxHp * 0.3) {
      heartbeatTimer -= dt;
      if (heartbeatTimer <= 0) {
        audio.heartbeat();
        const frac = player.hp / (player.maxHp * 0.3); // 1 at threshold -> 0 near death
        heartbeatTimer = 0.45 + frac * 0.45;
      }
    } else {
      heartbeatTimer = 0;
    }

    // low-ammo warning (once, until topped up again)
    const totalAmmo = weapon.mag + weapon.reserve;
    if (totalAmmo <= 5 && !lowAmmoWarned) {
      audio.lowAmmo();
      lowAmmoWarned = true;
    } else if (totalAmmo > 5) {
      lowAmmoWarned = false;
    }
  },

  variableUpdate: (dt) => {
    applyCamera(player, camera);
    audio.updateListener(camera);
    animateWeapon(weapon, dt);
    effects.update(dt);
    dust.update(dt);

    // count down the death slow-mo on the real clock, then show game over
    if (mode === 'dying') {
      dyingTimer -= dt;
      if (dyingTimer <= 0) setMode('gameover');
    }

    const sprinting = input.sprintActive && isMoving() && weapon.ads < 0.5;
    let targetFov = CONFIG.fov + (weapon.def.adsFov - CONFIG.fov) * weapon.ads;
    if (sprinting) targetFov += 8; // slight widen for a sense of speed
    if (Math.abs(camera.fov - targetFov) > 0.01) {
      camera.fov += (targetFov - camera.fov) * Math.min(1, 10 * dt); // smooth
      camera.updateProjectionMatrix();
    }

    if (mode === 'playing' || mode === 'dying') {
      const liveEnemies = enemies.filter((e) => !e.dead).length;
      hud.update(weapon, player, game, mission, liveEnemies, isMoving());
      hud.setRun(sprinting);
    }
  },

  render: () => postfx.render(),
});
