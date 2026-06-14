// input.js — keyboard + mouse + pointer lock. Single owner of all raw input.
import { CONFIG } from '../config.js';

export function createInput(canvas) {
  const keys = new Set();
  const mouse = { dx: 0, dy: 0, left: false, right: false };
  let aimActive = false; // scope toggle: flips on each right-click
  let pendingSlot = -1; // weapon slot requested via number key
  let wheelDir = 0; // accumulated mouse-wheel direction for weapon cycling
  let locked = false;
  const listeners = { lock: [], unlock: [] };

  // --- keyboard (use event.code = physical key, layout-independent) ---
  window.addEventListener('keydown', (e) => {
    keys.add(e.code);
    if (e.code === 'Space') e.preventDefault(); // stop page scroll
    const m = /^Digit([1-9])$/.exec(e.code); // weapon select
    if (m) pendingSlot = parseInt(m[1], 10) - 1;
  });
  window.addEventListener('keyup', (e) => keys.delete(e.code));
  window.addEventListener('blur', () => keys.clear()); // avoid stuck keys on focus loss

  // --- pointer lock ---
  // Listen on the whole document so a click on the start/pause overlay (which sits
  // above the canvas) still starts the game. requestPointerLock from any user
  // gesture in the page is allowed.
  document.addEventListener('click', () => {
    if (!locked) canvas.requestPointerLock();
  });
  document.addEventListener('pointerlockchange', () => {
    locked = document.pointerLockElement === canvas;
    if (locked) listeners.lock.forEach((f) => f());
    else {
      keys.clear();
      mouse.left = mouse.right = false;
      aimActive = false; // un-scope when the game loses focus / pauses
      pendingSlot = -1;
      wheelDir = 0;
      listeners.unlock.forEach((f) => f());
    }
  });

  // --- mouse ---
  window.addEventListener('mousemove', (e) => {
    if (!locked) return;
    mouse.dx += e.movementX;
    mouse.dy += e.movementY;
  });
  window.addEventListener('mousedown', (e) => {
    if (!locked) return;
    if (e.button === 0) mouse.left = true;
    if (e.button === 2) {
      mouse.right = true;
      aimActive = !aimActive; // toggle scope on each right-click press
    }
  });
  window.addEventListener('mouseup', (e) => {
    if (e.button === 0) mouse.left = false;
    if (e.button === 2) mouse.right = false;
  });
  window.addEventListener('contextmenu', (e) => e.preventDefault());
  window.addEventListener('wheel', (e) => {
    if (!locked) return;
    wheelDir += Math.sign(e.deltaY); // down = next weapon, up = previous
  }, { passive: true });

  return {
    isDown: (code) => keys.has(code),
    get locked() {
      return locked;
    },
    onLock: (f) => listeners.lock.push(f),
    onUnlock: (f) => listeners.unlock.push(f),
    // mouse buttons
    get firePressed() {
      return mouse.left;
    },
    get aimPressed() {
      return mouse.right;
    },
    // scope state as a toggle (first right-click on, second off)
    get aimActive() {
      return aimActive;
    },
    clearAim() {
      aimActive = false;
    },
    // run = hold either Shift key
    get sprintActive() {
      return keys.has('ShiftLeft') || keys.has('ShiftRight');
    },
    clearSprint() {
      keys.delete('ShiftLeft');
      keys.delete('ShiftRight');
    },
    // Consume a weapon-switch request: { slot: index or -1, wheel: -1|0|1 }.
    consumeWeaponSwitch() {
      const slot = pendingSlot;
      const wheel = Math.sign(wheelDir);
      pendingSlot = -1;
      wheelDir = 0;
      return { slot, wheel };
    },
    // Consume accumulated mouse motion as yaw/pitch deltas for this frame.
    consumeLook() {
      const yawDelta = -mouse.dx * CONFIG.mouseSensitivity;
      const pitchDelta = -mouse.dy * CONFIG.mouseSensitivity * (CONFIG.invertY ? -1 : 1);
      mouse.dx = 0;
      mouse.dy = 0;
      return { yawDelta, pitchDelta };
    },
  };
}
