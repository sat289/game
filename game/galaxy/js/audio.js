const AudioFX = {
  ctx: null,
  muted: false,
  bgm: null,
  bgmReady: true,
  bgmBaseVol: 0.45,
  bgmStarted: false,

  initBGM() {
    if (this.bgm || !this.bgmReady) return;
    try {
      const a = new Audio('assets/bgm.mp3');
      a.loop = true;
      a.preload = 'auto';
      a.volume = this.bgmBaseVol;
      a.addEventListener('error', () => {
        // Gracefully disable file BGM if assets/bgm.mp3 hasn't been added yet
        this.bgmReady = false;
        this.bgm = null;
      });
      this.bgm = a;
    } catch {
      this.bgmReady = false;
    }
  },

  startBGM() {
    if (!this.bgmReady) return;
    this.initBGM();
    if (!this.bgm || this.muted) return;
    this.bgmStarted = true;
    const p = this.bgm.play();
    if (p && typeof p.catch === 'function') p.catch(() => {});
  },

  setMuted(flag) {
    this.muted = !!flag;
    if (this.bgm) {
      if (this.muted) this.bgm.pause();
      else if (this.bgmStarted) this.bgm.play().catch(() => {});
    }
  },

  setDuck(ducked) {
    if (this.bgm) {
      this.bgm.volume = ducked ? 0.16 : this.bgmBaseVol;
    }
  },

  unlock() {
    try {
      if (!this.ctx) {
        const AC = window.AudioContext || window.webkitAudioContext;
        if (AC) this.ctx = new AC();
      }
      if (this.ctx && this.ctx.state === 'suspended') this.ctx.resume();
    } catch {}
    this.startBGM();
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
      if (endFreq && endFreq !== freq) o.frequency.exponentialRampToValueAtTime(Math.max(20, endFreq), now + dur);
      g.gain.setValueAtTime(vol, now);
      g.gain.exponentialRampToValueAtTime(0.001, now + dur);
      o.connect(g); g.connect(this.ctx.destination);
      o.start(now); o.stop(now + dur);
    } catch {}
  },

  shoot(pitch = 620, kind = 'plasma') {
    if (kind === 'laser') this.tone(880, 440, 'sine', 0.06, 0.025);
    else if (kind === 'rocket') this.tone(260, 110, 'sawtooth', 0.08, 0.028);
    else if (kind === 'lightning') this.tone(1120, 320, 'sawtooth', 0.05, 0.022);
    else if (kind === 'cryo') this.tone(520, 290, 'sine', 0.075, 0.03);
    else this.tone(pitch, pitch * 0.45, 'triangle', 0.055, 0.024);
  },
  explode(big = false) {
    this.tone(big ? 135 : 195, 30, 'sawtooth', big ? 0.38 : 0.14, big ? 0.11 : 0.055);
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
  redAlert() {
    for (let i = 0; i < 2; i++) {
      setTimeout(() => this.tone(740, 480, 'sawtooth', 0.18, 0.065), i * 240);
    }
  },
  bossWarn() {
    for (let i = 0; i < 3; i++) {
      setTimeout(() => this.tone(360, 200, 'sawtooth', 0.24, 0.08), i * 280);
    }
  },
  bomb() { this.tone(160, 28, 'sawtooth', 0.55, 0.14); }
};

// Auto-unlock audio & BGM on very first user gesture anywhere in the app
['pointerdown', 'keydown'].forEach(ev => {
  window.addEventListener(ev, () => AudioFX.unlock(), { once: true, passive: true });
});

// Pause BGM cleanly when switching tabs/apps on mobile, resume on return
document.addEventListener('visibilitychange', () => {
  if (!AudioFX.bgm) return;
  if (document.hidden) AudioFX.bgm.pause();
  else if (!AudioFX.muted && AudioFX.bgmStarted) AudioFX.bgm.play().catch(() => {});
});
