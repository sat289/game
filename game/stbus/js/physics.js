export class BusPhysics {
  constructor(spec) {
    this.FIXED_DT = 1 / 60;
    this.accumulator = 0;
    this.transmission = 'auto';
    this.setSpec(spec);
    this.reset();
  }

  setSpec(spec) {
    this.maxSpeedMs = (spec?.maxSpeed || 95) / 3.6;
    this.accelRate = (spec?.accel || 14) * 0.42; // Progressive heavy-bus torque
    this.brakeRate = (spec?.brake || 25) * 0.62;
    this.steerRate = spec?.steerSpeed || 1.45;
    this.fuelCapacity = spec?.fuelTank || 100;
  }

  reset(x = -4.5, z = -175, rotY = 0) {
    this.x = x;
    this.z = z;
    this.y = 0.03;
    this.rotY = rotY;
    this.prevX = x;
    this.prevZ = z;
    this.prevRotY = rotY;
    this.renderX = x;
    this.renderZ = z;
    this.renderRotY = rotY;
    this.speedMs = 0;
    this.steerAngle = 0;
    this.gear = this.transmission === 'manual' ? '1' : 'D';
    this.handbrake = false;
    this.engineOn = true;
    this.fuel = 100;
    this.health = 100;
    this.rpm = 780;
    this.engineTemp = 82;
    this.lastAccel = 0;
    this.isBraking = false;
    this.isReversing = false;
    this.odometerMeters = 0;
    this.accumulator = 0;
  }

  _manualGearCap(gear) {
    const caps = { '1': 0.24, '2': 0.42, '3': 0.62, '4': 0.82, '5': 1.0 };
    return caps[gear] || 1.0;
  }

  step(input, rawDt) {
    const clampedDt = Math.min(0.05, Math.max(0, rawDt));
    this.accumulator += clampedDt;

    while (this.accumulator >= this.FIXED_DT) {
      this.prevX = this.x;
      this.prevZ = this.z;
      this.prevRotY = this.rotY;
      this._fixedTick(input, this.FIXED_DT);
      this.accumulator -= this.FIXED_DT;
    }

    const alpha = this.accumulator / this.FIXED_DT;
    this.renderX = this.prevX + (this.x - this.prevX) * alpha;
    this.renderZ = this.prevZ + (this.z - this.prevZ) * alpha;
    this.renderRotY = this.prevRotY + (this.rotY - this.prevRotY) * alpha;
  }

  _fixedTick(input, dt) {
    const prevSpeed = this.speedMs;
    const canDrive = this.engineOn && this.fuel > 0 && !this.handbrake;
    const throttle = canDrive ? input.gas : 0;
    const brake = input.brake;
    const revPedal = canDrive ? input.reverse : 0;

    this.isBraking = brake > 0.08 || this.handbrake;
    this.isReversing = (this.gear === 'R' || revPedal > 0.1) && this.speedMs <= 0.1;

    // Gentle highway bridge grade near z = 180..210
    const grade = (this.z > 175 && this.z < 192) ? -0.6 : (this.z >= 192 && this.z < 208) ? 0.5 : 0;

    if (this.gear === 'P' || this.handbrake) {
      const decel = Math.sign(this.speedMs) * Math.min(Math.abs(this.speedMs), 18 * dt);
      this.speedMs -= decel;
    } else if (revPedal > 0.1 || this.gear === 'R') {
      const push = Math.max(revPedal, this.gear === 'R' ? throttle : 0);
      this.speedMs -= push * this.accelRate * 0.52 * dt;
      this.speedMs = Math.max(-this.maxSpeedMs * 0.28, this.speedMs);
    } else if (this.gear === 'D' || ['1', '2', '3', '4', '5'].includes(this.gear)) {
      const gearMult = this.transmission === 'manual' ? this._manualGearCap(this.gear) : 1.0;
      const cap = this.maxSpeedMs * gearMult;
      // Progressive heavy-bus torque taper near top speed
      const torqueCurve = Math.max(0.28, 1 - (Math.abs(this.speedMs) / (cap + 0.1)) * 0.65);
      this.speedMs += (throttle * this.accelRate * torqueCurve + grade) * dt;
      if (this.speedMs > cap) this.speedMs -= (this.speedMs - cap) * Math.min(1, dt * 4);
    }

    // Progressive air braking
    if (brake > 0.05) {
      const s = Math.sign(this.speedMs);
      const stopDelta = brake * this.brakeRate * dt;
      if (Math.abs(this.speedMs) <= stopDelta) this.speedMs = 0;
      else this.speedMs -= s * stopDelta;
    }

    // Rolling resistance + aerodynamic drag (prevents endless coasting)
    const drag = 0.28 + Math.abs(this.speedMs) * 0.012;
    this.speedMs *= Math.max(0, 1 - drag * dt);
    if (Math.abs(this.speedMs) < 0.03 && throttle === 0 && revPedal === 0) this.speedMs = 0;

    // Smooth steering with automatic return-to-center & speed-sensitive damping
    const speedRatio = Math.min(1, Math.abs(this.speedMs) / this.maxSpeedMs);
    const maxSteer = 0.56 * (1 - speedRatio * 0.52);
    const targetSteer = input.steer * maxSteer;
    const returnRate = Math.abs(input.steer) < 0.05 ? 9.0 : 6.2;
    this.steerAngle += (targetSteer - this.steerAngle) * Math.min(1, dt * returnRate);

    // Ackermann-like yaw rate (no sideways boat sliding, turns only when rolling)
    const moveRatio = Math.min(1, Math.abs(this.speedMs) / 3.8);
    const dirSign = this.speedMs >= 0 ? 1 : -1;
    this.rotY -= this.steerAngle * this.steerRate * moveRatio * dirSign * dt;

    // Integrate forward along heading vector (zero lateral drift)
    const dx = Math.sin(this.rotY) * this.speedMs * dt;
    const dz = Math.cos(this.rotY) * this.speedMs * dt;
    this.x = Math.max(-175, Math.min(175, this.x + dx));
    this.z = Math.max(-205, Math.min(395, this.z + dz));
    this.y = 0.03;
    this.odometerMeters += Math.hypot(dx, dz);

    // Fuel, RPM, and Engine Temp
    if (this.engineOn) {
      const load = Math.abs(throttle) + Math.abs(revPedal);
      this.fuel = Math.max(0, this.fuel - (0.025 + load * 0.16) * dt);
      const targetRpm = 760 + (Math.abs(this.speedMs) / this.maxSpeedMs) * 1950 + load * 420;
      this.rpm += (targetRpm - this.rpm) * Math.min(1, dt * 6);
      const targetTemp = 80 + (this.rpm - 760) / 145;
      this.engineTemp += (targetTemp - this.engineTemp) * Math.min(1, dt * 0.8);
    } else {
      this.rpm += (0 - this.rpm) * Math.min(1, dt * 5);
    }
    this.lastAccel = (this.speedMs - prevSpeed) / dt;
  }

  getSpeedKmh() {
    return Math.round(Math.abs(this.speedMs) * 3.6);
  }
}
