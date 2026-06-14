// config.js — all tunable numbers in one place.
// Game "feel" is mostly tuning these, so keep them together and well-labeled.

export const CONFIG = {
  // --- Camera / look ---
  fov: 80,
  near: 0.05,
  far: 500,
  mouseSensitivity: 0.0022, // radians of rotation per pixel of mouse movement
  invertY: false,
  pitchLimit: 1.54, // ~88 degrees, so you can't flip over
  recoilRecover: 9, // how fast the camera recovers from recoil (shared by all weapons)

  // --- Player body (a vertical box/capsule approximation) ---
  player: {
    radius: 0.35, // half-width of the collision box
    height: 1.8, // standing height
    crouchHeight: 1.0,
    eyeHeight: 1.65, // camera height above feet when standing
    crouchEyeHeight: 0.85,
    maxHp: 100,
    regenDelay: 4.0, // seconds without damage before health regenerates
    regenRate: 22, // hp per second once regen starts
  },

  // --- Movement ---
  move: {
    walkSpeed: 6.0, // m/s
    sprintSpeed: 11.0,
    crouchSpeed: 3.0,
    groundAccel: 90, // how fast we reach target speed on the ground (snappy)
    airAccel: 25, // weaker control in the air
    gravity: 24, // m/s^2 (snappier than real 9.8 — games feel better heavier)
    jumpHeight: 1.1, // meters; jump velocity is derived from this
    maxFallSpeed: 50,
    stepHeight: 0.45, // max ledge height you can walk up without jumping
  },

  // --- Camera feel (visual only, never affects collision/aim) ---
  feel: {
    bobAmount: 0.045,
    bobSpeed: 11,
    landingDip: 0.12,
  },

  // --- Weapons (slots, switchable in-game) ---
  // The order here is the slot order (keys 1..N / mouse wheel). Slot 0 is the default.
  weaponOrder: ['rifle', 'pistol', 'shotgun', 'sniper'],
  weapons: {
    rifle: {
      name: 'Rifle', auto: true, rpm: 600, damage: 34, headshotMultiplier: 2.0,
      magSize: 30, reserveAmmo: 120, reloadTime: 1.8, range: 200, pellets: 1,
      hipSpread: 0.022, adsSpread: 0.003, moveSpread: 0.02,
      bloomPerShot: 0.006, bloomMax: 0.05, bloomRecover: 0.08,
      recoilPitch: 0.013, recoilYawJitter: 0.004, recoilRecover: 9,
      adsFov: 45, adsSpeed: 14,
    },
    pistol: {
      name: 'Pistol', auto: false, rpm: 320, damage: 26, headshotMultiplier: 2.2,
      magSize: 12, reserveAmmo: 96, reloadTime: 1.3, range: 120, pellets: 1,
      hipSpread: 0.02, adsSpread: 0.004, moveSpread: 0.018,
      bloomPerShot: 0.01, bloomMax: 0.05, bloomRecover: 0.12,
      recoilPitch: 0.02, recoilYawJitter: 0.005, recoilRecover: 11,
      adsFov: 55, adsSpeed: 16,
    },
    shotgun: {
      name: 'Shotgun', auto: false, rpm: 80, damage: 13, headshotMultiplier: 1.6,
      magSize: 6, reserveAmmo: 48, reloadTime: 2.4, range: 60, pellets: 9,
      hipSpread: 0.085, adsSpread: 0.05, moveSpread: 0.03,
      bloomPerShot: 0, bloomMax: 0, bloomRecover: 0.1,
      recoilPitch: 0.05, recoilYawJitter: 0.01, recoilRecover: 7,
      adsFov: 60, adsSpeed: 12,
    },
    sniper: {
      name: 'Sniper', auto: false, rpm: 45, damage: 120, headshotMultiplier: 2.5,
      magSize: 5, reserveAmmo: 30, reloadTime: 2.6, range: 400, pellets: 1,
      hipSpread: 0.06, adsSpread: 0.0006, moveSpread: 0.05,
      bloomPerShot: 0.02, bloomMax: 0.06, bloomRecover: 0.1,
      recoilPitch: 0.06, recoilYawJitter: 0.006, recoilRecover: 6,
      adsFov: 22, adsSpeed: 10,
    },
  },

  // --- Weapon view-model placement (for the real glTF gun models) ---
  // length = target size of the longest axis (meters); pos = local nudge; rot = radians.
  weaponViews: {
    rifle: { length: 0.34, pos: [0.06, -0.08, -0.05], rot: [0, -Math.PI / 2, 0] },
    pistol: { length: 0.2, pos: [0.06, -0.06, -0.02], rot: [0, -Math.PI / 2, 0] },
    shotgun: { length: 0.4, pos: [0.06, -0.08, -0.05], rot: [0, -Math.PI / 2, 0] },
    sniper: { length: 0.52, pos: [0.06, -0.08, -0.08], rot: [0, -Math.PI / 2, 0] },
  },

  // --- Ammo economy (shared across weapons) ---
  ammo: {
    dropChance: 0.4, // chance a killed enemy drops ammo
    pickupAmount: 30, // reserve rounds gained per pickup (for the active weapon)
    pickupRadius: 1.5, // how close you must be to grab a drop
  },

  // --- Enemies ---
  enemy: {
    health: 100,
    radius: 0.4,
    height: 1.7,
    eyeHeight: 1.5,
    moveSpeed: 3.4,
    chaseSpeed: 4.6,
    gravity: 24,

    sightRange: 60, // how far they can see the player
    attackRange: 34, // distance at which they start shooting
    keepDistance: 7, // try not to crowd closer than this
    separation: 2.2, // push apart from other enemies within this distance

    fireInterval: 1.1, // seconds between shots
    windup: 0.35, // telegraph time before a shot lands (fairness)
    damage: 9, // damage per hit to the player
    spread: 0.06, // enemy inaccuracy (radians) — keeps them beatable
    maxShootingAtOnce: 3, // others reposition; keeps fights readable

    headshotZone: 1.35, // hits above this height (feet=0) count as head
    scoreBody: 100,
    scoreHead: 150,
  },

  // --- Enemy types (per-type overrides; shared values come from `enemy` above) ---
  enemyTypes: {
    grunt: {
      model: 'enemy',
      health: 100, damage: 9, spread: 0.06, fireInterval: 1.1,
      moveSpeed: 3.4, chaseSpeed: 4.6, attackRange: 34, keepDistance: 7,
      scale: 1.0, color: 0xcc3b3b, scoreBody: 100, scoreHead: 150,
    },
    rusher: {
      // fast, fragile, charges into your face and fires rapidly up close
      model: 'hazmat',
      health: 55, damage: 7, spread: 0.11, fireInterval: 0.9,
      moveSpeed: 6.4, chaseSpeed: 7.8, attackRange: 16, keepDistance: 2.5,
      scale: 0.9, color: 0xe6c531, scoreBody: 130, scoreHead: 190,
    },
    heavy: {
      // slow tank, lots of HP, hits hard, worth the most — a priority target
      model: 'soldier',
      health: 260, damage: 16, spread: 0.05, fireInterval: 1.3,
      moveSpeed: 2.2, chaseSpeed: 3.0, attackRange: 30, keepDistance: 9,
      scale: 1.35, color: 0xd9731f, scoreBody: 260, scoreHead: 360,
    },
  },

  // --- Camera shake / damage feedback ---
  shake: {
    onHit: 0.25, // magnitude when you take damage
    decay: 6, // how fast shake settles
  },

};
