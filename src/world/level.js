// level.js — builds arena geometry and returns colliders. Box maps (Arena) are
// built from primitives; the Warzone map places real glTF environment props,
// each measured on load to produce a matching collision box.
import * as THREE from 'three';
import { loadGLTF, envPath } from '../engine/assets.js';

export const MAPS = [
  { id: 'arena', name: 'Arena' },
  { id: 'warzone', name: 'Warzone' },
];

// Prop catalog: target = size (m) of the longest axis; solid = blocks movement.
const PROP = {
  Tank: { t: 7, solid: true },
  Structure_1: { t: 6, solid: true }, Structure_2: { t: 6, solid: true },
  Structure_3: { t: 6, solid: true }, Structure_4: { t: 6, solid: true },
  Container_Long: { t: 6, solid: true }, Container_Small: { t: 3.2, solid: true },
  Debris_BrokenCar: { t: 3.8, solid: true },
  BrickWall_1: { t: 4, solid: true }, BrickWall_2: { t: 4, solid: true },
  MetalFence: { t: 4, solid: true }, Fence_Long: { t: 4, solid: true },
  SackTrench: { t: 3, solid: true }, SackTrench_Small: { t: 1.6, solid: true },
  Barrier_Large: { t: 3, solid: true }, Barrier_Fixed: { t: 1.8, solid: true },
  ExplodingBarrel: { t: 1.3, solid: true }, ExplodingBarrel_Spilled: { t: 1.5, solid: true },
  Crate: { t: 1.3, solid: true }, CardboardBoxes_2: { t: 1.6, solid: true },
  StreetLight: { t: 5, solid: false }, Tree_2: { t: 4.5, solid: false },
  Tree_3: { t: 4.5, solid: false }, Debris_Tires: { t: 1.6, solid: false },
  Debris_Pile: { t: 2.2, solid: false }, TrafficCone: { t: 0.8, solid: false },
  Sign: { t: 2.5, solid: false },
};

// Warzone layout: [propName, x, z, yawDegrees]
const WARZONE = [
  ['Tank', 0, 0, 30],
  ['Structure_1', -18, -14, 0], ['Structure_2', 16, -16, 0], ['Structure_3', -16, 16, 90],
  ['Container_Long', 8, 6, 0], ['Container_Long', -8, -2, 90],
  ['Container_Small', 14, 2, 0], ['Container_Small', -14, 4, 0],
  ['Debris_BrokenCar', 6, 18, 45],
  ['BrickWall_1', -4, -20, 0], ['BrickWall_2', 4, -20, 0], ['BrickWall_1', 20, 8, 90],
  ['MetalFence', -22, 0, 90],
  ['SackTrench', 0, 12, 0], ['SackTrench', -10, 8, 90], ['SackTrench_Small', 10, -8, 0],
  ['Barrier_Large', 18, 20, 0], ['Barrier_Large', -18, -2, 0],
  ['Barrier_Fixed', 2, 24, 0], ['Barrier_Fixed', -6, 22, 0],
  ['ExplodingBarrel', 7, 5, 0], ['ExplodingBarrel', -7, -1, 0], ['ExplodingBarrel_Spilled', 12, 4, 0],
  ['Crate', -12, 12, 0], ['Crate', 12, 14, 0], ['CardboardBoxes_2', -20, 18, 0],
  ['StreetLight', -24, -20, 0], ['StreetLight', 24, 16, 0],
  ['Debris_Tires', 4, -6, 0], ['Debris_Pile', -16, 6, 0], ['TrafficCone', 1, 20, 0],
  ['Tree_2', 28, -24, 0], ['Tree_3', -28, 24, 0], ['Sign', 22, -8, 0],
];

const propCache = {};
function loadProp(name) {
  if (!propCache[name]) propCache[name] = loadGLTF(envPath(name));
  return propCache[name];
}

// Place a prop: load it, scale to its target size, drop to the ground, rotate,
// add to the group, and (if solid) push a measured AABB collider.
function placeProp(group, colliders, name, x, z, yawDeg) {
  const def = PROP[name] || { t: 2, solid: true };
  loadProp(name).then((gltf) => {
    const m = gltf.scene.clone(true);
    m.rotation.y = (yawDeg * Math.PI) / 180;
    m.updateMatrixWorld(true);
    const raw = new THREE.Vector3();
    new THREE.Box3().setFromObject(m).getSize(raw);
    const longest = Math.max(raw.x, raw.y, raw.z) || 1;
    m.scale.setScalar(def.t / longest);
    m.position.set(x, 0, z);
    m.updateMatrixWorld(true);
    let box = new THREE.Box3().setFromObject(m);
    m.position.y -= box.min.y; // base on the ground
    m.updateMatrixWorld(true);
    box = new THREE.Box3().setFromObject(m);
    m.traverse((o) => {
      if (o.isMesh) {
        o.castShadow = true;
        o.receiveShadow = true;
        if (!def.solid) { o.userData.noHit = true; o.raycast = () => {}; }
      }
    });
    group.add(m);
    if (def.solid) {
      colliders.push({
        min: { x: box.min.x, y: box.min.y, z: box.min.z },
        max: { x: box.max.x, y: box.max.y, z: box.max.z },
      });
    }
  }).catch((e) => console.warn(`[prop] ${name} failed`, e));
}

