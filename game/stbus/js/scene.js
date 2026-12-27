import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';

export class WorldScene {
  constructor(qualityProfile) {
    this.scene = new THREE.Scene();
    this.loader = new GLTFLoader();
    this.texLoader = new THREE.TextureLoader();
    this.roadMaterials = [];
    this.streetLights = [];
    this.signalLights = [];
    this.stopBeacons = {};
    this.qualityProfile = qualityProfile;
    this._setupLighting();
    this._buildTerrainAndRoads();
  }

  _setupLighting() {
    this.hemiLight = new THREE.HemisphereLight(0xdbeafe, 0x334155, 0.9);
    this.scene.add(this.hemiLight);

    this.sunLight = new THREE.DirectionalLight(0xfff8e7, 2.0);
    this.sunLight.position.set(80, 140, 60);
    this.sunLight.castShadow = this.qualityProfile.shadows;
    this.sunLight.shadow.mapSize.set(this.qualityProfile.shadowSize, this.qualityProfile.shadowSize);
    this.sunLight.shadow.camera.near = 10;
    this.sunLight.shadow.camera.far = 480;
    const d = 140;
    this.sunLight.shadow.camera.left = -d;
    this.sunLight.shadow.camera.right = d;
    this.sunLight.shadow.camera.top = d;
    this.sunLight.shadow.camera.bottom = -d;
    this.scene.add(this.sunLight);
  }

