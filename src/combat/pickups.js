// pickups.js — collectible ammo crates dropped by enemies.
// Walk near one to grab it; it tops up your reserve ammo. Prevents running dry.
import * as THREE from 'three';
import { CONFIG } from '../config.js';

export function createPickups(scene) {
  const list = [];
  const geo = new THREE.BoxGeometry(0.42, 0.32, 0.52);

  function spawn(pos) {
    const mat = new THREE.MeshStandardMaterial({
      color: 0xffc23a,
      emissive: 0xffaa00,
      emissiveIntensity: 0.6,
      roughness: 0.45,
      metalness: 0.3,
    });
    const mesh = new THREE.Mesh(geo, mat);
    mesh.castShadow = true;
    mesh.position.set(pos.x, 0.45, pos.z);
    mesh.userData.noHit = true; // bullets pass through pickups
    scene.add(mesh);
    list.push({ mesh, baseY: 0.45, phase: Math.random() * Math.PI * 2 });
  }

  // Returns the amount of ammo collected this step (0 if none) so callers can
  // update the weapon, play a sound, and flash the HUD.
  function update(player, dt) {
    let collected = 0;
    for (let i = list.length - 1; i >= 0; i--) {
      const p = list[i];
      p.phase += dt * 2.5;
      p.mesh.rotation.y = p.phase;
      p.mesh.position.y = p.baseY + Math.sin(p.phase * 1.4) * 0.08; // bob

      const d = Math.hypot(p.mesh.position.x - player.pos.x, p.mesh.position.z - player.pos.z);
      if (d < CONFIG.ammo.pickupRadius) {
        collected += CONFIG.ammo.pickupAmount;
        p.mesh.removeFromParent();
        list.splice(i, 1);
      }
    }
    return collected;
  }

  function clear() {
    for (const p of list) p.mesh.removeFromParent();
    list.length = 0;
  }

  return { spawn, update, clear };
}
