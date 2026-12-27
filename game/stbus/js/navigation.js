import * as THREE from 'three';

export class NavigationSystem {
  constructor(scene) {
    this.scene = scene;
    const geo = new THREE.ConeGeometry(0.9, 2.4, 8);
    const mat = new THREE.MeshBasicMaterial({ color: 0x32ffdc });
    this.arrow = new THREE.Mesh(geo, mat);
    this.arrow.rotation.x = Math.PI / 2;
    this.scene.add(this.arrow);
  }

  update(busGroup, targetStop) {
    if (!targetStop) { this.arrow.visible = false; return 0; }
    this.arrow.visible = true;
    const p = busGroup.position;
    this.arrow.position.set(p.x, 4.9, p.z);
    this.arrow.lookAt(targetStop.x, 4.9, targetStop.z);
    return Math.round(Math.hypot(targetStop.x - p.x, targetStop.z - p.z));
  }
}
