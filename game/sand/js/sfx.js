// Procedural Web Audio SFX Engine v4 (Portals, Fans, Crates, Paint, Combos & Custom Vehicle Horns)
window.SFX = (() => {
  let ctx = null;
  let muted = localStorage.getItem('st_sandballs_muted') === '1';
  let lastDigTime = 0, lastPopTime = 0, lastPegTime = 0, lastTruckTick = 0, lastPortalTime = 0, lastPaintTime = 0;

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
    const c = ensureCtx(); if (!c) return;
    const t0 = c.currentTime + delay;
    const osc = c.createOscillator(), gain = c.createGain();
    osc.type = type; osc.frequency.setValueAtTime(freq, t0);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), t0 + dur);
    gain.gain.setValueAtTime(0.0001, t0);
    gain.gain.linearRampToValueAtTime(vol, t0 + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    osc.connect(gain); gain.connect(c.destination);
    osc.start(t0); osc.stop(t0 + dur + 0.02);
  }

  function noiseBurst(dur, filterFreq, vol) {
    if (muted) return;
    const c = ensureCtx(); if (!c) return;
    const t0 = c.currentTime;
    const buf = c.createBuffer(1, Math.floor(c.sampleRate * dur), c.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < data.length; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / data.length);
    const src = c.createBufferSource(); src.buffer = buf;
    const filter = c.createBiquadFilter(); filter.type = 'bandpass'; filter.frequency.setValueAtTime(filterFreq, t0);
    const gain = c.createGain(); gain.gain.setValueAtTime(vol, t0); gain.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
    src.connect(filter); filter.connect(gain); gain.connect(c.destination);
    src.start(t0);
  }

  return {
    unlock, isMuted, toggleMute,
    playDig(isClay = false) {
      const n = performance.now(); if (n - lastDigTime < 48) return; lastDigTime = n;
      noiseBurst(0.06, isClay ? 520 : (980 + Math.random()*420), isClay ? 0.14 : 0.09);
    },
    playPop(combo = 0) { const n = performance.now(); if (n - lastPopTime < 26) return; lastPopTime = n; const f = 390 + Math.min(combo, 16)*36; tone(f, 0.09, 'triangle', 0.14, f*1.45); },
    playCombo() { tone(587, 0.1, 'triangle', 0.18, 880, 0); tone(880, 0.18, 'triangle', 0.2, 1175, 0.08); },
    playPeg() { const n = performance.now(); if (n - lastPegTime < 45) return; lastPegTime = n; tone(580 + Math.random()*220, 0.06, 'sine', 0.08, 360); },
    playBumper() { tone(320, 0.14, 'triangle', 0.18, 780); },
    playSpike() { noiseBurst(0.08, 1600, 0.14); tone(220, 0.1, 'sawtooth', 0.12, 70); },
    playGate() { tone(660, 0.12, 'sine', 0.16, 1180); },
    playSwitch() { tone(520, 0.09, 'square', 0.12, 880); tone(880, 0.16, 'triangle', 0.16, 1320, 0.07); },
    playPortal() { const n = performance.now(); if (n - lastPortalTime < 80) return; lastPortalTime = n; tone(320, 0.18, 'sine', 0.15, 920); },
    playCrateHit() { noiseBurst(0.07, 440, 0.14); tone(190, 0.06, 'square', 0.09, 110); },
    playCrateBreak() { noiseBurst(0.2, 320, 0.24); tone(240, 0.18, 'sawtooth', 0.16, 65); },
    playPaint() { const n = performance.now(); if (n - lastPaintTime < 65) return; lastPaintTime = n; noiseBurst(0.08, 2400, 0.1); tone(760, 0.07, 'sine', 0.09, 1080); },
    playKey() { tone(880, 0.12, 'triangle', 0.18, 1100, 0); tone(1320, 0.22, 'sine', 0.18, 1760, 0.09); },
    playChest() { tone(600, 0.1, 'triangle', 0.18, 900, 0); tone(900, 0.2, 'sine', 0.18, 1350, 0.09); },
    playBombFuse() { noiseBurst(0.18, 2200, 0.12); tone(280, 0.18, 'sawtooth', 0.08, 620); },
    playBombExplosion() { noiseBurst(0.45, 240, 0.34); tone(140, 0.42, 'sawtooth', 0.26, 32); tone(90, 0.35, 'sine', 0.3, 24); },
    playBallInTruck(idx = 0) { const n = performance.now(); if (n - lastTruckTick < 28) return; lastTruckTick = n; const f = 440 + Math.min(idx, 20)*22; tone(f, 0.08, 'sine', 0.13, f*1.15); },
    playTruckDepart(hornFreq = 420) {
      tone(hornFreq, 0.11, 'sawtooth', 0.11, hornFreq, 0);
      tone(hornFreq * 1.24, 0.16, 'sawtooth', 0.12, hornFreq * 1.24, 0.14);
      tone(110, 0.65, 'sawtooth', 0.09, 260, 0.22);
    },
    playStar(num = 1) { const f = [523.25, 659.25, 783.99, 1046.5][Math.min(num-1, 3)]; tone(f, 0.26, 'triangle', 0.2, f*1.03); },
    playWinFanfare() { [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => tone(f, 0.24, 'triangle', 0.18, null, i*0.085)); },
    playClick() { tone(620, 0.05, 'sine', 0.12, 420); }
  };
})();
