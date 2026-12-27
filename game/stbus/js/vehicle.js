import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';

export class BusVehicle {
  constructor(scene) {
    this.scene = scene;
    this.loader = new GLTFLoader();
    this.group = new THREE.Group();
    this.scene.add(this.group);
    this.parts = { body: null, door: null, wheels: [], wheelFL: null, wheelFR: null };
    this.baseDoorZ = 3.6;
    this.doorOpen = false;
    this.doorOffset = 0;
    this.headlightsOn = false;
    this.interiorLightOn = false;
    this.indicatorLeft = false;
    this.indicatorRight = false;
    this.hazard = false;
    this.wipersOn = false;
    this._setupLights();
  }

  _setupLights() {
    this.hlLeft = new THREE.SpotLight(0xfffbeb, 0, 75, Math.PI / 5, 0.45, 1.2);
    this.hlLeft.position.set(-0.9, 1.1, 5.2);
    this.hlLeft.target.position.set(-0.9, 0.2, 26);
    this.group.add(this.hlLeft, this.hlLeft.target);

    this.hlRight = new THREE.SpotLight(0xfffbeb, 0, 75, Math.PI / 5, 0.45, 1.2);
    this.hlRight.position.set(0.9, 1.1, 5.2);
    this.hlRight.target.position.set(0.9, 0.2, 26);
    this.group.add(this.hlRight, this.hlRight.target);

    this.cabinLight = new THREE.PointLight(0x32ffdc, 0, 9);
    this.cabinLight.position.set(0, 2.5, 0.5);
    this.group.add(this.cabinLight);

    const indGeo = new THREE.SphereGeometry(0.16, 8, 8);
    this.indLMat = new THREE.MeshBasicMaterial({ color: 0xfacc15 });
    this.indRMat = new THREE.MeshBasicMaterial({ color: 0xfacc15 });
    this.indL = new THREE.Mesh(indGeo, this.indLMat);
    this.indL.position.set(-1.28, 1.25, 5.25);
    this.indR = new THREE.Mesh(indGeo, this.indRMat);
    this.indR.position.set(1.28, 1.25, 5.25);
    this.indL.visible = false;
    this.indR.visible = false;
    this.group.add(this.indL, this.indR);
  }

  async loadBus(busSpec, custom) {
    if (this.modelRoot) {
      this.group.remove(this.modelRoot);
      this.modelRoot = null;
    }
    this.parts = { body: null, door: null, wheels: [], wheelFL: null, wheelFR: null };

    try {
      const gltf = await this.loader.loadAsync(busSpec.model);
      this.modelRoot = gltf.scene;
      this.modelRoot.traverse(o => {
        if (o.isMesh) {
          o.castShadow = true;
          o.receiveShadow = true;
          if (custom?.tint && custom.tint !== '#ffffff' && o.material?.name === 'Body') {
            o.material = o.material.clone();
            o.material.color.set(custom.tint);
          }
          if (custom?.finish === 'matte' && o.material) { o.material.roughness = 0.85; o.material.metalness = 0.05; }
          if (custom?.finish === 'chrome' && o.material) { o.material.roughness = 0.12; o.material.metalness = 0.85; }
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
      // Fallback procedural bus if loaded via file:// without HTTP
      const body = new THREE.Mesh(
        new THREE.BoxGeometry(2.6, 2.5, 10.6),
        new THREE.MeshStandardMaterial({ color: busSpec.color || '#32FFDC', roughness: 0.35 })
      );
      body.position.y = 1.85;
      body.castShadow = true;
      this.modelRoot = body;
      this.parts.body = body;
      this.group.add(body);
    }
  }

  updateLights(nowSec) {
    this.hlLeft.intensity = this.headlightsOn ? 90 : 0;
    this.hlRight.intensity = this.headlightsOn ? 90 : 0;
    this.cabinLight.intensity = this.interiorLightOn ? 4 : 0;
    const blink = Math.floor(nowSec * 2.6) % 2 === 0;
    this.indL.visible = (this.indicatorLeft || this.hazard) && blink;
    this.indR.visible = (this.indicatorRight || this.hazard) && blink;
  }
}
