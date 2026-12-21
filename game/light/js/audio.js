/**
 * Electron Rush AR — Zero-Dependency Web Audio Synthesizer
 */
window.ElectronAudio = (function () {
  let ctx = null;
  let enabled = true;

  function ensureCtx() {
    if (!enabled) return null;
    if (!ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (AudioCtx) ctx = new AudioCtx();
    }
    if (ctx && ctx.state === "suspended") {
      ctx.resume().catch(() => {});
    }
    return ctx;
  }

  function tone(freq, endFreq, duration, type = "sine", gainVal = 0.14) {
    const c = ensureCtx();
    if (!c) return;
    const osc = c.createOscillator();
    const gain = c.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, c.currentTime);
    osc.frequency.exponentialRampToValueAtTime(Math.max(20, endFreq), c.currentTime + duration);
    gain.gain.setValueAtTime(gainVal, c.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, c.currentTime + duration);
    osc.connect(gain);
    gain.connect(c.destination);
    osc.start();
    osc.stop(c.currentTime + duration);
  }

  return {
    isEnabled: () => enabled,
    toggle() {
      enabled = !enabled;
      return enabled;
    },
    click() {
      tone(680, 920, 0.06, "triangle", 0.09);
    },
    shoot() {
      tone(980, 140, 0.11, "sawtooth", 0.16);
      tone(420, 90, 0.09, "square", 0.08);
    },
    hit() {
      tone(1400, 720, 0.08, "triangle", 0.16);
    },
    reload() {
      tone(320, 520, 0.12, "square", 0.08);
      setTimeout(() => tone(520, 780, 0.12, "square", 0.08), 140);
    },
    hurt() {
      tone(180, 60, 0.18, "sawtooth", 0.18);
    },
    victory() {
      [523, 659, 784, 1046].forEach((n, i) => {
        setTimeout(() => tone(n, n * 1.02, 0.22, "triangle", 0.14), i * 110);
      });
    }
  };
})();
