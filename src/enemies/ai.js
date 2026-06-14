// ai.js — pure helpers for enemy perception and steering.
import * as THREE from 'three';

const _ray = new THREE.Raycaster();
const _o = new THREE.Vector3();
const _d = new THREE.Vector3();

// Is `to` visible from `from` (nothing solid in between)? `obstacles` = level meshes.
export function lineOfSight(from, to, obstacles) {
  _o.set(from.x, from.y, from.z);
  _d.set(to.x - from.x, to.y - from.y, to.z - from.z);
  const dist = _d.length();
  if (dist < 0.001) return true;
  _d.normalize();
  _ray.set(_o, _d);
  _ray.far = dist - 0.3; // stop just short of the target
  const hits = _ray.intersectObjects(obstacles, true);
  for (const h of hits) {
    if (h.object.userData && h.object.userData.noHit) continue;
    return false; // something solid blocks the view
  }
  return true;
}

// Pick a movement direction toward the target that avoids walls. Returns {x,z}
// (normalized horizontal). Tries straight, then angled probes if blocked.
const _probe = new THREE.Raycaster();
export function steer(pos, target, obstacles) {
  const dx = target.x - pos.x;
  const dz = target.z - pos.z;
  const len = Math.hypot(dx, dz) || 1;
  const baseAngle = Math.atan2(dx, dz);

  // probe a few angles, prefer the most direct that's clear
  const angles = [0, 0.4, -0.4, 0.9, -0.9, 1.5, -1.5];
  for (const off of angles) {
    const a = baseAngle + off;
    const dirx = Math.sin(a);
    const dirz = Math.cos(a);
    if (clearAhead(pos, dirx, dirz, obstacles)) {
      return { x: dirx, z: dirz };
    }
  }
  // everything blocked: head straight anyway (collision will slide us)
  return { x: dx / len, z: dz / len };
}

function clearAhead(pos, dx, dz, obstacles) {
  _o.set(pos.x, pos.y + 0.8, pos.z);
  _d.set(dx, 0, dz).normalize();
  _probe.set(_o, _d);
  _probe.far = 2.2; // look ~2m ahead
  const hits = _probe.intersectObjects(obstacles, true);
  for (const h of hits) {
    if (h.object.userData && h.object.userData.noHit) continue;
    return false;
  }
  return true;
}
