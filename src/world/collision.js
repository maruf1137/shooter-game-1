// collision.js — axis-aligned box collision for an upright player "box".
//
// The player is approximated as an AABB (axis-aligned box): a column of
// width 2*radius and a given height, with its base ("feet") at `pos`.
// The level is a list of static AABB colliders ({min, max} in world space).
//
// We move and resolve ONE axis at a time (X, then Z, then Y). Per-axis
// resolution is simple, deterministic, and gives the crisp "hard stop at
// walls" feel an FPS needs. With the fixed timestep, nothing tunnels.

function playerAABB(pos, radius, height) {
  return {
    min: { x: pos.x - radius, y: pos.y, z: pos.z - radius },
    max: { x: pos.x + radius, y: pos.y + height, z: pos.z + radius },
  };
}

function overlaps(a, b) {
  return (
    a.min.x < b.max.x && a.max.x > b.min.x &&
    a.min.y < b.max.y && a.max.y > b.min.y &&
    a.min.z < b.max.z && a.max.z > b.min.z
  );
}

// Boxes within this horizontal distance of the player are considered (broadphase).
function nearbyColliders(colliders, pos, range = 3) {
  return colliders.filter(
    (c) =>
      pos.x + range > c.min.x && pos.x - range < c.max.x &&
      pos.z + range > c.min.z && pos.z - range < c.max.z,
  );
}

// Resolve the player box against colliders along a single axis.
// Returns the signed correction that was applied on that axis.
function resolveAxis(pos, radius, height, colliders, axis) {
  let correction = 0;
  const box = playerAABB(pos, radius, height);
  for (const c of colliders) {
    if (!overlaps(box, c)) continue;
    // penetration depth in both directions on this axis; push out the short way
    const pushPos = c.max[axis] - box.min[axis]; // move player in +axis
    const pushNeg = box.max[axis] - c.min[axis]; // move player in -axis
    const push = pushPos < pushNeg ? pushPos : -pushNeg;
    pos[axis] += push;
    correction += push;
    // refresh our box after moving
    box.min[axis] += push;
    box.max[axis] += push;
  }
  return correction;
}

// Move the player by `vel * dt` with collision. Mutates `pos` and `vel`.
// Returns { onGround, landed } so the controller can react.
export function moveAndCollide(pos, vel, radius, height, colliders, dt) {
  const near = nearbyColliders(colliders, pos);
  let onGround = false;
  let landed = false;

  // --- horizontal X ---
  pos.x += vel.x * dt;
  let cx = resolveAxis(pos, radius, height, near, 'x');
  if (cx !== 0) {
    // Try to step up over a low ledge instead of dead-stopping.
    if (!tryStep(pos, vel, radius, height, near, 'x', cx)) vel.x = 0;
  }

  // --- horizontal Z ---
  pos.z += vel.z * dt;
  let cz = resolveAxis(pos, radius, height, near, 'z');
  if (cz !== 0) {
    if (!tryStep(pos, vel, radius, height, near, 'z', cz)) vel.z = 0;
  }

  // --- vertical Y ---
  pos.y += vel.y * dt;
  const cy = resolveAxis(pos, radius, height, near, 'y');
  if (cy > 0) {
    // pushed upward => we were moving down into a floor => landed
    if (vel.y < 0) {
      landed = true;
      onGround = true;
    }
    vel.y = 0;
  } else if (cy < 0) {
    // pushed downward => hit a ceiling
    if (vel.y > 0) vel.y = 0;
  }

  // Ground probe: if a tiny step down would touch a floor, we're grounded.
  if (!onGround && groundCheck(pos, radius, height, near)) onGround = true;

  return { onGround, landed };
}

// Attempt to climb a small ledge: undo the horizontal push, raise the player by
// up to stepHeight, and re-test. If the raised position is clear, keep it.
function tryStep(pos, vel, radius, height, colliders, axis, correction) {
  const STEP = 0.45;
  // undo the wall push
  pos[axis] -= correction;
  const savedY = pos.y;
  pos.y += STEP;
  const box = playerAABB(pos, radius, height);
  for (const c of colliders) {
    if (overlaps(box, c)) {
      pos.y = savedY; // no room to step up; revert and let caller stop velocity
      pos[axis] += correction;
      return false;
    }
  }
  return true; // stepped up successfully
}

// Are we resting on (or just above) a surface?
function groundCheck(pos, radius, height, colliders) {
  const probe = { x: pos.x, y: pos.y - 0.08, z: pos.z };
  const box = playerAABB(probe, radius, height);
  for (const c of colliders) {
    if (overlaps(box, c)) return true;
  }
  return false;
}