export function buildLevel(scene, mapId = 'arena') {
  const group = new THREE.Group();
  scene.add(group);
  const colliders = [];

  function addBox(pos, size, color, opts = {}) {
    const geo = new THREE.BoxGeometry(size.x, size.y, size.z);
    const mat = new THREE.MeshStandardMaterial({
      color, roughness: opts.roughness ?? 0.9, metalness: opts.metalness ?? 0.0,
    });
    const mesh = new THREE.Mesh(geo, mat);
    mesh.position.set(pos.x, pos.y, pos.z);
    mesh.castShadow = opts.cast ?? true;
    mesh.receiveShadow = true;
    group.add(mesh);
    colliders.push({
      min: { x: pos.x - size.x / 2, y: pos.y - size.y / 2, z: pos.z - size.z / 2 },
      max: { x: pos.x + size.x / 2, y: pos.y + size.y / 2, z: pos.z + size.z / 2 },
    });
    return mesh;
  }

  const ARENA = 40;
  const WALL_H = 8;
  const WALL_T = 1;
  const warzone = mapId === 'warzone';

  const floor = new THREE.Mesh(
    new THREE.PlaneGeometry(ARENA * 2, ARENA * 2),
    new THREE.MeshStandardMaterial({ color: warzone ? 0x33342f : 0x2a2f3a, roughness: 1.0 }),
  );
  floor.rotation.x = -Math.PI / 2;
  floor.receiveShadow = true;
  group.add(floor);
  if (!warzone) {
    const grid = new THREE.GridHelper(ARENA * 2, ARENA * 2, 0x3d4658, 0x333a47);
    grid.position.y = 0.01;
    grid.userData.noHit = true;
    group.add(grid);
  }
  colliders.push({ min: { x: -ARENA, y: -1, z: -ARENA }, max: { x: ARENA, y: 0, z: ARENA } });

  const wallColor = warzone ? 0x4a4438 : 0x3a4152;
  addBox({ x: 0, y: WALL_H / 2, z: -ARENA }, { x: ARENA * 2, y: WALL_H, z: WALL_T }, wallColor);
  addBox({ x: 0, y: WALL_H / 2, z: ARENA }, { x: ARENA * 2, y: WALL_H, z: WALL_T }, wallColor);
  addBox({ x: -ARENA, y: WALL_H / 2, z: 0 }, { x: WALL_T, y: WALL_H, z: ARENA * 2 }, wallColor);
  addBox({ x: ARENA, y: WALL_H / 2, z: 0 }, { x: WALL_T, y: WALL_H, z: ARENA * 2 }, wallColor);

  if (warzone) {
    for (const [name, x, z, yaw] of WARZONE) placeProp(group, colliders, name, x, z, yaw);
  } else {
    buildArena({ addBox, wallColor });
  }

  return {
    group,
    colliders,
    playerSpawn: warzone ? { x: 0, y: 0, z: 30 } : { x: 0, y: 0, z: 8 },
    spawnPoints: [
      { x: -ARENA + 4, y: 0, z: -ARENA + 4 },
      { x: ARENA - 4, y: 0, z: -ARENA + 4 },
      { x: -ARENA + 4, y: 0, z: ARENA - 4 },
      { x: ARENA - 4, y: 0, z: ARENA - 4 },
    ],
  };
}

// Map 1 — open arena with crates, a stair platform, and pillars.
function buildArena({ addBox, wallColor }) {
  const crate = 0xc4703a;
  for (const [x, z] of [[-8, -6], [9, -10], [-14, 8], [12, 12], [0, -18], [-20, -16], [18, -2]]) {
    addBox({ x, y: 1, z }, { x: 2, y: 2, z: 2 }, crate, { roughness: 0.7 });
  }
  addBox({ x: -18, y: 1.5, z: 16 }, { x: 10, y: 3, z: 10 }, 0x445066);
  for (let i = 0; i < 8; i++) {
    const h = 0.4 * (i + 1);
    const z = 11 - (8 - i) * 0.7;
    addBox({ x: -18, y: h / 2, z }, { x: 4, y: h, z: 0.8 }, 0x3b4458);
  }
  addBox({ x: 6, y: 4, z: 4 }, { x: 1.5, y: 8, z: 1.5 }, wallColor);
  addBox({ x: -4, y: 4, z: -12 }, { x: 1.5, y: 8, z: 1.5 }, wallColor);
}
