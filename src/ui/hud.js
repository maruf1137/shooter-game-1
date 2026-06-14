// hud.js — reads game state and updates the DOM overlay. Never drives gameplay.

export function createHUD() {
  const $ = (id) => document.getElementById(id);
  const ammoMag = $('ammo-mag');
  const ammoReserve = $('ammo-reserve');
  const weaponName = $('weapon-name');
  const reloadHint = $('reload-hint');
  const crosshair = $('crosshair');
  const reddot = $('reddot');
  const healthFill = $('health-fill');
  const healthNum = $('health-num');
  const scoreEl = $('score');
  const waveEl = $('wave');
  const enemiesEl = $('enemies-left');
  const objectiveEl = $('objective');
  const bannerEl = $('banner');
  const vignette = $('vignette');

  return {
    update(weapon, player, game, mission, liveEnemies, moving) {
      // ammo
      ammoMag.textContent = weapon.mag;
      ammoReserve.textContent = weapon.reserve;
      ammoMag.classList.toggle('empty', weapon.mag === 0);
      reloadHint.classList.toggle('show', weapon.mag === 0 && !weapon.reloading);
      ammoMag.classList.toggle('low', weapon.mag + weapon.reserve <= 10 && weapon.mag + weapon.reserve > 0);

      // health
      const hpPct = Math.max(0, (player.hp / player.maxHp) * 100);
      healthFill.style.width = `${hpPct}%`;
      healthNum.textContent = Math.ceil(player.hp);
      healthFill.classList.toggle('low', hpPct < 30);

      // damage vignette
      const recent = Math.max(0, 1 - player.timeSinceHit / 1.2);
      const lowHp = Math.max(0, 1 - player.hp / player.maxHp);
      vignette.style.opacity = Math.min(0.85, recent * 0.7 + lowHp * 0.5).toFixed(2);
      vignette.classList.toggle('critical', hpPct < 30); // pulsing red when low

      // weapon name
      weaponName.textContent = weapon.def.name.toUpperCase();

      // mission / objective
      scoreEl.textContent = game.score.toLocaleString();
      waveEl.textContent = `${mission.index + 1} / ${mission.waves.length}`;
      enemiesEl.textContent = liveEnemies;
      objectiveEl.textContent = mission.objectiveText();

      // center banner (wave announcements)
      if (mission.bannerTimer > 0) {
        bannerEl.textContent = mission.banner;
        bannerEl.style.opacity = Math.min(1, mission.bannerTimer).toFixed(2);
        bannerEl.classList.add('show');
      } else {
        bannerEl.classList.remove('show');
      }

      // crosshair + scope
      const base = weapon.ads > 0.5 ? weapon.def.adsSpread : weapon.def.hipSpread;
      const spread = base + (moving ? weapon.def.moveSpread : 0) + weapon.bloom;
      crosshair.style.setProperty('--gap', `${(3 + spread * 380).toFixed(1)}px`);
      reddot.style.opacity = weapon.ads.toFixed(2);
      crosshair.style.opacity = (1 - weapon.ads).toFixed(2);
    },

    hitMark(kind) {
      crosshair.classList.remove('hit', 'kill');
      void crosshair.offsetWidth;
      crosshair.classList.add(kind === 'kill' ? 'kill' : 'hit');
    },

    ammoToast(amount) {
      const el = $('ammo-toast');
      el.textContent = `+${amount} AMMO`;
      el.classList.remove('show');
      void el.offsetWidth;
      el.classList.add('show');
    },

    popup(text) {
      const el = $('feedback');
      el.textContent = text;
      el.classList.remove('show');
      void el.offsetWidth;
      el.classList.add('show');
    },

    setCombo(streak) {
      const el = $('combo');
      if (streak >= 2) {
        el.textContent = `${streak}× STREAK`;
        el.classList.add('show');
      } else {
        el.classList.remove('show');
      }
    },

    setBest(best) {
      $('menu-best').textContent = best.toLocaleString();
    },

    setRun(on) {
      $('run-indicator').classList.toggle('show', on);
    },

    // kind: 'gameover' | 'victory'
    showResult(kind, score, waveReached, best) {
      if (kind === 'gameover') {
        $('final-score').textContent = score.toLocaleString();
        $('final-wave').textContent = waveReached;
        $('final-best').textContent = best.toLocaleString();
      } else {
        $('win-score').textContent = score.toLocaleString();
        $('win-best').textContent = best.toLocaleString();
      }
    },
  };
}
