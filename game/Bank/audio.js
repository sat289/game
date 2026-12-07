// STGAMES Bank Tycoon 3D - Procedural Web Audio API SFX & BGM Engine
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
      if (AudioCtx) this.ctx = new AudioCtx();
    }
    if (this.ctx && this.ctx.state === 'suspended') this.ctx.resume();
    if (this.bgmEnabled && !this.bgmTimer) this.startBGM();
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

  playBillTick() { this.playTone(540 + Math.random() * 140, 'triangle', 0.045, 0.08, 760); }
  playCounterTick() { this.playTone(300, 'square', 0.03, 0.04, 480); }
  playCash() {
    this.playTone(880, 'sine', 0.075, 0.13, 1320);
    setTimeout(() => this.playTone(1320, 'triangle', 0.12, 0.11, 1760), 50);
  }
  playDoorSlide() { this.playTone(170, 'sine', 0.16, 0.05, 240); }
  playVaultOpen() {
    this.playTone(130, 'sawtooth', 0.18, 0.09, 210);
    setTimeout(() => this.playTone(260, 'triangle', 0.12, 0.1, 180), 110);
    setTimeout(() => this.playCash(), 180);
  }
  playBuild() {
    this.playTone(160, 'triangle', 0.16, 0.18, 380);
    setTimeout(() => this.playTone(440, 'sine', 0.16, 0.14, 660), 80);
    setTimeout(() => this.playTone(660, 'triangle', 0.22, 0.15, 880), 170);
  }
  playRepair() {
    this.playTone(320, 'triangle', 0.08, 0.12, 640);
    setTimeout(() => this.playTone(640, 'sine', 0.12, 0.14, 960), 75);
  }
  playJam() {
    this.playTone(180, 'sawtooth', 0.16, 0.11, 100);
    setTimeout(() => this.playTone(140, 'square', 0.16, 0.09, 80), 120);
  }
  playTruckHorn() {
    this.playTone(185, 'sawtooth', 0.22, 0.1, 180);
    this.playTone(233, 'sawtooth', 0.22, 0.09, 228);
    setTimeout(() => {
      this.playTone(185, 'sawtooth', 0.28, 0.1, 180);
      this.playTone(233, 'sawtooth', 0.28, 0.09, 228);
    }, 260);
  }
  playAngry() {
    this.playTone(220, 'sawtooth', 0.18, 0.1, 120);
    setTimeout(() => this.playTone(150, 'sawtooth', 0.22, 0.1, 90), 140);
  }
  playAlarm() {
    this.playTone(720, 'sawtooth', 0.18, 0.1, 980);
    setTimeout(() => this.playTone(980, 'sawtooth', 0.18, 0.1, 720), 190);
    setTimeout(() => this.playTone(720, 'sawtooth', 0.18, 0.1, 980), 380);
  }
  playBust() {
    [523, 659, 784, 1046].forEach((f, i) => setTimeout(() => this.playTone(f, 'triangle', 0.15, 0.14), i * 65));
  }
  playLevelUp() {
    [523.25, 659.25, 783.99, 1046.5, 1318.5].forEach((n, i) => setTimeout(() => this.playTone(n, 'triangle', 0.24, 0.15), i * 85));
  }
  playClick() { this.playTone(620, 'sine', 0.04, 0.07, 420); }

  startBGM() {
    if (this.bgmTimer) return;
    const melody = [261.6, 329.6, 392.0, 440.0, 392.0, 329.6, 293.7, 349.2, 440.0, 392.0, 329.6, 293.7];
    this.bgmTimer = setInterval(() => {
      if (!this.bgmEnabled || !this.ctx || this.ctx.state !== 'running') return;
      const freq = melody[this.noteIdx % melody.length];
      this.noteIdx++;
      const now = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, now);
      gain.gain.setValueAtTime(0.02, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.34);
      osc.connect(gain);
      gain.connect(this.ctx.destination);
      osc.start(now);
      osc.stop(now + 0.36);
    }, 430);
  }
}

window.SFX = new SoundEngine();
