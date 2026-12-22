/* Castle Cannon Infinity — Procedural Web Audio API Medieval Harp & SFX Engine */
(function (global) {
  'use strict';

  class SoundEngine {
    constructor(enabled = true) {
      this.enabled = !!enabled;
      this.ctx = null;
      this.master = null;
      this.musicTimer = null;
      this.musicStep = 0;
      this.isPlayingMusic = false;
      this.lastHitTime = 0;
    }

    ensureContext() {
      if (!this.ctx) {
        const AudioCtx = global.AudioContext || global.webkitAudioContext;
        if (!AudioCtx) return null;
        try {
          this.ctx = new AudioCtx();
          this.master = this.ctx.createGain();
          this.master.gain.value = this.enabled ? 0.55 : 0;
          this.master.connect(this.ctx.destination);
        } catch (_) {
          return null;
        }
      }
      if (this.ctx.state === 'suspended') {
        this.ctx.resume().catch(() => {});
      }
      return this.ctx;
    }

    unlock() {
      this.ensureContext();
      if (this.enabled && !this.isPlayingMusic) {
        this.startMusic();
      }
    }

    setEnabled(val) {
      this.enabled = !!val;
      if (this.master && this.ctx) {
        this.master.gain.setTargetAtTime(this.enabled ? 0.55 : 0, this.ctx.currentTime, 0.04);
      }
      if (this.enabled) {
        this.startMusic();
      } else {
        this.stopMusic();
      }
    }

    startMusic() {
      if (!this.enabled || this.isPlayingMusic) return;
      this.isPlayingMusic = true;
      // Bright medieval castle courtyard harp pattern (C major / G / Am / F feel)
      const melody = [
        523.25, 659.25, 783.99, 659.25,
        587.33, 659.25, 783.99, 987.77,
        880.00, 783.99, 659.25, 523.25,
        698.46, 587.33, 523.25, 392.00
      ];
      const bass = [
        130.81, 0, 196.00, 0,
        146.83, 0, 196.00, 0,
        110.00, 0, 164.81, 0,
        174.61, 0, 196.00, 0
      ];
      const tick = () => {
        if (!this.enabled || !this.isPlayingMusic) return;
        const ctx = this.ctx;
        if (ctx && ctx.state === 'running' && this.master) {
          const now = ctx.currentTime;
          const idx = this.musicStep % melody.length;
          const freq = melody[idx];
          if (freq > 0) {
            this._pluck(now, freq, 0.06, 0.34, 'triangle');
          }
          const bFreq = bass[idx];
          if (bFreq > 0) {
            this._pluck(now, bFreq, 0.048, 0.55, 'sine');
          }
          this.musicStep++;
        }
        this.musicTimer = setTimeout(tick, 340);
      };
      this.musicTimer = setTimeout(tick, 220);
    }

    stopMusic() {
      this.isPlayingMusic = false;
      if (this.musicTimer) {
        clearTimeout(this.musicTimer);
        this.musicTimer = null;
      }
    }

    _pluck(t, freq, gainPeak, dur, type) {
      if (!this.ctx || !this.master) return;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, t);
      gain.gain.setValueAtTime(0.0001, t);
      gain.gain.linearRampToValueAtTime(gainPeak, t + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      osc.connect(gain);
      gain.connect(this.master);
      osc.start(t);
      osc.stop(t + dur + 0.02);
    }

    playButton() {
      if (!this.enabled) return;
      const ctx = this.ensureContext();
      if (!ctx) return;
      this._pluck(ctx.currentTime, 560, 0.14, 0.08, 'triangle');
    }

    playShoot() {
      if (!this.enabled) return;
      const ctx = this.ensureContext();
      if (!ctx) return;
      const t = ctx.currentTime;
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(220, t);
      osc.frequency.exponentialRampToValueAtTime(72, t + 0.09);
      g.gain.setValueAtTime(0.22, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.1);
      osc.connect(g);
      g.connect(this.master);
      osc.start(t);
      osc.stop(t + 0.11);
    }

    playHit(combo = 0) {
      if (!this.enabled) return;
      const ctx = this.ensureContext();
      if (!ctx) return;
      const t = ctx.currentTime;
      if (t - this.lastHitTime < 0.026) return;
      this.lastHitTime = t;
      const scale = [392, 440, 493.88, 523.25, 587.33, 659.25, 783.99, 880];
      const f = scale[combo % scale.length];
      this._pluck(t, f, 0.11, 0.085, 'triangle');
    }

    playBreak() {
      if (!this.enabled) return;
      const ctx = this.ensureContext();
      if (!ctx) return;
      const t = ctx.currentTime;
      this._pluck(t, 330, 0.14, 0.1, 'square');
      this._pluck(t + 0.03, 523.25, 0.12, 0.14, 'triangle');
    }

    playChest() {
      if (!this.enabled) return;
      const ctx = this.ensureContext();
      if (!ctx) return;
      const t = ctx.currentTime;
      [659.25, 783.99, 1046.5, 1318.5].forEach((f, i) => {
        this._pluck(t + i * 0.055, f, 0.15, 0.25, 'triangle');
      });
    }

    playPickup() {
      if (!this.enabled) return;
      const ctx = this.ensureContext();
      if (!ctx) return;
      const t = ctx.currentTime;
      this._pluck(t, 740, 0.13, 0.12, 'sine');
      this._pluck(t + 0.05, 1108.73, 0.13, 0.18, 'triangle');
    }

    playPowerup() {
      if (!this.enabled) return;
      const ctx = this.ensureContext();
      if (!ctx) return;
      const t = ctx.currentTime;
      [440, 554.37, 659.25, 880].forEach((f, i) => {
        this._pluck(t + i * 0.04, f, 0.15, 0.28, 'triangle');
      });
    }

    playShield() {
      if (!this.enabled) return;
      const ctx = this.ensureContext();
      if (!ctx) return;
      const t = ctx.currentTime;
      [261.63, 392.0, 523.25, 659.25, 783.99].forEach((f, i) => {
        this._pluck(t + i * 0.06, f, 0.18, 0.45, 'triangle');
      });
    }

    playLevelClear() {
      if (!this.enabled) return;
      const ctx = this.ensureContext();
      if (!ctx) return;
      const t = ctx.currentTime;
      [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => {
        this._pluck(t + i * 0.09, f, 0.19, 0.42, 'triangle');
      });
    }

    playGameOver() {
      if (!this.enabled) return;
      const ctx = this.ensureContext();
      if (!ctx) return;
      const t = ctx.currentTime;
      [392, 349.23, 329.63, 261.63].forEach((f, i) => {
        this._pluck(t + i * 0.14, f, 0.16, 0.36, 'sine');
      });
    }
  }

  global.SoundEngine = SoundEngine;
})(window);
