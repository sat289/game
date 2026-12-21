/* Light Wars AR — Complete Multi-Layered Web Audio SFX Engine (sfx.js) */
/* Covers all 7 guns, 4-stage hand-down reload sounds, hits, explosions, ADS, AR scan, waves & UI */
window.LWAR_SFX = (function () {
  'use strict';

  let ctx = null;
  let muted = false;
  let noiseBuf = null;

  function init() {
    if (!ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (AC) ctx = new AC();
    }
    if (ctx && ctx.state === 'suspended') {
      ctx.resume().catch(() => {});
    }
    if (ctx && !noiseBuf) {
      const len = ctx.sampleRate * 0.6;
      noiseBuf = ctx.createBuffer(1, len, ctx.sampleRate);
      const data = noiseBuf.getChannelData(0);
      for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
    }
  }

  function isMuted() { return muted; }
  function setMuted(val) { muted = !!val; }
  function toggleMute() { muted = !muted; return muted; }

  function playNoise(start, dur, filterType, freq, q, gainPeak) {
    if (!ctx || !noiseBuf) return;
    const src = ctx.createBufferSource();
    src.buffer = noiseBuf;
    const filt = ctx.createBiquadFilter();
    filt.type = filterType || 'bandpass';
    filt.frequency.setValueAtTime(freq || 1200, start);
    if (q) filt.Q.setValueAtTime(q, start);
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, start);
    g.gain.linearRampToValueAtTime(gainPeak || 0.2, start + 0.005);
    g.gain.exponentialRampToValueAtTime(0.0008, start + dur);
    src.connect(filt);
    filt.connect(g);
    g.connect(ctx.destination);
    src.start(start);
    src.stop(start + dur + 0.02);
  }

  function playTone(start, dur, type, f1, f2, gainPeak) {
    if (!ctx) return;
    const o = ctx.createOscillator();
    const g = ctx.createGain();
    o.type = type || 'triangle';
    o.frequency.setValueAtTime(f1, start);
    if (f2 && f2 !== f1) o.frequency.exponentialRampToValueAtTime(Math.max(20, f2), start + dur);
    g.gain.setValueAtTime(0.0001, start);
    g.gain.linearRampToValueAtTime(gainPeak || 0.16, start + 0.004);
    g.gain.exponentialRampToValueAtTime(0.0008, start + dur);
    o.connect(g);
    g.connect(ctx.destination);
    o.start(start);
    o.stop(start + dur + 0.02);
  }

  function click() {
    if (muted) return;
    init();
    if (!ctx) return;
    const t = ctx.currentTime;
    playTone(t, 0.045, 'sine', 760, 1120, 0.08);
  }

  function dryFire() {
    if (muted) return;
    init();
    if (!ctx) return;
    const t = ctx.currentTime;
    playNoise(t, 0.025, 'highpass', 2600, 1.5, 0.14);
    playTone(t, 0.03, 'square', 420, 180, 0.08);
  }

  function lowAmmo() {
    if (muted) return;
    init();
    if (!ctx) return;
    const t = ctx.currentTime;
    playTone(t, 0.055, 'sine', 1320, 1320, 0.07);
    playTone(t + 0.075, 0.055, 'sine', 1080, 1080, 0.06);
  }

  function ads(entering) {
    if (muted) return;
    init();
    if (!ctx) return;
    const t = ctx.currentTime;
    playTone(t, 0.09, 'sine', entering ? 380 : 620, entering ? 680 : 340, 0.07);
    playNoise(t, 0.07, 'bandpass', entering ? 1600 : 1100, 2.0, 0.05);
  }

  function weaponSwap() {
    if (muted) return;
    init();
    if (!ctx) return;
    const t = ctx.currentTime;
    playNoise(t, 0.09, 'bandpass', 950, 1.2, 0.12);
    playTone(t + 0.07, 0.06, 'triangle', 320, 560, 0.1);
    playNoise(t + 0.11, 0.04, 'highpass', 2200, 1.0, 0.1);
  }

  function shoot(weaponId) {
    if (muted) return;
    init();
    if (!ctx) return;
    const t = ctx.currentTime;

    if (weaponId === 'striker') {
      // Crisp tactical rifle crack + punchy low thump + metallic bolt snap (Light Wars AR feel)
      playNoise(t, 0.11, 'bandpass', 1450, 0.9, 0.34);
      playNoise(t, 0.04, 'highpass', 3200, 1.2, 0.22);
      playTone(t, 0.1, 'triangle', 220, 52, 0.32);
      playTone(t + 0.025, 0.04, 'square', 880, 340, 0.08);
    } else if (weaponId === 'rail') {
      // High-voltage electromagnetic railgun crack + sub-boom + resonant tail
      playTone(t, 0.28, 'sawtooth', 1650, 95, 0.24);
      playTone(t, 0.22, 'sine', 160, 38, 0.34);
      playNoise(t, 0.22, 'bandpass', 2400, 1.4, 0.28);
    } else if (weaponId === 'scatter') {
      // Heavy twin-barrel shotgun boom + wide blast noise + pump click
      playNoise(t, 0.2, 'lowpass', 1100, 0.7, 0.42);
      playTone(t, 0.18, 'triangle', 175, 36, 0.38);
      playNoise(t + 0.14, 0.06, 'highpass', 2100, 1.5, 0.11);
    } else if (weaponId === 'smg') {
      // Rapid plasma SMG zap-snap
      playTone(t, 0.065, 'sawtooth', 1020, 260, 0.15);
      playNoise(t, 0.05, 'bandpass', 2100, 1.2, 0.16);
      playTone(t, 0.05, 'triangle', 240, 80, 0.16);
    } else if (weaponId === 'minigun') {
      // Heavy rotary chain-gun punch
      playNoise(t, 0.075, 'bandpass', 1200, 0.8, 0.28);
      playTone(t, 0.07, 'sawtooth', 290, 68, 0.24);
      playTone(t, 0.04, 'square', 520, 220, 0.1);
    } else if (weaponId === 'emp') {
      // Electric EMP carbine arc-zap
      playTone(t, 0.14, 'sawtooth', 1400, 310, 0.16);
      playTone(t + 0.03, 0.12, 'sine', 2100, 620, 0.12);
      playNoise(t, 0.09, 'highpass', 2800, 2.0, 0.18);
    } else {
      // Punchy VIPER 2011 sidearm snap
      playNoise(t, 0.09, 'bandpass', 1700, 1.0, 0.28);
      playTone(t, 0.11, 'triangle', 420, 72, 0.28);
      playTone(t + 0.015, 0.04, 'square', 960, 390, 0.09);
    }
  }

  /**
   * 4-Stage Hand-Down Reload Sound synced to the weapon's reloadMs:
   * 1) Mag release & slide out (hand drops weapon down)
   * 2) Fresh mag slap/insert (while down)
   * 3) Bolt rack / pump / plasma capacitor charge (hand raises weapon up)
   * 4) Weapon locked & ready click
   */
  function reload(weaponId, reloadMs) {
    if (muted) return;
    init();
    if (!ctx) return;
    const t = ctx.currentTime;
    const dur = Math.max(0.85, (reloadMs || 1350) / 1000);
    const isEnergy = (weaponId === 'rail' || weaponId === 'emp' || weaponId === 'smg');
    const isShotgun = (weaponId === 'scatter');

    // Stage 1: Hand drops down + Mag eject click-slide
    const t1 = t + dur * 0.12;
    playNoise(t1, 0.07, 'bandpass', 1800, 1.8, 0.18);
    playTone(t1, 0.08, 'square', 520, 240, 0.11);

    // Stage 2: Fresh magazine slam-in (thump + metallic click)
    const t2 = t + dur * 0.48;
    playTone(t2, 0.09, 'triangle', 210, 88, 0.24);
    playNoise(t2, 0.06, 'bandpass', 1350, 1.4, 0.22);
    playTone(t2 + 0.04, 0.05, 'square', 680, 920, 0.09);

    // Stage 3: Bolt rack / shotgun pump / plasma charge-up as hand brings gun up
    const t3 = t + dur * 0.74;
    if (isEnergy) {
      playTone(t3, 0.22, 'sine', 340, 1360, 0.14);
      playTone(t3 + 0.03, 0.18, 'triangle', 520, 1880, 0.08);
    } else if (isShotgun) {
      // Chunky chik-chak pump rack
      playNoise(t3, 0.07, 'bandpass', 1600, 1.5, 0.24);
      playTone(t3, 0.06, 'square', 380, 260, 0.12);
      playNoise(t3 + 0.09, 0.07, 'bandpass', 2200, 1.5, 0.26);
      playTone(t3 + 0.09, 0.06, 'square', 480, 720, 0.12);
    } else {
      // Crisp rifle/pistol bolt rack clack-clack
      playNoise(t3, 0.055, 'highpass', 2100, 1.2, 0.2);
      playTone(t3, 0.05, 'square', 460, 320, 0.11);
      playNoise(t3 + 0.075, 0.06, 'highpass', 2600, 1.2, 0.22);
      playTone(t3 + 0.075, 0.05, 'triangle', 620, 980, 0.12);
    }

    // Stage 4: Combat ready micro-chime
    const t4 = t + dur * 0.94;
    playTone(t4, 0.06, 'sine', 960, 1280, 0.07);
  }

  function hit(isCrit) {
    if (muted) return;
    init();
    if (!ctx) return;
    const t = ctx.currentTime;
    if (isCrit) {
      playTone(t, 0.08, 'sine', 1680, 2320, 0.2);
      playTone(t + 0.025, 0.07, 'triangle', 2200, 2850, 0.12);
    } else {
      playTone(t, 0.055, 'sine', 980, 620, 0.13);
      playNoise(t, 0.03, 'highpass', 3000, 1.0, 0.09);
    }
  }

  function shieldHit() {
    if (muted) return;
    init();
    if (!ctx) return;
    const t = ctx.currentTime;
    playTone(t, 0.12, 'sine', 820, 1480, 0.14);
    playTone(t + 0.02, 0.1, 'triangle', 1240, 640, 0.1);
  }

  function explode(isBig) {
    if (muted) return;
    init();
    if (!ctx) return;
    const t = ctx.currentTime;
    const dur = isBig ? 0.65 : 0.36;
    playNoise(t, dur, 'lowpass', isBig ? 650 : 950, 0.7, isBig ? 0.45 : 0.32);
    playTone(t, dur * 0.85, 'sine', isBig ? 130 : 170, 28, isBig ? 0.42 : 0.3);
    playTone(t + 0.03, 0.16, 'sawtooth', 260, 48, 0.16);
  }

  function emp() {
    if (muted) return;
    init();
    if (!ctx) return;
    const t = ctx.currentTime;
    playTone(t, 0.28, 'sawtooth', 1480, 140, 0.18);
    playTone(t + 0.04, 0.24, 'sine', 2200, 320, 0.14);
    playNoise(t, 0.18, 'highpass', 2400, 2.0, 0.16);
  }

  function droneFire() {
    if (muted) return;
    init();
    if (!ctx) return;
    const t = ctx.currentTime;
    playTone(t, 0.12, 'sawtooth', 780, 240, 0.11);
  }

  function damage() {
    if (muted) return;
    init();
    if (!ctx) return;
    const t = ctx.currentTime;
    playTone(t, 0.18, 'sawtooth', 170, 48, 0.3);
    playNoise(t, 0.14, 'lowpass', 720, 0.8, 0.24);
  }

  function surfacePing() {
    if (muted) return;
    init();
    if (!ctx) return;
    const t = ctx.currentTime;
    playTone(t, 0.09, 'sine', 880, 1180, 0.07);
  }

  function surfaceLocked() {
    if (muted) return;
    init();
    if (!ctx) return;
    const t = ctx.currentTime;
    playTone(t, 0.09, 'sine', 660, 880, 0.12);
    playTone(t + 0.09, 0.14, 'sine', 990, 1320, 0.14);
  }

  function cratePickup() {
    if (muted) return;
    init();
    if (!ctx) return;
    const t = ctx.currentTime;
    [523, 659, 784, 1046].forEach((f, i) => playTone(t + i * 0.055, 0.11, 'triangle', f, f * 1.02, 0.12));
  }

  function waveStart() {
    if (muted) return;
    init();
    if (!ctx) return;
    const t = ctx.currentTime;
    playTone(t, 0.22, 'sawtooth', 220, 220, 0.13);
    playTone(t + 0.18, 0.34, 'sawtooth', 330, 330, 0.16);
  }

  function fanfare() {
    if (muted) return;
    init();
    if (!ctx) return;
    const t = ctx.currentTime;
    [523.25, 659.25, 783.99, 1046.5].forEach((freq, i) => {
      playTone(t + i * 0.09, 0.22, 'triangle', freq, freq, 0.14);
    });
  }

  return {
    init, isMuted, setMuted, toggleMute,
    click, dryFire, lowAmmo, ads, weaponSwap,
    shoot, reload, hit, shieldHit, explode, emp,
    droneFire, damage, surfacePing, surfaceLocked,
    cratePickup, waveStart, fanfare
  };
})();
