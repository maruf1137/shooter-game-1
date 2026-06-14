// settings.js — settings panel: sensitivity, FOV, volume, invert-Y, bloom.
// Persists to localStorage and applies live via the provided apply() callback.
const KEY = 'neonops_settings';
const BASE_SENS = 0.0022;

const DEFAULTS = { sensitivity: 1.0, fov: 80, volume: 0.6, invertY: false, bloom: true };

function load() {
  try {
    return { ...DEFAULTS, ...JSON.parse(localStorage.getItem(KEY) || '{}') };
  } catch {
    return { ...DEFAULTS };
  }
}
function save(s) {
  try {
    localStorage.setItem(KEY, JSON.stringify(s));
  } catch {
    /* ignore */
  }
}

// apply(values) receives { mouseSensitivity, fov, volume, invertY, bloom }.
export function createSettings(apply) {
  const $ = (id) => document.getElementById(id);
  const panel = $('settings');
  // swallow all clicks inside the panel so they don't trigger pointer-lock
  // (which would start/resume the game behind the open settings)
  panel.addEventListener('click', (e) => e.stopPropagation());
  panel.addEventListener('mousedown', (e) => e.stopPropagation());
  const s = load();

  const sens = $('set-sens');
  const fov = $('set-fov');
  const vol = $('set-vol');
  const invert = $('set-invert');
  const bloom = $('set-bloom');
  const sensV = $('set-sens-v');
  const fovV = $('set-fov-v');
  const volV = $('set-vol-v');

  function pushToInputs() {
    sens.value = s.sensitivity;
    fov.value = s.fov;
    vol.value = s.volume;
    invert.checked = s.invertY;
    bloom.checked = s.bloom;
    sensV.textContent = s.sensitivity.toFixed(2);
    fovV.textContent = s.fov;
    volV.textContent = `${Math.round(s.volume * 100)}%`;
  }

  function applyAll() {
    apply({
      mouseSensitivity: BASE_SENS * s.sensitivity,
      fov: s.fov,
      volume: s.volume,
      invertY: s.invertY,
      bloom: s.bloom,
    });
  }

  function onChange() {
    s.sensitivity = parseFloat(sens.value);
    s.fov = parseInt(fov.value, 10);
    s.volume = parseFloat(vol.value);
    s.invertY = invert.checked;
    s.bloom = bloom.checked;
    pushToInputs();
    applyAll();
    save(s);
  }

  // wire inputs; stopPropagation so clicks don't trigger pointer-lock/start
  for (const el of [sens, fov, vol, invert, bloom]) {
    el.addEventListener('input', onChange);
    el.addEventListener('click', (e) => e.stopPropagation());
    el.addEventListener('mousedown', (e) => e.stopPropagation());
  }

  function bindOpen(id) {
    const b = $(id);
    if (b) {
      b.addEventListener('click', (e) => {
        e.stopPropagation();
        panel.classList.add('show');
      });
    }
  }
  bindOpen('set-open-menu');
  bindOpen('set-open-pause');
  $('set-back').addEventListener('click', (e) => {
    e.stopPropagation();
    panel.classList.remove('show');
  });

  pushToInputs();
  applyAll(); // apply stored settings at boot

  return { values: s };
}
