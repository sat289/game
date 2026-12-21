/* =========================================================
   BANANA KONG: MONEY ROYALE — 3D LANDSCAPE ENGINE & GAMEPLAY
   ========================================================= */
(function (global) {
  'use strict';

  const STAGE_BANANA_COUNT = 25;
  const STAGE_STEP = 25;
  const KO_WAGER = 10;
  const PUNCH_COOLDOWN = 0.55;
  const RESPAWN_SHIELD_TIME = 2.5;
  const LOADING_DURATION_MS = 3000;

  const STAGES = [
    { level: 1, name: 'STAGE 1: BABY BOXER',     min: 0,  scale: 0.88, radius: 0.82 },
    { level: 2, name: 'STAGE 2: JUNGLE BRAWLER', min: 25, scale: 1.12, radius: 1.02 },
    { level: 3, name: 'STAGE 3: SILVERBACK',     min: 50, scale: 1.36, radius: 1.24 },
    { level: 4, name: 'STAGE 4: ALPHA KING',     min: 75, scale: 1.62, radius: 1.48 }
  ];

  const STORAGE_KEY = 'bk_money_royale_save_v3';

  function loadSave() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        return {
          unlocked: Math.max(2, Math.min(50, parsed.unlocked || 2)),
          completed: Array.isArray(parsed.completed) ? parsed.completed : [],
          allUnlocked: !!parsed.allUnlocked,
          currentLevel: Math.max(1, Math.min(50, parsed.currentLevel || 1))
        };
      }
    } catch (e) {}
    return { unlocked: 2, completed: [], allUnlocked: false, currentLevel: 1 };
  }

  function writeSave(save) {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(save));
    } catch (e) {}
  }

  function getStageForBananas(count) {
    if (count >= 75) return STAGES[3];
    if (count >= 50) return STAGES[2];
    if (count >= 25) return STAGES[1];
    return STAGES[0];
  }

  /* =========================================================
     1. RELIABLE THREE.JS SEQUENTIAL 3-CDN FALLBACK LOADER
     ========================================================= */
  const THREE_CDNS = [
    'https://cdnjs.cloudflare.com/ajax/libs/three.js/r128/three.min.js',
    'https://cdn.jsdelivr.net/npm/three@0.128.0/build/three.min.js',
    'https://unpkg.com/three@0.128.0/build/three.min.js'
  ];

  function loadThreeJS() {
    if (global.THREE) return Promise.resolve(global.THREE);
    return new Promise((resolve, reject) => {
      let idx = 0;
      function tryNext() {
        if (idx >= THREE_CDNS.length) {
          reject(new Error('All Three.js CDN mirrors failed to load.'));
          return;
        }
        const script = document.createElement('script');
        script.src = THREE_CDNS[idx++];
        script.async = true;
        script.onload = () => {
          if (global.THREE) resolve(global.THREE);
          else tryNext();
        };
        script.onerror = () => {
          script.remove();
          tryNext();
        };
        document.head.appendChild(script);
      }
      tryNext();
    });
  }

  /* =========================================================
     2. MOVIE-WATCHING LANDSCAPE ORIENTATION ENGINE
     ========================================================= */
  class LandscapeEngine {
    constructor(stageEl, onResizeCallback) {
      this.stageEl = stageEl;
      this.onResizeCallback = onResizeCallback;
      this.rotation = 0; // 0, 90, or -90
      this.flipPref = 90; // default movie-watching grip in portrait
      this.stageW = window.innerWidth;
      this.stageH = window.innerHeight;
      this.update();

      window.addEventListener('resize', () => this.update());
      window.addEventListener('orientationchange', () => {
        setTimeout(() => this.update(), 120);
      });
    }

    update() {
      const vw = window.innerWidth;
      const vh = window.innerHeight;
      const isPortrait = vw < vh;

      if (isPortrait) {
        this.rotation = this.flipPref;
        this.stageW = vh;
        this.stageH = vw;
        this.stageEl.classList.remove('is-landscape');
      } else {
        this.rotation = 0;
        this.stageW = vw;
        this.stageH = vh;
        this.stageEl.classList.add('is-landscape');
      }

      this.stageEl.style.width = this.stageW + 'px';
      this.stageEl.style.height = this.stageH + 'px';
      this.stageEl.style.transform = `translate(-50%, -50%) rotate(${this.rotation}deg)`;

      if (typeof this.onResizeCallback === 'function') {
        this.onResizeCallback(this.stageW, this.stageH, this.rotation);
      }
    }

    flip() {
      this.flipPref = this.flipPref === 90 ? -90 : 90;
      this.update();
    }

    screenToStage(clientX, clientY) {
      if (this.rotation === 0) {
        return { x: clientX, y: clientY };
      }
      if (this.rotation === 90) {
        return { x: clientY, y: this.stageH - clientX };
      }
      // -90 deg
      return { x: this.stageW - clientY, y: clientX };
    }

    requestFullscreenLandscape() {
      const docEl = document.documentElement;
      const req = docEl.requestFullscreen || docEl.webkitRequestFullscreen || docEl.msRequestFullscreen;
      if (req) {
        try {
          const p = req.call(docEl);
          if (p && p.then) {
            p.then(() => {
              if (screen.orientation && screen.orientation.lock) {
                screen.orientation.lock('landscape').catch(() => {});
              }
            }).catch(() => {});
          }
        } catch (e) {}
      }
    }
  }

  /* =========================================================
     3. MONEY PARTICLES BACKGROUND (LOADING & MENU)
     ========================================================= */
  class MoneyBackgroundFX {
    constructor(canvas) {
      this.canvas = canvas;
      this.ctx = canvas.getContext('2d');
      this.active = true;
      this.items = [];
      this.w = 800;
      this.h = 450;
      this._initItems();
    }

    _initItems() {
      this.items = [];
      for (let i = 0; i < 34; i++) {
        this.items.push(this._makeItem(true));
      }
    }

    _makeItem(randomY) {
      const isCoin = Math.random() < 0.36;
      return {
        isCoin,
        x: Math.random() * this.w,
        y: randomY ? Math.random() * this.h : -40 - Math.random() * 80,
        vy: 38 + Math.random() * 58,
        vx: (Math.random() - 0.5) * 28,
        rot: Math.random() * Math.PI * 2,
        vrot: (Math.random() - 0.5) * 2.4,
        scale: 0.72 + Math.random() * 0.55,
        swayPhase: Math.random() * Math.PI * 2
      };
    }

    resize(w, h) {
      this.w = Math.max(1, Math.floor(w));
      this.h = Math.max(1, Math.floor(h));
      this.canvas.width = this.w;
      this.canvas.height = this.h;
    }

    setActive(flag) {
      this.active = !!flag;
      this.canvas.classList.toggle('hidden', !this.active);
    }

    updateAndDraw(dt, elapsed) {
      if (!this.active) return;
      const ctx = this.ctx;
      ctx.clearRect(0, 0, this.w, this.h);

      for (let i = 0; i < this.items.length; i++) {
        const it = this.items[i];
        it.y += it.vy * dt;
        it.x += (it.vx + Math.sin(elapsed * 2 + it.swayPhase) * 18) * dt;
        it.rot += it.vrot * dt;

        if (it.y > this.h + 50) {
          this.items[i] = this._makeItem(false);
          continue;
        }
        if (it.x < -60) it.x = this.w + 50;
        if (it.x > this.w + 60) it.x = -50;

        ctx.save();
        ctx.translate(it.x, it.y);
        ctx.rotate(it.rot);
        ctx.scale(it.scale, it.scale);

        if (it.isCoin) {
          const squeeze = 0.45 + 0.55 * Math.abs(Math.cos(elapsed * 3.5 + it.swayPhase));
          ctx.scale(squeeze, 1);
          ctx.beginPath();
          ctx.arc(0, 0, 14, 0, Math.PI * 2);
          ctx.fillStyle = '#facc15';
          ctx.fill();
          ctx.lineWidth = 2.5;
          ctx.strokeStyle = '#fef9c3';
          ctx.stroke();
          ctx.fillStyle = '#854d0e';
          ctx.font = 'bold 14px sans-serif';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText('$', 0, 1);
        } else {
          // $100 Banknote
          ctx.fillStyle = 'rgba(22, 163, 74, 0.88)';
          ctx.strokeStyle = '#bbf7d0';
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.rect(-26, -13, 52, 26);
          ctx.fill();
          ctx.stroke();

          ctx.strokeStyle = 'rgba(254, 240, 138, 0.55)';
          ctx.lineWidth = 1;
          ctx.strokeRect(-22, -9, 44, 18);

          ctx.fillStyle = '#fef9c3';
          ctx.font = '900 11px sans-serif';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText('$100', 0, 0.5);
        }

        ctx.restore();
      }
    }
  }

  /* =========================================================
     4. SCULPTED 3D BANANA & BOXER MONKEY MESH BUILDERS
     ========================================================= */
  class AssetFactory {
    constructor(THREE) {
      this.THREE = THREE;
      this._buildSharedAssets();
    }

    _buildSharedAssets() {
      const T = this.THREE;

      // Sculpted curved 5-ribbed banana geometry
      this.bananaBodyGeo = this._createSculptedBananaGeo();
      this.bananaBodyMat = new T.MeshStandardMaterial({
        color: 0xffdf2b,
        emissive: 0xc98a00,
        emissiveIntensity: 0.38,
        roughness: 0.28,
        metalness: 0.08
      });

      this.stemGeo = new T.CylinderGeometry(0.06, 0.09, 0.22, 6);
      this.tipGeo = new T.ConeGeometry(0.075, 0.16, 6);
      this.brownMat = new T.MeshStandardMaterial({
        color: 0x451a03,
        roughness: 0.85
      });

      this.shadowDiscGeo = new T.CircleGeometry(0.58, 16);
      this.shadowDiscGeo.rotateX(-Math.PI / 2);
      this.shadowDiscMat = new T.MeshBasicMaterial({
        color: 0x051a0c,
        transparent: true,
        opacity: 0.42,
        depthWrite: false
      });

      // Sparkle ring for instant banana spawn
      this.sparkRingGeo = new T.RingGeometry(0.25, 0.45, 20);
      this.sparkRingGeo.rotateX(-Math.PI / 2);

      // Shared monkey geometries
      this.geoTorso = new T.BoxGeometry(0.95, 1.02, 0.68);
      this.geoBelly = new T.SphereGeometry(0.42, 12, 10);
      this.geoHead = new T.SphereGeometry(0.46, 14, 12);
      this.geoSnout = new T.SphereGeometry(0.27, 12, 10);
      this.geoBrow = new T.BoxGeometry(0.68, 0.14, 0.28);
      this.geoEar = new T.SphereGeometry(0.15, 10, 8);
      this.geoEyeWhite = new T.SphereGeometry(0.095, 8, 8);
      this.geoPupil = new T.SphereGeometry(0.052, 8, 8);
      this.geoArm = new T.CylinderGeometry(0.15, 0.13, 0.65, 8);
      this.geoWrist = new T.CylinderGeometry(0.16, 0.16, 0.14, 8);
      this.geoGlove = new T.SphereGeometry(0.29, 12, 10);
      this.geoThumb = new T.SphereGeometry(0.14, 8, 8);
      this.geoLeg = new T.CylinderGeometry(0.16, 0.14, 0.56, 8);
      this.geoFoot = new T.BoxGeometry(0.26, 0.14, 0.38);
      this.geoCrownBase = new T.CylinderGeometry(0.32, 0.28, 0.22, 6);
      this.geoShield = new T.SphereGeometry(1.18, 16, 14);
      this.geoRing = new T.RingGeometry(0.88, 1.08, 28);
      this.geoRing.rotateX(-Math.PI / 2);

      // Curved Stage 1 monkey tail
      const tailCurve = new T.CatmullRomCurve3([
        new T.Vector3(0, 0, 0),
        new T.Vector3(0, 0.1, -0.35),
        new T.Vector3(0, 0.42, -0.62),
        new T.Vector3(0, 0.72, -0.48)
      ]);
      this.geoTail = new T.TubeGeometry(tailCurve, 10, 0.065, 6, false);

      this.matSkinTan = new T.MeshStandardMaterial({ color: 0xf4c79c, roughness: 0.65 });
      this.matWhite = new T.MeshStandardMaterial({ color: 0xffffff, roughness: 0.4 });
      this.matDark = new T.MeshStandardMaterial({ color: 0x111827, roughness: 0.5 });
      this.matGold = new T.MeshStandardMaterial({
        color: 0xfacc15,
        emissive: 0xa16207,
        emissiveIntensity: 0.45,
        metalness: 0.65,
        roughness: 0.25
      });
    }

    _createSculptedBananaGeo() {
      const T = this.THREE;
      // Custom curved 5-ribbed tapered banana mesh
      const segs = 14;
      const radial = 5; // 5 characteristic banana ridges
      const curve = new T.QuadraticBezierCurve3(
        new T.Vector3(-0.48, -0.34, 0),
        new T.Vector3(0.08, 0.48, 0),
        new T.Vector3(0.52, -0.28, 0)
      );

      const positions = [];
      const indices = [];

      const frames = curve.computeFrenetFrames(segs, false);
      for (let i = 0; i <= segs; i++) {
        const u = i / segs;
        const pt = curve.getPointAt(u);
        // Smooth taper: plump in middle, narrow at tips
        const profile = Math.sin(u * Math.PI);
        const radius = 0.055 + Math.pow(profile, 0.65) * 0.19;
        const N = frames.normals[i];
        const B = frames.binormals[i];

        for (let j = 0; j < radial; j++) {
          const theta = (j / radial) * Math.PI * 2;
          const cos = Math.cos(theta);
          const sin = Math.sin(theta);
          const vx = pt.x + radius * (cos * N.x + sin * B.x);
          const vy = pt.y + radius * (cos * N.y + sin * B.y);
          const vz = pt.z + radius * (cos * N.z + sin * B.z);
          positions.push(vx, vy, vz);
        }
      }

      for (let i = 0; i < segs; i++) {
        for (let j = 0; j < radial; j++) {
          const nextJ = (j + 1) % radial;
          const a = i * radial + j;
          const b = (i + 1) * radial + j;
          const c = (i + 1) * radial + nextJ;
          const d = i * radial + nextJ;
          indices.push(a, b, d);
          indices.push(b, c, d);
        }
      }

      const geo = new T.BufferGeometry();
      geo.setAttribute('position', new T.Float32BufferAttribute(positions, 3));
      geo.setIndex(indices);
      geo.computeVertexNormals();
      return geo;
    }

    createBananaPickup() {
      const T = this.THREE;
      const root = new T.Group();

      const visual = new T.Group();
      const body = new T.Mesh(this.bananaBodyGeo, this.bananaBodyMat);
      body.castShadow = true;
      visual.add(body);

      const stem = new T.Mesh(this.stemGeo, this.brownMat);
      stem.position.set(-0.52, -0.4, 0);
      stem.rotation.z = 0.65;
      visual.add(stem);

      const tip = new T.Mesh(this.tipGeo, this.brownMat);
      tip.position.set(0.56, -0.34, 0);
      tip.rotation.z = -2.35;
      visual.add(tip);

      visual.scale.setScalar(1.38);
      visual.position.y = 0.85;
      visual.rotation.x = 0.22;
      root.add(visual);

      const shadow = new T.Mesh(this.shadowDiscGeo, this.shadowDiscMat);
      shadow.position.y = 0.03;
      root.add(shadow);

      return { root, visual, shadow };
    }

    createFlyingBananaMesh() {
      const T = this.THREE;
      const g = new T.Group();
      const body = new T.Mesh(this.bananaBodyGeo, this.bananaBodyMat);
      g.add(body);
      g.scale.setScalar(0.95);
      return g;
    }

    createMonkeyFighter(opts) {
      const T = this.THREE;
      const root = new T.Group();
      const model = new T.Group();
      root.add(model);

      const furColor = opts.isPlayer ? 0x5c3317 : 0x3f2414;
      const furMat = new T.MeshStandardMaterial({ color: furColor, roughness: 0.72 });
      const silverBackMat = new T.MeshStandardMaterial({ color: 0xcbd5e1, roughness: 0.6 });
      const shirtMat = new T.MeshStandardMaterial({ color: opts.shirtColor, roughness: 0.5 });
      const gloveMat = new T.MeshStandardMaterial({ color: opts.gloveColor, roughness: 0.35, metalness: 0.1 });

      // Legs
      const leftLegPivot = new T.Group();
      leftLegPivot.position.set(-0.26, 0.58, 0);
      const lLeg = new T.Mesh(this.geoLeg, furMat);
      lLeg.position.y = -0.26;
      lLeg.castShadow = true;
      const lFoot = new T.Mesh(this.geoFoot, this.matSkinTan);
      lFoot.position.set(0, -0.52, 0.08);
      leftLegPivot.add(lLeg, lFoot);
      model.add(leftLegPivot);

      const rightLegPivot = new T.Group();
      rightLegPivot.position.set(0.26, 0.58, 0);
      const rLeg = new T.Mesh(this.geoLeg, furMat);
      rLeg.position.y = -0.26;
      rLeg.castShadow = true;
      const rFoot = new T.Mesh(this.geoFoot, this.matSkinTan);
      rFoot.position.set(0, -0.52, 0.08);
      rightLegPivot.add(rLeg, rFoot);
      model.add(rightLegPivot);

      // Torso + Boxing Singlet
      const bodyGroup = new T.Group();
      bodyGroup.position.y = 1.05;
      model.add(bodyGroup);

      const torso = new T.Mesh(this.geoTorso, shirtMat);
      torso.castShadow = true;
      bodyGroup.add(torso);

      const belly = new T.Mesh(this.geoBelly, this.matSkinTan);
      belly.position.set(0, -0.05, 0.26);
      belly.scale.set(0.86, 0.9, 0.5);
      bodyGroup.add(belly);

      // Silverback patch (shown at Stage 3 & 4)
      const silverPatch = new T.Mesh(new T.BoxGeometry(0.84, 0.72, 0.22), silverBackMat);
      silverPatch.position.set(0, 0.1, -0.32);
      silverPatch.visible = false;
      bodyGroup.add(silverPatch);

      // Stage 1 curved monkey tail
      const tail = new T.Mesh(this.geoTail, furMat);
      tail.position.set(0, -0.32, -0.3);
      bodyGroup.add(tail);

      // Head
      const headGroup = new T.Group();
      headGroup.position.set(0, 0.78, 0.04);
      bodyGroup.add(headGroup);

      const skull = new T.Mesh(this.geoHead, furMat);
      skull.castShadow = true;
      headGroup.add(skull);

      const snout = new T.Mesh(this.geoSnout, this.matSkinTan);
      snout.position.set(0, -0.09, 0.36);
      snout.scale.set(1.15, 0.85, 0.9);
      headGroup.add(snout);

      const brow = new T.Mesh(this.geoBrow, furMat);
      brow.position.set(0, 0.2, 0.34);
      headGroup.add(brow);

      // Ears
      const lEar = new T.Mesh(this.geoEar, this.matSkinTan);
      lEar.position.set(-0.46, 0.04, 0);
      const rEar = new T.Mesh(this.geoEar, this.matSkinTan);
      rEar.position.set(0.46, 0.04, 0);
      headGroup.add(lEar, rEar);

      // Expressive Eyes
      const lEyeW = new T.Mesh(this.geoEyeWhite, this.matWhite);
      lEyeW.position.set(-0.16, 0.08, 0.39);
      const lPupil = new T.Mesh(this.geoPupil, this.matDark);
      lPupil.position.set(-0.16, 0.08, 0.46);
      const rEyeW = new T.Mesh(this.geoEyeWhite, this.matWhite);
      rEyeW.position.set(0.16, 0.08, 0.39);
      const rPupil = new T.Mesh(this.geoPupil, this.matDark);
      rPupil.position.set(0.16, 0.08, 0.46);
      headGroup.add(lEyeW, lPupil, rEyeW, rPupil);

      // Stage 4 Golden Alpha Crown
      const crown = new T.Mesh(this.geoCrownBase, this.matGold);
      crown.position.set(0, 0.52, 0);
      crown.visible = false;
      headGroup.add(crown);

      // Arms + Puffy Boxing Gloves
      const makeArm = (side) => {
        const pivot = new T.Group();
        pivot.position.set(side * 0.64, 0.34, 0.05);

        const arm = new T.Mesh(this.geoArm, furMat);
        arm.position.set(0, -0.22, 0.14);
        arm.rotation.x = -0.65;
        arm.castShadow = true;

        const wrist = new T.Mesh(this.geoWrist, this.matWhite);
        wrist.position.set(0, -0.44, 0.38);
        wrist.rotation.x = -1.2;

        const glove = new T.Mesh(this.geoGlove, gloveMat);
        glove.position.set(0, -0.46, 0.62);
        glove.scale.set(1.0, 0.95, 1.15);
        glove.castShadow = true;

        const thumb = new T.Mesh(this.geoThumb, gloveMat);
        thumb.position.set(-side * 0.22, -0.38, 0.58);

        pivot.add(arm, wrist, glove, thumb);
        return pivot;
      };

      const leftArmPivot = makeArm(-1);
      const rightArmPivot = makeArm(1);
      bodyGroup.add(leftArmPivot, rightArmPivot);

      // Ground Indicator Ring (Player gold / AI dynamic green-red-amber)
      const ringMat = new T.MeshBasicMaterial({
        color: opts.isPlayer ? 0xfacc15 : 0x4ade80,
        transparent: true,
        opacity: 0.85,
        side: T.DoubleSide,
        depthWrite: false
      });
      const groundRing = new T.Mesh(this.geoRing, ringMat);
      groundRing.position.y = 0.05;
      root.add(groundRing);

      // Invulnerability Golden Shield Bubble
      const shieldMat = new T.MeshBasicMaterial({
        color: 0xfef08a,
        transparent: true,
        opacity: 0.28,
        wireframe: false,
        depthWrite: false
      });
      const shieldMesh = new T.Mesh(this.geoShield, shieldMat);
      shieldMesh.position.y = 1.15;
      shieldMesh.visible = false;
      root.add(shieldMesh);

      return {
        root,
        model,
        bodyGroup,
        leftArmPivot,
        rightArmPivot,
        leftLegPivot,
        rightLegPivot,
        tail,
        silverPatch,
        crown,
        groundRing,
        ringMat,
        shieldMesh,
        furMat
      };
    }
  }

  /* =========================================================
     5. MAIN GAME CONTROLLER
     ========================================================= */
  class BananaKongGame {
    constructor() {
      this.save = loadSave();
      this.sound = new global.SoundEngine();
      this.state = 'LOADING'; // LOADING, MENU, LEVELS, PLAYING, PAUSED, VICTORY, DEFEAT
      this.selectedChapter = 1;
      this.currentLevelCfg = global.GAME_LEVELS[0];
      this.levelSessionId = 0;

      // Three.js persistent engine
      this.THREE = null;
      this.renderer = null;
      this.scene = null;
      this.camera = null;
      this.assets = null;
      this.arenaGroup = null;
      this.entityGroup = null;
      this.fxGroup = null;

      // Active game entities
      this.player = null;
      this.rivals = [];
      this.bananas = [];
      this.effects = [];
      this.flyingBananas = [];
      this.playerKOs = 0;
      this.cameraShake = 0;
      this.camPos = { x: 0, y: 18, z: 16 };

      // Input state
      this.keys = {};
      this.joystick = {
        active: false,
        pointerId: null,
        originX: 0,
        originY: 0,
        dx: 0,
        dy: 0,
        maxRadius: 46
      };

      // Cache DOM
      this._cacheDOM();

      // Background Money FX
      this.moneyFX = new MoneyBackgroundFX(this.dom.moneyCanvas);

      // Movie-watching Landscape Engine
      this.landscape = new LandscapeEngine(this.dom.stage, (w, h) => {
        this.moneyFX.resize(w, h);
        if (this.renderer && this.camera) {
          this.renderer.setSize(w, h, false);
          this.camera.aspect = w / h;
          this.camera.updateProjectionMatrix();
        }
      });

      this._bindUI();
      this._bindInput();
      this._syncSoundButtons();

      // Start RAF loop & 3-second loading sequence
      this.lastTime = performance.now();
      this.elapsed = 0;
      this._startLoadingSequence();
      requestAnimationFrame((t) => this._loop(t));
    }

    _cacheDOM() {
      const $ = (id) => document.getElementById(id);
      this.dom = {
        stage: $('landscape-stage'),
        canvasWrap: $('game-canvas-wrap'),
        overheadLayer: $('overhead-layer'),
        moneyCanvas: $('money-bg-canvas'),

        screenLoading: $('screen-loading'),
        loadingFill: $('loading-fill'),
        loadingPct: $('loading-pct'),
        loadingTip: $('loading-tip'),

        screenMenu: $('screen-menu'),
        menuProgressText: $('menu-progress-text'),
        btnPlayMain: $('btn-play-main'),
        btnPlayLabel: $('btn-play-label'),
        btnOpenLevels: $('btn-open-levels'),
        btnMenuSound: $('btn-menu-sound'),
        btnMenuFlip: $('btn-menu-flip'),
        btnMenuFs: $('btn-menu-fs'),

        screenLevels: $('screen-levels'),
        btnLevelsBack: $('btn-levels-back'),
        btnUnlockAll: $('btn-unlock-all'),
        btnLevelsFlip: $('btn-levels-flip'),
        levelsChapterName: $('levels-chapter-name'),
        chapterTabs: $('chapter-tabs'),
        levelsGrid: $('levels-grid'),

        hud: $('game-hud'),
        hudLevelLabel: $('hud-level-label'),
        hudStageName: $('hud-stage-name'),
        hudStageNext: $('hud-stage-next'),
        hudStageFill: $('hud-stage-fill'),
        hudBananaPill: $('hud-banana-pill'),
        hudBananas: $('hud-bananas'),
        hudRivals: $('hud-rivals'),
        hudStageBananas: $('hud-stage-bananas'),
        hudDangerBanner: $('hud-danger-banner'),
        btnHudSound: $('btn-hud-sound'),
        btnHudPause: $('btn-hud-pause'),
        btnHudFlip: $('btn-hud-flip'),
        btnHudFs: $('btn-hud-fs'),
        toastContainer: $('toast-container'),
        joyBase: $('joystick-base'),
        joyKnob: $('joystick-knob'),

        cloudTransition: $('cloud-transition'),

        modalPause: $('modal-pause'),
        pauseLevelTitle: $('pause-level-title'),
        btnPauseResume: $('btn-pause-resume'),
        btnPauseRestart: $('btn-pause-restart'),
        btnPauseLevels: $('btn-pause-levels'),
        btnPauseMenu: $('btn-pause-menu'),

        modalVictory: $('modal-victory'),
        victoryTitle: $('victory-title'),
        victoryBananas: $('victory-bananas'),
        victoryStage: $('victory-stage'),
        victoryKos: $('victory-kos'),
        btnVictoryReplay: $('btn-victory-replay'),
        btnVictoryNext: $('btn-victory-next'),
        btnVictoryLevels: $('btn-victory-levels'),

        modalDefeat: $('modal-defeat'),
        defeatReason: $('defeat-reason'),
        btnDefeatLevels: $('btn-defeat-levels'),
        btnDefeatRestart: $('btn-defeat-restart'),

        modalError: $('modal-error'),
        errorMessage: $('error-message'),
        btnErrorRetry: $('btn-error-retry')
      };
    }

    _bindUI() {
      const unlockAudio = () => {
        this.sound.init();
        if (this.state === 'MENU' || this.state === 'LEVELS' || this.state === 'PLAYING') {
          this.sound.startMusic();
        }
      };
      window.addEventListener('pointerdown', unlockAudio, { passive: true });
      window.addEventListener('keydown', unlockAudio, { passive: true });

      const toggleSound = () => {
        this.sound.toggleMute();
        this._syncSoundButtons();
      };
      this.dom.btnMenuSound.addEventListener('click', toggleSound);
      this.dom.btnHudSound.addEventListener('click', toggleSound);

      const doFlip = () => {
        this.sound.playClick();
        this.landscape.flip();
      };
      this.dom.btnMenuFlip.addEventListener('click', doFlip);
      this.dom.btnLevelsFlip.addEventListener('click', doFlip);
      this.dom.btnHudFlip.addEventListener('click', doFlip);

      const doFs = () => {
        this.sound.playClick();
        this.landscape.requestFullscreenLandscape();
      };
      this.dom.btnMenuFs.addEventListener('click', doFs);
      this.dom.btnHudFs.addEventListener('click', doFs);

      // Menu buttons
      this.dom.btnPlayMain.addEventListener('click', () => {
        this.sound.playClick();
        this.sound.startMusic();
        this.startLevel(this.save.currentLevel);
      });

      this.dom.btnOpenLevels.addEventListener('click', () => {
        this.sound.playClick();
        this.selectedChapter = Math.ceil(this.save.currentLevel / 10);
        this.showLevelsScreen();
      });

      // Levels buttons
      this.dom.btnLevelsBack.addEventListener('click', () => {
        this.sound.playClick();
        this.showMenuScreen();
      });

      this.dom.btnUnlockAll.addEventListener('click', () => {
        this.sound.playClick();
        this.save.allUnlocked = !this.save.allUnlocked;
        writeSave(this.save);
        this._renderLevelsUI();
        this._updateMenuMeta();
      });

      // Pause
      this.dom.btnHudPause.addEventListener('click', () => {
        if (this.state !== 'PLAYING') return;
        this.sound.playClick();
        this.state = 'PAUSED';
        this.dom.pauseLevelTitle.textContent = `LEVEL ${this.currentLevelCfg.id} — ${this.currentLevelCfg.title}`;
        this.dom.modalPause.classList.remove('hidden');
        this._resetJoystick();
      });

      this.dom.btnPauseResume.addEventListener('click', () => {
        this.sound.playClick();
        this.dom.modalPause.classList.add('hidden');
        this.state = 'PLAYING';
      });

      this.dom.btnPauseRestart.addEventListener('click', () => {
        this.sound.playClick();
        this.dom.modalPause.classList.add('hidden');
        this.startLevel(this.currentLevelCfg.id);
      });

      this.dom.btnPauseLevels.addEventListener('click', () => {
        this.sound.playClick();
        this.dom.modalPause.classList.add('hidden');
        this.showLevelsScreen();
      });

      this.dom.btnPauseMenu.addEventListener('click', () => {
        this.sound.playClick();
        this.dom.modalPause.classList.add('hidden');
        this.showMenuScreen();
      });

      // Victory
      this.dom.btnVictoryReplay.addEventListener('click', () => {
        this.sound.playClick();
        this.dom.modalVictory.classList.add('hidden');
        this.startLevel(this.currentLevelCfg.id);
      });

      this.dom.btnVictoryNext.addEventListener('click', () => {
        this.sound.playClick();
        this.dom.modalVictory.classList.add('hidden');
        const nextId = Math.min(50, this.currentLevelCfg.id + 1);
        this.startLevel(nextId);
      });

      this.dom.btnVictoryLevels.addEventListener('click', () => {
        this.sound.playClick();
        this.dom.modalVictory.classList.add('hidden');
        this.showLevelsScreen();
      });

      // Defeat
      this.dom.btnDefeatRestart.addEventListener('click', () => {
        this.sound.playClick();
        this.dom.modalDefeat.classList.add('hidden');
        this.startLevel(this.currentLevelCfg.id);
      });

      this.dom.btnDefeatLevels.addEventListener('click', () => {
        this.sound.playClick();
        this.dom.modalDefeat.classList.add('hidden');
        this.showLevelsScreen();
      });

      this.dom.btnErrorRetry.addEventListener('click', () => {
        this.dom.modalError.classList.add('hidden');
        this._startLoadingSequence();
      });
    }

    _syncSoundButtons() {
      const icon = this.sound.muted ? '🔇' : '🔊';
      this.dom.btnMenuSound.textContent = icon;
      this.dom.btnHudSound.textContent = icon;
    }

    _bindInput() {
      // Keyboard WASD / Arrows
      window.addEventListener('keydown', (e) => {
        this.keys[e.code] = true;
        if (e.code === 'Escape' && this.state === 'PLAYING') {
          this.dom.btnHudPause.click();
        }
      });
      window.addEventListener('keyup', (e) => {
        this.keys[e.code] = false;
      });

      // Pointer-based floating virtual joystick with HUD button guard
      const stage = this.dom.stage;
      stage.addEventListener('pointerdown', (e) => {
        if (this.state !== 'PLAYING') return;
        if (e.target.closest('button')) return;
        if (this.joystick.active) return;

        const pt = this.landscape.screenToStage(e.clientX, e.clientY);
        this.joystick.active = true;
        this.joystick.pointerId = e.pointerId;
        this.joystick.originX = pt.x;
        this.joystick.originY = pt.y;
        this.joystick.dx = 0;
        this.joystick.dy = 0;

        this.dom.joyBase.style.left = pt.x + 'px';
        this.dom.joyBase.style.top = pt.y + 'px';
        this.dom.joyKnob.style.transform = 'translate(0px, 0px)';
        this.dom.joyBase.classList.remove('hidden');
      });

      window.addEventListener('pointermove', (e) => {
        if (!this.joystick.active || e.pointerId !== this.joystick.pointerId) return;
        const pt = this.landscape.screenToStage(e.clientX, e.clientY);
        let vx = pt.x - this.joystick.originX;
        let vy = pt.y - this.joystick.originY;
        const dist = Math.hypot(vx, vy);
        const maxR = this.joystick.maxRadius;

        if (dist > maxR) {
          vx = (vx / dist) * maxR;
          vy = (vy / dist) * maxR;
        }

        this.joystick.dx = vx / maxR;
        this.joystick.dy = vy / maxR;
        this.dom.joyKnob.style.transform = `translate(${vx.toFixed(1)}px, ${vy.toFixed(1)}px)`;
      });

      const endPointer = (e) => {
        if (this.joystick.active && e.pointerId === this.joystick.pointerId) {
          this._resetJoystick();
        }
      };
      window.addEventListener('pointerup', endPointer);
      window.addEventListener('pointercancel', endPointer);
      window.addEventListener('blur', () => {
        this._resetJoystick();
        this.keys = {};
      });
    }

    _resetJoystick() {
      this.joystick.active = false;
      this.joystick.pointerId = null;
      this.joystick.dx = 0;
      this.joystick.dy = 0;
      this.dom.joyBase.classList.add('hidden');
      this.dom.joyKnob.style.transform = 'translate(0px, 0px)';
    }

    /* =========================================================
       6. LOADING SEQUENCE (0% -> 100% in 3.0s)
       ========================================================= */
    _startLoadingSequence() {
      this.state = 'LOADING';
      this.moneyFX.setActive(true);
      this._setActiveScreen('screenLoading');

      const tips = [
        'Counting $100 stacks & opening vault...',
        'Sculpting 25 golden 3D bananas...',
        'Lacing up gorilla boxing gloves...',
        'Preparing 50 Money Royale arenas!'
      ];

      let threeReady = false;
      let threeError = null;
      loadThreeJS()
        .then((THREE) => {
          this.THREE = THREE;
          this._initThreeEngine();
          threeReady = true;
        })
        .catch((err) => {
          threeError = err;
        });

      const startT = performance.now();
      const tickLoad = () => {
        const elapsed = performance.now() - startT;
        let pct = Math.min(100, (elapsed / LOADING_DURATION_MS) * 100);
        // Hold at 96% if Three.js CDN is still downloading
        if (!threeReady && !threeError && pct > 96) {
          pct = 96;
        }

        const intPct = Math.floor(pct);
        this.dom.loadingFill.style.width = pct.toFixed(1) + '%';
        this.dom.loadingPct.textContent = intPct + '%';
        const tipIdx = Math.min(tips.length - 1, Math.floor((pct / 100) * tips.length));
        this.dom.loadingTip.textContent = tips[tipIdx];

        if (threeError) {
          this.dom.errorMessage.textContent = threeError.message + ' Please check your internet connection and tap Retry.';
          this.dom.modalError.classList.remove('hidden');
          return;
        }

        if (elapsed >= LOADING_DURATION_MS && threeReady) {
          this.dom.loadingFill.style.width = '100%';
          this.dom.loadingPct.textContent = '100%';
          setTimeout(() => this.showMenuScreen(), 140);
          return;
        }
        requestAnimationFrame(tickLoad);
      };
      requestAnimationFrame(tickLoad);
    }

    _initThreeEngine() {
      if (this.renderer) return;
      const T = this.THREE;
      this.scene = new T.Scene();
      this.scene.background = new T.Color(0x38bdf8);

      this.camera = new T.PerspectiveCamera(42, this.landscape.stageW / this.landscape.stageH, 0.5, 180);
      this.camera.position.set(0, 19, 17);
      this.camera.lookAt(0, 0, 0);

      this.renderer = new T.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
      this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
      this.renderer.setSize(this.landscape.stageW, this.landscape.stageH, false);
      this.renderer.shadowMap.enabled = true;
      this.renderer.shadowMap.type = T.PCFSoftShadowMap;
      this.dom.canvasWrap.innerHTML = '';
      this.dom.canvasWrap.appendChild(this.renderer.domElement);

      // Lighting
      this.hemiLight = new T.HemisphereLight(0xffffff, 0x166534, 0.88);
      this.scene.add(this.hemiLight);

      this.dirLight = new T.DirectionalLight(0xfffbeb, 1.05);
      this.dirLight.position.set(16, 30, 14);
      this.dirLight.castShadow = true;
      this.dirLight.shadow.mapSize.width = 1024;
      this.dirLight.shadow.mapSize.height = 1024;
      const d = 36;
      this.dirLight.shadow.camera.left = -d;
      this.dirLight.shadow.camera.right = d;
      this.dirLight.shadow.camera.top = d;
      this.dirLight.shadow.camera.bottom = -d;
      this.dirLight.shadow.camera.near = 2;
      this.dirLight.shadow.camera.far = 90;
      this.dirLight.shadow.bias = -0.0005;
      this.scene.add(this.dirLight);

      this.arenaGroup = new T.Group();
      this.entityGroup = new T.Group();
      this.fxGroup = new T.Group();
      this.scene.add(this.arenaGroup, this.entityGroup, this.fxGroup);

      this.assets = new AssetFactory(T);
    }

    /* =========================================================
       7. SCREEN MANAGEMENT (MENU / 50 LEVELS / GAME)
       ========================================================= */
    _setActiveScreen(key) {
      this.dom.screenLoading.classList.remove('active');
      this.dom.screenMenu.classList.remove('active');
      this.dom.screenLevels.classList.remove('active');
      if (key && this.dom[key]) {
        this.dom[key].classList.add('active');
      }
    }

    _updateMenuMeta() {
      const unlockedCount = this.save.allUnlocked ? 50 : this.save.unlocked;
      this.dom.menuProgressText.textContent = `UNLOCKED: ${unlockedCount} / 50`;
      this.dom.btnPlayLabel.textContent = `PLAY LEVEL ${this.save.currentLevel}`;
    }

    showMenuScreen() {
      this.levelSessionId++;
      this.state = 'MENU';
      this._resetJoystick();
      this._clearOverheadTags();
      this.dom.hud.classList.add('hidden');
      this.dom.modalPause.classList.add('hidden');
      this.dom.modalVictory.classList.add('hidden');
      this.dom.modalDefeat.classList.add('hidden');
      this.moneyFX.setActive(true);
      this._updateMenuMeta();
      this._setActiveScreen('screenMenu');
    }

    showLevelsScreen() {
      this.levelSessionId++;
      this.state = 'LEVELS';
      this._resetJoystick();
      this._clearOverheadTags();
      this.dom.hud.classList.add('hidden');
      this.moneyFX.setActive(false);
      this._setActiveScreen('screenLevels');
      this._renderLevelsUI();
    }

    _renderLevelsUI() {
      // Chapter tabs
      this.dom.chapterTabs.innerHTML = '';
      global.GAME_CHAPTERS.forEach((ch) => {
        const btn = document.createElement('button');
        btn.className = 'chapter-tab' + (ch.id === this.selectedChapter ? ' active' : '');
        btn.textContent = ch.short;
        btn.addEventListener('click', () => {
          this.sound.playClick();
          this.selectedChapter = ch.id;
          this._renderLevelsUI();
        });
        this.dom.chapterTabs.appendChild(btn);
      });

      const activeCh = global.GAME_CHAPTERS[this.selectedChapter - 1];
      this.dom.levelsChapterName.textContent = activeCh.name;
      this.dom.btnUnlockAll.textContent = this.save.allUnlocked ? '✅ ALL 50 UNLOCKED' : '🔓 UNLOCK ALL 50';

      // 10 levels for selected chapter (5x2 zero-scroll grid)
      this.dom.levelsGrid.innerHTML = '';
      const startId = (this.selectedChapter - 1) * 10 + 1;
      for (let id = startId; id < startId + 10; id++) {
        const cfg = global.GAME_LEVELS[id - 1];
        const unlocked = this.save.allUnlocked || id <= this.save.unlocked;
        const completed = this.save.completed.includes(id);

        const tile = document.createElement('button');
        tile.className = 'level-tile'
          + (unlocked ? '' : ' locked')
          + (completed ? ' completed' : '')
          + (id === this.save.currentLevel ? ' current' : '');

        tile.innerHTML = `
          ${completed ? '<span class="level-crown">👑</span>' : (unlocked ? '' : '<span class="level-crown">🔒</span>')}
          <span class="level-num">${id}</span>
          <span class="level-meta">${cfg.rivals.length} 🦍 &bull; ${id % 10 === 0 ? 'BOSS' : 'ARENA'}</span>
        `;

        if (unlocked) {
          tile.addEventListener('click', () => {
            this.sound.playClick();
            this.sound.startMusic();
            this.startLevel(id);
          });
        }
        this.dom.levelsGrid.appendChild(tile);
      }
    }

    /* =========================================================
       8. LEVEL SETUP & ARENA BUILDER
       ========================================================= */
    startLevel(levelId) {
      const cfg = global.GAME_LEVELS[Math.max(0, Math.min(49, levelId - 1))];
      this.currentLevelCfg = cfg;
      this.save.currentLevel = cfg.id;
      writeSave(this.save);

      this.levelSessionId++;
      this.playerKOs = 0;
      this.cameraShake = 0;
      this._resetJoystick();

      // Hide screens & modals
      this._setActiveScreen(null);
      this.moneyFX.setActive(false);
      this.dom.modalPause.classList.add('hidden');
      this.dom.modalVictory.classList.add('hidden');
      this.dom.modalDefeat.classList.add('hidden');
      this.dom.hud.classList.remove('hidden');
      this.dom.toastContainer.innerHTML = '';

      // Clear previous Three.js objects
      this._clearGroup(this.arenaGroup);
      this._clearGroup(this.entityGroup);
      this._clearGroup(this.fxGroup);
      this._clearOverheadTags();

      this.bananas = [];
      this.rivals = [];
      this.effects = [];
      this.flyingBananas = [];

      // Build themed rooftop arena
      this._buildArena(cfg);

      // Spawn Player at center
      this.player = this._spawnFighter({
        id: 'player',
        name: 'YOU',
        isPlayer: true,
        x: 0,
        z: 0,
        bananas: cfg.playerStartBananas,
        speed: 7.4,
        aggression: 0,
        shirtColor: 0x16a34a,
        gloveColor: 0xfacc15
      });

      // Spawn Rivals in a balanced perimeter ring
      const spawnDist = cfg.arenaHalf * 0.68;
      cfg.rivals.forEach((rc, i) => {
        const angle = (i / cfg.rivals.length) * Math.PI * 2 + 0.4;
        const f = this._spawnFighter({
          id: 'rival_' + i,
          name: rc.name,
          isPlayer: false,
          x: Math.cos(angle) * spawnDist,
          z: Math.sin(angle) * spawnDist,
          bananas: rc.startBananas,
          speed: rc.speed,
          aggression: rc.aggression,
          shirtColor: rc.shirtColor,
          gloveColor: rc.gloveColor
        });
        this.rivals.push(f);
      });

      // Spawn exactly 25 sculpted 3D bananas
      for (let i = 0; i < STAGE_BANANA_COUNT; i++) {
        this._spawnOneBanana(false);
      }

      // Snap camera smoothly above player
      this.camPos.x = 0;
      this.camPos.y = 18.5;
      this.camPos.z = 16.5;

      this.state = 'PLAYING';
      this._updateHUD();
      this._showToast(`LEVEL ${cfg.id}: ${cfg.title.toUpperCase()}`, 'gold');
    }

    _clearGroup(group) {
      while (group.children.length > 0) {
        group.remove(group.children[0]);
      }
    }

    _clearOverheadTags() {
      this.dom.overheadLayer.innerHTML = '';
    }

    _buildArena(cfg) {
      const T = this.THREE;
      const half = cfg.arenaHalf;
      const size = half * 2;
      const theme = cfg.theme;

      this.scene.background = new T.Color(theme.sky);
      this.scene.fog = new T.Fog(theme.fog, 38, 105);
      this.hemiLight.color.setHex(theme.ambient);

      // Rooftop Main Platform
      const slabGeo = new T.BoxGeometry(size + 0.8, 3.0, size + 0.8);
      const slabMat = new T.MeshStandardMaterial({ color: theme.building, roughness: 0.7 });
      const slab = new T.Mesh(slabGeo, slabMat);
      slab.position.y = -1.55;
      slab.receiveShadow = true;
      this.arenaGroup.add(slab);

      // Crisp Checkerboard Turf Top
      const tileCount = 8;
      const tileSize = size / tileCount;
      const matA = new T.MeshStandardMaterial({ color: theme.ground, roughness: 0.78 });
      const matB = new T.MeshStandardMaterial({ color: theme.groundAlt, roughness: 0.78 });
      const tileGeo = new T.PlaneGeometry(tileSize, tileSize);
      tileGeo.rotateX(-Math.PI / 2);

      for (let ix = 0; ix < tileCount; ix++) {
        for (let iz = 0; iz < tileCount; iz++) {
          const tile = new T.Mesh(tileGeo, (ix + iz) % 2 === 0 ? matA : matB);
          tile.position.set(-half + (ix + 0.5) * tileSize, 0.01, -half + (iz + 0.5) * tileSize);
          tile.receiveShadow = true;
          this.arenaGroup.add(tile);
        }
      }

      // Golden Center Boxing Ring Circle
      const ringGeo = new T.RingGeometry(3.6, 3.95, 40);
      ringGeo.rotateX(-Math.PI / 2);
      const ringMat = new T.MeshBasicMaterial({ color: theme.rim, transparent: true, opacity: 0.55 });
      const centerRing = new T.Mesh(ringGeo, ringMat);
      centerRing.position.y = 0.03;
      this.arenaGroup.add(centerRing);

      // Safety Rim Rails around all 4 edges (prevents visual edge glitches)
      const rimMat = new T.MeshStandardMaterial({
        color: theme.rim,
        metalness: 0.45,
        roughness: 0.35
      });
      const railThickness = 0.55;
      const railHeight = 0.58;
      const rails = [
        [size + railThickness, railHeight, railThickness, 0, railHeight / 2, -half - railThickness / 2],
        [size + railThickness, railHeight, railThickness, 0, railHeight / 2, half + railThickness / 2],
        [railThickness, railHeight, size + railThickness, -half - railThickness / 2, railHeight / 2, 0],
        [railThickness, railHeight, size + railThickness, half + railThickness / 2, railHeight / 2, 0]
      ];
      rails.forEach(([w, h, d, x, y, z]) => {
        const m = new T.Mesh(new T.BoxGeometry(w, h, d), rimMat);
        m.position.set(x, y, z);
        m.castShadow = true;
        m.receiveShadow = true;
        this.arenaGroup.add(m);
      });

      // Corner Gold Bollard Posts
      const postGeo = new T.CylinderGeometry(0.42, 0.48, 1.35, 10);
      [[-half, -half], [half, -half], [-half, half], [half, half]].forEach(([cx, cz]) => {
        const post = new T.Mesh(postGeo, rimMat);
        post.position.set(cx, 0.65, cz);
        post.castShadow = true;
        this.arenaGroup.add(post);
      });

      // Background City Skyline Blocks for depth
      const bldgMat = new T.MeshStandardMaterial({ color: theme.building, roughness: 0.85 });
      for (let i = 0; i < 18; i++) {
        const ang = (i / 18) * Math.PI * 2;
        const dist = half + 14 + (i % 3) * 6;
        const bh = 10 + (i % 5) * 6;
        const bw = 5 + (i % 3) * 2.5;
        const bldg = new T.Mesh(new T.BoxGeometry(bw, bh, bw), bldgMat);
        bldg.position.set(Math.cos(ang) * dist, -bh / 2 + 2, Math.sin(ang) * dist);
        this.arenaGroup.add(bldg);
      }
    }

    _spawnFighter(cfg) {
      const rig = this.assets.createMonkeyFighter(cfg);
      rig.root.position.set(cfg.x, 0, cfg.z);
      this.entityGroup.add(rig.root);

      const tag = document.createElement('div');
      tag.className = 'overhead-tag' + (cfg.isPlayer ? ' is-player' : '');
      this.dom.overheadLayer.appendChild(tag);

      const stage = getStageForBananas(cfg.bananas);
      const fighter = {
        id: cfg.id,
        name: cfg.name,
        isPlayer: cfg.isPlayer,
        rig,
        tag,
        x: cfg.x,
        z: cfg.z,
        vx: 0,
        vz: 0,
        kbX: 0,
        kbZ: 0,
        facing: 0,
        bananas: cfg.bananas,
        stageLevel: stage.level,
        targetScale: stage.scale,
        currentScale: stage.scale,
        radius: stage.radius,
        baseSpeed: cfg.speed,
        aggression: cfg.aggression,
        shieldTimer: cfg.isPlayer ? 1.0 : 0.6,
        punchCooldown: 0,
        punchAnim: 0,
        walkPhase: Math.random() * Math.PI * 2,
        alive: true,
        eliminating: false,
        elimTimer: 0,
        aiDecisionTimer: 0,
        aiTargetX: cfg.x,
        aiTargetZ: cfg.z
      };

      this._applyStageVisuals(fighter, false);
      return fighter;
    }

    _applyStageVisuals(fighter, announce) {
      const newStage = getStageForBananas(fighter.bananas);
      const oldLevel = fighter.stageLevel;
      fighter.stageLevel = newStage.level;
      fighter.targetScale = newStage.scale;
      fighter.radius = newStage.radius;

      // Stage 1: tail visible; Stage 2-4: gorilla form (no tail)
      fighter.rig.tail.visible = newStage.level === 1;
      // Stage 3-4: Silverback patch
      fighter.rig.silverPatch.visible = newStage.level >= 3;
      // Stage 4: Alpha King Crown
      fighter.rig.crown.visible = newStage.level >= 4;

      if (announce && newStage.level !== oldLevel) {
        const up = newStage.level > oldLevel;
        this._spawnLightBeam(fighter.x, fighter.z, up ? 0xfacc15 : 0xef4444);
        if (fighter.isPlayer) {
          if (up) {
            this.sound.playStageUp();
            this._showToast(`⚡ STAGE UP! ${newStage.name}`, 'gold');
          } else {
            this.sound.playStageDown();
            this._showToast(`⬇ STAGE DOWN! ${newStage.name}`, 'red');
          }
        }
      }
    }

    _spawnOneBanana(withPopFX) {
      const half = this.currentLevelCfg.arenaHalf - 1.65;
      let bx = 0;
      let bz = 0;

      // Pick a clean open position away from fighters and existing bananas
      for (let attempt = 0; attempt < 24; attempt++) {
        const cx = (Math.random() * 2 - 1) * half;
        const cz = (Math.random() * 2 - 1) * half;
        let ok = true;

        if (this.player && Math.hypot(cx - this.player.x, cz - this.player.z) < 2.6) {
          ok = false;
        }
        if (ok) {
          for (let i = 0; i < this.bananas.length; i++) {
            const b = this.bananas[i];
            if (!b.collected && Math.hypot(cx - b.x, cz - b.z) < 1.8) {
              ok = false;
              break;
            }
          }
        }
        bx = cx;
        bz = cz;
        if (ok) break;
      }

      const meshPack = this.assets.createBananaPickup();
      meshPack.root.position.set(bx, 0, bz);
      if (withPopFX) {
        meshPack.root.scale.setScalar(0.05);
        this._spawnSparkRing(bx, bz, 0xfacc15);
      }
      this.entityGroup.add(meshPack.root);

      this.bananas.push({
        x: bx,
        z: bz,
        meshPack,
        phase: Math.random() * Math.PI * 2,
        spawnPop: withPopFX ? 0 : 1,
        collected: false
      });
    }

    /* =========================================================
       9. VISUAL EFFECTS (LIGHT BEAMS, SPARK RINGS, FLYING BANANAS)
       ========================================================= */
    _spawnSparkRing(x, z, colorHex) {
      const T = this.THREE;
      const mat = new T.MeshBasicMaterial({
        color: colorHex,
        transparent: true,
        opacity: 0.95,
        side: T.DoubleSide,
        depthWrite: false
      });
      const mesh = new T.Mesh(this.assets.sparkRingGeo, mat);
      mesh.position.set(x, 0.08, z);
      this.fxGroup.add(mesh);
      this.effects.push({ type: 'ring', mesh, mat, age: 0, maxAge: 0.42 });
    }

    _spawnLightBeam(x, z, colorHex) {
      const T = this.THREE;
      const geo = new T.CylinderGeometry(1.15, 1.35, 14, 16, 1, true);
      const mat = new T.MeshBasicMaterial({
        color: colorHex,
        transparent: true,
        opacity: 0.7,
        side: T.DoubleSide,
        depthWrite: false
      });
      const mesh = new T.Mesh(geo, mat);
      mesh.position.set(x, 7, z);
      this.fxGroup.add(mesh);
      this.effects.push({ type: 'beam', mesh, mat, geo, age: 0, maxAge: 0.55 });
    }

    _spawnFlyingTransferBananas(fromX, fromZ, targetFighter, count) {
      const num = Math.min(10, Math.max(4, count));
      for (let i = 0; i < num; i++) {
        const mesh = this.assets.createFlyingBananaMesh();
        mesh.position.set(fromX, 1.4, fromZ);
        this.fxGroup.add(mesh);
        this.flyingBananas.push({
          mesh,
          startX: fromX + (Math.random() - 0.5) * 1.2,
          startZ: fromZ + (Math.random() - 0.5) * 1.2,
          target: targetFighter,
          age: -i * 0.035,
          duration: 0.48 + Math.random() * 0.14,
          arcHeight: 3.4 + Math.random() * 1.8
        });
      }
    }

    _showToast(text, style) {
      const el = document.createElement('div');
      el.className = 'toast-pop ' + (style || 'gold');
      el.textContent = text;
      this.dom.toastContainer.appendChild(el);
      const sid = this.levelSessionId;
      setTimeout(() => {
        if (el.parentNode) el.parentNode.removeChild(el);
        if (sid !== this.levelSessionId) return;
      }, 1400);
    }

    /* =========================================================
       10. MAIN GAMEPLAY SIMULATION LOOP
       ========================================================= */
    _loop(now) {
      const dt = Math.min(0.05, Math.max(0.001, (now - this.lastTime) / 1000));
      this.lastTime = now;
      this.elapsed += dt;

      if (this.moneyFX.active) {
        this.moneyFX.updateAndDraw(dt, this.elapsed);
      }

      if (this.state === 'PLAYING') {
        this._updateGameplay(dt);
      }

      if (this.renderer && this.scene && this.camera && (this.state === 'PLAYING' || this.state === 'PAUSED' || this.state === 'VICTORY' || this.state === 'DEFEAT')) {
        this.renderer.render(this.scene, this.camera);
        this._updateOverheadTags();
      }

      requestAnimationFrame((t) => this._loop(t));
    }

    _updateGameplay(dt) {
      const arenaHalf = this.currentLevelCfg.arenaHalf;

      // 1. Player Movement (Joystick + Keyboard)
      let inX = 0;
      let inZ = 0;
      if (this.joystick.active) {
        inX = this.joystick.dx;
        inZ = this.joystick.dy;
      } else {
        if (this.keys['ArrowLeft'] || this.keys['KeyA']) inX -= 1;
        if (this.keys['ArrowRight'] || this.keys['KeyD']) inX += 1;
        if (this.keys['ArrowUp'] || this.keys['KeyW']) inZ -= 1;
        if (this.keys['ArrowDown'] || this.keys['KeyS']) inZ += 1;
      }
      const inLen = Math.hypot(inX, inZ);
      if (inLen > 1) {
        inX /= inLen;
        inZ /= inLen;
      }

      if (this.player && this.player.alive) {
        const p = this.player;
        const speedBonus = 1 + (p.stageLevel - 1) * 0.04;
        p.vx = inX * p.baseSpeed * speedBonus;
        p.vz = inZ * p.baseSpeed * speedBonus;
        this._stepFighter(p, dt, arenaHalf);
      }

      // 2. AI Rivals Movement & Decision Making
      for (let i = 0; i < this.rivals.length; i++) {
        const r = this.rivals[i];
        if (!r.alive) {
          if (r.eliminating) {
            r.elimTimer += dt;
            r.rig.root.position.y += 14 * dt;
            r.rig.root.rotation.y += 12 * dt;
            r.rig.root.rotation.x += 8 * dt;
            const s = Math.max(0.01, 1 - r.elimTimer * 1.4);
            r.rig.root.scale.setScalar(s);
            if (r.elimTimer > 0.72) {
              r.eliminating = false;
              r.rig.root.visible = false;
              r.tag.style.display = 'none';
            }
          }
          continue;
        }
        this._updateAI(r, dt, arenaHalf);
        this._stepFighter(r, dt, arenaHalf);
      }

      // 3. Bananas Animation & Instant 1-for-1 Collection
      const allAlive = [this.player, ...this.rivals].filter((f) => f && f.alive);
      let newlyCollectedCount = 0;

      for (let i = this.bananas.length - 1; i >= 0; i--) {
        const b = this.bananas[i];
        if (b.collected) continue;

        // Pop-in animation on freshly spawned banana
        if (b.spawnPop < 1) {
          b.spawnPop = Math.min(1, b.spawnPop + dt * 5.2);
          const overshoot = 1 + Math.sin(b.spawnPop * Math.PI) * 0.25;
          b.meshPack.root.scale.setScalar(Math.min(1.25, b.spawnPop * overshoot));
          if (b.spawnPop >= 1) b.meshPack.root.scale.setScalar(1);
        }

        // Gentle hover & rotation
        b.meshPack.visual.rotation.y = this.elapsed * 2.1 + b.phase;
        b.meshPack.visual.position.y = 0.84 + Math.sin(this.elapsed * 3.6 + b.phase) * 0.14;

        // Pickup check
        for (let j = 0; j < allAlive.length; j++) {
          const f = allAlive[j];
          const pickupDist = f.radius + 0.62;
          if (Math.hypot(f.x - b.x, f.z - b.z) <= pickupDist) {
            b.collected = true;
            this.entityGroup.remove(b.meshPack.root);
            this.bananas.splice(i, 1);
            newlyCollectedCount++;

            f.bananas += 1;
            this._applyStageVisuals(f, true);
            this._spawnSparkRing(b.x, b.z, 0xfef08a);

            if (f.isPlayer) {
              this.sound.playPickup();
            }
            break;
          }
        }
      }

      // Immediately refill exact 1-for-1 so 25 bananas stay on stage at all times!
      for (let k = 0; k < newlyCollectedCount; k++) {
        this._spawnOneBanana(true);
      }

      // 4. Fighter-vs-Fighter Boxing Combat (10-Banana Wager)
      for (let i = 0; i < allAlive.length; i++) {
        for (let j = i + 1; j < allAlive.length; j++) {
          const a = allAlive[i];
          const b = allAlive[j];
          if (!a.alive || !b.alive) continue;

          const dx = b.x - a.x;
          const dz = b.z - a.z;
          const dist = Math.hypot(dx, dz);
          const minDist = a.radius + b.radius;

          if (dist < minDist) {
            // Finite per-frame collision separation (zero teleport/edge glitches)
            const nx = dist > 0.001 ? dx / dist : 1;
            const nz = dist > 0.001 ? dz / dist : 0;
            const overlap = Math.min(0.6, (minDist - dist) * 0.55);
            a.x -= nx * overlap;
            a.z -= nz * overlap;
            b.x += nx * overlap;
            b.z += nz * overlap;
            this._clampFighterToArena(a, arenaHalf);
            this._clampFighterToArena(b, arenaHalf);

            // Trigger Boxing Clash if cooldown ready & neither shielded
            if (a.punchCooldown <= 0 && b.punchCooldown <= 0 && a.shieldTimer <= 0 && b.shieldTimer <= 0) {
              this._resolveBoxingClash(a, b, nx, nz);
            }
          }
        }
      }

      // 5. Update Ring Colors on AI Rivals relative to Player
      if (this.player) {
        for (let i = 0; i < this.rivals.length; i++) {
          const r = this.rivals[i];
          if (!r.alive) continue;
          if (r.bananas < this.player.bananas) {
            r.rig.ringMat.color.setHex(0x4ade80); // Green = beatable!
          } else if (r.bananas > this.player.bananas) {
            r.rig.ringMat.color.setHex(0xf87171); // Red = danger!
          } else {
            r.rig.ringMat.color.setHex(0xfacc15); // Gold = equal clash
          }
        }
      }

      // 6. Update Visual Effects & Flying 3D Bananas
      this._updateEffects(dt);

      // 7. Critically-Damped Isometric Camera Follow
      if (this.player) {
        const targetX = this.player.x * 0.78;
        const targetZ = this.player.z * 0.78 + 16.2;
        const targetY = 17.5 + (this.player.stageLevel - 1) * 1.15;
        const smooth = 1 - Math.exp(-6.5 * dt);
        this.camPos.x += (targetX - this.camPos.x) * smooth;
        this.camPos.y += (targetY - this.camPos.y) * smooth;
        this.camPos.z += (targetZ - this.camPos.z) * smooth;

        let sx = 0, sy = 0;
        if (this.cameraShake > 0) {
          this.cameraShake = Math.max(0, this.cameraShake - dt * 3.8);
          sx = (Math.random() - 0.5) * this.cameraShake * 1.1;
          sy = (Math.random() - 0.5) * this.cameraShake * 1.1;
        }
        this.camera.position.set(this.camPos.x + sx, this.camPos.y + sy, this.camPos.z);
        this.camera.lookAt(this.camPos.x * 0.9, 0.8, this.camPos.z - 15.5);
      }

      this._updateHUD();
    }

    _stepFighter(f, dt, arenaHalf) {
      if (f.shieldTimer > 0) f.shieldTimer = Math.max(0, f.shieldTimer - dt);
      if (f.punchCooldown > 0) f.punchCooldown = Math.max(0, f.punchCooldown - dt);
      if (f.punchAnim > 0) f.punchAnim = Math.max(0, f.punchAnim - dt * 3.4);

      // Decay knockback smoothly
      const kbDecay = Math.exp(-7.5 * dt);
      f.kbX *= kbDecay;
      f.kbZ *= kbDecay;

      // Apply movement independently on X and Z with safe margin clamping
      f.x += (f.vx + f.kbX) * dt;
      f.z += (f.vz + f.kbZ) * dt;
      this._clampFighterToArena(f, arenaHalf);

      // Smooth scale spring for evolution transitions
      f.currentScale += (f.targetScale - f.currentScale) * Math.min(1, dt * 8.5);
      f.rig.model.scale.setScalar(f.currentScale);
      f.rig.groundRing.scale.setScalar(f.currentScale);
      f.rig.shieldMesh.scale.setScalar(f.currentScale * 1.05);
      f.rig.shieldMesh.visible = f.shieldTimer > 0;
      if (f.shieldTimer > 0) {
        f.rig.shieldMesh.rotation.y += dt * 3.2;
      }

      // Smooth facing rotation
      const spd = Math.hypot(f.vx, f.vz);
      if (spd > 0.25) {
        const desired = Math.atan2(f.vx, f.vz);
        let diff = desired - f.facing;
        while (diff > Math.PI) diff -= Math.PI * 2;
        while (diff < -Math.PI) diff += Math.PI * 2;
        f.facing += diff * Math.min(1, dt * 13);
        f.walkPhase += dt * (7.5 + spd * 0.7);
      }

      // Articulated walk & punch animations
      const stride = spd > 0.25 ? Math.sin(f.walkPhase) * 0.55 : 0;
      f.rig.leftLegPivot.rotation.x = stride;
      f.rig.rightLegPivot.rotation.x = -stride;

      if (f.punchAnim > 0) {
        const pSwing = Math.sin(f.punchAnim * Math.PI) * 1.45;
        f.rig.rightArmPivot.rotation.x = -pSwing;
        f.rig.leftArmPivot.rotation.x = -pSwing * 0.5;
        f.rig.bodyGroup.rotation.y = pSwing * 0.35;
      } else {
        f.rig.leftArmPivot.rotation.x = -stride * 0.75;
        f.rig.rightArmPivot.rotation.x = stride * 0.75;
        f.rig.bodyGroup.rotation.y = 0;
      }

      // Subtle bounce while running
      const bounceY = spd > 0.25 ? Math.abs(Math.sin(f.walkPhase)) * 0.14 : 0;
      f.rig.root.position.set(f.x, bounceY, f.z);
      f.rig.model.rotation.y = f.facing;
    }

    _clampFighterToArena(f, arenaHalf) {
      const safeLimit = Math.max(2, arenaHalf - f.radius - 0.55);
      if (f.x < -safeLimit) { f.x = -safeLimit; if (f.kbX < 0) f.kbX = 0; }
      if (f.x > safeLimit)  { f.x = safeLimit;  if (f.kbX > 0) f.kbX = 0; }
      if (f.z < -safeLimit) { f.z = -safeLimit; if (f.kbZ < 0) f.kbZ = 0; }
      if (f.z > safeLimit)  { f.z = safeLimit;  if (f.kbZ > 0) f.kbZ = 0; }
    }

    _updateAI(r, dt, arenaHalf) {
      r.aiDecisionTimer -= dt;
      if (r.aiDecisionTimer <= 0) {
        r.aiDecisionTimer = 0.24 + Math.random() * 0.2;

        // 1. Check nearby stronger threat to evade
        let threat = null;
        let threatDist = 6.2;
        const others = [this.player, ...this.rivals];
        for (let i = 0; i < others.length; i++) {
          const o = others[i];
          if (!o || !o.alive || o === r || o.shieldTimer > 0) continue;
          const d = Math.hypot(o.x - r.x, o.z - r.z);
          if (o.bananas > r.bananas && d < threatDist) {
            threatDist = d;
            threat = o;
          }
        }

        if (threat) {
          const dx = r.x - threat.x;
          const dz = r.z - threat.z;
          const len = Math.hypot(dx, dz) || 1;
          r.aiTargetX = Math.max(-arenaHalf + 2, Math.min(arenaHalf - 2, r.x + (dx / len) * 6));
          r.aiTargetZ = Math.max(-arenaHalf + 2, Math.min(arenaHalf - 2, r.z + (dz / len) * 6));
        } else {
          // 2. Look for weaker prey if aggressive
          let prey = null;
          let preyDist = 8.5 * r.aggression + 2.5;
          if (r.shieldTimer <= 0) {
            for (let i = 0; i < others.length; i++) {
              const o = others[i];
              if (!o || !o.alive || o === r || o.shieldTimer > 0) continue;
              const d = Math.hypot(o.x - r.x, o.z - r.z);
              if (r.bananas > o.bananas && d < preyDist) {
                preyDist = d;
                prey = o;
              }
            }
          }

          if (prey) {
            r.aiTargetX = prey.x;
            r.aiTargetZ = prey.z;
          } else {
            // 3. Seek nearest banana on the 25-banana stage
            let bestB = null;
            let bestD = Infinity;
            for (let i = 0; i < this.bananas.length; i++) {
              const b = this.bananas[i];
              if (b.collected) continue;
              const d = Math.hypot(b.x - r.x, b.z - r.z);
              if (d < bestD) {
                bestD = d;
                bestB = b;
              }
            }
            if (bestB) {
              r.aiTargetX = bestB.x;
              r.aiTargetZ = bestB.z;
            }
          }
        }
      }

      const dx = r.aiTargetX - r.x;
      const dz = r.aiTargetZ - r.z;
      const dist = Math.hypot(dx, dz);
      if (dist > 0.2) {
        r.vx = (dx / dist) * r.baseSpeed;
        r.vz = (dz / dist) * r.baseSpeed;
      } else {
        r.vx = 0;
        r.vz = 0;
      }
    }

    /* =========================================================
       11. 10-BANANA WAGER COMBAT & UNDER-10 RESTART RULE
       ========================================================= */
    _resolveBoxingClash(a, b, nx, nz) {
      a.punchCooldown = PUNCH_COOLDOWN;
      b.punchCooldown = PUNCH_COOLDOWN;
      a.punchAnim = 1;
      b.punchAnim = 1;

      const midX = (a.x + b.x) * 0.5;
      const midZ = (a.z + b.z) * 0.5;
      this._spawnSparkRing(midX, midZ, 0xffffff);

      if (a.isPlayer || b.isPlayer) {
        this.sound.playPunch();
        this.cameraShake = 0.45;
      }

      // Equal count: dramatic punch-off bounce
      if (a.bananas === b.bananas) {
        a.kbX = -nx * 11;
        a.kbZ = -nz * 11;
        b.kbX = nx * 11;
        b.kbZ = nz * 11;
        if (a.isPlayer || b.isPlayer) {
          this._showToast('🥊 EVEN CLASH! GRAB MORE 🍌!', 'gold');
        }
        return;
      }

      const winner = a.bananas > b.bananas ? a : b;
      const loser = winner === a ? b : a;
      const dirX = winner === a ? nx : -nx;
      const dirZ = winner === a ? nz : -nz;

      if (winner.isPlayer || loser.isPlayer) {
        this.sound.playKO();
        this.cameraShake = 0.85;
      }

      // Case A: Player is the LOSER
      if (loser.isPlayer) {
        if (loser.bananas < KO_WAGER) {
          // UNDER 10 BANANAS -> INSTANT RESTART LEVEL!
          loser.alive = false;
          this._triggerDefeat(winner.name, loser.bananas);
          return;
        } else {
          // 10+ BANANAS -> Pay 10 bananas to winner & respawn with 2.5s golden shield
          loser.bananas -= KO_WAGER;
          winner.bananas += KO_WAGER;
          this._spawnFlyingTransferBananas(loser.x, loser.z, winner, KO_WAGER);
          this._applyStageVisuals(loser, true);
          this._applyStageVisuals(winner, false);

          loser.kbX = dirX * 14;
          loser.kbZ = dirZ * 14;
          loser.shieldTimer = RESPAWN_SHIELD_TIME;
          this._showToast(`💥 KO'D! -10 🍌 TO ${winner.name.toUpperCase()} (SHIELD 2.5s)`, 'red');
          return;
        }
      }

      // Case B: AI Rival is the LOSER
      winner.bananas += KO_WAGER;
      this._spawnFlyingTransferBananas(loser.x, loser.z, winner, KO_WAGER);
      this._applyStageVisuals(winner, true);

      if (loser.bananas < KO_WAGER) {
        // Rival had under 10 bananas -> ELIMINATED!
        loser.bananas = 0;
        loser.alive = false;
        loser.eliminating = true;
        loser.elimTimer = 0;

        if (winner.isPlayer) {
          this.playerKOs++;
          this._showToast(`🥊 ${loser.name.toUpperCase()} ELIMINATED! +10 🍌`, 'green');
        }
        this._checkVictoryCondition();
      } else {
        // Rival had 10+ bananas -> Pays 10 bananas & gets 2.5s shield
        loser.bananas -= KO_WAGER;
        this._applyStageVisuals(loser, false);
        loser.kbX = dirX * 14;
        loser.kbZ = dirZ * 14;
        loser.shieldTimer = RESPAWN_SHIELD_TIME;

        if (winner.isPlayer) {
          this.playerKOs++;
          this._showToast(`🥊 KO HIT! +10 🍌 FROM ${loser.name.toUpperCase()}`, 'green');
        }
      }
    }

    _checkVictoryCondition() {
      const aliveRivals = this.rivals.filter((r) => r.alive).length;
      if (aliveRivals > 0 || this.state !== 'PLAYING') return;

      this.state = 'VICTORY';
      this._resetJoystick();
      this.sound.playVictory();

      // Save progress
      const id = this.currentLevelCfg.id;
      if (!this.save.completed.includes(id)) {
        this.save.completed.push(id);
      }
      if (id + 1 > this.save.unlocked && id < 50) {
        this.save.unlocked = id + 1;
      }
      this.save.currentLevel = Math.min(50, id + 1);
      writeSave(this.save);

      // Billowing cloud transition into Victory Modal
      const sid = this.levelSessionId;
      this.dom.cloudTransition.classList.remove('hidden', 'active');
      void this.dom.cloudTransition.offsetWidth;
      this.dom.cloudTransition.classList.add('active');

      setTimeout(() => {
        if (sid !== this.levelSessionId) return;
        this.dom.victoryTitle.textContent = id === 50 ? 'ALL 50 LEVELS CONQUERED!' : `LEVEL ${id} CLEARED!`;
        this.dom.victoryBananas.textContent = `🍌 ${this.player.bananas}`;
        this.dom.victoryStage.textContent = `STAGE ${this.player.stageLevel}`;
        this.dom.victoryKos.textContent = `🥊 ${this.playerKOs}`;
        this.dom.btnVictoryNext.style.display = id >= 50 ? 'none' : 'inline-flex';
        this.dom.modalVictory.classList.remove('hidden');
      }, 620);

      setTimeout(() => {
        if (sid !== this.levelSessionId) return;
        this.dom.cloudTransition.classList.remove('active');
        this.dom.cloudTransition.classList.add('hidden');
      }, 1350);
    }

    _triggerDefeat(attackerName, remainingBananas) {
      this.state = 'DEFEAT';
      this._resetJoystick();
      this.sound.playDefeat();
      this.dom.defeatReason.textContent =
        `${attackerName} knocked you out while you only had ${remainingBananas} 🍌 (under 10 🍌). Restart and stack 10+ 🍌 fast!`;
      this.dom.modalDefeat.classList.remove('hidden');
    }

    /* =========================================================
       12. EFFECTS, HUD & OVERHEAD BADGES
       ========================================================= */
    _updateEffects(dt) {
      for (let i = this.effects.length - 1; i >= 0; i--) {
        const fx = this.effects[i];
        fx.age += dt;
        const t = fx.age / fx.maxAge;
        if (t >= 1) {
          this.fxGroup.remove(fx.mesh);
          fx.mat.dispose();
          if (fx.geo) fx.geo.dispose();
          this.effects.splice(i, 1);
          continue;
        }
        if (fx.type === 'ring') {
          const sc = 0.6 + t * 3.1;
          fx.mesh.scale.setScalar(sc);
          fx.mat.opacity = (1 - t) * 0.9;
        } else if (fx.type === 'beam') {
          const sc = 1.2 - t * 0.55;
          fx.mesh.scale.set(sc, 1, sc);
          fx.mat.opacity = (1 - t) * 0.72;
        }
      }

      for (let i = this.flyingBananas.length - 1; i >= 0; i--) {
        const fb = this.flyingBananas[i];
        fb.age += dt;
        if (fb.age < 0) continue;
        const t = fb.age / fb.duration;
        if (t >= 1) {
          this.fxGroup.remove(fb.mesh);
          this.flyingBananas.splice(i, 1);
          continue;
        }
        const tx = fb.target.x;
        const tz = fb.target.z;
        const px = fb.startX + (tx - fb.startX) * t;
        const pz = fb.startZ + (tz - fb.startZ) * t;
        const py = 1.3 + Math.sin(t * Math.PI) * fb.arcHeight;
        fb.mesh.position.set(px, py, pz);
        fb.mesh.rotation.y += dt * 11;
        fb.mesh.rotation.z += dt * 8;
      }
    }

    _updateHUD() {
      if (!this.player) return;
      const p = this.player;
      const stage = getStageForBananas(p.bananas);

      this.dom.hudLevelLabel.textContent = `LVL ${this.currentLevelCfg.id}`;
      this.dom.hudBananas.textContent = p.bananas;
      this.dom.hudStageName.textContent = stage.name;

      if (stage.level < 4) {
        const nextThresh = stage.level * STAGE_STEP;
        const prevThresh = (stage.level - 1) * STAGE_STEP;
        const pct = Math.max(0, Math.min(100, ((p.bananas - prevThresh) / STAGE_STEP) * 100));
        this.dom.hudStageNext.textContent = `${p.bananas} / ${nextThresh}`;
        this.dom.hudStageFill.style.width = pct.toFixed(1) + '%';
      } else {
        this.dom.hudStageNext.textContent = 'MAX STAGE';
        this.dom.hudStageFill.style.width = '100%';
      }

      const aliveRivals = this.rivals.filter((r) => r.alive).length;
      this.dom.hudRivals.textContent = `${aliveRivals} LEFT`;
      this.dom.hudStageBananas.textContent = `${this.bananas.length}/${STAGE_BANANA_COUNT}`;

      const underTen = p.bananas < KO_WAGER;
      this.dom.hudBananaPill.classList.toggle('danger', underTen);
      this.dom.hudDangerBanner.classList.toggle('hidden', !underTen);
    }

    _updateOverheadTags() {
      if (!this.camera || !this.player) return;
      const T = this.THREE;
      const vec = new T.Vector3();
      const all = [this.player, ...this.rivals];

      // Determine leader
      let maxB = -1;
      all.forEach((f) => {
        if (f && f.alive && f.bananas > maxB) maxB = f.bananas;
      });

      const w = this.landscape.stageW;
      const h = this.landscape.stageH;

      for (let i = 0; i < all.length; i++) {
        const f = all[i];
        if (!f || !f.alive) {
          if (f && f.tag) f.tag.style.display = 'none';
          continue;
        }
        vec.set(f.x, 2.55 * f.currentScale, f.z);
        vec.project(this.camera);

        if (vec.z > 1) {
          f.tag.style.display = 'none';
          continue;
        }

        const sx = (vec.x * 0.5 + 0.5) * w;
        const sy = (-vec.y * 0.5 + 0.5) * h;

        f.tag.style.display = 'flex';
        f.tag.style.left = sx.toFixed(1) + 'px';
        f.tag.style.top = sy.toFixed(1) + 'px';

        const crown = f.bananas === maxB && maxB > 0 ? '👑 ' : '';
        const shield = f.shieldTimer > 0 ? '🛡️ ' : '';
        f.tag.textContent = `${crown}${shield}${f.name} 🍌${f.bananas}`;

        if (!f.isPlayer) {
          f.tag.classList.remove('is-weaker', 'is-stronger', 'is-equal');
          if (f.bananas < this.player.bananas) f.tag.classList.add('is-weaker');
          else if (f.bananas > this.player.bananas) f.tag.classList.add('is-stronger');
          else f.tag.classList.add('is-equal');
        }
      }
    }
  }

  window.addEventListener('DOMContentLoaded', () => {
    global.__BK_GAME = new BananaKongGame();
  });
})(window);
