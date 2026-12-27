import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';

export class TrafficSystem {
  constructor(scene, trafficData, qualityProfile) {
    this.scene = scene;
    this.data = trafficData;
    this.loader = new GLTFLoader();
    this.agents = [];
    this.densityScale = qualityProfile.trafficScale || 1.0;
  }

  async spawnTraffic(densityMode = 'medium') {
    this.clear();
    const mult = densityMode === 'low' ? 0.6 : densityMode === 'high' ? 1.5 : 1.0;
    const count = Math.max(6, Math.round(12 * mult * this.densityScale));

    // Indian Left-Hand Traffic: Northbound (+Z) uses Left lane (x = -4.2), Southbound (-Z) uses Right lane (x = +4.2)
    for (let i = 0; i < count; i++) {
      const def = this.data.vehicles[i % this.data.vehicles.length];
      const dir = i % 2 === 0 ? 1 : -1;
      const laneX = dir === 1 ? -4.2 : 4.2;
      const startZ = -140 + (i * 42) % 480;

      let mesh;
      try {
        const gltf = await this.loader.loadAsync(def.model);
        mesh = gltf.scene;
      } catch (_) {
        mesh = new THREE.Mesh(new THREE.BoxGeometry(1.9, 1.5, def.length), new THREE.MeshStandardMaterial({ color: 0x38bdf8 }));
      }
      mesh.position.set(laneX, 0, startZ);
      mesh.rotation.y = dir === 1 ? 0 : Math.PI;
      this.scene.add(mesh);

      this.agents.push({
        mesh,
        dir,
        laneX,
        baseSpeed: def.speed,
        speed: def.speed,
        length: def.length,
        type: def.type,
      });
    }
  }

  clear() {
    for (const a of this.agents) this.scene.remove(a.mesh);
    this.agents = [];
  }

  reactToHorn(busPos) {
    for (const a of this.agents) {
      if (a.mesh.position.distanceTo(busPos) < 24) {
        a.speed = Math.min(a.baseSpeed * 1.25, a.speed + 3);
      }
    }
  }

  update(dt, physics, rules, vfx) {
    const busPos = new THREE.Vector3(physics.x, 0, physics.z);
    for (const a of this.agents) {
      let targetSpeed = a.baseSpeed;

      // Obey Red/Yellow traffic signals
      if (rules.state !== 'green') {
        for (const jz of rules.junctionZs) {
          const distToLine = (jz - a.mesh.position.z) * a.dir;
          if (distToLine > 3 && distToLine < 18) targetSpeed = 0;
        }
      }

      // Safe distance behind other vehicles & player bus
      for (const b of this.agents) {
        if (a === b || a.dir !== b.dir) continue;
        const ahead = (b.mesh.position.z - a.mesh.position.z) * a.dir;
        if (ahead > 0 && ahead < a.length + 7) targetSpeed = 0;
      }
      const aheadBus = (physics.z - a.mesh.position.z) * a.dir;
      if (Math.abs(physics.x - a.mesh.position.x) < 2.6 && aheadBus > 0 && aheadBus < 14) {
        targetSpeed = 0;
      }

      a.speed += (targetSpeed - a.speed) * Math.min(1, dt * 5);
      a.mesh.position.z += a.dir * a.speed * dt;
      if (a.mesh.position.z > 380) a.mesh.position.z = -180;
      if (a.mesh.position.z < -190) a.mesh.position.z = 370;

      // Collision check with player bus
      const dx = Math.abs(a.mesh.position.x - physics.x);
      const dz = Math.abs(a.mesh.position.z - physics.z);
      if (dx < 2.2 && dz < (a.length * 0.5 + 4.8)) {
        physics.speedMs *= -0.25;
        rules.onCollision(physics);
        vfx.spawnSparks(new THREE.Vector3((physics.x + a.mesh.position.x) / 2, 1.3, (physics.z + a.mesh.position.z) / 2));
      }
    }
  }
}
