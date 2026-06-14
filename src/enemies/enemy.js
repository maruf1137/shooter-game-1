// enemy.js — one enemy soldier: model (glTF or primitive fallback), health,
// movement, and a simple FSM.
//
// Visuals come from an animated glTF model when available. For hit detection we
// always use invisible (opacity-0 but still raycastable) head/body boxes, so
// headshots stay precise and cheap regardless of the visual mesh.
import * as THREE from 'three';
import { CONFIG } from '../config.js';
import { moveAndCollide } from '../world/collision.js';
import { eyePosition, damagePlayer } from '../player/controller.js';
import { lineOfSight, steer } from './ai.js';
import { cloneSkinned } from '../engine/assets.js';

const E = CONFIG.enemy;

// Use the real animated glTF characters (KayKit), falling back to the built
// soldier if a model hasn't loaded yet.
const MODELS_ENABLED = true;
// Yaw offset so the character faces the player. Flip to 0 if they face backward.
const MODEL_YAW_OFFSET = Math.PI;

// Invisible-but-raycastable hit boxes (head + body) carrying the hit metadata.
function addHitboxes(group, enemy) {
  const make = (w, h, d, y, part) => {
    const m = new THREE.Mesh(
      new THREE.BoxGeometry(w, h, d),
      new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false }),
    );
    m.position.y = y;
    m.userData.enemyRef = enemy;
    m.userData.part = part;
    group.add(m);
    return m;
  };
  make(0.6, 0.95, 0.4, 0.88, 'body');
  make(0.36, 0.36, 0.36, 1.55, 'head');
}

function buildGltfModel(enemy, gltf) {
  const g = new THREE.Group();
  addHitboxes(g, enemy);

  const model = cloneSkinned(gltf.scene);
  // scale to our enemy height, then drop so the feet sit at y=0
  let box = new THREE.Box3().setFromObject(model);
  const size = new THREE.Vector3();
  box.getSize(size);
  const s = E.height / (size.y || 1.7);
  model.scale.setScalar(s);
  box = new THREE.Box3().setFromObject(model);
  model.position.y -= box.min.y;
  model.rotation.y = MODEL_YAW_OFFSET;

  enemy.mats = [];
  model.traverse((o) => {
    if (o.isMesh) {
      o.castShadow = true;
      o.userData.noHit = true; // bullets use the hitboxes, not the visual mesh
      o.raycast = () => {}; // skip the expensive skinned-mesh raycast entirely
      o.material = o.material.clone(); // per-enemy so hit-flash is isolated
      enemy.mats.push(o.material);
    }
  });
  g.add(model);

  // animations (KayKit clip names: Idle, Run_Gun, Idle_Shoot, Death, Walk, ...)
  const anims = gltf.animations || [];
  const find = (re) => anims.find((a) => re.test(a.name));
  const idleClip = find(/^idle$/i) || find(/idle/i) || anims[0];
  const runClip = find(/run.?gun/i) || find(/^run$/i) || find(/walk/i) || anims[0];
  const shootClip = find(/idle.?shoot/i) || find(/shoot/i) || idleClip;
  const deathClip = find(/death|die/i);
  if (anims.length) {
    enemy.mixer = new THREE.AnimationMixer(model);
    const act = (clip) => (clip ? enemy.mixer.clipAction(clip) : null);
    enemy.actions = { idle: act(idleClip), run: act(runClip), attack: act(shootClip), death: act(deathClip) };
    if (enemy.actions.death) {
      enemy.actions.death.setLoop(THREE.LoopOnce, 1);
      enemy.actions.death.clampWhenFinished = true;
    }
    enemy.deathDuration = deathClip ? deathClip.duration : 1.2;
    enemy.anim = 'idle';
    if (enemy.actions.idle) enemy.actions.idle.play();
  }

  enemy.group = g;
}

