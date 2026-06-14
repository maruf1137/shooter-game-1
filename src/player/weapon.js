// weapon.js — first-person weapons: multiple switchable slots, each with its own
// ammo and view model. Firing, recoil, reload, ADS, spread, pellets (shotgun).
import * as THREE from 'three';
import { CONFIG } from '../config.js';
import { eyePosition, aimDirection } from './controller.js';
import { fireRay } from '../combat/shooting.js';

const ORDER = CONFIG.weaponOrder;

// Build a primitive view model shaped per weapon type.
function buildViewModel(key) {
  const g = new THREE.Group();
  const metal = new THREE.MeshStandardMaterial({ color: 0x23262e, roughness: 0.5, metalness: 0.7 });
  const accent = new THREE.MeshStandardMaterial({ color: 0x33384a, roughness: 0.8 });
  const part = (w, h, d, x, y, z, mat) => {
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat || metal);
    m.position.set(x, y, z);
    g.add(m);
    return m;
  };

  let muzzleZ = -0.7;
  if (key === 'pistol') {
    part(0.07, 0.1, 0.22, 0, 0, -0.08);
    part(0.05, 0.12, 0.06, 0, -0.1, 0.0, accent); // grip
    muzzleZ = -0.22;
  } else if (key === 'shotgun') {
    part(0.1, 0.12, 0.6, 0, 0, -0.2);
    const b = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.6, 10), metal);
    b.rotation.x = Math.PI / 2; b.position.set(0.025, 0.02, -0.5); g.add(b);
    const b2 = b.clone(); b2.position.x = -0.025; g.add(b2);
    part(0.05, 0.13, 0.08, 0, -0.1, 0.06, accent);
    muzzleZ = -0.8;
  } else if (key === 'sniper') {
    part(0.08, 0.1, 0.7, 0, 0, -0.25);
    const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.7, 12), metal);
    barrel.rotation.x = Math.PI / 2; barrel.position.set(0, 0.01, -0.65); g.add(barrel);
    const scope = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.22, 12), accent);
    scope.rotation.x = Math.PI / 2; scope.position.set(0, 0.1, -0.2); g.add(scope);
    part(0.05, 0.13, 0.08, 0, -0.1, 0.08, accent);
    muzzleZ = -1.0;
  } else {
    // rifle (default)
    part(0.09, 0.12, 0.5, 0, 0, -0.15);
    const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 0.5, 12), metal);
    barrel.rotation.x = Math.PI / 2; barrel.position.set(0, 0.02, -0.45); g.add(barrel);
    part(0.06, 0.18, 0.1, 0, -0.14, -0.1, accent); // mag
    part(0.05, 0.13, 0.07, 0, -0.1, 0.05, accent); // grip
    part(0.02, 0.04, 0.08, 0, 0.09, -0.1); // sight
    muzzleZ = -0.72;
  }

  const flashMat = new THREE.MeshBasicMaterial({
    color: 0xffd27a, transparent: true, opacity: 0, depthWrite: false,
  });
  const flash = new THREE.Mesh(new THREE.ConeGeometry(0.06, 0.18, 8), flashMat);
  flash.rotation.x = -Math.PI / 2;
  flash.position.set(0, 0.02, muzzleZ);
  g.add(flash);

  const flashLight = new THREE.PointLight(0xffb24d, 0, 8, 2);
  flashLight.position.set(0, 0.02, muzzleZ + 0.02);
  g.add(flashLight);

  g.position.copy(HIP_POS);
  return { group: g, flash, flashLight };
}

export function createWeapon(camera) {
  const vms = ORDER.map((k) => {
    const vm = buildViewModel(k);
    vm.group.visible = false;
    camera.add(vm.group);
    return vm;
  });
  const ammo = ORDER.map((k) => ({
    mag: CONFIG.weapons[k].magSize,
    reserve: CONFIG.weapons[k].reserveAmmo,
  }));
  vms[0].group.visible = true;

  return {
    order: ORDER,
    current: 0,
    def: CONFIG.weapons[ORDER[0]],
    mag: ammo[0].mag,
    reserve: ammo[0].reserve,
    cooldown: 0,
    reloading: false,
    reloadTimer: 0,
    bloom: 0,
    ads: 0,
    kick: 0,
    flashTimer: 0,
    prevFire: false,
    _ammo: ammo,
    _vms: vms,
    group: vms[0].group,
    flash: vms[0].flash,
    flashLight: vms[0].flashLight,
  };
}

