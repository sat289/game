import * as THREE from "three";

/**
 * 🎁 SHERU BHAI CITY — v52 MULTI-GIFT SECRET CHEST SYSTEM
 * Supports BOTH:
 *  - Multiple independent gift chests (`cfg.gifts = [...]`) placed across different places
 *  - Classic single gift config (`cfg.place`, `cfg.customX/Y/Z`)
 * Tapping or walking up to any gift chest passes `(cfg, giftIndex)` to `onGiveawayFound`!
 */
export const v47GiveawayMethods = {
  _resolveSingleGiftCoords(item) {
    const r = this.ringRadius || 90;
    const ax = this.airportX || (r + 58);
    const bx = this.beachX || -(r + 58);
    const st = this.outskirtsStadiumPos || { x: r + 38, z: r + 40 };
    const rk = this.rocketPadPos || { x: -(r + 38), z: r + 40 };
    const roadOffset = (this.BLOCK_STEP || 25) * 0.5;

    const place = item?.place || "vip_island";
    switch (place) {
      case "vip_island":
        return this.vipIslandPos
          ? { x: this.vipIslandPos.x + 10, y: 2.35, z: this.vipIslandPos.z + 6 }
          : { x: bx - 110, y: 2.35, z: 4 };
      case "temple_top":
        return { x: 0, y: 24.5, z: -(r + 42) };
      case "beach_ferris":
        return { x: bx + 8, y: 0.45, z: 24 };
      case "airport_runway":
        return { x: ax - 6, y: 0.45, z: -18 };
      case "rocket_pad":
        return { x: rk.x + 12, y: 0.45, z: rk.z - 8 };
      case "stadium_gate":
        return { x: st.x - 14, y: 0.45, z: st.z - 12 };
      case "ameerpet_metro":
        return { x: roadOffset + 5, y: 0.45, z: roadOffset + 5 };
      case "custom":
        return {
          x: Number(item.customX) || 0,
          y: Number(item.customY) || 0.45,
          z: Number(item.customZ) || 20
        };
      default:
        return { x: 0, y: 0.45, z: 22 };
    }
  },

  _normalizeGiftList(cfg) {
    if (!cfg || !cfg.active) return [];
    if (Array.isArray(cfg.gifts) && cfg.gifts.length > 0) {
      return cfg.gifts.map((g, idx) => ({
        index: idx,
        id: g.id || `gift_${idx}`,
        place: g.place || "vip_island",
        customX: g.customX ?? 0,
        customY: g.customY ?? 0.45,
        customZ: g.customZ ?? 20,
        claimed: Boolean(g.claimed),
        winnerName: g.winnerName || ""
      }));
    }
    const maxC = Number(cfg.maxClaims) || 1;
    const curC = Number(cfg.claimedCount) || 0;
    const isClaimed = Boolean(cfg.claimed) || curC >= maxC;
    return [{
      index: 0,
      id: "gift_0",
      place: cfg.place || "vip_island",
      customX: cfg.customX ?? 0,
      customY: cfg.customY ?? 0.45,
      customZ: cfg.customZ ?? 20,
      claimed: isClaimed,
      winnerName: cfg.winnerName || ""
    }];
  },

  setGiveawayConfig(cfg) {
    this.giveawayConfig = cfg || null;

    if (Array.isArray(this.giveawayChestGroups)) {
      this.giveawayChestGroups.forEach((grp) => this.scene.remove(grp));
    }
    this.giveawayChestGroups = [];
    this.plotHitboxes = this.plotHitboxes.filter((h) => !String(h.userData.plotId || "").startsWith("SECRET_GIVEAWAY"));

    const items = this._normalizeGiftList(cfg);
    if (items.length === 0) return;

    items.forEach((item, idx) => {
      const isClaimed = Boolean(item.claimed);
      const pos = this._resolveSingleGiftCoords(item);

      const g = new THREE.Group();
      g.position.set(pos.x, pos.y, pos.z);

      const ringMat = new THREE.MeshBasicMaterial({
        color: isClaimed ? 0x64748b : 0xfacc15,
        side: THREE.DoubleSide,
        transparent: true,
        opacity: 0.9
      });
      const ring = new THREE.Mesh(new THREE.RingGeometry(1.6, 2.5, 24), ringMat);
      ring.rotation.x = -Math.PI / 2;
      ring.position.y = 0.08;
      g.add(ring);

      const chest = new THREE.Group();
      const boxBody = new THREE.Mesh(
        this._boxGeo(2.2, 1.5, 1.65),
        isClaimed ? this.mat.plinthGrey : this.mat.mansionGoldTrim
      );
      boxBody.position.y = 0.9;
      const lid = new THREE.Mesh(
        this._boxGeo(2.35, 0.38, 1.8),
        isClaimed ? this.mat.concrete : this.mat.oyoRed
      );
      lid.position.y = 1.78;
      const ribbon1 = new THREE.Mesh(this._boxGeo(0.34, 1.75, 1.85), this.mat.mansionWarmGlow);
      ribbon1.position.y = 1.1;
      const ribbon2 = new THREE.Mesh(this._boxGeo(2.4, 1.75, 0.34), this.mat.mansionWarmGlow);
      ribbon2.position.y = 1.1;
      chest.add(boxBody, lid, ribbon1, ribbon2);
      g.add(chest);

      if (!isClaimed) {
        const beam = new THREE.Mesh(
          new THREE.CylinderGeometry(0.4, 1.25, 11.0, 12, 1, true),
          new THREE.MeshBasicMaterial({
            color: 0xfde047,
            transparent: true,
            opacity: 0.26,
            side: THREE.DoubleSide,
            depthWrite: false
          })
        );
        beam.position.y = 5.6;
        g.add(beam);
      }

      const tagNum = items.length > 1 ? ` #${idx + 1}` : "";
      const label = this._createNameSign(
        isClaimed ? `🏆 GIFT${tagNum} CLAIMED` : `🎁 SECRET GIFT${tagNum}`,
        isClaimed ? (item.winnerName || "WINNER FOUND!") : "TAP TO CLAIM!",
        !isClaimed
      );
      label.position.set(0, 4.2, 0);
      g.add(label);

      const hitbox = new THREE.Mesh(
        new THREE.CylinderGeometry(3.4, 3.4, 6.2, 12),
        this.mat.invisibleHitbox
      );
      hitbox.position.y = 3.1;
      hitbox.userData.plotId = `SECRET_GIVEAWAY:${idx}`;
      hitbox.userData.giftIndex = idx;
      g.add(hitbox);
      this.plotHitboxes.push(hitbox);

      g.userData.chest = chest;
      g.userData.giftIndex = idx;
      g.userData.nearTriggered = false;
      this.scene.add(g);
      this.giveawayChestGroups.push(g);
    });
  },

  setGiveawayPlacementMode(enabled, onPointPicked = null) {
    this.giveawayPlacementMode = Boolean(enabled);
    this.onGiveawayPointPicked = onPointPicked;
    if (this.controls) {
      this.controls.enableRotate = !enabled;
    }
    if (enabled && (!this.giveawayChestGroups || this.giveawayChestGroups.length === 0)) {
      this.setGiveawayConfig({ active: true, place: "custom", customX: 0, customY: 0.45, customZ: 20 });
    }
  },

  moveGiveawayPreviewTo(x, y, z) {
    if (!this.giveawayChestGroups || this.giveawayChestGroups.length === 0) {
      this.setGiveawayConfig({ active: true, place: "custom", customX: x, customY: y, customZ: z });
    }
    const targetGrp = this.giveawayChestGroups[this.giveawayChestGroups.length - 1];
    if (targetGrp) {
      targetGrp.position.set(x, y, z);
    }
  },

  _updateGiveawayChest(dt, elapsed) {
    if (!Array.isArray(this.giveawayChestGroups) || this.giveawayChestGroups.length === 0) return;
    for (const grp of this.giveawayChestGroups) {
      const chest = grp.userData.chest;
      if (chest) {
        chest.rotation.y += dt * 1.4;
        chest.position.y = Math.sin(elapsed * 3.2 + grp.userData.giftIndex) * 0.22;
      }
      if (!this.giveawayPlacementMode && this.playerRoam && this.playerRoam.active && this.giveawayConfig && this.giveawayConfig.active) {
        const p = grp.position;
        const dist = Math.hypot(this.playerRoam.pos.x - p.x, this.playerRoam.pos.z - p.z);
        if (dist < 6.8 && !grp.userData.nearTriggered) {
          grp.userData.nearTriggered = true;
          if (typeof this.onGiveawayFound === "function") {
            this.onGiveawayFound(this.giveawayConfig, grp.userData.giftIndex);
          }
        } else if (dist > 11.5) {
          grp.userData.nearTriggered = false;
        }
      }
    }
  }
};
