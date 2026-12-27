export class BusController {
  constructor(game) {
    this.game = game;
    this.input = { gas: 0, brake: 0, reverse: 0, steer: 0 };
    this.keys = {};
    this.wheelDragging = false;
    this.wheelAngleDeg = 0;
    this._bindKeyboard();
    this._bindTouchControls();
  }

  _vibrate(ms = 14) {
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
      if (k === 'escape') this.game.togglePause();
    });
    window.addEventListener('keyup', e => { this.keys[e.key.toLowerCase()] = false; });
  }

  _bindHold(id, prop) {
    const el = document.getElementById(id);
    if (!el) return;
    const down = e => { e.preventDefault(); this.input[prop] = 1; el.classList.add('pressed'); this._vibrate(10); };
    const up = e => { e.preventDefault(); this.input[prop] = 0; el.classList.remove('pressed'); };
    el.addEventListener('pointerdown', down);
    el.addEventListener('pointerup', up);
    el.addEventListener('pointerleave', up);
    el.addEventListener('pointercancel', up);
  }

  _bindTouchControls() {
    this._bindHold('btn-gas', 'gas');
    this._bindHold('btn-brake', 'brake');
    this._bindHold('btn-rev', 'reverse');

    // Steering wheel drag
    const wz = document.getElementById('wheel-zone');
    const wi = document.getElementById('wheel-img');
    if (wz && wi) {
      let startX = 0;
      wz.addEventListener('pointerdown', e => { this.wheelDragging = true; startX = e.clientX; wz.setPointerCapture(e.pointerId); });
      wz.addEventListener('pointermove', e => {
        if (!this.wheelDragging) return;
        const dx = Math.max(-90, Math.min(90, e.clientX - startX));
        this.input.steer = dx / 90;
        this.wheelAngleDeg = this.input.steer * 135;
        wi.style.transform = `rotate(${this.wheelAngleDeg}deg)`;
      });
      const release = () => { this.wheelDragging = false; this.input.steer = 0; this.wheelAngleDeg = 0; wi.style.transform = 'rotate(0deg)'; };
      wz.addEventListener('pointerup', release);
      wz.addEventListener('pointercancel', release);
    }

    // Arrow steer buttons
    const bl = document.getElementById('btn-steer-l');
    const br = document.getElementById('btn-steer-r');
    if (bl) {
      bl.addEventListener('pointerdown', () => { this.input.steer = -1; });
      bl.addEventListener('pointerup', () => { this.input.steer = 0; });
    }
    if (br) {
      br.addEventListener('pointerdown', () => { this.input.steer = 1; });
      br.addEventListener('pointerup', () => { this.input.steer = 0; });
    }

    // Utility buttons
    const bindClick = (id, fn) => {
      const el = document.getElementById(id);
      if (el) el.addEventListener('click', () => { this._vibrate(14); fn(); });
    };
    bindClick('btn-horn', () => this.game.honk('horn_normal'));
    bindClick('btn-airhorn', () => this.game.honk('horn_air'));
    bindClick('btn-door', () => this.game.toggleDoor());
    bindClick('btn-handbrake', () => this.game.toggleHandbrake());
    bindClick('btn-lights', () => this.game.toggleHeadlights());
    bindClick('btn-interior', () => this.game.toggleInteriorLight());
    bindClick('btn-wiper', () => this.game.toggleWipers());
    bindClick('btn-engine', () => this.game.toggleEngine());
    bindClick('btn-ind-l', () => this.game.toggleIndicator('left'));
    bindClick('btn-ind-r', () => this.game.toggleIndicator('right'));
    bindClick('btn-hazard', () => this.game.toggleHazard());
    bindClick('btn-cam', () => this.game.switchCamera());
    bindClick('btn-pause', () => this.game.togglePause());
    bindClick('btn-refuel', () => this.game.refuelAndRepair());
    bindClick('btn-map', () => {
      const mm = document.getElementById('minimap-canvas');
      if (mm) mm.classList.toggle('hidden');
    });

    document.querySelectorAll('#gear-strip .gear-btn').forEach(btn => {
      btn.addEventListener('click', () => { this._vibrate(12); this.game.setGear(btn.dataset.gear); });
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

    const wi = document.getElementById('wheel-img');
    if (wi && !this.wheelDragging) wi.style.transform = `rotate(${steer * 125}deg)`;
    return { gas, brake, reverse, steer };
  }
}
