// assets.js — glTF model loading + skinned-mesh cloning.
// Models live in ./3d-assets (self-contained .gltf, everything embedded).
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { clone as cloneSkinned } from 'three/addons/utils/SkeletonUtils.js';

const loader = new GLTFLoader();
const BASE = './3d-assets';

export function loadGLTF(url) {
  return new Promise((resolve, reject) => {
    loader.load(url, resolve, undefined, reject);
  });
}

export { cloneSkinned };

// path to an Environment prop by name (e.g. 'Container_Long')
export function envPath(name) {
  return `${BASE}/Environment/glTF/${name}.gltf`;
}

export const MODEL_PATHS = {
  // animated characters
  enemy: `${BASE}/Characters/glTF/Character_Enemy.gltf`,
  hazmat: `${BASE}/Characters/glTF/Character_Hazmat.gltf`,
  soldier: `${BASE}/Characters/glTF/Character_Soldier.gltf`,
  // weapon view-models
  gun_rifle: `${BASE}/Guns/glTF/AK.gltf`,
  gun_pistol: `${BASE}/Guns/glTF/Pistol.gltf`,
  gun_shotgun: `${BASE}/Guns/glTF/Shotgun.gltf`,
  gun_sniper: `${BASE}/Guns/glTF/Sniper.gltf`,
};

// Load a set of models by key; returns an object whose fields fill in async.
// Spawning/building code checks for null and falls back to primitives until ready.
export function preloadAssets(keys) {
  const assets = {};
  for (const key of keys) {
    assets[key] = null;
    loadGLTF(MODEL_PATHS[key])
      .then((g) => { assets[key] = g; })
      .catch((e) => console.warn(`[assets] failed to load ${key}:`, e));
  }
  return assets;
}
