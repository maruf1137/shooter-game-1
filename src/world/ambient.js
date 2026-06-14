// ambient.js — drifting dust motes for atmosphere. Cheap (one Points object),
// animated by slowly rotating the cloud so it feels alive without per-particle work.
import * as THREE from 'three';

export function createAmbientDust(scene, area = 40, count = 350) {
  const positions = new Float32Array(count * 3);
  for (let i = 0; i < count; i++) {
    positions[i * 3] = (Math.random() * 2 - 1) * area;
    positions[i * 3 + 1] = Math.random() * 12 + 0.5;
    positions[i * 3 + 2] = (Math.random() * 2 - 1) * area;
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  const mat = new THREE.PointsMaterial({
    color: 0x9fb0c8,
    size: 0.06,
    transparent: true,
    opacity: 0.35,
    depthWrite: false,
  });
  const points = new THREE.Points(geo, mat);
  points.userData.noHit = true;
  scene.add(points);

  return {
    update(dt) {
      points.rotation.y += dt * 0.015; // gentle drift
    },
  };
}
