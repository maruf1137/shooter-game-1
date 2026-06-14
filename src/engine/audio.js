// audio.js — synthesized SFX with 3D positional audio (Web Audio API, no files).
// Positional sounds (enemy gunfire, footsteps) are panned by world position
// relative to the camera listener, so you can hear where threats are.
import * as THREE from 'three';

export function createAudio() {
  let ctx = null;
  let master = null;
  let noiseBuffer = null;
  let ambient = null;
  let muted = false;
  let volume = 0.6;
  const _fwd = new THREE.Vector3();

  function ensure() {
    if (!ctx) {
      ctx = new (window.AudioContext || window.webkitAudioContext)();
      master = ctx.createGain();
      master.gain.value = muted ? 0 : volume;
      master.connect(ctx.destination);
      const n = ctx.sampleRate * 0.4;
      noiseBuffer = ctx.createBuffer(1, n, ctx.sampleRate);
      const data = noiseBuffer.getChannelData(0);
      for (let i = 0; i < n; i++) data[i] = Math.random() * 2 - 1;
    }
    if (ctx.state === 'suspended') ctx.resume();
  }

  // A panner placed at a world position; sound routed through it is spatialized.
  function panner(pos) {
    const p = ctx.createPanner();
    p.panningModel = 'HRTF';
    p.distanceModel = 'inverse';
    p.refDistance = 5;
    p.maxDistance = 90;
    p.rolloffFactor = 1.1;
    if (p.positionX) {
      p.positionX.value = pos.x;
      p.positionY.value = pos.y;
      p.positionZ.value = pos.z;
    } else {
      p.setPosition(pos.x, pos.y, pos.z);
    }
    p.connect(master);
    return p;
  }

  function noise(dur, freq, type, gain, decay, dest) {
    const src = ctx.createBufferSource();
    src.buffer = noiseBuffer;
    const filt = ctx.createBiquadFilter();
    filt.type = type;
    filt.frequency.value = freq;
    const g = ctx.createGain();
    const t = ctx.currentTime;
    g.gain.setValueAtTime(gain, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + decay);
    src.connect(filt).connect(g).connect(dest || master);
    src.start(t);
    src.stop(t + dur);
  }

  function tone(freq, dur, gain, type, dest) {
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    const t = ctx.currentTime;
    osc.type = type || 'sine';
    osc.frequency.setValueAtTime(freq, t);
    osc.frequency.exponentialRampToValueAtTime(Math.max(20, freq * 0.5), t + dur);
    g.gain.setValueAtTime(gain, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    osc.connect(g).connect(dest || master);
    osc.start(t);
    osc.stop(t + dur);
  }

  return {
    ensure,

    // Update the listener to match the camera each frame.
    updateListener(camera) {
      if (!ctx) return;
      const l = ctx.listener;
      const p = camera.position;
      camera.getWorldDirection(_fwd);
      if (l.positionX) {
        l.positionX.value = p.x;
        l.positionY.value = p.y;
        l.positionZ.value = p.z;
        l.forwardX.value = _fwd.x;
        l.forwardY.value = _fwd.y;
        l.forwardZ.value = _fwd.z;
        l.upX.value = 0;
        l.upY.value = 1;
        l.upZ.value = 0;
      } else {
        l.setPosition(p.x, p.y, p.z);
        l.setOrientation(_fwd.x, _fwd.y, _fwd.z, 0, 1, 0);
      }
    },

    setVolume(v) {
      volume = v;
      if (master && !muted) master.gain.value = v;
    },
    toggleMute() {
      muted = !muted;
      if (master) master.gain.value = muted ? 0 : volume;
      return muted;
    },

    startAmbient() {
      if (!ctx || ambient) return;
      const src = ctx.createBufferSource();
      src.buffer = noiseBuffer;
      src.loop = true;
      const filt = ctx.createBiquadFilter();
      filt.type = 'lowpass';
      filt.frequency.value = 380;
      const g = ctx.createGain();
      g.gain.value = 0.05;
      src.connect(filt).connect(g).connect(master);
      src.start();
      ambient = { src, g };
    },

    // --- player weapon (centered) ---
    shot() {
      if (!ctx) return;
      noise(0.12, 1800, 'lowpass', 0.7, 0.09);
      tone(140, 0.12, 0.5, 'triangle');
    },
    dry() {
      if (!ctx) return;
      noise(0.03, 4000, 'highpass', 0.25, 0.03);
    },
    reload() {
      if (!ctx) return;
      tone(300, 0.05, 0.3, 'square');
      setTimeout(() => ctx && tone(220, 0.06, 0.3, 'square'), 250);
    },
    impact() {
      if (!ctx) return;
      noise(0.06, 2500, 'bandpass', 0.3, 0.05);
    },
    pickup() {
      if (!ctx) return;
      tone(660, 0.1, 0.25, 'square');
      setTimeout(() => ctx && tone(990, 0.12, 0.25, 'square'), 70);
    },
    footstep() {
      if (!ctx) return;
      noise(0.05, 550, 'lowpass', 0.1, 0.05);
    },
    headshot() {
      if (!ctx) return;
      tone(1200, 0.08, 0.3, 'square');
      setTimeout(() => ctx && tone(1700, 0.1, 0.28, 'square'), 50);
    },
    heartbeat() {
      if (!ctx) return;
      tone(60, 0.16, 0.5, 'sine');
      setTimeout(() => ctx && tone(55, 0.14, 0.4, 'sine'), 150);
    },
    lowAmmo() {
      if (!ctx) return;
      tone(440, 0.08, 0.22, 'square');
    },

    // --- positional (enemies) ---
    shotAt(pos) {
      if (!ctx) return;
      const p = panner(pos);
      noise(0.14, 1400, 'lowpass', 0.65, 0.11, p);
      tone(115, 0.14, 0.4, 'sawtooth', p);
    },
    footstepAt(pos) {
      if (!ctx) return;
      const p = panner(pos);
      noise(0.05, 500, 'lowpass', 0.18, 0.06, p);
    },
  };
}
