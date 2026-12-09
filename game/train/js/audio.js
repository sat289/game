window.RailTycoon = window.RailTycoon || {};

window.RailTycoon.Audio = (function() {
  let ctx = null;
  let bgmEl = null;
  let unlocked = false;
  const sfxCache = {};

  const SFX_FILES = {
    chime: "assets/audio/scr_announcement_chime.wav",
    horn: "assets/audio/train_horn_wap7.wav",
    arrive: "assets/audio/train_arrive.wav",
    coin: "assets/audio/coin_cash.wav",
    upgrade: "assets/audio/upgrade_fanfare.wav",
    beep: "assets/audio/ticket_beep.wav",
    bus: "assets/audio/bus_horn.wav",
    gift: "assets/audio/gift_reward.wav"
  };

  function init() {
    if (unlocked) return;
    unlocked = true;
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (AC) ctx = new AC();
      if (ctx && ctx.state === "suspended") ctx.resume();
    } catch (e) {}

    bgmEl = new Audio("assets/audio/telugu_station_theme.wav");
    bgmEl.loop = true;
    applyVolumes();

    // Pre-create audio elements
    Object.keys(SFX_FILES).forEach(k => {
      const a = new Audio(SFX_FILES[k]);
      a.preload = "auto";
      sfxCache[k] = a;
    });

    startBGM();
  }

  function getSettings() {
    return window.RailTycoon.State ? window.RailTycoon.State.settings : {
      musicEnabled: true, sfxEnabled: true, musicVol: 0.55, sfxVol: 0.75
    };
  }

  function applyVolumes() {
    const s = getSettings();
    if (bgmEl) {
      bgmEl.volume = s.musicEnabled ? s.musicVol : 0;
      if (s.musicEnabled && unlocked && bgmEl.paused) {
        bgmEl.play().catch(() => {});
      } else if (!s.musicEnabled && !bgmEl.paused) {
        bgmEl.pause();
      }
    }
  }

  function startBGM() {
    const s = getSettings();
    if (!bgmEl || !s.musicEnabled) return;
    bgmEl.volume = s.musicVol;
    bgmEl.play().catch(() => {
      // Fallback subtle WebAudio Carnatic chord if autoplay blocked
    });
  }

  // Instant Web Audio fallback synthesizer so SFX never drops even on rapid taps
  function synthFallback(name, vol) {
    if (!ctx) return;
    const now = ctx.currentTime;
    const g = ctx.createGain();
    g.connect(ctx.destination);
    const o = ctx.createOscillator();
    o.connect(g);

    if (name === "coin") {
      o.type = "sine";
      o.frequency.setValueAtTime(1174, now);
      o.frequency.setValueAtTime(1568, now + 0.07);
      g.gain.setValueAtTime(vol * 0.25, now);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.28);
      o.start(now); o.stop(now + 0.29);
    } else if (name === "beep") {
      o.type = "triangle";
      o.frequency.setValueAtTime(1760, now);
      g.gain.setValueAtTime(vol * 0.16, now);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.11);
      o.start(now); o.stop(now + 0.12);
    } else if (name === "upgrade") {
      o.type = "triangle";
      [523, 659, 784, 1046].forEach((f, i) => o.frequency.setValueAtTime(f, now + i * 0.07));
      g.gain.setValueAtTime(vol * 0.26, now);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.45);
      o.start(now); o.stop(now + 0.46);
    } else if (name === "horn") {
      o.type = "sawtooth";
      o.frequency.setValueAtTime(311, now);
      g.gain.setValueAtTime(vol * 0.22, now);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.7);
      o.start(now); o.stop(now + 0.72);
    } else {
      o.type = "sine";
      o.frequency.setValueAtTime(660, now);
      g.gain.setValueAtTime(vol * 0.18, now);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.2);
      o.start(now); o.stop(now + 0.21);
    }
  }

  function play(name) {
    const s = getSettings();
    if (!s.sfxEnabled) return;
    if (!unlocked) init();
    const base = sfxCache[name];
    if (base) {
      try {
        const clone = base.cloneNode();
        clone.volume = Math.min(1, s.sfxVol);
        const p = clone.play();
        if (p && p.catch) p.catch(() => synthFallback(name, s.sfxVol));
        return;
      } catch (e) {}
    }
    synthFallback(name, s.sfxVol);
  }

  return { init, applyVolumes, startBGM, play };
})();
