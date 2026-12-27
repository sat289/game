export class AudioManager {
  constructor(settings) {
    this.settings = settings;
    this.unlocked = false;
    this.ctx = null;
    this.els = {};
    this.engineLoop = null;
    this.bgm = null;
    this.rainLoop = null;
    this.lastRev = 0;
    this.lastTick = 0;
    this.files = {
      engine_start: 'assets/sfx/engine_start.mp3',
      engine_idle: 'assets/sfx/engine_idle.mp3',
      engine_accel: 'assets/sfx/engine_accel.mp3',
      engine_brake: 'assets/sfx/engine_brake.mp3',
      gear_shift: 'assets/sfx/gear_shift.mp3',
      engine_shutdown: 'assets/sfx/engine_shutdown.mp3',
      horn_normal: 'assets/sfx/horn_normal.mp3',
      horn_air: 'assets/sfx/horn_air.mp3',
      reverse_warning: 'assets/sfx/reverse_warning.mp3',
      air_brake: 'assets/sfx/air_brake.mp3',
      door_open: 'assets/sfx/door_open.mp3',
      door_close: 'assets/sfx/door_close.mp3',
      indicator_tick: 'assets/sfx/indicator_tick.mp3',
      headlight_switch: 'assets/sfx/headlight_switch.mp3',
      wiper_sweep: 'assets/sfx/wiper_sweep.mp3',
      suspension_bump: 'assets/sfx/suspension_bump.mp3',
      env_rain: 'assets/sfx/env_rain.mp3',
      env_thunder: 'assets/sfx/env_thunder.mp3',
      ui_click: 'assets/sfx/ui_click.mp3',
      ui_transition: 'assets/sfx/ui_transition.mp3',
      mission_start: 'assets/sfx/mission_start.mp3',
      mission_complete: 'assets/sfx/mission_complete.mp3',
      warning_siren: 'assets/sfx/warning_siren.mp3',
      achievement: 'assets/sfx/achievement.mp3',
      reward_cash: 'assets/sfx/reward_cash.mp3',
      announce_chime: 'assets/dialogue/announce_chime.mp3',
      bgm: 'assets/music/bgm_st_highway.mp3',
    };
  }

  unlock() {
    if (this.unlocked) return;
    this.unlocked = true;
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (AC) this.ctx = new AC();
    } catch (_) {}
    for (const [k, src] of Object.entries(this.files)) {
      const a = new Audio(src);
      a.preload = 'auto';
      if (k === 'engine_idle' || k === 'bgm' || k === 'env_rain') a.loop = true;
      this.els[k] = a;
    }
    this.engineLoop = this.els.engine_idle;
    this.bgm = this.els.bgm;
    this.rainLoop = this.els.env_rain;
    this.applyVolumes();
  }

  applyVolumes() {
    const s = this.settings.data;
    if (this.bgm) this.bgm.volume = s.volMusic;
    if (this.engineLoop) this.engineLoop.volume = s.volEngine * 0.65;
    if (this.rainLoop) this.rainLoop.volume = s.volEnv * 0.5;
  }

  startEngineLoop(on) {
    if (!this.unlocked) this.unlock();
    if (!this.engineLoop) return;
    if (on) this.engineLoop.play().catch(() => {});
    else this.engineLoop.pause();
  }

  setMusic(on) {
    if (!this.unlocked) this.unlock();
    if (!this.bgm) return;
    this.bgm.volume = this.settings.data.volMusic;
    if (on) this.bgm.play().catch(() => {});
    else this.bgm.pause();
  }

  setRain(on) {
    if (!this.rainLoop) return;
    this.rainLoop.volume = this.settings.data.volEnv * 0.55;
    if (on) this.rainLoop.play().catch(() => {});
    else this.rainLoop.pause();
  }

  playSfx(key, channel = 'ui') {
    if (!this.unlocked) this.unlock();
    const s = this.settings.data;
    const volMap = { ui: s.volUi, engine: s.volEngine, horn: s.volHorn, env: s.volEnv, music: s.volMusic };
    const vol = Math.min(1, Math.max(0, volMap[channel] ?? 0.6));
    const el = this.els[key];
    if (el) {
      try {
        const c = el.cloneNode();
        c.volume = vol;
        c.play().catch(() => {});
        return;
      } catch (_) {}
    }
  }

  update(speedKmh, engineOn, isReversing, indicatorOn, nowSec) {
    if (this.engineLoop && engineOn && !this.engineLoop.paused) {
      const r = Math.min(1, Math.abs(speedKmh) / 110);
      this.engineLoop.playbackRate = 0.78 + r * 1.15;
      this.engineLoop.volume = this.settings.data.volEngine * (0.45 + r * 0.45);
    }
    if (isReversing && Math.abs(speedKmh) > 1 && nowSec - this.lastRev > 0.7) {
      this.lastRev = nowSec;
      this.playSfx('reverse_warning', 'horn');
    }
    if (indicatorOn && nowSec - this.lastTick > 0.5) {
      this.lastTick = nowSec;
      this.playSfx('indicator_tick', 'ui');
    }
  }
}
