import * as THREE from 'three';

export class VFXSystem {
  constructor(scene) {
    this.scene = scene;
    this.particles = [];
    this.geo = new THREE.SphereGeometry(0.22, 6, 6);
    this.smokeMat = new THREE.MeshBasicMaterial({ color: 0x94a3b8, transparent: true, opacity: 0.45 });
    this.sparkMat = new THREE.MeshBasicMaterial({ color: 0xfacc15, transparent: true, opacity: 0.9 });
    this.spawnAcc = 0;
  }

  spawnExhaust(worldPos) {
    if (this.particles.length > 40) return;
    const m = new THREE.Mesh(this.geo, this.smokeMat.clone());
    m.position.copy(worldPos);
    m.userData = { vel: new THREE.Vector3((Math.random() - 0.5) * 0.4, 1.1, (Math.random() - 0.5) * 0.4), life: 1.0, maxLife: 1.0 };
    this.scene.add(m);
    this.particles.push(m);
  }

  spawnSparks(worldPos) {
    for (let i = 0; i < 6; i++) {
      const m = new THREE.Mesh(this.geo, this.sparkMat.clone());
      m.scale.setScalar(0.5);
      m.position.copy(worldPos);
      m.userData = { vel: new THREE.Vector3((Math.random() - 0.5) * 6, 2 + Math.random() * 4, (Math.random() - 0.5) * 6), life: 0.45, maxLife: 0.45 };
      this.scene.add(m);
      this.particles.push(m);
    }
  }

  update(dt, busGroup, speedKmh, engineOn) {
    if (engineOn) {
      this.spawnAcc += dt * (1 + Math.abs(speedKmh) / 25);
      if (this.spawnAcc > 0.22) {
        this.spawnAcc = 0;
        const p = new THREE.Vector3(-1.1, 0.55, -5.3).applyMatrix4(busGroup.matrixWorld);
        this.spawnExhaust(p);
      }
    }
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.userData.life -= dt;
      if (p.userData.life <= 0) {
        this.scene.remove(p);
        this.particles.splice(i, 1);
      } else {
        p.position.addScaledVector(p.userData.vel, dt);
        p.scale.addScalar(dt * 0.7);
        p.material.opacity = (p.userData.life / p.userData.maxLife) * 0.45;
      }
    }
  }
}
