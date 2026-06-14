// postfx.js — post-processing stack (bloom). Makes bright things glow, which
// transforms the look of muzzle flashes, tracers, and emissive props.
import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';

export function createPostFX(renderer, scene, camera) {
  const composer = new EffectComposer(renderer);
  composer.addPass(new RenderPass(scene, camera));

  // (strength, radius, threshold) — only luminance above threshold blooms
  const bloom = new UnrealBloomPass(
    new THREE.Vector2(window.innerWidth, window.innerHeight),
    0.55, // strength
    0.6, // radius
    0.8, // threshold
  );
  composer.addPass(bloom);
  composer.addPass(new OutputPass());

  let enabled = true;

  return {
    bloom,
    setSize(w, h) {
      composer.setSize(w, h);
    },
    setEnabled(on) {
      enabled = on;
    },
    render() {
      if (enabled) composer.render();
      else renderer.render(scene, camera);
    },
  };
}
