export class BusController {
  constructor(game) {
    this.game = game;
    this.input = { gas: 0, brake: 0, reverse: 0, steer: 0 };
    this.keys = {};
    this.wheelDragging = false;
    this._bindKeyboard();
    this._bindTouchControls();
  }

  _vibrate(ms = 12) {
    if (navigator.vibrate) try { navigator.vibrate(ms); } catch (_) {}
  }

  _bindKeyboard() {
    window.addEventListener('keydown', e => {
      const k = e.key.toLowerCase();
      this.keys[k] = true;
      if (this.game.state !== 'playing') return;
      if (k === 'h') this.game.honk('horn_normal');
      if (k === 't') this.game.honk('horn_air');
      if (k === 'o') this.game.toggleDoor();
      if (k === 'p') this.game.toggleHandbrake();
      if (k === 'g') this.game.cycleGear();
      if (k === 'l') this.game.toggleHeadlights();
      if (k === 'i') this.game.toggleInteriorLight();
      if (k === 'v') this.game.toggleWipers();
      if (k === 'k') this.game.toggleEngine();
      if (k === 'q') this.game.toggleIndicator('left');
      if (k === 'e') this.game.toggleIndicator('right');
      if (k === 'x') this.game.toggleHazard();
      if (k === 'c') this.game.switchCamera();
      if (k === 'm') document.getElementById('minimap-canvas')?.classList.toggle('hidden');
      if (k === 'escape') this.game.togglePause();
    });
    window.addEventListener('keyup', e => { this.keys[e.key.toLowerCase()] = false; });
  }

  _bindHold(id, prop, val = 1) {
    const el = document.getElementById(id);
    if (!el) return;
    const down = e => { e.preventDefault(); this.input[prop] = val; el.classList.add('pressed'); this._vibrate(10); };
    const up = e => { e.preventDefault(); this.input[prop] = 0; el.classList.remove('pressed'); };
    el.addEventListener('pointerdown', down);
    el.addEventListener('pointerup', up);
    el.addEventListener('pointerleave', up);
    el.addEventListener('pointercancel', up);
  }

  _bindTouchControls() {
    this._bindHold('btn-gas', 'gas', 1);
    this._bindHold('btn-brake', 'brake', 1);
    this._bindHold('btn-rev', 'reverse', 1);
    this._bindHold('btn-steer-l', 'steer', -1);
    this._bindHold('btn-steer-r', 'steer', 1);

    const wz = document.getElementById('wheel-zone');
    const ws = document.getElementById('wheel-svg');
    if (wz && ws) {
      let startX = 0;
      wz.addEventListener('pointerdown', e => {
        e.preventDefault();
        this.wheelDragging = true;
        startX = e.clientX;
        wz.setPointerCapture(e.pointerId);
      });
      wz.addEventListener('pointermove', e => {
        if (!this.wheelDragging) return;
        const dx = Math.max(-85, Math.min(85, e.clientX - startX));
        this.input.steer = dx / 85;
        ws.style.transform = `rotate(${this.input.steer * 135}deg)`;
      });
      const release = () => {
        this.wheelDragging = false;
        this.input.steer = 0;
        ws.style.transform = 'rotate(0deg)';
      };
      wz.addEventListener('pointerup', release);
      wz.addEventListener('pointercancel', release);
    }

    const click = (id, fn) => {
      const el = document.getElementById(id);
      if (el) el.addEventListener('click', e => { e.stopPropagation(); this._vibrate(14); fn(); });
    };
    click('btn-horn', () => this.game.honk('horn_normal'));
    click('btn-airhorn', () => this.game.honk('horn_air'));
    click('btn-door', () => this.game.toggleDoor());
    click('btn-handbrake', () => this.game.toggleHandbrake());
    click('btn-lights', () => this.game.toggleHeadlights());
    click('btn-interior', () => this.game.toggleInteriorLight());
    click('btn-wiper', () => this.game.toggleWipers());
    click('btn-engine', () => this.game.toggleEngine());
    click('btn-ind-l', () => this.game.toggleIndicator('left'));
    click('btn-ind-r', () => this.game.toggleIndicator('right'));
    click('btn-hazard', () => this.game.toggleHazard());
    click('btn-cam', () => this.game.switchCamera());
    click('btn-pause', () => this.game.togglePause());
    click('btn-refuel', () => this.game.refuelAndRepair());
    click('btn-map', () => document.getElementById('minimap-canvas')?.classList.toggle('hidden'));
    click('speedo-cluster', () => document.getElementById('speedo-cluster')?.classList.toggle('compact'));

    this.bindGearButtons();
  }

  bindGearButtons() {
    document.querySelectorAll('#gear-strip .gear-btn').forEach(btn => {
      btn.onclick = () => { this._vibrate(12); this.game.setGear(btn.dataset.gear); };
    });
  }

  sample() {
    let gas = this.input.gas;
    let brake = this.input.brake;
    let reverse = this.input.reverse;
    let steer = this.input.steer;

    if (this.keys['w'] || this.keys['arrowup']) gas = 1;
    if (this.keys['s'] || this.keys['arrowdown']) brake = 1;
    if (this.keys['a'] || this.keys['arrowleft']) steer = -1;
    if (this.keys['d'] || this.keys['arrowright']) steer = 1;

    const ws = document.getElementById('wheel-svg');
    if (ws && !this.wheelDragging) ws.style.transform = `rotate(${steer * 125}deg)`;
    return { gas, brake, reverse, steer };
  }
}
