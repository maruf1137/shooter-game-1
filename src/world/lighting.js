// lighting.js — lights, fog, and sky. This is where primitives start to look good.
import * as THREE from 'three';

export function setupLighting(scene) {
  // Sky gradient background (large inverted sphere with a vertical gradient shader).
  const skyGeo = new THREE.SphereGeometry(300, 32, 16);
  const skyMat = new THREE.ShaderMaterial({
    side: THREE.BackSide,
    uniforms: {
      top: { value: new THREE.Color(0x223049) },
      bottom: { value: new THREE.Color(0x0c0f16) },
    },
    vertexShader: `
      varying vec3 vPos;
      void main() {
        vPos = position;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }`,
    fragmentShader: `
      varying vec3 vPos;
      uniform vec3 top; uniform vec3 bottom;
      void main() {
        float h = normalize(vPos).y * 0.5 + 0.5;
        gl_FragColor = vec4(mix(bottom, top, h), 1.0);
      }`,
  });
  const sky = new THREE.Mesh(skyGeo, skyMat);
  sky.userData.noHit = true; // bullets ignore the sky dome
  scene.add(sky);

  // Fog for depth + mood (matches the lower sky color).
  scene.fog = new THREE.FogExp2(0x0c0f16, 0.012);

  // Hemisphere fill: sky color from above, ground bounce from below.
  const hemi = new THREE.HemisphereLight(0x9fb8ff, 0x202428, 0.6);
  scene.add(hemi);

  // Directional "sun" — the only shadow caster (keep it cheap).
  const sun = new THREE.DirectionalLight(0xfff2d6, 1.6);
  sun.position.set(30, 50, 20);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  const s = 50;
  sun.shadow.camera.left = -s;
  sun.shadow.camera.right = s;
  sun.shadow.camera.top = s;
  sun.shadow.camera.bottom = -s;
  sun.shadow.camera.near = 1;
  sun.shadow.camera.far = 150;
  sun.shadow.bias = -0.0004;
  scene.add(sun);
  scene.add(sun.target);

  return { sun, hemi };
}
