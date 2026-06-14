// effects.js — pooled visual effects: bullet tracers and impact marks.
// Pooling avoids per-shot allocation (the cause of GC stutter in fast shooters).
import * as THREE from 'three';

export function createEffects(scene) {
  // --- tracer pool (bright fading line segments) ---
  const TRACERS = 24;
  const tracers = [];
  for (let i = 0; i < TRACERS; i++) {
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(6), 3));
    const mat = new THREE.LineBasicMaterial({ color: 0xfff1a8, transparent: true, opacity: 0 });
    const line = new THREE.Line(geo, mat);
    line.frustumCulled = false;
    line.userData.noHit = true;
    scene.add(line);
    tracers.push({ line, life: 0 });
  }
  let tracerIdx = 0;

  // --- impact mark pool (small glowing quads aligned to the surface) ---
  const IMPACTS = 40;
  const impacts = [];
  const impactGeo = new THREE.PlaneGeometry(0.12, 0.12);
  for (let i = 0; i < IMPACTS; i++) {
    const mat = new THREE.MeshBasicMaterial({
      color: 0xffcf6e,
      transparent: true,
      opacity: 0,
      depthWrite: false,
    });
    const mesh = new THREE.Mesh(impactGeo, mat);
    mesh.visible = false;
    mesh.userData.noHit = true;
    scene.add(mesh);
    impacts.push({ mesh, life: 0 });
  }
  let impactIdx = 0;

  // --- particle pool (sparks / blood bursts) ---
  const PARTS = 120;
  const parts = [];
  const partGeo = new THREE.SphereGeometry(0.05, 5, 4);
  for (let i = 0; i < PARTS; i++) {
    const mat = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0 });
    const mesh = new THREE.Mesh(partGeo, mat);
    mesh.visible = false;
    mesh.userData.noHit = true;
    scene.add(mesh);
    parts.push({ mesh, life: 0, maxLife: 0, vx: 0, vy: 0, vz: 0 });
  }
  let partIdx = 0;

  const _to = new THREE.Vector3();
  const _n = new THREE.Vector3();

  return {
    spawnTracer(from, to) {
      const t = tracers[tracerIdx];
      tracerIdx = (tracerIdx + 1) % TRACERS;
      const pos = t.line.geometry.attributes.position;
      pos.setXYZ(0, from.x, from.y, from.z);
      pos.setXYZ(1, to.x, to.y, to.z);
      pos.needsUpdate = true;
      t.line.material.opacity = 0.9;
      t.life = 0.06; // seconds
    },

    spawnBurst(point, color, count = 10, speed = 5) {
      for (let i = 0; i < count; i++) {
        const p = parts[partIdx];
        partIdx = (partIdx + 1) % PARTS;
        p.mesh.position.set(point.x, point.y, point.z);
        p.mesh.material.color.setHex(color);
        p.mesh.visible = true;
        p.mesh.material.opacity = 1;
        const sp = speed * (0.4 + Math.random() * 0.6);
        p.vx = (Math.random() * 2 - 1) * sp;
        p.vy = Math.random() * sp + 1;
        p.vz = (Math.random() * 2 - 1) * sp;
        p.maxLife = 0.5 + Math.random() * 0.3;
        p.life = p.maxLife;
        const s = 0.5 + Math.random();
        p.mesh.scale.setScalar(s);
      }
    },

    spawnImpact(point, normal) {
      const im = impacts[impactIdx];
      impactIdx = (impactIdx + 1) % IMPACTS;
      _n.copy(normal);
      im.mesh.position.copy(point).addScaledVector(_n, 0.01); // lift off the surface
      im.mesh.lookAt(_to.copy(point).add(_n)); // face along the normal
      im.mesh.visible = true;
      im.mesh.material.opacity = 0.95;
      im.life = 2.5;
    },

    update(dt) {
      for (const t of tracers) {
        if (t.life > 0) {
          t.life -= dt;
          t.line.material.opacity = Math.max(0, (t.life / 0.06) * 0.9);
        }
      }
      for (const im of impacts) {
        if (im.life > 0) {
          im.life -= dt;
          if (im.life <= 0) im.mesh.visible = false;
          else im.mesh.material.opacity = Math.min(0.95, im.life); // fade out near the end
        }
      }
      for (const p of parts) {
        if (p.life > 0) {
          p.life -= dt;
          if (p.life <= 0) {
            p.mesh.visible = false;
            continue;
          }
          p.vy -= 14 * dt; // gravity
          p.mesh.position.x += p.vx * dt;
          p.mesh.position.y += p.vy * dt;
          p.mesh.position.z += p.vz * dt;
          if (p.mesh.position.y < 0.05) {
            p.mesh.position.y = 0.05;
            p.vy *= -0.3;
            p.vx *= 0.6;
            p.vz *= 0.6;
          }
          p.mesh.material.opacity = p.life / p.maxLife;
        }
      }
    },
  };
}
