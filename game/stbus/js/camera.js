import * as THREE from 'three';

export class CameraSystem {
  constructor(progress, saveSystem) {
    this.progress = progress;
    this.saveSystem = saveSystem;
    this.camera = new THREE.PerspectiveCamera(58, window.innerWidth / window.innerHeight, 0.25, 760);
    this.modes = [
      { name: 'CHASE', offset: [0, 4.3, -11.8], look: [0, 1.9, 14.0], smooth: 9.0 },
      { name: 'COCKPIT', offset: [0.64, 2.25, 4.05], look: [0.64, 1.95, 28.0], smooth: 100 },
      { name: 'FRONT', offset: [0, 2.45, 5.75], look: [0, 1.85, 30.0], smooth: 100 },
      { name: 'SIDE', offset: [7.8, 3.0, 0.5], look: [0, 1.7, 3.5], smooth: 10 },
    ];
    this.index = 0;
    this.dragYaw = 0;
    this.dragPitch = 0;
    this.dragging = false;
    this._desiredPos = new THREE.Vector3();
    this._lookTarget = new THREE.Vector3();
    this._upAxis = new THREE.Vector3(0, 1, 0);
    this._bindCanvasDrag();
  }

  _bindCanvasDrag() {
    let lx = 0, ly = 0;
    const canvas = document.getElementById('webgl-canvas');
    if (!canvas) return;
    canvas.addEventListener('pointerdown', e => {
      this.dragging = true;
      lx = e.clientX; ly = e.clientY;
    });
    window.addEventListener('pointermove', e => {
      if (!this.dragging) return;
      const rotated = document.body.classList.contains('force-css-landscape');
      const dX = rotated ? (e.clientY - ly) : (e.clientX - lx);
      const dY = rotated ? -(e.clientX - lx) : (e.clientY - ly);
      this.dragYaw = Math.max(-1.6, Math.min(1.6, this.dragYaw - dX * 0.005));
      this.dragPitch = Math.max(-0.15, Math.min(0.45, this.dragPitch + dY * 0.003));
      lx = e.clientX; ly = e.clientY;
    });
    window.addEventListener('pointerup', () => { this.dragging = false; });
    window.addEventListener('pointercancel', () => { this.dragging = false; });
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
    this.dragYaw = 0;
    this.dragPitch = 0;
    return this.modes[this.index].name;
  }

  getModeName() { return this.modes[this.index].name; }

  update(busGroup, dt, speedKmh = 0) {
    const m = this.modes[this.index];
    // Gently auto-center camera behind bus when driving forward and not dragging
    if (!this.dragging && speedKmh > 6) {
      this.dragYaw *= Math.max(0, 1 - dt * 2.8);
      this.dragPitch *= Math.max(0, 1 - dt * 2.8);
    }

    this._desiredPos.set(m.offset[0], m.offset[1], m.offset[2]);
    if (m.name === 'CHASE') {
      this._desiredPos.applyAxisAngle(this._upAxis, this.dragYaw);
      this._desiredPos.y += this.dragPitch * 5.0;
    }

    this._desiredPos.applyMatrix4(busGroup.matrixWorld);
    if (this._desiredPos.y < 1.5) this._desiredPos.y = 1.5;

    this._lookTarget.set(m.look[0], m.look[1], m.look[2]).applyMatrix4(busGroup.matrixWorld);

    const alpha = m.smooth >= 50 ? 1.0 : 1 - Math.exp(-m.smooth * dt);
    this.camera.position.lerp(this._desiredPos, alpha);
    this.camera.lookAt(this._lookTarget);
  }
}
