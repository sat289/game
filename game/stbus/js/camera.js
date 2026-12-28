import * as THREE from 'three';

export class CameraSystem {
  constructor(progress, saveSystem) {
    this.progress = progress;
    this.saveSystem = saveSystem;
    this.camera = new THREE.PerspectiveCamera(58, window.innerWidth / window.innerHeight, 0.25, 760);
    // Default is index 0: CHASE (centered behind bus, road ahead fully visible)
    this.modes = [
      { name: 'CHASE', offset: [0, 4.7, -13.2], look: [0, 2.2, 16.0], smooth: 8.0 },
      { name: 'COCKPIT', offset: [0.64, 2.24, 4.05], look: [0.64, 2.0, 28.0], smooth: 100 },
      { name: 'DRIVER', offset: [0.64, 2.38, 3.55], look: [0.55, 2.0, 22.0], smooth: 100 },
      { name: 'CABIN', offset: [0, 2.32, -1.8], look: [0, 2.0, 10.0], smooth: 100 },
      { name: 'FRONT', offset: [0, 2.45, 5.75], look: [0, 1.9, 30.0], smooth: 100 },
      { name: 'REAR', offset: [0, 3.4, -5.85], look: [0, 1.5, -24.0], smooth: 100 },
      { name: 'LEFT SIDE', offset: [-7.2, 2.8, -1.0], look: [0, 1.8, 3.5], smooth: 10 },
      { name: 'RIGHT SIDE', offset: [7.2, 2.8, -1.0], look: [0, 1.8, 3.5], smooth: 10 },
      { name: 'FREE', offset: [0, 7.5, -16.5], look: [0, 2.0, 4.0], smooth: 9.0 },
    ];
    this.index = 0;
    this.freeYaw = 0;
    this.freePitch = 0.12;
    this.zoom = 1.0;
    this._desiredPos = new THREE.Vector3();
    this._lookTarget = new THREE.Vector3();
    this._upAxis = new THREE.Vector3(0, 1, 0);
    this._bindFreeLook();
  }

  _bindFreeLook() {
    let dragging = false, lx = 0, ly = 0;
    const canvas = document.getElementById('webgl-canvas');
    if (!canvas) return;
    canvas.addEventListener('pointerdown', e => {
      if (this.modes[this.index].name !== 'FREE') return;
      dragging = true; lx = e.clientX; ly = e.clientY;
    });
    window.addEventListener('pointermove', e => {
      if (!dragging) return;
      this.freeYaw -= (e.clientX - lx) * 0.0055;
      this.freePitch = Math.max(-0.15, Math.min(0.65, this.freePitch + (e.clientY - ly) * 0.004));
      lx = e.clientX; ly = e.clientY;
    });
    window.addEventListener('pointerup', () => { dragging = false; });
    canvas.addEventListener('wheel', e => {
      if (this.modes[this.index].name !== 'FREE' && this.modes[this.index].name !== 'CHASE') return;
      this.zoom = Math.max(0.75, Math.min(1.45, this.zoom + e.deltaY * 0.0007));
    }, { passive: true });
  }

  snapToBus(busGroup) {
    busGroup.updateMatrixWorld(true);
    const m = this.modes[this.index];
    this._desiredPos.set(...m.offset).applyMatrix4(busGroup.matrixWorld);
    this._lookTarget.set(...m.look).applyMatrix4(busGroup.matrixWorld);
    this.camera.position.copy(this._desiredPos);
    this.camera.lookAt(this._lookTarget);
  }

  nextMode() {
    this.index = (this.index + 1) % this.modes.length;
    this.freeYaw = 0;
    this.freePitch = 0.12;
    this.zoom = 1.0;
    return this.modes[this.index].name;
  }

  getModeName() { return this.modes[this.index].name; }

  update(busGroup, dt) {
    const m = this.modes[this.index];
    this._desiredPos.set(m.offset[0], m.offset[1], m.offset[2]);

    if (m.name === 'FREE') {
      this._desiredPos.multiplyScalar(this.zoom);
      this._desiredPos.applyAxisAngle(this._upAxis, this.freeYaw);
      this._desiredPos.y += this.freePitch * 7;
    } else if (m.name === 'CHASE') {
      this._desiredPos.multiplyScalar(this.zoom);
    }

    this._desiredPos.applyMatrix4(busGroup.matrixWorld);
    // Ground / road clearance clamp so camera never clips below terrain
    if (this._desiredPos.y < 1.5) this._desiredPos.y = 1.5;

    this._lookTarget.set(m.look[0], m.look[1], m.look[2]).applyMatrix4(busGroup.matrixWorld);

    const alpha = m.smooth >= 50 ? 1.0 : 1 - Math.exp(-m.smooth * dt);
    this.camera.position.lerp(this._desiredPos, alpha);
    this.camera.lookAt(this._lookTarget);
  }
}
