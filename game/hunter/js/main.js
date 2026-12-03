/**
 * HAUNTED DORM v4 — ST GAMES (stgames.online)
 * Upgraded 60FPS Engine: Tap-to-Walk + Joystick, Selected Green Tile Highlight,
 * Gun Range Ring, Live Minimap, Workshop Tech, Boss Frenzy & Full Firebase Room Sync!
 */
(function () {
  const $ = HDUI.$;

  let saveData = { badgerCoins: 75, wins: 0, charIndex: 0, playerName: "Satish", perks: {} };
  try { const raw = localStorage.getItem("stgames_haunted_dorm_save"); if (raw) saveData = Object.assign(saveData, JSON.parse(raw)); } catch (_) {}

  function persistSave() {
    localStorage.setItem("stgames_haunted_dorm_save", JSON.stringify(saveData));
    $("home-badger-coins").textContent = saveData.badgerCoins;
    $("home-wins").textContent = saveData.wins;
  }

  const game = {
    running: false, mode: "solo", phase: "countdown", speedMult: 1,
    countdown: HDConfig.COUNTDOWN_SECONDS, lastTickSec: 30,
    rooms: [], survivors: [], player: null, hunter: null,
    selectedSlot: null, // highlighted '+' tile or turret range preview!
    missionIndex: 0, missionDoneFlash: 0,
    camX: 0, camY: 0, camManual: false,
    showMinimap: true, lastEmoteTs: 0,
    shake: 0, syncTimer: 0, hudTimer: 0
  };
  window.onModalClosed = () => { game.selectedSlot = null; };

  const keys = {};
  const joy = { active: false, dx: 0, dy: 0, touchId: null };
  const drag = { active: false, moved: false, startX: 0, startY: 0, camStartX: 0, camStartY: 0 };

  const canvas = $("game-canvas");
  const ctx = canvas.getContext("2d", { alpha: false });
  const miniCanvas = $("minimap-canvas");
  const miniCtx = miniCanvas.getContext("2d");
  let viewW = window.innerWidth, viewH = window.innerHeight;

  function resizeCanvas() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    viewW = window.innerWidth; viewH = window.innerHeight;
    canvas.width = Math.floor(viewW * dpr);
    canvas.height = Math.floor(viewH * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }
  window.addEventListener("resize", resizeCanvas);

  // ================= ACTIONS =================
  game.claimRoom = function (survivor, room) {
    if (room.ownerId !== null) return false;
    room.ownerId = survivor.id;
    survivor.roomId = room.id;
    survivor.sleeping = true;
    survivor.path = [];
    const T = HDConfig.TILE_SIZE;
    survivor.x = (room.bed.c + 0.5) * T;
    survivor.y = (room.bed.r + 0.5) * T;

    let hpMult = 1.0;
    if (survivor.charIndex === 2) hpMult += 0.1;
    if (survivor.isPlayer && saveData.perks.perk_door) hpMult += 0.25;
    room.door.maxHp = Math.floor(HDConfig.DOORS[0].hp * hpMult);
    room.door.hp = room.door.maxHp;

    if (survivor.isPlayer) {
      HDAudio.play("build");
      $("btn-sleep-action").classList.add("hidden");
      $("joystick-zone").classList.add("hidden");
      completeMission(0);
    }
    return true;
  };

  game.upgradeBed = function (survivor, room) {
    const next = HDConfig.BEDS[room.bed.lv];
    if (!next || room.door.lv < next.reqDoor || survivor.gold < next.gold || survivor.power < next.power) return false;
    survivor.gold -= next.gold; survivor.power -= next.power;
    room.bed.lv = next.lv;
    const T = HDConfig.TILE_SIZE;
    HDEffects.spawnFloat((room.bed.c + 0.5) * T, room.bed.r * T, `Bed Lv.${next.lv}!`, "#5ef2a8");
    if (survivor.isPlayer) {
      if (next.lv >= 2) completeMission(2);
      if (next.lv >= 4) completeMission(4);
    }
    return true;
  };

  game.upgradeDoor = function (survivor, room, isFree) {
    const next = HDConfig.DOORS[room.door.lv];
    if (!next) return false;
    if (isFree) {
      if (room.door.freeUpgradeUsed) return false;
      room.door.freeUpgradeUsed = true;
    } else {
      if (survivor.gold < next.gold || survivor.power < next.power) return false;
      survivor.gold -= next.gold; survivor.power -= next.power;
    }
    room.door.lv = next.lv;
    let hpMult = 1.0;
    if (survivor.charIndex === 2) hpMult += 0.1;
    if (survivor.isPlayer && saveData.perks.perk_door) hpMult += 0.25;
    room.door.maxHp = Math.floor(next.hp * hpMult);
    room.door.hp = room.door.maxHp;
    room.door.broken = false;
    const T = HDConfig.TILE_SIZE;
    HDEffects.spawnFloat((room.door.c + 0.5) * T, room.door.r * T, `${next.name}!`, "#2ef2ff");
    if (survivor.isPlayer && next.lv >= 2) completeMission(1);
    return true;
  };

  game.buildInSlot = function (survivor, room, slot, type) {
    const def = HDConfig.BUILDINGS[type];
    if (!def || slot.building) return false;
    if (room.slots.filter((s) => s.building && s.building.type === type).length >= def.maxCount) return false;
    if (survivor.gold < def.gold || survivor.power < def.power) return false;
    survivor.gold -= def.gold; survivor.power -= def.power;
    slot.building = { type, lv: 1, cooldown: 0, angle: -Math.PI / 2, recoil: 0, investedGold: def.gold, investedPower: def.power };
    if (survivor.isPlayer) {
      if (room.slots.filter((s) => s.building && s.building.type === "turret").length >= 2) completeMission(3);
      if (type === "console") completeMission(5);
      if (type === "repair_bench") completeMission(6);
    }
    return true;
  };

  game.upgradeBuilding = function (survivor, b) {
    let next = b.type === "turret" ? HDConfig.TURRETS[b.lv] : (b.type === "console" ? HDConfig.CONSOLES[b.lv] : null);
    if (!next || survivor.gold < next.gold || survivor.power < next.power) return false;
    survivor.gold -= next.gold; survivor.power -= next.power;
    b.lv = next.lv;
    b.investedGold = (b.investedGold || 0) + next.gold;
    b.investedPower = (b.investedPower || 0) + next.power;
    return true;
  };

  game.hunterAttackDoor = function (room) {
    const T = HDConfig.TILE_SIZE;
    const dx = (room.door.c + 0.5) * T, dy = (room.door.r + 0.5) * T;
    HDAudio.play("hunter_slash", 130);
    HDEffects.spawnParticle(dx, dy, "slash", { size: 88, life: 0.3 });
    room.door.hitFlash = 0.22; room.door.shakeT = 0.25;

    if (game.player && game.player.roomId === room.id) { game.shake = 8; HDUI.flashDanger(); }

    if (room.slots.some((s) => s.building && s.building.type === "fridge")) game.hunter.slowTimer = 2.8;

    // Workshop Cryo Ghost Trap freezes Hunter in ice!
    const trapSlot = room.slots.find((s) => s.building && s.building.type === "ghost_trap" && s.building.cooldown <= 0);
    if (trapSlot && game.hunter.freezeTimer <= 0) {
      trapSlot.building.cooldown = 14;
      game.hunter.freezeTimer = 2.6;
      HDAudio.play("freeze");
      HDEffects.spawnFloat(game.hunter.x, game.hunter.y - 44, "FROZEN!", "#7af4ff");
      return;
    }

    if (room.door.shieldTimer <= 0 && !room.door.shieldUsed &&
        room.door.hp <= room.door.maxHp * 0.35 &&
        room.slots.some((s) => s.building && s.building.type === "energy_shield")) {
      room.door.shieldTimer = 3.8; room.door.shieldUsed = true;
      HDAudio.play("shield");
      HDEffects.spawnFloat(dx, dy - 18, "ENERGY SHIELD!", "#2ef2ff");
    }

    if (room.door.shieldTimer > 0) { HDEffects.spawnFloat(dx, dy - 10, "BLOCKED", "#2ef2ff"); return; }

    const dmg = Math.ceil(game.hunter.damage * (game.hunter.berserkTimer > 0 ? 1.25 : 1.0));
    room.door.hp = Math.max(0, room.door.hp - dmg);
    HDEffects.spawnFloat(dx, dy - 8, `-${dmg}`, "#ff4d5a");

    if (room.slots.some((s) => s.building && s.building.type === "thorns")) damageHunter(Math.ceil(dmg * 0.25));

    if (game.hunter.gainXp(1)) {
      HDAudio.play("hunter_levelup");
      HDEffects.spawnFloat(game.hunter.x, game.hunter.y - 44, `LEVEL UP! LV.${game.hunter.lv}`, "#ff4d5a");
    }

    if (room.door.hp <= 0) {
      room.door.broken = true;
      HDAudio.play("door_break");
      if (game.player && game.player.roomId === room.id) { HDUI.showToast("YOUR 3D DOOR SHATTERED!"); game.shake = 16; }
    }
  };

  game.eliminateSurvivor = function (survivor, room) {
    survivor.alive = false; survivor.sleeping = false;
    const rm = room || (survivor.roomId !== null ? game.rooms[survivor.roomId] : null);
    if (rm) rm.abandoned = true;
    HDAudio.play("door_break");
    HDEffects.spawnParticle(survivor.x, survivor.y, "slash", { size: 112, life: 0.48 });
    HDUI.showToast(`${survivor.name} was eliminated!`);
    if (survivor.isPlayer || game.survivors.every((s) => !s.alive)) endMatch(false);
  };

  function damageHunter(amount) {
    if (!game.hunter.spawned || game.phase !== "hunt") return;
    game.hunter.hp -= amount;
    if (game.hunter.hp <= 0) { game.hunter.hp = 0; completeMission(7); endMatch(true); }
  }

  function completeMission(idx) {
    if (game.missionIndex === idx) {
      game.missionDoneFlash = 1.2;
      setTimeout(() => { if (game.missionIndex === idx && game.missionIndex < HDConfig.MISSIONS.length - 1) game.missionIndex++; }, 850);
    }
  }

  function endMatch(won) {
    if (game.phase === "ended") return;
    game.phase = "ended"; game.running = false;
    HDAudio.play(won ? "victory" : "defeat");
    const reward = won ? 40 : 12;
    if (won) saveData.wins += 1;
    HDUI.showResult(won, reward, saveData.charIndex, (claimed) => {
      saveData.badgerCoins += claimed; persistSave();
      HDFirebase.leaveRoom(); HDUI.showScreen("home");
    });
  }

  // ================= START MATCH =================
  function startMatch(mode, roster) {
    game.mode = mode; game.phase = "countdown"; game.speedMult = 1;
    $("btn-speed-toggle").textContent = "1x"; $("btn-speed-toggle").classList.remove("fast");
    $("online-emote-bar").classList.toggle("hidden", mode !== "online");
    game.countdown = HDConfig.COUNTDOWN_SECONDS; game.lastTickSec = 30;
    game.missionIndex = 0; game.missionDoneFlash = 0; game.selectedSlot = null;
    game.camManual = false; game.shake = 0;
    HDEffects.clear(); HDMap.build();
    game.rooms = HDMap.getRooms();

    const T = HDConfig.TILE_SIZE;
    const spawnCenter = { x: 12.5 * T, y: 12.5 * T };
    game.survivors = [];

    roster.forEach((slot, i) => {
      const colOff = (i % 3 - 1) * 58, rowOff = Math.floor(i / 3) * 58 - 26;
      let startGold = 25, startPower = 0;
      if (slot.charIndex === 1) startGold += 10;
      if (slot.isPlayer && saveData.perks.perk_gold) startGold += 40;
      if (slot.isPlayer && saveData.perks.perk_power) startPower += 16;

      const s = new HDEntities.Survivor({
        id: slot.id, name: slot.name, charIndex: slot.charIndex,
        isPlayer: slot.isPlayer, isBot: slot.isBot,
        x: spawnCenter.x + colOff, y: spawnCenter.y + rowOff, startGold, startPower
      });
      game.survivors.push(s);
      if (slot.isPlayer) game.player = s;
    });

    const hName = HDConfig.HUNTER_NAMES[Math.floor(Math.random() * HDConfig.HUNTER_NAMES.length)];
    game.hunter = new HDEntities.DreamHunter(hName, 12.5 * T, 26.5 * T);

    game.camX = game.player.x - viewW / 2;
    game.camY = game.player.y - viewH / 2;
    $("center-countdown").textContent = "30";
    $("center-countdown").classList.remove("hidden");
    $("joystick-zone").classList.remove("hidden");
    HDUI.showScreen("game");
    resizeCanvas(); HDUI.renderHud(game);
    game.running = true; lastTime = performance.now();
    requestAnimationFrame(loop);
  }

  let lastTime = 0;
  function loop(now) {
    if (!game.running) return;
    const rawDt = Math.min(0.05, (now - lastTime) / 1000);
    lastTime = now;
    const dt = rawDt * (game.mode === "solo" ? game.speedMult : 1);
    update(dt);
    render();
    if (game.showMinimap) renderMinimap();
    requestAnimationFrame(loop);
  }

  function update(dt) {
    const T = HDConfig.TILE_SIZE;
    if (game.missionDoneFlash > 0) game.missionDoneFlash -= dt;
    if (game.shake > 0) game.shake = Math.max(0, game.shake - dt * 30);

    // 1. Countdown
    if (game.phase === "countdown") {
      game.countdown -= dt;
      const sec = Math.max(0, Math.ceil(game.countdown));
      $("center-countdown").textContent = sec;
      if (sec !== game.lastTickSec && sec <= 10 && sec > 0) HDAudio.play("countdown");
      game.lastTickSec = sec;
      if (game.countdown <= 0) {
        game.phase = "hunt";
        $("center-countdown").classList.add("hidden");
        game.hunter.spawned = true;
        HDAudio.play("hunter_enter");
        HDUI.showToast("The Dream Hunter entered the building", 3000);
        if (game.player && !game.player.sleeping) {
          const free = game.rooms.find((r) => r.ownerId === null);
          if (free) game.claimRoom(game.player, free);
        }
      }
    }

    // 2. Player Movement (Joystick / WASD / Tap-to-Walk Auto-Path!)
    const p = game.player;
    if (p && p.alive && !p.sleeping) {
      let mx = joy.dx, my = joy.dy;
      if (keys["ArrowUp"] || keys["KeyW"]) my -= 1;
      if (keys["ArrowDown"] || keys["KeyS"]) my += 1;
      if (keys["ArrowLeft"] || keys["KeyA"]) mx -= 1;
      if (keys["ArrowRight"] || keys["KeyD"]) mx += 1;
      const mag = Math.hypot(mx, my);
      if (mag > 0.08) {
        p.path = []; // manual input overrides tap-to-walk
        mx /= Math.max(1, mag); my /= Math.max(1, mag);
        const nx = p.x + mx * p.speed * dt, ny = p.y + my * p.speed * dt;
        if (HDMap.isWalkable(Math.floor(nx / T), Math.floor(p.y / T), false, -1)) p.x = nx;
        if (HDMap.isWalkable(Math.floor(p.x / T), Math.floor(ny / T), false, -1)) p.y = ny;
        p.walkBob += dt * 13;
      } else if (p.path && p.path.length > 0) {
        const next = { x: (p.path[0].c + 0.5) * T, y: (p.path[0].r + 0.5) * T };
        const dx = next.x - p.x, dy = next.y - p.y, dist = Math.hypot(dx, dy);
        if (dist < 10) p.path.shift();
        else { p.x += (dx / dist) * p.speed * dt; p.y += (dy / dist) * p.speed * dt; p.walkBob += dt * 13; }
      }

      const rm = HDMap.getRoomAt(Math.floor(p.x / T), Math.floor(p.y / T));
      if (rm && rm.ownerId === null) {
        if (Math.hypot((rm.bed.c + 0.5) * T - p.x, (rm.bed.r + 0.5) * T - p.y) < 46) game.claimRoom(p, rm);
        else { $("btn-sleep-action").classList.remove("hidden"); $("btn-sleep-action").onclick = () => game.claimRoom(p, rm); }
      } else $("btn-sleep-action").classList.add("hidden");
    }

    // 3. Survivors Income & AI
    game.survivors.forEach((s) => {
      if (!s.alive) return;
      if (s.isBot) HDAI.updateBotSurvivor(s, dt, game);
      if (s.repairCooldown > 0) s.repairCooldown = Math.max(0, s.repairCooldown - dt);
      if (s.repairActiveTimer > 0) {
        s.repairActiveTimer -= dt;
        const rm = game.rooms[s.roomId];
        if (rm && !rm.door.broken) {
          rm.door.hp = Math.min(rm.door.maxHp, rm.door.hp + rm.door.maxHp * 0.14 * dt);
          rm.door.repairAnim = 0.28;
        }
      }
      if (s.sleeping && s.roomId !== null) {
        const rm = game.rooms[s.roomId];
        s.incomeTimer += dt;
        if (s.incomeTimer >= 1.0) {
          s.incomeTimer -= 1.0;
          let goldGain = HDConfig.BEDS[rm.bed.lv - 1].income, powerGain = 0;
          const hasOverclock = rm.slots.some((sl) => sl.building && sl.building.type === "overclock_core");
          rm.slots.forEach((sl) => {
            if (!sl.building) return;
            const bt = sl.building.type;
            if (bt === "console") powerGain += HDConfig.CONSOLES[sl.building.lv - 1].powerRate;
            else if (bt === "copper_mine") goldGain += 8;
            else if (bt === "silver_mine") goldGain += 16;
            else if (bt === "gold_mine") goldGain += 32;
            else if (bt === "diamond_mine") goldGain += 64;
            else if (bt === "repair_bench" && !rm.door.broken && rm.door.hp < rm.door.maxHp) {
              rm.door.hp = Math.min(rm.door.maxHp, rm.door.hp + rm.door.maxHp * 0.025);
              rm.door.repairAnim = 0.45;
            }
          });
          if (hasOverclock && powerGain > 0) powerGain = Math.ceil(powerGain * 1.5);
          if (s.charIndex === 5) goldGain = Math.ceil(goldGain * 1.15);
          s.gold += goldGain; s.power += powerGain;
          if (s.isPlayer) {
            HDEffects.spawnFloat((rm.bed.c + 0.5) * T, rm.bed.r * T + 6, `+${goldGain}`, "#ffca3a", "coin_icon");
            if (powerGain > 0) HDEffects.spawnFloat((rm.bed.c + 0.5) * T + 24, rm.bed.r * T + 22, `+${powerGain}`, "#2ef2ff", "power_icon");
          }
        }
      }
    });

    // 4. 3D Guns, Recoil, Doors & Tech
    game.rooms.forEach((rm) => {
      if (rm.door.shieldTimer > 0) rm.door.shieldTimer -= dt;
      if (rm.door.repairAnim > 0) rm.door.repairAnim -= dt;
      if (rm.door.hitFlash > 0) rm.door.hitFlash -= dt;
      if (rm.door.shakeT > 0) rm.door.shakeT -= dt;
      if (rm.ownerId === null) return;
      const owner = game.survivors.find((s) => s.id === rm.ownerId);
      if (!owner || !owner.alive) return;

      const hasWatch = rm.slots.some((s) => s.building && s.building.type === "watchtower");
      const hasAccel = rm.slots.some((s) => s.building && s.building.type === "accelerator");
      const hasThorns = rm.slots.some((s) => s.building && s.building.type === "thorns");
      const hasAtm = rm.slots.some((s) => s.building && s.building.type === "atm");

      rm.slots.forEach((sl) => {
        const b = sl.building;
        if (!b) return;
        if (b.recoil > 0) b.recoil = Math.max(0, b.recoil - dt * 42);
        if (b.type === "ghost_trap" && b.cooldown > 0) b.cooldown -= dt;
        const bx = (sl.c + 0.5) * T, by = (sl.r + 0.5) * T;

        if (b.type === "turret" && game.hunter.spawned) {
          const td = HDConfig.TURRETS[b.lv - 1];
          const range = td.range * (hasWatch ? 1.3 : 1.0);
          const distH = Math.hypot(game.hunter.x - bx, game.hunter.y - by);
          if (distH <= range) {
            b.angle = Math.atan2(game.hunter.y - by, game.hunter.x - bx);
            b.cooldown -= dt;
            if (b.cooldown <= 0) {
              let rate = td.rate * (hasAccel ? 1.35 : 1.0);
              if (hasThorns && distH < 180) rate *= 1.35; // Rage close-range fire boost!
              if (owner.charIndex === 3) rate *= 1.12;
              b.cooldown = 1.0 / rate; b.recoil = 8;
              const shotCfg = Object.assign({}, td);
              if (owner.isPlayer && saveData.perks.perk_turret) shotCfg.dmg = Math.ceil(shotCfg.dmg * 1.2);
              HDEffects.spawnShot(bx, by, game.hunter.x, game.hunter.y, shotCfg, owner.id, hasAtm);
              if (owner.isPlayer) HDAudio.play(td.sfx, 80);
            }
          }
        } else if (b.type === "spell_catapult" && game.hunter.spawned) {
          b.cooldown -= dt;
          if (b.cooldown <= 0 && Math.hypot(game.hunter.x - bx, game.hunter.y - by) < 350 && game.hunter.stunTimer <= 0) {
            b.cooldown = 9.0; game.hunter.stunTimer = 2.6;
            HDEffects.spawnFloat(game.hunter.x, game.hunter.y - 44, "STUNNED!", "#d88aff");
            HDAudio.play("shield");
          }
        }
      });
    });

    if (game.mode === "solo" || HDFirebase.isHost()) HDAI.updateHunter(game.hunter, dt, game);

    HDEffects.update(dt, game, (b) => {
      damageHunter(b.dmg);
      if (b.hasAtm) { const s = game.survivors.find((x) => x.id === b.ownerId); if (s) s.gold += b.turretLv * 2; }
    });

    if (p && !game.camManual) {
      game.camX += ((p.x - viewW / 2) - game.camX) * Math.min(1, dt * 8);
      game.camY += ((p.y - viewH / 2) - game.camY) * Math.min(1, dt * 8);
    }
    clampCamera();

    game.hudTimer -= dt;
    if (game.hudTimer <= 0) { game.hudTimer = 0.2; HDUI.renderHud(game); }

    if (game.mode === "online") {
      game.syncTimer -= dt;
      if (game.syncTimer <= 0) {
        game.syncTimer = 0.1;
        HDFirebase.pushMyState(p, p.roomId !== null ? game.rooms[p.roomId] : null);
        if (HDFirebase.isHost()) HDFirebase.pushHunterState(game.hunter);
      }
    }
  }

  function clampCamera() {
    const mapW = HDMap.COLS * HDConfig.TILE_SIZE, mapH = HDMap.ROWS * HDConfig.TILE_SIZE;
    game.camX = Math.max(-40, Math.min(Math.max(-40, mapW - viewW + 40), game.camX));
    game.camY = Math.max(-100, Math.min(Math.max(-100, mapH - viewH + 80), game.camY));
  }

  // ================= RENDER 2.5D WORLD =================
  function render() {
    const T = HDConfig.TILE_SIZE, now = performance.now();
    ctx.fillStyle = "#0f1317"; ctx.fillRect(0, 0, viewW, viewH);

    ctx.save();
    const sx = game.shake > 0 ? (Math.random() - 0.5) * game.shake : 0;
    const sy = game.shake > 0 ? (Math.random() - 0.5) * game.shake : 0;
    ctx.translate(Math.round(-game.camX + sx), Math.round(-game.camY + sy));

    const staticCanvas = HDMap.getStaticCanvas();
    if (staticCanvas) ctx.drawImage(staticCanvas, 0, 0);

    const upArrow = HDAssets.get("upgrade_arrow");
    const entryArrow = HDAssets.get("entry_arrow");
    const shieldFx = HDAssets.get("shield_fx");
    const wrenchFx = HDAssets.get("wrench_fx");
    const occFloor = HDAssets.get("floor_room_occ");
    const selFloor = HDAssets.get("floor_room_sel");
    const p = game.player;

    game.rooms.forEach((rm) => {
      const isMyRoom = p && p.roomId === rm.id && p.sleeping;
      const hasWatch = rm.slots.some((s) => s.building && s.building.type === "watchtower");

      const abFloor = HDAssets.get("floor_room_abandoned");
      if (rm.abandoned && abFloor) {
        // Light-colored floor for eliminated player's abandoned room!
        ctx.drawImage(abFloor, rm.bed.c * T, rm.bed.r * T, T, T);
        rm.slots.forEach((sl) => {
          ctx.drawImage(abFloor, sl.c * T, sl.r * T, T, T);
        });
      } else if (rm.ownerId !== null && occFloor) {
        rm.slots.forEach((sl) => {
          if (!sl.building) {
            const isSel = game.selectedSlot && game.selectedSlot.c === sl.c && game.selectedSlot.r === sl.r;
            ctx.drawImage(isSel && selFloor ? selFloor : occFloor, sl.c * T, sl.r * T, T, T);
          }
        });
      }

      // 2.5D Bed
      const bedData = HDConfig.BEDS[rm.bed.lv - 1];
      const bedImg = HDAssets.get(bedData.img);
      const bx = rm.bed.c * T, by = rm.bed.r * T;
      if (bedImg) ctx.drawImage(bedImg, bx, by, T, T);
      if (isMyRoom) {
        const nb = HDConfig.BEDS[rm.bed.lv];
        if (nb && rm.door.lv >= nb.reqDoor && p.gold >= nb.gold && p.power >= nb.power && upArrow) {
          ctx.drawImage(upArrow, bx + T - 24, by + 2, 22, 22);
        }
      }

      // Real 3D Door
      const dx = rm.door.c * T, dy = rm.door.r * T;
      if (!rm.door.broken) {
        const dData = HDConfig.DOORS[rm.door.lv - 1];
        const doorImg = HDAssets.get(dData.img);
        const dShake = rm.door.shakeT > 0 ? (Math.random() - 0.5) * 6 : 0;
        if (doorImg) {
          ctx.save();
          ctx.translate(dx + T / 2 + dShake, dy + T / 2);
          if (rm.door.rot) ctx.rotate(rm.door.rot);
          ctx.drawImage(doorImg, -T / 2, -T / 2, T, T);
          if (rm.door.hitFlash > 0) {
            ctx.globalAlpha = 0.45; ctx.fillStyle = "#ff1f34";
            ctx.fillRect(-T / 2 + 6, -T / 2 + 12, T - 12, T - 24);
          }
          ctx.restore();
        }
        if (rm.ownerId === null && entryArrow) {
          ctx.drawImage(entryArrow, dx + T / 2 - 13, dy - 18 + Math.sin(now * 0.008) * 4, 26, 26);
        }
        if (rm.door.hp < rm.door.maxHp) {
          const pct = Math.max(0, rm.door.hp / rm.door.maxHp);
          ctx.fillStyle = "rgba(0,0,0,0.8)"; ctx.fillRect(dx + 5, dy - 10, T - 10, 8);
          ctx.fillStyle = pct > 0.4 ? "#38e58c" : "#ff3d4d"; ctx.fillRect(dx + 6, dy - 9, (T - 12) * pct, 6);
        }
        if (rm.door.shieldTimer > 0 && shieldFx) {
          const sz = (T + 28) * (1 + Math.sin(now * 0.015) * 0.06);
          ctx.drawImage(shieldFx, dx + T / 2 - sz / 2, dy + T / 2 - sz / 2, sz, sz);
        }
        if (rm.door.repairAnim > 0 && wrenchFx) {
          ctx.save(); ctx.translate(dx + T / 2, dy + T / 2);
          ctx.rotate(Math.sin(now * 0.022) * 0.45);
          ctx.drawImage(wrenchFx, -22, -22, 44, 44); ctx.restore();
        }
        if (isMyRoom) {
          const nd = HDConfig.DOORS[rm.door.lv];
          if (nd && p.gold >= nd.gold && p.power >= nd.power && upArrow) ctx.drawImage(upArrow, dx + T - 22, dy + T - 22, 22, 22);
        }
      }

      // Real 3D Rotating Guns & Buildings
      rm.slots.forEach((sl) => {
        const b = sl.building;
        if (!b) return;
        const sxp = sl.c * T, syp = sl.r * T;
        const isSel = game.selectedSlot && game.selectedSlot.c === sl.c && game.selectedSlot.r === sl.r;
        if (b.type === "turret") {
          const td = HDConfig.TURRETS[b.lv - 1];
          // Draw glowing Cyan Range Ring when turret is selected!
          if (isSel) {
            const rad = td.range * (hasWatch ? 1.3 : 1.0);
            ctx.save();
            ctx.fillStyle = "rgba(46, 242, 255, 0.10)";
            ctx.strokeStyle = "rgba(46, 242, 255, 0.65)";
            ctx.lineWidth = 2;
            ctx.beginPath(); ctx.arc(sxp + T / 2, syp + T / 2, rad, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
            ctx.restore();
          }
          const baseImg = HDAssets.get(td.base), gunImg = HDAssets.get(td.img);
          if (baseImg) ctx.drawImage(baseImg, sxp, syp, T, T);
          if (gunImg) {
            ctx.save(); ctx.translate(sxp + T / 2, syp + T / 2); ctx.rotate(b.angle + Math.PI / 2);
            ctx.drawImage(gunImg, -T / 2, -T / 2 + (b.recoil || 0), T, T); ctx.restore();
          }
          if (isMyRoom) {
            const nt = HDConfig.TURRETS[b.lv];
            if (nt && p.gold >= nt.gold && p.power >= nt.power && upArrow) ctx.drawImage(upArrow, sxp + T - 22, syp + 2, 21, 21);
          }
        } else {
          const bImg = HDAssets.get(b.type);
          if (bImg) ctx.drawImage(bImg, sxp + 2, syp + 2, T - 4, T - 4);
        }
        ctx.fillStyle = "rgba(0,0,0,0.72)"; ctx.fillRect(sxp + 3, syp + T - 16, 26, 14);
        ctx.fillStyle = "#fff"; ctx.font = "bold 10px system-ui, sans-serif"; ctx.textAlign = "left";
        ctx.fillText("L" + b.lv, sxp + 6, syp + T - 5);
      });
    });

    // Survivors
    game.survivors.forEach((s) => {
      if (!s.alive) return;
      const ch = HDConfig.CHARACTERS[s.charIndex] || HDConfig.CHARACTERS[0];
      const sprite = HDAssets.get(ch.sprite);
      const size = s.sleeping ? 48 : 60, bob = s.sleeping ? -8 : Math.sin(s.walkBob) * 3;
      if (sprite) ctx.drawImage(sprite, s.x - size / 2, s.y - size / 2 + bob, size, size);
      ctx.font = "800 11px system-ui, sans-serif"; ctx.textAlign = "center";
      ctx.fillStyle = s.isPlayer ? "#38e58c" : "#dce8f0";
      ctx.fillText(s.isPlayer ? "YOU" : s.name, s.x, s.y - size / 2 - 4);
    });

    // Dream Hunter (Normal / Attack / Berserk + Freeze Crystal + Stun Swirl!)
    if (game.hunter.spawned) {
      const h = game.hunter;
      const hKey = h.berserkTimer > 0 ? "hunter_berserk" : (h.attackAnim > 0 ? "hunter_attack" : "hunter");
      const hImg = HDAssets.get(hKey);
      const bob = Math.sin(h.bobPhase) * 3.5;
      if (hImg) ctx.drawImage(hImg, h.x - 46, h.y - 50 + bob, 92, 92);

      if (h.freezeTimer > 0) {
        const fImg = HDAssets.get("freeze_fx");
        if (fImg) ctx.drawImage(fImg, h.x - 42, h.y - 44, 84, 84);
      }

      ctx.font = "900 13px system-ui, sans-serif"; ctx.textAlign = "center";
      ctx.fillStyle = h.berserkTimer > 0 ? "#ffca3a" : "#ff4d5a";
      ctx.fillText((h.berserkTimer > 0 ? "🔥 LV." : "LV.") + h.lv, h.x, h.y - 58);
      ctx.fillStyle = "rgba(0,0,0,0.82)"; ctx.fillRect(h.x - 30, h.y - 52, 60, 8);
      ctx.fillStyle = "#ff2e3d"; ctx.fillRect(h.x - 29, h.y - 51, 58 * Math.max(0, h.hp / h.maxHp), 6);

      if (h.stunTimer > 0) {
        const stunImg = HDAssets.get("stun_fx");
        if (stunImg) {
          ctx.save(); ctx.translate(h.x, h.y - 44); ctx.rotate(now * 0.008);
          ctx.drawImage(stunImg, -26, -26, 52, 52); ctx.restore();
        }
      }
    }

    HDEffects.render(ctx, game);
    ctx.restore();
  }

  function renderMinimap() {
    const s = 5, grid = HDMap.getGrid(), T = HDConfig.TILE_SIZE;
    miniCtx.fillStyle = "#0c1116";
    miniCtx.fillRect(0, 0, miniCanvas.width, miniCanvas.height);
    for (let r = 0; r < HDMap.ROWS; r++) {
      for (let c = 0; c < HDMap.COLS; c++) {
        const t = grid[r][c];
        miniCtx.fillStyle = t === 1 ? "#1e2730" : (t === 2 ? "#4a5c6b" : (t === 3 ? "#38e58c" : "#2c2725"));
        miniCtx.fillRect(c * s, r * s, s, s);
      }
    }
    game.survivors.forEach((sv) => {
      if (!sv.alive) return;
      miniCtx.fillStyle = sv.isPlayer ? "#2ef2ff" : "#5ef2a8";
      miniCtx.fillRect((sv.x / T) * s - 2, (sv.y / T) * s - 2, 4, 4);
    });
    if (game.hunter.spawned) {
      miniCtx.fillStyle = "#ff2e3d";
      miniCtx.beginPath(); miniCtx.arc((game.hunter.x / T) * s, (game.hunter.y / T) * s, 3.5, 0, Math.PI * 2); miniCtx.fill();
    }
  }

  // ================= INTERACTION (TAP-TO-WALK + BUILD/UPGRADE + PAN) =================
  function handleTileTap(clientX, clientY) {
    const p = game.player;
    if (!p || !p.alive) return;
    const rect = canvas.getBoundingClientRect();
    const c = Math.floor((clientX - rect.left + game.camX) / HDConfig.TILE_SIZE);
    const r = Math.floor((clientY - rect.top + game.camY) / HDConfig.TILE_SIZE);

    // If not yet sleeping: Tap anywhere to auto-walk straight there!
    if (!p.sleeping) {
      const targetRoom = HDMap.getRoomAt(c, r);
      const goalC = (targetRoom && targetRoom.ownerId === null) ? targetRoom.bed.c : c;
      const goalR = (targetRoom && targetRoom.ownerId === null) ? targetRoom.bed.r : r;
      const pc = Math.floor(p.x / HDConfig.TILE_SIZE), pr = Math.floor(p.y / HDConfig.TILE_SIZE);
      const path = HDMap.findPath(pc, pr, goalC, goalR, false, targetRoom ? targetRoom.id : -1);
      if (path.length > 0) p.path = path;
      return;
    }

    // 1. Check if tapping a building inside an ABANDONED (eliminated player's) room to loot/sell!
    const tappedRoom = HDMap.getRoomAt(c, r);
    if (tappedRoom && tappedRoom.abandoned) {
      const abSlot = tappedRoom.slots.find((s) => s.c === c && s.r === r && s.building);
      if (abSlot) {
        game.selectedSlot = { c: abSlot.c, r: abSlot.r };
        HDAudio.play("button_click");
        HDUI.openAbandonedLootModal(game, tappedRoom, abSlot);
        return;
      }
    }

    // 2. Player's own room: generous hit-box for Bed & 3D Door so mobile taps ALWAYS open the menu!
    const rm = game.rooms[p.roomId];
    if (!rm) return;
    const T = HDConfig.TILE_SIZE;
    const wx = clientX - rect.left + game.camX;
    const wy = clientY - rect.top + game.camY;
    const distBed = Math.hypot(wx - (rm.bed.c + 0.5) * T, wy - (rm.bed.r + 0.5) * T);
    const distDoor = Math.hypot(wx - (rm.door.c + 0.5) * T, wy - (rm.door.r + 0.5) * T);

    if ((c === rm.bed.c && r === rm.bed.r) || distBed < T * 0.65) {
      HDAudio.play("button_click");
      HDUI.openBedUpgradeModal(game, rm);
      return;
    }
    if ((c === rm.door.c && r === rm.door.r) || distDoor < T * 0.65) {
      HDAudio.play("button_click");
      HDUI.openDoorUpgradeModal(game, rm);
      return;
    }
    const slot = rm.slots.find((s) => s.c === c && s.r === r);
    if (slot) {
      game.selectedSlot = { c: slot.c, r: slot.r };
      HDAudio.play("button_click");
      if (slot.building) HDUI.openBuildingUpgradeModal(game, rm, slot);
      else HDUI.openArchitectureModal(game, rm, slot);
    }
  }

  canvas.addEventListener("pointerdown", (e) => {
    HDAudio.unlock();
    drag.active = true; drag.moved = false;
    drag.startX = e.clientX; drag.startY = e.clientY;
    drag.camStartX = game.camX; drag.camStartY = game.camY;
  });
  window.addEventListener("pointermove", (e) => {
    if (!drag.active || !game.running) return;
    const dx = e.clientX - drag.startX, dy = e.clientY - drag.startY;
    if (Math.hypot(dx, dy) > 18) {
      drag.moved = true;
      if (game.player && game.player.sleeping) {
        game.camManual = true;
        game.camX = drag.camStartX - dx; game.camY = drag.camStartY - dy;
        clampCamera();
      }
    }
  });
  window.addEventListener("pointerup", (e) => {
    if (!drag.active) return;
    drag.active = false;
    if (!drag.moved && game.running) handleTileTap(e.clientX, e.clientY);
  });

  const jZone = $("joystick-zone"), jKnob = $("joystick-knob");
  jZone.addEventListener("pointerdown", (e) => {
    e.stopPropagation(); HDAudio.unlock();
    joy.active = true; joy.touchId = e.pointerId;
    jZone.setPointerCapture(e.pointerId); updateJoy(e);
  });
  jZone.addEventListener("pointermove", (e) => { if (joy.active && e.pointerId === joy.touchId) updateJoy(e); });
  jZone.addEventListener("pointerup", (e) => {
    if (e.pointerId === joy.touchId) { joy.active = false; joy.dx = 0; joy.dy = 0; jKnob.style.transform = "translate(0,0)"; }
  });
  function updateJoy(e) {
    const rect = $("joystick-base").getBoundingClientRect();
    let dx = e.clientX - (rect.left + rect.width / 2), dy = e.clientY - (rect.top + rect.height / 2);
    const d = Math.hypot(dx, dy), maxR = 40;
    if (d > maxR) { dx = (dx / d) * maxR; dy = (dy / d) * maxR; }
    jKnob.style.transform = `translate(${dx}px,${dy}px)`;
    joy.dx = dx / maxR; joy.dy = dy / maxR;
  }

  window.addEventListener("keydown", (e) => { keys[e.code] = true; });
  window.addEventListener("keyup", (e) => { keys[e.code] = false; });

  // ================= LOBBY =================
  let lobbyInt = null;
  function openSoloLobby() {
    HDUI.showScreen("lobby");
    $("lobby-mode-title").textContent = "NORMAL MODE";
    $("lobby-room-pill").classList.add("hidden");
    let sec = 1; $("lobby-timer-text").textContent = "Matching 1s";

    const roster = [{ id: "player", name: "Me", charIndex: saveData.charIndex, isPlayer: true, isBot: false }];
    for (let i = 0; i < 5; i++) {
      roster.push({ id: "bot_" + i, name: HDConfig.BOT_NAMES[i], charIndex: (saveData.charIndex + i + 1) % 6, isPlayer: false, isBot: true });
    }

    const renderSlots = (n) => {
      const grid = $("lobby-survivors-grid"); grid.innerHTML = "";
      roster.forEach((r, idx) => {
        const show = idx <= n, ch = HDConfig.CHARACTERS[r.charIndex];
        const w = document.createElement("div"); w.className = "lobby-slot-wrap";
        w.innerHTML = `<div class="lobby-card ${r.isPlayer ? "is-me" : ""}">${show ? `<img src="assets/${ch.sprite}.png" /><span class="ready-tag">READY</span>` : `<span class="q-mark">?</span>`}</div><div class="lobby-slot-name">${show ? r.name : "????"}</div>`;
        grid.appendChild(w);
      });
      if (n >= 2) { $("lobby-hunter-card").innerHTML = `<img src="assets/hunter.png" />`; $("lobby-hunter-name").textContent = "Allaire Pete"; }
      else { $("lobby-hunter-card").innerHTML = `<span class="q-mark">?</span>`; $("lobby-hunter-name").textContent = "????"; }
    };

    renderSlots(0);
    clearInterval(lobbyInt);
    lobbyInt = setInterval(() => {
      sec++; $("lobby-timer-text").textContent = `Matching ${sec}s`;
      renderSlots(Math.min(5, sec));
      if (sec >= 5) clearInterval(lobbyInt);
    }, 520);

    $("btn-lobby-ready").textContent = "Ready — Enter Dorm";
    $("btn-lobby-ready").onclick = () => { clearInterval(lobbyInt); HDAudio.play("button_click"); startMatch("solo", roster); };
  }

  function openOnlineLobby(code) {
    HDUI.showScreen("lobby");
    $("lobby-mode-title").textContent = "ONLINE CO-OP";
    $("lobby-room-pill").classList.remove("hidden");
    $("lobby-room-code").textContent = code;
    $("lobby-timer-text").textContent = "Share room code with friends!";
    $("lobby-hunter-card").innerHTML = `<img src="assets/hunter.png" />`;
    $("lobby-hunter-name").textContent = "Allaire Pete";

    HDFirebase.listenRoom((data) => {
      if (!data) return;
      const list = Object.values(data.players || {});
      const grid = $("lobby-survivors-grid"); grid.innerHTML = "";
      for (let i = 0; i < 6; i++) {
        const pl = list[i], w = document.createElement("div");
        w.className = "lobby-slot-wrap";
        if (pl) {
          const ch = HDConfig.CHARACTERS[pl.charIndex || 0];
          w.innerHTML = `<div class="lobby-card ${pl.id === HDFirebase.getUid() ? "is-me" : ""}"><img src="assets/${ch.sprite}.png" />${pl.ready ? '<span class="ready-tag">READY</span>' : ""}</div><div class="lobby-slot-name">${pl.name}</div>`;
        } else w.innerHTML = `<div class="lobby-card"><span class="q-mark">?</span></div><div class="lobby-slot-name">AI Slot</div>`;
        grid.appendChild(w);
      }

      if (data.status === "playing" && !game.running) {
        const roster = list.map((pl) => ({ id: pl.id, name: pl.name, charIndex: pl.charIndex || 0, isPlayer: pl.id === HDFirebase.getUid(), isBot: false }));
        let bi = 0;
        while (roster.length < 6) { roster.push({ id: "bot_" + bi, name: HDConfig.BOT_NAMES[bi], charIndex: bi % 6, isPlayer: false, isBot: true }); bi++; }
        startMatch("online", roster);
      }

      if (game.running && game.mode === "online") {
        // Sync remote friends
        list.forEach((rp) => {
          if (rp.id === HDFirebase.getUid()) return;
          const ls = game.survivors.find((s) => s.id === rp.id);
          if (ls) { ls.x = rp.x; ls.y = rp.y; ls.sleeping = !!rp.sleeping; ls.alive = rp.alive !== false; ls.roomId = rp.roomId ?? null; }
        });
        // Sync friends' rooms (beds, 3D doors & 3D guns/buildings!)
        if (data.rooms) {
          Object.entries(data.rooms).forEach(([rid, rData]) => {
            if (!rData || rData.ownerId === HDFirebase.getUid()) return;
            const rm = game.rooms[Number(rid)];
            if (!rm) return;
            rm.ownerId = rData.ownerId;
            rm.bed.lv = rData.bedLv || 1;
            rm.door.lv = rData.doorLv || 1;
            rm.door.hp = rData.doorHp ?? rm.door.hp;
            rm.door.maxHp = rData.doorMaxHp ?? rm.door.maxHp;
            rm.door.broken = !!rData.doorBroken;
            if (Array.isArray(rData.buildings)) {
              rm.slots.forEach((sl) => {
                const match = rData.buildings.find((b) => b.c === sl.c && b.r === sl.r);
                if (match) {
                  if (!sl.building || sl.building.type !== match.type) {
                    sl.building = { type: match.type, lv: match.lv, cooldown: 0, angle: -Math.PI / 2, recoil: 0 };
                  } else sl.building.lv = match.lv;
                } else sl.building = null;
              });
            }
          });
        }
        // Sync host-authoritative Hunter
        if (!HDFirebase.isHost() && data.hunter) Object.assign(game.hunter, data.hunter);
        // Sync live emotes
        if (data.lastEmote && data.lastEmote.ts > game.lastEmoteTs) {
          game.lastEmoteTs = data.lastEmote.ts;
          HDUI.showToast(`${data.lastEmote.sender}: ${data.lastEmote.text}`, 2200);
        }
      }
    });

    const rb = $("btn-lobby-ready");
    if (HDFirebase.isHost()) {
      rb.textContent = "START ONLINE MATCH";
      rb.onclick = () => { HDAudio.play("button_click"); HDFirebase.startOnlineMatch(); };
    } else {
      rb.textContent = "READY";
      rb.onclick = () => { HDAudio.play("button_click"); HDFirebase.setReady(true); rb.textContent = "WAITING FOR HOST..."; };
    }
  }

  function bindEvents() {
    $("btn-start-solo").onclick = () => { HDAudio.unlock(); HDAudio.play("button_click"); openSoloLobby(); };

    const openStore = () => {
      HDUI.renderStore(saveData, (item) => {
        saveData.badgerCoins -= item.cost; saveData.perks[item.id] = true;
        persistSave(); openStore();
      });
    };
    $("btn-open-store").onclick = () => { HDAudio.unlock(); HDAudio.play("button_click"); openStore(); };
    $("btn-free-badger").onclick = () => { HDAudio.unlock(); HDAudio.play("coin"); saveData.badgerCoins += 25; persistSave(); };

    $("btn-open-online").onclick = () => {
      HDAudio.unlock(); HDAudio.play("button_click");
      $("input-player-name").value = saveData.playerName;
      const st = $("firebase-status-banner");
      if (HDFirebase.isConnected()) { st.textContent = "✅ Firebase Realtime Database Connected!"; st.className = "fb-status"; }
      else { st.textContent = "⚠️ Paste your Firebase Config in Settings ⚙️ to play Online"; st.className = "fb-status warn"; }
      HDUI.openModal("modal-online");
    };

    $("btn-create-room").onclick = async () => {
      HDAudio.play("button_click");
      saveData.playerName = $("input-player-name").value.trim() || "Satish"; persistSave();
      try { const code = await HDFirebase.createRoom(saveData.playerName, saveData.charIndex); HDUI.closeModals(); openOnlineLobby(code); }
      catch (err) { alert(err.message); }
    };
    $("btn-join-room").onclick = async () => {
      HDAudio.play("button_click");
      saveData.playerName = $("input-player-name").value.trim() || "Player";
      const code = $("input-room-code").value.trim();
      if (!code) return alert("Enter a Room Code first!");
      try { const joined = await HDFirebase.joinRoom(code, saveData.playerName, saveData.charIndex); HDUI.closeModals(); openOnlineLobby(joined); }
      catch (err) { alert(err.message); }
    };
    $("btn-copy-room").onclick = () => {
      const url = `${location.origin}${location.pathname}?room=${HDFirebase.getRoomCode()}`;
      navigator.clipboard?.writeText(url).catch(() => {});
      $("btn-copy-room").textContent = "COPIED!";
      setTimeout(() => ($("btn-copy-room").textContent = "COPY"), 1500);
    };

    document.querySelectorAll(".emote-btn").forEach((btn) => {
      btn.onclick = () => {
        HDAudio.play("button_click");
        HDFirebase.sendEmote(saveData.playerName, btn.dataset.emote);
      };
    });

    $("btn-settings").onclick = () => {
      HDAudio.unlock(); HDAudio.play("button_click");
      $("input-firebase-json").value = HDFirebase.getStoredConfigString();
      HDUI.openModal("modal-settings");
    };
    $("btn-save-firebase").onclick = () => {
      try {
        const ok = HDFirebase.saveConfig($("input-firebase-json").value);
        alert(ok ? "Firebase connected! Create & join online rooms now." : "Config saved! Reload page to finish connecting.");
        HDUI.closeModals();
      } catch (e) { alert("Invalid Firebase JSON: " + e.message); }
    };
    $("btn-reset-save").onclick = () => { if (confirm("Reset Honey Badger Coins and perks?")) { localStorage.removeItem("stgames_haunted_dorm_save"); location.reload(); } };

    $("chk-sfx").onchange = (e) => HDAudio.setSfx(e.target.checked);
    $("chk-bgm").onchange = (e) => HDAudio.setBgm(e.target.checked);
    $("btn-sound-toggle").onclick = () => { HDAudio.unlock(); $("btn-sound-toggle").textContent = HDAudio.toggleAll() ? "🔊" : "🔇"; };

    $("btn-lobby-back").onclick = () => { clearInterval(lobbyInt); HDFirebase.leaveRoom(); HDUI.showScreen("home"); };
    $("btn-game-exit").onclick = () => { if (confirm("Leave current Haunted Dorm match?")) { game.running = false; HDFirebase.leaveRoom(); HDUI.showScreen("home"); } };
    $("btn-snap-room").onclick = () => { game.camManual = false; HDAudio.play("button_click"); };

    $("btn-minimap-toggle").onclick = () => {
      game.showMinimap = !game.showMinimap;
      miniCanvas.classList.toggle("hidden", !game.showMinimap);
      HDAudio.play("button_click");
    };

    $("btn-speed-toggle").onclick = () => {
      if (game.mode !== "solo") return HDUI.showToast("2x speed is Solo Mode only", 1400);
      game.speedMult = game.speedMult === 1 ? 2 : 1;
      $("btn-speed-toggle").textContent = game.speedMult + "x";
      $("btn-speed-toggle").classList.toggle("fast", game.speedMult === 2);
      HDAudio.play("button_click");
    };

    $("btn-repair-skill").onclick = () => {
      const p = game.player;
      if (!p || !p.sleeping || p.repairCooldown > 0) return;
      p.repairCooldown = p.charIndex === 4 ? HDConfig.REPAIR_SKILL_COOLDOWN * 0.75 : HDConfig.REPAIR_SKILL_COOLDOWN;
      p.repairActiveTimer = HDConfig.REPAIR_SKILL_DURATION;
      HDAudio.play("repair");
      HDUI.showToast("Emergency Door Repair Active!", 1500);
    };

    $("modal-backdrop").addEventListener("click", (e) => {
      if (HDUI.isGuarded()) return;
      if ((e.target === $("modal-backdrop") || e.target.dataset.close) && $("modal-result").classList.contains("hidden")) HDUI.closeModals();
    });
  }

  async function boot() {
    resizeCanvas();
    HDAudio.init();
    await HDAssets.loadAll();
    HDFirebase.init();
    persistSave();

    const refreshChars = () => {
      HDUI.renderCharacterGrid(saveData.charIndex, (idx) => { saveData.charIndex = idx; persistSave(); refreshChars(); });
    };
    refreshChars();
    bindEvents();

    const params = new URLSearchParams(location.search);
    if (params.get("room")) {
      $("input-room-code").value = params.get("room").toUpperCase();
      HDUI.openModal("modal-online");
    }
  }

  window.addEventListener("DOMContentLoaded", boot);
})();
