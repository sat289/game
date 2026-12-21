/* Light Wars AR — Upgraded Firing Logics, EMP Stun, Precision Streak, Shell Casings & Hand-Down Reload (firing.js) */
window.LWAR_FIRING = (function () {
  'use strict';

  function renderMagSegments(ammo, maxAmmo, reloading) {
    const wrap = document.getElementById('hud-mag-segments');
    const curEl = document.getElementById('hud-ammo-cur');
    const maxEl = document.getElementById('hud-ammo-max');
    const lowEl = document.getElementById('low-ammo-banner');
    if (!wrap) return;

    const isLow = !reloading && ammo > 0 && ammo <= Math.max(3, Math.ceil(maxAmmo * 0.28));
    const isEmpty = !reloading && ammo <= 0;

    // Cap visible vertical bars to 20 segments for clean 16:9 HUD even for 60-round Minigun
    const displaySegs = Math.min(20, maxAmmo);
    const filledSegs = Math.ceil((ammo / Math.max(1, maxAmmo)) * displaySegs);

    wrap.innerHTML = '';
    for (let i = 0; i < displaySegs; i++) {
      const seg = document.createElement('div');
      const filled = (displaySegs - 1 - i) < filledSegs;
      let colorCls = 'bg-white/20';
      if (filled) {
        if (isLow || isEmpty) colorCls = 'bg-amber-400 shadow-[0_0_6px_rgba(251,191,36,0.9)]';
        else colorCls = 'bg-white shadow-[0_0_4px_rgba(255,255,255,0.75)]';
      }
      seg.className = `w-2.5 sm:w-3 h-[4px] rounded-[1px] transition-all duration-75 ${colorCls}`;
      wrap.appendChild(seg);
    }

    if (curEl) {
      curEl.textContent = reloading ? 'RLD' : ammo;
      curEl.className = `text-lg sm:text-xl font-black ${
        reloading ? 'text-sky-300' : (isLow || isEmpty ? 'text-amber-400' : 'text-white')
      }`;
    }
    if (maxEl) maxEl.textContent = `/${maxAmmo}`;
    if (lowEl) {
      if (reloading) {
        lowEl.textContent = 'RELOADING...';
        lowEl.className = 'low-ammo-pill text-sky-300 border-sky-400/50 pulse-warn';
      } else if (isEmpty) {
        lowEl.textContent = 'EMPTY — RELOAD';
        lowEl.className = 'low-ammo-pill text-rose-400 border-rose-500/60 pulse-warn';
      } else if (isLow) {
        lowEl.textContent = 'LOW AMMO';
        lowEl.className = 'low-ammo-pill text-amber-300 border-amber-400/60 pulse-warn';
      } else {
        lowEl.className = 'hidden';
      }
    }
  }

  function triggerGunRecoil(isADS) {
    const wrap = document.getElementById('fp-gun-wrap');
    if (!wrap) return;
    const cls = isADS ? 'gun-ads-recoil' : 'gun-recoil';
    wrap.classList.remove('gun-recoil', 'gun-ads-recoil', 'gun-swapping');
    void wrap.offsetWidth;
    wrap.classList.add(cls);
  }

  function triggerGunReloadAnim(reloadMs) {
    const wrap = document.getElementById('fp-gun-wrap');
    if (!wrap) return;
    const durSec = Math.max(0.85, (reloadMs || 1400) / 1000);
    wrap.style.setProperty('--reload-dur', `${durSec}s`);
    wrap.classList.remove('gun-reloading', 'gun-recoil', 'gun-ads-recoil', 'gun-swapping');
    void wrap.offsetWidth;
    wrap.classList.add('gun-reloading');
  }

  function triggerGunSwapAnim() {
    const wrap = document.getElementById('fp-gun-wrap');
    if (!wrap) return;
    wrap.classList.remove('gun-swapping', 'gun-reloading', 'gun-recoil', 'gun-ads-recoil');
    void wrap.offsetWidth;
    wrap.classList.add('gun-swapping');
  }

  function fireShot(state, canvasW, canvasH, callbacks) {
    if (state.screen !== 'playing' || state.reloading) return;
    if (state.ammo <= 0) {
      if (window.LWAR_SFX && window.LWAR_SFX.dryFire) window.LWAR_SFX.dryFire();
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
    window.LWAR_VFX.triggerMuzzleFlash(w.muzzleColor || w.tracerColor);
    if (window.LWAR_VFX.spawnShellCasing) {
      window.LWAR_VFX.spawnShellCasing(canvasW * 0.56, canvasH - 110, w.casingColor || '#facc15');
    }
    triggerGunRecoil(state.isADS);
    renderMagSegments(state.ammo, state.maxAmmo, false);

    const lowThreshold = Math.max(3, Math.ceil(state.maxAmmo * 0.25));
    if (state.ammo === lowThreshold) {
      if (window.LWAR_SFX.lowAmmo) window.LWAR_SFX.lowAmmo();
      if (window.LWAR_DIALOGUES) window.LWAR_DIALOGUES.say('lowAmmo');
    }

    const cx = canvasW * 0.5;
    const cy = canvasH * 0.5;
    const muzzleX = cx;
    const muzzleY = canvasH - 125;
    const baseDmg = window.LWAR_GUNS.getWeaponDamage(w);
    const spreadMult = state.isADS ? 0.32 : 1.0;

    let anyHit = false;
    for (let p = 0; p < (w.pellets || 1); p++) {
      const tx = cx + (Math.random() - 0.5) * w.spreadPx * 2 * spreadMult;
      const ty = cy + (Math.random() - 0.5) * w.spreadPx * 2 * spreadMult;

      let hitDrone = null;
      let bestDist = Infinity;
      for (let i = 0; i < state.drones.length; i++) {
        const d = state.drones[i];
        if (!d.visible) continue;
        const distPx = Math.hypot(tx - d.screenX, ty - d.screenY);
        if (distPx <= d.screenRadius * 1.05 && d.dist < bestDist) {
          bestDist = d.dist;
          hitDrone = d;
        }
      }

      window.LWAR_VFX.spawnTracer(muzzleX, muzzleY, tx, ty, w.tracerColor);
      if (w.empStun > 0 && window.LWAR_VFX.spawnEmpArc) {
        window.LWAR_VFX.spawnEmpArc(muzzleX, muzzleY, tx, ty, w.tracerColor);
      }

      if (hitDrone) {
        if (window.LWAR_AI_COVER && window.LWAR_AI_COVER.isDroneProtectedByCover(hitDrone)) {
          window.LWAR_SFX.click();
          window.LWAR_VFX.spawnSparks(tx, ty, '#94a3b8', 5);
          window.LWAR_VFX.spawnDamageText(tx, ty - 14, 'COVER!', '#f59e0b');
          if (window.LWAR_DIALOGUES) window.LWAR_DIALOGUES.say('droneHiding');
          continue;
        }

        anyHit = true;
        state.shotsHit = (state.shotsHit || 0) + 1;
        state.comboStreak = (state.comboStreak || 0) + 1;

        const streakMult = Math.min(2.0, 1 + Math.floor(state.comboStreak / 5) * 0.15);
        const distFromCenter = Math.hypot(tx - hitDrone.screenX, ty - hitDrone.screenY);
        const isCrit = distFromCenter < hitDrone.screenRadius * 0.36;
        let dmg = Math.round(baseDmg * (isCrit ? 1.55 : 1.0) * streakMult);

        // Shield absorption rule (EMP deals 2x damage to shields!)
        if (hitDrone.shield && hitDrone.shield > 0) {
          const shieldDmg = w.empStun > 0 ? Math.round(dmg * 2.0) : dmg;
          hitDrone.shield = Math.max(0, hitDrone.shield - shieldDmg);
          if (window.LWAR_SFX.shieldHit) window.LWAR_SFX.shieldHit();
          window.LWAR_VFX.spawnSparks(tx, ty, '#38bdf8', 9);
          window.LWAR_VFX.spawnDamageText(tx, ty - 18, hitDrone.shield <= 0 ? 'SHIELD BREAK!' : `-${shieldDmg} SHD`, '#38bdf8');
          if (hitDrone.shield <= 0 && window.LWAR_VFX.spawnShockwave) {
            window.LWAR_VFX.spawnShockwave(hitDrone.screenX, hitDrone.screenY, '#38bdf8', 80);
          }
        } else {
          hitDrone.hp -= dmg;
          hitDrone.hitFlash = 0.16;
          window.LWAR_SFX.hit(isCrit);
          window.LWAR_VFX.triggerHitmarker(isCrit);
          window.LWAR_VFX.spawnSparks(tx, ty, isCrit ? '#fbbf24' : w.tracerColor, isCrit ? 12 : 7);
          window.LWAR_VFX.spawnDamageText(tx, ty - 16, isCrit ? `CRIT -${dmg}` : `-${dmg}`, isCrit ? '#fbbf24' : '#ffffff');
        }

        // EMP Stun rule
        if (w.empStun > 0) {
          hitDrone.stunTimer = Math.max(hitDrone.stunTimer || 0, w.empStun);
          if (window.LWAR_SFX.emp) window.LWAR_SFX.emp();
          if (window.LWAR_VFX.spawnShockwave) window.LWAR_VFX.spawnShockwave(hitDrone.screenX, hitDrone.screenY, '#10b981', 64);
        }

        if (hitDrone.hp <= 0) {
          if (window.LWAR_VFX.spawnShockwave) {
            window.LWAR_VFX.spawnShockwave(hitDrone.screenX, hitDrone.screenY, hitDrone.isBoss ? '#f43f5e' : '#fb923c', hitDrone.isBoss ? 150 : 95);
          }
          callbacks.onDroneDestroyed(hitDrone);
        }
      }
    }

    if (!anyHit) state.comboStreak = 0;

    // Update streak HUD
    const sw = document.getElementById('hud-streak-wrap');
    const st = document.getElementById('hud-streak');
    if (sw && st) {
      if ((state.comboStreak || 0) >= 3) {
        sw.classList.remove('hidden');
        st.textContent = `x${state.comboStreak}`;
      } else {
        sw.classList.add('hidden');
      }
    }

    if (state.ammo <= 0) {
      setTimeout(() => callbacks.onStartReload(), 160);
    }
  }

  return {
    renderMagSegments,
    triggerGunRecoil,
    triggerGunReloadAnim,
    triggerGunSwapAnim,
    fireShot
  };
})();
