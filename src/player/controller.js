// controller.js — first-person player: look, move, gravity, jump, crouch, sprint.
import { CONFIG } from '../config.js';
import { moveAndCollide } from '../world/collision.js';

const M = CONFIG.move;
const P = CONFIG.player;

function approach(current, target, maxDelta) {
  if (current < target) return Math.min(current + maxDelta, target);
  return Math.max(current - maxDelta, target);
}

export function createPlayer(spawn) {
  return {
    pos: { x: spawn.x, y: spawn.y, z: spawn.z }, // feet position
    vel: { x: 0, y: 0, z: 0 },
    yaw: 0,
    pitch: 0,
    recoilPitch: 0, // extra aim offset from recoil (decays back to 0)
    recoilYaw: 0,
    hp: P.maxHp,
    maxHp: P.maxHp,
    timeSinceHit: 999, // seconds since last damage (for health regen)
    shake: 0, // camera shake magnitude (decays)
    onGround: false,
    crouching: false,
    height: P.height,
    eyeHeight: P.eyeHeight,
    // visual-only state (camera feel)
    bobPhase: 0,
    bobOffset: 0,
    dipOffset: 0,
  };
}

// Deterministic gameplay step.
export function updatePlayer(player, input, colliders, dt) {
  // --- look ---
  const { yawDelta, pitchDelta } = input.consumeLook();
  player.yaw += yawDelta;
  player.pitch += pitchDelta;
  player.pitch = Math.max(-CONFIG.pitchLimit, Math.min(CONFIG.pitchLimit, player.pitch));

  // recoil recovers toward 0 (exponential decay)
  const rec = Math.min(1, CONFIG.recoilRecover * dt);
  player.recoilPitch += (0 - player.recoilPitch) * rec;
  player.recoilYaw += (0 - player.recoilYaw) * rec;

  // health regen after avoiding damage for a while
  player.timeSinceHit += dt;
  if (player.timeSinceHit > P.regenDelay && player.hp < player.maxHp) {
    player.hp = Math.min(player.maxHp, player.hp + P.regenRate * dt);
  }

  // camera shake decays
  player.shake = approach(player.shake, 0, CONFIG.shake.decay * dt);

  // --- crouch (blocked from standing up under a ceiling is handled by collision) ---
  const wantCrouch = input.isDown('ControlLeft') || input.isDown('KeyC');
  player.crouching = wantCrouch;
  const targetHeight = wantCrouch ? P.crouchHeight : P.height;
  const targetEye = wantCrouch ? P.crouchEyeHeight : P.eyeHeight;
  player.height = approach(player.height, targetHeight, 8 * dt);
  player.eyeHeight = approach(player.eyeHeight, targetEye, 8 * dt);

  // --- desired move direction in yaw space ---
  const sin = Math.sin(player.yaw);
  const cos = Math.cos(player.yaw);
  const forward = { x: -sin, z: -cos };
  const right = { x: cos, z: -sin };

  let ix = 0;
  let iz = 0;
  if (input.isDown('KeyW')) iz += 1;
  if (input.isDown('KeyS')) iz -= 1;
  if (input.isDown('KeyD')) ix += 1;
  if (input.isDown('KeyA')) ix -= 1;

  let wishX = forward.x * iz + right.x * ix;
  let wishZ = forward.z * iz + right.z * ix;
  const len = Math.hypot(wishX, wishZ);
  if (len > 0) {
    wishX /= len; // normalize so diagonals aren't faster
    wishZ /= len;
  }

  // --- target speed ---
  const sprinting = input.sprintActive && iz > 0 && !player.crouching;
  let speed = M.walkSpeed;
  if (player.crouching) speed = M.crouchSpeed;
  else if (sprinting) speed = M.sprintSpeed;

  // --- accelerate horizontal velocity toward target (snappy on ground) ---
  const accel = (player.onGround ? M.groundAccel : M.airAccel) * dt;
  player.vel.x = approach(player.vel.x, wishX * speed, accel);
  player.vel.z = approach(player.vel.z, wishZ * speed, accel);

  // --- jump ---
  if (player.onGround && input.isDown('Space') && !player.crouching) {
    player.vel.y = Math.sqrt(2 * M.gravity * M.jumpHeight);
    player.onGround = false;
  }

  // --- gravity ---
  player.vel.y -= M.gravity * dt;
  if (player.vel.y < -M.maxFallSpeed) player.vel.y = -M.maxFallSpeed;

  // --- move + collide ---
  const wasFalling = player.vel.y < -6;
  const res = moveAndCollide(player.pos, player.vel, P.radius, player.height, colliders, dt);
  player.onGround = res.onGround;

  // landing dip (visual)
  if (res.landed && wasFalling) player.dipOffset = CONFIG.feel.landingDip;

  // --- head bob (visual only) ---
  const horizSpeed = Math.hypot(player.vel.x, player.vel.z);
  if (player.onGround && horizSpeed > 0.5) {
    player.bobPhase += CONFIG.feel.bobSpeed * dt * (horizSpeed / M.walkSpeed);
    player.bobOffset = Math.sin(player.bobPhase) * CONFIG.feel.bobAmount;
  } else {
    player.bobOffset = approach(player.bobOffset, 0, 0.1 * dt * 60);
  }
  player.dipOffset = approach(player.dipOffset, 0, 0.4 * dt);
}

// Total view angles including recoil offset.
export function viewPitch(player) {
  return Math.max(-CONFIG.pitchLimit, Math.min(CONFIG.pitchLimit, player.pitch + player.recoilPitch));
}
export function viewYaw(player) {
  return player.yaw + player.recoilYaw;
}

// Eye (camera) world position.
export function eyePosition(player) {
  return {
    x: player.pos.x,
    y: player.pos.y + player.eyeHeight + player.bobOffset - player.dipOffset,
    z: player.pos.z,
  };
}

// Normalized aim direction from the current view angles (where the crosshair points).
export function aimDirection(player) {
  const yaw = viewYaw(player);
  const pitch = viewPitch(player);
  const cp = Math.cos(pitch);
  return {
    x: -cp * Math.sin(yaw),
    y: Math.sin(pitch),
    z: -cp * Math.cos(yaw),
  };
}

// Deal damage to the player; resets regen timer and adds shake.
export function damagePlayer(player, amount) {
  player.hp = Math.max(0, player.hp - amount);
  player.timeSinceHit = 0;
  player.shake = Math.min(0.5, player.shake + CONFIG.shake.onHit);
  return player.hp <= 0;
}

// Apply the player's eyes to the camera (first-person). Call every render frame.
export function applyCamera(player, camera) {
  const eye = eyePosition(player);
  const s = player.shake;
  const jit = (m) => (s ? (Math.random() * 2 - 1) * s * m : 0);
  camera.position.set(eye.x + jit(0.15), eye.y + jit(0.15), eye.z);
  camera.rotation.set(viewPitch(player) + jit(0.03), viewYaw(player) + jit(0.03), 0, 'YXZ');
}
