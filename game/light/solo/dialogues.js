/* Light Wars AR — Minimal Clean Tactical Alerts & Radio Bar (dialogues.js) */
/* Decreased alert VFX: compact, brief, non-distracting */
window.LWAR_DIALOGUES = (function () {
  'use strict';

  let hideTimer = null;
  let alertTimer = 0;
  let tooDarkLocked = false;

  const LINES = {
    groundPlane: [
      'Flat ground plane active — pan camera to track near & far drones.'
    ],
    waveStart: [
      'Drones ahead — watch for cover-hiding & Recon sniper lasers.'
    ],
    droneHiding: [
      'Target hiding behind object — keep aim on it to flush it out.'
    ],
    bossIncoming: [
      'Valkyrie Titan incoming — aim down sights at its core.'
    ],
    lowAmmo: [
      'Low ammo — tap Reload.'
    ],
    bossDown: [
      'Boss down! Supply Crate added to Lobby.'
    ]
  };

  function say(category, customText) {
    const box = document.getElementById('dialogue-box');
    const txt = document.getElementById('dialogue-text');
    if (!box || !txt) return;
    let line = customText;
    if (!line) {
      const pool = LINES[category] || LINES.waveStart;
      line = pool[Math.floor(Math.random() * pool.length)];
    }
    txt.textContent = line;
    box.classList.remove('hidden');
    clearTimeout(hideTimer);
    hideTimer = setTimeout(() => { box.classList.add('hidden'); }, 2200);
  }

  function showBanner(title, sub, isDarkWarning) {
    const el = document.getElementById('tactical-alert');
    const tEl = document.getElementById('alert-title');
    const sEl = document.getElementById('alert-sub');
    const ic = document.getElementById('alert-icon-torch');
    if (!el || !tEl || !sEl) return;
    tEl.textContent = title;
    sEl.textContent = sub;
    if (ic) ic.style.display = isDarkWarning ? 'block' : 'none';
    el.classList.remove('hidden');
    if (isDarkWarning) {
      tooDarkLocked = true;
    } else {
      alertTimer = 1.6; // Short, clean alert duration (reduced VFX)
    }
  }

  function clearDarkWarning() {
    if (!tooDarkLocked) return;
    tooDarkLocked = false;
    if (alertTimer <= 0) {
      const el = document.getElementById('tactical-alert');
      if (el) el.classList.add('hidden');
    }
  }

  function update(dt) {
    if (alertTimer > 0) {
      alertTimer -= dt;
      if (alertTimer <= 0 && !tooDarkLocked) {
        const el = document.getElementById('tactical-alert');
        if (el) el.classList.add('hidden');
      }
    }
  }

  return { say, showBanner, clearDarkWarning, update, isDarkLocked: () => tooDarkLocked };
})();
