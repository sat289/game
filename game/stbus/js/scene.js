import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';

export class WorldScene {
  constructor(qualityProfile) {
    this.scene = new THREE.Scene();
    this.loader = new GLTFLoader();
    this.glbCache = new Map();
    this.texLoader = new THREE.TextureLoader();
    this.roadMaterials = [];
    this.streetLights = [];
    this.signalLights = [];
    this.stopBeacons = {};
    this.qualityProfile = qualityProfile;
    this._setupLighting();
    this._buildEnvironment();
  }

  _setupLighting() {
    this.hemiLight = new THREE.HemisphereLight(0xe0f2fe, 0x3b4d3b, 0.95);
    this.scene.add(this.hemiLight);

    this.sunLight = new THREE.DirectionalLight(0xfff9ec, 2.05);
    this.sunLight.position.set(85, 145, 70);
    this.sunLight.castShadow = !!this.qualityProfile.shadows;
    this.sunLight.shadow.mapSize.set(this.qualityProfile.shadowSize, this.qualityProfile.shadowSize);
    this.sunLight.shadow.camera.near = 10;
    this.sunLight.shadow.camera.far = 420;
    const d = 120;
    this.sunLight.shadow.camera.left = -d;
    this.sunLight.shadow.camera.right = d;
    this.sunLight.shadow.camera.top = d;
    this.sunLight.shadow.camera.bottom = -d;
    this.sunLight.shadow.bias = -0.0005;
    this.scene.add(this.sunLight);
  }