function buildPrimitiveModel(enemy, tint) {
  const g = new THREE.Group();
  // military palette so enemies read clearly against the cool-gray arena
  const vest = new THREE.MeshStandardMaterial({ color: tint ?? 0xb23b2e, roughness: 0.6 });
  const cloth = new THREE.MeshStandardMaterial({ color: 0x394032, roughness: 0.85 });
  const skin = new THREE.MeshStandardMaterial({ color: 0xe0a883, roughness: 0.6 });
  const gear = new THREE.MeshStandardMaterial({ color: 0x20242b, roughness: 0.5, metalness: 0.4 });

  const add = (geo, mat, x, y, z, part) => {
    const m = new THREE.Mesh(geo, mat);
    m.position.set(x, y, z);
    m.castShadow = true;
    if (part) {
      m.userData.enemyRef = enemy;
      m.userData.part = part;
    } else {
      m.userData.noHit = true; // decorative bits don't register hits
    }
    g.add(m);
    return m;
  };

  // legs (feet at y=0, tops ~0.8)
  add(new THREE.BoxGeometry(0.2, 0.8, 0.26), cloth, -0.13, 0.4, 0, 'body');
  add(new THREE.BoxGeometry(0.2, 0.8, 0.26), cloth, 0.13, 0.4, 0, 'body');
  // torso / vest (0.79 .. 1.45)
  const torso = add(new THREE.BoxGeometry(0.56, 0.66, 0.32), vest, 0, 1.12, 0, 'body');
  add(new THREE.BoxGeometry(0.6, 0.36, 0.36), gear, 0, 1.1, 0, null); // chest rig
  // arms
  add(new THREE.BoxGeometry(0.15, 0.56, 0.18), vest, -0.36, 1.12, 0.02, 'body');
  add(new THREE.BoxGeometry(0.15, 0.56, 0.18), vest, 0.36, 1.12, 0.02, 'body');
  // neck + head (head ~1.45 .. 1.75)
  add(new THREE.BoxGeometry(0.14, 0.1, 0.14), skin, 0, 1.5, 0, null);
  const head = add(new THREE.BoxGeometry(0.3, 0.3, 0.3), skin, 0, 1.6, 0, 'head');
  // helmet
  add(new THREE.BoxGeometry(0.36, 0.16, 0.36), gear, 0, 1.74, 0, 'head');
  // rifle held forward (decorative)
  add(new THREE.BoxGeometry(0.08, 0.1, 0.58), gear, 0.28, 1.08, 0.34, null);

  enemy.mats = [torso.material, head.material];
  enemy.group = g;
}

function setAnim(enemy, name) {
  if (!enemy.mixer || enemy.anim === name) return;
  const next = enemy.actions[name];
  const prev = enemy.actions[enemy.anim];
  if (!next) return;
  if (prev) prev.fadeOut(0.2);
  next.reset().fadeIn(0.2).play();
  enemy.anim = name;
}

export function createEnemy(parent, spawn, assets, type) {
  const preset = CONFIG.enemyTypes[type] || CONFIG.enemyTypes.grunt;
  const scale = preset.scale ?? 1;
  const enemyStats = {
    health: preset.health,
    damage: preset.damage,
    spread: preset.spread,
    fireInterval: preset.fireInterval,
    moveSpeed: preset.moveSpeed,
    chaseSpeed: preset.chaseSpeed,
    attackRange: preset.attackRange,
    keepDistance: preset.keepDistance,
  };
  const enemy = {
    pos: { x: spawn.x, y: spawn.y, z: spawn.z },
    vel: { x: 0, y: 0, z: 0 },
    type: type || 'grunt',
    stats: enemyStats,
    scoreBody: preset.scoreBody,
    scoreHead: preset.scoreHead,
    // collision size scales with the model so big enemies are bigger targets
    radius: E.radius * scale,
    height: E.height * scale,
    eyeH: E.eyeHeight * scale,
    hp: enemyStats.health,
    state: 'chase',
    onGround: false,
    fireTimer: enemyStats.fireInterval * Math.random(),
    windupTimer: 0,
    stepTimer: Math.random() * 0.4,
    flash: 0,
    dead: false,
    deathTimer: 0,
    alive: true,
    mixer: null,
    actions: null,
    anim: null,
    animatedDeath: false,
    deathDuration: 1.2,
    mats: [],
  };

  const model = assets && assets[preset.model];
  if (MODELS_ENABLED && model) buildGltfModel(enemy, model);
  else buildPrimitiveModel(enemy, preset.color);

  enemy.group.scale.setScalar(scale); // bigger heavies, smaller rushers
  enemy.group.position.set(spawn.x, spawn.y, spawn.z);
  parent.add(enemy.group);
  return enemy;
}

