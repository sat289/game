export class BusController {
  constructor(game) {
    this.game = game;
    this.input = { gas: 0, brake: 0, reverse: 0, steer: 0 };
    this.keys = {};
    this.wheelDragging = false;
    this._bindKeyboard();
    this._bindTouchControls();
  }

  _vibrate(ms = 10) {
    if (navigator.vibrate) try { navigator.vibrate(ms); } catch (_) {}
  }

  _bindKeyboard() {
    window.addEventListener('keydown', e => {
      const k = e.key.toLowerCase();
      this.keys[k] = true;
      if (this.game.state !== 'playing') return;
      if (k === 'h') this.game.honk('horn_normal');
      if (k === 'o') this.game.toggleDoor();
      if (k === 'l') this.game.toggleHeadlights();
      if (k === 'q') this.game.toggleIndicator('left');
      if (k === 'e') this.game.toggleIndicator('right');
      if (k === 'c') this.game.switchCamera();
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

    const wz = document.getElementById('wheel-zone');
    const wi = document.getElementById('wheel-img');
    if (wz && wi) {
      let startCoord = 0;
      const getAxis = e => document.body.classList.contains('force-css-landscape') ? e.clientY : e.clientX;
      wz.addEventListener('pointerdown', e => {
        e.preventDefault();
        this.wheelDragging = true;
        startCoord = getAxis(e);
        wz.setPointerCapture(e.pointerId);
      });
      wz.addEventListener('pointermove', e => {
        if (!this.wheelDragging) return;
        const dx = Math.max(-85, Math.min(85, getAxis(e) - startCoord));
        this.input.steer = dx / 85;
        wi.style.transform = `rotate(${this.input.steer * 135}deg)`;
      });
      const release = () => {
        this.wheelDragging = false;
        this.input.steer = 0;
        wi.style.transform = 'rotate(0deg)';
      };
      wz.addEventListener('pointerup', release);
      wz.addEventListener('pointercancel', release);
    }

    const click = (id, fn) => {
      const el = document.getElementById(id);
      if (el) el.addEventListener('click', e => { e.stopPropagation(); this._vibrate(12); fn(); });
    };
    click('btn-horn', () => this.game.honk('horn_normal'));
    click('btn-door', () => this.game.toggleDoor());
    click('btn-lights', () => this.game.toggleHeadlights());
    click('btn-ind-l', () => this.game.toggleIndicator('left'));
    click('btn-ind-r', () => this.game.toggleIndicator('right'));
    click('btn-cam', () => this.game.switchCamera());
    click('btn-fs', () => this.game.requestFullscreenLandscape());
    click('btn-pause', () => this.game.togglePause());
  }

  sample() {
    let gas = this.input.gas;
    let brake = this.input.brake;
    let reverse = this.input.reverse;
    let steer = this.input.steer;

    if (this.keys['w'] || this.keys['arrowup']) gas = 1;
    if (this.keys['s'] || this.keys['arrowdown']) brake = 1;
    if (this.keys['r']) reverse = 1;
    if (this.keys['a'] || this.keys['arrowleft']) steer = -1;
    if (this.keys['d'] || this.keys['arrowright']) steer = 1;

    const wi = document.getElementById('wheel-img');
    if (wi && !this.wheelDragging) wi.style.transform = `rotate(${steer * 125}deg)`;
    return { gas, brake, reverse, steer };
  }
}
