import * as THREE from 'three';

export class CameraSystem {
  constructor(progress, saveSystem) {
    this.progress = progress;
    this.saveSystem = saveSystem;
    this.camera = new THREE.PerspectiveCamera(62, window.innerWidth / window.innerHeight, 0.2, 680);
    this.modes = [
      { name: 'CHASE', offset: [0, 5.2, -13.5], look: [0, 2.2, 6] },
      { name: 'COCKPIT', offset: [0.62, 2.22, 3.85], look: [0.62, 2.0, 24] },
      { name: 'DRIVER', offset: [0.62, 2.38, 3.45], look: [0.5, 2.0, 18] },
      { name: 'CABIN', offset: [0, 2.35, -1.8], look: [0, 2.0, 8] },
      { name: 'FRONT', offset: [0, 2.4, 5.6], look: [0, 1.9, 26] },
      { name: 'REAR', offset: [0, 3.2, -5.8], look: [0, 1.4, -22] },
      { name: 'LEFT SIDE', offset: [-6.8, 2.6, 0], look: [0, 1.8, 3] },
      { name: 'RIGHT SIDE', offset: [6.8, 2.6, 0], look: [0, 1.8, 3] },
      { name: 'ORBIT', offset: [11, 6.2, -11], look: [0, 2.0, 0] },
      { name: 'FREE', offset: [0, 16, -20], look: [0, 1.8, 4] },
    ];
    this.index = progress.cameraIndex || 0;
    this.orbitYaw = 0;
    this.orbitPitch = 0.15;
    this.zoom = 1.0;
    this._bindTouchLook();
  }

  _bindTouchLook() {
    let dragging = false, lx = 0, ly = 0;
    const canvas = document.getElementById('webgl-canvas');
    if (!canvas) return;
    canvas.addEventListener('pointerdown', e => { dragging = true; lx = e.clientX; ly = e.clientY; });
    window.addEventListener('pointermove', e => {
      if (!dragging) return;
      this.orbitYaw -= (e.clientX - lx) * 0.005;
      this.orbitPitch = Math.max(-0.25, Math.min(0.65, this.orbitPitch + (e.clientY - ly) * 0.004));
      lx = e.clientX; ly = e.clientY;
    });
    window.addEventListener('pointerup', () => { dragging = false; });
    canvas.addEventListener('wheel', e => {
      this.zoom = Math.max(0.65, Math.min(1.6, this.zoom + e.deltaY * 0.0008));
    }, { passive: true });
  }

  nextMode() {
    this.index = (this.index + 1) % this.modes.length;
    this.orbitYaw = 0;
    this.progress.cameraIndex = this.index;
    this.saveSystem.saveProgress(this.progress);
    return this.modes[this.index].name;
  }

  getModeName() { return this.modes[this.index].name; }

  update(busGroup, dt) {
    const m = this.modes[this.index];
    const desired = new THREE.Vector3(...m.offset);
    if (m.name === 'ORBIT' || m.name === 'FREE' || m.name === 'CHASE') {
      desired.multiplyScalar(this.zoom);
      desired.applyAxisAngle(new THREE.Vector3(0, 1, 0), this.orbitYaw);
      desired.y += this.orbitPitch * 6;
    }
    desired.applyMatrix4(busGroup.matrixWorld);
    const lookTarget = new THREE.Vector3(...m.look).applyMatrix4(busGroup.matrixWorld);

    const smooth = (m.name === 'COCKPIT' || m.name === 'DRIVER' || m.name === 'FRONT') ? 1.0 : Math.min(1, dt * 7);
    this.camera.position.lerp(desired, smooth);
    this.camera.lookAt(lookTarget);
  }
}
