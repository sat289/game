window.HDAI = (function () {
  function tileCenter(c, r) {
    const T = HDConfig.TILE_SIZE;
    return { x: (c + 0.5) * T, y: (r + 0.5) * T };
  }

  function updateBotSurvivor(bot, dt, game) {
    if (!bot.alive) return;
    const T = HDConfig.TILE_SIZE;

    if (!bot.sleeping) {
      let targetRoom = game.rooms.find((rm) => rm.id === bot.targetRoomId && rm.ownerId === null);
      if (!targetRoom) {
        const free = game.rooms.filter((rm) => rm.ownerId === null);
        if (free.length === 0) return;
        free.sort((a, b) => Math.hypot(a.bed.c * T - bot.x, a.bed.r * T - bot.y) - Math.hypot(b.bed.c * T - bot.x, b.bed.r * T - bot.y));
        targetRoom = free[0];
        bot.targetRoomId = targetRoom.id;
        bot.path = HDMap.findPath(Math.floor(bot.x / T), Math.floor(bot.y / T), targetRoom.bed.c, targetRoom.bed.r, false, targetRoom.id);
      }
      if (bot.path && bot.path.length > 0) {
        const next = tileCenter(bot.path[0].c, bot.path[0].r);
        const dx = next.x - bot.x, dy = next.y - bot.y, dist = Math.hypot(dx, dy);
        if (dist < 10) bot.path.shift();
        else { bot.x += (dx / dist) * bot.speed * dt; bot.y += (dy / dist) * bot.speed * dt; bot.walkBob += dt * 12; }
      } else if (targetRoom) {
        const bp = tileCenter(targetRoom.bed.c, targetRoom.bed.r);
        bot.x = bp.x; bot.y = bp.y;
        game.claimRoom(bot, targetRoom);
      }
      return;
    }

    bot.aiTimer -= dt;
    if (bot.aiTimer > 0) return;
    bot.aiTimer = 1.3 + Math.random() * 0.85;
    const rm = game.rooms[bot.roomId];
    if (!rm) return;

    const underAttack = game.hunter.spawned && game.hunter.targetRoomId === rm.id;
    const nextDoor = HDConfig.DOORS[rm.door.lv];
    if (nextDoor && (underAttack || rm.door.hp < rm.door.maxHp * 0.85 || rm.door.lv < rm.bed.lv)) {
      if (bot.gold >= nextDoor.gold && bot.power >= nextDoor.power) { game.upgradeDoor(bot, rm); return; }
    }

    const turretSlots = rm.slots.filter((s) => s.building && s.building.type === "turret");
    const emptySlot = rm.slots.find((s) => !s.building);
    if (turretSlots.length < 3 && emptySlot && bot.gold >= 8) { game.buildInSlot(bot, rm, emptySlot, "turret"); return; }

    const nextBed = HDConfig.BEDS[rm.bed.lv];
    if (nextBed && rm.door.lv >= nextBed.reqDoor && bot.gold >= nextBed.gold && bot.power >= nextBed.power) {
      game.upgradeBed(bot, rm); return;
    }

    if (!rm.slots.some((s) => s.building && s.building.type === "console") && rm.bed.lv >= 4 && emptySlot && bot.gold >= 200) {
      game.buildInSlot(bot, rm, emptySlot, "console"); return;
    }
    if (!rm.slots.some((s) => s.building && s.building.type === "repair_bench") && emptySlot && bot.gold >= 64) {
      game.buildInSlot(bot, rm, emptySlot, "repair_bench"); return;
    }
    for (const s of turretSlots) {
      const nextT = HDConfig.TURRETS[s.building.lv];
      if (nextT && bot.gold >= nextT.gold && bot.power >= nextT.power) { game.upgradeBuilding(bot, s.building); return; }
    }
    if (nextDoor && bot.gold >= nextDoor.gold && bot.power >= nextDoor.power) game.upgradeDoor(bot, rm);
  }

  function updateHunter(hunter, dt, game) {
    if (!hunter.spawned) return;
    const T = HDConfig.TILE_SIZE;
    hunter.bobPhase += dt * (hunter.berserkTimer > 0 ? 12 : 7);
    if (hunter.attackAnim > 0) hunter.attackAnim -= dt;
    if (hunter.berserkTimer > 0) hunter.berserkTimer -= dt;
    if (hunter.berserkCd > 0) hunter.berserkCd -= dt;
    if (hunter.slowTimer > 0) hunter.slowTimer -= dt;

    hunter.mistTimer -= dt;
    if (hunter.mistTimer <= 0) {
      hunter.mistTimer = 0.2;
      HDEffects.spawnParticle(hunter.x, hunter.y + 20, "mist", { size: 34, life: 0.65, vy: -9 });
    }

    if (hunter.freezeTimer > 0) { hunter.freezeTimer -= dt; return; }
    if (hunter.stunTimer > 0) { hunter.stunTimer -= dt; return; }

    // Retreat & Heal below 26% HP
    if (hunter.state !== "retreat" && hunter.state !== "heal" && hunter.hp < hunter.maxHp * 0.26) {
      hunter.state = "retreat";
      hunter.targetRoomId = null;
      const heal = HDMap.getHealSpot();
      hunter.path = HDMap.findPath(Math.floor(hunter.x / T), Math.floor(hunter.y / T), heal.c, heal.r, false);
      HDAudio.play("hunter_escape");
      HDUI.showToast("The Dream Hunter escaped to heal");
    }

    if (hunter.state === "retreat") {
      if (hunter.path.length > 0) {
        const next = tileCenter(hunter.path[0].c, hunter.path[0].r);
        const dx = next.x - hunter.x, dy = next.y - hunter.y, dist = Math.hypot(dx, dy);
        if (dist < 10) hunter.path.shift();
        else { hunter.x += (dx / dist) * (hunter.speed * 1.25) * dt; hunter.y += (dy / dist) * (hunter.speed * 1.25) * dt; }
      } else hunter.state = "heal";
      return;
    }

    if (hunter.state === "heal") {
      hunter.hp = Math.min(hunter.maxHp, hunter.hp + hunter.maxHp * 0.24 * dt);
      if (hunter.hp >= hunter.maxHp * 0.98) hunter.state = "patrol";
      return;
    }

    const occupied = game.rooms.filter((rm) => {
      if (rm.ownerId === null) return false;
      const o = game.survivors.find((s) => s.id === rm.ownerId);
      return o && o.alive;
    });
    if (occupied.length === 0) return;

    let targetRoom = occupied.find((rm) => rm.id === hunter.targetRoomId);
    if (!targetRoom) {
      occupied.sort((a, b) => Math.hypot(a.outside.c * T - hunter.x, a.outside.r * T - hunter.y) - Math.hypot(b.outside.c * T - hunter.x, b.outside.r * T - hunter.y));
      targetRoom = occupied[Math.random() < 0.72 ? 0 : Math.floor(Math.random() * occupied.length)];
      hunter.targetRoomId = targetRoom.id;
      hunter.state = "chase";
      const goal = targetRoom.door.broken ? targetRoom.bed : targetRoom.outside;
      hunter.path = HDMap.findPath(Math.floor(hunter.x / T), Math.floor(hunter.y / T), goal.c, goal.r, targetRoom.door.broken, targetRoom.id);
    }

    const goalTile = targetRoom.door.broken ? targetRoom.bed : targetRoom.outside;
    const goalPos = tileCenter(goalTile.c, goalTile.r);
    if (Math.hypot(goalPos.x - hunter.x, goalPos.y - hunter.y) > 24) {
      hunter.repathTimer -= dt;
      if (hunter.path.length === 0 || hunter.repathTimer <= 0) {
        hunter.repathTimer = 1.5;
        hunter.path = HDMap.findPath(Math.floor(hunter.x / T), Math.floor(hunter.y / T), goalTile.c, goalTile.r, targetRoom.door.broken, targetRoom.id);
      }
      if (hunter.path.length > 0) {
        const next = tileCenter(hunter.path[0].c, hunter.path[0].r);
        const dx = next.x - hunter.x, dy = next.y - hunter.y, dist = Math.hypot(dx, dy);
        if (dist < 10) hunter.path.shift();
        else {
          const spd = hunter.speed * (hunter.slowTimer > 0 ? 0.65 : 1.0) * (hunter.berserkTimer > 0 ? 1.2 : 1.0);
          hunter.x += (dx / dist) * spd * dt; hunter.y += (dy / dist) * spd * dt;
        }
      }
      return;
    }

    // Dream Hunter Boss Skill: Crimson Frenzy (triggers Spell Catapult / EMP counters!)
    if (hunter.lv >= 2 && hunter.berserkCd <= 0 && !targetRoom.door.broken) {
      hunter.berserkCd = 18;
      const hasEmp = targetRoom.slots.some((s) => s.building && s.building.type === "emp_coil");
      const hasSpell = targetRoom.slots.some((s) => s.building && s.building.type === "spell_catapult");
      if (hasEmp) {
        hunter.slowTimer = 4.0;
        HDAudio.play("shield");
        HDEffects.spawnFloat(hunter.x, hunter.y - 46, "EMP COUNTER!", "#ffca3a");
      } else {
        hunter.berserkTimer = 4.2;
        HDAudio.play("boss_roar");
        HDEffects.spawnFloat(hunter.x, hunter.y - 46, "FRENZY!", "#ff2e3d");
        if (hasSpell) {
          hunter.stunTimer = 2.8;
          HDEffects.spawnFloat(hunter.x, hunter.y - 68, "SPELL STUNNED!", "#d88aff");
        }
      }
    }

    const rateMult = (hunter.slowTimer > 0 ? 0.68 : 1.0) * (hunter.berserkTimer > 0 ? 1.55 : 1.0);
    hunter.attackTimer -= dt * rateMult;
    if (hunter.attackTimer > 0) return;
    hunter.attackTimer = 1.0 / hunter.attackRate;
    hunter.attackAnim = 0.28;

    if (!targetRoom.door.broken) {
      game.hunterAttackDoor(targetRoom);
    } else {
      const victim = game.survivors.find((s) => s.id === targetRoom.ownerId && s.alive);
      if (victim) {
        game.eliminateSurvivor(victim, targetRoom);
        hunter.targetRoomId = null;
        hunter.state = "patrol";
      }
    }
  }

  return { updateBotSurvivor, updateHunter };
})();