function activate(weapon, i) {
  weapon.current = i;
  weapon.def = CONFIG.weapons[weapon.order[i]];
  weapon.mag = weapon._ammo[i].mag;
  weapon.reserve = weapon._ammo[i].reserve;
  const vm = weapon._vms[i];
  weapon.group = vm.group;
  weapon.flash = vm.flash;
  weapon.flashLight = vm.flashLight;
  vm.group.visible = true;
  weapon.reloading = false;
  weapon.cooldown = 0.25; // small "raise" delay after a switch
  weapon.bloom = 0;
  weapon.kick = 1;
}

// Replace a slot's primitive view-model with a real glTF gun model (keeping the
// muzzle flash + light). Auto-scales by bounding box and re-centers, with a
// per-weapon nudge/rotation from CONFIG.weaponViews.
export function setGunModel(weapon, i, gltf) {
  const vm = weapon._vms[i];
  const view = CONFIG.weaponViews[weapon.order[i]] || {};
  const keep = new Set([vm.flash, vm.flashLight]);
  for (const c of [...vm.group.children]) if (!keep.has(c)) vm.group.remove(c);

  const model = gltf.scene.clone(true);
  const rot = view.rot || [0, 0, 0];
  model.rotation.set(rot[0], rot[1], rot[2]);
  model.updateMatrixWorld(true);
  let box = new THREE.Box3().setFromObject(model);
  const size = new THREE.Vector3();
  box.getSize(size);
  const longest = Math.max(size.x, size.y, size.z) || 1;
  model.scale.setScalar((view.length || 0.5) / longest);
  model.updateMatrixWorld(true);
  box = new THREE.Box3().setFromObject(model);
  const center = box.getCenter(new THREE.Vector3());
  const pos = view.pos || [0, 0, 0];
  model.position.set(pos[0] - center.x, pos[1] - center.y, pos[2] - center.z);
  model.traverse((o) => {
    if (o.isMesh) {
      o.castShadow = true;
      o.userData.noHit = true;
    }
  });
  vm.group.add(model);
}

export function switchWeapon(weapon, i) {
  if (i < 0 || i >= weapon.order.length || i === weapon.current) return;
  // save current slot's ammo, hide its model
  weapon._ammo[weapon.current].mag = weapon.mag;
  weapon._ammo[weapon.current].reserve = weapon.reserve;
  weapon._vms[weapon.current].group.visible = false;
  activate(weapon, i);
}

export function cycleWeapon(weapon, dir) {
  const n = weapon.order.length;
  switchWeapon(weapon, (weapon.current + dir + n) % n);
}

export function resetWeapons(weapon) {
  for (let i = 0; i < weapon.order.length; i++) {
    const def = CONFIG.weapons[weapon.order[i]];
    weapon._ammo[i].mag = def.magSize;
    weapon._ammo[i].reserve = def.reserveAmmo;
    weapon._vms[i].group.visible = false;
  }
  weapon.ads = 0;
  activate(weapon, 0);
  weapon.cooldown = 0;
}

export function resupplyWeapons(weapon) {
  for (let i = 0; i < weapon.order.length; i++) {
    const def = CONFIG.weapons[weapon.order[i]];
    weapon._ammo[i].mag = def.magSize;
    weapon._ammo[i].reserve = Math.max(weapon._ammo[i].reserve, def.reserveAmmo);
  }
  weapon.mag = weapon._ammo[weapon.current].mag;
  weapon.reserve = weapon._ammo[weapon.current].reserve;
}

export function addReserve(weapon, amount) {
  weapon.reserve += amount;
  weapon._ammo[weapon.current].reserve = weapon.reserve;
}

