/* Light Wars AR — Safety Policies, Ground-Plane Rules & Consent Logic (policies.js) */
window.LWAR_POLICIES = (function () {
  'use strict';

  const CONSENT_KEY = 'lwar_safety_agreed_v3';

  const SAFETY_BULLETS = [
    'GROUND PLANE PLAY: Always play on an open, flat ground-plane area (clear floor, lawn, or open yard) to avoid tripping, falls, or injuries.',
    'My space is open, well lit, and clear of stairs, furniture edges, traffic, water, and fragile objects.',
    'I have permission to play here, and the people around me know I am playing an AR game.',
    'I will watch where I am going. I will never run, climb, or play near roads, vehicles, or while cycling.',
    'Flashing lights & motion: this game may trigger seizures or dizziness. Stop immediately if you feel unwell.'
  ];

  const ABOUT_INFO = {
    title: 'LIGHT WARS AR — SOLO EDITION',
    version: 'v3.0 • 16:9 Lag-Free WebAR',
    summary: 'Turn any open flat ground-plane space into a 360° augmented reality laser-tag battlefield. Drones patrol real-world spatial anchors around you—move and rotate your camera to spot, lock on, and eliminate drone waves and bosses.',
    privacy: 'Your live camera feed stays 100% on your device in real time. No camera video or images are ever uploaded, recorded, or stored on any server.'
  };

  function hasAgreed() {
    try { return sessionStorage.getItem(CONSENT_KEY) === 'yes'; } catch (e) { return false; }
  }

  function markAgreed() {
    try { sessionStorage.setItem(CONSENT_KEY, 'yes'); } catch (e) {}
  }

  function renderSafetyList(ulEl) {
    if (!ulEl) return;
    ulEl.innerHTML = SAFETY_BULLETS.map((text, idx) => {
      const cls = idx === 0 ? 'text-amber-300 font-semibold' : 'text-slate-200';
      return `<li class="${cls}">${text}</li>`;
    }).join('');
  }

  return {
    SAFETY_BULLETS,
    ABOUT_INFO,
    hasAgreed,
    markAgreed,
    renderSafetyList
  };
})();
