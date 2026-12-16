// Rich Multi-Layered Acoustic Marimba Music & Tactile Wood/Metal Sound Effects (Web Audio API)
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
      this.playMarimbaNote(freq, 0.30, 0.042);
      if (this.noteIdx % 4 === 1) {
        this.playMarimbaNote(freq * 0.5, 0.45, 0.032);
      }
    }, 430);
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
    overGain.gain.setValueAtTime(vol * 0.2, now);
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
    gain.gain.linearRampToValueAtTime(vol, now + 0.008);
    gain.gain.exponentialRampToValueAtTime(0.001, now + dur);

    osc.connect(gain);
    gain.connect(this.ctx.destination);
    osc.start(now);
    osc.stop(now + dur + 0.02);
  }

  playNoiseBurst(dur = 0.08, filterFreq = 900, vol = 0.12, delay = 0) {
    if (!this.sfxOn) return;
    this.init();
    if (!this.ctx) return;
    const now = this.ctx.currentTime + delay;
    const bufferSize = Math.floor(this.ctx.sampleRate * dur);
    const buffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      data[i] = (Math.random() * 2 - 1) * Math.exp(-i / (bufferSize * 0.45));
    }

    const noise = this.ctx.createBufferSource();
    noise.buffer = buffer;

    const filter = this.ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(filterFreq, now);
    filter.Q.setValueAtTime(1.8, now);

    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(vol, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + dur);

    noise.connect(filter);
    filter.connect(gain);
    gain.connect(this.ctx.destination);

    noise.start(now);
    noise.stop(now + dur + 0.01);
  }

  // Realistic 3-click metallic ratchet unscrew + brass lift chime
  playUnscrew() {
    this.playTone(920, 1280, 0.028, 'triangle', 0.13, 0.00);
    this.playTone(1040, 1420, 0.028, 'triangle', 0.14, 0.032);
    this.playTone(1180, 1620, 0.032, 'triangle', 0.15, 0.064);
    this.playTone(440, 880, 0.12, 'sine', 0.16, 0.04);
  }

  // Tactile thread spin-down + solid hardwood seat thud
  playScrewIn() {
    this.playTone(860, 520, 0.035, 'triangle', 0.13, 0.00);
    this.playTone(680, 380, 0.04, 'triangle', 0.14, 0.03);
    this.playTone(210, 78, 0.11, 'sine', 0.28, 0.055);
    this.playNoiseBurst(0.05, 620, 0.14, 0.055);
  }

  // Hollow wood plank detach + whoosh + coin sparkle
  playPlankDrop() {
    if (!this.sfxOn) return;
    this.init();
    this.playNoiseBurst(0.16, 480, 0.16, 0.0);
    this.playTone(240, 95, 0.19, 'triangle', 0.20, 0.0);
    this.playMarimbaNote(587.33, 0.22, 0.15, 0.06);
    this.playMarimbaNote(783.99, 0.24, 0.16, 0.13);
    this.playMarimbaNote(1046.50, 0.32, 0.18, 0.20);
  }

  // Heavy mallet wood-smash + crackle + reward chime
  playHammerSmash() {
    if (!this.sfxOn) return;
    this.init();
    this.playTone(150, 42, 0.24, 'sawtooth', 0.24, 0.0);
    this.playNoiseBurst(0.18, 1100, 0.22, 0.01);
    this.playMarimbaNote(659.25, 0.22, 0.16, 0.06);
    this.playMarimbaNote(880.00, 0.26, 0.16, 0.13);
  }

  // Double hollow wood-block knock ("tok-tok") when hole is blocked or locked
  playBlocked() {
    this.playTone(260, 175, 0.055, 'triangle', 0.18, 0.00);
    this.playNoiseBurst(0.04, 750, 0.12, 0.00);
    this.playTone(220, 145, 0.065, 'triangle', 0.18, 0.075);
    this.playNoiseBurst(0.045, 680, 0.12, 0.075);
  }

  // Undo rewind swish
  playUndo() {
    this.playTone(620, 290, 0.12, 'sine', 0.16, 0.0);
    this.playTone(440, 220, 0.10, 'triangle', 0.12, 0.04);
  }

  // Celebratory 5-note marimba & bell arpeggio
  playVictory() {
    if (!this.sfxOn) return;
    this.init();
    const notes = [523.25, 659.25, 783.99, 1046.50, 1318.51];
    notes.forEach((n, idx) => {
      this.playMarimbaNote(n, 0.34, 0.18, idx * 0.095);
    });
  }

  // Stage 2 Hard Level dramatic gong sting
  playHardLevel() {
    this.playTone(165, 92, 0.28, 'triangle', 0.16, 0.0);
    this.playTone(130.81, 65.41, 0.34, 'sine', 0.18, 0.06);
  }
}

window.woodSound = new WoodSoundEngine();
