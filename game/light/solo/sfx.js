/* Light Wars AR — Zero-Latency Web Audio SFX Engine (sfx.js) */
window.LWAR_SFX = (function () {
  'use strict';

  let ctx = null;
  let muted = false;

  function init() {
    if (!ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (AC) ctx = new AC();
    }
    if (ctx && ctx.state === 'suspended') {
      ctx.resume().catch(() => {});
    }
  }

  function isMuted() { return muted; }
  function setMuted(val) { muted = !!val; }
  function toggleMute() { muted = !muted; return muted; }

  function click() {
    if (muted) return;
    init();
    if (!ctx) return;
    const t = ctx.currentTime;
    const o = ctx.createOscillator();
    const g = ctx.createGain();
    o.type = 'sine';
    o.frequency.setValueAtTime(680, t);
    o.frequency.exponentialRampToValueAtTime(980, t + 0.04);
    g.gain.setValueAtTime(0.08, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.045);
    o.connect(g); g.connect(ctx.destination);
    o.start(t); o.stop(t + 0.05);
  }

  function shoot(weaponId) {
    if (muted) return;
    init();
    if (!ctx) return;
    const t = ctx.currentTime;
    const o = ctx.createOscillator();
    const g = ctx.createGain();
    if (weaponId === 'rail') {
      o.type = 'sawtooth';
      o.frequency.setValueAtTime(1250, t);
      o.frequency.exponentialRampToValueAtTime(95, t + 0.22);
      g.gain.setValueAtTime(0.24, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.23);
    } else if (weaponId === 'scatter') {
      o.type = 'square';
      o.frequency.setValueAtTime(340, t);
      o.frequency.exponentialRampToValueAtTime(65, t + 0.16);
      g.gain.setValueAtTime(0.22, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.17);
    } else if (weaponId === 'smg') {
      o.type = 'triangle';
      o.frequency.setValueAtTime(920, t);
      o.frequency.exponentialRampToValueAtTime(220, t + 0.06);
      g.gain.setValueAtTime(0.14, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.065);
    } else {
      // Punchy VIPER pistol snap
      o.type = 'triangle';
      o.frequency.setValueAtTime(660, t);
      o.frequency.exponentialRampToValueAtTime(82, t + 0.11);
      g.gain.setValueAtTime(0.22, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.12);
    }
    o.connect(g); g.connect(ctx.destination);
    o.start(t); o.stop(t + 0.24);
  }

  function reload() {
    if (muted) return;
    init();
    if (!ctx) return;
    const t = ctx.currentTime;
    [300, 520, 780].forEach((freq, i) => {
      const o = ctx.createOscillator();
      const g = ctx.createGain();
      o.type = 'square';
      o.frequency.setValueAtTime(freq, t + i * 0.14);
      g.gain.setValueAtTime(0.08, t + i * 0.14);
      g.gain.exponentialRampToValueAtTime(0.001, t + i * 0.14 + 0.07);
      o.connect(g); g.connect(ctx.destination);
      o.start(t + i * 0.14); o.stop(t + i * 0.14 + 0.08);
    });
  }

  function hit(isCrit) {
    if (muted || !ctx) return;
    const t = ctx.currentTime;
    const o = ctx.createOscillator();
    const g = ctx.createGain();
    o.type = 'sine';
    o.frequency.setValueAtTime(isCrit ? 1580 : 940, t);
    o.frequency.exponentialRampToValueAtTime(isCrit ? 2150 : 560, t + 0.06);
    g.gain.setValueAtTime(isCrit ? 0.19 : 0.11, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.065);
    o.connect(g); g.connect(ctx.destination);
    o.start(t); o.stop(t + 0.07);
  }

  function explode(isBig) {
    if (muted || !ctx) return;
    const t = ctx.currentTime;
    const dur = isBig ? 0.48 : 0.24;
    const len = Math.floor(ctx.sampleRate * dur);
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const ch = buf.getChannelData(0);
    for (let i = 0; i < len; i++) ch[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 1.8);
    const src = ctx.createBufferSource(); src.buffer = buf;
    const flt = ctx.createBiquadFilter(); flt.type = 'lowpass';
    flt.frequency.setValueAtTime(isBig ? 480 : 880, t);
    flt.frequency.exponentialRampToValueAtTime(75, t + dur);
    const g = ctx.createGain();
    g.gain.setValueAtTime(isBig ? 0.34 : 0.22, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    src.connect(flt); flt.connect(g); g.connect(ctx.destination);
    src.start(t);
  }

  function emp() {
    if (muted) return;
    init();
    if (!ctx) return;
    const t = ctx.currentTime;
    const o = ctx.createOscillator();
    const g = ctx.createGain();
    o.type = 'sine';
    o.frequency.setValueAtTime(220, t);
    o.frequency.exponentialRampToValueAtTime(1680, t + 0.28);
    g.gain.setValueAtTime(0.2, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.32);
    o.connect(g); g.connect(ctx.destination);
    o.start(t); o.stop(t + 0.34);
  }

  function damage() {
    if (muted || !ctx) return;
    const t = ctx.currentTime;
    const o = ctx.createOscillator();
    const g = ctx.createGain();
    o.type = 'sawtooth';
    o.frequency.setValueAtTime(145, t);
    o.frequency.exponentialRampToValueAtTime(48, t + 0.16);
    g.gain.setValueAtTime(0.24, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.18);
    o.connect(g); g.connect(ctx.destination);
    o.start(t); o.stop(t + 0.19);
  }

  function fanfare() {
    if (muted) return;
    init();
    if (!ctx) return;
    [523.25, 659.25, 783.99, 1046.5].forEach((freq, i) => {
      const t = ctx.currentTime + i * 0.08;
      const o = ctx.createOscillator();
      const g = ctx.createGain();
      o.type = 'triangle';
      o.frequency.setValueAtTime(freq, t);
      g.gain.setValueAtTime(0.16, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.22);
      o.connect(g); g.connect(ctx.destination);
      o.start(t); o.stop(t + 0.24);
    });
  }

  return { init, isMuted, setMuted, toggleMute, click, shoot, reload, hit, explode, emp, damage, fanfare };
})();
