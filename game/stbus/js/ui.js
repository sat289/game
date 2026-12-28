export class UIManager {
  constructor() {
    this.toastTimer = null;
    this.fineTimer = null;
    this.lastHudUpdate = 0;
    this._cache = {};
  }

  _setText(id, val) {
    if (this._cache[id] === val) return;
    this._cache[id] = val;
    const el = document.getElementById(id);
    if (el) el.textContent = val;
  }

  setLoading(pct, text) {
    const b = document.getElementById('load-bar-fill');
    const s = document.getElementById('load-status');
    if (b) b.style.width = `${pct}%`;
    if (s) s.textContent = text;
  }

  updateMenuStats(progress, busName) {
    this._setText('menu-cash', progress.cash);
    this._setText('menu-score', progress.drivingScore);
    this._setText('menu-bus-name', busName);
  }

  updateHud(physics, progress, pax, mission, distM, nowSec) {
    // Throttle DOM updates to ~15 Hz for smooth low-end Android FPS
    if (nowSec - this.lastHudUpdate < 0.066) return;
    this.lastHudUpdate = nowSec;

    const spd = physics.getSpeedKmh();
    this._setText('hud-speed', String(spd));
    this._setText('hud-gear-badge', physics.gear);
    this._setText('hud-rpm-short', `${(physics.rpm / 1000).toFixed(1)}k`);
    this._setText('hud-temp-short', `${Math.round(physics.engineTemp)}°`);
    this._setText('hud-cash', String(progress.cash));
    this._setText('hud-pax', `${pax.onboard}/${pax.capacity}`);
    this._setText('hud-dist', `${distM}m`);

    const needle = document.getElementById('speed-needle');
    if (needle) needle.style.transform = `rotate(${-135 + Math.min(120, spd) * 2.25}deg)`;

    const arc = document.getElementById('speedo-arc');
    if (arc) {
      const ratio = Math.min(1, spd / 120);
      arc.style.strokeDashoffset = String(Math.round(320 * (1 - ratio)));
      arc.style.stroke = spd > 85 ? '#ef4444' : '#32FFDC';
    }

    const bf = document.getElementById('bar-fuel');
    if (bf) bf.style.width = `${Math.round(physics.fuel)}%`;
    const bh = document.getElementById('bar-hp');
    if (bh) bh.style.width = `${Math.round(physics.health)}%`;

    const curStop = mission.getCurrentStop();
    this._setText('hud-next-stop', curStop ? curStop.name : 'Free Roam Open World');

    const tw = document.getElementById('hud-timer-wrap');
    if (tw) {
      if (mission.timeLeft > 0) {
        tw.classList.remove('hidden');
        this._setText('hud-timer', `${Math.ceil(mission.timeLeft)}s`);
      } else {
        tw.classList.add('hidden');
      }
    }
  }

  updateSignal(state, sec) {
    document.getElementById('sig-r')?.classList.toggle('active', state === 'red');
    document.getElementById('sig-y')?.classList.toggle('active', state === 'yellow');
    document.getElementById('sig-g')?.classList.toggle('active', state === 'green');
    this._setText('sig-time', `${sec}s`);
  }

  updateSpeedLimit(limit) {
    this._setText('hud-limit', String(limit));
  }

  showToast(speaker, msg) {
    const el = document.getElementById('toast-banner');
    if (!el) return;
    document.getElementById('toast-speaker').textContent = speaker;
    document.getElementById('toast-msg').textContent = msg;
    el.classList.remove('hidden');
    clearTimeout(this.toastTimer);
    this.toastTimer = setTimeout(() => el.classList.add('hidden'), 3800);
  }

  showFine(msg) {
    const el = document.getElementById('fine-banner');
    if (!el) return;
    el.textContent = msg;
    el.classList.remove('hidden');
    const flash = document.getElementById('screen-flash');
    if (flash) {
      flash.style.background = 'rgba(239,68,68,0.28)';
      flash.style.opacity = '1';
      setTimeout(() => { flash.style.opacity = '0'; }, 220);
    }
    clearTimeout(this.fineTimer);
    this.fineTimer = setTimeout(() => el.classList.add('hidden'), 3400);
  }

  setZonePrompt(text) {
    const el = document.getElementById('zone-action');
    if (!el) return;
    if (!text) { el.classList.add('hidden'); return; }
    el.textContent = text;
    el.classList.remove('hidden');
  }

  showResult(res, progress) {
    document.getElementById('res-title').textContent = res.success ? 'JOURNEY COMPLETED' : 'GAME OVER';
    document.getElementById('res-desc').textContent = res.success
      ? 'Thank you for driving safely with ST GAMES!'
      : (res.reason || 'Fuel depleted or time expired.');
    document.getElementById('res-stats').innerHTML = `
      <div>Total Earned: <b style="color:#32FFDC">₹${res.reward || 0}</b></div>
      <div>Traffic Fines: <b>${res.fines || 0}</b></div>
      <div>Driving Score: <b>${progress.drivingScore}%</b></div>
      <div>Wallet Balance: <b>₹${progress.cash}</b></div>
    `;
    document.getElementById('result-modal').classList.remove('hidden');
  }
}
