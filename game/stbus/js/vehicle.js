import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';

export class BusVehicle {
  constructor(scene) {
    this.scene = scene;
    this.loader = new GLTFLoader();
    this.cache = new Map();
    this.group = new THREE.Group();
    this.scene.add(this.group);
    this.parts = { body: null, door: null, wheels: [], wheelFL: null, wheelFR: null };
    this.baseDoorZ = 3.6;
    this.doorOpen = false;
    this.doorOffset = 0;
    this.headlightMode = 0; // 0 = Off, 1 = Low Beam, 2 = High Beam
    this.interiorLightOn = false;
    this.indicatorLeft = false;
    this.indicatorRight = false;
    this.hazard = false;
    this.wipersOn = false;
    this._setupLights();
  }

  _setupLights() {
    this.hlLeft = new THREE.SpotLight(0xfffbeb, 0, 85, Math.PI / 5, 0.45, 1.15);
    this.hlLeft.position.set(-0.92, 1.08, 5.4);
    this.hlLeft.target.position.set(-0.92, 0.2, 28);
    this.group.add(this.hlLeft, this.hlLeft.target);

    this.hlRight = new THREE.SpotLight(0xfffbeb, 0, 85, Math.PI / 5, 0.45, 1.15);
    this.hlRight.position.set(0.92, 1.08, 5.4);
    this.hlRight.target.position.set(0.92, 0.2, 28);
    this.group.add(this.hlRight, this.hlRight.target);

    this.cabinLight = new THREE.PointLight(0x32ffdc, 0, 9);
    this.cabinLight.position.set(0, 2.5, 0.6);
    this.group.add(this.cabinLight);

    // Front & Rear Indicators + Brake/Reverse Lamps
    const dotGeo = new THREE.SphereGeometry(0.16, 8, 8);
    const indMat = new THREE.MeshBasicMaterial({ color: 0xfacc15 });
    const brkMat = new THREE.MeshBasicMaterial({ color: 0xff1e1e });
    const revMat = new THREE.MeshBasicMaterial({ color: 0xf8fafc });

    this.indLF = new THREE.Mesh(dotGeo, indMat); this.indLF.position.set(-1.26, 1.24, 5.45);
    this.indRF = new THREE.Mesh(dotGeo, indMat); this.indRF.position.set(1.26, 1.24, 5.45);
    this.indLR = new THREE.Mesh(dotGeo, indMat); this.indLR.position.set(-1.08, 1.36, -5.45);
    this.indRR = new THREE.Mesh(dotGeo, indMat); this.indRR.position.set(1.08, 1.36, -5.45);
    this.brkL = new THREE.Mesh(dotGeo, brkMat); this.brkL.position.set(-0.95, 1.12, -5.46);
    this.brkR = new THREE.Mesh(dotGeo, brkMat); this.brkR.position.set(0.95, 1.12, -5.46);
    this.revL = new THREE.Mesh(dotGeo, revMat); this.revL.position.set(-0.78, 1.36, -5.45);
    this.revR = new THREE.Mesh(dotGeo, revMat); this.revR.position.set(0.78, 1.36, -5.45);

    [this.indLF, this.indRF, this.indLR, this.indRR, this.brkL, this.brkR, this.revL, this.revR].forEach(m => {
      m.visible = false;
      this.group.add(m);
    });
  }

  _disposeCurrent() {
    if (!this.modelRoot) return;
    this.group.remove(this.modelRoot);
    this.modelRoot = null;
  }

  async loadBus(busSpec, custom) {
    this._disposeCurrent();
    this.parts = { body: null, door: null, wheels: [], wheelFL: null, wheelFR: null };

    try {
      let cached = this.cache.get(busSpec.model);
      if (!cached) {
        const gltf = await this.loader.loadAsync(busSpec.model);
        cached = gltf.scene;
        this.cache.set(busSpec.model, cached);
      }
      this.modelRoot = cached.clone(true);
      this.modelRoot.position.set(0, 0, 0);
      this.modelRoot.rotation.set(0, 0, 0);

      // Measure bounding box to ensure wheels sit flush on road (y = 0)
      const box = new THREE.Box3().setFromObject(this.modelRoot);
      if (isFinite(box.min.y)) {
        this.modelRoot.position.y = -box.min.y;
      }

      this.modelRoot.traverse(o => {
        if (o.isMesh) {
          o.castShadow = true;
          o.receiveShadow = true;
          if (o.material) {
            o.material = o.material.clone();
            if (custom?.tint && custom.tint !== '#ffffff' && o.material.name === 'Body') {
              o.material.color.set(custom.tint);
            }
            if (custom?.finish === 'matte') { o.material.roughness = 0.85; o.material.metalness = 0.05; }
            if (custom?.finish === 'chrome') { o.material.roughness = 0.14; o.material.metalness = 0.85; }
          }
        }
        if (o.name === 'bus_body') this.parts.body = o;
        if (o.name === 'door_front') { this.parts.door = o; this.baseDoorZ = o.position.z; }
        if (o.name.startsWith('wheel_')) {
          this.parts.wheels.push(o);
          if (o.name === 'wheel_fl') this.parts.wheelFL = o;
          if (o.name === 'wheel_fr') this.parts.wheelFR = o;
        }
      });
      this.group.add(this.modelRoot);
    } catch (_) {
      const body = new THREE.Mesh(
        new THREE.BoxGeometry(2.6, 2.6, 10.6),
        new THREE.MeshStandardMaterial({ color: busSpec.color || '#32FFDC', roughness: 0.35 })
      );
      body.position.y = 1.85;
      body.castShadow = true;
      this.modelRoot = body;
      this.parts.body = body;
      this.group.add(body);
    }
  }

  updateLights(nowSec, physics) {
    const beamInt = this.headlightMode === 2 ? 150 : this.headlightMode === 1 ? 85 : 0;
    const beamDist = this.headlightMode === 2 ? 125 : 80;
    this.hlLeft.intensity = beamInt; this.hlLeft.distance = beamDist;
    this.hlRight.intensity = beamInt; this.hlRight.distance = beamDist;
    this.cabinLight.intensity = this.interiorLightOn ? 4.5 : 0;

    const blink = Math.floor(nowSec * 2.5) % 2 === 0;
    const lOn = (this.indicatorLeft || this.hazard) && blink;
    const rOn = (this.indicatorRight || this.hazard) && blink;
    this.indLF.visible = lOn; this.indLR.visible = lOn;
    this.indRF.visible = rOn; this.indRR.visible = rOn;

    const braking = !!physics?.isBraking;
    this.brkL.visible = braking; this.brkR.visible = braking;

    const rev = !!physics?.isReversing;
    this.revL.visible = rev; this.revR.visible = rev;
  }
}
