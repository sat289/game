/* =========================================================
   PROCEDURAL WEB AUDIO ENGINE (MUSIC + BOXING & MONEY SFX)
   ========================================================= */
(function (global) {
  'use strict';

  class SoundEngine {
    constructor() {
      this.ctx = null;
      this.muted = localStorage.getItem('bk_money_muted') === '1';
      this.musicTimer = null;
      this.step = 0;
      this.musicWanted = false;
      this.masterGain = null;
      this.musicGain = null;
      this.sfxGain = null;
    }

    init() {
      if (this.ctx) {
        if (this.ctx.state === 'suspended') {
          this.ctx.resume().catch(() => {});
        }
        return;
      }
      const AC = global.AudioContext || global.webkitAudioContext;
      if (!AC) return;
      try {
        this.ctx = new AC();
        this.masterGain = this.ctx.createGain();
        this.musicGain = this.ctx.createGain();
        this.sfxGain = this.ctx.createGain();

        this.musicGain.gain.value = 0.24;
        this.sfxGain.gain.value = 0.52;
        this.masterGain.gain.value = this.muted ? 0 : 0.85;

        this.musicGain.connect(this.masterGain);
        this.sfxGain.connect(this.masterGain);
        this.masterGain.connect(this.ctx.destination);

        if (this.musicWanted) {
          this.startMusic();
        }
      } catch (e) {
        this.ctx = null;
      }
    }

    setMuted(flag) {
      this.muted = !!flag;
      localStorage.setItem('bk_money_muted', this.muted ? '1' : '0');
      if (this.masterGain && this.ctx) {
        this.masterGain.gain.setTargetAtTime(this.muted ? 0 : 0.85, this.ctx.currentTime, 0.03);
      }
    }

    toggleMute() {
      this.init();
      this.setMuted(!this.muted);
      return this.muted;
    }

    startMusic() {
      this.musicWanted = true;
      if (!this.ctx || this.musicTimer) return;
      // Upbeat royal tropical-gold 118 BPM groove (16th-note step = ~127ms)
      const bassNotes = [130.81, 0, 130.81, 0, 155.56, 0, 174.61, 0, 196.0, 0, 174.61, 0, 155.56, 0, 146.83, 0];
      const leadNotes = [
        523.25, 0, 622.25, 698.46, 0, 783.99, 0, 698.46,
        622.25, 0, 523.25, 0, 587.33, 698.46, 783.99, 0
      ];
      const chordRoots = [261.63, 311.13, 349.23, 392.0];

      this.musicTimer = setInterval(() => {
        if (!this.ctx || this.muted || this.ctx.state !== 'running') return;
        const now = this.ctx.currentTime;
        const s = this.step % 16;

        // Kick on 0, 4, 8, 12
        if (s % 4 === 0) {
          this._playKick(now, 0.34);
        }
        // Crisp hat on off-beats
        if (s % 2 === 1) {
          this._playHat(now, s % 4 === 3 ? 0.07 : 0.04);
        }
        // Bassline
        const b = bassNotes[s];
        if (b > 0) {
          this._tone(b, 'triangle', now, 0.16, 0.24, this.musicGain);
        }
        // Tropical marimba/gold lead
        const l = leadNotes[s];
        if (l > 0) {
          this._tone(l, 'sine', now, 0.14, 0.16, this.musicGain);
          this._tone(l * 2, 'triangle', now, 0.07, 0.05, this.musicGain);
        }
        // Warm chord stab every bar
        if (s === 0) {
          const root = chordRoots[Math.floor(this.step / 16) % chordRoots.length];
          this._tone(root, 'triangle', now, 0.45, 0.08, this.musicGain);
          this._tone(root * 1.25, 'triangle', now, 0.45, 0.07, this.musicGain);
          this._tone(root * 1.5, 'triangle', now, 0.45, 0.07, this.musicGain);
        }

        this.step++;
      }, 128);
    }

    stopMusic() {
      this.musicWanted = false;
      if (this.musicTimer) {
        clearInterval(this.musicTimer);
        this.musicTimer = null;
      }
    }

    _tone(freq, type, startTime, duration, vol, dest) {
      if (!this.ctx || !dest) return;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, startTime);
      gain.gain.setValueAtTime(0.0001, startTime);
      gain.gain.linearRampToValueAtTime(vol, startTime + 0.012);
      gain.gain.exponentialRampToValueAtTime(0.0001, startTime + duration);
      osc.connect(gain);
      gain.connect(dest);
      osc.start(startTime);
      osc.stop(startTime + duration + 0.02);
    }

    _playKick(t, vol) {
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(135, t);
      osc.frequency.exponentialRampToValueAtTime(42, t + 0.11);
      g.gain.setValueAtTime(vol, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.13);
      osc.connect(g);
      g.connect(this.musicGain);
      osc.start(t);
      osc.stop(t + 0.14);
    }

    _playHat(t, vol) {
      const len = Math.floor(this.ctx.sampleRate * 0.035);
      const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
      const data = buf.getChannelData(0);
      for (let i = 0; i < len; i++) {
        data[i] = (Math.random() * 2 - 1) * (1 - i / len);
      }
      const src = this.ctx.createBufferSource();
      src.buffer = buf;
      const filter = this.ctx.createBiquadFilter();
      filter.type = 'highpass';
      filter.frequency.value = 6500;
      const g = this.ctx.createGain();
      g.gain.setValueAtTime(vol, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.035);
      src.connect(filter);
      filter.connect(g);
      g.connect(this.musicGain);
      src.start(t);
    }

    playClick() {
      this.init();
      if (!this.ctx || this.muted) return;
      const t = this.ctx.currentTime;
      this._tone(680, 'sine', t, 0.06, 0.25, this.sfxGain);
      this._tone(920, 'triangle', t + 0.02, 0.06, 0.18, this.sfxGain);
    }

    playPickup() {
      if (!this.ctx || this.muted) return;
      const t = this.ctx.currentTime;
      this._tone(740, 'sine', t, 0.09, 0.3, this.sfxGain);
      this._tone(1110, 'triangle', t + 0.045, 0.12, 0.28, this.sfxGain);
    }

    playStageUp() {
      if (!this.ctx || this.muted) return;
      const t = this.ctx.currentTime;
      const notes = [523.25, 659.25, 783.99, 1046.5];
      notes.forEach((n, i) => {
        this._tone(n, 'triangle', t + i * 0.065, 0.26, 0.34, this.sfxGain);
        this._tone(n * 1.5, 'sine', t + i * 0.065, 0.18, 0.14, this.sfxGain);
      });
    }

    playStageDown() {
      if (!this.ctx || this.muted) return;
      const t = this.ctx.currentTime;
      const notes = [587.33, 466.16, 369.99, 293.66];
      notes.forEach((n, i) => {
        this._tone(n, 'sawtooth', t + i * 0.06, 0.15, 0.18, this.sfxGain);
      });
    }

    playPunch() {
      if (!this.ctx || this.muted) return;
      const t = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(190, t);
      osc.frequency.exponentialRampToValueAtTime(48, t + 0.14);
      g.gain.setValueAtTime(0.55, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.15);
      osc.connect(g);
      g.connect(this.sfxGain);
      osc.start(t);
      osc.stop(t + 0.16);
    }

    playKO() {
      if (!this.ctx || this.muted) return;
      const t = this.ctx.currentTime;
      this.playPunch();
      this._tone(880, 'sine', t + 0.06, 0.12, 0.25, this.sfxGain);
      this._tone(1174.66, 'sine', t + 0.12, 0.16, 0.28, this.sfxGain);
      this._tone(1567.98, 'triangle', t + 0.18, 0.24, 0.25, this.sfxGain);
    }

    playVictory() {
      if (!this.ctx || this.muted) return;
      const t = this.ctx.currentTime;
      const fanfare = [
        [523.25, 0], [659.25, 0.1], [783.99, 0.2],
        [1046.5, 0.32], [783.99, 0.44], [1046.5, 0.56]
      ];
      fanfare.forEach(([n, dt]) => {
        this._tone(n, 'triangle', t + dt, 0.34, 0.34, this.sfxGain);
        this._tone(n * 0.5, 'sine', t + dt, 0.34, 0.2, this.sfxGain);
      });
    }

    playDefeat() {
      if (!this.ctx || this.muted) return;
      const t = this.ctx.currentTime;
      const notes = [392.0, 369.99, 349.23, 277.18];
      notes.forEach((n, i) => {
        this._tone(n, 'sawtooth', t + i * 0.15, 0.28, 0.22, this.sfxGain);
      });
    }
  }

  global.SoundEngine = SoundEngine;
})(window);
