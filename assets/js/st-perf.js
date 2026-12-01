/*!
 * ST GAMES — Adaptive Performance Mode Controller
 * Modes: auto | performance | quality
 * Progressive enhancement tailored for low-RAM (2GB) Android phones.
 */
(function (global) {
  'use strict';

  const STORAGE_KEY = 'st_perf_mode';
  const VALID_MODES = ['auto', 'performance', 'quality'];
  const listeners = [];

  function safeGet(key, fallback) {
    try {
      const v = global.localStorage.getItem(key);
      return v !== null ? v : fallback;
    } catch (_) {
      return fallback;
    }
  }

  function safeSet(key, val) {
    try {
      global.localStorage.setItem(key, val);
    } catch (_) {}
  }

  function hasUserPreference() {
    const v = safeGet(STORAGE_KEY, null);
    return VALID_MODES.indexOf(v) !== -1;
  }

  function detectAutoTier() {
    try {
      if (global.matchMedia && global.matchMedia('(prefers-reduced-motion: reduce)').matches) {
        return 'performance';
      }
      const conn = global.navigator && (global.navigator.connection || global.navigator.mozConnection || global.navigator.webkitConnection);
      if (conn) {
        if (conn.saveData) return 'performance';
        if (conn.effectiveType && /^(slow-2g|2g)$/i.test(conn.effectiveType)) {
          return 'performance';
        }
      }

      let lowSignals = 0;
      const cores = Number(global.navigator && global.navigator.hardwareConcurrency);
      if (cores > 0 && cores <= 4) lowSignals += 1;

      const mem = Number(global.navigator && global.navigator.deviceMemory);
      if (mem > 0 && mem <= 3) lowSignals += 2;

      const isSmallTouch =
        global.matchMedia &&
        global.matchMedia('(max-width: 768px) and (pointer: coarse)').matches;
      if (isSmallTouch && cores > 0 && cores <= 4) lowSignals += 1;

      return lowSignals >= 2 ? 'performance' : 'quality';
    } catch (_) {
      return 'performance';
    }
  }

  let currentMode = safeGet(STORAGE_KEY, 'auto');
  if (VALID_MODES.indexOf(currentMode) === -1) currentMode = 'auto';

  function resolveTier(mode) {
    if (mode === 'performance') return 'performance';
    if (mode === 'quality') return 'quality';
    return detectAutoTier();
  }

  function applyModeToDom(mode) {
    const tier = resolveTier(mode);
    const root = global.document && global.document.documentElement;
    if (root) {
      root.setAttribute('data-perf-mode', mode);
      root.setAttribute('data-perf-tier', tier);
    }
    for (let i = 0; i < listeners.length; i++) {
      try {
        listeners[i](mode, tier);
      } catch (_) {}
    }
    return tier;
  }

  const STPerf = {
    getMode: function () {
      return currentMode;
    },

    getTier: function () {
      return resolveTier(currentMode);
    },

    setMode: function (mode, persist) {
      if (VALID_MODES.indexOf(mode) === -1) mode = 'auto';
      currentMode = mode;
      if (persist !== false) {
        safeSet(STORAGE_KEY, mode);
      }
      return applyModeToDom(mode);
    },

    cycleMode: function () {
      const idx = VALID_MODES.indexOf(currentMode);
      const next = VALID_MODES[(idx + 1) % VALID_MODES.length];
      this.setMode(next, true);
      return next;
    },

    applyDefaultFromSettings: function (defaultMode) {
      if (hasUserPreference()) return this.getTier();
      if (VALID_MODES.indexOf(defaultMode) !== -1) {
        currentMode = defaultMode;
        return applyModeToDom(currentMode);
      }
      return this.getTier();
    },

    onChange: function (fn) {
      if (typeof fn === 'function') listeners.push(fn);
    }
  };

  // Apply immediately to avoid FOUC or layout shifts
  applyModeToDom(currentMode);

  // React to OS reduced-motion preference changes when in Auto mode
  try {
    if (global.matchMedia) {
      const mq = global.matchMedia('(prefers-reduced-motion: reduce)');
      const onMotionChange = function () {
        if (currentMode === 'auto') applyModeToDom('auto');
      };
      if (typeof mq.addEventListener === 'function') mq.addEventListener('change', onMotionChange);
      else if (typeof mq.addListener === 'function') mq.addListener(onMotionChange);
    }
  } catch (_) {}

  global.STPerf = STPerf;
})(window);
