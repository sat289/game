// Procedural Web Audio API Sound Engine (100% Offline, Zero External Files Needed)
class SoundEngine {
  constructor() {
    this.ctx = null;
    this.sfxEnabled = true;
    this.bgmEnabled = true;
    this.bgmTimer = null;
    this.noteIdx = 0;
  }

  init() {
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      this.ctx = new AudioCtx();
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume();
    }
    if (this.bgmEnabled && !this.bgmTimer) {
      this.startBGM();
    }
  }

  playTone(freq, type, duration, vol = 0.12, slideTo = null) {
    if (!this.sfxEnabled || !this.ctx) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, now + duration);
    gain.gain.setValueAtTime(vol, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + duration);
    osc.connect(gain);
    gain.connect(this.ctx.destination);
    osc.start(now);
    osc.stop(now + duration);
  }

  playCash() {
    this.playTone(880, 'sine', 0.08, 0.14, 1320);
    setTimeout(() => this.playTone(1320, 'triangle', 0.12, 0.12, 1760), 55);
  }

  playPop() {
    this.playTone(420, 'sine', 0.06, 0.1, 680);
  }

  playBuild() {
    this.playTone(180, 'triangle', 0.15, 0.2, 420);
    setTimeout(() => this.playTone(520, 'sine', 0.18, 0.15, 780), 90);
  }

  playVault() {
    this.playTone(220, 'sawtooth', 0.12, 0.08, 330);
    setTimeout(() => this.playCash(), 100);
  }

  playLevelUp() {
    const notes = [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((n, i) => {
      setTimeout(() => this.playTone(n, 'triangle', 0.22, 0.16), i * 95);
    });
  }

  playClick() {
    this.playTone(600, 'sine', 0.04, 0.08, 400);
  }

  startBGM() {
    if (this.bgmTimer) return;
    const melody = [261.6, 329.6, 392.0, 329.6, 293.7, 349.2, 440.0, 349.2];
    this.bgmTimer = setInterval(() => {
      if (!this.bgmEnabled || !this.ctx || this.ctx.state !== 'running') return;
      const freq = melody[this.noteIdx % melody.length];
      this.noteIdx++;
      const now = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, now);
      gain.gain.setValueAtTime(0.025, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.35);
      osc.connect(gain);
      gain.connect(this.ctx.destination);
      osc.start(now);
      osc.stop(now + 0.36);
    }, 420);
  }
}

window.SFX = new SoundEngine();

