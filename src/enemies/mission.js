// mission.js — objective/mission mode: a finite sequence of escalating waves.
// Clear a wave's enemies -> short intermission -> next wave. Clear them all -> victory.
import { createEnemy } from './enemy.js';

// Difficulty comes from NUMBERS and enemy MIX: each wave has more enemies, more
// alive at once, and a nastier blend of types. Enemy stats stay fixed per type.
const WAVES = [
  { total: 5, maxAlive: 4 },
  { total: 8, maxAlive: 5 },
  { total: 12, maxAlive: 7 },
  { total: 17, maxAlive: 9 },
  { total: 24, maxAlive: 11 },
];

// Per-wave type weights (0-based). Later waves introduce rushers then heavies.
const WAVE_MIX = [
  { grunt: 1 },
  { grunt: 0.75, rusher: 0.25 },
  { grunt: 0.6, rusher: 0.3, heavy: 0.1 },
  { grunt: 0.45, rusher: 0.35, heavy: 0.2 },
  { grunt: 0.35, rusher: 0.4, heavy: 0.25 },
];

function pickType(waveIndex) {
  const mix = WAVE_MIX[Math.min(waveIndex, WAVE_MIX.length - 1)];
  const total = Object.values(mix).reduce((a, b) => a + b, 0);
  let r = Math.random() * total;
  for (const [type, w] of Object.entries(mix)) {
    r -= w;
    if (r <= 0) return type;
  }
  return 'grunt';
}

function setBanner(m, text, secs) {
  m.banner = text;
  m.bannerTimer = secs;
}

export function createMission(parent, assets) {
  const m = {
    waves: WAVES,
    index: 0,
    status: 'idle', // 'active' | 'intermission' | 'victory'
    total: 0,
    killed: 0,
    spawned: 0,
    maxAlive: 0,
    spawnTimer: 0,
    interTimer: 0,
    banner: '',
    bannerTimer: 0,
    onVictory: null,
    onWaveStart: null, // called when each wave begins (used to resupply ammo)
  };

  function loadWave(i) {
    const w = m.waves[i];
    m.index = i;
    m.total = w.total;
    m.maxAlive = w.maxAlive;
    m.killed = 0;
    m.spawned = 0;
    m.spawnTimer = 0.5;
    m.status = 'active';
    setBanner(m, `WAVE ${i + 1} / ${m.waves.length}`, 2.2);
    if (m.onWaveStart) m.onWaveStart(i);
  }

  m.start = () => {
    m.index = 0;
    loadWave(0);
  };

  // Called by main whenever an enemy is killed.
  m.onKill = () => {
    if (m.status !== 'active') return;
    m.killed++;
    if (m.killed >= m.total) {
      if (m.index >= m.waves.length - 1) {
        m.status = 'victory';
        setBanner(m, 'MISSION COMPLETE', 5);
        if (m.onVictory) m.onVictory();
      } else {
        m.status = 'intermission';
        m.interTimer = 4;
        setBanner(m, 'SECTOR CLEAR', 2.5);
      }
    }
  };

  m.update = (enemies, player, level, dt) => {
    if (m.bannerTimer > 0) m.bannerTimer -= dt;

    if (m.status === 'active') {
      const live = enemies.filter((e) => !e.dead).length;
      if (m.spawned < m.total && live < m.maxAlive) {
        m.spawnTimer -= dt;
        if (m.spawnTimer <= 0) {
          enemies.push(createEnemy(parent, pickSpawn(level.spawnPoints, player), assets, pickType(m.index)));
          m.spawned++;
          m.spawnTimer = 1.2;
        }
      }
    } else if (m.status === 'intermission') {
      m.interTimer -= dt;
      if (m.interTimer <= 0) loadWave(m.index + 1);
    }
  };

  // Live objective text for the HUD.
  m.objectiveText = () => {
    if (m.status === 'intermission') return 'Next wave incoming...';
    if (m.status === 'victory') return 'All hostiles eliminated';
    return `Eliminate hostiles  ${m.killed} / ${m.total}`;
  };

  return m;
}

function pickSpawn(points, player) {
  let best = points[0];
  let bestScore = -1;
  for (const p of points) {
    const d = Math.hypot(p.x - player.pos.x, p.z - player.pos.z);
    const score = d + Math.random() * 10; // prefer farther, with some variety
    if (score > bestScore) {
      bestScore = score;
      best = p;
    }
  }
  return { x: best.x, y: best.y, z: best.z };
}