  _buildEnvironment() {
    // Terrain ground
    const grassTex = this.texLoader.load('assets/textures/grass_terrain.png');
    grassTex.wrapS = grassTex.wrapT = THREE.RepeatWrapping;
    grassTex.repeat.set(52, 68);
    const ground = new THREE.Mesh(
      new THREE.PlaneGeometry(680, 860),
      new THREE.MeshStandardMaterial({ map: grassTex, roughness: 0.94 })
    );
    ground.rotation.x = -Math.PI / 2;
    ground.position.set(0, 0, 100);
    ground.receiveShadow = true;
    this.scene.add(ground);

    // Distant Mountain/Hill Horizon Silhouette Ring (gives realistic depth)
    const hillMat = new THREE.MeshStandardMaterial({ color: 0x3b5c58, roughness: 0.95, flatShading: true });
    const hillGeo = new THREE.ConeGeometry(55, 42, 6);
    const hillInst = new THREE.InstancedMesh(hillGeo, hillMat, 24);
    const dummy = new THREE.Object3D();
    for (let i = 0; i < 24; i++) {
      const ang = (i / 24) * Math.PI * 2;
      const rad = 285 + (i % 3) * 35;
      dummy.position.set(Math.cos(ang) * rad, 18, 100 + Math.sin(ang) * rad);
      dummy.scale.set(1.2 + (i % 3) * 0.4, 0.8 + (i % 4) * 0.35, 1.2);
      dummy.rotation.y = ang;
      dummy.updateMatrix();
      hillInst.setMatrixAt(i, dummy.matrix);
    }
    this.scene.add(hillInst);

    // Gravel Road Shoulders along Main Highway
    const shoulderMat = new THREE.MeshStandardMaterial({ color: 0x6b675e, roughness: 0.95 });
    const shoulder = new THREE.Mesh(new THREE.PlaneGeometry(25, 630), shoulderMat);
    shoulder.rotation.x = -Math.PI / 2;
    shoulder.position.set(0, 0.015, 100);
    shoulder.receiveShadow = true;
    this.scene.add(shoulder);

    // Main 4-lane Indian National Highway Asphalt
    const roadTex = this.texLoader.load('assets/textures/road_asphalt.png');
    roadTex.wrapS = roadTex.wrapT = THREE.RepeatWrapping;
    roadTex.repeat.set(1, 38);
    const roadMat = new THREE.MeshStandardMaterial({ map: roadTex, roughness: 0.78 });
    this.roadMaterials.push(roadMat);

    const mainRoad = new THREE.Mesh(new THREE.PlaneGeometry(18.5, 625), roadMat);
    mainRoad.rotation.x = -Math.PI / 2;
    mainRoad.position.set(0, 0.03, 100);
    mainRoad.receiveShadow = true;
    this.scene.add(mainRoad);

    // Concrete Raised Center Dividers (InstancedMesh for ultra-low draw calls!)
    const divGeo = new THREE.BoxGeometry(0.45, 0.42, 6.0);
    const divMat = new THREE.MeshStandardMaterial({ color: 0xdbe2ea, roughness: 0.75 });
    const divZs = [];
    for (let z = -190; z <= 370; z += 12) {
      if (Math.abs(z) < 16 || Math.abs(z - 120) < 18 || Math.abs(z - 230) < 16) continue;
      divZs.push(z);
    }
    const divInst = new THREE.InstancedMesh(divGeo, divMat, divZs.length);
    divZs.forEach((z, idx) => {
      dummy.position.set(0, 0.22, z);
      dummy.scale.set(1, 1, 1);
      dummy.rotation.set(0, 0, 0);
      dummy.updateMatrix();
      divInst.setMatrixAt(idx, dummy.matrix);
    });
    this.scene.add(divInst);

    // Cross Highway (Village <-> University Campus at Z=120)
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

    // Scenic Highway Flyover Overpass Archway at Z=285
    const bridgeMat = new THREE.MeshStandardMaterial({ color: 0xcbd5e1, roughness: 0.7 });
    const deck = new THREE.Mesh(new THREE.BoxGeometry(34, 1.4, 9), bridgeMat);
    deck.position.set(0, 7.6, 285);
    const pL = new THREE.Mesh(new THREE.BoxGeometry(2.2, 7.6, 8), bridgeMat); pL.position.set(-14, 3.8, 285);
    const pR = new THREE.Mesh(new THREE.BoxGeometry(2.2, 7.6, 8), bridgeMat); pR.position.set(14, 3.8, 285);
    this.scene.add(deck, pL, pR);

    // Zebra Crossings
    const zebraTex = this.texLoader.load('assets/textures/zebra_crossing.png');
    for (const z of [-12, 108, 226]) {
      const zm = new THREE.Mesh(new THREE.PlaneGeometry(18, 4.5), new THREE.MeshStandardMaterial({ map: zebraTex, roughness: 0.75 }));
      zm.rotation.x = -Math.PI / 2;
      zm.position.set(0, 0.045, z);
      this.scene.add(zm);
    }

    // Airport Runway
    const runway = new THREE.Mesh(new THREE.PlaneGeometry(24, 155), new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.72 }));
    runway.rotation.x = -Math.PI / 2;
    runway.position.set(66, 0.04, 360);
    this.scene.add(runway);

    // Instanced Roadside Trees (kept cleanly outside |x| >= 22 so they NEVER block chase camera!)
    const trunkGeo = new THREE.CylinderGeometry(0.28, 0.40, 6.2, 7);
    const trunkMat = new THREE.MeshStandardMaterial({ color: 0x5c3d24, roughness: 0.9 });
    const crownGeo = new THREE.DodecahedronGeometry(2.8, 0);
    const crownMat = new THREE.MeshStandardMaterial({ color: 0x1f6b2e, roughness: 0.85, flatShading: true });
    const treePositions = [];
    for (let z = -185; z <= 355; z += 26) {
      if (Math.abs(z - 120) < 22) continue;
      treePositions.push([-22 - (Math.abs(z) % 5), z]);
      treePositions.push([23 + (Math.abs(z) % 4), z + 10]);
    }
    const trunks = new THREE.InstancedMesh(trunkGeo, trunkMat, treePositions.length);
    const crowns = new THREE.InstancedMesh(crownGeo, crownMat, treePositions.length);
    treePositions.forEach(([tx, tz], idx) => {
      dummy.position.set(tx, 3.1, tz);
      dummy.scale.set(1, 1, 1);
      dummy.rotation.set(0, idx, 0);
      dummy.updateMatrix();
      trunks.setMatrixAt(idx, dummy.matrix);
      dummy.position.set(tx, 7.2, tz);
      dummy.scale.set(1.0 + (idx % 3) * 0.15, 0.95, 1.0 + (idx % 2) * 0.15);
      dummy.updateMatrix();
      crowns.setMatrixAt(idx, dummy.matrix);
    });
    this.scene.add(trunks, crowns);

    // Instanced Streetlight Poles (zero draw-call bloat)
    const poleGeo = new THREE.CylinderGeometry(0.12, 0.16, 7.5, 6);
    const poleMat = new THREE.MeshStandardMaterial({ color: 0x64748b, metalness: 0.5, roughness: 0.4 });
    const poleZs = [];
    for (let z = -170; z <= 350; z += 42) {
      if (Math.abs(z - 120) < 20) continue;
      poleZs.push(z);
    }
    const poles = new THREE.InstancedMesh(poleGeo, poleMat, poleZs.length);
    poleZs.forEach((z, idx) => {
      dummy.position.set(-12.2, 3.75, z);
      dummy.scale.set(1, 1, 1);
      dummy.rotation.set(0, 0, 0);
      dummy.updateMatrix();
      poles.setMatrixAt(idx, dummy.matrix);
    });
    this.scene.add(poles);
  }

  async _placeGlb(path, x, y, z, rotY = 0, scale = 1) {
    try {
      let base = this.glbCache.get(path);
      if (!base) {
        const gltf = await this.loader.loadAsync(path);
        base = gltf.scene;
        this.glbCache.set(path, base);
      }
      const obj = base.clone(true);
      obj.position.set(x, y, z);
      obj.rotation.y = rotY;
      obj.scale.setScalar(scale);
      obj.traverse(o => { if (o.isMesh) { o.castShadow = this.qualityProfile.shadows; o.receiveShadow = true; } });
      this.scene.add(obj);
      return obj;
    } catch (_) {
      return null;
    }
  }

  async populateWorld(stops) {
    const placements = [
      ['models/bus_stands/city_bus_terminal.glb', -26, 0, -160, Math.PI / 2, 1],
      ['models/buildings/shop.glb', -22, 0, -90, Math.PI / 2, 1],
      ['models/buildings/hospital.glb', 26, 0, -40, -Math.PI / 2, 1],
      ['models/buildings/apartment.glb', -28, 0, -10, Math.PI / 2, 1],
      ['models/fuel_stations/fuel_station.glb', 25, 0, 55, -Math.PI / 2, 1],
      ['models/buildings/police_station.glb', -26, 0, 102, Math.PI / 2, 1],
      ['models/university/university_gate.glb', 120, 0, 120, -Math.PI / 2, 1],
      ['models/bus_stands/village_shelter.glb', -120, 0, 108, 0, 1],
      ['models/buildings/temple.glb', -138, 0, 136, 0.4, 1],
      ['models/buildings/toll_plaza.glb', 0, 0, 190, 0, 1],
      ['models/buildings/apartment.glb', -28, 0, 240, Math.PI / 2, 1.1],
      ['models/airport/airport_terminal.glb', 32, 0, 360, -Math.PI / 2, 1],
      ['models/airport/airplane.glb', 66, 0, 355, 0.25, 1],
      ['models/roads/speed_breaker.glb', 0, 0, -65, 0, 1],
      ['models/roads/speed_breaker.glb', 0, 0, 155, 0, 1],
    ];
    await Promise.all(placements.map(p => this._placeGlb(...p)));

    // Traffic lights at main junctions
    for (const z of [0, 120, 230]) {
      await this._placeGlb('models/roads/traffic_light.glb', -11.2, 0, z, 0, 1);
      const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.48, 10, 10), new THREE.MeshBasicMaterial({ color: 0x22c55e }));
      bulb.position.set(-11.2, 5.8, z);
      this.scene.add(bulb);
      this.signalLights.push({ z, bulb });
    }

    // Stop Pickup/Dropoff Rings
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
      ring.position.set(s.x, 0.1, s.z);
      this.scene.add(ring);
      this.stopBeacons[s.id] = ring;
    }
  }
}
