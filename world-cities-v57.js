import * as THREE from "three";

/**
 * 🏙️🛣️🚂 SHERU BHAI CITY — v57 REALISTIC MULTI-CITY EXPANSION ENGINE
 * Lets multiple admins (e.g., Kakinada + Vizag) build linked realistic cities
 * with mountain tunnels, ghat roads, rivers, railway stations, and auto-linked express trains!
 */
export const v57MultiCityMethods = {
  getCityZoneCoords(locationKey, ringRadius = 90) {
    const r = ringRadius || this.ringRadius || 90;
    const dist = r + 178;
    switch (locationKey) {
      case "north_mountain":
        return { x: 0, z: -dist, dirX: 0, dirZ: -1, label: "Behind North Mountains (River Valley)" };
      case "east_rail":
        return { x: dist + 20, z: -28, dirX: 1, dirZ: 0, label: "Across East Railway Corridor" };
      case "south_coast":
        return { x: 0, z: dist + 10, dirX: 0, dirZ: 1, label: "South Coastal Riverfront" };
      case "west_hills":
        return { x: -(dist + 28), z: -90, dirX: -1, dirZ: 0, label: "West Araku Foothills" };
      default:
        return { x: 0, z: -dist, dirX: 0, dirZ: -1, label: "Behind North Mountains" };
    }
  },

  setLinkedCities(citiesMap) {
    this.linkedCitiesData = citiesMap || {};
    this._rebuildLinkedCities();
  },

  _rebuildLinkedCities() {
    if (this.linkedCitiesGroup) {
      this.scene.remove(this.linkedCitiesGroup);
      this.linkedCitiesGroup = null;
    }
    this.linkedCityCenters = new Map();
    this.linkedCityTrains = [];

    // Clear old linked-city hitboxes
    this.plotHitboxes = this.plotHitboxes.filter(
      (h) => !String(h.userData.plotId || "").startsWith("CITY:")
    );

    const entries = Object.entries(this.linkedCitiesData || {}).filter(([, c]) => c && c.name);
    if (entries.length === 0) return;

    const root = new THREE.Group();
    const r = this.ringRadius || 90;

    entries.forEach(([cityId, cfg]) => {
      const loc = this.getCityZoneCoords(cfg.location || "north_mountain", r);
      const cx = loc.x;
      const cz = loc.z;
      this.linkedCityCenters.set(cityId, { x: cx, z: cz, name: cfg.name, cfg });

      const cg = new THREE.Group();
      cg.position.set(cx, 0, cz);

      // 1. REALISTIC FLAT VALLEY BASE & GREEN LANDSCAPE
      const W = 86;
      const D = 76;
      const valley = new THREE.Mesh(this._boxGeo(W, 0.45, D), this.mat.grass);
      valley.position.y = 0.22;
      cg.add(valley);

      // 2. REALISTIC ASPHALT ROAD GRID (Main Boulevard + Cross Streets + White Lane Dashes + Sidewalks!)
      const mainRoad = new THREE.Mesh(this._boxGeo(9.6, 0.14, D - 4), this.mat.highway);
      mainRoad.position.set(0, 0.48, 0);
      cg.add(mainRoad);

      const crossZ = [-22, 0, 22];
      crossZ.forEach((rz) => {
        const cr = new THREE.Mesh(this._boxGeo(W - 8, 0.14, 7.6), this.mat.road);
        cr.position.set(0, 0.48, rz);
        cg.add(cr);
        // White center lane dashes
        for (let dx = -34; dx <= 34; dx += 6) {
          if (Math.abs(dx) < 6) continue;
          const dash = new THREE.Mesh(this._boxGeo(2.6, 0.04, 0.22), this.mat.stripe);
          dash.position.set(dx, 0.56, rz);
          cg.add(dash);
        }
      });

      // Main Boulevard Center Dashes + Warm Streetlights
      for (let dz = -32; dz <= 32; dz += 6) {
        if (crossZ.some((rz) => Math.abs(dz - rz) < 4.5)) continue;
        const dash = new THREE.Mesh(this._boxGeo(0.24, 0.04, 2.8), this.mat.stripe);
        dash.position.set(0, 0.56, dz);
        cg.add(dash);
      }
      if (cfg.streetlights !== false) {
        [-5.6, 5.6].forEach((lx) => {
          for (let dz = -28; dz <= 28; dz += 14) {
            const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.14, 4.6, 6), this.mat.stoneDark);
            pole.position.set(lx, 2.6, dz);
            const lamp = new THREE.Mesh(
              new THREE.SphereGeometry(0.26, 8, 8),
              new THREE.MeshBasicMaterial({ color: 0xfef08a })
            );
            lamp.position.set(lx, 5.0, dz);
            cg.add(pole, lamp);
          }
        });
      }

      // 3. REALISTIC OPEN PLOT PADS (Ready for Follower Houses — Cleanly Numbered!)
      const maxPlots = Math.min(30, Math.max(8, Number(cfg.maxHouses) || 24));
      let placed = 0;
      const plotXs = [-32, -20, -11, 11, 20, 32];
      const plotZs = [-30, -12, 12, 30];
      for (const pz of plotZs) {
        for (const px of plotXs) {
          if (placed >= maxPlots) break;
          const pad = new THREE.Mesh(this._boxGeo(7.6, 0.14, 7.6), this.mat.concrete);
          pad.position.set(px, 0.5, pz);
          cg.add(pad);
          placed++;
        }
      }

      // 4. GRAND CITY WELCOME ARCH + GLOWING NAMEBOARD (e.g., KAKINADA / VIZAG!)
      const archZ = loc.dirZ < 0 ? D / 2 - 2 : -(D / 2 - 2);
      [-5.8, 5.8].forEach((ax) => {
        const pillar = new THREE.Mesh(this._boxGeo(1.1, 7.8, 1.1), this.mat.marble);
        pillar.position.set(ax, 4.2, archZ);
        cg.add(pillar);
      });
      const archTop = new THREE.Mesh(this._boxGeo(13.2, 1.4, 1.2), this.mat.mansionBlackMarble);
      archTop.position.set(0, 8.2, archZ);
      const archTrim = new THREE.Mesh(this._boxGeo(13.4, 0.24, 1.3), this.mat.mansionGoldTrim);
      archTrim.position.set(0, 9.0, archZ);
      cg.add(archTop, archTrim);

      const citySign = this._createNameSign(
        `🏙️ ${String(cfg.name).toUpperCase()}`,
        `${cfg.subtitle || "CONNECTED 3D CITY"} • MAX ${maxPlots} HOUSES`,
        true
      );
      citySign.position.set(0, 12.8, archZ);
      cg.add(citySign);

      // 5. OPTIONAL SCENIC RIVER ALONGSIDE CITY
      if (cfg.hasRiver !== false) {
        const river = new THREE.Mesh(
          this._boxGeo(W + 34, 0.16, 13.5),
          new THREE.MeshLambertMaterial({ color: 0x0284c7 })
        );
        river.position.set(0, 0.34, -(D / 2 + 8));
        const bank = new THREE.Mesh(this._boxGeo(W + 34, 0.26, 2.2), this.mat.sidewalk);
        bank.position.set(0, 0.42, -(D / 2 + 0.8));
        cg.add(river, bank);
      }

      // 6. REALISTIC CONNECTING ROAD FROM MAIN CITY (Over-Mountain / Under-Mountain Tunnel / Highway Bridge!)
      const routeType = cfg.roadRoute || "under_mountain";
      const startX = loc.dirX * (r + 12);
      const startZ = loc.dirZ * (r + 12);
      const endX = cx - loc.dirX * (W / 2 - 2);
      const endZ = cz - loc.dirZ * (D / 2 - 2);
      const dx = endX - startX;
      const dz = endZ - startZ;
      const connLen = Math.max(12, Math.hypot(dx, dz));
      const midX = (startX + endX) / 2;
      const midZ = (startZ + endZ) / 2;
      const angle = Math.atan2(dx, dz);

      const connGrp = new THREE.Group();
      connGrp.position.set(midX, 0, midZ);
      connGrp.rotation.y = angle;

      const roadH = routeType === "highway_bridge" ? 4.2 : 0.18;
      const connRoad = new THREE.Mesh(this._boxGeo(8.8, 0.3, connLen), this.mat.highway);
      connRoad.position.y = roadH;
      connGrp.add(connRoad);

      // Guardrails along connecting highway
      [-4.6, 4.6].forEach((gx) => {
        const rail = new THREE.Mesh(this._boxGeo(0.24, 0.85, connLen), this.mat.wallWhite);
        rail.position.set(gx, roadH + 0.45, 0);
        connGrp.add(rail);
      });

      if (routeType === "under_mountain") {
        // Realistic Mountain Mass + Twin-Bore Stone Tunnel Portals!
        const mtn = new THREE.Mesh(
          new THREE.ConeGeometry(24, 34, 7),
          new THREE.MeshLambertMaterial({ color: 0x3f6212 })
        );
        mtn.position.set(0, 15.5, 0);
        const tunnelShell = new THREE.Mesh(this._boxGeo(10.8, 6.2, 26.0), this.mat.stoneDark);
        tunnelShell.position.set(0, 3.1, 0);
        const tunnelInner = new THREE.Mesh(this._boxGeo(8.6, 4.8, 26.6), this.mat.cinemaObsidian);
        tunnelInner.position.set(0, 2.5, 0);
        const portalRing1 = new THREE.Mesh(this._boxGeo(10.4, 0.6, 0.8), this.mat.mansionGoldTrim);
        portalRing1.position.set(0, 5.6, 13.0);
        const portalRing2 = portalRing1.clone();
        portalRing2.position.z = -13.0;
        connGrp.add(mtn, tunnelShell, tunnelInner, portalRing1, portalRing2);
      } else if (routeType === "over_mountain") {
        // Scenic Ghat Hill Pass with Roadside Lamps
        const hillL = new THREE.Mesh(new THREE.ConeGeometry(16, 22, 6), new THREE.MeshLambertMaterial({ color: 0x4d7c0f }));
        hillL.position.set(-16, 10, 0);
        const hillR = new THREE.Mesh(new THREE.ConeGeometry(14, 19, 6), new THREE.MeshLambertMaterial({ color: 0x365314 }));
        hillR.position.set(16, 8.5, 4);
        connGrp.add(hillL, hillR);
      } else if (routeType === "highway_bridge") {
        // Elevated Bridge Pillars
        for (let bz = -connLen * 0.4; bz <= connLen * 0.4; bz += 16) {
          const pier = new THREE.Mesh(this._boxGeo(2.4, roadH, 2.4), this.mat.concrete);
          pier.position.set(0, roadH / 2, bz);
          connGrp.add(pier);
        }
      }
      root.add(connGrp);

      // 7. OPTIONAL RAILWAY STATION + AUTO-LINKED EXPRESS TRAIN FROM MAIN MAP!
      if (cfg.hasStation) {
        const stX = W / 2 - 10;
        const stZ = 0;
        const plat = new THREE.Mesh(this._boxGeo(6.4, 1.1, 24.0), this.mat.concrete);
        plat.position.set(stX, 0.9, stZ);
        const roof = new THREE.Mesh(this._boxGeo(7.0, 0.35, 22.0), this.mat.mobileBlue);
        roof.position.set(stX, 5.2, stZ);
        [-9, 0, 9].forEach((pz) => {
          const p = new THREE.Mesh(this._boxGeo(0.32, 4.2, 0.32), this.mat.wallWhite);
          p.position.set(stX, 3.1, pz);
          cg.add(p);
        });
        const stBoard = this._createNameSign(`🚂 ${String(cfg.name).toUpperCase()} JN.`, "RAILWAY STATION", false);
        stBoard.position.set(stX, 7.6, stZ);
        stBoard.scale.setScalar(0.75);
        cg.add(plat, roof, stBoard);

        if (cfg.autoLinkTrain) {
          // Lay Dual-Rail Spur from Main City Outer Railway Loop -> This City Station!
          const railStartX = startX + (loc.dirZ !== 0 ? 12 : 0);
          const railStartZ = startZ + (loc.dirX !== 0 ? 12 : 0);
          const railEndX = cx + stX - 4.2;
          const railEndZ = cz + stZ;
          const rdx = railEndX - railStartX;
          const rdz = railEndZ - railStartZ;
          const rLen = Math.max(12, Math.hypot(rdx, rdz));
          const rAng = Math.atan2(rdx, rdz);

          const railGrp = new THREE.Group();
          railGrp.position.set((railStartX + railEndX) / 2, 0.45, (railStartZ + railEndZ) / 2);
          railGrp.rotation.y = rAng;
          const ballast = new THREE.Mesh(this._boxGeo(3.6, 0.2, rLen), this.mat.stoneDark);
          const railL = new THREE.Mesh(this._boxGeo(0.18, 0.28, rLen), this.mat.wallWhite);
          railL.position.x = -0.85;
          const railR = railL.clone();
          railR.position.x = 0.85;
          railGrp.add(ballast, railL, railR);
          root.add(railGrp);

          // Animated Express Train shuttling automatically between Main Map & Linked City!
          const train = new THREE.Group();
          const loco = new THREE.Mesh(this._boxGeo(2.2, 2.4, 7.2), this.mat.oyoRed);
          loco.position.y = 1.45;
          const stripe = new THREE.Mesh(this._boxGeo(2.28, 0.42, 7.25), this.mat.mansionGoldTrim);
          stripe.position.y = 1.45;
          const coach = new THREE.Mesh(this._boxGeo(2.15, 2.25, 6.8), this.mat.mobileBlue);
          coach.position.set(0, 1.38, -7.6);
          train.add(loco, stripe, coach);
          root.add(train);

          this.linkedCityTrains.push({
            mesh: train,
            start: new THREE.Vector3(railStartX, 0.55, railStartZ),
            end: new THREE.Vector3(railEndX, 0.55, railEndZ),
            angle: rAng,
            phase: Math.random() * Math.PI * 2
          });
        }
      }

      // Click Hitbox for City Info Card
      const hit = new THREE.Mesh(new THREE.BoxGeometry(W, 18, D), this.mat.invisibleHitbox);
      hit.position.set(0, 9, 0);
      hit.userData.plotId = `CITY:${cityId}`;
      this.plotHitboxes.push(hit);
      cg.add(hit);

      root.add(cg);
    });

    this.scene.add(root);
    this.linkedCitiesGroup = root;
  },

  _updateLinkedCityTrains(elapsed) {
    if (!Array.isArray(this.linkedCityTrains) || this.linkedCityTrains.length === 0) return;
    for (const tr of this.linkedCityTrains) {
      const wave = 0.5 + 0.5 * Math.sin(elapsed * 0.22 + tr.phase);
      tr.mesh.position.lerpVectors(tr.start, tr.end, wave);
      const forward = Math.cos(elapsed * 0.22 + tr.phase) >= 0;
      tr.mesh.rotation.y = forward ? tr.angle : tr.angle + Math.PI;
    }
  }
};
