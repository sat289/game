// Procedural Web Audio API SFX Engine for ST Games Sand Balls v2
window.SFX = (() => {
  let ctx = null;
  let muted = localStorage.getItem('st_sandballs_muted') === '1';
  let lastDigTime = 0, lastPopTime = 0, lastPegTime = 0, lastTruckTick = 0, lastMissTime = 0;

  function ensureCtx() {
    if (!ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (AudioCtx) ctx = new AudioCtx();
    }
    if (ctx && ctx.state === 'suspended') ctx.resume();
    return ctx;
  }

  function unlock() { ensureCtx(); }
  function isMuted() { return muted; }
  function toggleMute() {
    muted = !muted;
    localStorage.setItem('st_sandballs_muted', muted ? '1' : '0');
    return muted;
  }

  function tone(freq, dur, type = 'sine', vol = 0.16, slideTo = null, delay = 0) {
    if (muted) return;
    const c = ensureCtx();
    if (!c) return;
    const t0 = c.currentTime + delay;
    const osc = c.createOscillator();
    const gain = c.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t0);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), t0 + dur);
    gain.gain.setValueAtTime(0.0001, t0);
    gain.gain.linearRampToValueAtTime(vol, t0 + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    osc.connect(gain);
    gain.connect(c.destination);
    osc.start(t0);
    osc.stop(t0 + dur + 0.02);
  }

  function noiseBurst(dur, filterFreq, vol, delay = 0) {
    if (muted) return;
    const c = ensureCtx();
    if (!c) return;
    const t0 = c.currentTime + delay;
    const bufferSize = Math.floor(c.sampleRate * dur);
    const buffer = c.createBuffer(1, bufferSize, c.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / bufferSize);
    const src = c.createBufferSource();
    src.buffer = buffer;
    const filter = c.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(filterFreq, t0);
    filter.Q.value = 1.2;
    const gain = c.createGain();
    gain.gain.setValueAtTime(vol, t0);
    gain.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
    src.connect(filter);
    filter.connect(gain);
    gain.connect(c.destination);
    src.start(t0);
  }

  return {
    unlock, isMuted, toggleMute,
    playDig() {
      const now = performance.now();
      if (now - lastDigTime < 50) return;
      lastDigTime = now;
      noiseBurst(0.06, 980 + Math.random() * 420, 0.09);
    },
    playPop(combo = 0) {
      const now = performance.now();
      if (now - lastPopTime < 28) return;
      lastPopTime = now;
      const base = 390 + Math.min(combo, 14) * 38;
      tone(base, 0.09, 'triangle', 0.14, base * 1.45);
    },
    playPeg() {
      const now = performance.now();
      if (now - lastPegTime < 45) return;
      lastPegTime = now;
      tone(580 + Math.random() * 220, 0.06, 'sine', 0.08, 360);
    },
    playBumper() {
      tone(320, 0.14, 'triangle', 0.18, 780);
    },
    playSpike() {
      noiseBurst(0.08, 1600, 0.15);
      tone(220, 0.1, 'sawtooth', 0.12, 70);
    },
    playGate() {
      tone(660, 0.12, 'sine', 0.16, 1180);
    },
    playSwitch() {
      tone(520, 0.09, 'square', 0.11, 880);
      tone(880, 0.14, 'triangle', 0.14, 1240, 0.08);
    },
    playKey() {
      tone(880, 0.12, 'triangle', 0.18, 1100, 0);
      tone(1320, 0.22, 'sine', 0.18, 1760, 0.09);
    },
    playBombFuse() {
      noiseBurst(0.18, 2200, 0.12);
      tone(280, 0.18, 'sawtooth', 0.08, 620);
    },
    playBombExplosion() {
      noiseBurst(0.45, 240, 0.34);
      tone(140, 0.42, 'sawtooth', 0.26, 32);
      tone(90, 0.35, 'sine', 0.3, 24);
    },
    playBallInTruck(idx = 0) {
      const now = performance.now();
      if (now - lastTruckTick < 32) return;
      lastTruckTick = now;
      const note = 440 + Math.min(idx, 20) * 24;
      tone(note, 0.08, 'sine', 0.13, note * 1.15);
    },
    playMiss() {
      const now = performance.now();
      if (now - lastMissTime < 120) return;
      lastMissTime = now;
      tone(240, 0.14, 'sawtooth', 0.11, 130);
    },
    playStarLost() {
      tone(340, 0.18, 'sawtooth', 0.15, 160);
    },
    playTruckDepart() {
      tone(420, 0.11, 'sawtooth', 0.11, 420, 0);
      tone(520, 0.16, 'sawtooth', 0.12, 520, 0.14);
      tone(110, 0.65, 'sawtooth', 0.09, 260, 0.22);
    },
    playStar(num = 1) {
      const freqs = [523.25, 659.25, 783.99, 1046.5];
      const f = freqs[Math.min(num - 1, 3)];
      tone(f, 0.26, 'triangle', 0.2, f * 1.03);
    },
    playWinFanfare() {
      [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => {
        tone(f, 0.24, 'triangle', 0.18, null, i * 0.085);
      });
    },
    playClick() {
      tone(620, 0.05, 'sine', 0.12, 420);
    }
  };
})();
