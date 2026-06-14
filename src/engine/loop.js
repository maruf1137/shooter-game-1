// loop.js — fixed-timestep game loop with delta clamping.
// fixedUpdate(step): deterministic gameplay (movement, collision, AI, combat).
// variableUpdate(dt): visual-only smoothing (camera bob, effects, HUD).

const FIXED = 1 / 60;
const MAX_DT = 0.05; // clamp big spikes (tab switch / GC) so nothing teleports

export function startLoop({ fixedUpdate, variableUpdate, render, timeScale }) {
  const scale = timeScale || (() => 1);
  let last = performance.now();
  let acc = 0;

  function frame(now) {
    let dt = (now - last) / 1000;
    last = now;
    if (dt > MAX_DT) dt = MAX_DT;
    // timeScale slows the gameplay (fixed) clock for slow-mo; render dt stays real
    acc += dt * scale();

    // A thrown frame must not kill the rAF loop (which freezes the game). Log
    // and keep going so errors are recoverable and visible in the console.
    try {
      let steps = 0;
      while (acc >= FIXED && steps < 5) {
        fixedUpdate(FIXED);
        acc -= FIXED;
        steps++;
      }
      if (steps === 5) acc = 0; // we fell badly behind; drop the backlog
      variableUpdate(dt);
      render();
    } catch (e) {
      console.error('[loop] frame error:', e);
    }
    requestAnimationFrame(frame);
  }

  requestAnimationFrame(frame);
}