  _buildTerrainAndRoads() {
    // Grass terrain
    const grassTex = this.texLoader.load('assets/textures/grass_terrain.png');
    grassTex.wrapS = grassTex.wrapT = THREE.RepeatWrapping;
    grassTex.repeat.set(45, 55);
    const ground = new THREE.Mesh(
      new THREE.PlaneGeometry(540, 720),
      new THREE.MeshStandardMaterial({ map: grassTex, roughness: 0.92 })
    );
    ground.rotation.x = -Math.PI / 2;
    ground.position.set(0, 0, 100);
    ground.receiveShadow = true;
    this.scene.add(ground);

    // Main North-South 4-lane Indian Highway (Z: -210 to 410)
    const roadTex = this.texLoader.load('assets/textures/road_asphalt.png');
    roadTex.wrapS = roadTex.wrapT = THREE.RepeatWrapping;
    roadTex.repeat.set(1, 36);
    const roadMat = new THREE.MeshStandardMaterial({ map: roadTex, roughness: 0.78 });
    this.roadMaterials.push(roadMat);

    const mainRoad = new THREE.Mesh(new THREE.PlaneGeometry(18, 620), roadMat);
    mainRoad.rotation.x = -Math.PI / 2;
    mainRoad.position.set(0, 0.03, 100);
    mainRoad.receiveShadow = true;
    this.scene.add(mainRoad);

    // Cross Road (Village <-> Highway <-> University Campus at Z=120)
    const crossTex = roadTex.clone();
    crossTex.needsUpdate = true;
    crossTex.repeat.set(1, 20);
    const crossMat = new THREE.MeshStandardMaterial({ map: crossTex, roughness: 0.78 });
    this.roadMaterials.push(crossMat);

    const crossRoad = new THREE.Mesh(new THREE.PlaneGeometry(15, 320), crossMat);
    crossRoad.rotation.x = -Math.PI / 2;
    crossRoad.rotation.z = Math.PI / 2;
    crossRoad.position.set(0, 0.035, 120);
    crossRoad.receiveShadow = true;
    this.scene.add(crossRoad);

    // Zebra crossings at Junctions (Z=0 and Z=120)
    const zebraTex = this.texLoader.load('assets/textures/zebra_crossing.png');
    for (const z of [-12, 108, 226]) {
      const zm = new THREE.Mesh(
        new THREE.PlaneGeometry(17.5, 4.5),
        new THREE.MeshStandardMaterial({ map: zebraTex, roughness: 0.75 })
      );
      zm.rotation.x = -Math.PI / 2;
      zm.position.set(0, 0.05, z);
      this.scene.add(zm);
    }

    // Airport Runway beside Airport Terminal
    const runway = new THREE.Mesh(
      new THREE.PlaneGeometry(24, 150),
      new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.7 })
    );
    runway.rotation.x = -Math.PI / 2;
    runway.position.set(66, 0.04, 360);
    this.scene.add(runway);
  }

  async _placeGlb(path, x, y, z, rotY = 0, scale = 1) {
    try {
      const gltf = await this.loader.loadAsync(path);
      const obj = gltf.scene;
      obj.position.set(x, y, z);
      obj.rotation.y = rotY;
      obj.scale.setScalar(scale);
      obj.traverse(o => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
      this.scene.add(obj);
      return obj;
    } catch (_) {
      const fb = new THREE.Mesh(new THREE.BoxGeometry(6, 4, 6), new THREE.MeshStandardMaterial({ color: 0x334155 }));
      fb.position.set(x, y + 2, z);
      this.scene.add(fb);
      return fb;
    }
  }

  async populateWorld(stops) {
    const placements = [
      ['models/bus_stands/city_bus_terminal.glb', -24, 0, -160, Math.PI / 2, 1],
      ['models/buildings/shop.glb', -20, 0, -90, Math.PI / 2, 1],
      ['models/buildings/hospital.glb', 24, 0, -40, -Math.PI / 2, 1],
      ['models/buildings/apartment.glb', -26, 0, -10, Math.PI / 2, 1],
      ['models/fuel_stations/fuel_station.glb', 24, 0, 55, -Math.PI / 2, 1],
      ['models/buildings/police_station.glb', -24, 0, 102, Math.PI / 2, 1],
      ['models/university/university_gate.glb', 120, 0, 120, -Math.PI / 2, 1],
      ['models/bus_stands/village_shelter.glb', -120, 0, 108, 0, 1],
      ['models/buildings/temple.glb', -138, 0, 136, 0.4, 1],
      ['models/buildings/toll_plaza.glb', 0, 0, 190, 0, 1],
      ['models/buildings/apartment.glb', -28, 0, 240, Math.PI / 2, 1.1],
      ['models/airport/airport_terminal.glb', 30, 0, 360, -Math.PI / 2, 1],
      ['models/airport/airplane.glb', 66, 0, 355, 0.25, 1],
      ['models/roads/speed_breaker.glb', 0, 0, -65, 0, 1],
      ['models/roads/speed_breaker.glb', 0, 0, 155, 0, 1],
    ];
    await Promise.all(placements.map(p => this._placeGlb(...p)));

    // Traffic lights at main junctions (Z=0, Z=120, Z=230)
    for (const z of [0, 120, 230]) {
      await this._placeGlb('models/roads/traffic_light.glb', -10.5, 0, z, 0, 1);
      const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.45, 10, 10), new THREE.MeshBasicMaterial({ color: 0x22c55e }));
      bulb.position.set(-10.5, 5.8, z);
      this.scene.add(bulb);
      this.signalLights.push({ z, bulb });
    }

    // Street lights & Palm/Banyan trees along highway
    for (let z = -180; z <= 360; z += 45) {
      if (Math.abs(z - 120) < 20) continue;
      this._placeGlb('models/trees/palm_tree.glb', -16, 0, z + 15, 0, 1);
      this._placeGlb('models/trees/banyan_tree.glb', 18, 0, z + 28, 0, 1);
      const lamp = new THREE.PointLight(0xfef08a, 0, 26);
      lamp.position.set(-10.5, 7.2, z);
      this.scene.add(lamp);
      this.streetLights.push(lamp);
    }

    // Glowing Cyan Pickup/Dropoff Zone Beacons at every Stop
    const ringGeo = new THREE.RingGeometry(3.2, 4.2, 32);
    for (const s of stops) {
      const mat = new THREE.MeshBasicMaterial({
        color: s.type === 'fuel' ? 0xf97316 : s.type === 'airport' ? 0xfacc15 : 0x32ffdc,
        side: THREE.DoubleSide,
        transparent: true,
        opacity: 0.78,
      });
      const ring = new THREE.Mesh(ringGeo, mat);
      ring.rotation.x = -Math.PI / 2;
      ring.position.set(s.x, 0.12, s.z);
      this.scene.add(ring);
      this.stopBeacons[s.id] = ring;
    }
  }
}
