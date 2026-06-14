// shooting.js — hitscan: cast a ray from the eye and find the nearest hit.
// In Milestone 2 the only targets are the level. Enemies are added in M4 by
// passing their colliders/meshes into `targets`.
import * as THREE from 'three';

const raycaster = new THREE.Raycaster();
const _origin = new THREE.Vector3();
const _dir = new THREE.Vector3();

// Apply a random spread cone to a direction vector (in-place).
function applySpread(dir, spread) {
  if (spread <= 0) return dir;
  // pick a small random offset perpendicular to dir
  const angle = Math.random() * Math.PI * 2;
  const radius = Math.random() * spread;
  // build an arbitrary basis perpendicular to dir
  const up = Math.abs(dir.y) < 0.99 ? new THREE.Vector3(0, 1, 0) : new THREE.Vector3(1, 0, 0);
  const right = new THREE.Vector3().crossVectors(dir, up).normalize();
  const realUp = new THREE.Vector3().crossVectors(right, dir).normalize();
  dir.addScaledVector(right, Math.cos(angle) * radius);
  dir.addScaledVector(realUp, Math.sin(angle) * radius);
  return dir.normalize();
}

// origin/dirArr are plain {x,y,z}. targets is an array of THREE.Object3D (recursed).
// Returns { point, normal, distance, object } or null if nothing hit within range.
export function fireRay(origin, dirArr, spread, targets, range) {
  const far = range || 200;
  _origin.set(origin.x, origin.y, origin.z);
  _dir.set(dirArr.x, dirArr.y, dirArr.z).normalize();
  applySpread(_dir, spread);

  raycaster.set(_origin, _dir);
  raycaster.far = far;
  const hits = raycaster.intersectObjects(targets, true);
  // ignore non-solid helpers (grid, sky) via userData.noHit flag
  for (const h of hits) {
    if (h.object.userData && h.object.userData.noHit) continue;
    const normal = h.face
      ? h.face.normal.clone().transformDirection(h.object.matrixWorld)
      : new THREE.Vector3(0, 1, 0);
    return {
      point: h.point.clone(),
      normal,
      distance: h.distance,
      object: h.object,
      dir: _dir.clone(),
    };
  }
  // nothing hit: report the far end so a tracer can still be drawn
  return {
    point: _origin.clone().addScaledVector(_dir, far),
    normal: new THREE.Vector3(0, 1, 0),
    distance: far,
    object: null,
    dir: _dir.clone(),
  };
}
