export class UIManager {
  constructor() {
    this.toastTimer = null;
    this.fineTimer = null;
  }

  setLoading(pct, text) {
    const b = document.getElementById('load-bar-fill');
    const s = document.getElementById('load-status');
    if (b) b.style.width = `${pct}%`;
    if (s) s.textContent = text;
  }

  updateMenuStats(progress, busName) {
    const c = document.getElementById('menu-cash');
    const s = document.getElementById('menu-score');
    const b = document.getElementById('menu-bus-name');
    if (c) c.textContent = progress.cash;
    if (s) s.textContent = progress.drivingScore;
    if (b) b.textContent = busName;
  }

  updateHud(physics, progress, pax, mission, distM, camName) {
    const spd = physics.getSpeedKmh();
    document.getElementById('hud-speed').textContent = spd;
    document.getElementById('speed-needle').style.transform = `rotate(${-135 + Math.min(120, spd) * 2.25}deg)`;
    document.getElementById('hud-rpm').textContent = `RPM ${physics.rpm}`;
    document.getElementById('hud-temp').textContent = `${Math.round(physics.engineTemp)}°C`;
    document.getElementById('hud-odo').textContent = `${(physics.odometerMeters / 1000).toFixed(1)} km`;
    document.getElementById('hud-cam-name').textContent = camName;
    document.getElementById('hud-cash').textContent = progress.cash;
    document.getElementById('hud-score').textContent = progress.drivingScore;
    document.getElementById('hud-pax').textContent = `${pax.onboard}/${pax.capacity}`;
    document.getElementById('hud-dist').textContent = `${distM}m`;
    document.getElementById('bar-fuel').style.width = `${physics.fuel}%`;
    document.getElementById('bar-hp').style.width = `${physics.health}%`;
    document.getElementById('bar-sat').style.width = `${pax.satisfaction}%`;

    const curStop = mission.getCurrentStop();
    document.getElementById('hud-next-stop').textContent = curStop ? `Next: ${curStop.name}` : 'Free Roam Open World';
    document.getElementById('hud-mode').textContent = (mission.activeMission?.title || 'FREE ROAM').toUpperCase();

    const tw = document.getElementById('hud-timer-wrap');
    if (mission.timeLeft > 0) {
      tw.classList.remove('hidden');
      document.getElementById('hud-timer').textContent = `${Math.ceil(mission.timeLeft)}s`;
    } else {
      tw.classList.add('hidden');
    }
  }

  updateSignal(state, sec) {
    document.getElementById('sig-r').classList.toggle('active', state === 'red');
    document.getElementById('sig-y').classList.toggle('active', state === 'yellow');
    document.getElementById('sig-g').classList.toggle('active', state === 'green');
    document.getElementById('sig-time').textContent = `${sec}s`;
  }

  updateSpeedLimit(limit) {
    document.getElementById('hud-limit').textContent = limit;
  }

  showToast(speaker, msg) {
    const el = document.getElementById('toast-banner');
    document.getElementById('toast-speaker').textContent = speaker;
    document.getElementById('toast-msg').textContent = msg;
    el.classList.remove('hidden');
    clearTimeout(this.toastTimer);
    this.toastTimer = setTimeout(() => el.classList.add('hidden'), 4200);
  }

  showFine(msg) {
    const el = document.getElementById('fine-banner');
    el.textContent = `🚨 ${msg}`;
    el.classList.remove('hidden');
    const flash = document.getElementById('screen-flash');
    if (flash) {
      flash.style.background = 'rgba(239,68,68,0.32)';
      flash.style.opacity = '1';
      setTimeout(() => { flash.style.opacity = '0'; }, 240);
    }
    clearTimeout(this.fineTimer);
    this.fineTimer = setTimeout(() => el.classList.add('hidden'), 3600);
  }

  setZonePrompt(text) {
    const el = document.getElementById('zone-action');
    if (!text) { el.classList.add('hidden'); return; }
    el.textContent = text;
    el.classList.remove('hidden');
  }

  showResult(res, progress) {
    document.getElementById('res-title').textContent = res.success ? '🏆 JOURNEY COMPLETED!' : '⛔ GAME OVER';
    document.getElementById('res-desc').textContent = res.success
      ? 'Thank you for driving safely with ST GAMES!'
      : (res.reason || 'Fuel depleted or time expired.');
    document.getElementById('res-stats').innerHTML = `
      <div>💰 Total Earned: <b style="color:#32FFDC">₹${res.reward || 0}</b></div>
      <div>🚨 Traffic Challans: <b>${res.fines || 0}</b></div>
      <div>⭐ Driving Score: <b>${progress.drivingScore}%</b></div>
      <div>🏦 Wallet Balance: <b>₹${progress.cash}</b></div>
    `;
    document.getElementById('result-modal').classList.remove('hidden');
  }
}