// Deterministic update. Returns an array of hitscan results fired this step
// (empty if no shot; multiple for the shotgun's pellets).
export function updateWeapon(weapon, player, input, targets, dt, effects, audio, moving, aimResolver) {
  const def = weapon.def;

  const wantAds = input.aimActive && !weapon.reloading;
  weapon.ads += ((wantAds ? 1 : 0) - weapon.ads) * Math.min(1, def.adsSpeed * dt);

  if (weapon.cooldown > 0) weapon.cooldown -= dt;
  weapon.bloom = Math.max(0, weapon.bloom - def.bloomRecover * dt);

  if (weapon.reloading) {
    weapon.reloadTimer -= dt;
    if (weapon.reloadTimer <= 0) finishReload(weapon);
    weapon.prevFire = input.firePressed;
    return [];
  }
  const wantReload = input.isDown('KeyR') && weapon.mag < def.magSize && weapon.reserve > 0;
  if (wantReload || (weapon.mag <= 0 && weapon.reserve > 0)) {
    startReload(weapon, audio);
    weapon.prevFire = input.firePressed;
    return [];
  }

  // full-auto fires while held; others fire once per click (rising edge)
  const trigger = def.auto ? input.firePressed : (input.firePressed && !weapon.prevFire);
  let hits = [];
  if (trigger && weapon.cooldown <= 0) {
    if (weapon.mag <= 0) {
      audio.dry();
      weapon.cooldown = 0.2;
    } else {
      hits = fire(weapon, player, targets, effects, audio, moving, aimResolver);
    }
  }
  weapon.prevFire = input.firePressed;
  return hits;
}

function fire(weapon, player, targets, effects, audio, moving, aimResolver) {
  const def = weapon.def;
  weapon.cooldown = 60 / def.rpm;
  weapon.mag--;
  weapon._ammo[weapon.current].mag = weapon.mag;

  const base = weapon.ads > 0.5 ? def.adsSpread : def.hipSpread;
  const spread = base + (moving ? def.moveSpread : 0) * (1 - weapon.ads * 0.7) + weapon.bloom;
  weapon.bloom = Math.min(def.bloomMax, weapon.bloom + def.bloomPerShot);

  player.recoilPitch += def.recoilPitch * (weapon.ads > 0.5 ? 0.6 : 1);
  player.recoilYaw += (Math.random() * 2 - 1) * def.recoilYawJitter;

  weapon.kick = 1;
  weapon.flashTimer = 0.05;
  weapon.flash.material.opacity = 0.95;
  weapon.flash.rotation.z = Math.random() * Math.PI;
  weapon.flashLight.intensity = 4;

  // aimResolver (third-person) returns where the crosshair actually points;
  // otherwise shoot straight from the eye along the view direction.
  const aim = aimResolver && aimResolver();
  const origin = aim ? aim.origin : eyePosition(player);
  const dir = aim ? aim.dir : aimDirection(player);
  const muzzle = {
    x: origin.x + dir.x * 0.6,
    y: origin.y + dir.y * 0.6 - 0.08,
    z: origin.z + dir.z * 0.6,
  };

  const hits = [];
  const pellets = def.pellets || 1;
  for (let i = 0; i < pellets; i++) {
    const hit = fireRay(origin, dir, spread, targets, def.range);
    effects.spawnTracer(muzzle, hit.point);
    if (hit.object && !(hit.object.userData && hit.object.userData.enemyRef)) {
      effects.spawnImpact(hit.point, hit.normal);
    }
    hits.push(hit);
  }
  audio.shot();
  return hits;
}

function startReload(weapon, audio) {
  weapon.reloading = true;
  weapon.reloadTimer = weapon.def.reloadTime;
  audio.reload();
}

function finishReload(weapon) {
  const need = weapon.def.magSize - weapon.mag;
  const take = Math.min(need, weapon.reserve);
  weapon.mag += take;
  weapon.reserve -= take;
  weapon._ammo[weapon.current].mag = weapon.mag;
  weapon._ammo[weapon.current].reserve = weapon.reserve;
  weapon.reloading = false;
}

// Visual-only: animate the active gun model (recoil kick, ADS pose, flash decay).
export function animateWeapon(weapon, dt) {
  if (weapon.flashTimer > 0) {
    weapon.flashTimer -= dt;
    const a = Math.max(0, weapon.flashTimer / 0.05);
    weapon.flash.material.opacity = a * 0.95;
    weapon.flashLight.intensity = a * 4;
  }
  weapon.kick += (0 - weapon.kick) * Math.min(1, 12 * dt);

  const t = weapon.ads;
  weapon.group.position.set(
    HIP_POS.x + (ADS_POS.x - HIP_POS.x) * t,
    HIP_POS.y + (ADS_POS.y - HIP_POS.y) * t,
    HIP_POS.z + (ADS_POS.z - HIP_POS.z) * t + weapon.kick * 0.06,
  );
}

const HIP_POS = { x: 0.0, y: -0.12, z: -0.45 };
// centered but lowered when aiming, so the gun body doesn't cover enemies
const ADS_POS = { x: 0.0, y: -0.2, z: -0.34 };
