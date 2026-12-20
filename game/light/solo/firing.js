/* Light Wars AR — Firing Logics, Precision Streak Multiplier, Cover Check & Reload (firing.js) */
window.LWAR_FIRING = (function () {
  'use strict';

  function renderMagSegments(ammo, maxAmmo, reloading) {
    const wrap = document.getElementById('hud-mag-segments');
    const curEl = document.getElementById('hud-ammo-cur');
    const maxEl = document.getElementById('hud-ammo-max');
    if (!wrap) return;
    wrap.innerHTML = '';
    for (let i = 0; i < maxAmmo; i++) {
      const seg = document.createElement('div');
      const filled = (maxAmmo - 1 - i) < ammo;
      seg.className = `w-2.5 sm:w-3 h-[4px] rounded-[1px] transition-all duration-75 ${filled ? 'bg-white shadow-[0_0_4px_rgba(255,255,255,0.75)]' : 'bg-white/20'}`;
      wrap.appendChild(seg);
    }
    if (curEl) curEl.textContent = reloading ? 'RLD' : ammo;
    if (maxEl) maxEl.textContent = `/${maxAmmo}`;
  }

  function triggerGunRecoil(isADS) {
    const wrap = document.getElementById('fp-gun-wrap');
    if (!wrap) return;
    const cls = isADS ? 'gun-ads-recoil' : 'gun-recoil';
    wrap.classList.remove('gun-recoil', 'gun-ads-recoil');
    void wrap.offsetWidth;
    wrap.classList.add(cls);
  }

  function triggerGunReloadAnim() {
    const wrap = document.getElementById('fp-gun-wrap');
    if (!wrap) return;
    wrap.classList.remove('gun-reloading');
    void wrap.offsetWidth;
    wrap.classList.add('gun-reloading');
  }

  function fireShot(state, canvasW, canvasH, callbacks) {
    if (state.screen !== 'playing' || state.reloading) return;
    if (state.ammo <= 0) {
      callbacks.onStartReload();
      return;
    }

    const w = window.LWAR_GUNS.getWeapon();
    const now = performance.now();
    if (now - state.lastShot < w.fireRateMs) return;
    state.lastShot = now;

    state.ammo -= 1;
    state.shotsFired = (state.shotsFired || 0) + 1;
    window.LWAR_SFX.shoot(w.id);
    window.LWAR_VFX.triggerMuzzleFlash();
    triggerGunRecoil(state.isADS);
    renderMagSegments(state.ammo, state.maxAmmo, false);

    if (state.ammo === 3) window.LWAR_DIALOGUES.say('lowAmmo');

    const cx = canvasW * 0.5;
    const cy = canvasH * 0.5;
    const muzzleX = cx;
    const muzzleY = canvasH - 120;
    const baseDmg = window.LWAR_GUNS.getWeaponDamage(w);
    const spreadMult = state.isADS ? 0.35 : 1.0;

    let anyHit = false;
    for (let p = 0; p < w.pellets; p++) {
      const tx = cx + (Math.random() - 0.5) * w.spreadPx * 2 * spreadMult;
      const ty = cy + (Math.random() - 0.5) * w.spreadPx * 2 * spreadMult;

      let hitDrone = null;
      let bestDist = Infinity;
      for (let i = 0; i < state.drones.length; i++) {
        const d = state.drones[i];
        if (!d.visible) continue;
        const distPx = Math.hypot(tx - d.screenX, ty - d.screenY);
        if (distPx <= d.screenRadius * 1.0 && d.dist < bestDist) {
          bestDist = d.dist;
          hitDrone = d;
        }
      }

      window.LWAR_VFX.spawnTracer(muzzleX, muzzleY, tx, ty, w.tracerColor);

      if (hitDrone) {
        if (window.LWAR_AI_COVER && window.LWAR_AI_COVER.isDroneProtectedByCover(hitDrone)) {
          window.LWAR_SFX.click();
          window.LWAR_VFX.spawnSparks(tx, ty, '#94a3b8', 4);
          window.LWAR_VFX.spawnDamageText(tx, ty - 14, 'COVER!', '#f59e0b');
          window.LWAR_DIALOGUES.say('droneHiding');
          continue;
        }

        anyHit = true;
        state.shotsHit = (state.shotsHit || 0) + 1;
        state.comboStreak = (state.comboStreak || 0) + 1;
        const streakMult = state.comboStreak >= 6 ? 1.35 : (state.comboStreak >= 3 ? 1.15 : 1.0);

        const centerDist = Math.hypot(tx - hitDrone.screenX, ty - hitDrone.screenY);
        const isCrit = state.isADS && centerDist < hitDrone.screenRadius * 0.38;
        const dmg = Math.round(baseDmg * (isCrit ? 1.6 : 1.0) * streakMult);
        hitDrone.hp -= dmg;
        hitDrone.hitFlash = 0.11;
        hitDrone.justHit = true;

        window.LWAR_SFX.hit(isCrit);
        window.LWAR_VFX.triggerHitmarker(isCrit);
        window.LWAR_VFX.spawnSparks(tx, ty, isCrit ? '#fbbf24' : w.tracerColor, 6);
        window.LWAR_VFX.spawnDamageText(tx, ty - 14, isCrit ? `${dmg} CRIT` : `${dmg}`, isCrit ? '#fbbf24' : '#ffffff');

        if (hitDrone.hp <= 0) {
          callbacks.onDroneDestroyed(hitDrone);
        } else {
          callbacks.onHudUpdate();
        }
      }
    }

    if (!anyHit) {
      state.comboStreak = 0;
      callbacks.onHudUpdate();
    }

    if (state.ammo === 0) setTimeout(callbacks.onStartReload, 180);
  }

  return { renderMagSegments, triggerGunRecoil, triggerGunReloadAnim, fireShot };
})();
