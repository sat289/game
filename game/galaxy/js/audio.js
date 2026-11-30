const AudioFX = {
  ctx: null,
  muted: false,

  unlock() {
    try {
      if (!this.ctx) {
        const AC = window.AudioContext || window.webkitAudioContext;
        if (AC) this.ctx = new AC();
      }
      if (this.ctx && this.ctx.state === 'suspended') this.ctx.resume();
    } catch {}
  },

  tone(freq, endFreq, type = 'triangle', dur = 0.08, vol = 0.05) {
    if (this.muted) return;
    try {
      this.unlock();
      if (!this.ctx) return;
      const now = this.ctx.currentTime;
      const o = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      o.type = type;
      o.frequency.setValueAtTime(freq, now);
      if (endFreq && endFreq !== freq) {
        o.frequency.exponentialRampToValueAtTime(Math.max(20, endFreq), now + dur);
      }
      g.gain.setValueAtTime(vol, now);
      g.gain.exponentialRampToValueAtTime(0.001, now + dur);
      o.connect(g);
      g.connect(this.ctx.destination);
      o.start(now);
      o.stop(now + dur);
    } catch {}
  },

  shoot(pitch = 620, kind = 'plasma') {
    if (kind === 'laser') this.tone(860, 420, 'sine', 0.06, 0.026);
    else if (kind === 'rocket') this.tone(280, 120, 'sawtooth', 0.075, 0.028);
    else this.tone(pitch, pitch * 0.45, 'triangle', 0.055, 0.025);
  },
  explode(big = false) {
    this.tone(big ? 135 : 195, 30, 'sawtooth', big ? 0.38 : 0.14, big ? 0.12 : 0.06);
  },
  powerup() {
    this.tone(540, 880, 'sine', 0.13, 0.07);
    setTimeout(() => this.tone(880, 1320, 'sine', 0.12, 0.06), 70);
  },
  transform() {
    this.tone(360, 720, 'triangle', 0.12, 0.08);
    setTimeout(() => this.tone(720, 1440, 'sine', 0.18, 0.08), 80);
  },
  coin() { this.tone(980, 1480, 'sine', 0.1, 0.06); },
  bossWarn() {
    for (let i = 0; i < 3; i++) {
      setTimeout(() => this.tone(360, 210, 'sawtooth', 0.22, 0.08), i * 280);
    }
  },
  bomb() { this.tone(160, 28, 'sawtooth', 0.55, 0.14); }
};
