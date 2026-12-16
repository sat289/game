// Authentic Acoustic Marimba Music & Wood/Brass Screw Sound Effects (Web Audio API)
class WoodSoundEngine {
  constructor() {
    this.ctx = null;
    this.musicOn = true;
    this.sfxOn = true;
    this.musicTimer = null;
    this.noteIdx = 0;

    this.melody = [
      392.00, 440.00, 493.88, 587.33, 493.88, 440.00, 392.00, 329.63,
      392.00, 493.88, 587.33, 659.25, 587.33, 493.88, 440.00, 392.00,
      329.63, 392.00, 440.00, 523.25, 493.88, 440.00, 392.00, 329.63,
      293.66, 329.63, 392.00, 440.00, 392.00, 329.63, 293.66, 261.63
    ];
  }

  init() {
    try {
      if (!this.ctx) {
        const AudioCtx = window.AudioContext || window.webkitAudioContext;
        if (AudioCtx) this.ctx = new AudioCtx();
      }
      if (this.ctx && this.ctx.state === 'suspended') {
        this.ctx.resume();
      }
      this.startMusicLoop();
    } catch (e) {}
  }

  startMusicLoop() {
    if (this.musicTimer) return;
    this.musicTimer = setInterval(() => {
      if (!this.musicOn || !this.ctx || this.ctx.state !== 'running') return;
      const freq = this.melody[this.noteIdx % this.melody.length];
      this.noteIdx++;
      this.playMarimbaNote(freq, 0.28, 0.045);
      if (this.noteIdx % 4 === 1) {
        this.playMarimbaNote(freq * 0.5, 0.42, 0.035);
      }
    }, 420);
  }

  playMarimbaNote(freq, duration = 0.25, vol = 0.06, delay = 0) {
    if (!this.ctx) return;
    const now = this.ctx.currentTime + delay;
    const osc = this.ctx.createOscillator();
    const overtone = this.ctx.createOscillator();
    const gain = this.ctx.createGain();

    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq, now);

    overtone.type = 'triangle';
    overtone.frequency.setValueAtTime(freq * 4, now);

    const overGain = this.ctx.createGain();
    overGain.gain.setValueAtTime(vol * 0.18, now);
    overGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.045);

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(vol, now + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    osc.connect(gain);
    overtone.connect(overGain);
    overGain.connect(gain);
    gain.connect(this.ctx.destination);

    osc.start(now);
    overtone.start(now);
    osc.stop(now + duration + 0.02);
    overtone.stop(now + 0.06);
  }

  playTone(f1, f2, dur, type = 'sine', vol = 0.16, delay = 0) {
    if (!this.sfxOn) return;
    this.init();
    if (!this.ctx) return;
    const now = this.ctx.currentTime + delay;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();

    osc.type = type;
    osc.frequency.setValueAtTime(f1, now);
    if (f2 !== f1) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(20, f2), now + dur);
    }

    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(vol, now + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.001, now + dur);

    osc.connect(gain);
    gain.connect(this.ctx.destination);
    osc.start(now);
    osc.stop(now + dur + 0.02);
  }

  playUnscrew() {
    this.playTone(360, 720, 0.09, 'triangle', 0.18);
    this.playTone(580, 880, 0.06, 'sine', 0.12, 0.04);
  }

  playScrewIn() {
    this.playTone(520, 210, 0.09, 'triangle', 0.22);
    this.playTone(180, 120, 0.07, 'sine', 0.16, 0.03);
  }

  playPlankDrop() {
    if (!this.sfxOn) return;
    this.init();
    this.playTone(190, 85, 0.18, 'triangle', 0.18);
    this.playMarimbaNote(587.33, 0.22, 0.14, 0.05);
    this.playMarimbaNote(783.99, 0.24, 0.15, 0.12);
    this.playMarimbaNote(1046.50, 0.30, 0.16, 0.19);
  }

  playHammerSmash() {
    if (!this.sfxOn) return;
    this.init();
    this.playTone(160, 48, 0.22, 'sawtooth', 0.22);
    this.playMarimbaNote(659.25, 0.2, 0.15, 0.05);
  }

  playBlocked() {
    this.playTone(155, 95, 0.11, 'square', 0.11);
  }

  playVictory() {
    if (!this.sfxOn) return;
    this.init();
    const notes = [523.25, 659.25, 783.99, 1046.50];
    notes.forEach((n, idx) => {
      this.playMarimbaNote(n, 0.32, 0.18, idx * 0.11);
    });
  }

  playHardLevel() {
    this.playTone(180, 110, 0.25, 'triangle', 0.14);
  }
}

window.woodSound = new WoodSoundEngine();
