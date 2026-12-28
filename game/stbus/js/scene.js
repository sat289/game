import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';

export class WorldScene {
  constructor(qualityProfile) {
    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0x7cc8f8);
    this.scene.fog = new THREE.FogExp2(0xaad8f5, 0.0022);
    this.loader = new GLTFLoader();
    this.glbCache = new Map();
    this.texLoader = new THREE.TextureLoader();
    this.roadMaterials = [];
    this.streetLights = [];
    this.signalLights = [];
    this.stopBeacons = {};
    this.colliders = []; // Solid AABB colliders for all houses, buildings & shelters
    this.qualityProfile = qualityProfile;
    this._setupLighting();
    this._buildEnvironment();
  }

  addSolidBox(cx, cz, halfW, halfD, label = 'building') {
    this.colliders.push({
      minX: cx - halfW,
      maxX: cx + halfW,
      minZ: cz - halfD,
      maxZ: cz + halfD,
      label,
    });
  }

  _setupLighting() {
    this.hemiLight = new THREE.HemisphereLight(0xf0f9ff, 0x3b5239, 1.05);
    this.scene.add(this.hemiLight);

    this.sunLight = new THREE.DirectionalLight(0xfffbeb, 2.2);
    this.sunLight.position.set(85, 150, 75);
    this.sunLight.castShadow = !!this.qualityProfile.shadows;
    this.sunLight.shadow.mapSize.set(this.qualityProfile.shadowSize, this.qualityProfile.shadowSize);
    this.sunLight.shadow.camera.near = 10;
    this.sunLight.shadow.camera.far = 420;
    const d = 125;
    this.sunLight.shadow.camera.left = -d;
    this.sunLight.shadow.camera.right = d;
    this.sunLight.shadow.camera.top = d;
    this.sunLight.shadow.camera.bottom = -d;
    this.sunLight.shadow.bias = -0.0005;
    this.scene.add(this.sunLight);
  }

  _buildEnvironment() {
    const grassTex = this.texLoader.load('assets/textures/grass_terrain.png');
    grassTex.wrapS = grassTex.wrapT = THREE.RepeatWrapping;
    grassTex.repeat.set(56, 72);
    const ground = new THREE.Mesh(
      new THREE.PlaneGeometry(720, 900),
      new THREE.MeshStandardMaterial({ map: grassTex, roughness: 0.92 })
    );
    ground.rotation.x = -Math.PI / 2;
    ground.position.set(0, 0, 100);
    ground.receiveShadow = true;
    this.scene.add(ground);

    // Distant Hills
    const hillMat = new THREE.MeshStandardMaterial({ color: 0x3b635e, roughness: 0.95, flatShading: true });
    const hillGeo = new THREE.ConeGeometry(58, 44, 6);
    const hillInst = new THREE.InstancedMesh(hillGeo, hillMat, 24);
    const dummy = new THREE.Object3D();
    for (let i = 0; i < 24; i++) {
      const ang = (i / 24) * Math.PI * 2;
      const rad = 295 + (i % 3) * 35;
      dummy.position.set(Math.cos(ang) * rad, 19, 100 + Math.sin(ang) * rad);
      dummy.scale.set(1.25 + (i % 3) * 0.4, 0.85 + (i % 4) * 0.35, 1.25);
      dummy.rotation.y = ang;
      dummy.updateMatrix();
      hillInst.setMatrixAt(i, dummy.matrix);
    }
    this.scene.add(hillInst);

    // Concrete Sidewalks on BOTH sides of main road (x = ±11.2)
    const walkMat = new THREE.MeshStandardMaterial({ color: 0x94a3b8, roughness: 0.88 });
    for (const sx of [-11.2, 11.2]) {
      const sw = new THREE.Mesh(new THREE.BoxGeometry(3.8, 0.14, 630), walkMat);
      sw.position.set(sx, 0.07, 100);
      sw.receiveShadow = true;
      this.scene.add(sw);
    }

    // Main 4-lane Indian Highway Asphalt (x in [-9.25, +9.25], completely clear of houses!)
    const roadTex = this.texLoader.load('assets/textures/road_asphalt.png');
    roadTex.wrapS = roadTex.wrapT = THREE.RepeatWrapping;
    roadTex.repeat.set(1, 38);
    const roadMat = new THREE.MeshStandardMaterial({ map: roadTex, roughness: 0.74 });
    this.roadMaterials.push(roadMat);

    const mainRoad = new THREE.Mesh(new THREE.PlaneGeometry(18.5, 630), roadMat);
    mainRoad.rotation.x = -Math.PI / 2;
    mainRoad.position.set(0, 0.03, 100);
    mainRoad.receiveShadow = true;
    this.scene.add(mainRoad);

    // 3 Proper 4-Way Cross-Streets at Intersection Centers (z = 0, 120, 240)
    for (const cz of [0, 120, 240]) {
      const crossTex = roadTex.clone();
      crossTex.needsUpdate = true;
      crossTex.repeat.set(1, 18);
      const crossMat = new THREE.MeshStandardMaterial({ map: crossTex, roughness: 0.74 });
      this.roadMaterials.push(crossMat);
      const crossRoad = new THREE.Mesh(new THREE.PlaneGeometry(14.5, 280), crossMat);
      crossRoad.rotation.x = -Math.PI / 2;
      crossRoad.rotation.z = Math.PI / 2;
      crossRoad.position.set(0, 0.035, cz);
      crossRoad.receiveShadow = true;
      this.scene.add(crossRoad);

      // Intersection center box & zebra crossings
      const centerPad = new THREE.Mesh(
        new THREE.PlaneGeometry(19, 15),
        new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.76 })
      );
      centerPad.rotation.x = -Math.PI / 2;
      centerPad.position.set(0, 0.04, cz);
      this.scene.add(centerPad);
    }

    // Zebra crossings right before each intersection center
    const zebraTex = this.texLoader.load('assets/textures/zebra_crossing.png');
    for (const z of [-10, 110, 230]) {
      const zm = new THREE.Mesh(new THREE.PlaneGeometry(18, 4.2), new THREE.MeshStandardMaterial({ map: zebraTex, roughness: 0.75 }));
      zm.rotation.x = -Math.PI / 2;
      zm.position.set(0, 0.045, z);
      this.scene.add(zm);
    }

    // Airport Runway far right
    const runway = new THREE.Mesh(new THREE.PlaneGeometry(24, 155), new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.72 }));
    runway.rotation.x = -Math.PI / 2;
    runway.position.set(72, 0.04, 355);
    this.scene.add(runway);

    // Colorful Indian Roadside Houses (STRICTLY outside road at |x| >= 24, SOLID colliders!)
    const houseColors = [0xfef3c7, 0xe0f2fe, 0xfce7f3, 0xdcfce7, 0xffedd5, 0xe2e8f0];
    const roofMat = new THREE.MeshStandardMaterial({ color: 0x475569, roughness: 0.8 });
    const winMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.25, metalness: 0.6 });

    const houseSpots = [
      [-26, -130], [27, -125], [-27, -55], [27, -30],
      [-27, 45], [27, 82], [-27, 165], [27, 198],
      [-27, 290], [27, 305]
    ];
    houseSpots.forEach(([hx, hz], i) => {
      const w = 10 + (i % 3) * 2;
      const h = 6.5 + (i % 3) * 2.5;
      const d = 11 + (i % 2) * 3;
      const g = new THREE.Group();
      const body = new THREE.Mesh(
        new THREE.BoxGeometry(w, h, d),
        new THREE.MeshStandardMaterial({ color: houseColors[i % houseColors.length], roughness: 0.75 })
      );
      body.position.y = h / 2;
      body.castShadow = this.qualityProfile.shadows;
      body.receiveShadow = true;
      g.add(body);

      const roof = new THREE.Mesh(new THREE.BoxGeometry(w + 0.8, 0.6, d + 0.8), roofMat);
      roof.position.y = h + 0.3;
      g.add(roof);

      // Front windows facing the road
      const faceX = hx < 0 ? w / 2 + 0.05 : -w / 2 - 0.05;
      for (const wz of [-d * 0.25, d * 0.25]) {
        const win = new THREE.Mesh(new THREE.BoxGeometry(0.12, 1.5, 2.2), winMat);
        win.position.set(faceX, h * 0.55, wz);
        g.add(win);
      }

      g.position.set(hx, 0, hz);
      this.scene.add(g);
      this.addSolidBox(hx, hz, w / 2 + 0.4, d / 2 + 0.4, 'house');
    });

    // Instanced Roadside Trees (outside |x| >= 20, clear of intersections and bus stands)
    const trunkGeo = new THREE.CylinderGeometry(0.26, 0.38, 5.8, 7);
    const trunkMat = new THREE.MeshStandardMaterial({ color: 0x5c3d24, roughness: 0.9 });
    const crownGeo = new THREE.DodecahedronGeometry(2.6, 0);
    const crownMat = new THREE.MeshStandardMaterial({ color: 0x1f7a34, roughness: 0.82, flatShading: true });
    const treePositions = [];
    for (let z = -185; z <= 355; z += 28) {
      if (Math.abs(z) < 18 || Math.abs(z - 120) < 18 || Math.abs(z - 240) < 18) continue;
      treePositions.push([-20, z]);
      treePositions.push([20, z + 12]);
    }
    const trunks = new THREE.InstancedMesh(trunkGeo, trunkMat, treePositions.length);
    const crowns = new THREE.InstancedMesh(crownGeo, crownMat, treePositions.length);
    treePositions.forEach(([tx, tz], idx) => {
      dummy.position.set(tx, 2.9, tz);
      dummy.scale.set(1, 1, 1);
      dummy.rotation.set(0, idx, 0);
      dummy.updateMatrix();
      trunks.setMatrixAt(idx, dummy.matrix);
      dummy.position.set(tx, 6.8, tz);
      dummy.scale.set(1.0 + (idx % 3) * 0.14, 0.95, 1.0 + (idx % 2) * 0.14);
      dummy.updateMatrix();
      crowns.setMatrixAt(idx, dummy.matrix);
    });
    this.scene.add(trunks, crowns);
  }

  _createBusStandShelter(x, z, facingLeft = true, name = 'BUS STAND') {
    const g = new THREE.Group();
    const steelMat = new THREE.MeshStandardMaterial({ color: 0x0f293a, metalness: 0.55, roughness: 0.35 });
    const roofMat = new THREE.MeshStandardMaterial({ color: 0x07222d, roughness: 0.4, metalness: 0.3 });
    const cyanMat = new THREE.MeshBasicMaterial({ color: 0x32ffdc });
    const benchMat = new THREE.MeshStandardMaterial({ color: 0xf59e0b, roughness: 0.6 });

    // Raised platform
    const plat = new THREE.Mesh(new THREE.BoxGeometry(3.8, 0.22, 11.5), new THREE.MeshStandardMaterial({ color: 0xcbd5e1, roughness: 0.85 }));
    plat.position.y = 0.11;
    plat.receiveShadow = true;
    g.add(plat);

    // Roof canopy
    const roof = new THREE.Mesh(new THREE.BoxGeometry(4.2, 0.25, 11.8), roofMat);
    roof.position.y = 3.6;
    roof.castShadow = this.qualityProfile.shadows;
    g.add(roof);

    // Glowing cyan trim bar along roof edge
    const trim = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.28, 11.8), cyanMat);
    trim.position.set(facingLeft ? -2.05 : 2.05, 3.6, 0);
    g.add(trim);

    // Back wall + 4 pillars
    const backX = facingLeft ? 1.65 : -1.65;
    const backWall = new THREE.Mesh(new THREE.BoxGeometry(0.18, 3.3, 10.6), new THREE.MeshStandardMaterial({ color: 0x1e3a4c, roughness: 0.5 }));
    backWall.position.set(backX, 1.8, 0);
    g.add(backWall);

    for (const pz of [-5.0, 5.0]) {
      for (const px of [-1.6, 1.6]) {
        const p = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.1, 3.5, 8), steelMat);
        p.position.set(px, 1.8, pz);
        g.add(p);
      }
    }

    // Waiting bench
    const bench = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.45, 7.5), benchMat);
    bench.position.set(facingLeft ? 0.9 : -0.9, 0.45, 0);
    g.add(bench);

    // Canvas Signboard ("BUS STAND")
    const canvas = document.createElement('canvas');
    canvas.width = 512; canvas.height = 96;
    const ctx = canvas.getContext('2d');
    ctx.fillStyle = '#07222D'; ctx.fillRect(0, 0, 512, 96);
    ctx.strokeStyle = '#32FFDC'; ctx.lineWidth = 6; ctx.strokeRect(4, 4, 504, 88);
    ctx.fillStyle = '#32FFDC'; ctx.font = 'bold 34px sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText(name.toUpperCase().slice(0, 24), 256, 48);
    const signTex = new THREE.CanvasTexture(canvas);
    const sign = new THREE.Mesh(new THREE.PlaneGeometry(6.8, 1.15), new THREE.MeshBasicMaterial({ map: signTex }));
    sign.position.set(facingLeft ? -2.12 : 2.12, 4.3, 0);
    sign.rotation.y = facingLeft ? -Math.PI / 2 : Math.PI / 2;
    g.add(sign);

    g.position.set(x, 0, z);
    this.scene.add(g);
    this.addSolidBox(x, z, 2.0, 5.8, 'bus_stand_shelter');
  }

  _createCenterSignalGantry(z) {
    const g = new THREE.Group();
    const poleMat = new THREE.MeshStandardMaterial({ color: 0x334155, metalness: 0.6, roughness: 0.35 });

    // Left & right support pillars outside the asphalt (x = ±10.5)
    for (const px of [-10.5, 10.5]) {
      const post = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.28, 7.0, 8), poleMat);
      post.position.set(px, 3.5, 0);
      g.add(post);
      this.addSolidBox(px, z, 0.45, 0.45, 'signal_pole');
    }
    // Overhead beam spanning the center of the intersection
    const beam = new THREE.Mesh(new THREE.BoxGeometry(21.6, 0.35, 0.35), poleMat);
    beam.position.set(0, 6.8, 0);
    g.add(beam);

    // Center signal box directly over x = 0 (center of intersection!)
    const box = new THREE.Mesh(new THREE.BoxGeometry(2.6, 1.0, 0.6), new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.4 }));
    box.position.set(0, 6.2, 0);
    g.add(box);

    // Glowing signal lamp (changes Green / Yellow / Red)
    const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.42, 12, 12), new THREE.MeshBasicMaterial({ color: 0x22c55e }));
    bulb.position.set(0, 6.2, -0.35);
    g.add(bulb);

    g.position.set(0, 0, z);
    this.scene.add(g);
    this.signalLights.push({ z, bulb });
  }

  async _placeGlb(path, x, y, z, rotY = 0, scale = 1, colliderHalf = null) {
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
      if (colliderHalf) {
        this.addSolidBox(x, z, colliderHalf[0], colliderHalf[1], path);
      }
      return obj;
    } catch (_) {
      return null;
    }
  }

  async populateWorld(stops) {
    // All landmark GLBs strictly OUTSIDE the road (|x| >= 25) with solid collision boxes!
    const placements = [
      ['models/bus_stands/city_bus_terminal.glb', -28, 0, -165, Math.PI / 2, 1, [8, 12]],
      ['models/buildings/shop.glb', -25, 0, -90, Math.PI / 2, 1, [6, 7]],
      ['models/buildings/hospital.glb', 28, 0, -50, -Math.PI / 2, 1, [8, 10]],
      ['models/buildings/apartment.glb', -28, 0, -25, Math.PI / 2, 1, [7, 8]],
      ['models/fuel_stations/fuel_station.glb', 28, 0, 70, -Math.PI / 2, 1, [8, 9]],
      ['models/buildings/police_station.glb', -28, 0, 100, Math.PI / 2, 1, [7, 8]],
      ['models/buildings/apartment.glb', -28, 0, 210, Math.PI / 2, 1.05, [7, 8]],
      ['models/airport/airport_terminal.glb', 34, 0, 350, -Math.PI / 2, 1, [10, 14]],
      ['models/airport/airplane.glb', 72, 0, 355, 0.25, 1, [12, 14]],
    ];
    await Promise.all(placements.map(p => this._placeGlb(...p)));

    // Traffic Signals in INTERSECTION CENTERS ONLY (z = 0, 120, 240)
    for (const z of [0, 120, 240]) {
      this._createCenterSignalGantry(z);
    }

    // Roadside Bus Stands on EVERY roadside stop + opposite-side shelters
    const bayMatBase = new THREE.MeshBasicMaterial({ color: 0x32ffdc, transparent: true, opacity: 0.35, side: THREE.DoubleSide });
    for (const s of stops) {
      // Right-side active bus stand shelter right next to the stopping bay
      this._createBusStandShelter(12.6, s.z, true, s.name);
      // Opposite left-side shelter for realistic Indian roadside symmetry
      this._createBusStandShelter(-12.6, s.z, false, 'BUS STAND');

      // Glowing painted roadside stopping bay right on the right lane shoulder (x = 6.5)
      const bay = new THREE.Mesh(new THREE.PlaneGeometry(4.4, 13.5), bayMatBase.clone());
      bay.rotation.x = -Math.PI / 2;
      bay.position.set(s.x, 0.06, s.z);
      this.scene.add(bay);

      // Bay outline border
      const border = new THREE.LineLoop(
        new THREE.BufferGeometry().setFromPoints([
          new THREE.Vector3(-2.2, 0.08, -6.75),
          new THREE.Vector3(2.2, 0.08, -6.75),
          new THREE.Vector3(2.2, 0.08, 6.75),
          new THREE.Vector3(-2.2, 0.08, 6.75),
        ]),
        new THREE.LineBasicMaterial({ color: 0x32ffdc })
      );
      border.position.set(s.x, 0, s.z);
      this.scene.add(border);
      this.stopBeacons[s.id] = bay;
    }
  }
}
