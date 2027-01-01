import * as THREE from "three";

/**
 * 👑🚗 SHERU BHAI CITY — v52 MAYOR ELECTIONS & KING-STYLE VIP MAYOR CAR + CONVOY
 * Exclusive to the Elected Mayor (unlocked via Secret Mayor PIN):
 *  - Royal Black & Gold VIP Mayor Car with Spinning 3D Gold Crown + Flashing Red/Blue Sirens
 *  - 2-Car Black Security Convoy trailing automatically behind the Mayor
 *  - Floating 3D Gold Crown when walking as Sheru Bhai
 *  - Live ST Junction Mayor Crest Sign
 */
export const v52MayorMethods = {
  setMayorConfig(cfg) {
    this.mayorConfig = cfg || null;
    this._updateMayorJunctionSign();
    this._syncMayorVipCarVisuals();
  },

  setMayorUnlocked(unlocked, mayorName = "") {
    this.isMayorUnlocked = Boolean(unlocked);
    this.unlockedMayorName = mayorName || (this.mayorConfig && this.mayorConfig.mayorName) || "@mayor";
    this._syncMayorVipCarVisuals();
  },

  _updateMayorJunctionSign() {
    if (this.mayorJunctionSign) {
      this.scene.remove(this.mayorJunctionSign);
      this.mayorJunctionSign = null;
    }
    const name = this.mayorConfig?.mayorName;
    if (!name) return;

    const sign = this._createNameSign(
      `👑 MAYOR ${name}`,
      this.mayorConfig?.announcement || "ELECTED RULER OF SHERU BHAI CITY",
      true
    );
    sign.position.set(0, 31.2, 0);
    this.scene.add(sign);
    this.mayorJunctionSign = sign;
  },

  _buildKingCrownMesh(scale = 1.0) {
    const crown = new THREE.Group();
    const base = new THREE.Mesh(
      new THREE.CylinderGeometry(0.62 * scale, 0.52 * scale, 0.34 * scale, 12),
      this.mat.mansionGoldTrim
    );
    crown.add(base);
    for (let i = 0; i < 5; i++) {
      const ang = (i / 5) * Math.PI * 2;
      const spike = new THREE.Mesh(
        new THREE.ConeGeometry(0.18 * scale, 0.42 * scale, 6),
        this.mat.mansionGoldTrim
      );
      spike.position.set(Math.cos(ang) * 0.48 * scale, 0.32 * scale, Math.sin(ang) * 0.48 * scale);
      const jewel = new THREE.Mesh(
        new THREE.SphereGeometry(0.08 * scale, 8, 8),
        i % 2 === 0 ? this.mat.oyoRed : this.mat.cinemaNeonCyan
      );
      jewel.position.set(Math.cos(ang) * 0.56 * scale, 0.05 * scale, Math.sin(ang) * 0.56 * scale);
      crown.add(spike, jewel);
    }
    return crown;
  },

  _buildSecurityEscortCar() {
    const suv = new THREE.Group();
    const body = new THREE.Mesh(this._boxGeo(1.85, 0.78, 3.8), this.mat.mansionBlackMarble);
    body.position.y = 0.56;
    const cabin = new THREE.Mesh(this._boxGeo(1.62, 0.62, 2.35), this.mat.glass);
    cabin.position.set(0, 1.18, -0.15);
    const roof = new THREE.Mesh(this._boxGeo(1.56, 0.14, 2.2), this.mat.mansionBlackMarble);
    roof.position.set(0, 1.52, -0.15);
    const strobe = new THREE.Mesh(
      this._boxGeo(0.75, 0.14, 0.2),
      new THREE.MeshBasicMaterial({ color: 0x38bdf8 })
    );
    strobe.position.set(0, 1.62, 0.25);
    suv.add(body, cabin, roof, strobe);
    return suv;
  },

  _syncMayorVipCarVisuals() {
    if (!this.playerRoam || !this.playerRoam.car) return;
    const car = this.playerRoam.car;
    const actor = this.playerRoam.actor;
    const activeKing = Boolean(this.isMayorUnlocked);

    // Attach / toggle King Crown, VIP Sirens, Mayor Nameplate & 2-Car Security Convoy
    if (!this.mayorCarExtras) {
      const extras = new THREE.Group();

      // Spinning 3D Gold Crown on Roof
      const roofCrown = this._buildKingCrownMesh(1.15);
      roofCrown.position.set(0, 2.15, -0.1);
      extras.add(roofCrown);

      // Flashing Red & Blue VIP Siren Bar
      const sirenRed = new THREE.Mesh(
        this._boxGeo(0.45, 0.18, 0.24),
        new THREE.MeshBasicMaterial({ color: 0xef4444 })
      );
      sirenRed.position.set(-0.34, 1.56, 0.45);
      const sirenBlue = new THREE.Mesh(
        this._boxGeo(0.45, 0.18, 0.24),
        new THREE.MeshBasicMaterial({ color: 0x3b82f6 })
      );
      sirenBlue.position.set(0.34, 1.56, 0.45);
      extras.add(sirenRed, sirenBlue);

      // Golden Underglow Aura
      const kingAura = new THREE.Mesh(
        new THREE.RingGeometry(1.8, 2.6, 24),
        new THREE.MeshBasicMaterial({ color: 0xfacc15, side: THREE.DoubleSide, transparent: true, opacity: 0.78 })
      );
      kingAura.rotation.x = -Math.PI / 2;
      kingAura.position.y = 0.08;
      extras.add(kingAura);

      car.add(extras);

      // Walk-mode Crown above Sheru Bhai
      const walkCrown = this._buildKingCrownMesh(0.75);
      walkCrown.position.set(0, 2.65, 0);
      if (actor) actor.add(walkCrown);

      // 2-Car Security Convoy
      const escort1 = this._buildSecurityEscortCar();
      const escort2 = this._buildSecurityEscortCar();
      this.scene.add(escort1, escort2);

      this.mayorCarExtras = {
        extras,
        roofCrown,
        sirenRed,
        sirenBlue,
        walkCrown,
        escort1,
        escort2,
        nameTag: null,
        lastTagText: ""
      };
    }

    const m = this.mayorCarExtras;
    m.extras.visible = activeKing;
    if (m.walkCrown) m.walkCrown.visible = activeKing;
    const showConvoy = activeKing && this.playerRoam.active && this.playerRoam.mode === "car";
    m.escort1.visible = showConvoy;
    m.escort2.visible = showConvoy;

    // Update Mayor Nameplate above car
    const tagText = `👑 MAYOR ${this.unlockedMayorName || ""}`.trim();
    if (activeKing && m.lastTagText !== tagText) {
      if (m.nameTag) m.extras.remove(m.nameTag);
      const tag = this._createNameSign(tagText, "KING VIP CONVOY", true);
      tag.position.set(0, 3.45, 0);
      tag.scale.setScalar(0.55);
      m.extras.add(tag);
      m.nameTag = tag;
      m.lastTagText = tagText;
    }
  },

  _updateMayorFeatures(dt, elapsed) {
    if (!this.mayorCarExtras) return;
    const m = this.mayorCarExtras;
    const activeKing = Boolean(this.isMayorUnlocked);
    const pr = this.playerRoam;

    if (!activeKing || !pr || !pr.active) {
      m.escort1.visible = false;
      m.escort2.visible = false;
      return;
    }

    // Spin Roof & Walk Crowns + Flash Red/Blue Sirens
    m.roofCrown.rotation.y += dt * 2.6;
    if (m.walkCrown) m.walkCrown.rotation.y += dt * 2.6;
    const flash = Math.sin(elapsed * 16) > 0;
    m.sirenRed.material.color.setHex(flash ? 0xff1e1e : 0x450a0a);
    m.sirenBlue.material.color.setHex(flash ? 0x172554 : 0x38bdf8);

    // Update 2-Car Security Convoy trailing smoothly behind the King Mayor Car!
    if (pr.mode === "car") {
      m.escort1.visible = true;
      m.escort2.visible = true;
      const fwdX = Math.sin(pr.carYaw);
      const fwdZ = Math.cos(pr.carYaw);
      const rightX = Math.cos(pr.carYaw);
      const rightZ = -Math.sin(pr.carYaw);

      const target1 = new THREE.Vector3(
        pr.carPos.x - fwdX * 6.2 - rightX * 2.1,
        pr.carPos.y,
        pr.carPos.z - fwdZ * 6.2 - rightZ * 2.1
      );
      const target2 = new THREE.Vector3(
        pr.carPos.x - fwdX * 9.8 + rightX * 2.1,
        pr.carPos.y,
        pr.carPos.z - fwdZ * 9.8 + rightZ * 2.1
      );
      m.escort1.position.lerp(target1, 0.14);
      m.escort2.position.lerp(target2, 0.12);
      m.escort1.rotation.y = pr.carYaw;
      m.escort2.rotation.y = pr.carYaw;
    } else {
      m.escort1.visible = false;
      m.escort2.visible = false;
    }
  }
};
