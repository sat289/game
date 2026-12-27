export class TrafficRulesSystem {
  constructor(rulesData, economy, audio, ui) {
    this.rulesData = rulesData;
    this.economy = economy;
    this.audio = audio;
    this.ui = ui;
    this.state = 'green'; // green -> yellow -> red
    this.timer = 12;
    this.fineCooldown = 0;
    this.finesCount = 0;
    this.junctionZs = [0, 120, 230];
  }

  getSpeedLimit(z) {
    if (z > 300) return 45; // Airport zone
    if (z > 40 && z < 210) return 80; // National Highway
    return 50; // City
  }

  update(dt, physics, signalLights) {
    this.timer -= dt;
    if (this.timer <= 0) {
      if (this.state === 'green') { this.state = 'yellow'; this.timer = 3; }
      else if (this.state === 'yellow') { this.state = 'red'; this.timer = 10; }
      else { this.state = 'green'; this.timer = 12; }
    }
    const hex = this.state === 'red' ? 0xef4444 : this.state === 'yellow' ? 0xfacc15 : 0x22c55e;
    for (const s of signalLights) s.bulb.material.color.setHex(hex);

    this.ui.updateSignal(this.state, Math.ceil(this.timer));

    if (this.fineCooldown > 0) this.fineCooldown -= dt;
    const speedKmh = physics.getSpeedKmh();
    const limit = this.getSpeedLimit(physics.z);
    this.ui.updateSpeedLimit(limit);

    // 1. Speeding violation check
    if (speedKmh > limit + 12 && this.fineCooldown <= 0) {
      this._issueFine('SPEEDING CHALLAN', `Speed ${speedKmh} km/h exceeded ${limit} km/h limit!`, this.rulesData.fines.speeding);
      return;
    }

    // 2. Red-Light Jump check at stop lines
    if (this.state === 'red' && speedKmh > 10 && this.fineCooldown <= 0 && Math.abs(physics.x) < 10) {
      for (const jz of this.junctionZs) {
        if (Math.abs(physics.z - jz) < 4.5) {
          this._issueFine('RED SIGNAL JUMP', 'You crossed the stop line on a RED light!', this.rulesData.fines.redLight);
          return;
        }
      }
    }
  }

  onCollision(physics) {
    if (this.fineCooldown > 0) return;
    physics.health = Math.max(10, physics.health - 12);
    this._issueFine('COLLISION PENALTY', 'Drive carefully and maintain safe distance!', this.rulesData.fines.collision);
  }

  _issueFine(title, msg, amount) {
    this.fineCooldown = 4.5;
    this.finesCount++;
    this.economy.applyFine(amount);
    this.audio.playSfx('warning_siren', 'ui');
    this.ui.showFine(`${title} (-₹${amount}) — ${msg}`);
  }
}
