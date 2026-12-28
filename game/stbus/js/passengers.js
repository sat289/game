import * as THREE from 'three';

export class PassengerSystem {
  constructor(scene, paxData, animations, audio, ui) {
    this.scene = scene;
    this.data = paxData;
    this.animations = animations;
    this.audio = audio;
    this.ui = ui;
    this.passengers = [];
    this.onboard = 0;
    this.capacity = 42;
    this.satisfaction = 100;
    this.spawnQueueTimer = 0;
  }

  _buildArticulatedPassenger(shirtColor, pantsColor, skinColor) {
    const group = new THREE.Group();
    const skinMat = new THREE.MeshStandardMaterial({ color: skinColor, roughness: 0.7 });
    const shirtMat = new THREE.MeshStandardMaterial({ color: shirtColor, roughness: 0.65 });
    const pantsMat = new THREE.MeshStandardMaterial({ color: pantsColor, roughness: 0.75 });
    const hairMat = new THREE.MeshStandardMaterial({ color: 0x1a1a1a, roughness: 0.9 });

    // Legs (pivoted at hip for smooth walking animation)
    const legGeo = new THREE.BoxGeometry(0.16, 0.72, 0.18);
    const legL = new THREE.Group(); legL.position.set(-0.11, 0.74, 0);
    const legLMesh = new THREE.Mesh(legGeo, pantsMat); legLMesh.position.y = -0.36; legL.add(legLMesh);
    const legR = new THREE.Group(); legR.position.set(0.11, 0.74, 0);
    const legRMesh = new THREE.Mesh(legGeo, pantsMat); legRMesh.position.y = -0.36; legR.add(legRMesh);
    group.add(legL, legR);

    // Torso
    const torso = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.62, 0.24), shirtMat);
    torso.position.y = 1.06;
    torso.castShadow = true;
    group.add(torso);

    // Arms (pivoted at shoulder)
    const armGeo = new THREE.BoxGeometry(0.12, 0.56, 0.14);
    const armL = new THREE.Group(); armL.position.set(-0.28, 1.32, 0);
    const armLMesh = new THREE.Mesh(armGeo, shirtMat); armLMesh.position.y = -0.26; armL.add(armLMesh);
    const armR = new THREE.Group(); armR.position.set(0.28, 1.32, 0);
    const armRMesh = new THREE.Mesh(armGeo, shirtMat); armRMesh.position.y = -0.26; armR.add(armRMesh);
    group.add(armL, armR);

    // Head + hair
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.16, 10, 10), skinMat);
    head.position.y = 1.54;
    group.add(head);
    const hair = new THREE.Mesh(new THREE.SphereGeometry(0.165, 10, 8, 0, Math.PI * 2, 0, Math.PI * 0.55), hairMat);
    hair.position.y = 1.56;
    group.add(hair);

    group.userData = { legL, legR, armL, armR };
    return group;
  }

  async spawnAtStops(stops) {
    for (const p of this.passengers) this.scene.remove(p.mesh);
    this.passengers = [];
    this.onboard = 0;

    const shirts = [0xef4444, 0x3b82f6, 0xf59e0b, 0xec4899, 0x10b981, 0x8b5cf6, 0x06b6d4, 0xf97316];
    const pants = [0x1e293b, 0x334155, 0x0f172a, 0x3f3f46];
    const skins = [0xd69e72, 0xc68652, 0xe0ac82, 0xb57445];

    stops.forEach((s, sIdx) => {
      for (let i = 0; i < 4; i++) {
        const mesh = this._buildArticulatedPassenger(
          shirts[(sIdx * 3 + i) % shirts.length],
          pants[(sIdx + i) % pants.length],
          skins[(sIdx + i) % skins.length]
        );
        // Stand neatly on the roadside bus stand platform (x = 11.4), facing the road (-X)
        mesh.position.set(11.35 + (i % 2) * 0.55, 0.22, s.z - 2.6 + i * 1.75);
        mesh.rotation.y = -Math.PI / 2;
        this.scene.add(mesh);
        this.passengers.push({
          stopId: s.id,
          fare: s.fare || 40,
          mesh,
          state: 'waiting', // waiting -> walking -> stepping_in -> boarded
          stepProgress: 0,
          walkPhase: i * 1.3,
        });
      }
    });
  }

  hasWaitingAtStop(stopId) {
    return this.passengers.some(p => p.stopId === stopId && p.state !== 'boarded');
  }

  update(dt, nowSec, busGroup, stop, doorOpen, speedKmh) {
    // Compute world position of the bus front door (right side of bus: x = +1.35, z = +3.6)
    const doorOuter = new THREE.Vector3(1.85, 0.05, 3.6);
    const doorInner = new THREE.Vector3(0.35, 0.55, 3.6);
    if (busGroup) {
      busGroup.updateMatrixWorld(true);
      doorOuter.applyMatrix4(busGroup.matrixWorld);
      doorInner.applyMatrix4(busGroup.matrixWorld);
    }

    const canBoard = !!(stop && doorOpen && speedKmh < 6);
    if (canBoard) {
      this.spawnQueueTimer += dt;
      // Dispatch waiting passengers one by one every 0.7s so they walk smoothly in a natural line
      if (this.spawnQueueTimer >= 0.7) {
        const nextWaiting = this.passengers.find(p => p.stopId === stop.id && p.state === 'waiting');
        if (nextWaiting && this.onboard < this.capacity) {
          nextWaiting.state = 'walking';
          this.spawnQueueTimer = 0;
        }
      }
    }

    let resultEvent = null;

    for (const p of this.passengers) {
      if (p.state === 'boarded') continue;
      const { legL, legR, armL, armR } = p.mesh.userData;

      if (p.state === 'waiting') {
        // Gentle idle breathing / looking for bus
        p.mesh.position.y = 0.22 + Math.sin(nowSec * 2.2 + p.walkPhase) * 0.015;
        legL.rotation.x = 0; legR.rotation.x = 0;
        armL.rotation.x = 0; armR.rotation.x = 0;
      } else if (p.state === 'walking') {
        if (!canBoard) {
          // Bus drove away or door closed — wait in place
          legL.rotation.x = 0; legR.rotation.x = 0;
          continue;
        }
        // Walk smoothly toward the open bus door!
        const dx = doorOuter.x - p.mesh.position.x;
        const dz = doorOuter.z - p.mesh.position.z;
        const dist = Math.hypot(dx, dz);
        const speed = 2.6;

        if (dist > 0.35) {
          p.mesh.position.x += (dx / dist) * speed * dt;
          p.mesh.position.z += (dz / dist) * speed * dt;
          p.mesh.position.y = Math.max(0.04, p.mesh.position.y - dt * 0.4) + Math.abs(Math.sin(nowSec * 9 + p.walkPhase)) * 0.05;
          p.mesh.rotation.y = Math.atan2(dx, dz);

          // Smooth animated walking limbs
          const swing = Math.sin(nowSec * 9.5 + p.walkPhase) * 0.65;
          legL.rotation.x = swing;
          legR.rotation.x = -swing;
          armL.rotation.x = -swing * 0.7;
          armR.rotation.x = swing * 0.7;
        } else {
          p.state = 'stepping_in';
          p.stepProgress = 0;
        }
      } else if (p.state === 'stepping_in') {
        // Smoothly step up & inside the open bus doorway
        p.stepProgress += dt * 2.4;
        const t = Math.min(1, p.stepProgress);
        p.mesh.position.lerpVectors(doorOuter, doorInner, t);
        p.mesh.scale.setScalar(1 - t * 0.55);
        const swing = Math.sin(nowSec * 11 + p.walkPhase) * 0.45;
        legL.rotation.x = swing;
        legR.rotation.x = -swing;

        if (t >= 1) {
          p.state = 'boarded';
          p.mesh.visible = false;
          this.onboard = Math.min(this.capacity, this.onboard + 1);
          this.audio.playSfx('reward_cash', 'ui');
          resultEvent = { action: 'boarded', fare: p.fare };
        }
      }
    }

    if (canBoard && !resultEvent && !this.hasWaitingAtStop(stop.id)) {
      return { action: 'stop_done', fare: 0 };
    }
    return resultEvent;
  }
}
