window.HDEntities = (function () {
  class Survivor {
    constructor(opts) {
      this.id = opts.id;
      this.name = opts.name;
      this.charIndex = opts.charIndex || 0;
      this.isPlayer = !!opts.isPlayer;
      this.isBot = !!opts.isBot;
      this.x = opts.x; this.y = opts.y;
      this.speed = 224;
      this.gold = opts.startGold || 25;
      this.power = opts.startPower || 0;
      this.roomId = null;
      this.sleeping = false;
      this.alive = true;
      this.incomeTimer = 0;
      this.path = [];
      this.aiTimer = 0;
      this.repairCooldown = 0;
      this.repairActiveTimer = 0;
      this.walkBob = 0;
    }
  }

  class DreamHunter {
    constructor(name, x, y) {
      this.name = name;
      this.x = x; this.y = y;
      this.lv = 1; this.xp = 0; this.xpToNext = 12;
      this.maxHp = 275; this.hp = 275;
      this.damage = 14; this.speed = 168;
      this.attackRate = 1.05; this.attackTimer = 0; this.attackAnim = 0;
      this.state = "idle";
      this.targetRoomId = null;
      this.path = []; this.repathTimer = 0;
      this.stunTimer = 0; this.freezeTimer = 0; this.slowTimer = 0;
      this.berserkTimer = 0; this.berserkCd = 16;
      this.mistTimer = 0; this.spawned = false; this.bobPhase = 0;
    }

    gainXp(amount) {
      this.xp += amount;
      while (this.xp >= this.xpToNext) {
        this.xp -= this.xpToNext;
        this.lv += 1;
        this.xpToNext = Math.floor(this.xpToNext * 1.55);
        this.maxHp = Math.floor(this.maxHp * 1.56);
        this.hp = Math.min(this.maxHp, this.hp + Math.floor(this.maxHp * 0.45));
        this.damage = Math.floor(this.damage * 1.50);
        this.speed = Math.min(234, this.speed + 6);
        return true;
      }
      return false;
    }
  }

  return { Survivor, DreamHunter };
})();
