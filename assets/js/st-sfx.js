/*!
 * ST GAMES — Lightweight Game-Launch SFX Engine
 * Zero startup network overhead. Lazy Web Audio + bundled local WAV playback.
 * Never blocks or delays game navigation.
 */
(function (global) {
  'use strict';

  const STORAGE_KEY = 'st_sfx';
  const LAUNCH_WAV_URL = './assets/sfx/st-game-launch.wav';
  const TOGGLE_WAV_URL = './assets/sfx/st-sfx-toggle.wav';

  let audioCtx = null;
  let launchBuffer = null;
  let toggleBuffer = null;
  let loadingLaunch = false;
  let loadingToggle = false;
  let lastLaunchTime = 0;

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
    return safeGet(STORAGE_KEY, null) !== null;
  }

  let enabled = safeGet(STORAGE_KEY, 'on') !== 'off';

  function getContext() {
    try {
      if (!audioCtx) {
        const Ctx = global.AudioContext || global.webkitAudioContext;
        if (!Ctx) return null;
        audioCtx = new Ctx();
      }
      if (audioCtx.state === 'suspended') {
        audioCtx.resume().catch(function () {});
      }
      return audioCtx;
    } catch (_) {
      return null;
    }
  }

  function warmBuffer(url, kind) {
    try {
      if (kind === 'launch' && (launchBuffer || loadingLaunch)) return;
      if (kind === 'toggle' && (toggleBuffer || loadingToggle)) return;
      const ctx = getContext();
      if (!ctx || typeof global.fetch !== 'function') return;

      if (kind === 'launch') loadingLaunch = true;
      else loadingToggle = true;

      global.fetch(url, { cache: 'force-cache' })
        .then(function (res) {
          if (!res.ok) throw new Error('Audio fetch failed');
          return res.arrayBuffer();
        })
        .then(function (buf) {
          return ctx.decodeAudioData(buf.slice(0));
        })
        .then(function (decoded) {
          if (kind === 'launch') launchBuffer = decoded;
          else toggleBuffer = decoded;
        })
        .catch(function () {
          // Procedural fallback handles playback cleanly if fetch/decode fails.
        })
        .finally(function () {
          if (kind === 'launch') loadingLaunch = false;
          else loadingToggle = false;
        });
    } catch (_) {}
  }

  function playBuffer(ctx, buffer, gainVal) {
    try {
      const src = ctx.createBufferSource();
      const gain = ctx.createGain();
      src.buffer = buffer;
      gain.gain.setValueAtTime(gainVal, ctx.currentTime);
      src.connect(gain);
      gain.connect(ctx.destination);
      src.start(0);
      return true;
    } catch (_) {
      return false;
    }
  }

  // Zero-latency studio-balanced procedural fallback matching st-game-launch.wav
  function playSynthLaunch(ctx) {
    try {
      const now = ctx.currentTime;
      const master = ctx.createGain();
      master.gain.setValueAtTime(0.68, now);
      master.connect(ctx.destination);

      // 1. Tactile sub-pulse
      const subOsc = ctx.createOscillator();
      const subGain = ctx.createGain();
      subOsc.type = 'sine';
      subOsc.frequency.setValueAtTime(145, now);
      subOsc.frequency.exponentialRampToValueAtTime(54, now + 0.095);
      subGain.gain.setValueAtTime(0.001, now);
      subGain.gain.linearRampToValueAtTime(0.32, now + 0.006);
      subGain.gain.exponentialRampToValueAtTime(0.001, now + 0.11);
      subOsc.connect(subGain);
      subGain.connect(master);
      subOsc.start(now);
      subOsc.stop(now + 0.12);

      // 2. Futuristic confirmation triad + resolve (D5 -> A5 -> D6 -> F#6)
      const notes = [
        [0.000, 587.33, 0.20, 0.22],
        [0.045, 880.00, 0.21, 0.24],
        [0.092, 1174.66, 0.24, 0.27],
        [0.140, 1479.98, 0.25, 0.18]
      ];
      for (let i = 0; i < notes.length; i++) {
        const start = now + notes[i][0];
        const freq = notes[i][1];
        const dur = notes[i][2];
        const amp = notes[i][3];

        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = i === 3 ? 'sine' : 'triangle';
        osc.frequency.setValueAtTime(freq, start);
        gain.gain.setValueAtTime(0.001, start);
        gain.gain.linearRampToValueAtTime(amp, start + 0.006);
        gain.gain.exponentialRampToValueAtTime(0.001, start + dur);
        osc.connect(gain);
        gain.connect(master);
        osc.start(start);
        osc.stop(start + dur + 0.01);
      }

      // 3. Soft upward electronic shimmer
      const shOsc = ctx.createOscillator();
      const shGain = ctx.createGain();
      shOsc.type = 'sine';
      shOsc.frequency.setValueAtTime(460, now + 0.03);
      shOsc.frequency.exponentialRampToValueAtTime(1760, now + 0.26);
      shGain.gain.setValueAtTime(0.001, now + 0.03);
      shGain.gain.linearRampToValueAtTime(0.08, now + 0.12);
      shGain.gain.exponentialRampToValueAtTime(0.001, now + 0.28);
      shOsc.connect(shGain);
      shGain.connect(master);
      shOsc.start(now + 0.03);
      shOsc.stop(now + 0.29);

      return true;
    } catch (_) {
      return false;
    }
  }

  function playSynthToggle(ctx) {
    try {
      const now = ctx.currentTime;
      const freqs = [659.25, 987.77];
      for (let i = 0; i < freqs.length; i++) {
        const start = now + i * 0.045;
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(freqs[i], start);
        gain.gain.setValueAtTime(0.001, start);
        gain.gain.linearRampToValueAtTime(0.14, start + 0.005);
        gain.gain.exponentialRampToValueAtTime(0.001, start + 0.11);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(start);
        osc.stop(start + 0.12);
      }
      return true;
    } catch (_) {
      return false;
    }
  }

  const STSFX = {
    isEnabled: function () {
      return enabled;
    },

    setEnabled: function (nextState, playFeedback) {
      enabled = Boolean(nextState);
      safeSet(STORAGE_KEY, enabled ? 'on' : 'off');
      if (enabled && playFeedback) {
        this.playToggleFeedback();
      }
      return enabled;
    },

    toggle: function () {
      return this.setEnabled(!enabled, true);
    },

    applyDefaultFromSettings: function (defaultEnabled) {
      if (hasUserPreference()) return enabled;
      if (typeof defaultEnabled === 'boolean') {
        enabled = defaultEnabled;
      }
      return enabled;
    },

    playToggleFeedback: function () {
      if (!enabled) return false;
      try {
        const ctx = getContext();
        if (!ctx) return false;
        if (toggleBuffer) {
          return playBuffer(ctx, toggleBuffer, 0.72);
        }
        warmBuffer(TOGGLE_WAV_URL, 'toggle');
        warmBuffer(LAUNCH_WAV_URL, 'launch');
        return playSynthToggle(ctx);
      } catch (_) {
        return false;
      }
    },

    playGameLaunch: function () {
      if (!enabled) return false;
      const nowMs = Date.now();
      if (nowMs - lastLaunchTime < 260) return false;
      lastLaunchTime = nowMs;

      try {
        const ctx = getContext();
        if (!ctx) return false;
        if (launchBuffer) {
          return playBuffer(ctx, launchBuffer, 0.85);
        }
        // Start lazy caching for subsequent launches, play instant synth now
        warmBuffer(LAUNCH_WAV_URL, 'launch');
        return playSynthLaunch(ctx);
      } catch (_) {
        return false;
      }
    }
  };

  global.STSFX = STSFX;
})(window);