export function updateEnemy(enemy, player, level, allEnemies, dt, ctx) {
  if (enemy.mixer) enemy.mixer.update(dt);

  if (enemy.dead) {
    enemy.deathTimer -= dt;
    if (!enemy.animatedDeath) {
      // primitive fallback: tip over + sink
      enemy.group.rotation.x = Math.min(Math.PI / 2, enemy.group.rotation.x + 4 * dt);
      enemy.group.position.y -= 0.6 * dt;
    }
    if (enemy.deathTimer <= 0) {
      enemy.group.removeFromParent();
      enemy.alive = false;
    }
    return enemy.alive;
  }

  const eye = eyePosition(player);
  const myEye = { x: enemy.pos.x, y: enemy.pos.y + enemy.eyeH, z: enemy.pos.z };
  const toPlayer = { x: eye.x - enemy.pos.x, y: 0, z: eye.z - enemy.pos.z };
  const dist = Math.hypot(toPlayer.x, toPlayer.z);
  const canSee = dist < E.sightRange && lineOfSight(myEye, eye, ctx.losTargets);
  const keep = enemy.stats.keepDistance;

  let moveDir = { x: 0, z: 0 };
  if (canSee && dist > keep) {
    moveDir = steer(enemy.pos, eye, ctx.losTargets);
  } else if (canSee && dist < keep - 1) {
    moveDir = { x: -toPlayer.x / (dist || 1), z: -toPlayer.z / (dist || 1) };
  }

  let sepx = 0;
  let sepz = 0;
  for (const o of allEnemies) {
    if (o === enemy || o.dead) continue;
    const ddx = enemy.pos.x - o.pos.x;
    const ddz = enemy.pos.z - o.pos.z;
    const d = Math.hypot(ddx, ddz);
    if (d > 0 && d < E.separation) {
      sepx += (ddx / d) * (E.separation - d);
      sepz += (ddz / d) * (E.separation - d);
    }
  }

  const speed = dist > enemy.stats.attackRange ? enemy.stats.chaseSpeed : enemy.stats.moveSpeed;
  enemy.vel.x = moveDir.x * speed + sepx * 2;
  enemy.vel.z = moveDir.z * speed + sepz * 2;

  enemy.vel.y -= E.gravity * dt;
  const res = moveAndCollide(enemy.pos, enemy.vel, enemy.radius, enemy.height, level.colliders, dt);
  enemy.onGround = res.onGround;

  if (dist > 0.1) {
    enemy.group.rotation.y = Math.atan2(toPlayer.x, toPlayer.z) + MODEL_YAW_OFFSET;
  }
  enemy.group.position.set(enemy.pos.x, enemy.pos.y, enemy.pos.z);

  const moving = Math.hypot(enemy.vel.x, enemy.vel.z) > 0.6;

  // positional footsteps while moving
  if (moving && enemy.onGround) {
    enemy.stepTimer -= dt;
    if (enemy.stepTimer <= 0) {
      ctx.audio.footstepAt(enemy.pos);
      enemy.stepTimer = 0.36;
    }
  }

  enemy.state = canSee && dist < enemy.stats.attackRange ? 'attack' : 'chase';
  if (enemy.state === 'attack' && ctx.canShoot(enemy)) {
    enemy.fireTimer -= dt;
    if (enemy.windupTimer > 0) {
      enemy.windupTimer -= dt;
      if (enemy.windupTimer <= 0) enemyFire(enemy, player, eye, myEye, ctx);
    } else if (enemy.fireTimer <= 0) {
      enemy.windupTimer = E.windup;
      enemy.fireTimer = enemy.stats.fireInterval;
    }
  } else {
    enemy.windupTimer = 0;
  }

  // animation: run while moving, shoot while attacking in place, else idle
  setAnim(enemy, moving ? 'run' : enemy.state === 'attack' ? 'attack' : 'idle');

  // hit-flash decay (emissive pulse on all of this enemy's materials)
  if (enemy.flash > 0) {
    enemy.flash -= dt;
    const hex = enemy.flash > 0 ? 0x888888 : 0x000000;
    for (const mat of enemy.mats) if (mat.emissive) mat.emissive.setHex(hex);
  }

  return true;
}

function enemyFire(enemy, player, eye, myEye, ctx) {
  const muzzle = { x: enemy.pos.x, y: enemy.pos.y + enemy.eyeH - 0.4, z: enemy.pos.z };
  ctx.effects.spawnTracer(muzzle, { x: eye.x, y: eye.y, z: eye.z });
  ctx.audio.shotAt(muzzle);

  if (!lineOfSight(myEye, eye, ctx.losTargets)) return;

  const dx = eye.x - myEye.x;
  const dy = eye.y - myEye.y;
  const dz = eye.z - myEye.z;
  const dist = Math.hypot(dx, dy, dz);
  const hitChance = Math.max(0.15, 0.95 - dist * 0.012 - enemy.stats.spread * 6);
  if (Math.random() < hitChance) {
    const died = damagePlayer(player, enemy.stats.damage);
    ctx.onPlayerHit(enemy);
    if (died) ctx.onPlayerDeath();
  }
}

export function hitEnemy(enemy, part, damage, headMult) {
  if (enemy.dead) return null;
  const dmg = part === 'head' ? damage * headMult : damage;
  enemy.hp -= dmg;
  enemy.flash = 0.06;
  if (enemy.hp <= 0) {
    enemy.dead = true;
    if (enemy.actions && enemy.actions.death) {
      // play the death animation once and hold the final pose
      for (const k in enemy.actions) if (enemy.actions[k] && k !== 'death') enemy.actions[k].stop();
      enemy.actions.death.reset().play();
      enemy.animatedDeath = true;
      enemy.deathTimer = enemy.deathDuration + 0.6;
    } else {
      enemy.deathTimer = 1.2; // primitive tip-over fallback
    }
    return part === 'head' ? 'killhead' : 'killbody';
  }
  return part;
}
