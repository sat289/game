// Hybrid SFX Engine: Loads real WAV files from assets/sfx/ with Web Audio API
// velocity scaling + procedural fallback if opened offline via file://

const SFX_FILES = {
  wood_clack: "assets/sfx/wood_clack.wav",
  coin_hit: "assets/sfx/coin_hit.wav",
  wall_bounce: "assets/sfx/wall_bounce.wav",
  pocket_drop: "assets/sfx/pocket_drop.wav",
  queen_pocket: "assets/sfx/queen_pocket.wav",
  foul_buzz: "assets/sfx/foul_buzz.wav",
  turn_chime: "assets/sfx/turn_chime.wav",
  win_fanfare: "assets/sfx/win_fanfare.wav",
  lose_tone: "assets/sfx/lose_tone.wav",
  ui_click: "assets/sfx/ui_click.wav",
  emote_pop: "assets/sfx/emote_pop.wav",
  tick: "assets/sfx/tick.wav"
};

class SoundManager {
  constructor() {
    this.ctx = null;
    this.buffers = {};
    this.muted = localStorage.getItem("st_carrom_muted") === "1";
    this.loaded = false;
    this.lastHitTime = 0;
  }

  init() {
    if (!this.ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (AC) this.ctx = new AC();
    }
    if (this.ctx && this.ctx.state === "suspended") {
      this.ctx.resume().catch(() => {});
    }
    if (!this.loaded) {
      this.loaded = true;
      this.preloadAll();
    }
  }

  async preloadAll() {
    if (!this.ctx) return;
    for (const [key, url] of Object.entries(SFX_FILES)) {
      try {
        const res = await fetch(url);
        if (!res.ok) continue;
        const arr = await res.arrayBuffer();
        this.buffers[key] = await this.ctx.decodeAudioData(arr);
      } catch (e) {
        // Fallback oscillator will automatically handle playback
      }
    }
  }

  toggleMute() {
    this.muted = !this.muted;
    localStorage.setItem("st_carrom_muted", this.muted ? "1" : "0");
    if (!this.muted) this.play("ui_click", 0.7);
    return this.muted;
  }

  play(name, volume = 0.8, rate = 1.0) {
    if (this.muted) return;
    this.init();
    if (!this.ctx) return;

    const vol = Math.max(0.05, Math.min(1.0, volume));
    if (this.buffers[name]) {
      try {
        const src = this.ctx.createBufferSource();
        const gain = this.ctx.createGain();
        src.buffer = this.buffers[name];
        src.playbackRate.value = rate;
        gain.gain.value = vol;
        src.connect(gain);
        gain.connect(this.ctx.destination);
        src.start(0);
        return;
      } catch (e) {}
    }
    this._synthFallback(name, vol, rate);
  }

  playCollision(speed, type = "coin") {
    const now = performance.now();
    if (now - this.lastHitTime < 22) return;
    this.lastHitTime = now;
    const norm = Math.min(1, Math.max(0.12, speed / 950));
    const pitch = 0.92 + Math.random() * 0.16;
    if (type === "wall") {
      this.play("wall_bounce", norm * 0.85, pitch);
    } else if (type === "striker") {
      this.play("wood_clack", norm, pitch);
    } else {
      this.play("coin_hit", norm * 0.9, pitch);
    }
  }

  _synthFallback(name, vol, rate) {
    const ctx = this.ctx;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.connect(g);
    g.connect(ctx.destination);

    let freq = 600, dur = 0.08, type = "sine";
    if (name === "wood_clack") { freq = 1300 * rate; dur = 0.06; type = "triangle"; }
    else if (name === "coin_hit") { freq = 1850 * rate; dur = 0.05; type = "triangle"; }
    else if (name === "wall_bounce") { freq = 260 * rate; dur = 0.09; type = "sine"; }
    else if (name === "pocket_drop") { freq = 420; dur = 0.2; type = "sine"; }
    else if (name === "queen_pocket") { freq = 880; dur = 0.35; type = "triangle"; }
    else if (name === "foul_buzz") { freq = 145; dur = 0.3; type = "sawtooth"; }
    else if (name === "win_fanfare") { freq = 660; dur = 0.45; type = "triangle"; }
    else if (name === "lose_tone") { freq = 320; dur = 0.35; type = "sine"; }
    else if (name === "emote_pop") { freq = 720; dur = 0.09; type = "sine"; }
    else if (name === "tick") { freq = 1500; dur = 0.04; type = "sine"; }

    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (name === "pocket_drop") osc.frequency.exponentialRampToValueAtTime(160, now + dur);
    if (name === "emote_pop") osc.frequency.exponentialRampToValueAtTime(1150, now + dur);

    g.gain.setValueAtTime(vol * 0.4, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + dur);
    osc.start(now);
    osc.stop(now + dur);
  }
}

export const sfx = new SoundManager();
