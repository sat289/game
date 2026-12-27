import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';

export class PassengerSystem {
  constructor(scene, paxData, animations, audio, ui) {
    this.scene = scene;
    this.data = paxData;
    this.animations = animations;
    this.audio = audio;
    this.ui = ui;
    this.loader = new GLTFLoader();
    this.waitingMeshes = [];
    this.onboard = 0;
    this.capacity = 42;
    this.satisfaction = 100;
    this.boardingTimer = 0;
  }

  async spawnAtStops(stops) {
    for (const m of this.waitingMeshes) this.scene.remove(m.mesh);
    this.waitingMeshes = [];
    for (const s of stops) {
      if (s.type === 'fuel' || s.type === 'police') continue;
      for (let i = 0; i < 4; i++) {
        const url = this.data.models[i % this.data.models.length];
        let mesh;
        try {
          const gltf = await this.loader.loadAsync(url);
          mesh = gltf.scene;
        } catch (_) {
          mesh = new THREE.Mesh(new THREE.BoxGeometry(0.5, 1.7, 0.4), new THREE.MeshStandardMaterial({ color: 0x32ffdc }));
        }
        mesh.position.set(s.x - 3 + i * 1.4, 0, s.z - 2.5);
        this.scene.add(mesh);
        this.waitingMeshes.push({ stopId: s.id, mesh, boarded: false });
      }
    }
  }

  update(dt, nowSec, busPos, stop, doorOpen, speedKmh) {
    for (const p of this.waitingMeshes) {
      if (!p.boarded) this.animations.updatePassengerWalk(p.mesh, nowSec + p.mesh.position.x);
    }
    if (!stop || !doorOpen || speedKmh > 3) return null;

    this.boardingTimer += dt;
    if (this.boardingTimer < 0.55) return null;
    this.boardingTimer = 0;

    // Board waiting passengers at this stop
    const waitingHere = this.waitingMeshes.find(p => p.stopId === stop.id && !p.boarded);
    if (waitingHere && this.onboard < this.capacity) {
      waitingHere.boarded = true;
      waitingHere.mesh.visible = false;
      this.onboard += 4;
      this.onboard = Math.min(this.capacity, this.onboard);
      this.audio.playSfx('reward_cash', 'ui');
      return { action: 'boarded', fare: stop.fare * 4 };
    }
    return { action: 'stop_done', fare: 0 };
  }
}
